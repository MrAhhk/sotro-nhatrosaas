"use client";

import React from "react";
import { formatVND } from "@/lib/format";

export interface FloorRoom {
  id: string;
  floor_id: string;
  room_code: string;
  area_sqm: number;
  base_price: number;
  max_occupants: number;
  status: string;
  amenities_json?: string[];
}

export interface RoomHoverPayload {
  room: FloorRoom;
  floorName: string;
  rect: DOMRect;
}

interface ProceduralFloorSvgProps {
  floorName: string;
  floorNumber: number;
  rooms: FloorRoom[];
  isDark: boolean;
  isIsoMode: boolean;
  isInteractive?: boolean;
  statusFilter: string;
  selectedRoomId?: string | null;
  onFloorClick?: () => void;
  onRoomClick?: (room: FloorRoom) => void;
  onRoomHover?: (payload: RoomHoverPayload | null) => void;
}

interface ComputedRoomRect {
  room: FloorRoom;
  x: number;
  y: number;
  w: number;
  h: number;
  doorSide: "bottom" | "top" | "left";
}

function getRoomPalette(status: string, isDark: boolean) {
  if (isDark) {
    switch (status) {
      case "available":
        return {
          fill: "#1E2E1A",
          stroke: "#8AD046",
          title: "#C6F395",
          sub: "#9BB88A",
          dot: "#8AD046",
          label: "Phòng trống",
        };
      case "occupied":
        return {
          fill: "#1F2421",
          stroke: "#48524C",
          title: "#F2F4F0",
          sub: "#9DA59E",
          dot: "#9DA59E",
          label: "Đang thuê",
        };
      case "reserved":
        return {
          fill: "#2F2516",
          stroke: "#F5A446",
          title: "#FBD096",
          sub: "#C9A878",
          dot: "#F5A446",
          label: "Đã giữ chỗ",
        };
      case "maintenance":
        return {
          fill: "#311C21",
          stroke: "#F43F5E",
          title: "#FDA4AF",
          sub: "#D18D98",
          dot: "#F43F5E",
          label: "Bảo trì",
        };
      default:
        return {
          fill: "#1F2421",
          stroke: "#48524C",
          title: "#F2F4F0",
          sub: "#9DA59E",
          dot: "#9DA59E",
          label: status,
        };
    }
  }

  switch (status) {
    case "available":
      return {
        fill: "#EFF8E6",
        stroke: "#7BC539",
        title: "#2D5A11",
        sub: "#4C772D",
        dot: "#69B82F",
        label: "Phòng trống",
      };
    case "occupied":
      return {
        fill: "#F7F8F6",
        stroke: "#C7CCC4",
        title: "#141517",
        sub: "#646B73",
        dot: "#646B73",
        label: "Đang thuê",
      };
    case "reserved":
      return {
        fill: "#FEF5E7",
        stroke: "#F5A446",
        title: "#9A4B08",
        sub: "#B56A1E",
        dot: "#F5A446",
        label: "Đã giữ chỗ",
      };
    case "maintenance":
      return {
        fill: "#FFF1F3",
        stroke: "#F43F5E",
        title: "#9F1239",
        sub: "#BE123C",
        dot: "#F43F5E",
        label: "Bảo trì",
      };
    default:
      return {
        fill: "#F7F8F6",
        stroke: "#C7CCC4",
        title: "#141517",
        sub: "#646B73",
        dot: "#646B73",
        label: status,
      };
  }
}

/**
 * Procedural SVG Floor Layout Engine:
 * Automatically computes balanced rooms + corridor + stairwell + optional ground-floor parking
 * inside viewBox="0 0 900 440" for ANY dynamic room count (1..12+ rooms per floor).
 */
