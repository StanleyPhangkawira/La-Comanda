import type { ObstacleRect } from '../../engine/floorPathfinding';
import type { StairPortal } from '../../engine/topology/topologyTypesAndMeta';
import { splitEdgeInterval } from '../../engine/topology/floorZoneGraphBuilder';
import type {
  RoomElevationZone,
  RoomWallOpening,
  RoomWallPanel,
  WallOpeningKind,
} from '../roomCustomizationTypes';
import { resolveWallPanelEndpoints } from './wallFixtureAttachment';

const DEFAULT_SHELL_WALL_IDS = new Set(['wall_back', 'wall_left', 'wall_right']);
const WALL_CLEARANCE_PAD = 10;
const MIN_OPENING_WIDTH = 56;
const MIN_OPENING_EDGE_MARGIN = 16;

export const OPENING_SIZE_LIMITS: Record<
  WallOpeningKind,
  { minW: number; maxW: number; minH: number; maxH: number }
> = {
  WINDOW: { minW: 56, maxW: 260, minH: 56, maxH: 240 },
  ARCHWAY: { minW: 64, maxW: 280, minH: 104, maxH: 260 },
  DOOR: { minW: 64, maxW: 160, minH: 112, maxH: 220 },
  PASS_WINDOW: { minW: 72, maxW: 260, minH: 56, maxH: 140 },
};

export interface AdaptiveOpeningDesign {
  tier:
    | 'CASEMENT'
    | 'BISTRO_SHUTTER'
    | 'STOREFRONT_MULTI'
    | 'COZY_ARCH'
    | 'PILASTER_ARCH'
    | 'COLONNADE_MULTI'
    | 'STANDARD';
  bayCount: number;
  hasShutters: boolean;
  hasFlowerBox: boolean;
  hasJulietteBalcony: boolean;
  hasTransomBar: boolean;
  hasPilasters: boolean;
}

/**
 * Computes how a carved window or archway transforms its architectural design by size:
 * small openings stay compact; wide openings split into crisp repeating bays/colonnades
 * instead of stretching; tall windows gain French Juliette balcony rails.
 */
export function resolveAdaptiveOpeningDesign(op: Pick<RoomWallOpening, 'kind' | 'width' | 'height'>): AdaptiveOpeningDesign {
  if (op.kind === 'WINDOW') {
    const w = op.width;
    const h = op.height;
    const tier =
      w < 84 ? 'CASEMENT' : w <= 156 ? 'BISTRO_SHUTTER' : 'STOREFRONT_MULTI';
    const bayCount = w <= 156 ? 1 : w <= 212 ? 2 : 3;
    const hasJulietteBalcony = h >= 196;
    return {
      tier,
      bayCount,
      hasShutters: tier === 'BISTRO_SHUTTER',
      hasFlowerBox: w >= 84 && !hasJulietteBalcony,
      hasJulietteBalcony,
      hasTransomBar: h >= 132,
      hasPilasters: false,
    };
  }
  if (op.kind === 'ARCHWAY') {
    const w = op.width;
    const tier =
      w < 96 ? 'COZY_ARCH' : w <= 168 ? 'PILASTER_ARCH' : 'COLONNADE_MULTI';
    const bayCount = w <= 168 ? 1 : w <= 228 ? 2 : 3;
    return {
      tier,
      bayCount,
      hasShutters: false,
      hasFlowerBox: false,
      hasJulietteBalcony: false,
      hasTransomBar: false,
      hasPilasters: w >= 96,
    };
  }
  return {
    tier: 'STANDARD',
    bayCount: 1,
    hasShutters: false,
    hasFlowerBox: false,
    hasJulietteBalcony: false,
    hasTransomBar: false,
    hasPilasters: false,
  };
}

function isWalkableOpening(op: RoomWallOpening): boolean {
  return (
    (op.kind === 'ARCHWAY' || op.kind === 'DOOR') &&
    op.sillY <= 16 &&
    op.height >= 110 &&
    op.width >= 48
  );
}

