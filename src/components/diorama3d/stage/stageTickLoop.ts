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
import { getActive3DRoomDims, WORLD1_CANON_CX, WORLD1_CANON_CY } from '../world1CameraMath';
import { World1WallPanelsHandle } from '../world1WallPanelsBuilder';
import { seedDefaultWallPanels } from '../../../utils/editor/wallFixtureAttachment';
import { solveAutoWallArchways } from '../../../utils/editor/wallOpeningSolver';
import { PbrLightingRigHandle } from '../pbrLightingRig';
import type { FloorSimStore } from '../../../state/floorSimStore';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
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
      const ctrlData = (controls as unknown as {
        userData?: { heldPanKeys?: Set<string>; tableEditorModeRef?: React.RefObject<boolean> };
      }).userData;
      const heldKeys = ctrlData?.heldPanKeys;
      let pannedByKey = false;
      if (heldKeys && heldKeys.size > 0 && ctrlData?.tableEditorModeRef?.current) {
        const fwd = new THREE.Vector3();
        cam.getWorldDirection(fwd);
        fwd.y = 0;
        if (fwd.lengthSq() > 1e-4) fwd.normalize();
        const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
        const dist = Math.max(400, cam.position.distanceTo(controls.target));
        const speed = dist * 0.72 * dt;
        const delta = new THREE.Vector3();
        if (heldKeys.has('w') || heldKeys.has('arrowup')) delta.addScaledVector(fwd, speed);
        if (heldKeys.has('s') || heldKeys.has('arrowdown')) delta.addScaledVector(fwd, -speed);
        if (heldKeys.has('d') || heldKeys.has('arrowright')) delta.addScaledVector(right, speed);
        if (heldKeys.has('a') || heldKeys.has('arrowleft')) delta.addScaledVector(right, -speed);
        if (delta.lengthSq() > 0) {
          cam.position.add(delta);
          controls.target.add(delta);
          pannedByKey = true;
        }
      }
      const moved = controls.update();
      if (moved || pannedByKey) {
        cam.updateMatrixWorld(true);
        onOrbitChangeRef.current();
      }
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

      const wallPanelsMgr = h.room?.group.userData.wallPanelsMgr as
        | World1WallPanelsHandle
        | undefined;
      if (wallPanelsMgr && h.room) {
        const activeExtra = snap.customizationExtra ?? null;
        const isIndoorShell = !isExperimentalRef.current && theme.layoutMode !== 'OPEN_AIR';
        const dims = h.room.dims ?? getActive3DRoomDims(roomSizeRef.current, activeCustomLayout);
        const hasCustomWallPanels = activeExtra?.wallPanels !== undefined;
        h.room.group.userData.hasCustomWallPanels = hasCustomWallPanels;
        h.room.group.userData.wallTheme = theme;
        h.room.group.userData.activeWallMatId = activeExtra?.activeMaterials?.wall ?? null;
        h.room.group.userData.activeTrimMatId = activeExtra?.activeMaterials?.trim ?? null;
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
        wallPanelsMgr.sync({
          panels,
          theme,
          activeWallMaterialId: activeExtra?.activeMaterials?.wall ?? null,
          activeTrimMaterialId: activeExtra?.activeMaterials?.trim ?? null,
          autoOpeningsByWallId,
          usePbr: usePbrLightingRef.current,
          maxAnisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
        });
        if (!h.room.updateWallCutaways) {
          wallPanelsMgr.updateWallCutaways(
            cam,
            allowOrbitRef.current,
            dt,
            dims.centerX - WORLD1_CANON_CX,
            dims.centerY - WORLD1_CANON_CY
          );
        }
      }
      h.room?.updateWallCutaways?.(cam, allowOrbitRef.current, dt);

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
        snap.customizationExtra?.activeMaterials,
        {
          leftX: topology.leftX,
          rightX: topology.rightX,
          topY: topology.topY,
          botY: topology.botY,
        },
        snap.customizationExtra?.wallPanels
      );

      h.stairsMgr?.sync(snap.customizationExtra?.staircases, usePbrLightingRef.current);
      h.fencesMgr?.sync(snap.customizationExtra?.fences, usePbrLightingRef.current, elapsedSec);

      const shadowEnabledByConfig = snap.customizationExtra?.lighting?.enableShadows !== false;
      h.shadowCatcherMgr?.sync({
        active: !usePbrLightingRef.current && !isExperimentalRef.current && shadowEnabledByConfig,
        dims: h.room?.dims ?? null,
        elevationZones: snap.customizationExtra?.elevationZones,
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
        // Cross-world floor & wall swatches swap the actual baked texture in bakeWorld1RoomTextures,
        // so keep material colors neutral white to preserve crisp pattern colors.
        h.room.materials.floorMat.color.setHex(0xffffff);
        h.room.materials.backWallMat.color.setHex(0xffffff);
        h.room.materials.leftWallMat.color.setHex(0xffffff);
        h.room.materials.rightWallMat.color.setHex(0xffffff);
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
      h.tactileFxMgr?.update(dt, elapsedSec, liveEditorDragGuides, h.room?.dims ?? null);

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
      if (wallPanelsMgr && h.stationsMgr?.group) {
        h.stationsMgr.group.traverse((child) => {
          if (child.userData?.editorKey !== 'station:electricity' || !child.visible) return;
          const cx = child.position.x + WORLD1_CANON_CX;
          const cy = child.position.z + WORLD1_CANON_CY;
          if (wallPanelsMgr.getWallCutawayScaleAt(cx, cy) < 0.68) {
            child.visible = false;
          }
        });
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
          wallPanelsGroup: (h.room?.group.userData.wallPanelsMgr as World1WallPanelsHandle | undefined)
            ?.group,
          stairsGroup: h.stairsMgr?.group,
          fencesGroup: h.fencesMgr?.group,
        }
      );

      h.shapeOutlineMgr?.sync({
        active: Boolean(snap.tableEditorMode),
        hoveredTargetKey: liveEditorDragGuides?.hoveredTargetKey ?? null,
        selectedTargetKey: liveEditorDragGuides?.selectedTargetKey ?? null,
        groups: {
          tablesGroup: h.tablesMgr?.group,
          extrasGroup: h.customExtrasMgr?.group,
          stationsGroup: h.stationsMgr?.group,
          archPropsGroup: h.archProps?.group,
          floorZonesGroup: h.floorZones?.group,
          wallPanelsGroup: (h.room?.group.userData.wallPanelsMgr as World1WallPanelsHandle | undefined)
            ?.group,
          stairsGroup: h.stairsMgr?.group,
          fencesGroup: h.fencesMgr?.group,
        },
      });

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
