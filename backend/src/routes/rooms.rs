use crate::{
    auth::RequireLandlord,
    error::{AppError, AppResult},
    models::Room,
    state::AppState,
};
use axum::{
    extract::{Path, Query, State},
    Json,
};
use rust_decimal::Decimal;
use serde::Deserialize;
use serde_json::Value;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct RoomFilter {
    pub property_id: Option<Uuid>,
    pub floor_id: Option<Uuid>,
    pub status: Option<String>,
    pub q: Option<String>,
}

#[derive(Deserialize)]
pub struct CreateRoomReq {
    pub property_id: Uuid,
    pub floor_id: Uuid,
    pub room_code: String,
    pub area_sqm: Option<f64>,
    pub base_price: f64,
    pub max_occupants: Option<i32>,
    pub status: Option<String>,
    pub pos_x: Option<i32>,
    pub pos_y: Option<i32>,
    pub width: Option<i32>,
    pub height: Option<i32>,
    pub is_listed_public: Option<bool>,
    pub listing_title: Option<String>,
    pub listing_description: Option<String>,
    pub amenities_json: Option<Value>,
}

#[derive(Deserialize)]
pub struct UpdateRoomReq {
    pub room_code: Option<String>,
    pub area_sqm: Option<f64>,
    pub base_price: Option<f64>,
    pub max_occupants: Option<i32>,
    pub status: Option<String>,
    pub is_listed_public: Option<bool>,
    pub listing_title: Option<String>,
    pub listing_description: Option<String>,
    pub amenities_json: Option<Value>,
}

pub async fn list_rooms(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Query(filter): Query<RoomFilter>,
) -> AppResult<Json<Vec<Room>>> {
    let search = filter.q.map(|s| format!("%{}%", s.trim()));
    let rows: Vec<Room> = sqlx::query_as(
        "SELECT r.* FROM rooms r
         JOIN properties p ON p.id = r.property_id
         WHERE ($1 OR p.landlord_id = $2)
           AND ($3::uuid IS NULL OR r.property_id = $3)
           AND ($4::uuid IS NULL OR r.floor_id = $4)
           AND ($5::text IS NULL OR r.status = $5)
           AND ($6::text IS NULL OR r.room_code ILIKE $6 OR COALESCE(r.listing_title,'') ILIKE $6)
         ORDER BY r.room_code ASC",
    )
    .bind(user.is_admin())
    .bind(user.landlord_scope())
    .bind(filter.property_id)
    .bind(filter.floor_id)
    .bind(filter.status)
    .bind(search)
    .fetch_all(&state.db)
    .await?;
    Ok(Json(rows))
}

pub async fn create_room(
    State(state): State<AppState>,
    RequireLandlord(_user): RequireLandlord,
    Json(req): Json<CreateRoomReq>,
) -> AppResult<Json<Room>> {
    let room: Room = sqlx::query_as(
        "INSERT INTO rooms (property_id, floor_id, room_code, area_sqm, base_price, max_occupants, status,
                            pos_x, pos_y, width, height, is_listed_public, listing_title, listing_description, amenities_json)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         RETURNING *",
    )
    .bind(req.property_id)
    .bind(req.floor_id)
    .bind(req.room_code.trim())
    .bind(Decimal::from_f64_retain(req.area_sqm.unwrap_or(25.0)).unwrap_or(Decimal::from(25)))
    .bind(Decimal::from_f64_retain(req.base_price).unwrap_or(Decimal::from(3500000)))
    .bind(req.max_occupants.unwrap_or(2))
    .bind(req.status.unwrap_or_else(|| "available".into()))
    .bind(req.pos_x.unwrap_or(60))
    .bind(req.pos_y.unwrap_or(60))
    .bind(req.width.unwrap_or(230))
    .bind(req.height.unwrap_or(150))
    .bind(req.is_listed_public.unwrap_or(true))
    .bind(req.listing_title)
    .bind(req.listing_description)
    .bind(req.amenities_json.unwrap_or_else(|| serde_json::json!([])))
    .fetch_one(&state.db)
    .await?;
    Ok(Json(room))
}

pub async fn update_room(
    State(state): State<AppState>,
    RequireLandlord(_user): RequireLandlord,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateRoomReq>,
) -> AppResult<Json<Room>> {
    let room: Room = sqlx::query_as(
        "UPDATE rooms
         SET room_code = COALESCE($2, room_code),
             area_sqm = COALESCE($3, area_sqm),
             base_price = COALESCE($4, base_price),
             max_occupants = COALESCE($5, max_occupants),
             status = COALESCE($6, status),
             is_listed_public = COALESCE($7, is_listed_public),
             listing_title = COALESCE($8, listing_title),
             listing_description = COALESCE($9, listing_description),
             amenities_json = COALESCE($10, amenities_json),
             updated_at = NOW()
         WHERE id = $1
         RETURNING *",
    )
    .bind(id)
    .bind(req.room_code)
    .bind(req.area_sqm.and_then(Decimal::from_f64_retain))
    .bind(req.base_price.and_then(Decimal::from_f64_retain))
    .bind(req.max_occupants)
    .bind(req.status)
    .bind(req.is_listed_public)
    .bind(req.listing_title)
    .bind(req.listing_description)
    .bind(req.amenities_json)
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound("Không tìm thấy phòng".into()))?;
    Ok(Json(room))
}

pub async fn delete_room(
    State(state): State<AppState>,
    RequireLandlord(_user): RequireLandlord,
    Path(id): Path<Uuid>,
) -> AppResult<Json<serde_json::Value>> {
    let res = sqlx::query("DELETE FROM rooms WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound("Không tìm thấy phòng".into()));
    }
    Ok(Json(serde_json::json!({ "deleted": true })))
}
