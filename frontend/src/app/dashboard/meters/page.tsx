"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  Loader2,
  Plus,
  Rows2,
  Rows3,
  Save,
  Sparkles,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { currentMonthYM, formatVND } from "@/lib/format";

interface Room {
  id: string;
  room_code: string;
}

interface MeterRow {
  id: string;
  room_id: string;
  room_code?: string;
  meter_type: string;
  billing_month: string;
  old_reading: number;
  new_reading: number;
  consumption: number;
  unit_price: number;
  total_amount: number;
  is_anomaly: boolean;
  anomaly_reason?: string | null;
}

interface DraftEdit {
  old_reading: string;
  new_reading: string;
  unit_price: string;
}

export default function MetersPage() {
  const [meters, setMeters] = useState<MeterRow[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [month, setMonth] = useState(currentMonthYM());
  const [typeFilter, setTypeFilter] = useState<"all" | "electric" | "water">("all");
  const [density, setDensity] = useState<"compact" | "comfortable">("compact");
  const [drafts, setDrafts] = useState<Record<string, DraftEdit>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [scanLoading, setScanLoading] = useState(false);
  const [scanNote, setScanNote] = useState<string | null>(null);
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

  const cellRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const load = () => {
    apiFetch<MeterRow[]>(`/api/meters?billing_month=${month}`)
      .then((rows) => {
        setMeters(rows);
        setDrafts({});
      })
      .catch(() => {});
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

  const filtered = useMemo(
    () =>
      typeFilter === "all" ? meters : meters.filter((m) => m.meter_type === typeFilter),
    [meters, typeFilter]
  );

  const dirtyIds = Object.keys(drafts);

  const getDraft = (row: MeterRow): DraftEdit =>
    drafts[row.id] ?? {
      old_reading: String(row.old_reading),
      new_reading: String(row.new_reading),
      unit_price: String(row.unit_price || (row.meter_type === "electric" ? 3800 : 20000)),
    };

  const updateCell = (row: MeterRow, field: keyof DraftEdit, value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [row.id]: {
        ...getDraft(row),
        [field]: value,
      },
    }));
  };

  const saveRow = async (row: MeterRow) => {
    const d = drafts[row.id];
    if (!d) return;
    const oldVal = Number(d.old_reading);
    const newVal = Number(d.new_reading);
    const unitVal = Number(d.unit_price);
    if (Number.isNaN(oldVal) || Number.isNaN(newVal) || newVal < oldVal) {
      setToastMsg(`Phòng ${row.room_code}: Số mới không được nhỏ hơn số cũ.`);
      return;
    }
    setSavingId(row.id);
    try {
      const updated = await apiFetch<MeterRow>("/api/meters", {
        method: "POST",
        body: JSON.stringify({
          room_id: row.room_id,
          meter_type: row.meter_type,
          billing_month: row.billing_month,
          old_reading: oldVal,
          new_reading: newVal,
          unit_price: unitVal,
        }),
      });
      setMeters((prev) =>
        prev.map((m) => (m.id === row.id ? { ...updated, room_code: row.room_code } : m))
      );
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[row.id];
        return next;
      });
      setToastMsg(`Đã cập nhật chỉ số phòng ${row.room_code}.`);
      setTimeout(() => setToastMsg(null), 2600);
    } catch (e) {
      setToastMsg(e instanceof Error ? e.message : "Không lưu được chỉ số.");
    } finally {
      setSavingId(null);
    }
  };

  const saveAllDirty = async () => {
    if (dirtyIds.length === 0) return;
    setSavingAll(true);
    try {
      for (const id of dirtyIds) {
        const row = meters.find((m) => m.id === id);
        if (row) await saveRow(row);
      }
    } finally {
      setSavingAll(false);
    }
  };

  // Excel-like Enter (jump down same col) & Tab navigation
  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIndex: number,
    colIndex: number,
    row: MeterRow
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      void saveRow(row);
      const nextRow = filtered[rowIndex + 1];
      if (nextRow) {
        const nextKey = `${nextRow.id}-${colIndex}`;
        cellRefs.current[nextKey]?.focus();
        cellRefs.current[nextKey]?.select();
      }
    } else if (e.key === "ArrowDown") {
      const nextRow = filtered[rowIndex + 1];
      if (nextRow) {
        e.preventDefault();
        cellRefs.current[`${nextRow.id}-${colIndex}`]?.focus();
      }
    } else if (e.key === "ArrowUp") {
      const prevRow = filtered[rowIndex - 1];
      if (prevRow) {
        e.preventDefault();
        cellRefs.current[`${prevRow.id}-${colIndex}`]?.focus();
      }
    }
  };

  const handlePhotoScan = async (file: File) => {
    setScanLoading(true);
    setScanNote(null);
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
          setScanNote(data.message || "Chưa đọc được số từ ảnh đồng hồ này.");
        } else {
          setForm((f) => ({
            ...f,
            new_reading: String(data.reading),
            ocr_confidence: data.confidence,
            ocr_raw_value: String(data.reading),
          }));
          setScanNote(`Đã nhận diện chỉ số: ${data.reading} (độ chính xác ${data.confidence}%).`);
        }
      } catch {
        setScanNote("Không thể kết nối dịch vụ đọc ảnh lúc này.");
      } finally {
        setScanLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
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
      setScanNote(null);
      load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Lỗi ghi chỉ số");
    }
  };

  const totalAmount = useMemo(
    () =>
      filtered.reduce((sum, r) => {
        const d = getDraft(r);
        const diff = Math.max(0, Number(d.new_reading) - Number(d.old_reading));
        const amt = drafts[r.id] ? Math.round(diff * Number(d.unit_price || 0)) : Number(r.total_amount);
        return sum + amt;
      }, 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtered, drafts]
  );

  const anomalyCount = filtered.filter((m) => m.is_anomaly).length;
  const rowH = density === "compact" ? "h-[38px]" : "h-[52px]";
  const cellPad = density === "compact" ? "px-3 py-1.5" : "px-4 py-3";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Bảng chỉ số điện nước
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Gõ trực tiếp số cũ, số mới vào từng ô — nhấn Tab hoặc Enter để nhảy ô và tự động tính tiền.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dirtyIds.length > 0 && (
            <button
              type="button"
              disabled={savingAll}
              onClick={saveAllDirty}
              className="h-10 px-4 rounded-xl bg-[#69B82F] hover:bg-[#5AA622] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              {savingAll ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Lưu {dirtyIds.length} thay đổi</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="h-10 px-4 btn-primary text-[13px] inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Chụp ảnh / Thêm dòng</span>
          </button>
        </div>
      </div>

      {/* Spreadsheet Toolbar */}
      <div className="surface-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="h-9 px-3 text-[13px] input-field tabular-nums"
          />
          <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-hairline)]">
            {[
              { id: "all", label: "Tất cả" },
              { id: "electric", label: "Điện (kWh)" },
              { id: "water", label: "Nước (m³)" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id as "all" | "electric" | "water")}
                className={`h-8 px-3 rounded-lg text-[12px] font-medium transition-colors ${
                  typeFilter === t.id
                    ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-2xs"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-[12px] text-[var(--ink-secondary)] tabular-nums">
            <span>
              Tổng kỳ này:{" "}
              <strong className="text-[var(--ink-primary)]">{formatVND(totalAmount)}</strong>
            </span>
            {anomalyCount > 0 && (
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                {anomalyCount} cảnh báo
              </span>
            )}
          </div>

          {/* Compact / Comfortable Toggle (Constraint #3) */}
          <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setDensity("compact")}
              className={`h-8 px-2.5 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                density === "compact"
                  ? "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                  : "text-[var(--ink-secondary)]"
              }`}
            >
              <Rows3 className="w-3.5 h-3.5" />
              <span>Gọn</span>
            </button>
            <button
              type="button"
              onClick={() => setDensity("comfortable")}
              className={`h-8 px-2.5 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                density === "comfortable"
                  ? "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                  : "text-[var(--ink-secondary)]"
              }`}
            >
              <Rows2 className="w-3.5 h-3.5" />
              <span>Thoáng</span>
            </button>
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-[var(--accent-lime-soft)] border border-[#8AD046]/30 text-[var(--accent-lime-ink)] text-[12.5px] font-medium flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* True Operational Spreadsheet Data Grid */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto max-h-[600px]">
          <table className="w-full border-collapse text-[13px]">
            <thead className="sticky top-0 z-20 bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              <tr className="h-[38px]">
                <th className="sticky left-0 z-30 bg-[var(--bg-subtle)] px-3.5 text-left font-semibold border-b border-r border-[var(--grid-line)] w-[110px]">
                  Mã phòng
                </th>
                <th className="px-3 text-left font-semibold border-b border-r border-[var(--grid-line)] w-[120px]">
                  Loại đồng hồ
                </th>
                <th className="px-3 text-right font-semibold border-b border-r border-[var(--grid-line)] w-[120px]">
                  Số cũ
                </th>
                <th className="px-3 text-right font-semibold border-b border-r border-[var(--grid-line)] w-[120px]">
                  Số mới
                </th>
                <th className="px-3 text-right font-semibold border-b border-r border-[var(--grid-line)] w-[100px]">
                  Tiêu thụ
                </th>
                <th className="px-3 text-right font-semibold border-b border-r border-[var(--grid-line)] w-[120px]">
                  Đơn giá
                </th>
                <th className="px-3 text-right font-semibold border-b border-r border-[var(--grid-line)] w-[140px]">
                  Thành tiền
                </th>
                <th className="px-3 text-left font-semibold border-b border-r border-[var(--grid-line)]">
                  Kiểm tra bất thường
                </th>
                <th className="px-3 text-center font-semibold border-b border-[var(--grid-line)] w-[80px]">
                  Lưu
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m, rIdx) => {
                const d = getDraft(m);
                const isDirty = Boolean(drafts[m.id]);
                const oldNum = Number(d.old_reading);
                const newNum = Number(d.new_reading);
                const priceNum = Number(d.unit_price);
                const invalid = newNum < oldNum;
                const liveConsumption = invalid ? 0 : Math.max(0, newNum - oldNum);
                const liveTotal = isDirty
                  ? Math.round(liveConsumption * (Number.isFinite(priceNum) ? priceNum : 0))
                  : Number(m.total_amount);

                return (
                  <tr
                    key={m.id}
                    className={`${rowH} transition-colors ${
                      m.is_anomaly
                        ? "bg-rose-500/[0.06] hover:bg-rose-500/[0.1]"
                        : isDirty
                        ? "bg-[#8AD046]/[0.08]"
                        : "hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <td
                      className={`sticky left-0 z-10 ${cellPad} font-semibold text-[var(--ink-primary)] border-b border-r border-[var(--grid-line)] ${
                        m.is_anomaly ? "bg-[#FDF2F4] dark:bg-[#23181A]" : "bg-[var(--bg-surface)]"
                      }`}
                    >
                      Phòng {m.room_code}
                    </td>

                    <td className={`${cellPad} border-b border-r border-[var(--grid-line)] text-[var(--ink-secondary)]`}>
                      {m.meter_type === "electric" ? "Điện (kWh)" : "Nước (m³)"}
                    </td>

                    {/* Inline Editable Cell 0: Số cũ */}
                    <td className="p-0 border-b border-r border-[var(--grid-line)]">
                      <input
                        ref={(el) => {
                          cellRefs.current[`${m.id}-0`] = el;
                        }}
                        type="number"
                        value={d.old_reading}
                        onChange={(e) => updateCell(m, "old_reading", e.target.value)}
                        onKeyDown={(e) => handleCellKeyDown(e, rIdx, 0, m)}
                        className={`w-full ${rowH} px-3 text-right tabular-nums bg-transparent text-[var(--ink-primary)] focus:outline-none focus:bg-[var(--accent-lime-soft)] focus:ring-2 focus:ring-inset focus:ring-[#8AD046]`}
                      />
                    </td>

                    {/* Inline Editable Cell 1: Số mới */}
                    <td className="p-0 border-b border-r border-[var(--grid-line)]">
                      <input
                        ref={(el) => {
                          cellRefs.current[`${m.id}-1`] = el;
                        }}
                        type="number"
                        value={d.new_reading}
                        onChange={(e) => updateCell(m, "new_reading", e.target.value)}
                        onKeyDown={(e) => handleCellKeyDown(e, rIdx, 1, m)}
                        className={`w-full ${rowH} px-3 text-right tabular-nums font-semibold bg-transparent focus:outline-none focus:ring-2 focus:ring-inset ${
                          invalid
                            ? "text-rose-600 focus:ring-rose-500 bg-rose-500/10"
                            : "text-[var(--ink-primary)] focus:bg-[var(--accent-lime-soft)] focus:ring-[#8AD046]"
                        }`}
                      />
                    </td>

                    <td
                      className={`${cellPad} text-right tabular-nums font-medium border-b border-r border-[var(--grid-line)] text-[var(--ink-primary)]`}
                    >
                      {liveConsumption}
                    </td>

                    {/* Inline Editable Cell 2: Đơn giá */}
                    <td className="p-0 border-b border-r border-[var(--grid-line)]">
                      <input
                        ref={(el) => {
                          cellRefs.current[`${m.id}-2`] = el;
                        }}
                        type="number"
                        value={d.unit_price}
                        onChange={(e) => updateCell(m, "unit_price", e.target.value)}
                        onKeyDown={(e) => handleCellKeyDown(e, rIdx, 2, m)}
                        className={`w-full ${rowH} px-3 text-right tabular-nums bg-transparent text-[var(--ink-secondary)] focus:outline-none focus:bg-[var(--accent-lime-soft)] focus:ring-2 focus:ring-inset focus:ring-[#8AD046]`}
                      />
                    </td>

                    <td
                      className={`${cellPad} text-right tabular-nums font-semibold border-b border-r border-[var(--grid-line)] text-[var(--ink-primary)]`}
                    >
                      {formatVND(liveTotal)}
                    </td>

                    <td className={`${cellPad} border-b border-r border-[var(--grid-line)]`}>
                      {m.is_anomaly ? (
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-rose-600 dark:text-rose-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          Tăng cao so với kỳ trước
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--accent-lime-ink)] font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#8AD046]" />
                          Bình thường
                        </span>
                      )}
                    </td>

                    <td className="px-2 text-center border-b border-[var(--grid-line)]">
                      {isDirty ? (
                        <button
                          type="button"
                          disabled={invalid || savingId === m.id}
                          onClick={() => void saveRow(m)}
                          className="h-7 px-2.5 rounded-lg bg-[#69B82F] hover:bg-[#5AA622] text-white text-[11.5px] font-semibold disabled:opacity-40 transition-colors"
                        >
                          {savingId === m.id ? "..." : "Lưu"}
                        </button>
                      ) : (
                        <span className="text-[11px] text-[var(--ink-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[13px] text-[var(--ink-muted)]">
                    Chưa có chỉ số điện nước trong tháng {month}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Photo Meter Scan Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "var(--scrim)" }}
        >
          <div className="surface-card w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                Ghi chỉ số mới & Chụp ảnh đồng hồ
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-3">
              <select
                value={form.room_id}
                onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                className="w-full h-10 px-3 text-[13px] input-field"
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Phòng {r.room_code}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={form.meter_type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      meter_type: e.target.value,
                      unit_price: e.target.value === "electric" ? "3800" : "20000",
                    })
                  }
                  className="h-10 px-3 text-[13px] input-field"
                >
                  <option value="electric">Điện (kWh)</option>
                  <option value="water">Nước (m³)</option>
                </select>
                <input
                  type="month"
                  value={form.billing_month}
                  onChange={(e) => setForm({ ...form, billing_month: e.target.value })}
                  className="h-10 px-3 text-[13px] input-field tabular-nums"
                />
              </div>

              <label className="flex items-center justify-center gap-2 p-3.5 rounded-xl border border-dashed border-[#8AD046]/60 bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)] text-[12.5px] font-semibold cursor-pointer hover:opacity-90 transition-opacity">
                <Camera className="w-4 h-4" />
                <span>
                  {scanLoading
                    ? "Đang đọc số từ ảnh đồng hồ..."
                    : "Chụp hoặc tải ảnh đồng hồ để tự điền số mới"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handlePhotoScan(f);
                  }}
                />
              </label>

              {scanNote && (
                <p className="text-[12px] p-3 rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-primary)] flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-[#69B82F] shrink-0 mt-0.5" />
                  <span>{scanNote}</span>
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  required
                  placeholder="Chỉ số cũ"
                  value={form.old_reading}
                  onChange={(e) => setForm({ ...form, old_reading: e.target.value })}
                  className="h-10 px-3 text-[13px] input-field tabular-nums"
                />
                <input
                  type="number"
                  required
                  placeholder="Chỉ số mới"
                  value={form.new_reading}
                  onChange={(e) => setForm({ ...form, new_reading: e.target.value })}
                  className="h-10 px-3 text-[13px] input-field tabular-nums"
                />
              </div>

              <input
                type="number"
                required
                placeholder="Đơn giá (đ)"
                value={form.unit_price}
                onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
              />

              {form.meter_type === "electric" && (
                <label className="flex items-center gap-2 text-[12.5px] text-[var(--ink-secondary)]">
                  <input
                    type="checkbox"
                    checked={form.use_tiered_evn}
                    onChange={(e) => setForm({ ...form, use_tiered_evn: e.target.checked })}
                    className="rounded"
                  />
                  Áp dụng biểu giá điện bậc thang sinh hoạt (6 bậc)
                </label>
              )}

              <button type="submit" className="w-full h-10 btn-primary text-[13px]">
                Lưu chỉ số
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
