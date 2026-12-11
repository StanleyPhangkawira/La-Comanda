import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Diorama2DThemeSpec } from '../../diorama2d/diorama2dThemes';
import type { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type { FloorTopologyContext } from '../../../engine/floorTopology';
import { seedDefaultWallPanels } from '../../../utils/editor/wallFixtureAttachment';
import { solveAutoWallArchways } from '../../../utils/editor/wallOpeningSolver';
import { getActive3DRoomDims, WORLD1_CANON_CX, WORLD1_CANON_CY } from '../world1CameraMath';
import type { World1RoomBuildResult } from '../world1RoomBuilder';
import type { World1WallPanelsHandle } from '../world1WallPanelsBuilder';
import type { ActiveStageHandles, World1LiveSceneSnapshot } from './stageTypes';
import { getWorldVisualDefinition } from '../../../worlds/worldVisualRegistry';
import { getWorld36ShellExpansion } from '../worlds36ShellExpansion';
import type { OuterVistaBackdropHandle } from '../world1OuterVistaBuilder';
import type { RoomWallOpening } from '../../../utils/roomCustomizationTypes';

export function createEmptyStageHandles(): ActiveStageHandles {
  return {
    mats: null,
    room: null,
    floorZones: null,
    archProps: null,
    tablesMgr: null,
    customExtrasMgr: null,
    ghostPreviewMgr: null,
    tactileFxMgr: null,
    stationsMgr: null,
    patioAwningMgr: null,
    people3DMgr: null,
    people2DMgr: null,
  };
}

export function scheduleGpuFenceFrame(
  renderer: THREE.WebGLRenderer,
  isDisposed: () => boolean,
  setTimer: (id: number) => void,
  done: () => void
): void {
  if (isDisposed()) return;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    if (isDisposed()) {
      if (sync) gl.deleteSync(sync);
      return;
    }
    const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
    if (status === gl.UNSIGNALED) {
      setTimer(window.setTimeout(poll, 5));
    } else {
      if (sync) gl.deleteSync(sync);
      setTimer(window.setTimeout(done, 44));
    }
  };
  setTimer(window.setTimeout(poll, 5));
}

const BONUS_FLOOR_SWATCH_BY_THEME: Record<string, string> = {
  underwater: 'bonus-abyss-floor',
  neon: 'bonus-neon-floor',
  streetside: 'bonus-streetside-floor',
  rooftop: 'bonus-rooftop-floor',
  futuristic: 'bonus-futuristic-floor',
};

export function resolveDefaultFloorSwatchId(
  theme: Diorama2DThemeSpec,
  worldNumber: number,
  isFloorUpgraded: boolean
): string {
  const bonusId = BONUS_FLOOR_SWATCH_BY_THEME[theme.id];
  if (bonusId) return bonusId;
  const wNum = theme.worldNumber ?? worldNumber;
  return `w${wNum}-floor${isFloorUpgraded ? '-upg' : ''}`;
}

const _panFwd = new THREE.Vector3();
const _panRight = new THREE.Vector3();

interface CachedWallPanelSolution {
  key: string;
  panels: ReturnType<typeof seedDefaultWallPanels>;
  autoOpeningsByWallId: ReturnType<typeof solveAutoWallArchways>;
}

const wallPanelSolutionCache = new WeakMap<THREE.Group, CachedWallPanelSolution>();

export function stepOrbitKeyboardPan(
  controls: OrbitControls,
  cam: THREE.PerspectiveCamera,
  dt: number,
  onOrbitChange: () => void
): void {
  const ctrlData = (controls as unknown as {
    userData?: {
      heldPanKeys?: Set<string>;
      tableEditorModeRef?: React.RefObject<boolean>;
      panVelX?: number;
      panVelZ?: number;
    };
  }).userData;
  const heldKeys = ctrlData?.heldPanKeys;
  let pannedByKey = false;
  if (ctrlData && ctrlData.tableEditorModeRef?.current) {
    let targetVx = 0;
    let targetVz = 0;
    if (heldKeys && heldKeys.size > 0) {
      cam.getWorldDirection(_panFwd);
      _panFwd.y = 0;
      if (_panFwd.lengthSq() > 1e-4) _panFwd.normalize();
      _panRight.set(-_panFwd.z, 0, _panFwd.x);
      const dist = Math.max(400, cam.position.distanceTo(controls.target));
      const maxSpeed = dist * 0.78;
      let moveFwd = 0;
      let moveRight = 0;
      if (heldKeys.has('w') || heldKeys.has('arrowup')) moveFwd += 1;
      if (heldKeys.has('s') || heldKeys.has('arrowdown')) moveFwd -= 1;
      if (heldKeys.has('d') || heldKeys.has('arrowright')) moveRight += 1;
      if (heldKeys.has('a') || heldKeys.has('arrowleft')) moveRight -= 1;
      const mag = Math.hypot(moveFwd, moveRight);
      if (mag > 0) {
        moveFwd /= mag;
        moveRight /= mag;
        targetVx = (_panFwd.x * moveFwd + _panRight.x * moveRight) * maxSpeed;
        targetVz = (_panFwd.z * moveFwd + _panRight.z * moveRight) * maxSpeed;
      }
    }
    const prevVx = ctrlData.panVelX ?? 0;
    const prevVz = ctrlData.panVelZ ?? 0;
    const smooth = 1 - Math.exp(-11 * dt);
    const nextVx = prevVx + (targetVx - prevVx) * smooth;
    const nextVz = prevVz + (targetVz - prevVz) * smooth;
    const speedSq = nextVx * nextVx + nextVz * nextVz;
    if (speedSq > 1.0) {
      ctrlData.panVelX = nextVx;
      ctrlData.panVelZ = nextVz;
      cam.position.x += nextVx * dt;
      cam.position.z += nextVz * dt;
      controls.target.x += nextVx * dt;
      controls.target.z += nextVz * dt;
      pannedByKey = true;
    } else {
      ctrlData.panVelX = 0;
      ctrlData.panVelZ = 0;
    }
  }
  const moved = controls.update();
  if (moved || pannedByKey) {
    cam.updateMatrixWorld(true);
    onOrbitChange();
  }
}

