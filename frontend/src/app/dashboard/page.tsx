"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertTriangle, Building2, CalendarClock, CreditCard, DoorOpen, Sparkles, TrendingUp, Wrench } from "lucide-react";
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";

interface OverviewData {
  total_properties: number; total_rooms: number; occupied_rooms: number; available_rooms: number;
  occupancy_rate: number; expiring_contracts_30d: number; open_maintenance: number; pending_bookings: number;
  total_debt: number; total_income_6m: number; total_expense_6m: number; total_profit_6m: number;
  monthly_series: { month: string; income: number; expense: number; profit: number; debt: number }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<OverviewData>("/api/reports/overview").then(setData).catch((e) => setError(e instanceof Error ? e.message : "Vui lòng đăng nhập."));
  }, []);

  const kpis = [
    { label: "Tỷ lệ lấp đầy", value: data ? `${data.occupancy_rate}%` : "—", sub: data ? `${data.occupied_rooms}/${data.total_rooms} phòng đang thuê` : "Cần kết nối API", icon: DoorOpen, color: "bg-indigo-50 text-indigo-600" },
    { label: "Lợi nhuận 6 tháng", value: data ? formatVND(data.total_profit_6m) : "—", sub: data ? `Thu: ${formatVND(data.total_income_6m)}` : "Tự động tổng hợp", icon: TrendingUp, color: "bg-emerald-50 text-emerald-600" },
    { label: "Tổng công nợ chưa thu", value: data ? formatVND(data.total_debt) : "—", sub: "Hóa đơn chưa đóng / quá hạn", icon: CreditCard, color: "bg-rose-50 text-rose-600" },
    { label: "Hợp đồng sắp hết hạn", value: data ? `${data.expiring_contracts_30d} HĐ` : "—", sub: "Trong vòng 30 ngày tới", icon: AlertTriangle, color: "bg-amber-50 text-amber-600" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tổng quan hoạt động</h1>
          <p className="text-sm text-slate-500">Theo dõi doanh thu, lấp đầy, công nợ và cảnh báo thông minh thời gian thực.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/floor-plan" className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium hover:bg-slate-50">Xem sơ đồ tầng</Link>
          <Link href="/dashboard/ai-assistant" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"><Sparkles className="w-4 h-4" />Hỏi trợ lý AI</Link>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-center justify-between gap-3">
          <span><strong>Lưu ý:</strong> {error}</span>
          <Link href="/login" className="shrink-0 font-semibold text-indigo-700 hover:underline">Đăng nhập →</Link>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, idx) => {
          const Icon = k.icon;
          return (
            <motion.div key={k.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500">{k.label}</span>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${k.color}`}><Icon className="w-4.5 h-4.5" /></div>
              </div>
              <p className="text-2xl font-bold text-slate-900">{k.value}</p>
              <p className="text-xs text-slate-500 mt-1">{k.sub}</p>
            </motion.div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <h2 className="font-bold text-slate-900 mb-4">Biểu đồ Thu - Chi - Lợi nhuận</h2>
          <div className="h-72">
            {data?.monthly_series?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthly_series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={11} tickFormatter={(v) => `${Math.round(v / 1_000_000)}M`} />
                  <Tooltip formatter={(val: number) => formatVND(val)} />
                  <Legend />
                  <Bar dataKey="income" name="Tổng thu" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Tổng chi" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="profit" name="Lợi nhuận" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">Đăng nhập để xem dữ liệu biểu đồ thực.</div>
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <h2 className="font-bold text-slate-900 mb-2">Cần xử lý ngay</h2>
          <Link href="/dashboard/properties" className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition">
            <span className="inline-flex items-center gap-2 text-sm font-medium"><Building2 className="w-4 h-4 text-indigo-600" />Khu trọ đang quản lý</span>
            <span className="font-bold text-slate-900">{data?.total_properties ?? 0}</span>
          </Link>
          <Link href="/dashboard/maintenance" className="flex items-center justify-between p-3 rounded-xl bg-rose-50 hover:bg-rose-100 transition">
            <span className="inline-flex items-center gap-2 text-sm font-medium text-rose-900"><Wrench className="w-4 h-4 text-rose-600" />Sự cố đang mở</span>
            <span className="font-bold text-rose-700">{data?.open_maintenance ?? 0}</span>
          </Link>
          <Link href="/dashboard/bookings" className="flex items-center justify-between p-3 rounded-xl bg-amber-50 hover:bg-amber-100 transition">
            <span className="inline-flex items-center gap-2 text-sm font-medium text-amber-900"><CalendarClock className="w-4 h-4 text-amber-600" />Lịch xem phòng chờ duyệt</span>
            <span className="font-bold text-amber-700">{data?.pending_bookings ?? 0}</span>
          </Link>
          <Link href="/dashboard/reports" className="block mt-3 text-center py-2.5 rounded-xl bg-indigo-50 text-indigo-700 text-sm font-semibold hover:bg-indigo-100 transition">Xem dự báo doanh thu & bất thường →</Link>
        </div>
      </div>
    </div>
  );
}
