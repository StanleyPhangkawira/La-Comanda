/**
 * Deterministic 2D planar polygon boolean engine (`unionRegionIntoList`, `subtractRegionFromList`)
 * built on `polygonGeometryHelpers.ts`.
 */
import {
  computePolygonBounds,
  ensureRingOrientation,
  isPointInPolygonRegion,
  isPointInRing,
  polygonSignedArea,
  PolygonRegion,
  PolyPoint,
  rectToContour,
  roundSnap2d,
  sampleInteriorColumnPoints,
  simplifyPolygonRing,
} from './polygonGeometryHelpers';

export {
  computePolygonBounds,
  ensureRingOrientation,
  isPointInPolygonRegion,
  isPointInRing,
  polygonSignedArea,
  type PolygonRegion,
  type PolyPoint,
  rectToContour,
  sampleInteriorColumnPoints,
  simplifyPolygonRing,
};

const EPS = 1e-4;

function ptKey(x: number, y: number): string {
  return `${Math.round(x * 20)}:${Math.round(y * 20)}`;
}

interface Seg2D {
  ax: number;
  ay: number;
  bx: number;
  by: number;
}

function regionToSegs(region: PolygonRegion, flip = false): Seg2D[] {
  const segs: Seg2D[] = [];
  const pushRing = (ring: PolyPoint[], cw: boolean) => {
    const oriented = ensureRingOrientation(ring, flip ? !cw : cw);
    for (let i = 0; i < oriented.length; i++) {
      const [ax, ay] = oriented[i];
      const [bx, by] = oriented[(i + 1) % oriented.length];
      if (Math.hypot(bx - ax, by - ay) > 0.05) {
        segs.push({ ax, ay, bx, by });
      }
    }
  };
  pushRing(region.contour, true);
  if (region.holes) {
    for (const h of region.holes) pushRing(h, false);
  }
  return segs;
}

function splitSegAgainstList(seg: Seg2D, others: readonly Seg2D[]): Seg2D[] {
  const ts: number[] = [0, 1];
  const dx = seg.bx - seg.ax;
  const dy = seg.by - seg.ay;
  const segLenSq = dx * dx + dy * dy;
  if (segLenSq < EPS) return [];

  for (const o of others) {
    const odx = o.bx - o.ax;
    const ody = o.by - o.ay;
    const denom = dx * ody - dy * odx;
    if (Math.abs(denom) > 1e-6) {
      const t = ((o.ax - seg.ax) * ody - (o.ay - seg.ay) * odx) / denom;
      const u = ((o.ax - seg.ax) * dy - (o.ay - seg.ay) * dx) / denom;
      if (t > EPS && t < 1 - EPS && u >= -EPS && u <= 1 + EPS) {
        ts.push(t);
      }
    } else {
      const cross = Math.abs((o.ax - seg.ax) * dy - (o.ay - seg.ay) * dx) / Math.sqrt(segLenSq);
      if (cross < 0.05) {
        for (const [px, py] of [
          [o.ax, o.ay],
          [o.bx, o.by],
        ]) {
          const t = ((px - seg.ax) * dx + (py - seg.ay) * dy) / segLenSq;
          if (t > EPS && t < 1 - EPS) ts.push(t);
        }
      }
    }
  }

  ts.sort((a, b) => a - b);
  const uniq: number[] = [ts[0]];
  for (let i = 1; i < ts.length; i++) {
    if (ts[i] - uniq[uniq.length - 1] > 1e-4) uniq.push(ts[i]);
  }
  if (uniq[uniq.length - 1] < 1 - 1e-4) uniq[uniq.length - 1] = 1;

  const out: Seg2D[] = [];
  for (let i = 0; i < uniq.length - 1; i++) {
    const t0 = uniq[i];
    const t1 = uniq[i + 1];
    const ax = roundSnap2d(seg.ax + dx * t0);
    const ay = roundSnap2d(seg.ay + dy * t0);
    const bx = roundSnap2d(seg.ax + dx * t1);
    const by = roundSnap2d(seg.ay + dy * t1);
    if (Math.hypot(bx - ax, by - ay) > 0.05) {
      out.push({ ax, ay, bx, by });
    }
  }
  return out;
}

