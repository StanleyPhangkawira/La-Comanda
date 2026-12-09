import type {
  FloorSlab,
  RoomElevationZone,
  RoomStaircase,
} from '../roomCustomizationTypes';
import { DECK_ELEVATION_MAX, DECK_ELEVATION_MIN } from '../roomCustomizationTypes';
import type { StairPortal } from '../../engine/topology/topologyTypesAndMeta';
import { computePolygonBounds, isPointInRing } from './polygonBoolean2d';
import {
  getDefaultStairStyleForWorld,
  getStaircaseStyleSpec,
  STAIRCASE_STYLE_CATALOG,
  StaircaseStyleSpec,
  StairRailMotif,
} from './staircaseCatalog';

export {
  getDefaultStairStyleForWorld,
  getStaircaseStyleSpec,
  STAIRCASE_STYLE_CATALOG,
  type StaircaseStyleSpec,
  type StairRailMotif,
};

export interface NeedsStairsBeacon {
  slabId: string;
  label: string;
  x: number;
  y: number;
  bottomY: number;
  topY: number;
  rotationY: number;
}

export function clampStaircaseDimensions(s: RoomStaircase): RoomStaircase {
  const bottomY = Math.max(DECK_ELEVATION_MIN, Math.min(DECK_ELEVATION_MAX - 24, Math.round(s.bottomY)));
  const topY = Math.max(bottomY + 24, Math.min(DECK_ELEVATION_MAX, Math.round(s.topY)));
  const width = Math.max(64, Math.min(240, Math.round(s.width)));
  const run = Math.max(84, Math.min(360, Math.round(s.run)));
  return { ...s, bottomY, topY, width, run };
}

function nearestEdgeToContour(
  x: number,
  y: number,
  contour: ReadonlyArray<readonly [number, number]>
): { dist: number; rotY: number } {
  let bestDist = Infinity;
  let bestRotY = 0;
  for (let i = 0; i < contour.length; i++) {
    const [ax, ay] = contour[i];
    const [bx, by] = contour[(i + 1) % contour.length];
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / lenSq));
    const px = ax + dx * t;
    const py = ay + dy * t;
    const d = Math.hypot(x - px, y - py);
    if (d < bestDist) {
      bestDist = d;
      // Clockwise Y-down: inward normal into slab is (-dy, dx)
      const inX = -dy / Math.sqrt(lenSq);
      const inY = dx / Math.sqrt(lenSq);
      bestRotY = Math.atan2(inX, -inY);
    }
  }
  return { dist: bestDist, rotY: bestRotY };
}

/**
 * Inspects nearby elevated floors/decks/pits (`FloorSlab[]` or `RoomElevationZone[]`) when stamping
 * a staircase and snaps `bottomY` / `topY` between the lower and upper floor levels
 * (supporting `Pit <-> 1F`, `1F <-> Mezz/2F`, AND `2F <-> 3F`!).
 */
