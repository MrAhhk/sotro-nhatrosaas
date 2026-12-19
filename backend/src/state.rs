use crate::config::Config;
use serde::{Deserialize, Serialize};
use sqlx::PgPool;
use tokio::sync::broadcast;
use uuid::Uuid;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct WsEvent {
    pub id: Uuid,
    pub target_user_id: Option<Uuid>,
    pub landlord_id: Option<Uuid>,
    pub category: String,
    pub title: String,
    pub body: String,
    pub link_url: Option<String>,
    pub created_at: String,
}

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub config: Config,
    pub ws_tx: broadcast::Sender<WsEvent>,
}

impl AppState {
    pub fn new(db: PgPool, config: Config) -> Self {
        let (ws_tx, _) = broadcast::channel(256);
        Self { db, config, ws_tx }
    }

    pub fn broadcast_event(&self, event: WsEvent) {
        let _ = self.ws_tx.send(event);
    }
}
