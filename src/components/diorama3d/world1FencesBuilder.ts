import * as THREE from 'three';
import type { RoomFenceRun } from '../../utils/roomCustomizationTypes';
import {
  FenceStyleSpec,
  getFenceStyleSpec,
  SolvedFenceBay,
  SolvedFencePost,
  solveFenceRepeatingBays,
} from '../../utils/editor/fencePathSolver';
import { canonToWorld3D } from './world1CameraMath';
import { createExperimentalPbrFactory } from './experimental/experimentalPbrMaterials';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

interface BuiltFenceEntry {
  sig: string;
  group: THREE.Group;
  bornByPartKey: Map<string, number>;
  animParts: Array<{ obj: THREE.Object3D; bornSec: number }>;
  batched: boolean;
  bakeBatch: () => void;
  dispose: () => void;
}

export interface World1FencesManagerHandle {
  group: THREE.Group;
  sync: (fences: readonly RoomFenceRun[] | undefined, usePbr: boolean, elapsedSec?: number) => void;
  dispose: () => void;
}

function makeFenceSig(run: RoomFenceRun, usePbr: boolean): string {
  const ptsSig = run.points.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(';');
  return `${run.styleId}|${Math.round(run.elevationY)}|${run.tintHex ?? ''}|${usePbr ? 1 : 0}|${ptsSig}`;
}

function buildPostMesh(params: {
  root: THREE.Group;
  f: ReturnType<typeof createExperimentalPbrFactory>;
  spec: FenceStyleSpec;
  post: SolvedFencePost;
  elevY: number;
  primMat: THREE.Material;
  secMat: THREE.Material;
  accMat: THREE.Material;
}): THREE.Group {
  const { root, f, spec, post, elevY, primMat, secMat, accMat } = params;
  const [wx, , wz] = canonToWorld3D(post.x, post.y, 0);
  const h = spec.height;
  const r = post.isEndOrCorner ? 5.2 : 3.8;
  const postGrp = new THREE.Group();
  postGrp.position.set(wx, elevY, wz);
  root.add(postGrp);

  if (spec.id === 'fence_boxwood_hedge') {
    postGrp.add(f.box(18, 12, 18, accMat, 0, 6, 0));
    postGrp.add(f.sphere(13, primMat, 0, h * 0.55, 0));
    postGrp.add(f.sphere(10.5, secMat, 0, h * 0.78, 0));
    return postGrp;
  }

  if (spec.id === 'fence_vip_velvet') {
    postGrp.add(f.cyl(9.5, 11, 5.5, 12, primMat, 0, 2.8, 0));
    postGrp.add(f.cyl(2.8, 3.4, h - 6, 10, primMat, 0, h * 0.5, 0));
    postGrp.add(f.sphere(5.5, accMat, 0, h + 1, 0));
    return postGrp;
  }

  if (spec.id === 'fence_stone_balustrade') {
    const pw = post.isEndOrCorner ? 16 : 12;
    postGrp.add(f.box(pw, h + 4, pw, primMat, 0, (h + 4) * 0.5, 0));
    postGrp.add(f.box(pw + 4, 6, pw + 4, accMat, 0, h + 5, 0));
    if (post.isEndOrCorner) {
      postGrp.add(f.sphere(5.8, accMat, 0, h + 12, 0));
    }
    return postGrp;
  }

  if (spec.id === 'fence_zen_bamboo') {
    postGrp.add(f.cyl(4.2, 4.8, h + 4, 8, secMat, 0, (h + 4) * 0.5, 0));
    postGrp.add(f.cyl(4.9, 4.9, 2.2, 8, accMat, 0, h * 0.35, 0));
    postGrp.add(f.cyl(4.9, 4.9, 2.2, 8, accMat, 0, h * 0.72, 0));
    return postGrp;
  }

  if (spec.id === 'fence_coastal_rope') {
    postGrp.add(f.cyl(5.2, 6.4, h + 4, 9, primMat, 0, (h + 4) * 0.5, 0));
    postGrp.add(f.cyl(6.2, 6.2, 4.5, 9, accMat, 0, h - 4, 0));
    return postGrp;
  }

  if (spec.id === 'fence_brick_iron') {
    const pw = post.isEndOrCorner ? 16 : 12;
    postGrp.add(f.box(pw, h + 2, pw, primMat, 0, (h + 2) * 0.5, 0));
    postGrp.add(f.box(pw + 3, 5, pw + 3, accMat, 0, h + 3, 0));
    return postGrp;
  }

  if (spec.id === 'fence_herb_planter') {
    postGrp.add(f.box(16, 28, 18, primMat, 0, 14, 0));
    postGrp.add(f.sphere(10, secMat, 0, 34, 0));
    return postGrp;
  }

  // Default architectural post (Wrought Iron, Timber Picket, Café Glass, Terracotta Lattice, Bistro Glow)
  postGrp.add(f.box(r * 1.9, h + 4, r * 1.9, primMat, 0, (h + 4) * 0.5, 0));
  if (spec.id === 'fence_wrought_iron') {
    postGrp.add(f.cyl(0.6, 4.5, 10, 6, accMat, 0, h + 8, 0));
  } else if (spec.id === 'fence_bistro_glow') {
    postGrp.add(f.box(r * 2.3, 4, r * 2.3, secMat, 0, h + 4, 0));
    postGrp.add(f.sphere(3.6, accMat, 0, h + 7.5, 0));
  } else if (spec.id === 'fence_timber_picket' || spec.id === 'fence_terracotta_lattice') {
    postGrp.add(f.box(r * 2.3, 4, r * 2.3, accMat, 0, h + 4, 0));
  }
  return postGrp;
}

