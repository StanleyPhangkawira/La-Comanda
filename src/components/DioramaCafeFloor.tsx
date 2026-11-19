import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CookingTicket,
  CustomerParty,
  SeatedCustomer,
} from '../types/game';
import {
  buildInitialTableSlots,
  createInitialSeatedSlots,
  rotateSeatedSlotsClockwise,
  rotateSeatedSlotsCounterClockwise,
  snapPartyToClosestChair,
} from '../engine/tableProgression';
import {
  DragState,
  DropHitTarget,
  FloorRoomSize,
  getFloorRoomLayoutCoords,
  getSeatOffsetsForCapacity,
} from './floor/floorCoords';
import { BistroFloorProps } from './IsometricCafeFloor';
import {
  Diorama2DThemeSpec,
  getDioramaThemeForWorld,
} from './diorama2d/diorama2dThemes';
import {
  clamp,
  projectFloor,
  unprojectFloor,
} from './diorama2d/dioramaPerspective';
import {
  DioramaExteriorAndBackWallSVG,
  DioramaForegroundBorderSVG,
} from './diorama2d/DioramaBackWallAndBorderSVG';
import {
  DioramaPerspectiveSceneSVG,
  DioramaServerActorState,
} from './diorama2d/DioramaPerspectiveSceneSVG';

export interface DioramaCafeFloorProps extends BistroFloorProps {
  roomSize?: FloorRoomSize;
  overrideDioramaTheme?: Diorama2DThemeSpec;
  blackoutBg?: boolean;
  exteriorBorder?: boolean;
  animateMotion?: boolean;
  stageInWorldOverride?: number;
}

// Locked gameplay zoom = 2 mouse-wheel scroll-up steps (1.09^2 = 1.1881 ≈ 1.19)
const GAMEPLAY_DEFAULT_ZOOM = 1.19;