function findCollinearMatch(seg: Seg2D, others: readonly Seg2D[]): 'SAME' | 'OPP' | null {
  const mx = (seg.ax + seg.bx) * 0.5;
  const my = (seg.ay + seg.by) * 0.5;
  const sdx = seg.bx - seg.ax;
  const sdy = seg.by - seg.ay;
  const sLen = Math.hypot(sdx, sdy);
  if (sLen < 0.05) return null;

  for (const o of others) {
    const odx = o.bx - o.ax;
    const ody = o.by - o.ay;
    const oLenSq = odx * odx + ody * ody;
    if (oLenSq < 1e-4) continue;
    const oLen = Math.sqrt(oLenSq);
    const dirDot = (sdx * odx + sdy * ody) / (sLen * oLen);
    if (Math.abs(dirDot) < 0.999) continue;
    const t = ((mx - o.ax) * odx + (my - o.ay) * ody) / oLenSq;
    if (t < -0.01 || t > 1.01) continue;
    const px = o.ax + odx * t;
    const py = o.ay + ody * t;
    if (Math.hypot(mx - px, my - py) <= 0.08) {
      return dirDot > 0 ? 'SAME' : 'OPP';
    }
  }
  return null;
}

function stitchSegmentsToRegions(segs: readonly Seg2D[]): PolygonRegion[] {
  if (segs.length < 3) return [];
  const unused = new Set<number>(segs.map((_, i) => i));
  const outByStart = new Map<string, number[]>();
  segs.forEach((s, idx) => {
    const k = ptKey(s.ax, s.ay);
    const list = outByStart.get(k) ?? [];
    list.push(idx);
    outByStart.set(k, list);
  });

  const loops: PolyPoint[][] = [];
  for (let startIdx = 0; startIdx < segs.length; startIdx++) {
    if (!unused.has(startIdx)) continue;
    const ring: PolyPoint[] = [];
    let currIdx = startIdx;
    let guard = segs.length + 4;
    while (guard-- > 0 && unused.has(currIdx)) {
      unused.delete(currIdx);
      const s = segs[currIdx];
      ring.push([s.ax, s.ay]);
      const endKey = ptKey(s.bx, s.by);
      if (endKey === ptKey(segs[startIdx].ax, segs[startIdx].ay) && ring.length >= 3) {
        break;
      }
      const candidates = (outByStart.get(endKey) ?? []).filter((idx) => unused.has(idx));
      if (candidates.length === 0) break;
      if (candidates.length === 1) {
        currIdx = candidates[0];
        continue;
      }
      const backAngle = Math.atan2(s.ay - s.by, s.ax - s.bx);
      let bestIdx = candidates[0];
      let bestDelta = Infinity;
      for (const cIdx of candidates) {
        const cs = segs[cIdx];
        const outAngle = Math.atan2(cs.by - cs.ay, cs.bx - cs.ax);
        let delta = backAngle - outAngle;
        while (delta <= 0) delta += Math.PI * 2;
        if (delta < bestDelta) {
          bestDelta = delta;
          bestIdx = cIdx;
        }
      }
      currIdx = bestIdx;
    }
    const clean = simplifyPolygonRing(ring);
    if (clean.length >= 3 && Math.abs(polygonSignedArea(clean)) > 16) {
      loops.push(clean);
    }
  }

  const outers: Array<{ contour: PolyPoint[]; area: number; holes: PolyPoint[][] }> = [];
  const holes: PolyPoint[][] = [];
  for (const loop of loops) {
    const area = polygonSignedArea(loop);
    if (area > 0) outers.push({ contour: loop, area, holes: [] });
    else holes.push(loop);
  }
  outers.sort((a, b) => a.area - b.area);
  for (const hole of holes) {
    const testPt = hole[0];
    const host = outers.find((o) => isPointInRing(testPt[0], testPt[1], o.contour));
    if (host) host.holes.push(hole);
  }
  return outers.map((o) =>
    o.holes.length > 0 ? { contour: o.contour, holes: o.holes } : { contour: o.contour }
  );
}