export function autoSnapStaircaseToFloors(params: {
  x: number;
  y: number;
  rotationY: number;
  zones: readonly RoomElevationZone[];
  slabs?: readonly FloorSlab[];
  baseElevY?: number;
  defaultRise?: number;
}): {
  x: number;
  y: number;
  bottomY: number;
  topY: number;
  run: number;
  rotationY: number;
} {
  const { x, y, rotationY, zones, slabs, baseElevY, defaultRise = 128 } = params;
  const SNAP_DIST = 148;

  interface CandidateSlab {
    id: string;
    elevation: number;
    left: number;
    right: number;
    top: number;
    bot: number;
    contour?: Array<[number, number]>;
  }

  const cands: CandidateSlab[] =
    slabs && slabs.length > 0
      ? slabs.map((s) => {
          const b = computePolygonBounds(s.contour);
          return {
            id: s.id,
            elevation: s.elevationY,
            left: b.left,
            right: b.right,
            top: b.top,
            bot: b.bottom,
            contour: s.contour,
          };
        })
      : zones.map((z) => ({
          id: z.id,
          elevation: z.elevation,
          left: z.x - z.w * 0.5,
          right: z.x + z.w * 0.5,
          top: z.y - z.d * 0.5,
          bot: z.y + z.d * 0.5,
          contour: z.contour,
        }));

  // Find lower surface height directly under cursor (or baseElevY if passed)
  let lowerFootElev = typeof baseElevY === 'number' ? Math.round(baseElevY) : 0;
  if (typeof baseElevY !== 'number') {
    for (const c of cands) {
      const inside =
        c.contour && c.contour.length >= 4
          ? isPointInRing(x, y, c.contour)
          : x >= c.left && x <= c.right && y >= c.top && y <= c.bot;
      if (inside && c.elevation > lowerFootElev && c.elevation < 240) {
        lowerFootElev = Math.round(c.elevation);
      }
    }
  }

  let bestZone: CandidateSlab | null = null;
  let bestDist = SNAP_DIST;
  let bestEdgeRot = rotationY;

  for (const z of cands) {
    if (Math.abs(z.elevation) < 16) continue;
    let dist = Infinity;
    let rotY = rotationY;

    if (z.contour && z.contour.length >= 4) {
      const inside = isPointInRing(x, y, z.contour);
      const edge = nearestEdgeToContour(x, y, z.contour);
      dist = inside && Math.abs(z.elevation - lowerFootElev) >= 16 ? Math.min(edge.dist, 32) : edge.dist;
      rotY = edge.rotY;
    } else {
      const clampedX = Math.max(z.left, Math.min(z.right, x));
      const clampedY = Math.max(z.top, Math.min(z.bot, y));
      dist = Math.hypot(x - clampedX, y - clampedY);
      const dFront = Math.abs(y - z.bot);
      const dBack = Math.abs(y - z.top);
      const dLeft = Math.abs(x - z.left);
      const dRight = Math.abs(x - z.right);
      const m = Math.min(dFront, dBack, dLeft, dRight);
      if (m === dFront) rotY = 0;
      else if (m === dBack) rotY = Math.PI;
      else if (m === dLeft) rotY = Math.PI / 2;
      else rotY = -Math.PI / 2;
    }

    // Prefer a slab at a different height than lowerFootElev (e.g., 2F -> 3F)
    const heightDiff = Math.abs(z.elevation - lowerFootElev);
    const score = heightDiff < 16 ? dist + 200 : dist;
    if (dist < SNAP_DIST && score < bestDist) {
      bestDist = score;
      bestZone = z;
      bestEdgeRot = rotY;
    }
  }

  if (!bestZone) {
    const startY = Math.max(0, lowerFootElev);
    return {
      x: Math.round(x),
      y: Math.round(y),
      bottomY: startY,
      topY: startY + Math.max(32, defaultRise),
      run: Math.max(120, Math.min(240, Math.round(defaultRise * 1.15))),
      rotationY,
    };
  }

  let partnerElev = 0;
  if (bestZone.elevation > 0) {
    // Check if another lower slab (e.g. 2F at +128) sits under the stair foot when targeting 3F (+256)
    const dirX = Math.sin(bestEdgeRot);
    const dirY = -Math.cos(bestEdgeRot);
    const footX = x - dirX * 64;
    const footY = y - dirY * 64;
    let bestBelow = 0;
    for (const c of cands) {
      if (c.id === bestZone.id || c.elevation >= bestZone.elevation - 16 || c.elevation < 0) continue;
      const inside =
        c.contour && c.contour.length >= 4
          ? isPointInRing(footX, footY, c.contour) || isPointInRing(x, y, c.contour)
          : (footX >= c.left - 24 && footX <= c.right + 24 && footY >= c.top - 24 && footY <= c.bot + 24);
      if (inside && c.elevation > bestBelow) bestBelow = Math.round(c.elevation);
    }
    partnerElev = bestBelow;
  }

  const bottomY = Math.min(partnerElev, bestZone.elevation);
  const topY = Math.max(partnerElev, bestZone.elevation);
  const rise = Math.max(24, topY - bottomY);
  const run = Math.max(96, Math.min(260, Math.round(rise * 1.15)));
  return {
    x: Math.round(x),
    y: Math.round(y),
    bottomY,
    topY,
    run,
    rotationY: Number(bestEdgeRot.toFixed(3)),
  };
}

