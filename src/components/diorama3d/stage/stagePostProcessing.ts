import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { getDevicePerfProfile } from '../../../utils/devicePerfTier';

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
 * Generates a warm golden-hour bistro PMREM reflection environment so glazed floor tiles,
 * satin wood moldings, brass sconces, and metallic range hoods reflect warm window light
 * and honey wood bounce instead of neutral grey studio boxes.
 */
export function createWarmBistroEnvTexture(
  renderer: THREE.WebGLRenderer
): { texture: THREE.Texture; dispose: () => void } | null {
  let pmrem: THREE.PMREMGenerator | null = null;
  const envScene = new THREE.Scene();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  try {
    envScene.background = new THREE.Color('#6E472C');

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

    // Warm sunlit cream ceiling dome bounce
    addPanel(26, 20, '#FFF1D2', 1.45, [0, 9.5, 0], [Math.PI / 2, 0, 0]);
    // Golden floor bounce below
    addPanel(26, 20, '#D98C36', 0.85, [0, -7, 0], [-Math.PI / 2, 0, 0]);

    // Three bright golden-hour window light cards along the back (-Z) wall for crisp floor reflections
    ([-5.5, -0.5, 4.5] as const).forEach((wx) => {
      addPanel(3.4, 5.2, '#FFF5D6', 3.4, [wx, 2.2, -9.8], [0, 0, 0]);
    });
    // Warm glowing kitchen hood light card on back-right
    addPanel(3.2, 2.4, '#FFE3A8', 2.0, [8.6, 2.6, -9.6], [0, 0, 0]);

    // Warm sunlit wood wall bounce panels on left, right, and front
    addPanel(20, 12, '#B67242', 1.15, [-11, 1.5, 0], [0, Math.PI / 2, 0]);
    addPanel(20, 12, '#A56A3F', 1.05, [11, 1.5, 0], [0, -Math.PI / 2, 0]);
    addPanel(24, 12, '#F5C484', 1.1, [0, 2.5, 11], [0, Math.PI, 0]);

    // Accent warm brass sconce hot-spots along side walls
    ([-4.2, 4.2] as const).forEach((sz) => {
      addPanel(1.6, 1.8, '#FFD27D', 2.4, [-10.6, 1.8, sz], [0, Math.PI / 2, 0]);
      addPanel(1.6, 1.8, '#FFD27D', 2.4, [10.6, 1.8, sz], [0, -Math.PI / 2, 0]);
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
    if (!canUseComposer || composerFailed) return false;
    if (composer && renderPass && bloomPass) return true;
    try {
      const pixelRatio = renderer.getPixelRatio();
      renderTarget = new THREE.WebGLRenderTarget(
        Math.max(1, Math.round(curW * pixelRatio)),
        Math.max(1, Math.round(curH * pixelRatio)),
        {
          type: THREE.HalfFloatType,
          // 2x MSAA (instead of 4x) cuts offscreen bandwidth in half while keeping edges smooth
          samples: perfProfile.antialias ? 2 : 0,
        }
      );
      composer = new EffectComposer(renderer, renderTarget);
      composer.setPixelRatio(pixelRatio);
      composer.setSize(curW, curH);

      renderPass = new RenderPass(scene, initialCamera);
      // Half-res bloom mip chain (~4x faster GPU blur passes, softer golden glow!)
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.round(curW * 0.5)), Math.max(1, Math.round(curH * 0.5))),
        bloomCfg.strength,
        bloomCfg.radius,
        bloomCfg.threshold
      );
      outputPass = new OutputPass();

      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
      return true;
    } catch {
      composerFailed = true;
      dispose();
      return false;
    }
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
