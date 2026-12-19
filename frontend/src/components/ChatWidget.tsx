"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, MessageCircle, Sparkles, X } from "lucide-react";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

const PRESETS = [
  "Hiện còn phòng nào trống?",
  "Giá điện nước và dịch vụ thế nào?",
  "Nội quy khu trọ là gì?",
];

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      content:
        "Xin chào, mình có thể giúp bạn kiểm tra phòng đang trống, biểu phí điện nước và nội quy khu trọ.",
    },
  ]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const next: ChatMsg[] = [...messages, { role: "user", content: trimmed }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: err.message || "Tạm thời chưa thể trả lời. Vui lòng thử lại sau ít phút.",
          },
        ]);
        return;
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          for (const line of chunk.split("\n")) {
            if (line.startsWith("0:")) {
              try {
                acc += JSON.parse(line.slice(2));
              } catch {
                acc += line.slice(2);
              }
            }
          }
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { role: "assistant", content: acc || "Đang tra cứu..." };
            return copy;
          });
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Kết nối tạm gián đoạn. Vui lòng gửi lại câu hỏi." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="mb-3 w-[340px] sm:w-[376px] h-[470px] bg-[var(--bg-assistant)] border border-[var(--border-strong)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)] flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="font-semibold text-[13.5px] text-[var(--ink-primary)] leading-tight">
                    Hỗ trợ tìm phòng
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Phòng trống, biểu phí và nội quy
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-assistant-bubble)] transition-colors"
                aria-label="Đóng khung hỗ trợ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-[var(--bg-assistant-bubble)] text-[var(--ink-primary)] font-medium rounded-br-sm"
                        : "bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] rounded-bl-sm"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="text-[12px] text-[var(--ink-muted)] px-1">Đang trả lời...</div>
              )}
            </div>

            <div className="px-3.5 pt-2 pb-1 flex flex-wrap gap-1.5 border-t border-[var(--border-hairline)]">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  onClick={() => sendMessage(p)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-3 flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhập câu hỏi..."
                className="flex-1 h-9 px-3 text-[13px] input-field"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-9 h-9 rounded-xl btn-primary flex items-center justify-center disabled:opacity-40 shrink-0"
                aria-label="Gửi tin nhắn"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setOpen((o) => !o)}
        className="w-12 h-12 rounded-full btn-primary shadow-lg flex items-center justify-center"
        aria-label="Mở khung hỗ trợ tìm phòng"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
      </button>
    </div>
  );
}
