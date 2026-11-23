import { CustomerParty, SeatedCustomer, TableSlot } from '../types/game';
import { ARCHETYPE_RULES, BISTRO_COLOR_THEMES } from '../engine/tableProgression';
import { DragState, DropHitTarget } from '../components/floor/floorCoords';
import {
  FloorTopologyContext,
  resolveTableSurfaceElevationY,
} from '../engine/floorTopology';
import {
  getSeatOffsetsForTableSlot,
  getTableSlotObstacleRect,
} from '../engine/worldMechanics';
import {
  findCounterBarSeatRun,
  getBarGroupId,
  getCounterBarRunStartingAt,
  isCounterBarSlot,
  isSameBarGroup,
} from '../engine/counterBarLogic';

const dragElevationMap = new WeakMap<DragState, number>();

export function setDragStateElevationY(state: DragState, elevationY: number): DragState {
  if (elevationY !== 0) {
    dragElevationMap.set(state, elevationY);
  }
  return state;
}

export function getDragStateElevationY(state: DragState | null | undefined): number {
  return state ? dragElevationMap.get(state) ?? 0 : 0;
}

export interface HoverSeatSparkle {
  id: string;
  x: number;
  y: number;
  elevationY?: number;
  colorHex: string;
  createdAtMs: number;
}

export interface WrongTableHint {
  id: string;
  slotIndex: number;
  x: number;
  y: number;
  elevationY?: number;
  reason: 'CAPACITY' | 'BUSY';
  partySize: number;
  tableCapacity: number;
  createdAtMs: number;
}

export const HOVER_SPARKLE_LIFETIME_MS = 560;
export const WRONG_TABLE_HINT_LIFETIME_MS = 880;

let fxSeq = 1;

function nextFxId(prefix: string): string {
  fxSeq += 1;
  return `${prefix}_${fxSeq}_${Date.now().toString(36)}`;
}

/**
 * Builds a deterministic signature for a hovered table's preview seat assignment
 * so we can detect when a dragged party rotates or shifts chairs.
 */
export function getPreviewSlotSignature(
  tableIdx: number | null,
  previewSlots: Array<SeatedCustomer | null> | null
): string | null {
  if (tableIdx === null || !previewSlots) return null;
  return `${tableIdx}:${previewSlots.map((c) => c?.id ?? '_').join(',')}`;
}

/**
 * Returns the chair indices in `previewSlots` where the customer matches the
 * chair color preference (or prefers a different color for picky archetypes).
 * Supports multi-stool Counter Bar runs via `allSlots`.
 */
export function getMatchedSeatIndicesForPreview(
  slot: TableSlot,
  party: CustomerParty,
  previewSlots: Array<SeatedCustomer | null> | null,
  allSlots?: TableSlot[]
): number[] {
  if (!previewSlots) return [];
  const archSpec = ARCHETYPE_RULES[party.archetype];
  const matched: number[] = [];

  if (isCounterBarSlot(slot) && allSlots) {
    const run = getCounterBarRunStartingAt(allSlots, slot.slotIndex, party.size);
    if (!run) return [];
    for (let cIdx = 0; cIdx < previewSlots.length; cIdx++) {
      const cust = previewSlots[cIdx];
      const stoolIdx = run.slotIndices[cIdx];
      const stool = stoolIdx !== undefined ? allSlots[stoolIdx] : undefined;
      if (!cust || !stool) continue;
      const seatColor = stool.seatColors[0] ?? null;
      const isMatch = archSpec?.prefersDifferentChairColor
        ? Boolean(seatColor && seatColor !== cust.colorId)
        : Boolean(seatColor && seatColor === cust.colorId);
      if (isMatch) matched.push(cIdx);
    }
    return matched;
  }

  for (let sIdx = 0; sIdx < previewSlots.length; sIdx++) {
    const cust = previewSlots[sIdx];
    if (!cust) continue;
    const seatColor = slot.seatColors[sIdx];
    const isMatch = archSpec?.prefersDifferentChairColor
      ? Boolean(seatColor && seatColor !== cust.colorId)
      : Boolean(seatColor && seatColor === cust.colorId);
    if (isMatch) {
      matched.push(sIdx);
    }
  }
  return matched;
}

/**
 * Creates canonical floor sparkle bursts anchored at each matched seat chair or bar stool.
 */
