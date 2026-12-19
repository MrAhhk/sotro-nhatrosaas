use crate::{
    auth::RequireLandlord,
    error::AppResult,
    models::CashflowTx,
    state::AppState,
};
use axum::{extract::State, Json};
use chrono::NaiveDate;
use rust_decimal::Decimal;
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct CreateCashflowReq {
    pub property_id: Option<Uuid>,
    pub tx_type: String,
    pub category: String,
    pub amount: f64,
    pub description: String,
    pub transaction_date: Option<NaiveDate>,
}

pub async fn list_cashflow(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
) -> AppResult<Json<Vec<CashflowTx>>> {
    let rows: Vec<CashflowTx> = if user.is_admin() {
        sqlx::query_as("SELECT * FROM cashflow_transactions ORDER BY transaction_date DESC, created_at DESC LIMIT 200")
            .fetch_all(&state.db)
            .await?
    } else {
        sqlx::query_as("SELECT * FROM cashflow_transactions WHERE landlord_id = $1 ORDER BY transaction_date DESC, created_at DESC LIMIT 200")
            .bind(user.landlord_scope())
            .fetch_all(&state.db)
            .await?
    };
    Ok(Json(rows))
}

pub async fn create_cashflow(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
    Json(req): Json<CreateCashflowReq>,
) -> AppResult<Json<CashflowTx>> {
    let row: CashflowTx = sqlx::query_as(
        "INSERT INTO cashflow_transactions (landlord_id, property_id, tx_type, category, amount, description, transaction_date)
         VALUES ($1,$2,$3,$4,$5,$6,COALESCE($7, CURRENT_DATE))
         RETURNING *",
    )
    .bind(user.landlord_scope())
    .bind(req.property_id)
    .bind(&req.tx_type)
    .bind(req.category.trim())
    .bind(Decimal::from_f64_retain(req.amount).unwrap_or(Decimal::from(0)))
    .bind(req.description.trim())
    .bind(req.transaction_date)
    .fetch_one(&state.db)
    .await?;
    Ok(Json(row))
}
