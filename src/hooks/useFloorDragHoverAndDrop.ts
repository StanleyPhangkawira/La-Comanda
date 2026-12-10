import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CookingTicket,
  CustomerParty,
  SeatedCustomer,
  TableSlot,
} from '../types/game';
import {
  createInitialSeatedSlots,
  rotateSeatedSlotsClockwise,
  rotateSeatedSlotsCounterClockwise,
  snapPartyToClosestChair,
} from '../engine/tableProgression';
import { DragState, DrinkTarget, DropHitTarget } from '../components/floor/floorCoords';
import { getSeatOffsetsForTableSlot } from '../engine/worldMechanics';
import {
  findCounterBarSeatRun,
  getBarGroupId,
  isCounterBarSlot,
  resolveBarLeadSlotIndex,
} from '../engine/counterBarLogic';
import {
  buildHoverSeatSparkles,
  buildWrongTableHintForParty,
  getMatchedSeatIndicesForPreview,
  getPreviewSlotSignature,
  HOVER_SPARKLE_LIFETIME_MS,
  HoverSeatSparkle,
  setDragStateElevationY,
  WRONG_TABLE_HINT_LIFETIME_MS,
  WrongTableHint,
} from './dragFeedbackHelpers';
import { playHoverSeatMatchSfx, playSeatRotateSfx, playWrongTableDropSfx } from '../utils/dragFeedbackSfx';

export type PendingDrag =
  | { pointerId: number; startX: number; startY: number; kind: 'PARTY'; party: CustomerParty }
  | { pointerId: number; startX: number; startY: number; kind: 'DRINK' | 'DESSERT' | 'TAPAS' | 'STYLIST' }
  | { pointerId: number; startX: number; startY: number; kind: 'TRAY'; ticket: CookingTicket };

export function computePartyDragSnapshotHelper(
  party: CustomerParty,
  floorX: number,
  floorY: number,
  floorElevationY: number | undefined,
  slots: TableSlot[],
  hit: DropHitTarget
): DragState {
  const elev = floorElevationY ?? 0;
  if (hit?.kind === 'TABLE' && isCounterBarSlot(hit.slot)) {
    const barRun = findCounterBarSeatRun(slots, party.size, floorX, floorY, getBarGroupId(hit.slot));
    return setDragStateElevationY(
      barRun
        ? { type: 'PARTY', party, svgX: floorX, svgY: floorY, hoveredTableIdx: barRun.leadSlotIndex, spinAnchorX: floorX, previewSlots: [...party.customers] }
        : { type: 'PARTY', party, svgX: floorX, svgY: floorY, hoveredTableIdx: null, spinAnchorX: null, previewSlots: null },
      elev
    );
  }

  const hoveredSlot =
    hit?.kind === 'TABLE' &&
    !hit.slot.isLocked &&
    hit.slot.state === 'EMPTY' &&
    !(hit.slot.decorSetupTimerSec && hit.slot.decorSetupTimerSec > 0) &&
    hit.slot.capacity >= party.size
      ? hit.slot
      : null;

  if (hoveredSlot) {
    const snapped = snapPartyToClosestChair(
      party.customers,
      hoveredSlot.capacity,
      getSeatOffsetsForTableSlot(hoveredSlot),
      floorX - hoveredSlot.x,
      floorY - hoveredSlot.y
    );
    return setDragStateElevationY(
      { type: 'PARTY', party, svgX: floorX, svgY: floorY, hoveredTableIdx: hoveredSlot.slotIndex, spinAnchorX: floorX, previewSlots: snapped },
      elev
    );
  }

  return setDragStateElevationY(
    { type: 'PARTY', party, svgX: floorX, svgY: floorY, hoveredTableIdx: null, spinAnchorX: null, previewSlots: null },
    elev
  );
}

