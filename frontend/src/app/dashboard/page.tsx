"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  ChevronRight,
  CreditCard,
  FileText,
  Gauge,
  Map as MapIcon,
  MoreHorizontal,
  Pencil,
  Plus,
  Sparkles,
  Wallet,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useAssistant } from "@/lib/assistant-context";
import { useTheme } from "@/lib/theme-context";
import { formatVND } from "@/lib/format";

interface MonthlyPoint {
  month: string;
  income: number;
  expense: number;
  profit: number;
  debt: number;
}

interface PropertyItem {
  id: string;
  name: string;
  total_rooms: number;
  occupied_rooms: number;
}

interface RecentInvoice {
  id: string;
  room_code: string;
  tenant_name: string;
  billing_month: string;
  total_amount: number;
  paid_amount: number;
  debt_amount: number;
  status: string;
  due_date: string;
}

interface OverviewData {
  total_properties: number;
  total_rooms: number;
  occupied_rooms: number;
  available_rooms: number;
  occupancy_rate: number;
  expiring_contracts_30d: number;
  open_maintenance: number;
  pending_bookings: number;
  total_debt: number;
  total_income_6m: number;
  total_expense_6m: number;
  total_profit_6m: number;
  monthly_series: MonthlyPoint[];
  property_breakdown?: PropertyItem[];
  current_month_billing?: {
    month: string;
    billed: number;
    collected: number;
    debt: number;
    unpaid_count: number;
  } | null;
  revenue_mix?: {
    total: number;
    room_fee: number;
    electric_fee: number;
    water_fee: number;
    other_fee: number;
  };
  recent_invoices?: RecentInvoice[];
}

function shortMonth(ym: string): string {
  const parts = ym.split("-");
  if (parts.length !== 2) return ym;
  return `T${Number(parts[1])}`;
}

function formatMonthLabel(ym: string): string {
  const parts = ym.split("-");
  if (parts.length !== 2) return ym;
  return `Tháng ${parts[1]}/${parts[0]}`;
}