function buildBayMesh(params: {
  root: THREE.Group;
  f: ReturnType<typeof createExperimentalPbrFactory>;
  spec: FenceStyleSpec;
  bay: SolvedFenceBay;
  elevY: number;
  primMat: THREE.Material;
  secMat: THREE.Material;
  accMat: THREE.Material;
  glassMat: THREE.Material;
  glowMat: THREE.Material;
}) {
  const { root, f, spec, bay, elevY, primMat, secMat, accMat, glassMat, glowMat } = params;
  const [wx, , wz] = canonToWorld3D(bay.cx, bay.cy, 0);
  const bayGrp = new THREE.Group();
  bayGrp.position.set(wx, elevY, wz);
  bayGrp.rotation.y = bay.rotationY;

  const L = bay.length;
  const h = spec.height;

  if (spec.id === 'fence_wrought_iron') {
    bayGrp.add(f.box(L, 4, 4, primMat, 0, h - 6, 0));
    bayGrp.add(f.box(L, 3.5, 4, primMat, 0, 10, 0));
    const bars = Math.max(3, Math.round(L / 13));
    for (let i = 1; i < bars; i++) {
      const bx = -L * 0.5 + (i / bars) * L;
      bayGrp.add(f.box(2.6, h - 10, 2.6, secMat, bx, h * 0.5, 0));
      if (i % 2 === 1) {
        bayGrp.add(f.cyl(0.5, 2.4, 6, 4, accMat, bx, h - 1, 0));
      }
    }
    const ring = new THREE.Mesh(f.trackGeo(new THREE.TorusGeometry(6.5, 1.4, 6, 12)), accMat);
    ring.position.set(0, h - 15, 0);
    bayGrp.add(ring);
  } else if (spec.id === 'fence_timber_picket') {
    bayGrp.add(f.box(L, 4.5, 4.5, secMat, 0, h * 0.72, 0));
    bayGrp.add(f.box(L, 4.5, 4.5, secMat, 0, h * 0.28, 0));
    const pickets = Math.max(3, Math.round(L / 13));
    for (let i = 0; i < pickets; i++) {
      const bx = -L * 0.5 + ((i + 0.5) / pickets) * L;
      bayGrp.add(f.box(7.5, h - 4, 3.2, primMat, bx, h * 0.5, 0));
      bayGrp.add(f.box(5.5, 4, 3.4, accMat, bx, h - 1, 0));
    }
  } else if (spec.id === 'fence_boxwood_hedge') {
    // Terracotta garden edging + lush multi-puff trimmed evergreen hedge + floral blooms
    bayGrp.add(f.box(L, 10, 18, accMat, 0, 5, 0));
    bayGrp.add(f.box(L, h - 10, 16, primMat, 0, 10 + (h - 10) * 0.5, 0));
    const puffs = Math.max(3, Math.round(L / 20));
    for (let i = 0; i < puffs; i++) {
      const bx = -L * 0.5 + ((i + 0.5) / puffs) * L;
      bayGrp.add(f.sphere(10.5, i % 2 === 0 ? secMat : primMat, bx, h - 4, (i % 2 === 0 ? 2 : -2)));
      if (i % 2 === 0) {
        bayGrp.add(f.sphere(3.2, accMat, bx, h + 3, 5));
      }
    }
  } else if (spec.id === 'fence_vip_velvet') {
    // Draped crimson velvet catenary rope + gold end clasps
    const p0 = new THREE.Vector3(-L * 0.5 + 4, h - 7, 0);
    const p1 = new THREE.Vector3(0, h - 22, 0);
    const p2 = new THREE.Vector3(L * 0.5 - 4, h - 7, 0);
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    const ropeGeo = f.trackGeo(new THREE.TubeGeometry(curve, 12, 3.4, 8, false));
    bayGrp.add(new THREE.Mesh(ropeGeo, secMat));
    bayGrp.add(f.cyl(3.8, 3.8, 5, 8, accMat, -L * 0.5 + 5, h - 7, 0, { rotZ: Math.PI / 2 }));
    bayGrp.add(f.cyl(3.8, 3.8, 5, 8, accMat, L * 0.5 - 5, h - 7, 0, { rotZ: Math.PI / 2 }));
  } else if (spec.id === 'fence_herb_planter') {
    // Long bistro timber/terracotta planter trough overflowing with herbs & lavender blooms
    bayGrp.add(f.box(L - 2, 26, 20, primMat, 0, 13, 0));
    bayGrp.add(f.box(L + 2, 5, 24, primMat, 0, 27, 0));
    const tufts = Math.max(3, Math.round(L / 18));
    for (let i = 0; i < tufts; i++) {
      const bx = -L * 0.5 + ((i + 0.5) / tufts) * L;
      bayGrp.add(f.sphere(9.5, secMat, bx, 35 + (i % 2) * 3, (i % 2 === 0 ? 3 : -3)));
      bayGrp.add(f.sphere(3.6, accMat, bx, 43 + (i % 2) * 3, 3));
    }
  } else if (spec.id === 'fence_stone_balustrade') {
    bayGrp.add(f.box(L, 10, 14, secMat, 0, 5, 0));
    bayGrp.add(f.box(L, 7, 15, accMat, 0, h - 2, 0));
    const balusters = Math.max(3, Math.round(L / 18));
    for (let i = 0; i < balusters; i++) {
      const bx = -L * 0.5 + ((i + 0.5) / balusters) * L;
      bayGrp.add(f.cyl(3.2, 4.2, h - 14, 8, primMat, bx, 10 + (h - 14) * 0.5, 0));
      bayGrp.add(f.sphere(4.6, primMat, bx, h * 0.48, 0));
    }
  } else if (spec.id === 'fence_zen_bamboo') {
    bayGrp.add(f.cyl(2.6, 2.6, L, 8, secMat, 0, h * 0.78, 3.5, { rotZ: Math.PI / 2 }));
    bayGrp.add(f.cyl(2.6, 2.6, L, 8, secMat, 0, h * 0.26, 3.5, { rotZ: Math.PI / 2 }));
    const stalks = Math.max(5, Math.round(L / 9.5));
    for (let i = 0; i < stalks; i++) {
      const bx = -L * 0.5 + ((i + 0.5) / stalks) * L;
      const sh = h - (i % 3) * 2.5;
      bayGrp.add(f.cyl(3.1, 3.4, sh, 7, i % 2 === 0 ? primMat : secMat, bx, sh * 0.5, 0));
      if (i % 2 === 0) {
        bayGrp.add(f.box(4.2, 3, 7.5, accMat, bx, h * 0.78, 1.5));
      }
    }
  } else if (spec.id === 'fence_coastal_rope') {
    for (const dropY of [h - 8, h - 22]) {
      const p0 = new THREE.Vector3(-L * 0.5 + 4, dropY, 0);
      const p1 = new THREE.Vector3(0, dropY - 10, 0);
      const p2 = new THREE.Vector3(L * 0.5 - 4, dropY, 0);
      const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
      const ropeGeo = f.trackGeo(new THREE.TubeGeometry(curve, 10, 2.8, 6, false));
      bayGrp.add(new THREE.Mesh(ropeGeo, secMat));
    }
  } else if (spec.id === 'fence_brick_iron') {
    const wallH = Math.round(h * 0.54);
    bayGrp.add(f.box(L, wallH, 13, primMat, 0, wallH * 0.5, 0));
    bayGrp.add(f.box(L + 2, 4.5, 16, accMat, 0, wallH + 2, 0));
    bayGrp.add(f.box(L, 3.5, 3.5, secMat, 0, h - 2, 0));
    const bars = Math.max(3, Math.round(L / 14));
    for (let i = 1; i < bars; i++) {
      const bx = -L * 0.5 + (i / bars) * L;
      bayGrp.add(f.box(2.4, h - wallH - 4, 2.4, secMat, bx, wallH + 3 + (h - wallH - 4) * 0.5, 0));
    }
  } else if (spec.id === 'fence_cafe_glass') {
    bayGrp.add(f.box(L - 4, 4, 6, primMat, 0, h - 2, 0));
    bayGrp.add(f.box(L - 4, 5, 7, primMat, 0, 5, 0));
    bayGrp.add(f.box(L - 8, h - 10, 3.2, glassMat, 0, h * 0.5, 0));
    // Brushed brass side clamps
    for (const cx of [-L * 0.5 + 8, L * 0.5 - 8]) {
      bayGrp.add(f.box(5, 6, 7.5, accMat, cx, h * 0.72, 0));
      bayGrp.add(f.box(5, 6, 7.5, accMat, cx, h * 0.28, 0));
    }
  } else if (spec.id === 'fence_terracotta_lattice') {
    // Pierced Spanish breeze-block masonry grid
    bayGrp.add(f.box(L, 7, 13, secMat, 0, 3.5, 0));
    bayGrp.add(f.box(L + 2, 6, 15, accMat, 0, h - 2, 0));
    const cols = Math.max(2, Math.round(L / 22));
    const cellW = L / cols;
    const rows = 2;
    const cellH = (h - 12) / rows;
    for (let c = 0; c < cols; c++) {
      const cx = -L * 0.5 + (c + 0.5) * cellW;
      bayGrp.add(f.box(4.5, h - 10, 11, primMat, cx - cellW * 0.5, 7 + (h - 10) * 0.5, 0));
      for (let r = 0; r < rows; r++) {
        const cy = 7 + (r + 0.5) * cellH;
        const ring = new THREE.Mesh(
          f.trackGeo(new THREE.TorusGeometry(Math.min(cellW, cellH) * 0.34, 2.4, 6, 10)),
          primMat
        );
        ring.position.set(cx, cy, 0);
        bayGrp.add(ring);
      }
    }
    bayGrp.add(f.box(L, 4.2, 11, primMat, 0, 7 + cellH, 0));
  } else {
    // fence_bistro_glow: sleek espresso rail + glowing warm golden LED light strip + Edison bulbs
    bayGrp.add(f.box(L, 5.5, 7, primMat, 0, h - 3, 0));
    bayGrp.add(f.box(L, 3.5, 5, secMat, 0, h * 0.32, 0));
    bayGrp.add(f.box(L - 6, 3.2, 4.5, glowMat, 0, h - 7.5, 0));
    const bulbs = Math.max(2, Math.round(L / 24));
    for (let i = 0; i < bulbs; i++) {
      const bx = -L * 0.5 + ((i + 0.5) / bulbs) * L;
      bayGrp.add(f.sphere(3.4, glowMat, bx, h - 11.5, 0));
    }
  }

  root.add(bayGrp);
  return bayGrp;
}

