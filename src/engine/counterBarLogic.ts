import { TableSlot, TableState } from '../types/game';

/**
 * Unified Free-Combine Counter Bar constants & atomic state helpers.
 *
 * Each Counter Bar is composed of `N` (4..8, default 6 in World 9) contiguous linked stool
 * slots (`barSeatIndex: 0..N-1`) sharing a `barGroupId` (default `'bar_0'`), spaced evenly by
 * `COUNTER_BAR_SEAT_SPACING` (88px). Multiple independent Counter Bars can coexist in the same
 * room, and any combination of parties whose sizes sum to <= N can sit together left-to-right.
 */
export const COUNTER_BAR_SEAT_COUNT = 6;
export const COUNTER_BAR_MIN_SEATS = 4;
export const COUNTER_BAR_MAX_SEATS = 8;
export const DEFAULT_BAR_GROUP_ID = 'bar_0';
export const COUNTER_BAR_Y = 132;
export const COUNTER_BAR_SEAT_SPACING = 88;
export const COUNTER_BAR_STOOL_XS: readonly number[] = [420, 508, 596, 684, 772, 860];
export const COUNTER_BAR_CENTER_X = 640;
export const COUNTER_BAR_TOTAL_WIDTH = 564;

export function isCounterBarSlot(
  slot: Pick<TableSlot, 'tableVariant'> | null | undefined
): boolean {
  return slot?.tableVariant === 'COUNTER_BAR';
}

export function getBarGroupId(
  slot: Pick<TableSlot, 'tableVariant' | 'barGroupId'> | null | undefined
): string | null {
  if (!slot || slot.tableVariant !== 'COUNTER_BAR') return null;
  return slot.barGroupId ?? DEFAULT_BAR_GROUP_ID;
}

export function isSameBarGroup(
  a: Pick<TableSlot, 'tableVariant' | 'barGroupId'> | null | undefined,
  b: Pick<TableSlot, 'tableVariant' | 'barGroupId'> | null | undefined
): boolean {
  const ga = getBarGroupId(a);
  if (!ga) return false;
  return ga === getBarGroupId(b);
}

/**
 * Returns all Counter Bar slots belonging to `barGroupId`, sorted left-to-right by `barSeatIndex`.
 */
export function getBarSlotsInGroup(slots: TableSlot[], barGroupId: string): TableSlot[] {
  return slots
    .filter((s) => getBarGroupId(s) === barGroupId)
    .sort((a, b) => (a.barSeatIndex ?? 0) - (b.barSeatIndex ?? 0));
}

/**
 * Returns all distinct `barGroupId`s present in `slots` in encounter order.
 */
export function getDistinctBarGroupIds(slots: TableSlot[]): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < slots.length; i++) {
    const gid = getBarGroupId(slots[i]);
    if (gid && !seen.has(gid)) {
      seen.add(gid);
      ids.push(gid);
    }
  }
  return ids;
}

export interface CounterBarGroupBounds {
  barGroupId: string;
  leadSlot: TableSlot;
  stools: TableSlot[];
  seatCount: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  centerX: number;
  centerY: number;
}

/**
 * Computes the unified canonical bounding box and center of a Counter Bar group.
 */
export function getBarGroupBounds(
  slots: TableSlot[],
  barGroupId: string
): CounterBarGroupBounds | null {
  const stools = getBarSlotsInGroup(slots, barGroupId);
  if (stools.length === 0) return null;
  const first = stools[0];
  const last = stools[stools.length - 1];
  const halfSlice = COUNTER_BAR_SEAT_SPACING * 0.5;
  const left = Math.min(first.x, last.x) - halfSlice;
  const right = Math.max(first.x, last.x) + halfSlice;
  const centerY = first.y;
  return {
    barGroupId,
    leadSlot: first,
    stools,
    seatCount: stools.length,
    left,
    right,
    top: centerY - 54,
    bottom: centerY + 54,
    centerX: (first.x + last.x) * 0.5,
    centerY,
  };
}

export function isCounterBarCompanion(
  slot: Pick<TableSlot, 'tableVariant' | 'barLeadSlotIndex'> | null | undefined
): boolean {
  return Boolean(
    slot &&
      slot.tableVariant === 'COUNTER_BAR' &&
      slot.barLeadSlotIndex !== undefined &&
      slot.barLeadSlotIndex !== null
  );
}

/**
 * Resolves any Counter Bar stool slotIndex (lead or companion) to the owning lead slotIndex.
 * For non-bar tables or empty bar stools, returns the input slotIndex unchanged.
 */