/**
 * Combines explicit user openings and auto-synthesized openings (e.g. stair-landing archways),
 * clamps each opening inside panel bounds, and resolves horizontal overlaps cleanly.
 */
export function resolveWallOpeningsForPanel(
  panel: RoomWallPanel,
  autoOpenings?: readonly RoomWallOpening[]
): RoomWallOpening[] {
  const combined = [...(panel.openings ?? []), ...(autoOpenings ?? [])];
  if (combined.length === 0 || panel.length < MIN_OPENING_WIDTH + MIN_OPENING_EDGE_MARGIN * 2) {
    return [];
  }

  const halfLen = panel.length * 0.5;
  const maxWidth = Math.max(MIN_OPENING_WIDTH, panel.length - MIN_OPENING_EDGE_MARGIN * 2);
  const clamped: RoomWallOpening[] = [];

  for (const raw of combined) {
    const lim = OPENING_SIZE_LIMITS[raw.kind] ?? OPENING_SIZE_LIMITS.WINDOW;
    const cappedMaxW = Math.min(maxWidth, lim.maxW);
    const width = Math.max(lim.minW, Math.min(cappedMaxW, Math.round(raw.width)));
    const maxOffset = Math.max(0, halfLen - MIN_OPENING_EDGE_MARGIN - width * 0.5);
    const offsetAlong = Math.max(-maxOffset, Math.min(maxOffset, Math.round(raw.offsetAlong)));
    const sillY = Math.max(0, Math.min(Math.max(0, panel.height - 64), Math.round(raw.sillY)));
    const maxH = Math.max(lim.minH, Math.min(panel.height - sillY - 12, lim.maxH));
    const height = Math.max(lim.minH, Math.min(maxH, Math.round(raw.height)));
    clamped.push({
      ...raw,
      offsetAlong,
      width,
      sillY,
      height,
    });
  }

  // Sort left-to-right along wall tangent and drop any auto-opening overlapping a user opening
  clamped.sort((a, b) => a.offsetAlong - b.offsetAlong);
  const out: RoomWallOpening[] = [];
  for (const op of clamped) {
    const a0 = op.offsetAlong - op.width * 0.5;
    const a1 = op.offsetAlong + op.width * 0.5;
    const prevIdx = out.findIndex((other) => {
      const b0 = other.offsetAlong - other.width * 0.5;
      const b1 = other.offsetAlong + other.width * 0.5;
      return Math.min(a1, b1) - Math.max(a0, b0) > -10;
    });
    if (prevIdx === -1) {
      out.push(op);
    } else if (out[prevIdx].autoGenerated && !op.autoGenerated) {
      out[prevIdx] = op;
    }
  }
  return out;
}

/**
 * Tiny Glade-inspired auto-archway solver:
 * Whenever a deck stair landing ray intersects an interior wall (`!autoContour`, not a default
 * room perimeter shell wall), automatically carves a walkable `ARCHWAY` opening at the crossing
 * so stairs never dead-end against interior dividers.
 */
