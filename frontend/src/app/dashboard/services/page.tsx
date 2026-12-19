"use client";

import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";

interface ServiceItem {
  id: string;
  name: string;
  service_type: string;
  pricing_type: string;
  unit_price: number;
  unit_label: string;
}

const SERVICE_TYPE_LABEL: Record<string, string> = {
  electric: "Điện sinh hoạt",
  water: "Nước sinh hoạt",
  internet: "Internet & Wifi",
  parking: "Giữ xe",
  trash: "Rác thải",
  cleaning: "Vệ sinh chung",
  other: "Dịch vụ khác",
};

const PRICING_TYPE_LABEL: Record<string, string> = {
  fixed: "Cố định / phòng",
  per_unit: "Theo đơn vị sử dụng",
  per_person: "Theo đầu người",
  tiered_electric: "Bậc thang EVN",
};

export default function ServicesPage() {
  const [items, setItems] = useState<ServiceItem[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    service_type: "internet",
    pricing_type: "fixed",
    unit_price: "100000",
    unit_label: "tháng",
  });

  const load = () => apiFetch<ServiceItem[]>("/api/services").then(setItems).catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      service_type: "internet",
      pricing_type: "fixed",
      unit_price: "100000",
      unit_label: "tháng",
    });
    setModalOpen(true);
  };

  const openEdit = (s: ServiceItem) => {
    setEditing(s);
    setForm({
      name: s.name,
      service_type: s.service_type,
      pricing_type: s.pricing_type,
      unit_price: String(s.unit_price),
      unit_label: s.unit_label,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/api/services/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify({ ...form, unit_price: Number(form.unit_price) }),
        });
      } else {
        await apiFetch("/api/services", {
          method: "POST",
          body: JSON.stringify({ ...form, unit_price: Number(form.unit_price) }),
        });
      }
      setModalOpen(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: ServiceItem) => {
    if (!confirm(`Xóa dịch vụ "${s.name}"?`)) return;
    await apiFetch(`/api/services/${s.id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Biểu phí dịch vụ
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Quản lý đơn giá điện, nước, Internet, giữ xe và vệ sinh áp dụng khi lập hóa đơn.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="h-10 px-4 btn-primary text-[13px] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm dịch vụ</span>
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((s) => (
          <div key={s.id} className="surface-card p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)]">
                {SERVICE_TYPE_LABEL[s.service_type] || s.service_type}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => openEdit(s)}
                  title="Sửa đơn giá"
                  className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(s)}
                  title="Xóa dịch vụ"
                  className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">{s.name}</h3>
              <p className="text-[11.5px] text-[var(--ink-muted)] mt-0.5">
                {PRICING_TYPE_LABEL[s.pricing_type] || s.pricing_type}
              </p>
              <p className="text-[22px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums mt-2">
                {formatVND(s.unit_price)}
                <span className="text-[12px] font-normal text-[var(--ink-muted)] ml-1">
                  / {s.unit_label}
                </span>
              </p>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "var(--scrim)" }}
        >
          <form
            onSubmit={handleSave}
            className="surface-card w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                {editing ? "Chỉnh sửa biểu phí" : "Thêm dịch vụ mới"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                  Tên dịch vụ
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ví dụ: Wifi cáp quang tốc độ cao"
                  className="w-full h-10 px-3 text-[13px] input-field"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Nhóm dịch vụ
                  </label>
                  <select
                    value={form.service_type}
                    onChange={(e) => setForm({ ...form, service_type: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field"
                  >
                    {Object.entries(SERVICE_TYPE_LABEL).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Cách tính
                  </label>
                  <select
                    value={form.pricing_type}
                    onChange={(e) => setForm({ ...form, pricing_type: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field"
                  >
                    {Object.entries(PRICING_TYPE_LABEL).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Đơn giá (đ)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.unit_price}
                    onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Đơn vị tính
                  </label>
                  <input
                    required
                    value={form.unit_label}
                    onChange={(e) => setForm({ ...form, unit_label: e.target.value })}
                    placeholder="tháng / kWh / m³ / xe"
                    className="w-full h-10 px-3 text-[13px] input-field"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 px-4 btn-secondary text-[13px]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-5 btn-primary text-[13px] disabled:opacity-50"
              >
                {saving ? "Đang lưu..." : editing ? "Cập nhật" : "Thêm dịch vụ"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
