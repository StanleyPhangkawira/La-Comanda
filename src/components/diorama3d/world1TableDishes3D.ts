import * as THREE from 'three';
import { World1UnlitMaterialPool } from './world1LightingAndMats';
import {
  buildFoodDecaySprite3D,
  computeFoodDecayState,
  FoodDecaySpriteNode,
  pickFoodDishIndex,
  syncFoodDecaySprite3D,
} from './world1FoodDecaySprites3D';

export interface DishVisualEntry {
  root: THREE.Group;
  ringMat: THREE.ShaderMaterial;
  foodSprite: FoodDecaySpriteNode;
  steamGroup: THREE.Group;
  steamPuffs: [THREE.Mesh, THREE.Mesh];
}

export interface DishSharedResources {
  geos: {
    ringPlaneGeo: THREE.PlaneGeometry;
    foodSpritePlaneGeo: THREE.PlaneGeometry;
    foodShadowDiscGeo: THREE.CircleGeometry;
    steamPuffGeo: THREE.SphereGeometry;
  };
  mats: {
    foodShadowMat: THREE.Material;
    steamMat: THREE.Material;
  };
}

const PROGRESS_RING_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const PROGRESS_RING_FRAG = `
uniform float uProgress;
uniform vec3 uTrackColor;
uniform float uTrackOpacity;
uniform vec3 uArcColor;
varying vec2 vUv;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float r0 = 0.80;
  float hw = 0.068;
  float aa = max(fwidth(r), 0.015);
  float trackAlpha = (1.0 - smoothstep(hw - aa, hw + aa, abs(r - r0))) * uTrackOpacity;

  float rem = clamp(1.0 - uProgress, 0.0, 1.0);
  float arcAlpha = 0.0;
  if (rem > 0.002) {
    float cwAngle = atan(p.x, p.y);
    float frac = mod(cwAngle + 6.28318530718, 6.28318530718) / 6.28318530718;
    float ringMask = 1.0 - smoothstep(hw + 0.008 - aa, hw + 0.008 + aa, abs(r - r0));
    if (rem >= 0.998) {
      arcAlpha = ringMask;
    } else {
      float angAa = aa / max(r0, 0.1) / 6.28318530718;
      float sweepMask = 1.0 - smoothstep(rem - angAa, rem + angAa, frac);
      vec2 capStart = vec2(0.0, r0);
      float endRad = rem * 6.28318530718;
      vec2 capEnd = vec2(sin(endRad) * r0, cos(endRad) * r0);
      float dCaps = min(length(p - capStart), length(p - capEnd)) - (hw + 0.008);
      float capMask = 1.0 - smoothstep(-aa, aa, dCaps);
      arcAlpha = max(ringMask * sweepMask, capMask);
    }
  }

  float outAlpha = max(trackAlpha, arcAlpha);
  if (outAlpha <= 0.004) discard;
  vec3 trackPremul = uTrackColor * trackAlpha;
  vec3 outPremul = mix(trackPremul, uArcColor, arcAlpha);
  gl_FragColor = vec4(outPremul / outAlpha, outAlpha);
  #include <colorspace_fragment>
}
`;

const MAIN_TRACK_COLOR = new THREE.Color('#E5DAC8');
const MAIN_ARC_COLOR = new THREE.Color('#2E9E6B');
const DESSERT_TRACK_COLOR = new THREE.Color('#FBCFE8');
const DESSERT_ARC_COLOR = new THREE.Color('#EC4899');
const TAPAS_TRACK_COLOR = new THREE.Color('#FED7AA');
const TAPAS_ARC_COLOR = new THREE.Color('#EA580C');

export function createDishSharedResources(
  mats: World1UnlitMaterialPool,
  trackShared: <T extends THREE.BufferGeometry>(g: T) => T,
  _sharedGeos?: {
    plateGeo: THREE.CylinderGeometry;
    plateWellGeo: THREE.CylinderGeometry;
    cutleryGeo: THREE.BoxGeometry;
    mugGeo: THREE.CylinderGeometry;
  }
): DishSharedResources {
  return {
    geos: {
      // Larger eating ring + generous 42x42 hand-painted Spanish dish sprite
      ringPlaneGeo: trackShared(new THREE.PlaneGeometry(48, 48)),
      foodSpritePlaneGeo: trackShared(new THREE.PlaneGeometry(42, 42)),
      foodShadowDiscGeo: trackShared(new THREE.CircleGeometry(15.5, 18)),
      steamPuffGeo: trackShared(new THREE.SphereGeometry(2.1, 7, 6)),
    },
    mats: {
      foodShadowMat: mats.getSolid('#2A1824', 0.24),
      steamMat: mats.getSolid('#FFFDF7', 0.78),
    },
  };
}

