export interface Pt2D {
  x: number;
  y: number;
}

export interface HoverTrapezoidZones {
  centerPts: string;
  topPts: string;
  bottomPts: string;
  leftPts: string;
  rightPts: string;
}

function ptsToAttr(pts: readonly Pt2D[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

function offsetCornerAlongEdges(
  corner: Pt2D,
  adjA: Pt2D,
  adjB: Pt2D,
  distA: number,
  distB: number
): Pt2D {
  const ax = adjA.x - corner.x;
  const ay = adjA.y - corner.y;
  const aLen = Math.hypot(ax, ay);
  const bx = adjB.x - corner.x;
  const by = adjB.y - corner.y;
  const bLen = Math.hypot(bx, by);
  const dxA = aLen > 1e-3 ? (ax / aLen) * Math.min(distA, aLen * 0.28) : 0;
  const dyA = aLen > 1e-3 ? (ay / aLen) * Math.min(distA, aLen * 0.28) : 0;
  const dxB = bLen > 1e-3 ? (bx / bLen) * Math.min(distB, bLen * 0.28) : 0;
  const dyB = bLen > 1e-3 ? (by / bLen) * Math.min(distB, bLen * 0.28) : 0;
  return { x: corner.x + dxA + dxB, y: corner.y + dyA + dyB };
}

/**
 * Splits a 3D-projected quad `(cBL, cBR, cTR, cTL)` into 5 seamless, unstretched hover zones:
 * - Fixed-pixel outer pad (`outerPadPx`) and fixed-pixel inner inset (`innerInsetPx`) so the
 *   edge hover band has uniform thickness regardless of object width/height aspect ratio.
 */
export function buildHoverTrapezoidZones(
  cBL: Pt2D,
  cBR: Pt2D,
  cTR: Pt2D,
  cTL: Pt2D,
  outerPadPx = 16,
  innerInsetPx = 22
): HoverTrapezoidZones {
  // Inner corners: fixed pixel inset along both adjacent edges (clamped to 28% on tiny objects)
  const iBL = offsetCornerAlongEdges(cBL, cBR, cTL, innerInsetPx, innerInsetPx);
  const iBR = offsetCornerAlongEdges(cBR, cBL, cTR, innerInsetPx, innerInsetPx);
  const iTR = offsetCornerAlongEdges(cTR, cTL, cBR, innerInsetPx, innerInsetPx);
  const iTL = offsetCornerAlongEdges(cTL, cTR, cBL, innerInsetPx, innerInsetPx);

  // Outer corners: fixed pixel expansion outward along both adjacent edges
  const oBL = offsetCornerAlongEdges(cBL, cBR, cTL, -outerPadPx, -outerPadPx);
  const oBR = offsetCornerAlongEdges(cBR, cBL, cTR, -outerPadPx, -outerPadPx);
  const oTR = offsetCornerAlongEdges(cTR, cTL, cBR, -outerPadPx, -outerPadPx);
  const oTL = offsetCornerAlongEdges(cTL, cTR, cBL, -outerPadPx, -outerPadPx);

  return {
    centerPts: ptsToAttr([iBL, iBR, iTR, iTL]),
    topPts: ptsToAttr([oTL, oTR, iTR, iTL]),
    bottomPts: ptsToAttr([iBL, iBR, oBR, oBL]),
    leftPts: ptsToAttr([oBL, iBL, iTL, oTL]),
    rightPts: ptsToAttr([iBR, oBR, oTR, iTR]),
  };
}