export const DioramaCafeFloor: React.FC<DioramaCafeFloorProps> = ({
  worldNumber = 1,
  overrideWorldTheme,
  overrideDioramaTheme,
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
  roomSize = 'STANDARD',
  blackoutBg = false,
  exteriorBorder = true,
  animateMotion = true,
  stageInWorldOverride,
}) => {
  const dioramaTheme = useMemo<Diorama2DThemeSpec>(() => {
    if (overrideDioramaTheme) return overrideDioramaTheme;
    const base = getDioramaThemeForWorld(worldNumber);
    if (overrideWorldTheme) {
      return { ...base, worldTheme: overrideWorldTheme };
    }
    return base;
  }, [overrideDioramaTheme, overrideWorldTheme, worldNumber]);

  const worldTheme = dioramaTheme.worldTheme;
  const roomCoords = useMemo(
    () => getFloorRoomLayoutCoords(roomSize, isMobileLayout),
    [roomSize, isMobileLayout]
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const suppressNextSvgClickRef = useRef(false);

  // Measure stage dimensions so viewBox maps cleanly to full viewport without shrinking
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  });
  const stageSizeRef = useRef(stageSize);
  stageSizeRef.current = stageSize;

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Detect coarse pointer (touch devices) in addition to mobile layout flag
  const [isCoarsePointer, setIsCoarsePointer] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(pointer: coarse)').matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const onChange = () => setIsCoarsePointer(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const followServerMode = isMobileLayout || isCoarsePointer;
  const followServerModeRef = useRef(followServerMode);
  followServerModeRef.current = followServerMode;

  const baseCenterY = roomSize === 'EXPANDED' ? 402 : 395;
  const [camCenter, setCamCenter] = useState<{ x: number; y: number }>({
    x: 720,
    y: baseCenterY,
  });
  const camCenterRef = useRef(camCenter);
  camCenterRef.current = camCenter;
  const camVelRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Normalized desktop mouse cursor in [-1, 1] relative to stage container
  const cursorNormRef = useRef<{ nx: number; ny: number }>({ nx: 0, ny: 0 });
  const serverPosRef = useRef<{ x: number; y: number }>({ x: server.x, y: server.y });
  serverPosRef.current = { x: server.x, y: server.y };
  const roomSizeRef = useRef(roomSize);
  roomSizeRef.current = roomSize;

  // Drag-and-drop state machine (100% parity with IsometricCafeFloor)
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

  // Smooth critically-damped camera loop (Desktop: follows cursor; Mobile: follows server; NO drag-pan)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const rs = roomSizeRef.current;
      const curCenter = camCenterRef.current;
      const centerYBase = rs === 'EXPANDED' ? 402 : 395;

      let targetX = 720;
      let targetY = centerYBase;

      if (followServerModeRef.current) {
        const sp = projectFloor(serverPosRef.current.x, serverPosRef.current.y, rs);
        const maxPanX = rs === 'EXPANDED' ? 360 : 250;
        const maxPanY = rs === 'EXPANDED' ? 220 : 165;
        targetX = 720 + clamp(sp.x - 720, -maxPanX, maxPanX);
        targetY = centerYBase + clamp(sp.y - centerYBase, -maxPanY, maxPanY);
      } else {
        const { nx, ny } = cursorNormRef.current;
        const maxPanX = rs === 'EXPANDED' ? 235 : 175;
        const maxPanY = rs === 'EXPANDED' ? 145 : 108;
        targetX = 720 + clamp(nx, -1, 1) * maxPanX;
        targetY = centerYBase + clamp(ny, -1, 1) * maxPanY;
      }

      // Gently dampen camera movement while hovering a valid chair-snap drop target so snapping stays rock-steady
      const activeDrag = dragStateRef.current;
      const isHoveringChairSnap =
        activeDrag?.type === 'PARTY' && activeDrag.hoveredTableIdx !== null;
      const omega = isHoveringChairSnap ? 2.2 : followServerModeRef.current ? 5.6 : 6.2;

      const vel = camVelRef.current;
      const fx = (targetX - curCenter.x) * omega * omega - 2 * omega * vel.x;
      const fy = (targetY - curCenter.y) * omega * omega - 2 * omega * vel.y;
      vel.x += fx * dt;
      vel.y += fy * dt;
      const nextX = curCenter.x + vel.x * dt;
      const nextY = curCenter.y + vel.y * dt;

      if (
        Math.abs(nextX - curCenter.x) > 0.08 ||
        Math.abs(nextY - curCenter.y) > 0.08
      ) {
        const nextCam = { x: nextX, y: nextY };
        camCenterRef.current = nextCam;
        setCamCenter(nextCam);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Compute dynamic viewBox locked at 1.19x default zoom
  const viewBox = useMemo(() => {
    const aspect = stageSize.width / Math.max(1, stageSize.height);
    const isPortrait = aspect < 0.92;
    let baseVbH: number;
    if (followServerMode && isPortrait) {
      baseVbH = roomSize === 'EXPANDED' ? 960 : 880;
    } else {
      const fullW = roomSize === 'EXPANDED' ? 1960 : 1720;
      const fullH = roomSize === 'EXPANDED' ? 1140 : 1060;
      baseVbH = Math.max(fullH, fullW / Math.max(0.45, aspect));
    }
    const vbH = baseVbH / GAMEPLAY_DEFAULT_ZOOM;
    const vbW = vbH * aspect;
    const vx = camCenter.x - vbW * 0.5;
    const vy = camCenter.y - vbH * 0.5;
    return `${vx.toFixed(1)} ${vy.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;
  }, [stageSize, roomSize, camCenter, followServerMode]);

  // Project breaker panel coordinates into screen space for PowerOutageOverlay flashlight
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
      const panelProj = projectFloor(roomCoords.panelX, roomCoords.panelY, roomSize);
      const pt = svg.createSVGPoint();
      pt.x = panelProj.x;
      pt.y = panelProj.y;
      const transformed = pt.matrixTransform(ctm);
      const next = {
        x: transformed.x,
        y: transformed.y,
        scale: (ctm.a || 1) * panelProj.scale,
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
  }, [
    hasElectricityPanel,
    electricityOutage,
    onPanelAnchorChange,
    roomCoords.panelX,
    roomCoords.panelY,
    roomSize,
    viewBox,
  ]);

  // Convert client pointer -> projected SVG space -> unprojected canonical floor coordinates
  const clientToCanonCoords = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return { x: 720, y: 410 };
      const ctm = svg.getScreenCTM();
      if (!ctm) return { x: 720, y: 410 };
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const svgPt = pt.matrixTransform(ctm.inverse());
      return unprojectFloor(svgPt.x, svgPt.y, roomSize);
    },
    [roomSize]
  );

  const getDropTargetAt = useCallback(
    (canonX: number, canonY: number): DropHitTarget => {
      if (
        hasPhoneOrders &&
        Math.abs(canonX - roomCoords.packagingX) <= 82 &&
        Math.abs(canonY - roomCoords.packagingY) <= 56
      ) {
        return { kind: 'PACKAGING' as const };
      }
      for (const slot of slots) {
        const halfW = slot.capacity === 6 ? 150 : slot.capacity === 4 ? 146 : 132;
        const halfH = slot.capacity === 6 ? 90 : slot.capacity === 4 ? 82 : 64;
        if (Math.abs(canonX - slot.x) <= halfW && Math.abs(canonY - slot.y) <= halfH) {
          return { kind: 'TABLE' as const, slot };
        }
      }
      for (let i = 0; i < waitingQueue.length; i++) {
        const wy = roomCoords.waitingSlotY[i] ?? roomCoords.waitingSlotY[roomCoords.waitingSlotY.length - 1];
        if (Math.abs(canonX - roomCoords.waitingX) <= 88 && Math.abs(canonY - wy) <= 48) {
          return { kind: 'WAITING' as const, party: waitingQueue[i] };
        }
      }
      return null;
    },
    [hasPhoneOrders, slots, waitingQueue, roomCoords]
  );

  const computePartyDragSnapshot = useCallback(
    (party: CustomerParty, canonX: number, canonY: number): DragState => {
      const hit = getDropTargetAt(canonX, canonY);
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
          canonX - hoveredSlot.x,
          canonY - hoveredSlot.y
        );
        return {
          type: 'PARTY',
          party,
          svgX: canonX,
          svgY: canonY,
          hoveredTableIdx: hoveredValidTable,
          spinAnchorX: canonX,
          previewSlots: snapped,
        };
      }

      return {
        type: 'PARTY',
        party,
        svgX: canonX,
        svgY: canonY,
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
          const coords = clientToCanonCoords(clientX, clientY);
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

      const coords = clientToCanonCoords(clientX, clientY);
      if (active.type !== 'PARTY') {
        commitDragState({ ...active, svgX: coords.x, svgY: coords.y });
        return;
      }
      commitDragState(computePartyDragSnapshot(active.party, coords.x, coords.y));
    },
    [clientToCanonCoords, commitDragState, computePartyDragSnapshot, coolerReady]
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

      const coords = clientToCanonCoords(clientX, clientY);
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
      clientToCanonCoords,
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
      if (!followServerModeRef.current && e.pointerType !== 'touch') {
        const el = stageRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
            cursorNormRef.current = {
              nx: clamp(nx, -1, 1),
              ny: clamp(ny, -1, 1),
            };
          }
        }
      }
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

  // Starting period diff & level-based visual upgrade flags (100% parity with IsometricCafeFloor)
  const pulseHalfStep = isStartingPeriod
    ? Math.min(5, Math.floor((3.0 - Math.min(3.0, startingPeriodSec)) / 0.5))
    : 1;
  const isOldStartingPhase = isStartingPeriod && pulseHalfStep % 2 === 0;
  const prevSlots =
    isStartingPeriod && floorDiff?.prevCapacities
      ? buildInitialTableSlots(floorDiff.prevCapacities, { roomSize })
      : null;
  const showingPrevLayout = isOldStartingPhase && prevSlots !== null;
  const displaySlots = showingPrevLayout ? prevSlots : slots;

  const prevLevelNumber =
    floorDiff?.prevLevelNumber ?? (levelNumber > 1 ? levelNumber - 1 : null);
  const displayedLevelNumber =
    isOldStartingPhase && prevLevelNumber !== null ? prevLevelNumber : levelNumber;
  const currLevelInWorld =
    stageInWorldOverride ?? ((Math.max(1, levelNumber) - 1) % 10) + 1;
  const prevLevelInWorld =
    prevLevelNumber !== null
      ? ((Math.max(1, prevLevelNumber) - 1) % 10) + 1
      : currLevelInWorld;
  const displayedLevelInWorld =
    stageInWorldOverride ?? ((Math.max(1, displayedLevelNumber) - 1) % 10) + 1;

  const isCarpetUpgraded = displayedLevelInWorld >= 3;
  const isFurnitureUpgraded = displayedLevelInWorld >= 4;
  const isDecorUpgraded = displayedLevelInWorld >= 5;
  const isFloorUpgraded = displayedLevelInWorld >= 7;
  const displayedHasPodium = hasPodium && (stageInWorldOverride !== undefined || displayedLevelNumber >= 26);
  const displayedHasVinylPlayer =
    hasVinylPlayer && (stageInWorldOverride !== undefined || displayedLevelNumber >= 34);
  const displayedHasTapasStand =
    hasTapasStand && (stageInWorldOverride !== undefined || displayedLevelNumber >= 55);
  const displayedHasElectricityPanel =
    hasElectricityPanel && (stageInWorldOverride !== undefined || displayedLevelNumber >= 5);
  const displayedHasPhoneOrders =
    hasPhoneOrders && (stageInWorldOverride !== undefined || displayedLevelNumber >= 7);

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

  const dioramaServerActor: DioramaServerActorState = {
    x: server.x,
    y: server.y,
    direction: server.direction,
    isMoving:
      server.activeTask !== null && server.taskWaitSec <= 0 && server.waypoints.length > 0,
    targetX: server.waypoints[server.waypoints.length - 1]?.x ?? null,
    targetY: server.waypoints[server.waypoints.length - 1]?.y ?? null,
    waypoints: server.waypoints,
    heldTrays: server.heldTrays,
    carryingDrink: server.carryingDrink,
    carryingDessert: server.carryingDessert,
    carryingTapas: server.carryingTapas,
    isCleaning: server.activeTask?.type === 'BUS' && server.taskWaitSec > 0,
    isTakingPhoto: server.cameraFlashSec > 0,
    activeTask: server.activeTask,
    taskQueue: server.taskQueue,
    taskWaitSec: server.taskWaitSec,
  };

  return (
    <div
      ref={stageRef}
      className="relative w-full h-full flex items-center justify-center touch-none select-none overflow-hidden"
      style={{
        backgroundColor: blackoutBg ? '#000000' : dioramaTheme.exterior.backdropTop,
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
    >
      <svg
        ref={svgRef}
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid slice"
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
            const coords = clientToCanonCoords(e.clientX, e.clientY);
            onClickFloor(coords.x, coords.y);
          }
        }}
        className={`w-full h-full touch-none select-none ${
          animateMotion ? '' : 'diorama-motion-paused'
        } ${dragState ? 'cursor-grabbing' : isStartingPeriod ? 'cursor-pointer' : ''}`}
        style={{
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
      >
        <defs>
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

          <linearGradient id="windowSunbeamGrad" x1="0%" y1="0%" x2="38%" y2="100%">
            <stop offset="0%" stopColor={dioramaTheme.exterior.accentGlow} stopOpacity="0.28" />
            <stop offset="50%" stopColor={dioramaTheme.exterior.accentGlow} stopOpacity="0.1" />
            <stop offset="100%" stopColor={dioramaTheme.exterior.accentGlow} stopOpacity="0" />
          </linearGradient>

          <linearGradient id="diningAmbientLight" x1="20%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor={dioramaTheme.exterior.accentGlow} stopOpacity="0.1" />
            <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#1E0D17" stopOpacity="0.14" />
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

          <linearGradient id="windowSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={worldTheme.skyTop} />
            <stop offset="100%" stopColor={worldTheme.skyBottom} />
          </linearGradient>
        </defs>

        {/* 1. FULL-BLEED PANORAMA + TALL WALL SHELL (INDOOR WORLDS ONLY) + PLINTH */}
        <DioramaExteriorAndBackWallSVG
          theme={dioramaTheme}
          roomSize={roomSize}
          tallWall={true}
          exteriorBorder={exteriorBorder}
          animateMotion={animateMotion}
          isDecorUpgraded={isDecorUpgraded}
          blackoutBg={blackoutBg}
        />

        {/* 2. PROJECTED PER-WORLD FLOORS, CARPETS & FULL BASE-ENGINE 2.5D SCENE */}
        <DioramaPerspectiveSceneSVG
          theme={dioramaTheme}
          roomSize={roomSize}
          slots={displaySlots}
          waitingQueue={waitingQueue}
          waitingSlotY={roomCoords.waitingSlotY}
          server={dioramaServerActor}
          showDemoGuests={true}
          showAllStations={false}
          hasMoreCustomers={hasMoreCustomers}
          hasDrinkCooler={hasDrinkCooler}
          hasPodium={displayedHasPodium}
          hasDessertStand={hasDessertStand}
          hasTapasStand={displayedHasTapasStand}
          hasVinylPlayer={displayedHasVinylPlayer}
          hasPhoneOrders={displayedHasPhoneOrders}
          hasElectricityPanel={displayedHasElectricityPanel}
          isFurnitureUpgraded={isFurnitureUpgraded}
          isDecorUpgraded={isDecorUpgraded}
          isFloorUpgraded={isFloorUpgraded}
          isCarpetUpgraded={isCarpetUpgraded}
          tallWall={true}
          blackoutBg={blackoutBg}
          isStartingPeriod={isStartingPeriod}
          isOldStartingPhase={isOldStartingPhase}
          showingPrevLayout={showingPrevLayout}
          floorDiff={floorDiff}
          didFurnitureUpgrade={didFurnitureUpgrade}
          didDecorUpgrade={didDecorUpgrade}
          didFloorUpgrade={didFloorUpgrade}
          didCarpetUpgrade={didCarpetUpgrade}
          didPodiumUnlock={didPodiumUnlock}
          didVinylUnlock={didVinylUnlock}
          didStylistUnlock={didStylistUnlock}
          didTapasUnlock={didTapasUnlock}
          didPanelUnlock={didPanelUnlock}
          didPhoneUnlock={didPhoneUnlock}
          playtestMode={true}
          chef={chef}
          passSlots={passSlots}
          activePhoneCall={activePhoneCall}
          packagingSlot={packagingSlot}
          electricityOutage={electricityOutage}
          coolerReady={coolerReady}
          coolerCooldownProgress={coolerCooldownProgress}
          isDrinkArmed={isDrinkArmed}
          isDessertArmed={isDessertArmed}
          isTapasArmed={isTapasArmed}
          isStylistArmed={isStylistArmed}
          stylistAvailable={
            stylistAvailable &&
            (stageInWorldOverride !== undefined ||
              !isOldStartingPhase ||
              displayedLevelNumber >= 47)
          }
          podiumReady={podiumReady}
          podiumCooldownProgress={podiumCooldownProgress}
          podiumActiveSec={podiumActiveSec}
          vinylUsesRemaining={vinylUsesRemaining}
          vinylActiveSec={vinylActiveSec}
          vinylCooldownSec={vinylCooldownSec}
          selectedSlotIndex={selectedSlotIndex}
          selectedTrayId={selectedTrayId}
          actionChain={actionChain}
          floorTapRing={floorTapRing}
          dragState={dragState}
          hoveredHit={hoveredHit}
          hoveredWaitingMember={hoveredWaitingMember}
          setHoveredWaitingMember={setHoveredWaitingMember}
          baseFloatingPopups={floatingPopups}
          baseSmokePuffs={smokePuffs}
          startPartyPointerDown={startPartyPointerDown}
          startTrayPointerDown={startTrayPointerDown}
          startDrinkPointerDown={startDrinkPointerDown}
          startDessertPointerDown={startDessertPointerDown}
          startTapasPointerDown={startTapasPointerDown}
          startStylistPointerDown={startStylistPointerDown}
          onSelectTable={(slot) => onClickTable(slot.slotIndex)}
          onClickPassSlot={(passIdx) => onClickPassSlot?.(passIdx)}
          onClickCooler={onClickCoolerStation}
          onClickDessert={onClickDessertStation}
          onClickTapas={onClickTapasStation}
          onClickVinyl={onUseVinyl}
          onClickPodium={onUsePodium}
          onClickPhone={onClickPhone}
          onClickPackaging={onClickPackagingTable}
          onClickBreakerPanel={onClickElectricityPanel}
        />

        {/* 3. FOREGROUND EXTERIOR BORDER DETAILS */}
        <DioramaForegroundBorderSVG
          theme={dioramaTheme}
          roomSize={roomSize}
          tallWall={true}
          exteriorBorder={exteriorBorder}
          animateMotion={animateMotion}
          blackoutBg={blackoutBg}
        />
      </svg>
    </div>
  );
};
