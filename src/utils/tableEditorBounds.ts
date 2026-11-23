import { BistroColor, TableCapacity, TableSlot } from '../types/game';
import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
} from '../components/floor/floorCoords';
import type { CustomRoomLayout } from './customRoomLayout';
import { ObstacleRect } from '../engine/floorPathfinding';
import { isPointInsidePolygon } from '../engine/floorTopology';

export type ContourPolygon = ReadonlyArray<readonly [number, number]>;

export function getContourBoundingBox(contour: ContourPolygon): {
  leftX: number;
  rightX: number;
  topY: number;
  botY: number;
} {
  let leftX = Infinity;
  let rightX = -Infinity;
  let topY = Infinity;
  let botY = -Infinity;
  for (let i = 0; i < contour.length; i++) {
    const [cx, cy] = contour[i];
    if (cx < leftX) leftX = cx;
    if (cx > rightX) rightX = cx;
    if (cy < topY) topY = cy;
    if (cy > botY) botY = cy;
  }
  return { leftX, rightX, topY, botY };
}

export function getEffectiveWalkBounds(
  roomSize: FloorRoomSize,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null
): { walkMinX: number; walkMaxX: number; walkMinY: number; walkMaxY: number } {
  const room = getFloorRoomLayoutCoords(roomSize, false, customLayout);
  if (!customContour || customContour.length < 4) {
    return {
      walkMinX: room.walkMinX,
      walkMaxX: room.walkMaxX,
      walkMinY: room.walkMinY,
      walkMaxY: room.walkMaxY,
    };
  }
  const box = getContourBoundingBox(customContour);
  return {
    walkMinX: Math.round(box.leftX + 26),
    walkMaxX: Math.round(box.rightX - 26),
    walkMinY: Math.round(box.topY + 14),
    walkMaxY: Math.round(box.botY - 18),
  };
}

/**
 * Projects `(x, y)` inside `contour` (if outside) by clamping to the nearest polygon edge
 * and nudging inward by `inwardPad` so items stay cleanly on non-rectangular sculpted floors.
 */
export function clampPointInsideContour(
  x: number,
  y: number,
  contour?: ContourPolygon | null,
  inwardPad = 24
): { x: number; y: number } {
  if (!contour || contour.length < 4) return { x, y };
  if (isPointInsidePolygon(x, y, contour)) return { x, y };

  let bestDistSq = Infinity;
  let bestX = x;
  let bestY = y;
  const n = contour.length;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = contour[i];
    const [bx, by] = contour[(i + 1) % n];
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, ((x - ax) * abx + (y - ay) * aby) / lenSq)) : 0;
    const qx = ax + abx * t;
    const qy = ay + aby * t;
    const dSq = (x - qx) * (x - qx) + (y - qy) * (y - qy);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = qx;
      bestY = qy;
    }
  }

  const dist = Math.sqrt(bestDistSq);
  if (dist > 0.01 && inwardPad > 0) {
    const nx = bestX + ((bestX - x) / dist) * inwardPad;
    const ny = bestY + ((bestY - y) / dist) * inwardPad;
    if (isPointInsidePolygon(nx, ny, contour)) {
      return { x: Math.round(nx), y: Math.round(ny) };
    }
  }
  return { x: Math.round(bestX), y: Math.round(bestY) };
}

export function rectsOverlap(a: ObstacleRect, b: ObstacleRect, margin = 0): boolean {
  return (
    a.left < b.right + margin &&
    a.right + margin > b.left &&
    a.top < b.bottom + margin &&
    a.bottom + margin > b.top
  );
}

export function isPointInsideRect(x: number, y: number, r: ObstacleRect): boolean {
  return x > r.left && x < r.right && y > r.top && y < r.bottom;
}

export function getEditorStationObstacles(
  roomSize: FloorRoomSize,
  hasTakeoutStations = true,
  customLayout?: CustomRoomLayout | null
): ObstacleRect[] {
  const room = getFloorRoomLayoutCoords(roomSize, false, customLayout);
  if (room.customObstacles && room.customObstacles.length > 0) {
    return room.customObstacles;
  }
  if (!hasTakeoutStations) return [];
  const vinylRect: ObstacleRect = {
    left: room.vinylX - 52,
    right: room.vinylX + 52,
    top: room.vinylY - 34,
    bottom: room.vinylY + 48,
  };
  return [room.takeoutObstacle, vinylRect];
}

