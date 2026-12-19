-- NhaTroSaaS Rich Vietnamese Seed Data
-- Default demo password for all accounts: Demo@123456
-- (Argon2id hash verified by backend unit test)

DO $$
DECLARE
    v_admin_id UUID := '00000000-0000-0000-0000-000000000001';
    v_landlord_id UUID := '00000000-0000-0000-0000-000000000002';
    v_tu1 UUID := '00000000-0000-0000-0000-000000000011';
    v_tu2 UUID := '00000000-0000-0000-0000-000000000012';
    v_tu3 UUID := '00000000-0000-0000-0000-000000000013';
    v_tu4 UUID := '00000000-0000-0000-0000-000000000014';
    v_tu5 UUID := '00000000-0000-0000-0000-000000000015';
    v_tu6 UUID := '00000000-0000-0000-0000-000000000016';

    v_pw TEXT := '$argon2id$v=19$m=19456,t=2,p=1$c2FsdG5oYXRyb3NhYXM$PLACEHOLDER_UPDATED_IN_SEED_TEST';

    v_prop1 UUID := '10000000-0000-0000-0000-000000000001';
    v_prop2 UUID := '10000000-0000-0000-0000-000000000002';

    v_p1_f1 UUID := '11000000-0000-0000-0000-000000000001';
    v_p1_f2 UUID := '11000000-0000-0000-0000-000000000002';
    v_p1_f3 UUID := '11000000-0000-0000-0000-000000000003';
    v_p2_f1 UUID := '11000000-0000-0000-0000-000000000011';
    v_p2_f2 UUID := '11000000-0000-0000-0000-000000000012';
    v_p2_f3 UUID := '11000000-0000-0000-0000-000000000013';

    v_r101 UUID := '20000000-0000-0000-0000-000000000101';
    v_r102 UUID := '20000000-0000-0000-0000-000000000102';
    v_r103 UUID := '20000000-0000-0000-0000-000000000103';
    v_r201 UUID := '20000000-0000-0000-0000-000000000201';
    v_r202 UUID := '20000000-0000-0000-0000-000000000202';
    v_r203 UUID := '20000000-0000-0000-0000-000000000203';
    v_r301 UUID := '20000000-0000-0000-0000-000000000301';
    v_r302 UUID := '20000000-0000-0000-0000-000000000302';

    v_rb101 UUID := '20000000-0000-0000-0000-000000001101';
    v_rb102 UUID := '20000000-0000-0000-0000-000000001102';
    v_rb103 UUID := '20000000-0000-0000-0000-000000001103';
    v_rb201 UUID := '20000000-0000-0000-0000-000000001201';
    v_rb202 UUID := '20000000-0000-0000-0000-000000001202';
    v_rb203 UUID := '20000000-0000-0000-0000-000000001203';
    v_rb301 UUID := '20000000-0000-0000-0000-000000001301';
    v_rb302 UUID := '20000000-0000-0000-0000-000000001302';

    v_t1 UUID := '30000000-0000-0000-0000-000000000001';
    v_t2 UUID := '30000000-0000-0000-0000-000000000002';
    v_t3 UUID := '30000000-0000-0000-0000-000000000003';
    v_t4 UUID := '30000000-0000-0000-0000-000000000004';
    v_t5 UUID := '30000000-0000-0000-0000-000000000005';
    v_t6 UUID := '30000000-0000-0000-0000-000000000006';
    v_t7 UUID := '30000000-0000-0000-0000-000000000007';
    v_t8 UUID := '30000000-0000-0000-0000-000000000008';
    v_t9 UUID := '30000000-0000-0000-0000-000000000009';
    v_t10 UUID := '30000000-0000-0000-0000-000000000010';
    v_t11 UUID := '30000000-0000-0000-0000-000000000011';

    v_c1 UUID := '40000000-0000-0000-0000-000000000001';
    v_c2 UUID := '40000000-0000-0000-0000-000000000002';
    v_c3 UUID := '40000000-0000-0000-0000-000000000003';
    v_c4 UUID := '40000000-0000-0000-0000-000000000004';
    v_c5 UUID := '40000000-0000-0000-0000-000000000005';
    v_c6 UUID := '40000000-0000-0000-0000-000000000006';
    v_c7 UUID := '40000000-0000-0000-0000-000000000007';
    v_c8 UUID := '40000000-0000-0000-0000-000000000008';
    v_c9 UUID := '40000000-0000-0000-0000-000000000009';
    v_c10 UUID := '40000000-0000-0000-0000-000000000010';
    v_c11 UUID := '40000000-0000-0000-0000-000000000011';

    v_m TEXT;
    v_idx INT;
    v_base_elec NUMERIC;
    v_new_elec NUMERIC;
    v_inv_id UUID;
    v_due DATE;
    v_paid NUMERIC;
    v_debt NUMERIC;
    v_status TEXT;
