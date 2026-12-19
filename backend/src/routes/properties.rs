use crate::{
    auth::RequireLandlord,
    error::{AppError, AppResult},
    models::{Floor, Property},
    state::AppState,
};
use axum::{
    extract::{Path, State},
    Json,
};
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct CreatePropertyReq {
    pub name: String,
    pub address: String,
    pub district: Option<String>,
    pub city: Option<String>,
    pub description: Option<String>,
    pub rules_text: Option<String>,
    pub total_floors: Option<i32>,
}

#[derive(Deserialize)]
pub struct CreateFloorReq {
    pub floor_number: i32,
    pub name: String,
    pub layout_width: Option<i32>,
    pub layout_height: Option<i32>,
}

pub async fn list_properties(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
) -> AppResult<Json<Vec<Property>>> {
    let rows: Vec<Property> = if user.is_admin() {
        sqlx::query_as("SELECT * FROM properties ORDER BY created_at DESC")
            .fetch_all(&state.db)
            .await?
    } else {
        sqlx::query_as(
            "SELECT * FROM properties WHERE landlord_id = $1 ORDER BY created_at DESC",
        )
        .bind(user.landlord_scope())
        .fetch_all(&state.db)
        .await?
    };
    Ok(Json(rows))
}

pub async fn create_property(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Json(req): Json<CreatePropertyReq>,
) -> AppResult<Json<Property>> {
    let total_floors = req.total_floors.unwrap_or(1).max(1);
    let prop: Property = sqlx::query_as(
        "INSERT INTO properties (landlord_id, name, address, district, city, description, rules_text, total_floors)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *",
    )
    .bind(user.landlord_scope())
    .bind(req.name.trim())
    .bind(req.address.trim())
    .bind(req.district)
    .bind(req.city.unwrap_or_else(|| "TP. Hồ Chí Minh".into()))
    .bind(req.description)
    .bind(req.rules_text)
    .bind(total_floors)
    .fetch_one(&state.db)
    .await?;

    // Auto-create floor entries
    for f in 1..=total_floors {
        let _ = sqlx::query(
            "INSERT INTO floors (property_id, floor_number, name) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING",
        )
        .bind(prop.id)
        .bind(f)
        .bind(format!("Tầng {}", f))
        .execute(&state.db)
        .await;
    }

    Ok(Json(prop))
}

pub async fn delete_property(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Path(id): Path<Uuid>,
) -> AppResult<Json<serde_json::Value>> {
    let res = if user.is_admin() {
        sqlx::query("DELETE FROM properties WHERE id = $1")
            .bind(id)
            .execute(&state.db)
            .await?
    } else {
        sqlx::query("DELETE FROM properties WHERE id = $1 AND landlord_id = $2")
            .bind(id)
            .bind(user.landlord_scope())
            .execute(&state.db)
            .await?
    };
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound("Không tìm thấy khu trọ".into()));
    }
    Ok(Json(serde_json::json!({ "deleted": true })))
}

pub async fn list_floors(
    State(state): State<AppState>,
    RequireLandlord(_user): RequireLandlord,
    Path(property_id): Path<Uuid>,
) -> AppResult<Json<Vec<Floor>>> {
    let rows: Vec<Floor> = sqlx::query_as(
        "SELECT * FROM floors WHERE property_id = $1 ORDER BY floor_number ASC",
    )
    .bind(property_id)
    .fetch_all(&state.db)
    .await?;
    Ok(Json(rows))
}

pub async fn create_floor(
    State(state): State<AppState>,
    RequireLandlord(_user): RequireLandlord,
    Path(property_id): Path<Uuid>,
    Json(req): Json<CreateFloorReq>,
) -> AppResult<Json<Floor>> {
    let floor: Floor = sqlx::query_as(
        "INSERT INTO floors (property_id, floor_number, name, layout_width, layout_height)
         VALUES ($1, $2, $3, $4, $5) RETURNING *",
    )
    .bind(property_id)
    .bind(req.floor_number)
    .bind(req.name)
    .bind(req.layout_width.unwrap_or(900))
    .bind(req.layout_height.unwrap_or(420))
    .fetch_one(&state.db)
    .await?;
    Ok(Json(floor))
}
