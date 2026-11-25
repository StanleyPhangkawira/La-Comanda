import type { RoomElevationZone, RoomWallPanel } from '../roomCustomizationTypes';
import type { AutoJoinedDeckEdges, DeckEdgeSide } from './cozyContextRules';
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

/**
 * Computes partial-span edge auto-fusion intervals AND stepped deck-to-deck bridge stairs
 * for a `RoomElevationZone` against all neighboring decks:
 * - Same-height touching decks (`|Δelev| <= 8`) open only their exact shared overlap span
 *   so overhangs keep railings/colliders while shared seams fuse wide open.
 * - Stepped touching decks (`16 <= Δelev <= 128`) automatically synthesize a compact
 *   connecting stair flight on the higher deck and carve open railing mouths on both decks.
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

  const aLeft = zone.x - zone.w * 0.5;
  const aRight = zone.x + zone.w * 0.5;
  const aTop = zone.y - zone.d * 0.5;
  const aBot = zone.y + zone.d * 0.5;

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

    // Higher deck owns the connecting bridge stair flight descending onto the lower deck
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
    const bLeft = other.x - other.w * 0.5;
    const bRight = other.x + other.w * 0.5;
    const bTop = other.y - other.d * 0.5;
    const bBot = other.y + other.d * 0.5;

    const xOv = overlapBounds(aLeft, aRight, bLeft, bRight);
    const yOv = overlapBounds(aTop, aBot, bTop, bBot);

    if (xOv) {
      if (bBot >= aTop - DECK_JOIN_GAP_TOL && bTop < aTop && (isSameHeight || bBot <= aTop + DECK_JOIN_GAP_TOL * 2)) {
        tryHandleSide('back', other, xOv, isSameHeight, elevDiff);
      }
      if (bTop <= aBot + DECK_JOIN_GAP_TOL && bBot > aBot && (isSameHeight || bTop >= aBot - DECK_JOIN_GAP_TOL * 2)) {
        tryHandleSide('front', other, xOv, isSameHeight, elevDiff);
      }
    }
    if (yOv) {
      if (bRight >= aLeft - DECK_JOIN_GAP_TOL && bLeft < aLeft && (isSameHeight || bRight <= aLeft + DECK_JOIN_GAP_TOL * 2)) {
        tryHandleSide('left', other, yOv, isSameHeight, elevDiff);
      }
      if (bLeft <= aRight + DECK_JOIN_GAP_TOL && bRight > aRight && (isSameHeight || bLeft >= aRight - DECK_JOIN_GAP_TOL * 2)) {
        tryHandleSide('right', other, yOv, isSameHeight, elevDiff);
      }
    }
  }

  return {
    joinedEdges,
    fullSuppress: {
      back: isFullyCovered(aLeft, aRight, openEdgeIntervals.back),
      front: isFullyCovered(aLeft, aRight, openEdgeIntervals.front),
      left: isFullyCovered(aTop, aBot, openEdgeIntervals.left),
      right: isFullyCovered(aTop, aBot, openEdgeIntervals.right),
    },
    openEdgeIntervals,
    bridgeStairs,
    joinedNeighborIds: Array.from(joinedNeighbors),
  };
}

/**
 * Checks whether a deck/loft touches any custom `RoomWallPanel` along its back, left, or right edge
 * so interior-wall-mounted lofts auto-suppress wall-side railings and spawn cantilever brackets.
 */
export function detectDeckCustomWallContacts(
  zone: RoomElevationZone,
  wallPanels?: readonly RoomWallPanel[] | null
): { back: boolean; left: boolean; right: boolean } {
  const out = { back: false, left: false, right: false };
  if (!wallPanels || wallPanels.length === 0) return out;

  const aLeft = zone.x - zone.w * 0.5;
  const aRight = zone.x + zone.w * 0.5;
  const aTop = zone.y - zone.d * 0.5;
  const aBot = zone.y + zone.d * 0.5;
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

    // Horizontal wall touching back edge
    if (Math.abs(ty) < 0.25 && Math.abs(panel.y + halfT - aTop) <= tol) {
      if (Math.min(aRight, maxX) - Math.max(aLeft, minX) >= zone.w * 0.55) {
        out.back = true;
      }
    }
    // Vertical wall touching left or right edge
    if (Math.abs(tx) < 0.25) {
      const yCover = Math.min(aBot, maxY) - Math.max(aTop, minY);
      if (yCover >= zone.d * 0.55) {
        if (Math.abs(panel.x + halfT - aLeft) <= tol || Math.abs(panel.x - halfT - aLeft) <= tol) {
          out.left = true;
        }
        if (Math.abs(panel.x - halfT - aRight) <= tol || Math.abs(panel.x + halfT - aRight) <= tol) {
          out.right = true;
        }
      }
    }
  }
  return out;
}
