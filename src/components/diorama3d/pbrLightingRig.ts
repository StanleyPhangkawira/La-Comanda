import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getDevicePerfProfile } from '../../utils/devicePerfTier';
import { createWorldEnvTexture } from './stage/stagePostProcessing';
import { WORLD1_LIGHTING_ENV } from '../../worlds/world1BistroVisual';
import type { WorldLightingEnvProfile } from '../../worlds/worldVisualTypes';
import {
  LIGHTING_MOOD_SPECS,
  LightingMoodPreset,
  RoomLightingConfig,
} from '../../utils/roomCustomizationTypes';
import {
  DEFAULT_ROOM_LOOK_CONFIG,
  RoomLookConfig,
  RoomToneMappingMode,
} from '../../utils/roomLookConfig';

export interface PbrLightingRigHandle {
  group: THREE.Group;
  applyConfig: (
    config: RoomLightingConfig,
    options: {
      isExperimental: boolean;
      stylizedPbrPrototype?: boolean;
      isSoftwareGl: boolean;
      isOutage: boolean;
      fallbackBackdropHex: string;
      roomWidth?: number;
      roomDepth?: number;
      lookConfig?: RoomLookConfig;
      worldEnvProfile?: WorldLightingEnvProfile;
    }
  ) => void;
  applyLookOverrides: (
    look: RoomLookConfig,
    options: {
      isOutage: boolean;
      isSoftwareGl: boolean;
      roomWidth?: number;
      roomDepth?: number;
    }
  ) => void;
  markShadowsDirty: () => void;
  getActiveLightCount: () => number;
  update: (elapsedSec: number, isOutage: boolean) => void;
  dispose: () => void;
}

function mapToneMapping(mode: RoomToneMappingMode): THREE.ToneMapping {
  switch (mode) {
    case 'ACES':
      return THREE.ACESFilmicToneMapping;
    case 'REINHARD':
      return THREE.ReinhardToneMapping;
    case 'LINEAR':
      return THREE.LinearToneMapping;
    case 'NONE':
      return THREE.NoToneMapping;
    case 'NEUTRAL':
    default:
      return THREE.NeutralToneMapping;
  }
}

/**
 * Full PBR lighting, warm PMREM IBL, fast room-fitted shadow maps (with static-frame caching),
 * and optional accent fill lights for Stylized PBR & experimental 3D worlds.
 */
