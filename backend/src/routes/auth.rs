use crate::{
    auth::{hash_password, sign_token, verify_password, AuthUser},
    error::{AppError, AppResult},
    models::{PublicUser, UserRow},
    state::AppState,
};
use axum::{extract::State, Json};
use chrono::{Duration, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Deserialize)]
pub struct RegisterReq {
    pub email: String,
    pub password: String,
    pub full_name: String,
    pub phone: Option<String>,
    pub role: Option<String>,
}

#[derive(Deserialize)]
pub struct LoginReq {
    pub email: String,
    pub password: String,
}

#[derive(Deserialize)]
pub struct ForgotPasswordReq {
    pub email: String,
}

#[derive(Deserialize)]
pub struct ResetPasswordReq {
    pub token: String,
    pub new_password: String,
}

#[derive(Serialize)]
pub struct AuthRes {
    pub token: String,
    pub user: PublicUser,
}

pub async fn register(
    State(state): State<AppState>,
    Json(req): Json<RegisterReq>,
) -> AppResult<Json<AuthRes>> {
    if req.password.len() < 6 {
        return Err(AppError::BadRequest("Mật khẩu phải có ít nhất 6 ký tự".into()));
    }
    let role = match req.role.as_deref() {
        Some("tenant") => "tenant",
        _ => "landlord", // Self-registration defaults to landlord; admin cannot be self-assigned
    };
    let hash = hash_password(&req.password)?;

    let user: PublicUser = sqlx::query_as(
        "INSERT INTO users (email, password_hash, full_name, phone, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, email, full_name, phone, role, avatar_url, is_active, created_at",
    )
    .bind(req.email.trim().to_lowercase())
    .bind(hash)
    .bind(req.full_name.trim())
    .bind(req.phone)
    .bind(role)
    .fetch_one(&state.db)
    .await
    .map_err(|e| {
        if e.to_string().contains("duplicate") {
            AppError::Conflict("Email này đã được đăng ký".into())
        } else {
            AppError::Database(e)
        }
    })?;

    let token = sign_token(
        user.id,
        &user.email,
        &user.full_name,
        &user.role,
        &state.config.jwt_secret,
    )?;

    Ok(Json(AuthRes { token, user }))
}

pub async fn login(
    State(state): State<AppState>,
    Json(req): Json<LoginReq>,
) -> AppResult<Json<AuthRes>> {
    let email = req.email.trim().to_lowercase();
    let row: Option<UserRow> = sqlx::query_as(
        "SELECT id, email, password_hash, full_name, phone, role, avatar_url, is_active, created_at
         FROM users WHERE email = $1",
    )
    .bind(&email)
    .fetch_optional(&state.db)
    .await?;

    let user = row.ok_or_else(|| AppError::Unauthorized("Email hoặc mật khẩu không đúng".into()))?;
    if !user.is_active {
        return Err(AppError::Forbidden("Tài khoản đã bị tạm khóa".into()));
    }
    if !verify_password(&req.password, &user.password_hash) {
        return Err(AppError::Unauthorized("Email hoặc mật khẩu không đúng".into()));
    }

    let token = sign_token(
        user.id,
        &user.email,
        &user.full_name,
        &user.role,
        &state.config.jwt_secret,
    )?;

    Ok(Json(AuthRes {
        token,
        user: PublicUser {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            phone: user.phone,
            role: user.role,
            avatar_url: user.avatar_url,
            is_active: user.is_active,
            created_at: user.created_at,
        },
    }))
}

pub async fn me(State(state): State<AppState>, auth: AuthUser) -> AppResult<Json<PublicUser>> {
    let user: PublicUser = sqlx::query_as(
        "SELECT id, email, full_name, phone, role, avatar_url, is_active, created_at
         FROM users WHERE id = $1",
    )
    .bind(auth.user_id)
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound("Tài khoản không tồn tại".into()))?;
    Ok(Json(user))
}

pub async fn forgot_password(
    State(state): State<AppState>,
    Json(req): Json<ForgotPasswordReq>,
) -> AppResult<Json<serde_json::Value>> {
    let token = Uuid::new_v4().to_string();
    let expires = Utc::now() + Duration::hours(1);

    let updated = sqlx::query(
        "UPDATE users SET reset_token = $1, reset_token_expires_at = $2 WHERE email = $3",
    )
    .bind(&token)
    .bind(expires)
    .bind(req.email.trim().to_lowercase())
    .execute(&state.db)
    .await?;

    if updated.rows_affected() > 0 {
        tracing::info!("Password reset token issued for {}", req.email);
    }

    Ok(Json(serde_json::json!({
        "message": "Nếu email tồn tại, mã khôi phục đã được tạo (trong môi trường dev, sử dụng token trả về).",
        "dev_reset_token": if updated.rows_affected() > 0 { Some(token) } else { None }
    })))
}

pub async fn reset_password(
    State(state): State<AppState>,
    Json(req): Json<ResetPasswordReq>,
) -> AppResult<Json<serde_json::Value>> {
    if req.new_password.len() < 6 {
        return Err(AppError::BadRequest("Mật khẩu mới tối thiểu 6 ký tự".into()));
    }
    let hash = hash_password(&req.new_password)?;
    let updated = sqlx::query(
        "UPDATE users
         SET password_hash = $1, reset_token = NULL, reset_token_expires_at = NULL, updated_at = NOW()
         WHERE reset_token = $2 AND reset_token_expires_at > NOW()",
    )
    .bind(hash)
    .bind(req.token.trim())
    .execute(&state.db)
    .await?;

    if updated.rows_affected() == 0 {
        return Err(AppError::BadRequest("Mã khôi phục không hợp lệ hoặc đã hết hạn".into()));
    }

    Ok(Json(serde_json::json!({ "message": "Đặt lại mật khẩu thành công" })))
}
