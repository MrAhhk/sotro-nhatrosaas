"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Users, Maximize2, CheckCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatVND, ROOM_STATUS_META } from "@/lib/format";

interface Property { id: string; name: string; address: string; }
interface Floor { id: string; floor_number: number; name: string; layout_width: number; layout_height: number; }
interface Room { id: string; room_code: string; area_sqm: number; base_price: number; max_occupants: number; status: string; pos_x: number; pos_y: number; width: number; height: number; amenities_json?: string[]; }

export default function FloorPlanPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedProp, setSelectedProp] = useState<string>("");
  const [floors, setFloors] = useState<Floor[]>([]);
  const [selectedFloor, setSelectedFloor] = useState<string>("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Property[]>("/api/properties").then((list) => { setProperties(list); if (list.length > 0) setSelectedProp(list[0].id); }).catch((e) => setError(e instanceof Error ? e.message : "Chưa kết nối được API."));
  }, []);

  useEffect(() => {
    if (!selectedProp) return;
    apiFetch<Floor[]>(`/api/properties/${selectedProp}/floors`).then((list) => { setFloors(list); if (list.length > 0) setSelectedFloor(list[0].id); }).catch(() => {});
  }, [selectedProp]);

  useEffect(() => {
    if (!selectedProp || !selectedFloor) return;
    apiFetch<Room[]>(`/api/rooms?property_id=${selectedProp}&floor_id=${selectedFloor}`).then(setRooms).catch(() => {});
  }, [selectedProp, selectedFloor]);

  const changeStatus = async (roomId: string, status: string) => {
    const updated = await apiFetch<Room>(`/api/rooms/${roomId}`, { method: "PATCH", body: JSON.stringify({ status }) });
    setRooms((prev) => prev.map((r) => (r.id === roomId ? updated : r)));
    setActiveRoom(updated);
  };

  const curFloor = floors.find((f) => f.id === selectedFloor);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sơ đồ phòng trọ theo tầng</h1>
          <p className="text-sm text-slate-500">Bản đồ SVG tương tác theo thời gian thực — bấm vào từng phòng để xem chi tiết & cập nhật trạng thái.</p>
        </div>
        <select value={selectedProp} onChange={(e) => setSelectedProp(e.target.value)} className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-white font-medium">
          {properties.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
        </select>
      </div>
      {error && <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">{error}</div>}
      <div className="flex flex-wrap items-center gap-2">
        {floors.map((f) => (
          <button key={f.id} onClick={() => setSelectedFloor(f.id)} className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${selectedFloor === f.id ? "bg-indigo-600 text-white shadow-sm" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>{f.name}</button>
        ))}
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 lg:p-6 overflow-x-auto">
        <svg viewBox={`0 0 ${curFloor?.layout_width || 900} ${curFloor?.layout_height || 360}`} className="w-full min-w-[680px] h-auto">
          <rect x="20" y="20" width={(curFloor?.layout_width || 900) - 40} height={(curFloor?.layout_height || 360) - 40} rx="18" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="6 6" />
          <text x="45" y="46" fontSize="13" fill="#64748b" fontWeight="600">Hành lang / Mặt bằng {curFloor?.name || ""}</text>
          {rooms.map((r) => {
            const meta = ROOM_STATUS_META[r.status] || ROOM_STATUS_META.available;
            const isSelected = activeRoom?.id === r.id;
            return (
              <g key={r.id} onClick={() => setActiveRoom(r)} className="cursor-pointer transition-opacity hover:opacity-90">
                <rect x={r.pos_x} y={r.pos_y + 20} width={r.width} height={r.height} rx="14" fill={meta.fill} stroke={isSelected ? "#0f172a" : meta.stroke} strokeWidth={isSelected ? "3.5" : "2"} />
                <text x={r.pos_x + 18} y={r.pos_y + 52} fontSize="18" fontWeight="800" fill={meta.text}>Phòng {r.room_code}</text>
                <text x={r.pos_x + 18} y={r.pos_y + 78} fontSize="13" fontWeight="600" fill="#334155">{formatVND(r.base_price)}/tháng</text>
                <text x={r.pos_x + 18} y={r.pos_y + 100} fontSize="12" fill="#475569">{r.area_sqm} m² • Tối đa {r.max_occupants} người</text>
                <rect x={r.pos_x + 18} y={r.pos_y + 116} width="122" height="26" rx="13" fill={meta.stroke} />
                <text x={r.pos_x + 79} y={r.pos_y + 133} fontSize="11" fontWeight="700" fill="#ffffff" textAnchor="middle">{meta.label}</text>
              </g>
            );
          })}
        </svg>
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-4 text-xs">
          {Object.entries(ROOM_STATUS_META).map(([k, v]) => (
            <span key={k} className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
              <span className="w-3 h-3 rounded-sm border" style={{ backgroundColor: v.fill, borderColor: v.stroke }} />{v.label}
            </span>
          ))}
        </div>
      </div>
      <AnimatePresence>
        {activeRoom && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setActiveRoom(null)} className="fixed inset-0 bg-slate-900/40 z-40" />
            <motion.div initial={{ x: 400 }} animate={{ x: 0 }} exit={{ x: 400 }} transition={{ type: "spring", damping: 28, stiffness: 280 }} className="fixed top-0 right-0 bottom-0 w-full max-w-sm bg-white shadow-2xl z-50 p-6 flex flex-col">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div><h2 className="text-xl font-bold text-slate-900">Phòng {activeRoom.room_code}</h2><p className="text-sm text-indigo-600 font-semibold">{formatVND(activeRoom.base_price)}/tháng</p></div>
                <button onClick={() => setActiveRoom(null)} className="p-2 rounded-xl hover:bg-slate-100"><X className="w-5 h-5" /></button>
              </div>
              <div className="py-5 space-y-4 flex-1 overflow-y-auto">
                <div className="flex gap-4 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5"><Maximize2 className="w-4 h-4 text-slate-400" />{activeRoom.area_sqm} m²</span>
                  <span className="inline-flex items-center gap-1.5"><Users className="w-4 h-4 text-slate-400" />Tối đa {activeRoom.max_occupants} người</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(ROOM_STATUS_META).map(([statusKey, meta]) => (
                    <button key={statusKey} onClick={() => changeStatus(activeRoom.id, statusKey)} className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border transition ${activeRoom.status === statusKey ? `${meta.badge} ring-2 ring-offset-1 ring-slate-300` : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                      {meta.label}{activeRoom.status === statusKey && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
