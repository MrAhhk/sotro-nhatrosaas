use chrono::{DateTime, NaiveDate, Utc};
use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct UserRow {
    pub id: Uuid,
    pub email: String,
    pub password_hash: String,
    pub full_name: String,
    pub phone: Option<String>,
    pub role: String,
    pub avatar_url: Option<String>,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct PublicUser {
    pub id: Uuid,
    pub email: String,
    pub full_name: String,
    pub phone: Option<String>,
    pub role: String,
    pub avatar_url: Option<String>,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Property {
    pub id: Uuid,
    pub landlord_id: Uuid,
    pub name: String,
    pub address: String,
    pub district: Option<String>,
    pub city: String,
    pub description: Option<String>,
    pub rules_text: Option<String>,
    pub total_floors: i32,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Floor {
    pub id: Uuid,
    pub property_id: Uuid,
    pub floor_number: i32,
    pub name: String,
    pub layout_width: i32,
    pub layout_height: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Room {
    pub id: Uuid,
    pub property_id: Uuid,
    pub floor_id: Uuid,
    pub room_code: String,
    pub area_sqm: Decimal,
    pub base_price: Decimal,
    pub max_occupants: i32,
    pub status: String,
    pub pos_x: i32,
    pub pos_y: i32,
    pub width: i32,
    pub height: i32,
    pub is_listed_public: bool,
    pub listing_title: Option<String>,
    pub listing_description: Option<String>,
    pub amenities_json: Value,
    pub images_json: Value,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Tenant {
    pub id: Uuid,
    pub landlord_id: Uuid,
    pub user_id: Option<Uuid>,
    pub full_name: String,
    pub phone: String,
    pub email: Option<String>,
    pub cccd_number: String,
    pub date_of_birth: Option<NaiveDate>,
    pub hometown: Option<String>,
    pub occupation: Option<String>,
    pub emergency_contact: Option<String>,
    pub notes: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Contract {
    pub id: Uuid,
    pub landlord_id: Uuid,
    pub room_id: Uuid,
    pub tenant_id: Uuid,
    pub contract_code: String,
    pub start_date: NaiveDate,
    pub end_date: NaiveDate,
    pub monthly_rent: Decimal,
    pub deposit_amount: Decimal,
    pub deposit_status: String,
    pub billing_day: i32,
    pub num_occupants: i32,
    pub terms_text: Option<String>,
    pub status: String,
    pub room_code: Option<String>,
    pub tenant_name: Option<String>,
    pub property_name: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct ServiceItem {
    pub id: Uuid,
    pub landlord_id: Uuid,
    pub property_id: Option<Uuid>,
    pub name: String,
    pub service_type: String,
    pub pricing_type: String,
    pub unit_price: Decimal,
    pub unit_label: String,
    pub is_active: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct MeterReading {
    pub id: Uuid,
    pub landlord_id: Uuid,
    pub room_id: Uuid,
    pub room_code: Option<String>,
    pub meter_type: String,
    pub billing_month: String,
    pub old_reading: Decimal,
    pub new_reading: Decimal,
    pub consumption: Decimal,
    pub unit_price: Decimal,
    pub total_amount: Decimal,
    pub meter_image_url: Option<String>,
    pub ocr_raw_value: Option<String>,
    pub ocr_confidence: Option<Decimal>,
    pub is_anomaly: bool,
    pub anomaly_reason: Option<String>,
    pub recorded_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Invoice {
    pub id: Uuid,
    pub landlord_id: Uuid,
    pub contract_id: Uuid,
    pub room_id: Uuid,
    pub tenant_id: Uuid,
    pub invoice_code: String,
    pub billing_month: String,
    pub room_fee: Decimal,
    pub electric_fee: Decimal,
    pub water_fee: Decimal,
    pub service_fees_json: Value,
    pub discount_amount: Decimal,
    pub total_amount: Decimal,
    pub paid_amount: Decimal,
    pub debt_amount: Decimal,
    pub status: String,
    pub due_date: NaiveDate,
    pub notes: Option<String>,
    pub room_code: Option<String>,
    pub tenant_name: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Payment {
    pub id: Uuid,
    pub landlord_id: Uuid,
    pub invoice_id: Uuid,
    pub amount: Decimal,
    pub method: String,
    pub reference_code: Option<String>,
    pub notes: Option<String>,
    pub paid_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CashflowTx {
    pub id: Uuid,
    pub landlord_id: Uuid,
    pub property_id: Option<Uuid>,
    pub tx_type: String,
    pub category: String,
    pub amount: Decimal,
    pub description: String,
    pub reference_id: Option<Uuid>,
    pub transaction_date: NaiveDate,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct MaintenanceRequest {
    pub id: Uuid,
    pub landlord_id: Uuid,
    pub room_id: Uuid,
    pub tenant_id: Option<Uuid>,
    pub room_code: Option<String>,
    pub tenant_name: Option<String>,
    pub title: String,
    pub description: String,
    pub priority: String,
    pub status: String,
    pub estimated_cost: Decimal,
    pub actual_cost: Decimal,
    pub resolved_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct NotificationItem {
    pub id: Uuid,
    pub user_id: Option<Uuid>,
    pub landlord_id: Option<Uuid>,
    pub category: String,
    pub title: String,
    pub body: String,
    pub link_url: Option<String>,
    pub is_read: bool,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct AssetItem {
    pub id: Uuid,
    pub landlord_id: Uuid,
    pub room_id: Option<Uuid>,
    pub room_code: Option<String>,
    pub name: String,
    pub category: String,
    pub serial_number: Option<String>,
    pub purchase_price: Decimal,
    pub condition: String,
    pub handover_status: String,
    pub handover_date: Option<NaiveDate>,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct ViewingBooking {
    pub id: Uuid,
    pub room_id: Uuid,
    pub landlord_id: Uuid,
    pub room_code: Option<String>,
    pub property_name: Option<String>,
    pub visitor_name: String,
    pub visitor_phone: String,
    pub visitor_email: Option<String>,
    pub preferred_time: DateTime<Utc>,
    pub message: Option<String>,
    pub status: String,
    pub created_at: DateTime<Utc>,
}
