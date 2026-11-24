import { BistroColor, TableCapacity, TableSlot } from '../../types/game';
import {
  COUNTER_BAR_MAX_SEATS,
  COUNTER_BAR_MIN_SEATS,
  COUNTER_BAR_SEAT_SPACING,
  getBarGroupBounds,
  getBarGroupId,
  getBarSlotsInGroup,
  getDistinctBarGroupIds,
  isCounterBarSlot,
} from '../../engine/counterBarLogic';
import {
  FloorRoomSize,
} from '../../components/floor/floorCoords';
import type { CustomRoomLayout } from '../customRoomLayout';
import {
  clampPointInsideContour,
  clampTablePosition,
  ContourPolygon,
  createBlankTableSlot,
  getEffectiveWalkBounds,
  reindexTableSlots,
} from '../tableEditorBounds';

export type TableStretchTarget =
  | { variant: 'STANDARD'; capacity: 2 | 4 | 6 }
  | { variant: 'COUNTER_BAR'; seats: 4 | 5 | 6 | 7 | 8 };

export function countDistinctTableUnits(slots: TableSlot[]): number {
  const barGroups = getDistinctBarGroupIds(slots).length;
  const standardCount = slots.filter((s) => !isCounterBarSlot(s)).length;
  return barGroups + standardCount;
}

export function generateNextBarGroupId(slots: TableSlot[]): string {
  const existing = new Set(getDistinctBarGroupIds(slots));
  let idx = 0;
  while (existing.has(`bar_${idx}`)) idx++;
  return `bar_${idx}`;
}

export function clampCounterBarCenter(
  centerX: number,
  y: number,
  seatCount: number,
  roomSize: FloorRoomSize,
  snapStep = 0,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null
): { centerX: number; y: number } {
  const walk = getEffectiveWalkBounds(roomSize, customLayout, customContour);
  const halfW = seatCount * COUNTER_BAR_SEAT_SPACING * 0.5;
  const minCenterX = Math.round(walk.walkMinX + halfW + 4);
  const maxCenterX = Math.round(walk.walkMaxX - halfW - 4);
  const minY = Math.round(walk.walkMinY + 54 + 8);
  const maxY = Math.round(walk.walkMaxY - 54 - 8);

  const snappedX = snapStep > 1 ? Math.round(centerX / snapStep) * snapStep : Math.round(centerX);
  const snappedY = snapStep > 1 ? Math.round(y / snapStep) * snapStep : Math.round(y);

  const clampedX =
    minCenterX <= maxCenterX
      ? Math.max(minCenterX, Math.min(maxCenterX, snappedX))
      : Math.round((walk.walkMinX + walk.walkMaxX) * 0.5);
  const clampedY = Math.max(minY, Math.min(maxY, snappedY));
  const polyPt = clampPointInsideContour(clampedX, clampedY, customContour, 44);
  return { centerX: polyPt.x, y: polyPt.y };
}

function buildBarStoolSlots(params: {
  barGroupId: string;
  seatCount: number;
  centerX: number;
  y: number;
  seatColors: Array<BistroColor | null>;
  surfaceElevationY?: number;
}): TableSlot[] {
  const { barGroupId, seatCount, centerX, y, seatColors, surfaceElevationY } = params;
  const clampedCount = Math.max(COUNTER_BAR_MIN_SEATS, Math.min(COUNTER_BAR_MAX_SEATS, seatCount));
  const startX = centerX - ((clampedCount - 1) * COUNTER_BAR_SEAT_SPACING) * 0.5;
  const capForMetadata: TableCapacity =
    clampedCount >= 8 ? 8 : clampedCount >= 6 ? 6 : 4;
  const elevProp =
    typeof surfaceElevationY === 'number' && surfaceElevationY !== 0
      ? { surfaceElevationY }
      : {};

  return Array.from({ length: clampedCount }, (_, barIdx) => {
    const color = seatColors[barIdx] ?? seatColors[0] ?? null;
    return {
      slotIndex: 0,
      tableNumber: 1,
      capacity: capForMetadata,
      seatColors: [color],
      seatStreaks: [color ? 1 : 0],
      tableVariant: 'COUNTER_BAR' as const,
      barGroupId,
      barSeatIndex: barIdx,
      barLeadSlotIndex: null,
      x: Math.round(startX + barIdx * COUNTER_BAR_SEAT_SPACING),
      y: Math.round(y),
      state: 'EMPTY' as const,
      party: null,
      ...elevProp,
    };
  });
}

