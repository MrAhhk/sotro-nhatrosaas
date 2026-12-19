"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Download, FileText, LogOut, Wrench } from "lucide-react";
import { apiFetch, downloadFile } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatDate, formatVND } from "@/lib/format";
import { ThemeToggle } from "@/components/ThemeToggle";

interface ContractRow {
  id: string;
  contract_code: string;
  room_id: string;
  room_code?: string;
  property_name?: string;
  end_date: string;
  monthly_rent: number;
  deposit_amount: number;
}

interface InvoiceRow {
  id: string;
  invoice_code: string;
  billing_month: string;
  total_amount: number;
  debt_amount: number;
  status: string;
  due_date: string;
}

interface TenantNotif {
  id: string;
  category: string;
  title: string;
  body: string;
  created_at: string;
}

const INV_BADGE: Record<string, { label: string; dot: string; cls: string }> = {
  paid: {
    label: "Đã thanh toán",
    dot: "bg-[#7BC539]",
    cls: "bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)]",
  },
  partial: {
    label: "Đóng 1 phần",
    dot: "bg-[#F5A446]",
    cls: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  },
  unpaid: {
    label: "Chưa đóng",
    dot: "bg-slate-400",
    cls: "bg-[var(--bg-subtle)] text-[var(--ink-secondary)]",
  },
  overdue: {
    label: "Quá hạn",
    dot: "bg-rose-500",
    cls: "bg-rose-500/12 text-rose-700 dark:text-rose-300",
  },
};

export default function TenantPortalPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [notifs, setNotifs] = useState<TenantNotif[]>([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<ContractRow[]>("/api/contracts").then(setContracts).catch(() => {});
    apiFetch<InvoiceRow[]>("/api/invoices").then(setInvoices).catch(() => {});
    apiFetch<TenantNotif[]>("/api/notifications").then(setNotifs).catch(() => {});
  }, []);

  const submitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    const roomId = contracts[0]?.room_id;
    if (!roomId) return;
    await apiFetch("/api/maintenance", {
      method: "POST",
      body: JSON.stringify({ room_id: roomId, title, description: desc, priority: "medium" }),
    });
    setTitle("");
    setDesc("");
    setMsg("Đã gửi yêu cầu sửa chữa tới quản lý khu trọ.");
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors">
      <header className="sticky top-0 z-20 bg-[var(--bg-canvas)]/90 backdrop-blur-md border-b border-[var(--border-hairline)]">
        <div className="max-w-5xl mx-auto px-5 h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-[20px] font-bold tracking-[-0.04em]">
              SổTrọ<span className="text-[#8AD046]">.</span>
            </Link>
            <span className="text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)]">
              Cổng người thuê
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <span className="hidden sm:inline text-[13px] font-medium text-[var(--ink-secondary)]">
              {user?.full_name || "Khách thuê"}
            </span>
            <button
              onClick={() => {
                logout();
                router.push("/login");
              }}
              className="h-9 px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12.5px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 py-7 space-y-5">
        {contracts[0] ? (
          <section
            className="rounded-[22px] p-6 text-white space-y-4"
            style={{
              background: "linear-gradient(135deg, #9BE052 0%, #7AC538 52%, #5AA622 100%)",
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-white/90">Phòng đang thuê</span>
              <span className="text-[12px] font-mono text-white/85">
                {contracts[0].contract_code}
              </span>
            </div>
            <div>
              <h1 className="text-[28px] font-bold tracking-[-0.02em]">
                Phòng {contracts[0].room_code}
              </h1>
              <p className="text-[13.5px] text-white/90 mt-0.5">{contracts[0].property_name}</p>
            </div>
            <div className="flex flex-wrap gap-6 text-[13px] pt-1 tabular-nums">
              <span>
                Giá thuê: <strong>{formatVND(contracts[0].monthly_rent)}/tháng</strong>
              </span>
              <span>
                Tiền cọc: <strong>{formatVND(contracts[0].deposit_amount)}</strong>
              </span>
              <span>
                Hết hạn: <strong>{formatDate(contracts[0].end_date)}</strong>
              </span>
            </div>
          </section>
        ) : (
          <div className="surface-card p-6 text-[13.5px] text-[var(--ink-secondary)] flex items-center justify-between gap-4">
            <span>Đăng nhập tài khoản người thuê để xem hợp đồng và hóa đơn hàng tháng của bạn.</span>
            <Link
              href="/login"
              className="h-9 px-4 btn-primary text-[13px] inline-flex items-center shrink-0"
            >
              Đăng nhập
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-5">
            {/* Invoices */}
            <section className="surface-card overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[var(--accent-lime-ink)]" />
                <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                  Hóa đơn của tôi
                </h2>
              </div>
              <div className="divide-y divide-[var(--border-hairline)]">
                {invoices.map((inv) => {
                  const st = INV_BADGE[inv.status] ?? INV_BADGE.unpaid;
                  return (
                    <div
                      key={inv.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div>
                        <p className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                          {inv.invoice_code} · Kỳ {inv.billing_month}
                        </p>
                        <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                          Hạn đóng: {formatDate(inv.due_date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-[14px] font-bold text-[var(--ink-primary)] tabular-nums">
                          {formatVND(inv.total_amount)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full ${st.cls}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                        <button
                          onClick={() =>
                            downloadFile(
                              `/api/invoices/${inv.id}/pdf`,
                              `${inv.invoice_code}.pdf`
                            ).catch(() => {})
                          }
                          className="w-8 h-8 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[var(--ink-primary)] flex items-center justify-center transition-colors"
                          aria-label="Tải hóa đơn PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {invoices.length === 0 && (
                  <div className="px-5 py-10 text-center text-[13px] text-[var(--ink-muted)]">
                    Chưa có hóa đơn nào.
                  </div>
                )}
              </div>
            </section>

            {/* Live Notifications / Reminders from Landlord */}
            <section className="surface-card overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#F5A446]" />
                <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                  Thông báo & Nhắc đóng tiền ({notifs.length})
                </h2>
              </div>
              <div className="divide-y divide-[var(--border-hairline)]">
                {notifs.slice(0, 6).map((n) => (
                  <div key={n.id} className="px-5 py-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                        {n.title}
                      </p>
                      <span className="text-[11px] text-[var(--ink-muted)] tabular-nums shrink-0">
                        {formatDate(n.created_at)}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
                      {n.body}
                    </p>
                  </div>
                ))}
                {notifs.length === 0 && (
                  <div className="px-5 py-8 text-center text-[13px] text-[var(--ink-muted)]">
                    Chưa có thông báo mới.
                  </div>
                )}
              </div>
            </section>
          </div>

          <form onSubmit={submitIssue} className="lg:col-span-5 surface-card p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-rose-500" />
              <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                Báo sự cố sửa chữa
              </h2>
            </div>
            {msg && (
              <p className="text-[12.5px] text-[var(--accent-lime-ink)] bg-[var(--accent-lime-soft)] p-3 rounded-xl font-medium">
                {msg}
              </p>
            )}
            <input
              required
              placeholder="Tiêu đề sự cố (vd: Máy lạnh không mát)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 px-3 text-[13px] input-field"
            />
            <textarea
              required
              rows={3}
              placeholder="Mô tả chi tiết tình trạng và khung giờ tiện kiểm tra..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full p-3 text-[13px] input-field resize-none"
            />
            <button
              type="submit"
              disabled={!contracts[0]}
              className="w-full h-10 btn-primary text-[13px] disabled:opacity-45"
            >
              Gửi yêu cầu sửa chữa
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
