use crate::{
    auth::{AuthUser, RequireLandlord},
    engines::{
        billing::compute_invoice_totals,
        exports::{build_invoice_pdf, ExportInvoiceData},
    },
    error::{AppError, AppResult},
    models::{Invoice, Payment},
    state::AppState,
};
use axum::{
    extract::{Path, Query, State},
    http::{header, StatusCode},
    response::IntoResponse,
    Json,
};
use chrono::NaiveDate;
use rust_decimal::Decimal;
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct InvoiceQuery {
    pub billing_month: Option<String>,
    pub status: Option<String>,
}

#[derive(Deserialize)]
pub struct GenerateBatchReq {
    pub billing_month: String,
    pub due_date: Option<NaiveDate>,
}

#[derive(Deserialize)]
pub struct RecordPaymentReq {
    pub invoice_id: Uuid,
    pub amount: f64,
    pub method: String,
    pub reference_code: Option<String>,
    pub notes: Option<String>,
}

pub async fn list_invoices(
    State(state): State<AppState>,
    user: AuthUser,
    Query(q): Query<InvoiceQuery>,
) -> AppResult<Json<Vec<Invoice>>> {
    let rows: Vec<Invoice> = if user.is_landlord_or_admin() {
        sqlx::query_as(
            "SELECT i.id, i.landlord_id, i.contract_id, i.room_id, i.tenant_id, i.invoice_code, i.billing_month,
                    i.room_fee, i.electric_fee, i.water_fee, i.service_fees_json, i.discount_amount,
                    i.total_amount, i.paid_amount, i.debt_amount, i.status, i.due_date, i.notes, i.created_at,
                    r.room_code, t.full_name AS tenant_name
             FROM invoices i
             JOIN rooms r ON r.id = i.room_id
             JOIN tenants t ON t.id = i.tenant_id
             WHERE ($1 OR i.landlord_id = $2)
               AND ($3::text IS NULL OR i.billing_month = $3)
               AND ($4::text IS NULL OR i.status = $4)
             ORDER BY i.billing_month DESC, r.room_code ASC",
        )
        .bind(user.is_admin())
        .bind(user.landlord_scope())
        .bind(q.billing_month)
        .bind(q.status)
        .fetch_all(&state.db)
        .await?
    } else {
        sqlx::query_as(
            "SELECT i.id, i.landlord_id, i.contract_id, i.room_id, i.tenant_id, i.invoice_code, i.billing_month,
                    i.room_fee, i.electric_fee, i.water_fee, i.service_fees_json, i.discount_amount,
                    i.total_amount, i.paid_amount, i.debt_amount, i.status, i.due_date, i.notes, i.created_at,
                    r.room_code, t.full_name AS tenant_name
             FROM invoices i
             JOIN rooms r ON r.id = i.room_id
             JOIN tenants t ON t.id = i.tenant_id
             WHERE t.user_id = $1
             ORDER BY i.billing_month DESC",
        )
        .bind(user.user_id)
        .fetch_all(&state.db)
        .await?
    };
    Ok(Json(rows))
}

pub async fn generate_batch_invoices(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Json(req): Json<GenerateBatchReq>,
) -> AppResult<Json<serde_json::Value>> {
    let contracts: Vec<(Uuid, Uuid, Uuid, Decimal, String)> = sqlx::query_as(
        "SELECT c.id, c.room_id, c.tenant_id, c.monthly_rent, r.room_code
         FROM contracts c
         JOIN rooms r ON r.id = c.room_id
         WHERE ($1 OR c.landlord_id = $2) AND c.status IN ('active', 'expiring_soon')",
    )
    .bind(user.is_admin())
    .bind(user.landlord_scope())
    .fetch_all(&state.db)
    .await?;

    let due = req.due_date.unwrap_or_else(|| {
        NaiveDate::parse_from_str(&format!("{}-05", req.billing_month), "%Y-%m-%d")
            .unwrap_or_else(|_| chrono::Utc::now().date_naive())
    });

    let mut created = 0usize;
    for (contract_id, room_id, tenant_id, rent, room_code) in contracts {
        let elec: (Decimal,) = sqlx::query_as(
            "SELECT COALESCE(SUM(total_amount), 0) FROM meter_readings
             WHERE room_id = $1 AND meter_type = 'electric' AND billing_month = $2",
        )
        .bind(room_id)
        .bind(&req.billing_month)
        .fetch_one(&state.db)
        .await?;

        let water: (Decimal,) = sqlx::query_as(
            "SELECT COALESCE(SUM(total_amount), 0) FROM meter_readings
             WHERE room_id = $1 AND meter_type = 'water' AND billing_month = $2",
        )
        .bind(room_id)
        .bind(&req.billing_month)
        .fetch_one(&state.db)
        .await?;

        let service_json = serde_json::json!([
            {"name": "Internet Wifi", "amount": 100000},
            {"name": "Giữ xe", "amount": 100000},
            {"name": "Rác & vệ sinh", "amount": 50000}
        ]);
        let services_total = Decimal::from(250000);
        let (total, debt, status) =
            compute_invoice_totals(rent, elec.0, water.0, services_total, Decimal::from(0), Decimal::from(0));
        let code = format!("INV-{}-{}", req.billing_month, room_code);

        let res = sqlx::query(
            "INSERT INTO invoices (landlord_id, contract_id, room_id, tenant_id, invoice_code, billing_month,
                                   room_fee, electric_fee, water_fee, service_fees_json, total_amount,
                                   paid_amount, debt_amount, status, due_date)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,0,$12,$13,$14)
             ON CONFLICT (room_id, billing_month) DO NOTHING",
        )
        .bind(user.landlord_scope())
        .bind(contract_id)
        .bind(room_id)
        .bind(tenant_id)
        .bind(&code)
        .bind(&req.billing_month)
        .bind(rent)
        .bind(elec.0)
        .bind(water.0)
        .bind(&service_json)
        .bind(total)
        .bind(debt)
        .bind(status)
        .bind(due)
        .execute(&state.db)
        .await?;

        if res.rows_affected() > 0 {
            created += 1;
        }
    }

    Ok(Json(serde_json::json!({
        "billing_month": req.billing_month,
        "created_count": created
    })))
}

