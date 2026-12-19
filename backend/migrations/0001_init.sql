-- NhaTroSaaS Initial Schema (PostgreSQL 16)
-- Covers all 14 core modules + 7 advanced features + 5 AI features

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 1. Users & RBAC (Admin, Landlord, Tenant)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(30),
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'landlord', 'tenant')),
    avatar_url TEXT,
    reset_token VARCHAR(128),
    reset_token_expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Properties (Khu trọ / Tòa nhà)
CREATE TABLE IF NOT EXISTS properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    district VARCHAR(100),
    city VARCHAR(100) NOT NULL DEFAULT 'TP. Hồ Chí Minh',
    description TEXT,
    rules_text TEXT,
    total_floors INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Floors (Tầng & kích thước mặt bằng SVG)
CREATE TABLE IF NOT EXISTS floors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    floor_number INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    layout_width INT NOT NULL DEFAULT 900,
    layout_height INT NOT NULL DEFAULT 500,
    UNIQUE(property_id, floor_number)
);

-- 4. Rooms (Phòng trọ + tọa độ sơ đồ SVG + tin đăng công khai)
CREATE TABLE IF NOT EXISTS rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    floor_id UUID NOT NULL REFERENCES floors(id) ON DELETE CASCADE,
    room_code VARCHAR(50) NOT NULL,
    area_sqm NUMERIC(8,2) NOT NULL DEFAULT 25.00,
    base_price NUMERIC(14,2) NOT NULL DEFAULT 3500000.00,
    max_occupants INT NOT NULL DEFAULT 2,
    status VARCHAR(20) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'maintenance', 'reserved')),
    pos_x INT NOT NULL DEFAULT 40,
    pos_y INT NOT NULL DEFAULT 40,
    width INT NOT NULL DEFAULT 190,
    height INT NOT NULL DEFAULT 140,
    is_listed_public BOOLEAN NOT NULL DEFAULT TRUE,
    listing_title VARCHAR(255),
    listing_description TEXT,
    amenities_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    images_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(property_id, room_code)
);

CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status);
CREATE INDEX IF NOT EXISTS idx_rooms_public ON rooms(is_listed_public, status);
CREATE INDEX IF NOT EXISTS idx_rooms_code_trgm ON rooms USING gin (room_code gin_trgm_ops);

-- 5. Tenants (Người thuê)
CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    cccd_number VARCHAR(30) NOT NULL,
    date_of_birth DATE,
    hometown VARCHAR(255),
    occupation VARCHAR(150),
    emergency_contact VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Contracts (Hợp đồng & tiền cọc)
CREATE TABLE IF NOT EXISTS contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    contract_code VARCHAR(60) NOT NULL UNIQUE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    monthly_rent NUMERIC(14,2) NOT NULL,
    deposit_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    deposit_status VARCHAR(20) NOT NULL DEFAULT 'held' CHECK (deposit_status IN ('pending', 'held', 'refunded', 'forfeited')),
    billing_day INT NOT NULL DEFAULT 5 CHECK (billing_day BETWEEN 1 AND 28),
    num_occupants INT NOT NULL DEFAULT 1,
    terms_text TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expiring_soon', 'expired', 'terminated')),
    terminated_at TIMESTAMPTZ,
    settlement_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contracts_end_date ON contracts(end_date, status);
CREATE INDEX IF NOT EXISTS idx_contracts_room ON contracts(room_id);

-- 7. Services (Dịch vụ: điện, nước, internet, giữ xe, vệ sinh)
CREATE TABLE IF NOT EXISTS services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    service_type VARCHAR(30) NOT NULL CHECK (service_type IN ('electric', 'water', 'internet', 'parking', 'trash', 'cleaning', 'other')),
    pricing_type VARCHAR(30) NOT NULL CHECK (pricing_type IN ('fixed', 'tiered_electric', 'per_unit', 'per_person')),
    unit_price NUMERIC(14,2) NOT NULL DEFAULT 0,
    unit_label VARCHAR(30) NOT NULL DEFAULT 'tháng',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Meter Readings (Chỉ số điện nước theo tháng + OCR + Anomaly Detection)
