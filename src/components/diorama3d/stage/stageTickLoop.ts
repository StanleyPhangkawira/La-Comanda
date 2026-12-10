import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  Diorama2DThemeId,
  getDioramaThemeById,
  getDioramaThemeForWorld,
} from '../../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type { CustomRoomShape } from '../../../utils/roomCustomizationTypes';
import {
  buildFloorTopologyContext,
  FloorTopologyContext,
  isExperimentalWorldThemeId,
} from '../../../engine/floorTopology';
import { resolveCanonicalFloorSlabs } from '../../../utils/editor/floorSlabModel';
import { syncArchPropsDecorZones } from '../world1DecorZoneSync';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from '../world1CameraMath';
import { PbrLightingRigHandle } from '../pbrLightingRig';
import type { FloorSimStore } from '../../../state/floorSimStore';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import {
  syncStageEditorPostFrame,
  syncStageEditorPreFrame,
} from './stageEditorSyncHelper';
import {
  resolveDefaultFloorSwatchId,
  scheduleGpuFenceFrame,
  stepOrbitKeyboardPan,
  syncStageWallPanelsAndCutaways,
} from './stageTickHelpers';
import { ActiveStageHandles, IS_SOFTWARE_GL, World1LiveSceneSnapshot } from './stageTypes';
import type { StagePostProcessingHandle } from './stagePostProcessing';
import { createRoomLookLiveTracker } from '../roomLookLiveApplier';

export interface StartStageTickLoopParams {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  postProcessing?: StagePostProcessingHandle | null;
  lockedRenderCam: THREE.PerspectiveCamera;
  orbitCameraRef: React.RefObject<THREE.PerspectiveCamera>;
  controls: OrbitControls;
  pbrRig: PbrLightingRigHandle;
  allowOrbitRef: React.RefObject<boolean>;
  onOrbitChangeRef: React.RefObject<() => void>;
  sceneSnapshotRef: React.RefObject<World1LiveSceneSnapshot>;
  floorSimStoreRef?: React.RefObject<FloorSimStore | null>;
  editorInteractionStoreRef?: React.RefObject<RoomEditorInteractionStore | null>;
  handlesRef: React.RefObject<ActiveStageHandles>;
  roomSizeRef: React.RefObject<DioramaRoomSize>;
  customRoomLayoutRef: React.RefObject<CustomRoomLayout | null>;
  roomLayoutRevRef: React.RefObject<number>;
  customizationRevRef: React.RefObject<number>;
  isExperimentalRef: React.RefObject<boolean>;
  usePbrLightingRef: React.RefObject<boolean>;
  bonusThemeIdRef: React.RefObject<Diorama2DThemeId | null>;
  worldNumberRef: React.RefObject<number>;
  customShapeRef: React.RefObject<CustomRoomShape | null>;
  isFloorUpgradedRef?: React.RefObject<boolean>;
  cachedTopologyRef: React.RefObject<{ key: string; ctx: FloorTopologyContext } | null>;
}

/**
 * Starts the 60fps Three.js stage tick & render loop with GPU-fence throttling on Software WebGL.
 */
