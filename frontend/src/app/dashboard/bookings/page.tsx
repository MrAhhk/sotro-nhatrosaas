"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";

interface BookingItem {
  id: string;
  room_code?: string;
  property_name?: string;
  visitor_name: string;
  visitor_phone: string;
  preferred_time: string;
  message?: string;
  status: string;
}

export default function BookingsPage() {
  const [items, setItems] = useState<BookingItem[]>([]);
  const load = () => apiFetch<BookingItem[]>("/api/bookings").then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);

  const setStatus = async (id: string, status: string) => {
    await apiFetch(`/api/bookings/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Lịch hẹn xem phòng trực tuyến</h1>
        <p className="text-sm text-slate-500">Khách đặt lịch từ trang /listings sẽ báo real-time về đây.</p>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left">Phòng</th>
              <th className="px-4 py-3 text-left">Khách hẹn</th>
              <th className="px-4 py-3 text-left">Thời gian</th>
              <th className="px-4 py-3 text-left">Lời nhắn</th>
              <th className="px-4 py-3 text-left">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-3 font-bold">Phòng {b.room_code}</td>
                <td className="px-4 py-3">
                  <p className="font-semibold">{b.visitor_name}</p>
                  <p className="text-xs text-slate-500">{b.visitor_phone}</p>
                </td>
                <td className="px-4 py-3 text-xs">{formatDate(b.preferred_time)}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{b.message || "—"}</td>
                <td className="px-4 py-3">
                  <select value={b.status} onChange={(e) => setStatus(b.id, e.target.value)} className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white">
                    <option value="pending">Chờ duyệt</option>
                    <option value="confirmed">Đã xác nhận</option>
                    <option value="completed">Hoàn tất</option>
                    <option value="cancelled">Đã hủy</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
