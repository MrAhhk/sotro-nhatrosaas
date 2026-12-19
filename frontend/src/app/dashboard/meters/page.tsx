"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Camera, Plus, Sparkles, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { currentMonthYM, formatVND } from "@/lib/format";

interface Room {
  id: string;
  room_code: string;
}

interface MeterRow {
  id: string;
  room_code?: string;
  meter_type: string;
  billing_month: string;
  old_reading: number;
  new_reading: number;
  consumption: number;
  total_amount: number;
  is_anomaly: boolean;
  anomaly_reason?: string | null;
}

export default function MetersPage() {
  const [meters, setMeters] = useState<MeterRow[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [month, setMonth] = useState(currentMonthYM());
  const [showModal, setShowModal] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrNote, setOcrNote] = useState<string | null>(null);
  const [form, setForm] = useState({
    room_id: "",
    meter_type: "electric",
    billing_month: currentMonthYM(),
    old_reading: "",
    new_reading: "",
    unit_price: "3800",
    use_tiered_evn: false,
    ocr_confidence: 0,
    ocr_raw_value: "",
  });

  const load = () => {
    apiFetch<MeterRow[]>(`/api/meters?billing_month=${month}`).then(setMeters).catch(() => {});
  };

  useEffect(() => {
    apiFetch<Room[]>("/api/rooms")
      .then((list) => {
        setRooms(list);
        if (list.length > 0) setForm((f) => ({ ...f, room_id: f.room_id || list[0].id }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [month]);

  const handleOcrUpload = async (file: File) => {
    setOcrLoading(true);
    setOcrNote(null);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch("/api/ai/ocr", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: reader.result,
            meterType: form.meter_type,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setOcrNote(data.message || "Chưa cấu hình GEMINI_API_KEY để chạy OCR AI.");
        } else {
          setForm((f) => ({
            ...f,
            new_reading: String(data.reading),
            ocr_confidence: data.confidence,
            ocr_raw_value: String(data.reading),
          }));
          setOcrNote(`AI OCR đọc được: ${data.reading} (Độ tin cậy: ${data.confidence}%). ${data.note || ""}`);
        }
      } catch {
        setOcrNote("Lỗi kết nối tới /api/ai/ocr.");
      } finally {
        setOcrLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/meters", {
        method: "POST",
        body: JSON.stringify({
          room_id: form.room_id,
          meter_type: form.meter_type,
          billing_month: form.billing_month,
          old_reading: Number(form.old_reading),
          new_reading: Number(form.new_reading),
          unit_price: Number(form.unit_price),
          use_tiered_evn: form.use_tiered_evn,
          ocr_raw_value: form.ocr_raw_value || null,
          ocr_confidence: form.ocr_confidence || null,
        }),
      });
      setShowModal(false);
      load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Lỗi ghi chỉ số");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Chỉ số Điện Nước & AI OCR</h1>
          <p className="text-sm text-slate-500">
            Tự động đọc ảnh đồng hồ bằng Gemini Flash Vision & phát hiện bất thường bằng Rust `augurs-outlier`.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
          />
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" />
            Ghi chỉ số / Quét OCR
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Phòng</th>
              <th className="px-4 py-3 text-left">Loại</th>
              <th className="px-4 py-3 text-right">Số cũ</th>
              <th className="px-4 py-3 text-right">Số mới</th>
              <th className="px-4 py-3 text-right">Tiêu thụ</th>
              <th className="px-4 py-3 text-right">Thành tiền</th>
              <th className="px-4 py-3 text-left">Cảnh báo AI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {meters.map((m) => (
              <tr key={m.id} className={m.is_anomaly ? "bg-rose-50/60" : "hover:bg-slate-50"}>
                <td className="px-4 py-3 font-bold">{m.room_code}</td>
                <td className="px-4 py-3">{m.meter_type === "electric" ? "Điện (kWh)" : "Nước (m³)"}</td>
                <td className="px-4 py-3 text-right">{m.old_reading}</td>
                <td className="px-4 py-3 text-right font-semibold">{m.new_reading}</td>
                <td className="px-4 py-3 text-right">{m.consumption}</td>
                <td className="px-4 py-3 text-right font-semibold">{formatVND(m.total_amount)}</td>
                <td className="px-4 py-3">
                  {m.is_anomaly ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 bg-rose-100 px-2.5 py-1 rounded-full">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {m.anomaly_reason || "Bất thường >30%"}
                    </span>
                  ) : (
                    <span className="text-xs text-emerald-700 font-medium">Bình thường</span>
                  )}
                </td>
              </tr>
            ))}
            {meters.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                  Chưa có chỉ số điện nước cho tháng {month}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg">Ghi chỉ số & Quét OCR AI</h2>
              <button onClick={() => setShowModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <select
                value={form.room_id}
                onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Phòng {r.room_code}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={form.meter_type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      meter_type: e.target.value,
                      unit_price: e.target.value === "electric" ? "3800" : "20000",
                    })
                  }
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                >
                  <option value="electric">Điện (kWh)</option>
                  <option value="water">Nước (m³)</option>
                </select>
                <input
                  type="month"
                  value={form.billing_month}
                  onChange={(e) => setForm({ ...form, billing_month: e.target.value })}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
              </div>

              <label className="flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/50 text-indigo-700 text-xs font-semibold cursor-pointer hover:bg-indigo-50">
                <Camera className="w-4 h-4" />
                {ocrLoading ? "Đang quét ảnh bằng Gemini Vision..." : "Tải ảnh đồng hồ để AI OCR tự đọc số"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleOcrUpload(f);
                  }}
                />
              </label>

              {ocrNote && (
                <p className="text-xs p-2.5 rounded-lg bg-slate-100 text-slate-700 flex items-start gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                  {ocrNote}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  placeholder="Chỉ số cũ"
                  value={form.old_reading}
                  onChange={(e) => setForm({ ...form, old_reading: e.target.value })}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
                <input
                  type="number"
                  required
                  placeholder="Chỉ số mới"
                  value={form.new_reading}
                  onChange={(e) => setForm({ ...form, new_reading: e.target.value })}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
              </div>
              <input
                type="number"
                required
                placeholder="Đơn giá (VND)"
                value={form.unit_price}
                onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
              {form.meter_type === "electric" && (
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={form.use_tiered_evn}
                    onChange={(e) => setForm({ ...form, use_tiered_evn: e.target.checked })}
                  />
                  Áp dụng biểu giá điện bậc thang EVN (6 bậc)
                </label>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
              >
                Lưu chỉ số & Kiểm tra bất thường
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
