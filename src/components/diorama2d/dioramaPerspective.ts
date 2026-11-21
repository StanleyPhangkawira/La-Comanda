import {
  buildRoomBoundsFromCustomLayout,
  getActiveCustomRoomLayout,
} from '../../utils/customRoomLayout';

export type DioramaRoomSize = 'STANDARD' | 'EXPANDED';
export type DioramaRoomShape = 'RECT' | 'OCTAGON' | 'TERRACE';
export type DioramaLayoutMode = 'INDOOR' | 'OPEN_AIR';

export interface ProjectedPoint {
  x: number;
  y: number;
  scale: number;
  p: number;
  t: number;
}

export interface RoomBoundsSpec {
  size: DioramaRoomSize;
  canonLeftX: number;
  canonRightX: number;
  canonTopY: number;
  canonBotY: number;
  diningLeftX: number;
  diningRightX: number;
  kitchenLeftX: number;
  kitchenRightX: number;
  kitchenTopY?: number;
  kitchenBotY?: number;
  isCustomLayout?: boolean;
  centerX: number;
  backFloorY: number;
  frontFloorY: number;
  backScaleX: number;
  frontScaleX: number;
  backObjScale: number;
  frontObjScale: number;
}

export const STANDARD_ROOM_BOUNDS: RoomBoundsSpec = {
  size: 'STANDARD',
  canonLeftX: 12,
  canonRightX: 1428,
  canonTopY: 74,
  canonBotY: 798,
  diningLeftX: 26,
  diningRightX: 1148,
  kitchenLeftX: 1148,
  kitchenRightX: 1416,
  centerX: 720,
  backFloorY: 164,
  frontFloorY: 816,
  backScaleX: 0.68,
  frontScaleX: 1.0,
  backObjScale: 0.74,
  frontObjScale: 1.03,
};

export const EXPANDED_ROOM_BOUNDS: RoomBoundsSpec = {
  size: 'EXPANDED',
  canonLeftX: -140,
  canonRightX: 1580,
  canonTopY: 16,
  canonBotY: 856,
  diningLeftX: -124,
  diningRightX: 1280,
  kitchenLeftX: 1280,
  kitchenRightX: 1566,
  centerX: 720,
  backFloorY: 112,
  frontFloorY: 874,
  backScaleX: 0.65,
  frontScaleX: 1.03,
  backObjScale: 0.70,
  frontObjScale: 1.04,
};

