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
  getSeatOffsetsForCapacity,
} from '../components/floor/floorCoords';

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

  const commitDragState = useCallback((next: DragState | null) => {
    dragStateRef.current = next;
    setDragState(next);
  }, []);

  useEffect(() => {
    if (cancelDragWhen) {
      pendingDragRef.current = null;
      activePointerIdRef.current = null;
      commitDragState(null);
    }
  }, [cancelDragWhen, commitDragState]);

  const getDropTargetAt = useCallback(
    (floorX: number, floorY: number): DropHitTarget => {
      if (
        hasPhoneOrders &&
        Math.abs(floorX - packagingHit.x) <= packagingHit.halfW &&
        Math.abs(floorY - packagingHit.y) <= packagingHit.halfH
      ) {
        return { kind: 'PACKAGING' as const };
      }
      for (const slot of slots) {
        const halfW = slot.capacity === 6 ? 150 : slot.capacity === 4 ? 146 : 132;
        const halfH = slot.capacity === 6 ? 90 : slot.capacity === 4 ? 82 : 64;
        if (Math.abs(floorX - slot.x) <= halfW && Math.abs(floorY - slot.y) <= halfH) {
          return { kind: 'TABLE' as const, slot };
        }
      }
      const fallbackSlotY =
        waitingHit.slotY[waitingHit.slotY.length - 1] ?? 664;
      for (let i = 0; i < waitingQueue.length; i++) {
        const wy = waitingHit.slotY[i] ?? fallbackSlotY;
        if (
          Math.abs(floorX - waitingHit.x) <= waitingHit.halfW &&
          Math.abs(floorY - wy) <= waitingHit.halfH
        ) {
          return { kind: 'WAITING' as const, party: waitingQueue[i] };
        }
      }
      return null;
    },
    [
      hasPhoneOrders,
      packagingHit.x,
      packagingHit.y,
      packagingHit.halfW,
      packagingHit.halfH,
      slots,
      waitingQueue,
      waitingHit.x,
      waitingHit.slotY,
      waitingHit.halfW,
      waitingHit.halfH,
    ]
  );

  const computePartyDragSnapshot = useCallback(
    (party: CustomerParty, floorX: number, floorY: number): DragState => {
      const hit = getDropTargetAt(floorX, floorY);
      const hoveredSlot =
        hit?.kind === 'TABLE' &&
        hit.slot.state === 'EMPTY' &&
        !(hit.slot.decorSetupTimerSec && hit.slot.decorSetupTimerSec > 0) &&
        hit.slot.capacity >= party.size
          ? hit.slot
          : null;
      const hoveredValidTable = hoveredSlot ? hoveredSlot.slotIndex : null;

      if (hoveredSlot && hoveredValidTable !== null) {
        const seatOffsets = getSeatOffsetsForCapacity(hoveredSlot.capacity);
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
    [getDropTargetAt]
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
            commitDragState(computePartyDragSnapshot(pending.party, coords.x, coords.y));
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
      commitDragState(computePartyDragSnapshot(active.party, coords.x, coords.y));
    },
    [
      clientToFloorCoords,
      commitDragState,
      computePartyDragSnapshot,
      coolerReady,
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
        if (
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
                  getSeatOffsetsForCapacity(targetSlot.capacity),
                  coords.x - targetSlot.x,
                  coords.y - targetSlot.y
                );
          onSeatPartyImmediate(
            active.party.id,
            targetSlot.slotIndex,
            snappedSlots ?? createInitialSeatedSlots(active.party.customers, targetSlot.capacity)
          );
        }
      } else if (active.type === 'DRINK' && hit) {
        if (hit.kind === 'WAITING') {
          onGiveDrink({ kind: 'WAITING', partyId: hit.party.id });
        } else if (
          hit.kind === 'TABLE' &&
          hit.slot.state === 'OCCUPIED' &&
          hit.slot.party &&
          hit.slot.party.phase !== 'CELEBRATING_PAYMENT'
        ) {
          onGiveDrink({ kind: 'TABLE', slotIndex: hit.slot.slotIndex });
        }
      } else if (active.type === 'DESSERT' && hit?.kind === 'TABLE') {
        if (
          hit.slot.state === 'OCCUPIED' &&
          hit.slot.party?.phase === 'WAITING_DESSERT'
        ) {
          onGiveDessert?.(hit.slot.slotIndex);
        }
      } else if (active.type === 'TAPAS' && hit?.kind === 'TABLE') {
        const tp = hit.slot.party;
        if (
          hit.slot.state === 'OCCUPIED' &&
          tp &&
          tp.wantsTapas &&
          !tp.tapasServed &&
          (tp.phase === 'READING_MENU' || tp.phase === 'READY_TO_ORDER') &&
          tp.orderStatus !== 'SERVED'
        ) {
          onGiveTapas?.(hit.slot.slotIndex);
        }
      } else if (active.type === 'STYLIST' && hit?.kind === 'TABLE') {
        if (
          hit.slot.state === 'EMPTY' &&
          !hit.slot.isDecorated &&
          !(hit.slot.decorSetupTimerSec && hit.slot.decorSetupTimerSec > 0)
        ) {
          onAssignStylist?.(hit.slot.slotIndex);
        }
      } else if (active.type === 'TRAY' && hit?.kind === 'TABLE') {
        if (active.ticket.targetType !== 'PACKAGING') {
          onDragServeTray(active.ticket.id, hit.slot.slotIndex);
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
      selectedTrayId,
      suppressNextSvgClickRef,
      svgRef,
    ]
  );

  const latestPointerHandlersRef = useRef({
    move: handlePointerMoveEvent,
    end: handlePointerEndEvent,
    commitDragState,
  });
  latestPointerHandlersRef.current = {
    move: handlePointerMoveEvent,
    end: handlePointerEndEvent,
    commitDragState,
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
        e.preventDefault();
        latestPointerHandlersRef.current.commitDragState({
          ...current,
          previewSlots:
            e.deltaY >= 0
              ? rotateSeatedSlotsClockwise(current.previewSlots)
              : rotateSeatedSlotsCounterClockwise(current.previewSlots),
        });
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