export function resolveBarLeadSlotIndex(slots: TableSlot[], slotIndex: number): number {
  const slot = slots[slotIndex];
  if (!slot || slot.tableVariant !== 'COUNTER_BAR') return slotIndex;
  if (slot.barLeadSlotIndex !== undefined && slot.barLeadSlotIndex !== null) {
    return slot.barLeadSlotIndex;
  }
  return slotIndex;
}

/**
 * Returns the ordered array of slotIndices belonging to a Counter Bar party/dirty group
 * starting at `leadSlotIndex` (left-to-right), strictly scoped to the same `barGroupId`.
 */
export function getBarGroupSlotIndices(
  slots: TableSlot[],
  slotIndex: number
): number[] {
  const leadSlotIndex = resolveBarLeadSlotIndex(slots, slotIndex);
  const lead = slots[leadSlotIndex];
  const gid = getBarGroupId(lead);
  if (!lead || !gid) return [leadSlotIndex];
  const span = Math.max(1, lead.barSpan ?? lead.party?.size ?? 1);
  const startBarIdx = lead.barSeatIndex ?? 0;
  const barSlots = getBarSlotsInGroup(slots, gid);

  const indices: number[] = [];
  for (let offset = 0; offset < span; offset++) {
    const match = barSlots.find((s) => (s.barSeatIndex ?? -1) === startBarIdx + offset);
    if (match) indices.push(match.slotIndex);
  }
  return indices.length > 0 ? indices : [leadSlotIndex];
}

/**
 * Horizontal offset (in canonical px relative to the lead stool's `x`) to the center
 * of a `span`-stool Counter Bar group.
 */
export function getBarSpanCenterOffsetX(span: number): number {
  return ((Math.max(1, span) - 1) * COUNTER_BAR_SEAT_SPACING) * 0.5;
}

/**
 * Canonical horizontal center X of a Counter Bar lead slot's occupied/dirty group
 * (or the slot's own `x` for standard tables and empty single stools).
 */
export function getBarGroupCenterX(slot: TableSlot): number {
  if (slot.tableVariant !== 'COUNTER_BAR') return slot.x;
  const span = Math.max(1, slot.barSpan ?? slot.party?.size ?? 1);
  return slot.x + getBarSpanCenterOffsetX(span);
}

/**
 * Width (in canonical px) for a floor outline wrapping `span` contiguous bar stools.
 */
export function getBarSpanOutlineWidth(span: number): number {
  return Math.max(1, span) * COUNTER_BAR_SEAT_SPACING + 16;
}

export interface CounterBarSeatRun {
  leadSlotIndex: number;
  leadBarSeatIndex: number;
  slotIndices: number[];
  centerX: number;
}

/**
 * Finds the best contiguous run of `partySize` EMPTY Counter Bar stools closest to
 * `(pointerX, pointerY)` (breaking ties left-to-right), checking each `barGroupId`
 * independently so a run never bridges across two separate Counter Bars.
 */
export function findCounterBarSeatRun(
  slots: TableSlot[],
  partySize: number,
  pointerX: number = COUNTER_BAR_CENTER_X,
  pointerY?: number,
  barGroupId?: string | null
): CounterBarSeatRun | null {
  if (partySize < 1 || partySize > COUNTER_BAR_MAX_SEATS) return null;
  const groupIds = barGroupId ? [barGroupId] : getDistinctBarGroupIds(slots);
  if (groupIds.length === 0) return null;

  let best: CounterBarSeatRun | null = null;
  let bestDist = Infinity;

  for (let g = 0; g < groupIds.length; g++) {
    const barSlots = getBarSlotsInGroup(slots, groupIds[g]);
    if (barSlots.length < partySize) continue;

    for (let i = 0; i <= barSlots.length - partySize; i++) {
      let allEmpty = true;
      for (let k = 0; k < partySize; k++) {
        const s = barSlots[i + k];
        const expectedSeatIdx = (barSlots[i].barSeatIndex ?? i) + k;
        if (
          !s ||
          (s.barSeatIndex ?? i + k) !== expectedSeatIdx ||
          s.state !== 'EMPTY' ||
          s.barLeadSlotIndex != null ||
          (s.decorSetupTimerSec ?? 0) > 0 ||
          (s.decorFinishTimerSec ?? 0) > 0
        ) {
          allEmpty = false;
          break;
        }
      }
      if (!allEmpty) continue;

      const first = barSlots[i];
      const last = barSlots[i + partySize - 1];
      const centerX = (first.x + last.x) * 0.5;
      const dist =
        pointerY !== undefined
          ? Math.hypot(pointerX - centerX, pointerY - first.y)
          : Math.abs(pointerX - centerX);
      if (dist < bestDist - 0.5) {
        bestDist = dist;
        best = {
          leadSlotIndex: first.slotIndex,
          leadBarSeatIndex: first.barSeatIndex ?? i,
          slotIndices: barSlots.slice(i, i + partySize).map((s) => s.slotIndex),
          centerX,
        };
      }
    }
  }

  return best;
}

