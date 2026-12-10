import { useEffect, useLayoutEffect, useRef } from 'react';
import { DragState } from '../floor/floorCoords';
import {
  clamp,
  DioramaRoomSize,
  FloorProjectorDelegate,
} from '../diorama2d/dioramaPerspective';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import type { FloorSimStore } from '../../state/floorSimStore';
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

const CURSOR_DEADZONE = 0.08;
const CURSOR_SMOOTH_RATE = 5.0; // Exponential input low-pass filter (prevents twitch on fast mouse flicks)
const MAX_CAM_SPEED = 92; // Max camera pan velocity in canonical units/sec

function applyDeadzone(n: number): number {
  const abs = Math.abs(n);
  if (abs <= CURSOR_DEADZONE) return 0;
  return Math.sign(n) * ((abs - CURSOR_DEADZONE) / (1 - CURSOR_DEADZONE));
}

/**
 * Runs the critically-damped Locked 1-to-1 camera pan loop (silky cursor parallax on desktop,
 * server-follow on mobile) updating Three.js setViewOffset and SVG viewBox in lockstep
 * with zero React re-renders per frame.
 *
 * Cursor follow range is ~18% broader than before while strictly clamped inside the room's
 * outer bounds and smoothed via deadzone + low-pass input filtering + velocity cap.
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
  const lastViewBoxStrRef = useRef<string>('');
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

  // Desktop cursor parallax tracker
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (followServerModeRef.current || e.pointerType === 'touch') return;
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        rawCursorNormRef.current = {
          nx: clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1),
          ny: clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1),
        };
      }
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [stageRef]);

  // 60fps imperative spring pan loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    metricsDirtyRef.current = true;
    const tick = (now: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        lastTs = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (!allowOrbitRef.current) {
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

        if (!settled) {
          metricsDirtyRef.current = false;
          const activeRoomSize = roomSizeRef.current;
          const activeCustomLayout = customLayoutRef.current;
          const metrics = computeWorld1LockedCameraMetrics(
            stageSizeRef.current,
            followSrv,
            activeRoomSize,
            activeCustomLayout
          );
          const curCenter = camCenterRef.current;

          // Low-pass filter raw cursor input so rapid mouse sweeps glide calmly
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
            // Broad vertical reach lets players smoothly reveal front-row stations above the bottom HUD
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

          // Soft cap on peak camera velocity so fast cursor flicks never snap/whip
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

          if (Math.abs(nextX - curCenter.x) > 0.18 || Math.abs(nextY - curCenter.y) > 0.18) {
            camCenterRef.current = { x: nextX, y: nextY };
            const vx = nextX - metrics.vbW * 0.5;
            const vy = nextY - metrics.vbH * 0.5;
            const nextVb = `${vx.toFixed(1)} ${vy.toFixed(1)} ${metrics.vbW.toFixed(1)} ${metrics.vbH.toFixed(1)}`;
            if (nextVb !== lastViewBoxStrRef.current) {
              lastViewBoxStrRef.current = nextVb;
              svgRef.current?.setAttribute('viewBox', nextVb);
              applyLockedViewBoxRef.current(vx, vy, metrics.vbW, metrics.vbH);
              if (hasPanelRef.current && outageRef.current) {
                updatePanelAnchorRef.current?.();
              }
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [dragStateRef, projectorRef, svgRef, updatePanelAnchorRef]);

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
    : `${lockedVx.toFixed(1)} ${lockedVy.toFixed(1)} ${lockedMetrics.vbW.toFixed(1)} ${lockedMetrics.vbH.toFixed(1)}`;
  lastViewBoxStrRef.current = viewBox;

  useLayoutEffect(() => {
    metricsDirtyRef.current = true;
    svgRef.current?.setAttribute('viewBox', viewBox);
    if (!allowOrbitInspect) {
      applyLockedViewBox(lockedVx, lockedVy, lockedMetrics.vbW, lockedMetrics.vbH);
    }
  }, [
    viewBox,
    allowOrbitInspect,
    lockedVx,
    lockedVy,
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
