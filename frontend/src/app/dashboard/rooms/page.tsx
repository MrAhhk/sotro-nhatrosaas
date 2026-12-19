"use client";

import React, { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";

interface RoomRow {
  id: string;
  room_code: string;
  area_sqm: number;
  base_price: number;
  max_occupants: number;
  status: string;
  is_listed_public: boolean;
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
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");

  const load = () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    apiFetch<RoomRow[]>(`/api/rooms?${params.toString()}`).then(setRooms).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [status]);

  const togglePublic = async (r: RoomRow) => {
    const updated = await apiFetch<RoomRow>(`/api/rooms/${r.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_listed_public: !r.is_listed_public }),
    });
    setRooms((prev) => prev.map((x) => (x.id === r.id ? updated : x)));
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Danh sách phòng trọ
        </h1>
        <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
          Quản lý giá thuê, diện tích, tình trạng phòng và bật tắt hiển thị trên trang tìm phòng.
        </p>
      </div>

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
        <button onClick={load} className="h-9 px-4 btn-primary text-[13px]">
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
