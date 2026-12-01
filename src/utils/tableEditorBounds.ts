import { BistroColor, TableCapacity, TableSlot } from '../types/game';
import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
} from '../components/floor/floorCoords';
import type { CustomRoomLayout } from './customRoomLayout';
import { ObstacleRect } from '../engine/floorPathfinding';
import type { FloorSlab, RoomCustomizationExtra } from './roomCustomizationTypes';
import { isPointInSlab } from './editor/floorSlabModel';
import {
  computePolygonBounds,
  isPointInPolygonRegion,
} from './editor/polygonBoolean2d';

export type ContourPolygon = ReadonlyArray<readonly [number, number]>;

export function getContourBoundingBox(contour: ContourPolygon): {
  leftX: number;
  rightX: number;
  topY: number;
  botY: number;
} {
  const b = computePolygonBounds(contour);
  return { leftX: b.left, rightX: b.right, topY: b.top, botY: b.bottom };
}

export function getEffectiveWalkBounds(
  roomSize: FloorRoomSize,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null,
  extra?: RoomCustomizationExtra | null
): { walkMinX: number; walkMaxX: number; walkMinY: number; walkMaxY: number } {
  const room = getFloorRoomLayoutCoords(roomSize, false, customLayout);
  const groundSlabs = extra?.floorSlabs?.filter((s) => s.kind === 'GROUND') ?? [];
  if (groundSlabs.length > 0) {
    let leftX = Infinity;
    let rightX = -Infinity;
    let topY = Infinity;
    let botY = -Infinity;
    for (const s of groundSlabs) {
      const box = computePolygonBounds(s.contour);
      if (box.left < leftX) leftX = box.left;
      if (box.right > rightX) rightX = box.right;
      if (box.top < topY) topY = box.top;
      if (box.bottom > botY) botY = box.bottom;
    }
    if (Number.isFinite(leftX)) {
      return {
        walkMinX: Math.round(leftX + 26),
        walkMaxX: Math.round(rightX - 26),
        walkMinY: Math.round(topY + 14),
        walkMaxY: Math.round(botY - 18),
      };
    }
  }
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
 * Projects `(x, y)` inside `contour` minus any `holes` by clamping to the nearest polygon edge
 * and nudging inward by `inwardPad` so items stay cleanly on non-rectangular sculpted floors.
 */
export function clampPointInsideContour(
  x: number,
  y: number,
  contour?: ContourPolygon | null,
  inwardPad = 24,
  holes?: ReadonlyArray<ContourPolygon> | null
): { x: number; y: number } {
  if (!contour || contour.length < 4) return { x, y };
  const region = {
    contour: contour.map(([px, py]) => [px, py] as [number, number]),
    ...(holes?.length
      ? { holes: holes.map((h) => h.map(([px, py]) => [px, py] as [number, number])) }
      : {}),
  };
  if (isPointInPolygonRegion(x, y, region)) return { x, y };

  let bestDistSq = Infinity;
  let bestX = x;
  let bestY = y;
  const rings = [region.contour, ...(region.holes ?? [])];
  for (const ring of rings) {
    const n = ring.length;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = ring[i];
      const [bx, by] = ring[(i + 1) % n];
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
  }

  const dist = Math.sqrt(bestDistSq);
  if (dist > 0.01 && inwardPad > 0) {
    // Check inward direction (across edge normal away from cursor/hole)
    const dirX = (bestX - x) / dist;
    const dirY = (bestY - y) / dist;
    const nx = bestX + dirX * inwardPad;
    const ny = bestY + dirY * inwardPad;
    if (isPointInPolygonRegion(nx, ny, region)) {
      return { x: Math.round(nx), y: Math.round(ny) };
    }
    const oppX = bestX - dirX * inwardPad;
    const oppY = bestY - dirY * inwardPad;
    if (isPointInPolygonRegion(oppX, oppY, region)) {
      return { x: Math.round(oppX), y: Math.round(oppY) };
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
  customContour?: ContourPolygon | null,
  extra?: RoomCustomizationExtra | null
): { minX: number; maxX: number; minY: number; maxY: number } {
  const walk = getEffectiveWalkBounds(roomSize, customLayout, customContour, extra);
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
  customContour?: ContourPolygon | null,
  extra?: RoomCustomizationExtra | null
): { x: number; y: number } {
  const snappedX = snapStep > 1 ? Math.round(x / snapStep) * snapStep : Math.round(x);
  const snappedY = snapStep > 1 ? Math.round(y / snapStep) * snapStep : Math.round(y);
  const groundSlabs: FloorSlab[] = extra?.floorSlabs?.filter((s) => s.kind === 'GROUND') ?? [];

  if (groundSlabs.length > 0) {
    const inside = groundSlabs.find((gs) => isPointInSlab(snappedX, snappedY, gs));
    if (inside) return { x: snappedX, y: snappedY };
    let bestPt = { x: snappedX, y: snappedY };
    let bestDist = Infinity;
    for (const gs of groundSlabs) {
      const pt = clampPointInsideContour(snappedX, snappedY, gs.contour, 44, gs.holes);
      const d = Math.hypot(pt.x - snappedX, pt.y - snappedY);
      if (d < bestDist) {
        bestDist = d;
        bestPt = pt;
      }
    }
    return bestPt;
  }

  const bounds = getTablePlacementBounds(capacity, roomSize, customLayout, customContour, extra);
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
  const clamped =
    Math.abs(slot.surfaceElevationY ?? 0) > 10
      ? { x: slot.x, y: slot.y }
      : clampTablePosition(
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
