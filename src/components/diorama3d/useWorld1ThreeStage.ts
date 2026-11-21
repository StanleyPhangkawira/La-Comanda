import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  ActivePhoneCall,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  PackagingOrderState,
  ServerWorkerState,
  TableSlot,
} from '../../types/game';
import { getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import {
  applyLockedPoseToCamera,
  applyLockedViewBoxToCamera,
  applyOrbitPoseToCamera,
  ORBIT_DEFAULT_TARGET,
} from './world1CameraMath';
import { createWorld1MaterialPool } from './world1LightingAndMats';
import {
  bakeWorld1RoomTextures,
  buildWorld1RoomShell,
  World1RoomBuildResult,
} from './world1RoomBuilder';
import { buildWorld1ArchProps } from './world1ArchPropsBuilder';
import { buildWorld1TablesManager } from './world1TablesBuilder';
import { buildWorld1Stations } from './world1StationsBuilder';
import { buildWorld1People3D } from './world1People3DSync';

export interface World1LiveSceneSnapshot {
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  server: ServerWorkerState;
  chef?: ChefWorkerState;
  passSlots: Array<CookingTicket | null>;
  selectedSlotIndex: number | null;
  hoveredSlotIndex: number | null;
  selectedTrayId: string | null;
  isFurnitureUpgraded: boolean;
  isDecorUpgraded: boolean;
  hasMoreCustomers: boolean;
  showAllStations: boolean;
  peopleMode: '2D' | '3D';
  stylistAvailable: boolean;
  hasPodium: boolean;
  hasDrinkCooler: boolean;
  hasDessertStand: boolean;
  hasTapasStand: boolean;
  hasVinylPlayer: boolean;
  hasPhoneOrders: boolean;
  hasElectricityPanel: boolean;
  podiumActiveSec: number;
  coolerReady: boolean;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  vinylActiveSec: number;
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  electricityOutage: boolean;
}

const IS_SOFTWARE_GL = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
})();

export interface UseWorld1ThreeStageOptions {
  worldNumber: number;
  canvasMountRef: React.RefObject<HTMLDivElement | null>;
  orbitCameraRef: React.RefObject<THREE.PerspectiveCamera>;
  sceneSnapshotRef: React.RefObject<World1LiveSceneSnapshot>;
  stageSize: { width: number; height: number };
  allowOrbitInspect: boolean;
  resetCameraSignal: number;
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  isDecorUpgraded: boolean;
  waitingSlotY?: readonly number[];
  onOrbitCameraChange: () => void;
}

export interface World1ThreeStageHandle {
  applyLockedViewBox: (vx: number, vy: number, vbW: number, vbH: number) => void;
}

/**
 * Manages the color-faithful unlit Three.js WebGL stage across Worlds 1-12:
 * - THREE.NoToneMapping + SRGBColorSpace preserves exact WORLD_THEMES[worldNumber] colors
 * - Unlit SVG-baked room shell + sculpted 3D windows/sconces (with targeted additive glow),
 *   flat-bottomed COCINA hood, world-themed planters, door, Z-aligned 3D tables/chairs/dishes,
 *   pass counter, detailed workstations, outage-only electric arcs, and toggleable 3D chibi people.
 */
