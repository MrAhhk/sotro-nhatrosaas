"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatVND, PRIORITY_META } from "@/lib/format";

interface MaintenanceItem {
  id: string;
  room_code?: string;
  tenant_name?: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  estimated_cost: number;
  actual_cost: number;
}

export default function MaintenancePage() {
  const [items, setItems] = useState<MaintenanceItem[]>([]);
  const load = () => apiFetch<MaintenanceItem[]>("/api/maintenance").then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);

  const updateStatus = async (id: string, status: string) => {
    await apiFetch(`/api/maintenance/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Sự cố & Sửa chữa</h1>
        <p className="text-sm text-slate-500">Tiếp nhận yêu cầu từ người thuê và theo dõi tiến độ xử lý.</p>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {items.map((m) => {
          const p = PRIORITY_META[m.priority] || PRIORITY_META.medium;
          return (
            <div key={m.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-indigo-700 text-sm">Phòng {m.room_code}</span>
                <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${p.badge}`}>{p.label}</span>
              </div>
              <h3 className="font-bold text-slate-900">{m.title}</h3>
              <p className="text-xs text-slate-600">{m.description}</p>
              <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                <span className="text-xs text-slate-500">Dự kiến: {formatVND(m.estimated_cost)}</span>
                <select value={m.status} onChange={(e) => updateStatus(m.id, e.target.value)} className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white">
                  <option value="open">Mới tiếp nhận</option>
                  <option value="in_progress">Đang sửa</option>
                  <option value="resolved">Đã xử lý</option>
                  <option value="closed">Đóng</option>
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
