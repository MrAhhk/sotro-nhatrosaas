"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface TenantRow {
  id: string;
  full_name: string;
  phone: string;
  email?: string;
  cccd_number: string;
  hometown?: string;
  occupation?: string;
}

export default function TenantsPage() {
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [open, setOpen] = useState(false);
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
    await apiFetch("/api/tenants", { method: "POST", body: JSON.stringify(form) });
    setOpen(false);
    setForm({ full_name: "", phone: "", email: "", cccd_number: "", hometown: "", occupation: "" });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Khách thuê trọ
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Hồ sơ định danh, số căn cước, thông tin liên hệ và nghề nghiệp người thuê.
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
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {tenants.map((t) => (
                <tr key={t.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                  <td className="px-4 py-3 font-semibold text-[var(--ink-primary)]">{t.full_name}</td>
                  <td className="px-4 py-3 tabular-nums text-[var(--ink-primary)]">{t.phone}</td>
                  <td className="px-4 py-3 font-mono text-[12px] text-[var(--ink-secondary)]">
                    {t.cccd_number}
                  </td>
                  <td className="px-4 py-3 text-[var(--ink-secondary)]">{t.hometown || "—"}</td>
                  <td className="px-4 py-3 text-[var(--ink-secondary)]">{t.occupation || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
