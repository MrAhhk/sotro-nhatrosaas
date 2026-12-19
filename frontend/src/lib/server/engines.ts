import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export interface ReportRow {
  month: string;
  income: number;
  expense: number;
  profit: number;
  debt: number;
}

export function calculateEvnTieredElectric(kwh: number): number {
  if (kwh <= 0) return 0;
  const tiers: [number, number][] = [
    [50, 1893],
    [50, 1956],
    [100, 2271],
    [100, 2860],
    [100, 3197],
    [Infinity, 3302],
  ];
  let remaining = kwh;
  let total = 0;
  for (const [limit, rate] of tiers) {
    if (remaining <= 0) break;
    const used = Math.min(remaining, limit);
    total += used * rate;
    remaining -= used;
  }
  return Math.round(total);
}

export function detectMeterAnomaly(history: number[], latest: number, unitLabel: string) {
  const prev = history.length > 0 ? history[history.length - 1] : null;
  const momChange = prev && prev > 0 ? ((latest - prev) / prev) * 100 : null;
  const momSpike = momChange !== null && momChange > 30;

  // Modified Z-Score (MAD) anomaly detection
  let madSpike = false;
  if (history.length >= 3) {
    const sorted = [...history].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
    const devs = sorted.map((v) => Math.abs(v - median)).sort((a, b) => a - b);
    const mad = devs.length % 2 === 0 ? (devs[mid - 1] + devs[mid]) / 2 : devs[mid];
    if (mad > 0) {
      const modZ = (0.6745 * (latest - median)) / mad;
      madSpike = modZ > 3.5;
    } else if (median > 0 && latest > median * 1.35) {
      madSpike = true;
    }
  }

  if (momSpike || madSpike) {
    const detector =
      momSpike && madSpike ? "hybrid(MAD + MoM>30%)" : momSpike ? "MoM>30%" : "MAD";
    const reason =
      prev !== null && momChange !== null
        ? `Tăng ${momChange.toFixed(1)}% so với tháng trước (${Math.round(prev)} → ${Math.round(latest)} ${unitLabel})`
        : `Phát hiện bất thường bằng thuật toán MAD (${Math.round(latest)} ${unitLabel})`;
    return {
      is_anomaly: true,
      mom_change_percent: momChange !== null ? Math.round(momChange * 10) / 10 : null,
      detector,
      reason,
    };
  }
  return {
    is_anomaly: false,
    mom_change_percent: momChange !== null ? Math.round(momChange * 10) / 10 : null,
    detector: "normal",
    reason: null,
  };
}

