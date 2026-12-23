import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Diorama2DThemeId } from '../../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type { CustomRoomShape } from '../../../utils/roomCustomizationTypes';
import type { FloorTopologyContext } from '../../../engine/floorTopology';
import type { PbrLightingRigHandle } from '../pbrLightingRig';
import type { FloorSimStore } from '../../../state/floorSimStore';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import { subscribeMasterFrame } from '../../../utils/masterFrameLoop';
import {
  createRealTime3DMoverTrackerState,
  scheduleGpuFenceFrame,
  stepOrbitKeyboardPan,
} from './stageTickHelpers';
import { StageSceneSyncCache, syncStageSceneFrame } from './stageSceneSyncFrame';
import { ActiveStageHandles, IS_SOFTWARE_GL, World1LiveSceneSnapshot } from './stageTypes';
import type { StagePostProcessingHandle } from './stagePostProcessing';
import { createRoomLookLiveTracker } from '../roomLookLiveApplier';
import { createAdaptiveGpuGovernor } from './adaptiveGpuGovernor';
import { createStaticBackdropCache } from './staticBackdropCache';
import { getRoomLookRevision } from '../../../state/roomLookStore';
import { getDevicePerfProfile } from '../../../utils/devicePerfTier';

export interface StartStageTickLoopParams {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  postProcessing?: StagePostProcessingHandle | null;
  lockedRenderCam: THREE.PerspectiveCamera;
  orbitCameraRef: React.RefObject<THREE.PerspectiveCamera>;
  controls: OrbitControls;
  pbrRig: PbrLightingRigHandle;
  ensureEditorManagers?: () => void;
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
  experimentalWorldModeRef?: React.RefObject<boolean>;
  customShapeRef: React.RefObject<CustomRoomShape | null>;
  isFloorUpgradedRef?: React.RefObject<boolean>;
  cachedTopologyRef: React.RefObject<{ key: string; ctx: FloorTopologyContext } | null>;
}

