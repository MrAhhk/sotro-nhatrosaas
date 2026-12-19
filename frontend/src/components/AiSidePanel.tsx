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
  danger: "bg-rose-50/90 text-rose-800 border-rose-200/80 hover:bg-rose-100/80",
  warn: "bg-amber-50/90 text-amber-800 border-amber-200/80 hover:bg-amber-100/80",
  ok: "bg-[#EFF8E6] text-[#3F7A18] border-[#CFE8B5] hover:bg-[#E3F3D3]",
  neutral: "bg-white text-[#374151] border-[#E5E2D8] hover:bg-[#EFECE4]",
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
          className="hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-[#FAF9F5] border-l border-[#E6E3D9] overflow-hidden z-30"
          aria-label="Ngăn trợ lý tra cứu"
        >
          <div className="w-[392px] h-full flex flex-col">
            {/* Calm Editorial Header (Claude Desktop tone) */}
            <div className="h-[68px] px-5 border-b border-[#EAE7DD] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[#EFF8E6] text-[#4B8F1D] border border-[#D4EAB9] flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-[#141517] leading-tight">
                    Trợ lý sổ sách
                  </p>
                  <p className="text-[11px] text-[#7D796F]">
                    Hỏi nhanh phòng, công nợ và thu chi
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    onClick={clearMessages}
                    title="Cuộc trò chuyện mới"
                    className="p-1.5 rounded-lg text-[#7D796F] hover:text-[#141517] hover:bg-[#EFECE4] transition"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={closePanel}
                  title="Đóng ngăn trợ lý (Esc)"
                  className="p-1.5 rounded-lg text-[#7D796F] hover:text-[#141517] hover:bg-[#EFECE4] transition"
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
                    <p className="text-[16px] font-semibold text-[#141517] tracking-[-0.015em]">
                      Bạn muốn kiểm tra nhanh điều gì?
                    </p>
                    <p className="text-[12.5px] text-[#6B6860] leading-relaxed">
                      Kết quả hiển thị song song với bảng điều khiển và đính kèm sẵn thẻ nguồn để mở ngay phòng hoặc hóa đơn liên quan.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#928E84]">
                      Câu hỏi thường dùng
                    </p>
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        onClick={() => void ask(q)}
                        className="w-full text-left px-3.5 py-2.5 rounded-2xl bg-white border border-[#E6E3D9] hover:border-[#C5C0B2] text-[13px] text-[#1F2937] transition"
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
                        <div className="max-w-[88%] px-3.5 py-2.5 rounded-2xl rounded-br-md bg-[#EFECE4] text-[#141517] text-[13px] leading-relaxed font-medium">
                          {m.content}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-[13.5px] text-[#1F2937] leading-relaxed">{m.content}</p>

                        {/* Crisp 2-Column Editorial Result List */}
                        {m.rows && m.rows.length > 0 && m.columns && m.columns.length > 0 && (
                          <div className="rounded-2xl bg-white border border-[#E6E3D9] divide-y divide-[#F2F0EA] overflow-hidden">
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
                                    <p className="text-[13px] font-semibold text-[#141517] truncate">
                                      {displayTitle}
                                    </p>
                                    {metaCols.length > 0 && (
                                      <p className="text-[11.5px] text-[#7D796F] truncate mt-0.5">
                                        {metaCols
                                          .map((mc) => formatCellValue(mc, row[mc]))
                                          .filter((v) => v !== "—")
                                          .join(" · ")}
                                      </p>
                                    )}
                                  </div>
                                  {metricCol && metricCol !== titleCol && (
                                    <div className="text-right shrink-0">
                                      <p className="text-[13px] font-semibold text-[#141517] tabular-nums">
                                        {formatCellValue(metricCol, row[metricCol])}
                                      </p>
                                      <p className="text-[10.5px] text-[#8C887E]">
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
                            <p className="text-[11px] font-medium text-[#8C887E]">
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
                <div className="flex items-center gap-2 text-xs text-[#7D796F] pt-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang đối chiếu sổ sách...</span>
                </div>
              )}
            </div>

            {/* Perplexity-Inspired Elevated Warm Composer */}
            <div className="p-4 border-t border-[#EAE7DD] bg-[#FAF9F5]">
              <form
                onSubmit={onSubmit}
                className="rounded-2xl bg-white border border-[#DFDCD2] focus-within:border-[#141517]/50 p-2.5 shadow-[0_2px_8px_rgba(20,21,23,0.03)] transition"
              >
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Hỏi bất cứ điều gì về nhà trọ..."
                  className="w-full px-1.5 pb-2 bg-transparent text-[13px] text-[#141517] placeholder:text-[#9A968C] focus:outline-none"
                />
                <div className="flex items-center justify-between pt-1 border-t border-[#F3F1EB]">
                  <span className="text-[11px] text-[#8C887E] px-1">
                    Trực tiếp trên sổ sách thực tế
                  </span>
                  <button
                    type="submit"
                    disabled={loading || !input.trim()}
                    className="w-7 h-7 rounded-full bg-[#141517] text-white flex items-center justify-center hover:bg-[#2A2C30] disabled:opacity-30 transition shrink-0"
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