function computeFloorLayout(rooms: FloorRoom[], floorNumber: number) {
  const outer = { x: 20, y: 20, w: 860, h: 400 };
  const pad = 16;
  const stair = { x: outer.x + pad, y: outer.y + pad, w: 96, h: outer.h - pad * 2 };
  const usableX = stair.x + stair.w + 14;
  const usableW = outer.x + outer.w - pad - usableX;
  const usableY = outer.y + pad;
  const usableH = outer.h - pad * 2;
  const gap = 10;

  const isGroundWithParking = floorNumber === 1 && rooms.length > 0 && rooms.length <= 4;
  const rects: ComputedRoomRect[] = [];

  if (rooms.length === 0) {
    return { outer, stair, corridor: null, parking: null, rects };
  }

  if (isGroundWithParking) {
    // Ground floor with <= 4 rooms: top wing = rooms, middle = corridor, bottom = parking & lobby
    const corridorH = 54;
    const roomRowH = 188;
    const parkingY = usableY + roomRowH + corridorH;
    const parkingH = usableY + usableH - parkingY;
    const cellW = (usableW - gap * (rooms.length - 1)) / rooms.length;

    rooms.forEach((room, i) => {
      rects.push({
        room,
        x: usableX + i * (cellW + gap),
        y: usableY,
        w: cellW,
        h: roomRowH,
        doorSide: "bottom",
      });
    });

    return {
      outer,
      stair,
      corridor: { x: usableX, y: usableY + roomRowH + 6, w: usableW, h: corridorH - 12 },
      parking: { x: usableX, y: parkingY, w: usableW, h: parkingH },
      rects,
    };
  }

  if (rooms.length <= 3) {
    // Single-wing spacious rooms facing south corridor
    const corridorH = 64;
    const roomH = usableH - corridorH - 8;
    const cellW = (usableW - gap * (rooms.length - 1)) / rooms.length;

    rooms.forEach((room, i) => {
      rects.push({
        room,
        x: usableX + i * (cellW + gap),
        y: usableY,
        w: cellW,
        h: roomH,
        doorSide: "bottom",
      });
    });

    return {
      outer,
      stair,
      corridor: { x: usableX, y: usableY + roomH + 8, w: usableW, h: corridorH },
      parking: null,
      rects,
    };
  }

  // Symmetrical double-wing layout split across central corridor (4, 5, 6, 8, 10+ rooms)
  const topCount = Math.ceil(rooms.length / 2);
  const bottomCount = rooms.length - topCount;
  const corridorH = 56;
  const wingH = (usableH - corridorH - 12) / 2;

  const topCellW = (usableW - gap * (topCount - 1)) / topCount;
  for (let i = 0; i < topCount; i++) {
    rects.push({
      room: rooms[i],
      x: usableX + i * (topCellW + gap),
      y: usableY,
      w: topCellW,
      h: wingH,
      doorSide: "bottom",
    });
  }

  const bottomY = usableY + wingH + corridorH + 12;
  const bottomCellW = (usableW - gap * Math.max(0, bottomCount - 1)) / Math.max(1, bottomCount);
  for (let i = 0; i < bottomCount; i++) {
    rects.push({
      room: rooms[topCount + i],
      x: usableX + i * (bottomCellW + gap),
      y: bottomY,
      w: bottomCellW,
      h: wingH,
      doorSide: "top",
    });
  }

  return {
    outer,
    stair,
    corridor: { x: usableX, y: usableY + wingH + 6, w: usableW, h: corridorH },
    parking: null,
    rects,
  };
}

