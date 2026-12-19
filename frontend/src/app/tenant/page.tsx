"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Download, FileText, LogOut, Wrench } from "lucide-react";
import { apiFetch, downloadFile } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatDate, formatVND, INVOICE_STATUS_META } from "@/lib/format";

interface ContractRow {
  id: string;
  contract_code: string;
  room_id: string;
  room_code?: string;
  property_name?: string;
  end_date: string;
  monthly_rent: number;
  deposit_amount: number;
}

interface InvoiceRow {
  id: string;
  invoice_code: string;
  billing_month: string;
  total_amount: number;
  debt_amount: number;
  status: string;
  due_date: string;
}

export default function TenantPortalPage() {
  const { user, logout } = useAuth();
  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<ContractRow[]>("/api/contracts").then(setContracts).catch(() => {});
    apiFetch<InvoiceRow[]>("/api/invoices").then(setInvoices).catch(() => {});
  }, []);

  const submitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    const roomId = contracts[0]?.room_id;
    if (!roomId) return;
    await apiFetch("/api/maintenance", {
      method: "POST",
      body: JSON.stringify({ room_id: roomId, title, description: desc, priority: "medium" }),
    });
    setTitle("");
    setDesc("");
    setMsg("Đã gửi yêu cầu sửa chữa tới chủ trọ!");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="font-bold text-indigo-600 text-lg">NhaTroSaaS</Link>
          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">Cổng Người Thuê</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-600">{user?.full_name || "Khách thuê"}</span>
          <button onClick={logout} className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline">
            <LogOut className="w-3.5 h-3.5" /> Đăng xuất
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        {contracts[0] ? (
          <div className="bg-gradient-to-r from-indigo-600 to-sky-600 text-white p-6 rounded-3xl shadow-lg">
            <p className="text-xs uppercase tracking-wider text-indigo-100">Phòng đang thuê</p>
            <h1 className="text-3xl font-extrabold mt-1">Phòng {contracts[0].room_code}</h1>
            <p className="text-sm text-indigo-100 mt-1">{contracts[0].property_name} • HĐ {contracts[0].contract_code}</p>
            <div className="mt-4 flex flex-wrap gap-6 text-sm">
              <span>Giá thuê: <strong>{formatVND(contracts[0].monthly_rent)}/tháng</strong></span>
              <span>Tiền cọc: <strong>{formatVND(contracts[0].deposit_amount)}</strong></span>
              <span>Hết hạn: <strong>{formatDate(contracts[0].end_date)}</strong></span>
            </div>
          </div>
        ) : (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 text-sm text-slate-500">
            Đăng nhập bằng tài khoản người thuê (<code>nguoithue1@nhatrosaas.vn</code>) để xem hợp đồng & hóa đơn của bạn.
          </div>
        )}

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2"><FileText className="w-5 h-5 text-indigo-600" /> Hóa đơn của tôi</h2>
          <div className="space-y-2.5">
            {invoices.map((inv) => {
              const meta = INVOICE_STATUS_META[inv.status] || INVOICE_STATUS_META.unpaid;
              return (
                <div key={inv.id} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm">{inv.invoice_code} ({inv.billing_month})</p>
                    <p className="text-xs text-slate-500">Hạn đóng: {formatDate(inv.due_date)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900">{formatVND(inv.total_amount)}</span>
                    <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${meta.badge}`}>{meta.label}</span>
                    <button onClick={() => downloadFile(`/api/invoices/${inv.id}/pdf`, `${inv.invoice_code}.pdf`).catch(() => {})} className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50" aria-label="Tải PDF">
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <form onSubmit={submitIssue} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <h2 className="font-bold text-lg flex items-center gap-2"><Wrench className="w-5 h-5 text-rose-600" /> Báo sự cố / Yêu cầu sửa chữa</h2>
          {msg && <p className="text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-lg">{msg}</p>}
          <input required placeholder="Tiêu đề sự cố (vd: Máy lạnh không mát)" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <textarea required rows={2} placeholder="Mô tả chi tiết..." value={desc} onChange={(e) => setDesc(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200" />
          <button type="submit" disabled={!contracts[0]} className="px-5 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-50">Gửi yêu cầu</button>
        </form>
      </main>
    </div>
  );
}
