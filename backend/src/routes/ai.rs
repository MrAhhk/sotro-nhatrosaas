use crate::{
    auth::RequireLandlord,
    engines::{
        anomaly::detect_meter_anomaly,
        forecast::{forecast_revenue_and_occupancy, ForecastSummary},
        sql_guard::validate_and_sanitize_sql,
    },
    error::AppResult,
    state::AppState,
};
use axum::{extract::State, Json};
use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use serde_json::{json, Map, Value};
use sqlx::{Column, Row, TypeInfo};

#[derive(Serialize)]
pub struct AnomalyItemDto {
    pub room_code: String,
    pub meter_type: String,
    pub billing_month: String,
    pub consumption: f64,
    pub mom_change_percent: Option<f64>,
    pub detector: String,
    pub reason: Option<String>,
}

#[derive(Deserialize)]
pub struct SqlExecuteReq {
    pub sql: String,
}

#[derive(Serialize)]
pub struct SqlExecuteRes {
    pub sanitized_sql: String,
    pub columns: Vec<String>,
    pub rows: Vec<Value>,
    pub row_count: usize,
}

pub async fn get_anomalies(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
) -> AppResult<Json<Vec<AnomalyItemDto>>> {
    let room_rows: Vec<(uuid::Uuid, String)> = sqlx::query_as(
        "SELECT r.id, r.room_code FROM rooms r JOIN properties p ON p.id = r.property_id
         WHERE ($1 OR p.landlord_id = $2) ORDER BY r.room_code ASC",
    )
    .bind(user.is_admin())
    .bind(user.landlord_scope())
    .fetch_all(&state.db)
    .await?;

    let mut results = Vec::new();
    for (room_id, room_code) in room_rows {
        for mtype in ["electric", "water"] {
            let readings: Vec<(String, Decimal)> = sqlx::query_as(
                "SELECT billing_month, consumption FROM meter_readings
                 WHERE room_id = $1 AND meter_type = $2
                 ORDER BY billing_month ASC LIMIT 12",
            )
            .bind(room_id)
            .bind(mtype)
            .fetch_all(&state.db)
            .await?;

            if readings.len() < 2 {
                continue;
            }
            let values: Vec<f64> = readings
                .iter()
                .map(|(_, d)| d.to_string().parse::<f64>().unwrap_or(0.0))
                .collect();
            let latest = *values.last().unwrap_or(&0.0);
            let history = &values[..values.len() - 1];
            let unit = if mtype == "electric" { "kWh" } else { "m³" };
            let det = detect_meter_anomaly(history, latest, unit);

            if det.is_anomaly {
                results.push(AnomalyItemDto {
                    room_code: room_code.clone(),
                    meter_type: mtype.to_string(),
                    billing_month: readings.last().map(|(m, _)| m.clone()).unwrap_or_default(),
                    consumption: latest,
                    mom_change_percent: det.mom_change_percent,
                    detector: det.detector,
                    reason: det.reason,
                });
            }
        }
    }

    Ok(Json(results))
}

pub async fn get_forecast(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
) -> AppResult<Json<ForecastSummary>> {
    let series_rows: Vec<(String, Decimal)> = sqlx::query_as(
        "SELECT to_char(transaction_date, 'YYYY-MM') AS m, COALESCE(SUM(amount), 0)
         FROM cashflow_transactions
         WHERE ($1 OR landlord_id = $2) AND tx_type = 'income'
         GROUP BY m ORDER BY m ASC LIMIT 12",
    )
    .bind(user.is_admin())
    .bind(user.landlord_scope())
    .fetch_all(&state.db)
    .await?;

    let months: Vec<String> = series_rows.iter().map(|(m, _)| m.clone()).collect();
    let revenues: Vec<f64> = series_rows
        .iter()
        .map(|(_, d)| d.to_string().parse::<f64>().unwrap_or(0.0))
        .collect();

    let total_rooms: (i64,) = sqlx::query_as(
        "SELECT COUNT(*) FROM rooms r JOIN properties p ON p.id = r.property_id WHERE ($1 OR p.landlord_id = $2)",
    )
    .bind(user.is_admin())
    .bind(user.landlord_scope())
    .fetch_one(&state.db)
    .await?;
    let occupied: (i64,) = sqlx::query_as(
        "SELECT COUNT(*) FROM rooms r JOIN properties p ON p.id = r.property_id WHERE ($1 OR p.landlord_id = $2) AND r.status = 'occupied'",
    )
    .bind(user.is_admin())
    .bind(user.landlord_scope())
    .fetch_one(&state.db)
    .await?;
    let expiring: (i64,) = sqlx::query_as(
        "SELECT COUNT(*) FROM contracts WHERE ($1 OR landlord_id = $2) AND status IN ('active','expiring_soon') AND end_date <= CURRENT_DATE + INTERVAL '30 days'",
    )
    .bind(user.is_admin())
    .bind(user.landlord_scope())
    .fetch_one(&state.db)
    .await?;

    let occ_pct = if total_rooms.0 > 0 {
        (occupied.0 as f64 / total_rooms.0 as f64) * 100.0
    } else {
        0.0
    };

    let summary = forecast_revenue_and_occupancy(
        &months,
        &revenues,
        occ_pct,
        total_rooms.0,
        expiring.0,
        3,
    );
    Ok(Json(summary))
}

