use crate::{
    auth::{AuthUser, RequireLandlord},
    engines::{anomaly::detect_meter_anomaly, billing::calculate_meter_amount},
    error::{AppError, AppResult},
    models::MeterReading,
    state::{AppState, WsEvent},
};
use axum::{
    extract::{Query, State},
    Json,
};
use rust_decimal::Decimal;
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct MeterQuery {
    pub billing_month: Option<String>,
    pub meter_type: Option<String>,
}

#[derive(Deserialize)]
pub struct RecordMeterReq {
    pub room_id: Uuid,
    pub meter_type: String,
    pub billing_month: String,
    pub old_reading: f64,
    pub new_reading: f64,
    pub unit_price: f64,
    pub use_tiered_evn: Option<bool>,
    pub meter_image_url: Option<String>,
    pub ocr_raw_value: Option<String>,
    pub ocr_confidence: Option<f64>,
}

pub async fn list_meters(
    State(state): State<AppState>,
    user: AuthUser,
    Query(q): Query<MeterQuery>,
) -> AppResult<Json<Vec<MeterReading>>> {
    let rows: Vec<MeterReading> = if user.is_landlord_or_admin() {
        sqlx::query_as(
            "SELECT m.id, m.landlord_id, m.room_id, r.room_code, m.meter_type, m.billing_month,
                    m.old_reading, m.new_reading, m.consumption, m.unit_price, m.total_amount,
                    m.meter_image_url, m.ocr_raw_value, m.ocr_confidence, m.is_anomaly, m.anomaly_reason, m.recorded_at
             FROM meter_readings m
             JOIN rooms r ON r.id = m.room_id
             WHERE ($1 OR m.landlord_id = $2)
               AND ($3::text IS NULL OR m.billing_month = $3)
               AND ($4::text IS NULL OR m.meter_type = $4)
             ORDER BY m.billing_month DESC, r.room_code ASC, m.meter_type ASC",
        )
        .bind(user.is_admin())
        .bind(user.landlord_scope())
        .bind(q.billing_month)
        .bind(q.meter_type)
        .fetch_all(&state.db)
        .await?
    } else {
        sqlx::query_as(
            "SELECT m.id, m.landlord_id, m.room_id, r.room_code, m.meter_type, m.billing_month,
                    m.old_reading, m.new_reading, m.consumption, m.unit_price, m.total_amount,
                    m.meter_image_url, m.ocr_raw_value, m.ocr_confidence, m.is_anomaly, m.anomaly_reason, m.recorded_at
             FROM meter_readings m
             JOIN rooms r ON r.id = m.room_id
             JOIN contracts c ON c.room_id = r.id AND c.status IN ('active', 'expiring_soon')
             JOIN tenants t ON t.id = c.tenant_id
             WHERE t.user_id = $1
             ORDER BY m.billing_month DESC, m.meter_type ASC",
        )
        .bind(user.user_id)
        .fetch_all(&state.db)
        .await?
    };
    Ok(Json(rows))
}

