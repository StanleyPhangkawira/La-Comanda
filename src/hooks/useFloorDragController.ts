import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CookingTicket, CustomerParty, SeatedCustomer, TableSlot } from '../types/game';
import { DragState, DrinkTarget, DropHitTarget } from '../components/floor/floorCoords';
import { findFloorDropTarget, getDragStateElevationY, setDragStateElevationY } from './dragFeedbackHelpers';
import { playPartyGrabSfx } from '../utils/dragFeedbackSfx';
import {
  computePartyDragSnapshotHelper,
  executeFloorDropAction,
  PendingDrag,
  useDragWindowListeners,
  useFloorDragHoverFeedback,
} from './useFloorDragHoverAndDrop';

export interface UseFloorDragControllerParams {
  svgRef: React.MutableRefObject<SVGSVGElement | null>;
  suppressNextSvgClickRef: React.MutableRefObject<boolean>;
  clientToFloorCoords: (clientX: number, clientY: number) => { x: number; y: number; elevationY?: number };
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
  onSeatPartyImmediate: (partyId: string, slotIndex: number, overrideSlots?: Array<SeatedCustomer | null>) => void;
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
  const dragCommitRafRef = useRef<number | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const pendingDragRef = useRef<PendingDrag | null>(null);
  const [hoveredWaitingMember, setHoveredWaitingMember] = useState<{ partyId: string; memberIdx: number } | null>(null);

  const {
    hoverSeatSparkles,
    wrongTableHints,
    resetHoverFeedback,
    inspectPartyHoverFeedback,
    pushWrongTableHint,
  } = useFloorDragHoverFeedback(slots);

  const commitDragState = useCallback((next: DragState | null, immediate = false) => {
    dragStateRef.current = next;
    if (immediate || next === null) {
      if (dragCommitRafRef.current !== null) {
        window.cancelAnimationFrame(dragCommitRafRef.current);
        dragCommitRafRef.current = null;
      }
      setDragState(next);
      return;
    }
    if (dragCommitRafRef.current === null) {
      dragCommitRafRef.current = window.requestAnimationFrame(() => {
        dragCommitRafRef.current = null;
        setDragState(dragStateRef.current);
      });
    }
  }, []);

