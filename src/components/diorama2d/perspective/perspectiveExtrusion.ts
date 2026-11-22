import { DioramaRoomSize, ProjectedPoint } from './perspectiveTypes';
import { lerp, projectFloor, ProjectionOverrides } from './perspectiveMath';

export type LocalPerspectiveProjector = (lx: number, ly: number) => [number, number];

/**
 * Maps a table-local canonical coordinate (lx, ly) into the table's local SVG space
 * (inside transform="translate(p.x, p.y) scale(p.scale)") using exact 1-point floor projection.
 */
export function createTableLocalProjector(
  slotX: number,
  slotY: number,
  anchor: ProjectedPoint,
  roomSize: DioramaRoomSize,
  env?: ProjectionOverrides
): LocalPerspectiveProjector {
  const invScale = 1 / Math.max(0.05, anchor.scale);
  return (lx: number, ly: number): [number, number] => {
    const pt = projectFloor(slotX + lx, slotY + ly, roomSize, env);
    return [(pt.x - anchor.x) * invScale, (pt.y - anchor.y) * invScale];
  };
}

export function ptsToSvgPathD(pts: Array<[number, number]>, closed = true): string {
  if (pts.length === 0) return '';
  const body = pts
    .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
  return closed ? `${body} Z` : body;
}

/**
 * Samples a clockwise local rounded rectangle and maps every point through projectLocal.
 */
export function sampleProjectedRoundedRectPts(
  x: number,
  y: number,
  w: number,
  h: number,
  rx: number,
  projectLocal: LocalPerspectiveProjector,
  arcSteps = 4
): Array<[number, number]> {
  const cr = Math.max(0, Math.min(rx, w * 0.5, h * 0.5));
  const raw: Array<[number, number]> = [];
  if (cr < 0.5) {
    raw.push([x, y], [x + w, y], [x + w, y + h], [x, y + h]);
  } else {
    const corners = [
      { cx: x + w - cr, cy: y + cr, start: -Math.PI * 0.5, end: 0 },
      { cx: x + w - cr, cy: y + h - cr, start: 0, end: Math.PI * 0.5 },
      { cx: x + cr, cy: y + h - cr, start: Math.PI * 0.5, end: Math.PI },
      { cx: x + cr, cy: y + cr, start: Math.PI, end: Math.PI * 1.5 },
    ];
    for (const c of corners) {
      for (let i = 0; i <= arcSteps; i++) {
        const a = lerp(c.start, c.end, i / arcSteps);
        raw.push([c.cx + Math.cos(a) * cr, c.cy + Math.sin(a) * cr]);
      }
    }
  }
  return raw.map(([px, py]) => projectLocal(px, py));
}

/**
 * Samples a clockwise chamfered octagon and maps every corner through projectLocal.
 */
export function sampleProjectedOctagonPts(
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
  projectLocal: LocalPerspectiveProjector
): Array<[number, number]> {
  const c = Math.max(0, Math.min(cut, w * 0.45, h * 0.45));
  const raw: Array<[number, number]> = [
    [x + c, y],
    [x + w - c, y],
    [x + w, y + c],
    [x + w, y + h - c],
    [x + w - c, y + h],
    [x + c, y + h],
    [x, y + h - c],
    [x, y + c],
  ];
  return raw.map(([px, py]) => projectLocal(px, py));
}

export interface PerspectiveExtrusionFace {
  d: string;
  isSideWall: boolean;
}

/**
 * Computes visible 3D extruded apron/side-wall faces for any clockwise projected convex tabletop contour.
 * In screen coordinates (+X right, +Y down), every visible front- or viewer-facing side edge satisfies
 * (B.x - A.x) < 0, automatically revealing the front apron AND the inner perspective side wall.
 */
export function buildPerspectiveExtrusionFaces(
  topPts: Array<[number, number]>,
  depth: number
): {
  silhouetteD: string;
  sideWallFaces: PerspectiveExtrusionFace[];
  bottomLipD: string;
} {
  const n = topPts.length;
  if (n < 3) {
    return { silhouetteD: '', sideWallFaces: [], bottomLipD: '' };
  }

  // Find extreme rightmost (max X) and leftmost (min X) vertices to form a gap-free front/side ribbon
  let idxMaxX = 0;
  let idxMinX = 0;
  for (let i = 1; i < n; i++) {
    if (topPts[i][0] > topPts[idxMaxX][0]) idxMaxX = i;
    if (topPts[i][0] < topPts[idxMinX][0]) idxMinX = i;
  }

  // Walk clockwise from idxMaxX to idxMinX along the lower/visible boundary
  const visibleChain: Array<[number, number]> = [];
  let idx = idxMaxX;
  for (let guard = 0; guard <= n; guard++) {
    visibleChain.push(topPts[idx]);
    if (idx === idxMinX) break;
    idx = (idx + 1) % n;
  }

  const silhouettePts: Array<[number, number]> = [
    ...visibleChain,
    ...[...visibleChain].reverse().map(([x, y]): [number, number] => [x, y + depth]),
  ];
  const silhouetteD = ptsToSvgPathD(silhouettePts, true);

  // Identify steeper receding side-wall edges for darker 3D shading
  const sideWallFaces: PerspectiveExtrusionFace[] = [];
  for (let i = 0; i < visibleChain.length - 1; i++) {
    const [ax, ay] = visibleChain[i];
    const [bx, by] = visibleChain[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    if (dx < -0.15 && Math.abs(dy) > Math.abs(dx) * 0.65) {
      sideWallFaces.push({
        d: `M ${ax.toFixed(1)} ${ay.toFixed(1)} L ${bx.toFixed(1)} ${by.toFixed(1)} L ${bx.toFixed(1)} ${(by + depth).toFixed(1)} L ${ax.toFixed(1)} ${(ay + depth).toFixed(1)} Z`,
        isSideWall: true,
      });
    }
  }

  // Lower bevel shadow lip along the front-most portion of the visible chain
  const lipH = Math.min(5, Math.max(2.5, depth * 0.24));
  const lipPts: Array<[number, number]> = [
    ...visibleChain.map(([x, y]): [number, number] => [x, y + depth - lipH]),
    ...[...visibleChain].reverse().map(([x, y]): [number, number] => [x, y + depth]),
  ];
  const bottomLipD = ptsToSvgPathD(lipPts, true);

  return { silhouetteD, sideWallFaces, bottomLipD };
}
