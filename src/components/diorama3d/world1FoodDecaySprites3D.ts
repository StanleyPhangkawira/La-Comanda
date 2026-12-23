import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CUSTOM_FOOD_DECAY_GRID } from '../../utils/customGameAssets';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';
import { getCachedUrlTexture } from './cache/pbrTextureCache';

const foodMaterialCache = new Map<string, THREE.MeshBasicMaterial>();

/**
 * Loads & caches a single 5×5 hand-painted Spanish dish decay texture (`dishIdx` 0..4,
 * `stateIdx` 0=100% full → 4=0% empty plate w/ crossed cutlery) with crisp sRGB color.
 */
export function getFoodDecayTexture(dishIdx: number, stateIdx: number): THREE.Texture {
  const safeDish = Math.max(0, Math.min(4, Math.floor(dishIdx)));
  const safeState = Math.max(0, Math.min(4, Math.floor(stateIdx)));
  const url = CUSTOM_FOOD_DECAY_GRID[safeDish][safeState];
  return getCachedUrlTexture(url, { maxAnisotropy: 4, generateMipmaps: true });
}

/**
 * Shared 25-material pool (`5×5`) for hand-painted Spanish food decay sprites.
 * Swapping `mesh.material` between pooled materials eliminates 32+ per-seat material
 * allocations and avoids `mat.needsUpdate = true` stalls on every bite transition.
 */
export function getFoodDecayMaterial(dishIdx: number, stateIdx: number): THREE.MeshBasicMaterial {
  const safeDish = Math.max(0, Math.min(4, Math.floor(dishIdx)));
  const safeState = Math.max(0, Math.min(4, Math.floor(stateIdx)));
  const key = `${safeDish}_${safeState}`;
  const cached = foodMaterialCache.get(key);
  if (cached) return cached;

  const mat = new THREE.MeshBasicMaterial({
    map: getFoodDecayTexture(safeDish, safeState),
    transparent: true,
    alphaTest: 0.08,
    depthWrite: true,
    side: THREE.FrontSide,
  });
  foodMaterialCache.set(key, mat);
  return mat;
}

/** Idle pre-warmer for all 25 dish decay textures & materials (prevents first-bite pop-in). */
export function preloadFoodDecayMaterials(): void {
  for (let d = 0; d < 5; d++) {
    for (let s = 0; s < 5; s++) {
      getFoodDecayMaterial(d, s);
    }
  }
}

/**
 * Deterministically assigns one of the 5 hand-painted Spanish signature dishes:
 * - 0: Seafood Paella pan
 * - 1: Roasted Tomato Soup & Garlic Bread
 * - 2: Patatas Bravas & Croquetas Tapas
 * - 3: Grilled Herb Steak & Potatoes
 * - 4: Caramelized Spanish Flan & Berries
 */
export function pickFoodDishIndex(
  dishMode: 'TAPAS' | 'DESSERT' | 'MAIN',
  avatarVariant: number,
  seatIdx: number,
  slotIndex: number
): number {
  if (dishMode === 'DESSERT') return 4;
  if (dishMode === 'TAPAS') return 2;
  const mainPool = [0, 1, 3, 2];
  return mainPool[Math.abs(avatarVariant * 3 + seatIdx + slotIndex) % mainPool.length];
}

/** Maps eating progress (`0..1`) onto the 5 visual bite/decay states (`0 → 4`). */
export function computeFoodDecayState(progress: number): number {
  if (progress < 0.2) return 0;
  if (progress < 0.42) return 1;
  if (progress < 0.65) return 2;
  if (progress < 0.86) return 3;
  return 4;
}

export interface FoodDecaySpriteNode {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  shadowMesh: THREE.Mesh;
  lastDishIdx: number;
  lastStateIdx: number;
  bitePopElapsed: number;
  lastSyncSec: number;
}

export function buildFoodDecaySprite3D(params: {
  spritePlaneGeo: THREE.PlaneGeometry;
  shadowDiscGeo: THREE.CircleGeometry;
  shadowMat: THREE.Material;
  trackLocalMat: <T extends THREE.Material>(m: T) => T;
}): FoodDecaySpriteNode {
  const { spritePlaneGeo, shadowDiscGeo, shadowMat } = params;

  const shadowMesh = new THREE.Mesh(shadowDiscGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, 0.55, 1.4);

  const initMat = getFoodDecayMaterial(0, 0);

  // Larger, appetite-rich 42×42 hand-painted dish tilted gently toward the isometric camera
  const mesh = new THREE.Mesh(spritePlaneGeo, initMat);
  mesh.position.set(0, 11.2, 0.5);
  mesh.rotation.x = -Math.PI * 0.34;
  mesh.renderOrder = 3;

  return {
    mesh,
    mat: initMat,
    shadowMesh,
    lastDishIdx: -1,
    lastStateIdx: -1,
    bitePopElapsed: 1,
    lastSyncSec: 0,
  };
}

