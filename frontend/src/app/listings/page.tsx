"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, CalendarClock, MapPin, Search, Users, Maximize2, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";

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
      setError(e instanceof Error ? e.message : "Chưa kết nối được Backend Rust (cổng 8080).");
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
      setBookingMsg("Đặt lịch xem phòng thành công! Chủ trọ đã nhận thông báo thời gian thực.");
      setForm({ visitor_name: "", visitor_phone: "", visitor_email: "", preferred_time: "", message: "" });
    } catch (err) {
      setBookingMsg(err instanceof Error ? err.message : "Không gửi được lịch hẹn.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600">
            <ArrowLeft className="w-4 h-4" />
            Trang chủ
          </Link>
          <span className="font-bold text-slate-900">Phòng trọ đang trống</span>
          <Link href="/login" className="text-sm font-semibold text-indigo-600 hover:underline">
            Đăng nhập
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 lg:px-6 py-8">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs mb-6 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo mã phòng, tên khu trọ..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
          >
            <option value="">Tất cả khu vực</option>
            <option value="Quận 7">Quận 7</option>
            <option value="TP. Thủ Đức">TP. Thủ Đức</option>
          </select>
          <button
            onClick={load}
            className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition"
          >
            Tìm phòng
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Đang tải danh sách phòng trống...</p>
        ) : items.length === 0 ? (
          <div className="text-center py-14 bg-white rounded-2xl border border-slate-200">
            <p className="text-slate-500 text-sm">Không có phòng trống phù hợp bộ lọc hiện tại.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((room) => (
              <motion.div
                key={room.id}
                whileHover={{ y: -3 }}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col"
              >
                <div className="h-36 bg-gradient-to-br from-indigo-500 to-sky-500 p-4 flex flex-col justify-between text-white">
                  <span className="self-start text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur">
                    Phòng {room.room_code} • Còn trống
                  </span>
                  <p className="text-xl font-bold">{formatVND(room.base_price)}/tháng</p>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="font-bold text-slate-900">
                    {room.listing_title || `${room.property_name} - ${room.room_code}`}
                  </h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {room.address}
                    {room.district ? `, ${room.district}` : ""}
                  </p>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2">
                    {room.listing_description || "Phòng sạch đẹp, đầy đủ tiện nghi."}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-slate-500 mt-3">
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
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {room.amenities_json.slice(0, 4).map((a) => (
                        <span key={a} className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          {a}
                        </span>
                      ))}
                    </div>
                  )}
                  <button
                    onClick={() => {
                      setSelected(room);
                      setBookingMsg(null);
                    }}
                    className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition"
                  >
                    <CalendarClock className="w-4 h-4" />
                    Đặt lịch xem phòng
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <AnimatePresence>
        {selected && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-lg">Đặt lịch xem phòng {selected.room_code}</h2>
                <button onClick={() => setSelected(null)} className="p-1 text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {bookingMsg ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                  {bookingMsg}
                </div>
              ) : (
                <form onSubmit={submitBooking} className="space-y-3">
                  <input
                    required
                    placeholder="Họ và tên"
                    value={form.visitor_name}
                    onChange={(e) => setForm({ ...form, visitor_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                  <input
                    required
                    placeholder="Số điện thoại liên hệ"
                    value={form.visitor_phone}
                    onChange={(e) => setForm({ ...form, visitor_phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                  <input
                    type="email"
                    placeholder="Email (không bắt buộc)"
                    value={form.visitor_email}
                    onChange={(e) => setForm({ ...form, visitor_email: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                  <input
                    type="datetime-local"
                    required
                    value={form.preferred_time}
                    onChange={(e) => setForm({ ...form, preferred_time: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                  <textarea
                    rows={2}
                    placeholder="Ghi chú thêm cho chủ trọ..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
                  >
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