export function useFloorDragHoverFeedback(slots: TableSlot[]) {
  const [hoverSeatSparkles, setHoverSeatSparkles] = useState<HoverSeatSparkle[]>([]);
  const [wrongTableHints, setWrongTableHints] = useState<WrongTableHint[]>([]);
  const lastPreviewSigRef = useRef<string | null>(null);
  const lastMatchedSeatKeyRef = useRef<string | null>(null);
  const fxTimersRef = useRef<number[]>([]);

  const scheduleFxCleanup = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(() => {
      fxTimersRef.current = fxTimersRef.current.filter((t) => t !== id);
      fn();
    }, delayMs);
    fxTimersRef.current.push(id);
  }, []);

  useEffect(() => () => {
    for (const id of fxTimersRef.current) window.clearTimeout(id);
    fxTimersRef.current = [];
  }, []);

  const resetHoverFeedback = useCallback(() => {
    lastPreviewSigRef.current = null;
    lastMatchedSeatKeyRef.current = null;
  }, []);

  const inspectPartyHoverFeedback = useCallback(
    (nextDrag: DragState | null, isWheelRotate: boolean) => {
      if (!nextDrag || nextDrag.type !== 'PARTY' || nextDrag.hoveredTableIdx === null || !nextDrag.previewSlots) {
        lastPreviewSigRef.current = null;
        lastMatchedSeatKeyRef.current = null;
        return;
      }
      const sig = getPreviewSlotSignature(nextDrag.hoveredTableIdx, nextDrag.previewSlots);
      if (!sig || sig === lastPreviewSigRef.current) return;
      const prevSig = lastPreviewSigRef.current;
      if (isWheelRotate || (prevSig && prevSig.startsWith(`${nextDrag.hoveredTableIdx}:`))) {
        playSeatRotateSfx();
      }
      lastPreviewSigRef.current = sig;

      const slot = slots.find((s) => s.slotIndex === nextDrag.hoveredTableIdx);
      if (!slot) return;
      const matched = getMatchedSeatIndicesForPreview(slot, nextDrag.party, nextDrag.previewSlots, slots);
      const matchKey = `${nextDrag.hoveredTableIdx}:${matched.join(',')}`;
      if (matched.length > 0 && matchKey !== lastMatchedSeatKeyRef.current) {
        playHoverSeatMatchSfx(matched.length);
        const sparkles = buildHoverSeatSparkles(slot, nextDrag.previewSlots, matched, Date.now(), slots);
        if (sparkles.length > 0) {
          const ids = new Set(sparkles.map((sp) => sp.id));
          setHoverSeatSparkles((prev) => [...prev.slice(-14), ...sparkles]);
          scheduleFxCleanup(() => setHoverSeatSparkles((prev) => prev.filter((sp) => !ids.has(sp.id))), HOVER_SPARKLE_LIFETIME_MS);
        }
      }
      lastMatchedSeatKeyRef.current = matchKey;
    },
    [scheduleFxCleanup, slots]
  );

  const pushWrongTableHint = useCallback(
    (targetSlot: TableSlot, party: CustomerParty, passAllSlots?: TableSlot[]) => {
      playWrongTableDropSfx();
      const hint = buildWrongTableHintForParty(targetSlot, party, passAllSlots ? Date.now() : undefined, passAllSlots);
      if (hint) {
        setWrongTableHints((prev) => [...prev.slice(-6), hint]);
        scheduleFxCleanup(() => setWrongTableHints((prev) => prev.filter((h) => h.id !== hint.id)), WRONG_TABLE_HINT_LIFETIME_MS);
      }
    },
    [scheduleFxCleanup]
  );

  return { hoverSeatSparkles, wrongTableHints, resetHoverFeedback, inspectPartyHoverFeedback, pushWrongTableHint };
}

export function executeFloorDropAction(params: {
  active: DragState;
  hit: DropHitTarget;
  coords: { x: number; y: number };
  slots: TableSlot[];
  onSeatPartyImmediate: (partyId: string, slotIndex: number, overrideSlots?: Array<SeatedCustomer | null>) => void;
  pushWrongTableHint: (targetSlot: TableSlot, party: CustomerParty, passAllSlots?: TableSlot[]) => void;
  onGiveDrink: (target: DrinkTarget) => void;
  onGiveDessert?: (slotIndex: number) => void;
  onGiveTapas?: (slotIndex: number) => void;
  onAssignStylist?: (slotIndex: number) => void;
  onDragServeTray: (ticketId: string, slotIndex: number) => void;
  onDragServePackaging?: (ticketId: string) => void;
}): void {
  const { active, hit, coords, slots, onSeatPartyImmediate, pushWrongTableHint, onGiveDrink, onGiveDessert, onGiveTapas, onAssignStylist, onDragServeTray, onDragServePackaging } = params;
  if (active.type === 'PARTY' && hit?.kind === 'TABLE') {
    const targetSlot = hit.slot;
    if (isCounterBarSlot(targetSlot)) {
      const barRun = findCounterBarSeatRun(slots, active.party.size, coords.x, coords.y, getBarGroupId(targetSlot));
      if (barRun) onSeatPartyImmediate(active.party.id, barRun.leadSlotIndex, [...active.party.customers]);
      else pushWrongTableHint(targetSlot, active.party, slots);
    } else if (
      !targetSlot.isLocked &&
      targetSlot.state === 'EMPTY' &&
      !(targetSlot.decorSetupTimerSec && targetSlot.decorSetupTimerSec > 0) &&
      targetSlot.capacity >= active.party.size
    ) {
      const snapped = active.hoveredTableIdx === targetSlot.slotIndex && active.previewSlots
        ? active.previewSlots
        : snapPartyToClosestChair(active.party.customers, targetSlot.capacity, getSeatOffsetsForTableSlot(targetSlot), coords.x - targetSlot.x, coords.y - targetSlot.y);
      onSeatPartyImmediate(active.party.id, targetSlot.slotIndex, snapped ?? createInitialSeatedSlots(active.party.customers, targetSlot.capacity));
    } else {
      pushWrongTableHint(targetSlot, active.party);
    }
  } else if (active.type === 'DRINK' && hit) {
    if (hit.kind === 'WAITING') onGiveDrink({ kind: 'WAITING', partyId: hit.party.id });
    else if (hit.kind === 'TABLE') {
      const leadIdx = resolveBarLeadSlotIndex(slots, hit.slot.slotIndex);
      const lead = slots[leadIdx];
      if (lead?.state === 'OCCUPIED' && lead.party && lead.party.phase !== 'CELEBRATING_PAYMENT') onGiveDrink({ kind: 'TABLE', slotIndex: leadIdx });
    }
  } else if (active.type === 'DESSERT' && hit?.kind === 'TABLE') {
    const leadIdx = resolveBarLeadSlotIndex(slots, hit.slot.slotIndex);
    if (slots[leadIdx]?.state === 'OCCUPIED' && slots[leadIdx]?.party?.phase === 'WAITING_DESSERT') onGiveDessert?.(leadIdx);
  } else if (active.type === 'TAPAS' && hit?.kind === 'TABLE') {
    const leadIdx = resolveBarLeadSlotIndex(slots, hit.slot.slotIndex);
    const tp = slots[leadIdx]?.party;
    if (slots[leadIdx]?.state === 'OCCUPIED' && tp?.wantsTapas && !tp.tapasServed && (tp.phase === 'READING_MENU' || tp.phase === 'READY_TO_ORDER') && tp.orderStatus !== 'SERVED') onGiveTapas?.(leadIdx);
  } else if (active.type === 'STYLIST' && hit?.kind === 'TABLE') {
    if (!hit.slot.isLocked && !isCounterBarSlot(hit.slot) && hit.slot.state === 'EMPTY' && !hit.slot.isDecorated && !(hit.slot.decorSetupTimerSec && hit.slot.decorSetupTimerSec > 0)) onAssignStylist?.(hit.slot.slotIndex);
  } else if (active.type === 'TRAY' && hit?.kind === 'TABLE' && active.ticket.targetType !== 'PACKAGING') {
    onDragServeTray(active.ticket.id, resolveBarLeadSlotIndex(slots, hit.slot.slotIndex));
  } else if (active.type === 'TRAY' && hit?.kind === 'PACKAGING' && active.ticket.targetType === 'PACKAGING') {
    onDragServePackaging?.(active.ticket.id);
  }
}