/**
 * Converts standalone staircases touching a floor tier into walkable `StairPortal`s so
 * servers & guests smoothly walk up and down player-placed staircases (including 2F <-> 3F).
 */
export function buildStairPortalsForTier(
  tierId: string,
  tierBounds: { x: number; y: number; w: number; d: number; elevation: number; contour?: Array<[number, number]> },
  staircases: readonly RoomStaircase[] | undefined
): StairPortal[] {
  if (!staircases || staircases.length === 0) return [];
  const out: StairPortal[] = [];
  const halfW = tierBounds.w * 0.5;
  const halfD = tierBounds.d * 0.5;
  const left = tierBounds.x - halfW;
  const right = tierBounds.x + halfW;
  const top = tierBounds.y - halfD;
  const bot = tierBounds.y + halfD;

  for (const st of staircases) {
    const matchesTop = Math.abs(st.topY - tierBounds.elevation) <= 28;
    const matchesBot = Math.abs(st.bottomY - tierBounds.elevation) <= 28 && tierBounds.elevation < 0;
    if (!matchesTop && !matchesBot) continue;

    // Stair local +Z is bottom, -Z is top (for rotationY = 0)
    const dirX = Math.sin(st.rotationY);
    const dirY = -Math.cos(st.rotationY);
    const topX = st.x + dirX * (st.run * 0.5);
    const topY = st.y + dirY * (st.run * 0.5);

    const margin = 84;
    const nearContour =
      tierBounds.contour && tierBounds.contour.length >= 4
        ? isPointInRing(topX, topY, tierBounds.contour) ||
          nearestEdgeToContour(topX, topY, tierBounds.contour).dist <= margin
        : topX >= left - margin &&
          topX <= right + margin &&
          topY >= top - margin &&
          topY <= bot + margin;
    if (!nearContour) continue;

    // Determine stair approach side from its actual climb vector (dirX, dirY)
    // so U-shaped / L-shaped contours never snap portals to the outer bounding box!
    let side: StairPortal['side'];
    if (Math.abs(dirY) >= Math.abs(dirX)) {
      side = dirY < 0 ? 'front' : 'back';
    } else {
      side = dirX > 0 ? 'left' : 'right';
    }

    const hasConcaveContour = Boolean(tierBounds.contour && tierBounds.contour.length > 4);
    const portalX = hasConcaveContour
      ? Math.max(left + 12, Math.min(right - 12, topX))
      : side === 'left'
      ? left
      : side === 'right'
      ? right
      : Math.max(left + 20, Math.min(right - 20, topX));
    const portalY = hasConcaveContour
      ? Math.max(top + 12, Math.min(bot - 12, topY))
      : side === 'back'
      ? top
      : side === 'front'
      ? bot
      : Math.max(top + 20, Math.min(bot - 20, topY));

    out.push({
      id: `stair_portal_${tierId}_${st.id}`,
      x: portalX,
      y: portalY,
      side,
      width: st.width,
      runLength: st.run,
      targetElevation: st.topY,
      fromElevation: st.bottomY,
    });
  }
  return out;
}

/**
 * Finds elevated or sunken `FloorSlab`s that are not yet reachable from `1F` (`Y = 0`)
 * via staircases or built-in steps, returning ideal edge positions for subtle `"Needs Stairs"` beacons.
 */
