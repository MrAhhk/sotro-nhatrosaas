"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Building2, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Property {
  id: string;
  name: string;
  address: string;
  district?: string;
  city: string;
  total_floors: number;
  rules_text?: string;
}

export default function PropertiesPage() {
  const [items, setItems] = useState<Property[]>([]);
  const [form, setForm] = useState({
    name: "",
    address: "",
    district: "Quận 7",
    total_floors: 3,
    rules_text: "",
  });
  const [open, setOpen] = useState(false);

  const load = () => apiFetch<Property[]>("/api/properties").then(setItems).catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/properties", { method: "POST", body: JSON.stringify(form) });
    setOpen(false);
    setForm({ name: "", address: "", district: "Quận 7", total_floors: 3, rules_text: "" });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Xóa khu trọ này?")) return;
    await apiFetch(`/api/properties/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Khu trọ & Tòa nhà
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Quản lý nhiều khu trọ, số tầng và nội quy vận hành.
          </p>
        </div>
        <button
          onClick={() => setOpen((o) => !o)}
          className="h-10 px-4 btn-primary text-[13px] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{open ? "Đóng biểu mẫu" : "Thêm khu trọ"}</span>
        </button>
      </div>

      {open && (
        <form onSubmit={create} className="surface-card p-5 grid sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="Tên khu trọ"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="h-10 px-3 text-[13px] input-field"
          />
          <input
            required
            placeholder="Địa chỉ"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="h-10 px-3 text-[13px] input-field"
          />
          <input
            placeholder="Quận / Huyện"
            value={form.district}
            onChange={(e) => setForm({ ...form, district: e.target.value })}
            className="h-10 px-3 text-[13px] input-field"
          />
          <input
            type="number"
            min={1}
            placeholder="Số tầng"
            value={form.total_floors}
            onChange={(e) => setForm({ ...form, total_floors: Number(e.target.value) })}
            className="h-10 px-3 text-[13px] input-field tabular-nums"
          />
          <textarea
            placeholder="Nội quy khu trọ..."
            value={form.rules_text}
            onChange={(e) => setForm({ ...form, rules_text: e.target.value })}
            className="sm:col-span-2 p-3 text-[13px] input-field resize-none"
            rows={2}
          />
          <div className="sm:col-span-2 flex justify-end">
            <button type="submit" className="h-10 px-5 btn-primary text-[13px]">
              Lưu khu trọ
            </button>
          </div>
        </form>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {items.map((p) => (
          <article key={p.id} className="surface-card p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-[var(--ink-primary)] truncate">
                    {p.name}
                  </h3>
                  <p className="text-[12.5px] text-[var(--ink-secondary)] mt-0.5">
                    {p.address}
                    {p.district ? `, ${p.district}` : ""} ·{" "}
                    <span className="tabular-nums font-medium">{p.total_floors} tầng</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => remove(p.id)}
                title="Xóa khu trọ"
                className="p-2 rounded-lg text-[var(--ink-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {p.rules_text && (
              <p className="text-[12.5px] text-[var(--ink-secondary)] bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-3.5 rounded-xl leading-relaxed">
                {p.rules_text}
              </p>
            )}

            <div className="flex items-center justify-end pt-1">
              <Link
                href="/dashboard/floor-plan"
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-lime-ink)] transition-colors"
              >
                <span>Mở sơ đồ tầng</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
