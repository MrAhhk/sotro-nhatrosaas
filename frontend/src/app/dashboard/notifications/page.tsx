"use client";

import React, { useEffect, useState } from "react";
import { Bell, Send } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";

interface NotifItem { id: string; category: string; title: string; body: string; is_read: boolean; created_at: string; }

export default function NotificationsPage() {
  const [items, setItems] = useState<NotifItem[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const load = () => apiFetch<NotifItem[]>("/api/notifications").then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);
  const broadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/notifications", { method: "POST", body: JSON.stringify({ category: "rule", title, body }) });
    setTitle(""); setBody(""); load();
  };
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-bold text-slate-900">Trung tâm Thông báo (Real-time)</h1><p className="text-sm text-slate-500">Gửi thông báo tiền phòng, lịch bảo trì & nội quy tới toàn bộ người thuê.</p></div>
      <form onSubmit={broadcast} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
        <p className="font-bold text-sm">Phát thông báo mới</p>
        <input required placeholder="Tiêu đề thông báo" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200" />
        <textarea required rows={2} placeholder="Nội dung thông báo..." value={body} onChange={(e) => setBody(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200" />
        <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"><Send className="w-4 h-4" /> Phát thông báo ngay</button>
      </form>
      <div className="space-y-2.5">
        {items.map((n) => (
          <div key={n.id} className={`p-4 rounded-2xl border flex items-start gap-3 ${n.is_read ? "bg-white border-slate-200" : "bg-indigo-50/50 border-indigo-200"}`}>
            <Bell className="w-4.5 h-4.5 text-indigo-600 shrink-0 mt-0.5" />
            <div className="flex-1"><div className="flex items-center justify-between"><p className="font-bold text-sm text-slate-900">{n.title}</p><span className="text-[11px] text-slate-400">{formatDate(n.created_at)}</span></div><p className="text-xs text-slate-600 mt-0.5">{n.body}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}
