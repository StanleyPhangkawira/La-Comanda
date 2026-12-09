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
  } = params;
  const wallPanelsMgr = room?.group.userData.wallPanelsMgr as World1WallPanelsHandle | undefined;
  if (!wallPanelsMgr || !room) return undefined;

  const activeExtra = snap.customizationExtra ?? null;
  const isIndoorShell = !isExperimental && theme.layoutMode !== 'OPEN_AIR';
  const dims =
    room.getLatestDims?.() ?? room.dims ?? getActive3DRoomDims(roomSize, activeCustomLayout);
  const hasCustomWallPanels = activeExtra?.wallPanels !== undefined;
  room.group.userData.hasCustomWallPanels = hasCustomWallPanels;
  room.group.userData.wallTheme = theme;
  room.group.userData.activeWallMatId = activeExtra?.activeMaterials?.wall ?? null;
  room.group.userData.activeTrimMatId = activeExtra?.activeMaterials?.trim ?? null;

  const cacheKey = `${layoutKey ?? ''}|${isIndoorShell ? 1 : 0}|${hasCustomWallPanels ? 1 : 0}|${Math.round(dims.leftX)}:${Math.round(dims.rightX)}:${Math.round(dims.topY)}:${Math.round(dims.botY)}|${activeExtra?.wallPanels?.length ?? 0}|${activeExtra?.elevationZones?.length ?? 0}|${topology.tiers.length}`;
  let cached = wallPanelSolutionCache.get(room.group);
  if (!cached || cached.key !== cacheKey) {
    const panels = hasCustomWallPanels
      ? activeExtra!.wallPanels!
      : isIndoorShell
      ? seedDefaultWallPanels({
          leftX: dims.leftX,
          rightX: dims.rightX,
          topY: dims.topY,
          botY: dims.botY,
        })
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
