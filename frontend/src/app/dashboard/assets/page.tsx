"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";

interface RoomOption {
  id: string;
  room_code: string;
}

interface AssetItem {
  id: string;
  room_id?: string | null;
  room_code?: string;
  name: string;
  category: string;
  serial_number?: string;
  purchase_price: number;
  condition: string;
  handover_status: string;
}

export default function AssetsPage() {
  const [items, setItems] = useState<AssetItem[]>([]);
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category: "Điện lạnh",
    room_id: "",
    serial_number: "",
    purchase_price: "5000000",
    condition: "good",
    handover_status: "in_room",
  });

  const load = () => {
    apiFetch<AssetItem[]>("/api/assets").then(setItems).catch(() => {});
    apiFetch<RoomOption[]>("/api/rooms").then(setRooms).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/assets", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          room_id: form.room_id || null,
          purchase_price: Number(form.purchase_price || 0),
        }),
      });
      setModalOpen(false);
      setForm({
        name: "",
        category: "Điện lạnh",
        room_id: "",
        serial_number: "",
        purchase_price: "5000000",
        condition: "good",
        handover_status: "in_room",
      });
      load();
    } finally {
      setSaving(false);
    }
  };

  const quickPatch = async (id: string, patch: Partial<AssetItem>) => {
    await apiFetch(`/api/assets/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    load();
  };

  const handleDelete = async (a: AssetItem) => {
    if (!confirm(`Xóa thiết bị "${a.name}" khỏi danh sách tài sản?`)) return;
    await apiFetch(`/api/assets/${a.id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Tài sản & Nội thất bàn giao
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Theo dõi thiết bị điện lạnh, nội thất, số serial và cập nhật tình trạng bàn giao từng
            phòng.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="h-10 px-4 btn-primary text-[13px] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm tài sản</span>
        </button>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              <tr className="h-[40px] border-b border-[var(--border-hairline)]">
                <th className="px-4 text-left font-semibold">Thiết bị</th>
                <th className="px-4 text-left font-semibold">Phòng</th>
                <th className="px-4 text-left font-semibold">Danh mục</th>
                <th className="px-4 text-left font-semibold">Số serial</th>
                <th className="px-4 text-right font-semibold">Giá trị mua</th>
                <th className="px-4 text-left font-semibold">Tình trạng</th>
                <th className="px-4 text-left font-semibold">Bàn giao</th>
                <th className="px-4 text-right font-semibold">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {items.map((a) => (
                <tr key={a.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                  <td className="px-4 py-3 font-semibold text-[var(--ink-primary)]">{a.name}</td>
                  <td className="px-4 py-3 text-[var(--ink-primary)]">
                    {a.room_code ? `Phòng ${a.room_code}` : "Kho chung"}
                  </td>
                  <td className="px-4 py-3 text-[var(--ink-secondary)]">{a.category}</td>
                  <td className="px-4 py-3 font-mono text-[12px] text-[var(--ink-muted)]">
                    {a.serial_number || "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--ink-primary)]">
                    {formatVND(a.purchase_price)}
                  </td>
                  <td className="px-4 py-2.5">
                    <select
                      value={a.condition}
                      onChange={(e) => quickPatch(a.id, { condition: e.target.value })}
                      className="h-8 px-2 text-[12px] input-field"
                    >
                      <option value="new">Mới</option>
                      <option value="good">Tốt</option>
                      <option value="fair">Bình thường</option>
                      <option value="damaged">Cần sửa</option>
                    </select>
                  </td>
                  <td className="px-4 py-2.5">
                    <select
                      value={a.handover_status}
                      onChange={(e) => quickPatch(a.id, { handover_status: e.target.value })}
                      className="h-8 px-2 text-[12px] input-field"
                    >
                      <option value="in_room">Đang ở phòng</option>
                      <option value="in_storage">Trong kho</option>
                      <option value="repairing">Đang bảo hành</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(a)}
                      title="Xóa tài sản"
                      className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "var(--scrim)" }}
        >
          <form
            onSubmit={handleCreate}
            className="surface-card w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                Thêm tài sản / thiết bị bàn giao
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
              <input
                required
                placeholder="Tên thiết bị (vd: Máy lạnh Daikin 1HP)"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-10 px-3 text-[13px] input-field"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Danh mục (Điện lạnh, Nội thất...)"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="h-10 px-3 text-[13px] input-field"
                />
                <select
                  value={form.room_id}
                  onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                  className="h-10 px-3 text-[13px] input-field"
                >
                  <option value="">Kho chung</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      Phòng {r.room_code}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Số serial (tùy chọn)"
                  value={form.serial_number}
                  onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
                  className="h-10 px-3 text-[13px] input-field font-mono"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Giá mua (đ)"
                  value={form.purchase_price}
                  onChange={(e) => setForm({ ...form, purchase_price: e.target.value })}
                  className="h-10 px-3 text-[13px] input-field tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.condition}
                  onChange={(e) => setForm({ ...form, condition: e.target.value })}
                  className="h-10 px-3 text-[13px] input-field"
                >
                  <option value="new">Tình trạng: Mới</option>
                  <option value="good">Tình trạng: Tốt</option>
                  <option value="fair">Tình trạng: Bình thường</option>
                  <option value="damaged">Tình trạng: Cần sửa</option>
                </select>
                <select
                  value={form.handover_status}
                  onChange={(e) => setForm({ ...form, handover_status: e.target.value })}
                  className="h-10 px-3 text-[13px] input-field"
                >
                  <option value="in_room">Đang ở phòng</option>
                  <option value="in_storage">Trong kho</option>
                  <option value="repairing">Đang bảo hành</option>
                </select>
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
                {saving ? "Đang lưu..." : "Lưu tài sản"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