export function syncStageWallPanelsAndCutaways(params: {
  room: World1RoomBuildResult | null;
  cam: THREE.PerspectiveCamera;
  allowOrbit: boolean;
  dt: number;
  snap: World1LiveSceneSnapshot;
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  activeCustomLayout: CustomRoomLayout | null;
  isExperimental: boolean;
  topology: FloorTopologyContext;
  usePbr: boolean;
  maxAnisotropy: number;
  layoutKey?: string;
  experimentalWorldMode?: boolean;
}): World1WallPanelsHandle | undefined {
  const {
    room,
    cam,
    allowOrbit,
    dt,
    snap,
    theme,
    roomSize,
    activeCustomLayout,
    isExperimental,
    topology,
    usePbr,
    maxAnisotropy,
    layoutKey,
    experimentalWorldMode = true,
  } = params;
  const wallPanelsMgr = room?.group.userData.wallPanelsMgr as World1WallPanelsHandle | undefined;
  if (!wallPanelsMgr || !room) return undefined;

  const activeExtra = snap.customizationExtra ?? null;
  const worldVisual = getWorldVisualDefinition(theme.id, experimentalWorldMode);
  const isIndoorShell =
    !isExperimental && (theme.layoutMode !== 'OPEN_AIR' || Boolean(worldVisual.forceIndoorCourtyardWalls));
  const dims =
    room.getLatestDims?.() ?? room.dims ?? getActive3DRoomDims(roomSize, activeCustomLayout);
  const hasCustomWallPanels = activeExtra?.wallPanels !== undefined;
  room.group.userData.hasCustomWallPanels = hasCustomWallPanels;
  room.group.userData.wallTheme = theme;
  room.group.userData.activeWallMatId = activeExtra?.activeMaterials?.wall ?? null;
  room.group.userData.activeTrimMatId = activeExtra?.activeMaterials?.trim ?? null;

  const shellExp = getWorld36ShellExpansion(
    theme.id,
    snap.decorTier,
    experimentalWorldMode && !hasCustomWallPanels && !activeCustomLayout
  );
  const expLeftX = dims.leftX - shellExp.padLeft;
  const expRightX = dims.rightX + shellExp.padRight;
  const expTopY = dims.topY - shellExp.padBack;
  const expBotY = dims.botY + shellExp.padFront;
  const expWidth = expRightX - expLeftX;
  const expDepth = expBotY - expTopY;

  const cacheKey = `${layoutKey ?? ''}|${isIndoorShell ? 1 : 0}|${hasCustomWallPanels ? 1 : 0}|${Math.round(expLeftX)}:${Math.round(expRightX)}:${Math.round(expTopY)}:${Math.round(expBotY)}|${activeExtra?.wallPanels?.length ?? 0}|${activeExtra?.elevationZones?.length ?? 0}|${topology.tiers.length}`;
  let cached = wallPanelSolutionCache.get(room.group);
  if (!cached || cached.key !== cacheKey) {
    const outerVista = room.group.userData.outerVistaHandle as OuterVistaBackdropHandle | undefined;
    outerVista?.updateDimsInPlace({
      ...dims,
      leftX: expLeftX,
      rightX: expRightX,
      topY: expTopY,
      botY: expBotY,
      width: expWidth,
      depth: expDepth,
      centerX: (expLeftX + expRightX) * 0.5,
      centerY: (expTopY + expBotY) * 0.5,
      halfW: expWidth * 0.5,
      halfD: expDepth * 0.5,
    });
    const panels = hasCustomWallPanels
      ? activeExtra!.wallPanels!
      : isIndoorShell
      ? (() => {
          const seeded = seedDefaultWallPanels({
            leftX: expLeftX,
            rightX: expRightX,
            topY: expTopY,
            botY: expBotY,
          });
          const leftWx = expLeftX - WORLD1_CANON_CX;
          const rightWx = expRightX - WORLD1_CANON_CX;
          const customBackOpenings = worldVisual.getDefaultBackWallOpenings?.({
            width: expWidth,
            leftX: leftWx,
            rightX: rightWx,
          });
          let backOpenings: RoomWallOpening[] | undefined = customBackOpenings;
          if (!backOpenings && theme.id !== 'underwater' && !worldVisual.buildCustomArch) {
            const effShape = activeExtra?.roomShape ?? theme.roomShape;
            const backChamfer =
              effShape === 'OCTAGON' || effShape === 'COURTYARD'
                ? 90
                : effShape === 'TERRACE'
                ? 56
                : 0;
            const kitchenBackWx = rightWx - 154;
            const winSpanLeft = leftWx + backChamfer + 168;
            const winSpanRight = Math.min(rightWx - backChamfer - 168, kitchenBackWx - 248);
            const winCount =
              winSpanRight - winSpanLeft >= 760 ? 3 : winSpanRight - winSpanLeft >= 440 ? 2 : 1;
            const panelCenterWx = (leftWx + rightWx) * 0.5;
            backOpenings = [];
            for (let i = 0; i < winCount; i++) {
              const t = winCount === 1 ? 0.5 : i / (winCount - 1);
              const wx = winSpanLeft + t * Math.max(0, winSpanRight - winSpanLeft);
              backOpenings.push({
                id: `auto_win_${i}`,
                kind: 'WINDOW',
                offsetAlong: wx - panelCenterWx,
                width: 152,
                sillY: 180,
                height: 236,
                autoGenerated: true,
              });
            }
          }
          if (theme.id === 'world-5' && experimentalWorldMode) {
            return seeded.filter((p) => p.id !== 'wall_back');
          }
          if (backOpenings && backOpenings.length > 0 && seeded[0]?.id === 'wall_back') {
            seeded[0] = { ...seeded[0], openings: backOpenings };
          }
          return seeded;
        })()
      : [];
    const autoOpeningsByWallId = solveAutoWallArchways(
      panels,
      activeExtra?.elevationZones ?? [],
      topology.tiers.flatMap((t) => t.stairPortals)
    );
    cached = { key: cacheKey, panels, autoOpeningsByWallId };
    wallPanelSolutionCache.set(room.group, cached);
  }
  wallPanelsMgr.sync({
    panels: cached.panels,
    theme,
    activeWallMaterialId: activeExtra?.activeMaterials?.wall ?? null,
    activeTrimMaterialId: activeExtra?.activeMaterials?.trim ?? null,
    autoOpeningsByWallId: cached.autoOpeningsByWallId,
    usePbr,
    maxAnisotropy,
    experimentalWorldMode,
  });
  if (!room.updateWallCutaways) {
    wallPanelsMgr.updateWallCutaways(
      cam,
      allowOrbit,
      dt,
      dims.centerX - WORLD1_CANON_CX,
      dims.centerY - WORLD1_CANON_CY
    );
  }
  room.updateWallCutaways?.(cam, allowOrbit, dt);
  return wallPanelsMgr;
}