/// Executes an AI-generated SQL query AFTER passing `sqlparser-rs` AST read-only validation.
pub async fn execute_safe_sql(
    State(state): State<AppState>,
    RequireLandlord(_user): RequireLandlord,
    Json(req): Json<SqlExecuteReq>,
) -> AppResult<Json<SqlExecuteRes>> {
    let sanitized_sql = validate_and_sanitize_sql(&req.sql)?;

    let mut tx = state.db.begin().await?;
    sqlx::query("SET LOCAL TRANSACTION READ ONLY")
        .execute(&mut *tx)
        .await?;

    let raw_rows = sqlx::query(&sanitized_sql).fetch_all(&mut *tx).await?;
    tx.commit().await?;

    let mut columns = Vec::new();
    let mut rows = Vec::new();

    if let Some(first) = raw_rows.first() {
        columns = first.columns().iter().map(|c| c.name().to_string()).collect();
    }

    for r in &raw_rows {
        let mut obj = Map::new();
        for col in r.columns() {
            let name = col.name();
            let tname = col.type_info().name();
            let val: Value = match tname {
                "INT2" | "INT4" => r.try_get::<Option<i32>, _>(name).ok().flatten().map(|v| json!(v)).unwrap_or(Value::Null),
                "INT8" => r.try_get::<Option<i64>, _>(name).ok().flatten().map(|v| json!(v)).unwrap_or(Value::Null),
                "FLOAT4" | "FLOAT8" => r.try_get::<Option<f64>, _>(name).ok().flatten().map(|v| json!(v)).unwrap_or(Value::Null),
                "NUMERIC" => r.try_get::<Option<Decimal>, _>(name).ok().flatten().map(|v| json!(v.to_string().parse::<f64>().unwrap_or(0.0))).unwrap_or(Value::Null),
                "BOOL" => r.try_get::<Option<bool>, _>(name).ok().flatten().map(|v| json!(v)).unwrap_or(Value::Null),
                "DATE" => r.try_get::<Option<chrono::NaiveDate>, _>(name).ok().flatten().map(|v| json!(v.to_string())).unwrap_or(Value::Null),
                _ => r.try_get::<Option<String>, _>(name).ok().flatten().map(|v| json!(v)).unwrap_or(Value::Null),
            };
            obj.insert(name.to_string(), val);
        }
        rows.push(Value::Object(obj));
    }

    let row_count = rows.len();
    Ok(Json(SqlExecuteRes {
        sanitized_sql,
        columns,
        rows,
        row_count,
    }))
}

/// Public context endpoint used by the AI Chatbot to answer accurately from live DB state.
pub async fn get_chatbot_context(State(state): State<AppState>) -> AppResult<Json<Value>> {
    let props: Vec<(String, String, Option<String>)> = sqlx::query_as(
        "SELECT name, address, rules_text FROM properties ORDER BY name ASC",
    )
    .fetch_all(&state.db)
    .await?;

    let avail_rooms: Vec<(String, String, Decimal, Decimal, Option<String>)> = sqlx::query_as(
        "SELECT p.name, r.room_code, r.area_sqm, r.base_price, r.listing_title
         FROM rooms r JOIN properties p ON p.id = r.property_id
         WHERE r.status = 'available' AND r.is_listed_public = TRUE
         ORDER BY r.base_price ASC",
    )
    .fetch_all(&state.db)
    .await?;

    let services: Vec<(String, Decimal, String)> = sqlx::query_as(
        "SELECT DISTINCT name, unit_price, unit_label FROM services WHERE is_active = TRUE LIMIT 12",
    )
    .fetch_all(&state.db)
    .await?;

    Ok(Json(json!({
        "properties": props.into_iter().map(|(n,a,r)| json!({"name":n,"address":a,"rules":r})).collect::<Vec<_>>(),
        "available_rooms": avail_rooms.into_iter().map(|(p,c,ar,pr,t)| json!({"property":p,"room_code":c,"area_sqm":ar,"price":pr,"title":t})).collect::<Vec<_>>(),
        "services": services.into_iter().map(|(n,p,u)| json!({"name":n,"price":p,"unit":u})).collect::<Vec<_>>()
    })))
}