export function buildFenceRunGroup3D(
  run: RoomFenceRun,
  usePbr: boolean,
  prevBornByPartKey?: Map<string, number>,
  elapsedSec = 0,
  suppressInitialPop = false
): {
  group: THREE.Group;
  bornByPartKey: Map<string, number>;
  animParts: Array<{ obj: THREE.Object3D; bornSec: number }>;
  batched: boolean;
  bakeBatch: () => void;
  dispose: () => void;
} {
  const spec = getFenceStyleSpec(run.styleId);
  const f = createExperimentalPbrFactory();

  const makeMat = (color: string, roughness = 0.62, metalness = 0.14, opacity = 1) =>
    usePbr
      ? f.std(color, { roughness, metalness, transparent: opacity < 1, opacity })
      : f.trackMat(
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(color),
            transparent: opacity < 1,
            opacity,
          })
        );

  const primMat = makeMat(run.tintHex ?? spec.primaryHex, 0.56, 0.16);
  const secMat = makeMat(spec.secondaryHex, 0.62, 0.12);
  const accMat = makeMat(spec.accentHex, 0.38, 0.42);
  const glassMat = makeMat(spec.secondaryHex, 0.1, 0.08, 0.45);
  const glowMat = f.trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#FEF08A') }));

  const root = new THREE.Group();
  root.name = `fence_3d_${run.id}`;
  root.userData.editorFenceId = run.id;
  root.userData.baseY = 0;
  root.userData.baseScale = 1;

  const { bays, posts } = solveFenceRepeatingBays(run);
  const elevY = run.elevationY ?? 0;
  const bornByPartKey = new Map<string, number>();
  const animParts: Array<{ obj: THREE.Object3D; bornSec: number }> = [];

  for (const post of posts) {
    const pKey = `P:${Math.round(post.x / 6)},${Math.round(post.y / 6)}`;
    const bornSec = prevBornByPartKey?.has(pKey)
      ? prevBornByPartKey.get(pKey)!
      : suppressInitialPop
      ? -10
      : elapsedSec;
    bornByPartKey.set(pKey, bornSec);
    const postGrp = buildPostMesh({ root, f, spec, post, elevY, primMat, secMat, accMat });
    animParts.push({ obj: postGrp, bornSec });
  }
  for (const bay of bays) {
    const bKey = `B:${Math.round(bay.cx / 8)},${Math.round(bay.cy / 8)}`;
    const bornSec = prevBornByPartKey?.has(bKey)
      ? prevBornByPartKey.get(bKey)!
      : suppressInitialPop
      ? -10
      : elapsedSec;
    bornByPartKey.set(bKey, bornSec);
    const bayGrp = buildBayMesh({ root, f, spec, bay, elevY, primMat, secMat, accMat, glassMat, glowMat });
    animParts.push({ obj: bayGrp, bornSec });
  }

  const bakeBatch = () => {
    mergeStaticMeshesByMaterial(root, f.trackGeo);
  };
  let batched = false;
  if (suppressInitialPop) {
    bakeBatch();
    animParts.length = 0;
    batched = true;
  }

  return { group: root, bornByPartKey, animParts, batched, bakeBatch, dispose: () => f.dispose() };
}

