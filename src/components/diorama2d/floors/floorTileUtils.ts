import { Diorama2DThemeSpec } from '../diorama2dThemes';
import {
  DioramaRoomSize,
  RoomBoundsSpec,
  projectFloor,
  projectQuadPoints,
} from '../dioramaPerspective';

export interface FloorPatternContext {
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  bounds: RoomBoundsSpec;
  diningClipD: string;
  baseTilePaths: { mainD: string; altD: string };
  isFloorUpgraded: boolean;
  xStart: number;
  xEnd: number;
  yStartFloor: number;
  yEndFloor: number;
}

export interface FloorCullBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export function projectQuadPathSubpath(
  corners: Array<[number, number]>,
  roomSize: DioramaRoomSize
): string {
  if (corners.length === 0) return '';
  let d = '';
  for (let i = 0; i < corners.length; i++) {
    const pt = projectFloor(corners[i][0], corners[i][1], roomSize);
    d += `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }
  return `${d}Z`;
}

export function makeTransformedQuad(
  pts: Array<[number, number]>,
  cx: number,
  cy: number,
  rotDeg: number,
  roomSize: DioramaRoomSize
): string {
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const worldPts: Array<[number, number]> = pts.map(([x, y]) => [
    cx + x * cos - y * sin,
    cy + x * sin + y * cos,
  ]);
  return projectQuadPoints(worldPts, roomSize);
}

export function makeTransformedQuadPathSubpath(
  pts: Array<[number, number]>,
  cx: number,
  cy: number,
  rotDeg: number,
  roomSize: DioramaRoomSize,
  cullBounds?: FloorCullBounds
): string | null {
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const worldPts: Array<[number, number]> = new Array(pts.length);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const wx = cx + pts[i][0] * cos - pts[i][1] * sin;
    const wy = cy + pts[i][0] * sin + pts[i][1] * cos;
    worldPts[i] = [wx, wy];
    if (wx < minX) minX = wx;
    if (wx > maxX) maxX = wx;
    if (wy < minY) minY = wy;
    if (wy > maxY) maxY = wy;
  }
  if (
    cullBounds &&
    (maxX < cullBounds.minX ||
      minX > cullBounds.maxX ||
      maxY < cullBounds.minY ||
      minY > cullBounds.maxY)
  ) {
    return null;
  }
  return projectQuadPathSubpath(worldPts, roomSize);
}

export function makeDiamondQuad(
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  roomSize: DioramaRoomSize
): string {
  return projectQuadPoints(
    [
      [cx, cy - hh],
      [cx + hw, cy],
      [cx, cy + hh],
      [cx - hw, cy],
    ],
    roomSize
  );
}

export function makeDiamondPathSubpath(
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  roomSize: DioramaRoomSize
): string {
  return projectQuadPathSubpath(
    [
      [cx, cy - hh],
      [cx + hw, cy],
      [cx, cy + hh],
      [cx - hw, cy],
    ],
    roomSize
  );
}

export function circlePathSubpath(cx: number, cy: number, r: number): string {
  const rf = r.toFixed(2);
  const x0 = (cx - r).toFixed(1);
  const x1 = (cx + r).toFixed(1);
  const yf = cy.toFixed(1);
  return `M${x0} ${yf}A${rf} ${rf} 0 1 0 ${x1} ${yf}A${rf} ${rf} 0 1 0 ${x0} ${yf}Z`;
}

export function linePathSubpath(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): string {
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
}
