"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Download, FileSpreadsheet, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch, downloadFile } from "@/lib/api";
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

interface ForecastSummary {
  model: string;
  expiring_contracts_30d: number;
  note: string;
  points: {
    month: string;
    predicted_revenue: number;
    predicted_occupancy_pct: number;
    lower_bound: number;
    upper_bound: number;
  }[];
}

export default function ReportsPage() {
  const [anomalies, setAnomalies] = useState<AnomalyItem[]>([]);
  const [forecast, setForecast] = useState<ForecastSummary | null>(null);

  useEffect(() => {
    apiFetch<AnomalyItem[]>("/api/ai/anomalies").then(setAnomalies).catch(() => {});
    apiFetch<ForecastSummary>("/api/ai/forecast").then(setForecast).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Báo cáo, Bất thường & Dự báo AI</h1>
          <p className="text-sm text-slate-500">
            Tính toán trực tiếp bằng Rust (`grafana/augurs` AutoETS + MAD) & xuất Excel/PDF siêu nhanh.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              downloadFile("/api/reports/export/excel", "bao-cao-nhatrosaas.xlsx").catch((e) =>
                alert(e.message)
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Xuất Excel (.xlsx)
          </button>
          <button
            onClick={() =>
              downloadFile("/api/reports/export/pdf", "bao-cao-nhatrosaas.pdf").catch((e) =>
                alert(e.message)
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
          >
            <Download className="w-4 h-4" />
            Xuất PDF
          </button>
        </div>
      </div>

      {/* Forecast Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-600" />
            <h2 className="font-bold text-lg text-slate-900">Dự báo doanh thu 3 tháng tới</h2>
          </div>
          {forecast && (
            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              Engine: {forecast.model}
            </span>
          )}
        </div>
        {forecast && (
          <p className="text-xs text-slate-500 mb-4">{forecast.note}</p>
        )}
        <div className="h-72">
          {forecast?.points?.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecast.points}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={11} tickFormatter={(v) => `${Math.round(v / 1_000_000)}M`} />
                <Tooltip formatter={(val: number) => formatVND(val)} />
                <Area
                  type="monotone"
                  dataKey="upper_bound"
                  name="Biên trên"
                  stroke="#93c5fd"
                  fill="#dbeafe"
                />
                <Area
                  type="monotone"
                  dataKey="predicted_revenue"
                  name="Doanh thu dự báo"
                  stroke="#4f46e5"
                  fill="#a5b4fc"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              Đang chờ dữ liệu dự báo từ backend Rust...
            </div>
          )}
        </div>
      </div>

      {/* Anomaly Detection List */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 text-rose-600" />
          <h2 className="font-bold text-lg text-slate-900">
            Cảnh báo điện/nước bất thường (`augurs-outlier` MAD + MoM &gt; 30%)
          </h2>
        </div>
        <div className="space-y-3">
          {anomalies.map((a, idx) => (
            <div
              key={`${a.room_code}-${a.meter_type}-${idx}`}
              className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <p className="font-bold text-rose-900">
                  Phòng {a.room_code} • {a.meter_type === "electric" ? "Điện" : "Nước"} ({a.billing_month})
                </p>
                <p className="text-sm text-rose-700">{a.reason}</p>
              </div>
              <div className="text-right shrink-0">
                <span className="inline-block text-xs font-mono px-2 py-0.5 rounded bg-white text-rose-700 border border-rose-200">
                  {a.detector}
                </span>
                {a.mom_change_percent != null && (
                  <p className="text-sm font-bold text-rose-800 mt-1">+{a.mom_change_percent}%</p>
                )}
              </div>
            </div>
          ))}
          {anomalies.length === 0 && (
            <p className="text-sm text-slate-500">Không phát hiện mức tiêu thụ bất thường nào.</p>
          )}
        </div>
      </div>
    </div>
  );
}
