"use client";

import React, { useState } from "react";
import { ShieldCheck, Sparkles, Send, Database } from "lucide-react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getToken } from "@/lib/api";

const PRESET_QUESTIONS = [
  "Tháng này còn những phòng nào chưa đóng tiền?",
  "Phòng nào có mức tiêu thụ điện tăng trên 30% so với tháng trước?",
  "Có bao nhiêu hợp đồng sẽ hết hạn trong 30 ngày tới?",
  "Tổng lợi nhuận trong 6 tháng gần nhất là bao nhiêu?",
];

interface Nl2SqlResponse {
  question: string;
  explanation: string;
  chartType: "bar" | "line" | "pie" | "table";
  labelKey?: string;
  valueKey?: string;
  sanitizedSql: string;
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
}

export default function AiAssistantPage() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Nl2SqlResponse | null>(null);

  const ask = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setQuestion(trimmed);
    setLoading(true);
    setError(null);

    try {
      const token = getToken();
      const res = await fetch("/api/ai/nl2sql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Không thể xử lý câu hỏi.");
        setResult(null);
      } else {
        setResult(data);
      }
    } catch {
      setError("Lỗi mạng khi gọi Trợ lý AI NL2SQL.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-indigo-600" />
          Trợ lý AI tra cứu dữ liệu (NL2SQL)
        </h1>
        <p className="text-sm text-slate-500">
          Chuyển câu hỏi tiếng Việt thành SQL PostgreSQL, kiểm duyệt AST an toàn bằng{" "}
          <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">sqlparser-rs</code> trước khi chạy read-only.
        </p>
      </div>

      {/* 4 Preset Questions from Assignment PDF */}
      <div className="grid sm:grid-cols-2 gap-2.5">
        {PRESET_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => ask(q)}
            disabled={loading}
            className="text-left p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 text-sm font-medium text-slate-800 transition shadow-xs"
          >
            “{q}”
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
        className="flex gap-2"
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Đặt câu hỏi bất kỳ về phòng, hợp đồng, điện nước, lợi nhuận..."
          className="flex-1 px-4 py-3 text-sm rounded-2xl border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 outline-none shadow-xs"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
        >
          <Send className="w-4 h-4" />
          {loading ? "Đang phân tích..." : "Hỏi AI"}
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <p className="font-bold text-slate-900">{result.explanation}</p>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Read-Only SQL (`sqlparser-rs`)
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs overflow-x-auto flex items-start gap-2">
              <Database className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
              <code>{result.sanitizedSql}</code>
            </div>
          </div>

          {result.chartType === "bar" && result.labelKey && result.valueKey && result.rows.length > 0 && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.rows}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey={result.labelKey} fontSize={12} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey={result.valueKey} fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  {result.columns.map((c) => (
                    <th key={c} className="px-4 py-3 text-left">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.rows.map((row, idx) => (
                  <tr key={idx}>
                    {result.columns.map((c) => (
                      <td key={c} className="px-4 py-2.5 text-slate-700">
                        {String(row[c] ?? "—")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