export function getTablePlacementBounds(
  capacity: TableCapacity,
  roomSize: FloorRoomSize,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null
): { minX: number; maxX: number; minY: number; maxY: number } {
  const walk = getEffectiveWalkBounds(roomSize, customLayout, customContour);
  const halfW = capacity === 6 ? 146 : capacity === 4 ? 143 : 134;
  const topH = capacity === 6 ? 80 : capacity === 4 ? 72 : 58;
  const bottomH = capacity === 6 ? 98 : capacity === 4 ? 90 : 74;
  return {
    minX: Math.round(walk.walkMinX + halfW + 4),
    maxX: Math.round(walk.walkMaxX - halfW - 4),
    minY: Math.round(walk.walkMinY + topH + 12),
    maxY: Math.round(walk.walkMaxY - bottomH - 12),
  };
}

export function clampTablePosition(
  x: number,
  y: number,
  capacity: TableCapacity,
  roomSize: FloorRoomSize,
  snapStep = 0,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null
): { x: number; y: number } {
  const bounds = getTablePlacementBounds(capacity, roomSize, customLayout, customContour);
  const snappedX = snapStep > 1 ? Math.round(x / snapStep) * snapStep : Math.round(x);
  const snappedY = snapStep > 1 ? Math.round(y / snapStep) * snapStep : Math.round(y);
  const cx = Math.max(bounds.minX, Math.min(bounds.maxX, snappedX));
  const cy = Math.max(bounds.minY, Math.min(bounds.maxY, snappedY));
  return clampPointInsideContour(cx, cy, customContour, 44);
}

export function reindexTableSlots(slots: TableSlot[]): TableSlot[] {
  const oldToNew = new Map<number, number>();
  for (let idx = 0; idx < slots.length; idx++) {
    oldToNew.set(slots[idx].slotIndex, idx);
  }
  return slots.map((slot, idx) => ({
    ...slot,
    slotIndex: idx,
    tableNumber: idx + 1,
    barLeadSlotIndex:
      slot.barLeadSlotIndex !== undefined && slot.barLeadSlotIndex !== null
        ? (oldToNew.get(slot.barLeadSlotIndex) ?? null)
        : slot.barLeadSlotIndex,
  }));
}

export function createBlankTableSlot(
  slotIndex: number,
  capacity: TableCapacity,
  x: number,
  y: number,
  options?: {
    isDecorated?: boolean;
    seatColors?: Array<BistroColor | null>;
  }
): TableSlot {
  const seatColors: Array<BistroColor | null> = Array.from(
    { length: capacity },
    (_, i) => options?.seatColors?.[i] ?? null
  );
  return {
    slotIndex,
    tableNumber: slotIndex + 1,
    capacity,
    seatColors,
    seatStreaks: Array.from({ length: capacity }, () => 0),
    isDecorated: options?.isDecorated ?? false,
    x: Math.round(x),
    y: Math.round(y),
    state: 'EMPTY',
    party: null,
  };
}

export function resizeTableSlot(
  slot: TableSlot,
  nextCapacity: TableCapacity,
  roomSize: FloorRoomSize,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null
): TableSlot {
  const nextSeatColors: Array<BistroColor | null> = Array.from(
    { length: nextCapacity },
    (_, i) => slot.seatColors[i] ?? slot.seatColors[0] ?? null
  );
  const nextSeatStreaks: number[] = Array.from(
    { length: nextCapacity },
    (_, i) => slot.seatStreaks?.[i] ?? 0
  );
  const clamped = clampTablePosition(
    slot.x,
    slot.y,
    nextCapacity,
    roomSize,
    0,
    customLayout,
    customContour
  );

  const shouldClearParty =
    slot.party !== null && slot.party.customers.length > nextCapacity;

  let nextParty = shouldClearParty ? null : slot.party;
  if (nextParty && nextParty.seatedSlots) {
    const activeCustomers = nextParty.customers;
    nextParty = {
      ...nextParty,
      seatedSlots: Array.from(
        { length: nextCapacity },
        (_, i) => activeCustomers[i] ?? null
      ),
    };
  }

  return {
    ...slot,
    capacity: nextCapacity,
    seatColors: nextSeatColors,
    seatStreaks: nextSeatStreaks,
    x: clamped.x,
    y: clamped.y,
    state: shouldClearParty ? 'EMPTY' : slot.state,
    party: nextParty,
  };
}
