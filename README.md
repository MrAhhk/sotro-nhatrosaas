# SổTrọ (NhaTroSaaS) — Boarding House & Rental Management Platform

Full-stack rental & boarding house management web application covering **14 core operational modules**, **7 advanced capabilities**, and **5 AI features**, built with Next.js 15, Tailwind CSS v4, PostgreSQL 16 (Neon), and a companion Rust Axum backend.

- **Live Production App:** https://nhatrosaas.vercel.app
- **ERD & Database Schema:** [docs/ERD.md](docs/ERD.md)

## Key Highlights

- **Unified Light & Dark Design System:** Warm architectural light mode (`#F3F4F2`) and obsidian-graphite dark mode (`#0D0F0E`) across all landlord, tenant, admin, and public screens.
- **Interactive Procedural N-Floor Building Map (`/dashboard/floor-plan`):** 3D isometric floor stack that transitions smoothly to a data-driven 2D architectural blueprint for any number of floors and rooms, with React Portal hover popovers and slide-over room profile drawers.
- **Excel-Grade Operational Spreadsheet Grids (`/dashboard/meters`, `/dashboard/invoices`, `/dashboard/cashflow`):** Compact/Comfortable density toggle, sticky headers and room columns, inline cell editing with `Tab`/`Enter` navigation, live consumption & cost recalculation, and printable invoice sheets.
- **Persistent AI Side-Panel (Push Layout):** Ask natural-language questions from any dashboard screen without leaving your tables, with clickable source chips linking directly to rooms, contracts, and invoices.

## Architecture

```text
[Next.js 15 App Router + TypeScript + Tailwind CSS v4 + Framer Motion]
   ├── Public Portal (/, /listings) & Floating Assistant Widget
   ├── Authentication (/login, /register, /forgot-password) + 3-Role RBAC
   ├── Landlord Dashboard (/dashboard/*) + Procedural 3D/2D Floor Plan
   ├── Tenant Portal (/tenant) & System Admin Console (/admin)
   └── Same-Origin API Routes (/api/*) + Gemini AI (/api/ai/chat, /ocr, /nl2sql)
                     │
                     ▼
        [PostgreSQL 16 — Neon Serverless]
        (17 relational tables + 6-month realistic seed dataset)

[Companion Rust Backend — backend/]
   └── Axum 0.8 + SQLx + Tokio + grafana/augurs (MAD & AutoETS) + sqlparser-rs + Excel/PDF
```

## Complete Feature Matrix

### 14 Core Modules
| # | Module | Key Capabilities | Route |
| :--- | :--- | :--- | :--- |
| 1 | Accounts & RBAC | Register, login, single-use password reset, 3 roles (`admin`, `landlord`, `tenant`) | `/login`, `/register`, `/forgot-password`, `/admin` |
| 2 | Properties & Floors | Multi-property CRUD, dynamic floors, house rules | `/dashboard/properties`, `/dashboard/floor-plan` |
| 3 | Rooms | Create, edit, delete, search, filter, status updates, public listing toggle | `/dashboard/rooms` |
| 4 | Tenants | Tenant profiles, ID/CCCD, slide-over rental & invoice history | `/dashboard/tenants` |
| 5 | Contracts & Deposits | Create, renew, terminate contracts, deposit settlement, expiry warnings | `/dashboard/contracts` |
| 6 | Services | Full CRUD for electricity, water, Internet, parking, cleaning tariffs | `/dashboard/services` |
| 7 | Utilities & Meters | Monthly meter spreadsheet with inline editing, EVN 6-tier support, photo scan | `/dashboard/meters` |
| 8 | Invoices | Batch monthly invoice generation, PDF download, direct print sheet | `/dashboard/invoices` |
| 9 | Payments & Debt | Multi-method payment recording (VietQR, bank, cash, MoMo, VNPay), auto-reconciliation | `/dashboard/invoices` |
| 10 | Cashflow | Income/expense ledger auto-synced with payments + profit analytics | `/dashboard/cashflow` |
| 11 | Maintenance | Tenant issue submission and landlord resolution workflow | `/tenant`, `/dashboard/maintenance` |
| 12 | Notifications | Priority grouped feed and landlord broadcast composer | `/dashboard/notifications` |
| 13 | Analytics & Reports | Interactive 6-month cashflow chart, occupancy gauge, Excel/PDF exports | `/dashboard`, `/dashboard/reports` |
| 14 | Assets & Handover | Equipment inventory, serial tracking, inline condition & handover status | `/dashboard/assets` |

### 7 Advanced & 5 AI Capabilities
- **Interactive 3D/2D Multi-Floor Map:** `/dashboard/floor-plan`
- **Expiring Contract Alerts (30 days):** Dashboard, Contracts, Notifications, and AI Assistant
- **Public Room Listings & Online Viewing Bookings:** `/listings` → `/dashboard/bookings`
- **Live Notifications & Toast Alerts:** WebSocket (Rust backend) + live polling (Vercel)
- **Excel (`.xlsx`) & PDF Reports:** `/api/reports/export/excel`, `/api/reports/export/pdf`, `/api/invoices/[id]/pdf`
- **Responsive Mobile Drawer & Adaptive Bento Layout**
- **AI Chatbot (Public Listings):** `/api/ai/chat`
- **AI Meter Photo Reading (OCR):** `/api/ai/ocr`
- **Utility Consumption Anomaly Detection (>30% MoM / MAD):** `/api/ai/anomalies`
- **3-Month Revenue & Occupancy Forecast:** `/api/ai/forecast`
- **Natural-Language Read-Only Data Assistant (NL2SQL):** `/api/ai/nl2sql`

## Quick Start (Local Development)

### 1. Frontend & Serverless API (Next.js 15 + PostgreSQL)
```bash
cd frontend
cp .env.example .env.local
# Configure DATABASE_URL, JWT_SECRET, and GEMINI_API_KEY in .env.local
npm install
node scripts/migrate-seed.mjs
npm run dev
```
Open `http://localhost:3000`.

### 2. Optional Companion Rust Backend (Axum)
```bash
cd backend
cp .env.example .env
cargo run
```
Listens on `http://localhost:8080`.

## Demo Accounts (Seeded Dataset)
Shared password: `Demo@123456`
- **Landlord:** `chutro@nhatrosaas.vn`
- **Tenant:** `nguoithue1@nhatrosaas.vn`
- **Admin:** `admin@nhatrosaas.vn`
