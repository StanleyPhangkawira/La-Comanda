/**
 * LEGACY / FROZEN — 2D Diorama Renderer (RETIRED)
 * Active development targets 3D Hybrid mode (`World1Hybrid3DFloor.tsx`).
 * Retained solely for legacy viewing/compatibility — do NOT update for new features
 * or visual QOL unless the user explicitly asks to update 2D Diorama.
 * (Note: 3D mode still reuses the shared SVG actor/overlay layer in `diorama2d/scene/*` with `hide3DProps=true`.)
 */
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { TableSlot } from '../types/game';
import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
} from './floor/floorCoords';
import { BistroFloorProps } from './IsometricCafeFloor';
import { FloorSharedSvgDefs } from './floor/FloorSharedSvgDefs';
import { computeFloorUpgradeVisualFlags } from './floor/floorUpgradeVisualFlags';
import { useFloorDragController } from '../hooks/useFloorDragController';
import {
  Diorama2DThemeSpec,
  getDioramaThemeForWorld,
} from './diorama2d/diorama2dThemes';
import {
  clamp,
  getDioramaRoomOuterBounds,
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
import { TableSlotValidation } from '../utils/tableEditorLayout';
import { RoomEditorTarget } from '../utils/customRoomLayout';
import { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';
import { DioramaCustomExtrasSVG } from './diorama2d/DioramaCustomExtrasSVG';

export interface DioramaCafeFloorProps extends BistroFloorProps {
  roomSize?: FloorRoomSize;
  roomLayoutRev?: number;
  customizationExtra?: RoomCustomizationExtra | null;
  customizationRev?: number;
  overrideDioramaTheme?: Diorama2DThemeSpec;
  blackoutBg?: boolean;
  customBgUrl?: string | null;
  tablePerspective?: boolean;
  exteriorBorder?: boolean;
  animateMotion?: boolean;
  stageInWorldOverride?: number;
  aiScreenshotMode?: boolean;
  aiShowZoneLabels?: boolean;
  onSvgElementRef?: (el: SVGSVGElement | null) => void;
  // Playtest Whole Room Editor mode
  tableEditorMode?: boolean;
  editorSelection?: RoomEditorTarget | null;
  editorValidationBySlot?: Record<number, TableSlotValidation>;
  editorSnapGrid?: boolean;
  onEditorSelectTarget?: (target: RoomEditorTarget | null) => void;
  onEditorMoveTarget?: (target: RoomEditorTarget, x: number, y: number) => void;
}

// Locked gameplay zoom with subtle breathing room inside room edges
const GAMEPLAY_DEFAULT_ZOOM = 1.22;

function computeDioramaCameraMetrics(
  stageSize: { width: number; height: number },
  roomSize: FloorRoomSize,
  followServerMode: boolean
) {
  const outer = getDioramaRoomOuterBounds(roomSize, true);
  const aspect = Math.max(0.2, stageSize.width / Math.max(1, stageSize.height));
  const isPortrait = aspect < 0.92;
  let baseVbH: number;
  if (followServerMode && isPortrait) {
    baseVbH = Math.min(outer.height * 0.88, roomSize === 'EXPANDED' ? 960 : 880);
  } else {
    const fullW = Math.max(roomSize === 'EXPANDED' ? 1960 : 1720, outer.width * 0.94);
    const fullH = Math.max(roomSize === 'EXPANDED' ? 1140 : 1060, outer.height * 0.94);
    baseVbH = Math.max(fullH, fullW / Math.max(0.45, aspect));
  }
  const desiredVbH = baseVbH / GAMEPLAY_DEFAULT_ZOOM;
  // Never allow the viewBox to exceed the room box outer width or height
  const vbH = Math.min(desiredVbH, outer.height, outer.width / aspect);
  const vbW = vbH * aspect;

  const halfW = vbW * 0.5;
  const halfH = vbH * 0.5;
  const minCamX = Math.min(outer.centerX, outer.minX + halfW);
  const maxCamX = Math.max(outer.centerX, outer.maxX - halfW);
  const minCamY = Math.min(outer.centerY, outer.minY + halfH);
  const maxCamY = Math.max(outer.centerY, outer.maxY - halfH);

  const defaultCenterY = outer.centerY;
  return {
    vbW,
    vbH,
    minCamX,
    maxCamX,
    minCamY,
    maxCamY,
    baseCenterX: clamp(outer.centerX, minCamX, maxCamX),
    baseCenterY: clamp(defaultCenterY, minCamY, maxCamY),
  };
}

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
  quizComboBurst = null,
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
  roomLayoutRev = 0,
  customizationExtra = null,
  customizationRev = 0,
  blackoutBg = false,
  customBgUrl = null,
  tablePerspective = true,
  exteriorBorder = true,
  animateMotion = true,
  stageInWorldOverride,
  aiScreenshotMode = false,
  aiShowZoneLabels = true,
  onSvgElementRef,
  tableEditorMode = false,
  editorSelection = null,
  editorValidationBySlot,
  editorSnapGrid = true,
  onEditorSelectTarget,
  onEditorMoveTarget,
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
    [roomSize, isMobileLayout, roomLayoutRev]
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const setSvgRef = useCallback(
    (el: SVGSVGElement | null) => {
      svgRef.current = el;
      onSvgElementRef?.(el);
    },
    [onSvgElementRef]
  );
  const suppressNextSvgClickRef = useRef(false);
  const isStartingPeriod = startingPeriodSec > 0;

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
  const camCenterRef = useRef<{ x: number; y: number }>({
    x: 720,
    y: baseCenterY,
  });
  const camVelRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastViewBoxStrRef = useRef<string>('');
  const aiScreenshotModeRef = useRef(aiScreenshotMode);
  aiScreenshotModeRef.current = aiScreenshotMode;
  const tableEditorModeRef = useRef(tableEditorMode);
  tableEditorModeRef.current = tableEditorMode;
  const electricityOutageRef = useRef(electricityOutage);
  electricityOutageRef.current = electricityOutage;
  const hasElectricityPanelRef = useRef(hasElectricityPanel);
  hasElectricityPanelRef.current = hasElectricityPanel;
  const updatePanelAnchorRef = useRef<(() => void) | null>(null);

  // Normalized desktop mouse cursor in [-1, 1] relative to stage container
  const cursorNormRef = useRef<{ nx: number; ny: number }>({ nx: 0, ny: 0 });
  const serverPosRef = useRef<{ x: number; y: number }>({ x: server.x, y: server.y });
  serverPosRef.current = { x: server.x, y: server.y };
  const roomSizeRef = useRef(roomSize);
  roomSizeRef.current = roomSize;

  // Whole Room Editor direct drag state (tables, waiting line, kitchen, stations)
  const [editorDraggingTarget, setEditorDraggingTarget] = useState<RoomEditorTarget | null>(null);
  const editorDragRef = useRef<{
    pointerId: number;
    target: RoomEditorTarget;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  useEffect(() => {
    if (!tableEditorMode) {
      editorDragRef.current = null;
      setEditorDraggingTarget(null);
    }
  }, [tableEditorMode]);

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

  const packagingHit = useMemo(
    () => ({
      x: roomCoords.packagingX,
      y: roomCoords.packagingY,
      halfW: 82,
      halfH: 56,
    }),
    [roomCoords.packagingX, roomCoords.packagingY]
  );
  const waitingHit = useMemo(
    () => ({
      x: roomCoords.waitingX,
      slotY: roomCoords.waitingSlotY,
      halfW: 88,
      halfH: 48,
    }),
    [roomCoords.waitingX, roomCoords.waitingSlotY]
  );

  const {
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
  } = useFloorDragController({
    svgRef,
    suppressNextSvgClickRef,
    clientToFloorCoords: clientToCanonCoords,
    packagingHit,
    waitingHit,
    cancelDragWhen: electricityOutage || aiScreenshotMode || tableEditorMode,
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
  });

  const computeViewBoxString = useCallback(
    (
      stSize: { width: number; height: number },
      rs: FloorRoomSize,
      followSrv: boolean,
      center: { x: number; y: number },
      aiMode: boolean
    ): string => {
      if (aiMode) {
        const outer = getDioramaRoomOuterBounds(rs, true);
        return `${outer.minX.toFixed(1)} ${outer.minY.toFixed(1)} ${outer.width.toFixed(1)} ${outer.height.toFixed(1)}`;
      }
      const metrics = computeDioramaCameraMetrics(stSize, rs, followSrv);
      const clampedX = clamp(center.x, metrics.minCamX, metrics.maxCamX);
      const clampedY = clamp(center.y, metrics.minCamY, metrics.maxCamY);
      const vx = clampedX - metrics.vbW * 0.5;
      const vy = clampedY - metrics.vbH * 0.5;
      return `${vx.toFixed(1)} ${vy.toFixed(1)} ${metrics.vbW.toFixed(1)} ${metrics.vbH.toFixed(1)}`;
    },
    []
  );

  // Smooth critically-damped camera loop — updates SVG viewBox imperatively (0 React re-renders!)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (!aiScreenshotModeRef.current && !tableEditorModeRef.current) {
        const rs = roomSizeRef.current;
        const followSrv = followServerModeRef.current;
        const metrics = computeDioramaCameraMetrics(stageSizeRef.current, rs, followSrv);
        const curCenter = camCenterRef.current;

        let rawTargetX = metrics.baseCenterX;
        let rawTargetY = metrics.baseCenterY;

        if (followSrv) {
          const sp = projectFloor(serverPosRef.current.x, serverPosRef.current.y, rs);
          const maxPanX = rs === 'EXPANDED' ? 36 : 25;
          const maxPanY = rs === 'EXPANDED' ? 22 : 16.5;
          rawTargetX = metrics.baseCenterX + clamp((sp.x - 720) * 0.1, -maxPanX, maxPanX);
          rawTargetY =
            metrics.baseCenterY + clamp((sp.y - metrics.baseCenterY) * 0.1, -maxPanY, maxPanY);
        } else {
          const { nx, ny } = cursorNormRef.current;
          const maxPanX = rs === 'EXPANDED' ? 23.5 : 17.5;
          const maxPanY = rs === 'EXPANDED' ? 14.5 : 10.8;
          rawTargetX = metrics.baseCenterX + clamp(nx, -1, 1) * maxPanX;
          rawTargetY = metrics.baseCenterY + clamp(ny, -1, 1) * maxPanY;
        }

        const targetX = clamp(rawTargetX, metrics.minCamX, metrics.maxCamX);
        const targetY = clamp(rawTargetY, metrics.minCamY, metrics.maxCamY);

        // Gently dampen camera movement while hovering a valid chair-snap drop target so snapping stays rock-steady
        const activeDrag = dragStateRef.current;
        const isHoveringChairSnap =
          activeDrag?.type === 'PARTY' && activeDrag.hoveredTableIdx !== null;
        const omega = isHoveringChairSnap ? 2.2 : followSrv ? 5.2 : 5.8;

        const vel = camVelRef.current;
        const fx = (targetX - curCenter.x) * omega * omega - 2 * omega * vel.x;
        const fy = (targetY - curCenter.y) * omega * omega - 2 * omega * vel.y;
        vel.x += fx * dt;
        vel.y += fy * dt;

        const unclampedX = curCenter.x + vel.x * dt;
        const unclampedY = curCenter.y + vel.y * dt;
        const nextX = clamp(unclampedX, metrics.minCamX, metrics.maxCamX);
        const nextY = clamp(unclampedY, metrics.minCamY, metrics.maxCamY);
        if (nextX !== unclampedX) vel.x = 0;
        if (nextY !== unclampedY) vel.y = 0;

        if (
          Math.abs(nextX - curCenter.x) > 0.04 ||
          Math.abs(nextY - curCenter.y) > 0.04
        ) {
          camCenterRef.current = { x: nextX, y: nextY };
          const vx = nextX - metrics.vbW * 0.5;
          const vy = nextY - metrics.vbH * 0.5;
          const nextVb = `${vx.toFixed(1)} ${vy.toFixed(1)} ${metrics.vbW.toFixed(1)} ${metrics.vbH.toFixed(1)}`;
          if (nextVb !== lastViewBoxStrRef.current) {
            lastViewBoxStrRef.current = nextVb;
            svgRef.current?.setAttribute('viewBox', nextVb);
            if (hasElectricityPanelRef.current && electricityOutageRef.current) {
              updatePanelAnchorRef.current?.();
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [dragStateRef]);

  // Compute current viewBox using latest imperative camCenterRef so React renders stay in sync
  const lockOverviewFrame = aiScreenshotMode || tableEditorMode;
  const viewBox = computeViewBoxString(
    stageSize,
    roomSize,
    followServerMode,
    camCenterRef.current,
    lockOverviewFrame
  );
  lastViewBoxStrRef.current = viewBox;

  // Ensure SVG viewBox attribute updates immediately on resize / roomSize / custom room layout / editor switch
  useLayoutEffect(() => {
    const vb = computeViewBoxString(
      stageSize,
      roomSize,
      followServerMode,
      camCenterRef.current,
      lockOverviewFrame
    );
    lastViewBoxStrRef.current = vb;
    svgRef.current?.setAttribute('viewBox', vb);
  }, [stageSize, roomSize, roomLayoutRev, followServerMode, lockOverviewFrame, computeViewBoxString]);

  // Project breaker panel coordinates into screen space ONLY when an electricity outage is active
  const lastPanelAnchorRef = useRef<{ x: number; y: number; scale: number } | null>(null);
  useLayoutEffect(() => {
    if (!onPanelAnchorChange) return;
    if (!hasElectricityPanel || !electricityOutage || aiScreenshotMode) {
      updatePanelAnchorRef.current = null;
      if (lastPanelAnchorRef.current !== null) {
        lastPanelAnchorRef.current = null;
        onPanelAnchorChange(null);
      }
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
    updatePanelAnchorRef.current = updateAnchor;
    updateAnchor();
    let observer: ResizeObserver | null = null;
    if (svgRef.current && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateAnchor);
      observer.observe(svgRef.current);
    }
    window.addEventListener('resize', updateAnchor);
    return () => {
      updatePanelAnchorRef.current = null;
      observer?.disconnect();
      window.removeEventListener('resize', updateAnchor);
    };
  }, [
    hasElectricityPanel,
    electricityOutage,
    aiScreenshotMode,
    onPanelAnchorChange,
    roomCoords.panelX,
    roomCoords.panelY,
    roomSize,
  ]);

  const onEditorMoveTargetRef = useRef(onEditorMoveTarget);
  onEditorMoveTargetRef.current = onEditorMoveTarget;
  const clientToCanonCoordsRef = useRef(clientToCanonCoords);
  clientToCanonCoordsRef.current = clientToCanonCoords;

  const handleEditorTargetPointerDown = useCallback(
    (e: React.PointerEvent, target: RoomEditorTarget, originX: number, originY: number) => {
      if (!tableEditorModeRef.current) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      onEditorSelectTarget?.(target);
      const canon = clientToCanonCoords(e.clientX, e.clientY);
      editorDragRef.current = {
        pointerId: e.pointerId,
        target,
        offsetX: canon.x - originX,
        offsetY: canon.y - originY,
      };
      setEditorDraggingTarget(target);
      suppressNextSvgClickRef.current = true;
      try {
        svgRef.current?.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore if pointer cannot be captured
      }
    },
    [clientToCanonCoords, onEditorSelectTarget]
  );

  // Room Editor drag + desktop cursor parallax listener (gameplay drag handled by useFloorDragController)
  useEffect(() => {
    const onWindowPointerMove = (e: PointerEvent) => {
      const edDrag = editorDragRef.current;
      if (edDrag && edDrag.pointerId === e.pointerId) {
        const canon = clientToCanonCoordsRef.current(e.clientX, e.clientY);
        onEditorMoveTargetRef.current?.(
          edDrag.target,
          canon.x - edDrag.offsetX,
          canon.y - edDrag.offsetY
        );
        return;
      }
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
    };
    const onWindowPointerUp = (e: PointerEvent) => {
      const edDrag = editorDragRef.current;
      if (edDrag && edDrag.pointerId === e.pointerId) {
        editorDragRef.current = null;
        setEditorDraggingTarget(null);
        try {
          if (svgRef.current?.hasPointerCapture?.(e.pointerId)) {
            svgRef.current.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore
        }
        window.requestAnimationFrame(() => {
          suppressNextSvgClickRef.current = false;
        });
      }
    };
    const onWindowPointerCancel = (e: PointerEvent) => {
      const edDrag = editorDragRef.current;
      if (edDrag && edDrag.pointerId === e.pointerId) {
        editorDragRef.current = null;
        setEditorDraggingTarget(null);
        window.requestAnimationFrame(() => {
          suppressNextSvgClickRef.current = false;
        });
      }
    };

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);
    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerCancel);
    };
  }, []);

  const {
    isOldStartingPhase,
    showingPrevLayout,
    displaySlots,
    isCarpetUpgraded,
    isFurnitureUpgraded,
    isDecorUpgraded,
    isFloorUpgraded,
    displayedHasPodium,
    displayedHasVinylPlayer,
    displayedHasTapasStand,
    displayedHasElectricityPanel,
    displayedHasPhoneOrders,
    didCarpetUpgrade,
    didFurnitureUpgrade,
    didDecorUpgrade,
    didFloorUpgrade,
    didPodiumUnlock,
    didVinylUnlock,
    didStylistUnlock,
    didTapasUnlock,
    didPanelUnlock,
    didPhoneUnlock,
    effectiveStylistAvailable,
  } = computeFloorUpgradeVisualFlags({
    isStartingPeriod,
    startingPeriodSec,
    slots,
    floorDiff,
    levelNumber,
    stageInWorldOverride,
    roomSize,
    hasPodium,
    hasVinylPlayer,
    hasTapasStand,
    hasElectricityPanel,
    hasPhoneOrders,
    stylistAvailable,
  });

  const dioramaServerActor = useMemo<DioramaServerActorState>(
    () => ({
      x: server.x,
      y: server.y,
      direction: server.direction,
      isMoving:
        (server.activeTask !== null && server.taskWaitSec <= 0 && server.waypoints.length > 0) ||
        (server.activeTask === null && server.taskQueue.length > 0),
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
    }),
    [server]
  );

  const handleSelectTableCallback = useCallback(
    (slot: TableSlot) => onClickTable(slot.slotIndex),
    [onClickTable]
  );
  const handleClickPassSlotCallback = useCallback(
    (passIdx: number) => onClickPassSlot?.(passIdx),
    [onClickPassSlot]
  );

  const effectiveBlackoutBg = aiScreenshotMode ? true : blackoutBg;
  const effectiveCustomBgUrl = aiScreenshotMode ? null : customBgUrl;
  const effectiveExteriorBorder = aiScreenshotMode ? false : exteriorBorder;
  const effectiveAnimateMotion = aiScreenshotMode ? false : animateMotion;

  return (
    <div
      ref={stageRef}
      className="relative w-full h-full flex items-center justify-center touch-none select-none overflow-hidden"
      style={{
        backgroundColor:
          effectiveBlackoutBg || effectiveCustomBgUrl
            ? '#000000'
            : dioramaTheme.exterior.backdropTop,
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
    >
      <svg
        ref={setSvgRef}
        viewBox={viewBox}
        preserveAspectRatio={lockOverviewFrame ? 'xMidYMid meet' : 'xMidYMid slice'}
        onPointerMove={(e) => {
          if (aiScreenshotMode || tableEditorMode) return;
          if (!pendingDragRef.current && !dragStateRef.current) return;
          handlePointerMoveEvent(e.pointerId, e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (aiScreenshotMode || tableEditorMode) return;
          if (!pendingDragRef.current && !dragStateRef.current) return;
          handlePointerEndEvent(e.pointerId, e.clientX, e.clientY, false);
        }}
        onPointerCancel={(e) => {
          if (aiScreenshotMode || tableEditorMode) return;
          if (!pendingDragRef.current && !dragStateRef.current) return;
          handlePointerEndEvent(e.pointerId, e.clientX, e.clientY, true);
        }}
        onClick={(e) => {
          if (aiScreenshotMode) return;
          if (suppressNextSvgClickRef.current) {
            suppressNextSvgClickRef.current = false;
            return;
          }
          if (tableEditorMode) {
            onEditorSelectTarget?.(null);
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
          effectiveAnimateMotion && !tableEditorMode ? '' : 'diorama-motion-paused'
        } ${
          dragState || editorDraggingTarget !== null
            ? 'cursor-grabbing'
            : isStartingPeriod
            ? 'cursor-pointer'
            : ''
        }`}
        style={{
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
      >
        <FloorSharedSvgDefs
          variant="DIORAMA"
          skyTop={worldTheme.skyTop}
          skyBottom={worldTheme.skyBottom}
          accentGlow={dioramaTheme.exterior.accentGlow}
        />

        {/* 1. FULL-BLEED PANORAMA + TALL WALL SHELL (INDOOR WORLDS ONLY) + PLINTH */}
        <DioramaExteriorAndBackWallSVG
          theme={dioramaTheme}
          roomSize={roomSize}
          roomLayoutRev={roomLayoutRev}
          tallWall={true}
          exteriorBorder={effectiveExteriorBorder}
          animateMotion={effectiveAnimateMotion}
          isDecorUpgraded={isDecorUpgraded}
          blackoutBg={effectiveBlackoutBg}
          customBgUrl={effectiveCustomBgUrl}
        />

        {/* 2. PROJECTED PER-WORLD FLOORS, CARPETS & FULL BASE-ENGINE 2.5D SCENE */}
        <DioramaPerspectiveSceneSVG
          theme={dioramaTheme}
          roomSize={roomSize}
          roomLayoutRev={roomLayoutRev}
          customizationRev={customizationRev}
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
          blackoutBg={effectiveBlackoutBg}
          customBgUrl={effectiveCustomBgUrl}
          tablePerspective={tablePerspective}
          aiScreenshotMode={aiScreenshotMode}
          aiShowZoneLabels={aiShowZoneLabels}
          tableEditorMode={tableEditorMode}
          editorSelection={editorSelection}
          editorDraggingTarget={editorDraggingTarget}
          editorValidationBySlot={editorValidationBySlot}
          editorSnapGrid={editorSnapGrid}
          onEditorTargetPointerDown={handleEditorTargetPointerDown}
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
          stylistAvailable={effectiveStylistAvailable}
          podiumReady={podiumReady}
          podiumCooldownProgress={podiumCooldownProgress}
          podiumActiveSec={podiumActiveSec}
          vinylUsesRemaining={vinylUsesRemaining}
          vinylActiveSec={vinylActiveSec}
          vinylCooldownSec={vinylCooldownSec}
          selectedSlotIndex={selectedSlotIndex}
          selectedTrayId={selectedTrayId}
          actionChain={actionChain}
          quizComboBurst={quizComboBurst}
          hoverSeatSparkles={hoverSeatSparkles}
          wrongTableHints={wrongTableHints}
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
          onSelectTable={handleSelectTableCallback}
          onClickPassSlot={handleClickPassSlotCallback}
          onClickCooler={onClickCoolerStation}
          onClickDessert={onClickDessertStation}
          onClickTapas={onClickTapasStation}
          onClickVinyl={onUseVinyl}
          onClickPodium={onUsePodium}
          onClickPhone={onClickPhone}
          onClickPackaging={onClickPackagingTable}
          onClickBreakerPanel={onClickElectricityPanel}
        />

        {/* 2B. ROOM EDITOR CUSTOM EXTRAS (Elevation Decks, Props, Seating Badges, Lighting Mood Wash) */}
        <DioramaCustomExtrasSVG
          extra={customizationExtra}
          slots={displaySlots}
          roomSize={roomSize}
        />

        {/* 3. FOREGROUND EXTERIOR BORDER DETAILS */}
        <DioramaForegroundBorderSVG
          theme={dioramaTheme}
          roomSize={roomSize}
          roomLayoutRev={roomLayoutRev}
          tallWall={true}
          exteriorBorder={effectiveExteriorBorder}
          animateMotion={effectiveAnimateMotion}
          blackoutBg={effectiveBlackoutBg}
          customBgUrl={effectiveCustomBgUrl}
        />
      </svg>
    </div>
  );
};
