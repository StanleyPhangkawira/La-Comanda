import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ObstacleRect, resolveWalkableFloorPoint } from '../../../engine/tableProgression';
import {
  SERVER_SPEED_PX_PER_SEC,
  computeServerWaypoints,
  createInitialServer,
} from '../../../engine/floorSimHelpers';
import { ServerDirection, ServerWaypoint } from '../../../types/game';
import { getFloorRoomLayoutCoords } from '../../floor/floorCoords';
import { FloorSharedSvgDefs } from '../../floor/FloorSharedSvgDefs';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import {
  clamp,
  DioramaRoomSize,
  getDioramaRoomOuterBounds,
  projectFloor,
  unprojectFloor,
} from '../dioramaPerspective';
import {
  DioramaExteriorAndBackWallSVG,
  DioramaForegroundBorderSVG,
} from '../DioramaBackWallAndBorderSVG';
import {
  DioramaPerspectiveSceneSVG,
  DioramaServerActorState,
  getDioramaStationCoords,
} from '../DioramaPerspectiveSceneSVG';
import {
  CameraMode,
  FrameGuideMode,
  buildInspectDemoSceneData,
  computeInspectCameraFrame,
  getInspectPatrolWaypoints,
} from './dioramaViewerFixtures';

interface DioramaInspectStageProps {
  currentTheme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  stageInWorld: number;
  worldNumber: number;
  isExperimental: boolean;
  levelNumber: number;
  cameraMode: CameraMode;
  autoPatrol: boolean;
  exteriorBorder: boolean;
  blackoutBg: boolean;
  customBgUrl: string | null;
  tablePerspective: boolean;
  showDemoGuests: boolean;
  showAllStations: boolean;
  stylistDecorated: boolean;
  animateMotion: boolean;
  frameGuide: FrameGuideMode;
  isMobileViewportRef: React.MutableRefObject<boolean>;
  recenterSignal: number;
  onHasPanOrZoomChange: (hasPanOrZoom: boolean) => void;
}

