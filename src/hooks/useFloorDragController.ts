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
import {
  DragState,
  DrinkTarget,
  DropHitTarget,
} from '../components/floor/floorCoords';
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
  findFloorDropTarget,
  getMatchedSeatIndicesForPreview,
  getPreviewSlotSignature,
  HOVER_SPARKLE_LIFETIME_MS,
  HoverSeatSparkle,
  WRONG_TABLE_HINT_LIFETIME_MS,
  WrongTableHint,
} from './dragFeedbackHelpers';
import {
  playHoverSeatMatchSfx,
  playPartyGrabSfx,
  playSeatRotateSfx,
  playWrongTableDropSfx,
} from '../utils/dragFeedbackSfx';

type PendingDrag =
  | {
      pointerId: number;
      startX: number;
      startY: number;
      kind: 'PARTY';
      party: CustomerParty;
    }
  | {
      pointerId: number;
      startX: number;
      startY: number;
      kind: 'DRINK' | 'DESSERT' | 'TAPAS' | 'STYLIST';
    }
  | {
      pointerId: number;
      startX: number;
      startY: number;
      kind: 'TRAY';
      ticket: CookingTicket;
    };

export interface UseFloorDragControllerParams {
  svgRef: React.MutableRefObject<SVGSVGElement | null>;
  suppressNextSvgClickRef: React.MutableRefObject<boolean>;
  clientToFloorCoords: (clientX: number, clientY: number) => { x: number; y: number };
  packagingHit: { x: number; y: number; halfW: number; halfH: number };
  waitingHit: { x: number; slotY: readonly number[]; halfW: number; halfH: number };
  /** True when gameplay dragging should be forcefully cancelled/suppressed (e.g., outage, AI screenshot, room editor). */
  cancelDragWhen: boolean;
  isStartingPeriod: boolean;
  electricityOutage: boolean;
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  hasPhoneOrders: boolean;
  hasDrinkCooler: boolean;
  coolerReady: boolean;
  isDrinkArmed: boolean;
  hasDessertStand: boolean;
  hasTapasStand: boolean;
  stylistAvailable: boolean;
  selectedTrayId: string | null;
  onSeatPartyImmediate: (
    partyId: string,
    slotIndex: number,
    overrideSlots?: Array<SeatedCustomer | null>
  ) => void;
  onSelectReadyTray: (ticketId: string | null) => void;
  onToggleDrinkArmed: () => void;
  onClickCoolerStation?: () => void;
  onGiveDrink: (target: DrinkTarget) => void;
  onToggleDessertArmed?: () => void;
  onClickDessertStation?: () => void;
  onGiveDessert?: (slotIndex: number) => void;
  onToggleTapasArmed?: () => void;
  onClickTapasStation?: () => void;
  onGiveTapas?: (slotIndex: number) => void;
  onToggleStylistArmed?: () => void;
  onAssignStylist?: (slotIndex: number) => void;
  onDragServeTray: (ticketId: string, slotIndex: number) => void;
  onDragServePackaging?: (ticketId: string) => void;
}

