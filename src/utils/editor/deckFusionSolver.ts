import type { RoomElevationZone, RoomWallPanel } from '../roomCustomizationTypes';
import type { AutoJoinedDeckEdges, DeckEdgeSide } from './cozyContextRules';
import {
  computePolygonBounds,
  ensureRingOrientation,
  rectToContour,
} from './polygonBoolean2d';
import { resolveWallPanelEndpoints } from './wallFixtureAttachment';

export interface EdgeIntervalGap {
  a: number;
  b: number;
}

export interface DeckBridgeStair {
  id: string;
  side: DeckEdgeSide;
  /** Canonical x (for front/back edge) or canonical y (for left/right edge). */
  centerAlong: number;
  width: number;
  fromElev: number;
  toElev: number;
  runLength: number;
  targetZoneId: string;
}

export interface DeckEdgeFusionResult {
  joinedEdges: AutoJoinedDeckEdges;
  fullSuppress: Record<DeckEdgeSide, boolean>;
  openEdgeIntervals: Record<DeckEdgeSide, EdgeIntervalGap[]>;
  bridgeStairs: DeckBridgeStair[];
  joinedNeighborIds: string[];
}

interface AxisEdgeSeg {
  side: DeckEdgeSide;
  coord: number;
  a: number;
  b: number;
}

const DECK_JOIN_GAP_TOL = 28;
const DECK_JOIN_HEIGHT_TOL = 8;
const DECK_JOIN_MIN_OVERLAP = 36;
const BRIDGE_MIN_DELTA_ELEV = 16;
const BRIDGE_MAX_DELTA_ELEV = 128;
const BRIDGE_MIN_OVERLAP = 68;
const FULL_EDGE_COVER_MARGIN = 16;

function overlapBounds(aMin: number, aMax: number, bMin: number, bMax: number): EdgeIntervalGap | null {
  const a = Math.max(aMin, bMin);
  const b = Math.min(aMax, bMax);
  return b > a ? { a, b } : null;
}

function isFullyCovered(
  edgeMin: number,
  edgeMax: number,
  gaps: readonly EdgeIntervalGap[]
): boolean {
  if (gaps.length === 0) return false;
  const sorted = [...gaps].sort((u, v) => u.a - v.a);
  let coveredEnd = edgeMin + FULL_EDGE_COVER_MARGIN;
  for (const g of sorted) {
    if (g.a > coveredEnd) return false;
    coveredEnd = Math.max(coveredEnd, g.b);
  }
  return coveredEnd >= edgeMax - FULL_EDGE_COVER_MARGIN;
}

function extractZoneEdges(zone: RoomElevationZone): {
  edges: AxisEdgeSeg[];
  bounds: { left: number; right: number; top: number; bottom: number };
} {
  if (zone.contour && zone.contour.length >= 4) {
    const cw = ensureRingOrientation(
      zone.contour.map(([x, y]) => [x, y]),
      true
    );
    const b = computePolygonBounds(cw);
    const edges: AxisEdgeSeg[] = [];
    for (let i = 0; i < cw.length; i++) {
      const [ax, ay] = cw[i];
      const [bx, by] = cw[(i + 1) % cw.length];
      const dx = bx - ax;
      const dy = by - ay;
      if (Math.abs(dy) <= 4 && Math.abs(dx) >= 12) {
        edges.push({
          side: dx > 0 ? 'back' : 'front',
          coord: (ay + by) * 0.5,
          a: Math.min(ax, bx),
          b: Math.max(ax, bx),
        });
      } else if (Math.abs(dx) <= 4 && Math.abs(dy) >= 12) {
        edges.push({
          side: dy > 0 ? 'right' : 'left',
          coord: (ax + bx) * 0.5,
          a: Math.min(ay, by),
          b: Math.max(ay, by),
        });
      }
    }
    return {
      edges,
      bounds: { left: b.left, right: b.right, top: b.top, bottom: b.bottom },
    };
  }

  const left = zone.x - zone.w * 0.5;
  const right = zone.x + zone.w * 0.5;
  const top = zone.y - zone.d * 0.5;
  const bottom = zone.y + zone.d * 0.5;
  return {
    edges: [
      { side: 'back', coord: top, a: left, b: right },
      { side: 'front', coord: bottom, a: left, b: right },
      { side: 'left', coord: left, a: top, b: bottom },
      { side: 'right', coord: right, a: top, b: bottom },
    ],
    bounds: { left, right, top, bottom },
  };
}

function oppositeSide(side: DeckEdgeSide): DeckEdgeSide {
  if (side === 'back') return 'front';
  if (side === 'front') return 'back';
  if (side === 'left') return 'right';
  return 'left';
}

/**
 * Computes contour-aware partial-span edge auto-fusion intervals AND stepped deck-to-deck
 * bridge stairs for a `RoomElevationZone` against all neighboring decks/slabs.
 */
