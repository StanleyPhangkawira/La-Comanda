/**
 * Core 2D polygon geometry primitives extracted from `polygonBoolean2d.ts`
 * so every module stays focused and below 450 lines.
 */

export type PolyPoint = [number, number];

export interface PolygonRegion {
  contour: PolyPoint[];
  holes?: PolyPoint[][];
}

const COORD_SNAP = 100;

export function roundSnap2d(v: number): number {
  const r = Math.round(v * COORD_SNAP) / COORD_SNAP;
  return Object.is(r, -0) ? 0 : r;
}

export function rectToContour(left: number, top: number, right: number, bot: number): PolyPoint[] {
  return [
    [left, top],
    [right, top],
    [right, bot],
    [left, bot],
  ];
}

export function computePolygonBounds(contour: ReadonlyArray<readonly [number, number]>): {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
} {
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  for (const [x, y] of contour) {
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  }
  if (!Number.isFinite(left)) {
    return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0, centerX: 0, centerY: 0 };
  }
  const width = Math.max(0, right - left);
  const height = Math.max(0, bottom - top);
  return {
    left,
    right,
    top,
    bottom,
    width,
    height,
    centerX: (left + right) * 0.5,
    centerY: (top + bottom) * 0.5,
  };
}

/** Signed area in Y-down coords (> 0 means clockwise outer loop, < 0 means CCW hole). */
export function polygonSignedArea(ring: ReadonlyArray<readonly [number, number]>): number {
  let sum = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[(i + 1) % n];
    sum += x0 * y1 - x1 * y0;
  }
  return sum * 0.5;
}

export function ensureRingOrientation(ring: PolyPoint[], clockwise: boolean): PolyPoint[] {
  const area = polygonSignedArea(ring);
  if ((clockwise && area < 0) || (!clockwise && area > 0)) {
    return [...ring].reverse().map(([x, y]) => [x, y]);
  }
  return ring.map(([x, y]) => [x, y]);
}

export function simplifyPolygonRing(ring: ReadonlyArray<readonly [number, number]>): PolyPoint[] {
  if (ring.length < 3) return [];
  const dedup: PolyPoint[] = [];
  for (const pt of ring) {
    const x = roundSnap2d(pt[0]);
    const y = roundSnap2d(pt[1]);
    const prev = dedup[dedup.length - 1];
    if (!prev || Math.hypot(x - prev[0], y - prev[1]) > 0.05) {
      dedup.push([x, y]);
    }
  }
  if (dedup.length > 1) {
    const first = dedup[0];
    const last = dedup[dedup.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= 0.05) {
      dedup.pop();
    }
  }
  if (dedup.length < 3) return [];

  const out: PolyPoint[] = [];
  const n = dedup.length;
  for (let i = 0; i < n; i++) {
    const prev = dedup[(i - 1 + n) % n];
    const curr = dedup[i];
    const next = dedup[(i + 1) % n];
    const dx1 = curr[0] - prev[0];
    const dy1 = curr[1] - prev[1];
    const dx2 = next[0] - curr[0];
    const dy2 = next[1] - curr[1];
    const len1 = Math.hypot(dx1, dy1);
    const len2 = Math.hypot(dx2, dy2);
    if (len1 < 0.05 || len2 < 0.05) continue;
    const cross = Math.abs((dx1 * dy2 - dy1 * dx2) / (len1 * len2));
    if (cross > 1e-3) {
      out.push(curr);
    }
  }
  return out.length >= 3 ? out : dedup;
}

export function isPointInRing(x: number, y: number, ring: ReadonlyArray<readonly [number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isPointInPolygonRegion(x: number, y: number, region: PolygonRegion): boolean {
  if (!isPointInRing(x, y, region.contour)) return false;
  if (region.holes) {
    for (const h of region.holes) {
      if (isPointInRing(x, y, h)) return false;
    }
  }
  return true;
}

/** Samples safe column positions strictly inside a non-convex floor polygon (avoiding holes & outer cutouts). */
export function sampleInteriorColumnPoints(
  contour: ReadonlyArray<readonly [number, number]>,
  holes: ReadonlyArray<ReadonlyArray<readonly [number, number]>> | undefined,
  inset = 18
): PolyPoint[] {
  const b = computePolygonBounds(contour);
  if (b.width < 48 || b.height < 48) return [];
  const region: PolygonRegion = {
    contour: contour.map(([x, y]) => [x, y]),
    holes: holes?.map((h) => h.map(([x, y]) => [x, y])),
  };
  const candidates: PolyPoint[] = [];
  const stepX = Math.max(96, Math.min(260, (b.width - inset * 2) / 2));
  const stepY = Math.max(96, Math.min(240, (b.height - inset * 2) / 2));
  for (let x = b.left + inset; x <= b.right - inset + 1; x += stepX) {
    for (let y = b.top + inset; y <= b.bottom - inset + 1; y += stepY) {
      const rx = Math.round(x);
      const ry = Math.round(y);
      const allOffsetsInside =
        isPointInPolygonRegion(rx, ry, region) &&
        isPointInPolygonRegion(rx - 8, ry, region) &&
        isPointInPolygonRegion(rx + 8, ry, region) &&
        isPointInPolygonRegion(rx, ry - 8, region) &&
        isPointInPolygonRegion(rx, ry + 8, region);
      if (allOffsetsInside) {
        candidates.push([rx, ry]);
      }
    }
  }
  if (candidates.length === 0 && isPointInPolygonRegion(b.centerX, b.centerY, region)) {
    candidates.push([Math.round(b.centerX), Math.round(b.centerY)]);
  }
  return candidates;
}