export function createWorld1FencesManager(): World1FencesManagerHandle {
  const group = new THREE.Group();
  group.name = 'world1_fences_3d';
  const cache = new Map<string, BuiltFenceEntry>();
  let hasSyncedOnce = false;
  let lastFencesRef: readonly RoomFenceRun[] | undefined = undefined;
  let lastUsePbr: boolean | null = null;
  let hasActivePopAnims = false;

  const sync = (
    fences: readonly RoomFenceRun[] | undefined,
    usePbr: boolean,
    elapsedSec = 0
  ) => {
    if (fences === lastFencesRef && usePbr === lastUsePbr && !hasActivePopAnims) {
      return;
    }

    const listChanged = fences !== lastFencesRef || usePbr !== lastUsePbr;
    lastFencesRef = fences;
    lastUsePbr = usePbr;

    const list = fences ?? [];
    if (list.length === 0 && cache.size === 0) {
      hasSyncedOnce = true;
      hasActivePopAnims = false;
      return;
    }

    const suppressInitialPop = !hasSyncedOnce;
    hasSyncedOnce = true;

    if (listChanged) {
      const seen = new Set<string>();
      for (const run of list) {
        seen.add(run.id);
        const sig = makeFenceSig(run, usePbr);
        const existing = cache.get(run.id);
        if (!existing || existing.sig !== sig) {
          const prevBorn = existing?.bornByPartKey;
          if (existing) {
            group.remove(existing.group);
            existing.dispose();
          }
          const built = buildFenceRunGroup3D(
            run,
            usePbr,
            prevBorn,
            elapsedSec,
            suppressInitialPop
          );
          cache.set(run.id, {
            sig,
            group: built.group,
            bornByPartKey: built.bornByPartKey,
            animParts: built.animParts,
            batched: built.batched,
            bakeBatch: built.bakeBatch,
            dispose: built.dispose,
          });
          group.add(built.group);
        }
      }

      for (const [id, entry] of Array.from(cache.entries())) {
        if (!seen.has(id)) {
          group.remove(entry.group);
          entry.dispose();
          cache.delete(id);
        }
      }
    }

    // Gently pop ONLY brand-new fence posts/panels; once all parts settle, batch into static draw calls
    let anyAnimating = false;
    for (const entry of cache.values()) {
      if (entry.batched) continue;
      let entryAnimating = false;
      for (let i = 0; i < entry.animParts.length; i++) {
        const part = entry.animParts[i];
        const age = elapsedSec - part.bornSec;
        if (age >= 0 && age < 0.26) {
          entryAnimating = true;
          const t = age / 0.26;
          const sy = t < 0.65 ? 0.22 + (t / 0.65) * 0.87 : 1.09 - ((t - 0.65) / 0.35) * 0.09;
          const sxz = 0.86 + Math.min(1, t * 1.4) * 0.14;
          part.obj.scale.set(sxz, sy, sxz);
        } else if (part.obj.scale.y !== 1 || part.obj.scale.x !== 1) {
          part.obj.scale.set(1, 1, 1);
        }
      }
      if (entryAnimating) {
        anyAnimating = true;
      } else {
        entry.bakeBatch();
        entry.animParts.length = 0;
        entry.batched = true;
      }
    }
    hasActivePopAnims = anyAnimating;
  };

  const dispose = () => {
    for (const entry of cache.values()) {
      group.remove(entry.group);
      entry.dispose();
    }
    cache.clear();
    lastFencesRef = undefined;
    lastUsePbr = null;
    hasActivePopAnims = false;
  };

  return { group, sync, dispose };
}
