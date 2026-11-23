import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  applyLockedPoseToCamera,
  applyLockedViewBoxToCamera,
  applyOrbitPoseToCamera,
  ORBIT_DEFAULT_TARGET,
} from '../world1CameraMath';
import { createPbrLightingRig, PbrLightingRigHandle } from '../pbrLightingRig';
import { createWorld1SeatingStyleOverlay } from '../world1SeatingStyleBuilder';
import { createWorld1CustomPropsAndElevations } from '../world1CustomPropsAndElevations';
import { createEditorGhostPreview3D } from '../editor/ghostPreview3D';
import { createEditorTactileFx3D } from '../editor/editorTactileFx3D';
import { ActiveStageHandles, IS_SOFTWARE_GL } from './stageTypes';

export interface StageRendererContext {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  lockedRenderCam: THREE.PerspectiveCamera;
  pbrRig: PbrLightingRigHandle;
  controls: OrbitControls;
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

  const renderer = new THREE.WebGLRenderer({
    antialias: !IS_SOFTWARE_GL,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setPixelRatio(IS_SOFTWARE_GL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(Math.max(1, stageWidth), Math.max(1, stageHeight), false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const pbrRig = createPbrLightingRig(renderer, scene, IS_SOFTWARE_GL);
  scene.add(pbrRig.group);

  const seatingStylesMgr = createWorld1SeatingStyleOverlay();
  scene.add(seatingStylesMgr.group);
  handlesRef.current.seatingStylesMgr = seatingStylesMgr;

  const customExtrasMgr = createWorld1CustomPropsAndElevations();
  scene.add(customExtrasMgr.group);
  handlesRef.current.customExtrasMgr = customExtrasMgr;

  const ghostPreviewMgr = createEditorGhostPreview3D();
  scene.add(ghostPreviewMgr.group);
  handlesRef.current.ghostPreviewMgr = ghostPreviewMgr;

  const tactileFxMgr = createEditorTactileFx3D();
  scene.add(tactileFxMgr.group);
  handlesRef.current.tactileFxMgr = tactileFxMgr;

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

  const disposeRendererAndScene = () => {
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
    h.ghostPreviewMgr?.dispose();
    h.tactileFxMgr?.dispose();
    h.seatingStylesMgr?.dispose();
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
      seatingStylesMgr: null,
      customExtrasMgr: null,
      ghostPreviewMgr: null,
      tactileFxMgr: null,
      stationsMgr: null,
      patioAwningMgr: null,
      people3DMgr: null,
      people2DMgr: null,
    };
    pbrRig.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return { scene, renderer, lockedRenderCam, pbrRig, controls, disposeRendererAndScene };
}
