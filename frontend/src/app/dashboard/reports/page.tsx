"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Download, FileSpreadsheet, TrendingUp } from "lucide-react";
import { apiFetch, downloadFile } from "@/lib/api";
import { useTheme } from "@/lib/theme-context";
import { formatVND } from "@/lib/format";

interface AnomalyItem {
  room_code: string;
  meter_type: string;
  billing_month: string;
  consumption: number;
  mom_change_percent?: number | null;
  detector: string;
  reason?: string | null;
}

interface ForecastPoint {
  month: string;
  predicted_revenue: number;
  predicted_occupancy_pct: number;
  lower_bound: number;
  upper_bound: number;
}

interface ForecastSummary {
  model: string;
  expiring_contracts_30d: number;
  note: string;
  points: ForecastPoint[];
}

function formatMonth(ym: string) {
  const parts = ym.split("-");
  return parts.length === 2 ? `Tháng ${parts[1]}/${parts[0]}` : ym;
}

export default function ReportsPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [anomalies, setAnomalies] = useState<AnomalyItem[]>([]);
  const [forecast, setForecast] = useState<ForecastSummary | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number>(0);

  useEffect(() => {
    apiFetch<AnomalyItem[]>("/api/ai/anomalies").then(setAnomalies).catch(() => {});
    apiFetch<ForecastSummary>("/api/ai/forecast").then(setForecast).catch(() => {});
  }, []);

  const points = forecast?.points ?? [];
  const total3mForecast = useMemo(
    () => points.reduce((sum, p) => sum + p.predicted_revenue, 0),
    [points]
  );
  const maxVal = useMemo(() => {
    const m = Math.max(...points.map((p) => p.upper_bound || p.predicted_revenue), 60_000_000);
    return Math.ceil(m / 15_000_000) * 15_000_000;
  }, [points]);

  const activePoint = points[hoverIdx] ?? points[0] ?? null;
  const gridStroke = isDark ? "rgba(255,255,255,0.06)" : "#F1F2EF";
  const tickColor = isDark ? "#767E77" : "#8C929C";

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Báo cáo & Dự báo doanh thu
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Ước tính doanh thu 3 tháng tới, phát hiện tiêu thụ điện nước tăng cao và xuất sổ sách.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              downloadFile("/api/reports/export/excel", "bao-cao-so-tro.xlsx").catch((e) =>
                alert(e.message)
              )
            }
            className="h-10 px-4 btn-secondary text-[13px] inline-flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#69B82F]" />
            <span>Xuất Excel</span>
          </button>
          <button
            onClick={() =>
              downloadFile("/api/reports/export/pdf", "bao-cao-so-tro.pdf").catch((e) =>
                alert(e.message)
              )
            }
            className="h-10 px-4 btn-primary text-[13px] inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Xuất PDF</span>
          </button>
        </div>
      </div>

      {/* Forecast Card — Clean ACRU SVG Hatched Comparison */}
      <section className="surface-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-[12px] font-medium text-[var(--ink-muted)]">
              Ước tính doanh thu 3 tháng tới
            </p>
            <p className="text-[30px] leading-[36px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums mt-1">
              {total3mForecast > 0 ? formatVND(total3mForecast) : "—"}
            </p>
            {forecast && (
              <p className="text-[12.5px] text-[var(--ink-secondary)] mt-1">
                Có {forecast.expiring_contracts_30d} hợp đồng đến hạn gia hạn trong 30 ngày tới.
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)] text-[12px] font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Phân tích theo lịch sử 6 kỳ gần nhất</span>
          </div>
        </div>

        {points.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8">
              <svg viewBox="0 0 560 220" className="w-full h-[220px] select-none overflow-visible">
                <defs>
                  <pattern
                    id="reportHatchLime"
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
                </defs>

                {[1, 0.667, 0.333, 0].map((ratio, i) => {
                  const y = 20 + i * 54;
                  const labelVal = Math.round((maxVal * ratio) / 1_000_000);
                  return (
                    <g key={i}>
                      <line x1="42" y1={y} x2="544" y2={y} stroke={gridStroke} strokeWidth="1" />
                      <text
                        x="34"
                        y={y + 4}
                        textAnchor="end"
                        fontSize="11"
                        fill={tickColor}
                        className="tabular-nums"
                      >
                        {labelVal}tr
                      </text>
                    </g>
                  );
                })}

                {points.map((pt, idx) => {
                  const slotW = 480 / points.length;
                  const cx = 56 + slotW * idx + slotW / 2;
                  const barW = 72;
                  const x = cx - barW / 2;
                  const base = 182;
                  const upperH = Math.max(24, (pt.upper_bound / maxVal) * 158);
                  const predH = Math.max(20, (pt.predicted_revenue / maxVal) * 158);
                  const isActive = idx === hoverIdx;

                  return (
                    <g
                      key={pt.month}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoverIdx(idx)}
                      onClick={() => setHoverIdx(idx)}
                    >
                      {/* Upper bound translucent range */}
                      <rect
                        x={x}
                        y={base - upperH}
                        width={barW}
                        height={upperH}
                        rx="12"
                        fill={isDark ? "#202622" : "#ECEEEB"}
                      />
                      {/* Predicted main bar */}
                      <rect
                        x={x}
                        y={base - predH}
                        width={barW}
                        height={predH}
                        rx="12"
                        fill={isActive ? "url(#reportHatchLime)" : isDark ? "#2C332E" : "#DDE2DC"}
                        style={{ transition: "fill 180ms ease" }}
                      />
                      <text
                        x={cx}
                        y={base - predH - 8}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="600"
                        fill={isActive ? (isDark ? "#F2F4F0" : "#141517") : tickColor}
                        className="tabular-nums"
                      >
                        {Math.round(pt.predicted_revenue / 1_000_000)}tr
                      </text>
                      <text
                        x={cx}
                        y={206}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight={isActive ? "600" : "500"}
                        fill={isActive ? (isDark ? "#F2F4F0" : "#141517") : tickColor}
                      >
                        {formatMonth(pt.month)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {activePoint && (
              <div className="lg:col-span-4 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-5 space-y-3">
                <p className="text-[12px] font-medium text-[var(--ink-muted)]">
                  Chi tiết {formatMonth(activePoint.month)}
                </p>
                <div>
                  <p className="text-[24px] font-bold text-[var(--ink-primary)] tabular-nums">
                    {formatVND(activePoint.predicted_revenue)}
                  </p>
                  <p className="text-[12px] text-[var(--accent-lime-ink)] mt-0.5 tabular-nums">
                    Công suất dự kiến {activePoint.predicted_occupancy_pct}%
                  </p>
                </div>
                <div className="pt-3 border-t border-[var(--border-hairline)] space-y-1.5 text-[12.5px] tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Mức thận trọng</span>
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {formatVND(activePoint.lower_bound)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Mức lạc quan</span>
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {formatVND(activePoint.upper_bound)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="h-44 flex items-center justify-center text-sm text-[var(--ink-muted)]">
            Đang tổng hợp dữ liệu dự báo...
          </div>
        )}
      </section>

      {/* Anomaly Detection List */}
      <section className="surface-card overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                Cảnh báo tiêu thụ điện nước tăng cao
              </h2>
              <p className="text-[12px] text-[var(--ink-muted)]">
                Các phòng có mức tiêu thụ tăng trên 30% so với tháng trước
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/meters"
            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[12px] font-medium text-[var(--ink-primary)] transition-colors"
          >
            <span>Mở bảng điện nước</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-[var(--border-hairline)]">
          {anomalies.map((a, idx) => (
            <div
              key={`${a.room_code}-${a.meter_type}-${idx}`}
              className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--bg-subtle)] transition-colors"
            >
              <div className="flex items-start gap-3">
                <span className="mt-1.5 w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                <div>
                  <p className="text-[14px] font-semibold text-[var(--ink-primary)]">
                    Phòng {a.room_code} · {a.meter_type === "electric" ? "Điện" : "Nước"} (
                    {formatMonth(a.billing_month)})
                  </p>
                  <p className="text-[12.5px] text-[var(--ink-secondary)] mt-0.5">
                    Tiêu thụ {a.consumption} {a.meter_type === "electric" ? "kWh" : "m³"} — cần kiểm
                    tra đồng hồ hoặc thiết bị rò rỉ.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {a.mom_change_percent != null && (
                  <span className="px-2.5 py-1 rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-400 text-[12.5px] font-semibold tabular-nums">
                    +{a.mom_change_percent}% so với kỳ trước
                  </span>
                )}
              </div>
            </div>
          ))}
          {anomalies.length === 0 && (
            <div className="px-6 py-10 text-center text-[13px] text-[var(--ink-muted)]">
              Chưa phát hiện phòng nào tiêu thụ điện nước tăng bất thường.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
