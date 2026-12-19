"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  Bell,
  Box,
  CalendarClock,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  LayoutGrid,
  LogOut,
  Map,
  Menu,
  Receipt,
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

interface TreeChild {
  href: string;
  label: string;
  badge?: string;
}

const OPERATION_TREE: TreeChild[] = [
  { href: "/dashboard/properties", label: "Khu trọ" },
  { href: "/dashboard/rooms", label: "Phòng trọ" },
  { href: "/dashboard/tenants", label: "Khách thuê" },
  { href: "/dashboard/contracts", label: "Hợp đồng" },
];

const FINANCE_TREE: TreeChild[] = [
  { href: "/dashboard/invoices", label: "Hóa đơn & Thu tiền" },
  { href: "/dashboard/meters", label: "Điện nước" },
  { href: "/dashboard/cashflow", label: "Sổ thu chi" },
  { href: "/dashboard/services", label: "Biểu phí" },
  { href: "/dashboard/reports", label: "Báo cáo & Dự báo" },
];

const CARE_ITEMS = [
  { href: "/dashboard/maintenance", label: "Sự cố sửa chữa", icon: Wrench },
  { href: "/dashboard/assets", label: "Tài sản bàn giao", icon: Box },
  { href: "/dashboard/bookings", label: "Lịch xem phòng", icon: CalendarClock },
];

