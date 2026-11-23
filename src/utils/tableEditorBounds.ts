import { BistroColor, TableCapacity, TableSlot } from '../types/game';
import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
} from '../components/floor/floorCoords';
import type { CustomRoomLayout } from './customRoomLayout';
import { ObstacleRect } from '../engine/floorPathfinding';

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
  customLayout?: CustomRoomLayout | null
): { minX: number; maxX: number; minY: number; maxY: number } {
  const room = getFloorRoomLayoutCoords(roomSize, false, customLayout);
  const halfW = capacity === 6 ? 146 : capacity === 4 ? 143 : 134;
  const topH = capacity === 6 ? 80 : capacity === 4 ? 72 : 58;
  const bottomH = capacity === 6 ? 98 : capacity === 4 ? 90 : 74;
  return {
    minX: Math.round(room.walkMinX + halfW + 4),
    maxX: Math.round(room.walkMaxX - halfW - 4),
    minY: Math.round(room.walkMinY + topH + 12),
    maxY: Math.round(room.walkMaxY - bottomH - 12),
  };
}

export function clampTablePosition(
  x: number,
  y: number,
  capacity: TableCapacity,
  roomSize: FloorRoomSize,
  snapStep = 0,
  customLayout?: CustomRoomLayout | null
): { x: number; y: number } {
  const bounds = getTablePlacementBounds(capacity, roomSize, customLayout);
  const snappedX = snapStep > 1 ? Math.round(x / snapStep) * snapStep : Math.round(x);
  const snappedY = snapStep > 1 ? Math.round(y / snapStep) * snapStep : Math.round(y);
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, snappedX)),
    y: Math.max(bounds.minY, Math.min(bounds.maxY, snappedY)),
  };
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
  customLayout?: CustomRoomLayout | null
): TableSlot {
  const nextSeatColors: Array<BistroColor | null> = Array.from(
    { length: nextCapacity },
    (_, i) => slot.seatColors[i] ?? slot.seatColors[0] ?? null
  );
  const nextSeatStreaks: number[] = Array.from(
    { length: nextCapacity },
    (_, i) => slot.seatStreaks?.[i] ?? 0
  );
  const clamped = clampTablePosition(slot.x, slot.y, nextCapacity, roomSize, 0, customLayout);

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