export function useDragWindowListeners(params: {
  pendingDragRef: React.MutableRefObject<PendingDrag | null>;
  dragStateRef: React.MutableRefObject<DragState | null>;
  latestPointerHandlersRef: React.MutableRefObject<{
    move: (pointerId: number, clientX: number, clientY: number) => void;
    end: (pointerId: number, clientX: number, clientY: number, isCancel: boolean) => void;
    commitDragState: (next: DragState | null) => void;
    inspectPartyHoverFeedback: (nextDrag: DragState | null, isWheelRotate: boolean) => void;
    slots: TableSlot[];
  }>;
}) {
  const { pendingDragRef, dragStateRef, latestPointerHandlersRef } = params;
  useEffect(() => {
    const onWindowPointerMove = (e: PointerEvent) => {
      if (!pendingDragRef.current && !dragStateRef.current) return;
      latestPointerHandlersRef.current.move(e.pointerId, e.clientX, e.clientY);
    };
    const onWindowPointerUp = (e: PointerEvent) => {
      if (!pendingDragRef.current && !dragStateRef.current) return;
      latestPointerHandlersRef.current.end(e.pointerId, e.clientX, e.clientY, false);
    };
    const onWindowPointerCancel = (e: PointerEvent) => {
      if (!pendingDragRef.current && !dragStateRef.current) return;
      latestPointerHandlersRef.current.end(e.pointerId, e.clientX, e.clientY, true);
    };
    const onWindowWheel = (e: WheelEvent) => {
      const current = dragStateRef.current;
      if (current?.type === 'PARTY' && current.previewSlots) {
        const hoveredSlot = current.hoveredTableIdx !== null ? latestPointerHandlersRef.current.slots[current.hoveredTableIdx] : null;
        if (isCounterBarSlot(hoveredSlot)) return;
        e.preventDefault();
        const nextDrag: DragState = {
          ...current,
          previewSlots: e.deltaY >= 0 ? rotateSeatedSlotsClockwise(current.previewSlots) : rotateSeatedSlotsCounterClockwise(current.previewSlots),
        };
        setDragStateElevationY(nextDrag, current ? (hoveredSlot?.surfaceElevationY ?? 0) : 0);
        latestPointerHandlersRef.current.commitDragState(nextDrag);
        latestPointerHandlersRef.current.inspectPartyHoverFeedback(nextDrag, true);
      }
    };
    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);
    window.addEventListener('wheel', onWindowWheel, { passive: false });
    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerCancel);
      window.removeEventListener('wheel', onWindowWheel);
    };
  }, [pendingDragRef, dragStateRef, latestPointerHandlersRef]);
}
