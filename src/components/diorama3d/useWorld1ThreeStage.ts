import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import type { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import type { FloorTopologyContext } from '../../engine/floorTopology';
import type { FloorSimStore } from '../../state/floorSimStore';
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
import { mountStageRendererAndControls } from './stage/stageRendererSetup';
import { startStageTickLoop } from './stage/stageTickLoop';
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
  resetCameraSignal,
  isFloorUpgraded,
  isCarpetUpgraded,
  isDecorUpgraded,
  waitingSlotY,
  onOrbitCameraChange,
  onOrbitDragStateChange,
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
    floorZones: null,
    archProps: null,
    tablesMgr: null,
    seatingStylesMgr: null,
    customExtrasMgr: null,
    ghostPreviewMgr: null,
    tactileFxMgr: null,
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
  const onOrbitDragStateChangeRef = useRef(onOrbitDragStateChange);
  onOrbitDragStateChangeRef.current = onOrbitDragStateChange;
  const floorSimStoreRef = useRef<FloorSimStore | null>(floorSimStore ?? null);
  floorSimStoreRef.current = floorSimStore ?? null;

  const isExperimental = isExperimental3DWorldId(bonusThemeId);
  const customShape = customizationExtra?.roomShape ?? null;
  const lightingPreset = customizationExtra?.lighting.preset ?? 'DEFAULT';
  const usePbrLighting = isExperimental || lightingPreset !== 'DEFAULT';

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
      onOrbitChangeRef,
      onOrbitDragStateChangeRef,
      handlesRef,
      lastViewBox: lastViewBoxRef.current,
    });

    sceneRef.current = mounted.scene;
    rendererRef.current = mounted.renderer;
    lockedRenderCamRef.current = mounted.lockedRenderCam;
    pbrRigRef.current = mounted.pbrRig;
    controlsRef.current = mounted.controls;

    const stopLoop = startStageTickLoop({
      scene: mounted.scene,
      renderer: mounted.renderer,
      lockedRenderCam: mounted.lockedRenderCam,
      orbitCameraRef,
      controls: mounted.controls,
      pbrRig: mounted.pbrRig,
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
    });

    return () => {
      stopLoop();
      mounted.disposeRendererAndScene();
      controlsRef.current = null;
      pbrRigRef.current = null;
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
    });
  }, [worldNumber, bonusThemeId, activeTableMatId]);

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

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    return rebuildStageRoomAndArchProps({
      scene,
      renderer: rendererRef.current,
      handles: handlesRef.current,
      worldNumber,
      bonusThemeId,
      roomSize,
      customShape,
      customLayout: customRoomLayoutRef.current,
      usePbrLighting,
      isExperimental,
    });
  }, [
    worldNumber,
    bonusThemeId,
    roomSize,
    customShape,
    usePbrLighting,
    isExperimental,
    forceRoomRebuildRev,
  ]);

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
    forceRoomRebuildRev,
  ]);

  // 4. Apply PBR lighting config live whenever lighting mood/sliders/shadows change
  useEffect(() => {
    const rig = pbrRigRef.current;
    if (!rig) return;
    applyStagePbrLighting({
      rig,
      worldNumber,
      bonusThemeId,
      isExperimental,
      customizationExtra,
      isOutage: Boolean(sceneSnapshotRef.current?.electricityOutage),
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
    isFloorUpgraded,
    isCarpetUpgraded,
    isDecorUpgraded,
    forceRoomRebuildRev,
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
