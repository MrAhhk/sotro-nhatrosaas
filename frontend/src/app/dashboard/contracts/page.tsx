"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate, formatVND } from "@/lib/format";

interface ContractRow {
  id: string;
  contract_code: string;
  room_code?: string;
  tenant_name?: string;
  property_name?: string;
  start_date: string;
  end_date: string;
  monthly_rent: number;
  deposit_amount: number;
  deposit_status: string;
  status: string;
}

export default function ContractsPage() {
  const [contracts, setContracts] = useState<ContractRow[]>([]);

  const load = () => apiFetch<ContractRow[]>("/api/contracts").then(setContracts).catch(() => {});
  useEffect(() => { load(); }, []);

  const renew = async (id: string) => {
    const nextDate = prompt("Nhập ngày hết hạn mới (YYYY-MM-DD):", "2027-12-31");
    if (!nextDate) return;
    await apiFetch(`/api/contracts/${id}/renew`, {
      method: "POST",
      body: JSON.stringify({ new_end_date: nextDate }),
    });
    load();
  };

  const terminate = async (id: string) => {
    if (!confirm("Thanh lý hợp đồng và hoàn trả tiền cọc?")) return;
    await apiFetch(`/api/contracts/${id}/terminate`, {
      method: "POST",
      body: JSON.stringify({ deposit_status: "refunded", settlement_note: "Đã thanh lý & hoàn cọc" }),
    });
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hợp đồng & Tiền cọc</h1>
        <p className="text-sm text-slate-500">Theo dõi hạn hợp đồng, cảnh báo sắp hết hạn, gia hạn & thanh lý.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left">Mã HĐ</th>
              <th className="px-4 py-3 text-left">Phòng / Khách</th>
              <th className="px-4 py-3 text-left">Thời hạn</th>
              <th className="px-4 py-3 text-right">Giá thuê</th>
              <th className="px-4 py-3 text-right">Tiền cọc</th>
              <th className="px-4 py-3 text-left">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {contracts.map((c) => (
              <tr key={c.id} className={c.status === "expiring_soon" ? "bg-amber-50/60" : "hover:bg-slate-50"}>
                <td className="px-4 py-3 font-mono text-xs font-bold">{c.contract_code}</td>
                <td className="px-4 py-3">
                  <p className="font-bold">Phòng {c.room_code}</p>
                  <p className="text-xs text-slate-500">{c.tenant_name}</p>
                </td>
                <td className="px-4 py-3 text-xs">{formatDate(c.start_date)} → {formatDate(c.end_date)}</td>
                <td className="px-4 py-3 text-right font-semibold">{formatVND(c.monthly_rent)}</td>
                <td className="px-4 py-3 text-right">{formatVND(c.deposit_amount)}</td>
                <td className="px-4 py-3">
                  {c.status === "expiring_soon" ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                      <AlertTriangle className="w-3 h-3" /> Sắp hết hạn
                    </span>
                  ) : c.status === "active" ? (
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">Đang hiệu lực</span>
                  ) : (
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-200 text-slate-700">{c.status}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right space-x-1.5">
                  {c.status !== "terminated" && (
                    <>
                      <button onClick={() => renew(c.id)} className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100">Gia hạn</button>
                      <button onClick={() => terminate(c.id)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100">Thanh lý</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