export function buildHoverSeatSparkles(
  slot: TableSlot,
  previewSlots: Array<SeatedCustomer | null>,
  seatIndices: number[],
  nowMs: number = Date.now(),
  allSlots?: TableSlot[]
): HoverSeatSparkle[] {
  const bursts: HoverSeatSparkle[] = [];
  const tableElevY = resolveTableSurfaceElevationY(slot);

  if (isCounterBarSlot(slot) && allSlots) {
    const run = getCounterBarRunStartingAt(
      allSlots,
      slot.slotIndex,
      previewSlots.filter(Boolean).length
    );
    if (!run) return bursts;
    for (const cIdx of seatIndices) {
      const stoolIdx = run.slotIndices[cIdx];
      const stool = stoolIdx !== undefined ? allSlots[stoolIdx] : undefined;
      const cust = previewSlots[cIdx];
      if (!stool || !cust) continue;
      const seatColor = stool.seatColors[0] ?? null;
      const colorHex = seatColor
        ? BISTRO_COLOR_THEMES[seatColor]?.trimHex ?? '#FDE047'
        : '#FDE047';
      bursts.push({
        id: nextFxId('hspark'),
        x: stool.x,
        y: stool.y + 6,
        elevationY: tableElevY,
        colorHex,
        createdAtMs: nowMs,
      });
    }
    return bursts;
  }

  const seatOffsets = getSeatOffsetsForTableSlot(slot);
  for (const sIdx of seatIndices) {
    const offset = seatOffsets[sIdx];
    const cust = previewSlots[sIdx];
    if (!offset || !cust) continue;
    const seatColor = slot.seatColors[sIdx];
    const colorHex = seatColor
      ? BISTRO_COLOR_THEMES[seatColor]?.trimHex ?? '#FDE047'
      : '#FDE047';
    bursts.push({
      id: nextFxId('hspark'),
      x: slot.x + offset.x,
      y: slot.y + offset.y - 12,
      elevationY: tableElevY,
      colorHex,
      createdAtMs: nowMs,
    });
  }
  return bursts;
}

/**
 * Evaluates why dropping a party onto `slot` failed, returning null if valid.
 */
export function buildWrongTableHintForParty(
  slot: TableSlot,
  party: CustomerParty,
  nowMs: number = Date.now(),
  allSlots?: TableSlot[]
): WrongTableHint | null {
  const tableElevY = resolveTableSurfaceElevationY(slot);
  if (isCounterBarSlot(slot) && allSlots) {
    const run = findCounterBarSeatRun(allSlots, party.size, slot.x, slot.y, getBarGroupId(slot));
    if (run) return null;
    const emptyBarSeats = allSlots.filter(
      (s) => isSameBarGroup(s, slot) && s.state === 'EMPTY' && s.barLeadSlotIndex == null
    ).length;
    return {
      id: nextFxId('wtable'),
      slotIndex: slot.slotIndex,
      x: slot.x,
      y: slot.y,
      elevationY: tableElevY,
      reason: emptyBarSeats > 0 ? 'CAPACITY' : 'BUSY',
      partySize: party.size,
      tableCapacity: Math.max(1, emptyBarSeats),
      createdAtMs: nowMs,
    };
  }

  const isDecorating = Boolean(
    (slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0) ||
      (slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0)
  );
  const isEmpty = slot.state === 'EMPTY' && !isDecorating;

  if (isEmpty && slot.capacity >= party.size) {
    return null;
  }

  return {
    id: nextFxId('wtable'),
    slotIndex: slot.slotIndex,
    x: slot.x,
    y: slot.y,
    elevationY: tableElevY,
    reason: isEmpty && slot.capacity < party.size ? 'CAPACITY' : 'BUSY',
    partySize: party.size,
    tableCapacity: slot.capacity,
    createdAtMs: nowMs,
  };
}

/**
 * Resolves which drop zone (packaging table, dining/bar/booth table, or waiting party)
 * lies under canonical floor coordinates `(floorX, floorY)` at optional `floorElevationY`.
 */
export function findFloorDropTarget(
  floorX: number,
  floorY: number,
  slots: TableSlot[],
  waitingQueue: CustomerParty[],
  hasPhoneOrders: boolean,
  packagingHit: { x: number; y: number; halfW: number; halfH: number },
  waitingHit: { x: number; slotY: readonly number[]; halfW: number; halfH: number },
  floorElevationY?: number,
  topology?: FloorTopologyContext
): DropHitTarget {
  const nearGround = floorElevationY === undefined || Math.abs(floorElevationY) <= 45;
  if (
    nearGround &&
    hasPhoneOrders &&
    Math.abs(floorX - packagingHit.x) <= packagingHit.halfW &&
    Math.abs(floorY - packagingHit.y) <= packagingHit.halfH
  ) {
    return { kind: 'PACKAGING' };
  }
  for (const slot of slots) {
    if (floorElevationY !== undefined) {
      const slotElev = resolveTableSurfaceElevationY(slot, topology);
      if (Math.abs(slotElev - floorElevationY) > 45) continue;
    }
    const rect = getTableSlotObstacleRect(slot, false);
    const padX = slot.tableVariant === 'COUNTER_BAR' ? 0 : 6;
    const padY = slot.tableVariant === 'COUNTER_BAR' ? 12 : 4;
    if (
      floorX >= rect.left - padX &&
      floorX <= rect.right + padX &&
      floorY >= rect.top - padY &&
      floorY <= rect.bottom + padY
    ) {
      return { kind: 'TABLE', slot };
    }
  }
  if (!nearGround) return null;
  const fallbackSlotY = waitingHit.slotY[waitingHit.slotY.length - 1] ?? 664;
  for (let i = 0; i < waitingQueue.length; i++) {
    const wy = waitingHit.slotY[i] ?? fallbackSlotY;
    if (
      Math.abs(floorX - waitingHit.x) <= waitingHit.halfW &&
      Math.abs(floorY - wy) <= waitingHit.halfH
    ) {
      return { kind: 'WAITING', party: waitingQueue[i] };
    }
  }
  return null;
}
