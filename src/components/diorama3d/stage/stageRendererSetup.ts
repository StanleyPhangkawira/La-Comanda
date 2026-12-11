import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  applyLockedPoseToCamera,
  applyLockedViewBoxToCamera,
  applyOrbitPoseToCamera,
  ORBIT_DEFAULT_TARGET,
} from '../world1CameraMath';
import { createPbrLightingRig, PbrLightingRigHandle } from '../pbrLightingRig';
import { createWorld1CustomPropsAndElevations } from '../world1CustomPropsAndElevations';
import { createWorld1StairsManager } from '../world1StairsMeshBuilder';
import { createWorld1FencesManager } from '../world1FencesBuilder';
import { createWorld1ShadowCatcher3D } from '../world1ShadowCatcher3D';
import { createEditorGhostPreview3D } from '../editor/ghostPreview3D';
import { createEditorTactileFx3D } from '../editor/editorTactileFx3D';
import { createEditorShapeOutline3D } from '../editor/editorShapeOutline3D';
import { createEditorHoverArrows3D } from '../editor/editorHoverArrows3D';
import { ActiveStageHandles, IS_SOFTWARE_GL } from './stageTypes';
import {
  createStagePostProcessing,
  StagePostProcessingHandle,
} from './stagePostProcessing';
import { getDevicePerfProfile } from '../../../utils/devicePerfTier';

export interface StageRendererContext {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  postProcessing: StagePostProcessingHandle;
  lockedRenderCam: THREE.PerspectiveCamera;
  pbrRig: PbrLightingRigHandle;
  controls: OrbitControls;
  ensureEditorManagers: () => void;
  disposeRendererAndScene: () => void;
}

/**
 * Configures OrbitControls mouse/touch bindings:
 * - Room Editor mode: Left-drag stays 100% free for building/picking; Right-drag orbits,
 *   Middle-drag pans, Wheel zooms, and 2-finger pinch orbits/zooms on touchscreens.
 * - Free Inspect mode (outside editor): Left-drag orbits, Right-drag pans.
 */
