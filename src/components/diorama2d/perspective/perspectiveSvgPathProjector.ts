import { DioramaRoomSize } from './perspectiveTypes';
import { clamp, projectPolygonPathD, ProjectionOverrides } from './perspectiveMath';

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
  curveSteps = 7,
  env?: ProjectionOverrides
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

  return subpaths.map((sp) => projectPolygonPathD(sp.pts, roomSize, sp.closed, env)).join(' ');
}
