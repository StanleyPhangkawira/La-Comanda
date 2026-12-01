import {
  FloorSlab,
  RoomElevationZone,
  RoomStaircase,
  RoomWallPanel,
} from '../../utils/roomCustomizationTypes';
import type { ObstacleRect } from '../floorPathfinding';
import { floorSlabToElevationZone, getSlabBounds } from '../../utils/editor/floorSlabModel';
import {
  computePolygonBounds,
  ensureRingOrientation,
  rectToContour,
} from '../../utils/editor/polygonBoolean2d';
import { isDeckWalkableUnderneath, resolveSmartDeckContext } from '../../utils/editor/cozyContextRules';
import { buildStairPortalsForTier } from '../../utils/editor/stairPlacementSolver';
import { splitEdgeInterval } from './floorZoneGraphBuilder';
import type { FloorTierZone, FloorTopologyContext, StairPortal } from './topologyTypesAndMeta';

/** Converts a non-ground `FloorSlab` into a `FloorTierZone` preserving `contour`, `holes`, and multi-story stairs. */
export function buildTierFromSlab(
  slab: FloorSlab,
  allZones: readonly RoomElevationZone[],
  roomBounds: { leftX: number; rightX: number; topY: number; botY: number },
  wallPanels?: readonly RoomWallPanel[],
  staircases?: readonly RoomStaircase[]
): FloorTierZone {
  const z = floorSlabToElevationZone(slab);
  const smartCtx = resolveSmartDeckContext(z, allZones, roomBounds, wallPanels);
  const walkableUnderneath = isDeckWalkableUnderneath({
    ...z,
    kind: slab.kind,
    supportStyle: slab.supportStyle === 'FLOATING' ? 'SUPPORTS' : slab.supportStyle,
  });
  const side = smartCtx.stairSide ?? (z.hasSteps ? 'front' : null);
  const alongSpan = side === 'left' || side === 'right' ? z.d : z.w;
  const stepW = Math.max(76, Math.min(130, alongSpan * 0.45));
  const absElev = Math.abs(z.elevation);
  const steps = Math.max(2, Math.min(10, Math.round(absElev / 18)));
  const runLength = z.elevation >= 0 ? steps * (absElev > 120 ? 18 : 16) : 48;

  const portals: StairPortal[] =
    side && (z.hasSteps || Math.abs(z.elevation) > 8)
      ? [
          {
            id: `${z.id}-${side}-stairs`,
            x: side === 'left' ? z.x - z.w * 0.5 : side === 'right' ? z.x + z.w * 0.5 : z.x,
            y: side === 'back' ? z.y - z.d * 0.5 : side === 'front' ? z.y + z.d * 0.5 : z.y,
            side,
            width: stepW,
            runLength,
            targetElevation: z.elevation,
          },
        ]
      : [];

  for (const bridge of smartCtx.bridgeStairs) {
    portals.push({
      id: bridge.id,
      x: bridge.side === 'left' ? z.x - z.w * 0.5 : bridge.side === 'right' ? z.x + z.w * 0.5 : bridge.centerAlong,
      y: bridge.side === 'back' ? z.y - z.d * 0.5 : bridge.side === 'front' ? z.y + z.d * 0.5 : bridge.centerAlong,
      side: bridge.side,
      width: bridge.width,
      runLength: bridge.runLength,
      targetElevation: bridge.toElev,
      fromElevation: bridge.fromElev,
      fromZoneId: bridge.targetZoneId,
    });
  }

  const tier: FloorTierZone = {
    id: z.id,
    x: z.x,
    y: z.y,
    w: z.w,
    d: z.d,
    elevation: z.elevation,
    hasRailing: slab.railingMode !== 'NONE',
    hasSteps: Boolean(slab.hasSteps),
    walkableUnderneath,
    ...(slab.contour.length >= 4 ? { contour: slab.contour } : {}),
    ...(slab.holes?.length ? { holes: slab.holes } : {}),
    suppressedRailingEdges: smartCtx.fullSuppressEdges,
    openEdgeIntervals: smartCtx.openEdgeIntervals,
    stairPortals: portals,
  };

  for (const cp of buildStairPortalsForTier(tier.id, tier, staircases)) {
    if (
      tier.elevation < 0 &&
      cp.fromElevation !== undefined &&
      Math.abs(cp.fromElevation - tier.elevation) < Math.abs(cp.targetElevation - tier.elevation)
    ) {
      portals.push({ ...cp, fromElevation: cp.targetElevation, targetElevation: cp.fromElevation });
    } else {
      portals.push(cp);
    }
  }
  return tier;
}

