"use client";

import React, { useEffect, useState } from "react";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";

interface Property {
  id: string;
  name: string;
}

interface Floor {
  id: string;
  floor_number: number;
  name: string;
}

interface RoomRow {
  id: string;
  property_id: string;
  floor_id: string;
  room_code: string;
  area_sqm: number;
  base_price: number;
  max_occupants: number;
  status: string;
  is_listed_public: boolean;
  listing_title?: string | null;
  listing_description?: string | null;
}

const STATUS_MAP: Record<string, { label: string; dot: string; cls: string }> = {
  available: {
    label: "Phòng trống",
    dot: "bg-[#7BC539]",
    cls: "bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)]",
  },
  occupied: {
    label: "Đang thuê",
    dot: "bg-slate-400",
    cls: "bg-[var(--bg-subtle)] text-[var(--ink-secondary)]",
  },
  reserved: {
    label: "Đã giữ chỗ",
    dot: "bg-[#F5A446]",
    cls: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  },
  maintenance: {
    label: "Đang bảo trì",
    dot: "bg-rose-500",
    cls: "bg-rose-500/12 text-rose-700 dark:text-rose-300",
  },
};

export default function RoomsPage() {
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    property_id: "",
    floor_id: "",
    room_code: "",
    area_sqm: "26",
    base_price: "4200000",
    max_occupants: "2",
    status: "available",
    listing_title: "",
    listing_description: "",
  });

  const load = () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (status) params.set("status", status);
    apiFetch<RoomRow[]>(`/api/rooms?${params.toString()}`).then(setRooms).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [status]);

  useEffect(() => {
    apiFetch<Property[]>("/api/properties")
      .then((list) => {
        setProperties(list);
        if (list.length > 0) {
          setForm((f) => ({ ...f, property_id: f.property_id || list[0].id }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!form.property_id) return;
    apiFetch<Floor[]>(`/api/properties/${form.property_id}/floors`)
      .then((list) => {
        setFloors(list);
        if (list.length > 0 && !editingRoom) {
          setForm((f) => ({ ...f, floor_id: list[0].id }));
        }
      })
      .catch(() => {});
  }, [form.property_id, editingRoom]);

  const openCreate = () => {
    setEditingRoom(null);
    setErrMsg(null);
    setForm((f) => ({
      ...f,
      room_code: "",
      area_sqm: "26",
      base_price: "4200000",
      max_occupants: "2",
      status: "available",
      listing_title: "",
      listing_description: "",
    }));
    setModalOpen(true);
  };

  const openEdit = (r: RoomRow) => {
    setEditingRoom(r);
    setErrMsg(null);
    setForm({
      property_id: r.property_id,
      floor_id: r.floor_id,
      room_code: r.room_code,
      area_sqm: String(r.area_sqm),
      base_price: String(r.base_price),
      max_occupants: String(r.max_occupants),
      status: r.status,
      listing_title: r.listing_title || "",
      listing_description: r.listing_description || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrMsg(null);
    try {
      if (editingRoom) {
        const updated = await apiFetch<RoomRow>(`/api/rooms/${editingRoom.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            room_code: form.room_code.trim().toUpperCase(),
            area_sqm: Number(form.area_sqm),
            base_price: Number(form.base_price),
            max_occupants: Number(form.max_occupants),
            status: form.status,
            listing_title: form.listing_title.trim() || null,
            listing_description: form.listing_description.trim() || null,
          }),
        });
        setRooms((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      } else {
        await apiFetch("/api/rooms", {
          method: "POST",
          body: JSON.stringify({
            property_id: form.property_id,
            floor_id: form.floor_id,
            room_code: form.room_code.trim().toUpperCase(),
            area_sqm: Number(form.area_sqm),
            base_price: Number(form.base_price),
            max_occupants: Number(form.max_occupants),
            status: form.status,
            is_listed_public: form.status === "available",
            listing_title: form.listing_title.trim() || null,
            listing_description: form.listing_description.trim() || null,
            amenities_json: ["Máy lạnh", "WC riêng", "Wifi"],
          }),
        });
        load();
      }
      setModalOpen(false);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Không thể lưu thông tin phòng.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r: RoomRow) => {
    if (!confirm(`Xóa phòng ${r.room_code}?`)) return;
    setErrMsg(null);
    try {
      await apiFetch(`/api/rooms/${r.id}`, { method: "DELETE" });
      setRooms((prev) => prev.filter((x) => x.id !== r.id));
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Không thể xóa phòng.");
    }
  };

  const togglePublic = async (r: RoomRow) => {
    const updated = await apiFetch<RoomRow>(`/api/rooms/${r.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_listed_public: !r.is_listed_public }),
    });
    setRooms((prev) => prev.map((x) => (x.id === r.id ? updated : x)));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Danh sách phòng trọ
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Thêm, sửa, xóa phòng, cập nhật trạng thái và bật tắt hiển thị trên trang tìm phòng.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="h-10 px-4 btn-primary text-[13px] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm phòng mới</span>
        </button>
      </div>

      {errMsg && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-[13px]">
          {errMsg}
        </div>
      )}

      <div className="surface-card px-4 py-3 flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2 h-9 px-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex-1 max-w-xs">
          <Search className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            placeholder="Tìm mã phòng..."
            className="flex-1 bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-9 px-3 text-[13px] input-field"
        >
          <option value="">Tất cả trạng thái</option>
          {Object.entries(STATUS_MAP).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <button onClick={load} className="h-9 px-4 btn-secondary text-[13px]">
          Lọc danh sách
        </button>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              <tr className="h-[40px] border-b border-[var(--border-hairline)]">
                <th className="px-4 text-left font-semibold">Mã phòng</th>
                <th className="px-4 text-right font-semibold">Diện tích</th>
                <th className="px-4 text-right font-semibold">Giá cơ bản</th>
                <th className="px-4 text-center font-semibold">Sức chứa</th>
                <th className="px-4 text-left font-semibold">Trạng thái</th>
                <th className="px-4 text-center font-semibold">Tin phòng trống</th>
                <th className="px-4 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {rooms.map((r) => {
                const st = STATUS_MAP[r.status] ?? STATUS_MAP.available;
                return (
                  <tr key={r.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                    <td className="px-4 py-3 font-semibold text-[var(--ink-primary)]">
                      Phòng {r.room_code}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[var(--ink-secondary)]">
                      {r.area_sqm} m²
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--ink-primary)]">
                      {formatVND(r.base_price)}
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums text-[var(--ink-secondary)]">
                      {r.max_occupants} người
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-0.5 rounded-full ${st.cls}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => togglePublic(r)}
                        className={`text-[12px] px-3 py-1 rounded-full font-medium transition-colors ${
                          r.is_listed_public
                            ? "bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)]"
                            : "bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                        }`}
                      >
                        {r.is_listed_public ? "Đang đăng" : "Đang ẩn"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={() => openEdit(r)}
                        title="Sửa phòng"
                        className="p-1.5 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(r)}
                        title="Xóa phòng"
                        className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Room Modal */}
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
                {editingRoom ? `Chỉnh sửa phòng ${editingRoom.room_code}` : "Thêm phòng trọ mới"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!editingRoom && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Khu trọ
                  </label>
                  <select
                    required
                    value={form.property_id}
                    onChange={(e) => setForm({ ...form, property_id: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field"
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Tầng
                  </label>
                  <select
                    required
                    value={form.floor_id}
                    onChange={(e) => setForm({ ...form, floor_id: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field"
                  >
                    {floors.map((fl) => (
                      <option key={fl.id} value={fl.id}>
                        {fl.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                  Mã phòng
                </label>
                <input
                  required
                  value={form.room_code}
                  onChange={(e) => setForm({ ...form, room_code: e.target.value })}
                  placeholder="Ví dụ: A304"
                  className="w-full h-10 px-3 text-[13px] input-field"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                  Trạng thái
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full h-10 px-3 text-[13px] input-field"
                >
                  {Object.entries(STATUS_MAP).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                  Giá thuê (đ)
                </label>
                <input
                  type="number"
                  required
                  min={100000}
                  value={form.base_price}
                  onChange={(e) => setForm({ ...form, base_price: e.target.value })}
                  className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                  Diện tích (m²)
                </label>
                <input
                  type="number"
                  required
                  min={5}
                  value={form.area_sqm}
                  onChange={(e) => setForm({ ...form, area_sqm: e.target.value })}
                  className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                  Tối đa (người)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={10}
                  value={form.max_occupants}
                  onChange={(e) => setForm({ ...form, max_occupants: e.target.value })}
                  className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                Tiêu đề tin đăng (tùy chọn)
              </label>
              <input
                value={form.listing_title}
                onChange={(e) => setForm({ ...form, listing_title: e.target.value })}
                placeholder="Phòng ban công thoáng, máy lạnh Inverter"
                className="w-full h-10 px-3 text-[13px] input-field"
              />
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
                {saving ? "Đang lưu..." : editingRoom ? "Cập nhật phòng" : "Tạo phòng"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
