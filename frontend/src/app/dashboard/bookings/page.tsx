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
  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id: string, status: string) => {
    await apiFetch(`/api/bookings/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    load();
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Lịch hẹn xem phòng
        </h1>
        <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
          Danh sách khách đăng ký xem phòng trực tiếp từ trang tin phòng trống.
        </p>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              <tr className="h-[40px] border-b border-[var(--border-hairline)]">
                <th className="px-4 text-left font-semibold">Phòng</th>
                <th className="px-4 text-left font-semibold">Khách hẹn</th>
                <th className="px-4 text-left font-semibold">Thời gian dự kiến</th>
                <th className="px-4 text-left font-semibold">Lời nhắn</th>
                <th className="px-4 text-left font-semibold">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {items.map((b) => (
                <tr key={b.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                  <td className="px-4 py-3 font-semibold text-[var(--ink-primary)]">
                    Phòng {b.room_code}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[var(--ink-primary)]">{b.visitor_name}</p>
                    <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                      {b.visitor_phone}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-[12px] tabular-nums text-[var(--ink-secondary)]">
                    {formatDate(b.preferred_time)}
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-[var(--ink-secondary)]">
                    {b.message || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={b.status}
                      onChange={(e) => setStatus(b.id, e.target.value)}
                      className="h-8 px-2.5 text-[12px] input-field"
                    >
                      <option value="pending">Chờ xác nhận</option>
                      <option value="confirmed">Đã xác nhận</option>
                      <option value="completed">Đã xem xong</option>
                      <option value="cancelled">Đã hủy</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
