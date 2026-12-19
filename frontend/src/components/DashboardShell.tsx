"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3,
  Bell,
  Box,
  Building2,
  CalendarClock,
  CreditCard,
  DoorOpen,
  FileText,
  Gauge,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Shield,
  Sparkles,
  Users,
  Wallet,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useRealtimeNotifications } from "@/lib/useRealtimeNotifications";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/dashboard/floor-plan", label: "Sơ đồ tầng", icon: Map },
  { href: "/dashboard/properties", label: "Khu trọ", icon: Building2 },
  { href: "/dashboard/rooms", label: "Phòng trọ", icon: DoorOpen },
  { href: "/dashboard/tenants", label: "Người thuê", icon: Users },
  { href: "/dashboard/contracts", label: "Hợp đồng", icon: FileText },
  { href: "/dashboard/services", label: "Dịch vụ", icon: Zap },
  { href: "/dashboard/meters", label: "Điện nước OCR", icon: Gauge },
  { href: "/dashboard/invoices", label: "Hóa đơn & Thu tiền", icon: CreditCard },
  { href: "/dashboard/cashflow", label: "Thu chi", icon: Wallet },
  { href: "/dashboard/maintenance", label: "Sự cố & Sửa chữa", icon: Wrench },
  { href: "/dashboard/assets", label: "Tài sản", icon: Box },
  { href: "/dashboard/bookings", label: "Lịch xem phòng", icon: CalendarClock },
  { href: "/dashboard/notifications", label: "Thông báo", icon: Bell },
  { href: "/dashboard/reports", label: "Báo cáo & Dự báo AI", icon: BarChart3 },
  { href: "/dashboard/ai-assistant", label: "Trợ lý AI NL2SQL", icon: Sparkles },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { connected, latestToast, dismissToast } = useRealtimeNotifications(Boolean(user));

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="hidden lg:flex lg:flex-col w-64 bg-slate-900 text-slate-200 shrink-0 sticky top-0 h-screen">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-500 flex items-center justify-center text-white font-bold">
            NT
          </div>
          <div>
            <p className="font-bold text-white leading-tight">NhaTroSaaS</p>
            <p className="text-[11px] text-slate-400">Rust + Next.js AI</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
          {user?.role === "admin" && (
            <Link
              href="/admin"
              className="flex items-center gap-2.5 px-3 py-2 mt-2 rounded-xl text-sm font-medium text-amber-300 hover:bg-slate-800"
            >
              <Shield className="w-4 h-4" />
              Quản trị hệ thống
            </Link>
          )}
        </nav>

        <div className="p-3 border-t border-slate-800">
          <div className="px-3 py-2 rounded-xl bg-slate-800/70 mb-2">
            <p className="text-xs font-semibold text-white truncate">
              {user?.full_name || "Chế độ xem trước"}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {user?.email || "Đăng nhập để đồng bộ DB"}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-300 hover:bg-rose-600/20 hover:text-rose-300 transition"
          >
            <LogOut className="w-4 h-4" />
            Đăng xuất
          </button>
        </div>
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 25, stiffness: 260 }}
              className="fixed top-0 left-0 bottom-0 w-64 bg-slate-900 text-slate-200 z-50 flex flex-col lg:hidden"
            >
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                <span className="font-bold text-white">NhaTroSaaS</span>
                <button onClick={() => setMobileOpen(false)} className="p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm ${
                        active ? "bg-indigo-600 text-white" : "text-slate-300 hover:bg-slate-800"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200 px-4 lg:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link href="/listings" className="text-xs font-medium text-indigo-600 hover:underline">
              Xem trang tìm phòng công khai →
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border ${
                connected
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-slate-100 text-slate-600 border-slate-200"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`}
              />
              {connected ? "WS Live" : "WS Offline"}
            </span>
            <Link
              href="/dashboard/notifications"
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <Bell className="w-5 h-5" />
            </Link>
          </div>
        </header>

        <AnimatePresence>
          {latestToast && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="fixed top-16 right-4 z-50 w-80 bg-white border border-indigo-200 rounded-xl shadow-lg p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-indigo-700">{latestToast.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{latestToast.body}</p>
                </div>
                <button onClick={dismissToast} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