/** Emits railing collider obstacles around a tier, skipping unrailed (`!hasRailing`) or walkable-underneath slabs. */
export function buildTierRailingObstacles(tier: FloorTierZone): ObstacleRect[] {
  if (tier.walkableUnderneath || !tier.hasRailing) return [];
  const left = tier.x - tier.w * 0.5;
  const right = tier.x + tier.w * 0.5;
  const top = tier.y - tier.d * 0.5;
  const bottom = tier.y + tier.d * 0.5;
  const thick = 10;
  const out: ObstacleRect[] = [];

  if (tier.contour && tier.contour.length > 4) {
    const c = tier.contour;
    for (let i = 0; i < c.length; i++) {
      const [ax, ay] = c[i];
      const [bx, by] = c[(i + 1) % c.length];
      const mx = (ax + bx) * 0.5;
      const my = (ay + by) * 0.5;
      if (tier.stairPortals.some((p) => Math.hypot(mx - p.x, my - p.y) <= p.width * 0.5 + 12)) continue;
      out.push({
        left: Math.min(ax, bx) - thick * 0.5,
        right: Math.max(ax, bx) + thick * 0.5,
        top: Math.min(ay, by) - thick * 0.5,
        bottom: Math.max(ay, by) + thick * 0.5,
      });
    }
    return out;
  }

  const gapFor = (side: 'front' | 'back' | 'left' | 'right') => [
    ...tier.stairPortals
      .filter((p) => p.side === side)
      .map((p) => ({
        a: (side === 'front' || side === 'back' ? p.x : p.y) - p.width * 0.5,
        b: (side === 'front' || side === 'back' ? p.x : p.y) + p.width * 0.5,
      })),
    ...(tier.openEdgeIntervals?.[side] ?? []),
  ];

  if (!tier.suppressedRailingEdges?.front) {
    for (const [sx, ex] of splitEdgeInterval(left, right, gapFor('front'))) {
      out.push({ left: sx, right: ex, top: bottom - thick * 0.5, bottom: bottom + thick * 0.5 });
    }
  }
  if (!tier.suppressedRailingEdges?.back) {
    for (const [sx, ex] of splitEdgeInterval(left, right, gapFor('back'))) {
      out.push({ left: sx, right: ex, top: top - thick * 0.5, bottom: top + thick * 0.5 });
    }
  }
  if (!tier.suppressedRailingEdges?.left) {
    for (const [sy, ey] of splitEdgeInterval(top, bottom, gapFor('left'))) {
      out.push({ left: left - thick * 0.5, right: left + thick * 0.5, top: sy, bottom: ey });
    }
  }
  if (!tier.suppressedRailingEdges?.right) {
    for (const [sy, ey] of splitEdgeInterval(top, bottom, gapFor('right'))) {
      out.push({ left: right - thick * 0.5, right: right + thick * 0.5, top: sy, bottom: ey });
    }
  }
  return out;
}

function scanlineRingXIntervals(
  ring: ReadonlyArray<readonly [number, number]>,
  y: number
): Array<[number, number]> {
  const xs: number[] = [];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y)) xs.push(xi + ((y - yi) * (xj - xi)) / (yj - yi));
  }
  xs.sort((a, b) => a - b);
  const out: Array<[number, number]> = [];
  for (let i = 0; i + 1 < xs.length; i += 2) {
    if (xs[i + 1] - xs[i] > 1) out.push([xs[i], xs[i + 1]]);
  }
  return out;
}

function forEachScanBand(
  rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>>,
  extraYs: number[],
  cb: (top: number, bottom: number, yMid: number) => void
): void {
  const ySet = new Set<number>(extraYs);
  let hasDiag = false;
  for (const r of rings) {
    for (let i = 0; i < r.length; i++) {
      ySet.add(r[i][1]);
      const nxt = r[(i + 1) % r.length];
      if (Math.abs(r[i][0] - nxt[0]) > 1 && Math.abs(r[i][1] - nxt[1]) > 1) hasDiag = true;
    }
  }
  const ys = Array.from(ySet).sort((a, b) => a - b);
  for (let i = 0; i < ys.length - 1; i++) {
    const y0 = ys[i];
    const y1 = ys[i + 1];
    if (y1 - y0 < 1) continue;
    const step = hasDiag && y1 - y0 > 12 ? 12 : y1 - y0;
    for (let y = y0; y < y1 - 0.5; y += step) {
      const bottom = Math.min(y1, y + step);
      cb(y, bottom, (y + bottom) * 0.5);
    }
  }
}

/**
 * Generates exact `ObstacleRect[]` blocking carved interior `holes` on `1F` ground slabs AND
 * any void gaps between detached `1F` islands inside `[effBounds.leftX..rightX] × [topY..botY]`.
 */
