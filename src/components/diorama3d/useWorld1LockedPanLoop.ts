import { useEffect, useLayoutEffect, useRef } from 'react';
import { DragState } from '../floor/floorCoords';
import {
  clamp,
  DioramaRoomSize,
  FloorProjectorDelegate,
} from '../diorama2d/dioramaPerspective';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import type { FloorSimStore } from '../../state/floorSimStore';
import { subscribeMasterFrame } from '../../utils/masterFrameLoop';
import { computeWorld1LockedCameraMetrics, getActive3DRoomDims, WORLD1_ROOM_W } from './world1CameraMath';

export interface UseWorld1LockedPanLoopOptions {
  floorSimStore?: FloorSimStore;
  stageRef: React.RefObject<HTMLDivElement | null>;
  svgRef: React.RefObject<SVGSVGElement | null>;
  projectorRef: React.RefObject<FloorProjectorDelegate | null>;
  dragStateRef: React.RefObject<DragState | null>;
  stageSize: { width: number; height: number };
  followServerMode: boolean;
  allowOrbitInspect: boolean;
  roomSize?: DioramaRoomSize;
  customLayout?: CustomRoomLayout | null;
  roomLayoutRev?: number;
  disablePan?: boolean;
  serverX: number;
  serverY: number;
  hasElectricityPanel: boolean;
  electricityOutage: boolean;
  updatePanelAnchorRef: React.RefObject<(() => void) | null>;
  applyLockedViewBox: (vx: number, vy: number, vbW: number, vbH: number) => void;
}

/**
 * Fixed 14% overscan on each edge of the locked `<svg>` overlay (matching Tailwind
 * `-left-[14%] -top-[14%] w-[128%] h-[128%]`) so panning uses GPU-only CSS `translate3d`
 * without ever mutating `<svg viewBox>` or re-rasterizing vector paths on Android WebView.
 */
export const LOCKED_SVG_OVERSCAN_FRAC = 0.14;

const CURSOR_DEADZONE = 0.08;
const CURSOR_SMOOTH_RATE = 5.0; // Exponential input low-pass filter (prevents twitch on fast mouse flicks)
const MAX_CAM_SPEED = 92; // Max camera pan velocity in canonical units/sec

function applyDeadzone(n: number): number {
  const abs = Math.abs(n);
  if (abs <= CURSOR_DEADZONE) return 0;
  return Math.sign(n) * ((abs - CURSOR_DEADZONE) / (1 - CURSOR_DEADZONE));
}

function buildOverscanViewBox(
  baseCenterX: number,
  baseCenterY: number,
  vbW: number,
  vbH: number
): string {
  const baseVx = baseCenterX - vbW * 0.5;
  const baseVy = baseCenterY - vbH * 0.5;
  const padX = vbW * LOCKED_SVG_OVERSCAN_FRAC;
  const padY = vbH * LOCKED_SVG_OVERSCAN_FRAC;
  const fullW = vbW * (1 + 2 * LOCKED_SVG_OVERSCAN_FRAC);
  const fullH = vbH * (1 + 2 * LOCKED_SVG_OVERSCAN_FRAC);
  return `${(baseVx - padX).toFixed(2)} ${(baseVy - padY).toFixed(2)} ${fullW.toFixed(2)} ${fullH.toFixed(2)}`;
}

