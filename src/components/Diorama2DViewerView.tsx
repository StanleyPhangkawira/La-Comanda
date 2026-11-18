import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  Contrast,
  Expand,
  Frame,
  Maximize2,
  Monitor,
  Navigation,
  RotateCcw,
  Sliders,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import { WORLDS } from '../data/curriculum';
import { buildInitialTableSlots } from '../engine/tableProgression';
import {
  BistroColor,
  CustomerParty,
  SeatedCustomer,
  ServerDirection,
  ServerWaypoint,
  TableCapacity,
  TableSlot,
  TicketQuestion,
} from '../types/game';
import {
  Diorama2DThemeSpec,
  EXPERIMENTAL_2D_THEMES,
  getDioramaThemeForWorld,
} from './diorama2d/diorama2dThemes';
import {
  clamp,
  DioramaRoomSize,
  projectFloor,
  unprojectFloor,
} from './diorama2d/dioramaPerspective';
import {
  computeDioramaServerPath,
  resolveDioramaFloorPoint,
  resolveDioramaTableAnchor,
} from './diorama2d/dioramaPathfinding';
import {
  DioramaExteriorAndBackWallSVG,
  DioramaForegroundBorderSVG,
} from './diorama2d/DioramaBackWallAndBorderSVG';
import {
  DioramaPerspectiveSceneSVG,
  DioramaServerActorState,
  getDioramaStationCoords,
} from './diorama2d/DioramaPerspectiveSceneSVG';
import { soundFX } from '../utils/sound';

interface Diorama2DViewerViewProps {
  onBack: () => void;
}

type FrameGuideMode = 'OFF' | 'DESKTOP' | 'MOBILE';
type CameraMode = 'FOLLOW' | 'OVERVIEW';

const ALL_DIORAMA_THEMES: Diorama2DThemeSpec[] = [
  ...WORLDS.map((w) => getDioramaThemeForWorld(w.worldNumber, w.title)),
  ...EXPERIMENTAL_2D_THEMES,
];

const UPGRADE_STAGES = [
  { id: 1, label: 'x1 Base', desc: 'Starting world furniture & floor' },
  { id: 3, label: 'x3 Rugs', desc: 'Waiting carpet upgraded' },
  { id: 4, label: 'x4 Chairs', desc: 'World tables & unique chair silhouettes' },
  { id: 5, label: 'x5 Walls', desc: 'Framed windows & botanical plants' },
  { id: 6, label: 'x6 Seats', desc: 'Pre-colored seating booths' },
  { id: 7, label: 'x7 Floor', desc: 'Custom flooring & centerpiece rug' },
  { id: 10, label: 'x10 Full', desc: 'Full world + all counter stations' },
] as const;

function makeDemoQuestion(id: string): TicketQuestion {
  return {
    id,
    stepId: 1,
    stepTitle: 'Diorama Preview',
    inputMode: 'FOUR_CHOICE',
    tableLabel: 'Table',
    dishName: 'Paella',
    englishPrompt: 'Two coffees with milk',
    spanishPrompt: 'Dos cafés con leche',
    choices: ['Dos cafés con leche'],
    correctAnswer: 'Dos cafés con leche',
    explanation: 'Preview ticket',
  };
}

function makeDemoSeatedCustomers(
  partyId: string,
  count: number,
  colorId: BistroColor,
  seedOffset: number
): SeatedCustomer[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `${partyId}-c-${idx}`,
    name: `Guest ${idx + 1}`,
    avatarVariant: (seedOffset + idx) % 5,
    archetype: idx === 0 && seedOffset % 4 === 1 ? 'COUPLE' : 'REGULAR',
    colorId,
  }));
}

function computeDefaultCameraFrame(
  stageSize: { width: number; height: number },
  cameraMode: CameraMode,
  roomSize: DioramaRoomSize,
  frameGuide: FrameGuideMode
) {
  const aspect = stageSize.width / Math.max(1, stageSize.height);
  const isPortrait = aspect < 0.92 || frameGuide === 'MOBILE';
  let vbH: number;
  if (cameraMode === 'FOLLOW') {
    vbH = isPortrait ? 880 : 980;
  } else {
    const fullW = roomSize === 'EXPANDED' ? 1960 : 1720;
    const fullH = roomSize === 'EXPANDED' ? 1140 : 1060;
    vbH = Math.max(fullH, fullW / Math.max(0.45, aspect));
  }
  const vbW = vbH * aspect;
  return {
    vbW,
    vbH,
    baseCenterX: 720,
    baseCenterY: roomSize === 'EXPANDED' ? 402 : 395,
  };
}

