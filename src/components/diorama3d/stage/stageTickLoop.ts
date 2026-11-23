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
import { syncArchPropsDecorZones } from '../world1DecorZoneSync';
import { PbrLightingRigHandle } from '../pbrLightingRig';
import type { FloorSimStore } from '../../../state/floorSimStore';
import { getCrossWorldMaterialById } from '../../../utils/editor/crossWorldMaterials';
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
    cachedTopologyRef,
  } = params;

  let disposed = false;
  let timerId = 0;
  const startMs = performance.now();
  let prevElapsedSec = 0;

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
    const dt = Math.min(0.05, Math.max(0.001, elapsedSec - prevElapsedSec));
    prevElapsedSec = elapsedSec;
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
      const liveSim = floorSimStoreRef?.current?.getState();
      const liveSlots = liveSim ? liveSim.slots : snap.slots;
      const liveWaiting = liveSim ? liveSim.waitingQueue : snap.waitingQueue;
      const liveServer = liveSim ? liveSim.server : snap.server;
      const liveChef = liveSim ? liveSim.chef : snap.chef;
      const livePassSlots = liveSim ? liveSim.passSlots : snap.passSlots;
      const liveOutage = liveSim ? liveSim.electricityOutage : snap.electricityOutage;
      const liveCoolerReady = liveSim ? liveSim.coolerReady : snap.coolerReady;
      const livePodiumActiveSec = liveSim ? liveSim.podiumActiveSec : snap.podiumActiveSec;
      const liveVinylActiveSec = liveSim ? liveSim.vinylActiveSec : snap.vinylActiveSec;
      const liveStylistAvail = liveSim ? liveSim.stylistAvailable : snap.stylistAvailable;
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
      h.room?.updateWallCutaways?.(cam, allowOrbitRef.current, dt);

      if (!isExperimentalRef.current) {
        h.archProps?.update({
          isDecorUpgraded: snap.isDecorUpgraded,
          doorOpen: liveHasMoreCustomers || liveWaiting.length > 0,
          isOutage: liveOutage,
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
          isExperimentalRef.current,
          activeCustomLayout
        );
      }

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

      h.seatingStylesMgr?.sync(
        liveSlots,
        snap.customizationExtra?.tableStylesBySlot,
        usePbrLightingRef.current,
        topology,
        customizationRevRef.current
      );

      h.customExtrasMgr?.sync(
        snap.customizationExtra?.elevationZones ?? [],
        snap.customizationExtra?.customProps ?? [],
        usePbrLightingRef.current,
        customizationRevRef.current,
        snap.customizationExtra?.floorZones ?? [],
        snap.customizationExtra?.zonePortals ?? [],
        snap.customizationExtra?.activeMaterials
      );

      if (h.room?.materials) {
        // Cross-world floor & wall swatches swap the actual baked texture in bakeWorld1RoomTextures,
        // so keep material colors neutral white to preserve crisp pattern colors.
        h.room.materials.floorMat.color.setHex(0xffffff);
        h.room.materials.backWallMat.color.setHex(0xffffff);
        h.room.materials.leftWallMat.color.setHex(0xffffff);
        h.room.materials.rightWallMat.color.setHex(0xffffff);
      }

      h.ghostPreviewMgr?.update(
        snap.editorGhost ?? {
          visible: false,
          x: 0,
          y: 0,
          elevationY: 0,
          w: 60,
          d: 60,
          valid: true,
        },
        elapsedSec
      );

      h.tactileFxMgr?.ingestEvent(snap.editorTactileFx, elapsedSec);
      h.tactileFxMgr?.update(dt, elapsedSec, snap.editorDragGuides, h.room?.dims ?? null);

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

      h.tactileFxMgr?.applyTargetTransforms(
        h.tablesMgr?.group,
        h.customExtrasMgr?.group,
        elapsedSec,
        snap.editorDragGuides,
        Boolean(snap.tableEditorMode),
        {
          stationsGroup: h.stationsMgr?.group,
          archPropsGroup: h.archProps?.group,
          floorZonesGroup: h.floorZones?.group,
        }
      );

      h.patioAwningMgr?.sync({
        hasIndoorPatio: Boolean(liveSim ? liveSim.hasIndoorPatio : snap.hasIndoorPatio),
        patioWeather: livePatioWeather,
        awningExtendedSec: liveAwningExt,
        awningCooldownSec: liveAwningCd,
        elapsedSec,
      });

      h.people2DMgr?.sync({
        visible: snap.peopleMode === '2D' && !snap.hideActors,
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
        visible: snap.peopleMode === '3D' && !snap.hideActors,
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
  };
}