pub async fn record_meter(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Json(req): Json<RecordMeterReq>,
) -> AppResult<Json<MeterReading>> {
    if req.new_reading < req.old_reading {
        return Err(AppError::BadRequest(
            "Chỉ số mới không được nhỏ hơn chỉ số cũ".into(),
        ));
    }

    let consumption_f = req.new_reading - req.old_reading;
    let consumption = Decimal::from_f64_retain(consumption_f).unwrap_or(Decimal::from(0));
    let unit_price = Decimal::from_f64_retain(req.unit_price).unwrap_or(Decimal::from(0));
    let tiered = req.meter_type == "electric" && req.use_tiered_evn.unwrap_or(false);
    let total_amount = calculate_meter_amount(consumption, unit_price, tiered);

    // Fetch historical consumption series for augurs MAD + MoM>30% check
    let hist_rows: Vec<(Decimal,)> = sqlx::query_as(
        "SELECT consumption FROM meter_readings
         WHERE room_id = $1 AND meter_type = $2 AND billing_month < $3
         ORDER BY billing_month ASC LIMIT 12",
    )
    .bind(req.room_id)
    .bind(&req.meter_type)
    .bind(&req.billing_month)
    .fetch_all(&state.db)
    .await?;

    let history: Vec<f64> = hist_rows
        .into_iter()
        .map(|(d,)| d.to_string().parse::<f64>().unwrap_or(0.0))
        .collect();
    let unit_label = if req.meter_type == "electric" { "kWh" } else { "m³" };
    let anomaly = detect_meter_anomaly(&history, consumption_f, unit_label);

    let row: MeterReading = sqlx::query_as(
        "INSERT INTO meter_readings (landlord_id, room_id, meter_type, billing_month, old_reading, new_reading,
                                     consumption, unit_price, total_amount, meter_image_url, ocr_raw_value,
                                     ocr_confidence, is_anomaly, anomaly_reason)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         ON CONFLICT (room_id, meter_type, billing_month) DO UPDATE SET
            old_reading = EXCLUDED.old_reading,
            new_reading = EXCLUDED.new_reading,
            consumption = EXCLUDED.consumption,
            unit_price = EXCLUDED.unit_price,
            total_amount = EXCLUDED.total_amount,
            meter_image_url = COALESCE(EXCLUDED.meter_image_url, meter_readings.meter_image_url),
            ocr_raw_value = COALESCE(EXCLUDED.ocr_raw_value, meter_readings.ocr_raw_value),
            ocr_confidence = COALESCE(EXCLUDED.ocr_confidence, meter_readings.ocr_confidence),
            is_anomaly = EXCLUDED.is_anomaly,
            anomaly_reason = EXCLUDED.anomaly_reason,
            recorded_at = NOW()
         RETURNING id, landlord_id, room_id, NULL::text AS room_code, meter_type, billing_month,
                   old_reading, new_reading, consumption, unit_price, total_amount,
                   meter_image_url, ocr_raw_value, ocr_confidence, is_anomaly, anomaly_reason, recorded_at",
    )
    .bind(user.landlord_scope())
    .bind(req.room_id)
    .bind(&req.meter_type)
    .bind(&req.billing_month)
    .bind(Decimal::from_f64_retain(req.old_reading).unwrap_or(Decimal::from(0)))
    .bind(Decimal::from_f64_retain(req.new_reading).unwrap_or(Decimal::from(0)))
    .bind(consumption)
    .bind(unit_price)
    .bind(total_amount)
    .bind(req.meter_image_url)
    .bind(req.ocr_raw_value)
    .bind(req.ocr_confidence.and_then(Decimal::from_f64_retain))
    .bind(anomaly.is_anomaly)
    .bind(anomaly.reason.clone())
    .fetch_one(&state.db)
    .await?;

    if anomaly.is_anomaly {
        let title = format!("Phát hiện {} bất thường", if req.meter_type == "electric" { "điện" } else { "nước" });
        let body = anomaly.reason.clone().unwrap_or_default();
        let notif_id = Uuid::new_v4();
        let _ = sqlx::query(
            "INSERT INTO notifications (id, user_id, landlord_id, category, title, body, link_url)
             VALUES ($1, $2, $2, 'anomaly', $3, $4, '/dashboard/reports')",
        )
        .bind(notif_id)
        .bind(user.landlord_scope())
        .bind(&title)
        .bind(&body)
        .execute(&state.db)
        .await;

        state.broadcast_event(WsEvent {
            id: notif_id,
            target_user_id: Some(user.landlord_scope()),
            landlord_id: Some(user.landlord_scope()),
            category: "anomaly".into(),
            title,
            body,
            link_url: Some("/dashboard/reports".into()),
            created_at: chrono::Utc::now().to_rfc3339(),
        });
    }

    Ok(Json(row))
}
