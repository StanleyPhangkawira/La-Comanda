import React, { useRef, useState, useEffect, useLayoutEffect, useCallback } from 'react';
import type { PanelScreenAnchor } from './PowerOutageOverlay';
import {
  ActivePhoneCall,
  ChainActionType,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  FloorTapRing,
  PackagingOrderState,
  SeatedCustomer,
  ServerWorkerState,
  TableSlot,
} from '../types/game';
import {
  LevelFloorDiffSummary,
  buildInitialTableSlots,
  createInitialSeatedSlots,
  rotateSeatedSlotsClockwise,
  rotateSeatedSlotsCounterClockwise,
  snapPartyToClosestChair,
} from '../engine/tableProgression';
import { FloatingTipPopup, SmokePuffParticle } from '../engine/floatingPopups';
import { getWorldTheme } from '../data/worldThemes';
import {
  BistroEntranceDoorSVG,
  DiningFloorArtSVG,
  HostCarpetArtSVG,
  HostLecternSVG,
  WorldWindowArtSVG,
} from './WorldDecorSVGs';
import {
  DINING_FLOOR_TILES,
  DragState,
  DrinkTarget,
  DropHitTarget,
  FLOOR_COORDS,
  FloorRoomSize,
  getFloorPodiumAndQueueCoords,
  getFloorRoomLayoutCoords,
  getSeatOffsetsForCapacity,
  getWaitingClusterOffsets,
} from './floor/floorCoords';
import { BistroSuitEmblemSVG } from './floor/FloorSharedWidgetsSVGs';
import { KitchenZoneLayerSVG } from './floor/KitchenZoneLayerSVG';
import { DiningTablesLayerSVG } from './floor/DiningTablesLayerSVG';
import { WaitingAndOverlayLayerSVG } from './floor/WaitingAndOverlayLayerSVG';

export type { DrinkTarget, FloorRoomSize };
export {
  FLOOR_COORDS,
  getFloorPodiumAndQueueCoords,
  getFloorRoomLayoutCoords,
  getSeatOffsetsForCapacity,
  getWaitingClusterOffsets,
  BistroSuitEmblemSVG,
};

export interface BistroFloorProps {
  worldNumber?: number;
  overrideWorldTheme?: import('../data/worldThemes').WorldThemePalette;
  levelNumber?: number;
  hasMoreCustomers?: boolean;
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  selectedSlotIndex: number | null;
  selectedTrayId: string | null;
  isDrinkArmed: boolean;
  server: ServerWorkerState;
  chef: ChefWorkerState;
  passSlots: Array<CookingTicket | null>;
  actionChain: { type: ChainActionType | null; count: number; visibleSec: number };
  onSelectReadyTray: (ticketId: string | null) => void;
  onClickPassSlot?: (passSlotIndex: number) => void;
  onToggleDrinkArmed: () => void;
  onClickCoolerStation?: () => void;
  onSeatPartyImmediate: (
    partyId: string,
    slotIndex: number,
    overrideSlots?: Array<SeatedCustomer | null>
  ) => void;
  onClickTable: (slotIndex: number) => void;
  onClickFloor?: (svgX: number, svgY: number) => void;
  onDragServeTray: (ticketId: string, slotIndex: number) => void;
  hasDrinkCooler: boolean;
  coolerReady: boolean;
  coolerCooldownProgress: number; // 0 to 100
  onGiveDrink: (target: DrinkTarget) => void;
  hasPodium?: boolean;
  podiumReady?: boolean;
  podiumCooldownProgress?: number; // 0 to 100
  podiumActiveSec?: number;
  onUsePodium?: () => void;
  hasDessertStand?: boolean;
  isDessertArmed?: boolean;
  onToggleDessertArmed?: () => void;
  onClickDessertStation?: () => void;
  onGiveDessert?: (slotIndex: number) => void;
  hasTapasStand?: boolean;
  isTapasArmed?: boolean;
  onToggleTapasArmed?: () => void;
  onClickTapasStation?: () => void;
  onGiveTapas?: (slotIndex: number) => void;
  hasVinylPlayer?: boolean;
  vinylUsesRemaining?: number;
  vinylActiveSec?: number;
  vinylCooldownSec?: number;
  onUseVinyl?: () => void;
  stylistAvailable?: boolean;
  isStylistArmed?: boolean;
  onToggleStylistArmed?: () => void;
  onAssignStylist?: (slotIndex: number) => void;
  hasElectricityPanel?: boolean;
  electricityOutage?: boolean;
  onClickElectricityPanel?: () => void;
  onPanelAnchorChange?: (anchor: PanelScreenAnchor | null) => void;
  hasPhoneOrders?: boolean;
  activePhoneCall?: ActivePhoneCall | null;
  packagingSlot?: PackagingOrderState | null;
  floatingPopups: FloatingTipPopup[];
  smokePuffs?: SmokePuffParticle[];
  floorTapRing: FloorTapRing | null;
  onClickPhone?: () => void;
  onClickPackagingTable?: () => void;
  onDragServePackaging?: (ticketId: string) => void;
  startingPeriodSec?: number;
  floorDiff?: LevelFloorDiffSummary | null;
  onSkipStartingPeriod?: () => void;
  isMobileLayout?: boolean;
}

