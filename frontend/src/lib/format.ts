import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatVND(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "0 đ";
  return new Intl.NumberFormat("vi-VN").format(Math.round(num)) + " đ";
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN").format(d);
}

export function currentMonthYM(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export const ROOM_STATUS_META: Record<
  string,
  { label: string; badge: string; fill: string; stroke: string; text: string }
> = {
  available: {
    label: "Phòng trống",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    fill: "#d1fae5",
    stroke: "#059669",
    text: "#065f46",
  },
  occupied: {
    label: "Đang thuê",
    badge: "bg-indigo-100 text-indigo-800 border-indigo-200",
    fill: "#e0e7ff",
    stroke: "#4f46e5",
    text: "#312e81",
  },
  reserved: {
    label: "Đã cọc giữ chỗ",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    fill: "#fef3c7",
    stroke: "#d97706",
    text: "#92400e",
  },
  maintenance: {
    label: "Đang bảo trì",
    badge: "bg-rose-100 text-rose-800 border-rose-200",
    fill: "#ffe4e6",
    stroke: "#e11d48",
    text: "#9f1239",
  },
};

export const INVOICE_STATUS_META: Record<string, { label: string; badge: string }> = {
  paid: { label: "Đã thanh toán", badge: "bg-emerald-100 text-emerald-800" },
  partial: { label: "Thanh toán một phần", badge: "bg-amber-100 text-amber-800" },
  unpaid: { label: "Chưa đóng", badge: "bg-slate-200 text-slate-800" },
  overdue: { label: "Quá hạn", badge: "bg-rose-100 text-rose-800" },
};

export const PRIORITY_META: Record<string, { label: string; badge: string }> = {
  low: { label: "Thấp", badge: "bg-slate-100 text-slate-700" },
  medium: { label: "Trung bình", badge: "bg-blue-100 text-blue-800" },
  high: { label: "Cao", badge: "bg-amber-100 text-amber-800" },
  urgent: { label: "Khẩn cấp", badge: "bg-rose-100 text-rose-800" },
};