/**
 * Starts the 60–120fps Three.js stage tick & render loop on the unified master frame
 * scheduler (`RENDER` phase, right after simulation and camera pan) with GPU-fence
 * throttling preserved on Software WebGL.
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
    ensureEditorManagers,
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
    experimentalWorldModeRef,
    customShapeRef,
    isFloorUpgradedRef,
    cachedTopologyRef,
  } = params;

  let disposed = false;
  let swTimerId = 0;
  let unsubscribeMaster: (() => void) | null = null;
  const startMs = performance.now();
  let prevFrameMs = startMs;
  let prevElapsedSec = 0;
  const cachedMaxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const perfProfile = getDevicePerfProfile(IS_SOFTWARE_GL);
  const gpuGovernor = createAdaptiveGpuGovernor(IS_SOFTWARE_GL, renderer.getPixelRatio());
  const lookTracker = createRoomLookLiveTracker((dpr) => gpuGovernor.setCeilingDpr(dpr));
  const backdropCache = createStaticBackdropCache(renderer, IS_SOFTWARE_GL);
  let lastCompiledRoomRef: unknown = null;
  let lastCompiledTablesRef: unknown = null;
  let lastBackdropRoomRef: unknown = null;
  let lastBackdropArchRef: unknown = null;
  let lastBackdropZonesRef: unknown = null;
  let backdropObjectRev = 0;

  const syncCache: StageSceneSyncCache = {
    cachedFloorSlabsKey: '',
    cachedFloorSlabs: undefined,
    lastArchDecorKey: '',
    lastTableShadowSig: '',
    lastShadowSlotsRef: null,
    lastShadowShowingPrev: false,
    lastEditorActive: false,
    moverTracker: createRealTime3DMoverTrackerState(),
    sharedCasterGroups: [null, null, null, null, null, null, null],
    sharedTopologyBounds: { leftX: 0, rightX: 0, topY: 0, botY: 0 },
  };

  const renderFrame = (nowMs: number) => {
    if (disposed) return;
    if (typeof document !== 'undefined' && document.hidden) {
      swTimerId = 0;
      return;
    }
    const rawFrameMs = nowMs - prevFrameMs;
    prevFrameMs = nowMs;
    const elapsedSec = (nowMs - startMs) * 0.001;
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
    let frameDoorOpen = false;
    if (snap) {
      const syncOut = syncStageSceneFrame({
        scene,
        snap,
        liveSim: floorSimStoreRef?.current?.getState(),
        handles: h,
        cam,
        renderer,
        pbrRig,
        ensureEditorManagers,
        editorInteractionStore: editorInteractionStoreRef?.current ?? null,
        allowOrbit: allowOrbitRef.current,
        roomSize: roomSizeRef.current,
        activeCustomLayout: customRoomLayoutRef.current,
        roomLayoutRev: roomLayoutRevRef.current,
        customizationRev: customizationRevRef.current,
        isExperimental: isExperimentalRef.current,
        usePbr: usePbrLightingRef.current,
        bonusThemeId: bonusThemeIdRef.current,
        worldNumber: worldNumberRef.current,
        expWorldMode: experimentalWorldModeRef?.current ?? true,
        customShape: customShapeRef.current,
        isFloorUpgraded: Boolean(isFloorUpgradedRef?.current),
        cachedMaxAnisotropy,
        cachedTopologyRef,
        dt,
        elapsedSec,
        cache: syncCache,
      });
      frameOutage = syncOut.frameOutage;
      hasRealTime3DMovers = syncOut.hasRealTime3DMovers;
      frameDoorOpen = syncOut.doorOpen;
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
      layoutKey: syncCache.lastArchDecorKey,
      hasDynamicMovers: has3DMovers,
      hasRealTimeMovers: has3DMovers && hasRealTime3DMovers,
    });
    if (
      !IS_SOFTWARE_GL &&
      h.room &&
      h.tablesMgr &&
      (h.room !== lastCompiledRoomRef || h.tablesMgr !== lastCompiledTablesRef)
    ) {
      lastCompiledRoomRef = h.room;
      lastCompiledTablesRef = h.tablesMgr;
      try {
        renderer.compile(scene, cam);
      } catch {
        // Ignore shader pre-warm failures on constrained drivers
      }
    }
    gpuGovernor.recordFrame({
      renderer,
      postProcessing,
      rawFrameMs,
      hasRealTimeMovers: has3DMovers && hasRealTime3DMovers,
      markShadowsDirty: pbrRig.markShadowsDirty,
    });
    if (
      h.room !== lastBackdropRoomRef ||
      h.archProps !== lastBackdropArchRef ||
      h.floorZones !== lastBackdropZonesRef
    ) {
      lastBackdropRoomRef = h.room;
      lastBackdropArchRef = h.archProps;
      lastBackdropZonesRef = h.floorZones;
      backdropObjectRev += 1;
    }
    const bloomActiveNow = Boolean(enableStylizedBloom && postProcessing?.isBloomActive());
    // Static room backdrop caching runs on Desktop & Mobile (directional shadows are strictly
    // static-scene-only since all 3D actors use grounded contact shadows). Animated W2–W7 custom
    // arch nodes automatically stay in the live dynamic pass inside `staticBackdropCache`.
    const canUseBackdropCache =
      !IS_SOFTWARE_GL &&
      perfProfile.staticShadowMapOnly &&
      !allowOrbitRef.current &&
      !snap?.tableEditorMode &&
      !isExperimentalRef.current &&
      !frameOutage &&
      !bloomActiveNow &&
      !h.room?.isExperimental3D &&
      !h.room?.updateOpenAir &&
      !renderer.shadowMap.autoUpdate;

    let usedCachedBackdrop = false;
    if (canUseBackdropCache) {
      const floorTexUuid = h.room?.materials?.floorMat?.map?.uuid ?? '';
      const floorZonesTexRev = h.floorZones?.getTextureRevision?.() ?? 0;
      const backdropCacheKey = `${backdropObjectRev}|${syncCache.lastArchDecorKey}|${syncCache.lastTableShadowSig}|${frameDoorOpen ? 1 : 0}|${getRoomLookRevision()}|${floorTexUuid}|${floorZonesTexRev}|${isFloorUpgradedRef?.current ? 1 : 0}|${usePbrLightingRef.current ? 1 : 0}`;
      usedCachedBackdrop = backdropCache.render({
        scene,
        camera: lockedRenderCam,
        handles: h,
        cacheKey: backdropCacheKey,
        canUseCache: canUseBackdropCache,
      });
    }

    if (!usedCachedBackdrop) {
      if (postProcessing) {
        postProcessing.render(scene, cam, enableStylizedBloom, frameOutage);
      } else {
        renderer.render(scene, cam);
      }
    }

    if (IS_SOFTWARE_GL) {
      scheduleGpuFenceFrame(
        renderer,
        () => disposed,
        (id) => {
          swTimerId = id;
        },
        () => renderFrame(performance.now())
      );
    }
  };

  const onVisibilityChange = () => {
    if (disposed || typeof document === 'undefined') return;
    if (!document.hidden) {
      const now = performance.now();
      prevFrameMs = now;
      prevElapsedSec = (now - startMs) * 0.001;
      if (IS_SOFTWARE_GL && swTimerId === 0) {
        swTimerId = window.requestAnimationFrame(renderFrame);
      }
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  if (IS_SOFTWARE_GL) {
    swTimerId = window.requestAnimationFrame(renderFrame);
  } else {
    unsubscribeMaster = subscribeMasterFrame('RENDER', renderFrame);
  }

  return () => {
    disposed = true;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    unsubscribeMaster?.();
    unsubscribeMaster = null;
    backdropCache.dispose();
    if (swTimerId !== 0) {
      window.cancelAnimationFrame(swTimerId);
      window.clearTimeout(swTimerId);
      swTimerId = 0;
    }
  };
}