export const IsometricCafeFloor: React.FC<BistroFloorProps> = ({
  worldNumber = 1,
  overrideWorldTheme,
  levelNumber = 1,
  hasMoreCustomers = true,
  slots,
  waitingQueue,
  selectedSlotIndex,
  selectedTrayId,
  isDrinkArmed,
  server,
  chef,
  passSlots,
  actionChain,
  onSelectReadyTray,
  onClickPassSlot,
  onToggleDrinkArmed,
  onClickCoolerStation,
  onSeatPartyImmediate,
  onClickTable,
  onClickFloor,
  onDragServeTray,
  hasDrinkCooler,
  coolerReady,
  coolerCooldownProgress,
  onGiveDrink,
  hasPodium = false,
  podiumReady = false,
  podiumCooldownProgress = 100,
  podiumActiveSec = 0,
  onUsePodium,
  hasDessertStand = false,
  isDessertArmed = false,
  onToggleDessertArmed,
  onClickDessertStation,
  onGiveDessert,
  hasTapasStand = false,
  isTapasArmed = false,
  onToggleTapasArmed,
  onClickTapasStation,
  onGiveTapas,
  hasVinylPlayer = false,
  vinylUsesRemaining = 2,
  vinylActiveSec = 0,
  vinylCooldownSec = 0,
  onUseVinyl,
  stylistAvailable = false,
  isStylistArmed = false,
  onToggleStylistArmed,
  onAssignStylist,
  hasElectricityPanel = false,
  electricityOutage = false,
  onClickElectricityPanel,
  onPanelAnchorChange,
  hasPhoneOrders = false,
  activePhoneCall = null,
  packagingSlot = null,
  floatingPopups,
  smokePuffs = [],
  floorTapRing,
  onClickPhone,
  onClickPackagingTable,
  onDragServePackaging,
  startingPeriodSec = 0,
  floorDiff = null,
  onSkipStartingPeriod,
  isMobileLayout = false,
}) => {
  const floorPQ = getFloorPodiumAndQueueCoords(isMobileLayout);
  const worldTheme = overrideWorldTheme ?? getWorldTheme(worldNumber);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const suppressNextSvgClickRef = useRef(false);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const pendingDragRef = useRef<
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
      }
    | null
  >(null);
  const [hoveredWaitingMember, setHoveredWaitingMember] = useState<{
    partyId: string;
    memberIdx: number;
  } | null>(null);
  const isStartingPeriod = startingPeriodSec > 0;

  const commitDragState = useCallback((next: DragState | null) => {
    dragStateRef.current = next;
    setDragState(next);
  }, []);

  useEffect(() => {
    if (electricityOutage) {
      pendingDragRef.current = null;
      activePointerIdRef.current = null;
      commitDragState(null);
    }
  }, [electricityOutage, commitDragState]);

  const lastPanelAnchorRef = useRef<{ x: number; y: number; scale: number } | null>(null);

  useLayoutEffect(() => {
    if (!onPanelAnchorChange) return;
    if (!hasElectricityPanel) {
      lastPanelAnchorRef.current = null;
      onPanelAnchorChange(null);
      return;
    }
    const updateAnchor = () => {
      const svg = svgRef.current;
      if (!svg) return;
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const pt = svg.createSVGPoint();
      pt.x = FLOOR_COORDS.PANEL_X;
      pt.y = FLOOR_COORDS.PANEL_Y;
      const transformed = pt.matrixTransform(ctm);
      const next = {
        x: transformed.x,
        y: transformed.y,
        scale: ctm.a || 1,
      };
      const prev = lastPanelAnchorRef.current;
      if (
        prev &&
        Math.abs(next.x - prev.x) < 0.75 &&
        Math.abs(next.y - prev.y) < 0.75 &&
        Math.abs(next.scale - prev.scale) < 0.005
      ) {
        return;
      }
      lastPanelAnchorRef.current = next;
      onPanelAnchorChange(next);
    };
    updateAnchor();
    let observer: ResizeObserver | null = null;
    if (svgRef.current && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateAnchor);
      observer.observe(svgRef.current);
    }
    window.addEventListener('resize', updateAnchor);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateAnchor);
    };
  }, [hasElectricityPanel, electricityOutage, onPanelAnchorChange]);

  const clientToSvgCoords = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 720, y: 410 };
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 720, y: 410 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const transformed = pt.matrixTransform(ctm.inverse());
    return { x: transformed.x, y: transformed.y };
  }, []);

  const getDropTargetAt = useCallback(
    (svgX: number, svgY: number): DropHitTarget => {
      if (
        hasPhoneOrders &&
        Math.abs(svgX - FLOOR_COORDS.PACKAGING_X) <= 78 &&
        Math.abs(svgY - FLOOR_COORDS.PACKAGING_Y) <= 52
      ) {
        return { kind: 'PACKAGING' as const };
      }
      for (const slot of slots) {
        const halfW = slot.capacity === 6 ? 150 : slot.capacity === 4 ? 146 : 132;
        const halfH = slot.capacity === 6 ? 90 : slot.capacity === 4 ? 82 : 64;
        if (Math.abs(svgX - slot.x) <= halfW && Math.abs(svgY - slot.y) <= halfH) {
          return { kind: 'TABLE' as const, slot };
        }
      }
      for (let i = 0; i < waitingQueue.length; i++) {
        const wy = floorPQ.waitingSlotY[i] ?? 664;
        if (Math.abs(svgX - FLOOR_COORDS.WAITING_X) <= 86 && Math.abs(svgY - wy) <= 47) {
          return { kind: 'WAITING' as const, party: waitingQueue[i] };
        }
      }
      return null;
    },
    [hasPhoneOrders, slots, waitingQueue, floorPQ]
  );

  const computePartyDragSnapshot = useCallback(
    (party: CustomerParty, svgX: number, svgY: number): DragState => {
      const hit = getDropTargetAt(svgX, svgY);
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
          svgX - hoveredSlot.x,
          svgY - hoveredSlot.y
        );
        return {
          type: 'PARTY',
          party,
          svgX,
          svgY,
          hoveredTableIdx: hoveredValidTable,
          spinAnchorX: svgX,
          previewSlots: snapped,
        };
      }

      return {
        type: 'PARTY',
        party,
        svgX,
        svgY,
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
          const coords = clientToSvgCoords(clientX, clientY);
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

      const coords = clientToSvgCoords(clientX, clientY);
      if (active.type !== 'PARTY') {
        commitDragState({ ...active, svgX: coords.x, svgY: coords.y });
        return;
      }
      commitDragState(computePartyDragSnapshot(active.party, coords.x, coords.y));
    },
    [clientToSvgCoords, commitDragState, computePartyDragSnapshot, coolerReady]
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

      const coords = clientToSvgCoords(clientX, clientY);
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
      clientToSvgCoords,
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

  const startPartyPointerDown = (e: React.PointerEvent, party: CustomerParty) => {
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
  };

  const startDrinkPointerDown = (e: React.PointerEvent) => {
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
  };

  const startTrayPointerDown = (e: React.PointerEvent, ticket: CookingTicket) => {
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
  };

  const startDessertPointerDown = (e: React.PointerEvent) => {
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
  };

  const startTapasPointerDown = (e: React.PointerEvent) => {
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
  };

  const startStylistPointerDown = (e: React.PointerEvent) => {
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
  };

  const hoveredHit = dragState ? getDropTargetAt(dragState.svgX, dragState.svgY) : null;
  const isChefCooking = chef.state === 'COOKING' && !electricityOutage;
  const isChefWalking = chef.state === 'WALKING_TO_PASS' || chef.state === 'WALKING_TO_STOVE';

  const pulseHalfStep = isStartingPeriod
    ? Math.min(5, Math.floor((3.0 - Math.min(3.0, startingPeriodSec)) / 0.5))
    : 1;
  const isOldStartingPhase = isStartingPeriod && pulseHalfStep % 2 === 0;
  const prevSlots =
    isStartingPeriod && floorDiff?.prevCapacities
      ? buildInitialTableSlots(floorDiff.prevCapacities)
      : null;
  const showingPrevLayout = isOldStartingPhase && prevSlots !== null;
  const displaySlots = showingPrevLayout ? prevSlots : slots;

  const prevLevelNumber =
    floorDiff?.prevLevelNumber ?? (levelNumber > 1 ? levelNumber - 1 : null);
  const displayedLevelNumber =
    isOldStartingPhase && prevLevelNumber !== null ? prevLevelNumber : levelNumber;
  const currLevelInWorld = ((Math.max(1, levelNumber) - 1) % 10) + 1;
  const prevLevelInWorld =
    prevLevelNumber !== null ? ((Math.max(1, prevLevelNumber) - 1) % 10) + 1 : currLevelInWorld;
  const displayedLevelInWorld = ((Math.max(1, displayedLevelNumber) - 1) % 10) + 1;

  const isCarpetUpgraded = displayedLevelInWorld >= 3;
  const isFurnitureUpgraded = displayedLevelInWorld >= 4;
  const isDecorUpgraded = displayedLevelInWorld >= 5;
  const isFloorUpgraded = displayedLevelInWorld >= 7;
  const displayedHasPodium = hasPodium && displayedLevelNumber >= 26;
  const displayedHasVinylPlayer = hasVinylPlayer && displayedLevelNumber >= 34;
  const displayedHasTapasStand = hasTapasStand && displayedLevelNumber >= 55;
  const displayedHasElectricityPanel = hasElectricityPanel && displayedLevelNumber >= 5;
  const displayedHasPhoneOrders = hasPhoneOrders && displayedLevelNumber >= 7;

  const didCarpetUpgrade =
    isStartingPeriod && !isOldStartingPhase && prevLevelInWorld < 3 && currLevelInWorld >= 3;
  const didFurnitureUpgrade =
    isStartingPeriod && !isOldStartingPhase && prevLevelInWorld < 4 && currLevelInWorld >= 4;
  const didDecorUpgrade =
    isStartingPeriod && !isOldStartingPhase && prevLevelInWorld < 5 && currLevelInWorld >= 5;
  const didFloorUpgrade =
    isStartingPeriod && !isOldStartingPhase && prevLevelInWorld < 7 && currLevelInWorld >= 7;
  const didPodiumUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasPodium &&
    prevLevelNumber !== null &&
    prevLevelNumber < 26;
  const didVinylUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasVinylPlayer &&
    prevLevelNumber !== null &&
    prevLevelNumber < 34;
  const didStylistUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    stylistAvailable &&
    prevLevelNumber !== null &&
    prevLevelNumber < 47;
  const didTapasUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasTapasStand &&
    prevLevelNumber !== null &&
    prevLevelNumber < 55;
  const didPanelUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasElectricityPanel &&
    prevLevelNumber !== null &&
    prevLevelNumber < 5;
  const didPhoneUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasPhoneOrders &&
    prevLevelNumber !== null &&
    prevLevelNumber < 7;

  return (
    <div
      className="relative w-full h-full flex items-center justify-center touch-none select-none overflow-hidden"
      style={{
        backgroundColor: worldTheme.stageBg,
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${FLOOR_COORDS.VIEWBOX_W} ${FLOOR_COORDS.VIEWBOX_H}`}
        onPointerMove={(e) => {
          if (!pendingDragRef.current && !dragStateRef.current) return;
          handlePointerMoveEvent(e.pointerId, e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (!pendingDragRef.current && !dragStateRef.current) return;
          handlePointerEndEvent(e.pointerId, e.clientX, e.clientY, false);
        }}
        onPointerCancel={(e) => {
          if (!pendingDragRef.current && !dragStateRef.current) return;
          handlePointerEndEvent(e.pointerId, e.clientX, e.clientY, true);
        }}
        onClick={(e) => {
          if (suppressNextSvgClickRef.current) {
            suppressNextSvgClickRef.current = false;
            return;
          }
          if (isStartingPeriod) {
            onSkipStartingPeriod?.();
            return;
          }
          if (onClickFloor) {
            const coords = clientToSvgCoords(e.clientX, e.clientY);
            onClickFloor(coords.x, coords.y);
          }
        }}
        className={`w-full h-full touch-none select-none ${
          dragState ? 'cursor-grabbing' : isStartingPeriod ? 'cursor-pointer' : ''
        }`}
        style={{
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <clipPath id="diningFloorClip">
            <polygon points="37,74 1142,74 1155,798 16,798" />
          </clipPath>
          <clipPath id="kitchenFloorClip">
            <polygon points="1148,74 1403,74 1424,798 1161,798" />
          </clipPath>

          <linearGradient id="amberCastShadowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B1506" stopOpacity="0.30" />
            <stop offset="52%" stopColor="#4A1C08" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#5E2808" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="tealCastShadowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#082F2E" stopOpacity="0.30" />
            <stop offset="55%" stopColor="#0F4A47" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0F4A47" stopOpacity="0" />
          </linearGradient>

          <radialGradient id="softFloorEllipseShadow" cx="42%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#2B1106" stopOpacity="0.32" />
            <stop offset="65%" stopColor="#3B1708" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#3B1708" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="rugSlotShadowGrad" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#32111C" stopOpacity="0.58" />
            <stop offset="68%" stopColor="#4A1C2A" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#5D2D36" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="wallTopShadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3B1606" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#3B1606" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="wallLeftShadowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3B1606" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#3B1606" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="kitchenWallTopShadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#082F2E" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#082F2E" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="kitchenLeftShadowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#082F2E" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#082F2E" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="windowSunbeamGrad" x1="0%" y1="0%" x2="38%" y2="100%">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.34" />
            <stop offset="48%" stopColor="#FEF3C7" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="bottomWindowSunbeamGrad" x1="50%" y1="100%" x2="35%" y2="0%">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.36" />
            <stop offset="50%" stopColor="#FEF3C7" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="diningAmbientLight" x1="20%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.14" />
            <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#7C2D12" stopOpacity="0.14" />
          </linearGradient>

          <radialGradient id="sconceWarmHalo" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.42" />
            <stop offset="55%" stopColor="#FBBF24" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="stationGoldenGlowGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.82" />
            <stop offset="42%" stopColor="#FACC15" stopOpacity="0.54" />
            <stop offset="74%" stopColor="#F59E0B" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="stationGoldenOuterGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE047" stopOpacity="0.62" />
            <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="roomVignette" cx="46%" cy="46%" r="64%">
            <stop offset="60%" stopColor="#1E0D17" stopOpacity="0" />
            <stop offset="100%" stopColor="#1A0A14" stopOpacity="0.24" />
          </radialGradient>

          <linearGradient id="windowSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={worldTheme.skyTop} />
            <stop offset="100%" stopColor={worldTheme.skyBottom} />
          </linearGradient>
        </defs>

        {/* 1. LINELESS 2.5D PERSPECTIVE WALLS & AMBIENT ROOM FRAME */}
        <rect x="0" y="0" width="1440" height="820" fill={worldTheme.stageBg} />
        <polygon points="24,6 1416,6 1436,808 4,808" fill={worldTheme.wallOuterRim} />
        <polygon points="31,14 1409,14 1428,798 12,798" fill={worldTheme.wallBg} />
        <polygon points="35,64 1405,64 1409,75 31,75" fill={worldTheme.wainscoting} />

        {/* 2. PERSPECTIVE 2.5D DINING FLOOR */}
        <g clipPath="url(#diningFloorClip)">
          <rect x="0" y="70" width="1200" height="740" fill={worldTheme.floorBase} />
          <DiningFloorArtSVG
            worldTheme={worldTheme}
            isFloorUpgraded={isFloorUpgraded}
            perspectiveTiles={DINING_FLOOR_TILES}
            highlightUpgrade={didFloorUpgrade}
          />
          <g fill={worldTheme.pebbleColor} fillOpacity="0.22" pointerEvents="none">
            <circle cx="318" cy="182" r="3" />
            <circle cx="326" cy="186" r="1.8" />
            <circle cx="672" cy="402" r="3.2" />
            <circle cx="680" cy="396" r="1.8" />
            <circle cx="942" cy="642" r="3" />
            <circle cx="934" cy="648" r="2" />
            <circle cx="486" cy="708" r="2.8" />
          </g>
          <rect x="0" y="70" width="1200" height="740" fill="url(#diningAmbientLight)" pointerEvents="none" />
          <polygon points="37,74 1142,74 1143,102 36,102" fill="url(#wallTopShadowGrad)" />
          <polygon points="37,74 68,74 47,798 16,798" fill="url(#wallLeftShadowGrad)" />
        </g>

        {/* Back Wall Windows Styled per World */}
        {[285, 580, 875].map((wx, idx) => (
          <g key={idx}>
            <WorldWindowArtSVG
              wx={wx}
              worldTheme={worldTheme}
              isDecorUpgraded={isDecorUpgraded}
              highlightUpgrade={didDecorUpgrade}
            />
            <polygon
              points={`${wx + 6},74 ${wx + 164},74 ${wx + 420},410 ${wx + 210},410`}
              fill="url(#windowSunbeamGrad)"
              clipPath="url(#diningFloorClip)"
              pointerEvents="none"
            />
          </g>
        ))}

        {/* Lower Pickup Window Sunbeams (Level 7+) */}
        {displayedHasPhoneOrders && (
          <g clipPath="url(#diningFloorClip)" pointerEvents="none">
            <polygon
              points="515,798 710,798 638,615 462,615"
              fill="url(#bottomWindowSunbeamGrad)"
            />
            <polygon
              points="548,798 672,798 618,645 508,645"
              fill="url(#bottomWindowSunbeamGrad)"
              opacity="0.7"
            />
            <rect
              x="530"
              y="792"
              width="162"
              height="6"
              rx="3"
              fill="#FEF08A"
              fillOpacity="0.48"
            />
          </g>
        )}

        {/* Lineless Wall Brass Sconces & Decorative Wall Plates */}
        {[222, 512, 807, 1085].map((sx, idx) => (
          <g key={`sconce-${idx}`} transform={`translate(${sx}, 40) scale(1.16)`}>
            {didDecorUpgrade && (
              <circle cx="0" cy="0" r="18" fill="#FDE047" fillOpacity="0.28" stroke="#FDE047" strokeWidth="1.8" />
            )}
            {!electricityOutage && (
              <ellipse cx="0" cy="24" rx={isDecorUpgraded ? 54 : 46} ry={isDecorUpgraded ? 38 : 34} fill="url(#sconceWarmHalo)" pointerEvents="none" />
            )}
            {isDecorUpgraded && (
              <ellipse cx="0" cy="-2" rx="11" ry="13" fill="#B45309" fillOpacity="0.85" />
            )}
            <rect x="-4" y="-8" width="8" height="10" rx="2.5" fill="#B45309" />
            <path d="M -12 4 L 12 4 L 8 -5 L -8 -5 Z" fill="#F7BA55" />
            <path d="M -10 1 L 10 1 L 8 -5 L -8 -5 Z" fill="#FDE68A" />
            <circle cx="0" cy="5" r="3.6" fill={electricityOutage ? '#64748B' : '#FEF9C3'} />
          </g>
        ))}
        {[148, 1132].map((px, idx) => (
          <g key={`plate-art-${idx}`} transform={`translate(${px}, 38) scale(1.18)`}>
            {didDecorUpgrade && (
              <circle cx="0" cy="-1" r="19" fill="#FDE047" fillOpacity="0.28" stroke="#FDE047" strokeWidth="1.8" />
            )}
            <circle cx="3" cy="3.5" r="15" fill="url(#softFloorEllipseShadow)" />
            {isDecorUpgraded && (
              <circle cx="0" cy="-1" r="16" fill="none" stroke={worldTheme.passAccent} strokeWidth="2.2" strokeDasharray="3 2.5" />
            )}
            <circle cx="0" cy="0" r="14" fill={worldTheme.clothShadow} />
            <circle cx="0" cy="-1" r="12.5" fill={worldTheme.clothTop} />
            <circle cx="0" cy="-1" r="8.5" fill={worldTheme.awningA} fillOpacity="0.28" />
            <circle cx="0" cy="-1" r="3.8" fill={worldTheme.passAccent} />
          </g>
        ))}

        <HostCarpetArtSVG
          worldTheme={worldTheme}
          isCarpetUpgraded={isCarpetUpgraded}
          highlightUpgrade={didCarpetUpgrade}
        />

        <BistroEntranceDoorSVG worldTheme={worldTheme} hasMoreCustomers={hasMoreCustomers} />

        {/* Subtle Expanding Ground Ring When Clicking Walkable Floor */}
        {floorTapRing &&
          floorTapRing.elapsedSec < floorTapRing.durationSec &&
          (() => {
            const p = Math.min(
              1,
              Math.max(0, floorTapRing.elapsedSec / Math.max(0.05, floorTapRing.durationSec))
            );
            const ease = 1 - Math.pow(1 - p, 2);
            const outerRx = 12 + ease * 26;
            const outerRy = 7 + ease * 14;
            const outerOpacity = Math.max(0, (1 - p) * 0.72);
            const innerOpacity = Math.max(0, (1 - p) * 0.45);
            return (
              <g
                transform={`translate(${floorTapRing.x}, ${floorTapRing.y + 24})`}
                pointerEvents="none"
              >
                <ellipse
                  cx="0"
                  cy="0"
                  rx={10 + ease * 8}
                  ry={5.5 + ease * 4}
                  fill="#78C8BE"
                  fillOpacity={innerOpacity}
                />
                <ellipse
                  cx="0"
                  cy="0"
                  rx={outerRx}
                  ry={outerRy}
                  fill="none"
                  stroke="#FFFDF7"
                  strokeWidth={Math.max(1.2, 3 * (1 - p))}
                  strokeOpacity={outerOpacity}
                />
              </g>
            );
          })()}

        {displayedHasPodium && (
          <HostLecternSVG
            x={floorPQ.podiumX}
            y={floorPQ.podiumY}
            worldTheme={worldTheme}
            hasPodium={displayedHasPodium}
            podiumReady={podiumReady}
            podiumCooldownProgress={podiumCooldownProgress}
            podiumActiveSec={podiumActiveSec}
            onUsePodium={onUsePodium}
            highlightUnlock={didPodiumUnlock}
          />
        )}

        <KitchenZoneLayerSVG
          worldTheme={worldTheme}
          chef={chef}
          passSlots={passSlots}
          selectedTrayId={selectedTrayId}
          dragState={dragState}
          electricityOutage={electricityOutage}
          isStartingPeriod={isStartingPeriod}
          isChefCooking={isChefCooking}
          isChefWalking={isChefWalking}
          hasDrinkCooler={hasDrinkCooler}
          isDrinkArmed={isDrinkArmed}
          coolerReady={coolerReady}
          coolerCooldownProgress={coolerCooldownProgress}
          hasDessertStand={hasDessertStand}
          isDessertArmed={isDessertArmed}
          hasTapasStand={displayedHasTapasStand}
          isTapasArmed={isTapasArmed}
          didTapasUnlock={didTapasUnlock}
          onClickPassSlot={onClickPassSlot}
          onClickCoolerStation={onClickCoolerStation}
          startTrayPointerDown={startTrayPointerDown}
          startDrinkPointerDown={startDrinkPointerDown}
          startDessertPointerDown={startDessertPointerDown}
          startTapasPointerDown={startTapasPointerDown}
        />

        <DiningTablesLayerSVG
          worldTheme={worldTheme}
          displaySlots={displaySlots}
          slots={slots}
          waitingQueue={waitingQueue}
          waitingSlotY={floorPQ.waitingSlotY}
          podiumX={floorPQ.podiumX}
          podiumY={floorPQ.podiumY}
          server={server}
          passSlots={passSlots}
          selectedSlotIndex={selectedSlotIndex}
          selectedTrayId={selectedTrayId}
          dragState={dragState}
          hoveredHit={hoveredHit}
          isDrinkArmed={isDrinkArmed}
          isDessertArmed={isDessertArmed}
          isTapasArmed={isTapasArmed}
          isStylistArmed={isStylistArmed}
          isStartingPeriod={isStartingPeriod}
          isOldStartingPhase={isOldStartingPhase}
          showingPrevLayout={showingPrevLayout}
          floorDiff={floorDiff}
          isFurnitureUpgraded={isFurnitureUpgraded}
          didFurnitureUpgrade={didFurnitureUpgrade}
          isDecorUpgraded={isDecorUpgraded}
          didDecorUpgrade={didDecorUpgrade}
          displayedHasPhoneOrders={displayedHasPhoneOrders}
          didPhoneUnlock={didPhoneUnlock}
          displayedHasVinylPlayer={displayedHasVinylPlayer}
          didVinylUnlock={didVinylUnlock}
          vinylUsesRemaining={vinylUsesRemaining}
          vinylActiveSec={vinylActiveSec}
          vinylCooldownSec={vinylCooldownSec}
          onUseVinyl={onUseVinyl}
          activePhoneCall={activePhoneCall}
          packagingSlot={packagingSlot}
          onClickTable={onClickTable}
          onClickPhone={onClickPhone}
          onClickPackagingTable={onClickPackagingTable}
        />

        <WaitingAndOverlayLayerSVG
          displaySlots={displaySlots}
          waitingQueue={waitingQueue}
          waitingSlotY={floorPQ.waitingSlotY}
          dragState={dragState}
          hoveredHit={hoveredHit}
          isStartingPeriod={isStartingPeriod}
          showingPrevLayout={showingPrevLayout}
          hoveredWaitingMember={hoveredWaitingMember}
          setHoveredWaitingMember={setHoveredWaitingMember}
          startPartyPointerDown={startPartyPointerDown}
          actionChain={actionChain}
          smokePuffs={smokePuffs}
          floatingPopups={floatingPopups}
          electricityOutage={electricityOutage}
          displayedHasElectricityPanel={displayedHasElectricityPanel}
          didPanelUnlock={didPanelUnlock}
          stylistAvailable={stylistAvailable && (!isOldStartingPhase || displayedLevelNumber >= 47)}
          isStylistArmed={isStylistArmed}
          didStylistUnlock={didStylistUnlock}
          startStylistPointerDown={startStylistPointerDown}
          onClickElectricityPanel={onClickElectricityPanel}
        />
      </svg>
    </div>
  );
};
