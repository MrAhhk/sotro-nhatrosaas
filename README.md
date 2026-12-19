# NhaTroSaaS — Hệ thống Quản lý Nhà Trọ Thông Minh (Next.js 15 + Rust Axum + AI)

Ứng dụng web SaaS quản lý nhà trọ hoàn chỉnh, đáp ứng **14 phân hệ cốt lõi**, **7 chức năng nâng cao**, và **5 tính năng Trí tuệ nhân tạo (AI)** theo đề bài môn Lập trình Web.

## Kiến Trúc Hệ Thống

```text
[Next.js 15 App Router + Tailwind v4 + Framer Motion + Recharts]
   ├── Public Portal (/, /listings) & Floating AI Chatbot
   ├── Landlord Dashboard (/dashboard/*) + Interactive SVG Floor Plan
   ├── Tenant Portal (/tenant) & Admin Console (/admin)
   └── Next.js AI Route Handlers (/api/ai/chat, /api/ai/ocr, /api/ai/nl2sql)
                     │ REST / WebSocket / Safe SQL
                     ▼
[Rust Axum 0.8 + SQLx + Tokio + PostgreSQL 16]
   ├── RBAC Auth (Argon2id + JWT) & WebSocket /ws/notifications
   ├── engines/billing.rs     → Tính điện bậc thang EVN 6 bậc & công nợ
   ├── engines/anomaly.rs     → grafana/augurs-outlier (MAD) + luật >30% MoM
   ├── engines/forecast.rs    → grafana/augurs-ets (AutoETS) + hợp đồng hết hạn
   ├── engines/sql_guard.rs   → sqlparser-rs kiểm duyệt AST SELECT read-only
   └── engines/exports.rs     → Xuất Excel (.xlsx) & PDF hóa đơn/báo cáo
```

## Ánh Xạ Đề Bài (1-1 Feature Matrix)

### 14 Phân hệ chính
| STT | Phân hệ | Backend API | Frontend Page |
| :--- | :--- | :--- | :--- |
| 1 | Tài khoản & Phân quyền | `/api/auth/*`, `/api/admin/users` | `/login`, `/register`, `/admin` |
| 2 | Khu trọ / Tòa nhà / Tầng | `/api/properties`, `/api/properties/:id/floors` | `/dashboard/properties` |
| 3 | Phòng trọ | `/api/rooms` | `/dashboard/rooms` |
| 4 | Người thuê | `/api/tenants` | `/dashboard/tenants` |
| 5 | Hợp đồng & tiền cọc | `/api/contracts`, `/renew`, `/terminate` | `/dashboard/contracts` |
| 6 | Dịch vụ | `/api/services` | `/dashboard/services` |
| 7 | Điện nước | `/api/meters` | `/dashboard/meters` |
| 8 | Hóa đơn & xuất PDF | `/api/invoices`, `/generate-batch`, `/pdf` | `/dashboard/invoices` |
| 9 | Thanh toán & công nợ | `/api/payments` (DB Transaction) | `/dashboard/invoices` |
| 10 | Thu chi | `/api/cashflow` | `/dashboard/cashflow` |
| 11 | Sự cố & sửa chữa | `/api/maintenance` | `/dashboard/maintenance`, `/tenant` |
| 12 | Thông báo | `/api/notifications`, `/ws/notifications` | `/dashboard/notifications` |
| 13 | Báo cáo thống kê | `/api/reports/overview` | `/dashboard`, `/dashboard/reports` |
| 14 | Tài sản & thiết bị | `/api/assets` | `/dashboard/assets` |

### 7 Chức năng nâng cao & 5 Tính năng AI
- **Sơ đồ phòng SVG theo tầng:** `/dashboard/floor-plan`
- **Cảnh báo hợp đồng sắp hết hạn (30 ngày):** `/api/contracts/expiring?days=30`
- **Đăng tin & tìm kiếm phòng trống + Đặt lịch xem phòng trực tuyến:** `/listings`, `/dashboard/bookings`
- **Thông báo thời gian thực (WebSocket):** `/ws/notifications` + Bell/Toast
- **Xuất Excel (.xlsx) & PDF:** `rust_xlsxwriter` & `printpdf`
- **Responsive Mobile-first:** Tailwind CSS v4 + Drawer navigation
- **AI Chatbot (tư vấn phòng, nội quy, dịch vụ):** `ChatWidget.tsx` + `/api/ai/chat` (Gemini Flash)
- **AI OCR đồng hồ điện/nước:** `/dashboard/meters` + `/api/ai/ocr` (Gemini Flash Vision)
- **Phát hiện bất thường điện/nước:** `grafana/augurs-outlier` (MAD) + ngưỡng `> +30%`
- **Dự báo doanh thu & tỷ lệ phòng trống:** `grafana/augurs-ets` (AutoETS)
- **Trợ lý AI NL2SQL:** `/dashboard/ai-assistant` + `/api/ai/nl2sql` + Rust `sqlparser-rs` guard

## Hướng Dẫn Chạy Nhanh (Local)

### 1. Khởi động PostgreSQL 16 (tự chạy schema + seed)
```powershell
docker compose up -d
```

### 2. Chạy Backend Rust (Axum)
```powershell
cd backend
Copy-Item .env.example .env
# Trên Windows không có MSVC Build Tools, dùng GNU toolchain + self-contained:
$env:RUSTFLAGS='-C link-self-contained=yes'
cargo +1.97.0-x86_64-pc-windows-gnu run
```
Backend lắng nghe tại: `http://localhost:8080`

### 3. Chạy Frontend Next.js 15
```powershell
cd frontend
Copy-Item .env.example .env.local
# Điền GEMINI_API_KEY vào .env.local để bật Chatbot, OCR và NL2SQL
npm install
npm run dev
```
Frontend lắng nghe tại: `http://localhost:3000`

## Tài Khoản Demo (Sau khi seed DB)
Mật khẩu chung: `Demo@123456`
- **Admin:** `admin@nhatrosaas.vn`
- **Chủ trọ:** `chutro@nhatrosaas.vn`
- **Người thuê:** `nguoithue1@nhatrosaas.vn`

## Tài Liệu ERD
Xem chi tiết sơ đồ thực thể – liên kết (Mermaid ER Diagram) và ma trận RBAC tại [docs/ERD.md](docs/ERD.md).
