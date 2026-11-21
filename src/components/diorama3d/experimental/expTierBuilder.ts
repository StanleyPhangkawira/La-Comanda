import * as THREE from 'three';
import { FloorTierZone } from '../../../engine/floorTopology';
import { canonToWorld3D } from '../world1CameraMath';
import { ExperimentalPbrFactory } from './experimentalPbrMaterials';

export interface BuildTierGeometryOptions {
  tier: FloorTierZone;
  deckMat: THREE.Material;
  sideMat: THREE.Material;
  railMat: THREE.Material;
  stepAccentMat?: THREE.Material;
  railHeight?: number;
}

/**
 * Builds grounded multi-level 3D platform geometry, stepped staircases/ramps, and
 * perimeter railings that strictly match FloorTierZone + StairPortal coordinates
 * used by floorPathfinding.ts.
 */
export function buildGroundedTierMesh(
  f: ExperimentalPbrFactory,
  opts: BuildTierGeometryOptions
): THREE.Group {
  const { tier, deckMat, sideMat, railMat, stepAccentMat, railHeight = 36 } = opts;
  const grp = new THREE.Group();
  grp.name = `tier_${tier.id}`;

  const [wx, , wz] = canonToWorld3D(tier.x, tier.y, 0);
  grp.position.set(wx, 0, wz);

  const halfW = tier.w * 0.5;
  const halfD = tier.d * 0.5;

  if (tier.elevation >= 0) {
    const h = Math.max(6, tier.elevation);
    grp.add(f.box(tier.w, h, tier.d, sideMat, 0, h * 0.5, 0));
    grp.add(f.box(tier.w + 4, 5, tier.d + 4, deckMat, 0, h - 1.5, 0));

    if (tier.hasRailing) {
      const addRailSegment = (
        cx: number,
        cz: number,
        len: number,
        horizontal: boolean
      ) => {
        if (len < 16) return;
        const barW = horizontal ? len : 6;
        const barD = horizontal ? 6 : len;
        grp.add(f.box(barW, 5, barD, railMat, cx, h + railHeight, cz));
        const postCount = Math.max(2, Math.round(len / 70) + 1);
        for (let i = 0; i < postCount; i++) {
          const t = postCount === 1 ? 0.5 : i / (postCount - 1);
          const offset = -len * 0.5 + 4 + t * Math.max(1, len - 8);
          const px = horizontal ? cx + offset : cx;
          const pz = horizontal ? cz : cz + offset;
          grp.add(f.cyl(3.2, 3.2, railHeight, 8, railMat, px, h + railHeight * 0.5, pz));
        }
      };

      const splitIntervals = (
        start: number,
        end: number,
        gaps: Array<{ a: number; b: number }>
      ): Array<[number, number]> => {
        const sorted = gaps
          .map((g) => [Math.max(start, g.a), Math.min(end, g.b)] as [number, number])
          .filter(([a, b]) => b > a)
          .sort((u, v) => u[0] - v[0]);
        const segs: Array<[number, number]> = [];
        let cursor = start;
        for (const [ga, gb] of sorted) {
          if (ga > cursor + 8) segs.push([cursor, ga]);
          cursor = Math.max(cursor, gb);
        }
        if (end > cursor + 8) segs.push([cursor, end]);
        return segs;
      };

      // Front (+Z) railing segments leaving openings for front stair portals
      const frontGaps = tier.stairPortals
        .filter((p) => p.side === 'front')
        .map((p) => {
          const lx = p.x - tier.x;
          return { a: lx - p.width * 0.5, b: lx + p.width * 0.5 };
        });
      for (const [sx, ex] of splitIntervals(-halfW + 4, halfW - 4, frontGaps)) {
        addRailSegment((sx + ex) * 0.5, halfD - 4, ex - sx, true);
      }

      // Left (-X) railing segments
      const leftGaps = tier.stairPortals
        .filter((p) => p.side === 'left')
        .map((p) => {
          const lz = p.y - tier.y;
          return { a: lz - p.width * 0.5, b: lz + p.width * 0.5 };
        });
      for (const [sz, ez] of splitIntervals(-halfD + 4, halfD - 4, leftGaps)) {
        addRailSegment(-halfW + 4, (sz + ez) * 0.5, ez - sz, false);
      }

      // Right (+X) railing segments
      const rightGaps = tier.stairPortals
        .filter((p) => p.side === 'right')
        .map((p) => {
          const lz = p.y - tier.y;
          return { a: lz - p.width * 0.5, b: lz + p.width * 0.5 };
        });
      for (const [sz, ez] of splitIntervals(-halfD + 4, halfD - 4, rightGaps)) {
        addRailSegment(halfW - 4, (sz + ez) * 0.5, ez - sz, false);
      }
    }

    // Stepped staircases at each StairPortal
    for (const portal of tier.stairPortals) {
      const steps = Math.max(3, Math.min(5, Math.round(h / 9)));
      const stepRun = portal.runLength / steps;
      const lx = portal.x - tier.x;
      const lz = portal.y - tier.y;
      for (let s = 0; s < steps; s++) {
        const sh = h * ((steps - s) / (steps + 0.35));
        const distOut = (s + 0.5) * stepRun;
        if (portal.side === 'front') {
          grp.add(f.box(portal.width, sh, stepRun + 2, deckMat, lx, sh * 0.5, halfD + distOut));
          if (stepAccentMat) {
            grp.add(f.box(portal.width + 2, 3, 4, stepAccentMat, lx, sh + 1, halfD + distOut + stepRun * 0.45, { cast: false }));
          }
        } else if (portal.side === 'left') {
          grp.add(f.box(stepRun + 2, sh, portal.width, deckMat, -halfW - distOut, sh * 0.5, lz));
          if (stepAccentMat) {
            grp.add(f.box(4, 3, portal.width + 2, stepAccentMat, -halfW - distOut - stepRun * 0.45, sh + 1, lz, { cast: false }));
          }
        } else if (portal.side === 'right') {
          grp.add(f.box(stepRun + 2, sh, portal.width, deckMat, halfW + distOut, sh * 0.5, lz));
        }
      }
    }
  } else {
    // Sunken gallery tier (recessed floor surface + framed perimeter curb with stair opening)
    const depth = Math.max(6, Math.abs(tier.elevation));
    grp.add(f.box(tier.w, 6, tier.d, deckMat, 0, -depth + 2, 0));
    grp.add(f.box(tier.w + 16, depth + 6, 12, sideMat, 0, -depth * 0.5, -halfD - 4));
    grp.add(f.box(tier.w + 16, depth + 6, 12, sideMat, 0, -depth * 0.5, halfD + 4));
    grp.add(f.box(12, depth + 6, tier.d, sideMat, halfW + 4, -depth * 0.5, 0));

    for (const portal of tier.stairPortals) {
      const steps = 3;
      const stepRun = portal.runLength / steps;
      const lx = portal.x - tier.x;
      const lz = portal.y - tier.y;
      for (let s = 0; s < steps; s++) {
        const yTop = -depth * ((steps - s) / (steps + 0.5));
        const distIn = (s + 0.5) * stepRun;
        if (portal.side === 'left') {
          grp.add(f.box(stepRun + 2, depth + yTop + 4, portal.width, deckMat, -halfW - distIn + portal.runLength * 0.5, (yTop - depth) * 0.5, lz));
        } else if (portal.side === 'front') {
          grp.add(f.box(portal.width, depth + yTop + 4, stepRun + 2, deckMat, lx, (yTop - depth) * 0.5, halfD - distIn + portal.runLength * 0.5));
        }
      }
    }
  }

  return grp;
}