function compactVND(val: number): string {
  const abs = Math.abs(val);
  if (abs >= 1_000_000) {
    const m = val / 1_000_000;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}tr`;
  }
  if (abs >= 1_000) return `${Math.round(val / 1_000)}k`;
  return `${Math.round(val)}`;
}

const AVATAR_PALETTES = [
  "bg-[#EEF8E4] dark:bg-[#8AD046]/18 text-[#3F7A18] dark:text-[#A4E465]",
  "bg-[#FEF3E2] dark:bg-[#F5A446]/18 text-[#B45309] dark:text-[#F8BD73]",
  "bg-[#FEECEF] dark:bg-rose-500/18 text-[#BE123C] dark:text-rose-300",
  "bg-[#EEF2FF] dark:bg-blue-500/18 text-[#3730A3] dark:text-blue-300",
  "bg-[#F1F5F9] dark:bg-white/10 text-[#334155] dark:text-slate-200",
];

const BADGE_PALETTES = [
  "bg-[#69B82F] text-white",
  "bg-[#1F2421] dark:bg-[#2F3731] text-white",
  "bg-[#E59326] text-white",
  "bg-[#2563EB] text-white",
  "bg-[#0F766E] text-white",
];

const STATUS_META: Record<string, { label: string; color: string }> = {
  paid: { label: "Đã thu", color: "text-[var(--accent-lime-ink)]" },
  partial: { label: "Đóng 1 phần", color: "text-amber-600 dark:text-amber-400" },
  unpaid: { label: "Chưa đóng", color: "text-[var(--ink-muted)]" },
  overdue: { label: "Quá hạn", color: "text-rose-600 dark:text-rose-400" },
};

function OccupancyGauge({ percent, isDark }: { percent: number; isDark: boolean }) {
  const segments = 5;
  const filledFloat = (Math.max(0, Math.min(100, percent)) / 100) * segments;
  const cx = 100;
  const cy = 92;
  const r = 72;
  const gapDeg = 5.5;
  const totalDeg = 180;
  const segDeg = (totalDeg - gapDeg * (segments - 1)) / segments;
  const segColors = ["#DFEC4E", "#B6DF48", "#8AD046", "#74C135", "#5EA826"];
  const emptyColor = isDark ? "#242A26" : "#ECEEEB";

  const polarToCartesian = (angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy - r * Math.sin(rad),
    };
  };

  const arcPath = (startDeg: number, endDeg: number) => {
    const start = polarToCartesian(startDeg);
    const end = polarToCartesian(endDeg);
    const largeArc = Math.abs(startDeg - endDeg) > 180 ? 1 : 0;
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  };

  return (
    <div className="relative flex flex-col items-center justify-center pt-1">
      <svg viewBox="0 0 200 108" className="w-full max-w-[186px] h-auto overflow-visible">
        {Array.from({ length: segments }).map((_, i) => {
          const startAngle = 180 - i * (segDeg + gapDeg);
          const endAngle = startAngle - segDeg;
          const isFilled = i + 0.35 <= filledFloat;
          return (
            <path
              key={i}
              d={arcPath(startAngle, endAngle)}
              fill="none"
              stroke={isFilled ? segColors[i] : emptyColor}
              strokeWidth={18}
              strokeLinecap="butt"
            />
          );
        })}
      </svg>
      <div className="-mt-11 text-center">
        <p className="text-[22px] font-bold tracking-[-0.025em] text-[var(--ink-primary)] tabular-nums leading-none">
          {percent}%
        </p>
        <p className="text-[11px] text-[var(--ink-muted)] mt-1">Phòng đang khai thác</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { isOpen: aiOpen, ask } = useAssistant();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeBarIdx, setActiveBarIdx] = useState<number | null>(null);

  useEffect(() => {
    apiFetch<OverviewData>("/api/reports/overview")
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((e) =>
        setError(
          e instanceof Error ? e.message : "Vui lòng đăng nhập tài khoản chủ nhà để xem số liệu."
        )
      );
  }, []);

  const series = useMemo(() => data?.monthly_series ?? [], [data]);
  const selectedIdx = useMemo(() => {
    if (series.length === 0) return -1;
    if (activeBarIdx !== null && activeBarIdx >= 0 && activeBarIdx < series.length) {
      return activeBarIdx;
    }
    return series.length - 1;
  }, [series, activeBarIdx]);

  const activePoint = selectedIdx >= 0 ? series[selectedIdx] : null;

  const maxIncome = useMemo(() => {
    const m = Math.max(...series.map((s) => s.income), 60_000_000);
    return Math.ceil(m / 15_000_000) * 15_000_000;
  }, [series]);

  const maxExpense = useMemo(() => {
    const m = Math.max(...series.map((s) => s.expense), 15_000_000);
    return Math.ceil(m / 10_000_000) * 10_000_000;
  }, [series]);

  const prevProfitDelta = useMemo(() => {
    if (series.length < 2) return null;
    const prev = series[series.length - 2].profit;
    const curr = series[series.length - 1].profit;
    if (!prev) return null;
    return Math.round(((curr - prev) / Math.abs(prev)) * 1000) / 10;
  }, [series]);

  const expenseRatio = useMemo(() => {
    if (!data?.total_income_6m) return 0;
    return Math.round((data.total_expense_6m / data.total_income_6m) * 1000) / 10;
  }, [data]);

  const billingProgress = useMemo(() => {
    const cur = data?.current_month_billing;
    if (!cur || !cur.billed) return { pct: 0, collected: 0, billed: 0, month: "—" };
    return {
      pct: Math.min(100, Math.round((cur.collected / cur.billed) * 100)),
      collected: cur.collected,
      billed: cur.billed,
      month: formatMonthLabel(cur.month),
    };
  }, [data]);

  const mixItems = useMemo(() => {
    const m = data?.revenue_mix;
    const neutralSeg = isDark ? "#333A35" : "#D6D9D4";
    if (!m || !m.total) {
      return [
        { label: "Tiền phòng", pct: 74, color: "#8AD046" },
        { label: "Tiền điện", pct: 16, color: "#E6E646" },
        { label: "Tiền nước", pct: 6, color: "#F5A446" },
        { label: "Dịch vụ khác", pct: 4, color: neutralSeg },
      ];
    }
    const pRoom = Math.round((m.room_fee / m.total) * 100);
    const pElec = Math.round((m.electric_fee / m.total) * 100);
    const pWater = Math.round((m.water_fee / m.total) * 100);
    const pOther = Math.max(0, 100 - pRoom - pElec - pWater);
    return [
      { label: "Tiền phòng", pct: pRoom, color: "#7CC43B" },
      { label: "Tiền điện", pct: pElec, color: "#E5E342" },
      { label: "Tiền nước", pct: pWater, color: "#F5A446" },
      { label: "Dịch vụ khác", pct: pOther, color: neutralSeg },
    ];
  }, [data, isDark]);

  const recentInvoices = data?.recent_invoices ?? [];
  const quickRooms = recentInvoices.slice(0, 5);
  const properties = data?.property_breakdown ?? [];

  const outerGridClass = aiOpen
    ? "grid grid-cols-1 2xl:grid-cols-12 gap-4 items-start"
    : "grid grid-cols-1 xl:grid-cols-12 gap-4 items-start";
  const leftZoneClass = aiOpen ? "2xl:col-span-8 space-y-4 min-w-0" : "xl:col-span-8 space-y-4 min-w-0";
  const rightZoneClass = aiOpen
    ? "2xl:col-span-4 grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-1 gap-4 min-w-0"
    : "xl:col-span-4 space-y-4 min-w-0";

  const inactiveBarMain = isDark ? "#232825" : "#ECEEEB";
  const inactiveBarSub = isDark ? "#1E2320" : "#F1F2EF";
  const gridStroke = isDark ? "rgba(255,255,255,0.06)" : "#F1F2EF";
  const zeroStroke = isDark ? "rgba(255,255,255,0.12)" : "#E4E6E2";
  const tickColor = isDark ? "#767E77" : "#9AA0A8";
  const activeAxisColor = isDark ? "#F2F4F0" : "#141517";

  return (
    <div className="space-y-4">
      {error && (
        <div className="px-4 py-3 rounded-2xl bg-amber-500/12 border border-amber-500/25 text-amber-800 dark:text-amber-200 text-[13px] flex items-center justify-between gap-3">
          <span>{error}</span>
          <Link
            href="/login"
            className="shrink-0 font-semibold text-[var(--ink-primary)] hover:underline"
          >
            Đăng nhập →
          </Link>
        </div>
      )}

      {/* Main 12-Col ACRU Bento Grid (8 Left + 4 Right) */}
      <div className={outerGridClass}>
        {/* ================= LEFT ZONE (8 COLS) ================= */}
        <div className={leftZoneClass}>
          {/* BAND 1: Hero Cashflow & Balance Overview Card */}
          <section className="surface-card p-5 lg:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-[28px] lg:text-[32px] leading-[36px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums">
                  {data ? formatVND(data.total_profit_6m) : "—"}
                </p>
                <p className="text-[12.5px] text-[var(--ink-muted)] mt-0.5">
                  Lợi nhuận ròng 6 tháng gần nhất
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-3 text-[11.5px] text-[var(--ink-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-[3px] bg-[#E5E342]" />
                    Thu nhập
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-[3px] bg-[#8AD046]" />
                    Lợi nhuận
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-[3px] bg-[#F5A446]" />
                    Chi phí
                  </span>
                </div>
                <Link
                  href="/dashboard/reports"
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[12px] font-medium text-[var(--ink-primary)] transition-colors"
                >
                  <span>6 tháng</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-8 relative min-h-[224px]">
                {series.length > 0 ? (
                  <div className="relative">
                    <svg
                      viewBox="0 0 500 220"
                      className="w-full h-[220px] select-none overflow-visible"
                      role="img"
                      aria-label="Biểu đồ dòng tiền 6 tháng"
                    >
                      <defs>
                        <pattern
                          id="acruHatchLime"
                          width="7"
                          height="7"
                          patternUnits="userSpaceOnUse"
                          patternTransform="rotate(-45)"
                        >
                          <rect width="7" height="7" fill="#8AD046" />
                          <line
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="7"
                            stroke="rgba(255,255,255,0.34)"
                            strokeWidth="2.4"
                          />
                        </pattern>
                        <pattern
                          id="acruHatchAmber"
                          width="7"
                          height="7"
                          patternUnits="userSpaceOnUse"
                          patternTransform="rotate(-45)"
                        >
                          <rect width="7" height="7" fill="#F5A446" />
                          <line
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="7"
                            stroke="rgba(255,255,255,0.28)"
                            strokeWidth="2.2"
                          />
                        </pattern>
                      </defs>

                      {[
                        { y: 20, label: compactVND(maxIncome) },
                        { y: 65, label: compactVND(Math.round((maxIncome * 2) / 3)) },
                        { y: 110, label: compactVND(Math.round(maxIncome / 3)) },
                        { y: 155, label: "0" },
                        { y: 192, label: `-${compactVND(maxExpense)}` },
                      ].map((tick) => (
                        <g key={tick.y}>
                          <line
                            x1="36"
                            y1={tick.y}
                            x2="492"
                            y2={tick.y}
                            stroke={tick.label === "0" ? zeroStroke : gridStroke}
                            strokeWidth="1"
                          />
                          <text
                            x="28"
                            y={tick.y + 4}
                            textAnchor="end"
                            fontSize="10.5"
                            fill={tickColor}
                            className="tabular-nums"
                          >
                            {tick.label}
                          </text>
                        </g>
                      ))}

                      {series.map((pt, idx) => {
                        const slotW = 444 / series.length;
                        const cx = 44 + slotW * idx + slotW / 2;
                        const barW = Math.min(44, Math.max(30, slotW * 0.56));
                        const x = cx - barW / 2;
                        const baseline = 155;
                        const posTotalH = Math.max(22, (pt.income / maxIncome) * 130);
                        const capH = Math.min(20, Math.max(11, posTotalH * 0.2));
                        const mainH = Math.max(14, posTotalH - capH - 4);
                        const mainY = baseline - mainH;
                        const capY = mainY - capH - 4;
                        const expH = Math.max(10, Math.min(34, (pt.expense / maxExpense) * 32));
                        const isActive = idx === selectedIdx;

                        return (
                          <g
                            key={pt.month}
                            className="cursor-pointer"
                            onMouseEnter={() => setActiveBarIdx(idx)}
                            onClick={() => setActiveBarIdx(idx)}
                          >
                            <rect
                              x={cx - slotW / 2}
                              y={10}
                              width={slotW}
                              height={196}
                              fill="transparent"
                            />
                            <rect
                              x={x}
                              y={capY}
                              width={barW}
                              height={capH}
                              rx="7"
                              fill={isActive ? "#E6E646" : inactiveBarSub}
                              style={{ transition: "fill 180ms ease" }}
                            />
                            <rect
                              x={x}
                              y={mainY}
                              width={barW}
                              height={mainH}
                              rx="8"
                              fill={isActive ? "url(#acruHatchLime)" : inactiveBarMain}
                              style={{ transition: "fill 180ms ease" }}
                            />
                            <rect
                              x={x}
                              y={baseline + 4}
                              width={barW}
                              height={expH}
                              rx="7"
                              fill={isActive ? "url(#acruHatchAmber)" : inactiveBarSub}
                              style={{ transition: "fill 180ms ease" }}
                            />
                            <text
                              x={cx}
                              y={214}
                              textAnchor="middle"
                              fontSize="11"
                              fontWeight={isActive ? "600" : "500"}
                              fill={isActive ? activeAxisColor : tickColor}
                            >
                              {shortMonth(pt.month)}
                            </text>
                          </g>
                        );
                      })}
                    </svg>

                    {activePoint && (
                      <div
                        className="pointer-events-none absolute top-4 rounded-xl border border-[var(--border-strong)] shadow-[0_12px_28px_rgba(0,0,0,0.12)] px-3 py-2 text-[11.5px] min-w-[164px] transition-all duration-200 backdrop-blur-xs"
                        style={{
                          backgroundColor: "var(--tooltip-bg)",
                          left:
                            selectedIdx >= series.length - 2
                              ? "auto"
                              : `${Math.min(54, Math.max(18, ((selectedIdx + 1) / Math.max(1, series.length)) * 84 + 6))}%`,
                          right:
                            selectedIdx === series.length - 1
                              ? "92px"
                              : selectedIdx === series.length - 2
                              ? "162px"
                              : "auto",
                        }}
                      >
                        <p className="text-[11px] font-semibold text-[var(--ink-primary)] mb-1.5">
                          {formatMonthLabel(activePoint.month)}
                        </p>
                        <div className="space-y-1 tabular-nums">
                          <div className="flex items-center justify-between gap-3">
                            <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#E5E342]" />
                              Tổng thu
                            </span>
                            <span className="font-semibold text-[var(--ink-primary)]">
                              {formatVND(activePoint.income)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#7CC43B]" />
                              Lợi nhuận
                            </span>
                            <span className="font-semibold text-[var(--ink-primary)]">
                              {formatVND(activePoint.profit)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#F5A446]" />
                              Tổng chi
                            </span>
                            <span className="font-semibold text-[var(--ink-primary)]">
                              {formatVND(activePoint.expense)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-[220px] flex items-center justify-center text-sm text-[var(--ink-muted)]">
                    Đang tải biểu đồ dòng tiền...
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 lg:border-l lg:border-[var(--border-hairline)] lg:pl-5 flex flex-col justify-between gap-4 py-1">
                <div>
                  <p className="text-[12px] text-[var(--ink-muted)]">Tổng thu 6 tháng</p>
                  <p className="text-[20px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums whitespace-nowrap mt-0.5">
                    {data ? formatVND(data.total_income_6m) : "—"}
                  </p>
                  <p className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--accent-lime-ink)] mt-0.5 tabular-nums">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    {prevProfitDelta !== null
                      ? `${prevProfitDelta >= 0 ? "+" : ""}${prevProfitDelta}% so với tháng trước`
                      : "Ổn định 6 kỳ"}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)]">
                  <p className="text-[12px] text-[var(--ink-muted)]">Tổng chi vận hành</p>
                  <p className="text-[20px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums whitespace-nowrap mt-0.5">
                    {data ? formatVND(data.total_expense_6m) : "—"}
                  </p>
                  <p className="inline-flex items-center gap-1 text-[11.5px] font-medium text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums">
                    <ArrowDownRight className="w-3.5 h-3.5" />
                    Chiếm {expenseRatio}% tổng thu
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)]">
                  <p className="text-[12px] text-[var(--ink-muted)]">Công nợ chưa thu</p>
                  <p className="text-[20px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums whitespace-nowrap mt-0.5">
                    {data ? formatVND(data.total_debt) : "—"}
                  </p>
                  <button
                    type="button"
                    onClick={() => void ask("Tháng này còn những phòng nào chưa đóng tiền?")}
                    className="inline-flex items-center gap-1 text-[11.5px] font-medium text-rose-600 dark:text-rose-400 hover:opacity-80 mt-0.5 transition-opacity"
                  >
                    <span>
                      {data?.current_month_billing?.unpaid_count ?? 0} phòng cần nhắc đóng
                    </span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* BAND 2: 2 Medium Bento Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="surface-card p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                    Tiến độ thu tiền {billingProgress.month}
                  </h2>
                  <p className="text-[11.5px] text-[var(--ink-muted)] mt-0.5">
                    Tỷ lệ hoàn tất hóa đơn kỳ hiện tại
                  </p>
                </div>
                <Link
                  href="/dashboard/invoices"
                  title="Mở bảng hóa đơn"
                  className="w-8 h-8 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition-colors shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-2">
                <div className="h-[18px] w-full rounded-md bg-[var(--bg-muted-bar)] overflow-hidden p-[2px]">
                  <div
                    className="h-full rounded-[4px] bg-hatch-lime transition-all duration-500"
                    style={{ width: `${Math.max(8, billingProgress.pct)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[12px] tabular-nums">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {formatVND(billingProgress.collected)}
                    <span className="font-normal text-[var(--ink-muted)] ml-1.5">
                      ({billingProgress.pct}%)
                    </span>
                  </span>
                  <span className="text-[var(--ink-muted)]">{formatVND(billingProgress.billed)}</span>
                </div>
              </div>
            </section>

            <section className="surface-card p-5 relative overflow-hidden flex flex-col justify-between gap-3">
              <div className="pr-16">
                <h2 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                  Gợi ý xử lý nhanh từ trợ lý
                </h2>
                <p className="text-[12px] text-[var(--ink-secondary)] mt-1 leading-relaxed">
                  Hiện có{" "}
                  <strong className="font-semibold text-[var(--ink-primary)]">
                    {data?.expiring_contracts_30d ?? 0} hợp đồng
                  </strong>{" "}
                  sắp hết hạn,{" "}
                  <strong className="font-semibold text-[var(--ink-primary)]">
                    {data?.open_maintenance ?? 0} sự cố
                  </strong>{" "}
                  và{" "}
                  <strong className="font-semibold text-[var(--ink-primary)]">
                    {data?.pending_bookings ?? 0} lịch hẹn
                  </strong>{" "}
                  xem phòng.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pr-14">
                <button
                  type="button"
                  onClick={() => void ask("Tháng này còn những phòng nào chưa đóng tiền?")}
                  className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-lime-ink)] transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#8AD046]" />
                  <span>Phòng nào chưa đóng tiền tháng này?</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Pastel Pixel Mosaic Corner */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-3 bottom-3 grid grid-cols-4 gap-1 opacity-85"
              >
                <span className="w-3.5 h-3.5 rounded-[4px]" />
                <span className="w-3.5 h-3.5 rounded-[4px]" />
                <span className="w-3.5 h-3.5 rounded-[4px]" />
                <span className="w-3.5 h-3.5 rounded-[4px] bg-[#F5A446]/45" />

                <span className="w-3.5 h-3.5 rounded-[4px]" />
                <span className="w-3.5 h-3.5 rounded-[4px]" />
                <span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--bg-muted-bar)]" />
                <span className="w-3.5 h-3.5 rounded-[4px] bg-[#F5A446]/75" />

                <span className="w-3.5 h-3.5 rounded-[4px]" />
                <span className="w-3.5 h-3.5 rounded-[4px] bg-[#8AD046]/35" />
                <span className="w-3.5 h-3.5 rounded-[4px] bg-[#8AD046]/60" />
                <span className="w-3.5 h-3.5 rounded-[4px] bg-[#8AD046]/85" />

                <span className="w-3.5 h-3.5 rounded-[4px] bg-[#8AD046]/20" />
                <span className="w-3.5 h-3.5 rounded-[4px] bg-[#8AD046]/45" />
                <span className="w-3.5 h-3.5 rounded-[4px] bg-[#8AD046]/75" />
                <span className="w-3.5 h-3.5 rounded-[4px] bg-[#8AD046]" />
              </div>
            </section>
          </div>

          {/* BAND 3: 3 Compact Bottom Analytics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <section className="surface-card p-5 flex flex-col justify-between gap-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                    Cơ cấu nguồn thu
                  </h2>
                  <p className="text-[11px] text-[var(--ink-muted)]">Tỷ trọng trên hóa đơn</p>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                  6 kỳ
                </span>
              </div>

              <div>
                <p className="text-[20px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums whitespace-nowrap">
                  {data?.revenue_mix ? formatVND(data.revenue_mix.total) : "—"}
                </p>
                <div className="mt-2.5 flex items-center gap-1 h-4">
                  {mixItems.map((seg) => (
                    <div
                      key={seg.label}
                      className="h-full rounded-[4px] transition-all"
                      style={{
                        width: `${Math.max(seg.pct, 6)}%`,
                        backgroundColor: seg.color,
                      }}
                      title={`${seg.label}: ${seg.pct}%`}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                {mixItems.map((seg) => (
                  <div
                    key={seg.label}
                    className="flex items-center justify-between text-[12px] tabular-nums"
                  >
                    <span className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
                      <span
                        className="w-2 h-2 rounded-[2px] shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      {seg.label}
                    </span>
                    <span className="font-semibold text-[var(--ink-primary)]">{seg.pct}%</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="surface-card p-5 flex flex-col justify-between gap-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                    Tỷ lệ lấp đầy
                  </h2>
                  <p className="text-[11px] text-[var(--ink-muted)]">Hiện trạng toàn khu</p>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--ink-secondary)] tabular-nums">
                  {data?.total_rooms ?? 0} phòng
                </span>
              </div>

              <OccupancyGauge percent={data?.occupancy_rate ?? 0} isDark={isDark} />

              <p className="text-[11.5px] text-[var(--ink-secondary)] text-center leading-snug pt-1 tabular-nums">
                {data
                  ? `${data.occupied_rooms} phòng đang ở · ${data.available_rooms} phòng sẵn sàng đón khách`
                  : "Đang tải số liệu phòng"}
              </p>
            </section>

            <section className="surface-card p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                  Theo dõi khu trọ
                </h2>
                <Link
                  href="/dashboard/floor-plan"
                  className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[var(--ink-primary)] transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>Sơ đồ</span>
                </Link>
              </div>

              <div className="space-y-3">
                {properties.map((prop, idx) => {
                  const pct =
                    prop.total_rooms > 0
                      ? Math.round((prop.occupied_rooms / prop.total_rooms) * 100)
                      : 0;
                  return (
                    <Link key={prop.id} href="/dashboard/floor-plan" className="block group">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[var(--bg-subtle)] group-hover:bg-[var(--accent-lime-soft)] flex items-center justify-center shrink-0 transition-colors">
                          <Building2 className="w-4 h-4 text-[var(--ink-secondary)] group-hover:text-[var(--accent-lime-ink)]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 text-[12px]">
                            <span className="font-medium text-[var(--ink-primary)] truncate">
                              {prop.name}
                            </span>
                            <span className="text-[11px] font-semibold text-[var(--ink-secondary)] tabular-nums shrink-0">
                              {prop.occupied_rooms}/{prop.total_rooms}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[var(--bg-muted-bar)] overflow-hidden mt-1.5">
                            <div
                              className={`h-full rounded-full ${
                                idx % 2 === 0 ? "bg-hatch-lime" : "bg-hatch-amber"
                              }`}
                              style={{ width: `${Math.max(10, pct)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}

                <Link
                  href="/dashboard/contracts"
                  className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)] text-[12px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors"
                >
                  <span>Hợp đồng sắp gia hạn (30 ngày)</span>
                  <span className="font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full tabular-nums">
                    {data?.expiring_contracts_30d ?? 0}
                  </span>
                </Link>
              </div>
            </section>
          </div>
        </div>

        {/* ================= RIGHT RAIL (4 COLS) ================= */}
        <div className={rightZoneClass}>
          <section className="surface-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">Quỹ thu tiền</h2>
                <p className="text-[11.5px] text-[var(--ink-muted)]">
                  Tài khoản nhận tiền phòng & cọc
                </p>
              </div>
              <Link
                href="/dashboard/cashflow"
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[12px] font-medium text-[var(--ink-primary)] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ghi thu</span>
              </Link>
            </div>

            <div className="relative flex items-stretch gap-2.5 overflow-hidden">
              <div
                className="relative flex-1 min-w-0 rounded-[18px] p-4 text-white overflow-hidden select-none"
                style={{
                  background: "linear-gradient(135deg, #9BE052 0%, #7AC538 52%, #5AA622 100%)",
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/20 blur-2xl"
                />
                <div className="relative flex items-center justify-between">
                  <span className="text-[11px] font-medium text-white/90">Tài khoản thu hộ</span>
                  <span className="text-[13px] font-extrabold tracking-wider text-white">
                    VIETQR
                  </span>
                </div>

                <div className="relative my-4 flex items-center justify-between">
                  <svg width="32" height="24" viewBox="0 0 32 24" fill="none">
                    <rect
                      x="0.5"
                      y="0.5"
                      width="31"
                      height="23"
                      rx="4.5"
                      fill="#E5C878"
                      fillOpacity="0.92"
                      stroke="rgba(255,255,255,0.45)"
                    />
                    <path
                      d="M11 1V23M21 1V23M1 9H11M21 9H31M1 15H11M21 15H31"
                      stroke="rgba(120,88,20,0.45)"
                      strokeWidth="1"
                    />
                  </svg>
                  <span className="text-[14px] font-bold tracking-[-0.01em] tabular-nums text-white drop-shadow-xs">
                    {data ? formatVND(data.total_profit_6m) : "—"}
                  </span>
                </div>

                <div className="relative flex items-end justify-between gap-2 pt-1">
                  <div className="min-w-0">
                    <p className="text-[11px] tracking-[0.14em] text-white/85 tabular-nums">
                      •••• •••• •••• 8686
                    </p>
                    <p className="text-[12px] font-semibold text-white truncate mt-0.5">
                      {user?.full_name || "Trần Minh Quang"}
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-white/85 tabular-nums shrink-0">
                    12/28
                  </span>
                </div>
              </div>

              <div className="w-[56px] shrink-0 rounded-[18px] bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-2.5 py-3.5 flex flex-col justify-between overflow-hidden select-none">
                <span className="text-[9.5px] font-medium text-[var(--ink-muted)] whitespace-nowrap">
                  Quỹ cọc
                </span>
                <div className="w-6 h-4 rounded-[3px] bg-[var(--bg-muted-bar)]" />
                <span className="text-[10px] text-[var(--ink-muted)] tabular-nums">••42</span>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2 pt-0.5">
              {[
                { href: "/dashboard/invoices", label: "Thu tiền", icon: CreditCard },
                { href: "/dashboard/meters", label: "Ghi điện", icon: Gauge },
                { href: "/dashboard/contracts", label: "Hợp đồng", icon: FileText },
                { href: "/dashboard/floor-plan", label: "Sơ đồ", icon: MapIcon },
                { href: "/dashboard/reports", label: "Báo cáo", icon: BarChart3 },
              ].map((act) => {
                const Icon = act.icon;
                return (
                  <Link
                    key={act.href}
                    href={act.href}
                    className="group flex flex-col items-center gap-1.5"
                  >
                    <span className="w-full aspect-square max-w-[46px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] group-hover:border-[var(--border-strong)] group-hover:bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)] transition-colors">
                      <Icon className="w-[17px] h-[17px]" />
                    </span>
                    <span className="text-[11px] font-medium text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)] truncate">
                      {act.label}
                    </span>
                  </Link>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[var(--border-hairline)]">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                  Tra nhanh theo phòng
                </span>
                <Link
                  href="/dashboard/invoices"
                  className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors"
                  aria-label="Xem tất cả phòng"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {quickRooms.map((inv, idx) => {
                  const isUnpaid = inv.status !== "paid";
                  return (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() =>
                        void ask(
                          `Kiểm tra chi tiết hóa đơn và tình trạng thanh toán của phòng ${inv.room_code}`
                        )
                      }
                      className="group flex flex-col items-center gap-1.5"
                      title={`Hỏi trợ lý về phòng ${inv.room_code} (${inv.tenant_name})`}
                    >
                      <span
                        className={`relative w-10 h-10 rounded-full flex items-center justify-center text-[11px] font-bold transition-transform group-hover:scale-105 ${
                          AVATAR_PALETTES[idx % AVATAR_PALETTES.length]
                        }`}
                      >
                        {inv.room_code}
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[var(--bg-surface)] ${
                            isUnpaid ? "bg-rose-500" : "bg-[#7CC43B]"
                          }`}
                        />
                      </span>
                      <span className="text-[11px] text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)] truncate max-w-full">
                        {inv.tenant_name.split(" ").slice(-1)[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="surface-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">Hóa đơn gần đây</h2>
              <Link
                href="/dashboard/invoices"
                className="inline-flex items-center gap-1 text-[11.5px] font-medium px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors"
              >
                <span>Tất cả</span>
                <ChevronRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="divide-y divide-[var(--border-hairline)]">
              {recentInvoices.slice(0, 5).map((inv, idx) => {
                const meta = STATUS_META[inv.status] ?? {
                  label: inv.status,
                  color: "text-[var(--ink-muted)]",
                };
                const isPaid = inv.status === "paid";
                const displayAmount = isPaid ? inv.total_amount : inv.debt_amount || inv.total_amount;
                return (
                  <Link
                    key={inv.id}
                    href="/dashboard/invoices"
                    className="py-2.5 flex items-center justify-between gap-3 group hover:bg-[var(--bg-subtle)] -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                          BADGE_PALETTES[idx % BADGE_PALETTES.length]
                        }`}
                      >
                        {inv.room_code}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                          Phòng {inv.room_code} · {inv.tenant_name}
                        </p>
                        <p className="text-[11px] text-[var(--ink-muted)] truncate">
                          {formatMonthLabel(inv.billing_month)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-[13px] font-semibold text-[var(--ink-primary)] tabular-nums">
                        {isPaid ? "+" : ""} {formatVND(displayAmount)}
                      </p>
                      <p className={`text-[11px] font-medium ${meta.color}`}>{meta.label}</p>
                    </div>
                  </Link>
                );
              })}

              {recentInvoices.length === 0 && (
                <div className="py-8 text-center text-xs text-[var(--ink-muted)] flex flex-col items-center gap-2">
                  <Wallet className="w-5 h-5 opacity-40" />
                  <span>Chưa có hóa đơn gần đây</span>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
