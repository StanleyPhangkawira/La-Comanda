import * as THREE from 'three';
import { CUSTOM_FOOD_DECAY_GRID } from '../../utils/customGameAssets';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';

const textureLoader = new THREE.TextureLoader();
const foodTextureCache = new Map<string, THREE.Texture>();

/**
 * Loads & caches a single 5×5 hand-painted Spanish dish decay texture (`dishIdx` 0..4,
 * `stateIdx` 0=100% full → 4=0% empty plate w/ crossed cutlery) with crisp sRGB color.
 */
export function getFoodDecayTexture(dishIdx: number, stateIdx: number): THREE.Texture {
  const safeDish = Math.max(0, Math.min(4, Math.floor(dishIdx)));
  const safeState = Math.max(0, Math.min(4, Math.floor(stateIdx)));
  const key = `${safeDish}_${safeState}`;
  const cached = foodTextureCache.get(key);
  if (cached) return cached;

  const url = CUSTOM_FOOD_DECAY_GRID[safeDish][safeState];
  const tex = textureLoader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  foodTextureCache.set(key, tex);
  return tex;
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
  const { spritePlaneGeo, shadowDiscGeo, shadowMat, trackLocalMat } = params;

  const shadowMesh = new THREE.Mesh(shadowDiscGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, 0.55, 1.4);

  const mat = trackLocalMat(
    new THREE.MeshBasicMaterial({
      map: getFoodDecayTexture(0, 0),
      transparent: true,
      alphaTest: 0.08,
      depthWrite: true,
      side: THREE.FrontSide,
    })
  );

  // Larger, appetite-rich 42×42 hand-painted dish tilted gently toward the isometric camera
  const mesh = new THREE.Mesh(spritePlaneGeo, mat);
  mesh.position.set(0, 11.2, 0.5);
  mesh.rotation.x = -Math.PI * 0.34;
  mesh.renderOrder = 3;

  return {
    mesh,
    mat,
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
    node.mat.map = getFoodDecayTexture(dishIdx, stateIdx);
    node.mat.needsUpdate = true;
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
  } else {
    node.mesh.scale.set(1, 1, 1);
    node.mesh.position.y = 11.2;
  }
}

export interface ReadyMenuSharedGeos {
  coverGeo: THREE.BufferGeometry;
  pagesGeo: THREE.BufferGeometry;
  spineGeo: THREE.BufferGeometry;
  crestGeo: THREE.BufferGeometry;
  glowRingGeo: THREE.RingGeometry;
}

export function createReadyMenuSharedGeos(
  trackShared: <T extends THREE.BufferGeometry>(g: T) => T
): ReadyMenuSharedGeos {
  return {
    coverGeo: trackShared(createRoundedBlockGeo(17, 2.2, 22, 2.2)),
    pagesGeo: trackShared(createRoundedBlockGeo(15.6, 1.8, 20.4, 1.5)),
    spineGeo: trackShared(new THREE.BoxGeometry(2.8, 2.6, 22.4)),
    crestGeo: trackShared(new THREE.BoxGeometry(7.2, 0.7, 3.6)),
    glowRingGeo: trackShared(new THREE.RingGeometry(11.5, 14.5, 22)),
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

  const leatherMat = mats.getSolid('#881337');
  const creamPageMat = mats.getSolid('#FFF8EB');
  const goldMat = mats.getSolid('#FACC15');
  const rimGlowMat = mats.getSolid('#FEF08A', 0.55);

  const bottomCover = new THREE.Mesh(geos.coverGeo, leatherMat);
  bottomCover.position.y = 0.8;
  grp.add(bottomCover);

  const pages = new THREE.Mesh(geos.pagesGeo, creamPageMat);
  pages.position.set(0.5, 1.7, 0);
  grp.add(pages);

  const topCover = new THREE.Mesh(geos.coverGeo, leatherMat);
  topCover.position.y = 2.6;
  grp.add(topCover);

  const spine = new THREE.Mesh(geos.spineGeo, goldMat);
  spine.position.set(-7.4, 1.7, 0);
  grp.add(spine);

  const crest = new THREE.Mesh(geos.crestGeo, goldMat);
  crest.position.set(1.0, 3.9, -2.0);
  grp.add(crest);

  const crestLine = new THREE.Mesh(geos.crestGeo, goldMat);
  crestLine.scale.set(0.7, 0.8, 0.4);
  crestLine.position.set(1.0, 3.9, 3.0);
  grp.add(crestLine);

  const halo = new THREE.Mesh(geos.glowRingGeo, rimGlowMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.35;
  grp.add(halo);

  grp.visible = false;
  grp.userData.popAge = 1;
  return grp;
}