export interface RealTime3DMoverTrackerState {
  prevServerX: number;
  prevServerY: number;
  prevServerDir: string;
  prevChefX: number;
  prevChefY: number;
  prevDragSig: string;
}

export function createRealTime3DMoverTrackerState(): RealTime3DMoverTrackerState {
  return {
    prevServerX: Number.NaN,
    prevServerY: Number.NaN,
    prevServerDir: '',
    prevChefX: Number.NaN,
    prevChefY: Number.NaN,
    prevDragSig: '',
  };
}

/**
 * Detects whether any 3D character is actively translating across the floor (walking,
 * dragging, or decorating) so shadow-map caching can refresh in real time.
 */
export function detectRealTime3DMovers(
  tracker: RealTime3DMoverTrackerState,
  liveServer: World1LiveSceneSnapshot['server'],
  liveChef: World1LiveSceneSnapshot['chef'],
  activeDrag: World1LiveSceneSnapshot['activeDrag'],
  liveSlots: World1LiveSceneSnapshot['slots']
): boolean {
  const svMoved =
    Math.abs(liveServer.x - tracker.prevServerX) > 0.05 ||
    Math.abs(liveServer.y - tracker.prevServerY) > 0.05 ||
    liveServer.direction !== tracker.prevServerDir ||
    (liveServer.activeTask !== null && liveServer.taskWaitSec <= 0 && liveServer.waypoints.length > 0);
  const chX = liveChef?.x ?? 0;
  const chY = liveChef?.y ?? 0;
  const chMoved =
    Math.abs(chX - tracker.prevChefX) > 0.05 ||
    Math.abs(chY - tracker.prevChefY) > 0.05 ||
    liveChef?.state === 'WALKING_TO_PASS' ||
    liveChef?.state === 'WALKING_TO_STOVE';
  const is3DDragActive = activeDrag?.type === 'PARTY' || activeDrag?.type === 'STYLIST';
  const dragSig = is3DDragActive
    ? `${activeDrag!.type}|${Math.round(activeDrag!.svgX)}|${Math.round(activeDrag!.svgY)}|${
        activeDrag!.type === 'PARTY' ? activeDrag!.hoveredTableIdx ?? -1 : 0
      }`
    : '';
  const dragChanged = is3DDragActive || dragSig !== tracker.prevDragSig;
  const stylistDecorating = liveSlots.some(
    (s) => (s.decorSetupTimerSec ?? 0) > 0 || (s.decorFinishTimerSec ?? 0) > 0
  );
  tracker.prevServerX = liveServer.x;
  tracker.prevServerY = liveServer.y;
  tracker.prevServerDir = liveServer.direction;
  tracker.prevChefX = chX;
  tracker.prevChefY = chY;
  tracker.prevDragSig = dragSig;
  return svMoved || chMoved || dragChanged || stylistDecorating;
}