function booleanPair(regA: PolygonRegion, regB: PolygonRegion, op: 'UNION' | 'SUBTRACT'): PolygonRegion[] {
  const segsA = regionToSegs(regA, false);
  const segsB = regionToSegs(regB, false);
  const splitA = segsA.flatMap((s) => splitSegAgainstList(s, segsB));
  const splitB = segsB.flatMap((s) => splitSegAgainstList(s, segsA));
  const kept: Seg2D[] = [];

  for (const s of splitA) {
    const col = findCollinearMatch(s, splitB);
    if (col === 'SAME') {
      if (op === 'UNION') kept.push(s);
    } else if (col === 'OPP') {
      if (op === 'SUBTRACT') kept.push(s);
    } else {
      const mx = (s.ax + s.bx) * 0.5;
      const my = (s.ay + s.by) * 0.5;
      if (!isPointInPolygonRegion(mx, my, regB)) kept.push(s);
    }
  }

  for (const s of splitB) {
    const col = findCollinearMatch(s, splitA);
    if (col !== null) continue;
    const mx = (s.ax + s.bx) * 0.5;
    const my = (s.ay + s.by) * 0.5;
    const inA = isPointInPolygonRegion(mx, my, regA);
    if (op === 'UNION' && !inA) {
      kept.push(s);
    } else if (op === 'SUBTRACT' && inA) {
      kept.push({ ax: s.bx, ay: s.by, bx: s.ax, by: s.ay });
    }
  }

  return stitchSegmentsToRegions(kept);
}

/** Merges `addition` into an array of disjoint `PolygonRegion`s, fusing any touching/overlapping shapes. */
export function unionRegionIntoList(
  regions: readonly PolygonRegion[],
  addition: PolygonRegion
): PolygonRegion[] {
  let acc: PolygonRegion = {
    contour: ensureRingOrientation(addition.contour, true),
    ...(addition.holes?.length
      ? { holes: addition.holes.map((h) => ensureRingOrientation(h, false)) }
      : {}),
  };
  const untouched: PolygonRegion[] = [];
  const addBounds = computePolygonBounds(acc.contour);

  for (const r of regions) {
    const rb = computePolygonBounds(r.contour);
    if (
      rb.right < addBounds.left - 0.5 ||
      rb.left > addBounds.right + 0.5 ||
      rb.bottom < addBounds.top - 0.5 ||
      rb.top > addBounds.bottom + 0.5
    ) {
      untouched.push(r);
      continue;
    }
    const merged = booleanPair(r, acc, 'UNION');
    if (merged.length === 1) {
      acc = merged[0];
    } else {
      untouched.push(r);
    }
  }
  return [...untouched, acc];
}

/** Subtracts `cutter` from every overlapping `PolygonRegion`, supporting holes and bridge splits. */
export function subtractRegionFromList(
  regions: readonly PolygonRegion[],
  cutter: PolygonRegion
): PolygonRegion[] {
  const cutBounds = computePolygonBounds(cutter.contour);
  const out: PolygonRegion[] = [];
  for (const r of regions) {
    const rb = computePolygonBounds(r.contour);
    if (
      rb.right < cutBounds.left - 0.5 ||
      rb.left > cutBounds.right + 0.5 ||
      rb.bottom < cutBounds.top - 0.5 ||
      rb.top > cutBounds.bottom + 0.5
    ) {
      out.push(r);
      continue;
    }
    out.push(...booleanPair(r, cutter, 'SUBTRACT'));
  }
  return out;
}