function getInitials(name?: string | null): string {
  if (!name) return "CT";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function DashboardShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { isOpen: aiOpen, togglePanel, ask, openPanel } = useAssistant();
  const { events, latestToast, dismissToast } = useRealtimeNotifications(Boolean(user));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const [opsOpen, setOpsOpen] = useState(false);
  const [financeOpen, setFinanceOpen] = useState(true);
  const [promoVisible, setPromoVisible] = useState(true);

  const manualPrefBeforeAi = useRef<boolean | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-open the branch containing current active route
  useEffect(() => {
    if (OPERATION_TREE.some((c) => pathname.startsWith(c.href))) {
      setOpsOpen(true);
    }
    if (FINANCE_TREE.some((c) => pathname.startsWith(c.href))) {
      setFinanceOpen(true);
    }
  }, [pathname]);

  // Responsive Constraint #2: On viewports < 1600px, opening AI Side-Panel auto-collapses
  // Left Sidebar (236px -> 64px Icon-Rail) so main Bento/Tables keep >= ~970px.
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

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    if (!trimmed) {
      openPanel();
      return;
    }
    setQuickQuery("");
    void ask(trimmed);
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const isOpsActive = OPERATION_TREE.some((c) => pathname.startsWith(c.href));
  const isFinanceActive = FINANCE_TREE.some((c) => pathname.startsWith(c.href));
  const unreadCount = events.length;

  return (
    <div className="min-h-screen flex bg-[#F3F4F2] text-[#141517]">
      {/* Desktop Light Vertical Sidebar — Exact ACRU (nixtio/08) Architecture */}
      <motion.aside
        animate={{ width: sidebarCollapsed ? 64 : 236 }}
        transition={{ type: "spring", stiffness: 340, damping: 34 }}
        className="hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-white border-r border-black/[0.05] z-30 overflow-hidden"
        data-sidebar-collapsed={sidebarCollapsed ? "true" : "false"}
      >
        {/* Minimal Geometric Wordmark (ACRU style) */}
        <div
          className={`h-[68px] flex items-center shrink-0 ${
            sidebarCollapsed ? "justify-center px-2" : "px-5"
          }`}
        >
          <Link href="/dashboard" className="inline-flex items-baseline gap-0.5 select-none">
            {sidebarCollapsed ? (
              <span className="text-[19px] font-bold tracking-[-0.04em] text-[#141517]">
                S<span className="text-[#7CC43B]">.</span>
              </span>
            ) : (
              <span className="text-[19px] font-bold tracking-[-0.04em] text-[#141517]">
                SổTrọ<span className="text-[#7CC43B]">.</span>
              </span>
            )}
          </Link>
        </div>

        {/* Navigation Stream with ACRU Tree Connectors */}
        <nav className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
          {/* Primary Top Items */}
          {[
            { href: "/dashboard", label: "Tổng quan", icon: LayoutGrid, exact: true },
            { href: "/dashboard/floor-plan", label: "Sơ đồ tòa nhà", icon: Map, exact: false },
          ].map((item) => {
            const Icon = item.icon;
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={sidebarCollapsed ? item.label : undefined}
                className={`relative flex items-center rounded-xl text-[13.5px] transition ${
                  sidebarCollapsed ? "justify-center w-10 h-10 mx-auto" : "gap-3 px-3 py-2.5"
                } ${
                  active
                    ? "bg-[#F3F4F2] text-[#141517] font-semibold"
                    : "text-[#5B616A] hover:bg-[#F7F8F6] hover:text-[#141517] font-medium"
                }`}
              >
                {active && !sidebarCollapsed && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[18px] rounded-r-full bg-[#141517]" />
                )}
                <Icon
                  className={`w-[17px] h-[17px] shrink-0 ${
                    active ? "text-[#141517]" : "text-[#7A818B]"
                  }`}
                />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}

          {/* Expandable Branch 1: Quản lý thuê */}
          <div>
            <button
              type="button"
              onClick={() => {
                if (sidebarCollapsed) {
                  router.push("/dashboard/rooms");
                } else {
                  setOpsOpen((v) => !v);
                }
              }}
              title={sidebarCollapsed ? "Quản lý thuê" : undefined}
              className={`w-full flex items-center rounded-xl text-[13.5px] transition ${
                sidebarCollapsed ? "justify-center w-10 h-10 mx-auto" : "justify-between px-3 py-2.5"
              } ${
                isOpsActive
                  ? "text-[#141517] font-semibold"
                  : "text-[#5B616A] hover:bg-[#F7F8F6] hover:text-[#141517] font-medium"
              }`}
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <Users
                  className={`w-[17px] h-[17px] shrink-0 ${
                    isOpsActive ? "text-[#141517]" : "text-[#7A818B]"
                  }`}
                />
                {!sidebarCollapsed && <span className="truncate">Quản lý thuê</span>}
              </span>
              {!sidebarCollapsed && (
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#8C929C] transition-transform ${
                    opsOpen ? "rotate-180" : ""
                  }`}
                />
              )}
            </button>

            {!sidebarCollapsed && opsOpen && (
              <div className="ml-[22px] pl-3.5 mt-0.5 mb-1.5 border-l border-[#E5E7E3] space-y-0.5">
                {OPERATION_TREE.map((child) => {
                  const active = pathname.startsWith(child.href);
                  return (
                    <Link
                      key={child.href}
                      href={child.href}
                      className={`relative flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition ${
                        active
                          ? "bg-[#F3F4F2] text-[#141517] font-semibold"
                          : "text-[#6B7280] hover:text-[#141517] hover:bg-[#F7F8F6]"
                      }`}
                    >
                      <span className="truncate">{child.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Expandable Branch 2: Tài chính (mirrors ACRU Transactions tree) */}
          <div>
            <button
              type="button"
              onClick={() => {
                if (sidebarCollapsed) {
                  router.push("/dashboard/invoices");
                } else {
                  setFinanceOpen((v) => !v);
                }
              }}
              title={sidebarCollapsed ? "Tài chính" : undefined}
              className={`w-full flex items-center rounded-xl text-[13.5px] transition ${
                sidebarCollapsed ? "justify-center w-10 h-10 mx-auto" : "justify-between px-3 py-2.5"
              } ${
                isFinanceActive
                  ? "text-[#141517] font-semibold"
                  : "text-[#5B616A] hover:bg-[#F7F8F6] hover:text-[#141517] font-medium"
              }`}
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <Wallet
                  className={`w-[17px] h-[17px] shrink-0 ${
                    isFinanceActive ? "text-[#141517]" : "text-[#7A818B]"
                  }`}
                />
                {!sidebarCollapsed && <span className="truncate">Tài chính</span>}
              </span>
              {!sidebarCollapsed && (
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#8C929C] transition-transform ${
                    financeOpen ? "rotate-180" : ""
                  }`}
                />
              )}
            </button>

            {!sidebarCollapsed && financeOpen && (
              <div className="ml-[22px] pl-3.5 mt-0.5 mb-1.5 border-l border-[#E5E7E3] space-y-0.5">
                {FINANCE_TREE.map((child) => {
                  const active = pathname.startsWith(child.href);
                  return (
                    <Link
                      key={child.href}
                      href={child.href}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition ${
                        active
                          ? "bg-[#F3F4F2] text-[#141517] font-semibold"
                          : "text-[#6B7280] hover:text-[#141517] hover:bg-[#F7F8F6]"
                      }`}
                    >
                      <span className="truncate">{child.label}</span>
                      {child.href === "/dashboard/invoices" && (
                        <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full bg-[#141517] text-white tabular-nums leading-none">
                          3
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Hairline Separator + Care Items */}
          <div className="my-2.5 border-t border-black/[0.05]" />

          {CARE_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={sidebarCollapsed ? item.label : undefined}
                className={`relative flex items-center rounded-xl text-[13.5px] transition ${
                  sidebarCollapsed ? "justify-center w-10 h-10 mx-auto" : "gap-3 px-3 py-2"
                } ${
                  active
                    ? "bg-[#F3F4F2] text-[#141517] font-semibold"
                    : "text-[#5B616A] hover:bg-[#F7F8F6] hover:text-[#141517] font-medium"
                }`}
              >
                {active && !sidebarCollapsed && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[18px] rounded-r-full bg-[#141517]" />
                )}
                <Icon
                  className={`w-[17px] h-[17px] shrink-0 ${
                    active ? "text-[#141517]" : "text-[#7A818B]"
                  }`}
                />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}

          {user?.role === "admin" && (
            <Link
              href="/admin"
              title={sidebarCollapsed ? "Quản trị hệ thống" : undefined}
              className={`flex items-center rounded-xl text-[13.5px] font-medium text-amber-700 hover:bg-amber-50 transition ${
                sidebarCollapsed ? "justify-center w-10 h-10 mx-auto" : "gap-3 px-3 py-2"
              }`}
            >
              <Shield className="w-[17px] h-[17px] shrink-0" />
              {!sidebarCollapsed && <span className="truncate">Quản trị hệ thống</span>}
            </Link>
          )}
        </nav>

        {/* Bottom ACRU-Style Quick Action Card + Collapse Toggle */}
        <div className="p-3 space-y-2 shrink-0">
          {!sidebarCollapsed && promoVisible && (
            <div className="p-3.5 rounded-2xl bg-[#F8F9F7] border border-black/[0.05] relative">
              <button
                type="button"
                onClick={() => setPromoVisible(false)}
                aria-label="Ẩn thẻ gợi ý"
                className="absolute top-2.5 right-2.5 w-5 h-5 rounded-md bg-white border border-black/[0.06] text-[#8C929C] hover:text-[#141517] flex items-center justify-center transition"
              >
                <X className="w-3 h-3" />
              </button>
              <div className="w-7 h-7 rounded-full bg-[#141517] text-white flex items-center justify-center mb-2.5">
                <Zap className="w-3.5 h-3.5 fill-current" />
              </div>
              <p className="text-[13px] font-semibold text-[#141517] leading-snug">
                Chốt sổ tháng này
              </p>
              <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-relaxed">
                Lập hóa đơn hàng loạt & gửi nhắc thu tiền tự động.
              </p>
              <Link
                href="/dashboard/invoices"
                className="mt-3 w-full h-8 rounded-xl bg-[#141517] hover:bg-[#27292D] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Tạo hóa đơn ngay</span>
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={handleManualToggleSidebar}
            title={sidebarCollapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
            className={`w-full flex items-center rounded-xl text-[12.5px] font-medium text-[#6B7280] hover:text-[#141517] hover:bg-[#F3F4F2] transition ${
              sidebarCollapsed ? "justify-center h-9" : "gap-2 px-3 py-2"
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
              className="fixed inset-0 bg-black/30 backdrop-blur-[1px] z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="fixed top-0 left-0 bottom-0 w-64 bg-white border-r border-black/[0.06] z-50 flex flex-col lg:hidden"
            >
              <div className="h-14 px-4 border-b border-black/[0.05] flex items-center justify-between">
                <span className="font-bold text-base text-[#141517]">
                  SổTrọ<span className="text-[#7CC43B]">.</span>
                </span>
                <button onClick={() => setMobileOpen(false)} className="p-1.5 text-[#5B616A]">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
                {[
                  { href: "/dashboard", label: "Tổng quan" },
                  { href: "/dashboard/floor-plan", label: "Sơ đồ tòa nhà" },
                  ...OPERATION_TREE,
                  ...FINANCE_TREE,
                  ...CARE_ITEMS.map((c) => ({ href: c.href, label: c.label })),
                ].map((item) => {
                  const active =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`block px-3 py-2 rounded-xl text-sm ${
                        active
                          ? "bg-[#F3F4F2] text-[#141517] font-semibold"
                          : "text-[#5B616A] hover:bg-[#F7F8F6]"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Center Workspace (Pushes smoothly when Persistent Right AI Side-Panel opens) */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Seamless Floating ACRU Top Bar — Single Unified Ask/Search + Profile Cluster */}
        <header className="sticky top-0 z-20 h-[68px] bg-[#F3F4F2]/92 backdrop-blur-md px-5 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white border border-black/[0.05] text-[#5B616A]"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form
              onSubmit={handleQuickSubmit}
              className="flex items-center gap-2 w-full max-w-[380px] h-10 pl-3.5 pr-1.5 rounded-xl bg-white border border-black/[0.055] focus-within:border-[#141517]/30 transition shadow-[0_1px_2px_rgba(20,21,23,0.02)]"
            >
              <Search className="w-4 h-4 text-[#8C929C] shrink-0" />
              <input
                ref={searchInputRef}
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Hỏi nhanh công nợ, phòng trống, điện nước..."
                className="flex-1 min-w-0 bg-transparent text-[13px] text-[#141517] placeholder:text-[#8C929C] focus:outline-none"
              />
              {quickQuery.trim() ? (
                <button
                  type="submit"
                  className="w-7 h-7 rounded-lg bg-[#141517] text-white flex items-center justify-center hover:bg-slate-800 transition shrink-0"
                  aria-label="Gửi câu hỏi"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openPanel()}
                  className="text-[10.5px] font-medium text-[#8C929C] bg-[#F3F4F2] px-1.5 py-0.5 rounded-md shrink-0 hover:text-[#141517] transition"
                >
                  Ctrl K
                </button>
              )}
            </form>
          </div>

          {/* Right ACRU Utility Cluster: Bell, Listings, User Pill, Trợ lý CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/dashboard/notifications"
              className="relative w-10 h-10 rounded-full bg-white border border-black/[0.055] flex items-center justify-center text-[#5B616A] hover:text-[#141517] transition"
              title="Thông báo"
              aria-label="Thông báo"
            >
              <Bell className="w-[17px] h-[17px]" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2.5 w-1.5 h-1.5 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </Link>

            <Link
              href="/listings"
              className="hidden sm:flex w-10 h-10 rounded-full bg-white border border-black/[0.055] items-center justify-center text-[#5B616A] hover:text-[#141517] transition"
              title="Xem trang tin phòng trống"
              aria-label="Xem trang tin phòng trống"
            >
              <ExternalLink className="w-[16px] h-[16px]" />
            </Link>

            {/* User Profile Pill (Exact ACRU Michael Johnson pill) */}
            <div className="hidden md:flex items-center gap-2.5 h-10 pl-1.5 pr-2.5 rounded-full bg-white border border-black/[0.055]">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#8AD046] to-[#5EA826] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                {getInitials(user?.full_name)}
              </div>
              <div className="min-w-0 max-w-[138px]">
                <p className="text-[12px] font-semibold text-[#141517] leading-tight truncate">
                  {user?.full_name || "Chủ nhà"}
                </p>
                <p className="text-[10.5px] text-[#8C929C] leading-tight truncate">
                  {user?.email || "Chưa đăng nhập"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất"
                className="p-1 rounded-full text-[#8C929C] hover:text-rose-600 hover:bg-rose-50 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Trợ lý Toggle Button (ACRU "+ Add widget" slot) */}
            <button
              type="button"
              onClick={togglePanel}
              data-testid="toggle-ai-panel"
              className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-[13px] font-semibold transition ${
                aiOpen
                  ? "bg-[#141517] text-white shadow-xs"
                  : "bg-white text-[#141517] border border-black/[0.065] hover:bg-[#FAF9F5]"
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
              className="fixed top-20 right-6 z-50 w-80 bg-white border border-black/[0.08] rounded-2xl shadow-[0_12px_32px_rgba(20,21,23,0.12)] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#141517]">{latestToast.title}</p>
                  <p className="text-xs text-[#5B616A] mt-0.5 leading-relaxed">{latestToast.body}</p>
                </div>
                <button
                  onClick={dismissToast}
                  className="text-[#8C929C] hover:text-[#141517] p-0.5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 px-5 pb-7 pt-1 lg:px-6 w-full max-w-[1440px] mx-auto">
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