export function solveAutoWallArchways(
  wallPanels: readonly RoomWallPanel[] | undefined,
  elevationZones: readonly RoomElevationZone[],
  stairPortals: readonly StairPortal[]
): Record<string, RoomWallOpening[]> {
  const result: Record<string, RoomWallOpening[]> = {};
  if (!wallPanels || wallPanels.length === 0 || stairPortals.length === 0) return result;

  for (const panel of wallPanels) {
    if (
      panel.autoContour ||
      DEFAULT_SHELL_WALL_IDS.has(panel.id) ||
      panel.bottomY > 36 ||
      panel.height < 140 ||
      panel.length < 132
    ) {
      continue;
    }
    const { tx, ty, nx, ny } = resolveWallPanelEndpoints(panel);
    const halfLen = panel.length * 0.5;
    const autoList: RoomWallOpening[] = [];

    for (const sp of stairPortals) {
      const lead = sp.runLength + 34;
      const samplePts: Array<{ x: number; y: number }> = [
        { x: sp.x, y: sp.y },
        sp.side === 'front'
          ? { x: sp.x, y: sp.y + lead }
          : sp.side === 'back'
          ? { x: sp.x, y: sp.y - lead }
          : sp.side === 'left'
          ? { x: sp.x - lead, y: sp.y }
          : { x: sp.x + lead, y: sp.y },
      ];
      // Midpoint along the stair run as well
      samplePts.push({
        x: (samplePts[0].x + samplePts[1].x) * 0.5,
        y: (samplePts[0].y + samplePts[1].y) * 0.5,
      });

      let bestAlong: number | null = null;
      let bestPerp = 64;
      for (const pt of samplePts) {
        const dx = pt.x - panel.x;
        const dy = pt.y - panel.y;
        const perp = Math.abs(dx * nx + dy * ny);
        const along = dx * tx + dy * ty;
        if (perp <= bestPerp && Math.abs(along) <= halfLen - 40) {
          bestPerp = perp;
          bestAlong = along;
        }
      }
      if (bestAlong === null) continue;

      const archW = Math.max(88, Math.min(136, Math.round(sp.width + 12)));
      const archH = Math.max(124, Math.min(panel.height - 28, 180));
      autoList.push({
        id: `auto_arch_${panel.id}_${sp.id}`,
        kind: 'ARCHWAY',
        offsetAlong: Math.round(bestAlong),
        width: archW,
        sillY: 0,
        height: archH,
        autoGenerated: true,
      });
    }

    // Also auto-carve an archway if an interior wall crosses directly over a raised deck edge
    for (const z of elevationZones) {
      if (z.elevation < 0 || z.elevation > 48) continue;
      const dx = z.x - panel.x;
      const dy = z.y - panel.y;
      const perp = Math.abs(dx * nx + dy * ny);
      const along = dx * tx + dy * ty;
      if (perp <= Math.min(z.w, z.d) * 0.25 && Math.abs(along) <= halfLen - 48) {
        if (!autoList.some((a) => Math.abs(a.offsetAlong - along) < 88)) {
          autoList.push({
            id: `auto_arch_${panel.id}_zone_${z.id}`,
            kind: 'ARCHWAY',
            offsetAlong: Math.round(along),
            width: 104,
            sillY: 0,
            height: Math.max(124, Math.min(panel.height - 28, 180)),
            autoGenerated: true,
          });
        }
      }
    }

    if (autoList.length > 0) {
      result[panel.id] = autoList;
    }
  }

  return result;
}

/**
 * Generates accurate pier-split pathfinding `ObstacleRect[]` for any `RoomWallPanel`:
 * - Splits the wall around walkable `ARCHWAY` / `DOOR` openings so actors walk cleanly through them
 * - Subdivides angled/diagonal piers into tight `~48u` AABB segments to eliminate phantom bounding boxes
 */
