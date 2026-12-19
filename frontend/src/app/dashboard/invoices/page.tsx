"use client";

import React, { useEffect, useState } from "react";
import { Download, Plus, Wallet, X } from "lucide-react";
import { apiFetch, downloadFile } from "@/lib/api";
import { currentMonthYM, formatDate, formatVND, INVOICE_STATUS_META } from "@/lib/format";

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

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [month, setMonth] = useState(currentMonthYM());
  const [statusFilter, setStatusFilter] = useState("");
  const [payModal, setPayModal] = useState<InvoiceRow | null>(null);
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

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hóa đơn, Thanh toán & Công nợ</h1>
          <p className="text-sm text-slate-500">
            Lập hóa đơn hàng loạt, ghi nhận thanh toán tự động cập nhật sổ thu chi & xuất PDF bằng Rust.
          </p>
        </div>
        <button
          onClick={batchGenerate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          Lập hóa đơn tháng {month}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="unpaid">Chưa đóng</option>
          <option value="partial">Thanh toán một phần</option>
          <option value="overdue">Quá hạn</option>
          <option value="paid">Đã thanh toán</option>
        </select>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-sm">
          {msg}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Mã HĐ</th>
              <th className="px-4 py-3 text-left">Phòng / Khách</th>
              <th className="px-4 py-3 text-right">Tổng tiền</th>
              <th className="px-4 py-3 text-right">Đã thu</th>
              <th className="px-4 py-3 text-right">Còn nợ</th>
              <th className="px-4 py-3 text-left">Trạng thái</th>
              <th className="px-4 py-3 text-left">Hạn đóng</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.map((inv) => {
              const meta = INVOICE_STATUS_META[inv.status] || INVOICE_STATUS_META.unpaid;
              return (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{inv.invoice_code}</td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">Phòng {inv.room_code}</p>
                    <p className="text-xs text-slate-500">{inv.tenant_name}</p>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{formatVND(inv.total_amount)}</td>
                  <td className="px-4 py-3 text-right text-emerald-700">{formatVND(inv.paid_amount)}</td>
                  <td className="px-4 py-3 text-right font-bold text-rose-600">{formatVND(inv.debt_amount)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${meta.badge}`}>
                      {meta.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDate(inv.due_date)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {inv.debt_amount > 0 && (
                        <button
                          onClick={() => {
                            setPayModal(inv);
                            setPayAmount(String(inv.debt_amount));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          Thu tiền
                        </button>
                      )}
                      <button
                        onClick={() =>
                          downloadFile(`/api/invoices/${inv.id}/pdf`, `${inv.invoice_code}.pdf`).catch(
                            (e) => alert(e.message)
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium hover:bg-slate-100"
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {invoices.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                  Không có hóa đơn phù hợp bộ lọc.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {payModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg">Thu tiền {payModal.room_code}</h2>
              <button onClick={() => setPayModal(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={submitPayment} className="space-y-3">
              <p className="text-xs text-slate-500">
                Còn nợ: <strong className="text-rose-600">{formatVND(payModal.debt_amount)}</strong>
              </p>
              <input
                type="number"
                required
                min={1000}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
              >
                <option value="vietqr">VietQR</option>
                <option value="bank_transfer">Chuyển khoản ngân hàng</option>
                <option value="cash">Tiền mặt</option>
                <option value="momo">MoMo</option>
                <option value="vnpay">VNPay</option>
              </select>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
              >
                Xác nhận thanh toán
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