export function ProceduralFloorSvg({
  floorName,
  floorNumber,
  rooms,
  isDark,
  isIsoMode,
  isInteractive = true,
  statusFilter,
  selectedRoomId,
  onFloorClick,
  onRoomClick,
  onRoomHover,
}: ProceduralFloorSvgProps) {
  const layout = computeFloorLayout(rooms, floorNumber);
  const slabFill = isDark ? "#171B18" : "#FFFFFF";
  const slabStroke = isDark ? "rgba(255,255,255,0.14)" : "#D2D7CF";
  const coreFill = isDark ? "#121513" : "#F3F4F2";
  const coreStroke = isDark ? "rgba(255,255,255,0.09)" : "#DFE3DC";
  const labelMuted = isDark ? "#767E77" : "#8C929C";

  return (
    <svg
      viewBox="0 0 900 440"
      className="w-full h-auto block select-none"
      /* Constraint #4: pointer-events:none on outer <svg> so stacked upper floors never swallow lower clicks */
      style={{ pointerEvents: "none" }}
      role="img"
      aria-label={`Mặt bằng ${floorName}`}
    >
      <defs>
        <pattern
          id={`parkingHatch-${floorNumber}-${isDark ? "d" : "l"}`}
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-45)"
        >
          <rect width="10" height="10" fill={coreFill} />
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="10"
            stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(20,21,23,0.05)"}
            strokeWidth="2"
          />
        </pattern>
      </defs>

      {/* Architectural Floor Slab (visiblePainted clickable ONLY when interactive) */}
      <g
        data-floor-slab={floorNumber}
        style={{
          pointerEvents: isInteractive ? "visiblePainted" : "none",
          cursor: isIsoMode && isInteractive ? "pointer" : "default",
        }}
        onClick={(e) => {
          if (isIsoMode && onFloorClick) {
            e.stopPropagation();
            onFloorClick();
          }
        }}
      >
        {/* Subtle depth edge for isometric thickness */}
        <rect
          x={layout.outer.x}
          y={layout.outer.y + (isIsoMode ? 8 : 0)}
          width={layout.outer.w}
          height={layout.outer.h}
          rx="22"
          fill={isDark ? "#0A0C0B" : "#DCE0D9"}
          opacity={isIsoMode ? 0.9 : 0}
        />
        <rect
          x={layout.outer.x}
          y={layout.outer.y}
          width={layout.outer.w}
          height={layout.outer.h}
          rx="22"
          fill={slabFill}
          stroke={slabStroke}
          strokeWidth={isIsoMode ? "2.5" : "1.75"}
        />

        {/* Stairwell & Shaft Core */}
        <rect
          x={layout.stair.x}
          y={layout.stair.y}
          width={layout.stair.w}
          height={layout.stair.h}
          rx="14"
          fill={coreFill}
          stroke={coreStroke}
          strokeWidth="1.25"
        />
        {/* Drawn Stair Treads */}
        {Array.from({ length: 10 }).map((_, idx) => (
          <line
            key={idx}
            x1={layout.stair.x + 16}
            y1={layout.stair.y + 44 + idx * 14}
            x2={layout.stair.x + layout.stair.w - 16}
            y2={layout.stair.y + 44 + idx * 14}
            stroke={coreStroke}
            strokeWidth="1.5"
          />
        ))}
        <text
          x={layout.stair.x + layout.stair.w / 2}
          y={layout.stair.y + layout.stair.h - 28}
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          fill={labelMuted}
        >
          Cầu thang
        </text>

        {/* Central / Wing Corridor */}
        {layout.corridor && (
          <g>
            <rect
              x={layout.corridor.x}
              y={layout.corridor.y}
              width={layout.corridor.w}
              height={layout.corridor.h}
              rx="10"
              fill={coreFill}
              stroke={coreStroke}
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <text
              x={layout.corridor.x + layout.corridor.w / 2}
              y={layout.corridor.y + layout.corridor.h / 2 + 4}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="500"
              fill={labelMuted}
            >
              Hành lang · {floorName}
            </text>
          </g>
        )}

        {/* Optional Ground Floor Parking & Reception Bay */}
        {layout.parking && (
          <g>
            <rect
              x={layout.parking.x}
              y={layout.parking.y}
              width={layout.parking.w}
              height={layout.parking.h}
              rx="14"
              fill={`url(#parkingHatch-${floorNumber}-${isDark ? "d" : "l"})`}
              stroke={coreStroke}
              strokeWidth="1.25"
            />
            <text
              x={layout.parking.x + layout.parking.w / 2}
              y={layout.parking.y + layout.parking.h / 2 + 4}
              textAnchor="middle"
              fontSize="12.5"
              fontWeight="600"
              fill={labelMuted}
            >
              Khu để xe & Sảnh đón (Tầng trệt)
            </text>
          </g>
        )}

        {rooms.length === 0 && (
          <text
            x={layout.outer.x + layout.outer.w / 2 + 45}
            y={layout.outer.y + layout.outer.h / 2}
            textAnchor="middle"
            fontSize="14"
            fill={labelMuted}
          >
            Tầng chưa có phòng — bấm "Thêm phòng" để tự động chia mặt bằng
          </text>
        )}
      </g>

      {/* Procedural Room Polygons (<g data-room-id> with visiblePainted) */}
      {layout.rects.map(({ room, x, y, w, h, doorSide }) => {
        const pal = getRoomPalette(room.status, isDark);
        const isSelected = selectedRoomId === room.id;
        const dimmed = statusFilter !== "all" && room.status !== statusFilter;
        const compact = w < 155 || h < 120;
        const doorW = Math.min(34, w * 0.28);
        const doorX = x + w / 2 - doorW / 2;
        const doorY = doorSide === "bottom" ? y + h - 2 : y - 2;

        return (
          <g
            key={room.id}
            data-room-id={room.id}
            style={{
              pointerEvents: isInteractive ? "visiblePainted" : "none",
              cursor: isInteractive ? "pointer" : "default",
              opacity: dimmed ? 0.28 : 1,
              transition: "opacity 180ms ease",
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (isIsoMode && onFloorClick) {
                onFloorClick();
              } else if (onRoomClick) {
                onRoomClick(room);
              }
            }}
            onMouseEnter={(e) => {
              if (!onRoomHover) return;
              const rect = e.currentTarget.getBoundingClientRect();
              onRoomHover({ room, floorName, rect });
            }}
            onMouseLeave={() => {
              if (onRoomHover) onRoomHover(null);
            }}
          >
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx="14"
              fill={pal.fill}
              stroke={isSelected ? (isDark ? "#F2F4F0" : "#141517") : pal.stroke}
              strokeWidth={isSelected ? "3" : "1.75"}
            />

            {/* Architectural Door Threshold Marker */}
            <rect
              x={doorX}
              y={doorY}
              width={doorW}
              height={4}
              rx="2"
              fill={pal.stroke}
              opacity="0.85"
            />

            {/* Status Dot */}
            <circle cx={x + w - 18} cy={y + 20} r="4.5" fill={pal.dot} />

            {/* Room Code */}
            <text
              x={x + 16}
              y={y + (compact ? 26 : 34)}
              fontSize={compact ? "14" : "17"}
              fontWeight="700"
              fill={pal.title}
            >
              P.{room.room_code}
            </text>

            {/* Price & Area */}
            {!isIsoMode && (
              <>
                <text
                  x={x + 16}
                  y={y + (compact ? 48 : 60)}
                  fontSize={compact ? "11.5" : "13"}
                  fontWeight="600"
                  fill={pal.title}
                  className="tabular-nums"
                >
                  {formatVND(room.base_price)}
                </text>
                <text
                  x={x + 16}
                  y={y + (compact ? 66 : 80)}
                  fontSize="11.5"
                  fill={pal.sub}
                  className="tabular-nums"
                >
                  {room.area_sqm} m² · {room.max_occupants} người
                </text>
                {!compact && (
                  <g>
                    <rect
                      x={x + 16}
                      y={y + h - 38}
                      width={Math.min(110, w - 32)}
                      height="24"
                      rx="12"
                      fill={isDark ? "rgba(0,0,0,0.32)" : "rgba(255,255,255,0.88)"}
                    />
                    <text
                      x={x + 16 + Math.min(110, w - 32) / 2}
                      y={y + h - 22}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill={pal.title}
                    >
                      {pal.label}
                    </text>
                  </g>
                )}
              </>
            )}

            {isIsoMode && (
              <text
                x={x + 16}
                y={y + (compact ? 46 : 56)}
                fontSize="12"
                fontWeight="600"
                fill={pal.sub}
              >
                {pal.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