export function buildGroundVoidAndHoleObstacles(
  groundSlabs: readonly FloorSlab[],
  effBounds: { leftX: number; rightX: number; topY: number; botY: number }
): ObstacleRect[] {
  if (groundSlabs.length === 0) return [];
  const out: ObstacleRect[] = [];
  if (groundSlabs.length === 1) {
    for (const h of groundSlabs[0].holes ?? []) {
      if (h.length < 3) continue;
      const clean = ensureRingOrientation(h.map(([x, y]) => [x, y]), true);
      forEachScanBand([clean], [], (top, bottom, yMid) => {
        for (const [left, right] of scanlineRingXIntervals(clean, yMid)) {
          out.push({ left, right, top, bottom });
        }
      });
    }
    return out;
  }

  const allRings = groundSlabs.flatMap((s) => [s.contour, ...(s.holes ?? [])]);
  forEachScanBand(allRings, [effBounds.topY, effBounds.botY], (top, bottom, yMid) => {
    const covered: Array<{ a: number; b: number }> = [];
    for (const s of groundSlabs) {
      const b = getSlabBounds(s);
      if (yMid < b.top || yMid > b.bottom) continue;
      for (const [ax, bx] of scanlineRingXIntervals(s.contour, yMid)) {
        if (!s.holes?.length) {
          covered.push({ a: ax, b: bx });
        } else {
          const holeGaps = s.holes.flatMap((h) =>
            scanlineRingXIntervals(h, yMid).map(([hx0, hx1]) => ({ a: hx0, b: hx1 }))
          );
          for (const [sx, ex] of splitEdgeInterval(ax, bx, holeGaps)) {
            covered.push({ a: sx, b: ex });
          }
        }
      }
    }
    for (const [gx0, gx1] of splitEdgeInterval(effBounds.leftX, effBounds.rightX, covered)) {
      out.push({ left: gx0, right: gx1, top, bottom });
    }
  });
  return out;
}

/** Converts `FloorTopologyContext` ground slabs + eligible tiers into `FloorSlab[]` for `queryFloorSurfaceAt`. */
export function buildQuerySlabsFromTopology(
  topo: FloorTopologyContext,
  includeUpperLofts: boolean
): FloorSlab[] {
  const slabs: FloorSlab[] =
    topo.groundSlabs && topo.groundSlabs.length > 0
      ? [...topo.groundSlabs]
      : [
          {
            id: 'ground_main',
            label: '1st Floor',
            story: '1F',
            kind: 'GROUND',
            elevationY: 0,
            contour:
              topo.contour.length >= 4
                ? topo.contour
                : rectToContour(topo.leftX, topo.topY, topo.rightX, topo.botY),
            ...(topo.holes?.length ? { holes: topo.holes } : {}),
            supportStyle: 'SOLID',
            railingMode: 'NONE',
          },
        ];

  for (const tier of topo.tiers) {
    const unreachableElevated =
      tier.elevation > 4 && !tier.hasSteps && tier.stairPortals.length === 0;
    if ((tier.walkableUnderneath || unreachableElevated) && !includeUpperLofts) continue;
    const hw = tier.w * 0.5;
    const hd = tier.d * 0.5;
    slabs.push({
      id: tier.id,
      label: tier.id,
      story: tier.elevation >= 200 ? '3F' : tier.elevation >= 100 ? '2F' : 'CUSTOM',
      kind: tier.elevation < -4 ? 'SUNKEN' : tier.walkableUnderneath ? 'UPPER' : 'PLATFORM',
      elevationY: tier.elevation,
      contour:
        tier.contour && tier.contour.length >= 4
          ? tier.contour
          : rectToContour(tier.x - hw, tier.y - hd, tier.x + hw, tier.y + hd),
      ...(tier.holes?.length ? { holes: tier.holes } : {}),
      supportStyle: tier.walkableUnderneath ? 'SUPPORTS' : 'SOLID',
      railingMode: tier.hasRailing ? 'AUTO' : 'NONE',
      hasSteps: tier.hasSteps,
    });
  }
  return slabs;
}

export function computeBoundsAcrossContours(
  contours: ReadonlyArray<ReadonlyArray<readonly [number, number]>>
): { leftX: number; rightX: number; topY: number; botY: number } {
  let leftX = Infinity;
  let rightX = -Infinity;
  let topY = Infinity;
  let botY = -Infinity;
  for (const c of contours) {
    const b = computePolygonBounds(c);
    if (b.left < leftX) leftX = b.left;
    if (b.right > rightX) rightX = b.right;
    if (b.top < topY) topY = b.top;
    if (b.bottom > botY) botY = b.bottom;
  }
  if (!Number.isFinite(leftX)) return { leftX: 12, rightX: 1428, topY: 74, botY: 798 };
  return { leftX, rightX, topY, botY };
}
