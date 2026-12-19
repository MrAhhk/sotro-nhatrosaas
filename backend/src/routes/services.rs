use crate::{
    auth::RequireLandlord,
    error::{AppError, AppResult},
    models::ServiceItem,
    state::AppState,
};
use axum::{
    extract::{Path, State},
    Json,
};
use rust_decimal::Decimal;
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct CreateServiceReq {
    pub property_id: Option<Uuid>,
    pub name: String,
    pub service_type: String,
    pub pricing_type: String,
    pub unit_price: f64,
    pub unit_label: Option<String>,
}

pub async fn list_services(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
) -> AppResult<Json<Vec<ServiceItem>>> {
    let rows: Vec<ServiceItem> = if user.is_admin() {
        sqlx::query_as("SELECT id, landlord_id, property_id, name, service_type, pricing_type, unit_price, unit_label, is_active FROM services ORDER BY name ASC")
            .fetch_all(&state.db)
            .await?
    } else {
        sqlx::query_as("SELECT id, landlord_id, property_id, name, service_type, pricing_type, unit_price, unit_label, is_active FROM services WHERE landlord_id = $1 ORDER BY name ASC")
            .bind(user.landlord_scope())
            .fetch_all(&state.db)
            .await?
    };
    Ok(Json(rows))
}

pub async fn create_service(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Json(req): Json<CreateServiceReq>,
) -> AppResult<Json<ServiceItem>> {
    let row: ServiceItem = sqlx::query_as(
        "INSERT INTO services (landlord_id, property_id, name, service_type, pricing_type, unit_price, unit_label)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         RETURNING id, landlord_id, property_id, name, service_type, pricing_type, unit_price, unit_label, is_active",
    )
    .bind(user.landlord_scope())
    .bind(req.property_id)
    .bind(req.name.trim())
    .bind(req.service_type)
    .bind(req.pricing_type)
    .bind(Decimal::from_f64_retain(req.unit_price).unwrap_or(Decimal::from(0)))
    .bind(req.unit_label.unwrap_or_else(|| "tháng".into()))
    .fetch_one(&state.db)
    .await?;
    Ok(Json(row))
}

pub async fn delete_service(
    State(state): State<AppState>,
    RequireLandlord(_user): RequireLandlord,
    Path(id): Path<Uuid>,
) -> AppResult<Json<serde_json::Value>> {
    let res = sqlx::query("DELETE FROM services WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound("Không tìm thấy dịch vụ".into()));
    }
    Ok(Json(serde_json::json!({ "deleted": true })))
}
