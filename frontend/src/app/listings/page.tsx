"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, CalendarClock, MapPin, Maximize2, Search, Users, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";
import { ThemeToggle } from "@/components/ThemeToggle";

interface Listing {
  id: string;
  property_name: string;
  address: string;
  district?: string;
  room_code: string;
  area_sqm: number;
  base_price: number;
  max_occupants: number;
  listing_title?: string;
  listing_description?: string;
  amenities_json?: string[];
}

export default function ListingsPage() {
  const [items, setItems] = useState<Listing[]>([]);
  const [q, setQ] = useState("");
  const [district, setDistrict] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Listing | null>(null);
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);
  const [form, setForm] = useState({
    visitor_name: "",
    visitor_phone: "",
    visitor_email: "",
    preferred_time: "",
    message: "",
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (district) params.set("district", district);
      const data = await apiFetch<Listing[]>(`/api/public/listings?${params.toString()}`);
      setItems(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chưa tải được danh sách phòng trống.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setBookingMsg(null);
    try {
      const iso = form.preferred_time
        ? new Date(form.preferred_time).toISOString()
        : new Date(Date.now() + 86400000).toISOString();
      await apiFetch("/api/public/bookings", {
        method: "POST",
        body: JSON.stringify({
          room_id: selected.id,
          visitor_name: form.visitor_name,
          visitor_phone: form.visitor_phone,
          visitor_email: form.visitor_email || null,
          preferred_time: iso,
          message: form.message || null,
        }),
      });
      setBookingMsg("Đã gửi lịch hẹn xem phòng. Chủ nhà sẽ liên hệ xác nhận sớm nhất.");
      setForm({
        visitor_name: "",
        visitor_phone: "",
        visitor_email: "",
        preferred_time: "",
        message: "",
      });
    } catch (err) {
      setBookingMsg(err instanceof Error ? err.message : "Không gửi được lịch hẹn.");
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors">
      <header className="sticky top-0 z-20 bg-[var(--bg-canvas)]/90 backdrop-blur-md border-b border-[var(--border-hairline)]">
        <div className="max-w-6xl mx-auto px-5 h-[68px] flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Trang chủ</span>
          </Link>
          <span className="text-[16px] font-semibold text-[var(--ink-primary)]">
            Phòng trọ đang trống
          </span>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/login"
              className="h-9 px-3.5 btn-secondary text-[13px] inline-flex items-center"
            >
              Đăng nhập
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-8 space-y-6">
        {/* Clean Search Bar */}
        <div className="surface-card p-3.5 flex flex-col sm:flex-row gap-2.5">
          <div className="flex items-center gap-2.5 flex-1 h-10 px-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
            <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
              placeholder="Tìm theo mã phòng, tên khu trọ..."
              className="flex-1 bg-transparent text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
          </div>
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="h-10 px-3.5 text-[13px] input-field"
          >
            <option value="">Tất cả khu vực</option>
            <option value="Quận 7">Quận 7</option>
            <option value="TP. Thủ Đức">TP. Thủ Đức</option>
          </select>
          <button onClick={load} className="h-10 px-5 btn-primary text-[13px]">
            Tìm phòng
          </button>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-2xl bg-amber-500/12 border border-amber-500/25 text-amber-800 dark:text-amber-200 text-[13px]">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-[13.5px] text-[var(--ink-muted)]">Đang tải danh sách phòng trống...</p>
        ) : items.length === 0 ? (
          <div className="surface-card py-14 text-center">
            <p className="text-[14px] text-[var(--ink-secondary)]">
              Không có phòng trống phù hợp bộ lọc hiện tại.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((room) => (
              <article
                key={room.id}
                className="surface-card overflow-hidden flex flex-col transition-colors hover:border-[var(--border-strong)]"
              >
                {/* Airbnb-Inspired Clean Architectural Header Card */}
                <div className="h-36 p-4 flex flex-col justify-between bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] relative">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#7BC539]" />
                      Phòng {room.room_code} · Còn trống
                    </span>
                    <span className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                      {room.area_sqm} m²
                    </span>
                  </div>
                  <div>
                    <p className="text-[22px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums">
                      {formatVND(room.base_price)}
                      <span className="text-[12px] font-normal text-[var(--ink-muted)]">
                        /tháng
                      </span>
                    </p>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                      {room.listing_title || `${room.property_name} · Phòng ${room.room_code}`}
                    </h3>
                    <p className="text-[12.5px] text-[var(--ink-secondary)] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
                      <span className="truncate">
                        {room.address}
                        {room.district ? `, ${room.district}` : ""}
                      </span>
                    </p>
                    <p className="text-[12.5px] text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">
                      {room.listing_description || "Phòng sạch thoáng, đầy đủ nội thất cơ bản."}
                    </p>

                    <div className="flex items-center gap-4 text-[12px] text-[var(--ink-muted)] pt-1 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Maximize2 className="w-3.5 h-3.5" />
                        {room.area_sqm} m²
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        Tối đa {room.max_occupants} người
                      </span>
                    </div>

                    {Array.isArray(room.amenities_json) && room.amenities_json.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {room.amenities_json.slice(0, 4).map((a) => (
                          <span
                            key={a}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      setSelected(room);
                      setBookingMsg(null);
                    }}
                    className="w-full h-10 btn-primary text-[13px] inline-flex items-center justify-center gap-2"
                  >
                    <CalendarClock className="w-4 h-4" />
                    <span>Đặt lịch xem phòng</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <AnimatePresence>
        {selected && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ backgroundColor: "var(--scrim)" }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="surface-card w-full max-w-md p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                  Đặt lịch xem phòng {selected.room_code}
                </h2>
                <button
                  onClick={() => setSelected(null)}
                  className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {bookingMsg ? (
                <div className="p-4 rounded-xl bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)] text-[13px] font-medium">
                  {bookingMsg}
                </div>
              ) : (
                <form onSubmit={submitBooking} className="space-y-3">
                  <input
                    required
                    placeholder="Họ và tên"
                    value={form.visitor_name}
                    onChange={(e) => setForm({ ...form, visitor_name: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field"
                  />
                  <input
                    required
                    placeholder="Số điện thoại liên hệ"
                    value={form.visitor_phone}
                    onChange={(e) => setForm({ ...form, visitor_phone: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                  />
                  <input
                    type="email"
                    placeholder="Email (không bắt buộc)"
                    value={form.visitor_email}
                    onChange={(e) => setForm({ ...form, visitor_email: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field"
                  />
                  <input
                    type="datetime-local"
                    required
                    value={form.preferred_time}
                    onChange={(e) => setForm({ ...form, preferred_time: e.target.value })}
                    className="w-full h-10 px-3 text-[13px] input-field"
                  />
                  <textarea
                    rows={2}
                    placeholder="Ghi chú thêm cho chủ trọ..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full p-3 text-[13px] input-field resize-none"
                  />
                  <button type="submit" className="w-full h-10 btn-primary text-[13px]">
                    Xác nhận đặt lịch
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
