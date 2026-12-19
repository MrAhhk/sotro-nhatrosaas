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
import { apiFetch } from "@/lib/api";
import { useRealtimeNotifications } from "@/lib/useRealtimeNotifications";
import { AssistantProvider, useAssistant } from "@/lib/assistant-context";
import { AiSidePanel } from "./AiSidePanel";
import { ThemeToggle } from "./ThemeToggle";

interface TreeChild {
  href: string;
  label: string;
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
  const { user, loading: authLoading, logout } = useAuth();
  const { isOpen: aiOpen, togglePanel, ask, openPanel } = useAssistant();
  const { events, latestToast, dismissToast } = useRealtimeNotifications(Boolean(user));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const [opsOpen, setOpsOpen] = useState(false);
  const [financeOpen, setFinanceOpen] = useState(true);
  const [promoVisible, setPromoVisible] = useState(true);
  const [unpaidInvoiceCount, setUnpaidInvoiceCount] = useState<number>(0);

  useEffect(() => {
    if (!user || (user.role !== "landlord" && user.role !== "admin")) {
      setUnpaidInvoiceCount(0);
      return;
    }
    apiFetch<{ current_month_billing?: { unpaid_count?: number } | null }>("/api/reports/overview")
      .then((res) => setUnpaidInvoiceCount(Number(res.current_month_billing?.unpaid_count ?? 0)))
      .catch(() => {});
  }, [user, pathname]);

  const manualPrefBeforeAi = useRef<boolean | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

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
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors">
      {/* Desktop Vertical Sidebar — Unified Light & Dark ACRU Architecture */}
      <motion.aside
        animate={{ width: sidebarCollapsed ? 64 : 236 }}
        transition={{ type: "spring", stiffness: 340, damping: 34 }}
        className="hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] z-30 overflow-hidden transition-colors"
        data-sidebar-collapsed={sidebarCollapsed ? "true" : "false"}
      >
        {/* Minimal Geometric Wordmark */}
        <div
          className={`h-[68px] flex items-center shrink-0 ${
            sidebarCollapsed ? "justify-center px-2" : "px-5"
          }`}
        >
          <Link href="/dashboard" className="inline-flex items-baseline gap-0.5 select-none">
            {sidebarCollapsed ? (
              <span className="text-[19px] font-bold tracking-[-0.04em] text-[var(--ink-primary)]">
                S<span className="text-[#8AD046]">.</span>
              </span>
            ) : (
              <span className="text-[19px] font-bold tracking-[-0.04em] text-[var(--ink-primary)]">
                SổTrọ<span className="text-[#8AD046]">.</span>
              </span>
            )}
          </Link>
        </div>

