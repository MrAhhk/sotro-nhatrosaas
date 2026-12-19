"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, FileText, Plus, Receipt, Trash2, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate, formatVND } from "@/lib/format";

interface TenantRow {
  id: string;
  full_name: string;
  phone: string;
  email?: string;
  cccd_number: string;
  hometown?: string;
  occupation?: string;
}

interface TenantDetail {
  tenant: TenantRow;
  contracts: {
    id: string;
    contract_code: string;
    room_code: string;
    property_name: string;
    start_date: string;
    end_date: string;
    monthly_rent: number;
    status: string;
  }[];
  invoices: {
    id: string;
    invoice_code: string;
    billing_month: string;
    room_code: string;
    total_amount: number;
    debt_amount: number;
    status: string;
  }[];
}

export default function TenantsPage() {
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<TenantDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    cccd_number: "",
    hometown: "",
    occupation: "",
  });

  const load = () => apiFetch<TenantRow[]>("/api/tenants").then(setTenants).catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    try {
      await apiFetch("/api/tenants", { method: "POST", body: JSON.stringify(form) });
      setOpen(false);
      setForm({
        full_name: "",
        phone: "",
        email: "",
        cccd_number: "",
        hometown: "",
        occupation: "",
      });
      load();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Không thể thêm khách thuê.");
    }
  };

  const openHistory = async (id: string) => {
    setLoadingDetail(true);
    try {
      const data = await apiFetch<TenantDetail>(`/api/tenants/${id}`);
      setDetail(data);
    } finally {
      setLoadingDetail(false);
    }
  };

  const removeTenant = async (t: TenantRow, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Xóa hồ sơ khách thuê "${t.full_name}"?`)) return;
    setErrMsg(null);
    try {
      await apiFetch(`/api/tenants/${t.id}`, { method: "DELETE" });
      if (detail?.tenant.id === t.id) setDetail(null);
      load();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Không thể xóa hồ sơ này.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Khách thuê trọ
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Hồ sơ định danh, liên hệ và bấm vào từng khách để xem lịch sử hợp đồng, hóa đơn thuê.
          </p>
        </div>
        <button
          onClick={() => setOpen((o) => !o)}
          className="h-10 px-4 btn-primary text-[13px] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{open ? "Đóng biểu mẫu" : "Thêm khách thuê"}</span>
        </button>
      </div>

      {errMsg && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-[13px]">
          {errMsg}
        </div>
      )}

      {open && (
        <form onSubmit={create} className="surface-card p-5 grid sm:grid-cols-3 gap-3">
          <input
            required
            placeholder="Họ và tên"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="h-10 px-3 text-[13px] input-field"
          />
          <input
            required
            placeholder="Số điện thoại"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="h-10 px-3 text-[13px] input-field tabular-nums"
          />
          <input
            required
            placeholder="Số CCCD"
            value={form.cccd_number}
            onChange={(e) => setForm({ ...form, cccd_number: e.target.value })}
            className="h-10 px-3 text-[13px] input-field tabular-nums"
          />
          <input
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="h-10 px-3 text-[13px] input-field"
          />
          <input
            placeholder="Quê quán"
            value={form.hometown}
            onChange={(e) => setForm({ ...form, hometown: e.target.value })}
            className="h-10 px-3 text-[13px] input-field"
          />
          <input
            placeholder="Nghề nghiệp"
            value={form.occupation}
            onChange={(e) => setForm({ ...form, occupation: e.target.value })}
            className="h-10 px-3 text-[13px] input-field"
          />
          <div className="sm:col-span-3 flex justify-end">
            <button type="submit" className="h-10 px-5 btn-primary text-[13px]">
              Lưu hồ sơ khách
            </button>
          </div>
        </form>
      )}

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              <tr className="h-[40px] border-b border-[var(--border-hairline)]">
                <th className="px-4 text-left font-semibold">Họ và tên</th>
                <th className="px-4 text-left font-semibold">Số điện thoại</th>
                <th className="px-4 text-left font-semibold">Số CCCD</th>
                <th className="px-4 text-left font-semibold">Quê quán</th>
                <th className="px-4 text-left font-semibold">Nghề nghiệp</th>
                <th className="px-4 text-right font-semibold">Lịch sử thuê</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {tenants.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => void openHistory(t.id)}
                  className="hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 font-semibold text-[var(--ink-primary)]">{t.full_name}</td>
                  <td className="px-4 py-3 tabular-nums text-[var(--ink-primary)]">{t.phone}</td>
                  <td className="px-4 py-3 font-mono text-[12px] text-[var(--ink-secondary)]">
                    {t.cccd_number}
                  </td>
                  <td className="px-4 py-3 text-[var(--ink-secondary)]">{t.hometown || "—"}</td>
                  <td className="px-4 py-3 text-[var(--ink-secondary)]">{t.occupation || "—"}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent-lime-ink)] mr-2">
                      <span>Chi tiết</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                    <button
                      onClick={(e) => removeTenant(t, e)}
                      title="Xóa hồ sơ"
                      className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors align-middle"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rental History Slide-Over Drawer */}
      <AnimatePresence>
        {(detail || loadingDetail) && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDetail(null)}
              className="fixed inset-0 z-40"
              style={{ backgroundColor: "var(--scrim)" }}
            />
            <motion.aside
              initial={{ x: 460 }}
              animate={{ x: 0 }}
              exit={{ x: 460 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-[440px] bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] shadow-2xl z-50 flex flex-col"
            >
              <div className="px-6 py-5 border-b border-[var(--border-hairline)] flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-semibold text-[var(--ink-primary)]">
                    {detail ? detail.tenant.full_name : "Đang tải hồ sơ..."}
                  </h2>
                  {detail && (
                    <p className="text-[12.5px] text-[var(--ink-secondary)] mt-0.5 tabular-nums">
                      {detail.tenant.phone} · CCCD {detail.tenant.cccd_number}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setDetail(null)}
                  className="p-1.5 rounded-xl text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {detail && (
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {/* Contracts History */}
                  <div className="space-y-2.5">
                    <p className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--ink-primary)]">
                      <FileText className="w-4 h-4 text-[var(--accent-lime-ink)]" />
                      Lịch sử hợp đồng thuê ({detail.contracts.length})
                    </p>
                    {detail.contracts.length === 0 ? (
                      <p className="text-[12.5px] text-[var(--ink-muted)]">
                        Chưa có hợp đồng thuê nào.
                      </p>
                    ) : (
                      detail.contracts.map((c) => (
                        <div
                          key={c.id}
                          className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                              Phòng {c.room_code} · {c.contract_code}
                            </span>
                            <span className="text-[12px] font-bold text-[var(--accent-lime-ink)] tabular-nums">
                              {formatVND(c.monthly_rent)}/tháng
                            </span>
                          </div>
                          <p className="text-[12px] text-[var(--ink-secondary)]">
                            {c.property_name} · {formatDate(c.start_date)} → {formatDate(c.end_date)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Invoice History */}
                  <div className="space-y-2.5">
                    <p className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--ink-primary)]">
                      <Receipt className="w-4 h-4 text-[var(--accent-lime-ink)]" />
                      Lịch sử hóa đơn gần đây ({detail.invoices.length})
                    </p>
                    {detail.invoices.length === 0 ? (
                      <p className="text-[12.5px] text-[var(--ink-muted)]">Chưa phát sinh hóa đơn.</p>
                    ) : (
                      <div className="rounded-xl border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] overflow-hidden">
                        {detail.invoices.map((inv) => (
                          <div
                            key={inv.id}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12.5px]"
                          >
                            <div>
                              <p className="font-semibold text-[var(--ink-primary)]">
                                Kỳ {inv.billing_month} · Phòng {inv.room_code}
                              </p>
                              <p className="text-[11px] font-mono text-[var(--ink-muted)]">
                                {inv.invoice_code}
                              </p>
                            </div>
                            <div className="text-right tabular-nums">
                              <p className="font-semibold text-[var(--ink-primary)]">
                                {formatVND(inv.total_amount)}
                              </p>
                              <p
                                className={`text-[11px] font-medium ${
                                  inv.debt_amount > 0
                                    ? "text-rose-600 dark:text-rose-400"
                                    : "text-[var(--accent-lime-ink)]"
                                }`}
                              >
                                {inv.debt_amount > 0
                                  ? `Còn nợ ${formatVND(inv.debt_amount)}`
                                  : "Đã thanh toán"}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
