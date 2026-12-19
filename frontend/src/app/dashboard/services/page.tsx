"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";

interface ServiceItem {
  id: string;
  name: string;
  service_type: string;
  pricing_type: string;
  unit_price: number;
  unit_label: string;
}

const SERVICE_TYPE_LABEL: Record<string, string> = {
  electric: "Điện sinh hoạt",
  water: "Nước sinh hoạt",
  internet: "Internet & Wifi",
  parking: "Giữ xe",
  cleaning: "Vệ sinh & Rác",
  other: "Dịch vụ khác",
};

export default function ServicesPage() {
  const [items, setItems] = useState<ServiceItem[]>([]);
  useEffect(() => {
    apiFetch<ServiceItem[]>("/api/services").then(setItems).catch(() => {});
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Biểu phí dịch vụ
        </h1>
        <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
          Đơn giá điện, nước, Internet, giữ xe và vệ sinh áp dụng khi lập hóa đơn hàng tháng.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((s) => (
          <div key={s.id} className="surface-card p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)]">
                {SERVICE_TYPE_LABEL[s.service_type] || s.service_type}
              </span>
              <span className="text-[11.5px] text-[var(--ink-muted)]">{s.unit_label}</span>
            </div>
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">{s.name}</h3>
              <p className="text-[22px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums mt-1.5">
                {formatVND(s.unit_price)}
                <span className="text-[12px] font-normal text-[var(--ink-muted)] ml-1">
                  / {s.unit_label}
                </span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