export function useFloorDragController({
  svgRef,
  suppressNextSvgClickRef,
  clientToFloorCoords,
  packagingHit,
  waitingHit,
  cancelDragWhen,
  isStartingPeriod,
  electricityOutage,
  slots,
  waitingQueue,
  hasPhoneOrders,
  hasDrinkCooler,
  coolerReady,
  isDrinkArmed,
  hasDessertStand,
  hasTapasStand,
  stylistAvailable,
  selectedTrayId,
  onSeatPartyImmediate,
  onSelectReadyTray,
  onToggleDrinkArmed,
  onClickCoolerStation,
  onGiveDrink,
  onToggleDessertArmed,
  onClickDessertStation,
  onGiveDessert,
  onToggleTapasArmed,
  onClickTapasStation,
  onGiveTapas,
  onToggleStylistArmed,
  onAssignStylist,
  onDragServeTray,
  onDragServePackaging,
}: UseFloorDragControllerParams) {
  const [dragState, setDragState] = useState<DragState | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const pendingDragRef = useRef<PendingDrag | null>(null);
  const [hoveredWaitingMember, setHoveredWaitingMember] = useState<{
    partyId: string;
    memberIdx: number;
  } | null>(null);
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

  useEffect(() => {
    return () => {
      for (const id of fxTimersRef.current) {
        window.clearTimeout(id);
      }
      fxTimersRef.current = [];
    };
  }, []);

  const inspectPartyHoverFeedback = useCallback(
    (nextDrag: DragState | null, isWheelRotate: boolean) => {
      if (
        !nextDrag ||
        nextDrag.type !== 'PARTY' ||
        nextDrag.hoveredTableIdx === null ||
        !nextDrag.previewSlots
      ) {
        lastPreviewSigRef.current = null;
        lastMatchedSeatKeyRef.current = null;
        return;
      }

      const sig = getPreviewSlotSignature(nextDrag.hoveredTableIdx, nextDrag.previewSlots);
      if (!sig || sig === lastPreviewSigRef.current) return;

      const prevSig = lastPreviewSigRef.current;
      const sameTableShift = Boolean(
        prevSig && prevSig.startsWith(`${nextDrag.hoveredTableIdx}:`)
      );
      if (isWheelRotate || sameTableShift) {
        playSeatRotateSfx();
      }
      lastPreviewSigRef.current = sig;

      const slot = slots.find((s) => s.slotIndex === nextDrag.hoveredTableIdx);
      if (!slot) return;
      const matched = getMatchedSeatIndicesForPreview(
        slot,
        nextDrag.party,
        nextDrag.previewSlots,
        slots
      );
      const matchKey = `${nextDrag.hoveredTableIdx}:${matched.join(',')}`;
      if (matched.length > 0 && matchKey !== lastMatchedSeatKeyRef.current) {
        playHoverSeatMatchSfx(matched.length);
        const sparkles = buildHoverSeatSparkles(
          slot,
          nextDrag.previewSlots,
          matched,
          Date.now(),
          slots
        );
        if (sparkles.length > 0) {
          const ids = new Set(sparkles.map((sp) => sp.id));
          setHoverSeatSparkles((prev) => [...prev.slice(-14), ...sparkles]);
          scheduleFxCleanup(() => {
            setHoverSeatSparkles((prev) => prev.filter((sp) => !ids.has(sp.id)));
          }, HOVER_SPARKLE_LIFETIME_MS);
        }
      }
      lastMatchedSeatKeyRef.current = matchKey;
    },
    [scheduleFxCleanup, slots]
  );

  const commitDragState = useCallback((next: DragState | null) => {
    dragStateRef.current = next;
    setDragState(next);
  }, []);

  useEffect(() => {
    if (cancelDragWhen) {
      pendingDragRef.current = null;
      activePointerIdRef.current = null;
      lastPreviewSigRef.current = null;
      lastMatchedSeatKeyRef.current = null;
      commitDragState(null);
    }
  }, [cancelDragWhen, commitDragState]);

  const getDropTargetAt = useCallback(
    (floorX: number, floorY: number): DropHitTarget =>
      findFloorDropTarget(
        floorX,
        floorY,
        slots,
        waitingQueue,
        hasPhoneOrders,
        packagingHit,
        waitingHit
      ),
    [hasPhoneOrders, packagingHit, slots, waitingQueue, waitingHit]
  );

  const computePartyDragSnapshot = useCallback(
    (party: CustomerParty, floorX: number, floorY: number): DragState => {
      const hit = getDropTargetAt(floorX, floorY);

      if (hit?.kind === 'TABLE' && isCounterBarSlot(hit.slot)) {
        const barRun = findCounterBarSeatRun(
          slots,
          party.size,
          floorX,
          floorY,
          getBarGroupId(hit.slot)
        );
        if (barRun) {
          return {
            type: 'PARTY',
            party,
            svgX: floorX,
            svgY: floorY,
            hoveredTableIdx: barRun.leadSlotIndex,
            spinAnchorX: floorX,
            // Strictly left-to-right matching waiting-line order
            previewSlots: [...party.customers],
          };
        }
        return {
          type: 'PARTY',
          party,
          svgX: floorX,
          svgY: floorY,
          hoveredTableIdx: null,
          spinAnchorX: null,
          previewSlots: null,
        };
      }

      const hoveredSlot =
        hit?.kind === 'TABLE' &&
        hit.slot.state === 'EMPTY' &&
        !(hit.slot.decorSetupTimerSec && hit.slot.decorSetupTimerSec > 0) &&
        hit.slot.capacity >= party.size
          ? hit.slot
          : null;
      const hoveredValidTable = hoveredSlot ? hoveredSlot.slotIndex : null;

      if (hoveredSlot && hoveredValidTable !== null) {
        const seatOffsets = getSeatOffsetsForTableSlot(hoveredSlot);
        const snapped = snapPartyToClosestChair(
          party.customers,
          hoveredSlot.capacity,
          seatOffsets,
          floorX - hoveredSlot.x,
          floorY - hoveredSlot.y
        );
        return {
          type: 'PARTY',
          party,
          svgX: floorX,
          svgY: floorY,
          hoveredTableIdx: hoveredValidTable,
          spinAnchorX: floorX,
          previewSlots: snapped,
        };
      }

      return {
        type: 'PARTY',
        party,
        svgX: floorX,
        svgY: floorY,
        hoveredTableIdx: null,
        spinAnchorX: null,
        previewSlots: null,
      };
    },
    [getDropTargetAt, slots]
  );

  const handlePointerMoveEvent = useCallback(
    (pointerId: number, clientX: number, clientY: number) => {
      const pending = pendingDragRef.current;
      if (pending && pending.pointerId === pointerId) {
        if (pending.kind === 'DRINK' && !coolerReady) return;
        if (Math.hypot(clientX - pending.startX, clientY - pending.startY) > 7) {
          const coords = clientToFloorCoords(clientX, clientY);
          pendingDragRef.current = null;
          activePointerIdRef.current = pointerId;
          suppressNextSvgClickRef.current = true;
          try {
            svgRef.current?.setPointerCapture?.(pointerId);
          } catch {
            // Ignore synthetic pointers that cannot be captured
          }
          if (pending.kind === 'PARTY') {
            lastPreviewSigRef.current = null;
            lastMatchedSeatKeyRef.current = null;
            playPartyGrabSfx();
            const snap = computePartyDragSnapshot(pending.party, coords.x, coords.y);
            commitDragState(snap);
            inspectPartyHoverFeedback(snap, false);
          } else if (pending.kind === 'TRAY') {
            commitDragState({
              type: 'TRAY',
              ticket: pending.ticket,
              svgX: coords.x,
              svgY: coords.y,
            });
          } else {
            commitDragState({
              type: pending.kind,
              svgX: coords.x,
              svgY: coords.y,
            });
          }
        }
        return;
      }

      const active = dragStateRef.current;
      if (!active || activePointerIdRef.current !== pointerId) return;

      const coords = clientToFloorCoords(clientX, clientY);
      if (active.type !== 'PARTY') {
        commitDragState({ ...active, svgX: coords.x, svgY: coords.y });
        return;
      }
      const snap = computePartyDragSnapshot(active.party, coords.x, coords.y);
      commitDragState(snap);
      inspectPartyHoverFeedback(snap, false);
    },
    [
      clientToFloorCoords,
      commitDragState,
      computePartyDragSnapshot,
      coolerReady,
      inspectPartyHoverFeedback,
      suppressNextSvgClickRef,
      svgRef,
    ]
  );

  const handlePointerEndEvent = useCallback(
    (pointerId: number, clientX: number, clientY: number, isCancel: boolean) => {
      const pending = pendingDragRef.current;
      if (pending && pending.pointerId === pointerId) {
        pendingDragRef.current = null;
        if (!isCancel) {
          if (pending.kind === 'PARTY') {
            if (isDrinkArmed) {
              onGiveDrink({ kind: 'WAITING', partyId: pending.party.id });
            }
          } else if (pending.kind === 'DRINK') {
            if (coolerReady) {
              onToggleDrinkArmed();
            }
            onClickCoolerStation?.();
          } else if (pending.kind === 'DESSERT') {
            onToggleDessertArmed?.();
            onClickDessertStation?.();
          } else if (pending.kind === 'TAPAS') {
            onToggleTapasArmed?.();
            onClickTapasStation?.();
          } else if (pending.kind === 'STYLIST') {
            onToggleStylistArmed?.();
          } else if (pending.kind === 'TRAY') {
            onSelectReadyTray(
              selectedTrayId === pending.ticket.id ? null : pending.ticket.id
            );
          }
        }
        return;
      }

      const active = dragStateRef.current;
      if (!active || activePointerIdRef.current !== pointerId) return;

      activePointerIdRef.current = null;
      lastPreviewSigRef.current = null;
      lastMatchedSeatKeyRef.current = null;
      commitDragState(null);
      try {
        if (svgRef.current?.hasPointerCapture?.(pointerId)) {
          svgRef.current.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore if capture already released
      }

      window.requestAnimationFrame(() => {
        suppressNextSvgClickRef.current = false;
      });

      if (isCancel) return;

      const coords = clientToFloorCoords(clientX, clientY);
      const hit = getDropTargetAt(coords.x, coords.y);

      if (active.type === 'PARTY' && hit?.kind === 'TABLE') {
        const targetSlot = hit.slot;
        if (isCounterBarSlot(targetSlot)) {
          const barRun = findCounterBarSeatRun(
            slots,
            active.party.size,
            coords.x,
            coords.y,
            getBarGroupId(targetSlot)
          );
          if (barRun) {
            onSeatPartyImmediate(active.party.id, barRun.leadSlotIndex, [
              ...active.party.customers,
            ]);
          } else {
            playWrongTableDropSfx();
            const hint = buildWrongTableHintForParty(
              targetSlot,
              active.party,
              Date.now(),
              slots
            );
            if (hint) {
              setWrongTableHints((prev) => [...prev.slice(-6), hint]);
              scheduleFxCleanup(() => {
                setWrongTableHints((prev) => prev.filter((h) => h.id !== hint.id));
              }, WRONG_TABLE_HINT_LIFETIME_MS);
            }
          }
        } else if (
          targetSlot.state === 'EMPTY' &&
          !(targetSlot.decorSetupTimerSec && targetSlot.decorSetupTimerSec > 0) &&
          targetSlot.capacity >= active.party.size
        ) {
          const snappedSlots =
            active.hoveredTableIdx === targetSlot.slotIndex && active.previewSlots
              ? active.previewSlots
              : snapPartyToClosestChair(
                  active.party.customers,
                  targetSlot.capacity,
                  getSeatOffsetsForTableSlot(targetSlot),
                  coords.x - targetSlot.x,
                  coords.y - targetSlot.y
                );
          onSeatPartyImmediate(
            active.party.id,
            targetSlot.slotIndex,
            snappedSlots ?? createInitialSeatedSlots(active.party.customers, targetSlot.capacity)
          );
        } else {
          playWrongTableDropSfx();
          const hint = buildWrongTableHintForParty(targetSlot, active.party);
          if (hint) {
            setWrongTableHints((prev) => [...prev.slice(-6), hint]);
            scheduleFxCleanup(() => {
              setWrongTableHints((prev) => prev.filter((h) => h.id !== hint.id));
            }, WRONG_TABLE_HINT_LIFETIME_MS);
          }
        }
      } else if (active.type === 'DRINK' && hit) {
        if (hit.kind === 'WAITING') {
          onGiveDrink({ kind: 'WAITING', partyId: hit.party.id });
        } else if (hit.kind === 'TABLE') {
          const leadIdx = resolveBarLeadSlotIndex(slots, hit.slot.slotIndex);
          const leadSlot = slots[leadIdx];
          if (
            leadSlot &&
            leadSlot.state === 'OCCUPIED' &&
            leadSlot.party &&
            leadSlot.party.phase !== 'CELEBRATING_PAYMENT'
          ) {
            onGiveDrink({ kind: 'TABLE', slotIndex: leadIdx });
          }
        }
      } else if (active.type === 'DESSERT' && hit?.kind === 'TABLE') {
        const leadIdx = resolveBarLeadSlotIndex(slots, hit.slot.slotIndex);
        const leadSlot = slots[leadIdx];
        if (leadSlot && leadSlot.state === 'OCCUPIED' && leadSlot.party?.phase === 'WAITING_DESSERT') {
          onGiveDessert?.(leadIdx);
        }
      } else if (active.type === 'TAPAS' && hit?.kind === 'TABLE') {
        const leadIdx = resolveBarLeadSlotIndex(slots, hit.slot.slotIndex);
        const leadSlot = slots[leadIdx];
        const tp = leadSlot?.party;
        if (
          leadSlot &&
          leadSlot.state === 'OCCUPIED' &&
          tp &&
          tp.wantsTapas &&
          !tp.tapasServed &&
          (tp.phase === 'READING_MENU' || tp.phase === 'READY_TO_ORDER') &&
          tp.orderStatus !== 'SERVED'
        ) {
          onGiveTapas?.(leadIdx);
        }
      } else if (active.type === 'STYLIST' && hit?.kind === 'TABLE') {
        if (
          !isCounterBarSlot(hit.slot) &&
          hit.slot.state === 'EMPTY' &&
          !hit.slot.isDecorated &&
          !(hit.slot.decorSetupTimerSec && hit.slot.decorSetupTimerSec > 0)
        ) {
          onAssignStylist?.(hit.slot.slotIndex);
        }
      } else if (active.type === 'TRAY' && hit?.kind === 'TABLE') {
        if (active.ticket.targetType !== 'PACKAGING') {
          const leadIdx = resolveBarLeadSlotIndex(slots, hit.slot.slotIndex);
          onDragServeTray(active.ticket.id, leadIdx);
        }
      } else if (active.type === 'TRAY' && hit?.kind === 'PACKAGING') {
        if (active.ticket.targetType === 'PACKAGING') {
          onDragServePackaging?.(active.ticket.id);
        }
      }
    },
    [
      clientToFloorCoords,
      commitDragState,
      coolerReady,
      getDropTargetAt,
      isDrinkArmed,
      onAssignStylist,
      onClickCoolerStation,
      onClickDessertStation,
      onClickTapasStation,
      onDragServePackaging,
      onDragServeTray,
      onGiveDessert,
      onGiveDrink,
      onGiveTapas,
      onSeatPartyImmediate,
      onSelectReadyTray,
      onToggleDessertArmed,
      onToggleDrinkArmed,
      onToggleStylistArmed,
      onToggleTapasArmed,
      scheduleFxCleanup,
      selectedTrayId,
      suppressNextSvgClickRef,
      svgRef,
    ]
  );

  const latestPointerHandlersRef = useRef({
    move: handlePointerMoveEvent,
    end: handlePointerEndEvent,
    commitDragState,
    inspectPartyHoverFeedback,
    slots,
  });
  latestPointerHandlersRef.current = {
    move: handlePointerMoveEvent,
    end: handlePointerEndEvent,
    commitDragState,
    inspectPartyHoverFeedback,
    slots,
  };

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
        const hoveredSlot =
          current.hoveredTableIdx !== null
            ? latestPointerHandlersRef.current.slots[current.hoveredTableIdx]
            : null;
        // Preserve strict left-to-right waiting-line order on Counter Bar
        if (isCounterBarSlot(hoveredSlot)) return;
        e.preventDefault();
        const nextDrag: DragState = {
          ...current,
          previewSlots:
            e.deltaY >= 0
              ? rotateSeatedSlotsClockwise(current.previewSlots)
              : rotateSeatedSlotsCounterClockwise(current.previewSlots),
        };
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
  }, []);

  const startPartyPointerDown = useCallback(
    (e: React.PointerEvent, party: CustomerParty) => {
      if (isStartingPeriod || electricityOutage) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      setHoveredWaitingMember(null);
      pendingDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        kind: 'PARTY',
        party,
      };
    },
    [isStartingPeriod, electricityOutage]
  );

  const startDrinkPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!hasDrinkCooler || isStartingPeriod || electricityOutage) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      pendingDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        kind: 'DRINK',
      };
    },
    [hasDrinkCooler, isStartingPeriod, electricityOutage]
  );

  const startTrayPointerDown = useCallback(
    (e: React.PointerEvent, ticket: CookingTicket) => {
      if (!ticket.ready || electricityOutage) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      pendingDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        kind: 'TRAY',
        ticket,
      };
    },
    [electricityOutage]
  );

  const startDessertPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!hasDessertStand || isStartingPeriod || electricityOutage) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      pendingDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        kind: 'DESSERT',
      };
    },
    [hasDessertStand, isStartingPeriod, electricityOutage]
  );

  const startTapasPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!hasTapasStand || isStartingPeriod || electricityOutage) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      pendingDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        kind: 'TAPAS',
      };
    },
    [hasTapasStand, isStartingPeriod, electricityOutage]
  );

  const startStylistPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!stylistAvailable || isStartingPeriod || electricityOutage) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      pendingDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        kind: 'STYLIST',
      };
    },
    [stylistAvailable, isStartingPeriod, electricityOutage]
  );

  const hoveredHit = dragState ? getDropTargetAt(dragState.svgX, dragState.svgY) : null;

  return {
    dragState,
    dragStateRef,
    pendingDragRef,
    hoveredHit,
    hoveredWaitingMember,
    setHoveredWaitingMember,
    hoverSeatSparkles,
    wrongTableHints,
    handlePointerMoveEvent,
    handlePointerEndEvent,
    startPartyPointerDown,
    startDrinkPointerDown,
    startTrayPointerDown,
    startDessertPointerDown,
    startTapasPointerDown,
    startStylistPointerDown,
  };
}
