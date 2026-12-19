use crate::{
    auth::RequireAdmin,
    error::{AppError, AppResult},
    models::PublicUser,
    state::AppState,
};
use axum::{
    extract::{Path, State},
    Json,
};
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct UpdateUserReq {
    pub role: Option<String>,
    pub is_active: Option<bool>,
}

pub async fn list_users(
    State(state): State<AppState>,
    _admin: RequireAdmin,
) -> AppResult<Json<Vec<PublicUser>>> {
    let users: Vec<PublicUser> = sqlx::query_as(
        "SELECT id, email, full_name, phone, role, avatar_url, is_active, created_at
         FROM users ORDER BY created_at DESC",
    )
    .fetch_all(&state.db)
    .await?;
    Ok(Json(users))
}

pub async fn update_user(
    State(state): State<AppState>,
    _admin: RequireAdmin,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateUserReq>,
) -> AppResult<Json<PublicUser>> {
    let user: PublicUser = sqlx::query_as(
        "UPDATE users
         SET role = COALESCE($2, role),
             is_active = COALESCE($3, is_active),
             updated_at = NOW()
         WHERE id = $1
         RETURNING id, email, full_name, phone, role, avatar_url, is_active, created_at",
    )
    .bind(id)
    .bind(req.role)
    .bind(req.is_active)
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound("Không tìm thấy tài khoản".into()))?;
    Ok(Json(user))
}

pub async fn system_stats(
    State(state): State<AppState>,
    _admin: RequireAdmin,
) -> AppResult<Json<serde_json::Value>> {
    let users_count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM users").fetch_one(&state.db).await?;
    let props_count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM properties").fetch_one(&state.db).await?;
    let rooms_count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM rooms").fetch_one(&state.db).await?;
    let contracts_count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM contracts WHERE status IN ('active','expiring_soon')").fetch_one(&state.db).await?;

    Ok(Json(serde_json::json!({
        "users": users_count.0,
        "properties": props_count.0,
        "rooms": rooms_count.0,
        "active_contracts": contracts_count.0
    })))
}