/**
 * Compact signature covering table count, positions, capacities, and intro-pulse phase
 * so static directional shadows re-bake immediately on intro flash or table resize/unlock.
 */
export function computeTableShadowSignature(
  slots: World1LiveSceneSnapshot['slots'],
  showingPrevLayout: boolean
): string {
  let sig = showingPrevLayout ? '1:' : '0:';
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    sig += `${s.slotIndex},${s.capacity},${Math.round(s.x)},${Math.round(s.y)},${s.isLocked ? 1 : 0};`;
  }
  return sig;
}

export function syncStageActorsFrame(params: {
  handles: ActiveStageHandles;
  roomSize: DioramaRoomSize;
  topology: FloorTopologyContext;
  snap: World1LiveSceneSnapshot;
  liveSlots: World1LiveSceneSnapshot['slots'];
  liveWaiting: World1LiveSceneSnapshot['waitingQueue'];
  liveServer: World1LiveSceneSnapshot['server'];
  liveChef: World1LiveSceneSnapshot['chef'];
  liveStylistAvail: boolean;
  cam: THREE.PerspectiveCamera;
  elapsedSec: number;
  moverTracker: RealTime3DMoverTrackerState;
}): boolean {
  const {
    handles: h,
    roomSize,
    topology,
    snap,
    liveSlots,
    liveWaiting,
    liveServer,
    liveChef,
    liveStylistAvail,
    cam,
    elapsedSec,
    moverTracker,
  } = params;
  const actorsVisible = !snap.hideActors && !snap.tableEditorMode;
  const use3DCharacters = snap.peopleMode === '3D' || Boolean(h.mats?.stylizedPbr);
  h.people2DMgr?.sync({
    visible: !use3DCharacters && actorsVisible,
    roomSize,
    topology,
    slots: liveSlots,
    waitingQueue: liveWaiting,
    waitingSlotY: snap.waitingSlotY,
    server: liveServer,
    chef: liveChef,
    stylistAvailable: liveStylistAvail,
    isStylistArmed: snap.isStylistArmed,
    isDraggingStylist: snap.isDraggingStylist,
    isStartingPeriod: snap.isStartingPeriod,
    showAllStations: snap.showAllStations,
    selectedSlotIndex: snap.selectedSlotIndex,
    selectedTrayId: snap.selectedTrayId,
    grabbedPartyId: snap.grabbedPartyId,
    hoveredWaitingMember: snap.hoveredWaitingMember,
    camera: cam,
    elapsedSec,
  });
  h.people3DMgr?.sync({
    visible: use3DCharacters && actorsVisible,
    roomSize,
    topology,
    slots: liveSlots,
    waitingQueue: liveWaiting,
    waitingSlotY: snap.waitingSlotY,
    server: liveServer,
    chef: liveChef,
    stylistAvailable: liveStylistAvail,
    showAllStations: snap.showAllStations,
    activeDrag: snap.activeDrag,
    hoveredWaitingMember: snap.hoveredWaitingMember,
    elapsedSec,
  });
  if (use3DCharacters && actorsVisible) {
    return detectRealTime3DMovers(moverTracker, liveServer, liveChef, snap.activeDrag, liveSlots);
  }
  return false;
}
