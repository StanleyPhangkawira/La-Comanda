import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import type { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import type { FloorTopologyContext } from '../../engine/floorTopology';
import type { FloorSimStore } from '../../state/floorSimStore';
import type { RoomEditorInteractionStore } from '../../state/roomEditorInteractionStore';
import {
  applyLockedViewBoxToCamera,
  applyOrbitPoseToCamera,
  getActive3DRoomDims,
  ORBIT_DEFAULT_TARGET,
} from './world1CameraMath';
import { getFloorTextureBakeKey } from './world1DecorZoneSync';
import { PbrLightingRigHandle } from './pbrLightingRig';
import { isExperimental3DWorldId } from './experimental/buildExperimentalWorld3D';
import {
  ActiveStageHandles,
  UseWorld1ThreeStageOptions,
  World1LiveSceneSnapshot,
  World1ThreeStageHandle,
} from './stage/stageTypes';
import {
  mountStageRendererAndControls,
  syncStageOrbitControlsMode,
} from './stage/stageRendererSetup';
import type { StagePostProcessingHandle } from './stage/stagePostProcessing';
import { startStageTickLoop } from './stage/stageTickLoop';
import { createEmptyStageHandles } from './stage/stageTickHelpers';
import { useStageEditorRaycasters } from './stage/useStageEditorRaycasters';
import { getCustomContourKey } from '../../utils/editor/floorSlabModel';
import {
  extractGroundCutoutHoles,
  getGroundContourHolesKey,
} from './world1FloorGeometry';
import {
  applyStagePbrLighting,
  rebuildStageRoomAndArchProps,
  rebuildStageWorldManagers,
  resolveThemeFromMaterialSwatchId,
  triggerStageTextureBake,
} from './stage/stageSceneRebuilder';

export type { World1LiveSceneSnapshot, UseWorld1ThreeStageOptions, World1ThreeStageHandle };

export function useWorld1ThreeStage({
  floorSimStore,
  editorInteractionStore,
  worldNumber,
  bonusThemeId = null,
  roomSize = 'STANDARD',
  customRoomLayout = null,
  roomLayoutRev = 0,
  customizationExtra = null,
  customizationRev = 0,
  canvasMountRef,
  orbitCameraRef,
  sceneSnapshotRef,
  stageSize,
  allowOrbitInspect,
  tableEditorMode = false,
  stylizedPbrPrototype = false,
  experimentalWorldMode = true,
  workerOutfitId = 'classic',
  resetCameraSignal,
  isFloorUpgraded,
  isCarpetUpgraded,
  isDecorUpgraded,
  waitingSlotY,
  onOrbitCameraChange,
  onOrbitDragStateChange,
  onRequestEnableOrbit,
}: UseWorld1ThreeStageOptions): World1ThreeStageHandle {
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const postProcessingRef = useRef<StagePostProcessingHandle | null>(null);
  const lockedRenderCamRef = useRef<THREE.PerspectiveCamera | null>(null);
  const lastViewBoxRef = useRef<{ vx: number; vy: number; vbW: number; vbH: number } | null>(null);
  const pbrRigRef = useRef<PbrLightingRigHandle | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const handlesRef = useRef<ActiveStageHandles>(createEmptyStageHandles());

  const allowOrbitRef = useRef(allowOrbitInspect);
  allowOrbitRef.current = allowOrbitInspect;
  const tableEditorModeRef = useRef(tableEditorMode);
  tableEditorModeRef.current = tableEditorMode;
  const stageSizeRef = useRef(stageSize);
  stageSizeRef.current = stageSize;
  const onOrbitChangeRef = useRef(onOrbitCameraChange);
  onOrbitChangeRef.current = onOrbitCameraChange;
  const onOrbitDragStateChangeRef = useRef(onOrbitDragStateChange);
  onOrbitDragStateChangeRef.current = onOrbitDragStateChange;
  const onRequestEnableOrbitRef = useRef(onRequestEnableOrbit);
  onRequestEnableOrbitRef.current = onRequestEnableOrbit;
  const floorSimStoreRef = useRef<FloorSimStore | null>(floorSimStore ?? null);
  floorSimStoreRef.current = floorSimStore ?? null;
  const editorInteractionStoreRef = useRef<RoomEditorInteractionStore | null>(
    editorInteractionStore ?? null
  );
  editorInteractionStoreRef.current = editorInteractionStore ?? null;

  const isExperimental = isExperimental3DWorldId(bonusThemeId);
  const customShape = customizationExtra?.roomShape ?? null;
  const customContour = customizationExtra?.customContour ?? null;
  const groundHoles = extractGroundCutoutHoles(customizationExtra);
  const floorGeometryKey = `${getCustomContourKey(customContour)}#${getGroundContourHolesKey(
    customizationExtra
  )}`;
  const customContourRef = useRef<Array<[number, number]> | null>(customContour);
  customContourRef.current = customContour;
  const groundHolesRef = useRef<Array<Array<[number, number]>>>(groundHoles);
  groundHolesRef.current = groundHoles;
  const isFloorUpgradedRef = useRef(isFloorUpgraded);
  isFloorUpgradedRef.current = isFloorUpgraded;
  const isWorld1StylizedPbr = stylizedPbrPrototype && !bonusThemeId;
  const lightingPreset = customizationExtra?.lighting.preset ?? 'DEFAULT';
  const usePbrLighting = isExperimental || lightingPreset !== 'DEFAULT' || isWorld1StylizedPbr;

  const roomSizeRef = useRef(roomSize);
  roomSizeRef.current = roomSize;
  const customRoomLayoutRef = useRef<CustomRoomLayout | null>(customRoomLayout);
  customRoomLayoutRef.current = customRoomLayout;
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
  const experimentalWorldModeRef = useRef(experimentalWorldMode);
  experimentalWorldModeRef.current = experimentalWorldMode;
  const customShapeRef = useRef<CustomRoomShape | null>(customShape);
  customShapeRef.current = customShape;

  const cachedTopologyRef = useRef<{ key: string; ctx: FloorTopologyContext } | null>(null);

  // 1. Mount-Once Persistent WebGLRenderer, Scene, Camera, OrbitControls, PBR Rig & Tick Loop
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const mounted = mountStageRendererAndControls({
      container,
      orbitCam: orbitCameraRef.current,
      stageWidth: stageSizeRef.current.width,
      stageHeight: stageSizeRef.current.height,
      allowOrbitRef,
      tableEditorModeRef,
      onOrbitChangeRef,
      onOrbitDragStateChangeRef,
      onRequestEnableOrbitRef,
      handlesRef,
      lastViewBox: lastViewBoxRef.current,
    });

    sceneRef.current = mounted.scene;
    rendererRef.current = mounted.renderer;
    postProcessingRef.current = mounted.postProcessing;
    lockedRenderCamRef.current = mounted.lockedRenderCam;
    pbrRigRef.current = mounted.pbrRig;
    controlsRef.current = mounted.controls;

    const stopLoop = startStageTickLoop({
      scene: mounted.scene,
      renderer: mounted.renderer,
      postProcessing: mounted.postProcessing,
      lockedRenderCam: mounted.lockedRenderCam,
      orbitCameraRef,
      controls: mounted.controls,
      pbrRig: mounted.pbrRig,
      ensureEditorManagers: mounted.ensureEditorManagers,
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
    });

    return () => {
      stopLoop();
      mounted.disposeRendererAndScene();
      controlsRef.current = null;
      pbrRigRef.current = null;
      postProcessingRef.current = null;
      rendererRef.current = null;
      sceneRef.current = null;
      lockedRenderCamRef.current = null;
    };
  }, [canvasMountRef, orbitCameraRef, sceneSnapshotRef]);

  const activeTableMatId = customizationExtra?.activeMaterials?.table ?? null;
  const activeRugMatId = customizationExtra?.activeMaterials?.rug ?? null;
  const activeWaitingMatId = customizationExtra?.activeMaterials?.waiting ?? null;

  // 2. Rebuild World-Themed Pool, Tables, Stations & People Managers ONLY when Theme or Table Style Changes
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer) return;
    return rebuildStageWorldManagers({
      scene,
      renderer,
      handles: handlesRef.current,
      worldNumber,
      bonusThemeId,
      tableMaterialId: activeTableMatId,
      stylizedPbrPrototype: isWorld1StylizedPbr,
      experimentalWorldMode,
      workerOutfitId,
    });
  }, [worldNumber, bonusThemeId, activeTableMatId, isWorld1StylizedPbr, experimentalWorldMode, workerOutfitId]);

  // 3. Butter-smooth 60fps In-Place Room Expansion + Granular Shell Rebuild Fallback
  const liveFloorBakeKey = getFloorTextureBakeKey(waitingSlotY, customRoomLayout);
  const liveRoomDimsKey = liveFloorBakeKey.split('|')[0] ?? '';
  const [forceRoomRebuildRev, setForceRoomRebuildRev] = useState(0);

  useEffect(() => {
    const room = handlesRef.current.room;
    if (!room) return;
    const nextDims = getActive3DRoomDims(roomSize, customRoomLayoutRef.current);
    const updatedInPlace = room.updateDimsInPlace
      ? room.updateDimsInPlace(nextDims, roomSize, customRoomLayoutRef.current)
      : false;
    if (!updatedInPlace) {
      setForceRoomRebuildRev((r) => r + 1);
    }
  }, [liveRoomDimsKey, roomSize]);

  const lastAppliedContourKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    lastAppliedContourKeyRef.current = floorGeometryKey;
    const cleanup = rebuildStageRoomAndArchProps({
      scene,
      renderer: rendererRef.current,
      handles: handlesRef.current,
      worldNumber,
      bonusThemeId,
      roomSize,
      customShape,
      customContour: customContourRef.current,
      groundHoles: groundHolesRef.current,
      customLayout: customRoomLayoutRef.current,
      usePbrLighting,
      isExperimental,
      experimentalWorldMode,
    });
    // Notify the loading screen once the rebuilt 3D restaurant has actually painted 2 WebGL frames
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        window.dispatchEvent(new CustomEvent('la-comanda-scene-ready'));
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      cleanup();
    };
  }, [
    worldNumber,
    bonusThemeId,
    roomSize,
    customShape,
    usePbrLighting,
    isExperimental,
    isWorld1StylizedPbr,
    experimentalWorldMode,
    forceRoomRebuildRev,
  ]);

  // 3a. Zero-reload 60fps in-place floor contour & hole sculpting (skip redundant initial mount rebuild)
  useEffect(() => {
    if (lastAppliedContourKeyRef.current === floorGeometryKey) return;
    lastAppliedContourKeyRef.current = floorGeometryKey;
    handlesRef.current.room?.updateFloorContourInPlace?.(
      customContourRef.current ?? null,
      groundHolesRef.current
    );
  }, [floorGeometryKey]);

  // 3b. Instant 60fps GPU sync for 3D Center Rug, Waiting Carpet, and Kitchen Floor (no debounce, no floor re-bake)
  useEffect(() => {
    handlesRef.current.floorZones?.syncLayout({
      roomSize,
      customLayout: customRoomLayout,
      isFloorUpgraded,
      isCarpetUpgraded,
      waitingSlotY,
      rugThemeOverride: resolveThemeFromMaterialSwatchId(activeRugMatId),
      waitingThemeOverride: resolveThemeFromMaterialSwatchId(activeWaitingMatId),
    });
  }, [
    roomSize,
    customRoomLayout,
    roomLayoutRev,
    isFloorUpgraded,
    isCarpetUpgraded,
    waitingSlotY,
    activeRugMatId,
    activeWaitingMatId,
    worldNumber,
    bonusThemeId,
    customShape,
    usePbrLighting,
    experimentalWorldMode,
    forceRoomRebuildRev,
  ]);

  // 4. Apply PBR lighting config live whenever lighting mood/sliders/shadows change
  useEffect(() => {
    const rig = pbrRigRef.current;
    if (!rig) return;
    const dims = getActive3DRoomDims(roomSize, customRoomLayoutRef.current);
    applyStagePbrLighting({
      rig,
      worldNumber,
      bonusThemeId,
      isExperimental,
      stylizedPbrPrototype: isWorld1StylizedPbr,
      experimentalWorldMode,
      customizationExtra,
      isOutage: Boolean(sceneSnapshotRef.current?.electricityOutage),
      roomWidth: dims.width,
      roomDepth: dims.depth,
    });
  }, [
    worldNumber,
    bonusThemeId,
    isExperimental,
    isWorld1StylizedPbr,
    experimentalWorldMode,
    customizationExtra,
    customizationRev,
    roomSize,
    liveRoomDimsKey,
    sceneSnapshotRef,
  ]);

  // 5. Bake floor & wall textures ONLY when world, material swatches, shape, or upgrades change
  // (room wall-pulling updates floor & wall UV repeats in-place at 60fps with zero re-bakes).
  const activeFloorMatId = customizationExtra?.activeMaterials?.floor ?? null;
  const activeWallMatId = customizationExtra?.activeMaterials?.wall ?? null;

  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    return triggerStageTextureBake({
      handles: handlesRef.current,
      renderer,
      worldNumber,
      bonusThemeId,
      floorMaterialId: activeFloorMatId,
      wallMaterialId: activeWallMatId,
      roomSize,
      customLayout: customRoomLayoutRef.current,
      isFloorUpgraded,
      isCarpetUpgraded,
      isDecorUpgraded,
      waitingSlotY,
      experimentalWorldMode,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    worldNumber,
    bonusThemeId,
    activeFloorMatId,
    activeWallMatId,
    roomSize,
    customShape,
    usePbrLighting,
    experimentalWorldMode,
    isFloorUpgraded,
    isCarpetUpgraded,
    isDecorUpgraded,
    forceRoomRebuildRev,
  ]);

  useEffect(() => {
    const renderer = rendererRef.current;
    const w = Math.max(1, Math.round(stageSize.width));
    const h = Math.max(1, Math.round(stageSize.height));
    if (renderer) {
      const curSize = new THREE.Vector2();
      renderer.getSize(curSize);
      if (Math.round(curSize.x) !== w || Math.round(curSize.y) !== h) {
        renderer.setSize(w, h, false);
        postProcessingRef.current?.setSize(w, h);
      }
    } else {
      postProcessingRef.current?.setSize(w, h);
    }
    const orbitCam = orbitCameraRef.current;
    const nextAspect = w / h;
    if (Math.abs(orbitCam.aspect - nextAspect) > 1e-4) {
      orbitCam.aspect = nextAspect;
      orbitCam.updateProjectionMatrix();
    }
  }, [stageSize.width, stageSize.height, orbitCameraRef]);

  const prevAllowOrbitRef = useRef(allowOrbitInspect);

  useEffect(() => {
    const controls = controlsRef.current;
    const wasOrbit = prevAllowOrbitRef.current;
    prevAllowOrbitRef.current = allowOrbitInspect;
    if (!controls) return;
    syncStageOrbitControlsMode(controls, allowOrbitInspect, tableEditorMode);
    // Only reset to default orbit pose when toggling orbit ON outside an active right-drag
    if (allowOrbitInspect && !wasOrbit && !tableEditorMode) {
      applyOrbitPoseToCamera(
        orbitCameraRef.current,
        stageSizeRef.current.width,
        stageSizeRef.current.height
      );
      controls.target.copy(ORBIT_DEFAULT_TARGET);
      controls.update();
      onOrbitChangeRef.current();
    } else if (allowOrbitInspect) {
      orbitCameraRef.current.updateMatrixWorld(true);
      onOrbitChangeRef.current();
    }
  }, [allowOrbitInspect, tableEditorMode, orbitCameraRef]);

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

  const {
    pickEditorTargetAtClient,
    raycastSurfaceAtClient,
    raycastWallAtClient,
    raycastPlaneAtClient,
    getActiveCameraAndRect,
  } = useStageEditorRaycasters({
    canvasMountRef,
    allowOrbitRef,
    orbitCameraRef,
    lockedRenderCamRef,
    handlesRef,
    sceneSnapshotRef,
    roomSizeRef,
    customRoomLayoutRef,
    customShapeRef,
    cachedTopologyRef,
  });

  return {
    applyLockedViewBox,
    pickEditorTargetAtClient,
    raycastSurfaceAtClient,
    raycastWallAtClient,
    raycastPlaneAtClient,
    getActiveCameraAndRect,
  };
}
