"use client";

import React, { useEffect, useState } from "react";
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
  useEffect(() => {
    load();
  }, []);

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
      body: JSON.stringify({
        deposit_status: "refunded",
        settlement_note: "Đã thanh lý và hoàn cọc",
      }),
    });
    load();
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Hợp đồng & Tiền cọc
        </h1>
        <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
          Theo dõi thời hạn thuê, gia hạn hợp đồng sắp hết hạn và đối soát tiền cọc.
        </p>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              <tr className="h-[40px] border-b border-[var(--border-hairline)]">
                <th className="px-4 text-left font-semibold">Mã hợp đồng</th>
                <th className="px-4 text-left font-semibold">Phòng & Khách thuê</th>
                <th className="px-4 text-left font-semibold">Thời hạn</th>
                <th className="px-4 text-right font-semibold">Giá thuê</th>
                <th className="px-4 text-right font-semibold">Tiền cọc</th>
                <th className="px-4 text-left font-semibold">Trạng thái</th>
                <th className="px-4 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {contracts.map((c) => (
                <tr
                  key={c.id}
                  className={
                    c.status === "expiring_soon"
                      ? "bg-amber-500/[0.06] hover:bg-amber-500/[0.1] transition-colors"
                      : "hover:bg-[var(--bg-subtle)] transition-colors"
                  }
                >
                  <td className="px-4 py-3 font-mono text-[12px] font-semibold text-[var(--ink-primary)]">
                    {c.contract_code}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[var(--ink-primary)]">Phòng {c.room_code}</p>
                    <p className="text-[12px] text-[var(--ink-secondary)]">{c.tenant_name}</p>
                  </td>
                  <td className="px-4 py-3 text-[12px] tabular-nums text-[var(--ink-secondary)]">
                    {formatDate(c.start_date)} → {formatDate(c.end_date)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--ink-primary)]">
                    {formatVND(c.monthly_rent)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[var(--ink-secondary)]">
                    {formatVND(c.deposit_amount)}
                  </td>
                  <td className="px-4 py-3">
                    {c.status === "expiring_soon" ? (
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F5A446]" />
                        Sắp hết hạn
                      </span>
                    ) : c.status === "active" ? (
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#7BC539]" />
                        Đang hiệu lực
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-muted)]">
                        Đã thanh lý
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                    {c.status !== "terminated" && (
                      <>
                        <button
                          onClick={() => renew(c.id)}
                          className="h-7 px-2.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[var(--ink-primary)] text-[12px] font-medium transition-colors"
                        >
                          Gia hạn
                        </button>
                        <button
                          onClick={() => terminate(c.id)}
                          className="h-7 px-2.5 rounded-lg bg-rose-500/12 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[12px] font-medium transition-colors"
                        >
                          Thanh lý
                        </button>
                      </>
                    )}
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
