import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import {
  DioramaRoomSize,
  FloorProjectorDelegate,
  getActiveFloorProjector,
  getRoomBounds,
  ProjectedPoint,
} from './perspectiveTypes';

export interface ProjectionOverrides {
  projector?: FloorProjectorDelegate | null;
  customLayout?: CustomRoomLayout | null;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function resolveProjector(env?: ProjectionOverrides): FloorProjectorDelegate | null {
  return env?.projector !== undefined ? env.projector : getActiveFloorProjector();
}

/**
 * Projects a canonical floor coordinate (x, y) elevated to 3D world height `elevY`.
 * When the Three.js 3D projector is active, projects the exact 3D point (wx, elevY, wz)
 * through the live camera; otherwise falls back cleanly to projectFloor(x, y).
 */
export function projectFloorAtHeight(
  x: number,
  y: number,
  elevY: number,
  roomSize: DioramaRoomSize = 'STANDARD',
  env?: ProjectionOverrides
): ProjectedPoint {
  const proj = resolveProjector(env);
  if (proj?.projectPoint3D) {
    return proj.projectPoint3D(x, y, elevY, roomSize);
  }
  return projectFloor(x, y, roomSize, env);
}

/**
 * Elevated 1-point diorama room-box projection:
 * - Narrower back wall flaring outward to full width at front edge
 * - Non-linear depth foreshortening so back rows compress naturally and front rows open up
 * - Scale factor shrinks objects cleanly with depth
 */
export function projectFloor(
  x: number,
  y: number,
  roomSize: DioramaRoomSize = 'STANDARD',
  env?: ProjectionOverrides
): ProjectedPoint {
  const proj = resolveProjector(env);
  if (proj) {
    return proj.projectFloor(x, y, roomSize);
  }
  const b = getRoomBounds(roomSize, env?.customLayout);
  const t = clamp((y - b.canonTopY) / (b.canonBotY - b.canonTopY), -0.35, 1.35);
  const clampedT = clamp(t, 0, 1);
  const p = 0.72 * clampedT + 0.28 * clampedT * clampedT + (t - clampedT) * 0.9;
  const dy = lerp(b.backFloorY, b.frontFloorY, p);
  const sx = lerp(b.backScaleX, b.frontScaleX, clamp(p, -0.2, 1.25));
  const dx = b.centerX + (x - b.centerX) * sx;
  const scale = lerp(b.backObjScale, b.frontObjScale, clamp(p, 0, 1.1));

  return { x: dx, y: dy, scale, p, t };
}

/**
 * Inverse projection from SVG stage coords back to canonical floor coords
 * for interactive tap-to-walk targeting.
 */
export function unprojectFloor(
  svgX: number,
  svgY: number,
  roomSize: DioramaRoomSize = 'STANDARD',
  env?: ProjectionOverrides
): { x: number; y: number } {
  const proj = resolveProjector(env);
  if (proj) {
    return proj.unprojectFloor(svgX, svgY, roomSize);
  }
  const b = getRoomBounds(roomSize, env?.customLayout);
  const p = clamp(
    (svgY - b.backFloorY) / Math.max(1, b.frontFloorY - b.backFloorY),
    0,
    1
  );
  const disc = 0.72 * 0.72 + 4 * 0.28 * p;
  const t = clamp((-0.72 + Math.sqrt(disc)) / (2 * 0.28), 0, 1);
  const sx = lerp(b.backScaleX, b.frontScaleX, p);
  const x = b.centerX + (svgX - b.centerX) / Math.max(0.25, sx);
  const y = lerp(b.canonTopY, b.canonBotY, t);
  return { x, y };
}

export function unprojectFloorAtHeight(
  svgX: number,
  svgY: number,
  elevY: number,
  roomSize: DioramaRoomSize = 'STANDARD',
  env?: ProjectionOverrides
): { x: number; y: number } {
  const proj = resolveProjector(env);
  if (proj?.unprojectFloorAtHeight) {
    return proj.unprojectFloorAtHeight(svgX, svgY, elevY, roomSize);
  }
  return unprojectFloor(svgX, svgY, roomSize, env);
}

export function projectQuadPoints(
  corners: Array<[number, number]>,
  roomSize: DioramaRoomSize = 'STANDARD',
  env?: ProjectionOverrides
): string {
  return corners
    .map(([cx, cy]) => {
      const pt = projectFloor(cx, cy, roomSize, env);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');
}

export function projectPolygonPathD(
  points: Array<[number, number]>,
  roomSize: DioramaRoomSize = 'STANDARD',
  closed = true,
  env?: ProjectionOverrides
): string {
  if (points.length === 0) return '';
  const body = points
    .map(([px, py], idx) => {
      const pt = projectFloor(px, py, roomSize, env);
      return `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    })
    .join(' ');
  return closed ? `${body} Z` : body;
}

export function projectEllipsePathD(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  roomSize: DioramaRoomSize = 'STANDARD',
  segments = 32,
  env?: ProjectionOverrides
): string {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return projectPolygonPathD(pts, roomSize, true, env);
}

export function projectRoundedRectPathD(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  roomSize: DioramaRoomSize = 'STANDARD',
  env?: ProjectionOverrides
): string {
  const cr = Math.min(r, w / 2, h / 2);
  const pts: Array<[number, number]> = [];
  const corners = [
    { cx: x + w - cr, cy: y + cr, start: -Math.PI / 2, end: 0 },
    { cx: x + w - cr, cy: y + h - cr, start: 0, end: Math.PI / 2 },
    { cx: x + cr, cy: y + h - cr, start: Math.PI / 2, end: Math.PI },
    { cx: x + cr, cy: y + cr, start: Math.PI, end: Math.PI * 1.5 },
  ];
  for (const c of corners) {
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const a = lerp(c.start, c.end, i / steps);
      pts.push([c.cx + Math.cos(a) * cr, c.cy + Math.sin(a) * cr]);
    }
  }
  return projectPolygonPathD(pts, roomSize, true, env);
}