/**
 * Stamps a brand-new linked N-stool COUNTER_BAR group (4..8 stools) at `(rawCenterX, rawY)`
 * with optional elevation, preserving the unified Counter Bar system.
 */
export function stampCounterBarAt(
  slots: TableSlot[],
  rawCenterX: number,
  rawY: number,
  seatCount: number,
  roomSize: FloorRoomSize,
  snapStep = 16,
  seatColor: BistroColor | null = null,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null,
  surfaceElevationY?: number,
  skipBoundsClamp = false
): { slots: TableSlot[]; leadSlotIndex: number } {
  const clampedSeats = Math.max(COUNTER_BAR_MIN_SEATS, Math.min(COUNTER_BAR_MAX_SEATS, seatCount));
  const pos = skipBoundsClamp
    ? {
        centerX: snapStep > 1 ? Math.round(rawCenterX / snapStep) * snapStep : Math.round(rawCenterX),
        y: snapStep > 1 ? Math.round(rawY / snapStep) * snapStep : Math.round(rawY),
      }
    : clampCounterBarCenter(
        rawCenterX,
        rawY,
        clampedSeats,
        roomSize,
        snapStep,
        customLayout,
        customContour
      );
  const barGroupId = generateNextBarGroupId(slots);
  const newStools = buildBarStoolSlots({
    barGroupId,
    seatCount: clampedSeats,
    centerX: pos.centerX,
    y: pos.y,
    seatColors: Array.from({ length: clampedSeats }, () => seatColor),
    surfaceElevationY,
  });
  const leadSlotIndex = slots.length;
  return {
    slots: reindexTableSlots([...slots, ...newStools]),
    leadSlotIndex,
  };
}

/**
 * Converts a STANDARD dining table at `slotIndex` into a real linked N-stool COUNTER_BAR
 * group (4..8 stools) centered at the table's position, preserving `leadSlotIndex === slotIndex`.
 */
export function convertStandardTableToCounterBar(
  slots: TableSlot[],
  slotIndex: number,
  seatCount: number,
  roomSize: FloorRoomSize,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null
): { slots: TableSlot[]; leadSlotIndex: number } {
  const target = slots[slotIndex];
  if (!target) return { slots, leadSlotIndex: slotIndex };

  const clampedSeats = Math.max(COUNTER_BAR_MIN_SEATS, Math.min(COUNTER_BAR_MAX_SEATS, seatCount));
  const barGroupId = generateNextBarGroupId(slots);
  const clamped = clampCounterBarCenter(
    target.x,
    target.y,
    clampedSeats,
    roomSize,
    0,
    customLayout,
    customContour
  );
  const newStools = buildBarStoolSlots({
    barGroupId,
    seatCount: clampedSeats,
    centerX: clamped.centerX,
    y: clamped.y,
    seatColors: target.seatColors,
    surfaceElevationY: target.surfaceElevationY,
  });

  const before = slots.slice(0, slotIndex);
  const after = slots.slice(slotIndex + 1);
  const nextSlots = reindexTableSlots([...before, ...newStools, ...after]);
  return { slots: nextSlots, leadSlotIndex: slotIndex };
}

/**
 * Resizes an existing COUNTER_BAR group (identified by any stool `slotIndex`) to `targetSeats`
 * (4..8), keeping the bar centered and its lead stool index invariant.
 */
