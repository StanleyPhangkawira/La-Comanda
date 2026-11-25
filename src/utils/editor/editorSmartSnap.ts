import type { RoomElevationZone, RoomWallPanel } from '../roomCustomizationTypes';
import {
  DECK_ELEVATION_MAX,
  DECK_ELEVATION_MIN,
} from '../roomCustomizationTypes';
import { resolveWallPanelEndpoints } from './wallFixtureAttachment';

export interface SmartSnapBounds {
  leftX: number;
  rightX: number;
  topY: number;
  botY: number;
}

/** Magnetic architectural elevation detents (Sunken Bay -> Flush -> Terrace -> Loft -> Floors 2 & 3 -> Sky). */
export const DECK_ELEVATION_TIERS = [
  -24, 0, 28, 64, 128, 224, 384, 576, 768, 1024, 1280, 1536,
] as const;

export function getDeckElevationTierLabel(elev: number): string {
  if (elev <= -8) return `Bay ${elev}`;
  if (elev === 0) return 'Ground 0';
  if (elev <= 48) return `Stage +${elev}`;
  if (elev <= 112) return `Terrace +${elev}`;
  if (elev <= 200) return `Loft +${elev}`;
  if (elev <= 460) return `2nd Fl +${elev}`;
  if (elev <= 900) return `3rd Fl +${elev}`;
  return `Sky +${elev}`;
}

/**
 * Snaps a dragged deck height to magnetic architectural story tiers within `10u`,
 * falling back to grid snapping (or raw integers when `freeform` / Shift is held).
 */
export function snapDeckElevationTier(
  rawElev: number,
  freeform = false,
  snapStep = 16
): { elevation: number; snappedTier: number | null } {
  const clamped = Math.max(DECK_ELEVATION_MIN, Math.min(DECK_ELEVATION_MAX, rawElev));
  if (freeform) {
    return { elevation: Math.round(clamped), snappedTier: null };
  }
  const DETENT_TOL = 10;
  for (let i = 0; i < DECK_ELEVATION_TIERS.length; i++) {
    const tier = DECK_ELEVATION_TIERS[i];
    if (Math.abs(clamped - tier) <= DETENT_TOL) {
      return { elevation: tier, snappedTier: tier };
    }
  }
  const stepped =
    snapStep > 1 ? Math.round(clamped / snapStep) * snapStep : Math.round(clamped);
  return {
    elevation: Math.max(DECK_ELEVATION_MIN, Math.min(DECK_ELEVATION_MAX, stepped)),
    snappedTier: null,
  };
}

/**
 * Snaps a dragged deck edge coordinate flush to adjacent deck edges or room bounds within `18u`.
 */
export function snapDeckEdgeToNeighbors(params: {
  zoneId: string;
  axis: 'x' | 'y';
  rawCoord: number;
  zones: readonly RoomElevationZone[];
  roomBounds?: SmartSnapBounds | null;
  freeform?: boolean;
  snapStep?: number;
}): { coord: number; snapped: boolean } {
  const {
    zoneId,
    axis,
    rawCoord,
    zones,
    roomBounds,
    freeform = false,
    snapStep = 16,
  } = params;
  if (freeform) {
    return { coord: Math.round(rawCoord), snapped: false };
  }

  const SNAP_TOL = 18;
  let bestCoord: number | null = null;
  let bestDist = SNAP_TOL + 1;
  const tryCandidate = (c: number) => {
    const d = Math.abs(rawCoord - c);
    if (d < bestDist) {
      bestDist = d;
      bestCoord = c;
    }
  };

  if (roomBounds) {
    if (axis === 'x') {
      tryCandidate(roomBounds.leftX);
      tryCandidate(roomBounds.rightX);
    } else {
      tryCandidate(roomBounds.topY);
      tryCandidate(roomBounds.botY);
    }
  }

  for (let i = 0; i < zones.length; i++) {
    const other = zones[i];
    if (other.id === zoneId) continue;
    if (axis === 'x') {
      tryCandidate(other.x - other.w * 0.5);
      tryCandidate(other.x + other.w * 0.5);
    } else {
      tryCandidate(other.y - other.d * 0.5);
      tryCandidate(other.y + other.d * 0.5);
    }
  }

  if (bestCoord !== null) {
    return { coord: Math.round(bestCoord), snapped: true };
  }
  const fallback =
    snapStep > 1 ? Math.round(rawCoord / snapStep) * snapStep : Math.round(rawCoord);
  return { coord: fallback, snapped: false };
}

export interface WallEndpointSnapResult {
  x: number;
  y: number;
  snappedKind: 'CORNER' | 'T_JOINT' | 'GRID' | null;
  partnerWallId?: string;
}

/**
 * Magnetically snaps a moving wall endpoint to neighboring wall endpoints (L-corners),
 * wall centerlines (T-junctions), or canonical room corners before falling back to grid snap.
 */
