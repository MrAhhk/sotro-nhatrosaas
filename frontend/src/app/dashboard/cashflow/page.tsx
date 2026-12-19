"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate, formatVND } from "@/lib/format";

interface CashflowItem { id: string; tx_type: string; category: string; amount: number; description: string; transaction_date: string; }

export default function CashflowPage() {
  const [items, setItems] = useState<CashflowItem[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ tx_type: "expense", category: "Bảo trì", amount: "", description: "" });
  const load = () => apiFetch<CashflowItem[]>("/api/cashflow").then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/cashflow", { method: "POST", body: JSON.stringify({ ...form, amount: Number(form.amount) }) });
    setOpen(false);
    setForm({ tx_type: "expense", category: "Bảo trì", amount: "", description: "" });
    load();
  };
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-slate-900">Sổ Thu Chi & Lợi nhuận</h1><p className="text-sm text-slate-500">Tự động đồng bộ khi ghi nhận thanh toán hóa đơn.</p></div>
        <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"><Plus className="w-4 h-4" /> Ghi thu/chi</button>
      </div>
      {open && (
        <form onSubmit={create} className="bg-white p-5 rounded-2xl border border-slate-200 grid sm:grid-cols-4 gap-3">
          <select value={form.tx_type} onChange={(e) => setForm({ ...form, tx_type: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"><option value="income">Khoản thu</option><option value="expense">Khoản chi</option></select>
          <input required placeholder="Danh mục" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <input required type="number" placeholder="Số tiền (VND)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <input required placeholder="Diễn giải" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <button type="submit" className="sm:col-span-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Lưu giao dịch</button>
        </form>
      )}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3 text-left">Ngày</th><th className="px-4 py-3 text-left">Loại</th><th className="px-4 py-3 text-left">Danh mục</th><th className="px-4 py-3 text-left">Diễn giải</th><th className="px-4 py-3 text-right">Số tiền</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((tx) => (
              <tr key={tx.id}>
                <td className="px-4 py-3 text-xs">{formatDate(tx.transaction_date)}</td>
                <td className="px-4 py-3"><span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${tx.tx_type === "income" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>{tx.tx_type === "income" ? "Thu" : "Chi"}</span></td>
                <td className="px-4 py-3 font-medium">{tx.category}</td>
                <td className="px-4 py-3 text-slate-600">{tx.description}</td>
                <td className={`px-4 py-3 text-right font-bold ${tx.tx_type === "income" ? "text-emerald-700" : "text-rose-600"}`}>{tx.tx_type === "income" ? "+" : "-"}{formatVND(tx.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
