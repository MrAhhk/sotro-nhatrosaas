use augurs_core::{Fit, Predict};
use augurs_ets::AutoETS;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ForecastPoint {
    pub month: String,
    pub predicted_revenue: f64,
    pub predicted_occupancy_pct: f64,
    pub lower_bound: f64,
    pub upper_bound: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ForecastSummary {
    pub model: String,
    pub points: Vec<ForecastPoint>,
    pub expiring_contracts_30d: i64,
    pub note: String,
}

/// Forecasts next `horizon` months of revenue & occupancy using Grafana `augurs-ets` (AutoETS)
/// blended with deterministic expiring-contract impact.
pub fn forecast_revenue_and_occupancy(
    history_months: &[String],
    revenue_series: &[f64],
    current_occupancy_pct: f64,
    total_rooms: i64,
    expiring_contracts_30d: i64,
    horizon: usize,
) -> ForecastSummary {
    let mut model_name = "augurs-AutoETS".to_string();

    let (point_preds, lowers, uppers) = if revenue_series.len() >= 4 {
        let ets = AutoETS::non_seasonal();
        match ets.fit(revenue_series) {
            Ok(fitted) => {
                if let Ok(fc) = fitted.predict(horizon, 0.90) {
                    let lowers = fc.intervals.as_ref().map(|i| i.lower.clone()).unwrap_or_else(|| {
                        fc.point.iter().map(|v| (v * 0.9).max(0.0)).collect()
                    });
                    let uppers = fc.intervals.as_ref().map(|i| i.upper.clone()).unwrap_or_else(|| {
                        fc.point.iter().map(|v| v * 1.1).collect()
                    });
                    (fc.point, lowers, uppers)
                } else {
                    model_name = "linear-trend-fallback".to_string();
                    fallback_linear(revenue_series, horizon)
                }
            }
            Err(_) => {
                model_name = "linear-trend-fallback".to_string();
                fallback_linear(revenue_series, horizon)
            }
        }
    } else {
        model_name = "linear-trend-fallback".to_string();
        fallback_linear(revenue_series, horizon)
    };

    let last_month = history_months
        .last()
        .cloned()
        .unwrap_or_else(|| chrono::Utc::now().format("%Y-%m").to_string());

    // Gentle churn adjustment assuming ~25% of expiring contracts may vacate briefly before re-letting
    let risk_rooms = (expiring_contracts_30d as f64) * 0.25;
    let total_f = (total_rooms.max(1)) as f64;
    let occ_drop_per_month = (risk_rooms / total_f) * 100.0;

    let mut points = Vec::with_capacity(horizon);
    for i in 0..horizon {
        let m = next_month_label(&last_month, (i + 1) as i32);
        let rev = point_preds.get(i).copied().unwrap_or(0.0).max(0.0);
        let lo = lowers.get(i).copied().unwrap_or(rev * 0.9).max(0.0);
        let hi = uppers.get(i).copied().unwrap_or(rev * 1.1).max(rev);
        let occ = (current_occupancy_pct - occ_drop_per_month * ((i + 1) as f64 * 0.5))
            .clamp(0.0, 100.0);

        points.push(ForecastPoint {
            month: m,
            predicted_revenue: rev.round(),
            predicted_occupancy_pct: (occ * 10.0).round() / 10.0,
            lower_bound: lo.round(),
            upper_bound: hi.round(),
        });
    }

    ForecastSummary {
        model: model_name,
        points,
        expiring_contracts_30d,
        note: format!(
            "Dự báo dựa trên {} tháng dữ liệu thực tế kết hợp {} hợp đồng sắp hết hạn trong 30 ngày.",
            revenue_series.len(),
            expiring_contracts_30d
        ),
    }
}

fn fallback_linear(series: &[f64], horizon: usize) -> (Vec<f64>, Vec<f64>, Vec<f64>) {
    if series.is_empty() {
        return (vec![0.0; horizon], vec![0.0; horizon], vec![0.0; horizon]);
    }
    let last = *series.last().unwrap_or(&0.0);
    let slope = if series.len() >= 2 {
        (last - series[0]) / ((series.len() - 1) as f64)
    } else {
        0.0
    };
    let mut pts = Vec::with_capacity(horizon);
    let mut lo = Vec::with_capacity(horizon);
    let mut hi = Vec::with_capacity(horizon);
    for i in 1..=horizon {
        let p = (last + slope * (i as f64)).max(0.0);
        pts.push(p);
        lo.push((p * 0.9).max(0.0));
        hi.push(p * 1.1);
    }
    (pts, lo, hi)
}

fn next_month_label(ym: &str, add_months: i32) -> String {
    let parts: Vec<&str> = ym.split('-').collect();
    if parts.len() != 2 {
        return format!("T+{}", add_months);
    }
    let y: i32 = parts[0].parse().unwrap_or(2026);
    let m: i32 = parts[1].parse().unwrap_or(1);
    let total = y * 12 + (m - 1) + add_months;
    let ny = total / 12;
    let nm = (total % 12) + 1;
    format!("{:04}-{:02}", ny, nm)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_forecast_returns_horizon_points() {
        let months = vec![
            "2026-07".to_string(),
            "2026-08".to_string(),
            "2026-09".to_string(),
            "2026-10".to_string(),
            "2026-11".to_string(),
            "2026-12".to_string(),
        ];
        let rev = vec![48_000_000.0, 49_200_000.0, 50_100_000.0, 51_000_000.0, 52_200_000.0, 53_500_000.0];
        let fc = forecast_revenue_and_occupancy(&months, &rev, 81.2, 16, 3, 3);
        assert_eq!(fc.points.len(), 3);
        assert_eq!(fc.points[0].month, "2027-01");
        assert!(fc.points[0].predicted_revenue > 40_000_000.0);
    }
}
