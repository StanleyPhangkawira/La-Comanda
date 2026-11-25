import type {
  FenceStyleId,
  RoomFenceRun,
  RoomWallPanel,
} from '../roomCustomizationTypes';
import type { ObstacleRect } from '../../engine/floorPathfinding';
import { resolveWallPanelEndpoints } from './wallFixtureAttachment';

export interface FenceStyleSpec {
  id: FenceStyleId;
  label: string;
  shortLabel: string;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  height: number;
  bayWidth: number;
}

export const FENCE_STYLE_CATALOG: readonly FenceStyleSpec[] = [
  {
    id: 'fence_wrought_iron',
    label: 'Parisian Wrought Iron',
    shortLabel: 'Wrought Iron',
    primaryHex: '#25212B',
    secondaryHex: '#3E3847',
    accentHex: '#F7BA55',
    height: 54,
    bayWidth: 76,
  },
  {
    id: 'fence_timber_picket',
    label: 'Warm Timber Picket',
    shortLabel: 'Timber Picket',
    primaryHex: '#C98A54',
    secondaryHex: '#8E562C',
    accentHex: '#F5E8D0',
    height: 48,
    bayWidth: 72,
  },
  {
    id: 'fence_boxwood_hedge',
    label: 'Boxwood Courtyard Hedge',
    shortLabel: 'Boxwood',
    primaryHex: '#2E7D32',
    secondaryHex: '#4CA950',
    accentHex: '#F43F5E',
    height: 50,
    bayWidth: 70,
  },
  {
    id: 'fence_vip_velvet',
    label: 'VIP Velvet Rope',
    shortLabel: 'VIP Velvet',
    primaryHex: '#D9A441',
    secondaryHex: '#BE123C',
    accentHex: '#FDE68A',
    height: 46,
    bayWidth: 80,
  },
  {
    id: 'fence_herb_planter',
    label: 'Herb Planter Box',
    shortLabel: 'Herb Planter',
    primaryHex: '#9E512B',
    secondaryHex: '#3B8C3F',
    accentHex: '#C084FC',
    height: 52,
    bayWidth: 82,
  },
  {
    id: 'fence_stone_balustrade',
    label: 'Stone Balustrade',
    shortLabel: 'Balustrade',
    primaryHex: '#E5DCCB',
    secondaryHex: '#B6A892',
    accentHex: '#FFFDF7',
    height: 52,
    bayWidth: 78,
  },
  {
    id: 'fence_zen_bamboo',
    label: 'Zen Bamboo Screen',
    shortLabel: 'Zen Bamboo',
    primaryHex: '#A7B86C',
    secondaryHex: '#6A7B3B',
    accentHex: '#422B1D',
    height: 58,
    bayWidth: 72,
  },
  {
    id: 'fence_coastal_rope',
    label: 'Coastal Harbor Rope',
    shortLabel: 'Harbor Rope',
    primaryHex: '#B89F80',
    secondaryHex: '#F3E4CA',
    accentHex: '#1D3550',
    height: 48,
    bayWidth: 82,
  },
  {
    id: 'fence_brick_iron',
    label: 'Half-Brick & Iron',
    shortLabel: 'Brick & Iron',
    primaryHex: '#B85C3A',
    secondaryHex: '#25212B',
    accentHex: '#EADCC8',
    height: 56,
    bayWidth: 78,
  },
  {
    id: 'fence_cafe_glass',
    label: 'Café Glass Windbreak',
    shortLabel: 'Café Glass',
    primaryHex: '#27272A',
    secondaryHex: '#BAE6FD',
    accentHex: '#EAB308',
    height: 54,
    bayWidth: 84,
  },
  {
    id: 'fence_terracotta_lattice',
    label: 'Terracotta Lattice',
    shortLabel: 'Breeze Block',
    primaryHex: '#D87C4A',
    secondaryHex: '#9E4B27',
    accentHex: '#FCE8D5',
    height: 54,
    bayWidth: 76,
  },
  {
    id: 'fence_bistro_glow',
    label: 'Evening Glow Bistro Rail',
    shortLabel: 'Glow Bistro',
    primaryHex: '#3A232E',
    secondaryHex: '#C28A48',
    accentHex: '#FEF08A',
    height: 48,
    bayWidth: 80,
  },
];

export function getFenceStyleSpec(styleId?: string | null): FenceStyleSpec {
  return FENCE_STYLE_CATALOG.find((s) => s.id === styleId) ?? FENCE_STYLE_CATALOG[0];
}

export interface FencePointSnapResult {
  x: number;
  y: number;
  snapped: boolean;
}

/**
 * Snaps a painted fence vertex to nearby existing fence posts/endpoints (creating clean L/T joints)
 * or wall panel faces within `28u`, falling back to crisp 16u grid snap unless `freeform` is held.
 */
