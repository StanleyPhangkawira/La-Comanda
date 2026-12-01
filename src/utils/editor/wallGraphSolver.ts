import type { RoomWallPanel } from '../roomCustomizationTypes';
import {
  DEFAULT_WALL_HEIGHT,
  DEFAULT_WALL_THICKNESS,
  MIN_WALL_LENGTH,
  resolveWallPanelEndpoints,
} from './wallFixtureAttachment';

export type WallSemanticKind = 'FULL' | 'HALF_WALL' | 'FLOATING_LINTEL';

export interface SolvedWallPanelMeta {
  suppressLeftCap: boolean;
  suppressRightCap: boolean;
  corniceTrimLeft: number;
  corniceTrimRight: number;
  uvOffsetX: number;
  semanticKind: WallSemanticKind;
  joinedNeighborIds: string[];
}

export interface SolvedWallCornerPost {
  id: string;
  x: number;
  y: number;
  bottomY: number;
  height: number;
  size: number;
}

export interface WallGraphSolution {
  byId: Record<string, SolvedWallPanelMeta>;
  cornerPosts: SolvedWallCornerPost[];
}

const JOINT_TOL = 22;
const COLLINEAR_DOT_MIN = 0.965;
const ANGLE_POST_DOT_MAX = 0.94;
const WALL_TILE_WORLD_W = 280;

function verticalOverlap(a: RoomWallPanel, b: RoomWallPanel): { bottomY: number; topY: number } | null {
  const bottomY = Math.max(a.bottomY, b.bottomY);
  const topY = Math.min(a.bottomY + a.height, b.bottomY + b.height);
  if (topY - bottomY < 24) return null;
  return { bottomY, topY };
}

function classifyWallSemanticKind(panel: RoomWallPanel): WallSemanticKind {
  if ((panel.bottomY ?? 0) >= 140) return 'FLOATING_LINTEL';
  if (panel.height <= 128 && (panel.bottomY ?? 0) <= 16) return 'HALF_WALL';
  return 'FULL';
}

function pointToSegmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { dist: number; t: number; cx: number; cy: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) {
    return { dist: Math.hypot(px - ax, py - ay), t: 0, cx: ax, cy: ay };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  return { dist: Math.hypot(px - cx, py - cy), t, cx, cy };
}

/**
 * Pure architectural wall-graph solver for Tiny Glade-style contextual wall adaptation:
 * - Detects L-corners, T-junctions, `+`-crossings, and collinear seams within `22u`
 * - Suppresses interior end-caps & trims cornices cleanly at joints
 * - Aligns world-space UV phase across collinear touching walls so masonry never seams
 * - Synthesizes deduplicated corner pilaster posts at angled L/T/`+` intersections
 */