export function buildSeatDish3D(
  res: DishSharedResources,
  trackLocalMat: <T extends THREE.Material>(m: T) => T,
  posX: number,
  posY: number,
  posZ: number
): DishVisualEntry {
  const { geos, mats } = res;
  const dGrp = new THREE.Group();
  dGrp.position.set(posX, posY, posZ);

  const ringMat = trackLocalMat(
    new THREE.ShaderMaterial({
      vertexShader: PROGRESS_RING_VERT,
      fragmentShader: PROGRESS_RING_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uTrackColor: { value: MAIN_TRACK_COLOR.clone() },
        uTrackOpacity: { value: 0.72 },
        uArcColor: { value: MAIN_ARC_COLOR.clone() },
      },
      transparent: true,
      depthWrite: false,
    })
  );
  const ringMesh = new THREE.Mesh(geos.ringPlaneGeo, ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.25;
  dGrp.add(ringMesh);

  const foodSprite = buildFoodDecaySprite3D({
    spritePlaneGeo: geos.foodSpritePlaneGeo,
    shadowDiscGeo: geos.foodShadowDiscGeo,
    shadowMat: mats.foodShadowMat,
    trackLocalMat,
  });
  dGrp.add(foodSprite.shadowMesh);
  dGrp.add(foodSprite.mesh);

  const steamGroup = new THREE.Group();
  const steamA = new THREE.Mesh(geos.steamPuffGeo, mats.steamMat);
  const steamB = new THREE.Mesh(geos.steamPuffGeo, mats.steamMat);
  steamGroup.add(steamA, steamB);
  steamGroup.visible = false;
  dGrp.add(steamGroup);

  dGrp.visible = false;
  return {
    root: dGrp,
    ringMat,
    foodSprite,
    steamGroup,
    steamPuffs: [steamA, steamB],
  };
}

export function syncSeatDish3D(
  entry: DishVisualEntry,
  params: {
    dishMode: 'TAPAS' | 'DESSERT' | 'MAIN';
    progress: number;
    avatarVariant: number;
    seatIdx: number;
    slotIndex: number;
    elapsedSec: number;
    hideRing?: boolean;
  }
) {
  const { dishMode, progress, avatarVariant, seatIdx, slotIndex, elapsedSec, hideRing = false } =
    params;

  entry.ringMat.uniforms.uProgress.value = progress;
  if (hideRing) {
    entry.ringMat.uniforms.uTrackOpacity.value = 0;
  } else if (dishMode === 'DESSERT') {
    entry.ringMat.uniforms.uTrackColor.value.copy(DESSERT_TRACK_COLOR);
    entry.ringMat.uniforms.uArcColor.value.copy(DESSERT_ARC_COLOR);
    entry.ringMat.uniforms.uTrackOpacity.value = 0.72;
  } else if (dishMode === 'TAPAS') {
    entry.ringMat.uniforms.uTrackColor.value.copy(TAPAS_TRACK_COLOR);
    entry.ringMat.uniforms.uArcColor.value.copy(TAPAS_ARC_COLOR);
    entry.ringMat.uniforms.uTrackOpacity.value = 0.72;
  } else {
    entry.ringMat.uniforms.uTrackColor.value.copy(MAIN_TRACK_COLOR);
    entry.ringMat.uniforms.uArcColor.value.copy(MAIN_ARC_COLOR);
    entry.ringMat.uniforms.uTrackOpacity.value = 0.72;
  }

  const dishIdx = pickFoodDishIndex(dishMode, avatarVariant, seatIdx, slotIndex);
  const stateIdx = computeFoodDecayState(progress);
  syncFoodDecaySprite3D(entry.foodSprite, dishIdx, stateIdx, elapsedSec);

  const showSteam = dishMode !== 'DESSERT' && stateIdx <= 2;
  entry.steamGroup.visible = showSteam;
  if (showSteam) {
    const baseScale = stateIdx === 0 ? 1.1 : stateIdx === 1 ? 0.85 : 0.6;
    entry.steamPuffs.forEach((puff, pIdx) => {
      const cycle = (elapsedSec * 1.15 + seatIdx * 0.37 + slotIndex * 0.23 + pIdx * 0.5) % 1;
      const riseY = 14.5 + cycle * 13.5;
      const swayX = (pIdx === 0 ? -3.4 : 3.4) + Math.sin(cycle * Math.PI * 2) * 1.8;
      const s = Math.sin(cycle * Math.PI) * baseScale;
      puff.position.set(swayX, riseY, pIdx === 0 ? -2.0 : 1.2);
      puff.scale.setScalar(Math.max(0.01, s));
    });
  }
}
