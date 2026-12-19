use crate::{
    auth::RequireLandlord,
    error::{AppError, AppResult},
    models::ViewingBooking,
    state::{AppState, WsEvent},
};
use axum::{
    extract::{Path, Query, State},
    Json,
};
use chrono::{DateTime, Utc};
use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct ListingQuery {
    pub q: Option<String>,
    pub district: Option<String>,
    pub max_price: Option<f64>,
}

#[derive(Serialize, FromRow)]
pub struct PublicListing {
    pub id: Uuid,
    pub property_id: Uuid,
    pub property_name: String,
    pub address: String,
    pub district: Option<String>,
    pub room_code: String,
    pub area_sqm: Decimal,
    pub base_price: Decimal,
    pub max_occupants: i32,
    pub status: String,
    pub listing_title: Option<String>,
    pub listing_description: Option<String>,
    pub amenities_json: Value,
}

#[derive(Deserialize)]
pub struct CreateBookingReq {
    pub room_id: Uuid,
    pub visitor_name: String,
    pub visitor_phone: String,
    pub visitor_email: Option<String>,
    pub preferred_time: DateTime<Utc>,
    pub message: Option<String>,
}

#[derive(Deserialize)]
pub struct UpdateBookingStatusReq {
    pub status: String,
}

pub async fn list_public_listings(
    State(state): State<AppState>,
    Query(q): Query<ListingQuery>,
) -> AppResult<Json<Vec<PublicListing>>> {
    let search = q.q.map(|s| format!("%{}%", s.trim()));
    let rows: Vec<PublicListing> = sqlx::query_as(
        "SELECT r.id, r.property_id, p.name AS property_name, p.address, p.district,
                r.room_code, r.area_sqm, r.base_price, r.max_occupants, r.status,
                r.listing_title, r.listing_description, r.amenities_json
         FROM rooms r
         JOIN properties p ON p.id = r.property_id
         WHERE r.is_listed_public = TRUE AND r.status = 'available'
           AND ($1::text IS NULL OR COALESCE(r.listing_title,'') ILIKE $1 OR r.room_code ILIKE $1 OR p.name ILIKE $1)
           AND ($2::text IS NULL OR p.district = $2)
           AND ($3::numeric IS NULL OR r.base_price <= $3)
         ORDER BY r.base_price ASC",
    )
    .bind(search)
    .bind(q.district)
    .bind(q.max_price.and_then(Decimal::from_f64_retain))
    .fetch_all(&state.db)
    .await?;
    Ok(Json(rows))
}

pub async fn create_public_booking(
    State(state): State<AppState>,
    Json(req): Json<CreateBookingReq>,
) -> AppResult<Json<serde_json::Value>> {
    let info: Option<(Uuid, String)> = sqlx::query_as(
        "SELECT p.landlord_id, r.room_code FROM rooms r JOIN properties p ON p.id = r.property_id WHERE r.id = $1",
    )
    .bind(req.room_id)
    .fetch_optional(&state.db)
    .await?;

    let (landlord_id, room_code) =
        info.ok_or_else(|| AppError::NotFound("Không tìm thấy phòng".into()))?;

    let id: (Uuid,) = sqlx::query_as(
        "INSERT INTO viewing_bookings (room_id, landlord_id, visitor_name, visitor_phone, visitor_email, preferred_time, message)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id",
    )
    .bind(req.room_id)
    .bind(landlord_id)
    .bind(req.visitor_name.trim())
    .bind(req.visitor_phone.trim())
    .bind(req.visitor_email)
    .bind(req.preferred_time)
    .bind(req.message)
    .fetch_one(&state.db)
    .await?;

    let notif_id = Uuid::new_v4();
    let title = format!("Lịch xem phòng mới: {}", room_code);
    let body = format!("{} ({}) muốn hẹn xem phòng.", req.visitor_name, req.visitor_phone);
    let _ = sqlx::query(
        "INSERT INTO notifications (id, user_id, landlord_id, category, title, body, link_url)
         VALUES ($1, $2, $2, 'booking', $3, $4, '/dashboard/bookings')",
    )
    .bind(notif_id)
    .bind(landlord_id)
    .bind(&title)
    .bind(&body)
    .execute(&state.db)
    .await;

    state.broadcast_event(WsEvent {
        id: notif_id,
        target_user_id: Some(landlord_id),
        landlord_id: Some(landlord_id),
        category: "booking".into(),
        title,
        body,
        link_url: Some("/dashboard/bookings".into()),
        created_at: Utc::now().to_rfc3339(),
    });

    Ok(Json(serde_json::json!({ "id": id.0, "message": "Đặt lịch xem phòng thành công!" })))
}

pub async fn list_bookings(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
) -> AppResult<Json<Vec<ViewingBooking>>> {
    let rows: Vec<ViewingBooking> = sqlx::query_as(
        "SELECT b.id, b.room_id, b.landlord_id, r.room_code, p.name AS property_name,
                b.visitor_name, b.visitor_phone, b.visitor_email, b.preferred_time,
                b.message, b.status, b.created_at
         FROM viewing_bookings b
         JOIN rooms r ON r.id = b.room_id
         JOIN properties p ON p.id = r.property_id
         WHERE ($1 OR b.landlord_id = $2)
         ORDER BY b.created_at DESC",
    )
    .bind(user.is_admin())
    .bind(user.landlord_scope())
    .fetch_all(&state.db)
    .await?;
    Ok(Json(rows))
}

pub async fn update_booking_status(
    State(state): State<AppState>,
    RequireLandlord(_user): RequireLandlord,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateBookingStatusReq>,
) -> AppResult<Json<serde_json::Value>> {
    sqlx::query("UPDATE viewing_bookings SET status = $2 WHERE id = $1")
        .bind(id)
        .bind(&req.status)
        .execute(&state.db)
        .await?;
    Ok(Json(serde_json::json!({ "updated": true })))
}
