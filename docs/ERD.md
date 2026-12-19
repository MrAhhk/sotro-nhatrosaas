# Thiết Kế Cơ Sở Dữ Liệu (ERD) — NhaTroSaaS

Hệ thống sử dụng **PostgreSQL 16** với mô hình quan hệ chuẩn hóa 3NF, hỗ trợ kiến trúc **Multi-Tenant SaaS** theo `landlord_id`, đầy đủ 14 phân hệ cốt lõi, 7 chức năng nâng cao và 5 tính năng AI.

## 1. Sơ Đồ Thực Thể – Liên Kết (Mermaid ER Diagram)

```mermaid
erDiagram
    users ||--o{ properties : "owns (landlord_id)"
    users ||--o{ tenants : "manages"
    users ||--o| tenants : "links account"
    users ||--o{ notifications : "receives"
    users ||--o{ ai_chat_sessions : "starts"

    properties ||--|{ floors : "contains"
    properties ||--|{ rooms : "has"
    properties ||--o{ services : "defines"
    properties ||--o{ cashflow_transactions : "tracks"

    floors ||--|{ rooms : "places (SVG coords)"

    rooms ||--o{ contracts : "leased via"
    rooms ||--o{ meter_readings : "records"
    rooms ||--o{ invoices : "billed for"
    rooms ||--o{ maintenance_requests : "reports"
    rooms ||--o{ assets : "contains"
    rooms ||--o{ viewing_bookings : "booked for"

    tenants ||--o{ contracts : "signs"
    tenants ||--o{ invoices : "owes"
    tenants ||--o{ maintenance_requests : "submits"

    contracts ||--o{ invoices : "generates"
    invoices ||--o{ payments : "settled by"

    ai_chat_sessions ||--o{ ai_chat_messages : "stores"
```

## 2. Từ Điển Bảng (17 Bảng Chuẩn Hóa)

| STT | Bảng | Phân hệ đề bài | Ghi chú chính |
| :--- | :--- | :--- | :--- |
| 1 | `users` | Tài khoản & Phân quyền | RBAC: `admin`, `landlord`, `tenant`. Mật khẩu băm Argon2id. |
| 2 | `properties` | Khu trọ / Tòa nhà | Lưu thông tin địa chỉ, nội quy (`rules_text`) cấp context cho AI Chatbot. |
| 3 | `floors` | Tầng & Sơ đồ phòng | Lưu kích thước canvas SVG (`layout_width`, `layout_height`). |
| 4 | `rooms` | Phòng trọ & Đăng tin | Trạng thái phòng, tọa độ `pos_x, pos_y, width, height`, tin đăng công khai. |
| 5 | `tenants` | Người thuê | CCCD, số điện thoại, liên hệ khẩn cấp, lịch sử thuê. |
| 6 | `contracts` | Hợp đồng & Tiền cọc | Ngày bắt đầu/kết thúc, tiền cọc, cảnh báo sắp hết hạn (`expiring_soon`). |
| 7 | `services` | Dịch vụ | Điện (bậc thang/giá cố định), nước, internet, giữ xe, vệ sinh. |
| 8 | `meter_readings` | Điện nước + OCR + Anomaly | Lưu ảnh đồng hồ, kết quả OCR, cờ `is_anomaly` và lý do từ Rust `augurs`. |
| 9 | `invoices` | Hóa đơn & Công nợ | Tự động tổng hợp tiền phòng, điện, nước, dịch vụ, theo dõi `debt_amount`. |
| 10 | `payments` | Thanh toán | Hỗ trợ tiền mặt, chuyển khoản, VietQR, MoMo, VNPay. |
| 11 | `cashflow_transactions` | Thu chi | Tự động đồng bộ khi ghi nhận thanh toán hóa đơn. |
| 12 | `maintenance_requests` | Sự cố & Sửa chữa | Theo dõi mức độ ưu tiên, trạng thái xử lý, chi phí thực tế. |
| 13 | `notifications` | Thông báo real-time | Phát qua WebSocket `/ws/notifications`. |
| 14 | `assets` | Tài sản & Thiết bị | Tình trạng thiết bị, nội thất, trạng thái bàn giao. |
| 15 | `viewing_bookings` | Đặt lịch xem phòng | Khách vãng lai đặt lịch online từ trang `/listings`. |
| 16 | `ai_chat_sessions` | Phiên trò chuyện AI | Phân biệt `chatbot` và `nl2sql`. |
| 17 | `ai_chat_messages` | Lịch sử tin nhắn AI | Lưu `sql_query` đã được `sqlparser-rs` xác thực. |

## 3. Ma Trận Phân Quyền (RBAC)

| Chức năng | Admin | Chủ trọ (`landlord`) | Người thuê (`tenant`) | Khách vãng lai |
| :--- | :---: | :---: | :---: | :---: |
| Quản lý tài khoản hệ thống | Full | - | - | - |
| Quản lý khu trọ / tầng / phòng / sơ đồ | Xem | Full (của mình) | Xem phòng mình | Xem tin trống |
| Quản lý hợp đồng / cọc / người thuê | Xem | Full (của mình) | Xem hợp đồng mình | - |
| Ghi điện nước + OCR + Phát hiện bất thường | Xem | Full (của mình) | Xem lịch sử phòng mình | - |
| Lập hóa đơn / Ghi thanh toán / Xuất Excel-PDF | Xem | Full (của mình) | Xem & tải PDF hóa đơn mình | - |
| Thu chi / Dự báo AI / Trợ lý NL2SQL | Full | Full (của mình) | - | - |
| Gửi yêu cầu sửa chữa | Xem | Xử lý | Tạo mới & theo dõi | - |
| Đặt lịch xem phòng trực tuyến | Xem | Duyệt lịch | - | Gửi đặt lịch |
| AI Chatbot tư vấn | Full | Full | Full | Full |
