import * as THREE from 'three';
import type { RoomStaircase } from '../../utils/roomCustomizationTypes';
import {
  clampStaircaseDimensions,
  getStaircaseStyleSpec,
  StaircaseStyleSpec,
} from '../../utils/editor/stairPlacementSolver';
import { canonToWorld3D } from './world1CameraMath';
import { createExperimentalPbrFactory } from './experimental/experimentalPbrMaterials';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

interface BuiltStairEntry {
  geomKey: string;
  group: THREE.Group;
  dispose: () => void;
}

export interface World1StairsManagerHandle {
  group: THREE.Group;
  sync: (staircases: readonly RoomStaircase[] | undefined, usePbr: boolean) => void;
  dispose: () => void;
}

function makeGeomKey(s: RoomStaircase, usePbr: boolean): string {
  return `${s.styleId}|${s.width}|${s.run}|${s.bottomY}|${s.topY}|${s.tintHex ?? ''}|${usePbr ? 1 : 0}`;
}

function addMotifBalustrade(params: {
  root: THREE.Group;
  f: ReturnType<typeof createExperimentalPbrFactory>;
  spec: StaircaseStyleSpec;
  w: number;
  run: number;
  rise: number;
  bottomY: number;
  railMat: THREE.Material;
  accentMat: THREE.Material;
  stringerMat: THREE.Material;
  glowMat: THREE.Material;
  leafMat: THREE.Material;
  glassMat: THREE.Material;
}): void {
  const {
    root,
    f,
    spec,
    w,
    run,
    rise,
    bottomY,
    railMat,
    accentMat,
    stringerMat,
    glowMat,
    leafMat,
    glassMat,
  } = params;

  const railH = 42;
  const halfW = w * 0.5;
  const slopeLen = Math.hypot(run, rise);
  const slopeAngle = Math.atan2(rise, run);
  const midY = bottomY + rise * 0.5;
  const postCount = Math.max(2, Math.min(6, Math.round(run / 52) + 1));

  for (const side of [-1, 1] as const) {
    const sx = side * (halfW - 4);

    if (spec.motif !== 'HARBOR_ROPE') {
      const railBar = f.box(6.5, 5.5, slopeLen + 8, railMat, sx, midY + railH, 0);
      railBar.rotation.x = slopeAngle;
      root.add(railBar);
    }

    if (spec.motif !== 'GLASS_CANTILEVER') {
      const stringer = f.box(8, 16, slopeLen + 6, stringerMat, sx, midY - 4, 0);
      stringer.rotation.x = slopeAngle;
      root.add(stringer);
    }

    if (spec.motif === 'GLASS_CANTILEVER') {
      const glassPane = f.box(2.5, railH - 8, slopeLen - 4, glassMat, sx, midY + railH * 0.5, 0);
      glassPane.rotation.x = slopeAngle;
      root.add(glassPane);
    }

    if (spec.motif === 'MARINE_CABLE') {
      for (const frac of [0.35, 0.65]) {
        const cable = f.box(2.2, 2.2, slopeLen, accentMat, sx, midY + railH * frac, 0);
        cable.rotation.x = slopeAngle;
        root.add(cable);
      }
    }

    for (let i = 0; i < postCount; i++) {
      const t = i / (postCount - 1);
      const pz = run * 0.5 - t * run;
      const py = bottomY + t * rise;
      const isEnd = i === 0 || i === postCount - 1;
      const postRad = isEnd ? 4.4 : 2.8;
      const postH = isEnd ? railH + 6 : railH;

      root.add(f.cyl(postRad, postRad * 1.08, postH, 8, isEnd ? stringerMat : railMat, sx, py + postH * 0.5, pz));

      if (spec.motif === 'TURNED_BRASS' || spec.motif === 'ROYAL_BALUSTER') {
        if (isEnd) {
          root.add(f.sphere(6.2, accentMat, sx, py + postH + 4, pz));
        } else if (spec.motif === 'ROYAL_BALUSTER') {
          root.add(f.cyl(4.2, 4.2, 6, 8, accentMat, sx, py + railH * 0.5, pz));
        }
      } else if (spec.motif === 'GALA_GLOBES' && isEnd) {
        root.add(f.sphere(7.5, glowMat, sx, py + postH + 6, pz));
        root.add(f.cyl(5.2, 4.2, 4, 8, railMat, sx, py + postH + 1, pz));
      } else if (spec.motif === 'PAPER_LANTERNS' && (isEnd || i % 2 === 1)) {
        const lx = sx + side * 6;
        root.add(f.box(8, 2.5, 2.5, stringerMat, sx + side * 3, py + postH + 2, pz));
        root.add(f.cyl(5.8, 5.8, 12, 10, glowMat, lx, py + postH - 6, pz));
        root.add(f.cyl(4.5, 4.5, 2, 10, railMat, lx, py + postH, pz));
        root.add(f.cyl(4.5, 4.5, 2, 10, railMat, lx, py + postH - 12, pz));
      } else if (spec.motif === 'BOTANICAL_TRELLIS') {
        root.add(f.sphere(8.5, leafMat, sx + side * 3, py + 12, pz));
        if (i % 2 === 0) {
          root.add(f.sphere(3.6, accentMat, sx + side * 6, py + 17, pz));
        }
      }

      if (i < postCount - 1) {
        const tNext = (i + 1) / (postCount - 1);
        const midZ = run * 0.5 - ((t + tNext) * 0.5) * run;
        const segMidY = bottomY + ((t + tNext) * 0.5) * rise;
        const segLen = slopeLen / (postCount - 1);

        if (spec.motif === 'CLOCKWORK_GEARS') {
          const ring = new THREE.Mesh(
            f.trackGeo(new THREE.TorusGeometry(9, 2.2, 6, 14)),
            accentMat
          );
          ring.rotation.y = Math.PI / 2;
          ring.position.set(sx, segMidY + railH * 0.52, midZ);
          root.add(ring);
        } else if (spec.motif === 'STAINED_NOUVEAU') {
          const gem = f.box(3, 13, 13, accentMat, sx, segMidY + railH * 0.52, midZ);
          gem.rotation.x = Math.PI / 4;
          root.add(gem);
        } else if (spec.motif === 'WROUGHT_SCROLL') {
          const scroll = new THREE.Mesh(
            f.trackGeo(new THREE.TorusGeometry(7.5, 1.8, 6, 12)),
            railMat
          );
          scroll.rotation.y = Math.PI / 2;
          scroll.position.set(sx, segMidY + railH * 0.5, midZ);
          root.add(scroll);
        } else if (spec.motif === 'HARBOR_ROPE') {
          const p0 = new THREE.Vector3(sx, py + railH - 4, pz);
          const p2 = new THREE.Vector3(sx, bottomY + tNext * rise + railH - 4, run * 0.5 - tNext * run);
          const p1 = p0.clone().lerp(p2, 0.5);
          p1.y -= 9;
          const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
          const ropeGeo = f.trackGeo(new THREE.TubeGeometry(curve, 10, 2.8, 6, false));
          root.add(new THREE.Mesh(ropeGeo, railMat));
        } else if (spec.motif === 'CHALET_XBRACE') {
          const diagA = f.box(4, 4, segLen * 0.92, railMat, sx, segMidY + railH * 0.48, midZ);
          diagA.rotation.x = slopeAngle + 0.48;
          root.add(diagA);
          const diagB = f.box(4, 4, segLen * 0.92, railMat, sx, segMidY + railH * 0.48, midZ);
          diagB.rotation.x = slopeAngle - 0.48;
          root.add(diagB);
        }
      }
    }
  }
}

