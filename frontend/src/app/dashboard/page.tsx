"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CreditCard,
  DoorOpen,
  TrendingUp,
  Wrench,
} from "lucide-react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatVND } from "@/lib/format";
import { AskBar } from "@/components/AskBar";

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
  monthly_series: { month: string; income: number; expense: number; profit: number; debt: number }[];
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const kpis = [
    {
      label: "Tỷ lệ lấp đầy",
      value: data ? `${data.occupancy_rate}%` : "—",
      sub: data ? `${data.occupied_rooms}/${data.total_rooms} phòng đang ở` : "Đang cập nhật",
      icon: DoorOpen,
      tone: "bg-slate-100 text-[#111827]",
    },
    {
      label: "Lợi nhuận 6 tháng",
      value: data ? formatVND(data.total_profit_6m) : "—",
      sub: data ? `Tổng thu ${formatVND(data.total_income_6m)}` : "Tự động tổng hợp",
      icon: TrendingUp,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Công nợ chưa thu",
      value: data ? formatVND(data.total_debt) : "—",
      sub: "Hóa đơn chưa đóng hoặc quá hạn",
      icon: CreditCard,
      tone: "bg-rose-50 text-rose-700",
    },
    {
      label: "Hợp đồng sắp hết hạn",
      value: data ? `${data.expiring_contracts_30d} hợp đồng` : "—",
      sub: "Cần gia hạn trong 30 ngày tới",
      icon: AlertTriangle,
      tone: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Perplexity-inspired Ask Bar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-[26px] leading-[32px] font-semibold tracking-[-0.02em] text-[#111827]">
              Chào buổi sáng{user?.full_name ? `, ${user.full_name}` : ""}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Theo dõi phòng trống, hóa đơn và dòng tiền trong một nơi.
            </p>
          </div>
          <Link
            href="/dashboard/floor-plan"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-white border border-slate-900/[0.08] text-sm font-medium text-[#111827] hover:bg-slate-50 transition self-start sm:self-auto"
          >
            <span>Mở sơ đồ tòa nhà</span>
            <ArrowUpRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>

        <AskBar />
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-amber-900 text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          <Link href="/login" className="shrink-0 font-semibold text-[#111827] hover:underline">
            Đăng nhập →
          </Link>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k, idx) => {
          const Icon = k.icon;
          return (
            <motion.div
              key={k.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="surface-card rounded-3xl p-5 min-w-0"
            >
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <span className="text-[13px] font-medium text-slate-500 truncate">{k.label}</span>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${k.tone}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-[20px] 2xl:text-[24px] leading-[28px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums whitespace-nowrap">
                {k.value}
              </p>
              <p className="text-xs text-slate-500 mt-1.5 tabular-nums truncate">{k.sub}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Main Content Row */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 surface-card rounded-3xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-[15px] font-semibold text-[#111827]">
                Dòng tiền 6 tháng gần nhất
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">So sánh tổng thu, tổng chi và lợi nhuận</p>
            </div>
            <Link
              href="/dashboard/reports"
              className="text-xs font-medium text-slate-500 hover:text-[#111827] transition"
            >
              Xem chi tiết →
            </Link>
          </div>
          <div className="h-72">
            {data?.monthly_series?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthly_series} barGap={6}>
                  <CartesianGrid vertical={false} stroke="#F1F5F9" />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    fontSize={12}
                    tick={{ fill: "#64748B" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    fontSize={11}
                    tick={{ fill: "#94A3B8" }}
                    tickFormatter={(v) => `${Math.round(v / 1_000_000)}tr`}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(15, 23, 42, 0.03)" }}
                    contentStyle={{
                      backgroundColor: "#111827",
                      border: "none",
                      borderRadius: "12px",
                      color: "#FFFFFF",
                      fontSize: "12px",
                    }}
                    formatter={(val: number) => formatVND(val)}
                  />
                  <Bar dataKey="income" name="Tổng thu" fill="#111827" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="expense" name="Tổng chi" fill="#E2E8F0" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="profit" name="Lợi nhuận" fill="#10B981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Đăng nhập để hiển thị biểu đồ dòng tiền.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 surface-card rounded-3xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="text-[15px] font-semibold text-[#111827]">Việc cần xử lý</h2>
            <Link
              href="/dashboard/properties"
              className="flex items-center justify-between px-3.5 py-3 rounded-2xl bg-[#F8F8F6] hover:bg-[#F1F1EC] transition"
            >
              <span className="inline-flex items-center gap-2.5 text-[13.5px] font-medium text-[#111827]">
                <Building2 className="w-4 h-4 text-slate-500" />
                Khu trọ đang quản lý
              </span>
              <span className="font-semibold text-[#111827] tabular-nums">
                {data?.total_properties ?? 0}
              </span>
            </Link>
            <Link
              href="/dashboard/maintenance"
              className="flex items-center justify-between px-3.5 py-3 rounded-2xl bg-rose-50/70 hover:bg-rose-50 transition"
            >
              <span className="inline-flex items-center gap-2.5 text-[13.5px] font-medium text-rose-900">
                <Wrench className="w-4 h-4 text-rose-600" />
                Sự cố cần sửa chữa
              </span>
              <span className="font-semibold text-rose-700 tabular-nums">
                {data?.open_maintenance ?? 0}
              </span>
            </Link>
            <Link
              href="/dashboard/bookings"
              className="flex items-center justify-between px-3.5 py-3 rounded-2xl bg-amber-50/70 hover:bg-amber-50 transition"
            >
              <span className="inline-flex items-center gap-2.5 text-[13.5px] font-medium text-amber-900">
                <CalendarClock className="w-4 h-4 text-amber-600" />
                Lịch hẹn xem phòng
              </span>
              <span className="font-semibold text-amber-700 tabular-nums">
                {data?.pending_bookings ?? 0}
              </span>
            </Link>
          </div>

          <Link
            href="/dashboard/reports"
            className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition"
          >
            <span>Xem cảnh báo điện nước & dự báo</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
