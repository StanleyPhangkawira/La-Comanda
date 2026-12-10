import * as THREE from 'three';
import type { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import type { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import type { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { getDevicePerfProfile } from '../../../utils/devicePerfTier';
import { WORLD1_LIGHTING_ENV } from '../../../worlds/world1BistroVisual';
import type { WorldLightingEnvProfile } from '../../../worlds/worldVisualTypes';

interface LazyPostProcModules {
  EffectComposer: typeof EffectComposer;
  RenderPass: typeof RenderPass;
  UnrealBloomPass: typeof UnrealBloomPass;
  OutputPass: typeof OutputPass;
}

let cachedPostProcPromise: Promise<LazyPostProcModules> | null = null;
function loadPostProcModules(): Promise<LazyPostProcModules> {
  if (!cachedPostProcPromise) {
    cachedPostProcPromise = Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'),
      import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'),
      import('three/addons/postprocessing/OutputPass.js'),
    ]).then(([ec, rp, ub, op]) => ({
      EffectComposer: ec.EffectComposer,
      RenderPass: rp.RenderPass,
      UnrealBloomPass: ub.UnrealBloomPass,
      OutputPass: op.OutputPass,
    }));
  }
  return cachedPostProcPromise;
}

export interface StageBloomOptions {
  enabled: boolean;
  strength: number;
  radius: number;
  threshold: number;
}

export interface StagePostProcessingHandle {
  configureBloom: (opts: StageBloomOptions) => void;
  isBloomActive: () => boolean;
  render: (scene: THREE.Scene, camera: THREE.Camera, allowBloom: boolean, isOutage: boolean) => void;
  setSize: (width: number, height: number) => void;
  dispose: () => void;
}

/**
 * Generates a per-world PMREM reflection environment from a `WorldLightingEnvProfile`
 * so glazed floor tiles, satin wood moldings, stucco, and brass fixtures reflect each world's sky/walls.
 */
export function createWorldEnvTexture(
  renderer: THREE.WebGLRenderer,
  profile: WorldLightingEnvProfile
): { texture: THREE.Texture; dispose: () => void } | null {
  let pmrem: THREE.PMREMGenerator | null = null;
  const envScene = new THREE.Scene();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  try {
    envScene.background = new THREE.Color(profile.bgHex);

    const addPanel = (
      w: number,
      h: number,
      hex: string,
      intensity: number,
      pos: [number, number, number],
      rot: [number, number, number]
    ) => {
      const geo = new THREE.PlaneGeometry(w, h);
      const col = new THREE.Color(hex).multiplyScalar(intensity);
      const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(rot[0], rot[1], rot[2]);
      envScene.add(mesh);
      geos.push(geo);
      mats.push(mat);
    };

    // Sunlit ceiling dome bounce
    addPanel(26, 20, profile.ceilingHex, profile.ceilingIntensity, [0, 9.5, 0], [Math.PI / 2, 0, 0]);
    // Floor bounce below
    addPanel(26, 20, profile.floorHex, profile.floorIntensity, [0, -7, 0], [-Math.PI / 2, 0, 0]);

    // Three window light cards along the back (-Z) wall for crisp floor reflections
    ([-5.5, -0.5, 4.5] as const).forEach((wx) => {
      addPanel(3.4, 5.2, profile.windowHex, profile.windowIntensity, [wx, 2.2, -9.8], [0, 0, 0]);
    });
    // Kitchen hood light card on back-right
    addPanel(3.2, 2.4, profile.windowHex, profile.windowIntensity * 0.6, [8.6, 2.6, -9.6], [0, 0, 0]);

    // Wall bounce panels on left, right, and front
    addPanel(20, 12, profile.wallLeftHex, 1.15, [-11, 1.5, 0], [0, Math.PI / 2, 0]);
    addPanel(20, 12, profile.wallRightHex, 1.05, [11, 1.5, 0], [0, -Math.PI / 2, 0]);
    addPanel(24, 12, profile.wallFrontHex, 1.1, [0, 2.5, 11], [0, Math.PI, 0]);

    // Accent sconce hot-spots along side walls
    ([-4.2, 4.2] as const).forEach((sz) => {
      addPanel(1.6, 1.8, profile.sconceHex, profile.sconceIntensity, [-10.6, 1.8, sz], [0, Math.PI / 2, 0]);
      addPanel(1.6, 1.8, profile.sconceHex, profile.sconceIntensity, [10.6, 1.8, sz], [0, -Math.PI / 2, 0]);
    });

    pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromScene(envScene, 0.035);
    pmrem.dispose();
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    envScene.clear();

    return {
      texture: envRT.texture,
      dispose: () => envRT.dispose(),
    };
  } catch {
    pmrem?.dispose();
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    envScene.clear();
    return null;
  }
}

/**
 * Generates a warm golden-hour bistro PMREM reflection environment.
 */
export function createWarmBistroEnvTexture(
  renderer: THREE.WebGLRenderer
): { texture: THREE.Texture; dispose: () => void } | null {
  return createWorldEnvTexture(renderer, WORLD1_LIGHTING_ENV);
}

/**
 * Lazy-allocated, half-resolution selective-bloom post-processing pipeline.
 * Defaults to OFF so normal gameplay renders straight to the hardware framebuffer in 1 pass
 * (0ms FBO/bloom overhead, 0MB extra VRAM). Allocates only when enabled in 3D Look Lab / preset.
 */
export function createStagePostProcessing(params: {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  initialCamera: THREE.Camera;
  width: number;
  height: number;
  isSoftwareGl: boolean;
}): StagePostProcessingHandle {
  const { renderer, scene, initialCamera, width, height, isSoftwareGl } = params;
  const perfProfile = getDevicePerfProfile(isSoftwareGl);
  const canUseComposer = !isSoftwareGl && perfProfile.tier !== 'LOW_POWER';

  let composer: EffectComposer | null = null;
  let renderPass: RenderPass | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let outputPass: OutputPass | null = null;
  let renderTarget: THREE.WebGLRenderTarget | null = null;
  let composerFailed = false;
  let composerLoading = false;
  let disposed = false;
  let lastBloomActive = false;

  let curW = Math.max(1, width);
  let curH = Math.max(1, height);
  let bloomCfg: StageBloomOptions = {
    enabled: false,
    strength: 0.22,
    radius: 0.45,
    threshold: 1.18,
  };

  const ensureComposer = (): boolean => {
    if (!canUseComposer || composerFailed || disposed) return false;
    if (composer && renderPass && bloomPass) return true;
    if (composerLoading) return false;
    composerLoading = true;
    loadPostProcModules()
      .then((mods) => {
        composerLoading = false;
        if (disposed || composerFailed || composer) return;
        try {
          const pixelRatio = renderer.getPixelRatio();
          renderTarget = new THREE.WebGLRenderTarget(
            Math.max(1, Math.round(curW * pixelRatio)),
            Math.max(1, Math.round(curH * pixelRatio)),
            {
              type: THREE.HalfFloatType,
              samples: perfProfile.antialias ? 2 : 0,
            }
          );
          composer = new mods.EffectComposer(renderer, renderTarget);
          composer.setPixelRatio(pixelRatio);
          composer.setSize(curW, curH);

          renderPass = new mods.RenderPass(scene, initialCamera);
          bloomPass = new mods.UnrealBloomPass(
            new THREE.Vector2(Math.max(1, Math.round(curW * 0.5)), Math.max(1, Math.round(curH * 0.5))),
            bloomCfg.strength,
            bloomCfg.radius,
            bloomCfg.threshold
          );
          outputPass = new mods.OutputPass();

          composer.addPass(renderPass);
          composer.addPass(bloomPass);
          composer.addPass(outputPass);
        } catch {
          composerFailed = true;
          dispose();
        }
      })
      .catch(() => {
        composerLoading = false;
        composerFailed = true;
      });
    return false;
  };

  const configureBloom: StagePostProcessingHandle['configureBloom'] = (opts) => {
    bloomCfg = { ...opts };
    if (bloomPass) {
      bloomPass.strength = opts.strength;
      bloomPass.radius = opts.radius;
      bloomPass.threshold = opts.threshold;
    }
  };

  const render: StagePostProcessingHandle['render'] = (
    activeScene,
    activeCam,
    allowBloom,
    isOutage
  ) => {
    const wantBloom = allowBloom && bloomCfg.enabled && bloomCfg.strength > 0.005;
    if (!wantBloom || !ensureComposer() || !composer || !renderPass || !bloomPass) {
      lastBloomActive = false;
      renderer.render(activeScene, activeCam);
      return;
    }
    lastBloomActive = true;
    renderPass.scene = activeScene;
    renderPass.camera = activeCam;
    bloomPass.strength = isOutage ? bloomCfg.strength * 0.5 : bloomCfg.strength;
    bloomPass.radius = bloomCfg.radius;
    bloomPass.threshold = bloomCfg.threshold;
    composer.render();
  };

  const setSize: StagePostProcessingHandle['setSize'] = (nextW, nextH) => {
    curW = Math.max(1, nextW);
    curH = Math.max(1, nextH);
    if (!composer) return;
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(curW, curH);
    bloomPass?.setSize(Math.max(1, Math.round(curW * 0.5)), Math.max(1, Math.round(curH * 0.5)));
  };

  const dispose = () => {
    disposed = true;
    bloomPass?.dispose();
    outputPass?.dispose();
    renderTarget?.dispose();
    composer?.dispose();
    composer = null;
    renderPass = null;
    bloomPass = null;
    outputPass = null;
    renderTarget = null;
    lastBloomActive = false;
  };

  return {
    configureBloom,
    isBloomActive: () => lastBloomActive,
    render,
    setSize,
    dispose,
  };
}
