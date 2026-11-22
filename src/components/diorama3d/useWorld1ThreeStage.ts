import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  ActivePhoneCall,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  PackagingOrderState,
  PatioWeatherState,
  ServerWorkerState,
  TableSlot,
} from '../../types/game';
import {
  Diorama2DThemeId,
  getDioramaThemeById,
  getDioramaThemeForWorld,
} from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import {
  createDefaultRoomLighting,
  CustomRoomShape,
  RoomCustomizationExtra,
} from '../../utils/roomCustomizationTypes';
import {
  buildFloorTopologyContext,
  FloorTopologyContext,
  isExperimentalWorldThemeId,
  setActiveFloorTopologyMeta,
} from '../../engine/floorTopology';
import {
  applyLockedPoseToCamera,
  applyLockedViewBoxToCamera,
  applyOrbitPoseToCamera,
  ORBIT_DEFAULT_TARGET,
} from './world1CameraMath';
import { createWorld1MaterialPool, World1UnlitMaterialPool } from './world1LightingAndMats';
import {
  bakeWorld1RoomTextures,
  buildWorld1RoomShell,
  World1RoomBuildResult,
} from './world1RoomBuilder';
import { buildWorld1ArchProps, World1ArchPropsHandle } from './world1ArchPropsBuilder';
import {
  buildWorld1TablesManager,
  TableDropHighlightInfo,
  World1TablesManagerHandle,
} from './world1TablesBuilder';
import { buildWorld1Stations, World1StationsHandle } from './world1StationsBuilder';
import { getFloorTextureBakeKey, syncArchPropsDecorZones } from './world1DecorZoneSync';
import { buildWorld1People3D, World1People3DHandle } from './world1People3DSync';
import {
  buildWorld1People2DBillboards,
  World1People2DBillboardsHandle,
} from './world1People2DBillboards';
import { createPbrLightingRig, PbrLightingRigHandle } from './pbrLightingRig';
import {
  getDefaultLightingMoodForExperimentalWorld,
  isExperimental3DWorldId,
} from './experimental/buildExperimentalWorld3D';
import {
  createWorld1CustomPropsAndElevations,
  World1CustomPropsAndElevationsHandle,
} from './world1CustomPropsAndElevations';
import {
  createWorld1SeatingStyleOverlay,
  World1SeatingStyleOverlayHandle,
} from './world1SeatingStyleBuilder';
import {
  buildWorld11PatioAndAwning3D,
  World11PatioAndAwningHandle,
} from './world11PatioAndAwning3D';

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
  forceStylizedTables?: boolean;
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
  customizationExtra?: RoomCustomizationExtra | null;
  dropHighlight?: TableDropHighlightInfo;
  grabbedPartyId?: string | null;
  hasIndoorPatio?: boolean;
  patioWeather?: PatioWeatherState;
  awningExtendedSec?: number;
  awningCooldownSec?: number;
  isStylistArmed?: boolean;
  isDraggingStylist?: boolean;
  isStartingPeriod?: boolean;
  hoveredWaitingMember?: { partyId: string; memberIdx: number } | null;
  hideActors?: boolean;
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
  bonusThemeId?: Diorama2DThemeId | null;
  roomSize?: DioramaRoomSize;
  roomLayoutRev?: number;
  customizationExtra?: RoomCustomizationExtra | null;
  customizationRev?: number;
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

interface ActiveStageHandles {
  mats: World1UnlitMaterialPool | null;
  room: World1RoomBuildResult | null;
  archProps: World1ArchPropsHandle | null;
  tablesMgr: World1TablesManagerHandle | null;
  seatingStylesMgr: World1SeatingStyleOverlayHandle | null;
  customExtrasMgr: World1CustomPropsAndElevationsHandle | null;
  stationsMgr: World1StationsHandle | null;
  patioAwningMgr: World11PatioAndAwningHandle | null;
  people3DMgr: World1People3DHandle | null;
  people2DMgr: World1People2DBillboardsHandle | null;
}

