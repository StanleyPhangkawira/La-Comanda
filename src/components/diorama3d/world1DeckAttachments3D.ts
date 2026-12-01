import * as THREE from 'three';
import type { RoomElevationZone } from '../../utils/roomCustomizationTypes';
import type { DeckBridgeStair, DeckEdgeSide, EdgeIntervalGap } from '../../utils/editor/cozyContextRules';
import { splitEdgeInterval } from '../../engine/topology/floorZoneGraphBuilder';
import { createExperimentalPbrFactory } from './experimental/experimentalPbrMaterials';

export function addSmartStairFlight(params: {
  zoneGrp: THREE.Group;
  f: ReturnType<typeof createExperimentalPbrFactory>;
  w: number;
  d: number;
  h: number;
  side: DeckEdgeSide;
  treadMat: THREE.Material;
  railMat: THREE.Material;
}) {
  const { zoneGrp, f, w, d, h, side, treadMat, railMat } = params;
  const alongSpan = side === 'front' || side === 'back' ? w : d;
  const stepW = Math.min(116, Math.max(64, alongSpan * 0.42));
  const steps = Math.max(2, Math.min(10, Math.round(h / 18)));
  const treadDepth = h > 120 ? 18 : 16;

  const flightGrp = new THREE.Group();
  if (side === 'front') {
    flightGrp.position.set(0, 0, d * 0.5);
  } else if (side === 'back') {
    flightGrp.position.set(0, 0, -d * 0.5);
    flightGrp.rotation.y = Math.PI;
  } else if (side === 'right') {
    flightGrp.position.set(w * 0.5, 0, 0);
    flightGrp.rotation.y = Math.PI / 2;
  } else {
    flightGrp.position.set(-w * 0.5, 0, 0);
    flightGrp.rotation.y = -Math.PI / 2;
  }

  for (let s = 0; s < steps; s++) {
    const sh = h * ((steps - s) / (steps + 0.35));
    const stepThick = h > 112 ? 12 : sh;
    const stepCenterY = h > 112 ? sh - stepThick * 0.5 : sh * 0.5;
    flightGrp.add(
      f.box(stepW, stepThick, treadDepth, treadMat, 0, stepCenterY, treadDepth * 0.5 + s * treadDepth)
    );
  }
  if (h > 48) {
    const runLen = steps * treadDepth;
    const stringerLen = Math.hypot(runLen, h);
    const pitch = Math.atan2(h, runLen);
    for (const sx of [-stepW * 0.5 - 3, stepW * 0.5 + 3]) {
      const rail = f.box(4.5, 6, stringerLen, railMat, sx, h * 0.5 + 26, runLen * 0.5);
      rail.rotation.x = pitch;
      flightGrp.add(rail);
      flightGrp.add(f.cyl(3, 3, 28, 8, railMat, sx, 14, runLen - 4));
    }
  }
  zoneGrp.add(flightGrp);
}

export function addDeckBridgeStairFlight(params: {
  zoneGrp: THREE.Group;
  f: ReturnType<typeof createExperimentalPbrFactory>;
  z: RoomElevationZone;
  bridge: DeckBridgeStair;
  treadMat: THREE.Material;
  railMat: THREE.Material;
}) {
  const { zoneGrp, f, z, bridge, treadMat, railMat } = params;
  const deltaH = Math.max(12, bridge.toElev - bridge.fromElev);
  const steps = Math.max(2, Math.min(6, Math.round(deltaH / 18)));
  const treadDepth = 16;
  const flightGrp = new THREE.Group();
  const offsetAlong =
    bridge.side === 'front' || bridge.side === 'back'
      ? bridge.centerAlong - z.x
      : bridge.centerAlong - z.y;

  if (bridge.side === 'front') {
    flightGrp.position.set(offsetAlong, bridge.fromElev, z.d * 0.5);
  } else if (bridge.side === 'back') {
    flightGrp.position.set(offsetAlong, bridge.fromElev, -z.d * 0.5);
    flightGrp.rotation.y = Math.PI;
  } else if (bridge.side === 'right') {
    flightGrp.position.set(z.w * 0.5, bridge.fromElev, offsetAlong);
    flightGrp.rotation.y = Math.PI / 2;
  } else {
    flightGrp.position.set(-z.w * 0.5, bridge.fromElev, offsetAlong);
    flightGrp.rotation.y = -Math.PI / 2;
  }

  for (let s = 0; s < steps; s++) {
    const sh = deltaH * ((steps - s) / (steps + 0.35));
    flightGrp.add(
      f.box(bridge.width, Math.min(14, sh), treadDepth, treadMat, 0, sh - 6, treadDepth * 0.5 + s * treadDepth)
    );
  }
  const runLen = steps * treadDepth;
  const stringerLen = Math.hypot(runLen, deltaH);
  const pitch = Math.atan2(deltaH, runLen);
  for (const sx of [-bridge.width * 0.5 - 3, bridge.width * 0.5 + 3]) {
    const rail = f.box(4, 5, stringerLen, railMat, sx, deltaH * 0.5 + 22, runLen * 0.5);
    rail.rotation.x = pitch;
    flightGrp.add(rail);
  }
  zoneGrp.add(flightGrp);
}