  useEffect(() => {
    return () => {
      if (dragCommitRafRef.current !== null) {
        window.cancelAnimationFrame(dragCommitRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (cancelDragWhen) {
      pendingDragRef.current = null;
      activePointerIdRef.current = null;
      resetHoverFeedback();
      commitDragState(null);
    }
  }, [cancelDragWhen, commitDragState, resetHoverFeedback]);

  const getDropTargetAt = useCallback(
    (floorX: number, floorY: number, floorElevationY?: number): DropHitTarget =>
      findFloorDropTarget(floorX, floorY, slots, waitingQueue, hasPhoneOrders, packagingHit, waitingHit, floorElevationY),
    [hasPhoneOrders, packagingHit, slots, waitingQueue, waitingHit]
  );

  const computePartyDragSnapshot = useCallback(
    (party: CustomerParty, floorX: number, floorY: number, floorElevationY?: number): DragState =>
      computePartyDragSnapshotHelper(party, floorX, floorY, floorElevationY, slots, getDropTargetAt(floorX, floorY, floorElevationY)),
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
            resetHoverFeedback();
            playPartyGrabSfx();
            const snap = computePartyDragSnapshot(pending.party, coords.x, coords.y, coords.elevationY);
            commitDragState(snap);
            inspectPartyHoverFeedback(snap, false);
          } else if (pending.kind === 'TRAY') {
            commitDragState(setDragStateElevationY({ type: 'TRAY', ticket: pending.ticket, svgX: coords.x, svgY: coords.y }, coords.elevationY ?? 0));
          } else {
            commitDragState(setDragStateElevationY({ type: pending.kind, svgX: coords.x, svgY: coords.y }, coords.elevationY ?? 0));
          }
        }
        return;
      }
      const active = dragStateRef.current;
      if (!active || activePointerIdRef.current !== pointerId) return;
      const coords = clientToFloorCoords(clientX, clientY);
      if (active.type !== 'PARTY') {
        commitDragState(setDragStateElevationY({ ...active, svgX: coords.x, svgY: coords.y }, coords.elevationY ?? 0));
        return;
      }
      const snap = computePartyDragSnapshot(active.party, coords.x, coords.y, coords.elevationY);
      commitDragState(snap);
      inspectPartyHoverFeedback(snap, false);
    },
    [clientToFloorCoords, commitDragState, computePartyDragSnapshot, coolerReady, inspectPartyHoverFeedback, resetHoverFeedback, suppressNextSvgClickRef, svgRef]
  );

  const handlePointerEndEvent = useCallback(
    (pointerId: number, clientX: number, clientY: number, isCancel: boolean) => {
      const pending = pendingDragRef.current;
      if (pending && pending.pointerId === pointerId) {
        pendingDragRef.current = null;
        if (!isCancel) {
          if (pending.kind === 'PARTY') {
            if (isDrinkArmed) onGiveDrink({ kind: 'WAITING', partyId: pending.party.id });
          } else if (pending.kind === 'DRINK') {
            if (coolerReady) onToggleDrinkArmed();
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
            onSelectReadyTray(selectedTrayId === pending.ticket.id ? null : pending.ticket.id);
          }
        }
        return;
      }
      const active = dragStateRef.current;
      if (!active || activePointerIdRef.current !== pointerId) return;
      activePointerIdRef.current = null;
      resetHoverFeedback();
      commitDragState(null);
      try {
        if (svgRef.current?.hasPointerCapture?.(pointerId)) svgRef.current.releasePointerCapture(pointerId);
      } catch {
        // Ignore if capture already released
      }
      window.requestAnimationFrame(() => { suppressNextSvgClickRef.current = false; });
      if (isCancel) return;

      const coords = clientToFloorCoords(clientX, clientY);
      executeFloorDropAction({
        active,
        hit: getDropTargetAt(coords.x, coords.y, coords.elevationY),
        coords,
        slots,
        onSeatPartyImmediate,
        pushWrongTableHint,
        onGiveDrink,
        onGiveDessert,
        onGiveTapas,
        onAssignStylist,
        onDragServeTray,
        onDragServePackaging,
      });
    },
    [
      clientToFloorCoords, commitDragState, coolerReady, getDropTargetAt, isDrinkArmed,
      onAssignStylist, onClickCoolerStation, onClickDessertStation, onClickTapasStation,
      onDragServePackaging, onDragServeTray, onGiveDessert, onGiveDrink, onGiveTapas,
      onSeatPartyImmediate, onSelectReadyTray, onToggleDessertArmed, onToggleDrinkArmed,
      onToggleStylistArmed, onToggleTapasArmed, pushWrongTableHint, resetHoverFeedback,
      selectedTrayId, slots, suppressNextSvgClickRef, svgRef,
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

  useDragWindowListeners({ pendingDragRef, dragStateRef, latestPointerHandlersRef });

  const startPartyPointerDown = useCallback(
    (e: React.PointerEvent, party: CustomerParty) => {
      if (isStartingPeriod || electricityOutage) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      setHoveredWaitingMember(null);
      pendingDragRef.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, kind: 'PARTY', party };
    },
    [isStartingPeriod, electricityOutage]
  );

  const startStationDragPointerDown = useCallback(
    (enabled: boolean, kind: 'DRINK' | 'DESSERT' | 'TAPAS' | 'STYLIST') =>
      (e: React.PointerEvent) => {
        if (!enabled || isStartingPeriod || electricityOutage) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        pendingDragRef.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, kind };
      },
    [isStartingPeriod, electricityOutage]
  );

  const startDrinkPointerDown = useCallback(
    (e: React.PointerEvent) => startStationDragPointerDown(hasDrinkCooler, 'DRINK')(e),
    [hasDrinkCooler, startStationDragPointerDown]
  );
  const startDessertPointerDown = useCallback(
    (e: React.PointerEvent) => startStationDragPointerDown(hasDessertStand, 'DESSERT')(e),
    [hasDessertStand, startStationDragPointerDown]
  );
  const startTapasPointerDown = useCallback(
    (e: React.PointerEvent) => startStationDragPointerDown(hasTapasStand, 'TAPAS')(e),
    [hasTapasStand, startStationDragPointerDown]
  );
  const startStylistPointerDown = useCallback(
    (e: React.PointerEvent) => startStationDragPointerDown(stylistAvailable, 'STYLIST')(e),
    [stylistAvailable, startStationDragPointerDown]
  );

  const startTrayPointerDown = useCallback(
    (e: React.PointerEvent, ticket: CookingTicket) => {
      if (!ticket.ready || electricityOutage) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      pendingDragRef.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, kind: 'TRAY', ticket };
    },
    [electricityOutage]
  );

  const hoveredHit = dragState
    ? getDropTargetAt(dragState.svgX, dragState.svgY, getDragStateElevationY(dragState))
    : null;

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
