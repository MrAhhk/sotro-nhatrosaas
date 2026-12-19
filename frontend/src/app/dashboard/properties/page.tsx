"use client";

import React, { useEffect, useState } from "react";
import { Building2, Plus, Trash2 } from "lucide-react";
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
  const [form, setForm] = useState({ name: "", address: "", district: "Quận 7", total_floors: 3, rules_text: "" });
  const [open, setOpen] = useState(false);

  const load = () => apiFetch<Property[]>("/api/properties").then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);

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
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Khu trọ & Tòa nhà</h1>
          <p className="text-sm text-slate-500">Quản lý nhiều khu trọ, số tầng và nội quy vận hành.</p>
        </div>
        <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">
          <Plus className="w-4 h-4" /> Thêm khu trọ
        </button>
      </div>

      {open && (
        <form onSubmit={create} className="bg-white p-5 rounded-2xl border border-slate-200 grid sm:grid-cols-2 gap-3">
          <input required placeholder="Tên khu trọ" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <input required placeholder="Địa chỉ" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <input placeholder="Quận/Huyện" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <input type="number" min={1} placeholder="Số tầng" value={form.total_floors} onChange={(e) => setForm({ ...form, total_floors: Number(e.target.value) })} className="px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <textarea placeholder="Nội quy khu trọ..." value={form.rules_text} onChange={(e) => setForm({ ...form, rules_text: e.target.value })} className="sm:col-span-2 px-3 py-2 text-sm rounded-xl border border-slate-200" rows={2} />
          <button type="submit" className="sm:col-span-2 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Lưu khu trọ</button>
        </form>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {items.map((p) => (
          <div key={p.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{p.name}</h3>
                  <p className="text-xs text-slate-500">{p.address}, {p.district || ""} • {p.total_floors} tầng</p>
                </div>
              </div>
              <button onClick={() => remove(p.id)} className="p-2 text-slate-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
            </div>
            {p.rules_text && <p className="mt-3 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl">{p.rules_text}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