/**
 * Returns true if any Counter Bar currently has a contiguous run of `partySize` empty stools.
 */
export function hasAnyCounterBarRunForSize(slots: TableSlot[], partySize: number): boolean {
  return findCounterBarSeatRun(slots, partySize, COUNTER_BAR_CENTER_X) !== null;
}

/**
 * Validates that a specific `leadSlotIndex` starts a contiguous run of `partySize` empty stools
 * within its own `barGroupId`.
 */
export function getCounterBarRunStartingAt(
  slots: TableSlot[],
  leadSlotIndex: number,
  partySize: number
): CounterBarSeatRun | null {
  const lead = slots[leadSlotIndex];
  const gid = getBarGroupId(lead);
  if (!lead || !gid || partySize < 1) return null;
  const barSlots = getBarSlotsInGroup(slots, gid);
  const startPos = barSlots.findIndex((s) => s.slotIndex === leadSlotIndex);
  if (startPos < 0 || startPos + partySize > barSlots.length) return null;

  const slice = barSlots.slice(startPos, startPos + partySize);
  const baseSeatIdx = lead.barSeatIndex ?? startPos;
  for (let k = 0; k < slice.length; k++) {
    const s = slice[k];
    if (
      (s.barSeatIndex ?? startPos + k) !== baseSeatIdx + k ||
      s.state !== 'EMPTY' ||
      s.barLeadSlotIndex != null ||
      (s.decorSetupTimerSec ?? 0) > 0 ||
      (s.decorFinishTimerSec ?? 0) > 0
    ) {
      return null;
    }
  }

  return {
    leadSlotIndex: lead.slotIndex,
    leadBarSeatIndex: baseSeatIdx,
    slotIndices: slice.map((s) => s.slotIndex),
    centerX: (slice[0].x + slice[slice.length - 1].x) * 0.5,
  };
}

/**
 * Atomically transitions an entire Counter Bar group (lead + companion stools) to `'DIRTY'`
 * or `'EMPTY'` without touching any adjacent seated parties on the Counter Bar.
 */
export function transitionBarGroupState(
  slots: TableSlot[],
  slotIndex: number,
  nextState: Extract<TableState, 'DIRTY' | 'EMPTY'>
): TableSlot[] {
  const leadSlotIndex = resolveBarLeadSlotIndex(slots, slotIndex);
  const lead = slots[leadSlotIndex];
  if (!lead || lead.tableVariant !== 'COUNTER_BAR') {
    return slots.map((s) =>
      s.slotIndex === leadSlotIndex
        ? {
            ...s,
            state: nextState,
            party: null,
            dirtyDishes: nextState === 'EMPTY' ? undefined : s.dirtyDishes,
          }
        : s
    );
  }
  const groupSet = new Set(getBarGroupSlotIndices(slots, leadSlotIndex));
  const span = groupSet.size;
  return slots.map((s) => {
    if (!groupSet.has(s.slotIndex)) return s;
    if (nextState === 'EMPTY') {
      return {
        ...s,
        state: 'EMPTY' as const,
        party: null,
        dirtyDishes: undefined,
        barSpan: undefined,
        barLeadSlotIndex: null,
      };
    }
    const isLead = s.slotIndex === leadSlotIndex;
    return {
      ...s,
      state: 'DIRTY' as const,
      party: null,
      barSpan: isLead ? span : 0,
      barLeadSlotIndex: isLead ? null : leadSlotIndex,
    };
  });
}

/**
 * Returns local seat offsets (relative to `leadSlot.x, leadSlot.y`) for all `span` stools
 * occupied by a Counter Bar party, facing `'back'` (upward toward the counter).
 */
export function getCounterBarPartySeatOffsets(span: number): Array<{
  x: number;
  y: number;
  side: 'left' | 'right';
  facing: 'back';
  dishX: number;
  dishY: number;
}> {
  const count = Math.max(1, Math.min(COUNTER_BAR_MAX_SEATS, span));
  return Array.from({ length: count }, (_, idx) => ({
    x: idx * COUNTER_BAR_SEAT_SPACING,
    y: 18,
    side: idx < count / 2 ? 'left' : 'right',
    facing: 'back' as const,
    dishX: idx * COUNTER_BAR_SEAT_SPACING,
    dishY: -22,
  }));
}
