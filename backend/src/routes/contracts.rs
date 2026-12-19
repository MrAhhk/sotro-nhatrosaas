use crate::{
    auth::{AuthUser, RequireLandlord},
    error::{AppError, AppResult},
    models::Contract,
    state::AppState,
};
use axum::{
    extract::{Path, Query, State},
    Json,
};
use chrono::NaiveDate;
use rust_decimal::Decimal;
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct CreateContractReq {
    pub room_id: Uuid,
    pub tenant_id: Uuid,
    pub start_date: NaiveDate,
    pub end_date: NaiveDate,
    pub monthly_rent: f64,
    pub deposit_amount: f64,
    pub billing_day: Option<i32>,
    pub num_occupants: Option<i32>,
    pub terms_text: Option<String>,
}

#[derive(Deserialize)]
pub struct RenewReq {
    pub new_end_date: NaiveDate,
    pub new_monthly_rent: Option<f64>,
}

#[derive(Deserialize)]
pub struct TerminateReq {
    pub deposit_status: Option<String>,
    pub settlement_note: Option<String>,
}

#[derive(Deserialize)]
pub struct ExpiringQuery {
    pub days: Option<i32>,
}

pub async fn list_contracts(
    State(state): State<AppState>,
    user: AuthUser,
) -> AppResult<Json<Vec<Contract>>> {
    let rows: Vec<Contract> = if user.is_admin() {
        sqlx::query_as(
            "SELECT c.id, c.landlord_id, c.room_id, c.tenant_id, c.contract_code, c.start_date, c.end_date,
                    c.monthly_rent, c.deposit_amount, c.deposit_status, c.billing_day, c.num_occupants,
                    c.terms_text, c.status, c.created_at,
                    r.room_code, t.full_name AS tenant_name, p.name AS property_name
             FROM contracts c
             JOIN rooms r ON r.id = c.room_id
             JOIN tenants t ON t.id = c.tenant_id
             JOIN properties p ON p.id = r.property_id
             ORDER BY c.end_date ASC",
        )
        .fetch_all(&state.db)
        .await?
    } else if user.role == "landlord" {
        sqlx::query_as(
            "SELECT c.id, c.landlord_id, c.room_id, c.tenant_id, c.contract_code, c.start_date, c.end_date,
                    c.monthly_rent, c.deposit_amount, c.deposit_status, c.billing_day, c.num_occupants,
                    c.terms_text, c.status, c.created_at,
                    r.room_code, t.full_name AS tenant_name, p.name AS property_name
             FROM contracts c
             JOIN rooms r ON r.id = c.room_id
             JOIN tenants t ON t.id = c.tenant_id
             JOIN properties p ON p.id = r.property_id
             WHERE c.landlord_id = $1
             ORDER BY c.end_date ASC",
        )
        .bind(user.landlord_scope())
        .fetch_all(&state.db)
        .await?
    } else {
        sqlx::query_as(
            "SELECT c.id, c.landlord_id, c.room_id, c.tenant_id, c.contract_code, c.start_date, c.end_date,
                    c.monthly_rent, c.deposit_amount, c.deposit_status, c.billing_day, c.num_occupants,
                    c.terms_text, c.status, c.created_at,
                    r.room_code, t.full_name AS tenant_name, p.name AS property_name
             FROM contracts c
             JOIN rooms r ON r.id = c.room_id
             JOIN tenants t ON t.id = c.tenant_id
             JOIN properties p ON p.id = r.property_id
             WHERE t.user_id = $1
             ORDER BY c.end_date ASC",
        )
        .bind(user.user_id)
        .fetch_all(&state.db)
        .await?
    };
    Ok(Json(rows))
}