export function buildSingleStaircaseGroup3D(
  rawStair: RoomStaircase,
  usePbr: boolean
): { group: THREE.Group; dispose: () => void } {
  const s = clampStaircaseDimensions(rawStair);
  const spec = getStaircaseStyleSpec(s.styleId);
  const f = createExperimentalPbrFactory();

  const makeMat = (color: string, roughness = 0.58, metalness = 0.14, opacity = 1) =>
    usePbr
      ? f.std(color, { roughness, metalness, transparent: opacity < 1, opacity })
      : f.trackMat(
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(color),
            transparent: opacity < 1,
            opacity,
          })
        );

  const treadMat = makeMat(s.tintHex ?? spec.treadHex, 0.56, 0.08);
  const riserMat = makeMat(spec.riserHex, 0.65, 0.06);
  const stringerMat = makeMat(spec.stringerHex, 0.68, 0.15);
  const railMat = makeMat(spec.railHex, 0.34, 0.55);
  const accentMat = makeMat(spec.accentHex, 0.32, 0.48);
  const runnerMat = spec.runnerHex ? makeMat(spec.runnerHex, 0.78, 0.04) : null;
  const glowMat = f.trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#FEF3C7') }));
  const leafMat = makeMat('#22C55E', 0.72, 0.02);
  const glassMat = makeMat('#C7D2FE', 0.12, 0.1, 0.46);

  const root = new THREE.Group();
  root.name = `stair_3d_${s.id}`;
  root.userData.editorStairId = s.id;
  root.userData.baseY = 0;
  root.userData.storyElevY = s.bottomY;
  root.userData.baseScale = 1;

  const rise = Math.max(24, s.topY - s.bottomY);
  const steps = Math.max(2, Math.min(28, Math.round(rise / 18)));
  const stepH = rise / steps;
  const stepD = s.run / steps;
  const isCantilever = spec.motif === 'GLASS_CANTILEVER';

  if (isCantilever) {
    const slopeLen = Math.hypot(s.run, rise);
    const spine = f.box(14, 16, slopeLen + 6, stringerMat, 0, s.bottomY + rise * 0.5 - 8, 0);
    spine.rotation.x = Math.atan2(rise, s.run);
    root.add(spine);
  }

  for (let i = 0; i < steps; i++) {
    const stepTopY = s.bottomY + (i + 1) * stepH;
    const zCenter = s.run * 0.5 - (i + 0.5) * stepD;
    const riserH = isCantilever ? 7 : Math.min(stepH + 10, stepTopY - s.bottomY);

    if (!isCantilever) {
      root.add(
        f.box(s.width - 8, riserH, stepD + 1.5, riserMat, 0, stepTopY - riserH * 0.5, zCenter)
      );
      if (spec.id === 'stair_w2') {
        root.add(
          f.box(s.width * 0.62, Math.max(4, stepH * 0.48), 2.5, accentMat, 0, stepTopY - stepH * 0.5, zCenter + stepD * 0.5 + 0.4)
        );
      }
    }

    root.add(f.box(s.width, 5.5, stepD + 4, treadMat, 0, stepTopY - 2.2, zCenter + 1));

    if (runnerMat) {
      const runnerW = s.width * 0.56;
      root.add(f.box(runnerW, 2.2, stepD + 2.5, runnerMat, 0, stepTopY + 1.1, zCenter + 0.6));
      if (!isCantilever) {
        root.add(f.box(runnerW, stepH, 2.4, runnerMat, 0, stepTopY - stepH * 0.5, zCenter + stepD * 0.5 + 1.1));
      }
      root.add(f.cyl(1.4, 1.4, runnerW + 6, 6, accentMat, 0, stepTopY + 1.4, zCenter - stepD * 0.42, { rotZ: Math.PI / 2 }));
    }
  }

  addMotifBalustrade({
    root,
    f,
    spec,
    w: s.width,
    run: s.run,
    rise,
    bottomY: s.bottomY,
    railMat,
    accentMat,
    stringerMat,
    glowMat,
    leafMat,
    glassMat,
  });

  // Merge all static staircase treads, risers, stringers, balusters & motifs by material (100+ -> ~5 draw calls)
  mergeStaticMeshesByMaterial(root, f.trackGeo);

  const [wx, , wz] = canonToWorld3D(s.x, s.y, 0);
  root.position.set(wx, 0, wz);
  // Local steps climb toward -Z; rotating by -s.rotationY aligns local -Z exactly with (+sin(rotY), -cos(rotY)) topX/topY
  root.rotation.y = -s.rotationY;

  return { group: root, dispose: () => f.dispose() };
}