export function snapFenceVertexToNeighbors(params: {
  rawX: number;
  rawY: number;
  ignoreFenceId?: string | null;
  existingFences?: readonly RoomFenceRun[];
  wallPanels?: readonly RoomWallPanel[];
  freeform?: boolean;
  snapGrid?: boolean;
}): FencePointSnapResult {
  const {
    rawX,
    rawY,
    ignoreFenceId = null,
    existingFences = [],
    wallPanels = [],
    freeform = false,
    snapGrid = true,
  } = params;

  if (!freeform) {
    const POST_SNAP = 28;
    let bestDist = POST_SNAP;
    let bestPt: { x: number; y: number } | null = null;

    // 1. Snap to any existing fence vertex / endpoint
    for (const run of existingFences) {
      if (run.id === ignoreFenceId) continue;
      for (const pt of run.points) {
        const d = Math.hypot(rawX - pt.x, rawY - pt.y);
        if (d < bestDist) {
          bestDist = d;
          bestPt = { x: pt.x, y: pt.y };
        }
      }
    }

    // 2. Snap cleanly onto nearby wall panel centerlines/endpoints
    for (const w of wallPanels) {
      const { a, b, tx, ty, nx, ny } = resolveWallPanelEndpoints(w);
      for (const ep of [a, b]) {
        const d = Math.hypot(rawX - ep.x, rawY - ep.y);
        if (d < bestDist) {
          bestDist = d;
          bestPt = { x: Math.round(ep.x), y: Math.round(ep.y) };
        }
      }
      const dx = rawX - w.x;
      const dy = rawY - w.y;
      const along = dx * tx + dy * ty;
      const perp = Math.abs(dx * nx + dy * ny);
      if (Math.abs(along) <= w.length * 0.5 && perp < Math.min(bestDist, 24)) {
        bestDist = perp;
        bestPt = {
          x: Math.round(w.x + tx * along),
          y: Math.round(w.y + ty * along),
        };
      }
    }

    if (bestPt) {
      return { x: bestPt.x, y: bestPt.y, snapped: true };
    }
  }

  const step = !freeform && snapGrid ? 16 : 1;
  return {
    x: Math.round(rawX / step) * step,
    y: Math.round(rawY / step) * step,
    snapped: false,
  };
}

/**
 * Paint-like continuous stroke builder: smoothly updates the live trailing tip as the cursor
 * moves and locks in permanent corner/step vertices whenever the user paints far enough or turns!
 */
export function updatePaintedFenceStroke(params: {
  committedPoints: ReadonlyArray<{ x: number; y: number }>;
  rawX: number;
  rawY: number;
  bayWidth: number;
  ignoreFenceId?: string | null;
  existingFences?: readonly RoomFenceRun[];
  wallPanels?: readonly RoomWallPanel[];
  freeform?: boolean;
}): {
  nextCommitted: Array<{ x: number; y: number }>;
  livePoints: Array<{ x: number; y: number }>;
  addedPost: boolean;
} {
  const {
    committedPoints,
    rawX,
    rawY,
    bayWidth,
    ignoreFenceId,
    existingFences,
    wallPanels,
    freeform = false,
  } = params;

  const snapped = snapFenceVertexToNeighbors({
    rawX,
    rawY,
    ignoreFenceId,
    existingFences,
    wallPanels,
    freeform,
    snapGrid: true,
  });

  if (committedPoints.length === 0) {
    const pt = { x: snapped.x, y: snapped.y };
    return { nextCommitted: [pt], livePoints: [pt], addedPost: true };
  }

  const anchor = committedPoints[committedPoints.length - 1];
  let tx = snapped.x;
  let ty = snapped.y;

  // Gentle 45/90-degree angle assist when dragging close to cardinal axes (unless snapped or Shift held)
  if (!freeform && !snapped.snapped) {
    const dx = tx - anchor.x;
    const dy = ty - anchor.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 20) {
      const ang = Math.atan2(dy, dx);
      const nearest45 = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
      if (Math.abs(ang - nearest45) < 0.14) {
        tx = Math.round(anchor.x + Math.cos(nearest45) * dist);
        ty = Math.round(anchor.y + Math.sin(nearest45) * dist);
      }
    }
  }

  const segDist = Math.hypot(tx - anchor.x, ty - anchor.y);
  const minCommitStep = Math.max(48, bayWidth * 0.85);
  const nextCommitted = committedPoints.map((p) => ({ x: p.x, y: p.y }));
  let addedPost = false;

  if (segDist >= minCommitStep) {
    // Check if the user changed direction sharply since the previous committed segment
    if (committedPoints.length >= 2) {
      const prev = committedPoints[committedPoints.length - 2];
      const v1x = anchor.x - prev.x;
      const v1y = anchor.y - prev.y;
      const v2x = tx - anchor.x;
      const v2y = ty - anchor.y;
      const l1 = Math.hypot(v1x, v1y);
      const l2 = Math.hypot(v2x, v2y);
      const dot = l1 > 0 && l2 > 0 ? (v1x * v2x + v1y * v2y) / (l1 * l2) : 1;
      // If continuing nearly straight, extend anchor in-place instead of cluttering collinear points!
      if (dot > 0.985 && !snapped.snapped) {
        nextCommitted[nextCommitted.length - 1] = { x: tx, y: ty };
        return {
          nextCommitted,
          livePoints: nextCommitted,
          addedPost: Math.floor(l1 / bayWidth) !== Math.floor(Math.hypot(tx - prev.x, ty - prev.y) / bayWidth),
        };
      }
    }
    nextCommitted.push({ x: tx, y: ty });
    addedPost = true;
    return { nextCommitted, livePoints: nextCommitted, addedPost };
  }

  if (segDist >= 18) {
    return {
      nextCommitted,
      livePoints: [...nextCommitted, { x: tx, y: ty }],
      addedPost: false,
    };
  }
  return { nextCommitted, livePoints: nextCommitted, addedPost: false };
}