export function getRoomBounds(roomSize: DioramaRoomSize): RoomBoundsSpec {
  const custom = getActiveCustomRoomLayout();
  if (custom) {
    return buildRoomBoundsFromCustomLayout(custom);
  }
  return roomSize === 'EXPANDED' ? EXPANDED_ROOM_BOUNDS : STANDARD_ROOM_BOUNDS;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export interface FloorProjectorDelegate {
  projectFloor: (x: number, y: number, roomSize?: DioramaRoomSize) => ProjectedPoint;
  projectPoint3D?: (
    x: number,
    y: number,
    elevY: number,
    roomSize?: DioramaRoomSize
  ) => ProjectedPoint;
  unprojectFloor: (svgX: number, svgY: number, roomSize?: DioramaRoomSize) => { x: number; y: number };
}

let activeFloorProjector: FloorProjectorDelegate | null = null;
let floorProjectorVersion = 0;

export function setActiveFloorProjector(
  delegate: FloorProjectorDelegate | null,
  bumpVersion = true
): void {
  activeFloorProjector = delegate;
  if (bumpVersion) {
    floorProjectorVersion += 1;
  }
}

export function getActiveFloorProjector(): FloorProjectorDelegate | null {
  return activeFloorProjector;
}

export function getFloorProjectorVersion(): number {
  return floorProjectorVersion;
}

/**
 * Single-source-of-truth 3D surface elevations (Three.js world Y units) shared between
 * 3D geometry builders and height-aware 2D SVG interactive overlays.
 * In 2D SVG mode, projectFloorAtHeight ignores elevY so 2D rendering stays 100% identical.
 */
export const DIORAMA_3D_ELEVATIONS = {
  TABLE_TOP_Y: 80,
  TABLE_SKIRT_BOTTOM_Y: 20,
  STATION_TABLE_TOP_Y: 60,
  STATION_TABLE_SKIRT_BOTTOM_Y: 14,
  CHAIR_SEAT_Y: 34,
  PASS_DECK_Y: 26,
  PASS_TRAY_Y: 32,
  COOLER_TOP_Y: 25,
  DESSERT_TOP_Y: 24,
  TAPAS_TOP_Y: 23,
  STOVE_TOP_Y: 32,
  PODIUM_TOP_Y: 26,
  VINYL_TOP_Y: 77,
  PACKAGING_TOP_Y: 63,
  PHONE_TOP_Y: 66,
  BREAKER_INDOOR_Y: 92,
  BREAKER_OPEN_AIR_Y: 74,
} as const;

/**
 * Projects a canonical floor coordinate (x, y) elevated to 3D world height `elevY`.
 * When the Three.js 3D projector is active, projects the exact 3D point (wx, elevY, wz)
 * through the live camera; otherwise falls back cleanly to projectFloor(x, y).
 */
export function projectFloorAtHeight(
  x: number,
  y: number,
  elevY: number,
  roomSize: DioramaRoomSize = 'STANDARD'
): ProjectedPoint {
  if (activeFloorProjector?.projectPoint3D) {
    return activeFloorProjector.projectPoint3D(x, y, elevY, roomSize);
  }
  return projectFloor(x, y, roomSize);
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
  roomSize: DioramaRoomSize = 'STANDARD'
): ProjectedPoint {
  if (activeFloorProjector) {
    return activeFloorProjector.projectFloor(x, y, roomSize);
  }
  const b = getRoomBounds(roomSize);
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
  roomSize: DioramaRoomSize = 'STANDARD'
): { x: number; y: number } {
  if (activeFloorProjector) {
    return activeFloorProjector.unprojectFloor(svgX, svgY, roomSize);
  }
  const b = getRoomBounds(roomSize);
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

export function projectQuadPoints(
  corners: Array<[number, number]>,
  roomSize: DioramaRoomSize = 'STANDARD'
): string {
  return corners
    .map(([cx, cy]) => {
      const pt = projectFloor(cx, cy, roomSize);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');
}

export function projectPolygonPathD(
  points: Array<[number, number]>,
  roomSize: DioramaRoomSize = 'STANDARD',
  closed = true
): string {
  if (points.length === 0) return '';
  const body = points
    .map(([px, py], idx) => {
      const pt = projectFloor(px, py, roomSize);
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
  segments = 32
): string {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return projectPolygonPathD(pts, roomSize);
}

export function projectRoundedRectPathD(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  roomSize: DioramaRoomSize = 'STANDARD'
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
  return projectPolygonPathD(pts, roomSize);
}

export interface CanonicalTransform {
  tx?: number;
  ty?: number;
  sx?: number;
  sy?: number;
  cx?: number;
  cy?: number;
  rotDeg?: number;
}

function applyCanonicalTransform(
  x: number,
  y: number,
  t?: CanonicalTransform
): [number, number] {
  if (!t) return [x, y];
  const cx = t.cx ?? 0;
  const cy = t.cy ?? 0;
  let px = (x - cx) * (t.sx ?? 1);
  let py = (y - cy) * (t.sy ?? 1);
  if (t.rotDeg) {
    const rad = (t.rotDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const rx = px * cos - py * sin;
    const ry = px * sin + py * cos;
    px = rx;
    py = ry;
  }
  return [px + cx + (t.tx ?? 0), py + cy + (t.ty ?? 0)];
}

/**
 * Projects any canonical 2D SVG path (M, L, H, V, Q, C, A, Z) cleanly onto the
 * tilted 1-point perspective floor so shapes from DiningFloorArtSVG and HostCarpetArtSVG
 * match their 2D originals 1:1.
 */
export function projectSvgPathD(
  d: string,
  roomSize: DioramaRoomSize = 'STANDARD',
  transform?: CanonicalTransform,
  curveSteps = 7
): string {
  const tokens = d.match(/[a-zA-Z]|[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/g);
  if (!tokens) return '';

  const subpaths: Array<{ pts: Array<[number, number]>; closed: boolean }> = [];
  let curPts: Array<[number, number]> = [];
  let curX = 0;
  let curY = 0;
  let startX = 0;
  let startY = 0;
  let i = 0;
  let cmd = '';

  const pushPt = (x: number, y: number) => {
    curPts.push(applyCanonicalTransform(x, y, transform));
  };

  while (i < tokens.length) {
    const tok = tokens[i];
    if (/^[a-zA-Z]$/.test(tok)) {
      cmd = tok;
      i++;
      if (cmd === 'Z' || cmd === 'z') {
        if (curPts.length > 0) {
          subpaths.push({ pts: curPts, closed: true });
          curPts = [];
        }
        curX = startX;
        curY = startY;
        continue;
      }
    }

    const num = () => parseFloat(tokens[i++] || '0');

    if (cmd === 'M' || cmd === 'm') {
      if (curPts.length > 0) {
        subpaths.push({ pts: curPts, closed: false });
        curPts = [];
      }
      const nx = num();
      const ny = num();
      curX = cmd === 'm' ? curX + nx : nx;
      curY = cmd === 'm' ? curY + ny : ny;
      startX = curX;
      startY = curY;
      pushPt(curX, curY);
      cmd = cmd === 'm' ? 'l' : 'L';
    } else if (cmd === 'L' || cmd === 'l') {
      const nx = num();
      const ny = num();
      curX = cmd === 'l' ? curX + nx : nx;
      curY = cmd === 'l' ? curY + ny : ny;
      pushPt(curX, curY);
    } else if (cmd === 'H' || cmd === 'h') {
      const nx = num();
      curX = cmd === 'h' ? curX + nx : nx;
      pushPt(curX, curY);
    } else if (cmd === 'V' || cmd === 'v') {
      const ny = num();
      curY = cmd === 'v' ? curY + ny : ny;
      pushPt(curX, curY);
    } else if (cmd === 'Q' || cmd === 'q') {
      const x1r = num();
      const y1r = num();
      const x2r = num();
      const y2r = num();
      const x0 = curX;
      const y0 = curY;
      const x1 = cmd === 'q' ? x0 + x1r : x1r;
      const y1 = cmd === 'q' ? y0 + y1r : y1r;
      const x2 = cmd === 'q' ? x0 + x2r : x2r;
      const y2 = cmd === 'q' ? y0 + y2r : y2r;
      for (let s = 1; s <= curveSteps; s++) {
        const u = s / curveSteps;
        const m = 1 - u;
        pushPt(
          m * m * x0 + 2 * m * u * x1 + u * u * x2,
          m * m * y0 + 2 * m * u * y1 + u * u * y2
        );
      }
      curX = x2;
      curY = y2;
    } else if (cmd === 'C' || cmd === 'c') {
      const x1r = num();
      const y1r = num();
      const x2r = num();
      const y2r = num();
      const x3r = num();
      const y3r = num();
      const x0 = curX;
      const y0 = curY;
      const x1 = cmd === 'c' ? x0 + x1r : x1r;
      const y1 = cmd === 'c' ? y0 + y1r : y1r;
      const x2 = cmd === 'c' ? x0 + x2r : x2r;
      const y2 = cmd === 'c' ? y0 + y2r : y2r;
      const x3 = cmd === 'c' ? x0 + x3r : x3r;
      const y3 = cmd === 'c' ? y0 + y3r : y3r;
      for (let s = 1; s <= curveSteps; s++) {
        const u = s / curveSteps;
        const m = 1 - u;
        pushPt(
          m * m * m * x0 + 3 * m * m * u * x1 + 3 * m * u * u * x2 + u * u * u * x3,
          m * m * m * y0 + 3 * m * m * u * y1 + 3 * m * u * u * y2 + u * u * u * y3
        );
      }
      curX = x3;
      curY = y3;
    } else if (cmd === 'A' || cmd === 'a') {
      const rx = Math.abs(num());
      const ry = Math.abs(num());
      const xRot = (num() * Math.PI) / 180;
      const largeArc = num() !== 0;
      const sweep = num() !== 0;
      const exr = num();
      const eyr = num();
      const ex = cmd === 'a' ? curX + exr : exr;
      const ey = cmd === 'a' ? curY + eyr : eyr;

      if (rx < 1e-4 || ry < 1e-4) {
        pushPt(ex, ey);
      } else {
        // Standard SVG endpoint-to-center arc parameterization
        const dx2 = (curX - ex) / 2;
        const dy2 = (curY - ey) / 2;
        const cosA = Math.cos(xRot);
        const sinA = Math.sin(xRot);
        const x1p = cosA * dx2 + sinA * dy2;
        const y1p = -sinA * dx2 + cosA * dy2;
        let rxSq = rx * rx;
        let rySq = ry * ry;
        const x1pSq = x1p * x1p;
        const y1pSq = y1p * y1p;
        const lambda = x1pSq / rxSq + y1pSq / rySq;
        let rxEff = rx;
        let ryEff = ry;
        if (lambda > 1) {
          const s = Math.sqrt(lambda);
          rxEff *= s;
          ryEff *= s;
          rxSq = rxEff * rxEff;
          rySq = ryEff * ryEff;
        }
        const sign = largeArc === sweep ? -1 : 1;
        const denom = rxSq * y1pSq + rySq * x1pSq;
        const numVal = Math.max(0, rxSq * rySq - denom);
        const coef = sign * Math.sqrt(numVal / Math.max(1e-8, denom));
        const cxp = (coef * (rxEff * y1p)) / ryEff;
        const cyp = (coef * (-ryEff * x1p)) / rxEff;
        const cx = cosA * cxp - sinA * cyp + (curX + ex) / 2;
        const cy = sinA * cxp + cosA * cyp + (curY + ey) / 2;

        const vecAngle = (ux: number, uy: number, vx: number, vy: number) => {
          const dot = ux * vx + uy * vy;
          const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
          const ratio = clamp(dot / Math.max(1e-8, len), -1, 1);
          const ang = Math.acos(ratio);
          return ux * vy - uy * vx < 0 ? -ang : ang;
        };
        const ux = (x1p - cxp) / rxEff;
        const uy = (y1p - cyp) / ryEff;
        const vx = (-x1p - cxp) / rxEff;
        const vy = (-y1p - cyp) / ryEff;
        const theta1 = vecAngle(1, 0, ux, uy);
        let dTheta = vecAngle(ux, uy, vx, vy);
        if (!sweep && dTheta > 0) dTheta -= Math.PI * 2;
        if (sweep && dTheta < 0) dTheta += Math.PI * 2;

        const segs = Math.max(curveSteps, Math.ceil((Math.abs(dTheta) / (Math.PI / 2)) * 6));
        for (let s = 1; s <= segs; s++) {
          const ang = theta1 + (dTheta * s) / segs;
          const xArc = rxEff * Math.cos(ang);
          const yArc = ryEff * Math.sin(ang);
          pushPt(cosA * xArc - sinA * yArc + cx, sinA * xArc + cosA * yArc + cy);
        }
      }
      curX = ex;
      curY = ey;
    } else {
      i++;
    }
  }

  if (curPts.length > 0) {
    subpaths.push({ pts: curPts, closed: false });
  }

  return subpaths.map((sp) => projectPolygonPathD(sp.pts, roomSize, sp.closed)).join(' ');
}

export function getUnifiedFloorCanonicalContour(
  shape: DioramaRoomShape,
  leftX: number,
  rightX: number,
  topY: number,
  botY: number
): Array<[number, number]> {
  if (shape === 'RECT') {
    return [
      [leftX, topY],
      [rightX, topY],
      [rightX, botY],
      [leftX, botY],
    ];
  }

  if (shape === 'OCTAGON') {
    const cBack = 76;
    const cFront = 92;
    return [
      [leftX + cBack, topY],
      [rightX - cBack, topY],
      [rightX, topY + cBack * 0.85],
      [rightX, botY - cFront * 0.85],
      [rightX - cFront, botY],
      [leftX + cFront, botY],
      [leftX, botY - cFront * 0.85],
      [leftX, topY + cBack * 0.85],
    ];
  }

  const rBack = 58;
  const rFront = 84;
  const pts: Array<[number, number]> = [];
  const addArc = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    a0: number,
    a1: number
  ) => {
    for (let i = 0; i <= 5; i++) {
      const a = lerp(a0, a1, i / 5);
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
  };
  addArc(leftX + rBack, topY + rBack, rBack, rBack * 0.85, Math.PI, Math.PI * 1.5);
  addArc(rightX - rBack, topY + rBack, rBack, rBack * 0.85, Math.PI * 1.5, Math.PI * 2);
  addArc(rightX - rFront, botY - rFront, rFront, rFront * 0.82, 0, Math.PI / 2);
  addArc(leftX + rFront, botY - rFront, rFront, rFront * 0.82, Math.PI / 2, Math.PI);
  return pts;
}

export function buildUnifiedFloorPaths(
  shape: DioramaRoomShape,
  roomSize: DioramaRoomSize
) {
  const b = getRoomBounds(roomSize);
  const fullContour = getUnifiedFloorCanonicalContour(
    shape,
    b.canonLeftX,
    b.canonRightX,
    b.canonTopY,
    b.canonBotY
  );
  const diningContour = b.isCustomLayout
    ? fullContour
    : getUnifiedFloorCanonicalContour(
        shape,
        b.diningLeftX,
        b.diningRightX,
        b.canonTopY,
        b.canonBotY
      );
  const kitchenContour = b.isCustomLayout
    ? sampleProjectedRoundedRectPts(
        b.kitchenLeftX,
        b.kitchenTopY ?? b.canonTopY,
        Math.max(80, b.kitchenRightX - b.kitchenLeftX),
        Math.max(120, (b.kitchenBotY ?? b.canonBotY) - (b.kitchenTopY ?? b.canonTopY)),
        22,
        (x, y) => {
          const p = projectFloor(x, y, roomSize);
          return [p.x, p.y];
        }
      )
    : getUnifiedFloorCanonicalContour(
        shape,
        b.kitchenLeftX,
        b.kitchenRightX,
        b.canonTopY,
        b.canonBotY
      );

  const projectedFull = fullContour.map(([x, y]) => projectFloor(x, y, roomSize));
  const midY = (b.backFloorY + b.frontFloorY) * 0.56;
  const frontEdgePts = projectedFull.filter((pt) => pt.y >= midY);
  const orderedFront = [...frontEdgePts].sort((a, bPt) => a.x - bPt.x);
  const plinthDepth = 30;
  const plinthTopPath =
    orderedFront.length >= 2
      ? orderedFront
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ') +
        ' ' +
        [...orderedFront]
          .reverse()
          .map((p) => `L ${p.x.toFixed(1)} ${(p.y + plinthDepth).toFixed(1)}`)
          .join(' ') +
        ' Z'
      : '';

  const plinthRimPath =
    orderedFront.length >= 2
      ? orderedFront
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ')
      : '';

  return {
    fullClipD: projectPolygonPathD(fullContour, roomSize),
    diningClipD: projectPolygonPathD(diningContour, roomSize),
    kitchenClipD: b.isCustomLayout
      ? ptsToSvgPathD(kitchenContour as Array<[number, number]>)
      : projectPolygonPathD(kitchenContour as Array<[number, number]>, roomSize),
    plinthBodyD: plinthTopPath,
    plinthRimD: plinthRimPath,
    projectedFull,
  };
}

export function getPerspectiveSideBias(projectedX: number): number {
  return clamp((720 - projectedX) / 560, -1, 1);
}

/**
 * Builds true 3D-perspective room-box walls tailored to roomShape & tallWall:
 * - Substantially taller back & side walls with rich architectural headroom
 * - Flush chamfered back corner walls on OCTAGON & TERRACE shapes (zero gaps!)
 */
export function buildDioramaWallGeometry(
  tallWall: boolean,
  roomSize: DioramaRoomSize = 'STANDARD',
  roomShape: DioramaRoomShape = 'RECT'
) {
  const b = getRoomBounds(roomSize);
  const wallTopY = tallWall ? Math.round(b.backFloorY - 620) : Math.round(b.backFloorY - 220);
  const rimTopY = wallTopY - 14;
  // Side walls rise above the top of the viewport so indoor walls fill the full screen cleanly
  const frontTopY = tallWall
    ? b.frontFloorY - (roomSize === 'EXPANDED' ? 1060 : 1020)
    : b.frontFloorY - 250;

  const backCornerInset = roomShape === 'OCTAGON' ? 76 : roomShape === 'TERRACE' ? 42 : 0;
  const sideCornerDrop = roomShape === 'OCTAGON' ? 64 : roomShape === 'TERRACE' ? 38 : 0;
  const frontCornerInset = roomShape === 'OCTAGON' ? 92 : roomShape === 'TERRACE' ? 54 : 0;

  const floorBackLeft = projectFloor(b.canonLeftX + backCornerInset, b.canonTopY, roomSize);
  const floorBackRight = projectFloor(b.canonRightX - backCornerInset, b.canonTopY, roomSize);
  const floorSideBackLeft = projectFloor(b.canonLeftX, b.canonTopY + sideCornerDrop, roomSize);
  const floorSideBackRight = projectFloor(b.canonRightX, b.canonTopY + sideCornerDrop, roomSize);

  const floorFrontLeft = projectFloor(b.canonLeftX, b.canonBotY - frontCornerInset * 0.72, roomSize);
  const floorFrontRight = projectFloor(b.canonRightX, b.canonBotY - frontCornerInset * 0.72, roomSize);

  const flareBack = tallWall ? 96 : 42;
  const flareFront = tallWall ? 132 : 58;
  const backTopLeft = { x: floorBackLeft.x - flareBack * 0.7, y: wallTopY };
  const backTopRight = { x: floorBackRight.x + flareBack * 0.7, y: wallTopY };

  const sideBackTopLeft = {
    x: floorSideBackLeft.x - flareBack,
    y: lerp(wallTopY, frontTopY, 0.06),
  };
  const sideBackTopRight = {
    x: floorSideBackRight.x + flareBack,
    y: lerp(wallTopY, frontTopY, 0.06),
  };

  const frontTopLeft = { x: floorFrontLeft.x - flareFront, y: frontTopY };
  const frontTopRight = { x: floorFrontRight.x + flareFront, y: frontTopY };

  const wainscotRatio = tallWall ? 0.095 : 0.24;
  const backWainscotLeft = {
    x: lerp(floorBackLeft.x, backTopLeft.x, wainscotRatio),
    y: lerp(floorBackLeft.y, backTopLeft.y, wainscotRatio),
  };
  const backWainscotRight = {
    x: lerp(floorBackRight.x, backTopRight.x, wainscotRatio),
    y: lerp(floorBackRight.y, backTopRight.y, wainscotRatio),
  };
  const sideBackWainscotLeft = {
    x: lerp(floorSideBackLeft.x, sideBackTopLeft.x, wainscotRatio),
    y: lerp(floorSideBackLeft.y, sideBackTopLeft.y, wainscotRatio),
  };
  const sideBackWainscotRight = {
    x: lerp(floorSideBackRight.x, sideBackTopRight.x, wainscotRatio),
    y: lerp(floorSideBackRight.y, sideBackTopRight.y, wainscotRatio),
  };
  const frontWainscotLeft = {
    x: lerp(floorFrontLeft.x, frontTopLeft.x, wainscotRatio),
    y: lerp(floorFrontLeft.y, frontTopLeft.y, wainscotRatio),
  };
  const frontWainscotRight = {
    x: lerp(floorFrontRight.x, frontTopRight.x, wainscotRatio),
    y: lerp(floorFrontRight.y, frontTopRight.y, wainscotRatio),
  };

  return {
    wallTopY,
    rimTopY,
    frontTopY,
    hasChamferCorners: backCornerInset > 0,
    floorBackLeft,
    floorBackRight,
    floorSideBackLeft,
    floorSideBackRight,
    floorFrontLeft,
    floorFrontRight,
    backTopLeft,
    backTopRight,
    sideBackTopLeft,
    sideBackTopRight,
    frontTopLeft,
    frontTopRight,
    backWainscotLeft,
    backWainscotRight,
    sideBackWainscotLeft,
    sideBackWainscotRight,
    frontWainscotLeft,
    frontWainscotRight,
  };
}

export interface DioramaRoomOuterBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

/**
 * Playable projected framing bounds of the room box (floor + architectural wall band + plinth)
 * so camera viewBox and pan targets stay tightly framed while taller indoor walls fill the viewport.
 */
export function getDioramaRoomOuterBounds(
  roomSize: DioramaRoomSize = 'STANDARD',
  tallWall = true
): DioramaRoomOuterBounds {
  const b = getRoomBounds(roomSize);
  const plinthDepth = 30;
  const frameFlareX = tallWall ? 82 : 54;
  const frameWallBandH = tallWall ? 324 : 210;
  const floorFrontLeft = projectFloor(b.canonLeftX, b.canonBotY, roomSize);
  const floorFrontRight = projectFloor(b.canonRightX, b.canonBotY, roomSize);
  const minX = floorFrontLeft.x - frameFlareX;
  const maxX = floorFrontRight.x + frameFlareX;
  const minY = Math.round(b.backFloorY - frameWallBandH);
  const maxY = b.frontFloorY + plinthDepth;
  const width = maxX - minX;
  const height = maxY - minY;
  return {
    minX,
    maxX,
    minY,
    maxY,
    width,
    height,
    centerX: (minX + maxX) * 0.5,
    centerY: (minY + maxY) * 0.5,
  };
}

export type LocalPerspectiveProjector = (lx: number, ly: number) => [number, number];

/**
 * Maps a table-local canonical coordinate (lx, ly) into the table's local SVG space
 * (inside transform="translate(p.x, p.y) scale(p.scale)") using exact 1-point floor projection.
 */
export function createTableLocalProjector(
  slotX: number,
  slotY: number,
  anchor: ProjectedPoint,
  roomSize: DioramaRoomSize
): LocalPerspectiveProjector {
  const invScale = 1 / Math.max(0.05, anchor.scale);
  return (lx: number, ly: number): [number, number] => {
    const pt = projectFloor(slotX + lx, slotY + ly, roomSize);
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

