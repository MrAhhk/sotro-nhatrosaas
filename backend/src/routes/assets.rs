use crate::{
    auth::RequireLandlord,
    error::{AppError, AppResult},
    models::AssetItem,
    state::AppState,
};
use axum::{
    extract::{Path, State},
    Json,
};
use chrono::NaiveDate;
use rust_decimal::Decimal;
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct CreateAssetReq {
    pub room_id: Option<Uuid>,
    pub name: String,
    pub category: String,
    pub serial_number: Option<String>,
    pub purchase_price: Option<f64>,
    pub condition: Option<String>,
    pub handover_status: Option<String>,
    pub handover_date: Option<NaiveDate>,
    pub notes: Option<String>,
}

pub async fn list_assets(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
) -> AppResult<Json<Vec<AssetItem>>> {
    let rows: Vec<AssetItem> = sqlx::query_as(
        "SELECT a.id, a.landlord_id, a.room_id, r.room_code, a.name, a.category, a.serial_number,
                a.purchase_price, a.condition, a.handover_status, a.handover_date, a.notes
         FROM assets a
         LEFT JOIN rooms r ON r.id = a.room_id
         WHERE ($1 OR a.landlord_id = $2)
         ORDER BY a.created_at DESC",
    )
    .bind(user.is_admin())
    .bind(user.landlord_scope())
    .fetch_all(&state.db)
    .await?;
    Ok(Json(rows))
}

pub async fn create_asset(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Json(req): Json<CreateAssetReq>,
) -> AppResult<Json<serde_json::Value>> {
    let id: (Uuid,) = sqlx::query_as(
        "INSERT INTO assets (landlord_id, room_id, name, category, serial_number, purchase_price, condition, handover_status, handover_date, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id",
    )
    .bind(user.landlord_scope())
    .bind(req.room_id)
    .bind(req.name.trim())
    .bind(req.category.trim())
    .bind(req.serial_number)
    .bind(Decimal::from_f64_retain(req.purchase_price.unwrap_or(0.0)).unwrap_or(Decimal::from(0)))
    .bind(req.condition.unwrap_or_else(|| "good".into()))
    .bind(req.handover_status.unwrap_or_else(|| "in_room".into()))
    .bind(req.handover_date)
    .bind(req.notes)
    .fetch_one(&state.db)
    .await?;
    Ok(Json(serde_json::json!({ "id": id.0 })))
}

pub async fn delete_asset(
    State(state): State<AppState>,
    RequireLandlord(_user): RequireLandlord,
    Path(id): Path<Uuid>,
) -> AppResult<Json<serde_json::Value>> {
    let res = sqlx::query("DELETE FROM assets WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound("Không tìm thấy tài sản".into()));
    }
    Ok(Json(serde_json::json!({ "deleted": true })))
}