export function addSegmentedRailing(params: {
  zoneGrp: THREE.Group;
  f: ReturnType<typeof createExperimentalPbrFactory>;
  axis: 'x' | 'z';
  edgeMin: number;
  edgeMax: number;
  fixedPos: number;
  centerCoord: number;
  gaps: readonly EdgeIntervalGap[];
  railH: number;
  railY: number;
  postY: number;
  railMat: THREE.Material;
}) {
  const { zoneGrp, f, axis, edgeMin, edgeMax, fixedPos, centerCoord, gaps, railH, railY, postY, railMat } =
    params;
  const localGaps = gaps.map((g) => ({ a: g.a - centerCoord, b: g.b - centerCoord }));
  const segs = splitEdgeInterval(edgeMin, edgeMax, localGaps);
  for (const [s0, s1] of segs) {
    const span = s1 - s0;
    if (span < 14) continue;
    const mid = (s0 + s1) * 0.5;
    if (axis === 'x') {
      zoneGrp.add(f.box(span, 5, 6, railMat, mid, railY, fixedPos));
      zoneGrp.add(f.cyl(3.2, 3.2, railH, 8, railMat, s0 + 4, postY, fixedPos));
      zoneGrp.add(f.cyl(3.2, 3.2, railH, 8, railMat, s1 - 4, postY, fixedPos));
      if (span > 140) {
        zoneGrp.add(f.cyl(3.2, 3.2, railH, 8, railMat, mid, postY, fixedPos));
      }
    } else {
      zoneGrp.add(f.box(6, 5, span, railMat, fixedPos, railY, mid));
      zoneGrp.add(f.cyl(3.2, 3.2, railH, 8, railMat, fixedPos, postY, s0 + 4));
      zoneGrp.add(f.cyl(3.2, 3.2, railH, 8, railMat, fixedPos, postY, s1 - 4));
      if (span > 140) {
        zoneGrp.add(f.cyl(3.2, 3.2, railH, 8, railMat, fixedPos, postY, mid));
      }
    }
  }
}

/**
 * Adds recessed retaining walls (from `pitY` strictly up to `y = 0`), flush perimeter coping,
 * and inset steps descending from `y = 0` down to `pitY` inside a sunken conversation pit.
 */
export function addSunkenPitWallsAndSteps(params: {
  zoneGrp: THREE.Group;
  f: ReturnType<typeof createExperimentalPbrFactory>;
  w: number;
  d: number;
  pitY: number;
  hasSteps: boolean;
  sideMat: THREE.Material;
  railMat: THREE.Material;
  treadMat: THREE.Material;
}): void {
  const { zoneGrp, f, w, d, pitY, hasSteps, sideMat, railMat, treadMat } = params;
  const depth = Math.max(8, Math.abs(pitY));
  const wallT = 6;
  const wallMidY = pitY * 0.5 - 0.1;

  // Inner retaining walls strictly below y = 0 framing the sunken cutout
  zoneGrp.add(f.box(w, depth, wallT, sideMat, 0, wallMidY, -d * 0.5 + wallT * 0.5));
  zoneGrp.add(f.box(w, depth, wallT, sideMat, 0, wallMidY, d * 0.5 - wallT * 0.5));
  zoneGrp.add(f.box(wallT, depth, Math.max(8, d - wallT * 2), sideMat, -w * 0.5 + wallT * 0.5, wallMidY, 0));
  zoneGrp.add(f.box(wallT, depth, Math.max(8, d - wallT * 2), sideMat, w * 0.5 - wallT * 0.5, wallMidY, 0));

  // Flush coping border rim just at y = -0.25 (zero protrusion above y = 0)
  const trimY = -1.25;
  zoneGrp.add(f.box(w + 2, 2.2, wallT + 2, railMat, 0, trimY, -d * 0.5 + wallT * 0.5));
  zoneGrp.add(f.box(w + 2, 2.2, wallT + 2, railMat, 0, trimY, d * 0.5 - wallT * 0.5));
  zoneGrp.add(f.box(wallT + 2, 2.2, d + 2, railMat, -w * 0.5 + wallT * 0.5, trimY, 0));
  zoneGrp.add(f.box(wallT + 2, 2.2, d + 2, railMat, w * 0.5 - wallT * 0.5, trimY, 0));

  // Inset steps descending cleanly inside the front pit edge from 0 down to pitY
  if (hasSteps) {
    const stepW = Math.min(96, Math.max(48, w * 0.42));
    const steps = Math.max(2, Math.min(4, Math.round(depth / 12)));
    const treadD = Math.min(14, Math.max(8, (d * 0.36) / steps));
    for (let s = 0; s < steps; s++) {
      const topY = -depth * ((s + 1) / (steps + 0.5));
      const h = Math.max(4, topY - pitY);
      zoneGrp.add(
        f.box(
          stepW,
          h,
          treadD,
          treadMat,
          0,
          pitY + h * 0.5,
          d * 0.5 - wallT - (s + 0.5) * treadD
        )
      );
    }
  }
}