export function resizeCounterBarGroup(
  slots: TableSlot[],
  slotIndex: number,
  targetSeats: number,
  roomSize: FloorRoomSize,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null
): { slots: TableSlot[]; leadSlotIndex: number } {
  const slot = slots[slotIndex];
  const gid = getBarGroupId(slot);
  if (!slot || !gid) return { slots, leadSlotIndex: slotIndex };

  const bounds = getBarGroupBounds(slots, gid);
  if (!bounds) return { slots, leadSlotIndex: slotIndex };

  const clampedSeats = Math.max(COUNTER_BAR_MIN_SEATS, Math.min(COUNTER_BAR_MAX_SEATS, targetSeats));
  const clamped = clampCounterBarCenter(
    bounds.centerX,
    bounds.centerY,
    clampedSeats,
    roomSize,
    0,
    customLayout,
    customContour
  );
  const existingColors = bounds.stools.map((s) => s.seatColors[0] ?? null);
  const newStools = buildBarStoolSlots({
    barGroupId: gid,
    seatCount: clampedSeats,
    centerX: clamped.centerX,
    y: clamped.y,
    seatColors: existingColors,
    surfaceElevationY: bounds.leadSlot.surfaceElevationY,
  });

  const firstIdx = slots.findIndex((s) => getBarGroupId(s) === gid);
  const remaining = slots.filter((s) => getBarGroupId(s) !== gid);
  const insertAt = Math.max(0, Math.min(remaining.length, firstIdx));
  const merged = [
    ...remaining.slice(0, insertAt),
    ...newStools,
    ...remaining.slice(insertAt),
  ];
  return { slots: reindexTableSlots(merged), leadSlotIndex: insertAt };
}

/**
 * Collapses a COUNTER_BAR group back into a single STANDARD dining table (2p, 4p, or 6p)
 * centered at the bar's current midpoint.
 */
export function collapseCounterBarToStandardTable(
  slots: TableSlot[],
  slotIndex: number,
  capacity: 2 | 4 | 6,
  roomSize: FloorRoomSize,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null
): { slots: TableSlot[]; leadSlotIndex: number } {
  const slot = slots[slotIndex];
  const gid = getBarGroupId(slot);
  if (!slot || !gid) return { slots, leadSlotIndex: slotIndex };

  const bounds = getBarGroupBounds(slots, gid);
  if (!bounds) return { slots, leadSlotIndex: slotIndex };

  const clamped = clampTablePosition(
    bounds.centerX,
    bounds.centerY,
    capacity,
    roomSize,
    0,
    customLayout,
    customContour
  );
  const baseColor = bounds.leadSlot.seatColors[0] ?? null;
  const standardSlot = createBlankTableSlot(0, capacity, clamped.x, clamped.y, {
    seatColors: Array.from({ length: capacity }, () => baseColor),
  });
  if (typeof bounds.leadSlot.surfaceElevationY === 'number' && bounds.leadSlot.surfaceElevationY !== 0) {
    standardSlot.surfaceElevationY = bounds.leadSlot.surfaceElevationY;
  }

  const firstIdx = slots.findIndex((s) => getBarGroupId(s) === gid);
  const remaining = slots.filter((s) => getBarGroupId(s) !== gid);
  const insertAt = Math.max(0, Math.min(remaining.length, firstIdx));
  const merged = [
    ...remaining.slice(0, insertAt),
    standardSlot,
    ...remaining.slice(insertAt),
  ];
  return { slots: reindexTableSlots(merged), leadSlotIndex: insertAt };
}

/**
 * Moves a COUNTER_BAR group by targeting its center `(rawCenterX, rawY)`, clamping the
 * entire bar footprint cleanly within room bounds without touching any other bar groups.
 */
