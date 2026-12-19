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

export default function ServicesPage() {
  const [items, setItems] = useState<ServiceItem[]>([]);
  useEffect(() => {
    apiFetch<ServiceItem[]>("/api/services").then(setItems).catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Biểu phí Dịch vụ</h1>
        <p className="text-sm text-slate-500">Điện, nước, Internet, giữ xe và vệ sinh.</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((s) => (
          <div key={s.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <p className="text-xs font-semibold uppercase text-indigo-600">{s.service_type}</p>
            <h3 className="font-bold text-slate-900 mt-1">{s.name}</h3>
            <p className="text-xl font-extrabold text-slate-900 mt-2">
              {formatVND(s.unit_price)}{" "}
              <span className="text-xs font-normal text-slate-500">/ {s.unit_label}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
