use crate::{
    auth::{AuthUser, RequireLandlord},
    error::{AppError, AppResult},
    models::MaintenanceRequest,
    state::{AppState, WsEvent},
};
use axum::{
    extract::{Path, State},
    Json,
};
use rust_decimal::Decimal;
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct CreateMaintenanceReq {
    pub room_id: Uuid,
    pub title: String,
    pub description: String,
    pub priority: Option<String>,
    pub estimated_cost: Option<f64>,
}

#[derive(Deserialize)]
pub struct UpdateMaintenanceReq {
    pub status: Option<String>,
    pub actual_cost: Option<f64>,
}

pub async fn list_maintenance(
    State(state): State<AppState>,
    user: AuthUser,
) -> AppResult<Json<Vec<MaintenanceRequest>>> {
    let rows: Vec<MaintenanceRequest> = if user.is_landlord_or_admin() {
        sqlx::query_as(
            "SELECT m.id, m.landlord_id, m.room_id, m.tenant_id, r.room_code, t.full_name AS tenant_name,
                    m.title, m.description, m.priority, m.status, m.estimated_cost, m.actual_cost,
                    m.resolved_at, m.created_at
             FROM maintenance_requests m
             JOIN rooms r ON r.id = m.room_id
             LEFT JOIN tenants t ON t.id = m.tenant_id
             WHERE ($1 OR m.landlord_id = $2)
             ORDER BY m.created_at DESC",
        )
        .bind(user.is_admin())
        .bind(user.landlord_scope())
        .fetch_all(&state.db)
        .await?
    } else {
        sqlx::query_as(
            "SELECT m.id, m.landlord_id, m.room_id, m.tenant_id, r.room_code, t.full_name AS tenant_name,
                    m.title, m.description, m.priority, m.status, m.estimated_cost, m.actual_cost,
                    m.resolved_at, m.created_at
             FROM maintenance_requests m
             JOIN rooms r ON r.id = m.room_id
             LEFT JOIN tenants t ON t.id = m.tenant_id
             WHERE t.user_id = $1
             ORDER BY m.created_at DESC",
        )
        .bind(user.user_id)
        .fetch_all(&state.db)
        .await?
    };
    Ok(Json(rows))
}

pub async fn create_maintenance(
    State(state): State<AppState>,
    user: AuthUser,
    Json(req): Json<CreateMaintenanceReq>,
) -> AppResult<Json<serde_json::Value>> {
    let prop_row: Option<(Uuid, String)> = sqlx::query_as(
        "SELECT p.landlord_id, r.room_code FROM rooms r JOIN properties p ON p.id = r.property_id WHERE r.id = $1",
    )
    .bind(req.room_id)
    .fetch_optional(&state.db)
    .await?;

    let (landlord_id, room_code) =
        prop_row.ok_or_else(|| AppError::NotFound("Không tìm thấy phòng".into()))?;

    let tenant_id: Option<(Uuid,)> = sqlx::query_as("SELECT id FROM tenants WHERE user_id = $1 LIMIT 1")
        .bind(user.user_id)
        .fetch_optional(&state.db)
        .await?;

    let id: (Uuid,) = sqlx::query_as(
        "INSERT INTO maintenance_requests (landlord_id, room_id, tenant_id, title, description, priority, estimated_cost)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id",
    )
    .bind(landlord_id)
    .bind(req.room_id)
    .bind(tenant_id.map(|t| t.0))
    .bind(req.title.trim())
    .bind(req.description.trim())
    .bind(req.priority.unwrap_or_else(|| "medium".into()))
    .bind(Decimal::from_f64_retain(req.estimated_cost.unwrap_or(0.0)).unwrap_or(Decimal::from(0)))
    .fetch_one(&state.db)
    .await?;

    let notif_id = Uuid::new_v4();
    let title = format!("Yêu cầu sửa chữa phòng {}", room_code);
    let body = req.title.clone();
    let _ = sqlx::query(
        "INSERT INTO notifications (id, user_id, landlord_id, category, title, body, link_url)
         VALUES ($1, $2, $2, 'maintenance', $3, $4, '/dashboard/maintenance')",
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
        category: "maintenance".into(),
        title,
        body,
        link_url: Some("/dashboard/maintenance".into()),
        created_at: chrono::Utc::now().to_rfc3339(),
    });

    Ok(Json(serde_json::json!({ "id": id.0 })))
}

pub async fn update_maintenance(
    State(state): State<AppState>,
    RequireLandlord(_user): RequireLandlord,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateMaintenanceReq>,
) -> AppResult<Json<serde_json::Value>> {
    let resolved_flag = matches!(req.status.as_deref(), Some("resolved") | Some("closed"));
    sqlx::query(
        "UPDATE maintenance_requests
         SET status = COALESCE($2, status),
             actual_cost = COALESCE($3, actual_cost),
             resolved_at = CASE WHEN $4 THEN NOW() ELSE resolved_at END,
             updated_at = NOW()
         WHERE id = $1",
    )
    .bind(id)
    .bind(req.status)
    .bind(req.actual_cost.and_then(Decimal::from_f64_retain))
    .bind(resolved_flag)
    .execute(&state.db)
    .await?;
    Ok(Json(serde_json::json!({ "updated": true })))
}