pub async fn record_payment(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Json(req): Json<RecordPaymentReq>,
) -> AppResult<Json<Payment>> {
    if req.amount <= 0.0 {
        return Err(AppError::BadRequest("Số tiền thanh toán phải lớn hơn 0".into()));
    }
    let pay_amount = Decimal::from_f64_retain(req.amount)
        .ok_or_else(|| AppError::BadRequest("Số tiền không hợp lệ".into()))?;

    let mut tx = state.db.begin().await?;
    let inv: Option<(Decimal, Decimal, String, Uuid)> = sqlx::query_as(
        "SELECT total_amount, paid_amount, invoice_code, room_id FROM invoices WHERE id = $1 FOR UPDATE",
    )
    .bind(req.invoice_id)
    .fetch_optional(&mut *tx)
    .await?;

    let (total_amount, current_paid, invoice_code, _room_id) =
        inv.ok_or_else(|| AppError::NotFound("Không tìm thấy hóa đơn".into()))?;

    let new_paid = current_paid + pay_amount;
    let new_debt = if new_paid >= total_amount {
        Decimal::from(0)
    } else {
        total_amount - new_paid
    };
    let new_status = if new_debt == Decimal::from(0) {
        "paid"
    } else {
        "partial"
    };

    sqlx::query(
        "UPDATE invoices SET paid_amount = $2, debt_amount = $3, status = $4, updated_at = NOW() WHERE id = $1",
    )
    .bind(req.invoice_id)
    .bind(new_paid)
    .bind(new_debt)
    .bind(new_status)
    .execute(&mut *tx)
    .await?;

    let payment: Payment = sqlx::query_as(
        "INSERT INTO payments (landlord_id, invoice_id, amount, method, reference_code, notes)
         VALUES ($1,$2,$3,$4,$5,$6)
         RETURNING id, landlord_id, invoice_id, amount, method, reference_code, notes, paid_at",
    )
    .bind(user.landlord_scope())
    .bind(req.invoice_id)
    .bind(pay_amount)
    .bind(&req.method)
    .bind(req.reference_code)
    .bind(req.notes)
    .fetch_one(&mut *tx)
    .await?;

    sqlx::query(
        "INSERT INTO cashflow_transactions (landlord_id, tx_type, category, amount, description, reference_id)
         VALUES ($1, 'income', 'Thanh toán hóa đơn', $2, $3, $4)",
    )
    .bind(user.landlord_scope())
    .bind(pay_amount)
    .bind(format!("Thu tiền hóa đơn {}", invoice_code))
    .bind(payment.id)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;
    Ok(Json(payment))
}

pub async fn download_invoice_pdf(
    State(state): State<AppState>,
    _user: AuthUser,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    let inv: Invoice = sqlx::query_as(
        "SELECT i.id, i.landlord_id, i.contract_id, i.room_id, i.tenant_id, i.invoice_code, i.billing_month,
                i.room_fee, i.electric_fee, i.water_fee, i.service_fees_json, i.discount_amount,
                i.total_amount, i.paid_amount, i.debt_amount, i.status, i.due_date, i.notes, i.created_at,
                r.room_code, t.full_name AS tenant_name
         FROM invoices i
         JOIN rooms r ON r.id = i.room_id
         JOIN tenants t ON t.id = i.tenant_id
         WHERE i.id = $1",
    )
    .bind(id)
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound("Không tìm thấy hóa đơn".into()))?;

    let to_f = |d: Decimal| d.to_string().parse::<f64>().unwrap_or(0.0);
    let service_total = inv
        .service_fees_json
        .as_array()
        .map(|arr| {
            arr.iter()
                .filter_map(|v| v.get("amount").and_then(|a| a.as_f64()))
                .sum::<f64>()
        })
        .unwrap_or(0.0);

    let bytes = build_invoice_pdf(&ExportInvoiceData {
        invoice_code: inv.invoice_code.clone(),
        billing_month: inv.billing_month,
        room_code: inv.room_code.unwrap_or_default(),
        tenant_name: inv.tenant_name.unwrap_or_default(),
        room_fee: to_f(inv.room_fee),
        electric_fee: to_f(inv.electric_fee),
        water_fee: to_f(inv.water_fee),
        service_total,
        total_amount: to_f(inv.total_amount),
        paid_amount: to_f(inv.paid_amount),
        debt_amount: to_f(inv.debt_amount),
        status: inv.status,
        due_date: inv.due_date.to_string(),
    })?;

    let disp = format!("attachment; filename=\"{}.pdf\"", inv.invoice_code);
    Ok((
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "application/pdf".to_string()),
            (header::CONTENT_DISPOSITION, disp),
        ],
        bytes,
    ))
}
