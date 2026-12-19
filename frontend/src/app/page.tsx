"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Camera,
  FileText,
  Layers,
  Sparkles,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

const CAPABILITIES = [
  {
    icon: Layers,
    title: "Sơ đồ tòa nhà đa tầng trực quan",
    desc: "Quan sát toàn bộ các tầng trong góc nhìn tổng thể, bấm mở mặt bằng từng tầng để kiểm tra phòng trống và cập nhật trạng thái.",
  },
  {
    icon: Camera,
    title: "Ghi điện nước nhanh như bảng tính",
    desc: "Nhập trực tiếp chỉ số trên bảng, chụp ảnh đồng hồ để tự điền số mới và tự động cảnh báo khi phòng tiêu thụ tăng trên 30%.",
  },
  {
    icon: FileText,
    title: "Lập hóa đơn hàng loạt và xuất PDF",
    desc: "Tổng hợp tiền phòng, điện nước, dịch vụ chỉ trong một chạm, ghi nhận thanh toán và tự động hạch toán vào sổ thu chi.",
  },
  {
    icon: Sparkles,
    title: "Trợ lý tra cứu sổ sách ngay bên cạnh",
    desc: "Hỏi trực tiếp bằng tiếng Việt về công nợ, phòng trống hay hợp đồng sắp hết hạn mà không cần rời khỏi bảng làm việc.",
  },
  {
    icon: BarChart3,
    title: "Theo dõi dòng tiền và dự báo doanh thu",
    desc: "Nắm rõ tổng thu, chi phí vận hành, tỷ lệ lấp đầy và ước tính doanh thu 3 tháng tới dựa trên lịch sử thuê thực tế.",
  },
  {
    icon: Bell,
    title: "Nhắc lịch và cổng riêng cho người thuê",
    desc: "Khách thuê tự xem hóa đơn, tải phiếu thu, gửi yêu cầu sửa chữa và đặt lịch xem phòng trống trực tuyến.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors">
      {/* Quiet Architectural Navigation */}
      <header className="sticky top-0 z-20 bg-[var(--bg-canvas)]/90 backdrop-blur-md border-b border-[var(--border-hairline)]">
        <div className="max-w-6xl mx-auto px-6 h-[68px] flex items-center justify-between gap-4">
          <Link href="/" className="text-[20px] font-bold tracking-[-0.04em] text-[var(--ink-primary)]">
            SổTrọ<span className="text-[#8AD046]">.</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-[var(--ink-secondary)]">
            <Link href="/listings" className="hover:text-[var(--ink-primary)] transition-colors">
              Phòng đang trống
            </Link>
            <Link href="/dashboard" className="hover:text-[var(--ink-primary)] transition-colors">
              Bảng điều khiển
            </Link>
            <Link href="/tenant" className="hover:text-[var(--ink-primary)] transition-colors">
              Cổng người thuê
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/login"
              className="px-3.5 py-2 text-[13.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors"
            >
              Đăng nhập
            </Link>
            <Link
              href="/register"
              className="h-10 px-4 btn-primary text-[13.5px] inline-flex items-center"
            >
              Bắt đầu miễn phí
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-16 pb-24 space-y-20">
        {/* Editorial Hero */}
        <section className="max-w-3xl mx-auto text-center space-y-6">
          <h1 className="text-[38px] sm:text-[50px] leading-[1.1] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
            Quản lý nhà trọ, hóa đơn và dòng tiền trong một sổ gọn gàng
          </h1>
          <p className="text-[16px] sm:text-[17px] text-[var(--ink-secondary)] leading-relaxed max-w-2xl mx-auto">
            Theo dõi sơ đồ từng tầng, ghi chỉ số điện nước, lập hóa đơn hàng loạt và hỏi nhanh
            số liệu công nợ trên cùng một không gian làm việc.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="w-full sm:w-auto h-12 px-6 btn-primary text-[14px] inline-flex items-center justify-center gap-2 rounded-full"
            >
              <span>Mở bảng điều khiển chủ nhà</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/listings"
              className="w-full sm:w-auto h-12 px-6 btn-secondary text-[14px] inline-flex items-center justify-center rounded-full"
            >
              Xem phòng trống & Đặt lịch
            </Link>
          </div>
        </section>

        {/* Authentic Product Preview Moment */}
        <section className="surface-card p-5 sm:p-7 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-8 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-5 flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[12px] text-[var(--ink-muted)]">Lợi nhuận ròng 6 tháng</p>
                  <p className="text-[28px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums mt-0.5">
                    229.350.000 đ
                  </p>
                </div>
                <span className="text-[12px] font-medium px-2.5 py-1 rounded-full bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)] tabular-nums">
                  +3.5% kỳ gần nhất
                </span>
              </div>

              <div className="grid grid-cols-6 gap-3 items-end h-[140px] pt-2">
                {[58, 62, 65, 68, 72, 86].map((h, i) => {
                  const active = i === 5;
                  return (
                    <div key={i} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <div
                        className={`w-full rounded-xl ${
                          active ? "bg-hatch-lime" : "bg-[var(--bg-muted-bar)]"
                        }`}
                        style={{ height: `${h}%` }}
                      />
                      <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                        T{7 + i}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col justify-between gap-4">
              <div
                className="rounded-2xl p-5 text-white space-y-4"
                style={{
                  background: "linear-gradient(135deg, #9BE052 0%, #7AC538 52%, #5AA622 100%)",
                }}
              >
                <div className="flex items-center justify-between text-[11px] font-medium text-white/90">
                  <span>Tài khoản thu hộ</span>
                  <span className="font-extrabold tracking-wider">VIETQR</span>
                </div>
                <p className="text-[22px] font-bold tabular-nums">39.322.000 đ</p>
                <div className="flex items-center justify-between text-[11.5px] text-white/85">
                  <span>Đã thu 76% kỳ 12/2026</span>
                  <span>•••• 8686</span>
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="font-semibold text-[var(--ink-primary)]">Khu Trọ Ánh Dương</span>
                  <span className="text-[var(--ink-secondary)] tabular-nums">5/8 phòng</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[var(--bg-muted-bar)] overflow-hidden">
                  <div className="h-full w-[64%] rounded-full bg-hatch-lime" />
                </div>
                <div className="flex items-center justify-between text-[12.5px] pt-1">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    Nhà Trọ Xanh Thủ Đức
                  </span>
                  <span className="text-[var(--ink-secondary)] tabular-nums">6/8 phòng</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[var(--bg-muted-bar)] overflow-hidden">
                  <div className="h-full w-[75%] rounded-full bg-hatch-amber" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section className="space-y-6">
          <div className="max-w-xl">
            <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
              Đầy đủ nghiệp vụ cho chủ nhà từ 10 đến 200 phòng
            </h2>
            <p className="text-[14px] text-[var(--ink-secondary)] mt-1.5">
              Mọi phân hệ dùng chung một nguồn dữ liệu thống nhất giữa chủ nhà, khách thuê và bảng
              thu chi.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CAPABILITIES.map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.title} className="surface-card p-6 space-y-3">
                  <div className="w-9 h-9 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--ink-primary)] flex items-center justify-center">
                    <Icon className="w-[18px] h-[18px]" />
                  </div>
                  <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">{c.title}</h3>
                  <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                    {c.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Clean Bottom CTA */}
        <section className="surface-card p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h3 className="text-[18px] font-semibold text-[var(--ink-primary)]">
              Trải nghiệm ngay với dữ liệu mẫu 2 khu trọ và 16 phòng
            </h3>
            <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1">
              Đăng nhập sẵn tài khoản chủ trọ, người thuê hoặc quản trị viên để dùng thử toàn bộ quy
              trình.
            </p>
          </div>
          <Link
            href="/login"
            className="h-10 px-5 btn-primary text-[13.5px] inline-flex items-center gap-2 shrink-0"
          >
            <span>Đăng nhập ngay</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </main>
    </div>
  );
}
