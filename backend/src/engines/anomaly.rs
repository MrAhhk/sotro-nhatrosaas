use augurs_outlier::{MADDetector, OutlierDetector};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AnomalyResult {
    pub is_anomaly: bool,
    pub mom_change_percent: Option<f64>,
    pub detector: String,
    pub reason: Option<String>,
}

/// Hybrid anomaly detector combining:
/// 1. Grafana `augurs-outlier` MAD (Median Absolute Deviation) on historical consumption series.
/// 2. Business rule threshold: > +30% Month-over-Month jump (directly matches assignment prompt).
pub fn detect_meter_anomaly(history: &[f64], latest: f64, unit_label: &str) -> AnomalyResult {
    let prev = history.last().copied();
    let mom_change = prev.and_then(|p| {
        if p > 0.0 {
            Some(((latest - p) / p) * 100.0)
        } else {
            None
        }
    });

    // Rule 1: Direct MoM percentage spike > 30%
    let mom_spike = mom_change.map(|pct| pct > 30.0).unwrap_or(false);

    // Rule 2: Grafana augurs-outlier MAD detector (requires >= 3 data points)
    let mut mad_spike = false;
    if history.len() >= 3 {
        let mut series = history.to_vec();
        series.push(latest);
        if let Ok(detector) = MADDetector::with_sensitivity(0.8) {
            if let Ok(preprocessed) = detector.preprocess(&[series.as_slice()]) {
                if let Ok(outliers) = detector.detect(&preprocessed) {
                    if let Some(last_idx) = series.len().checked_sub(1) {
                        if let Some(result) = outliers.series_results.first() {
                            mad_spike = result
                                .outlier_intervals
                                .intervals
                                .iter()
                                .any(|iv| iv.start <= last_idx && last_idx <= iv.end.unwrap_or(last_idx));
                        }
                    }
                }
            }
        }
    }

    if mom_spike || mad_spike {
        let detector_name = match (mom_spike, mad_spike) {
            (true, true) => "hybrid(augurs-MAD + MoM>30%)",
            (true, false) => "MoM>30%",
            (false, true) => "augurs-MAD",
            (false, false) => "normal",
        };
        let reason = if let (Some(p), Some(pct)) = (prev, mom_change) {
            format!(
                "Tăng {:.1}% so với tháng trước ({:.0} → {:.0} {})",
                pct, p, latest, unit_label
            )
        } else {
            format!(
                "Phát hiện điểm bất thường bằng thuật toán MAD ({:.0} {})",
                latest, unit_label
            )
        };
        AnomalyResult {
            is_anomaly: true,
            mom_change_percent: mom_change.map(|v| (v * 10.0).round() / 10.0),
            detector: detector_name.to_string(),
            reason: Some(reason),
        }
    } else {
        AnomalyResult {
            is_anomaly: false,
            mom_change_percent: mom_change.map(|v| (v * 10.0).round() / 10.0),
            detector: "normal".to_string(),
            reason: None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_detects_thirty_percent_spike() {
        let res = detect_meter_anomaly(&[118.0, 120.0, 122.0, 119.0, 120.0], 190.0, "kWh");
        assert!(res.is_anomaly);
        assert!(res.mom_change_percent.unwrap() > 50.0);
        assert!(res.reason.unwrap().contains("190"));
    }

    #[test]
    fn test_normal_consumption_not_flagged() {
        let res = detect_meter_anomaly(&[100.0, 105.0, 102.0, 98.0, 103.0], 108.0, "kWh");
        assert!(!res.is_anomaly);
    }
}