function formatPanTransform(
  baseCenterX: number,
  baseCenterY: number,
  camX: number,
  camY: number,
  vbW: number,
  vbH: number,
  stageW: number,
  stageH: number
): string {
  const tx = (baseCenterX - camX) * (stageW / Math.max(1, vbW));
  const ty = (baseCenterY - camY) * (stageH / Math.max(1, vbH));
  return `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
}

/**
 * Runs the critically-damped Locked 1-to-1 camera pan loop on the unified master frame
 * `CAMERA` phase (silky cursor parallax on desktop, server-follow on mobile), updating
 * Three.js `setViewOffset` and GPU-composited `<svg>` `translate3d` in lockstep with
 * zero React re-renders and zero per-frame SVG `viewBox` re-rasterization.
 */
export function useWorld1LockedPanLoop({
  floorSimStore,
  stageRef,
  svgRef,
  projectorRef,
  dragStateRef,
  stageSize,
  followServerMode,
  allowOrbitInspect,
  roomSize = 'STANDARD',
  customLayout = null,
  roomLayoutRev = 0,
  disablePan = false,
  serverX,
  serverY,
  hasElectricityPanel,
  electricityOutage,
  updatePanelAnchorRef,
  applyLockedViewBox,
}: UseWorld1LockedPanLoopOptions): string {
  const camCenterRef = useRef<{ x: number; y: number }>({ x: 720, y: 395 });
  const camVelRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastTransformStrRef = useRef<string>('');
  const rawCursorNormRef = useRef<{ nx: number; ny: number }>({ nx: 0, ny: 0 });
  const smoothedCursorRef = useRef<{ nx: number; ny: number }>({ nx: 0, ny: 0 });
  const metricsDirtyRef = useRef<boolean>(true);

  const stageSizeRef = useRef(stageSize);
  stageSizeRef.current = stageSize;
  const followServerModeRef = useRef(followServerMode);
  followServerModeRef.current = followServerMode;
  const allowOrbitRef = useRef(allowOrbitInspect);
  allowOrbitRef.current = allowOrbitInspect;
  const roomSizeRef = useRef<DioramaRoomSize>(roomSize);
  roomSizeRef.current = roomSize;
  const customLayoutRef = useRef<CustomRoomLayout | null>(customLayout);
  customLayoutRef.current = customLayout;
  const disablePanRef = useRef(disablePan);
  disablePanRef.current = disablePan;
  const floorSimStoreRef = useRef<FloorSimStore | null>(floorSimStore ?? null);
  floorSimStoreRef.current = floorSimStore ?? null;
  const serverPosRef = useRef({ x: serverX, y: serverY });
  serverPosRef.current = { x: serverX, y: serverY };
  const hasPanelRef = useRef(hasElectricityPanel);
  hasPanelRef.current = hasElectricityPanel;
  const outageRef = useRef(electricityOutage);
  outageRef.current = electricityOutage;
  const applyLockedViewBoxRef = useRef(applyLockedViewBox);
  applyLockedViewBoxRef.current = applyLockedViewBox;

  const cachedStageRectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);
  const cachedMetricsRef = useRef<ReturnType<typeof computeWorld1LockedCameraMetrics> | null>(null);

  // Desktop cursor parallax tracker with cached container bounds (zero per-move layout reflows)
  useEffect(() => {
    const updateRect = () => {
      const el = stageRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      cachedStageRectRef.current = { left: r.left, top: r.top, width: r.width, height: r.height };
    };
    updateRect();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && stageRef.current) {
      ro = new ResizeObserver(updateRect);
      ro.observe(stageRef.current);
    }
    window.addEventListener('resize', updateRect, { passive: true });
    const onMove = (e: PointerEvent) => {
      if (followServerModeRef.current || e.pointerType === 'touch' || allowOrbitRef.current) return;
      let rect = cachedStageRectRef.current;
      if (!rect || rect.width <= 0 || rect.height <= 0) {
        updateRect();
        rect = cachedStageRectRef.current;
      }
      if (rect && rect.width > 0 && rect.height > 0) {
        rawCursorNormRef.current.nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        rawCursorNormRef.current.ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('pointermove', onMove);
    };
  }, [stageRef, stageSize.width, stageSize.height]);

  // 60–120fps imperative spring pan loop locked to master frame CAMERA phase
  useEffect(() => {
    if (allowOrbitInspect) return;
    let lastTs = performance.now();

    metricsDirtyRef.current = true;
    cachedMetricsRef.current = null;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (allowOrbitRef.current) return;

      const followSrv = followServerModeRef.current;
      const targetRawNx = disablePanRef.current ? 0 : applyDeadzone(rawCursorNormRef.current.nx);
      const targetRawNy = disablePanRef.current ? 0 : applyDeadzone(rawCursorNormRef.current.ny);
      const vel = camVelRef.current;
      const settled =
        !followSrv &&
        !metricsDirtyRef.current &&
        Math.abs(vel.x) < 0.05 &&
        Math.abs(vel.y) < 0.05 &&
        Math.abs(targetRawNx - smoothedCursorRef.current.nx) < 0.002 &&
        Math.abs(targetRawNy - smoothedCursorRef.current.ny) < 0.002;

      if (settled) return;

      const activeRoomSize = roomSizeRef.current;
      const activeCustomLayout = customLayoutRef.current;
      const curStage = stageSizeRef.current;
      if (metricsDirtyRef.current || !cachedMetricsRef.current) {
        cachedMetricsRef.current = computeWorld1LockedCameraMetrics(
          curStage,
          followSrv,
          activeRoomSize,
          activeCustomLayout
        );
        metricsDirtyRef.current = false;
      }
      const metrics = cachedMetricsRef.current;
      const curCenter = camCenterRef.current;

      const inputAlpha = 1 - Math.exp(-CURSOR_SMOOTH_RATE * dt);
      smoothedCursorRef.current.nx += (targetRawNx - smoothedCursorRef.current.nx) * inputAlpha;
      smoothedCursorRef.current.ny += (targetRawNy - smoothedCursorRef.current.ny) * inputAlpha;

      let rawTargetX = metrics.baseCenterX;
      let rawTargetY = metrics.baseCenterY;
      if (followSrv && projectorRef.current) {
        const liveSrv = floorSimStoreRef.current?.getState().server;
        const sp = projectorRef.current.projectFloor(
          liveSrv ? liveSrv.x : serverPosRef.current.x,
          liveSrv ? liveSrv.y : serverPosRef.current.y,
          activeRoomSize
        );
        rawTargetX = metrics.baseCenterX + clamp((sp.x - 720) * 0.12, -30, 30);
        rawTargetY = metrics.baseCenterY + clamp((sp.y - metrics.baseCenterY) * 0.18, -36, 52);
      } else if (!disablePanRef.current) {
        const dims = getActive3DRoomDims(activeRoomSize, activeCustomLayout);
        const roomScale = clamp(dims.width / WORLD1_ROOM_W, 1.0, 1.32);
        const panRangeX = 21.0 * roomScale;
        const panRangeY = 44.0 * roomScale;
        rawTargetX = metrics.baseCenterX + clamp(smoothedCursorRef.current.nx, -1, 1) * panRangeX;
        rawTargetY = metrics.baseCenterY + clamp(smoothedCursorRef.current.ny, -1, 1) * panRangeY;
      }

      const targetX = clamp(rawTargetX, metrics.minCamX, metrics.maxCamX);
      const targetY = clamp(rawTargetY, metrics.minCamY, metrics.maxCamY);

      const activeDrag = dragStateRef.current;
      const isHoveringSnap = activeDrag?.type === 'PARTY' && activeDrag.hoveredTableIdx !== null;
      const omega = isHoveringSnap ? 2.0 : followSrv ? 4.4 : 4.2;

      vel.x += ((targetX - curCenter.x) * omega * omega - 2 * omega * vel.x) * dt;
      vel.y += ((targetY - curCenter.y) * omega * omega - 2 * omega * vel.y) * dt;

      const speed = Math.hypot(vel.x, vel.y);
      if (speed > MAX_CAM_SPEED) {
        const scale = MAX_CAM_SPEED / speed;
        vel.x *= scale;
        vel.y *= scale;
      }

      const unclampedX = curCenter.x + vel.x * dt;
      const unclampedY = curCenter.y + vel.y * dt;
      const nextX = clamp(unclampedX, metrics.minCamX, metrics.maxCamX);
      const nextY = clamp(unclampedY, metrics.minCamY, metrics.maxCamY);
      if (nextX !== unclampedX) vel.x = 0;
      if (nextY !== unclampedY) vel.y = 0;

      if (Math.abs(nextX - curCenter.x) > 0.14 || Math.abs(nextY - curCenter.y) > 0.14) {
        curCenter.x = nextX;
        curCenter.y = nextY;
        const nextTransform = formatPanTransform(
          metrics.baseCenterX,
          metrics.baseCenterY,
          nextX,
          nextY,
          metrics.vbW,
          metrics.vbH,
          curStage.width,
          curStage.height
        );
        if (nextTransform !== lastTransformStrRef.current) {
          lastTransformStrRef.current = nextTransform;
          if (svgRef.current) {
            svgRef.current.style.transform = nextTransform;
          }
          const vx = nextX - metrics.vbW * 0.5;
          const vy = nextY - metrics.vbH * 0.5;
          applyLockedViewBoxRef.current(vx, vy, metrics.vbW, metrics.vbH);
          if (hasPanelRef.current && outageRef.current) {
            updatePanelAnchorRef.current?.();
          }
        }
      }
    };

    return subscribeMasterFrame('CAMERA', tick);
  }, [allowOrbitInspect, dragStateRef, projectorRef, svgRef, updatePanelAnchorRef]);

  const lockedMetrics = computeWorld1LockedCameraMetrics(
    stageSize,
    followServerMode,
    roomSize,
    customLayout
  );
  const clampedX = clamp(camCenterRef.current.x, lockedMetrics.minCamX, lockedMetrics.maxCamX);
  const clampedY = clamp(camCenterRef.current.y, lockedMetrics.minCamY, lockedMetrics.maxCamY);
  const lockedVx = clampedX - lockedMetrics.vbW * 0.5;
  const lockedVy = clampedY - lockedMetrics.vbH * 0.5;
  const viewBox = allowOrbitInspect
    ? `0 0 ${Math.max(1, stageSize.width)} ${Math.max(1, stageSize.height)}`
    : buildOverscanViewBox(
        lockedMetrics.baseCenterX,
        lockedMetrics.baseCenterY,
        lockedMetrics.vbW,
        lockedMetrics.vbH
      );

  useLayoutEffect(() => {
    metricsDirtyRef.current = true;
    const svgEl = svgRef.current;
    if (svgEl) {
      svgEl.setAttribute('viewBox', viewBox);
      if (allowOrbitInspect) {
        lastTransformStrRef.current = '';
        svgEl.style.transform = '';
      } else {
        const nextTransform = formatPanTransform(
          lockedMetrics.baseCenterX,
          lockedMetrics.baseCenterY,
          clampedX,
          clampedY,
          lockedMetrics.vbW,
          lockedMetrics.vbH,
          stageSize.width,
          stageSize.height
        );
        lastTransformStrRef.current = nextTransform;
        svgEl.style.transform = nextTransform;
      }
    }
    if (!allowOrbitInspect) {
      applyLockedViewBox(lockedVx, lockedVy, lockedMetrics.vbW, lockedMetrics.vbH);
    }
  }, [
    viewBox,
    allowOrbitInspect,
    clampedX,
    clampedY,
    lockedVx,
    lockedVy,
    lockedMetrics.baseCenterX,
    lockedMetrics.baseCenterY,
    lockedMetrics.vbW,
    lockedMetrics.vbH,
    roomLayoutRev,
    roomSize,
    customLayout,
    followServerMode,
    stageSize.width,
    stageSize.height,
    applyLockedViewBox,
    svgRef,
  ]);

  return viewBox;
}