CREATE TABLE IF NOT EXISTS meter_readings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    meter_type VARCHAR(20) NOT NULL CHECK (meter_type IN ('electric', 'water')),
    billing_month VARCHAR(7) NOT NULL, -- Format YYYY-MM
    old_reading NUMERIC(12,2) NOT NULL,
    new_reading NUMERIC(12,2) NOT NULL,
    consumption NUMERIC(12,2) NOT NULL,
    unit_price NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    meter_image_url TEXT,
    ocr_raw_value TEXT,
    ocr_confidence NUMERIC(5,2),
    is_anomaly BOOLEAN NOT NULL DEFAULT FALSE,
    anomaly_reason TEXT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(room_id, meter_type, billing_month),
    CHECK (new_reading >= old_reading)
);

CREATE INDEX IF NOT EXISTS idx_meters_month ON meter_readings(billing_month, meter_type);

-- 9. Invoices (Hóa đơn hàng tháng & công nợ)
CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    contract_id UUID NOT NULL REFERENCES contracts(id) ON DELETE RESTRICT,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    invoice_code VARCHAR(60) NOT NULL UNIQUE,
    billing_month VARCHAR(7) NOT NULL,
    room_fee NUMERIC(14,2) NOT NULL DEFAULT 0,
    electric_fee NUMERIC(14,2) NOT NULL DEFAULT 0,
    water_fee NUMERIC(14,2) NOT NULL DEFAULT 0,
    service_fees_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    debt_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'partial', 'paid', 'overdue')),
    due_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(room_id, billing_month)
);

CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status, billing_month);

-- 10. Payments (Thanh toán)
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    method VARCHAR(30) NOT NULL CHECK (method IN ('cash', 'bank_transfer', 'momo', 'vnpay', 'vietqr')),
    reference_code VARCHAR(100),
    notes TEXT,
    paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Cashflow Transactions (Thu chi)
CREATE TABLE IF NOT EXISTS cashflow_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
    tx_type VARCHAR(15) NOT NULL CHECK (tx_type IN ('income', 'expense')),
    category VARCHAR(80) NOT NULL,
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    description TEXT NOT NULL,
    reference_id UUID,
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cashflow_date ON cashflow_transactions(transaction_date, tx_type);

-- 12. Maintenance Requests (Sự cố & sửa chữa)
CREATE TABLE IF NOT EXISTS maintenance_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
    estimated_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
    actual_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Notifications (Thông báo thời gian thực)
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    landlord_id UUID REFERENCES users(id) ON DELETE CASCADE,
    category VARCHAR(30) NOT NULL CHECK (category IN ('invoice', 'maintenance', 'contract_expiry', 'anomaly', 'rule', 'booking', 'system')),
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    link_url VARCHAR(255),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

-- 14. Assets (Tài sản & thiết bị bàn giao)
CREATE TABLE IF NOT EXISTS assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    room_id UUID REFERENCES rooms(id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(80) NOT NULL,
    serial_number VARCHAR(100),
    purchase_price NUMERIC(14,2) NOT NULL DEFAULT 0,
    condition VARCHAR(20) NOT NULL DEFAULT 'good' CHECK (condition IN ('new', 'good', 'fair', 'damaged')),
    handover_status VARCHAR(20) NOT NULL DEFAULT 'in_room' CHECK (handover_status IN ('in_room', 'in_storage', 'repairing')),
    handover_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Viewing Bookings (Đặt lịch xem phòng trực tuyến)
CREATE TABLE IF NOT EXISTS viewing_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    visitor_name VARCHAR(255) NOT NULL,
    visitor_phone VARCHAR(30) NOT NULL,
    visitor_email VARCHAR(255),
    preferred_time TIMESTAMPTZ NOT NULL,
    message TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. AI Chat Sessions & Messages
CREATE TABLE IF NOT EXISTS ai_chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    mode VARCHAR(20) NOT NULL DEFAULT 'chatbot' CHECK (mode IN ('chatbot', 'nl2sql')),
    title VARCHAR(255) NOT NULL DEFAULT 'Cuộc trò chuyện mới',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES ai_chat_sessions(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    sql_query TEXT,
    metadata_json JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