export const Diorama2DViewerView: React.FC<Diorama2DViewerViewProps> = ({
  onBack,
}) => {
  const [themeIdx, setThemeIdx] = useState<number>(WORLDS.length + 1); // Start on Streetside preview
  const [stageInWorld, setStageInWorld] = useState<number>(7);
  const [roomSize, setRoomSize] = useState<DioramaRoomSize>('STANDARD');
  const [cameraMode, setCameraMode] = useState<CameraMode>('FOLLOW');
  const [autoPatrol, setAutoPatrol] = useState<boolean>(true);
  const [tallWall, setTallWall] = useState<boolean>(true);
  const [exteriorBorder, setExteriorBorder] = useState<boolean>(true);
  const [blackoutBg, setBlackoutBg] = useState<boolean>(false);
  const [showDemoGuests, setShowDemoGuests] = useState<boolean>(true);
  const [showAllStations, setShowAllStations] = useState<boolean>(true);
  const [stylistDecorated, setStylistDecorated] = useState<boolean>(false);
  const [animateMotion, setAnimateMotion] = useState<boolean>(true);
  const [frameGuide, setFrameGuide] = useState<FrameGuideMode>('OFF');
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);

  // Stage pixel size measurement so camera viewBox maps 1:1 to real viewport without shrinking
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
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

  // Camera target zoom & manual drag-pan offset + spring-eased live state
  const [zoomTarget, setZoomTarget] = useState<number>(1);
  const zoomTargetRef = useRef(zoomTarget);
  zoomTargetRef.current = zoomTarget;

  const [zoomSmooth, setZoomSmooth] = useState<number>(1);
  const zoomSmoothRef = useRef(1);
  const zoomVelRef = useRef(0);

  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const panOffsetRef = useRef(panOffset);
  panOffsetRef.current = panOffset;

  // Live animated server state (canonical floor coords + orthogonal waypoints)
  const [server, setServer] = useState<DioramaServerActorState>({
    x: 615,
    y: 575,
    direction: 'down',
    isMoving: false,
    targetX: null,
    targetY: null,
    waypoints: [],
  });
  const serverRef = useRef(server);
  serverRef.current = server;
  const waypointsRef = useRef<ServerWaypoint[]>([]);
  const legDistStartRef = useRef<number>(0);

  // Critically damped spring state for camera center
  const [camCenter, setCamCenter] = useState<{ x: number; y: number }>({
    x: 720,
    y: 395,
  });
  const camCenterRef = useRef(camCenter);
  camCenterRef.current = camCenter;
  const camVelRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const frameGuideRef = useRef(frameGuide);
  frameGuideRef.current = frameGuide;

  const currentTheme: Diorama2DThemeSpec =
    ALL_DIORAMA_THEMES[themeIdx] || ALL_DIORAMA_THEMES[0];
  const worldTheme = currentTheme.worldTheme;
  const isExperimental = currentTheme.kind === 'EXPERIMENTAL';
  const worldNumber = currentTheme.kind === 'WORLD' ? (currentTheme.worldNumber ?? 1) : 0;
  const levelNumber =
    currentTheme.kind === 'WORLD'
      ? (worldNumber - 1) * 10 + stageInWorld
      : 60 + stageInWorld;

  const isCarpetUpgraded = stageInWorld >= 3;
  const isFurnitureUpgraded = stageInWorld >= 4;
  const isDecorUpgraded = stageInWorld >= 5;
  const isFloorUpgraded = stageInWorld >= 7;

  const stationCoords = useMemo(() => getDioramaStationCoords(roomSize), [roomSize]);

  // Build Standard (progression-accurate 4/6 tables) or Expanded Late-Game (6/9 tables) floor slots
  const { slots, waitingQueue } = useMemo(() => {
    const capacities: TableCapacity[] =
      roomSize === 'EXPANDED'
        ? stageInWorld >= 7
          ? [2, 4, 2, 4, 6, 4, 4, 6, 6]
          : stageInWorld >= 4
          ? [2, 4, 2, 4, 4, 4, 2, 4, 4]
          : [2, 2, 4, 4, 4, 4]
        : stageInWorld >= 7 || worldNumber >= 6 || isExperimental
        ? [2, 4, 2, 6, 4, 6]
        : stageInWorld >= 4
        ? [2, 4, 2, 4, 2, 4]
        : [2, 2, 4, 4];

    const baseStandardSlots = buildInitialTableSlots(capacities.slice(0, 6), {
      levelNumber,
    });

    const expandedPositions = [
      { x: 255, y: 158 },
      { x: 640, y: 158 },
      { x: 1025, y: 158 },
      { x: 255, y: 405 },
      { x: 640, y: 405 },
      { x: 1025, y: 405 },
      { x: 255, y: 642 },
      { x: 640, y: 642 },
      { x: 1025, y: 642 },
    ];

    const finalBaseSlots: TableSlot[] =
      roomSize === 'EXPANDED'
        ? capacities.map((cap, idx) => {
            if (idx < 8) {
              const built = buildInitialTableSlots(capacities.slice(0, 8), { levelNumber })[idx];
              return {
                ...built,
                capacity: cap,
                x: expandedPositions[idx].x,
                y: expandedPositions[idx].y,
              };
            }
            return {
              slotIndex: 8,
              tableNumber: 9,
              capacity: cap,
              seatColors: ['CORAL', 'TEAL', 'GOLD', 'PLUM', 'GREEN', 'CORAL'],
              seatStreaks: [1, 1, 1, 1, 1, 1],
              isDecorated: false,
              decorSetupTimerSec: 0,
              x: expandedPositions[8].x,
              y: expandedPositions[8].y,
              state: 'EMPTY',
              party: null,
            };
          })
        : baseStandardSlots;

    const demoParties: Array<{ colorId: BistroColor; size: number; eating: boolean }> = [
      { colorId: 'CORAL', size: 2, eating: false },
      { colorId: 'TEAL', size: 4, eating: true },
      { colorId: 'GOLD', size: 2, eating: false },
      { colorId: 'GREEN', size: 4, eating: true },
      { colorId: 'PLUM', size: 4, eating: false },
      { colorId: 'TEAL', size: 6, eating: true },
      { colorId: 'CORAL', size: 4, eating: true },
      { colorId: 'GOLD', size: 6, eating: false },
      { colorId: 'GREEN', size: 6, eating: true },
    ];

    const populatedSlots: TableSlot[] = finalBaseSlots.map((slot, idx) => {
      const cap = slot.capacity;
      if (!showDemoGuests) {
        return { ...slot, isDecorated: stylistDecorated };
      }
      const demo = demoParties[idx % demoParties.length];
      const count = Math.min(cap, demo.size);
      const partyId = `diorama-party-${idx}`;
      const customers = makeDemoSeatedCustomers(partyId, count, demo.colorId, idx * 2);
      const seatedSlots: Array<SeatedCustomer | null> = Array.from(
        { length: cap },
        (_, sIdx) => (sIdx < customers.length ? customers[sIdx] : null)
      );

      const party: CustomerParty = {
        id: partyId,
        partyNumber: idx + 1,
        size: count,
        archetype: 'REGULAR',
        colorId: demo.colorId,
        weightTier: 1,
        question: makeDemoQuestion(`d-q-${idx}`),
        orderStatus: demo.eating ? 'SERVED' : 'WAITING_ORDER',
        photoPending: false,
        photoCompleted: false,
        photoCooldownSec: 0,
        hadWrongAnswer: false,
        wantsDessert: idx === 1 || idx === 7,
        dessertServed: false,
        wantsTapas: idx === 3 || idx === 8,
        tapasServed: false,
        phase: demo.eating ? 'EATING' : 'READY_TO_ORDER',
        phaseTimerSec: demo.eating ? 4.2 : 0,
        phaseTotalSec: 7,
        hearts: 4,
        maxHearts: 4,
        secondsUntilHeartLoss: 99,
        customers,
        seatedSlots,
      };
      return {
        ...slot,
        state: 'OCCUPIED',
        party,
        isDecorated: stylistDecorated,
      };
    });

    const demoQueue: CustomerParty[] = showDemoGuests
      ? [
          {
            id: 'diorama-q-1',
            partyNumber: 91,
            size: 2,
            archetype: 'REGULAR',
            colorId: 'GOLD',
            weightTier: 1,
            question: makeDemoQuestion('d-q-wait-1'),
            orderStatus: 'WAITING_ORDER',
            photoPending: false,
            photoCompleted: false,
            photoCooldownSec: 0,
            hadWrongAnswer: false,
            phase: 'WAITING_IN_LINE',
            phaseTimerSec: 0,
            hearts: 4,
            maxHearts: 4,
            secondsUntilHeartLoss: 99,
            customers: makeDemoSeatedCustomers('diorama-q-1', 2, 'GOLD', 1),
          },
          {
            id: 'diorama-q-2',
            partyNumber: 92,
            size: 4,
            archetype: 'REGULAR',
            colorId: 'GREEN',
            weightTier: 3,
            question: makeDemoQuestion('d-q-wait-2'),
            orderStatus: 'WAITING_ORDER',
            photoPending: false,
            photoCompleted: false,
            photoCooldownSec: 0,
            hadWrongAnswer: false,
            phase: 'WAITING_IN_LINE',
            phaseTimerSec: 0,
            hearts: 3,
            maxHearts: 4,
            secondsUntilHeartLoss: 99,
            customers: makeDemoSeatedCustomers('diorama-q-2', 4, 'GREEN', 3),
          },
        ]
      : [];

    return { slots: populatedSlots, waitingQueue: demoQueue };
  }, [
    roomSize,
    showDemoGuests,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    stylistDecorated,
  ]);

  const slotsRef = useRef<TableSlot[]>(slots);
  slotsRef.current = slots;

  // Unobstructed aisle patrol waypoints inside STANDARD / EXPANDED floor bounds
  const patrolWaypoints = useMemo(() => {
    if (roomSize === 'EXPANDED') {
      return [
        { x: 445, y: 280 },
        { x: 835, y: 280 },
        { x: 1220, y: 390 },
        { x: 835, y: 525 },
        { x: 445, y: 525 },
        { x: 112, y: 350 },
      ];
    }
    return [
      { x: 520, y: 315 },
      { x: 820, y: 315 },
      { x: 1112, y: 390 },
      { x: 820, y: 585 },
      { x: 520, y: 585 },
      { x: 242, y: 376 },
    ];
  }, [roomSize]);

  const patrolIdxRef = useRef(0);
  const pauseTimerRef = useRef(0.9);
  const isUserCommandRef = useRef(false);

  // Drag-pan pointer ref (needs to be declared before RAF loop reads dragRef.current)
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  } | null>(null);

  const startOrthogonalWalk = useCallback(
    (destX: number, destY: number, exactPoint = false) => {
      const cur = serverRef.current;
      const target = exactPoint
        ? { x: destX, y: destY }
        : resolveDioramaFloorPoint(destX, destY, slotsRef.current, roomSize);
      if (!target) return;

      const pts = computeDioramaServerPath(
        cur.x,
        cur.y,
        target.x,
        target.y,
        slotsRef.current,
        roomSize
      );
      waypointsRef.current = pts;
      legDistStartRef.current =
        pts.length > 0 ? Math.hypot(pts[0].x - cur.x, pts[0].y - cur.y) : 0;

      const updated: DioramaServerActorState = {
        ...cur,
        isMoving: pts.length > 0,
        targetX: pts.length > 0 ? target.x : null,
        targetY: pts.length > 0 ? target.y : null,
        waypoints: pts,
      };
      serverRef.current = updated;
      setServer(updated);
    },
    [roomSize]
  );

  // Reset server cleanly into unobstructed central aisle when switching room size
  useEffect(() => {
    patrolIdxRef.current = 0;
    pauseTimerRef.current = 0.6;
    isUserCommandRef.current = false;
    waypointsRef.current = [];
    legDistStartRef.current = 0;
    const initY = roomSize === 'EXPANDED' ? 525 : 585;
    const initX = roomSize === 'EXPANDED' ? 445 : 615;
    const resetSrv: DioramaServerActorState = {
      x: initX,
      y: initY,
      direction: 'down',
      isMoving: false,
      targetX: null,
      targetY: null,
      waypoints: [],
    };
    serverRef.current = resetSrv;
    setServer(resetSrv);
    setPanOffset({ x: 0, y: 0 });
  }, [roomSize]);

  // Smooth RAF loop driving orthogonal pathfinding server + critically-damped spring camera (non-linear easing)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const cur = serverRef.current;
      let nextServer = cur;
      let activeWaypoints = waypointsRef.current;

      if (activeWaypoints.length > 0) {
        const nextWp = activeWaypoints[0];
        const dx = nextWp.x - cur.x;
        const dy = nextWp.y - cur.y;
        const dist = Math.hypot(dx, dy);

        // Smooth ease-in / ease-out speed curve along orthogonal legs (no abrupt robotic start/stop)
        const baseSpeed = roomSize === 'EXPANDED' ? 255 : 225;
        const totalLeg = Math.max(18, legDistStartRef.current || dist);
        const legProg = clamp(1 - dist / totalLeg, 0, 1);
        const isFinalLeg = activeWaypoints.length === 1;
        const startRamp = clamp(legProg / 0.16, 0.55, 1);
        const endRamp = isFinalLeg ? clamp(dist / 34, 0.48, 1) : 1;
        const step = baseSpeed * Math.min(startRamp, endRamp) * dt;

        let dir: ServerDirection = cur.direction;
        if (Math.abs(dx) >= Math.abs(dy)) {
          if (Math.abs(dx) > 0.25) dir = dx >= 0 ? 'right' : 'left';
        } else if (Math.abs(dy) > 0.25) {
          dir = dy >= 0 ? 'down' : 'up';
        }

        if (dist <= step + 1.5) {
          const remaining = activeWaypoints.slice(1);
          waypointsRef.current = remaining;
          activeWaypoints = remaining;
          if (remaining.length === 0) {
            nextServer = {
              x: nextWp.x,
              y: nextWp.y,
              direction: dir,
              isMoving: false,
              targetX: null,
              targetY: null,
              waypoints: [],
            };
            isUserCommandRef.current = false;
            pauseTimerRef.current = 1.25;
          } else {
            legDistStartRef.current = Math.hypot(
              remaining[0].x - nextWp.x,
              remaining[0].y - nextWp.y
            );
            nextServer = {
              ...cur,
              x: nextWp.x,
              y: nextWp.y,
              direction: dir,
              isMoving: true,
              waypoints: remaining,
            };
          }
        } else {
          const nx = cur.x + (dx / dist) * step;
          const ny = cur.y + (dy / dist) * step;
          nextServer = {
            ...cur,
            x: nx,
            y: ny,
            direction: dir,
            isMoving: true,
          };
        }
        serverRef.current = nextServer;
        setServer(nextServer);
      } else if (autoPatrol && !isUserCommandRef.current) {
        pauseTimerRef.current -= dt;
        if (pauseTimerRef.current <= 0) {
          patrolIdxRef.current = (patrolIdxRef.current + 1) % patrolWaypoints.length;
          const wp = patrolWaypoints[patrolIdxRef.current];
          const resolvedWp =
            resolveDioramaFloorPoint(wp.x, wp.y, slotsRef.current, roomSize) ?? wp;
          const pts = computeDioramaServerPath(
            cur.x,
            cur.y,
            resolvedWp.x,
            resolvedWp.y,
            slotsRef.current,
            roomSize
          );
          if (pts.length > 0) {
            waypointsRef.current = pts;
            legDistStartRef.current = Math.hypot(pts[0].x - cur.x, pts[0].y - cur.y);
            nextServer = {
              ...cur,
              targetX: resolvedWp.x,
              targetY: resolvedWp.y,
              isMoving: true,
              waypoints: pts,
            };
            serverRef.current = nextServer;
            setServer(nextServer);
          } else {
            pauseTimerRef.current = 0.7;
          }
        }
      }

      // 1. Critically-damped 2nd-order spring for Zoom (smooth ease-in + ease-out)
      const zCur = zoomSmoothRef.current;
      const zTarget = zoomTargetRef.current;
      const zOmega = 8.5;
      const zForce = (zTarget - zCur) * zOmega * zOmega - zoomVelRef.current * 2 * zOmega;
      zoomVelRef.current += zForce * dt;
      const zNext = zCur + zoomVelRef.current * dt;
      if (Math.abs(zNext - zCur) > 0.0002 || Math.abs(zoomVelRef.current) > 0.0005) {
        zoomSmoothRef.current = zNext;
        setZoomSmooth(zNext);
      }

      // 2. Subtle Camera Follow (max ~15%) + Strict 20% Max Excursion Limit + Critically-Damped Spring
      const defFrame = computeDefaultCameraFrame(
        stageSizeRef.current,
        cameraMode,
        roomSize,
        frameGuideRef.current
      );
      const maxExcursionX = defFrame.vbW * 0.2;
      const maxExcursionY = defFrame.vbH * 0.2;

      const srvPt = projectFloor(nextServer.x, nextServer.y, roomSize);
      const followX =
        cameraMode === 'FOLLOW'
          ? clamp(
              (srvPt.x - defFrame.baseCenterX) * 0.16,
              -defFrame.vbW * 0.12,
              defFrame.vbW * 0.12
            )
          : 0;
      const followY =
        cameraMode === 'FOLLOW'
          ? clamp(
              (srvPt.y - defFrame.baseCenterY) * 0.14,
              -defFrame.vbH * 0.12,
              defFrame.vbH * 0.12
            )
          : 0;

      const desiredX = clamp(
        defFrame.baseCenterX + followX + panOffsetRef.current.x,
        defFrame.baseCenterX - maxExcursionX,
        defFrame.baseCenterX + maxExcursionX
      );
      const desiredY = clamp(
        defFrame.baseCenterY + followY + panOffsetRef.current.y,
        defFrame.baseCenterY - maxExcursionY,
        defFrame.baseCenterY + maxExcursionY
      );

      const curCam = camCenterRef.current;
      const isDragging = dragRef.current?.moved === true;
      const camOmega = isDragging ? 15.0 : 5.4;
      const ax =
        (desiredX - curCam.x) * camOmega * camOmega - camVelRef.current.x * 2 * camOmega;
      const ay =
        (desiredY - curCam.y) * camOmega * camOmega - camVelRef.current.y * 2 * camOmega;
      camVelRef.current.x += ax * dt;
      camVelRef.current.y += ay * dt;
      const nx = curCam.x + camVelRef.current.x * dt;
      const ny = curCam.y + camVelRef.current.y * dt;

      if (
        Math.abs(nx - curCam.x) > 0.03 ||
        Math.abs(ny - curCam.y) > 0.03 ||
        Math.abs(camVelRef.current.x) > 0.08 ||
        Math.abs(camVelRef.current.y) > 0.08
      ) {
        const updatedCam = { x: nx, y: ny };
        camCenterRef.current = updatedCam;
        setCamCenter(updatedCam);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoPatrol, cameraMode, patrolWaypoints, roomSize]);

  // Compute aspect-aware viewBox strictly bounded within 20% max excursion & full-bleed panorama
  const { viewBox, viewBoxRect, maxPanBounds } = useMemo(() => {
    const def = computeDefaultCameraFrame(stageSize, cameraMode, roomSize, frameGuide);
    const vbWidth = def.vbW / Math.max(0.5, zoomSmooth);
    const vbHeight = def.vbH / Math.max(0.5, zoomSmooth);

    const maxExcursionX = def.vbW * 0.2;
    const maxExcursionY = def.vbH * 0.2;

    // Double guard: 20% excursion clamp AND hard panorama overscan clamp
    const minWorldX = -1200;
    const maxWorldX = 2640;
    const minWorldY = -800;
    const maxWorldY = 1650;

    const minCx = Math.max(def.baseCenterX - maxExcursionX, minWorldX + vbWidth / 2);
    const maxCx = Math.min(def.baseCenterX + maxExcursionX, maxWorldX - vbWidth / 2);
    const minCy = Math.max(def.baseCenterY - maxExcursionY, minWorldY + vbHeight / 2);
    const maxCy = Math.min(def.baseCenterY + maxExcursionY, maxWorldY - vbHeight / 2);

    const cx = minCx <= maxCx ? clamp(camCenter.x, minCx, maxCx) : def.baseCenterX;
    const cy = minCy <= maxCy ? clamp(camCenter.y, minCy, maxCy) : def.baseCenterY;

    const x = cx - vbWidth / 2;
    const y = cy - vbHeight / 2;
    return {
      viewBox: `${x.toFixed(1)} ${y.toFixed(1)} ${vbWidth.toFixed(1)} ${vbHeight.toFixed(1)}`,
      viewBoxRect: { x, y, w: vbWidth, h: vbHeight },
      maxPanBounds: { x: maxExcursionX, y: maxExcursionY },
    };
  }, [stageSize, cameraMode, zoomSmooth, camCenter, roomSize, frameGuide]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: panOffset.x,
      origPanY: panOffset.y,
      moved: false,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dxPx = e.clientX - d.startClientX;
    const dyPx = e.clientY - d.startClientY;
    if (!d.moved && Math.hypot(dxPx, dyPx) > 6) {
      d.moved = true;
    }
    if (!d.moved) return;

    const scaleX = viewBoxRect.w / Math.max(1, stageSize.width);
    const scaleY = viewBoxRect.h / Math.max(1, stageSize.height);
    setPanOffset({
      x: clamp(d.origPanX - dxPx * scaleX, -maxPanBounds.x, maxPanBounds.x),
      y: clamp(d.origPanY - dyPx * scaleY, -maxPanBounds.y, maxPanBounds.y),
    });
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    // Short tap without drag -> orthogonal obstacle-avoiding tap-to-walk on dining floor
    if (!d.moved && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const svgX = viewBoxRect.x + ((e.clientX - rect.left) / rect.width) * viewBoxRect.w;
        const svgY = viewBoxRect.y + ((e.clientY - rect.top) / rect.height) * viewBoxRect.h;
        const floorPt = unprojectFloor(svgX, svgY, roomSize);
        const resolved = resolveDioramaFloorPoint(
          floorPt.x,
          floorPt.y,
          slotsRef.current,
          roomSize
        );
        if (resolved) {
          isUserCommandRef.current = true;
          startOrthogonalWalk(resolved.x, resolved.y, true);
        }
      }
    }
  };

  const handleStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    setZoomTarget((z) => clamp(Number((z * factor).toFixed(3)), 0.85, 1.8));
  };

  const handleWalkTo = useCallback(
    (canonX: number, canonY: number) => {
      isUserCommandRef.current = true;
      startOrthogonalWalk(canonX, canonY, false);
    },
    [startOrthogonalWalk]
  );

  const handleSelectTable = useCallback(
    (slot: TableSlot) => {
      isUserCommandRef.current = true;
      const cur = serverRef.current;
      const anchor = resolveDioramaTableAnchor(
        cur.x,
        cur.y,
        slot,
        slotsRef.current,
        roomSize
      );
      startOrthogonalWalk(anchor.x, anchor.y, true);
    },
    [roomSize, startOrthogonalWalk]
  );

  const recenterCamera = () => {
    setPanOffset({ x: 0, y: 0 });
    setZoomTarget(1);
  };

  const hasPanOrZoom =
    Math.abs(panOffset.x) > 4 ||
    Math.abs(panOffset.y) > 4 ||
    Math.abs(zoomTarget - 1) > 0.03;

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] overflow-hidden select-none"
      style={{ backgroundColor: blackoutBg ? '#000000' : currentTheme.exterior.backdropTop }}
    >
      {/* FULL-BLEED 100dvh INTERACTIVE 2D DIORAMA STAGE (NEVER RESIZED BY UI CHROME) */}
      <main
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={handleStagePointerUp}
        onWheel={handleStageWheel}
        className="fixed inset-0 w-full h-[100dvh] overflow-hidden touch-none cursor-grab active:cursor-grabbing"
      >
        <svg
          ref={svgRef}
          viewBox={viewBox}
          preserveAspectRatio="xMidYMid slice"
          className={`w-full h-full select-none ${animateMotion ? '' : 'diorama-motion-paused'}`}
          data-motion={animateMotion ? 'on' : 'off'}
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

            <linearGradient id="wallTopShadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3B1606" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#3B1606" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="wallLeftShadowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B1606" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#3B1606" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="windowSunbeamGrad" x1="0%" y1="0%" x2="38%" y2="100%">
              <stop offset="0%" stopColor={currentTheme.exterior.accentGlow} stopOpacity="0.28" />
              <stop offset="50%" stopColor={currentTheme.exterior.accentGlow} stopOpacity="0.1" />
              <stop offset="100%" stopColor={currentTheme.exterior.accentGlow} stopOpacity="0" />
            </linearGradient>

            <linearGradient id="diningAmbientLight" x1="20%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor={currentTheme.exterior.accentGlow} stopOpacity="0.1" />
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

          {/* 1. FULL-BLEED PANORAMA + CONDITIONAL INDOOR ROOM SHELL + UNIFIED PLINTH */}
          <DioramaExteriorAndBackWallSVG
            theme={currentTheme}
            roomSize={roomSize}
            tallWall={tallWall}
            exteriorBorder={exteriorBorder}
            animateMotion={animateMotion}
            isDecorUpgraded={isDecorUpgraded}
            blackoutBg={blackoutBg}
          />

          {/* 2. PROJECTED PER-WORLD FLOORS, CARPETS & 2.5D EXTRUDED SCENE */}
          <DioramaPerspectiveSceneSVG
            theme={currentTheme}
            roomSize={roomSize}
            slots={slots}
            waitingQueue={waitingQueue}
            waitingSlotY={stationCoords.waitingSlotY}
            server={server}
            showDemoGuests={showDemoGuests}
            showAllStations={showAllStations}
            isFurnitureUpgraded={isFurnitureUpgraded}
            isDecorUpgraded={isDecorUpgraded}
            isFloorUpgraded={isFloorUpgraded}
            isCarpetUpgraded={isCarpetUpgraded}
            tallWall={tallWall}
            blackoutBg={blackoutBg}
            onSelectWalkTarget={handleWalkTo}
            onSelectTable={handleSelectTable}
          />

          {/* 3. FOREGROUND EXTERIOR BORDER DETAILS */}
          <DioramaForegroundBorderSVG
            theme={currentTheme}
            roomSize={roomSize}
            tallWall={tallWall}
            exteriorBorder={exteriorBorder}
            animateMotion={animateMotion}
            blackoutBg={blackoutBg}
          />
        </svg>

        {/* Optional Safe-Frame Preview Overlay */}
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

      {/* FLOATING TRANSLUCENT TOP OVERLAY BAR (Zero Canvas Shrink) */}
      <header className="fixed top-2.5 left-2.5 right-2.5 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiBack();
              onBack();
            }}
            className="min-h-[44px] px-3 rounded-xl bg-[#1E1118]/88 backdrop-blur-md text-[#FDE68A] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#2F1B26] active:translate-y-[1px] flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Menu</span>
          </button>

          <div className="min-h-[44px] px-3 py-1 rounded-xl bg-[#1E1118]/88 backdrop-blur-md border border-[#5E3E4D] shadow-lg flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full border border-white/40 shrink-0"
              style={{ backgroundColor: worldTheme.floorBase }}
            />
            <div className="leading-tight">
              <div className="text-[10px] font-mono font-bold text-[#F7BA55] flex items-center gap-1.5">
                <span>
                  {isExperimental
                    ? `DIORAMA · EXP / Stage ${stageInWorld}`
                    : `DIORAMA · W${worldNumber} / Lv.${levelNumber}`}
                </span>
                <span className="hidden sm:inline text-[#D7C4AB]">
                  · {currentTheme.layoutMode === 'OPEN_AIR' ? 'OPEN-AIR' : 'INDOOR'} · {currentTheme.roomShape}
                </span>
              </div>
              <div className="text-xs font-display font-bold text-[#FFFDF7] truncate max-w-[150px] sm:max-w-[300px]">
                {currentTheme.name}
              </div>
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {hasPanOrZoom && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                recenterCamera();
              }}
              className="min-h-[44px] px-3 rounded-xl bg-[#0284C7]/90 backdrop-blur-md text-white border border-[#7DD3FC]/50 font-display font-bold text-xs shadow-lg hover:bg-[#0369A1] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Recenter</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setControlsCollapsed((v) => !v);
            }}
            aria-label="Toggle controls"
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#1E1118]/88 backdrop-blur-md text-[#FFFDF7] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#2F1B26] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sliders className="w-4 h-4 text-[#F7BA55]" />
            <span>{controlsCollapsed ? 'Controls' : 'Hide'}</span>
          </button>
        </div>
      </header>

      {/* FLOATING COLLAPSIBLE BOTTOM INSPECTOR DOCK (Zero Canvas Shrink, Feature Parity with 2D World Viewer) */}
      {!controlsCollapsed && (
        <footer className="fixed bottom-2.5 left-2.5 right-2.5 z-30 flex justify-center pointer-events-none">
          <div className="pointer-events-auto max-w-[1080px] w-full rounded-2xl bg-[#1E1118]/88 backdrop-blur-md border border-[#5E3E4D] shadow-2xl p-2 sm:p-2.5 space-y-1.5 text-[#FFFDF7]">
            {/* World W1-W12 + 5 Experimental Theme Picker */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setThemeIdx((idx) => (idx <= 0 ? ALL_DIORAMA_THEMES.length - 1 : idx - 1));
                }}
                aria-label="Previous theme"
                className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] rounded-lg bg-[#3A2232] hover:bg-[#4B2C40] text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex-1 flex items-center gap-1 overflow-x-auto bistro-scroll-none py-0.5">
                {WORLDS.map((w, idx) => {
                  const t = ALL_DIORAMA_THEMES[idx];
                  const active = idx === themeIdx;
                  return (
                    <button
                      key={`w-${w.worldNumber}`}
                      type="button"
                      onClick={() => {
                        soundFX.playUiNode();
                        setThemeIdx(idx);
                      }}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg font-mono font-bold text-xs shrink-0 flex items-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#F7BA55] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                          : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                        style={{ backgroundColor: t.worldTheme.floorBase }}
                      />
                      <span>W{w.worldNumber}</span>
                    </button>
                  );
                })}

                <div className="w-px h-5 bg-[#5E3E4D] mx-1 shrink-0" />

                {EXPERIMENTAL_2D_THEMES.map((exp, expIdx) => {
                  const targetIdx = WORLDS.length + expIdx;
                  const active = targetIdx === themeIdx;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => {
                        soundFX.playUiNode();
                        setThemeIdx(targetIdx);
                      }}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-xs shrink-0 flex items-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#38BDF8] text-[#0F172A] shadow-[0_2px_0_#0284C7]'
                          : 'bg-[#2B1933] text-[#E0F2FE] hover:bg-[#3F254A]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                        style={{ backgroundColor: exp.worldTheme.floorBase }}
                      />
                      <span>{exp.name}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setThemeIdx((idx) => (idx >= ALL_DIORAMA_THEMES.length - 1 ? 0 : idx + 1));
                }}
                aria-label="Next theme"
                className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] rounded-lg bg-[#3A2232] hover:bg-[#4B2C40] text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Upgrade Stage Selector (Full 2D World Viewer Parity) */}
            <div className="flex items-center gap-1 overflow-x-auto bistro-scroll-none py-0.5">
              {UPGRADE_STAGES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  title={st.desc}
                  onClick={() => {
                    soundFX.playUiClick();
                    setStageInWorld(st.id);
                  }}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 transition-all cursor-pointer ${
                    stageInWorld === st.id
                      ? 'bg-[#2E856E] text-white shadow-[0_2px_0_#1D5B4A]'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Camera, Room Size, Black BG & Scene Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none w-full md:w-auto pb-0.5 md:pb-0">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setCameraMode((m) => (m === 'FOLLOW' ? 'OVERVIEW' : 'FOLLOW'));
                    setPanOffset({ x: 0, y: 0 });
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer ${
                    cameraMode === 'FOLLOW'
                      ? 'bg-[#38BDF8] text-[#0F172A]'
                      : 'bg-[#311B29] text-[#FDE68A] hover:bg-[#422638]'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{cameraMode === 'FOLLOW' ? 'Cam: Follow' : 'Cam: Overview'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setRoomSize((s) => (s === 'STANDARD' ? 'EXPANDED' : 'STANDARD'));
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer ${
                    roomSize === 'EXPANDED'
                      ? 'bg-[#F59E0B] text-[#2A1824]'
                      : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                  }`}
                >
                  <Expand className="w-3.5 h-3.5" />
                  <span>{roomSize === 'EXPANDED' ? 'Room: Expanded 9' : 'Room: Std 6'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setAutoPatrol((v) => !v);
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer ${
                    autoPatrol
                      ? 'bg-[#2E856E] text-white'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  <Navigation className="w-3 h-3" />
                  <span>{autoPatrol ? 'Patrol On' : 'Tap Walk'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setBlackoutBg((v) => !v);
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer ${
                    blackoutBg
                      ? 'bg-[#09090B] text-[#FDE047] ring-1 ring-[#FDE047]/70'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  <Contrast className="w-3 h-3" />
                  <span>Black BG</span>
                </button>

                {currentTheme.layoutMode === 'INDOOR' && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setTallWall((v) => !v);
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer ${
                      tallWall
                        ? 'bg-[#2E856E] text-white'
                        : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                    }`}
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Tall Wall</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setExteriorBorder((v) => !v);
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer ${
                    exteriorBorder
                      ? 'bg-[#2E856E] text-white'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  <Frame className="w-3 h-3" />
                  <span>Ext. Props</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setStylistDecorated((v) => !v);
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer ${
                    stylistDecorated
                      ? 'bg-[#D946EF] text-white'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Stylist</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setShowDemoGuests((v) => !v);
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer ${
                    showDemoGuests
                      ? 'bg-[#38BDF8] text-[#0F172A]'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  <Users className="w-3 h-3" />
                  <span>Guests</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setShowAllStations((v) => !v);
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 cursor-pointer ${
                    showAllStations
                      ? 'bg-[#F7BA55] text-[#2A1824]'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  Stations
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setAnimateMotion((v) => !v);
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer ${
                    animateMotion
                      ? 'bg-[#A855F7] text-white'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Motion</span>
                </button>
              </div>

              <div className="hidden md:flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setFrameGuide((m) => (m === 'DESKTOP' ? 'OFF' : 'DESKTOP'));
                  }}
                  className={`min-h-[34px] px-2 py-1 rounded-lg font-mono font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                    frameGuide === 'DESKTOP'
                      ? 'bg-[#FDE047] text-[#2A1824]'
                      : 'bg-[#311B29] text-[#D7C4AB]'
                  }`}
                >
                  <Monitor className="w-3 h-3" />
                  <span>16:9</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setFrameGuide((m) => (m === 'MOBILE' ? 'OFF' : 'MOBILE'));
                  }}
                  className={`min-h-[34px] px-2 py-1 rounded-lg font-mono font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                    frameGuide === 'MOBILE'
                      ? 'bg-[#FDE047] text-[#2A1824]'
                      : 'bg-[#311B29] text-[#D7C4AB]'
                  }`}
                >
                  <Smartphone className="w-3 h-3" />
                  <span>9:16</span>
                </button>
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