        {/* Navigation Stream with ACRU Tree Connectors */}
        <nav className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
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
                className={`relative flex items-center rounded-xl text-[13.5px] transition-colors ${
                  sidebarCollapsed ? "justify-center w-10 h-10 mx-auto" : "gap-3 px-3 py-2.5"
                } ${
                  active
                    ? "bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-semibold"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] font-medium"
                }`}
              >
                {active && !sidebarCollapsed && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[18px] rounded-r-full bg-[var(--ink-primary)]" />
                )}
                <Icon
                  className={`w-[17px] h-[17px] shrink-0 ${
                    active ? "text-[var(--ink-primary)]" : "text-[var(--ink-muted)]"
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
              className={`w-full flex items-center rounded-xl text-[13.5px] transition-colors ${
                sidebarCollapsed ? "justify-center w-10 h-10 mx-auto" : "justify-between px-3 py-2.5"
              } ${
                isOpsActive
                  ? "text-[var(--ink-primary)] font-semibold"
                  : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] font-medium"
              }`}
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <Users
                  className={`w-[17px] h-[17px] shrink-0 ${
                    isOpsActive ? "text-[var(--ink-primary)]" : "text-[var(--ink-muted)]"
                  }`}
                />
                {!sidebarCollapsed && <span className="truncate">Quản lý thuê</span>}
              </span>
              {!sidebarCollapsed && (
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[var(--ink-muted)] transition-transform ${
                    opsOpen ? "rotate-180" : ""
                  }`}
                />
              )}
            </button>

            {!sidebarCollapsed && opsOpen && (
              <div className="ml-[22px] pl-3.5 mt-0.5 mb-1.5 border-l border-[var(--border-strong)] space-y-0.5">
                {OPERATION_TREE.map((child) => {
                  const active = pathname.startsWith(child.href);
                  return (
                    <Link
                      key={child.href}
                      href={child.href}
                      className={`relative flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
                        active
                          ? "bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-semibold"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <span className="truncate">{child.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Expandable Branch 2: Tài chính */}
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
              className={`w-full flex items-center rounded-xl text-[13.5px] transition-colors ${
                sidebarCollapsed ? "justify-center w-10 h-10 mx-auto" : "justify-between px-3 py-2.5"
              } ${
                isFinanceActive
                  ? "text-[var(--ink-primary)] font-semibold"
                  : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] font-medium"
              }`}
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <Wallet
                  className={`w-[17px] h-[17px] shrink-0 ${
                    isFinanceActive ? "text-[var(--ink-primary)]" : "text-[var(--ink-muted)]"
                  }`}
                />
                {!sidebarCollapsed && <span className="truncate">Tài chính</span>}
              </span>
              {!sidebarCollapsed && (
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[var(--ink-muted)] transition-transform ${
                    financeOpen ? "rotate-180" : ""
                  }`}
                />
              )}
            </button>

            {!sidebarCollapsed && financeOpen && (
              <div className="ml-[22px] pl-3.5 mt-0.5 mb-1.5 border-l border-[var(--border-strong)] space-y-0.5">
                {FINANCE_TREE.map((child) => {
                  const active = pathname.startsWith(child.href);
                  return (
                    <Link
                      key={child.href}
                      href={child.href}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
                        active
                          ? "bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-semibold"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <span className="truncate">{child.label}</span>
                      {child.href === "/dashboard/invoices" && unpaidInvoiceCount > 0 && (
                        <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] tabular-nums leading-none">
                          {unpaidInvoiceCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="my-2.5 border-t border-[var(--border-hairline)]" />

          {CARE_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={sidebarCollapsed ? item.label : undefined}
                className={`relative flex items-center rounded-xl text-[13.5px] transition-colors ${
                  sidebarCollapsed ? "justify-center w-10 h-10 mx-auto" : "gap-3 px-3 py-2"
                } ${
                  active
                    ? "bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-semibold"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] font-medium"
                }`}
              >
                {active && !sidebarCollapsed && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[18px] rounded-r-full bg-[var(--ink-primary)]" />
                )}
                <Icon
                  className={`w-[17px] h-[17px] shrink-0 ${
                    active ? "text-[var(--ink-primary)]" : "text-[var(--ink-muted)]"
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
              className={`flex items-center rounded-xl text-[13.5px] font-medium text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition-colors ${
                sidebarCollapsed ? "justify-center w-10 h-10 mx-auto" : "gap-3 px-3 py-2"
              }`}
            >
              <Shield className="w-[17px] h-[17px] shrink-0" />
              {!sidebarCollapsed && <span className="truncate">Quản trị hệ thống</span>}
            </Link>
          )}
        </nav>

        {/* Bottom Quick Action Card + Collapse Toggle */}
        <div className="p-3 space-y-2 shrink-0">
          {!sidebarCollapsed && promoVisible && (
            <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] relative">
              <button
                type="button"
                onClick={() => setPromoVisible(false)}
                aria-label="Ẩn thẻ gợi ý"
                className="absolute top-2.5 right-2.5 w-5 h-5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] flex items-center justify-center transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
              <div className="w-7 h-7 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] flex items-center justify-center mb-2.5">
                <Zap className="w-3.5 h-3.5 fill-current" />
              </div>
              <p className="text-[13px] font-semibold text-[var(--ink-primary)] leading-snug">
                Chốt sổ tháng này
              </p>
              <p className="text-[11.5px] text-[var(--ink-secondary)] mt-0.5 leading-relaxed">
                Lập hóa đơn hàng loạt và gửi nhắc thu tiền tự động.
              </p>
              <Link
                href="/dashboard/invoices?action=batch"
                className="mt-3 w-full h-8 btn-primary text-[12px] inline-flex items-center justify-center gap-1.5"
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
            className={`w-full flex items-center rounded-xl text-[12.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors ${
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
              className="fixed inset-0 bg-black/50 backdrop-blur-[1px] z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="fixed top-0 left-0 bottom-0 w-64 bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] z-50 flex flex-col lg:hidden"
            >
              <div className="h-14 px-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
                <span className="font-bold text-base text-[var(--ink-primary)]">
                  SổTrọ<span className="text-[#8AD046]">.</span>
                </span>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 text-[var(--ink-secondary)]"
                >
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
                          ? "bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-semibold"
                          : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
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
        <header className="sticky top-0 z-20 h-[68px] bg-[var(--bg-canvas)]/92 backdrop-blur-md px-5 lg:px-6 flex items-center justify-between gap-3 transition-colors">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)]"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form
              onSubmit={handleQuickSubmit}
              className="flex items-center gap-2 w-full max-w-[380px] h-10 pl-3.5 pr-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] focus-within:border-[var(--border-strong)] transition-colors"
            >
              <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
              <input
                ref={searchInputRef}
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Hỏi nhanh công nợ, phòng trống, điện nước..."
                className="flex-1 min-w-0 bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              {quickQuery.trim() ? (
                <button
                  type="submit"
                  className="w-7 h-7 rounded-lg bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] flex items-center justify-center transition-colors shrink-0"
                  aria-label="Gửi câu hỏi"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openPanel()}
                  className="text-[10.5px] font-medium text-[var(--ink-muted)] bg-[var(--bg-subtle)] px-1.5 py-0.5 rounded-md shrink-0 hover:text-[var(--ink-primary)] transition-colors"
                >
                  Ctrl K
                </button>
              )}
            </form>
          </div>

          {/* Right Utility Cluster: Theme Toggle, Bell, Listings, User Pill, Trợ lý */}
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />

            <Link
              href="/dashboard/notifications"
              className="relative w-10 h-10 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              title="Thông báo"
              aria-label="Thông báo"
            >
              <Bell className="w-[17px] h-[17px]" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2.5 w-1.5 h-1.5 rounded-full bg-rose-500 ring-2 ring-[var(--bg-surface)]" />
              )}
            </Link>

            <Link
              href="/listings"
              className="hidden sm:flex w-10 h-10 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              title="Xem trang tin phòng trống"
              aria-label="Xem trang tin phòng trống"
            >
              <ExternalLink className="w-[16px] h-[16px]" />
            </Link>

            <div className="hidden md:flex items-center gap-2.5 h-10 pl-1.5 pr-2.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#8AD046] to-[#5EA826] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                {getInitials(user?.full_name)}
              </div>
              <div className="min-w-0 max-w-[138px]">
                <p className="text-[12px] font-semibold text-[var(--ink-primary)] leading-tight truncate">
                  {user?.full_name || "Chủ nhà"}
                </p>
                <p className="text-[10.5px] text-[var(--ink-muted)] leading-tight truncate">
                  {user?.email || "Chưa đăng nhập"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất"
                className="p-1 rounded-full text-[var(--ink-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={togglePanel}
              data-testid="toggle-ai-panel"
              className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-[13px] font-semibold transition-colors ${
                aiOpen
                  ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                  : "bg-[var(--bg-surface)] text-[var(--ink-primary)] border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]"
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
              className="fixed top-20 right-6 z-50 w-80 bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl shadow-lg p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[var(--ink-primary)]">
                    {latestToast.title}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)] mt-0.5 leading-relaxed">
                    {latestToast.body}
                  </p>
                </div>
                <button
                  onClick={dismissToast}
                  className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] p-0.5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 px-5 pb-7 pt-1 lg:px-6 w-full max-w-[1440px] mx-auto">
          {!authLoading && !user && (
            <div className="mb-4 px-4 py-3 rounded-2xl bg-amber-500/12 border border-amber-500/25 text-amber-800 dark:text-amber-200 text-[13px] flex items-center justify-between gap-3">
              <span>Bạn chưa đăng nhập tài khoản chủ nhà — đăng nhập để tải và thao tác dữ liệu thực tế.</span>
              <Link
                href="/login"
                className="shrink-0 font-semibold text-[var(--ink-primary)] hover:underline"
              >
                Đăng nhập →
              </Link>
            </div>
          )}
          {children}
        </main>
      </div>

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
