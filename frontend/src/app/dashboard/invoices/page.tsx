"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BellRing,
  CheckCircle2,
  Download,
  FilePlus2,
  Loader2,
  Plus,
  Printer,
  Rows2,
  Rows3,
  Wallet,
  X,
} from "lucide-react";
import { apiFetch, downloadFile } from "@/lib/api";
import { currentMonthYM, formatDate, formatVND } from "@/lib/format";

interface InvoiceRow {
  id: string;
  invoice_code: string;
  billing_month: string;
  room_code?: string;
  tenant_name?: string;
  room_fee: number;
  electric_fee: number;
  water_fee: number;
  total_amount: number;
  paid_amount: number;
  debt_amount: number;
  status: string;
  due_date: string;
}

interface ContractOption {
  id: string;
  contract_code: string;
  room_code?: string;
  tenant_name?: string;
  monthly_rent: number;
  status: string;
}

const STATUS_STYLE: Record<string, { label: string; dot: string; cls: string }> = {
  paid: {
    label: "Đã thu",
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

function nextMonthYM(ym: string): string {
  const [yStr, mStr] = ym.split("-");
  const y = Number(yStr) || 2026;
  const m = Number(mStr) || 12;
  const total = y * 12 + m;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [contracts, setContracts] = useState<ContractOption[]>([]);
  const [month, setMonth] = useState(currentMonthYM());
  const [statusFilter, setStatusFilter] = useState("");
  const [density, setDensity] = useState<"compact" | "comfortable">("compact");

  const [payModal, setPayModal] = useState<InvoiceRow | null>(null);
  const [printModal, setPrintModal] = useState<InvoiceRow | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("vietqr");

  // Batch billing modal
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchMonth, setBatchMonth] = useState(nextMonthYM(currentMonthYM()));
  const [batchDue, setBatchDue] = useState(`${nextMonthYM(currentMonthYM())}-05`);
  const [batchRecalc, setBatchRecalc] = useState(false);
  const [batchRemind, setBatchRemind] = useState(true);
  const [batchLoading, setBatchLoading] = useState(false);

  // Single invoice modal
  const [singleOpen, setSingleOpen] = useState(false);
  const [singleLoading, setSingleLoading] = useState(false);
  const [singleForm, setSingleForm] = useState({
    contract_id: "",
    billing_month: currentMonthYM(),
    room_fee: "4000000",
    electric_fee: "450000",
    water_fee: "100000",
    service_fee: "250000",
    discount_amount: "0",
    due_date: `${currentMonthYM()}-05`,
    send_reminder: true,
  });

  const [remindingId, setRemindingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const load = (targetMonth = month, targetStatus = statusFilter) => {
    const params = new URLSearchParams();
    if (targetMonth) params.set("billing_month", targetMonth);
    if (targetStatus) params.set("status", targetStatus);
    apiFetch<InvoiceRow[]>(`/api/invoices?${params.toString()}`)
      .then(setInvoices)
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [month, statusFilter]);

  useEffect(() => {
    apiFetch<ContractOption[]>("/api/contracts")
      .then((list) => {
        const active = list.filter((c) => c.status !== "terminated");
        setContracts(active);
        if (active.length > 0) {
          setSingleForm((f) => ({
            ...f,
            contract_id: f.contract_id || active[0].id,
            room_fee: String(active[0].monthly_rent),
          }));
        }
      })
      .catch(() => {});

    // Auto-open batch modal if navigated from sidebar "Tạo hóa đơn ngay"
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("action") === "batch") {
        setBatchOpen(true);
      }
    }
  }, []);

  const totals = useMemo(() => {
    return invoices.reduce(
      (acc, i) => ({
        billed: acc.billed + Number(i.total_amount),
        paid: acc.paid + Number(i.paid_amount),
        debt: acc.debt + Number(i.debt_amount),
        unpaidCount: acc.unpaidCount + (Number(i.debt_amount) > 0 ? 1 : 0),
      }),
      { billed: 0, paid: 0, debt: 0, unpaidCount: 0 }
    );
  }, [invoices]);

  const submitBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setBatchLoading(true);
    setMsg(null);
    setErrMsg(null);
    try {
      const res = await apiFetch<{
        billing_month: string;
        created_count: number;
        updated_count: number;
        skipped_count: number;
        reminders_sent: number;
      }>("/api/invoices/generate-batch", {
        method: "POST",
        body: JSON.stringify({
          billing_month: batchMonth,
          due_date: batchDue || `${batchMonth}-05`,
          recalculate_unpaid: batchRecalc,
          send_reminders: batchRemind,
        }),
      });
      setBatchOpen(false);
      setMonth(batchMonth);
      load(batchMonth, statusFilter);

      if (res.created_count > 0 || res.updated_count > 0) {
        const parts = [];
        if (res.created_count > 0) parts.push(`tạo mới ${res.created_count} hóa đơn`);
        if (res.updated_count > 0) parts.push(`cập nhật ${res.updated_count} hóa đơn chưa đóng`);
        if (res.reminders_sent > 0) parts.push(`gửi ${res.reminders_sent} thông báo nhắc đóng tiền`);
        setMsg(`Kỳ ${res.billing_month}: Đã ${parts.join(", ")}.`);
      } else {
        setMsg(
          `Kỳ ${res.billing_month} đã có đủ hóa đơn cho toàn bộ hợp đồng đang hiệu lực. Bạn có thể chọn kỳ tiếp theo hoặc bấm "Gửi nhắc thu tiền".`
        );
      }
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Lỗi lập hóa đơn hàng loạt.");
    } finally {
      setBatchLoading(false);
    }
  };

  const submitSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSingleLoading(true);
    setMsg(null);
    setErrMsg(null);
    try {
      const created = await apiFetch<InvoiceRow>("/api/invoices", {
        method: "POST",
        body: JSON.stringify({
          ...singleForm,
          room_fee: Number(singleForm.room_fee),
          electric_fee: Number(singleForm.electric_fee),
          water_fee: Number(singleForm.water_fee),
          service_fee: Number(singleForm.service_fee),
          discount_amount: Number(singleForm.discount_amount),
        }),
      });
      setSingleOpen(false);
      setMonth(singleForm.billing_month);
      load(singleForm.billing_month, statusFilter);
      setMsg(
        `Đã lưu hóa đơn ${created.invoice_code}${
          singleForm.send_reminder ? " và gửi thông báo tới khách thuê." : "."
        }`
      );
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Không tạo được hóa đơn lẻ.");
    } finally {
      setSingleLoading(false);
    }
  };

  const sendReminders = async (invoiceId?: string) => {
    setRemindingId(invoiceId || "ALL");
    setMsg(null);
    setErrMsg(null);
    try {
      const res = await apiFetch<{ message: string; reminded_count: number }>("/api/invoices/remind", {
        method: "POST",
        body: JSON.stringify(invoiceId ? { invoice_id: invoiceId } : { billing_month: month }),
      });
      setMsg(res.message);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Không thể gửi nhắc thanh toán.");
    } finally {
      setRemindingId(null);
    }
  };

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModal) return;
    setErrMsg(null);
    try {
      await apiFetch("/api/payments", {
        method: "POST",
        body: JSON.stringify({
          invoice_id: payModal.id,
          amount: Number(payAmount),
          method: payMethod,
        }),
      });
      setPayModal(null);
      setMsg(`Đã ghi nhận thanh toán cho ${payModal.invoice_code} và đồng bộ vào sổ thu chi.`);
      load();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Lỗi ghi nhận thanh toán.");
    }
  };

  const cellPad = density === "compact" ? "px-3 py-2" : "px-4 py-3";

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Hóa đơn & Thu tiền
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Chốt sổ lập hóa đơn hàng loạt, tạo hóa đơn lẻ, gửi nhắc đóng tiền tự động và xuất PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={remindingId === "ALL" || totals.unpaidCount === 0}
            onClick={() => void sendReminders()}
            className="h-10 px-3.5 btn-secondary text-[13px] inline-flex items-center gap-1.5 disabled:opacity-45"
          >
            {remindingId === "ALL" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <BellRing className="w-3.5 h-3.5 text-[#F5A446]" />
            )}
            <span>Gửi nhắc thu tiền ({totals.unpaidCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setSingleOpen(true)}
            className="h-10 px-3.5 btn-secondary text-[13px] inline-flex items-center gap-1.5"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>Tạo hóa đơn lẻ</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const target = invoices.length > 0 ? nextMonthYM(month) : month;
              setBatchMonth(target);
              setBatchDue(`${target}-05`);
              setBatchOpen(true);
            }}
            className="h-10 px-4 btn-primary text-[13px] inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Chốt sổ & Lập hóa đơn</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface-card px-5 py-4">
          <p className="text-[12px] text-[var(--ink-muted)]">Tổng phải thu kỳ {month}</p>
          <p className="text-[22px] font-bold text-[var(--ink-primary)] tabular-nums mt-0.5">
            {formatVND(totals.billed)}
          </p>
        </div>
        <div className="surface-card px-5 py-4">
          <p className="text-[12px] text-[var(--ink-muted)]">Đã thu trong kỳ</p>
          <p className="text-[22px] font-bold text-[var(--accent-lime-ink)] tabular-nums mt-0.5">
            {formatVND(totals.paid)}
          </p>
        </div>
        <div className="surface-card px-5 py-4">
          <p className="text-[12px] text-[var(--ink-muted)]">Còn nợ chưa thu</p>
          <p className="text-[22px] font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">
            {formatVND(totals.debt)}
          </p>
        </div>
      </div>

      {/* Filter & Density Toolbar */}
      <div className="surface-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="h-9 px-3 text-[13px] input-field tabular-nums"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 text-[13px] input-field"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="unpaid">Chưa đóng</option>
            <option value="partial">Đóng 1 phần</option>
            <option value="overdue">Quá hạn</option>
            <option value="paid">Đã thu</option>
          </select>
        </div>

        <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setDensity("compact")}
            className={`h-8 px-2.5 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors ${
              density === "compact"
                ? "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            <Rows3 className="w-3.5 h-3.5" />
            <span>Gọn</span>
          </button>
          <button
            type="button"
            onClick={() => setDensity("comfortable")}
            className={`h-8 px-2.5 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors ${
              density === "comfortable"
                ? "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            <Rows2 className="w-3.5 h-3.5" />
            <span>Thoáng</span>
          </button>
        </div>
      </div>

      {msg && (
        <div className="px-4 py-3 rounded-xl bg-[var(--accent-lime-soft)] border border-[#8AD046]/30 text-[var(--accent-lime-ink)] text-[13px] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {errMsg && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-[13px]">
          {errMsg}
        </div>
      )}

      {/* Spreadsheet Grid */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto max-h-[600px]">
          <table className="w-full border-collapse text-[13px]">
            <thead className="sticky top-0 z-20 bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              <tr className="h-[38px]">
                <th className="sticky left-0 z-30 bg-[var(--bg-subtle)] px-3.5 text-left font-semibold border-b border-r border-[var(--grid-line)]">
                  Phòng
                </th>
                <th className="px-3 text-left font-semibold border-b border-r border-[var(--grid-line)]">
                  Mã hóa đơn
                </th>
                <th className="px-3 text-left font-semibold border-b border-r border-[var(--grid-line)]">
                  Khách thuê
                </th>
                <th className="px-3 text-right font-semibold border-b border-r border-[var(--grid-line)]">
                  Tổng tiền
                </th>
                <th className="px-3 text-right font-semibold border-b border-r border-[var(--grid-line)]">
                  Đã thu
                </th>
                <th className="px-3 text-right font-semibold border-b border-r border-[var(--grid-line)]">
                  Còn nợ
                </th>
                <th className="px-3 text-left font-semibold border-b border-r border-[var(--grid-line)]">
                  Trạng thái
                </th>
                <th className="px-3 text-left font-semibold border-b border-r border-[var(--grid-line)]">
                  Hạn đóng
                </th>
                <th className="px-3 text-right font-semibold border-b border-[var(--grid-line)]">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => {
                const st = STATUS_STYLE[inv.status] ?? STATUS_STYLE.unpaid;
                return (
                  <tr key={inv.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                    <td
                      className={`sticky left-0 z-10 bg-[var(--bg-surface)] ${cellPad} font-semibold text-[var(--ink-primary)] border-b border-r border-[var(--grid-line)] whitespace-nowrap`}
                    >
                      Phòng {inv.room_code}
                    </td>
                    <td
                      className={`${cellPad} font-mono text-[12px] text-[var(--ink-secondary)] border-b border-r border-[var(--grid-line)] whitespace-nowrap`}
                    >
                      {inv.invoice_code}
                    </td>
                    <td
                      className={`${cellPad} text-[var(--ink-primary)] border-b border-r border-[var(--grid-line)] whitespace-nowrap`}
                    >
                      {inv.tenant_name}
                    </td>
                    <td
                      className={`${cellPad} text-right font-semibold tabular-nums text-[var(--ink-primary)] border-b border-r border-[var(--grid-line)] whitespace-nowrap`}
                    >
                      {formatVND(inv.total_amount)}
                    </td>
                    <td
                      className={`${cellPad} text-right tabular-nums text-[var(--accent-lime-ink)] font-medium border-b border-r border-[var(--grid-line)] whitespace-nowrap`}
                    >
                      {formatVND(inv.paid_amount)}
                    </td>
                    <td
                      className={`${cellPad} text-right tabular-nums font-semibold border-b border-r border-[var(--grid-line)] whitespace-nowrap ${
                        inv.debt_amount > 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {formatVND(inv.debt_amount)}
                    </td>
                    <td
                      className={`${cellPad} border-b border-r border-[var(--grid-line)] whitespace-nowrap`}
                    >
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-0.5 rounded-full ${st.cls}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                    </td>
                    <td
                      className={`${cellPad} text-[12px] text-[var(--ink-secondary)] tabular-nums border-b border-r border-[var(--grid-line)] whitespace-nowrap`}
                    >
                      {formatDate(inv.due_date)}
                    </td>
                    <td
                      className={`${cellPad} text-right border-b border-[var(--grid-line)] whitespace-nowrap`}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        {inv.debt_amount > 0 && (
                          <>
                            <button
                              type="button"
                              disabled={remindingId === inv.id}
                              onClick={() => void sendReminders(inv.id)}
                              title="Gửi thông báo nhắc đóng tiền cho phòng này"
                              className="inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-amber-500/12 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[11.5px] font-medium transition-colors"
                            >
                              <BellRing className="w-3 h-3" />
                              <span>{remindingId === inv.id ? "..." : "Nhắc"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPayModal(inv);
                                setPayAmount(String(inv.debt_amount));
                              }}
                              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#69B82F] hover:bg-[#5AA622] text-white text-[11.5px] font-semibold transition-colors"
                            >
                              <Wallet className="w-3 h-3" />
                              <span>Thu tiền</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setPrintModal(inv)}
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[var(--ink-primary)] text-[11.5px] font-medium transition-colors"
                          title="Xem và in hóa đơn"
                        >
                          <Printer className="w-3 h-3" />
                          <span>In</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadFile(`/api/invoices/${inv.id}/pdf`, `${inv.invoice_code}.pdf`).catch(
                              (e) => alert(e.message)
                            )
                          }
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[var(--ink-primary)] text-[11.5px] font-medium transition-colors"
                        >
                          <Download className="w-3 h-3" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {invoices.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[13px] text-[var(--ink-muted)]">
                    Chưa có hóa đơn trong kỳ {month}. Bấm{" "}
                    <strong className="text-[var(--ink-primary)]">Chốt sổ & Lập hóa đơn</strong> để
                    tạo tự động cho tất cả phòng đang thuê.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Batch Generate & Auto-Remind Modal */}
      {batchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "var(--scrim)" }}
        >
          <form
            onSubmit={submitBatch}
            className="surface-card w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                  Chốt sổ & Lập hóa đơn hàng loạt
                </h2>
                <p className="text-[12px] text-[var(--ink-muted)] mt-0.5">
                  Tự động cộng tiền phòng, điện nước, biểu phí dịch vụ cho {contracts.length} hợp
                  đồng hiệu lực.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBatchOpen(false)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                  Kỳ hóa đơn
                </label>
                <input
                  type="month"
                  required
                  value={batchMonth}
                  onChange={(e) => {
                    setBatchMonth(e.target.value);
                    setBatchDue(`${e.target.value}-05`);
                  }}
                  className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                  Hạn thanh toán
                </label>
                <input
                  type="date"
                  required
                  value={batchDue}
                  onChange={(e) => setBatchDue(e.target.value)}
                  className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-start gap-2.5 text-[12.5px] text-[var(--ink-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={batchRemind}
                  onChange={(e) => setBatchRemind(e.target.checked)}
                  className="mt-0.5 rounded"
                />
                <span>
                  Tự động gửi thông báo nhắc đóng tiền tới khách thuê ngay sau khi lập hóa đơn
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-[12.5px] text-[var(--ink-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={batchRecalc}
                  onChange={(e) => setBatchRecalc(e.target.checked)}
                  className="mt-0.5 rounded"
                />
                <span>
                  Tính lại các hóa đơn chưa đóng nếu kỳ này đã tồn tại (theo chỉ số điện nước & biểu
                  phí mới nhất)
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBatchOpen(false)}
                className="h-9 px-4 btn-secondary text-[13px]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={batchLoading}
                className="h-9 px-5 btn-primary text-[13px] disabled:opacity-50"
              >
                {batchLoading ? "Đang lập hóa đơn..." : "Lập hóa đơn ngay"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Single Manual Invoice Modal */}
      {singleOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "var(--scrim)" }}
        >
          <form
            onSubmit={submitSingle}
            className="surface-card w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                Tạo hoặc cập nhật hóa đơn lẻ
              </h2>
              <button
                type="button"
                onClick={() => setSingleOpen(false)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                  Phòng & Hợp đồng
                </label>
                <select
                  required
                  value={singleForm.contract_id}
                  onChange={(e) => {
                    const c = contracts.find((x) => x.id === e.target.value);
                    setSingleForm((f) => ({
                      ...f,
                      contract_id: e.target.value,
                      room_fee: c ? String(c.monthly_rent) : f.room_fee,
                    }));
                  }}
                  className="w-full h-10 px-3 text-[13px] input-field"
                >
                  {contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      Phòng {c.room_code} · {c.tenant_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Kỳ hóa đơn
                  </label>
                  <input
                    type="month"
                    required
                    value={singleForm.billing_month}
                    onChange={(e) =>
                      setSingleForm({
                        ...singleForm,
                        billing_month: e.target.value,
                        due_date: `${e.target.value}-05`,
                      })
                    }
                    className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Hạn đóng
                  </label>
                  <input
                    type="date"
                    required
                    value={singleForm.due_date}
                    onChange={(e) => setSingleForm({ ...singleForm, due_date: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Tiền phòng (đ)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={singleForm.room_fee}
                    onChange={(e) => setSingleForm({ ...singleForm, room_fee: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Tiền điện (đ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={singleForm.electric_fee}
                    onChange={(e) => setSingleForm({ ...singleForm, electric_fee: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Tiền nước (đ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={singleForm.water_fee}
                    onChange={(e) => setSingleForm({ ...singleForm, water_fee: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Dịch vụ khác (đ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={singleForm.service_fee}
                    onChange={(e) => setSingleForm({ ...singleForm, service_fee: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-[12.5px] text-[var(--ink-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={singleForm.send_reminder}
                  onChange={(e) =>
                    setSingleForm({ ...singleForm, send_reminder: e.target.checked })
                  }
                  className="rounded"
                />
                <span>Gửi thông báo nhắc thanh toán tới khách thuê</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSingleOpen(false)}
                className="h-9 px-4 btn-secondary text-[13px]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={singleLoading}
                className="h-9 px-5 btn-primary text-[13px] disabled:opacity-50"
              >
                {singleLoading ? "Đang lưu..." : "Lưu hóa đơn"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Invoice Preview Modal */}
      {printModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 print:static print:p-0 print:bg-white"
          style={{ backgroundColor: "var(--scrim)" }}
        >
          <div className="print-invoice-sheet bg-white text-[#141517] rounded-2xl w-full max-w-lg p-7 shadow-2xl space-y-5 print:shadow-none print:rounded-none print:max-w-none">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-[19px] font-bold tracking-[-0.03em]">
                  SổTrọ<span className="text-[#7CC43B]">.</span>
                </p>
                <p className="text-[12px] text-slate-500 mt-0.5">PHIẾU BÁO TIỀN PHÒNG HÀNG THÁNG</p>
              </div>
              <div className="text-right">
                <p className="text-[13px] font-mono font-bold">{printModal.invoice_code}</p>
                <p className="text-[12px] text-slate-500">Kỳ {printModal.billing_month}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[13px]">
              <div>
                <p className="text-slate-500 text-[11.5px]">Phòng</p>
                <p className="font-semibold">Phòng {printModal.room_code}</p>
              </div>
              <div>
                <p className="text-slate-500 text-[11.5px]">Khách thuê</p>
                <p className="font-semibold">{printModal.tenant_name || "—"}</p>
              </div>
              <div>
                <p className="text-slate-500 text-[11.5px]">Hạn thanh toán</p>
                <p className="font-medium tabular-nums">{formatDate(printModal.due_date)}</p>
              </div>
              <div>
                <p className="text-slate-500 text-[11.5px]">Trạng thái</p>
                <p className="font-semibold">
                  {STATUS_STYLE[printModal.status]?.label || printModal.status}
                </p>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden text-[13px]">
              <div className="divide-y divide-slate-100">
                <div className="px-4 py-2.5 flex justify-between">
                  <span className="text-slate-600">Tiền phòng cơ bản</span>
                  <span className="font-medium tabular-nums">{formatVND(printModal.room_fee)}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between">
                  <span className="text-slate-600">Tiền điện tiêu thụ</span>
                  <span className="font-medium tabular-nums">
                    {formatVND(printModal.electric_fee)}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between">
                  <span className="text-slate-600">Tiền nước sinh hoạt</span>
                  <span className="font-medium tabular-nums">
                    {formatVND(printModal.water_fee)}
                  </span>
                </div>
                <div className="px-4 py-3 flex justify-between bg-slate-50 font-bold text-[14px]">
                  <span>Tổng cộng phải thanh toán</span>
                  <span className="tabular-nums">{formatVND(printModal.total_amount)}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between text-emerald-700">
                  <span>Đã thanh toán</span>
                  <span className="font-semibold tabular-nums">
                    {formatVND(printModal.paid_amount)}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between text-rose-700 font-semibold">
                  <span>Còn phải đóng</span>
                  <span className="tabular-nums">{formatVND(printModal.debt_amount)}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 pt-3 text-center text-[12px] text-slate-500">
              <div>
                <p className="font-semibold text-slate-800">Người nộp tiền</p>
                <p className="mt-10">(Ký, ghi rõ họ tên)</p>
              </div>
              <div>
                <p className="font-semibold text-slate-800">Đại diện chủ nhà</p>
                <p className="mt-10">(Ký, ghi rõ họ tên)</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 print:hidden">
              <button
                type="button"
                onClick={() => setPrintModal(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-xl bg-[#141517] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-slate-800"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In hóa đơn</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {payModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "var(--scrim)" }}
        >
          <div className="surface-card w-full max-w-sm p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                Thu tiền phòng {payModal.room_code}
              </h2>
              <button
                onClick={() => setPayModal(null)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitPayment} className="space-y-3">
              <p className="text-[12.5px] text-[var(--ink-secondary)] tabular-nums">
                Còn nợ:{" "}
                <strong className="text-rose-600 dark:text-rose-400">
                  {formatVND(payModal.debt_amount)}
                </strong>
              </p>
              <input
                type="number"
                required
                min={1000}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
              />
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="w-full h-10 px-3 text-[13px] input-field"
              >
                <option value="vietqr">VietQR</option>
                <option value="bank_transfer">Chuyển khoản ngân hàng</option>
                <option value="cash">Tiền mặt</option>
                <option value="momo">MoMo</option>
                <option value="vnpay">VNPay</option>
              </select>
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#69B82F] hover:bg-[#5AA622] text-white text-[13px] font-semibold transition-colors"
              >
                Xác nhận đã thu tiền
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
