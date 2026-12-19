"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  Maximize2,
  Plus,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";
import { useTheme } from "@/lib/theme-context";
import { useAssistant } from "@/lib/assistant-context";
import {
  FloorRoom,
  ProceduralFloorSvg,
  RoomHoverPayload,
} from "@/components/ProceduralFloorSvg";

interface Property {
  id: string;
  name: string;
  address: string;
}

interface Floor {
  id: string;
  floor_number: number;
  name: string;
  layout_width: number;
  layout_height: number;
}

const STATUS_OPTIONS = [
  { key: "available", label: "Phòng trống", dot: "bg-[#7BC539]" },
  { key: "occupied", label: "Đang thuê", dot: "bg-slate-400" },
  { key: "reserved", label: "Đã giữ chỗ", dot: "bg-[#F5A446]" },
  { key: "maintenance", label: "Đang bảo trì", dot: "bg-rose-500" },
];

export default function FloorPlanPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const { ask } = useAssistant();

  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedProp, setSelectedProp] = useState<string>("");
  const [floors, setFloors] = useState<Floor[]>([]);
  const [rooms, setRooms] = useState<FloorRoom[]>([]);
  const [focusedFloorId, setFocusedFloorId] = useState<string | null>(null);
  const [hoveredFloorIdx, setHoveredFloorIdx] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [hoverInfo, setHoverInfo] = useState<RoomHoverPayload | null>(null);
  const [activeRoom, setActiveRoom] = useState<FloorRoom | null>(null);
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dynamic Add Floor / Add Room Modals
  const [showAddFloor, setShowAddFloor] = useState(false);
  const [newFloorName, setNewFloorName] = useState("");
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [newRoomCode, setNewRoomCode] = useState("");
  const [newRoomFloorId, setNewRoomFloorId] = useState("");
  const [newRoomPrice, setNewRoomPrice] = useState("4500000");
  const [newRoomArea, setNewRoomArea] = useState("26");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    apiFetch<Property[]>("/api/properties")
      .then((list) => {
        setProperties(list);
        if (list.length > 0) setSelectedProp(list[0].id);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Chưa tải được danh sách khu trọ."));
  }, []);

  const loadBuilding = useCallback(async (propId: string) => {
    if (!propId) return;
    try {
      const [floorList, roomList] = await Promise.all([
        apiFetch<Floor[]>(`/api/properties/${propId}/floors`),
        apiFetch<FloorRoom[]>(`/api/rooms?property_id=${propId}`),
      ]);
      const sortedFloors = [...floorList].sort((a, b) => a.floor_number - b.floor_number);
      setFloors(sortedFloors);
      setRooms(roomList);
      setFocusedFloorId(null);
      setActiveRoom(null);
      setHoverInfo(null);
      if (sortedFloors.length > 0) {
        setNewRoomFloorId(sortedFloors[0].id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không tải được sơ đồ tầng.");
    }
  }, []);

  useEffect(() => {
    if (selectedProp) {
      void loadBuilding(selectedProp);
    }
  }, [selectedProp, loadBuilding]);

  const roomsByFloor = useMemo(() => {
    const map = new Map<string, FloorRoom[]>();
    for (const f of floors) map.set(f.id, []);
    for (const r of rooms) {
      const list = map.get(r.floor_id) ?? [];
      list.push(r);
      map.set(r.floor_id, list);
    }
    return map;
  }, [floors, rooms]);

  const focusedIdx = useMemo(
    () => (focusedFloorId ? floors.findIndex((f) => f.id === focusedFloorId) : -1),
    [floors, focusedFloorId]
  );

  // Dynamic Z-spacing formula from Visual Spec: clamp(34, 240 / max(N, 1), 68)
  const deltaZ = useMemo(() => {
    const n = Math.max(floors.length, 1);
    return Math.max(38, Math.min(72, Math.round(230 / n)));
  }, [floors.length]);

  const changeStatus = async (roomId: string, status: string) => {
    try {
      const updated = await apiFetch<FloorRoom>(`/api/rooms/${roomId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setRooms((prev) => prev.map((r) => (r.id === roomId ? updated : r)));
      setActiveRoom(updated);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Không cập nhật được trạng thái");
    }
  };

  const handleAddFloor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProp) return;
    setSaving(true);
    try {
      const nextNum = floors.length > 0 ? Math.max(...floors.map((f) => f.floor_number)) + 1 : 1;
      await apiFetch(`/api/properties/${selectedProp}/floors`, {
        method: "POST",
        body: JSON.stringify({
          floor_number: nextNum,
          name: newFloorName.trim() || `Tầng ${nextNum}`,
          layout_width: 900,
          layout_height: 440,
        }),
      });
      setNewFloorName("");
      setShowAddFloor(false);
      await loadBuilding(selectedProp);
    } finally {
      setSaving(false);
    }
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProp || !newRoomFloorId || !newRoomCode.trim()) return;
    setSaving(true);
    try {
      await apiFetch("/api/rooms", {
        method: "POST",
        body: JSON.stringify({
          property_id: selectedProp,
          floor_id: newRoomFloorId,
          room_code: newRoomCode.trim().toUpperCase(),
          base_price: Number(newRoomPrice) || 4000000,
          area_sqm: Number(newRoomArea) || 25,
          max_occupants: 2,
          status: "available",
          amenities_json: ["Máy lạnh", "WC riêng", "Wifi"],
        }),
      });
      setNewRoomCode("");
      setShowAddRoom(false);
      const keepFocus = focusedFloorId;
      await loadBuilding(selectedProp);
      if (keepFocus) setFocusedFloorId(keepFocus);
    } finally {
      setSaving(false);
    }
  };

  const isIsoMode = focusedFloorId === null;
  const totalOccupied = rooms.filter((r) => r.status === "occupied").length;
  const totalAvailable = rooms.filter((r) => r.status === "available").length;

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Sơ đồ tòa nhà
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            {isIsoMode
              ? `Góc nhìn tổng thể ${floors.length} tầng · bấm vào bất kỳ tầng nào để mở mặt bằng chi tiết.`
              : `Mặt bằng chi tiết ${floors[focusedIdx]?.name || ""} · rê chuột xem nhanh hoặc bấm vào từng phòng.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 h-10 px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            <Building2 className="w-4 h-4 text-[var(--ink-muted)]" />
            <select
              value={selectedProp}
              onChange={(e) => setSelectedProp(e.target.value)}
              className="bg-transparent text-[13px] font-medium text-[var(--ink-primary)] focus:outline-none"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id} className="bg-[var(--bg-surface)]">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowAddFloor(true)}
            className="h-10 px-3.5 btn-secondary text-[13px] inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm tầng</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (focusedFloorId) setNewRoomFloorId(focusedFloorId);
              setShowAddRoom(true);
            }}
            className="h-10 px-3.5 btn-primary text-[13px] inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm phòng</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-2xl bg-amber-500/12 border border-amber-500/25 text-amber-800 dark:text-amber-200 text-[13px]">
          {error}
        </div>
      )}

      {/* Toolbar: Floor Switcher + Status Filter Pills */}
      <div className="surface-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setFocusedFloorId(null);
              setHoverInfo(null);
            }}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12.5px] font-medium transition-colors ${
              isIsoMode
                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Tất cả {floors.length} tầng</span>
          </button>

          {floors.map((f) => {
            const count = roomsByFloor.get(f.id)?.length ?? 0;
            const active = focusedFloorId === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFocusedFloorId(f.id);
                  setHoverInfo(null);
                }}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12.5px] font-medium transition-colors ${
                  active
                    ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                    : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <span>{f.name}</span>
                <span className="opacity-70 text-[11px] tabular-nums">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`h-7 px-2.5 rounded-full text-[11.5px] font-medium transition-colors ${
              statusFilter === "all"
                ? "bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Tất cả ({rooms.length})
          </button>
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setStatusFilter(opt.key)}
              className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[11.5px] font-medium transition-colors ${
                statusFilter === opt.key
                  ? "bg-[var(--bg-subtle)] text-[var(--ink-primary)] ring-1 ring-[var(--border-strong)]"
                  : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Architectural Stage (Codrops Interactive3DMallMap Isometric Stack <-> Flat 2D Blueprint) */}
      <section className="surface-card relative overflow-hidden min-h-[540px] flex flex-col justify-between">
        {/* Top-left subtle stat bar */}
        <div className="px-5 pt-4 flex items-center justify-between gap-2 z-10 relative">
          <div className="flex items-center gap-3 text-[12px] text-[var(--ink-secondary)] tabular-nums">
            <span>
              Đang thuê: <strong className="text-[var(--ink-primary)]">{totalOccupied}</strong>
            </span>
            <span>·</span>
            <span>
              Phòng trống:{" "}
              <strong className="text-[var(--accent-lime-ink)]">{totalAvailable}</strong>
            </span>
          </div>

          {!isIsoMode && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={focusedIdx >= floors.length - 1}
                onClick={() =>
                  focusedIdx < floors.length - 1 && setFocusedFloorId(floors[focusedIdx + 1].id)
                }
                className="h-8 px-2.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] disabled:opacity-35 text-[12px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1 transition-colors"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Tầng trên</span>
              </button>
              <button
                type="button"
                disabled={focusedIdx <= 0}
                onClick={() => focusedIdx > 0 && setFocusedFloorId(floors[focusedIdx - 1].id)}
                className="h-8 px-2.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] disabled:opacity-35 text-[12px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1 transition-colors"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Tầng dưới</span>
              </button>
            </div>
          )}
        </div>

        {/* 3D Perspective Stage */}
        <div
          className="relative flex-1 flex items-center justify-center px-6 py-8"
          style={{
            perspective: "3500px",
            perspectiveOrigin: "50% 45%",
          }}
        >
          <div
            className="relative w-full max-w-[820px]"
            style={{
              height: isIsoMode ? "420px" : "410px",
              transformStyle: "preserve-3d",
              transform: isIsoMode
                ? "translateY(36px) rotateX(64deg) rotateZ(-38deg) scale(0.76)"
                : "translateY(0px) rotateX(0deg) rotateZ(0deg) scale(1)",
              transition: "transform 650ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {floors.map((floor, idx) => {
              const floorRooms = roomsByFloor.get(floor.id) ?? [];
              const isFocused = focusedFloorId === floor.id;
              const isAboveFocused = focusedIdx !== -1 && idx > focusedIdx;
              const isBelowFocused = focusedIdx !== -1 && idx < focusedIdx;

              // In Isometric Stack mode, hovering floor H lifts upper floors (idx > H) by +26px
              const hoverLift =
                isIsoMode && hoveredFloorIdx !== null && idx > hoveredFloorIdx ? 26 : 0;

              let translateZ = idx * deltaZ + hoverLift;
              let opacity = 1;
              if (!isIsoMode) {
                if (isFocused) {
                  translateZ = 0;
                  opacity = 1;
                } else if (isAboveFocused) {
                  translateZ = 360;
                  opacity = 0;
                } else if (isBelowFocused) {
                  translateZ = -220;
                  opacity = 0;
                }
              }

              return (
                <div
                  key={floor.id}
                  data-floor-layer={floor.floor_number}
                  onMouseEnter={() => isIsoMode && setHoveredFloorIdx(idx)}
                  onMouseLeave={() => isIsoMode && setHoveredFloorIdx(null)}
                  className="absolute inset-0 flex items-center justify-center"
                  style={{
                    transformStyle: "preserve-3d",
                    transform: `translateZ(${translateZ}px)`,
                    opacity,
                    visibility: !isIsoMode && !isFocused ? "hidden" : "visible",
                    pointerEvents: "none",
                    transition:
                      "transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease, visibility 380ms ease",
                  }}
                >
                  {/* Counter-rotated upright floor label in Isometric Stack mode */}
                  {isIsoMode && (
                    <button
                      type="button"
                      onClick={() => setFocusedFloorId(floor.id)}
                      style={{
                        pointerEvents: "auto",
                        transform: "rotateZ(38deg) rotateX(-64deg)",
                      }}
                      className="absolute -left-16 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-md text-[12px] font-semibold text-[var(--ink-primary)] hover:border-[#8AD046] whitespace-nowrap transition-colors"
                    >
                      {floor.name}
                      <span className="ml-1.5 text-[11px] text-[var(--ink-muted)] tabular-nums">
                        {floorRooms.length}p
                      </span>
                    </button>
                  )}

                  <ProceduralFloorSvg
                    floorName={floor.name}
                    floorNumber={floor.floor_number}
                    rooms={floorRooms}
                    isDark={isDark}
                    isIsoMode={isIsoMode}
                    isInteractive={isIsoMode || isFocused}
                    statusFilter={statusFilter}
                    selectedRoomId={activeRoom?.id}
                    onFloorClick={() => {
                      setFocusedFloorId(floor.id);
                      setHoverInfo(null);
                    }}
                    onRoomClick={(r) => setActiveRoom(r)}
                    onRoomHover={(info) => setHoverInfo(info)}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Architectural Hint Bar */}
        <div className="px-5 py-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--ink-muted)]">
          <span>
            {isIsoMode
              ? "Rê chuột qua từng tầng để tách lớp không gian · bấm vào tầng hoặc nhãn bên trái để phóng phẳng 2D."
              : "Rê chuột vào ô phòng để xem nhanh · bấm vào phòng để mở hồ sơ chi tiết và đổi trạng thái."}
          </span>
          <span className="tabular-nums">
            {floors.length} tầng · {rooms.length} phòng
          </span>
        </div>
      </section>

      {/* Constraint #4: 2D Hover Popover rendered via React Portal OUTSIDE 3D Perspective Container */}
      {mounted &&
        hoverInfo &&
        createPortal(
          <div
            className="fixed z-50 pointer-events-none w-[236px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-[0_14px_34px_rgba(0,0,0,0.16)] p-3.5"
            style={{
              left: Math.min(
                typeof window !== "undefined" ? window.innerWidth - 252 : 900,
                Math.max(16, hoverInfo.rect.left + hoverInfo.rect.width / 2 - 118)
              ),
              top: Math.max(16, hoverInfo.rect.top - 104),
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[14px] font-semibold text-[var(--ink-primary)]">
                Phòng {hoverInfo.room.room_code}
              </p>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                {hoverInfo.floorName}
              </span>
            </div>
            <p className="text-[14px] font-bold text-[var(--accent-lime-ink)] tabular-nums mt-1">
              {formatVND(hoverInfo.room.base_price)}
              <span className="text-[11px] font-normal text-[var(--ink-muted)]">/tháng</span>
            </p>
            <p className="text-[11.5px] text-[var(--ink-secondary)] mt-1 tabular-nums">
              {hoverInfo.room.area_sqm} m² · Tối đa {hoverInfo.room.max_occupants} người
            </p>
          </div>,
          document.body
        )}

      {/* Room Detail Slide-Over Drawer */}
      <AnimatePresence>
        {activeRoom && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveRoom(null)}
              className="fixed inset-0 z-40"
              style={{ backgroundColor: "var(--scrim)" }}
            />
            <motion.div
              initial={{ x: 420 }}
              animate={{ x: 0 }}
              exit={{ x: 420 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-[380px] bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] shadow-2xl z-50 p-6 flex flex-col"
            >
              <div className="flex items-start justify-between pb-4 border-b border-[var(--border-hairline)]">
                <div>
                  <h2 className="text-[20px] font-semibold text-[var(--ink-primary)]">
                    Phòng {activeRoom.room_code}
                  </h2>
                  <p className="text-[15px] font-bold text-[var(--accent-lime-ink)] tabular-nums mt-0.5">
                    {formatVND(activeRoom.base_price)}/tháng
                  </p>
                </div>
                <button
                  onClick={() => setActiveRoom(null)}
                  className="p-2 rounded-xl hover:bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-5 space-y-5 flex-1 overflow-y-auto">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--ink-muted)]">
                      <Maximize2 className="w-3.5 h-3.5" /> Diện tích
                    </span>
                    <p className="text-[15px] font-semibold text-[var(--ink-primary)] tabular-nums mt-1">
                      {activeRoom.area_sqm} m²
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--ink-muted)]">
                      <Users className="w-3.5 h-3.5" /> Sức chứa
                    </span>
                    <p className="text-[15px] font-semibold text-[var(--ink-primary)] tabular-nums mt-1">
                      {activeRoom.max_occupants} người
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[12px] font-medium text-[var(--ink-muted)] mb-2.5">
                    Cập nhật trạng thái phòng
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {STATUS_OPTIONS.map((opt) => {
                      const active = activeRoom.status === opt.key;
                      return (
                        <button
                          key={opt.key}
                          onClick={() => changeStatus(activeRoom.id, opt.key)}
                          className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-[12.5px] font-medium border transition-colors ${
                            active
                              ? "bg-[var(--accent-lime-soft)] border-[#8AD046]/50 text-[var(--ink-primary)] font-semibold"
                              : "bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                            {opt.label}
                          </span>
                          {active && <CheckCircle2 className="w-3.5 h-3.5 text-[#69B82F]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {Array.isArray(activeRoom.amenities_json) && activeRoom.amenities_json.length > 0 && (
                  <div>
                    <p className="text-[12px] font-medium text-[var(--ink-muted)] mb-2">
                      Tiện nghi có sẵn
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeRoom.amenities_json.map((a) => (
                        <span
                          key={a}
                          className="text-[12px] px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  const code = activeRoom.room_code;
                  setActiveRoom(null);
                  void ask(`Kiểm tra hợp đồng, chỉ số điện nước và hóa đơn của phòng ${code}`);
                }}
                className="w-full h-10 btn-primary text-[13px] inline-flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Hỏi trợ lý về phòng {activeRoom.room_code}</span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Add Floor Modal */}
      {showAddFloor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "var(--scrim)" }}
        >
          <form
            onSubmit={handleAddFloor}
            className="w-full max-w-sm surface-card p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[var(--ink-primary)]">Thêm tầng mới</h3>
              <button
                type="button"
                onClick={() => setShowAddFloor(false)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Tên tầng
              </label>
              <input
                value={newFloorName}
                onChange={(e) => setNewFloorName(e.target.value)}
                placeholder={`Tầng ${floors.length + 1}`}
                className="w-full h-10 px-3 text-[13px] input-field"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddFloor(false)}
                className="h-9 px-3.5 btn-secondary text-[13px]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 btn-primary text-[13px] disabled:opacity-50"
              >
                {saving ? "Đang tạo..." : "Lưu tầng mới"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Room Modal */}
      {showAddRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "var(--scrim)" }}
        >
          <form
            onSubmit={handleAddRoom}
            className="w-full max-w-sm surface-card p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                Thêm phòng vào mặt bằng
              </h3>
              <button
                type="button"
                onClick={() => setShowAddRoom(false)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
                  Chọn tầng
                </label>
                <select
                  value={newRoomFloorId}
                  onChange={(e) => setNewRoomFloorId(e.target.value)}
                  className="w-full h-10 px-3 text-[13px] input-field"
                >
                  {floors.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
                  Mã phòng
                </label>
                <input
                  required
                  value={newRoomCode}
                  onChange={(e) => setNewRoomCode(e.target.value)}
                  placeholder="Ví dụ: A205"
                  className="w-full h-10 px-3 text-[13px] input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
                    Giá thuê (đ/tháng)
                  </label>
                  <input
                    type="number"
                    value={newRoomPrice}
                    onChange={(e) => setNewRoomPrice(e.target.value)}
                    className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
                    Diện tích (m²)
                  </label>
                  <input
                    type="number"
                    value={newRoomArea}
                    onChange={(e) => setNewRoomArea(e.target.value)}
                    className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddRoom(false)}
                className="h-9 px-3.5 btn-secondary text-[13px]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 btn-primary text-[13px] disabled:opacity-50"
              >
                {saving ? "Đang thêm..." : "Thêm phòng"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
