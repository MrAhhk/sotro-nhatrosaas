"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getToken } from "./api";
import { formatVND } from "./format";

export interface SourceChip {
  label: string;
  sublabel?: string;
  href: string;
  tone?: "neutral" | "warn" | "danger" | "ok";
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  rows?: Record<string, unknown>[];
  columns?: string[];
  sources?: SourceChip[];
  createdAt: string;
}

interface AssistantContextValue {
  isOpen: boolean;
  loading: boolean;
  messages: AssistantMessage[];
  openPanel: (initialQuestion?: string) => void;
  closePanel: () => void;
  togglePanel: () => void;
  ask: (question: string) => Promise<void>;
  clearMessages: () => void;
}

const AssistantContext = createContext<AssistantContextValue | null>(null);

function extractSourceChips(rows: Record<string, unknown>[]): SourceChip[] {
  const chips: SourceChip[] = [];
  const seen = new Set<string>();

  for (const row of rows.slice(0, 8)) {
    const roomCode = typeof row.room_code === "string" ? row.room_code : null;
    const contractCode = typeof row.contract_code === "string" ? row.contract_code : null;
    const debt = row.debt_amount != null ? Number(row.debt_amount) : null;
    const consumption = row.consumption != null ? Number(row.consumption) : null;

    if (roomCode && debt !== null && debt > 0) {
      const key = `inv-${roomCode}`;
      if (!seen.has(key)) {
        seen.add(key);
        chips.push({
          label: `Phòng ${roomCode}`,
          sublabel: `Nợ ${formatVND(debt)}`,
          href: `/dashboard/invoices`,
          tone: "danger",
        });
      }
    } else if (roomCode && consumption !== null) {
      const key = `meter-${roomCode}`;
      if (!seen.has(key)) {
        seen.add(key);
        chips.push({
          label: `Phòng ${roomCode}`,
          sublabel: `${consumption} kWh`,
          href: `/dashboard/meters`,
          tone: "warn",
        });
      }
    } else if (contractCode) {
      const key = `ct-${contractCode}`;
      if (!seen.has(key)) {
        seen.add(key);
        chips.push({
          label: roomCode ? `Phòng ${roomCode}` : contractCode,
          sublabel: contractCode,
          href: `/dashboard/contracts`,
          tone: "warn",
        });
      }
    } else if (roomCode) {
      const key = `rm-${roomCode}`;
      if (!seen.has(key)) {
        seen.add(key);
        chips.push({
          label: `Phòng ${roomCode}`,
          href: `/dashboard/floor-plan`,
          tone: "neutral",
        });
      }
    }
  }

  if (chips.length === 0 && rows.length > 0) {
    chips.push({
      label: "Mở báo cáo tài chính",
      href: "/dashboard/reports",
      tone: "ok",
    });
  }
  return chips;
}

export function AssistantProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);

  const ask = useCallback(async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question) return;
    setIsOpen(true);

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: question,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const token = getToken();
      const res = await fetch("/api/ai/nl2sql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ question }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content:
              res.status === 401
                ? "Vui lòng đăng nhập tài khoản chủ nhà để tra cứu số liệu thực tế."
                : data.message || "Không thể tra cứu dữ liệu lúc này. Vui lòng thử lại.",
            createdAt: new Date().toISOString(),
          },
        ]);
        return;
      }

      const rows: Record<string, unknown>[] = Array.isArray(data.rows) ? data.rows : [];
      const columns: string[] = Array.isArray(data.columns) ? data.columns : [];
      const sources = extractSourceChips(rows);

      const summary =
        rows.length === 0
          ? "Không có bản ghi nào khớp với yêu cầu hiện tại."
          : data.explanation || `Tìm thấy ${rows.length} kết quả liên quan.`;

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: summary,
          rows,
          columns,
          sources,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: "Kết nối tạm gián đoạn. Vui lòng thử gửi lại câu hỏi.",
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  const openPanel = useCallback(
    (initialQuestion?: string) => {
      setIsOpen(true);
      if (initialQuestion && initialQuestion.trim()) {
        void ask(initialQuestion);
      }
    },
    [ask]
  );

  const closePanel = useCallback(() => setIsOpen(false), []);
  const togglePanel = useCallback(() => setIsOpen((v) => !v), []);
  const clearMessages = useCallback(() => setMessages([]), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <AssistantContext.Provider
      value={{ isOpen, loading, messages, openPanel, closePanel, togglePanel, ask, clearMessages }}
    >
      {children}
    </AssistantContext.Provider>
  );
}

export function useAssistant() {
  const ctx = useContext(AssistantContext);
  if (!ctx) throw new Error("useAssistant must be used inside AssistantProvider");
  return ctx;
}