export function buildWallPanelPierObstacles(
  panel: RoomWallPanel,
  resolvedOpenings: readonly RoomWallOpening[]
): ObstacleRect[] {
  if (panel.length <= 0 || panel.height <= 0) return [];
  const halfLen = panel.length * 0.5;
  const halfThick = Math.max(4, panel.thickness) * 0.5;
  const { tx, ty } = resolveWallPanelEndpoints(panel);

  const walkableGaps = resolvedOpenings
    .filter(isWalkableOpening)
    .map((op) => ({
      a: op.offsetAlong - op.width * 0.5 + 4,
      b: op.offsetAlong + op.width * 0.5 - 4,
    }));

  const pierIntervals = splitEdgeInterval(-halfLen, halfLen, walkableGaps);
  if (pierIntervals.length === 0) return [];

  const absCos = Math.abs(tx);
  const absSin = Math.abs(ty);
  const isAxisAligned = absCos >= 0.985 || absSin >= 0.985;
  const out: ObstacleRect[] = [];

  for (const [s0, s1] of pierIntervals) {
    const pierLen = s1 - s0;
    if (pierLen < 8) continue;

    if (isAxisAligned) {
      const mid = (s0 + s1) * 0.5;
      const cx = panel.x + tx * mid;
      const cy = panel.y + ty * mid;
      const halfW = pierLen * 0.5 * absCos + halfThick * absSin + WALL_CLEARANCE_PAD;
      const halfH = pierLen * 0.5 * absSin + halfThick * absCos + WALL_CLEARANCE_PAD;
      out.push({
        left: cx - halfW,
        right: cx + halfW,
        top: cy - halfH,
        bottom: cy + halfH,
      });
      continue;
    }

    // Subdivide angled piers into tight ~48u bounding cells
    const count = Math.max(1, Math.ceil(pierLen / 48));
    const step = pierLen / count;
    const cellHalfSpan = step * 0.5;
    const cellHalfW = cellHalfSpan * absCos + halfThick * absSin + WALL_CLEARANCE_PAD;
    const cellHalfH = cellHalfSpan * absSin + halfThick * absCos + WALL_CLEARANCE_PAD;
    for (let k = 0; k < count; k++) {
      const mid = s0 + (k + 0.5) * step;
      const cx = panel.x + tx * mid;
      const cy = panel.y + ty * mid;
      out.push({
        left: cx - cellHalfW,
        right: cx + cellHalfW,
        top: cy - cellHalfH,
        bottom: cy + cellHalfH,
      });
    }
  }

  return out;
}

