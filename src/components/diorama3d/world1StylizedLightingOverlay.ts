import * as THREE from 'three';
import { acquireCachedCanvasTexture } from './cache/pbrTextureCache';

export interface StylizedRoomLightingOverlayHandle {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Generates a soft warm-caramel Ambient Occlusion perimeter vignette grounding all 3 indoor
 * wall baseboards & room corners smoothly into the golden dining & teal kitchen floor tiles.
 */
function createFeatheredFloorAoTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);

    // Back wall seam AO (rich warm caramel shadow hugging the baseboard)
    const topG = ctx.createLinearGradient(0, 0, 0, 62);
    topG.addColorStop(0, 'rgba(66, 28, 10, 0.34)');
    topG.addColorStop(0.32, 'rgba(66, 28, 10, 0.14)');
    topG.addColorStop(0.7, 'rgba(66, 28, 10, 0.04)');
    topG.addColorStop(1, 'rgba(66, 28, 10, 0)');
    ctx.fillStyle = topG;
    ctx.fillRect(0, 0, w, 62);

    // Left wall seam AO
    const leftG = ctx.createLinearGradient(0, 0, 56, 0);
    leftG.addColorStop(0, 'rgba(66, 28, 10, 0.3)');
    leftG.addColorStop(0.36, 'rgba(66, 28, 10, 0.12)');
    leftG.addColorStop(1, 'rgba(66, 28, 10, 0)');
    ctx.fillStyle = leftG;
    ctx.fillRect(0, 0, 56, h);

    // Right wall seam AO
    const rightG = ctx.createLinearGradient(w, 0, w - 56, 0);
    rightG.addColorStop(0, 'rgba(66, 28, 10, 0.3)');
    rightG.addColorStop(0.36, 'rgba(66, 28, 10, 0.12)');
    rightG.addColorStop(1, 'rgba(66, 28, 10, 0)');
    ctx.fillStyle = rightG;
    ctx.fillRect(w - 56, 0, 56, h);

    // Soft warm front-edge diorama framing shadow
    const botG = ctx.createLinearGradient(0, h, 0, h - 46);
    botG.addColorStop(0, 'rgba(66, 28, 10, 0.22)');
    botG.addColorStop(0.5, 'rgba(66, 28, 10, 0.07)');
    botG.addColorStop(1, 'rgba(66, 28, 10, 0)');
    ctx.fillStyle = botG;
    ctx.fillRect(0, h - 46, w, 46);

    // Cozy corner contact pockets
    const corners: Array<[number, number]> = [
      [0, 0],
      [w, 0],
      [0, h],
      [w, h],
    ];
    corners.forEach(([cx, cy]) => {
      const cRad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 96);
      cRad.addColorStop(0, 'rgba(54, 22, 8, 0.24)');
      cRad.addColorStop(1, 'rgba(54, 22, 8, 0)');
      ctx.fillStyle = cRad;
      ctx.fillRect(0, 0, w, h);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates angled golden-hour sunlight pools cast across the dining floor from the 3 back
 * windows, warming the upper ceramic tiles while preserving tile color saturation.
 */
function createWindowFloorPoolsTexture(windowNormXs: readonly number[]): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    const xs = windowNormXs.length > 0 ? windowNormXs : [0.24, 0.46, 0.68];
    xs.forEach((nx) => {
      const cx = nx * w;
      // Feathered slanted trapezoidal sun patch via layered soft gradients (avoids costly
      // synchronous ctx.filter = 'blur(14px)' CPU stalls on 512x512 mobile canvases).
      const layers: Array<{ pad: number; a0: number; a1: number }> = [
        { pad: 22, a0: 0.08, a1: 0.04 },
        { pad: 11, a0: 0.12, a1: 0.06 },
        { pad: 0, a0: 0.16, a1: 0.09 },
      ];
      for (const layer of layers) {
        const grad = ctx.createLinearGradient(cx, 10, cx + 52, h * 0.62);
        grad.addColorStop(0, `rgba(255, 224, 132, ${layer.a0})`);
        grad.addColorStop(0.45, `rgba(255, 206, 108, ${layer.a1})`);
        grad.addColorStop(1, 'rgba(255, 196, 92, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx - 32 - layer.pad, 10);
        ctx.lineTo(cx + 34 + layer.pad, 10);
        ctx.lineTo(cx + 92 + layer.pad, h * 0.62);
        ctx.lineTo(cx + 4 - layer.pad, h * 0.62);
        ctx.closePath();
        ctx.fill();
      }
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds feathered corner & wall-seam Ambient Occlusion plus angled golden-hour
 * sunlight pools projected on the floor in front of the 3 back windows.
 */
export function buildStylizedRoomLightingOverlay(params: {
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  winWorldXs: readonly number[];
  warmGlowTex: THREE.Texture;
}): StylizedRoomLightingOverlayHandle {
  const { leftX, rightX, backZ, frontZ, winWorldXs } = params;
  const group = new THREE.Group();
  group.name = 'stylized_room_lighting_overlay';

  const roomW = Math.max(40, rightX - leftX);
  const roomD = Math.max(40, frontZ - backZ);
  const centerX = (leftX + rightX) * 0.5;
  const centerZ = (backZ + frontZ) * 0.5;
  const winNormXs = winWorldXs.map((wx) => Math.max(0.14, Math.min(0.86, (wx - leftX) / roomW)));

  const floorGeo = new THREE.PlaneGeometry(roomW, roomD);
  floorGeo.rotateX(-Math.PI / 2);

  // 1. Feathered warm corner & wall-seam AO (singleton cached CanvasTexture)
  const aoTex = acquireCachedCanvasTexture('stylized_floor_ao_v1', createFeatheredFloorAoTexture);
  const aoMat = new THREE.MeshBasicMaterial({
    map: aoTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  aoMat.userData.lookRole = 'floorAo';
  const aoMesh = new THREE.Mesh(floorGeo, aoMat);
  aoMesh.position.set(centerX, 0.62, centerZ);
  group.add(aoMesh);

  // 2. Angled golden window sunlight pools across the upper dining tiles (keyed LRU cache)
  const poolsKey = `stylized_floor_pools|${winNormXs.map((n) => n.toFixed(2)).join(',')}`;
  const poolsTex = acquireCachedCanvasTexture(poolsKey, () =>
    createWindowFloorPoolsTexture(winNormXs)
  );
  const poolsMat = new THREE.MeshBasicMaterial({
    map: poolsTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  poolsMat.userData.lookRole = 'floorPools';
  const poolsMesh = new THREE.Mesh(floorGeo, poolsMat);
  poolsMesh.position.set(centerX, 0.78, centerZ);
  group.add(poolsMesh);

  return {
    group,
    dispose: () => {
      floorGeo.dispose();
      aoMat.dispose();
      poolsMat.dispose();
      aoTex.dispose();
      poolsTex.dispose();
      group.clear();
    },
  };
}
