import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  applyOrbitPoseToCamera,
  ORBIT_DEFAULT_TARGET,
} from '../world1CameraMath';
import { syncStageOrbitControlsMode } from './stageRendererSetup';
import type { StagePostProcessingHandle } from './stagePostProcessing';

const _tmpStageSize = new THREE.Vector2();

/**
 * Syncs WebGLRenderer & post-processing dimensions, OrbitControls mode transitions,
 * and reset-camera triggers without per-resize Vector2 allocations.
 */
export function useStageViewportSync(params: {
  rendererRef: React.RefObject<THREE.WebGLRenderer | null>;
  postProcessingRef: React.RefObject<StagePostProcessingHandle | null>;
  controlsRef: React.RefObject<OrbitControls | null>;
  orbitCameraRef: React.RefObject<THREE.PerspectiveCamera>;
  stageSize: { width: number; height: number };
  stageSizeRef: React.RefObject<{ width: number; height: number }>;
  allowOrbitInspect: boolean;
  tableEditorMode: boolean;
  resetCameraSignal: number;
  onOrbitChangeRef: React.RefObject<() => void>;
}): void {
  const {
    rendererRef,
    postProcessingRef,
    controlsRef,
    orbitCameraRef,
    stageSize,
    stageSizeRef,
    allowOrbitInspect,
    tableEditorMode,
    resetCameraSignal,
    onOrbitChangeRef,
  } = params;

  useEffect(() => {
    const renderer = rendererRef.current;
    const w = Math.max(1, Math.round(stageSize.width));
    const h = Math.max(1, Math.round(stageSize.height));
    if (renderer) {
      renderer.getSize(_tmpStageSize);
      if (Math.round(_tmpStageSize.x) !== w || Math.round(_tmpStageSize.y) !== h) {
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
  }, [stageSize.width, stageSize.height, orbitCameraRef, rendererRef, postProcessingRef]);

  const prevAllowOrbitRef = useRef(allowOrbitInspect);

  useEffect(() => {
    const controls = controlsRef.current;
    const wasOrbit = prevAllowOrbitRef.current;
    prevAllowOrbitRef.current = allowOrbitInspect;
    if (!controls) return;
    syncStageOrbitControlsMode(controls, allowOrbitInspect, tableEditorMode);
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
  }, [allowOrbitInspect, tableEditorMode, orbitCameraRef, controlsRef, stageSizeRef, onOrbitChangeRef]);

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
  }, [resetCameraSignal, orbitCameraRef, controlsRef, stageSizeRef, onOrbitChangeRef]);
}
