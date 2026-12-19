"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, ArrowUpRight, Loader2, RotateCcw, Sparkles, X } from "lucide-react";
import { useAssistant } from "@/lib/assistant-context";
import { formatDate, formatVND } from "@/lib/format";

const QUICK_PROMPTS = [
  "Tháng này còn những phòng nào chưa đóng tiền?",
  "Phòng nào có mức tiêu thụ điện tăng trên 30% so với tháng trước?",
  "Có bao nhiêu hợp đồng sẽ hết hạn trong 30 ngày tới?",
  "Tổng lợi nhuận trong 6 tháng gần nhất là bao nhiêu?",
];

const COL_LABELS: Record<string, string> = {
  room_code: "Phòng",
  property_name: "Khu trọ",
  billing_month: "Kỳ thu",
  due_date: "Hạn đóng",
  debt_amount: "Còn nợ",
  total_amount: "Tổng tiền",
  paid_amount: "Đã đóng",
  consumption: "Tiêu thụ",
  contract_code: "Hợp đồng",
  start_date: "Bắt đầu",
  end_date: "Hết hạn",
  full_name: "Khách thuê",
  tenant_name: "Khách thuê",
  total_profit: "Tổng lợi nhuận",
  profit: "Lợi nhuận",
  count: "Số lượng",
  status: "Trạng thái",
};

const ENUM_LABELS: Record<string, string> = {
  overdue: "Quá hạn",
  unpaid: "Chưa đóng",
  partial: "Đóng một phần",
  paid: "Đã thanh toán",
  occupied: "Đang thuê",
  available: "Phòng trống",
  reserved: "Đã giữ chỗ",
  maintenance: "Đang bảo trì",
  active: "Đang hiệu lực",
  expired: "Đã hết hạn",
};

function formatCellValue(col: string, val: unknown): string {
  if (val == null || val === "") return "—";
  const str = String(val).trim();
  if (/(amount|profit|rent|income|expense|fee|price|debt)/i.test(col) && !Number.isNaN(Number(val))) {
    return formatVND(Number(val));
  }
  if (/^\d{4}-\d{2}-\d{2}(T|\s|$)/.test(str) || /(date|_at)$/i.test(col)) {
    const formatted = formatDate(str);
    return col === "due_date" ? `Hạn ${formatted}` : formatted;
  }
  if (/^\d{4}-\d{2}$/.test(str)) {
    const [y, m] = str.split("-");
    return `Kỳ ${m}/${y}`;
  }
  if (ENUM_LABELS[str.toLowerCase()]) {
    return ENUM_LABELS[str.toLowerCase()];
  }
  return str;
}

const CHIP_TONES: Record<string, string> = {
  danger:
    "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25 hover:bg-rose-500/18",
  warn: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25 hover:bg-amber-500/18",
  ok: "bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)] border-[#8AD046]/30 hover:opacity-90",
  neutral:
    "bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]",
};

