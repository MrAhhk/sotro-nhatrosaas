"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";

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

const PRIORITY_STYLE: Record<string, { label: string; dot: string; cls: string }> = {
  urgent: {
    label: "Khẩn cấp",
    dot: "bg-rose-500",
    cls: "bg-rose-500/12 text-rose-700 dark:text-rose-300",
  },
  high: {
    label: "Ưu tiên cao",
    dot: "bg-[#F5A446]",
    cls: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  },
  medium: {
    label: "Trung bình",
    dot: "bg-blue-500",
    cls: "bg-blue-500/12 text-blue-700 dark:text-blue-300",
  },
  low: {
    label: "Thấp",
    dot: "bg-slate-400",
    cls: "bg-[var(--bg-subtle)] text-[var(--ink-secondary)]",
  },
};

export default function MaintenancePage() {
  const [items, setItems] = useState<MaintenanceItem[]>([]);
  const load = () => apiFetch<MaintenanceItem[]>("/api/maintenance").then(setItems).catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    await apiFetch(`/api/maintenance/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    load();
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Sự cố & Sửa chữa
        </h1>
        <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
          Tiếp nhận yêu cầu từ khách thuê, ước tính chi phí và cập nhật tiến độ khắc phục.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {items.map((m) => {
          const p = PRIORITY_STYLE[m.priority] ?? PRIORITY_STYLE.medium;
          return (
            <article key={m.id} className="surface-card p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[var(--accent-lime-ink)]">
                    Phòng {m.room_code}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-0.5 rounded-full ${p.cls}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${p.dot}`} />
                    {p.label}
                  </span>
                </div>
                <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">{m.title}</h3>
                <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  {m.description}
                </p>
              </div>

              <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
                <span className="text-[12.5px] text-[var(--ink-secondary)] tabular-nums">
                  Chi phí dự kiến:{" "}
                  <strong className="text-[var(--ink-primary)]">
                    {formatVND(m.estimated_cost)}
                  </strong>
                </span>
                <select
                  value={m.status}
                  onChange={(e) => updateStatus(m.id, e.target.value)}
                  className="h-8 px-2.5 text-[12px] input-field"
                >
                  <option value="open">Mới tiếp nhận</option>
                  <option value="in_progress">Đang sửa</option>
                  <option value="resolved">Đã xử lý</option>
                  <option value="closed">Đóng</option>
                </select>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