export function moveCounterBarGroup(
  slots: TableSlot[],
  slotIndex: number,
  rawCenterX: number,
  rawY: number,
  roomSize: FloorRoomSize,
  snapStep: number,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null,
  surfaceElevationY?: number,
  skipBoundsClamp = false
): TableSlot[] | null {
  const slot = slots[slotIndex];
  const gid = getBarGroupId(slot);
  if (!slot || !gid) return null;

  const bounds = getBarGroupBounds(slots, gid);
  if (!bounds) return null;

  const targetPos = skipBoundsClamp
    ? {
        centerX: snapStep > 1 ? Math.round(rawCenterX / snapStep) * snapStep : Math.round(rawCenterX),
        y: snapStep > 1 ? Math.round(rawY / snapStep) * snapStep : Math.round(rawY),
      }
    : clampCounterBarCenter(
        rawCenterX,
        rawY,
        bounds.seatCount,
        roomSize,
        snapStep,
        customLayout,
        customContour
      );
  const dx = Math.round(targetPos.centerX - bounds.centerX);
  const dy = Math.round(targetPos.y - bounds.centerY);
  const curElev = bounds.leadSlot.surfaceElevationY ?? 0;
  const nextElev = typeof surfaceElevationY === 'number' ? surfaceElevationY : curElev;
  if (dx === 0 && dy === 0 && nextElev === curElev) return null;

  return slots.map((s) =>
    getBarGroupId(s) === gid
      ? {
          ...s,
          x: s.x + dx,
          y: s.y + dy,
          surfaceElevationY: nextElev === 0 ? undefined : nextElev,
        }
      : s
  );
}

export function duplicateCounterBarGroup(
  slots: TableSlot[],
  slotIndex: number,
  roomSize: FloorRoomSize,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null
): { slots: TableSlot[]; leadSlotIndex: number } | null {
  const slot = slots[slotIndex];
  const gid = getBarGroupId(slot);
  if (!slot || !gid) return null;

  const bounds = getBarGroupBounds(slots, gid);
  if (!bounds) return null;

  const walk = getEffectiveWalkBounds(roomSize, customLayout, customContour);
  const tryDownY = bounds.centerY + 136;
  const targetY = tryDownY + 54 <= walk.walkMaxY ? tryDownY : bounds.centerY - 136;
  const clamped = clampCounterBarCenter(
    bounds.centerX,
    targetY,
    bounds.seatCount,
    roomSize,
    0,
    customLayout,
    customContour
  );
  const newGid = generateNextBarGroupId(slots);
  const newStools = buildBarStoolSlots({
    barGroupId: newGid,
    seatCount: bounds.seatCount,
    centerX: clamped.centerX,
    y: clamped.y,
    seatColors: bounds.stools.map((s) => s.seatColors[0] ?? null),
    surfaceElevationY: bounds.leadSlot.surfaceElevationY,
  });
  const leadSlotIndex = slots.length;
  return {
    slots: reindexTableSlots([...slots, ...newStools]),
    leadSlotIndex,
  };
}

export function deleteCounterBarGroup(
  slots: TableSlot[],
  slotIndex: number
): TableSlot[] | null {
  const slot = slots[slotIndex];
  const gid = getBarGroupId(slot);
  if (!slot || !gid) return null;
  if (countDistinctTableUnits(slots) <= 1) return null;

  const filtered = slots.filter((s) => getBarGroupId(s) !== gid);
  if (filtered.length === 0) return null;
  return reindexTableSlots(filtered);
}

export function paintCounterBarGroup(
  slots: TableSlot[],
  slotIndex: number,
  color: BistroColor | null
): TableSlot[] {
  const slot = slots[slotIndex];
  const gid = getBarGroupId(slot);
  if (!slot || !gid) return slots;
  return slots.map((s) =>
    getBarGroupId(s) === gid
      ? { ...s, seatColors: [color], seatStreaks: [color ? 1 : 0] }
      : s
  );
}

/**
 * Resolves the lead stool's `slotIndex` for any Counter Bar stool, or returns `slotIndex` for standard tables.
 */
export function getEditorBarGroupLeadIndex(slots: TableSlot[], slotIndex: number): number {
  const slot = slots[slotIndex];
  const gid = getBarGroupId(slot);
  if (!slot || !gid) return slotIndex;
  const stools = getBarSlotsInGroup(slots, gid);
  return stools[0]?.slotIndex ?? slotIndex;
}
