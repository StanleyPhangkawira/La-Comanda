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