export function snapWallEndpointToNeighbors(params: {
  ignoreWallId?: string | null;
  rawX: number;
  rawY: number;
  wallPanels: readonly RoomWallPanel[];
  roomBounds?: SmartSnapBounds | null;
  freeform?: boolean;
  snapStep?: number;
}): WallEndpointSnapResult {
  const {
    ignoreWallId = null,
    rawX,
    rawY,
    wallPanels,
    roomBounds,
    freeform = false,
    snapStep = 16,
  } = params;
  if (freeform) {
    return { x: Math.round(rawX), y: Math.round(rawY), snappedKind: null };
  }

  const ENDPOINT_TOL = 22;
  const FACE_TOL = 18;
  let bestCorner: { x: number; y: number; dist: number; wallId?: string } | null = null;
  let bestTJoint: { x: number; y: number; dist: number; wallId: string } | null = null;

  for (let i = 0; i < wallPanels.length; i++) {
    const w = wallPanels[i];
    if (w.id === ignoreWallId) continue;
    const { a, b, tx, ty } = resolveWallPanelEndpoints(w);

    for (const ep of [a, b]) {
      const dist = Math.hypot(rawX - ep.x, rawY - ep.y);
      if (dist <= ENDPOINT_TOL && (!bestCorner || dist < bestCorner.dist)) {
        bestCorner = { x: Math.round(ep.x), y: Math.round(ep.y), dist, wallId: w.id };
      }
    }

    // Project onto segment [a, b] for T-junction snap
    const proj = (rawX - a.x) * tx + (rawY - a.y) * ty;
    if (proj >= 12 && proj <= w.length - 12) {
      const px = a.x + tx * proj;
      const py = a.y + ty * proj;
      const dist = Math.hypot(rawX - px, rawY - py);
      if (dist <= FACE_TOL && (!bestTJoint || dist < bestTJoint.dist)) {
        bestTJoint = { x: Math.round(px), y: Math.round(py), dist, wallId: w.id };
      }
    }
  }

  if (roomBounds && !bestCorner) {
    const corners: Array<[number, number]> = [
      [roomBounds.leftX, roomBounds.topY],
      [roomBounds.rightX, roomBounds.topY],
      [roomBounds.leftX, roomBounds.botY],
      [roomBounds.rightX, roomBounds.botY],
    ];
    for (const [cx, cy] of corners) {
      const dist = Math.hypot(rawX - cx, rawY - cy);
      if (dist <= ENDPOINT_TOL && (!bestCorner || dist < bestCorner.dist)) {
        bestCorner = { x: Math.round(cx), y: Math.round(cy), dist };
      }
    }
  }

  if (bestCorner) {
    return {
      x: bestCorner.x,
      y: bestCorner.y,
      snappedKind: 'CORNER',
      partnerWallId: bestCorner.wallId,
    };
  }
  if (bestTJoint) {
    return {
      x: bestTJoint.x,
      y: bestTJoint.y,
      snappedKind: 'T_JOINT',
      partnerWallId: bestTJoint.wallId,
    };
  }

  const snap = (v: number) =>
    snapStep > 1 ? Math.round(v / snapStep) * snapStep : Math.round(v);
  return {
    x: snap(rawX),
    y: snap(rawY),
    snappedKind: snapStep > 1 ? 'GRID' : null,
  };
}

/**
 * Evaluates both centerline alignment AND equal-spacing rhythm (`A—B—[C]`)
 * against peer table/prop coordinates within `threshold` units.
 */
export function snapPointToPeerRhythm(params: {
  rawX: number;
  rawY: number;
  peers: ReadonlyArray<{ x: number; y: number }>;
  threshold?: number;
}): { snapX: number | null; snapY: number | null; rhythmSnapped: boolean } {
  const { rawX, rawY, peers, threshold = 14 } = params;
  let snapX: number | null = null;
  let snapY: number | null = null;
  let bestDx = threshold + 1;
  let bestDy = threshold + 1;
  let rhythmSnapped = false;

  for (let i = 0; i < peers.length; i++) {
    const pt = peers[i];
    const dx = Math.abs(rawX - pt.x);
    const dy = Math.abs(rawY - pt.y);
    if (dx < bestDx) {
      bestDx = dx;
      snapX = pt.x;
    }
    if (dy < bestDy) {
      bestDy = dy;
      snapY = pt.y;
    }
  }

  // Equal-spacing rhythm along rows (aligned Y) or columns (aligned X)
  if (snapX === null && snapY !== null) {
    const rowXs = peers
      .filter((p) => Math.abs(p.y - snapY!) <= 18)
      .map((p) => p.x)
      .sort((a, b) => a - b);
    for (let i = 0; i < rowXs.length - 1; i++) {
      const gap = rowXs[i + 1] - rowXs[i];
      if (gap < 70 || gap > 520) continue;
      const rightCandidate = rowXs[i + 1] + gap;
      const leftCandidate = rowXs[i] - gap;
      if (Math.abs(rawX - rightCandidate) <= threshold) {
        snapX = Math.round(rightCandidate);
        rhythmSnapped = true;
        break;
      }
      if (Math.abs(rawX - leftCandidate) <= threshold) {
        snapX = Math.round(leftCandidate);
        rhythmSnapped = true;
        break;
      }
    }
  }

  if (snapY === null && snapX !== null) {
    const colYs = peers
      .filter((p) => Math.abs(p.x - snapX!) <= 18)
      .map((p) => p.y)
      .sort((a, b) => a - b);
    for (let i = 0; i < colYs.length - 1; i++) {
      const gap = colYs[i + 1] - colYs[i];
      if (gap < 70 || gap > 420) continue;
      const botCandidate = colYs[i + 1] + gap;
      const topCandidate = colYs[i] - gap;
      if (Math.abs(rawY - botCandidate) <= threshold) {
        snapY = Math.round(botCandidate);
        rhythmSnapped = true;
        break;
      }
      if (Math.abs(rawY - topCandidate) <= threshold) {
        snapY = Math.round(topCandidate);
        rhythmSnapped = true;
        break;
      }
    }
  }

  return { snapX, snapY, rhythmSnapped };
}
