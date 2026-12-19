"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Plus, Rows2, Rows3 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate, formatVND } from "@/lib/format";

interface CashflowItem {
  id: string;
  tx_type: string;
  category: string;
  amount: number;
  description: string;
  transaction_date: string;
}

export default function CashflowPage() {
  const [items, setItems] = useState<CashflowItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">("all");
  const [density, setDensity] = useState<"compact" | "comfortable">("compact");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    tx_type: "expense",
    category: "Bảo trì",
    amount: "",
    description: "",
  });

  const load = () => apiFetch<CashflowItem[]>("/api/cashflow").then(setItems).catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () => (typeFilter === "all" ? items : items.filter((i) => i.tx_type === typeFilter)),
    [items, typeFilter]
  );

  const summary = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const i of items) {
      if (i.tx_type === "income") inc += Number(i.amount);
      else exp += Number(i.amount);
    }
    return { inc, exp, net: inc - exp };
  }, [items]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/cashflow", {
      method: "POST",
      body: JSON.stringify({ ...form, amount: Number(form.amount) }),
    });
    setOpen(false);
    setForm({ tx_type: "expense", category: "Bảo trì", amount: "", description: "" });
    load();
  };

  const cellPad = density === "compact" ? "px-3 py-2" : "px-4 py-3";

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Sổ thu chi
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Tự động cập nhật khi thu tiền phòng và theo dõi toàn bộ chi phí vận hành tòa nhà.
          </p>
        </div>
        <button
          onClick={() => setOpen((o) => !o)}
          className="h-10 px-4 btn-primary text-[13px] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{open ? "Đóng biểu mẫu" : "Ghi khoản thu / chi"}</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface-card px-5 py-4">
          <p className="text-[12px] text-[var(--ink-muted)]">Tổng thu</p>
          <p className="text-[22px] font-bold text-[var(--accent-lime-ink)] tabular-nums mt-0.5">
            +{formatVND(summary.inc)}
          </p>
        </div>
        <div className="surface-card px-5 py-4">
          <p className="text-[12px] text-[var(--ink-muted)]">Tổng chi</p>
          <p className="text-[22px] font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">
            -{formatVND(summary.exp)}
          </p>
        </div>
        <div className="surface-card px-5 py-4">
          <p className="text-[12px] text-[var(--ink-muted)]">Lợi nhuận ròng</p>
          <p className="text-[22px] font-bold text-[var(--ink-primary)] tabular-nums mt-0.5">
            {formatVND(summary.net)}
          </p>
        </div>
      </div>

      {open && (
        <form
          onSubmit={create}
          className="surface-card p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
        >
          <select
            value={form.tx_type}
            onChange={(e) => setForm({ ...form, tx_type: e.target.value })}
            className="sm:col-span-2 h-10 px-3 text-[13px] input-field"
          >
            <option value="income">Khoản thu</option>
            <option value="expense">Khoản chi</option>
          </select>
          <input
            required
            placeholder="Danh mục (vd: Bảo trì, Tiền cọc)"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="sm:col-span-3 h-10 px-3 text-[13px] input-field"
          />
          <input
            required
            type="number"
            placeholder="Số tiền (đ)"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            className="sm:col-span-2 h-10 px-3 text-[13px] input-field tabular-nums"
          />
          <input
            required
            placeholder="Diễn giải chi tiết"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="sm:col-span-3 h-10 px-3 text-[13px] input-field"
          />
          <button type="submit" className="sm:col-span-2 h-10 btn-primary text-[13px]">
            Lưu giao dịch
          </button>
        </form>
      )}

      {/* Toolbar */}
      <div className="surface-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-hairline)]">
          {[
            { id: "all", label: `Tất cả (${items.length})` },
            { id: "income", label: "Khoản thu" },
            { id: "expense", label: "Khoản chi" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTypeFilter(t.id as "all" | "income" | "expense")}
              className={`h-8 px-3 rounded-lg text-[12px] font-medium transition-colors ${
                typeFilter === t.id
                  ? "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {t.label}
            </button>
          ))}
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

      {/* Spreadsheet Grid */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto max-h-[600px]">
          <table className="w-full border-collapse text-[13px]">
            <thead className="sticky top-0 z-20 bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              <tr className="h-[38px]">
                <th className="sticky left-0 z-30 bg-[var(--bg-subtle)] px-3.5 text-left font-semibold border-b border-r border-[var(--grid-line)] w-[120px]">
                  Ngày
                </th>
                <th className="px-3 text-left font-semibold border-b border-r border-[var(--grid-line)] w-[110px]">
                  Loại
                </th>
                <th className="px-3 text-left font-semibold border-b border-r border-[var(--grid-line)] w-[170px]">
                  Danh mục
                </th>
                <th className="px-3 text-left font-semibold border-b border-r border-[var(--grid-line)]">
                  Diễn giải
                </th>
                <th className="px-3 text-right font-semibold border-b border-[var(--grid-line)] w-[160px]">
                  Số tiền
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((tx) => {
                const isIncome = tx.tx_type === "income";
                return (
                  <tr key={tx.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                    <td
                      className={`sticky left-0 z-10 bg-[var(--bg-surface)] ${cellPad} text-[12px] tabular-nums text-[var(--ink-secondary)] border-b border-r border-[var(--grid-line)] whitespace-nowrap`}
                    >
                      {formatDate(tx.transaction_date)}
                    </td>
                    <td className={`${cellPad} border-b border-r border-[var(--grid-line)]`}>
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-0.5 rounded-full ${
                          isIncome
                            ? "bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)]"
                            : "bg-rose-500/12 text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isIncome ? "bg-[#7BC539]" : "bg-rose-500"
                          }`}
                        />
                        {isIncome ? "Thu" : "Chi"}
                      </span>
                    </td>
                    <td
                      className={`${cellPad} font-medium text-[var(--ink-primary)] border-b border-r border-[var(--grid-line)]`}
                    >
                      {tx.category}
                    </td>
                    <td
                      className={`${cellPad} text-[var(--ink-secondary)] border-b border-r border-[var(--grid-line)]`}
                    >
                      {tx.description}
                    </td>
                    <td
                      className={`${cellPad} text-right font-semibold tabular-nums border-b border-[var(--grid-line)] whitespace-nowrap ${
                        isIncome
                          ? "text-[var(--accent-lime-ink)]"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {isIncome ? "+" : "-"}
                      {formatVND(tx.amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
