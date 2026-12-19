use rust_decimal::Decimal;
use rust_decimal_macros_fallback::dec;
use serde::{Deserialize, Serialize};

// Lightweight helper to avoid adding an extra crate just for Decimal literals.
mod rust_decimal_macros_fallback {
    use rust_decimal::Decimal;
    pub fn dec(val: i64) -> Decimal {
        Decimal::from(val)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServiceFeeLine {
    pub name: String,
    pub amount: f64,
}

/// Vietnamese EVN 6-tier household electricity tariff (approx. VND/kWh, before VAT).
pub fn calculate_evn_tiered_electric(kwh: f64) -> f64 {
    if kwh <= 0.0 {
        return 0.0;
    }
    let tiers: &[(f64, f64)] = &[
        (50.0, 1893.0),
        (50.0, 1956.0),
        (100.0, 2271.0),
        (100.0, 2860.0),
        (100.0, 3197.0),
        (f64::INFINITY, 3302.0),
    ];

    let mut remaining = kwh;
    let mut total = 0.0;
    for (limit, rate) in tiers {
        if remaining <= 0.0 {
            break;
        }
        let used = remaining.min(*limit);
        total += used * rate;
        remaining -= used;
    }
    total.round()
}

pub fn calculate_meter_amount(consumption: Decimal, unit_price: Decimal, tiered: bool) -> Decimal {
    if consumption <= dec(0) {
        return dec(0);
    }
    if tiered {
        let kwh: f64 = consumption.to_string().parse().unwrap_or(0.0);
        let amount = calculate_evn_tiered_electric(kwh);
        Decimal::from(amount as i64)
    } else {
        (consumption * unit_price).round()
    }
}

pub fn compute_invoice_totals(
    room_fee: Decimal,
    electric_fee: Decimal,
    water_fee: Decimal,
    services_total: Decimal,
    discount: Decimal,
    paid_amount: Decimal,
) -> (Decimal, Decimal, &'static str) {
    let raw_total = room_fee + electric_fee + water_fee + services_total - discount;
    let total = if raw_total < dec(0) {
        dec(0)
    } else {
        raw_total.round()
    };
    let debt = if paid_amount >= total {
        dec(0)
    } else {
        (total - paid_amount).round()
    };
    let status = if debt == dec(0) {
        "paid"
    } else if paid_amount > dec(0) {
        "partial"
    } else {
        "unpaid"
    };
    (total, debt, status)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_evn_tiered_electric_calculation() {
        assert_eq!(calculate_evn_tiered_electric(0.0), 0.0);
        assert_eq!(calculate_evn_tiered_electric(50.0), 94650.0);
        // 50*1893 + 50*1956 + 20*2271 = 94650 + 97800 + 45420 = 237870
        assert_eq!(calculate_evn_tiered_electric(120.0), 237870.0);
    }

    #[test]
    fn test_invoice_totals_and_status() {
        let (total, debt, status) = compute_invoice_totals(
            Decimal::from(4000000),
            Decimal::from(380000),
            Decimal::from(100000),
            Decimal::from(250000),
            Decimal::from(30000),
            Decimal::from(2000000),
        );
        assert_eq!(total, Decimal::from(4700000));
        assert_eq!(debt, Decimal::from(2700000));
        assert_eq!(status, "partial");

        let (_, debt2, status2) = compute_invoice_totals(
            Decimal::from(3000000),
            Decimal::from(0),
            Decimal::from(0),
            Decimal::from(0),
            Decimal::from(0),
            Decimal::from(3000000),
        );
        assert_eq!(debt2, Decimal::from(0));
        assert_eq!(status2, "paid");
    }
}