export function syncFoodDecaySprite3D(
  node: FoodDecaySpriteNode,
  dishIdx: number,
  stateIdx: number,
  elapsedSec: number
): void {
  const dt =
    node.lastSyncSec > 0 ? Math.min(0.05, Math.max(0.001, elapsedSec - node.lastSyncSec)) : 0.016;
  node.lastSyncSec = elapsedSec;

  if (node.lastDishIdx !== dishIdx || node.lastStateIdx !== stateIdx) {
    const stateAdvanced = node.lastDishIdx === dishIdx && stateIdx > node.lastStateIdx;
    node.lastDishIdx = dishIdx;
    node.lastStateIdx = stateIdx;
    const nextMat = getFoodDecayMaterial(dishIdx, stateIdx);
    node.mat = nextMat;
    node.mesh.material = nextMat;
    if (stateAdvanced) {
      node.bitePopElapsed = 0;
    }
  }

  if (node.bitePopElapsed < 0.24) {
    node.bitePopElapsed = Math.min(0.24, node.bitePopElapsed + dt);
    const t = node.bitePopElapsed / 0.24;
    const pulse = Math.sin(t * Math.PI);
    // Juicy squash-and-stretch bite pop each time the food transitions to the next decay state
    node.mesh.scale.set(1 + pulse * 0.16, 1 - pulse * 0.1 + pulse * 0.18, 1);
    node.mesh.position.y = 11.2 + pulse * 2.8;
  } else if (node.mesh.position.y !== 11.2) {
    node.mesh.scale.set(1, 1, 1);
    node.mesh.position.y = 11.2;
  }
}

export interface ReadyMenuSharedGeos {
  mergedCoversGeo: THREE.BufferGeometry;
  pagesGeo: THREE.BufferGeometry;
  mergedGoldGeo: THREE.BufferGeometry;
  glowRingGeo: THREE.BufferGeometry;
}

/**
 * Pre-merges static leather covers (2->1) and gold spine+crests (3->1) into shared
 * prototype geometries so every seat menu uses 4 draw calls instead of 7 (43% reduction)
 * with zero per-seat geometry merging overhead.
 */
export function createReadyMenuSharedGeos(
  trackShared: <T extends THREE.BufferGeometry>(g: T) => T
): ReadyMenuSharedGeos {
  const botCover = createRoundedBlockGeo(17, 2.2, 22, 2.2);
  botCover.translate(0, 0.8, 0);
  const topCover = createRoundedBlockGeo(17, 2.2, 22, 2.2);
  topCover.translate(0, 2.6, 0);
  const mergedCoversGeo = mergeGeometries([botCover, topCover], false) ?? botCover;
  if (mergedCoversGeo !== botCover) botCover.dispose();
  topCover.dispose();

  const pagesGeo = createRoundedBlockGeo(15.6, 1.8, 20.4, 1.5);
  pagesGeo.translate(0.5, 1.7, 0);

  const spine = new THREE.BoxGeometry(2.8, 2.6, 22.4);
  spine.translate(-7.4, 1.7, 0);
  const crest = new THREE.BoxGeometry(7.2, 0.7, 3.6);
  crest.translate(1.0, 3.9, -2.0);
  const crestLine = new THREE.BoxGeometry(7.2 * 0.7, 0.7 * 0.8, 3.6 * 0.4);
  crestLine.translate(1.0, 3.9, 3.0);
  const mergedGoldGeo = mergeGeometries([spine, crest, crestLine], false) ?? spine;
  if (mergedGoldGeo !== spine) spine.dispose();
  crest.dispose();
  crestLine.dispose();

  const glowRingGeo = new THREE.RingGeometry(11.5, 14.5, 22);
  glowRingGeo.rotateX(-Math.PI / 2);
  glowRingGeo.translate(0, 0.35, 0);

  return {
    mergedCoversGeo: trackShared(mergedCoversGeo),
    pagesGeo: trackShared(pagesGeo),
    mergedGoldGeo: trackShared(mergedGoldGeo),
    glowRingGeo: trackShared(glowRingGeo),
  };
}

/**
 * Builds a closed/folded burgundy-leather & gold-crested bistro menu resting flat on the
 * tabletop in front of a seated guest once they finish reading and are ready to order.
 */
export function buildTableReadyMenu3D(params: {
  geos: ReadyMenuSharedGeos;
  mats: World1UnlitMaterialPool;
  posX: number;
  posY: number;
  posZ: number;
  yaw: number;
}): THREE.Group {
  const { geos, mats, posX, posY, posZ, yaw } = params;
  const grp = new THREE.Group();
  grp.position.set(posX, posY, posZ);
  grp.rotation.y = yaw;

  grp.add(
    new THREE.Mesh(geos.mergedCoversGeo, mats.getSolid('#881337')),
    new THREE.Mesh(geos.pagesGeo, mats.getSolid('#FFF8EB')),
    new THREE.Mesh(geos.mergedGoldGeo, mats.getSolid('#FACC15')),
    new THREE.Mesh(geos.glowRingGeo, mats.getSolid('#FEF08A', 0.55))
  );

  grp.visible = false;
  grp.userData.popAge = 1;
  return grp;
}