export function startStageTickLoop(params: StartStageTickLoopParams): () => void {
  const {
    scene,
    renderer,
    postProcessing,
    lockedRenderCam,
    orbitCameraRef,
    controls,
    pbrRig,
    allowOrbitRef,
    onOrbitChangeRef,
    sceneSnapshotRef,
    floorSimStoreRef,
    editorInteractionStoreRef,
    handlesRef,
    roomSizeRef,
    customRoomLayoutRef,
    roomLayoutRevRef,
    customizationRevRef,
    isExperimentalRef,
    usePbrLightingRef,
    bonusThemeIdRef,
    worldNumberRef,
    customShapeRef,
    isFloorUpgradedRef,
    cachedTopologyRef,
  } = params;

  let disposed = false;
  let timerId = 0;
  const startMs = performance.now();
  let prevElapsedSec = 0;
  const cachedMaxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const lookTracker = createRoomLookLiveTracker();
  let cachedFloorSlabsKey = '';
  let cachedFloorSlabs: ReturnType<typeof resolveCanonicalFloorSlabs> | undefined;
  let lastArchDecorKey = '';
  let lastEditorActive = false;
  let prevServerX = Number.NaN;
  let prevServerY = Number.NaN;
  let prevServerDir = '';
  let prevChefX = Number.NaN;
  let prevChefY = Number.NaN;
  let prevDragSig = '';
  const sharedCasterGroups: Array<THREE.Object3D | null | undefined> = [
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ];
  const sharedTopologyBounds = { leftX: 0, rightX: 0, topY: 0, botY: 0 };

  const tick = () => {
    if (disposed) return;
    if (typeof document !== 'undefined' && document.hidden) {
      timerId = 0;
      return;
    }
    const elapsedSec = (performance.now() - startMs) * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, elapsedSec - prevElapsedSec));
    prevElapsedSec = elapsedSec;
    const snap = sceneSnapshotRef.current;
    const cam = allowOrbitRef.current ? orbitCameraRef.current : lockedRenderCam;
    const h = handlesRef.current;

    if (allowOrbitRef.current) {
      stepOrbitKeyboardPan(controls, cam, dt, onOrbitChangeRef.current);
    }

    let frameOutage = false;
    let hasRealTime3DMovers = false;
    if (snap) {
      const liveSim = floorSimStoreRef?.current?.getState();
      const liveSlots =
        snap.isStartingPeriod && snap.showingPrevLayout
          ? snap.slots
          : liveSim
          ? liveSim.slots
          : snap.slots;
      const liveWaiting = liveSim ? liveSim.waitingQueue : snap.waitingQueue;
      const liveServer = liveSim ? liveSim.server : snap.server;
      const liveChef = liveSim ? liveSim.chef : snap.chef;
      const livePassSlots = liveSim ? liveSim.passSlots : snap.passSlots;
      const liveOutage = liveSim ? liveSim.electricityOutage : snap.electricityOutage;
      frameOutage = liveOutage;
      const liveCoolerReady = liveSim ? liveSim.coolerReady : snap.coolerReady;
      const livePodiumActiveSec = liveSim ? liveSim.podiumActiveSec : snap.podiumActiveSec;
      const liveVinylActiveSec = liveSim ? liveSim.vinylActiveSec : snap.vinylActiveSec;
      const liveStylistAvail = snap.isStartingPeriod
        ? snap.stylistAvailable
        : liveSim
        ? liveSim.stylistAvailable
        : snap.stylistAvailable;
      const livePhoneCall = liveSim ? liveSim.activePhoneCall : snap.activePhoneCall;
      const livePackaging = liveSim ? liveSim.packagingSlot : snap.packagingSlot;
      const livePatioWeather = liveSim ? liveSim.patioWeather : snap.patioWeather ?? 'CLEAR';
      const liveAwningExt = liveSim ? liveSim.awningExtendedSec : snap.awningExtendedSec ?? 0;
      const liveAwningCd = liveSim ? liveSim.awningCooldownSec : snap.awningCooldownSec ?? 0;
      const liveHasMoreCustomers = liveSim
        ? liveSim.pendingParties.length > 0 || liveSim.pendingPhoneCalls > 0
        : snap.hasMoreCustomers;

      const activeCustomLayout = customRoomLayoutRef.current;
      pbrRig.update(elapsedSec, liveOutage);
      h.room?.updateOpenAir?.(elapsedSec, liveOutage);

      const expId = isExperimentalWorldThemeId(bonusThemeIdRef.current)
        ? bonusThemeIdRef.current
        : null;
      const theme = bonusThemeIdRef.current
        ? getDioramaThemeById(bonusThemeIdRef.current)
        : getDioramaThemeForWorld(worldNumberRef.current);

      const effShape = customShapeRef.current ?? theme.roomShape;
      const topoKey = `${roomSizeRef.current}|${roomLayoutRevRef.current}|${customizationRevRef.current}|${expId ?? ''}|${effShape}`;
      if (!cachedTopologyRef.current || cachedTopologyRef.current.key !== topoKey) {
        cachedTopologyRef.current = {
          key: topoKey,
          ctx: buildFloorTopologyContext(
            roomSizeRef.current,
            snap.customizationExtra ?? null,
            expId,
            effShape,
            activeCustomLayout,
            { roomShape: effShape, experimentalWorldId: expId }
          ),
        };
      }
      const topology = cachedTopologyRef.current.ctx;

      const wallPanelsMgr = syncStageWallPanelsAndCutaways({
        room: h.room,
        cam,
        allowOrbit: allowOrbitRef.current,
        dt,
        snap,
        theme,
        roomSize: roomSizeRef.current,
        activeCustomLayout,
        isExperimental: isExperimentalRef.current,
        topology,
        usePbr: usePbrLightingRef.current,
        maxAnisotropy: cachedMaxAnisotropy,
        layoutKey: topoKey,
      });

      if (!isExperimentalRef.current) {
        h.archProps?.update({
          isDecorUpgraded: snap.isDecorUpgraded,
          doorOpen: liveHasMoreCustomers || liveWaiting.length > 0,
          isOutage: liveOutage,
          elapsedSec,
        });
        const archDecorKey = `${topoKey}|${theme.id}|${snap.isDecorUpgraded ? 1 : 0}`;
        if (allowOrbitRef.current || archDecorKey !== lastArchDecorKey) {
          lastArchDecorKey = archDecorKey;
          syncArchPropsDecorZones(
            h.archProps?.group ?? null,
            roomSizeRef.current,
            theme,
            customShapeRef.current ?? null,
            snap.isDecorUpgraded,
            isExperimentalRef.current,
            activeCustomLayout,
            snap.customizationExtra?.wallPanels,
            wallPanelsMgr?.getWallCutawayScaleAt
          );
        }
      }

      h.tablesMgr?.sync({
        slots: liveSlots,
        isFurnitureUpgraded: snap.isFurnitureUpgraded,
        forceStylizedTables: snap.forceStylizedTables,
        selectedSlotIndex: snap.selectedSlotIndex,
        hoveredSlotIndex: snap.hoveredSlotIndex,
        elapsedSec,
        topology,
        dropHighlight: snap.dropHighlight,
      });

      const floorSlabsKey = snap.customizationExtra
        ? `${customizationRevRef.current}|${snap.customizationExtra.floorSlabs?.length ?? 0}|${snap.customizationExtra.elevationZones?.length ?? 0}`
        : '';
      if (floorSlabsKey !== cachedFloorSlabsKey) {
        cachedFloorSlabsKey = floorSlabsKey;
        cachedFloorSlabs = snap.customizationExtra
          ? resolveCanonicalFloorSlabs(snap.customizationExtra)
          : undefined;
      }
      const floorSlabs = cachedFloorSlabs;
      const defaultFloorSwatchId = resolveDefaultFloorSwatchId(
        theme,
        worldNumberRef.current,
        Boolean(isFloorUpgradedRef?.current)
      );
      const latestDims = h.room?.getLatestDims?.() ?? h.room?.dims ?? null;

      sharedTopologyBounds.leftX = topology.leftX;
      sharedTopologyBounds.rightX = topology.rightX;
      sharedTopologyBounds.topY = topology.topY;
      sharedTopologyBounds.botY = topology.botY;

      h.customExtrasMgr?.sync(
        snap.customizationExtra?.elevationZones ?? [],
        snap.customizationExtra?.customProps ?? [],
        usePbrLightingRef.current,
        customizationRevRef.current,
        snap.customizationExtra?.floorZones ?? [],
        snap.customizationExtra?.zonePortals ?? [],
        snap.customizationExtra?.activeMaterials,
        sharedTopologyBounds,
        snap.customizationExtra?.wallPanels,
        {
          floorSlabs,
          defaultFloorSwatchId,
          staircases: snap.customizationExtra?.staircases,
        }
      );

      h.stairsMgr?.sync(snap.customizationExtra?.staircases, usePbrLightingRef.current);
      h.fencesMgr?.sync(snap.customizationExtra?.fences, usePbrLightingRef.current, elapsedSec);

      const shadowEnabledByConfig = snap.customizationExtra?.lighting?.enableShadows !== false;
      sharedCasterGroups[0] = h.tablesMgr?.group;
      sharedCasterGroups[1] = h.stationsMgr?.group;
      sharedCasterGroups[2] = h.customExtrasMgr?.group;
      sharedCasterGroups[3] = h.stairsMgr?.group;
      sharedCasterGroups[4] = h.fencesMgr?.group;
      sharedCasterGroups[5] = wallPanelsMgr?.group;
      sharedCasterGroups[6] = h.people3DMgr?.group;
      h.shadowCatcherMgr?.sync({
        active: !usePbrLightingRef.current && !isExperimentalRef.current && shadowEnabledByConfig,
        dims: latestDims,
        elevationZones: snap.customizationExtra?.elevationZones,
        floorSlabs,
        casterGroups: sharedCasterGroups,
      });

      if (h.room?.materials && h.room.materials.floorMat.color.getHex() !== 0xffffff) {
        // Cross-world floor swatches swap the baked texture in bakeWorld1RoomTextures,
        // so keep material color neutral white to preserve crisp pattern colors.
        h.room.materials.floorMat.color.setHex(0xffffff);
      }

      const editorSyncParams = {
        snap,
        handles: h,
        editorStore: editorInteractionStoreRef?.current ?? null,
        wallPanelsMgr,
        latestDims,
        cam,
        domElement: renderer.domElement,
        dt,
        elapsedSec,
        lastEditorActive,
      };
      syncStageEditorPreFrame(editorSyncParams);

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
        isChefCooking: liveChef?.state === 'COOKING',
        passSlots: livePassSlots,
        selectedTrayId: snap.selectedTrayId,
        podiumActiveSec: livePodiumActiveSec,
        coolerReady: liveCoolerReady,
        isDrinkArmed: snap.isDrinkArmed,
        isDessertArmed: snap.isDessertArmed,
        isTapasArmed: snap.isTapasArmed,
        vinylActiveSec: liveVinylActiveSec,
        activePhoneCall: livePhoneCall,
        packagingSlot: livePackaging,
        electricityOutage: liveOutage,
        dt,
        elapsedSec,
      });

      // Hide wall-mounted electricity breaker box cleanly whenever its backing wall ducks on orbit
      const breakerGroup = h.stationsMgr?.breakerGroup;
      if (wallPanelsMgr && breakerGroup && breakerGroup.visible) {
        const cx = breakerGroup.position.x + WORLD1_CANON_CX;
        const cy = breakerGroup.position.z + WORLD1_CANON_CY;
        if (wallPanelsMgr.getWallCutawayScaleAt(cx, cy) < 0.68) {
          breakerGroup.visible = false;
        }
      }

      lastEditorActive = syncStageEditorPostFrame(editorSyncParams);

      h.patioAwningMgr?.sync({
        hasIndoorPatio: Boolean(liveSim ? liveSim.hasIndoorPatio : snap.hasIndoorPatio),
        patioWeather: livePatioWeather,
        awningExtendedSec: liveAwningExt,
        awningCooldownSec: liveAwningCd,
        elapsedSec,
      });

      // Hide all actors (waiters, chefs, customers, stylist) cleanly while editing the room.
      // In Stylized PBR mode, automatically showcase the redesigned 3D chibi characters!
      const actorsVisible = !snap.hideActors && !snap.tableEditorMode;
      const use3DCharacters = snap.peopleMode === '3D' || Boolean(h.mats?.stylizedPbr);
      h.people2DMgr?.sync({
        visible: !use3DCharacters && actorsVisible,
        roomSize: roomSizeRef.current,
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
        roomSize: roomSizeRef.current,
        topology,
        slots: liveSlots,
        waitingQueue: liveWaiting,
        waitingSlotY: snap.waitingSlotY,
        server: liveServer,
        chef: liveChef,
        stylistAvailable: liveStylistAvail,
        showAllStations: snap.showAllStations,
        activeDrag: snap.activeDrag,
        elapsedSec,
      });

      if (use3DCharacters && actorsVisible) {
        const svMoved =
          Math.abs(liveServer.x - prevServerX) > 0.05 ||
          Math.abs(liveServer.y - prevServerY) > 0.05 ||
          liveServer.direction !== prevServerDir ||
          (liveServer.activeTask !== null && liveServer.taskWaitSec <= 0 && liveServer.waypoints.length > 0);
        const chX = liveChef?.x ?? 0;
        const chY = liveChef?.y ?? 0;
        const chMoved =
          Math.abs(chX - prevChefX) > 0.05 ||
          Math.abs(chY - prevChefY) > 0.05 ||
          liveChef?.state === 'WALKING_TO_PASS' ||
          liveChef?.state === 'WALKING_TO_STOVE';
        const is3DDragActive =
          snap.activeDrag?.type === 'PARTY' || snap.activeDrag?.type === 'STYLIST';
        const dragSig = is3DDragActive
          ? `${snap.activeDrag!.type}|${Math.round(snap.activeDrag!.svgX)}|${Math.round(snap.activeDrag!.svgY)}|${
              snap.activeDrag!.type === 'PARTY' ? snap.activeDrag!.hoveredTableIdx ?? -1 : 0
            }`
          : '';
        const dragChanged = is3DDragActive || dragSig !== prevDragSig;
        const stylistDecorating = liveSlots.some(
          (s) => (s.decorSetupTimerSec ?? 0) > 0 || (s.decorFinishTimerSec ?? 0) > 0
        );
        hasRealTime3DMovers = svMoved || chMoved || dragChanged || stylistDecorating;
        prevServerX = liveServer.x;
        prevServerY = liveServer.y;
        prevServerDir = liveServer.direction;
        prevChefX = chX;
        prevChefY = chY;
        prevDragSig = dragSig;
      }
    }

    const enableStylizedBloom = Boolean(h.mats?.stylizedPbr && !isExperimentalRef.current);
    const has3DMovers = Boolean(
      snap && (snap.peopleMode === '3D' || h.mats?.stylizedPbr) && !snap.hideActors && !snap.tableEditorMode
    );
    lookTracker.syncFrame({
      scene,
      renderer,
      postProcessing,
      pbrRig,
      handles: h,
      isExperimental: isExperimentalRef.current,
      isOutage: frameOutage,
      dt,
      elapsedSec,
      layoutKey: lastArchDecorKey,
      hasDynamicMovers: has3DMovers,
      hasRealTimeMovers: has3DMovers && hasRealTime3DMovers,
    });
    if (postProcessing) {
      postProcessing.render(scene, cam, enableStylizedBloom, frameOutage);
    } else {
      renderer.render(scene, cam);
    }

    if (IS_SOFTWARE_GL) {
      scheduleGpuFenceFrame(
        renderer,
        () => disposed,
        (id) => {
          timerId = id;
        },
        tick
      );
    } else {
      timerId = window.requestAnimationFrame(tick);
    }
  };

  const onVisibilityChange = () => {
    if (disposed || typeof document === 'undefined') return;
    if (!document.hidden && timerId === 0) {
      prevElapsedSec = (performance.now() - startMs) * 0.001;
      timerId = window.requestAnimationFrame(tick);
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  timerId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    window.cancelAnimationFrame(timerId);
    window.clearTimeout(timerId);
  };
}
