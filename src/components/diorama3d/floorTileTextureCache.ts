import React from 'react';
import * as THREE from 'three';
import { FloorProjectorDelegate } from '../diorama2d/dioramaPerspective';
import { RoomProjectionProvider } from '../diorama2d/perspective/RoomProjectionContext';
import { getCrossWorldMaterialById } from '../../utils/editor/crossWorldMaterials';
import {
  getSeamlessFloorTileSpec,
  World1SeamlessFloorTileSvg,
} from './World1FloorAssetSvg';
import {
  enforceCacheLimit,
  rasterizeReactSvgToCanvas,
  resolveDioramaThemeForSwatch,
} from './svgTextureRasterizer';

interface CachedTileEntry {
  canvas: HTMLCanvasElement | null;
  tileW: number;
  tileH: number;
  pending: Array<(canvas: HTMLCanvasElement, tileW: number, tileH: number) => void>;
}

const MAX_FLOOR_TILE_CACHE = 48;
const tileCache = new Map<string, CachedTileEntry>();

const FLAT_IDENTITY_PROJECTOR: FloorProjectorDelegate = {
  projectFloor: (x, y) => ({ x, y, scale: 1, p: 0.5, t: 0.5 }),
  unprojectFloor: (x, y) => ({ x, y }),
};

function makeRepeatTextureFromCanvas(
  canvas: HTMLCanvasElement,
  deckW: number,
  deckD: number,
  tileW: number,
  tileH: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(0.25, deckW / tileW), Math.max(0.25, deckD / tileH));
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Lazily rasterizes and caches a seamless `512x512` repeating floor tile per floor swatch ID
 * and binds a lightweight cloned `CanvasTexture` with exact `(deckW / tileW, deckD / tileH)`
 * UV repeats onto `mat`. Returns a cleanup function that cancels pending async callbacks
 * and disposes the texture wrapper cleanly.
 */
export function bindCachedFloorTileToMaterial(params: {
  mat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  swatchId?: string | null;
  deckW: number;
  deckD: number;
  maxAnisotropy?: number;
}): () => void {
  const { mat, swatchId, deckW, deckD, maxAnisotropy = 4 } = params;
  if (
    !swatchId ||
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof Image === 'undefined'
  ) {
    return () => {};
  }

  const sw = getCrossWorldMaterialById(swatchId);
  const theme = resolveDioramaThemeForSwatch(swatchId, null);
  if (!theme) return () => {};

  const isUpgraded = Boolean(sw?.isUpgraded);
  const tileSpec = getSeamlessFloorTileSpec(theme, isUpgraded);
  if (tileSpec.nonRepeating) return () => {};

  let cancelled = false;
  let ownedTex: THREE.CanvasTexture | null = null;

  const applyCanvas = (canvas: HTMLCanvasElement, tileW: number, tileH: number) => {
    if (cancelled) return;
    ownedTex?.dispose();
    ownedTex = makeRepeatTextureFromCanvas(canvas, deckW, deckD, tileW, tileH, maxAnisotropy);
    mat.map = ownedTex;
    mat.color.setHex(0xffffff);
    mat.needsUpdate = true;
  };

  let entry = tileCache.get(swatchId);
  if (entry) {
    if (entry.canvas) {
      applyCanvas(entry.canvas, entry.tileW, entry.tileH);
    } else {
      entry.pending.push(applyCanvas);
    }
    return () => {
      cancelled = true;
      ownedTex?.dispose();
      ownedTex = null;
    };
  }

  entry = {
    canvas: null,
    tileW: tileSpec.tileW,
    tileH: tileSpec.tileH,
    pending: [applyCanvas],
  };
  enforceCacheLimit(tileCache, MAX_FLOOR_TILE_CACHE);
  tileCache.set(swatchId, entry);

  const svgEl = React.createElement(World1SeamlessFloorTileSvg, {
    theme,
    roomSize: 'STANDARD',
    isFloorUpgraded: isUpgraded,
    isCarpetUpgraded: false,
  });
  const wrapped = React.createElement(
    RoomProjectionProvider,
    { env: { projector: FLAT_IDENTITY_PROJECTOR, customLayout: null }, children: svgEl },
    svgEl
  );
  rasterizeReactSvgToCanvas({
    element: wrapped,
    width: 512,
    height: 512,
    onReady: (canvas) => {
      entry!.canvas = canvas;
      const waiters = entry!.pending.splice(0, entry!.pending.length);
      waiters.forEach((fn) => fn(canvas, entry!.tileW, entry!.tileH));
    },
    onError: () => {
      tileCache.delete(swatchId);
    },
  });

  return () => {
    cancelled = true;
    ownedTex?.dispose();
    ownedTex = null;
  };
}
