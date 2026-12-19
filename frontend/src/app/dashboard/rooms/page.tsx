"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatVND, ROOM_STATUS_META } from "@/lib/format";

interface RoomRow {
  id: string;
  room_code: string;
  area_sqm: number;
  base_price: number;
  max_occupants: number;
  status: string;
  is_listed_public: boolean;
}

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

  useEffect(() => { load(); }, [status]);

  const togglePublic = async (r: RoomRow) => {
    const updated = await apiFetch<RoomRow>(`/api/rooms/${r.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_listed_public: !r.is_listed_public }),
    });
    setRooms((prev) => prev.map((x) => (x.id === r.id ? updated : x)));
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Danh sách Phòng trọ</h1>
        <p className="text-sm text-slate-500">Quản lý giá, diện tích, trạng thái và đăng tin công khai.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã phòng..." className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white">
          <option value="">Tất cả trạng thái</option>
          {Object.entries(ROOM_STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <button onClick={load} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Lọc</button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left">Mã phòng</th>
              <th className="px-4 py-3 text-right">Diện tích</th>
              <th className="px-4 py-3 text-right">Giá cơ bản</th>
              <th className="px-4 py-3 text-center">Tối đa</th>
              <th className="px-4 py-3 text-left">Trạng thái</th>
              <th className="px-4 py-3 text-center">Đăng tin công khai</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rooms.map((r) => {
              const meta = ROOM_STATUS_META[r.status] || ROOM_STATUS_META.available;
              return (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold">Phòng {r.room_code}</td>
                  <td className="px-4 py-3 text-right">{r.area_sqm} m²</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatVND(r.base_price)}</td>
                  <td className="px-4 py-3 text-center">{r.max_occupants}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${meta.badge}`}>{meta.label}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => togglePublic(r)} className={`text-xs px-3 py-1 rounded-full font-semibold ${r.is_listed_public ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>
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
  );
}
