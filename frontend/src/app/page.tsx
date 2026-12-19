"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Bot,
  Camera,
  CheckCircle2,
  Map,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

const FEATURES = [
  { icon: Map, title: "Sơ đồ phòng SVG theo tầng", desc: "Quan sát trực quan phòng trống, đang thuê, bảo trì, đã cọc. Click mở ngăn chi tiết tức thì." },
  { icon: Camera, title: "OCR AI đọc đồng hồ điện nước", desc: "Chụp ảnh đồng hồ bằng điện thoại, Gemini Flash Vision tự đọc số & phát hiện bất thường >30%." },
  { icon: BarChart3, title: "Dự báo Rust augurs AutoETS", desc: "Phân tích chuỗi thời gian dự báo doanh thu & tỷ lệ phòng trống 3 tháng tới." },
  { icon: Sparkles, title: "Trợ lý AI NL2SQL an toàn", desc: "Hỏi tiếng Việt tự nhiên, kiểm duyệt AST read-only trước khi chạy truy vấn PostgreSQL." },
  { icon: Zap, title: "Thông báo thời gian thực", desc: "Đẩy cảnh báo sự cố, đặt lịch xem phòng, bất thường điện nước tức thì." },
  { icon: ShieldCheck, title: "Hóa đơn PDF & Báo cáo Excel", desc: "Xuất hóa đơn từng phòng (.pdf) và báo cáo tài chính (.xlsx/.pdf) siêu nhanh." },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900 text-white">
      <header className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-500 flex items-center justify-center font-bold">NT</div>
          <span className="font-bold text-lg tracking-tight">NhaTroSaaS</span>
        </div>
        <nav className="hidden md:flex items-center gap-6 text-sm text-slate-300">
          <Link href="/listings" className="hover:text-white transition">Tìm phòng trống</Link>
          <Link href="/dashboard" className="hover:text-white transition">Bảng điều khiển</Link>
          <Link href="/tenant" className="hover:text-white transition">Cổng người thuê</Link>
        </nav>
        <div className="flex items-center gap-2.5">
          <Link href="/login" className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-700 hover:bg-slate-800 transition">Đăng nhập</Link>
          <Link href="/register" className="px-4 py-2 text-sm font-semibold rounded-xl bg-indigo-500 hover:bg-indigo-400 transition">Dùng thử</Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pt-14 pb-24">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="text-center max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 mb-5">
            <Bot className="w-3.5 h-3.5" />
            Next.js 15 + Tailwind v4 + Rust Axum + PostgreSQL 16
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            Quản lý nhà trọ thông minh với{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-sky-300 to-emerald-300">AI & Rust</span>
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed">
            Đầy đủ 14 phân hệ cốt lõi, 7 chức năng nâng cao và 5 tính năng trí tuệ nhân tạo.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/dashboard" className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-indigo-500 hover:bg-indigo-400 font-semibold shadow-lg shadow-indigo-500/25 transition">
              Vào Dashboard Chủ Trọ <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/listings" className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 font-medium transition">
              Xem phòng trống & Đặt lịch
            </Link>
          </div>
        </motion.div>

        <div className="mt-16 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <motion.div key={f.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * idx, duration: 0.35 }} className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-indigo-400/40 hover:bg-white/[0.08] transition">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center mb-4"><Icon className="w-5 h-5" /></div>
                <h3 className="font-bold text-base mb-1.5">{f.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-14 p-6 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">Sẵn sàng trình diễn & vấn đáp</p>
              <p className="text-sm text-slate-300">Dữ liệu mẫu gồm 2 khu trọ, 16 phòng, 11 hợp đồng (3 sắp hết hạn), 6 tháng hóa đơn & 2 phòng tăng điện đột biến &gt;30%.</p>
            </div>
          </div>
          <Link href="/login" className="shrink-0 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition">Đăng nhập tài khoản demo</Link>
        </div>
      </main>
    </div>
  );
}
