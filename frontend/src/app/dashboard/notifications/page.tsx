"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bell, CheckCircle2, Send } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";

interface NotifItem {
  id: string;
  category: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

const CATEGORY_META: Record<string, { label: string; dot: string; href: string; action: string }> = {
  anomaly: {
    label: "Điện nước tăng cao",
    dot: "bg-rose-500",
    href: "/dashboard/reports",
    action: "Kiểm tra cảnh báo",
  },
  invoice: {
    label: "Hóa đơn & Thu tiền",
    dot: "bg-rose-500",
    href: "/dashboard/invoices",
    action: "Xem hóa đơn",
  },
  contract_expiry: {
    label: "Hợp đồng",
    dot: "bg-[#F5A446]",
    href: "/dashboard/contracts",
    action: "Xem hợp đồng",
  },
  maintenance: {
    label: "Sự cố sửa chữa",
    dot: "bg-[#F5A446]",
    href: "/dashboard/maintenance",
    action: "Xử lý sự cố",
  },
  payment: {
    label: "Thanh toán",
    dot: "bg-[#8AD046]",
    href: "/dashboard/cashflow",
    action: "Xem sổ thu chi",
  },
  rule: {
    label: "Thông báo chung",
    dot: "bg-[#8AD046]",
    href: "/dashboard/properties",
    action: "Xem khu trọ",
  },
};

function groupLabel(iso: string): "Hôm nay" | "Hôm qua" | "Trước đó" {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Trước đó";
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startYesterday = startToday - 86_400_000;
  const ts = d.getTime();
  if (ts >= startToday) return "Hôm nay";
  if (ts >= startYesterday) return "Hôm qua";
  return "Trước đó";
}

export default function NotificationsPage() {
  const [items, setItems] = useState<NotifItem[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("rule");
  const [sending, setSending] = useState(false);
  const [sentNotice, setSentNotice] = useState(false);

  const load = () => apiFetch<NotifItem[]>("/api/notifications").then(setItems).catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const unreadCount = useMemo(() => items.filter((i) => !i.is_read).length, [items]);

  const grouped = useMemo(() => {
    const map: Record<string, NotifItem[]> = { "Hôm nay": [], "Hôm qua": [], "Trước đó": [] };
    for (const item of items) {
      map[groupLabel(item.created_at)].push(item);
    }
    return (["Hôm nay", "Hôm qua", "Trước đó"] as const)
      .map((label) => ({ label, rows: map[label] }))
      .filter((g) => g.rows.length > 0);
  }, [items]);

  const broadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSending(true);
    try {
      await apiFetch("/api/notifications", {
        method: "POST",
        body: JSON.stringify({ category, title: title.trim(), body: body.trim() }),
      });
      setTitle("");
      setBody("");
      setSentNotice(true);
      setTimeout(() => setSentNotice(false), 3000);
      load();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Trung tâm thông báo
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            {unreadCount > 0
              ? `Bạn có ${unreadCount} thông báo chưa đọc cần xử lý.`
              : `Tổng cộng ${items.length} thông báo hoạt động gần đây.`}
          </p>
        </div>
        <div className="flex items-center gap-3 text-[12px] text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500" /> Khẩn cấp
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#F5A446]" /> Cần chú ý
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#8AD046]" /> Đã cập nhật
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left 8 Cols: Priority Grouped Feed (strangehelix/01 structure) */}
        <div className="xl:col-span-8 space-y-4">
          {grouped.map((group) => (
            <section key={group.label} className="surface-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between">
                <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {group.label}
                </h2>
                <span className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                  {group.rows.length} mục
                </span>
              </div>
              <div className="divide-y divide-[var(--border-hairline)]">
                {group.rows.map((n) => {
                  const meta = CATEGORY_META[n.category] ?? CATEGORY_META.rule;
                  return (
                    <div
                      key={n.id}
                      className="px-5 py-4 flex items-start justify-between gap-4 hover:bg-[var(--bg-subtle)] transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span
                          className={`mt-2 w-2 h-2 rounded-full shrink-0 ${meta.dot}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[14px] font-semibold text-[var(--ink-primary)]">
                              {n.title}
                            </p>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                              {meta.label}
                            </span>
                          </div>
                          <p className="text-[13px] text-[var(--ink-secondary)] mt-1 leading-relaxed">
                            {n.body}
                          </p>
                          <p className="text-[11.5px] text-[var(--ink-muted)] mt-1.5 tabular-nums">
                            {formatDate(n.created_at)}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={meta.href}
                        className="shrink-0 inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[12px] font-medium text-[var(--ink-primary)] transition-colors"
                      >
                        <span>{meta.action}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          {items.length === 0 && (
            <div className="surface-card p-12 text-center space-y-2">
              <Bell className="w-6 h-6 text-[var(--ink-muted)] mx-auto" />
              <p className="text-[14px] font-medium text-[var(--ink-primary)]">
                Chưa có thông báo nào
              </p>
              <p className="text-[12.5px] text-[var(--ink-muted)]">
                Các cảnh báo tiền phòng, hợp đồng và lịch bảo trì sẽ xuất hiện tại đây.
              </p>
            </div>
          )}
        </div>

        {/* Right 4 Cols: Broadcast Composer */}
        <form onSubmit={broadcast} className="xl:col-span-4 surface-card p-5 space-y-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
              Gửi thông báo tới khách thuê
            </h2>
            <p className="text-[12px] text-[var(--ink-muted)] mt-0.5">
              Phát ngay thông báo tiền phòng, lịch sửa chữa hoặc nội quy tòa nhà.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Phân loại
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 text-[13px] input-field"
              >
                <option value="rule">Nội quy & Thông báo chung</option>
                <option value="invoice">Nhắc đóng tiền phòng</option>
                <option value="maintenance">Lịch bảo trì điện nước</option>
                <option value="contract_expiry">Gia hạn hợp đồng</option>
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Tiêu đề
              </label>
              <input
                required
                placeholder="Ví dụ: Lịch vệ sinh bồn nước sáng Chủ nhật"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 px-3 text-[13px] input-field"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Nội dung chi tiết
              </label>
              <textarea
                required
                rows={4}
                placeholder="Nhập nội dung ngắn gọn, rõ ngày giờ để khách thuê nắm thông tin..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full p-3 text-[13px] input-field resize-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full h-10 btn-primary text-[13px] inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sending ? "Đang gửi..." : "Gửi thông báo ngay"}</span>
          </button>

          {sentNotice && (
            <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--accent-lime-ink)]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Đã phát thông báo tới danh sách người thuê.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