export interface SolvedFenceBay {
  cx: number;
  cy: number;
  length: number;
  rotationY: number;
}

export interface SolvedFencePost {
  x: number;
  y: number;
  isEndOrCorner: boolean;
}

/**
 * Breaks a painted `RoomFenceRun` polyline into modular REPEATING bays (never stretched!)
 * plus deduplicated posts at every bay boundary, bend, and corner.
 */
export function solveFenceRepeatingBays(run: RoomFenceRun): {
  bays: SolvedFenceBay[];
  posts: SolvedFencePost[];
} {
  const spec = getFenceStyleSpec(run.styleId);
  const pts = run.points;
  const bays: SolvedFenceBay[] = [];
  const posts: SolvedFencePost[] = [];

  if (pts.length === 0) return { bays, posts };
  if (pts.length === 1) {
    posts.push({ x: pts[0].x, y: pts[0].y, isEndOrCorner: true });
    return { bays, posts };
  }

  const pushPost = (x: number, y: number, isEndOrCorner: boolean) => {
    const existing = posts.find((p) => Math.hypot(p.x - x, p.y - y) < 8);
    if (existing) {
      if (isEndOrCorner) existing.isEndOrCorner = true;
      return;
    }
    posts.push({ x, y, isEndOrCorner });
  };

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const segLen = Math.hypot(dx, dy);
    if (segLen < 12) continue;

    // Integer bay count so every repeating fence panel stays crisp and proportional (NEVER stretched!)
    const bayCount = Math.max(1, Math.round(segLen / spec.bayWidth));
    const bayLen = segLen / bayCount;
    const rotY = Math.atan2(-dy, dx);

    pushPost(a.x, a.y, true);
    for (let k = 0; k < bayCount; k++) {
      const t0 = k / bayCount;
      const t1 = (k + 1) / bayCount;
      const tMid = (t0 + t1) * 0.5;
      bays.push({
        cx: a.x + dx * tMid,
        cy: a.y + dy * tMid,
        length: bayLen,
        rotationY: rotY,
      });
      pushPost(a.x + dx * t1, a.y + dy * t1, k === bayCount - 1);
    }
  }

  return { bays, posts };
}

/** Emits tight segmented pathfinding `ObstacleRect[]` along every painted fence run. */
export function buildFenceObstacles(
  fences: readonly RoomFenceRun[] | undefined
): Array<{ rect: ObstacleRect; elevationY: number }> {
  if (!fences || fences.length === 0) return [];
  const out: Array<{ rect: ObstacleRect; elevationY: number }> = [];
  for (const run of fences) {
    const { bays } = solveFenceRepeatingBays(run);
    for (const bay of bays) {
      const steps = Math.max(1, Math.ceil(bay.length / 36));
      const tx = Math.cos(bay.rotationY);
      const ty = -Math.sin(bay.rotationY);
      const segHalf = (bay.length / steps) * 0.5;
      const pad = 10;
      for (let s = 0; s < steps; s++) {
        const offset = -bay.length * 0.5 + (s + 0.5) * (bay.length / steps);
        const px = bay.cx + tx * offset;
        const py = bay.cy + ty * offset;
        const hw = Math.abs(tx) * segHalf + pad;
        const hh = Math.abs(ty) * segHalf + pad;
        out.push({
          rect: { left: px - hw, right: px + hw, top: py - hh, bottom: py + hh },
          elevationY: run.elevationY ?? 0,
        });
      }
    }
  }
  return out;
}
