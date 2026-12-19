"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";

interface AssetItem {
  id: string;
  room_code?: string;
  name: string;
  category: string;
  serial_number?: string;
  purchase_price: number;
  condition: string;
  handover_status: string;
}

const CONDITION_LABEL: Record<string, string> = {
  new: "Mới",
  good: "Tốt",
  fair: "Bình thường",
  damaged: "Cần sửa",
};

const HANDOVER_LABEL: Record<string, string> = {
  in_room: "Đang bàn giao",
  handed_over: "Đang bàn giao",
  in_storage: "Trong kho",
  returned: "Đã thu hồi",
};

export default function AssetsPage() {
  const [items, setItems] = useState<AssetItem[]>([]);
  useEffect(() => {
    apiFetch<AssetItem[]>("/api/assets").then(setItems).catch(() => {});
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Tài sản & Nội thất bàn giao
        </h1>
        <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
          Theo dõi thiết bị điện lạnh, nội thất, số serial và trạng thái bàn giao từng phòng.
        </p>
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
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)] font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#7BC539]" />
                      {CONDITION_LABEL[a.condition] || a.condition} ·{" "}
                      {HANDOVER_LABEL[a.handover_status] || a.handover_status}
                    </span>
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
