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
  const [form, setForm] = useState({ full_name: "", phone: "", email: "", cccd_number: "", hometown: "", occupation: "" });

  const load = () => apiFetch<TenantRow[]>("/api/tenants").then(setTenants).catch(() => {});
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/tenants", { method: "POST", body: JSON.stringify(form) });
    setOpen(false);
    setForm({ full_name: "", phone: "", email: "", cccd_number: "", hometown: "", occupation: "" });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Người thuê trọ</h1>
          <p className="text-sm text-slate-500">Hồ sơ cá nhân, CCCD, liên hệ và lịch sử thuê.</p>
        </div>
        <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
          <Plus className="w-4 h-4" /> Thêm người thuê
        </button>
      </div>

      {open && (
        <form onSubmit={create} className="bg-white p-5 rounded-2xl border border-slate-200 grid sm:grid-cols-3 gap-3">
          <input required placeholder="Họ và tên" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <input required placeholder="Số điện thoại" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <input required placeholder="Số CCCD" value={form.cccd_number} onChange={(e) => setForm({ ...form, cccd_number: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <input placeholder="Quê quán" value={form.hometown} onChange={(e) => setForm({ ...form, hometown: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <input placeholder="Nghề nghiệp" value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <button type="submit" className="sm:col-span-3 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Lưu hồ sơ</button>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left">Họ tên</th>
              <th className="px-4 py-3 text-left">SĐT</th>
              <th className="px-4 py-3 text-left">CCCD</th>
              <th className="px-4 py-3 text-left">Quê quán</th>
              <th className="px-4 py-3 text-left">Nghề nghiệp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tenants.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-bold">{t.full_name}</td>
                <td className="px-4 py-3">{t.phone}</td>
                <td className="px-4 py-3 font-mono text-xs">{t.cccd_number}</td>
                <td className="px-4 py-3">{t.hometown || "—"}</td>
                <td className="px-4 py-3">{t.occupation || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
