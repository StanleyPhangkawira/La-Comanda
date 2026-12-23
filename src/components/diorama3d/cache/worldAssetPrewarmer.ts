import { getCachedUrlTexture, loadCachedImageElement } from './pbrTextureCache';
import { getSharedUtilityTextures } from './threeAssetCache';
import { preloadFoodDecayMaterials } from '../world1FoodDecaySprites3D';
import { preloadWorld7GlbPrototypes } from '../world7GlbLoader';
import { getGlobalChairDecalPool } from '../world1ChairDecals';

const warmedWorlds = new Set<number>();
let foodPrewarmed = false;
let corePrewarmed = false;

type IdleCallbackFn = () => void;

function scheduleIdleTask(fn: IdleCallbackFn, timeoutMs = 1500): void {
  if (typeof window === 'undefined') return;
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(fn, { timeout: timeoutMs });
  } else {
    window.setTimeout(fn, 180);
  }
}

const W1_ART_URLS = [
  './assets/worlds/w1/w1_art_hills.jpg',
  './assets/worlds/w1/w1_art_street.jpg',
  './assets/worlds/w1/w1_art_culinary.jpg',
] as const;

const W7_IMAGE_URLS = [
  './assets/worlds/w7/w7_backdrop_garden.jpg',
  './assets/worlds/w7/w7_floor_terracotta_moss.jpg',
  './assets/worlds/w7/w7_center_rug.jpg',
  './assets/worlds/w7/w7_art_botanical_1.jpg',
  './assets/worlds/w7/w7_art_botanical_2.jpg',
] as const;

/**
 * Staggered `requestIdleCallback` pre-warmer for shared 3D textures, food decay sprites,
 * chair suit decals, and world-specific painterly art / GLB hero props so mid-shift
 * texture uploads and pop-in never hitch active gameplay frames.
 */
export function scheduleWorldAssetPrewarm(worldNumber: number): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  if (!corePrewarmed) {
    corePrewarmed = true;
    scheduleIdleTask(() => {
      getSharedUtilityTextures();
      const decalPool = getGlobalChairDecalPool();
      (['CORAL', 'TEAL', 'GOLD', 'PLUM', 'GREEN'] as const).forEach((col) => {
        decalPool.getSuitMat(col);
      });
    }, 1200);
  }

  if (!foodPrewarmed) {
    foodPrewarmed = true;
    scheduleIdleTask(() => {
      preloadFoodDecayMaterials();
    }, 1800);
  }

  if (warmedWorlds.has(worldNumber)) return;
  warmedWorlds.add(worldNumber);

  if (worldNumber === 1) {
    scheduleIdleTask(() => {
      for (const url of W1_ART_URLS) {
        getCachedUrlTexture(url, { maxAnisotropy: 4 });
      }
    }, 1400);
  } else if (worldNumber === 7) {
    scheduleIdleTask(() => {
      for (const url of W7_IMAGE_URLS) {
        void loadCachedImageElement(url);
      }
      preloadWorld7GlbPrototypes();
    }, 1600);
  }
}
