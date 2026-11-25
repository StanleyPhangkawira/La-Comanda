import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  LIGHTING_MOOD_SPECS,
  LightingMoodPreset,
  RoomLightingConfig,
} from '../../utils/roomCustomizationTypes';

export interface PbrLightingRigHandle {
  group: THREE.Group;
  applyConfig: (
    config: RoomLightingConfig,
    options: {
      isExperimental: boolean;
      isSoftwareGl: boolean;
      isOutage: boolean;
      fallbackBackdropHex: string;
    }
  ) => void;
  update: (elapsedSec: number, isOutage: boolean) => void;
  dispose: () => void;
}

/**
 * Full PBR lighting, IBL (RoomEnvironment), soft shadows (PCFSoftShadowMap),
 * and glowing accent PointLight rig used by:
 * - All 5 experimental 3D worlds (always enabled)
 * - Standard Worlds 1-12 whenever a non-DEFAULT Room Editor lighting mood is chosen
 */
export function createPbrLightingRig(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  isSoftwareGl: boolean
): PbrLightingRigHandle {
  const group = new THREE.Group();
  group.name = 'pbr_lighting_rig';

  let envRT: THREE.WebGLRenderTarget | null = null;
  let pmrem: THREE.PMREMGenerator | null = null;
  if (!isSoftwareGl) {
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    } catch {
      envRT = null;
    }
  }

  // Warm/cool 3-point lighting rig
  const hemiLight = new THREE.HemisphereLight('#DCEFFF', '#4A3628', 0.9);
  hemiLight.position.set(0, 1200, 0);
  group.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#FFF4E0', 1.2);
  keyLight.position.set(-460, 1420, 580);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(isSoftwareGl ? 512 : 2048, isSoftwareGl ? 512 : 2048);
  keyLight.shadow.camera.near = 150;
  keyLight.shadow.camera.far = 4800;
  keyLight.shadow.camera.left = -2400;
  keyLight.shadow.camera.right = 2400;
  keyLight.shadow.camera.top = 1800;
  keyLight.shadow.camera.bottom = -1800;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 2.0;
  keyLight.shadow.radius = 3.2;
  group.add(keyLight);
  group.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight('#93C5FD', 0.42);
  rimLight.position.set(-680, 740, -640);
  group.add(rimLight);

  // Localized glowing fixture lights (capped at 4 for crisp 60fps performance)
  const fixtureAnchors: Array<[number, number, number]> = [
    [-460, 260, -180],
    [0, 310, -210],
    [460, 260, -180],
    [0, 220, 240],
  ];
  const fixtureLights = fixtureAnchors.map(([x, y, z], idx) => {
    const pt = new THREE.PointLight('#FFD68A', 0, 1100, 1.35);
    pt.position.set(x, y, z);
    pt.name = `pbr_fixture_light_${idx}`;
    group.add(pt);
    return pt;
  });

  let activeBaseKeyIntensity = 1.0;
  let activeBaseHemiIntensity = 0.9;
  let activeBaseFixtureIntensity = 0;
  let pbrActive = false;

  const applyConfig: PbrLightingRigHandle['applyConfig'] = (
    config,
    { isExperimental, isSoftwareGl: swGl, isOutage, fallbackBackdropHex }
  ) => {
    const useCustomMood = config.preset !== 'DEFAULT';
    pbrActive = isExperimental || useCustomMood;

    const effectivePreset: LightingMoodPreset = config.preset;
    const spec = LIGHTING_MOOD_SPECS[effectivePreset] ?? LIGHTING_MOOD_SPECS.DEFAULT;

    if (pbrActive) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = isOutage ? 0.65 : 1.06;
      const allowShadows = !swGl && config.enableShadows;
      renderer.shadowMap.enabled = allowShadows;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      keyLight.castShadow = allowShadows;
      if (envRT) {
        scene.environment = envRT.texture;
      }
      if (useCustomMood && spec.backdropTint) {
        scene.background = new THREE.Color(spec.backdropTint);
      } else {
        scene.background = new THREE.Color(fallbackBackdropHex);
      }
    } else {
      // Color-faithful default mode: keep NoToneMapping & original MeshBasicMaterial colors 100% untouched,
      // while enabling soft directional PCFSoftShadowMap strictly for the transparent warm-plum shadow catcher!
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.toneMappingExposure = 1.0;
      const allowColorFaithfulShadows = !swGl && config.enableShadows;
      renderer.shadowMap.enabled = allowColorFaithfulShadows;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      keyLight.castShadow = allowColorFaithfulShadows;
      scene.environment = null;
      scene.background = new THREE.Color(fallbackBackdropHex);
    }

    const colorFaithfulShadowsOn = !pbrActive && !swGl && config.enableShadows;
    group.visible = pbrActive || colorFaithfulShadowsOn;
    hemiLight.visible = pbrActive;
    rimLight.visible = pbrActive;
    fixtureLights.forEach((pt) => {
      pt.visible = pbrActive;
    });

    if (colorFaithfulShadowsOn) {
      // Gentle front-top-left studio sun angle for crisp cozy shadows
      keyLight.position.set(-460, 1420, 580);
      keyLight.intensity = isOutage ? 0.35 : 1.0;
      return;
    }

    // Position sun key light from preset azimuth/elevation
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
  };

  const update = (elapsedSec: number, isOutage: boolean) => {
    if (!pbrActive) return;
    if (isOutage) {
      const flicker = Math.sin(elapsedSec * 27) > 0.72 ? 0.32 : 0.12;
      keyLight.intensity = activeBaseKeyIntensity * 0.25;
      fixtureLights.forEach((pt, idx) => {
        pt.intensity = activeBaseFixtureIntensity * (idx % 2 === 0 ? flicker : 0.08);
      });
      return;
    }
    // Gentle organic candle/fixture pulse
    fixtureLights.forEach((pt, idx) => {
      const pulse = 1 + Math.sin(elapsedSec * 1.9 + idx * 1.4) * 0.06;
      pt.intensity = activeBaseFixtureIntensity * pulse;
    });
  };

  const dispose = () => {
    scene.environment = null;
    envRT?.dispose();
    pmrem?.dispose();
    group.clear();
  };

  return { group, applyConfig, update, dispose };
}