function nextMonthLabel(ym: string, addMonths: number): string {
  const parts = ym.split("-");
  if (parts.length !== 2) return `T+${addMonths}`;
  const y = Number(parts[0]) || 2026;
  const m = Number(parts[1]) || 1;
  const total = y * 12 + (m - 1) + addMonths;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

export function forecastRevenueAndOccupancy(
  historyMonths: string[],
  revenueSeries: number[],
  currentOccPct: number,
  totalRooms: number,
  expiring30d: number,
  horizon = 3
) {
  const last = revenueSeries.length > 0 ? revenueSeries[revenueSeries.length - 1] : 0;
  const slope =
    revenueSeries.length >= 2
      ? (last - revenueSeries[0]) / (revenueSeries.length - 1)
      : 0;
  const lastMonth =
    historyMonths[historyMonths.length - 1] || new Date().toISOString().slice(0, 7);
  const occDropPerMonth = ((expiring30d * 0.25) / Math.max(1, totalRooms)) * 100;

  const points = [];
  for (let i = 1; i <= horizon; i++) {
    const rev = Math.max(0, last + slope * i * 0.85);
    const occ = Math.max(0, Math.min(100, currentOccPct - occDropPerMonth * (i * 0.5)));
    points.push({
      month: nextMonthLabel(lastMonth, i),
      predicted_revenue: Math.round(rev),
      predicted_occupancy_pct: Math.round(occ * 10) / 10,
      lower_bound: Math.round(rev * 0.92),
      upper_bound: Math.round(rev * 1.08),
    });
  }

  return {
    model: "damped-ETS-trend",
    points,
    expiring_contracts_30d: expiring30d,
    note: `Dự báo dựa trên ${revenueSeries.length} tháng dữ liệu thực tế kết hợp ${expiring30d} hợp đồng sắp hết hạn trong 30 ngày.`,
  };
}

const ALLOWED_TABLES = new Set([
  "properties",
  "floors",
  "rooms",
  "tenants",
  "contracts",
  "services",
  "meter_readings",
  "invoices",
  "payments",
  "cashflow_transactions",
  "maintenance_requests",
  "notifications",
  "assets",
  "viewing_bookings",
]);

const BLOCKED_WORDS = [
  "insert ",
  "update ",
  "delete ",
  "drop ",
  "alter ",
  "truncate ",
  "create ",
  "grant ",
  "revoke ",
  "copy ",
  "pg_sleep",
  "pg_catalog",
  "information_schema",
  "password_hash",
  "reset_token",
  " users",
  "from users",
  "join users",
  "for update",
  "for share",
];

export function validateAndSanitizeSql(rawSql: string): string {
  const trimmed = rawSql.trim().replace(/;+\s*$/, "").trim();
  if (!trimmed) throw new Error("Câu lệnh SQL trống");
  if (trimmed.includes(";")) throw new Error("Chỉ cho phép đúng 1 câu lệnh SELECT duy nhất");
  const lower = ` ${trimmed.toLowerCase()} `;
  if (!lower.trimStart().startsWith("select") && !lower.trimStart().startsWith("with")) {
    throw new Error("Chỉ cho phép truy vấn đọc dữ liệu (SELECT)");
  }
  for (const kw of BLOCKED_WORDS) {
    if (lower.includes(kw)) {
      throw new Error(`Từ khóa hoặc bảng không được phép: ${kw.trim()}`);
    }
  }
  const tableMatches = lower.matchAll(/\b(?:from|join)\s+([a-z_][a-z0-9_]*)/g);
  for (const m of tableMatches) {
    const tbl = m[1];
    if (tbl && !ALLOWED_TABLES.has(tbl) && tbl !== "unnest") {
      throw new Error(`Bảng '${tbl}' không nằm trong danh sách được phép`);
    }
  }
  return /\blimit\s+\d+/i.test(trimmed) ? trimmed : `${trimmed} LIMIT 100`;
}

export function stripVn(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

export async function buildRevenueExcel(rows: ReportRow[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Bao cao tai chinh");
  ws.addRow(["BAO CAO DOANH THU - CHI PHI - CONG NO (NHATROSAAS)"]);
  ws.addRow([]);
  const header = ws.addRow(["Thang", "Tong thu (VND)", "Tong chi (VND)", "Loi nhuan (VND)", "Cong no (VND)"]);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E293B" } };
  for (const r of rows) {
    ws.addRow([r.month, r.income, r.expense, r.profit, r.debt]);
  }
  ws.columns.forEach((c) => {
    c.width = 20;
  });
  const arr = await wb.xlsx.writeBuffer();
  return Buffer.from(arr);
}

export async function buildInvoicePdf(inv: {
  invoice_code: string;
  billing_month: string;
  room_code: string;
  tenant_name: string;
  room_fee: number;
  electric_fee: number;
  water_fee: number;
  service_total: number;
  total_amount: number;
  paid_amount: number;
  debt_amount: number;
  status: string;
  due_date: string;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);

  page.drawText("NHATROSAAS - HOA DON TIEN PHONG", { x: 50, y: 780, size: 18, font: bold, color: rgb(0.1, 0.1, 0.2) });
  page.drawText(`Ma hoa don: ${inv.invoice_code}   |   Ky: ${inv.billing_month}`, { x: 50, y: 745, size: 11, font: reg });
  page.drawText(`Phong: ${inv.room_code}   |   Han thanh toan: ${inv.due_date}`, { x: 50, y: 725, size: 11, font: reg });
  page.drawText(`Khach thue: ${stripVn(inv.tenant_name)}`, { x: 50, y: 705, size: 11, font: reg });

  const lines: [string, number, boolean][] = [
    ["1. Tien phong co ban", inv.room_fee, false],
    ["2. Tien dien sinh hoat", inv.electric_fee, false],
    ["3. Tien nuoc", inv.water_fee, false],
    ["4. Phi dich vu khac (Wifi, xe, rac)", inv.service_total, false],
    ["TONG CONG", inv.total_amount, true],
    ["Da thanh toan", inv.paid_amount, true],
    ["Con no lai", inv.debt_amount, true],
  ];

  let y = 650;
  for (const [label, val, isBold] of lines) {
    const f = isBold ? bold : reg;
    page.drawText(label, { x: 50, y, size: 12, font: f });
    page.drawText(`${Math.round(val).toLocaleString("en-US")} VND`, { x: 380, y, size: 12, font: f });
    y -= 28;
  }

  page.drawText(`Trang thai: ${inv.status.toUpperCase()}`, { x: 50, y: y - 20, size: 12, font: bold });
  page.drawText("Cam on quy khach da su dung dich vu tai NhaTroSaaS.", { x: 50, y: 90, size: 10, font: reg });
  return doc.save();
}

export async function buildRevenuePdf(rows: ReportRow[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);

  page.drawText("BAO CAO TAI CHINH NHATROSAAS", { x: 50, y: 780, size: 16, font: bold });
  page.drawText("Thang       Thu (VND)       Chi (VND)       Loi nhuan       Cong no", { x: 50, y: 740, size: 10, font: bold });
  let y = 715;
  for (const r of rows.slice(0, 20)) {
    const line = `${r.month}     ${Math.round(r.income).toLocaleString("en-US")}     ${Math.round(r.expense).toLocaleString("en-US")}     ${Math.round(r.profit).toLocaleString("en-US")}     ${Math.round(r.debt).toLocaleString("en-US")}`;
    page.drawText(line, { x: 50, y, size: 10, font: reg });
    y -= 20;
  }
  return doc.save();
}
