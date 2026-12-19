"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Bell,
  Box,
  Building2,
  CalendarClock,
  ChevronsLeft,
  ChevronsRight,
  CreditCard,
  DoorOpen,
  ExternalLink,
  FileText,
  Gauge,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Search,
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
import { AssistantProvider, useAssistant } from "@/lib/assistant-context";
import { AiSidePanel } from "./AiSidePanel";

interface NavGroup {
  title: string;
  items: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Vận hành",
    items: [
      { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
      { href: "/dashboard/floor-plan", label: "Sơ đồ tòa nhà", icon: Map },
      { href: "/dashboard/properties", label: "Khu trọ", icon: Building2 },
      { href: "/dashboard/rooms", label: "Phòng trọ", icon: DoorOpen },
      { href: "/dashboard/tenants", label: "Khách thuê", icon: Users },
      { href: "/dashboard/contracts", label: "Hợp đồng", icon: FileText },
    ],
  },
  {
    title: "Tài chính",
    items: [
      { href: "/dashboard/services", label: "Biểu phí dịch vụ", icon: Zap },
      { href: "/dashboard/meters", label: "Điện nước", icon: Gauge },
      { href: "/dashboard/invoices", label: "Hóa đơn & Thu tiền", icon: CreditCard },
      { href: "/dashboard/cashflow", label: "Sổ thu chi", icon: Wallet },
      { href: "/dashboard/reports", label: "Báo cáo & Dự báo", icon: BarChart3 },
    ],
  },
  {
    title: "Chăm sóc",
    items: [
      { href: "/dashboard/maintenance", label: "Sự cố sửa chữa", icon: Wrench },
      { href: "/dashboard/assets", label: "Tài sản bàn giao", icon: Box },
      { href: "/dashboard/bookings", label: "Lịch xem phòng", icon: CalendarClock },
      { href: "/dashboard/notifications", label: "Thông báo", icon: Bell },
    ],
  },
];

function DashboardShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { isOpen: aiOpen, togglePanel, openPanel } = useAssistant();
  const { events, connected, latestToast, dismissToast } = useRealtimeNotifications(Boolean(user));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const manualPrefBeforeAi = useRef<boolean | null>(null);

  // Responsive Constraint #2: On viewports < 1600px, opening AI Side-Panel auto-collapses
  // the Left Sidebar (228px -> 64px Icon-Rail) so main Bento/Tables retain >= ~980px width.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (aiOpen) {
      if (window.innerWidth < 1600) {
        if (manualPrefBeforeAi.current === null) {
          manualPrefBeforeAi.current = sidebarCollapsed;
        }
        setSidebarCollapsed(true);
      }
    } else if (manualPrefBeforeAi.current !== null) {
      setSidebarCollapsed(manualPrefBeforeAi.current);
      manualPrefBeforeAi.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiOpen]);

  const handleManualToggleSidebar = () => {
    manualPrefBeforeAi.current = null;
    setSidebarCollapsed((prev) => !prev);
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const unreadCount = events.length;

  return (
    <div className="min-h-screen flex bg-[#F6F6F4] text-[#111827]">
      {/* Desktop Light Vertical Sidebar (228px <-> 64px Bonsai / ACRU style) */}
      <motion.aside
        animate={{ width: sidebarCollapsed ? 64 : 228 }}
        transition={{ type: "spring", stiffness: 340, damping: 34 }}
        className="hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-white border-r border-[#EAEAE6] z-30 overflow-hidden"
        data-sidebar-collapsed={sidebarCollapsed ? "true" : "false"}
      >
        {/* Brand */}
        <div
          className={`h-16 flex items-center border-b border-[#F1F1EE] shrink-0 ${
            sidebarCollapsed ? "justify-center px-2" : "px-4 gap-2.5"
          }`}
        >
          <Link
            href="/dashboard"
            className="w-8 h-8 rounded-xl bg-[#111827] text-white font-bold text-xs flex items-center justify-center shrink-0 tracking-tight"
          >
            SN
          </Link>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <p className="font-semibold text-[14px] text-[#111827] leading-tight truncate">
                Sổ Nhà Trọ
              </p>
              <p className="text-[11px] text-slate-400 truncate">Quản lý vận hành</p>
            </div>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-0.5">
              {!sidebarCollapsed && (
                <p className="px-2.5 pb-1 text-[11px] font-medium text-slate-400 tracking-wide">
                  {group.title}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`relative flex items-center rounded-xl text-[13.5px] transition ${
                      sidebarCollapsed
                        ? "justify-center w-10 h-10 mx-auto"
                        : "gap-2.5 px-2.5 py-2"
                    } ${
                      active
                        ? "bg-[#F4F4F1] text-[#111827] font-semibold"
                        : "text-slate-600 hover:bg-[#F8F8F6] hover:text-[#111827] font-medium"
                    }`}
                  >
                    {active && !sidebarCollapsed && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-[#111827]" />
                    )}
                    <Icon
                      className={`w-[17px] h-[17px] shrink-0 ${
                        active ? "text-[#111827]" : "text-slate-400"
                      }`}
                    />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          ))}

          {user?.role === "admin" && (
            <div className="pt-2 border-t border-[#F1F1EE]">
              <Link
                href="/admin"
                title={sidebarCollapsed ? "Quản trị hệ thống" : undefined}
                className={`flex items-center rounded-xl text-[13.5px] font-medium text-amber-700 hover:bg-amber-50 transition ${
                  sidebarCollapsed ? "justify-center w-10 h-10 mx-auto" : "gap-2.5 px-2.5 py-2"
                }`}
              >
                <Shield className="w-[17px] h-[17px] shrink-0" />
                {!sidebarCollapsed && <span className="truncate">Quản trị hệ thống</span>}
              </Link>
            </div>
          )}
        </nav>

        {/* Footer: User & Collapse Toggle */}
        <div className="p-2.5 border-t border-[#F1F1EE] space-y-1.5 shrink-0">
          {!sidebarCollapsed && (
            <div className="px-2.5 py-2 rounded-xl bg-[#F8F8F6] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#111827] truncate">
                  {user?.full_name || "Tài khoản khách"}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {user?.email || "Chưa đăng nhập"}
                </p>
              </div>
              <button
                onClick={handleLogout}
                title="Đăng xuất"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white transition shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleManualToggleSidebar}
            title={sidebarCollapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
            className={`w-full flex items-center rounded-xl text-xs font-medium text-slate-500 hover:text-[#111827] hover:bg-[#F4F4F1] transition ${
              sidebarCollapsed ? "justify-center h-9" : "gap-2 px-2.5 py-2"
            }`}
          >
            {sidebarCollapsed ? (
              <ChevronsRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronsLeft className="w-4 h-4" />
                <span>Thu gọn menu</span>
              </>
            )}
          </button>
        </div>
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="fixed top-0 left-0 bottom-0 w-64 bg-white border-r border-[#EAEAE6] z-50 flex flex-col lg:hidden"
            >
              <div className="h-14 px-4 border-b border-[#F1F1EE] flex items-center justify-between">
                <span className="font-semibold text-sm text-[#111827]">Sổ Nhà Trọ</span>
                <button onClick={() => setMobileOpen(false)} className="p-1.5 text-slate-500">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
                {NAV_GROUPS.map((group) => (
                  <div key={group.title} className="space-y-0.5">
                    <p className="px-2.5 pb-1 text-[11px] font-medium text-slate-400">
                      {group.title}
                    </p>
                    {group.items.map((item) => {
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
                          className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm ${
                            active
                              ? "bg-[#F4F4F1] text-[#111827] font-semibold"
                              : "text-slate-600 hover:bg-[#F8F8F6]"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Center Workspace (Pushes smoothly when Persistent Right AI Side-Panel opens) */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-[#F6F6F4]/90 backdrop-blur-md border-b border-[#EAEAE6] px-5 lg:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-white text-slate-600"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => openPanel()}
              className="hidden sm:flex items-center justify-between gap-3 w-full max-w-[340px] h-10 px-3.5 rounded-full bg-white border border-slate-900/[0.07] text-slate-500 hover:border-slate-300 transition shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
            >
              <span className="inline-flex items-center gap-2 text-[13px] truncate">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                Tìm nhanh phòng hoặc hỏi trợ lý...
              </span>
              <kbd className="text-[10.5px] font-medium text-slate-400 bg-[#F4F4F1] px-1.5 py-0.5 rounded-md shrink-0">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className="hidden md:inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-1 rounded-full bg-white border border-slate-900/[0.06] text-slate-600"
              title="Trạng thái đồng bộ dữ liệu"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  connected ? "bg-emerald-500" : "bg-slate-300"
                }`}
              />
              {connected ? "Đã đồng bộ" : "Ngoại tuyến"}
            </span>

            <Link
              href="/listings"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white border border-slate-900/[0.07] text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              <span>Tin phòng trống</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </Link>

            <Link
              href="/dashboard/notifications"
              className="relative w-9 h-9 rounded-full bg-white border border-slate-900/[0.07] flex items-center justify-center text-slate-600 hover:text-[#111827] hover:bg-slate-50 transition"
              aria-label="Thông báo"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </Link>

            <button
              type="button"
              onClick={togglePanel}
              data-testid="toggle-ai-panel"
              className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-semibold transition ${
                aiOpen
                  ? "bg-[#111827] text-white shadow-sm"
                  : "bg-[#FAF9F5] text-[#111827] border border-[#DDD9CD] hover:bg-[#EFECE4]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Trợ lý</span>
            </button>
          </div>
        </header>

        {/* Live Toast */}
        <AnimatePresence>
          {latestToast && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="fixed top-20 right-6 z-50 w-80 bg-white border border-slate-900/10 rounded-2xl shadow-[0_12px_32px_rgba(15,23,42,0.12)] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#111827]">{latestToast.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{latestToast.body}</p>
                </div>
                <button
                  onClick={dismissToast}
                  className="text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 px-5 py-6 lg:px-7 lg:py-7 w-full max-w-[1380px] mx-auto">
          {children}
        </main>
      </div>

      {/* Persistent Right AI Side-Panel (Claude Desktop Warm Parchment — Push Layout) */}
      <AiSidePanel />
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <AssistantProvider>
      <DashboardShellInner>{children}</DashboardShellInner>
    </AssistantProvider>
  );
}