export function AiSidePanel() {
  const { isOpen, loading, messages, closePanel, ask, clearMessages } = useAssistant();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 220);
    }
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const q = input;
    setInput("");
    void ask(q);
  };

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.aside
          key="ai-side-panel"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 392, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 34 }}
          className="hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--bg-assistant)] border-l border-[var(--border-hairline)] overflow-hidden z-30 transition-colors"
          aria-label="Ngăn trợ lý tra cứu"
        >
          <div className="w-[392px] h-full flex flex-col">
            {/* Calm Editorial Header */}
            <div className="h-[68px] px-5 border-b border-[var(--border-hairline)] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)] border border-[#8AD046]/30 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-[var(--ink-primary)] leading-tight">
                    Trợ lý sổ sách
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Hỏi nhanh phòng, công nợ và thu chi
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    onClick={clearMessages}
                    title="Cuộc trò chuyện mới"
                    className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-assistant-bubble)] transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={closePanel}
                  title="Đóng ngăn trợ lý (Esc)"
                  className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-assistant-bubble)] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Conversation Stream */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {messages.length === 0 ? (
                <div className="space-y-4 pt-3">
                  <div className="space-y-1.5">
                    <p className="text-[16px] font-semibold text-[var(--ink-primary)] tracking-[-0.015em]">
                      Bạn muốn kiểm tra nhanh điều gì?
                    </p>
                    <p className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
                      Kết quả hiển thị song song với bảng điều khiển và đính kèm sẵn thẻ nguồn để mở ngay phòng hoặc hóa đơn liên quan.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[11.5px] font-medium text-[var(--ink-muted)]">
                      Câu hỏi thường dùng
                    </p>
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        onClick={() => void ask(q)}
                        className="w-full text-left px-3.5 py-2.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[13px] text-[var(--ink-primary)] transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="space-y-2.5">
                    {m.role === "user" ? (
                      <div className="flex justify-end">
                        <div className="max-w-[88%] px-3.5 py-2.5 rounded-2xl rounded-br-md bg-[var(--bg-assistant-bubble)] text-[var(--ink-primary)] text-[13px] leading-relaxed font-medium">
                          {m.content}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-[13.5px] text-[var(--ink-primary)] leading-relaxed">
                          {m.content}
                        </p>

                        {m.rows && m.rows.length > 0 && m.columns && m.columns.length > 0 && (
                          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] overflow-hidden">
                            {m.rows.slice(0, 6).map((row, rIdx) => {
                              const cols = m.columns!;
                              const metricCol =
                                cols.find((c) =>
                                  /(debt|amount|profit|total|consumption|count|rent|income|expense|fee|price)/i.test(c)
                                ) || (cols.length > 1 ? cols[cols.length - 1] : null);
                              const titleCol =
                                cols.find((c) => /(room_code|contract_code|full_name|tenant_name|name)/i.test(c)) ||
                                cols[0];
                              const metaCols = cols.filter((c) => c !== titleCol && c !== metricCol).slice(0, 2);

                              const rawTitle = row[titleCol];
                              const displayTitle =
                                titleCol === "room_code" && rawTitle
                                  ? `Phòng ${rawTitle}`
                                  : formatCellValue(titleCol, rawTitle);

                              return (
                                <div
                                  key={rIdx}
                                  className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                                >
                                  <div className="min-w-0">
                                    <p className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                                      {displayTitle}
                                    </p>
                                    {metaCols.length > 0 && (
                                      <p className="text-[11.5px] text-[var(--ink-muted)] truncate mt-0.5">
                                        {metaCols
                                          .map((mc) => formatCellValue(mc, row[mc]))
                                          .filter((v) => v !== "—")
                                          .join(" · ")}
                                      </p>
                                    )}
                                  </div>
                                  {metricCol && metricCol !== titleCol && (
                                    <div className="text-right shrink-0">
                                      <p className="text-[13px] font-semibold text-[var(--ink-primary)] tabular-nums">
                                        {formatCellValue(metricCol, row[metricCol])}
                                      </p>
                                      <p className="text-[10.5px] text-[var(--ink-muted)]">
                                        {COL_LABELS[metricCol] || metricCol}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {m.sources && m.sources.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                              Nguồn liên quan
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {m.sources.map((src, idx) => (
                                <Link
                                  key={`${src.label}-${idx}`}
                                  href={src.href}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-medium border transition-colors ${
                                    CHIP_TONES[src.tone || "neutral"]
                                  }`}
                                >
                                  <span>{src.label}</span>
                                  {src.sublabel && (
                                    <span className="opacity-75 tabular-nums">· {src.sublabel}</span>
                                  )}
                                  <ArrowUpRight className="w-3 h-3 opacity-70" />
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)] pt-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang đối chiếu sổ sách...</span>
                </div>
              )}
            </div>

            {/* Perplexity-Inspired Elevated Composer */}
            <div className="p-4 border-t border-[var(--border-hairline)] bg-[var(--bg-assistant)]">
              <form
                onSubmit={onSubmit}
                className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-2.5 transition-colors"
              >
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Hỏi bất cứ điều gì về nhà trọ..."
                  className="w-full px-1.5 pb-2 bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
                <div className="flex items-center justify-between pt-1.5 border-t border-[var(--border-hairline)]">
                  <span className="text-[11px] text-[var(--ink-muted)] px-1">
                    Trực tiếp trên sổ sách thực tế
                  </span>
                  <button
                    type="submit"
                    disabled={loading || !input.trim()}
                    className="w-7 h-7 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] flex items-center justify-center disabled:opacity-30 transition-colors shrink-0"
                    aria-label="Gửi câu hỏi"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
