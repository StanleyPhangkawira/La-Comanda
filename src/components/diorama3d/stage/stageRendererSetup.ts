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
 * Mounts WebGLRenderer, scene, calibrated locked camera, PBR rig, custom overlay managers,
 * and OrbitControls inside `container`.
 */
export function mountStageRendererAndControls(params: {
  container: HTMLDivElement;
  orbitCam: THREE.PerspectiveCamera;
  stageWidth: number;
  stageHeight: number;
  allowOrbitRef: React.RefObject<boolean>;
  onOrbitChangeRef: React.RefObject<() => void>;
  onOrbitDragStateChangeRef?: React.RefObject<((orbiting: boolean) => void) | undefined>;
  handlesRef: React.RefObject<ActiveStageHandles>;
  lastViewBox: { vx: number; vy: number; vbW: number; vbH: number } | null;
}): StageRendererContext {
  const {
    container,
    orbitCam,
    stageWidth,
    stageHeight,
    allowOrbitRef,
    onOrbitChangeRef,
    onOrbitDragStateChangeRef,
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
  const controls = new OrbitControls(orbitCam, container.parentElement ?? renderer.domElement);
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
  controls.enabled = allowOrbitRef.current;
  controls.update();

  const handleControlChange = () => {
    if (!allowOrbitRef.current) return;
    orbitCam.updateMatrixWorld(true);
    onOrbitChangeRef.current();
  };
  const handleControlStart = () => {
    if (allowOrbitRef.current) onOrbitDragStateChangeRef?.current?.(true);
  };
  const handleControlEnd = () => {
    onOrbitDragStateChangeRef?.current?.(false);
  };
  controls.addEventListener('change', handleControlChange);
  controls.addEventListener('start', handleControlStart);
  controls.addEventListener('end', handleControlEnd);

  const disposeRendererAndScene = () => {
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