export function findNeedsStairsBeacons(
  slabs: readonly FloorSlab[],
  staircases: readonly RoomStaircase[] | undefined
): NeedsStairsBeacon[] {
  const nonGround = slabs.filter((s) => Math.abs(s.elevationY) > 16);
  if (nonGround.length === 0) return [];
  const stairs = staircases ?? [];

  const connected = new Set<string>();
  // Ground (0) is the root; seed slabs that touch ground via built-in steps or staircases
  const groundSlabs = slabs.filter((s) => Math.abs(s.elevationY) <= 16);
  const queue: FloorSlab[] = [];

  const slabMatchesElevAndNear = (s: FloorSlab, elevY: number, px: number, py: number): boolean => {
    if (Math.abs(s.elevationY - elevY) > 28) return false;
    if (isPointInRing(px, py, s.contour)) return true;
    return nearestEdgeToContour(px, py, s.contour).dist <= 84;
  };

  for (const s of nonGround) {
    if (s.hasSteps && Math.abs(s.elevationY) <= 96) {
      connected.add(s.id);
      queue.push(s);
      continue;
    }
    const reachesGround = stairs.some((st) => {
      const dirX = Math.sin(st.rotationY);
      const dirY = -Math.cos(st.rotationY);
      const topX = st.x + dirX * (st.run * 0.5);
      const topY = st.y + dirY * (st.run * 0.5);
      const botX = st.x - dirX * (st.run * 0.5);
      const botY = st.y - dirY * (st.run * 0.5);
      if (s.elevationY > 0) {
        return Math.abs(st.bottomY) <= 20 && slabMatchesElevAndNear(s, st.topY, topX, topY);
      }
      return Math.abs(st.topY) <= 20 && slabMatchesElevAndNear(s, st.bottomY, botX, botY);
    });
    if (reachesGround) {
      connected.add(s.id);
      queue.push(s);
    }
  }

  // BFS multi-story stair connections (e.g. 2F -> 3F) and same-level adjacency
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of nonGround) {
      if (connected.has(next.id)) continue;
      const curB = computePolygonBounds(cur.contour);
      const nextB = computePolygonBounds(next.contour);
      const sameHeightTouch =
        Math.abs(cur.elevationY - next.elevationY) <= 12 &&
        curB.left <= nextB.right + 28 &&
        curB.right >= nextB.left - 28 &&
        curB.top <= nextB.bottom + 28 &&
        curB.bottom >= nextB.top - 28;
      const stairLinked = stairs.some((st) => {
        const dirX = Math.sin(st.rotationY);
        const dirY = -Math.cos(st.rotationY);
        const topX = st.x + dirX * (st.run * 0.5);
        const topY = st.y + dirY * (st.run * 0.5);
        const botX = st.x - dirX * (st.run * 0.5);
        const botY = st.y - dirY * (st.run * 0.5);
        return (
          (slabMatchesElevAndNear(cur, st.bottomY, botX, botY) &&
            slabMatchesElevAndNear(next, st.topY, topX, topY)) ||
          (slabMatchesElevAndNear(next, st.bottomY, botX, botY) &&
            slabMatchesElevAndNear(cur, st.topY, topX, topY))
        );
      });
      if (sameHeightTouch || stairLinked) {
        connected.add(next.id);
        queue.push(next);
      }
    }
  }

  // Also check detached 1F islands? Ground islands have elevationY === 0 so they're walkable on 1F level
  const beacons: NeedsStairsBeacon[] = [];
  for (const s of nonGround) {
    if (connected.has(s.id)) continue;
    const b = computePolygonBounds(s.contour);
    // Find best lower floor under or near south edge of slab
    let lowerElev = 0;
    const probeX = Math.round(b.centerX);
    const probeY = Math.round(b.bottom + 44);
    for (const cand of [...groundSlabs, ...nonGround]) {
      if (cand.id === s.id || cand.elevationY >= s.elevationY - 16) continue;
      if (isPointInRing(probeX, probeY, cand.contour) && cand.elevationY > lowerElev) {
        lowerElev = Math.round(cand.elevationY);
      }
    }
    const bottomY = Math.min(lowerElev, s.elevationY);
    const topY = Math.max(lowerElev, s.elevationY);
    beacons.push({
      slabId: s.id,
      label: s.label,
      x: probeX,
      y: s.kind === 'SUNKEN' ? Math.round(b.bottom - 24) : probeY,
      bottomY,
      topY,
      rotationY: 0,
    });
  }
  return beacons;
}