export function solveWallGraph(panels: readonly RoomWallPanel[]): WallGraphSolution {
  const byId: Record<string, SolvedWallPanelMeta> = {};
  const cornerPosts: SolvedWallCornerPost[] = [];
  if (panels.length === 0) return { byId, cornerPosts };

  const geom = panels.map((p) => ({ panel: p, ep: resolveWallPanelEndpoints(p) }));
  const neighborSets = new Map<string, Set<string>>();
  const collinearSet = new Set<string>();

  for (const { panel } of geom) {
    neighborSets.set(panel.id, new Set<string>());
    byId[panel.id] = {
      suppressLeftCap: false,
      suppressRightCap: false,
      corniceTrimLeft: 0,
      corniceTrimRight: 0,
      uvOffsetX: 0,
      semanticKind: classifyWallSemanticKind(panel),
      joinedNeighborIds: [],
    };
  }

  const addCornerPost = (
    x: number,
    y: number,
    bottomY: number,
    topY: number,
    size: number
  ) => {
    const existing = cornerPosts.find(
      (cp) =>
        Math.hypot(cp.x - x, cp.y - y) <= 20 &&
        Math.min(cp.bottomY + cp.height, topY) - Math.max(cp.bottomY, bottomY) >= 16
    );
    if (existing) {
      const mergedBot = Math.min(existing.bottomY, bottomY);
      const mergedTop = Math.max(existing.bottomY + existing.height, topY);
      existing.bottomY = mergedBot;
      existing.height = mergedTop - mergedBot;
      existing.size = Math.max(existing.size, size);
      return;
    }
    cornerPosts.push({
      id: `corner_${cornerPosts.length}`,
      x: Math.round(x),
      y: Math.round(y),
      bottomY,
      height: Math.max(16, topY - bottomY),
      size,
    });
  };

  for (let i = 0; i < geom.length; i++) {
    const gi = geom[i];
    const metaI = byId[gi.panel.id];
    const ends: Array<{ side: 'left' | 'right'; pt: { x: number; y: number } }> = [
      { side: 'left', pt: gi.ep.a },
      { side: 'right', pt: gi.ep.b },
    ];

    for (let j = 0; j < geom.length; j++) {
      if (i === j) continue;
      const gj = geom[j];
      const vOv = verticalOverlap(gi.panel, gj.panel);
      if (!vOv) continue;

      const dotAbs = Math.abs(gi.ep.tx * gj.ep.tx + gi.ep.ty * gj.ep.ty);
      const isCollinearAngle = dotAbs >= COLLINEAR_DOT_MIN;
      const isAngledJoint = dotAbs <= ANGLE_POST_DOT_MAX;
      const jointTol = Math.max(JOINT_TOL, (gi.panel.thickness + gj.panel.thickness) * 0.55);

      for (const end of ends) {
        const hit = pointToSegmentDistance(
          end.pt.x,
          end.pt.y,
          gj.ep.a.x,
          gj.ep.a.y,
          gj.ep.b.x,
          gj.ep.b.y
        );
        if (hit.dist > jointTol) continue;

        if (isCollinearAngle) {
          // Only join collinear panels at their touching tips, not parallel walls sitting side by side
          const nearTipA = Math.hypot(end.pt.x - gj.ep.a.x, end.pt.y - gj.ep.a.y) <= jointTol;
          const nearTipB = Math.hypot(end.pt.x - gj.ep.b.x, end.pt.y - gj.ep.b.y) <= jointTol;
          if (!nearTipA && !nearTipB) continue;
          if (end.side === 'left') {
            metaI.suppressLeftCap = true;
            metaI.corniceTrimLeft = Math.max(metaI.corniceTrimLeft, 4);
          } else {
            metaI.suppressRightCap = true;
            metaI.corniceTrimRight = Math.max(metaI.corniceTrimRight, 4);
          }
          collinearSet.add(gi.panel.id);
          collinearSet.add(gj.panel.id);
          neighborSets.get(gi.panel.id)!.add(gj.panel.id);
          continue;
        }

        // L-corner or T-junction
        if (end.side === 'left') {
          metaI.suppressLeftCap = true;
          metaI.corniceTrimLeft = Math.max(metaI.corniceTrimLeft, 4);
        } else {
          metaI.suppressRightCap = true;
          metaI.corniceTrimRight = Math.max(metaI.corniceTrimRight, 4);
        }
        neighborSets.get(gi.panel.id)!.add(gj.panel.id);
        neighborSets.get(gj.panel.id)!.add(gi.panel.id);

        if (isAngledJoint) {
          const postSize = Math.max(gi.panel.thickness, gj.panel.thickness) + 4;
          addCornerPost(hit.cx, hit.cy, vOv.bottomY, vOv.topY, postSize);
        }
      }
    }
  }

  for (const { panel, ep } of geom) {
    const meta = byId[panel.id];
    meta.joinedNeighborIds = Array.from(neighborSets.get(panel.id) ?? []);
    if (collinearSet.has(panel.id)) {
      const worldPhase = (ep.a.x * ep.tx + ep.a.y * ep.ty) / WALL_TILE_WORLD_W;
      meta.uvOffsetX = ((worldPhase % 1) + 1) % 1;
    }
  }

  return { byId, cornerPosts };
}

/**
 * Finds neighboring `wall_panel:${id}` keys that touch a newly added/edited wall panel
 * (for Milestone 4 delayed secondary neighbor ripple-bounce feedback).
 */
export function findWallAdaptationRippleKeys(
  targetWallId: string,
  panels: readonly RoomWallPanel[]
): string[] {
  const solved = solveWallGraph(panels);
  const meta = solved.byId[targetWallId];
  if (!meta) return [];
  return meta.joinedNeighborIds.map((id) => `wall_panel:${id}`);
}

const DEFAULT_SHELL_WALL_IDS = new Set(['wall_back', 'wall_left', 'wall_right']);

interface WallEdgeCandidate {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  midX: number;
  midY: number;
  length: number;
  bottomY: number;
  rotationY: number;
}

function findMatchingPreviousAutoWall(
  cand: WallEdgeCandidate,
  prevAutoWalls: readonly RoomWallPanel[],
  usedIds: Set<string>
): RoomWallPanel | undefined {
  const cTx = Math.cos(cand.rotationY);
  const cTy = -Math.sin(cand.rotationY);
  let best: RoomWallPanel | undefined;
  let bestScore = Infinity;

  for (const pw of prevAutoWalls) {
    if (usedIds.has(pw.id)) continue;
    if (Math.abs((pw.bottomY ?? 0) - cand.bottomY) > 18) continue;
    const pTx = Math.cos(pw.rotationY);
    const pTy = -Math.sin(pw.rotationY);
    if (Math.abs(cTx * pTx + cTy * pTy) < 0.96) continue;
    const perpDist = Math.abs((cand.midX - pw.x) * -cTy + (cand.midY - pw.y) * cTx);
    if (perpDist > 26) continue;
    const alongGap = Math.abs((cand.midX - pw.x) * cTx + (cand.midY - pw.y) * cTy);
    if (alongGap > (cand.length + pw.length) * 0.5) continue;
    const score = perpDist * 4 + alongGap + Math.abs(cand.length - pw.length) * 0.25;
    if (score < bestScore) {
      bestScore = score;
      best = pw;
    }
  }
  return best;
}