export function useWorld1ThreeStage({
  worldNumber,
  canvasMountRef,
  orbitCameraRef,
  sceneSnapshotRef,
  stageSize,
  allowOrbitInspect,
  resetCameraSignal,
  isFloorUpgraded,
  isCarpetUpgraded,
  isDecorUpgraded,
  waitingSlotY,
  onOrbitCameraChange,
}: UseWorld1ThreeStageOptions): World1ThreeStageHandle {
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const lockedRenderCamRef = useRef<THREE.PerspectiveCamera | null>(null);
  const lastViewBoxRef = useRef<{ vx: number; vy: number; vbW: number; vbH: number } | null>(null);
  const roomRef = useRef<World1RoomBuildResult | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const allowOrbitRef = useRef(allowOrbitInspect);
  allowOrbitRef.current = allowOrbitInspect;
  const stageSizeRef = useRef(stageSize);
  stageSizeRef.current = stageSize;
  const onOrbitChangeRef = useRef(onOrbitCameraChange);
  onOrbitChangeRef.current = onOrbitCameraChange;

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const theme = getDioramaThemeForWorld(worldNumber);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(theme.exterior.backdropTop);

    const lockedRenderCam = new THREE.PerspectiveCamera();
    applyLockedPoseToCamera(lockedRenderCam);
    if (lastViewBoxRef.current) {
      const { vx, vy, vbW, vbH } = lastViewBoxRef.current;
      applyLockedViewBoxToCamera(lockedRenderCam, vx, vy, vbW, vbH);
    }
    lockedRenderCamRef.current = lockedRenderCam;

    const renderer = new THREE.WebGLRenderer({
      antialias: !IS_SOFTWARE_GL,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(IS_SOFTWARE_GL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(
      Math.max(1, stageSizeRef.current.width),
      Math.max(1, stageSizeRef.current.height),
      false
    );
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 1. Pooled exact-color unlit materials & targeted glow textures
    const mats = createWorld1MaterialPool(theme);

    // 2. Unlit Room Shell (shaped floor/plinth, indoor walls OR open-air perimeter) + Sculpted 3D Arch Props
    const room = buildWorld1RoomShell(mats, theme);
    scene.add(room.group);
    roomRef.current = room;

    const archProps = buildWorld1ArchProps(mats, theme);
    scene.add(archProps.group);

    // 3. Grounded 3D Rounded Tables/Armchairs/Decals/Dishes, All 3D Workstations, & Toggleable 3D People
    const tablesMgr = buildWorld1TablesManager(
      mats,
      theme,
      renderer.capabilities.getMaxAnisotropy()
    );
    scene.add(tablesMgr.group);

    const stationsMgr = buildWorld1Stations(mats, theme);
    scene.add(stationsMgr.group);

    const peopleMgr = buildWorld1People3D(mats);
    scene.add(peopleMgr.group);

    // 4. OrbitControls for Optional 3D Inspection
    const orbitCam = orbitCameraRef.current;
    applyOrbitPoseToCamera(orbitCam, stageSizeRef.current.width, stageSizeRef.current.height);
    const controls = new OrbitControls(orbitCam, renderer.domElement);
    controls.target.copy(ORBIT_DEFAULT_TARGET);
    controls.enableDamping = !IS_SOFTWARE_GL;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.panSpeed = 0.8;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.85;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = 1.24;
    controls.minAzimuthAngle = -0.68;
    controls.maxAzimuthAngle = 0.68;
    controls.minDistance = 850;
    controls.maxDistance = 3200;
    controls.enabled = allowOrbitRef.current;
    controls.update();

    const handleControlChange = () => {
      if (!allowOrbitRef.current) return;
      orbitCam.updateMatrixWorld(true);
      onOrbitChangeRef.current();
    };
    controls.addEventListener('change', handleControlChange);
    controlsRef.current = controls;

    // 5. Continuous Animation Loop (paced safely on software WebGL)
    let disposed = false;
    let timerId = 0;
    const startMs = performance.now();

    const afterDraw = (done: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(done, 44);
        }
      };
      timerId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const elapsedSec = (performance.now() - startMs) * 0.001;
      const snap = sceneSnapshotRef.current;
      const cam = allowOrbitRef.current ? orbitCameraRef.current : lockedRenderCam;

      if (allowOrbitRef.current) {
        const moved = controls.update();
        if (moved) {
          cam.updateMatrixWorld(true);
          onOrbitChangeRef.current();
        }
      }

      if (snap) {
        room.updateOpenAir?.(elapsedSec, snap.electricityOutage);
        archProps.update({
          isDecorUpgraded: snap.isDecorUpgraded,
          doorOpen: snap.hasMoreCustomers || snap.waitingQueue.length > 0,
          isOutage: snap.electricityOutage,
          elapsedSec,
        });
        tablesMgr.sync({
          slots: snap.slots,
          isFurnitureUpgraded: snap.isFurnitureUpgraded,
          selectedSlotIndex: snap.selectedSlotIndex,
          hoveredSlotIndex: snap.hoveredSlotIndex,
          elapsedSec,
        });
        stationsMgr.sync({
          showAllStations: snap.showAllStations,
          isFurnitureUpgraded: snap.isFurnitureUpgraded,
          hasPodium: snap.hasPodium,
          hasDrinkCooler: snap.hasDrinkCooler,
          hasDessertStand: snap.hasDessertStand,
          hasTapasStand: snap.hasTapasStand,
          hasVinylPlayer: snap.hasVinylPlayer,
          hasPhoneOrders: snap.hasPhoneOrders,
          hasElectricityPanel: snap.hasElectricityPanel,
          isChefCooking: snap.chef?.state === 'COOKING',
          passSlots: snap.passSlots,
          selectedTrayId: snap.selectedTrayId,
          podiumActiveSec: snap.podiumActiveSec,
          coolerReady: snap.coolerReady,
          isDrinkArmed: snap.isDrinkArmed,
          isDessertArmed: snap.isDessertArmed,
          isTapasArmed: snap.isTapasArmed,
          vinylActiveSec: snap.vinylActiveSec,
          activePhoneCall: snap.activePhoneCall,
          packagingSlot: snap.packagingSlot,
          electricityOutage: snap.electricityOutage,
          elapsedSec,
        });
        peopleMgr.sync({
          visible: snap.peopleMode === '3D',
          slots: snap.slots,
          waitingQueue: snap.waitingQueue,
          waitingSlotY: snap.waitingSlotY,
          server: snap.server,
          chef: snap.chef,
          stylistAvailable: snap.stylistAvailable,
          showAllStations: snap.showAllStations,
          elapsedSec,
        });
      }

      renderer.render(scene, cam);

      if (IS_SOFTWARE_GL) {
        afterDraw(tick);
      } else {
        timerId = window.requestAnimationFrame(tick);
      }
    };

    timerId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(timerId);
      window.clearTimeout(timerId);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();
      controlsRef.current = null;
      peopleMgr.dispose();
      stationsMgr.dispose();
      tablesMgr.dispose();
      archProps.dispose();
      room.dispose();
      roomRef.current = null;
      mats.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      lockedRenderCamRef.current = null;
    };
  }, [worldNumber, canvasMountRef, orbitCameraRef, sceneSnapshotRef]);

  // Re-bake SVG floor/carpet/wall textures when world or upgrade tier changes
  useEffect(() => {
    const room = roomRef.current;
    const renderer = rendererRef.current;
    if (!room || !renderer) return;
    const theme = getDioramaThemeForWorld(worldNumber);
    return bakeWorld1RoomTextures({
      theme,
      materials: room.materials,
      isFloorUpgraded,
      isCarpetUpgraded,
      isDecorUpgraded,
      waitingSlotY,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      onTextureApplied: () => {},
    });
  }, [worldNumber, isFloorUpgraded, isCarpetUpgraded, isDecorUpgraded, waitingSlotY]);

  // Keep renderer size & orbit aspect synced with container ResizeObserver
  useEffect(() => {
    const renderer = rendererRef.current;
    const w = Math.max(1, stageSize.width);
    const h = Math.max(1, stageSize.height);
    if (renderer) {
      renderer.setSize(w, h, false);
    }
    const orbitCam = orbitCameraRef.current;
    orbitCam.aspect = w / h;
    orbitCam.updateProjectionMatrix();
  }, [stageSize.width, stageSize.height, orbitCameraRef]);

  // Toggle OrbitControls vs Locked 1-to-1 mode
  useEffect(() => {
    const controls = controlsRef.current;
    if (controls) {
      controls.enabled = allowOrbitInspect;
      if (allowOrbitInspect) {
        applyOrbitPoseToCamera(
          orbitCameraRef.current,
          stageSizeRef.current.width,
          stageSizeRef.current.height
        );
        controls.target.copy(ORBIT_DEFAULT_TARGET);
        controls.update();
        onOrbitChangeRef.current();
      }
    }
  }, [allowOrbitInspect, orbitCameraRef]);

  // Handle Reset Camera button in Orbit mode
  useEffect(() => {
    if (resetCameraSignal === 0) return;
    const controls = controlsRef.current;
    applyOrbitPoseToCamera(
      orbitCameraRef.current,
      stageSizeRef.current.width,
      stageSizeRef.current.height
    );
    if (controls) {
      controls.target.copy(ORBIT_DEFAULT_TARGET);
      controls.update();
    }
    onOrbitChangeRef.current();
  }, [resetCameraSignal, orbitCameraRef]);

  const applyLockedViewBox = useCallback(
    (vx: number, vy: number, vbW: number, vbH: number) => {
      lastViewBoxRef.current = { vx, vy, vbW, vbH };
      const cam = lockedRenderCamRef.current;
      if (!cam) return;
      applyLockedViewBoxToCamera(cam, vx, vy, vbW, vbH);
    },
    []
  );

  return { applyLockedViewBox };
}
