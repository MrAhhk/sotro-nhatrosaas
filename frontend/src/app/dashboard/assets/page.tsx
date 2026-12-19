"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";

interface AssetItem { id: string; room_code?: string; name: string; category: string; serial_number?: string; purchase_price: number; condition: string; handover_status: string; }

export default function AssetsPage() {
  const [items, setItems] = useState<AssetItem[]>([]);
  useEffect(() => { apiFetch<AssetItem[]>("/api/assets").then(setItems).catch(() => {}); }, []);
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-bold text-slate-900">Tài sản & Nội thất bàn giao</h1><p className="text-sm text-slate-500">Theo dõi thiết bị điện lạnh, nội thất và tình trạng bàn giao.</p></div>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3 text-left">Thiết bị</th><th className="px-4 py-3 text-left">Phòng</th><th className="px-4 py-3 text-left">Loại</th><th className="px-4 py-3 text-left">Serial</th><th className="px-4 py-3 text-right">Giá mua</th><th className="px-4 py-3 text-left">Tình trạng</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((a) => (
              <tr key={a.id}><td className="px-4 py-3 font-bold">{a.name}</td><td className="px-4 py-3">{a.room_code || "Kho"}</td><td className="px-4 py-3">{a.category}</td><td className="px-4 py-3 font-mono text-xs">{a.serial_number || "—"}</td><td className="px-4 py-3 text-right">{formatVND(a.purchase_price)}</td><td className="px-4 py-3"><span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 font-medium">{a.condition} / {a.handover_status}</span></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
