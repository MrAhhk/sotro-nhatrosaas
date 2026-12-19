"use client";

import React, { useState } from "react";
import { ArrowUp, Search } from "lucide-react";
import { useAssistant } from "@/lib/assistant-context";

const SUGGESTED_CHIPS = [
  "Phòng nào chưa đóng tiền tháng này?",
  "Phòng nào dùng điện tăng trên 30%?",
  "Hợp đồng sắp hết hạn trong 30 ngày?",
  "Lợi nhuận 6 tháng gần nhất?",
];

export function AskBar() {
  const { openPanel } = useAssistant();
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      openPanel();
      return;
    }
    const q = query.trim();
    setQuery("");
    openPanel(q);
  };

  return (
    <div className="w-full max-w-[760px]">
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-3 bg-white border border-slate-900/[0.08] focus-within:border-slate-900/25 rounded-[20px] px-4 py-2.5 shadow-[0_4px_16px_rgba(0,0,0,0.04)] transition"
      >
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Hỏi nhanh về công nợ, phòng trống, tiền điện nước hoặc doanh thu..."
          className="flex-1 bg-transparent text-[14px] text-[#111827] placeholder:text-slate-400 focus:outline-none"
        />
        <button
          type="submit"
          className="w-8 h-8 rounded-full bg-[#111827] text-white flex items-center justify-center hover:bg-slate-800 transition shrink-0"
          aria-label="Hỏi trợ lý"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </form>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {SUGGESTED_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => openPanel(chip)}
            className="text-[12px] px-3 py-1 rounded-full bg-white border border-slate-900/[0.07] text-slate-600 hover:text-[#111827] hover:border-slate-300 transition"
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}
