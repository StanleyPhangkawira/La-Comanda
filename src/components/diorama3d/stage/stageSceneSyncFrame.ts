import * as THREE from 'three';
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
import { buildWorld11PatioAndAwning3D } from '../world11PatioAndAwning3D';
import { enablePbrShadowsOnHierarchy } from '../world1StylizedPbr';
import type { PbrLightingRigHandle } from '../pbrLightingRig';
import type { FloorSimStore } from '../../../state/floorSimStore';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import {
  syncStageEditorPostFrame,
  syncStageEditorPreFrame,
} from './stageEditorSyncHelper';
import {
  computeTableShadowSignature,
  RealTime3DMoverTrackerState,
  resolveDefaultFloorSwatchId,
  syncStageActorsFrame,
  syncStageWallPanelsAndCutaways,
} from './stageTickHelpers';
import type { ActiveStageHandles, World1LiveSceneSnapshot } from './stageTypes';

export interface StageSceneSyncCache {
  cachedFloorSlabsKey: string;
  cachedFloorSlabs: ReturnType<typeof resolveCanonicalFloorSlabs> | undefined;
  lastArchDecorKey: string;
  lastTableShadowSig: string;
  lastShadowSlotsRef: unknown;
  lastShadowShowingPrev: boolean;
  lastEditorActive: boolean;
  moverTracker: RealTime3DMoverTrackerState;
  sharedCasterGroups: Array<THREE.Object3D | null | undefined>;
  sharedTopologyBounds: { leftX: number; rightX: number; topY: number; botY: number };
  lastTopoInputs?: {
    roomSize: DioramaRoomSize;
    roomLayoutRev: number;
    customizationRev: number;
    expId: string | null;
    effShape: CustomRoomShape;
    expWorldMode: boolean;
    key: string;
  };
  lastArchInputs?: {
    topoKey: string;
    themeId: string;
    isDecorUpgraded: boolean;
    decorTier: number;
  };
  lastSlabsExtraRef?: unknown;
  lastSlabsCustRev?: number;
}

export interface SyncStageSceneFrameParams {
  scene: THREE.Scene;
  snap: World1LiveSceneSnapshot;
  liveSim: ReturnType<FloorSimStore['getState']> | undefined;
  handles: ActiveStageHandles;
  cam: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  pbrRig: PbrLightingRigHandle;
  ensureEditorManagers?: () => void;
  editorInteractionStore: RoomEditorInteractionStore | null;
  allowOrbit: boolean;
  roomSize: DioramaRoomSize;
  activeCustomLayout: CustomRoomLayout | null;
  roomLayoutRev: number;
  customizationRev: number;
  isExperimental: boolean;
  usePbr: boolean;
  bonusThemeId: Diorama2DThemeId | null;
  worldNumber: number;
  expWorldMode: boolean;
  customShape: CustomRoomShape | null;
  isFloorUpgraded: boolean;
  cachedMaxAnisotropy: number;
  cachedTopologyRef: React.RefObject<{ key: string; ctx: FloorTopologyContext } | null>;
  dt: number;
  elapsedSec: number;
  cache: StageSceneSyncCache;
}

export interface SyncStageSceneFrameResult {
  frameOutage: boolean;
  hasRealTime3DMovers: boolean;
  doorOpen: boolean;
}

/**
 * Synchronizes all Three.js scene managers (walls, arch props, tables, custom extras,
 * stations, patio awning, editor overlays, and 3D/2D actors) for a single render tick.
 */