pub async fn expiring_contracts(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Query(q): Query<ExpiringQuery>,
) -> AppResult<Json<Vec<Contract>>> {
    let days = q.days.unwrap_or(30).max(1);
    let rows: Vec<Contract> = sqlx::query_as(
        "SELECT c.id, c.landlord_id, c.room_id, c.tenant_id, c.contract_code, c.start_date, c.end_date,
                c.monthly_rent, c.deposit_amount, c.deposit_status, c.billing_day, c.num_occupants,
                c.terms_text, c.status, c.created_at,
                r.room_code, t.full_name AS tenant_name, p.name AS property_name
         FROM contracts c
         JOIN rooms r ON r.id = c.room_id
         JOIN tenants t ON t.id = c.tenant_id
         JOIN properties p ON p.id = r.property_id
         WHERE ($1 OR c.landlord_id = $2)
           AND c.status IN ('active', 'expiring_soon')
           AND c.end_date <= (CURRENT_DATE + ($3 || ' days')::interval)::date
         ORDER BY c.end_date ASC",
    )
    .bind(user.is_admin())
    .bind(user.landlord_scope())
    .bind(days)
    .fetch_all(&state.db)
    .await?;
    Ok(Json(rows))
}

pub async fn create_contract(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Json(req): Json<CreateContractReq>,
) -> AppResult<Json<serde_json::Value>> {
    if req.end_date <= req.start_date {
        return Err(AppError::BadRequest("Ngày kết thúc phải sau ngày bắt đầu".into()));
    }
    let mut tx = state.db.begin().await?;
    let code = format!("HD-{}", &Uuid::new_v4().to_string()[..8].to_uppercase());
    let id: (Uuid,) = sqlx::query_as(
        "INSERT INTO contracts (landlord_id, room_id, tenant_id, contract_code, start_date, end_date,
                                monthly_rent, deposit_amount, billing_day, num_occupants, terms_text, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'active')
         RETURNING id",
    )
    .bind(user.landlord_scope())
    .bind(req.room_id)
    .bind(req.tenant_id)
    .bind(&code)
    .bind(req.start_date)
    .bind(req.end_date)
    .bind(Decimal::from_f64_retain(req.monthly_rent).unwrap_or(Decimal::from(0)))
    .bind(Decimal::from_f64_retain(req.deposit_amount).unwrap_or(Decimal::from(0)))
    .bind(req.billing_day.unwrap_or(5))
    .bind(req.num_occupants.unwrap_or(1))
    .bind(req.terms_text)
    .fetch_one(&mut *tx)
    .await?;

    sqlx::query("UPDATE rooms SET status = 'occupied', is_listed_public = FALSE, updated_at = NOW() WHERE id = $1")
        .bind(req.room_id)
        .execute(&mut *tx)
        .await?;

    tx.commit().await?;
    Ok(Json(serde_json::json!({ "id": id.0, "contract_code": code })))
}

pub async fn renew_contract(
    State(state): State<AppState>,
    RequireLandlord(_user): RequireLandlord,
    Path(id): Path<Uuid>,
    Json(req): Json<RenewReq>,
) -> AppResult<Json<serde_json::Value>> {
    let res = sqlx::query(
        "UPDATE contracts
         SET end_date = $2,
             monthly_rent = COALESCE($3, monthly_rent),
             status = 'active',
             updated_at = NOW()
         WHERE id = $1",
    )
    .bind(id)
    .bind(req.new_end_date)
    .bind(req.new_monthly_rent.and_then(Decimal::from_f64_retain))
    .execute(&state.db)
    .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound("Không tìm thấy hợp đồng".into()));
    }
    Ok(Json(serde_json::json!({ "renewed": true })))
}

pub async fn terminate_contract(
    State(state): State<AppState>,
    RequireLandlord(_user): RequireLandlord,
    Path(id): Path<Uuid>,
    Json(req): Json<TerminateReq>,
) -> AppResult<Json<serde_json::Value>> {
    let mut tx = state.db.begin().await?;
    let room_row: Option<(Uuid,)> = sqlx::query_as(
        "UPDATE contracts
         SET status = 'terminated',
             deposit_status = COALESCE($2, 'refunded'),
             settlement_note = $3,
             terminated_at = NOW(),
             updated_at = NOW()
         WHERE id = $1
         RETURNING room_id",
    )
    .bind(id)
    .bind(req.deposit_status)
    .bind(req.settlement_note)
    .fetch_optional(&mut *tx)
    .await?;

    let (room_id,) = room_row.ok_or_else(|| AppError::NotFound("Không tìm thấy hợp đồng".into()))?;
    sqlx::query("UPDATE rooms SET status = 'available', updated_at = NOW() WHERE id = $1")
        .bind(room_id)
        .execute(&mut *tx)
        .await?;

    tx.commit().await?;
    Ok(Json(serde_json::json!({ "terminated": true })))
}