export function createPbrLightingRig(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  isSoftwareGl: boolean
): PbrLightingRigHandle {
  const group = new THREE.Group();
  group.name = 'pbr_lighting_rig';

  const perfProfile = getDevicePerfProfile(isSoftwareGl);
  let envRT: THREE.WebGLRenderTarget | null = null;
  let pmrem: THREE.PMREMGenerator | null = null;
  const worldEnvCache = new Map<string, { texture: THREE.Texture; dispose: () => void } | null>();
  let activeWorldEnvProfile: WorldLightingEnvProfile = WORLD1_LIGHTING_ENV;

  const ensureEnvTexture = (): THREE.Texture | null => {
    if (isSoftwareGl) return null;
    if (envRT) return envRT.texture;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRT = pmrem.fromScene(roomEnv, 0.04);
      roomEnv.dispose();
      return envRT.texture;
    } catch {
      envRT = null;
      return null;
    }
  };

  const ensureWorldEnvTexture = (profile: WorldLightingEnvProfile): THREE.Texture | null => {
    if (isSoftwareGl) return null;
    if (worldEnvCache.has(profile.id)) {
      const cached = worldEnvCache.get(profile.id);
      return cached ? cached.texture : ensureEnvTexture();
    }
    const created = createWorldEnvTexture(renderer, profile);
    worldEnvCache.set(profile.id, created);
    return created ? created.texture : ensureEnvTexture();
  };

  const hemiLight = new THREE.HemisphereLight('#DCEFFF', '#4A3628', 0.9);
  hemiLight.position.set(0, 1200, 0);
  group.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#FFF4E0', 1.2);
  keyLight.position.set(-460, 1420, 580);
  keyLight.castShadow = !isSoftwareGl;
  const initShadowSize = Math.min(1024, perfProfile.shadowMapSize);
  keyLight.shadow.mapSize.set(initShadowSize, initShadowSize);
  keyLight.shadow.camera.near = 150;
  keyLight.shadow.camera.far = 4800;
  keyLight.shadow.camera.left = -2400;
  keyLight.shadow.camera.right = 2400;
  keyLight.shadow.camera.top = 1800;
  keyLight.shadow.camera.bottom = -1800;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 2.0;
  keyLight.shadow.radius = 2.6;
  group.add(keyLight);
  group.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight('#93C5FD', 1.4);
  rimLight.position.set(-680, 740, -640);
  group.add(rimLight);

  // Localized overhead chandelier / pendant PointLights (physically calibrated for Three.js r187)
  const fixtureAnchors: Array<[number, number, number]> = [
    [-340, 305, -145],
    [340, 305, -145],
    [-320, 295, 135],
    [350, 295, 135],
  ];
  const fixtureLights = fixtureAnchors.map(([x, y, z], idx) => {
    const pt = new THREE.PointLight('#FFD68A', 0, 1350, 1.15);
    pt.position.set(x, y, z);
    pt.name = `pbr_fixture_light_${idx}`;
    pt.visible = false;
    group.add(pt);
    return pt;
  });

  let activeBaseKeyIntensity = 1.0;
  let activeBaseHemiIntensity = 0.9;
  let activeBaseFixtureIntensity = 0;
  let activeShadowMapSize = initShadowSize;
  let pbrActive = false;
  let cozyRigActive = false;

  const setShadowMapSize = (nextSize: number) => {
    if (nextSize === activeShadowMapSize) return;
    activeShadowMapSize = nextSize;
    keyLight.shadow.mapSize.set(nextSize, nextSize);
    if (keyLight.shadow.map) {
      keyLight.shadow.map.dispose();
      keyLight.shadow.map = null;
    }
    renderer.shadowMap.needsUpdate = true;
  };

  const markShadowsDirty = () => {
    if (renderer.shadowMap.enabled) {
      renderer.shadowMap.needsUpdate = true;
    }
  };

  const applyLookOverrides: PbrLightingRigHandle['applyLookOverrides'] = (
    look,
    { isOutage, isSoftwareGl: swGl, roomWidth = 1416, roomDepth = 724 }
  ) => {
    if (!cozyRigActive) return;

    renderer.toneMapping = mapToneMapping(look.toneMapping);
    renderer.toneMappingExposure = isOutage ? look.exposure * 0.44 : look.exposure;

    const allowShadows = !swGl && look.shadowQuality !== 'OFF';
    renderer.shadowMap.enabled = allowShadows;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = !look.staticShadowCache;
    keyLight.castShadow = allowShadows;
    if (allowShadows) {
      const targetSize =
        look.shadowQuality === '512'
          ? 512
          : look.shadowQuality === '2048' || perfProfile.shadowMapSize >= 2048
            ? 2048
            : 1024;
      setShadowMapSize(Math.min(targetSize, perfProfile.shadowMapSize));
      keyLight.shadow.radius = look.shadowSoftness;
      keyLight.shadow.bias = look.shadowBias;
      keyLight.shadow.normalBias = 1.35;
      // Cover full expanded room shells (+184u left/right, +128u back) + 520u double-height walls
      // so corners never clip outside the orthographic shadow frustum.
      const expandedW = roomWidth + 440;
      const expandedD = roomDepth + 320;
      const halfSpanX = Math.max(1360, expandedW * 0.78);
      const halfSpanY = Math.max(1120, expandedD * 1.06);
      keyLight.target.position.set(0, 60, -56);
      keyLight.target.updateMatrixWorld();
      keyLight.shadow.camera.left = -halfSpanX;
      keyLight.shadow.camera.right = halfSpanX;
      keyLight.shadow.camera.top = halfSpanY;
      keyLight.shadow.camera.bottom = -halfSpanY;
      keyLight.shadow.camera.near = 160;
      keyLight.shadow.camera.far = 4400;
      keyLight.shadow.camera.updateProjectionMatrix();
    }

    const envTex = ensureWorldEnvTexture(activeWorldEnvProfile);
    scene.environment = envTex;
    scene.environmentIntensity = envTex ? (isOutage ? look.envIntensity * 0.2 : look.envIntensity) : 1.0;
    const bgHex =
      activeWorldEnvProfile.id !== 'world-1-warm-bistro' &&
      look.backgroundHex === DEFAULT_ROOM_LOOK_CONFIG.backgroundHex
        ? activeWorldEnvProfile.bgHex
        : look.backgroundHex;
    scene.background = new THREE.Color(bgHex);

    // Indoor roofed worlds (W1 Bistro, W3 Clockwork Brasserie, W6 Downtown Studio) use warm
    // overhead chandelier/pendant PointLights + slightly angled window/skylight sun;
    // W4 Market & W5 Coastal remain roofless open-sky spaces.
    const indoorLampSpec =
      activeWorldEnvProfile.id === 'world-1-warm-bistro'
        ? { color: '#FFD28A', intensity: 360, maxSunElev: 52 }
        : activeWorldEnvProfile.id === 'world-3-clockwork-brasserie'
          ? { color: '#FFE2A8', intensity: 330, maxSunElev: 54 }
          : activeWorldEnvProfile.id === 'world-6-downtown-studio'
            ? { color: '#FFC878', intensity: 390, maxSunElev: 48 }
            : null;

    // Position golden-hour sun key light from azimuth & elevation degrees
    const rad = 1480;
    const az = (look.keyAzimuthDeg * Math.PI) / 180;
    const targetElevDeg = indoorLampSpec
      ? Math.min(look.keyElevationDeg, indoorLampSpec.maxSunElev)
      : look.keyElevationDeg;
    const el = (Math.max(12, Math.min(85, targetElevDeg)) * Math.PI) / 180;
    keyLight.position.set(
      Math.sin(az) * Math.cos(el) * rad,
      Math.max(260, Math.sin(el) * rad),
      -Math.cos(az) * Math.cos(el) * rad
    );
    keyLight.color.set(look.keyColor);
    hemiLight.color.set(look.hemiSkyColor);
    hemiLight.groundColor.set(look.hemiGroundColor);
    rimLight.position.set(160, 420, 920);
    rimLight.color.set(look.rimColor);

    activeBaseKeyIntensity = look.keyIntensity;
    activeBaseHemiIntensity = look.hemiIntensity;
    keyLight.intensity = isOutage ? activeBaseKeyIntensity * 0.18 : activeBaseKeyIntensity;
    hemiLight.intensity = isOutage ? activeBaseHemiIntensity * 0.32 : activeBaseHemiIntensity;
    rimLight.intensity = isOutage ? look.rimIntensity * 0.25 : look.rimIntensity;

    // Warm overhead chandelier/pendant PointLights:
    // Gate auto PointLights by device GPU tier so mobile tile GPUs don't evaluate 4 extra
    // per-pixel PointLights across every MeshStandardMaterial fragment.
    const manualCount =
      look.sconceLightMode === 'FOUR' ? 4 : look.sconceLightMode === 'TWO' ? 2 : 0;
    const autoIndoorCount = !indoorLampSpec
      ? 0
      : perfProfile.isMobile || perfProfile.tier === 'LOW_POWER'
      ? 0
      : perfProfile.tier === 'BALANCED'
      ? 2
      : 4;
    const activeCount = manualCount > 0 ? manualCount : autoIndoorCount;
    const lampColor = manualCount > 0 ? look.sconceGlowColor : indoorLampSpec?.color ?? look.sconceGlowColor;
    activeBaseFixtureIntensity =
      activeCount > 0 ? (indoorLampSpec ? indoorLampSpec.intensity : 320) : 0;

    // When mobile/low-power disables auto PointLights on indoor worlds, add a subtle warm
    // hemisphere + env boost so the room retains its cozy golden-hour brightness at 0 ALU cost.
    if (indoorLampSpec && activeCount === 0 && !isOutage) {
      hemiLight.intensity = activeBaseHemiIntensity * 1.16;
      if (envTex) {
        scene.environmentIntensity = look.envIntensity * 1.12;
      }
    }

    fixtureLights.forEach((pt, idx) => {
      const enabled = idx < activeCount;
      pt.visible = enabled;
      pt.color.set(lampColor);
      pt.intensity = enabled ? (isOutage ? activeBaseFixtureIntensity * 0.12 : activeBaseFixtureIntensity) : 0;
    });

    markShadowsDirty();
  };

  const applyConfig: PbrLightingRigHandle['applyConfig'] = (
    config,
    {
      isExperimental,
      stylizedPbrPrototype = false,
      isSoftwareGl: swGl,
      isOutage,
      fallbackBackdropHex,
      roomWidth = 1416,
      roomDepth = 724,
      lookConfig = DEFAULT_ROOM_LOOK_CONFIG,
      worldEnvProfile,
    }
  ) => {
    if (worldEnvProfile) {
      activeWorldEnvProfile = worldEnvProfile;
    }
    const useCustomMood = config.preset !== 'DEFAULT';
    const useCozyPrototypeRig = stylizedPbrPrototype && !useCustomMood && !isExperimental;
    cozyRigActive = useCozyPrototypeRig;
    pbrActive = isExperimental || useCustomMood || useCozyPrototypeRig;

    const effectivePreset: LightingMoodPreset = config.preset;
    const spec = LIGHTING_MOOD_SPECS[effectivePreset] ?? LIGHTING_MOOD_SPECS.DEFAULT;

    const colorFaithfulShadowsOn = !pbrActive && !swGl && config.enableShadows;
    group.visible = pbrActive || colorFaithfulShadowsOn;
    hemiLight.visible = pbrActive;
    rimLight.visible = pbrActive;

    if (useCozyPrototypeRig) {
      applyLookOverrides(lookConfig, { isOutage, isSoftwareGl: swGl, roomWidth, roomDepth });
      return;
    }

    renderer.shadowMap.autoUpdate = false;
    fixtureLights.forEach((pt) => {
      pt.visible = pbrActive;
    });

    if (pbrActive) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = isOutage ? 0.65 : 1.06;
      const allowShadows = !swGl && config.enableShadows;
      renderer.shadowMap.enabled = allowShadows;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      keyLight.castShadow = allowShadows;
      keyLight.shadow.camera.left = -2400;
      keyLight.shadow.camera.right = 2400;
      keyLight.shadow.camera.top = 1800;
      keyLight.shadow.camera.bottom = -1800;
      keyLight.shadow.camera.updateProjectionMatrix();
      const envTex = ensureEnvTexture();
      if (envTex) {
        scene.environment = envTex;
        scene.environmentIntensity = 1.0;
      }
      scene.background = new THREE.Color(
        useCustomMood && spec.backdropTint ? spec.backdropTint : fallbackBackdropHex
      );
      markShadowsDirty();
    } else {
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.toneMappingExposure = 1.0;
      const allowColorFaithfulShadows = !swGl && config.enableShadows;
      renderer.shadowMap.enabled = allowColorFaithfulShadows;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      keyLight.castShadow = allowColorFaithfulShadows;
      keyLight.shadow.camera.left = -2400;
      keyLight.shadow.camera.right = 2400;
      keyLight.shadow.camera.top = 1800;
      keyLight.shadow.camera.bottom = -1800;
      keyLight.shadow.camera.updateProjectionMatrix();
      scene.environment = null;
      scene.background = new THREE.Color(fallbackBackdropHex);
      if (colorFaithfulShadowsOn) {
        keyLight.position.set(-460, 1420, 580);
        keyLight.intensity = isOutage ? 0.35 : 1.0;
        markShadowsDirty();
      }
      return;
    }

    const radius = 1480;
    const elev = spec.sunElevation;
    const azim = spec.sunAzimuth;
    keyLight.position.set(
      Math.sin(azim) * Math.cos(elev) * radius,
      Math.max(360, Math.sin(elev) * radius),
      Math.cos(azim) * Math.cos(elev) * radius
    );
    keyLight.color.set(spec.keyColor);
    hemiLight.color.set(spec.hemiSky);
    hemiLight.groundColor.set(spec.hemiGround);
    rimLight.color.set(spec.hemiSky);

    activeBaseKeyIntensity = config.keyIntensity * 1.45;
    activeBaseHemiIntensity = config.ambientIntensity * 0.95;
    activeBaseFixtureIntensity = config.fixtureGlow * 28000;

    keyLight.intensity = isOutage ? activeBaseKeyIntensity * 0.28 : activeBaseKeyIntensity;
    hemiLight.intensity = isOutage ? activeBaseHemiIntensity * 0.35 : activeBaseHemiIntensity;
    rimLight.intensity = isOutage ? 0.14 : config.ambientIntensity * 0.45;
    fixtureLights.forEach((pt) => {
      pt.color.set(spec.fixtureColor);
      pt.intensity = isOutage ? activeBaseFixtureIntensity * 0.15 : activeBaseFixtureIntensity;
    });
    markShadowsDirty();
  };

  const getActiveLightCount = (): number => {
    if (!group.visible) return 0;
    let count = 0;
    if (keyLight.visible && keyLight.intensity > 0.001) count += 1;
    if (hemiLight.visible && hemiLight.intensity > 0.001) count += 1;
    if (rimLight.visible && rimLight.intensity > 0.001) count += 1;
    for (const pt of fixtureLights) {
      if (pt.visible && pt.intensity > 0.001) count += 1;
    }
    return count;
  };

  const update = (elapsedSec: number, isOutage: boolean) => {
    if (!pbrActive) return;
    if (isOutage) {
      const flicker = Math.sin(elapsedSec * 27) > 0.72 ? 0.32 : 0.12;
      keyLight.intensity = activeBaseKeyIntensity * 0.22;
      fixtureLights.forEach((pt, idx) => {
        if (!pt.visible) return;
        pt.intensity = activeBaseFixtureIntensity * (idx % 2 === 0 ? flicker : 0.08);
      });
      return;
    }
    if (activeBaseFixtureIntensity <= 0) return;
    fixtureLights.forEach((pt, idx) => {
      if (!pt.visible) return;
      const pulse = 1 + Math.sin(elapsedSec * 1.9 + idx * 1.4) * 0.06;
      pt.intensity = activeBaseFixtureIntensity * pulse;
    });
  };

  const dispose = () => {
    scene.environment = null;
    for (const entry of worldEnvCache.values()) {
      entry?.dispose();
    }
    worldEnvCache.clear();
    envRT?.dispose();
    pmrem?.dispose();
    group.clear();
  };

  return {
    group,
    applyConfig,
    applyLookOverrides,
    markShadowsDirty,
    getActiveLightCount,
    update,
    dispose,
  };
}
