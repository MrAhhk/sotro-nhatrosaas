"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, Plus, Printer, Rows2, Rows3, Wallet, X } from "lucide-react";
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

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [month, setMonth] = useState(currentMonthYM());
  const [statusFilter, setStatusFilter] = useState("");
  const [density, setDensity] = useState<"compact" | "comfortable">("compact");
  const [payModal, setPayModal] = useState<InvoiceRow | null>(null);
  const [printModal, setPrintModal] = useState<InvoiceRow | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("vietqr");
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    const params = new URLSearchParams();
    if (month) params.set("billing_month", month);
    if (statusFilter) params.set("status", statusFilter);
    apiFetch<InvoiceRow[]>(`/api/invoices?${params.toString()}`)
      .then(setInvoices)
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [month, statusFilter]);

  const totals = useMemo(() => {
    return invoices.reduce(
      (acc, i) => ({
        billed: acc.billed + Number(i.total_amount),
        paid: acc.paid + Number(i.paid_amount),
        debt: acc.debt + Number(i.debt_amount),
      }),
      { billed: 0, paid: 0, debt: 0 }
    );
  }, [invoices]);

  const batchGenerate = async () => {
    setMsg(null);
    try {
      const res = await apiFetch<{ created_count: number }>("/api/invoices/generate-batch", {
        method: "POST",
        body: JSON.stringify({ billing_month: month }),
      });
      setMsg(`Đã lập tự động ${res.created_count} hóa đơn mới cho tháng ${month}.`);
      load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Lỗi lập hóa đơn.");
    }
  };

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModal) return;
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
      setMsg(`Đã ghi nhận thanh toán cho ${payModal.invoice_code}.`);
      load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Lỗi thanh toán");
    }
  };

  const cellPad = density === "compact" ? "px-3 py-2" : "px-4 py-3";

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Hóa đơn & Thu tiền
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Lập hóa đơn hàng loạt, ghi nhận thu tiền tự động đồng bộ vào sổ thu chi và tải phiếu thu PDF.
          </p>
        </div>
        <button
          onClick={batchGenerate}
          className="h-10 px-4 btn-primary text-[13px] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Lập hóa đơn kỳ {month}</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface-card px-5 py-4">
          <p className="text-[12px] text-[var(--ink-muted)]">Tổng phải thu</p>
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
        <div className="px-4 py-2.5 rounded-xl bg-[var(--accent-lime-soft)] border border-[#8AD046]/30 text-[var(--accent-lime-ink)] text-[12.5px] font-medium">
          {msg}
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
                  <tr
                    key={inv.id}
                    className="hover:bg-[var(--bg-subtle)] transition-colors"
                  >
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
                    <td className={`${cellPad} border-b border-r border-[var(--grid-line)] whitespace-nowrap`}>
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
                    <td className={`${cellPad} text-right border-b border-[var(--grid-line)] whitespace-nowrap`}>
                      <div className="inline-flex items-center gap-1.5">
                        {inv.debt_amount > 0 && (
                          <button
                            onClick={() => {
                              setPayModal(inv);
                              setPayAmount(String(inv.debt_amount));
                            }}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#69B82F] hover:bg-[#5AA622] text-white text-[11.5px] font-semibold transition-colors"
                          >
                            <Wallet className="w-3 h-3" />
                            <span>Thu tiền</span>
                          </button>
                        )}
                        <button
                          onClick={() => setPrintModal(inv)}
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[var(--ink-primary)] text-[11.5px] font-medium transition-colors"
                          title="Xem và in hóa đơn"
                        >
                          <Printer className="w-3 h-3" />
                          <span>In</span>
                        </button>
                        <button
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
                    Không có hóa đơn phù hợp bộ lọc.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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
                <p className="font-semibold">{STATUS_STYLE[printModal.status]?.label || printModal.status}</p>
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
                  <span className="font-medium tabular-nums">{formatVND(printModal.electric_fee)}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between">
                  <span className="text-slate-600">Tiền nước sinh hoạt</span>
                  <span className="font-medium tabular-nums">{formatVND(printModal.water_fee)}</span>
                </div>
                <div className="px-4 py-3 flex justify-between bg-slate-50 font-bold text-[14px]">
                  <span>Tổng cộng phải thanh toán</span>
                  <span className="tabular-nums">{formatVND(printModal.total_amount)}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between text-emerald-700">
                  <span>Đã thanh toán</span>
                  <span className="font-semibold tabular-nums">{formatVND(printModal.paid_amount)}</span>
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
