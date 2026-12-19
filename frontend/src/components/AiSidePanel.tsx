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
  danger: "bg-rose-50 text-rose-800 border-rose-200/80 hover:bg-rose-100/80",
  warn: "bg-amber-50 text-amber-800 border-amber-200/80 hover:bg-amber-100/80",
  ok: "bg-emerald-50 text-emerald-800 border-emerald-200/80 hover:bg-emerald-100/80",
  neutral: "bg-white text-slate-700 border-[#E5E2D8] hover:bg-[#EFECE4]",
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
          className="hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-[#FAF9F5] border-l border-[#E8E5DC] overflow-hidden z-30"
          aria-label="Ngăn trợ lý tra cứu"
        >
          <div className="w-[392px] h-full flex flex-col">
            {/* Warm Header */}
            <div className="h-16 px-5 border-b border-[#E8E5DC] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#111827] text-[#FAF9F5] flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#111827] leading-tight">
                    Trợ lý quản lý
                  </p>
                  <p className="text-[11px] text-[#78756C]">
                    Tra cứu nhanh phòng, hóa đơn và dòng tiền
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    onClick={clearMessages}
                    title="Cuộc trò chuyện mới"
                    className="p-1.5 rounded-lg text-[#78756C] hover:text-[#111827] hover:bg-[#EFECE4] transition"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={closePanel}
                  title="Đóng ngăn trợ lý (Esc)"
                  className="p-1.5 rounded-lg text-[#78756C] hover:text-[#111827] hover:bg-[#EFECE4] transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Conversation Stream */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {messages.length === 0 ? (
                <div className="space-y-4 pt-2">
                  <div className="space-y-1">
                    <p className="text-[15px] font-semibold text-[#111827]">
                      Bạn cần kiểm tra nhanh số liệu nào?
                    </p>
                    <p className="text-xs text-[#6B6860] leading-relaxed">
                      Hỏi trực tiếp bằng tiếng Việt — kết quả hiển thị ngay bên cạnh bảng làm việc chính và gắn sẵn đường dẫn tới từng phòng.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#8C897F]">
                      Gợi ý hay dùng
                    </p>
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        onClick={() => void ask(q)}
                        className="w-full text-left px-3.5 py-2.5 rounded-2xl bg-white border border-[#E8E5DC] hover:border-[#C9C4B5] hover:bg-[#FFFFFF] text-[13px] text-[#1F2937] transition shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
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
                        <div className="max-w-[88%] px-3.5 py-2.5 rounded-2xl rounded-br-md bg-[#EFECE4] text-[#111827] text-[13px] leading-relaxed font-medium">
                          {m.content}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-[13.5px] text-[#1F2937] leading-relaxed">{m.content}</p>

                        {/* Crisp 2-Column Editorial Result List (Zero Horizontal Clipping) */}
                        {m.rows && m.rows.length > 0 && m.columns && m.columns.length > 0 && (
                          <div className="rounded-2xl bg-white border border-[#E8E5DC] divide-y divide-[#F3F1EB] overflow-hidden">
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
                                    <p className="text-[13px] font-semibold text-[#111827] truncate">
                                      {displayTitle}
                                    </p>
                                    {metaCols.length > 0 && (
                                      <p className="text-[11.5px] text-[#78756C] truncate mt-0.5">
                                        {metaCols
                                          .map((mc) => formatCellValue(mc, row[mc]))
                                          .filter((v) => v !== "—")
                                          .join(" · ")}
                                      </p>
                                    )}
                                  </div>
                                  {metricCol && metricCol !== titleCol && (
                                    <div className="text-right shrink-0">
                                      <p className="text-[13px] font-semibold text-[#111827] tabular-nums">
                                        {formatCellValue(metricCol, row[metricCol])}
                                      </p>
                                      <p className="text-[10.5px] text-[#8C897F]">
                                        {COL_LABELS[metricCol] || metricCol}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Perplexity-Style Clickable Source Chips */}
                        {m.sources && m.sources.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-medium text-[#8C897F]">
                              Nguồn liên quan
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {m.sources.map((src, idx) => (
                                <Link
                                  key={`${src.label}-${idx}`}
                                  href={src.href}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-medium border transition ${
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
                <div className="flex items-center gap-2 text-xs text-[#78756C] pt-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang đối chiếu sổ sách...</span>
                </div>
              )}
            </div>

            {/* Bottom Composer */}
            <div className="p-4 border-t border-[#E8E5DC] bg-[#FAF9F5]">
              <form
                onSubmit={onSubmit}
                className="flex items-center gap-2 bg-white border border-[#DEDAD0] focus-within:border-[#111827] rounded-2xl px-3 py-2 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition"
              >
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Hỏi về phòng, hóa đơn, thu chi..."
                  className="flex-1 bg-transparent text-[13px] text-[#111827] placeholder:text-[#9A968C] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="w-7 h-7 rounded-full bg-[#111827] text-white flex items-center justify-center hover:bg-slate-800 disabled:opacity-35 transition shrink-0"
                  aria-label="Gửi câu hỏi"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
