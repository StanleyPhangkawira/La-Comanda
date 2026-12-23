import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { acquireCachedCanvasTexture } from './cache/pbrTextureCache';
import type { DecorResourceTracker } from './decorResourceTracker';

export function createClockFaceTex(): THREE.CanvasTexture {
  return acquireCachedCanvasTexture('w3_clock_face_v1', () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const cx = size * 0.5;
      const cy = size * 0.5;
      const r = size * 0.46;
      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
      grad.addColorStop(0, '#FFFDF5');
      grad.addColorStop(0.84, '#F4E4BC');
      grad.addColorStop(1, '#DFC48A');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#7C4E24';
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.strokeStyle = '#B88438';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
      ctx.stroke();

      const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      ctx.fillStyle = '#3B2314';
      ctx.font = 'bold 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      numerals.forEach((n, idx) => {
        const a = (idx / 12) * Math.PI * 2 - Math.PI * 0.5;
        ctx.fillText(n, cx + Math.cos(a) * r * 0.67, cy + Math.sin(a) * r * 0.67);
      });
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });
}

/**
 * Builds a spinning brass/copper clockwork gear and merges all its parts (rim + hub +
 * 3 spokes + N teeth) into a single batched draw call (17+ draw calls -> 1 draw call per gear).
 */
export function createBrassGearMesh(
  radius: number,
  thickness: number,
  teeth: number,
  mat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(radius * 0.78, radius * 0.16, 8, 20)),
    mat
  );
  g.add(rim);
  const hub = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, thickness * 1.15, 10)),
    mat
  );
  hub.rotation.x = Math.PI * 0.5;
  g.add(hub);
  const spokeGeo = trackGeo(new THREE.BoxGeometry(radius * 1.48, radius * 0.13, thickness * 0.7));
  for (let s = 0; s < 3; s++) {
    const sp = new THREE.Mesh(spokeGeo, mat);
    sp.rotation.z = (s * Math.PI) / 3;
    g.add(sp);
  }
  const toothGeo = trackGeo(
    new THREE.BoxGeometry(radius * 0.22, radius * 0.26, thickness * 0.85)
  );
  for (let i = 0; i < teeth; i++) {
    const ang = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mat);
    t.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
    t.rotation.z = ang;
    g.add(t);
  }
  mergeStaticMeshesByMaterial(g, trackGeo);
  return g;
}

/**
 * Adds a sunlit potted miniature citrus (orange) tree.
 */
export function buildPottedCitrusTree(params: {
  parent: THREE.Group;
  tracker: DecorResourceTracker;
  x: number;
  z: number;
  potMat: THREE.Material;
  trunkMat: THREE.Material;
  leafDarkMat: THREE.Material;
  leafLightMat: THREE.Material;
  orangeMat: THREE.Material;
  scale?: number;
}): void {
  const { parent, tracker, x, z, potMat, trunkMat, leafDarkMat, leafLightMat, orangeMat, scale = 1 } =
    params;
  const potH = 26 * scale;
  const pot = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(16 * scale, 11 * scale, potH, 12)),
    potMat
  );
  pot.position.set(x, potH * 0.5, z);
  parent.add(pot);

  const rim = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(18 * scale, 16.5 * scale, 4.5 * scale, 12)),
    potMat
  );
  rim.position.set(x, potH, z);
  parent.add(rim);

  const trunkH = 34 * scale;
  const trunk = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(3.2 * scale, 4.6 * scale, trunkH, 8)),
    trunkMat
  );
  trunk.position.set(x, potH + trunkH * 0.5, z);
  parent.add(trunk);

  const crownY = potH + trunkH + 14 * scale;
  const canopyOffsets: Array<[number, number, number, number]> = [
    [0, 6, 0, 18],
    [-12, 0, 8, 13],
    [12, 2, -6, 13],
    [4, -4, 12, 12],
    [-6, 12, -8, 12],
  ];
  canopyOffsets.forEach(([dx, dy, dz, r], idx) => {
    const bush = new THREE.Mesh(
      tracker.trackGeo(new THREE.DodecahedronGeometry(r * scale, 0)),
      idx % 2 === 0 ? leafDarkMat : leafLightMat
    );
    bush.position.set(x + dx * scale, crownY + dy * scale, z + dz * scale);
    parent.add(bush);
  });

  const fruitGeo = tracker.trackGeo(new THREE.SphereGeometry(3.6 * scale, 8, 6));
  const fruitOffsets: Array<[number, number, number]> = [
    [-11, 2, 13],
    [13, 5, 9],
    [2, 14, 13],
    [-8, -5, -10],
    [10, -4, -11],
    [0, 4, -15],
  ];
  fruitOffsets.forEach(([dx, dy, dz]) => {
    const orange = new THREE.Mesh(fruitGeo, orangeMat);
    orange.position.set(x + dx * scale, crownY + dy * scale, z + dz * scale);
    parent.add(orange);
  });
}
