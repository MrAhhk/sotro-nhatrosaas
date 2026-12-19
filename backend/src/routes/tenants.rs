use crate::{
    auth::RequireLandlord,
    error::{AppError, AppResult},
    models::Tenant,
    state::AppState,
};
use axum::{
    extract::{Path, State},
    Json,
};
use chrono::NaiveDate;
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct CreateTenantReq {
    pub full_name: String,
    pub phone: String,
    pub email: Option<String>,
    pub cccd_number: String,
    pub date_of_birth: Option<NaiveDate>,
    pub hometown: Option<String>,
    pub occupation: Option<String>,
    pub emergency_contact: Option<String>,
    pub notes: Option<String>,
}

pub async fn list_tenants(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
) -> AppResult<Json<Vec<Tenant>>> {
    let rows: Vec<Tenant> = if user.is_admin() {
        sqlx::query_as("SELECT * FROM tenants ORDER BY created_at DESC")
            .fetch_all(&state.db)
            .await?
    } else {
        sqlx::query_as("SELECT * FROM tenants WHERE landlord_id = $1 ORDER BY created_at DESC")
            .bind(user.landlord_scope())
            .fetch_all(&state.db)
            .await?
    };
    Ok(Json(rows))
}

pub async fn create_tenant(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Json(req): Json<CreateTenantReq>,
) -> AppResult<Json<Tenant>> {
    let row: Tenant = sqlx::query_as(
        "INSERT INTO tenants (landlord_id, full_name, phone, email, cccd_number, date_of_birth, hometown, occupation, emergency_contact, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *",
    )
    .bind(user.landlord_scope())
    .bind(req.full_name.trim())
    .bind(req.phone.trim())
    .bind(req.email)
    .bind(req.cccd_number.trim())
    .bind(req.date_of_birth)
    .bind(req.hometown)
    .bind(req.occupation)
    .bind(req.emergency_contact)
    .bind(req.notes)
    .fetch_one(&state.db)
    .await?;
    Ok(Json(row))
}

pub async fn delete_tenant(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Path(id): Path<Uuid>,
) -> AppResult<Json<serde_json::Value>> {
    let res = sqlx::query("DELETE FROM tenants WHERE id = $1 AND ($2 OR landlord_id = $3)")
        .bind(id)
        .bind(user.is_admin())
        .bind(user.landlord_scope())
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound("Không tìm thấy người thuê".into()));
    }
    Ok(Json(serde_json::json!({ "deleted": true })))
}
