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
import { applyStoryXRayFadeToScene } from './stageStoryXRayHelper';
import {
  resolveDefaultFloorSwatchId,
  scheduleGpuFenceFrame,
  stepOrbitKeyboardPan,
  syncStageWallPanelsAndCutaways,
} from './stageTickHelpers';
import { ActiveStageHandles, IS_SOFTWARE_GL, World1LiveSceneSnapshot } from './stageTypes';

export interface StartStageTickLoopParams {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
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

  const tick = () => {
    if (disposed) return;
    const elapsedSec = (performance.now() - startMs) * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, elapsedSec - prevElapsedSec));
    prevElapsedSec = elapsedSec;
    const snap = sceneSnapshotRef.current;
    const cam = allowOrbitRef.current ? orbitCameraRef.current : lockedRenderCam;
    const h = handlesRef.current;

    if (allowOrbitRef.current) {
      stepOrbitKeyboardPan(controls, cam, dt, onOrbitChangeRef.current);
    }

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
        maxAnisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
      });

      if (!isExperimentalRef.current) {
        h.archProps?.update({
          isDecorUpgraded: snap.isDecorUpgraded,
          doorOpen: liveHasMoreCustomers || liveWaiting.length > 0,
          isOutage: liveOutage,
          elapsedSec,
        });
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

      const floorSlabs = snap.customizationExtra
        ? resolveCanonicalFloorSlabs(snap.customizationExtra)
        : undefined;
      const defaultFloorSwatchId = resolveDefaultFloorSwatchId(
        theme,
        worldNumberRef.current,
        Boolean(isFloorUpgradedRef?.current)
      );
      const latestDims = h.room?.getLatestDims?.() ?? h.room?.dims ?? null;

      h.customExtrasMgr?.sync(
        snap.customizationExtra?.elevationZones ?? [],
        snap.customizationExtra?.customProps ?? [],
        usePbrLightingRef.current,
        customizationRevRef.current,
        snap.customizationExtra?.floorZones ?? [],
        snap.customizationExtra?.zonePortals ?? [],
        snap.customizationExtra?.activeMaterials,
        {
          leftX: topology.leftX,
          rightX: topology.rightX,
          topY: topology.topY,
          botY: topology.botY,
        },
        snap.customizationExtra?.wallPanels,
        { floorSlabs, defaultFloorSwatchId }
      );

      h.stairsMgr?.sync(snap.customizationExtra?.staircases, usePbrLightingRef.current);
      h.fencesMgr?.sync(snap.customizationExtra?.fences, usePbrLightingRef.current, elapsedSec);

      const shadowEnabledByConfig = snap.customizationExtra?.lighting?.enableShadows !== false;
      h.shadowCatcherMgr?.sync({
        active: !usePbrLightingRef.current && !isExperimentalRef.current && shadowEnabledByConfig,
        dims: latestDims,
        elevationZones: snap.customizationExtra?.elevationZones,
        floorSlabs,
        casterGroups: [
          h.tablesMgr?.group,
          h.stationsMgr?.group,
          h.customExtrasMgr?.group,
          h.stairsMgr?.group,
          h.fencesMgr?.group,
          wallPanelsMgr?.group,
        ],
      });

      if (h.room?.materials) {
        // Cross-world floor swatches swap the baked texture in bakeWorld1RoomTextures,
        // so keep material color neutral white to preserve crisp pattern colors.
        h.room.materials.floorMat.color.setHex(0xffffff);
      }

      const editorStore = editorInteractionStoreRef?.current ?? null;
      const editorStoreState = editorStore?.getState() ?? null;
      const liveEditorGhost = snap.tableEditorMode ? editorStoreState?.liveGhost ?? null : null;
      const liveEditorTactileFx = editorStoreState?.tactileFx ?? snap.editorTactileFx ?? null;
      const liveEditorDragGuides = editorStore
        ? editorStore.getActiveDragGuides()
        : snap.editorDragGuides ?? null;

      if (h.ghostPreviewMgr) {
        if (liveEditorGhost && liveEditorGhost.visible) {
          h.ghostPreviewMgr.update(liveEditorGhost, elapsedSec);
        } else {
          h.ghostPreviewMgr.group.visible = false;
        }
      }

      h.tactileFxMgr?.ingestEvent(liveEditorTactileFx, elapsedSec);
      h.tactileFxMgr?.update(dt, elapsedSec, liveEditorDragGuides, latestDims);

      applyStoryXRayFadeToScene({
        active: Boolean(snap.tableEditorMode),
        activeStoryElevY: editorStoreState?.activeStoryElevY ?? 0,
        storyXRayFade: Boolean(editorStoreState?.storyXRayFade),
        groups: [h.customExtrasMgr?.group, h.stairsMgr?.group, wallPanelsMgr?.group],
      });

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

      h.tactileFxMgr?.applyTargetTransforms(
        h.tablesMgr?.group,
        h.customExtrasMgr?.group,
        elapsedSec,
        liveEditorDragGuides,
        Boolean(snap.tableEditorMode),
        {
          stationsGroup: h.stationsMgr?.group,
          archPropsGroup: h.archProps?.group,
          floorZonesGroup: h.floorZones?.group,
          wallPanelsGroup: wallPanelsMgr?.group,
          stairsGroup: h.stairsMgr?.group,
          fencesGroup: h.fencesMgr?.group,
        }
      );

      h.shapeOutlineMgr?.sync({
        active: Boolean(snap.tableEditorMode),
        hoveredTargetKey: liveEditorDragGuides?.hoveredTargetKey ?? null,
        selectedTargetKey: liveEditorDragGuides?.selectedTargetKey ?? null,
        dt,
        elapsedSec,
        groups: {
          tablesGroup: h.tablesMgr?.group,
          extrasGroup: h.customExtrasMgr?.group,
          stationsGroup: h.stationsMgr?.group,
          archPropsGroup: h.archProps?.group,
          floorZonesGroup: h.floorZones?.group,
          wallPanelsGroup: wallPanelsMgr?.group,
          stairsGroup: h.stairsMgr?.group,
          fencesGroup: h.fencesMgr?.group,
        },
      });

      const activeCursorSpec =
        snap.tableEditorMode && !editorStoreState?.overHud
          ? editorStoreState?.cursor3D ?? editorStoreState?.hoverArrow3D ?? null
          : null;
      h.hoverArrowsMgr?.sync(
        activeCursorSpec,
        elapsedSec,
        cam,
        renderer.domElement,
        dt
      );

      h.patioAwningMgr?.sync({
        hasIndoorPatio: Boolean(liveSim ? liveSim.hasIndoorPatio : snap.hasIndoorPatio),
        patioWeather: livePatioWeather,
        awningExtendedSec: liveAwningExt,
        awningCooldownSec: liveAwningCd,
        elapsedSec,
      });

      // Hide all actors (waiters, chefs, customers, stylist) cleanly while editing the room
      const actorsVisible = !snap.hideActors && !snap.tableEditorMode;
      h.people2DMgr?.sync({
        visible: snap.peopleMode === '2D' && actorsVisible,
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
        visible: snap.peopleMode === '3D' && actorsVisible,
        roomSize: roomSizeRef.current,
        topology,
        slots: liveSlots,
        waitingQueue: liveWaiting,
        waitingSlotY: snap.waitingSlotY,
        server: liveServer,
        chef: liveChef,
        stylistAvailable: liveStylistAvail,
        showAllStations: snap.showAllStations,
        elapsedSec,
      });
    }

    renderer.render(scene, cam);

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

  timerId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(timerId);
    window.clearTimeout(timerId);
  };
}