/**
 * Derives perimeter `RoomWallPanel`s wrapping one or more clockwise canonical floor contours
 * (`autoContour: true`) along all non-front-facing edges (north/back, west/left, east/right),
 * preserving user interior walls AND existing carved `openings` / painted wall materials on
 * matching edges so sculpting a room wing never wipes player-placed windows or archways!
 */
export function deriveContourPerimeterWallPanels(
  contour: ReadonlyArray<readonly [number, number]>,
  existingPanels?: readonly RoomWallPanel[],
  activeWallMaterialId?: string | null,
  extraContours?: ReadonlyArray<{ contour: ReadonlyArray<readonly [number, number]>; bottomY?: number }>
): RoomWallPanel[] {
  const interiorWalls = (existingPanels ?? []).filter(
    (w) => !w.autoContour && !DEFAULT_SHELL_WALL_IDS.has(w.id)
  );
  const prevAutoWalls = (existingPanels ?? []).filter(
    (w) => w.autoContour || DEFAULT_SHELL_WALL_IDS.has(w.id)
  );
  const contourEntries: Array<{ contour: ReadonlyArray<readonly [number, number]>; bottomY: number }> =
    extraContours && extraContours.length > 0
      ? extraContours.map((e) => ({ contour: e.contour, bottomY: e.bottomY ?? 0 }))
      : [{ contour, bottomY: 0 }];

  const validContours = contourEntries.filter((e) => e.contour.length >= 4);
  if (validContours.length === 0) return interiorWalls;

  const prevShellSample = prevAutoWalls[0];
  const defaultHeight = prevShellSample?.height ?? DEFAULT_WALL_HEIGHT;
  const defaultThickness = prevShellSample?.thickness ?? DEFAULT_WALL_THICKNESS;
  const defaultWallMatId =
    prevShellSample?.wallMaterialId ?? activeWallMaterialId ?? undefined;

  const autoPanels: RoomWallPanel[] = [];
  const usedPrevIds = new Set<string>();

  for (const entry of validContours) {
    const pts = entry.contour;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % n];
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      if (len < MIN_WALL_LENGTH * 0.5) continue;

      const ux = dx / len;
      const uy = dy / len;
      const outX = uy;
      const outY = -ux;
      // Leave south camera-facing outer edges open so the dollhouse view stays unobstructed
      if (outY > 0.5) continue;

      const midX = (x0 + x1) * 0.5 + outX * (defaultThickness * 0.5);
      const midY = (y0 + y1) * 0.5 + outY * (defaultThickness * 0.5);
      const rotationY = Number(Math.atan2(-uy, ux).toFixed(4));
      const isHorizontalBack = outY < -0.5;
      const adjustedLen = Math.max(
        MIN_WALL_LENGTH,
        Math.round(isHorizontalBack ? len + defaultThickness : len)
      );

      const cand: WallEdgeCandidate = {
        x0,
        y0,
        x1,
        y1,
        midX,
        midY,
        length: adjustedLen,
        bottomY: entry.bottomY,
        rotationY,
      };
      const matched = findMatchingPreviousAutoWall(cand, prevAutoWalls, usedPrevIds);
      if (matched) usedPrevIds.add(matched.id);

      const nextX = Math.round(midX);
      const nextY = Math.round(midY);
      const cTx = Math.cos(rotationY);
      const cTy = -Math.sin(rotationY);
      const preservedOpenings = matched?.openings
        ?.map((op) => {
          const oldWorldX = matched.x + Math.cos(matched.rotationY) * op.offsetAlong;
          const oldWorldY = matched.y - Math.sin(matched.rotationY) * op.offsetAlong;
          const newOffsetAlong = Math.round((oldWorldX - nextX) * cTx + (oldWorldY - nextY) * cTy);
          return { ...op, offsetAlong: newOffsetAlong };
        })
        .filter((op) => Math.abs(op.offsetAlong) + op.width * 0.45 <= adjustedLen * 0.5);

      autoPanels.push({
        id: `wall_contour_${autoPanels.length}`,
        x: nextX,
        y: nextY,
        length: adjustedLen,
        bottomY: matched?.bottomY ?? entry.bottomY,
        height: matched?.height ?? defaultHeight,
        thickness: matched?.thickness ?? defaultThickness,
        rotationY,
        autoContour: true,
        ...(matched?.wallMaterialId ?? defaultWallMatId
          ? { wallMaterialId: matched?.wallMaterialId ?? defaultWallMatId }
          : {}),
        ...(preservedOpenings && preservedOpenings.length > 0 ? { openings: preservedOpenings } : {}),
      });
    }
  }

  return [...autoPanels, ...interiorWalls];
}