export const DioramaInspectStage: React.FC<DioramaInspectStageProps> = ({
  currentTheme,
  roomSize,
  stageInWorld,
  worldNumber,
  isExperimental,
  levelNumber,
  cameraMode,
  autoPatrol,
  exteriorBorder,
  blackoutBg,
  customBgUrl,
  tablePerspective,
  showDemoGuests,
  showAllStations,
  stylistDecorated,
  animateMotion,
  frameGuide,
  isMobileViewportRef,
  recenterSignal,
  onHasPanOrZoomChange,
}) => {
  const worldTheme = currentTheme.worldTheme;
  const isCarpetUpgraded = stageInWorld >= 3;
  const isFurnitureUpgraded = stageInWorld >= 4;
  const isDecorUpgraded = stageInWorld >= 5;
  const isFloorUpgraded = stageInWorld >= 7;

  const inspectStageRef = useRef<HTMLDivElement | null>(null);
  const inspectSvgRef = useRef<SVGSVGElement | null>(null);
  const [inspectStageSize, setInspectStageSize] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  });
  const inspectStageSizeRef = useRef(inspectStageSize);
  inspectStageSizeRef.current = inspectStageSize;

  useEffect(() => {
    const el = inspectStageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setInspectStageSize({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [zoomTarget, setZoomTarget] = useState<number>(1);
  const zoomTargetRef = useRef(zoomTarget);
  zoomTargetRef.current = zoomTarget;
  const zoomSmoothRef = useRef(1);
  const zoomVelRef = useRef(0);

  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const panOffsetRef = useRef(panOffset);
  panOffsetRef.current = panOffset;

  const inspectCamCenterRef = useRef<{ x: number; y: number }>({
    x: 720,
    y: 395,
  });
  const inspectCamVelRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastInspectViewBoxRef = useRef<string>('');
  const frameGuideRef = useRef(frameGuide);
  frameGuideRef.current = frameGuide;

  // Reset pan when cameraMode switches or external recenter button is pressed
  useEffect(() => {
    setPanOffset({ x: 0, y: 0 });
  }, [cameraMode]);

  useEffect(() => {
    if (recenterSignal > 0) {
      setPanOffset({ x: 0, y: 0 });
      setZoomTarget(1);
    }
  }, [recenterSignal]);

  useEffect(() => {
    const hasOffset =
      Math.abs(panOffset.x) > 4 ||
      Math.abs(panOffset.y) > 4 ||
      Math.abs(zoomTarget - 1) > 0.03;
    onHasPanOrZoomChange(hasOffset);
  }, [panOffset, zoomTarget, onHasPanOrZoomChange]);

  useEffect(() => {
    return () => onHasPanOrZoomChange(false);
  }, [onHasPanOrZoomChange]);

  const [inspectServer, setInspectServer] = useState<DioramaServerActorState>(() => {
    const init = createInitialServer(roomSize);
    return {
      x: init.x,
      y: init.y,
      direction: init.direction,
      isMoving: false,
      targetX: null,
      targetY: null,
      waypoints: [],
    };
  });
  const inspectServerRef = useRef(inspectServer);
  inspectServerRef.current = inspectServer;
  const inspectWaypointsRef = useRef<ServerWaypoint[]>([]);
  const inspectArrivalFacingRef = useRef<ServerDirection | null>(null);
  const patrolIdxRef = useRef(0);
  const pauseTimerRef = useRef(0.9);
  const isUserCommandRef = useRef(false);

  // Reset inspect server to Shift-mode spawn whenever room size changes
  useEffect(() => {
    const init = createInitialServer(roomSize);
    inspectWaypointsRef.current = [];
    inspectArrivalFacingRef.current = null;
    isUserCommandRef.current = false;
    pauseTimerRef.current = 0.7;
    const next: DioramaServerActorState = {
      x: init.x,
      y: init.y,
      direction: init.direction,
      isMoving: false,
      targetX: null,
      targetY: null,
      waypoints: [],
    };
    inspectServerRef.current = next;
    setInspectServer(next);
  }, [roomSize]);

  const inspectDragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  } | null>(null);

  const stationCoords = useMemo(() => getDioramaStationCoords(roomSize), [roomSize]);

  const inspectData = useMemo(
    () =>
      buildInspectDemoSceneData(
        roomSize,
        stageInWorld,
        worldNumber,
        isExperimental,
        levelNumber,
        showDemoGuests,
        stylistDecorated
      ),
    [
      roomSize,
      stageInWorld,
      worldNumber,
      isExperimental,
      levelNumber,
      showDemoGuests,
      stylistDecorated,
    ]
  );

  const inspectSlotsRef = useRef(inspectData.slots);
  inspectSlotsRef.current = inspectData.slots;

  const patrolWaypoints = useMemo(() => getInspectPatrolWaypoints(roomSize), [roomSize]);

  const startInspectWalk = useCallback(
    (destX: number, destY: number, arrivalFacing?: ServerDirection) => {
      const cur = inspectServerRef.current;
      const roomCoords = getFloorRoomLayoutCoords(roomSize, isMobileViewportRef.current);
      const extraObstacles: ObstacleRect[] = showAllStations ? [roomCoords.takeoutObstacle] : [];
      const target = resolveWalkableFloorPoint(
        destX,
        destY,
        inspectSlotsRef.current,
        extraObstacles,
        roomSize
      );
      if (!target) return;
      const pts = computeServerWaypoints(
        cur.x,
        cur.y,
        target.x,
        target.y,
        inspectSlotsRef.current,
        extraObstacles,
        roomSize
      );
      inspectWaypointsRef.current = pts;
      inspectArrivalFacingRef.current = arrivalFacing ?? null;
      const updated: DioramaServerActorState = {
        ...cur,
        direction: pts.length === 0 && arrivalFacing ? arrivalFacing : cur.direction,
        isMoving: pts.length > 0,
        targetX: pts.length > 0 ? target.x : null,
        targetY: pts.length > 0 ? target.y : null,
        waypoints: pts,
      };
      inspectServerRef.current = updated;
      setInspectServer(updated);
    },
    [roomSize, showAllStations, isMobileViewportRef]
  );

  // Inspect-only RAF loop matching Shift mode server walking speed & orthogonal Manhattan stepping
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const cur = inspectServerRef.current;
      let nextServer = cur;
      const activeWaypoints = inspectWaypointsRef.current;

      if (activeWaypoints.length > 0) {
        let remainingStep = SERVER_SPEED_PX_PER_SEC * dt;
        let sx = cur.x;
        let sy = cur.y;
        let dir: ServerDirection = cur.direction;
        const wps = [...activeWaypoints];

        while (remainingStep > 0 && wps.length > 0) {
          const wp = wps[0];
          const dx = wp.x - sx;
          const dy = wp.y - sy;
          const segDist = Math.abs(dx) + Math.abs(dy);

          if (Math.abs(dx) >= Math.abs(dy)) {
            if (Math.abs(dx) > 0.5) dir = dx < 0 ? 'left' : 'right';
          } else if (Math.abs(dy) > 0.5) {
            dir = dy < 0 ? 'up' : 'down';
          }

          if (segDist <= remainingStep) {
            sx = wp.x;
            sy = wp.y;
            wps.shift();
            remainingStep -= segDist;
          } else {
            if (Math.abs(dx) >= Math.abs(dy)) {
              sx += Math.sign(dx) * remainingStep;
            } else {
              sy += Math.sign(dy) * remainingStep;
            }
            remainingStep = 0;
          }
        }

        inspectWaypointsRef.current = wps;
        if (wps.length === 0) {
          const finalDir = inspectArrivalFacingRef.current ?? dir;
          inspectArrivalFacingRef.current = null;
          nextServer = {
            ...cur,
            x: sx,
            y: sy,
            direction: finalDir,
            isMoving: false,
            targetX: null,
            targetY: null,
            waypoints: [],
          };
          isUserCommandRef.current = false;
          pauseTimerRef.current = 1.1;
        } else {
          nextServer = {
            ...cur,
            x: sx,
            y: sy,
            direction: dir,
            isMoving: true,
            waypoints: wps,
          };
        }
        inspectServerRef.current = nextServer;
        setInspectServer(nextServer);
      } else if (autoPatrol && !isUserCommandRef.current) {
        pauseTimerRef.current -= dt;
        if (pauseTimerRef.current <= 0) {
          patrolIdxRef.current = (patrolIdxRef.current + 1) % patrolWaypoints.length;
          const wp = patrolWaypoints[patrolIdxRef.current];
          startInspectWalk(wp.x, wp.y);
          pauseTimerRef.current = 0.8;
        }
      }

      // Smooth zoom spring (updates SVG viewBox imperatively — 0 React re-renders)
      const zCur = zoomSmoothRef.current;
      const zTarget = zoomTargetRef.current;
      const zOmega = 12;
      const zForce = (zTarget - zCur) * zOmega * zOmega - 2 * zOmega * zoomVelRef.current;
      zoomVelRef.current += zForce * dt;
      const zNext = clamp(zCur + zoomVelRef.current * dt, 0.55, 2.4);
      let camDirty = false;
      if (Math.abs(zNext - zCur) > 0.0005) {
        zoomSmoothRef.current = zNext;
        camDirty = true;
      }

      const frame = computeInspectCameraFrame(
        inspectStageSizeRef.current,
        cameraMode,
        roomSize,
        frameGuideRef.current
      );
      let targetCamX = frame.baseCenterX + panOffsetRef.current.x;
      let targetCamY = frame.baseCenterY + panOffsetRef.current.y;
      if (cameraMode === 'FOLLOW') {
        const sp = projectFloor(nextServer.x, nextServer.y, roomSize);
        const maxPanX = roomSize === 'EXPANDED' ? 36 : 25;
        const maxPanY = roomSize === 'EXPANDED' ? 22 : 16.5;
        targetCamX =
          frame.baseCenterX +
          clamp((sp.x - frame.baseCenterX) * 0.1, -maxPanX, maxPanX) +
          panOffsetRef.current.x;
        targetCamY =
          frame.baseCenterY +
          clamp((sp.y - frame.baseCenterY) * 0.1, -maxPanY, maxPanY) +
          panOffsetRef.current.y;
        if (Math.abs(panOffsetRef.current.x) < 1 && Math.abs(panOffsetRef.current.y) < 1) {
          const outer = getDioramaRoomOuterBounds(roomSize, true);
          const z = Math.max(0.5, zoomSmoothRef.current);
          const halfW = (frame.vbW / z) * 0.5;
          const halfH = (frame.vbH / z) * 0.5;
          const minCamX = Math.min(outer.centerX, outer.minX + halfW);
          const maxCamX = Math.max(outer.centerX, outer.maxX - halfW);
          const minCamY = Math.min(outer.centerY, outer.minY + halfH);
          const maxCamY = Math.max(outer.centerY, outer.maxY - halfH);
          targetCamX = clamp(targetCamX, minCamX, maxCamX);
          targetCamY = clamp(targetCamY, minCamY, maxCamY);
        }
      }

      const cCur = inspectCamCenterRef.current;
      const cVel = inspectCamVelRef.current;
      const cOmega = 7.2;
      cVel.x += ((targetCamX - cCur.x) * cOmega * cOmega - 2 * cOmega * cVel.x) * dt;
      cVel.y += ((targetCamY - cCur.y) * cOmega * cOmega - 2 * cOmega * cVel.y) * dt;
      const cNextX = cCur.x + cVel.x * dt;
      const cNextY = cCur.y + cVel.y * dt;
      if (Math.abs(cNextX - cCur.x) > 0.1 || Math.abs(cNextY - cCur.y) > 0.1) {
        inspectCamCenterRef.current = { x: cNextX, y: cNextY };
        camDirty = true;
      }

      if (camDirty) {
        const z = Math.max(0.5, zoomSmoothRef.current);
        const vbW = frame.vbW / z;
        const vbH = frame.vbH / z;
        const vx = inspectCamCenterRef.current.x - vbW * 0.5;
        const vy = inspectCamCenterRef.current.y - vbH * 0.5;
        const nextVb = `${vx.toFixed(1)} ${vy.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;
        if (nextVb !== lastInspectViewBoxRef.current) {
          lastInspectViewBoxRef.current = nextVb;
          inspectSvgRef.current?.setAttribute('viewBox', nextVb);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoPatrol, cameraMode, patrolWaypoints, roomSize, startInspectWalk]);

  const computeInspectViewBox = useCallback(() => {
    const frame = computeInspectCameraFrame(
      inspectStageSize,
      cameraMode,
      roomSize,
      frameGuide
    );
    const z = Math.max(0.5, zoomSmoothRef.current);
    const vbW = frame.vbW / z;
    const vbH = frame.vbH / z;
    const vx = inspectCamCenterRef.current.x - vbW * 0.5;
    const vy = inspectCamCenterRef.current.y - vbH * 0.5;
    return `${vx.toFixed(1)} ${vy.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;
  }, [inspectStageSize, cameraMode, roomSize, frameGuide]);

  const inspectViewBox = computeInspectViewBox();
  lastInspectViewBoxRef.current = inspectViewBox;

  useLayoutEffect(() => {
    const vb = computeInspectViewBox();
    lastInspectViewBoxRef.current = vb;
    inspectSvgRef.current?.setAttribute('viewBox', vb);
  }, [computeInspectViewBox]);

  const handleInspectSelectWalkTarget = useCallback(
    (cx: number, cy: number, arrivalFacing?: ServerDirection) => {
      isUserCommandRef.current = true;
      startInspectWalk(cx, cy, arrivalFacing);
    },
    [startInspectWalk]
  );

  const handleInspectPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    inspectDragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: panOffsetRef.current.x,
      origPanY: panOffsetRef.current.y,
      moved: false,
    };
  };

  const handleInspectPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = inspectDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
    }
    if (!drag.moved) return;
    const frame = computeInspectCameraFrame(
      inspectStageSizeRef.current,
      cameraMode,
      roomSize,
      frameGuideRef.current
    );
    const vbW = frame.vbW / Math.max(0.5, zoomSmoothRef.current);
    const unitsPerPx = vbW / Math.max(1, inspectStageSizeRef.current.width);
    const maxPan = roomSize === 'EXPANDED' ? 760 : 580;
    setPanOffset({
      x: clamp(drag.origPanX - dx * unitsPerPx, -maxPan, maxPan),
      y: clamp(drag.origPanY - dy * unitsPerPx, -maxPan * 0.75, maxPan * 0.75),
    });
  };

  const handleInspectPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const drag = inspectDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    inspectDragRef.current = null;
    if (!drag.moved) {
      const targetEl = e.target as Element | null;
      if (targetEl?.closest?.('[data-diorama-interactive="true"]')) return;
      const svg = inspectSvgRef.current;
      if (!svg) return;
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const svgPt = pt.matrixTransform(ctm.inverse());
      const canon = unprojectFloor(svgPt.x, svgPt.y, roomSize);
      isUserCommandRef.current = true;
      startInspectWalk(canon.x, canon.y);
    }
  };

  const handleInspectWheel = (e: React.WheelEvent<HTMLElement>) => {
    const factor = e.deltaY < 0 ? 1.09 : 1 / 1.09;
    setZoomTarget((z) => clamp(z * factor, 0.65, 2.25));
  };

  return (
    <main
      ref={inspectStageRef}
      onPointerDown={handleInspectPointerDown}
      onPointerMove={handleInspectPointerMove}
      onPointerUp={handleInspectPointerUp}
      onPointerCancel={handleInspectPointerUp}
      onWheel={handleInspectWheel}
      className="fixed inset-0 w-full h-[100dvh] overflow-hidden touch-none cursor-grab active:cursor-grabbing"
    >
      <svg
        ref={inspectSvgRef}
        viewBox={inspectViewBox}
        preserveAspectRatio="xMidYMid slice"
        className={`w-full h-full select-none ${animateMotion ? '' : 'diorama-motion-paused'}`}
        data-motion={animateMotion ? 'on' : 'off'}
      >
        <FloorSharedSvgDefs
          variant="DIORAMA"
          skyTop={worldTheme.skyTop}
          skyBottom={worldTheme.skyBottom}
          accentGlow={currentTheme.exterior.accentGlow}
        />

        <DioramaExteriorAndBackWallSVG
          theme={currentTheme}
          roomSize={roomSize}
          tallWall={true}
          exteriorBorder={exteriorBorder}
          animateMotion={animateMotion}
          isDecorUpgraded={isDecorUpgraded}
          blackoutBg={blackoutBg}
          customBgUrl={customBgUrl}
        />

        <DioramaPerspectiveSceneSVG
          theme={currentTheme}
          roomSize={roomSize}
          slots={inspectData.slots}
          waitingQueue={inspectData.waitingQueue}
          waitingSlotY={stationCoords.waitingSlotY}
          server={inspectServer}
          showDemoGuests={showDemoGuests}
          showAllStations={showAllStations}
          isFurnitureUpgraded={isFurnitureUpgraded}
          isDecorUpgraded={isDecorUpgraded}
          isFloorUpgraded={isFloorUpgraded}
          isCarpetUpgraded={isCarpetUpgraded}
          tallWall={true}
          blackoutBg={blackoutBg}
          customBgUrl={customBgUrl}
          tablePerspective={tablePerspective}
          playtestMode={false}
          onSelectWalkTarget={handleInspectSelectWalkTarget}
        />

        <DioramaForegroundBorderSVG
          theme={currentTheme}
          roomSize={roomSize}
          tallWall={true}
          exteriorBorder={exteriorBorder}
          animateMotion={animateMotion}
          blackoutBg={blackoutBg}
          customBgUrl={customBgUrl}
        />
      </svg>

      {frameGuide !== 'OFF' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div
            className={`border-2 border-dashed border-[#FDE047]/85 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] flex items-start justify-end p-2 ${
              frameGuide === 'MOBILE'
                ? 'aspect-[9/16] h-[88dvh]'
                : 'aspect-video w-[86vw] max-h-[82dvh]'
            }`}
          >
            <span className="px-2 py-0.5 rounded bg-[#1E1118] text-[#FDE047] font-mono text-[10px] font-bold">
              {frameGuide === 'MOBILE' ? 'MOBILE 9:16 GUIDE' : 'DESKTOP 16:9 GUIDE'}
            </span>
          </div>
        </div>
      )}
    </main>
  );
};
