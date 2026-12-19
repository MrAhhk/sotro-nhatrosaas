use crate::{
    auth::{AuthUser, RequireLandlord},
    error::AppResult,
    models::NotificationItem,
    state::{AppState, WsEvent},
};
use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        Path, State,
    },
    response::IntoResponse,
    Json,
};
use futures_util::{SinkExt, StreamExt};
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct BroadcastNotifReq {
    pub category: Option<String>,
    pub title: String,
    pub body: String,
    pub link_url: Option<String>,
}

pub async fn list_notifications(
    State(state): State<AppState>,
    user: AuthUser,
) -> AppResult<Json<Vec<NotificationItem>>> {
    let rows: Vec<NotificationItem> = sqlx::query_as(
        "SELECT id, user_id, landlord_id, category, title, body, link_url, is_read, created_at
         FROM notifications
         WHERE user_id = $1 OR ($2 AND landlord_id = $1) OR user_id IS NULL
         ORDER BY created_at DESC LIMIT 50",
    )
    .bind(user.user_id)
    .bind(user.is_landlord_or_admin())
    .fetch_all(&state.db)
    .await?;
    Ok(Json(rows))
}

pub async fn mark_read(
    State(state): State<AppState>,
    _user: AuthUser,
    Path(id): Path<Uuid>,
) -> AppResult<Json<serde_json::Value>> {
    sqlx::query("UPDATE notifications SET is_read = TRUE WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await?;
    Ok(Json(serde_json::json!({ "read": true })))
}

pub async fn broadcast_notification(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Json(req): Json<BroadcastNotifReq>,
) -> AppResult<Json<NotificationItem>> {
    let category = req.category.unwrap_or_else(|| "rule".into());
    let notif: NotificationItem = sqlx::query_as(
        "INSERT INTO notifications (user_id, landlord_id, category, title, body, link_url)
         VALUES (NULL, $1, $2, $3, $4, $5)
         RETURNING id, user_id, landlord_id, category, title, body, link_url, is_read, created_at",
    )
    .bind(user.landlord_scope())
    .bind(&category)
    .bind(req.title.trim())
    .bind(req.body.trim())
    .bind(req.link_url)
    .fetch_one(&state.db)
    .await?;

    state.broadcast_event(WsEvent {
        id: notif.id,
        target_user_id: None,
        landlord_id: Some(user.landlord_scope()),
        category,
        title: notif.title.clone(),
        body: notif.body.clone(),
        link_url: notif.link_url.clone(),
        created_at: notif.created_at.to_rfc3339(),
    });

    Ok(Json(notif))
}

pub async fn ws_notifications(
    ws: WebSocketUpgrade,
    State(state): State<AppState>,
) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_ws(socket, state))
}

async fn handle_ws(socket: WebSocket, state: AppState) {
    let (mut sender, mut receiver) = socket.split();
    let mut rx = state.ws_tx.subscribe();

    let send_task = tokio::spawn(async move {
        while let Ok(evt) = rx.recv().await {
            if let Ok(text) = serde_json::to_string(&evt) {
                if sender.send(Message::Text(text.into())).await.is_err() {
                    break;
                }
            }
        }
    });

    let recv_task = tokio::spawn(async move {
        while let Some(Ok(msg)) = receiver.next().await {
            if matches!(msg, Message::Close(_)) {
                break;
            }
        }
    });

    tokio::select! {
        _ = send_task => {},
        _ = recv_task => {},
    }
}