export function useWorld1ThreeStage({
  worldNumber,
  bonusThemeId = null,
  roomSize = 'STANDARD',
  roomLayoutRev = 0,
  customizationExtra = null,
  customizationRev = 0,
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
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const lockedRenderCamRef = useRef<THREE.PerspectiveCamera | null>(null);
  const lastViewBoxRef = useRef<{ vx: number; vy: number; vbW: number; vbH: number } | null>(null);
  const pbrRigRef = useRef<PbrLightingRigHandle | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const handlesRef = useRef<ActiveStageHandles>({
    mats: null,
    room: null,
    archProps: null,
    tablesMgr: null,
    seatingStylesMgr: null,
    customExtrasMgr: null,
    stationsMgr: null,
    patioAwningMgr: null,
    people3DMgr: null,
    people2DMgr: null,
  });

  const allowOrbitRef = useRef(allowOrbitInspect);
  allowOrbitRef.current = allowOrbitInspect;
  const stageSizeRef = useRef(stageSize);
  stageSizeRef.current = stageSize;
  const onOrbitChangeRef = useRef(onOrbitCameraChange);
  onOrbitChangeRef.current = onOrbitCameraChange;

  const isExperimental = isExperimental3DWorldId(bonusThemeId);
  const customShape = customizationExtra?.roomShape ?? null;
  const lightingPreset = customizationExtra?.lighting.preset ?? 'DEFAULT';
  const usePbrLighting = isExperimental || lightingPreset !== 'DEFAULT';

  // Keep reactive refs for the persistent animation loop (zero effect restarts on minor state changes)
  const roomSizeRef = useRef(roomSize);
  roomSizeRef.current = roomSize;
  const roomLayoutRevRef = useRef(roomLayoutRev);
  roomLayoutRevRef.current = roomLayoutRev;
  const customizationRevRef = useRef(customizationRev);
  customizationRevRef.current = customizationRev;
  const isExperimentalRef = useRef(isExperimental);
  isExperimentalRef.current = isExperimental;
  const usePbrLightingRef = useRef(usePbrLighting);
  usePbrLightingRef.current = usePbrLighting;
  const bonusThemeIdRef = useRef(bonusThemeId);
  bonusThemeIdRef.current = bonusThemeId;
  const worldNumberRef = useRef(worldNumber);
  worldNumberRef.current = worldNumber;
  const customShapeRef = useRef<CustomRoomShape | null>(customShape);
  customShapeRef.current = customShape;

  // Cached floor topology rebuilt only when room/customization revision changes
  const cachedTopologyRef = useRef<{ key: string; ctx: FloorTopologyContext } | null>(null);

  // Sync global topology metadata so pathfinding stays aligned with active shape & experimental world
  useEffect(() => {
    const theme = bonusThemeId
      ? getDioramaThemeById(bonusThemeId)
      : getDioramaThemeForWorld(worldNumber);
    const expId = isExperimentalWorldThemeId(bonusThemeId) ? bonusThemeId : null;
    const effectiveShape = customShape ?? theme.roomShape;
    setActiveFloorTopologyMeta(effectiveShape, expId);
  }, [worldNumber, bonusThemeId, customShape]);

  // 1. Mount-Once Persistent WebGLRenderer, Scene, Camera, OrbitControls, PBR Rig & Animation Loop
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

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

    // 0. Persistent PBR Lighting & Shadow Rig (untouched)
    const pbrRig = createPbrLightingRig(renderer, scene, IS_SOFTWARE_GL);
    scene.add(pbrRig.group);
    pbrRigRef.current = pbrRig;

    // Persistent Room Editor Custom Props, Elevation Zones & Seating Styles
    const seatingStylesMgr = createWorld1SeatingStyleOverlay();
    scene.add(seatingStylesMgr.group);
    handlesRef.current.seatingStylesMgr = seatingStylesMgr;

    const customExtrasMgr = createWorld1CustomPropsAndElevations();
    scene.add(customExtrasMgr.group);
    handlesRef.current.customExtrasMgr = customExtrasMgr;

    // Persistent OrbitControls (bound to stage parent so SVG hitboxes can stopPropagation while empty-space drags orbit)
    const orbitCam = orbitCameraRef.current;
    applyOrbitPoseToCamera(orbitCam, stageSizeRef.current.width, stageSizeRef.current.height);
    const controls = new OrbitControls(orbitCam, container.parentElement ?? renderer.domElement);
    controls.target.copy(ORBIT_DEFAULT_TARGET);
    controls.enableDamping = !IS_SOFTWARE_GL;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.panSpeed = 0.8;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.85;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = 1.24;
    controls.minAzimuthAngle = -0.78;
    controls.maxAzimuthAngle = 0.78;
    controls.minDistance = 850;
    controls.maxDistance = 3600;
    controls.enabled = allowOrbitRef.current;
    controls.update();

    const handleControlChange = () => {
      if (!allowOrbitRef.current) return;
      orbitCam.updateMatrixWorld(true);
      onOrbitChangeRef.current();
    };
    controls.addEventListener('change', handleControlChange);
    controlsRef.current = controls;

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
      const h = handlesRef.current;

      if (allowOrbitRef.current) {
        const moved = controls.update();
        if (moved) {
          cam.updateMatrixWorld(true);
          onOrbitChangeRef.current();
        }
      }

      if (snap) {
        pbrRig.update(elapsedSec, snap.electricityOutage);
        h.room?.updateOpenAir?.(elapsedSec, snap.electricityOutage);
        if (!isExperimentalRef.current) {
          h.archProps?.update({
            isDecorUpgraded: snap.isDecorUpgraded,
            doorOpen: snap.hasMoreCustomers || snap.waitingQueue.length > 0,
            isOutage: snap.electricityOutage,
            elapsedSec,
          });
          const archTheme = bonusThemeIdRef.current
            ? getDioramaThemeById(bonusThemeIdRef.current)
            : getDioramaThemeForWorld(worldNumberRef.current);
          syncArchPropsDecorZones(
            h.archProps?.group ?? null,
            roomSizeRef.current,
            archTheme,
            customShapeRef.current ?? null,
            snap.isDecorUpgraded,
            isExperimentalRef.current
          );
        }

        // Resolve cached floor topology once per revision
        const expId = isExperimentalWorldThemeId(bonusThemeIdRef.current)
          ? bonusThemeIdRef.current
          : null;
        const theme = bonusThemeIdRef.current
          ? getDioramaThemeById(bonusThemeIdRef.current)
          : getDioramaThemeForWorld(worldNumberRef.current);
        const effShape = customShapeRef.current ?? theme.roomShape;
        const topoKey = `${roomSizeRef.current}|${customizationRevRef.current}|${expId ?? ''}|${effShape}`;
        if (!cachedTopologyRef.current || cachedTopologyRef.current.key !== topoKey) {
          cachedTopologyRef.current = {
            key: topoKey,
            ctx: buildFloorTopologyContext(
              roomSizeRef.current,
              snap.customizationExtra ?? null,
              expId,
              effShape
            ),
          };
        }
        const topology = cachedTopologyRef.current.ctx;

        h.tablesMgr?.sync({
          slots: snap.slots,
          isFurnitureUpgraded: snap.isFurnitureUpgraded,
          forceStylizedTables: snap.forceStylizedTables,
          selectedSlotIndex: snap.selectedSlotIndex,
          hoveredSlotIndex: snap.hoveredSlotIndex,
          elapsedSec,
          topology,
          dropHighlight: snap.dropHighlight,
        });

        h.seatingStylesMgr?.sync(
          snap.slots,
          snap.customizationExtra?.tableStylesBySlot,
          usePbrLightingRef.current,
          topology,
          customizationRevRef.current
        );

        h.customExtrasMgr?.sync(
          snap.customizationExtra?.elevationZones ?? [],
          snap.customizationExtra?.customProps ?? [],
          usePbrLightingRef.current,
          customizationRevRef.current
        );

        h.stationsMgr?.sync({
          roomSize: roomSizeRef.current,
          layoutRev: roomLayoutRevRef.current * 1000 + customizationRevRef.current,
          topology,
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

        h.patioAwningMgr?.sync({
          hasIndoorPatio: Boolean(snap.hasIndoorPatio),
          patioWeather: snap.patioWeather ?? 'CLEAR',
          awningExtendedSec: snap.awningExtendedSec ?? 0,
          awningCooldownSec: snap.awningCooldownSec ?? 0,
          elapsedSec,
        });

        h.people2DMgr?.sync({
          visible: snap.peopleMode === '2D' && !snap.hideActors,
          roomSize: roomSizeRef.current,
          topology,
          slots: snap.slots,
          waitingQueue: snap.waitingQueue,
          waitingSlotY: snap.waitingSlotY,
          server: snap.server,
          chef: snap.chef,
          stylistAvailable: snap.stylistAvailable,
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
          visible: snap.peopleMode === '3D' && !snap.hideActors,
          roomSize: roomSizeRef.current,
          topology,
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
      const h = handlesRef.current;
      h.people2DMgr?.dispose();
      h.people3DMgr?.dispose();
      h.patioAwningMgr?.dispose();
      h.stationsMgr?.dispose();
      h.customExtrasMgr?.dispose();
      h.seatingStylesMgr?.dispose();
      h.tablesMgr?.dispose();
      h.archProps?.dispose();
      h.room?.dispose();
      h.mats?.dispose();
      handlesRef.current = {
        mats: null,
        room: null,
        archProps: null,
        tablesMgr: null,
        seatingStylesMgr: null,
        customExtrasMgr: null,
        stationsMgr: null,
        patioAwningMgr: null,
        people3DMgr: null,
        people2DMgr: null,
      };
      pbrRig.dispose();
      pbrRigRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      sceneRef.current = null;
      lockedRenderCamRef.current = null;
    };
  }, [canvasMountRef, orbitCameraRef, sceneSnapshotRef]);

  // 2. Rebuild World-Themed Pool, Tables, Stations & People Managers ONLY when Theme Changes
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer) return;

    const theme = bonusThemeId
      ? getDioramaThemeById(bonusThemeId)
      : getDioramaThemeForWorld(worldNumber);
    scene.background = new THREE.Color(theme.exterior.backdropTop);

    const h = handlesRef.current;
    if (h.people2DMgr) {
      scene.remove(h.people2DMgr.group);
      h.people2DMgr.dispose();
    }
    if (h.people3DMgr) {
      scene.remove(h.people3DMgr.group);
      h.people3DMgr.dispose();
    }
    if (h.patioAwningMgr) {
      scene.remove(h.patioAwningMgr.group);
      h.patioAwningMgr.dispose();
    }
    if (h.stationsMgr) {
      scene.remove(h.stationsMgr.group);
      h.stationsMgr.dispose();
    }
    if (h.tablesMgr) {
      scene.remove(h.tablesMgr.group);
      h.tablesMgr.dispose();
    }
    h.mats?.dispose();

    const mats = createWorld1MaterialPool(theme);
    const tablesMgr = buildWorld1TablesManager(
      mats,
      theme,
      renderer.capabilities.getMaxAnisotropy()
    );
    const stationsMgr = buildWorld1Stations(mats, theme);
    const patioAwningMgr = buildWorld11PatioAndAwning3D(mats);
    const people3DMgr = buildWorld1People3D(mats);
    const people2DMgr = buildWorld1People2DBillboards(
      mats,
      renderer.capabilities.getMaxAnisotropy()
    );

    scene.add(tablesMgr.group);
    scene.add(stationsMgr.group);
    scene.add(patioAwningMgr.group);
    scene.add(people3DMgr.group);
    scene.add(people2DMgr.group);

    h.mats = mats;
    h.tablesMgr = tablesMgr;
    h.stationsMgr = stationsMgr;
    h.patioAwningMgr = patioAwningMgr;
    h.people3DMgr = people3DMgr;
    h.people2DMgr = people2DMgr;

    return () => {
      if (h.people2DMgr === people2DMgr) {
        scene.remove(people2DMgr.group);
        people2DMgr.dispose();
        h.people2DMgr = null;
      }
      if (h.people3DMgr === people3DMgr) {
        scene.remove(people3DMgr.group);
        people3DMgr.dispose();
        h.people3DMgr = null;
      }
      if (h.patioAwningMgr === patioAwningMgr) {
        scene.remove(patioAwningMgr.group);
        patioAwningMgr.dispose();
        h.patioAwningMgr = null;
      }
      if (h.stationsMgr === stationsMgr) {
        scene.remove(stationsMgr.group);
        stationsMgr.dispose();
        h.stationsMgr = null;
      }
      if (h.tablesMgr === tablesMgr) {
        scene.remove(tablesMgr.group);
        tablesMgr.dispose();
        h.tablesMgr = null;
      }
      if (h.mats === mats) {
        mats.dispose();
        h.mats = null;
      }
    };
  }, [worldNumber, bonusThemeId]);

  // 3. Granular Room Shell & Arch Props Rebuild (NO WebGLRenderer or PMREM teardown!)
  const liveFloorBakeKey = getFloorTextureBakeKey(waitingSlotY);
  const liveRoomDimsKey = liveFloorBakeKey.split('|')[0] ?? '';
  const [debouncedRoomDimsKey, setDebouncedRoomDimsKey] = useState(liveRoomDimsKey);
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedRoomDimsKey(liveRoomDimsKey), 80);
    return () => window.clearTimeout(t);
  }, [liveRoomDimsKey]);

  useEffect(() => {
    const scene = sceneRef.current;
    const mats = handlesRef.current.mats;
    if (!scene || !mats) return;

    const theme = bonusThemeId
      ? getDioramaThemeById(bonusThemeId)
      : getDioramaThemeForWorld(worldNumber);

    const h = handlesRef.current;
    if (h.room) {
      scene.remove(h.room.group);
      h.room.dispose();
    }
    if (h.archProps) {
      scene.remove(h.archProps.group);
      h.archProps.dispose();
    }

    const room = buildWorld1RoomShell(mats, theme, {
      roomSize,
      customShape,
      usePbrLighting,
    });
    scene.add(room.group);
    h.room = room;

    const archProps = buildWorld1ArchProps(mats, theme, {
      roomSize,
      customShape,
    });
    archProps.group.visible = !isExperimental;
    scene.add(archProps.group);
    h.archProps = archProps;

    return () => {
      if (h.room === room) {
        scene.remove(room.group);
        room.dispose();
        h.room = null;
      }
      if (h.archProps === archProps) {
        scene.remove(archProps.group);
        archProps.dispose();
        h.archProps = null;
      }
    };
  }, [
    worldNumber,
    bonusThemeId,
    roomSize,
    customShape,
    usePbrLighting,
    isExperimental,
    debouncedRoomDimsKey,
  ]);

  // 4. Apply PBR lighting config live whenever lighting mood/sliders/shadows/experimental world change
  useEffect(() => {
    const rig = pbrRigRef.current;
    if (!rig) return;
    const theme = bonusThemeId
      ? getDioramaThemeById(bonusThemeId)
      : getDioramaThemeForWorld(worldNumber);
    const baseLighting = customizationExtra?.lighting ?? createDefaultRoomLighting('DEFAULT');
    const resolvedConfig =
      isExperimental && baseLighting.preset === 'DEFAULT' && bonusThemeId
        ? {
            ...createDefaultRoomLighting(getDefaultLightingMoodForExperimentalWorld(bonusThemeId)),
            enableShadows: baseLighting.enableShadows,
          }
        : baseLighting;

    rig.applyConfig(resolvedConfig, {
      isExperimental,
      isSoftwareGl: IS_SOFTWARE_GL,
      isOutage: Boolean(sceneSnapshotRef.current?.electricityOutage),
      fallbackBackdropHex: theme.exterior.backdropTop,
    });
  }, [
    worldNumber,
    bonusThemeId,
    isExperimental,
    customizationExtra,
    customizationRev,
    roomSize,
    sceneSnapshotRef,
  ]);

  // 5. Re-bake SVG floor/carpet/wall textures when world, roomSize, upgrade tier, or floor-baked decor zones change
  const [debouncedFloorBakeKey, setDebouncedFloorBakeKey] = useState(() =>
    getFloorTextureBakeKey(waitingSlotY)
  );
  const [debouncedWaitingSlotY, setDebouncedWaitingSlotY] = useState(waitingSlotY);
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedWaitingSlotY(waitingSlotY);
      setDebouncedFloorBakeKey(liveFloorBakeKey);
    }, 120);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveFloorBakeKey, roomLayoutRev]);

  useEffect(() => {
    const room = handlesRef.current.room;
    const renderer = rendererRef.current;
    if (!room || !renderer) return;
    const theme = bonusThemeId
      ? getDioramaThemeById(bonusThemeId)
      : getDioramaThemeForWorld(worldNumber);
    return bakeWorld1RoomTextures({
      theme,
      roomSize,
      materials: room.materials,
      isFloorUpgraded,
      isCarpetUpgraded,
      isDecorUpgraded,
      waitingSlotY: debouncedWaitingSlotY,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      onTextureApplied: () => {},
    });
  }, [
    worldNumber,
    bonusThemeId,
    roomSize,
    customShape,
    usePbrLighting,
    isFloorUpgraded,
    isCarpetUpgraded,
    isDecorUpgraded,
    debouncedWaitingSlotY,
    debouncedFloorBakeKey,
  ]);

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