export function syncStageSceneFrame(
  params: SyncStageSceneFrameParams
): SyncStageSceneFrameResult {
  const {
    scene,
    snap,
    liveSim,
    handles: h,
    cam,
    renderer,
    pbrRig,
    ensureEditorManagers,
    editorInteractionStore,
    allowOrbit,
    roomSize,
    activeCustomLayout,
    roomLayoutRev,
    customizationRev,
    isExperimental,
    usePbr,
    bonusThemeId,
    worldNumber,
    expWorldMode,
    customShape,
    isFloorUpgraded,
    cachedMaxAnisotropy,
    cachedTopologyRef,
    dt,
    elapsedSec,
    cache,
  } = params;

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

  pbrRig.update(elapsedSec, liveOutage);
  h.room?.updateOpenAir?.(elapsedSec, liveOutage);

  const expId = isExperimentalWorldThemeId(bonusThemeId) ? bonusThemeId : null;
  const theme = bonusThemeId
    ? getDioramaThemeById(bonusThemeId)
    : getDioramaThemeForWorld(worldNumber);

  const effShape = customShape ?? theme.roomShape;
  const prevT = cache.lastTopoInputs;
  let topoKey: string;
  if (
    prevT &&
    cachedTopologyRef.current &&
    prevT.roomSize === roomSize &&
    prevT.roomLayoutRev === roomLayoutRev &&
    prevT.customizationRev === customizationRev &&
    prevT.expId === expId &&
    prevT.effShape === effShape &&
    prevT.expWorldMode === expWorldMode
  ) {
    topoKey = prevT.key;
  } else {
    topoKey = `${roomSize}|${roomLayoutRev}|${customizationRev}|${expId ?? ''}|${effShape}|${expWorldMode ? 1 : 0}`;
    cache.lastTopoInputs = {
      roomSize,
      roomLayoutRev,
      customizationRev,
      expId,
      effShape,
      expWorldMode,
      key: topoKey,
    };
    if (!cachedTopologyRef.current || cachedTopologyRef.current.key !== topoKey) {
      cachedTopologyRef.current = {
        key: topoKey,
        ctx: buildFloorTopologyContext(
          roomSize,
          snap.customizationExtra ?? null,
          expId,
          effShape,
          activeCustomLayout,
          { roomShape: effShape, experimentalWorldId: expId }
        ),
      };
    }
  }
  const topology = cachedTopologyRef.current.ctx;

  const wallPanelsMgr = syncStageWallPanelsAndCutaways({
    room: h.room,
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
    maxAnisotropy: cachedMaxAnisotropy,
    layoutKey: topoKey,
    experimentalWorldMode: expWorldMode,
  });

  const doorOpen = liveHasMoreCustomers || liveWaiting.length > 0;
  if (!isExperimental) {
    h.archProps?.update({
      isDecorUpgraded: snap.isDecorUpgraded,
      decorTier: snap.decorTier,
      doorOpen,
      isOutage: liveOutage,
      elapsedSec,
    });
    const tierVal = snap.decorTier ?? -1;
    const prevA = cache.lastArchInputs;
    const archInputsChanged =
      !prevA ||
      prevA.topoKey !== topoKey ||
      prevA.themeId !== theme.id ||
      prevA.isDecorUpgraded !== snap.isDecorUpgraded ||
      prevA.decorTier !== tierVal;
    if (allowOrbit || archInputsChanged) {
      if (archInputsChanged) {
        cache.lastArchInputs = {
          topoKey,
          themeId: theme.id,
          isDecorUpgraded: snap.isDecorUpgraded,
          decorTier: tierVal,
        };
        const archDecorKey = `${topoKey}|${theme.id}|${snap.isDecorUpgraded ? 1 : 0}|${tierVal}`;
        if (archDecorKey !== cache.lastArchDecorKey) {
          cache.lastArchDecorKey = archDecorKey;
          pbrRig.markShadowsDirty();
        }
      }
      syncArchPropsDecorZones(
        h.archProps?.group ?? null,
        roomSize,
        theme,
        customShape ?? null,
        snap.isDecorUpgraded,
        isExperimental,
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
  const showingPrevFlag = Boolean(snap.isStartingPeriod && snap.showingPrevLayout);
  if (liveSlots !== cache.lastShadowSlotsRef || showingPrevFlag !== cache.lastShadowShowingPrev) {
    cache.lastShadowSlotsRef = liveSlots;
    cache.lastShadowShowingPrev = showingPrevFlag;
    const tableShadowSig = computeTableShadowSignature(liveSlots, showingPrevFlag);
    if (tableShadowSig !== cache.lastTableShadowSig) {
      cache.lastTableShadowSig = tableShadowSig;
      pbrRig.markShadowsDirty();
    }
  }

  if (
    snap.customizationExtra !== cache.lastSlabsExtraRef ||
    customizationRev !== cache.lastSlabsCustRev
  ) {
    cache.lastSlabsExtraRef = snap.customizationExtra;
    cache.lastSlabsCustRev = customizationRev;
    const floorSlabsKey = snap.customizationExtra
      ? `${customizationRev}|${snap.customizationExtra.floorSlabs?.length ?? 0}|${snap.customizationExtra.elevationZones?.length ?? 0}`
      : '';
    if (floorSlabsKey !== cache.cachedFloorSlabsKey) {
      cache.cachedFloorSlabsKey = floorSlabsKey;
      cache.cachedFloorSlabs = snap.customizationExtra
        ? resolveCanonicalFloorSlabs(snap.customizationExtra)
        : undefined;
    }
  }
  const floorSlabs = cache.cachedFloorSlabs;
  const defaultFloorSwatchId = resolveDefaultFloorSwatchId(theme, worldNumber, isFloorUpgraded);
  const latestDims = h.room?.getLatestDims?.() ?? h.room?.dims ?? null;

  cache.sharedTopologyBounds.leftX = topology.leftX;
  cache.sharedTopologyBounds.rightX = topology.rightX;
  cache.sharedTopologyBounds.topY = topology.topY;
  cache.sharedTopologyBounds.botY = topology.botY;

  h.customExtrasMgr?.sync(
    snap.customizationExtra?.elevationZones ?? [],
    snap.customizationExtra?.customProps ?? [],
    usePbr,
    customizationRev,
    snap.customizationExtra?.floorZones ?? [],
    snap.customizationExtra?.zonePortals ?? [],
    snap.customizationExtra?.activeMaterials,
    cache.sharedTopologyBounds,
    snap.customizationExtra?.wallPanels,
    {
      floorSlabs,
      defaultFloorSwatchId,
      staircases: snap.customizationExtra?.staircases,
    }
  );

  h.stairsMgr?.sync(snap.customizationExtra?.staircases, usePbr);
  h.fencesMgr?.sync(snap.customizationExtra?.fences, usePbr, elapsedSec);

  const shadowEnabledByConfig = snap.customizationExtra?.lighting?.enableShadows !== false;
  cache.sharedCasterGroups[0] = h.tablesMgr?.group;
  cache.sharedCasterGroups[1] = h.stationsMgr?.group;
  cache.sharedCasterGroups[2] = h.customExtrasMgr?.group;
  cache.sharedCasterGroups[3] = h.stairsMgr?.group;
  cache.sharedCasterGroups[4] = h.fencesMgr?.group;
  cache.sharedCasterGroups[5] = wallPanelsMgr?.group;
  cache.sharedCasterGroups[6] = h.people3DMgr?.group;
  h.shadowCatcherMgr?.sync({
    active: !usePbr && !isExperimental && shadowEnabledByConfig,
    dims: latestDims,
    elevationZones: snap.customizationExtra?.elevationZones,
    floorSlabs,
    casterGroups: cache.sharedCasterGroups,
  });

  if (h.room?.materials && h.room.materials.floorMat.color.getHex() !== 0xffffff) {
    h.room.materials.floorMat.color.setHex(0xffffff);
  }

  if (snap.tableEditorMode) {
    ensureEditorManagers?.();
  }
  const editorActive = Boolean(snap.tableEditorMode || cache.lastEditorActive);
  const editorSyncParams = editorActive
    ? {
        snap,
        handles: h,
        editorStore: editorInteractionStore,
        wallPanelsMgr,
        latestDims,
        cam,
        domElement: renderer.domElement,
        dt,
        elapsedSec,
        lastEditorActive: cache.lastEditorActive,
      }
    : null;
  if (editorSyncParams) {
    syncStageEditorPreFrame(editorSyncParams);
  }

  h.stationsMgr?.sync({
    roomSize,
    layoutRev: roomLayoutRev * 1000 + customizationRev,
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
    unlockedPassSlots: liveSim?.inLevelUpgrades?.unlockedPassSlots ?? 4,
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

  const breakerGroup = h.stationsMgr?.breakerGroup;
  if (wallPanelsMgr && breakerGroup && breakerGroup.visible) {
    const cx = breakerGroup.position.x + WORLD1_CANON_CX;
    const cy = breakerGroup.position.z + WORLD1_CANON_CY;
    if (wallPanelsMgr.getWallCutawayScaleAt(cx, cy) < 0.68) {
      breakerGroup.visible = false;
    }
  }

  if (editorSyncParams) {
    cache.lastEditorActive = syncStageEditorPostFrame(editorSyncParams);
  }

  const hasIndoorPatio = Boolean(liveSim ? liveSim.hasIndoorPatio : snap.hasIndoorPatio);
  if (hasIndoorPatio && !h.patioAwningMgr && h.mats) {
    const lazyPatio = buildWorld11PatioAndAwning3D(h.mats);
    if (h.mats.stylizedPbr) {
      enablePbrShadowsOnHierarchy(lazyPatio.group);
    }
    scene.add(lazyPatio.group);
    h.patioAwningMgr = lazyPatio;
  }
  h.patioAwningMgr?.sync({
    hasIndoorPatio,
    patioWeather: livePatioWeather,
    awningExtendedSec: liveAwningExt,
    awningCooldownSec: liveAwningCd,
    elapsedSec,
  });

  const hasRealTime3DMovers = syncStageActorsFrame({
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
    moverTracker: cache.moverTracker,
  });

  return {
    frameOutage: liveOutage,
    hasRealTime3DMovers,
    doorOpen,
  };
}