/** Projects a 3D wall raycast point into a clean new `RoomWallOpening` on `panel`. */
export function createWallOpeningFromHit(params: {
  panel: RoomWallPanel;
  canonX: number;
  canonY: number;
  elevationY: number;
  kind: WallOpeningKind;
  snapStep?: number;
}): RoomWallOpening {
  const { panel, canonX, canonY, elevationY, kind, snapStep = 16 } = params;
  const { tx, ty } = resolveWallPanelEndpoints(panel);
  const rawAlong = (canonX - panel.x) * tx + (canonY - panel.y) * ty;
  const snappedAlong = snapStep > 1 ? Math.round(rawAlong / snapStep) * snapStep : Math.round(rawAlong);
  const defaultW =
    kind === 'PASS_WINDOW' ? 132 : kind === 'WINDOW' ? 108 : kind === 'ARCHWAY' ? 104 : 92;
  const maxW = Math.max(MIN_OPENING_WIDTH, panel.length - MIN_OPENING_EDGE_MARGIN * 2);
  const width = Math.min(defaultW, maxW);
  const maxOffset = Math.max(0, panel.length * 0.5 - MIN_OPENING_EDGE_MARGIN - width * 0.5);
  const offsetAlong = Math.max(-maxOffset, Math.min(maxOffset, snappedAlong));

  const localY = Math.max(0, elevationY - panel.bottomY);
  let sillY = 0;
  let height = Math.min(panel.height - 24, 180);
  if (kind === 'WINDOW') {
    height = Math.min(panel.height - 84, 128);
    const rawSill = Math.round((localY - height * 0.5) / 16) * 16;
    sillY = Math.max(64, Math.min(Math.max(64, panel.height - height - 24), rawSill));
  } else if (kind === 'PASS_WINDOW') {
    height = Math.min(panel.height - 84, 92);
    sillY = Math.max(64, Math.min(Math.max(64, panel.height - height - 24), 84));
  }

  return {
    id: `open_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    kind,
    offsetAlong: Math.round(offsetAlong),
    width: Math.round(width),
    sillY: Math.round(sillY),
    height: Math.max(48, Math.round(height)),
  };
}

export type WallOpeningHandle = 'left' | 'right' | 'top' | 'bottom' | 'move';

const MIN_OPENING_HEIGHT = 48;
const MIN_WINDOW_SILL_Y = 24;

/**
 * Full 4-edge resize + drag-to-move solver for a carved wall opening (`WINDOW`, `ARCHWAY`, `DOOR`, `PASS_WINDOW`).
 */
export function transformWallOpeningByHandle(
  panel: RoomWallPanel,
  openingId: string,
  handle: WallOpeningHandle,
  targetAlong: number,
  targetLocalY: number,
  snapStep = 16,
  moveOffset?: { dAlong: number; dLocalY: number }
): RoomWallOpening[] {
  const existing = panel.openings ?? [];
  const halfLen = panel.length * 0.5 - MIN_OPENING_EDGE_MARGIN;
  const maxTopY = Math.max(MIN_OPENING_HEIGHT + 16, panel.height - 12);
  const snap = (v: number) => (snapStep > 1 ? Math.round(v / snapStep) * snapStep : Math.round(v));

  return existing.map((op) => {
    if (op.id !== openingId) return op;
    const lim = OPENING_SIZE_LIMITS[op.kind] ?? OPENING_SIZE_LIMITS.WINDOW;
    const isFloorAnchored = op.kind === 'ARCHWAY' || op.kind === 'DOOR';
    let a = op.offsetAlong - op.width * 0.5;
    let b = op.offsetAlong + op.width * 0.5;
    let sillY = op.sillY;
    let topY = op.sillY + op.height;

    if (handle === 'left') {
      const minA = Math.max(-halfLen, b - lim.maxW);
      a = Math.max(minA, Math.min(b - lim.minW, snap(targetAlong)));
    } else if (handle === 'right') {
      const maxB = Math.min(halfLen, a + lim.maxW);
      b = Math.min(maxB, Math.max(a + lim.minW, snap(targetAlong)));
    } else if (handle === 'top') {
      const cappedTop = Math.min(maxTopY, sillY + lim.maxH);
      topY = Math.max(sillY + lim.minH, Math.min(cappedTop, snap(targetLocalY)));
    } else if (handle === 'bottom') {
      if (!isFloorAnchored) {
        const minSill = Math.max(MIN_WINDOW_SILL_Y, topY - lim.maxH);
        sillY = Math.max(
          minSill,
          Math.min(topY - lim.minH, snap(targetLocalY))
        );
      }
    } else if (handle === 'move') {
      const nextCenter = snap(targetAlong - (moveOffset?.dAlong ?? 0));
      const maxCenter = Math.max(0, halfLen - op.width * 0.5);
      const clampedCenter = Math.max(-maxCenter, Math.min(maxCenter, nextCenter));
      a = clampedCenter - op.width * 0.5;
      b = clampedCenter + op.width * 0.5;
      if (!isFloorAnchored) {
        const nextMidY = snap(targetLocalY - (moveOffset?.dLocalY ?? 0));
        const rawSill = Math.round(nextMidY - op.height * 0.5);
        sillY = Math.max(
          MIN_WINDOW_SILL_Y,
          Math.min(Math.max(MIN_WINDOW_SILL_Y, maxTopY - op.height), rawSill)
        );
        topY = sillY + op.height;
      }
    }

    return {
      ...op,
      offsetAlong: Math.round((a + b) * 0.5),
      width: Math.max(lim.minW, Math.min(lim.maxW, Math.round(b - a))),
      sillY: Math.round(isFloorAnchored ? 0 : sillY),
      height: Math.max(lim.minH, Math.min(lim.maxH, Math.round(topY - (isFloorAnchored ? 0 : sillY)))),
    };
  });
}

/** Resizes a wall opening by dragging its left or right jamb handle along the wall tangent. */
export function resizeWallOpeningByEdge(
  panel: RoomWallPanel,
  openingId: string,
  side: 'left' | 'right',
  targetAlong: number,
  snapStep = 16
): RoomWallOpening[] {
  return transformWallOpeningByHandle(panel, openingId, side, targetAlong, 0, snapStep);
}