BEGIN
    IF EXISTS (SELECT 1 FROM users WHERE email = 'admin@nhatrosaas.vn') THEN
        RETURN;
    END IF;

    -- Users
    INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES
    (v_admin_id, 'admin@nhatrosaas.vn', v_pw, 'Nguyễn Quản Trị', '0901000001', 'admin'),
    (v_landlord_id, 'chutro@nhatrosaas.vn', v_pw, 'Trần Minh Quang', '0908888999', 'landlord'),
    (v_tu1, 'nguoithue1@nhatrosaas.vn', v_pw, 'Lê Hoàng Nam', '0912000101', 'tenant'),
    (v_tu2, 'nguoithue2@nhatrosaas.vn', v_pw, 'Phạm Thị Mai', '0912000102', 'tenant'),
    (v_tu3, 'nguoithue3@nhatrosaas.vn', v_pw, 'Võ Đức Anh', '0912000103', 'tenant'),
    (v_tu4, 'nguoithue4@nhatrosaas.vn', v_pw, 'Đặng Thu Hà', '0912000104', 'tenant'),
    (v_tu5, 'nguoithue5@nhatrosaas.vn', v_pw, 'Bùi Quốc Bảo', '0912000105', 'tenant'),
    (v_tu6, 'nguoithue6@nhatrosaas.vn', v_pw, 'Hoàng Ngọc Lan', '0912000106', 'tenant');

    -- Properties
    INSERT INTO properties (id, landlord_id, name, address, district, city, description, rules_text, total_floors) VALUES
    (v_prop1, v_landlord_id, 'Khu Trọ Ánh Dương', '142 Nguyễn Thị Thập', 'Quận 7', 'TP. Hồ Chí Minh',
     'Khu căn hộ dịch vụ mini gần ĐH Tôn Đức Thắng, giờ giấc tự do, cửa vân tay 24/7.',
     'Giữ yên tĩnh sau 23:00. Không nuôi thú cưng lớn. Đóng tiền phòng trước ngày 05 hàng tháng. Phân loại rác đúng nơi quy định. Khách ở lại qua đêm cần báo trước quản lý.', 3),
    (v_prop2, v_landlord_id, 'Nhà Trọ Xanh Thủ Đức', '58 Võ Văn Ngân', 'TP. Thủ Đức', 'TP. Hồ Chí Minh',
     'Phòng trọ mới xây có ban công thoáng mát, gần Làng Đại Học & Vincom Thủ Đức.',
     'Cửa cổng đóng vân tay, không chia sẻ mã khóa. Để xe đúng vạch quy định. Không sử dụng bếp gas mini trong phòng kín.', 3);

    -- Floors
    INSERT INTO floors (id, property_id, floor_number, name, layout_width, layout_height) VALUES
    (v_p1_f1, v_prop1, 1, 'Tầng 1', 900, 420),
    (v_p1_f2, v_prop1, 2, 'Tầng 2', 900, 420),
    (v_p1_f3, v_prop1, 3, 'Tầng 3', 900, 420),
    (v_p2_f1, v_prop2, 1, 'Tầng 1', 900, 420),
    (v_p2_f2, v_prop2, 2, 'Tầng 2', 900, 420),
    (v_p2_f3, v_prop2, 3, 'Tầng 3', 900, 420);

    -- Rooms (16 rooms across 2 properties, clean SVG positions)
    INSERT INTO rooms (id, property_id, floor_id, room_code, area_sqm, base_price, max_occupants, status, pos_x, pos_y, width, height, is_listed_public, listing_title, listing_description, amenities_json) VALUES
    (v_r101, v_prop1, v_p1_f1, 'A101', 26, 3800000, 2, 'occupied', 60, 60, 230, 150, FALSE, 'Phòng A101 có gác lửng', 'Full nội thất cơ bản, gần cửa ra vào.', '["Máy lạnh","Tủ lạnh","Wifi","WC riêng","Gác lửng"]'::jsonb),
    (v_r102, v_prop1, v_p1_f1, 'A102', 28, 4200000, 2, 'occupied', 330, 60, 230, 150, FALSE, 'Phòng A102 ban công thoáng', 'Ban công hướng Đông đón nắng sáng.', '["Máy lạnh","Tủ lạnh","Ban công","Wifi","WC riêng"]'::jsonb),
    (v_r103, v_prop1, v_p1_f1, 'A103', 24, 3500000, 2, 'available', 600, 60, 230, 150, TRUE, 'Studio A103 mới sơn sửa - Quận 7', 'Phòng sạch đẹp, máy lạnh Inverter, cửa vân tay 24/7, sẵn sàng dọn vào ngay.', '["Máy lạnh","Wifi","WC riêng","Cửa vân tay","Hầm xe"]'::jsonb),
    (v_r201, v_prop1, v_p1_f2, 'A201', 30, 4500000, 3, 'occupied', 60, 60, 230, 150, FALSE, 'Phòng A201 rộng rãi cho 2-3 người', 'Có bàn làm việc và tủ quần áo lớn.', '["Máy lạnh","Tủ lạnh","Máy nước nóng","Wifi","Bàn làm việc"]'::jsonb),
    (v_r202, v_prop1, v_p1_f2, 'A202', 28, 4200000, 2, 'occupied', 330, 60, 230, 150, FALSE, 'Phòng A202 full nội thất', 'Yên tĩnh, phù hợp người đi làm.', '["Máy lạnh","Tủ lạnh","Giường nệm","Wifi","WC riêng"]'::jsonb),
    (v_r203, v_prop1, v_p1_f2, 'A203', 25, 3900000, 2, 'maintenance', 600, 60, 230, 150, FALSE, 'Phòng A203 đang bảo trì', 'Đang thay mới máy lạnh và sơn tường.', '["Máy lạnh","Wifi","WC riêng"]'::jsonb),
    (v_r301, v_prop1, v_p1_f3, 'A301', 32, 4800000, 3, 'occupied', 60, 60, 230, 150, FALSE, 'Phòng A301 sân thượng thoáng mát', 'View thoáng, có máy giặt riêng.', '["Máy lạnh","Tủ lạnh","Máy giặt riêng","Ban công","Wifi"]'::jsonb),
    (v_r302, v_prop1, v_p1_f3, 'A302', 27, 4300000, 2, 'available', 330, 60, 230, 150, TRUE, 'Phòng A302 view thành phố - Full nội thất', 'Tầng 3 cực kỳ yên tĩnh, đầy đủ máy lạnh, tủ lạnh, bàn làm việc.', '["Máy lạnh","Tủ lạnh","Ban công","Máy nước nóng","Wifi"]'::jsonb),

    (v_rb101, v_prop2, v_p2_f1, 'B101', 25, 3200000, 2, 'occupied', 60, 60, 230, 150, FALSE, 'Phòng B101 gần cổng', 'Thuận tiện đi lại, bãi xe rộng.', '["Máy lạnh","Wifi","WC riêng","Bãi xe"]'::jsonb),
    (v_rb102, v_prop2, v_p2_f1, 'B102', 25, 3200000, 2, 'occupied', 330, 60, 230, 150, FALSE, 'Phòng B102 thoáng mát', 'Phòng mới sơn, cửa sổ lớn.', '["Máy lạnh","Wifi","WC riêng","Cửa sổ lớn"]'::jsonb),
    (v_rb103, v_prop2, v_p2_f1, 'B103', 24, 3000000, 2, 'reserved', 600, 60, 230, 150, FALSE, 'Phòng B103 đã giữ chỗ', 'Khách đã cọc giữ phòng đầu tháng sau.', '["Quạt trần","Wifi","WC riêng"]'::jsonb),
    (v_rb201, v_prop2, v_p2_f2, 'B201', 28, 3600000, 2, 'occupied', 60, 60, 230, 150, FALSE, 'Phòng B201 có ban công', 'Khu vực nấu ăn riêng tiện lợi.', '["Máy lạnh","Ban công","Kệ bếp","Wifi","WC riêng"]'::jsonb),
    (v_rb202, v_prop2, v_p2_f2, 'B202', 28, 3600000, 2, 'occupied', 330, 60, 230, 150, FALSE, 'Phòng B202 sáng sủa', 'Gần ĐH Ngân Hàng và Vincom Thủ Đức.', '["Máy lạnh","Tủ quần áo","Wifi","WC riêng"]'::jsonb),
    (v_rb203, v_prop2, v_p2_f2, 'B203', 26, 3400000, 2, 'available', 600, 60, 230, 150, TRUE, 'Phòng B203 ban công thoáng - Thủ Đức', 'Cách Vincom Thủ Đức 3 phút, phù hợp sinh viên và nhân viên văn phòng.', '["Máy lạnh","Ban công","Wifi","WC riêng","Camera 24/7"]'::jsonb),
    (v_rb301, v_prop2, v_p2_f3, 'B301', 30, 3900000, 3, 'occupied', 60, 60, 230, 150, FALSE, 'Phòng B301 gia đình nhỏ', 'Không gian rộng rãi, thoáng đãng.', '["Máy lạnh","Tủ lạnh","Kệ bếp","Ban công","Wifi"]'::jsonb),
    (v_rb302, v_prop2, v_p2_f3, 'B302', 27, 3500000, 2, 'occupied', 330, 60, 230, 150, FALSE, 'Phòng B302 view cây xanh', 'Không khí trong lành, ít ồn.', '["Máy lạnh","Cửa sổ lớn","Wifi","WC riêng"]'::jsonb);

    -- Services
    INSERT INTO services (landlord_id, property_id, name, service_type, pricing_type, unit_price, unit_label) VALUES
    (v_landlord_id, v_prop1, 'Điện sinh hoạt (kWh)', 'electric', 'per_unit', 3800, 'kWh'),
    (v_landlord_id, v_prop1, 'Nước máy (m³)', 'water', 'per_unit', 20000, 'm³'),
    (v_landlord_id, v_prop1, 'Internet Wifi tốc độ cao', 'internet', 'fixed', 100000, 'phòng/tháng'),
    (v_landlord_id, v_prop1, 'Giữ xe máy', 'parking', 'per_person', 100000, 'người/tháng'),
    (v_landlord_id, v_prop1, 'Rác & vệ sinh hành lang', 'trash', 'fixed', 50000, 'phòng/tháng'),
    (v_landlord_id, v_prop2, 'Điện sinh hoạt (kWh)', 'electric', 'per_unit', 3500, 'kWh'),
    (v_landlord_id, v_prop2, 'Nước máy (m³)', 'water', 'per_unit', 18000, 'm³'),
    (v_landlord_id, v_prop2, 'Internet Wifi', 'internet', 'fixed', 80000, 'phòng/tháng'),
    (v_landlord_id, v_prop2, 'Giữ xe máy', 'parking', 'per_person', 80000, 'người/tháng'),
    (v_landlord_id, v_prop2, 'Vệ sinh chung', 'cleaning', 'fixed', 40000, 'phòng/tháng');

    -- Tenants
    INSERT INTO tenants (id, landlord_id, user_id, full_name, phone, email, cccd_number, hometown, occupation, emergency_contact) VALUES
    (v_t1, v_landlord_id, v_tu1, 'Lê Hoàng Nam', '0912000101', 'nguoithue1@nhatrosaas.vn', '079098001101', 'Đà Nẵng', 'Kỹ sư phần mềm', '0905111222 (Bố)'),
    (v_t2, v_landlord_id, v_tu2, 'Phạm Thị Mai', '0912000102', 'nguoithue2@nhatrosaas.vn', '079199002102', 'Cần Thơ', 'Nhân viên marketing', '0905111223 (Mẹ)'),
    (v_t3, v_landlord_id, v_tu3, 'Võ Đức Anh', '0912000103', 'nguoithue3@nhatrosaas.vn', '079097003201', 'Huế', 'Thiết kế đồ họa', '0905111224 (Anh trai)'),
    (v_t4, v_landlord_id, v_tu4, 'Đặng Thu Hà', '0912000104', 'nguoithue4@nhatrosaas.vn', '079200004202', 'Bình Dương', 'Kế toán', '0905111225 (Chị gái)'),
    (v_t5, v_landlord_id, v_tu5, 'Bùi Quốc Bảo', '0912000105', 'nguoithue5@nhatrosaas.vn', '079096005301', 'Khánh Hòa', 'Quản lý dự án', '0905111226 (Bố)'),
    (v_t6, v_landlord_id, v_tu6, 'Hoàng Ngọc Lan', '0912000106', 'nguoithue6@nhatrosaas.vn', '079201006101', 'Đồng Nai', 'Sinh viên', '0905111227 (Mẹ)'),
    (v_t7, v_landlord_id, NULL, 'Nguyễn Văn Hùng', '0912000107', 'hung.nv@example.com', '079095007102', 'Long An', 'Nhân viên ngân hàng', '0905111228 (Vợ)'),
    (v_t8, v_landlord_id, NULL, 'Trương Thị Thảo', '0912000108', 'thao.tt@example.com', '079202008201', 'Tiền Giang', 'Sinh viên', '0905111229 (Bố)'),
    (v_t9, v_landlord_id, NULL, 'Đỗ Minh Khoa', '0912000109', 'khoa.dm@example.com', '079099009202', 'Quảng Nam', 'Chuyên viên kinh doanh', '0905111230 (Mẹ)'),
    (v_t10, v_landlord_id, NULL, 'Phan Gia Huy', '0912000110', 'huy.pg@example.com', '079098010301', 'Nghệ An', 'Kỹ sư xây dựng', '0905111231 (Anh trai)'),
    (v_t11, v_landlord_id, NULL, 'Lý Thanh Tâm', '0912000111', 'tam.lt@example.com', '079200011302', 'Bến Tre', 'Dược sĩ', '0905111232 (Mẹ)');

    -- Contracts (3 expiring within next 30 days!)
    INSERT INTO contracts (id, landlord_id, room_id, tenant_id, contract_code, start_date, end_date, monthly_rent, deposit_amount, deposit_status, billing_day, num_occupants, status) VALUES
    (v_c1, v_landlord_id, v_r101, v_t1, 'HD-2026-A101', CURRENT_DATE - INTERVAL '8 months', CURRENT_DATE + INTERVAL '4 months', 3800000, 3800000, 'held', 5, 1, 'active'),
    (v_c2, v_landlord_id, v_r102, v_t2, 'HD-2026-A102', CURRENT_DATE - INTERVAL '11 months', CURRENT_DATE + INTERVAL '14 days', 4200000, 4200000, 'held', 5, 2, 'expiring_soon'),
    (v_c3, v_landlord_id, v_r201, v_t3, 'HD-2026-A201', CURRENT_DATE - INTERVAL '7 months', CURRENT_DATE + INTERVAL '5 months', 4500000, 4500000, 'held', 5, 2, 'active'),
    (v_c4, v_landlord_id, v_r202, v_t4, 'HD-2026-A202', CURRENT_DATE - INTERVAL '11 months', CURRENT_DATE + INTERVAL '22 days', 4200000, 4200000, 'held', 5, 1, 'expiring_soon'),
    (v_c5, v_landlord_id, v_r301, v_t5, 'HD-2026-A301', CURRENT_DATE - INTERVAL '6 months', CURRENT_DATE + INTERVAL '6 months', 4800000, 4800000, 'held', 5, 2, 'active'),
    (v_c6, v_landlord_id, v_rb101, v_t6, 'HD-2026-B101', CURRENT_DATE - INTERVAL '5 months', CURRENT_DATE + INTERVAL '7 months', 3200000, 3200000, 'held', 5, 1, 'active'),
    (v_c7, v_landlord_id, v_rb102, v_t7, 'HD-2026-B102', CURRENT_DATE - INTERVAL '10 months', CURRENT_DATE + INTERVAL '28 days', 3200000, 3200000, 'held', 5, 1, 'expiring_soon'),
    (v_c8, v_landlord_id, v_rb201, v_t8, 'HD-2026-B201', CURRENT_DATE - INTERVAL '4 months', CURRENT_DATE + INTERVAL '8 months', 3600000, 3600000, 'held', 5, 2, 'active'),
    (v_c9, v_landlord_id, v_rb202, v_t9, 'HD-2026-B202', CURRENT_DATE - INTERVAL '6 months', CURRENT_DATE + INTERVAL '6 months', 3600000, 3600000, 'held', 5, 1, 'active'),
    (v_c10, v_landlord_id, v_rb301, v_t10, 'HD-2026-B301', CURRENT_DATE - INTERVAL '9 months', CURRENT_DATE + INTERVAL '3 months', 3900000, 3900000, 'held', 5, 2, 'active'),
    (v_c11, v_landlord_id, v_rb302, v_t11, 'HD-2026-B302', CURRENT_DATE - INTERVAL '5 months', CURRENT_DATE + INTERVAL '7 months', 3500000, 3500000, 'held', 5, 1, 'active');

    -- 6 Months of Meter Readings, Invoices, Payments, and Cashflow
    FOR v_idx IN REVERSE 5..0 LOOP
        v_m := to_char((CURRENT_DATE - (v_idx || ' months')::interval), 'YYYY-MM');
        v_due := (date_trunc('month', CURRENT_DATE - (v_idx || ' months')::interval) + interval '4 days')::date;

        -- Loop through active rooms with deterministic data
        -- A101 normal (~110 kWh), A102 SPIKE in latest month (+58%!), A201 normal (~150 kWh),
        -- A202 normal, A301 SPIKE in latest month (+46%!), B101..B302 normal
        INSERT INTO meter_readings (landlord_id, room_id, meter_type, billing_month, old_reading, new_reading, consumption, unit_price, total_amount, is_anomaly, anomaly_reason) VALUES
        (v_landlord_id, v_r101, 'electric', v_m, 1000 + (5-v_idx)*110, 1000 + (6-v_idx)*110, 110, 3800, 418000, FALSE, NULL),
        (v_landlord_id, v_r101, 'water', v_m, 100 + (5-v_idx)*5, 100 + (6-v_idx)*5, 5, 20000, 100000, FALSE, NULL),

        (v_landlord_id, v_r102, 'electric', v_m, 1200 + (5-v_idx)*120,
            CASE WHEN v_idx = 0 THEN 1200 + 5*120 + 190 ELSE 1200 + (6-v_idx)*120 END,
            CASE WHEN v_idx = 0 THEN 190 ELSE 120 END, 3800,
            CASE WHEN v_idx = 0 THEN 722000 ELSE 456000 END,
            v_idx = 0, CASE WHEN v_idx = 0 THEN 'Tăng 58.3% so với tháng trước (120 → 190 kWh)' ELSE NULL END),
        (v_landlord_id, v_r102, 'water', v_m, 80 + (5-v_idx)*6, 80 + (6-v_idx)*6, 6, 20000, 120000, FALSE, NULL),

        (v_landlord_id, v_r201, 'electric', v_m, 2000 + (5-v_idx)*140, 2000 + (6-v_idx)*140, 140, 3800, 532000, FALSE, NULL),
        (v_landlord_id, v_r201, 'water', v_m, 140 + (5-v_idx)*7, 140 + (6-v_idx)*7, 7, 20000, 140000, FALSE, NULL),

        (v_landlord_id, v_r202, 'electric', v_m, 900 + (5-v_idx)*100, 900 + (6-v_idx)*100, 100, 3800, 380000, FALSE, NULL),
        (v_landlord_id, v_r202, 'water', v_m, 60 + (5-v_idx)*4, 60 + (6-v_idx)*4, 4, 20000, 80000, FALSE, NULL),

        (v_landlord_id, v_r301, 'electric', v_m, 1500 + (5-v_idx)*130,
            CASE WHEN v_idx = 0 THEN 1500 + 5*130 + 190 ELSE 1500 + (6-v_idx)*130 END,
            CASE WHEN v_idx = 0 THEN 190 ELSE 130 END, 3800,
            CASE WHEN v_idx = 0 THEN 722000 ELSE 494000 END,
            v_idx = 0, CASE WHEN v_idx = 0 THEN 'Tăng 46.2% so với tháng trước (130 → 190 kWh)' ELSE NULL END),
        (v_landlord_id, v_r301, 'water', v_m, 120 + (5-v_idx)*6, 120 + (6-v_idx)*6, 6, 20000, 120000, FALSE, NULL),

        (v_landlord_id, v_rb101, 'electric', v_m, 800 + (5-v_idx)*95, 800 + (6-v_idx)*95, 95, 3500, 332500, FALSE, NULL),
        (v_landlord_id, v_rb101, 'water', v_m, 50 + (5-v_idx)*4, 50 + (6-v_idx)*4, 4, 18000, 72000, FALSE, NULL),

        (v_landlord_id, v_rb102, 'electric', v_m, 700 + (5-v_idx)*90, 700 + (6-v_idx)*90, 90, 3500, 315000, FALSE, NULL),
        (v_landlord_id, v_rb102, 'water', v_m, 40 + (5-v_idx)*4, 40 + (6-v_idx)*4, 4, 18000, 72000, FALSE, NULL),

        (v_landlord_id, v_rb201, 'electric', v_m, 1100 + (5-v_idx)*115, 1100 + (6-v_idx)*115, 115, 3500, 402500, FALSE, NULL),
        (v_landlord_id, v_rb201, 'water', v_m, 90 + (5-v_idx)*5, 90 + (6-v_idx)*5, 5, 18000, 90000, FALSE, NULL),

        (v_landlord_id, v_rb202, 'electric', v_m, 950 + (5-v_idx)*105, 950 + (6-v_idx)*105, 105, 3500, 367500, FALSE, NULL),
        (v_landlord_id, v_rb202, 'water', v_m, 70 + (5-v_idx)*5, 70 + (6-v_idx)*5, 5, 18000, 90000, FALSE, NULL),

        (v_landlord_id, v_rb301, 'electric', v_m, 1300 + (5-v_idx)*125, 1300 + (6-v_idx)*125, 125, 3500, 437500, FALSE, NULL),
        (v_landlord_id, v_rb301, 'water', v_m, 110 + (5-v_idx)*6, 110 + (6-v_idx)*6, 6, 18000, 108000, FALSE, NULL),

        (v_landlord_id, v_rb302, 'electric', v_m, 650 + (5-v_idx)*88, 650 + (6-v_idx)*88, 88, 3500, 308000, FALSE, NULL),
        (v_landlord_id, v_rb302, 'water', v_m, 45 + (5-v_idx)*4, 45 + (6-v_idx)*4, 4, 18000, 72000, FALSE, NULL);

        -- Invoices for current & past 5 months (latest month leaves A102 unpaid, A202 partial, B102 overdue!)
        INSERT INTO invoices (id, landlord_id, contract_id, room_id, tenant_id, invoice_code, billing_month, room_fee, electric_fee, water_fee, service_fees_json, total_amount, paid_amount, debt_amount, status, due_date)
        VALUES
        (gen_random_uuid(), v_landlord_id, v_c1, v_r101, v_t1, 'INV-' || v_m || '-A101', v_m, 3800000, 418000, 100000, '[{"name":"Internet","amount":100000},{"name":"Giữ xe","amount":100000},{"name":"Rác","amount":50000}]'::jsonb, 4568000, 4568000, 0, 'paid', v_due),
        (gen_random_uuid(), v_landlord_id, v_c2, v_r102, v_t2, 'INV-' || v_m || '-A102', v_m, 4200000, CASE WHEN v_idx = 0 THEN 722000 ELSE 456000 END, 120000, '[{"name":"Internet","amount":100000},{"name":"Giữ xe","amount":200000},{"name":"Rác","amount":50000}]'::jsonb,
            CASE WHEN v_idx = 0 THEN 5392000 ELSE 5126000 END,
            CASE WHEN v_idx = 0 THEN 0 ELSE 5126000 END,
            CASE WHEN v_idx = 0 THEN 5392000 ELSE 0 END,
            CASE WHEN v_idx = 0 THEN 'unpaid' ELSE 'paid' END, v_due),
        (gen_random_uuid(), v_landlord_id, v_c3, v_r201, v_t3, 'INV-' || v_m || '-A201', v_m, 4500000, 532000, 140000, '[{"name":"Internet","amount":100000},{"name":"Giữ xe","amount":200000},{"name":"Rác","amount":50000}]'::jsonb, 5522000, 5522000, 0, 'paid', v_due),
        (gen_random_uuid(), v_landlord_id, v_c4, v_r202, v_t4, 'INV-' || v_m || '-A202', v_m, 4200000, 380000, 80000, '[{"name":"Internet","amount":100000},{"name":"Giữ xe","amount":100000},{"name":"Rác","amount":50000}]'::jsonb, 4910000,
            CASE WHEN v_idx = 0 THEN 2000000 ELSE 4910000 END,
            CASE WHEN v_idx = 0 THEN 2910000 ELSE 0 END,
            CASE WHEN v_idx = 0 THEN 'partial' ELSE 'paid' END, v_due),
        (gen_random_uuid(), v_landlord_id, v_c5, v_r301, v_t5, 'INV-' || v_m || '-A301', v_m, 4800000, CASE WHEN v_idx = 0 THEN 722000 ELSE 494000 END, 120000, '[{"name":"Internet","amount":100000},{"name":"Giữ xe","amount":200000},{"name":"Rác","amount":50000}]'::jsonb,
            CASE WHEN v_idx = 0 THEN 5992000 ELSE 5764000 END,
            CASE WHEN v_idx = 0 THEN 5992000 ELSE 5764000 END, 0, 'paid', v_due),
        (gen_random_uuid(), v_landlord_id, v_c6, v_rb101, v_t6, 'INV-' || v_m || '-B101', v_m, 3200000, 332500, 72000, '[{"name":"Internet","amount":80000},{"name":"Giữ xe","amount":80000},{"name":"Vệ sinh","amount":40000}]'::jsonb, 3804500, 3804500, 0, 'paid', v_due),
        (gen_random_uuid(), v_landlord_id, v_c7, v_rb102, v_t7, 'INV-' || v_m || '-B102', v_m, 3200000, 315000, 72000, '[{"name":"Internet","amount":80000},{"name":"Giữ xe","amount":80000},{"name":"Vệ sinh","amount":40000}]'::jsonb, 3787000,
            CASE WHEN v_idx = 0 THEN 0 ELSE 3787000 END,
            CASE WHEN v_idx = 0 THEN 3787000 ELSE 0 END,
            CASE WHEN v_idx = 0 THEN 'overdue' ELSE 'paid' END, v_due),
        (gen_random_uuid(), v_landlord_id, v_c8, v_rb201, v_t8, 'INV-' || v_m || '-B201', v_m, 3600000, 402500, 90000, '[{"name":"Internet","amount":80000},{"name":"Giữ xe","amount":160000},{"name":"Vệ sinh","amount":40000}]'::jsonb, 4372500, 4372500, 0, 'paid', v_due),
        (gen_random_uuid(), v_landlord_id, v_c9, v_rb202, v_t9, 'INV-' || v_m || '-B202', v_m, 3600000, 367500, 90000, '[{"name":"Internet","amount":80000},{"name":"Giữ xe","amount":80000},{"name":"Vệ sinh","amount":40000}]'::jsonb, 4257500, 4257500, 0, 'paid', v_due),
        (gen_random_uuid(), v_landlord_id, v_c10, v_rb301, v_t10, 'INV-' || v_m || '-B301', v_m, 3900000, 437500, 108000, '[{"name":"Internet","amount":80000},{"name":"Giữ xe","amount":160000},{"name":"Vệ sinh","amount":40000}]'::jsonb, 4725500, 4725500, 0, 'paid', v_due),
        (gen_random_uuid(), v_landlord_id, v_c11, v_rb302, v_t11, 'INV-' || v_m || '-B302', v_m, 3500000, 308000, 72000, '[{"name":"Internet","amount":80000},{"name":"Giữ xe","amount":80000},{"name":"Vệ sinh","amount":40000}]'::jsonb, 4080000, 4080000, 0, 'paid', v_due);

        -- Monthly cashflow summary entries
        INSERT INTO cashflow_transactions (landlord_id, property_id, tx_type, category, amount, description, transaction_date) VALUES
        (v_landlord_id, v_prop1, 'income', 'Tiền thuê & dịch vụ', 25000000 + (5 - v_idx) * 350000, 'Thu tiền phòng Khu Trọ Ánh Dương tháng ' || v_m, v_due + 2),
        (v_landlord_id, v_prop2, 'income', 'Tiền thuê & dịch vụ', 24000000 + (5 - v_idx) * 250000, 'Thu tiền phòng Nhà Trọ Xanh tháng ' || v_m, v_due + 3),
        (v_landlord_id, v_prop1, 'expense', 'Điện nước tổng & bảo trì', 6800000 + (v_idx % 3) * 400000, 'Chi phí vận hành & bảo trì Ánh Dương tháng ' || v_m, v_due + 5),
        (v_landlord_id, v_prop2, 'expense', 'Vệ sinh & Internet tổng', 4900000 + (v_idx % 2) * 350000, 'Chi phí vận hành Nhà Trọ Xanh tháng ' || v_m, v_due + 6);
    END LOOP;

    -- Sample Payments for paid latest-month invoices
    INSERT INTO payments (landlord_id, invoice_id, amount, method, reference_code, notes)
    SELECT v_landlord_id, id, paid_amount, 'vietqr', 'VQR-' || invoice_code, 'Thanh toán tự động qua VietQR'
    FROM invoices
    WHERE billing_month = to_char(CURRENT_DATE, 'YYYY-MM') AND paid_amount > 0;

    -- Maintenance requests
    INSERT INTO maintenance_requests (landlord_id, room_id, tenant_id, title, description, priority, status, estimated_cost, actual_cost) VALUES
    (v_landlord_id, v_r203, NULL, 'Bảo trì máy lạnh Inverter', 'Máy lạnh chảy nước nhẹ, cần vệ sinh và bơm gas.', 'high', 'in_progress', 650000, 0),
    (v_landlord_id, v_r101, v_t1, 'Đèn nhà vệ sinh nhấp nháy', 'Bóng LED trần WC bị chớp khi bật.', 'low', 'open', 120000, 0),
    (v_landlord_id, v_rb201, v_t8, 'Vòi nước bồn rửa rò rỉ', 'Rò nước nhẹ ở khớp nối dưới bồn rửa chén.', 'medium', 'resolved', 200000, 180000);

    -- Assets
    INSERT INTO assets (landlord_id, room_id, name, category, serial_number, purchase_price, condition, handover_status, handover_date) VALUES
    (v_landlord_id, v_r101, 'Máy lạnh Daikin 1HP', 'Điện lạnh', 'DK-A101-01', 8500000, 'good', 'in_room', CURRENT_DATE - INTERVAL '8 months'),
    (v_landlord_id, v_r101, 'Tủ lạnh Aqua 130L', 'Điện lạnh', 'AQ-A101-02', 4200000, 'good', 'in_room', CURRENT_DATE - INTERVAL '8 months'),
    (v_landlord_id, v_r102, 'Máy lạnh Panasonic 1HP', 'Điện lạnh', 'PN-A102-01', 9100000, 'new', 'in_room', CURRENT_DATE - INTERVAL '11 months'),
    (v_landlord_id, v_r203, 'Máy lạnh LG 1.5HP', 'Điện lạnh', 'LG-A203-01', 9800000, 'damaged', 'repairing', CURRENT_DATE - INTERVAL '12 months'),
    (v_landlord_id, v_rb203, 'Giường gỗ 1m6 x 2m', 'Nội thất', 'GD-B203-01', 3500000, 'new', 'in_room', CURRENT_DATE - INTERVAL '2 months');

    -- Notifications
    INSERT INTO notifications (user_id, landlord_id, category, title, body, link_url, is_read) VALUES
    (v_landlord_id, v_landlord_id, 'anomaly', 'Cảnh báo tiêu thụ điện bất thường', 'Phòng A102 tăng +58.3% điện năng (120 → 190 kWh) so với tháng trước.', '/dashboard/reports', FALSE),
    (v_landlord_id, v_landlord_id, 'contract_expiry', '3 hợp đồng sắp hết hạn trong 30 ngày', 'Hợp đồng phòng A102, A202 và B102 sắp đến ngày gia hạn.', '/dashboard/contracts', FALSE),
    (v_landlord_id, v_landlord_id, 'invoice', 'Còn 3 hóa đơn chưa thanh toán đủ', 'Phòng A102 (chưa đóng), A202 (còn thiếu), B102 (quá hạn).', '/dashboard/invoices', FALSE),
    (v_tu2, v_landlord_id, 'invoice', 'Hóa đơn tháng này đã sẵn sàng', 'Vui lòng kiểm tra hóa đơn phòng A102 và thanh toán trước ngày 05.', '/tenant', FALSE),
    (v_tu1, v_landlord_id, 'rule', 'Lịch vệ sinh hành lang định kỳ', 'Đội vệ sinh sẽ lau dọn hành lang tầng 1-3 vào sáng Chủ nhật lúc 08:00.', '/tenant', TRUE);

    -- Viewing bookings
    INSERT INTO viewing_bookings (room_id, landlord_id, visitor_name, visitor_phone, visitor_email, preferred_time, message, status) VALUES
    (v_r103, v_landlord_id, 'Ngô Tuấn Kiệt', '0933445566', 'kiet.ngo@gmail.com', NOW() + INTERVAL '1 day', 'Mình muốn xem phòng A103 tầm 18h chiều mai ạ.', 'pending'),
    (v_rb203, v_landlord_id, 'Lê Bảo Trâm', '0977889900', 'tram.le@gmail.com', NOW() + INTERVAL '2 days', 'Cho mình hỏi phòng B203 có cho nuôi mèo nhỏ không?', 'confirmed');
END $$;