export function createWorld1StairsManager(): World1StairsManagerHandle {
  const group = new THREE.Group();
  group.name = 'world1_staircases_3d';
  const cache = new Map<string, BuiltStairEntry>();
  let lastStaircasesRef: readonly RoomStaircase[] | undefined = undefined;
  let lastUsePbr: boolean | null = null;

  const sync = (staircases: readonly RoomStaircase[] | undefined, usePbr: boolean) => {
    if (staircases === lastStaircasesRef && usePbr === lastUsePbr) return;
    lastStaircasesRef = staircases;
    lastUsePbr = usePbr;

    const list = staircases ?? [];
    if (list.length === 0 && cache.size === 0) return;
    const seen = new Set<string>();

    for (const s of list) {
      seen.add(s.id);
      const geomKey = makeGeomKey(s, usePbr);
      let entry = cache.get(s.id);
      if (!entry || entry.geomKey !== geomKey) {
        if (entry) {
          group.remove(entry.group);
          entry.dispose();
        }
        const built = buildSingleStaircaseGroup3D(s, usePbr);
        entry = { geomKey, group: built.group, dispose: built.dispose };
        cache.set(s.id, entry);
        group.add(entry.group);
      } else {
        const [wx, , wz] = canonToWorld3D(s.x, s.y, 0);
        entry.group.position.set(wx, 0, wz);
        entry.group.rotation.y = -s.rotationY;
        entry.group.userData.storyElevY = s.bottomY;
      }
    }

    for (const [id, entry] of Array.from(cache.entries())) {
      if (!seen.has(id)) {
        group.remove(entry.group);
        entry.dispose();
        cache.delete(id);
      }
    }
  };

  const dispose = () => {
    for (const entry of cache.values()) {
      group.remove(entry.group);
      entry.dispose();
    }
    cache.clear();
    lastStaircasesRef = undefined;
    lastUsePbr = null;
  };

  return { group, sync, dispose };
}
