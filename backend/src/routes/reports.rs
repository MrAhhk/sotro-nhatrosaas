use crate::{
    auth::RequireLandlord,
    engines::exports::{build_revenue_excel, build_revenue_pdf, ExportReportRow},
    error::AppResult,
    state::AppState,
};
use axum::{
    extract::State,
    http::{header, StatusCode},
    response::IntoResponse,
    Json,
};
use rust_decimal::Decimal;
use serde::Serialize;

#[derive(Serialize)]
pub struct OverviewRes {
    pub total_properties: i64,
    pub total_rooms: i64,
    pub occupied_rooms: i64,
    pub available_rooms: i64,
    pub occupancy_rate: f64,
    pub expiring_contracts_30d: i64,
    pub open_maintenance: i64,
    pub pending_bookings: i64,
    pub total_debt: f64,
    pub total_income_6m: f64,
    pub total_expense_6m: f64,
    pub total_profit_6m: f64,
    pub monthly_series: Vec<ExportReportRow>,
}

async fn load_monthly_series(state: &AppState, is_admin: bool, landlord_id: uuid::Uuid) -> AppResult<Vec<ExportReportRow>> {
    let rows: Vec<(String, Decimal, Decimal)> = sqlx::query_as(
        "SELECT to_char(transaction_date, 'YYYY-MM') AS m,
                COALESCE(SUM(CASE WHEN tx_type = 'income' THEN amount ELSE 0 END), 0) AS income,
                COALESCE(SUM(CASE WHEN tx_type = 'expense' THEN amount ELSE 0 END), 0) AS expense
         FROM cashflow_transactions
         WHERE ($1 OR landlord_id = $2)
         GROUP BY m
         ORDER BY m ASC
         LIMIT 12",
    )
    .bind(is_admin)
    .bind(landlord_id)
    .fetch_all(&state.db)
    .await?;

    let debt_rows: Vec<(String, Decimal)> = sqlx::query_as(
        "SELECT billing_month, COALESCE(SUM(debt_amount), 0)
         FROM invoices
         WHERE ($1 OR landlord_id = $2)
         GROUP BY billing_month",
    )
    .bind(is_admin)
    .bind(landlord_id)
    .fetch_all(&state.db)
    .await?;

    let debt_map: std::collections::HashMap<String, f64> = debt_rows
        .into_iter()
        .map(|(m, d)| (m, d.to_string().parse::<f64>().unwrap_or(0.0)))
        .collect();

    Ok(rows
        .into_iter()
        .map(|(m, inc, exp)| {
            let i = inc.to_string().parse::<f64>().unwrap_or(0.0);
            let e = exp.to_string().parse::<f64>().unwrap_or(0.0);
            let d = debt_map.get(&m).copied().unwrap_or(0.0);
            ExportReportRow {
                month: m,
                income: i,
                expense: e,
                profit: i - e,
                debt: d,
            }
        })
        .collect())
}

pub async fn reports_overview(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
) -> AppResult<Json<OverviewRes>> {
    let is_admin = user.is_admin();
    let lid = user.landlord_scope();

    let total_props: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM properties WHERE ($1 OR landlord_id = $2)")
        .bind(is_admin).bind(lid).fetch_one(&state.db).await?;
    let total_rooms: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM rooms r JOIN properties p ON p.id = r.property_id WHERE ($1 OR p.landlord_id = $2)")
        .bind(is_admin).bind(lid).fetch_one(&state.db).await?;
    let occupied: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM rooms r JOIN properties p ON p.id = r.property_id WHERE ($1 OR p.landlord_id = $2) AND r.status = 'occupied'")
        .bind(is_admin).bind(lid).fetch_one(&state.db).await?;
    let available: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM rooms r JOIN properties p ON p.id = r.property_id WHERE ($1 OR p.landlord_id = $2) AND r.status = 'available'")
        .bind(is_admin).bind(lid).fetch_one(&state.db).await?;
    let expiring: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM contracts WHERE ($1 OR landlord_id = $2) AND status IN ('active','expiring_soon') AND end_date <= CURRENT_DATE + INTERVAL '30 days'")
        .bind(is_admin).bind(lid).fetch_one(&state.db).await?;
    let open_maint: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM maintenance_requests WHERE ($1 OR landlord_id = $2) AND status IN ('open','in_progress')")
        .bind(is_admin).bind(lid).fetch_one(&state.db).await?;
    let pending_book: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM viewing_bookings WHERE ($1 OR landlord_id = $2) AND status = 'pending'")
        .bind(is_admin).bind(lid).fetch_one(&state.db).await?;
    let total_debt_d: (Decimal,) = sqlx::query_as("SELECT COALESCE(SUM(debt_amount), 0) FROM invoices WHERE ($1 OR landlord_id = $2) AND status IN ('unpaid','partial','overdue')")
        .bind(is_admin).bind(lid).fetch_one(&state.db).await?;

    let monthly_series = load_monthly_series(&state, is_admin, lid).await?;
    let total_income_6m: f64 = monthly_series.iter().map(|r| r.income).sum();
    let total_expense_6m: f64 = monthly_series.iter().map(|r| r.expense).sum();
    let occ_rate = if total_rooms.0 > 0 {
        ((occupied.0 as f64 / total_rooms.0 as f64) * 1000.0).round() / 10.0
    } else {
        0.0
    };

    Ok(Json(OverviewRes {
        total_properties: total_props.0,
        total_rooms: total_rooms.0,
        occupied_rooms: occupied.0,
        available_rooms: available.0,
        occupancy_rate: occ_rate,
        expiring_contracts_30d: expiring.0,
        open_maintenance: open_maint.0,
        pending_bookings: pending_book.0,
        total_debt: total_debt_d.0.to_string().parse().unwrap_or(0.0),
        total_income_6m,
        total_expense_6m,
        total_profit_6m: total_income_6m - total_expense_6m,
        monthly_series,
    }))
}

pub async fn export_excel(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
) -> AppResult<impl IntoResponse> {
    let rows = load_monthly_series(&state, user.is_admin(), user.landlord_scope()).await?;
    let bytes = build_revenue_excel(&rows, "Bao cao Doanh thu - Chi phi - Cong no (NhaTroSaaS)")?;
    Ok((
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet".to_string()),
            (header::CONTENT_DISPOSITION, "attachment; filename=\"bao-cao-nhatrosaas.xlsx\"".to_string()),
        ],
        bytes,
    ))
}

pub async fn export_pdf(
    State(state): State<AppState>,
    RequireLandlord(user): RequireLandlord,
) -> AppResult<impl IntoResponse> {
    let rows = load_monthly_series(&state, user.is_admin(), user.landlord_scope()).await?;
    let bytes = build_revenue_pdf(&rows, "BAO CAO TAI CHINH NHATROSAAS")?;
    Ok((
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "application/pdf".to_string()),
            (header::CONTENT_DISPOSITION, "attachment; filename=\"bao-cao-nhatrosaas.pdf\"".to_string()),
        ],
        bytes,
    ))
}