export function computeDeckEdgeFusion(
  zone: RoomElevationZone,
  allZones: readonly RoomElevationZone[]
): DeckEdgeFusionResult {
  const openEdgeIntervals: Record<DeckEdgeSide, EdgeIntervalGap[]> = {
    front: [],
    back: [],
    left: [],
    right: [],
  };
  const bridgeStairs: DeckBridgeStair[] = [];
  const joinedNeighbors = new Set<string>();
  const joinedEdges: AutoJoinedDeckEdges = {
    suppressBack: false,
    suppressLeft: false,
    suppressRight: false,
    suppressSteps: false,
  };

  if (zone.elevation < 0) {
    return {
      joinedEdges,
      fullSuppress: { front: false, back: false, left: false, right: false },
      openEdgeIntervals,
      bridgeStairs,
      joinedNeighborIds: [],
    };
  }

  const aInfo = extractZoneEdges(zone);

  const tryHandleSide = (
    side: DeckEdgeSide,
    other: RoomElevationZone,
    ov: EdgeIntervalGap,
    isSameHeight: boolean,
    elevDiff: number
  ) => {
    const span = ov.b - ov.a;
    if (isSameHeight) {
      if (span < DECK_JOIN_MIN_OVERLAP) return;
      openEdgeIntervals[side].push(ov);
      joinedNeighbors.add(other.id);
      if (side === 'back') joinedEdges.suppressBack = true;
      if (side === 'front') joinedEdges.suppressSteps = true;
      if (side === 'left') joinedEdges.suppressLeft = true;
      if (side === 'right') joinedEdges.suppressRight = true;
      return;
    }

    const absDiff = Math.abs(elevDiff);
    if (
      span < BRIDGE_MIN_OVERLAP ||
      absDiff < BRIDGE_MIN_DELTA_ELEV ||
      absDiff > BRIDGE_MAX_DELTA_ELEV
    ) {
      return;
    }
    const bridgeW = Math.min(108, Math.max(60, Math.round(span * 0.55)));
    const center = Math.round((ov.a + ov.b) * 0.5);
    const gap: EdgeIntervalGap = { a: center - bridgeW * 0.5, b: center + bridgeW * 0.5 };
    openEdgeIntervals[side].push(gap);
    joinedNeighbors.add(other.id);

    if (elevDiff > 0) {
      const steps = Math.max(2, Math.min(6, Math.round(absDiff / 18)));
      bridgeStairs.push({
        id: `${zone.id}-bridge-${other.id}-${side}`,
        side,
        centerAlong: center,
        width: bridgeW,
        fromElev: other.elevation,
        toElev: zone.elevation,
        runLength: steps * 16,
        targetZoneId: other.id,
      });
    }
  };

  for (let i = 0; i < allZones.length; i++) {
    const other = allZones[i];
    if (other.id === zone.id || other.elevation < 0) continue;

    const elevDiff = zone.elevation - other.elevation;
    const isSameHeight = Math.abs(elevDiff) <= DECK_JOIN_HEIGHT_TOL;
    const bInfo = extractZoneEdges(other);

    for (const ae of aInfo.edges) {
      const opp = oppositeSide(ae.side);
      const maxOverlapDepth = isSameHeight
        ? ae.side === 'back' || ae.side === 'front'
          ? bInfo.bounds.bottom - bInfo.bounds.top
          : bInfo.bounds.right - bInfo.bounds.left
        : DECK_JOIN_GAP_TOL * 2;
      const isMinSide = ae.side === 'back' || ae.side === 'left';

      for (const be of bInfo.edges) {
        if (be.side !== opp) continue;
        const ov = overlapBounds(ae.a, ae.b, be.a, be.b);
        if (!ov) continue;
        const delta = isMinSide ? be.coord - ae.coord : ae.coord - be.coord;
        if (delta >= -DECK_JOIN_GAP_TOL && delta <= maxOverlapDepth) {
          tryHandleSide(ae.side, other, ov, isSameHeight, elevDiff);
        }
      }
    }
  }

  return {
    joinedEdges,
    fullSuppress: {
      back: isFullyCovered(aInfo.bounds.left, aInfo.bounds.right, openEdgeIntervals.back),
      front: isFullyCovered(aInfo.bounds.left, aInfo.bounds.right, openEdgeIntervals.front),
      left: isFullyCovered(aInfo.bounds.top, aInfo.bounds.bottom, openEdgeIntervals.left),
      right: isFullyCovered(aInfo.bounds.top, aInfo.bounds.bottom, openEdgeIntervals.right),
    },
    openEdgeIntervals,
    bridgeStairs,
    joinedNeighborIds: Array.from(joinedNeighbors),
  };
}

/**
 * Checks whether a deck/loft contour touches any custom `RoomWallPanel` along its back, left,
 * or right edges so interior-wall-mounted lofts suppress wall-side railings & add brackets.
 */
export function detectDeckCustomWallContacts(
  zone: RoomElevationZone,
  wallPanels?: readonly RoomWallPanel[] | null
): { back: boolean; left: boolean; right: boolean } {
  const out = { back: false, left: false, right: false };
  if (!wallPanels || wallPanels.length === 0) return out;

  const { edges } = extractZoneEdges(zone);
  const tol = 28;

  for (const panel of wallPanels) {
    if (panel.bottomY > zone.elevation + 24 || panel.bottomY + panel.height < zone.elevation + 16) {
      continue;
    }
    const { a, b, tx, ty } = resolveWallPanelEndpoints(panel);
    const minX = Math.min(a.x, b.x);
    const maxX = Math.max(a.x, b.x);
    const minY = Math.min(a.y, b.y);
    const maxY = Math.max(a.y, b.y);
    const halfT = panel.thickness * 0.5;

    for (const e of edges) {
      const span = Math.max(24, e.b - e.a);
      if (e.side === 'back' && Math.abs(ty) < 0.25 && Math.abs(panel.y + halfT - e.coord) <= tol) {
        if (Math.min(e.b, maxX) - Math.max(e.a, minX) >= span * 0.55) {
          out.back = true;
        }
      }
      if ((e.side === 'left' || e.side === 'right') && Math.abs(tx) < 0.25) {
        const yCover = Math.min(e.b, maxY) - Math.max(e.a, minY);
        if (yCover >= span * 0.55) {
          if (Math.abs(panel.x + halfT - e.coord) <= tol || Math.abs(panel.x - halfT - e.coord) <= tol) {
            out[e.side] = true;
          }
        }
      }
    }
  }
  return out;
}
