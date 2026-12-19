mod auth;
mod config;
mod engines;
mod error;
mod models;
mod routes;
mod state;

use axum::{
    http::{header, Method},
    routing::{delete, get, patch, post},
    Json, Router,
};
use config::Config;
use sqlx::postgres::PgPoolOptions;
use state::AppState;
use std::net::SocketAddr;
use tower_http::cors::{Any, CorsLayer};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

async fn health() -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "status": "ok",
        "service": "nhatrosaas-backend",
        "stack": "rust-axum-sqlx-augurs-sqlparser"
    }))
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    dotenvy::dotenv().ok();
    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into()))
        .with(tracing_subscriber::fmt::layer())
        .init();

    let cfg = Config::from_env();
    tracing::info!("Connecting to PostgreSQL...");
    let pool = PgPoolOptions::new()
        .max_connections(10)
        .connect(&cfg.database_url)
        .await?;

    let state = AppState::new(pool, cfg.clone());

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods([Method::GET, Method::POST, Method::PATCH, Method::PUT, Method::DELETE, Method::OPTIONS])
        .allow_headers([header::AUTHORIZATION, header::CONTENT_TYPE]);

    let app = Router::new()
        .route("/api/health", get(health))
        // Auth & Admin
        .route("/api/auth/register", post(routes::auth::register))
        .route("/api/auth/login", post(routes::auth::login))
        .route("/api/auth/me", get(routes::auth::me))
        .route("/api/auth/forgot-password", post(routes::auth::forgot_password))
        .route("/api/auth/reset-password", post(routes::auth::reset_password))
        .route("/api/admin/users", get(routes::admin::list_users))
        .route("/api/admin/users/{id}", patch(routes::admin::update_user))
        .route("/api/admin/stats", get(routes::admin::system_stats))
        // Properties & Floors
        .route("/api/properties", get(routes::properties::list_properties).post(routes::properties::create_property))
        .route("/api/properties/{id}", delete(routes::properties::delete_property))
        .route("/api/properties/{id}/floors", get(routes::properties::list_floors).post(routes::properties::create_floor))
        // Rooms
        .route("/api/rooms", get(routes::rooms::list_rooms).post(routes::rooms::create_room))
        .route("/api/rooms/{id}", patch(routes::rooms::update_room).delete(routes::rooms::delete_room))
        // Tenants
        .route("/api/tenants", get(routes::tenants::list_tenants).post(routes::tenants::create_tenant))
        .route("/api/tenants/{id}", delete(routes::tenants::delete_tenant))
        // Contracts
        .route("/api/contracts", get(routes::contracts::list_contracts).post(routes::contracts::create_contract))
        .route("/api/contracts/expiring", get(routes::contracts::expiring_contracts))
        .route("/api/contracts/{id}/renew", post(routes::contracts::renew_contract))
        .route("/api/contracts/{id}/terminate", post(routes::contracts::terminate_contract))
        // Services
        .route("/api/services", get(routes::services::list_services).post(routes::services::create_service))
        .route("/api/services/{id}", delete(routes::services::delete_service))
        // Meters
        .route("/api/meters", get(routes::meters::list_meters).post(routes::meters::record_meter))
        // Invoices & Payments
        .route("/api/invoices", get(routes::invoices::list_invoices))
        .route("/api/invoices/generate-batch", post(routes::invoices::generate_batch_invoices))
        .route("/api/invoices/{id}/pdf", get(routes::invoices::download_invoice_pdf))
        .route("/api/payments", post(routes::invoices::record_payment))
        // Cashflow
        .route("/api/cashflow", get(routes::cashflow::list_cashflow).post(routes::cashflow::create_cashflow))
        // Maintenance
        .route("/api/maintenance", get(routes::maintenance::list_maintenance).post(routes::maintenance::create_maintenance))
        .route("/api/maintenance/{id}", patch(routes::maintenance::update_maintenance))
        // Notifications + WebSocket
        .route("/api/notifications", get(routes::notifications::list_notifications).post(routes::notifications::broadcast_notification))
        .route("/api/notifications/{id}/read", post(routes::notifications::mark_read))
        .route("/ws/notifications", get(routes::notifications::ws_notifications))
        // Assets
        .route("/api/assets", get(routes::assets::list_assets).post(routes::assets::create_asset))
        .route("/api/assets/{id}", delete(routes::assets::delete_asset))
        // Public listings & Bookings
        .route("/api/public/listings", get(routes::public::list_public_listings))
        .route("/api/public/bookings", post(routes::public::create_public_booking))
        .route("/api/bookings", get(routes::public::list_bookings))
        .route("/api/bookings/{id}", patch(routes::public::update_booking_status))
        // Reports & Exports
        .route("/api/reports/overview", get(routes::reports::reports_overview))
        .route("/api/reports/export/excel", get(routes::reports::export_excel))
        .route("/api/reports/export/pdf", get(routes::reports::export_pdf))
        // AI Endpoints
        .route("/api/ai/anomalies", get(routes::ai::get_anomalies))
        .route("/api/ai/forecast", get(routes::ai::get_forecast))
        .route("/api/ai/sql-execute", post(routes::ai::execute_safe_sql))
        .route("/api/ai/context", get(routes::ai::get_chatbot_context))
        .layer(cors)
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], cfg.port));
    tracing::info!("NhaTroSaaS Rust backend listening on http://{}", addr);
    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;
    Ok(())
}