export function syncStageOrbitControlsMode(
  controls: OrbitControls,
  allowOrbit: boolean,
  tableEditorMode: boolean
): void {
  if (tableEditorMode) {
    controls.enabled = true;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;
    controls.minDistance = 80;
    controls.maxDistance = Infinity;
    controls.mouseButtons = {
      LEFT: null as unknown as THREE.MOUSE,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.touches = {
      ONE: null as unknown as THREE.TOUCH,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
  } else {
    controls.enabled = allowOrbit;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = 1.24;
    controls.minAzimuthAngle = -0.78;
    controls.maxAzimuthAngle = 0.78;
    controls.minDistance = 850;
    controls.maxDistance = 12000;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
  }
}

/**
 * Mounts WebGLRenderer, scene, calibrated locked camera, PBR rig, custom overlay managers,
 * and OrbitControls inside `container`.
 */
export function mountStageRendererAndControls(params: {
  container: HTMLDivElement;
  orbitCam: THREE.PerspectiveCamera;
  stageWidth: number;
  stageHeight: number;
  allowOrbitRef: React.RefObject<boolean>;
  tableEditorModeRef?: React.RefObject<boolean>;
  onOrbitChangeRef: React.RefObject<() => void>;
  onOrbitDragStateChangeRef?: React.RefObject<((orbiting: boolean) => void) | undefined>;
  onRequestEnableOrbitRef?: React.RefObject<(() => void) | undefined>;
  handlesRef: React.RefObject<ActiveStageHandles>;
  lastViewBox: { vx: number; vy: number; vbW: number; vbH: number } | null;
}): StageRendererContext {
  const {
    container,
    orbitCam,
    stageWidth,
    stageHeight,
    allowOrbitRef,
    tableEditorModeRef,
    onOrbitChangeRef,
    onOrbitDragStateChangeRef,
    onRequestEnableOrbitRef,
    handlesRef,
    lastViewBox,
  } = params;

  const scene = new THREE.Scene();

  const lockedRenderCam = new THREE.PerspectiveCamera();
  applyLockedPoseToCamera(lockedRenderCam);
  if (lastViewBox) {
    applyLockedViewBoxToCamera(
      lockedRenderCam,
      lastViewBox.vx,
      lastViewBox.vy,
      lastViewBox.vbW,
      lastViewBox.vbH
    );
  }

  const perfProfile = getDevicePerfProfile(IS_SOFTWARE_GL);
  const renderer = new THREE.WebGLRenderer({
    antialias: perfProfile.antialias,
    powerPreference: 'high-performance',
    alpha: false,
    stencil: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, perfProfile.maxPixelRatio));
  renderer.setSize(Math.max(1, stageWidth), Math.max(1, stageHeight), false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const pbrRig = createPbrLightingRig(renderer, scene, IS_SOFTWARE_GL);
  scene.add(pbrRig.group);

  const postProcessing = createStagePostProcessing({
    renderer,
    scene,
    initialCamera: lockedRenderCam,
    width: stageWidth,
    height: stageHeight,
    isSoftwareGl: IS_SOFTWARE_GL,
  });

  const customExtrasMgr = createWorld1CustomPropsAndElevations();
  scene.add(customExtrasMgr.group);
  handlesRef.current.customExtrasMgr = customExtrasMgr;

  const stairsMgr = createWorld1StairsManager();
  scene.add(stairsMgr.group);
  handlesRef.current.stairsMgr = stairsMgr;

  const fencesMgr = createWorld1FencesManager();
  scene.add(fencesMgr.group);
  handlesRef.current.fencesMgr = fencesMgr;

  const shadowCatcherMgr = createWorld1ShadowCatcher3D();
  scene.add(shadowCatcherMgr.group);
  handlesRef.current.shadowCatcherMgr = shadowCatcherMgr;

  let editorManagersMounted = false;
  const ensureEditorManagers = () => {
    if (editorManagersMounted) return;
    editorManagersMounted = true;
    const ghostPreviewMgr = createEditorGhostPreview3D();
    scene.add(ghostPreviewMgr.group);
    handlesRef.current.ghostPreviewMgr = ghostPreviewMgr;

    const tactileFxMgr = createEditorTactileFx3D();
    scene.add(tactileFxMgr.group);
    handlesRef.current.tactileFxMgr = tactileFxMgr;

    const shapeOutlineMgr = createEditorShapeOutline3D();
    scene.add(shapeOutlineMgr.group);
    handlesRef.current.shapeOutlineMgr = shapeOutlineMgr;

    const hoverArrowsMgr = createEditorHoverArrows3D();
    scene.add(hoverArrowsMgr.group);
    handlesRef.current.hoverArrowsMgr = hoverArrowsMgr;
  };
  if (tableEditorModeRef?.current) {
    ensureEditorManagers();
  }

  applyOrbitPoseToCamera(orbitCam, stageWidth, stageHeight);
  const controlsEl = container.parentElement ?? renderer.domElement;
  const controls = new OrbitControls(orbitCam, controlsEl);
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
  syncStageOrbitControlsMode(
    controls,
    allowOrbitRef.current,
    Boolean(tableEditorModeRef?.current)
  );
  controls.update();

  // Prevent OrbitControls from calling setPointerCapture on left-click in Room Editor
  // (OrbitControls captures unconditionally in onPointerDown even when mouseButtons.LEFT is null).
  const guardEditorPointerDown = (e: PointerEvent) => {
    if (!tableEditorModeRef?.current) return;
    if (e.pointerType === 'mouse') {
      controls.enabled = e.button === 2 || e.button === 1;
    } else {
      controls.enabled = true;
    }
  };
  const guardEditorWheel = () => {
    if (tableEditorModeRef?.current) {
      controls.enabled = true;
    }
  };
  controlsEl.addEventListener('pointerdown', guardEditorPointerDown, { capture: true });
  controlsEl.addEventListener('wheel', guardEditorWheel, { capture: true, passive: true });

  const handleControlChange = () => {
    if (!allowOrbitRef.current) {
      if (tableEditorModeRef?.current) {
        onRequestEnableOrbitRef?.current?.();
      } else {
        return;
      }
    }
    orbitCam.updateMatrixWorld(true);
    onOrbitChangeRef.current();
  };
  const handleControlStart = () => {
    if (tableEditorModeRef?.current && !allowOrbitRef.current) {
      onRequestEnableOrbitRef?.current?.();
    }
    if (allowOrbitRef.current || tableEditorModeRef?.current) {
      onOrbitDragStateChangeRef?.current?.(true);
    }
  };
  const handleControlEnd = () => {
    onOrbitDragStateChangeRef?.current?.(false);
  };
  controls.addEventListener('change', handleControlChange);
  controls.addEventListener('start', handleControlStart);
  controls.addEventListener('end', handleControlEnd);

  // Smooth WASD / Arrow-key ground-plane camera glide in Room Editor (great on 300% builds!)
  const heldPanKeys = new Set<string>();
  const onEditorKeyDown = (e: KeyboardEvent) => {
    if (!tableEditorModeRef?.current || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = e.key.toLowerCase();
    if (
      k === 'w' ||
      k === 'a' ||
      k === 's' ||
      k === 'd' ||
      k === 'arrowup' ||
      k === 'arrowdown' ||
      k === 'arrowleft' ||
      k === 'arrowright'
    ) {
      heldPanKeys.add(k);
    }
  };
  const onEditorKeyUp = (e: KeyboardEvent) => {
    heldPanKeys.delete(e.key.toLowerCase());
  };
  const onEditorBlur = () => heldPanKeys.clear();
  window.addEventListener('keydown', onEditorKeyDown);
  window.addEventListener('keyup', onEditorKeyUp);
  window.addEventListener('blur', onEditorBlur);
  (controls as unknown as { userData?: Record<string, unknown> }).userData = {
    heldPanKeys,
    tableEditorModeRef,
  };

  const disposeRendererAndScene = () => {
    window.removeEventListener('keydown', onEditorKeyDown);
    window.removeEventListener('keyup', onEditorKeyUp);
    window.removeEventListener('blur', onEditorBlur);
    controlsEl.removeEventListener('pointerdown', guardEditorPointerDown, { capture: true });
    controlsEl.removeEventListener('wheel', guardEditorWheel, { capture: true });
    controls.removeEventListener('change', handleControlChange);
    controls.removeEventListener('start', handleControlStart);
    controls.removeEventListener('end', handleControlEnd);
    controls.dispose();
    const h = handlesRef.current;
    h.people2DMgr?.dispose();
    h.people3DMgr?.dispose();
    h.patioAwningMgr?.dispose();
    h.stationsMgr?.dispose();
    h.customExtrasMgr?.dispose();
    h.stairsMgr?.dispose();
    h.fencesMgr?.dispose();
    h.shadowCatcherMgr?.dispose();
    h.ghostPreviewMgr?.dispose();
    h.tactileFxMgr?.dispose();
    h.shapeOutlineMgr?.dispose();
    h.hoverArrowsMgr?.dispose();
    h.tablesMgr?.dispose();
    h.archProps?.dispose();
    h.floorZones?.dispose();
    h.room?.dispose();
    h.mats?.dispose();
    handlesRef.current = {
      mats: null,
      room: null,
      floorZones: null,
      archProps: null,
      tablesMgr: null,
      customExtrasMgr: null,
      stairsMgr: null,
      fencesMgr: null,
      shadowCatcherMgr: null,
      ghostPreviewMgr: null,
      tactileFxMgr: null,
      shapeOutlineMgr: null,
      hoverArrowsMgr: null,
      stationsMgr: null,
      patioAwningMgr: null,
      people3DMgr: null,
      people2DMgr: null,
    };
    postProcessing.dispose();
    pbrRig.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    scene,
    renderer,
    postProcessing,
    lockedRenderCam,
    pbrRig,
    controls,
    ensureEditorManagers,
    disposeRendererAndScene,
  };
}
