import { useEffect, useLayoutEffect, useRef } from 'react';
import { DragState } from '../floor/floorCoords';
import { clamp, FloorProjectorDelegate } from '../diorama2d/dioramaPerspective';
import { computeWorld1LockedCameraMetrics } from './world1CameraMath';

export interface UseWorld1LockedPanLoopOptions {
  stageRef: React.RefObject<HTMLDivElement | null>;
  svgRef: React.RefObject<SVGSVGElement | null>;
  projectorRef: React.RefObject<FloorProjectorDelegate | null>;
  dragStateRef: React.RefObject<DragState | null>;
  stageSize: { width: number; height: number };
  followServerMode: boolean;
  allowOrbitInspect: boolean;
  serverX: number;
  serverY: number;
  hasElectricityPanel: boolean;
  electricityOutage: boolean;
  updatePanelAnchorRef: React.RefObject<(() => void) | null>;
  applyLockedViewBox: (vx: number, vy: number, vbW: number, vbH: number) => void;
}

/**
 * Runs the critically-damped Locked 1-to-1 camera pan loop (cursor parallax on desktop,
 * server-follow on mobile) updating Three.js setViewOffset and SVG viewBox in lockstep
 * with zero React re-renders per frame.
 */
export function useWorld1LockedPanLoop({
  stageRef,
  svgRef,
  projectorRef,
  dragStateRef,
  stageSize,
  followServerMode,
  allowOrbitInspect,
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
  const cursorNormRef = useRef<{ nx: number; ny: number }>({ nx: 0, ny: 0 });

  const stageSizeRef = useRef(stageSize);
  stageSizeRef.current = stageSize;
  const followServerModeRef = useRef(followServerMode);
  followServerModeRef.current = followServerMode;
  const allowOrbitRef = useRef(allowOrbitInspect);
  allowOrbitRef.current = allowOrbitInspect;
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
        cursorNormRef.current = {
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

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (!allowOrbitRef.current) {
        const followSrv = followServerModeRef.current;
        const metrics = computeWorld1LockedCameraMetrics(stageSizeRef.current, followSrv);
        const curCenter = camCenterRef.current;

        let rawTargetX = metrics.baseCenterX;
        let rawTargetY = metrics.baseCenterY;
        if (followSrv && projectorRef.current) {
          const sp = projectorRef.current.projectFloor(
            serverPosRef.current.x,
            serverPosRef.current.y,
            'STANDARD'
          );
          rawTargetX = metrics.baseCenterX + clamp((sp.x - 720) * 0.1, -25, 25);
          rawTargetY = metrics.baseCenterY + clamp((sp.y - metrics.baseCenterY) * 0.1, -16.5, 16.5);
        } else {
          const { nx, ny } = cursorNormRef.current;
          rawTargetX = metrics.baseCenterX + clamp(nx, -1, 1) * 17.5;
          rawTargetY = metrics.baseCenterY + clamp(ny, -1, 1) * 10.8;
        }

        const targetX = clamp(rawTargetX, metrics.minCamX, metrics.maxCamX);
        const targetY = clamp(rawTargetY, metrics.minCamY, metrics.maxCamY);

        const activeDrag = dragStateRef.current;
        const isHoveringSnap = activeDrag?.type === 'PARTY' && activeDrag.hoveredTableIdx !== null;
        const omega = isHoveringSnap ? 2.2 : followSrv ? 5.2 : 5.8;

        const vel = camVelRef.current;
        vel.x += ((targetX - curCenter.x) * omega * omega - 2 * omega * vel.x) * dt;
        vel.y += ((targetY - curCenter.y) * omega * omega - 2 * omega * vel.y) * dt;

        const unclampedX = curCenter.x + vel.x * dt;
        const unclampedY = curCenter.y + vel.y * dt;
        const nextX = clamp(unclampedX, metrics.minCamX, metrics.maxCamX);
        const nextY = clamp(unclampedY, metrics.minCamY, metrics.maxCamY);
        if (nextX !== unclampedX) vel.x = 0;
        if (nextY !== unclampedY) vel.y = 0;

        if (Math.abs(nextX - curCenter.x) > 0.04 || Math.abs(nextY - curCenter.y) > 0.04) {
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

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [dragStateRef, projectorRef, svgRef, updatePanelAnchorRef]);

  const lockedMetrics = computeWorld1LockedCameraMetrics(stageSize, followServerMode);
  const clampedX = clamp(camCenterRef.current.x, lockedMetrics.minCamX, lockedMetrics.maxCamX);
  const clampedY = clamp(camCenterRef.current.y, lockedMetrics.minCamY, lockedMetrics.maxCamY);
  const lockedVx = clampedX - lockedMetrics.vbW * 0.5;
  const lockedVy = clampedY - lockedMetrics.vbH * 0.5;
  const viewBox = allowOrbitInspect
    ? `0 0 ${Math.max(1, stageSize.width)} ${Math.max(1, stageSize.height)}`
    : `${lockedVx.toFixed(1)} ${lockedVy.toFixed(1)} ${lockedMetrics.vbW.toFixed(1)} ${lockedMetrics.vbH.toFixed(1)}`;
  lastViewBoxStrRef.current = viewBox;

  useLayoutEffect(() => {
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
    applyLockedViewBox,
    svgRef,
  ]);

  return viewBox;
}
