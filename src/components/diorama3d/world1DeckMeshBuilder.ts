import * as THREE from 'three';
import {
  ElevationMaterialStyle,
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../../utils/roomCustomizationTypes';
import { getCrossWorldMaterialById } from '../../utils/editor/crossWorldMaterials';
import type {
  DeckBridgeStair,
  DeckEdgeSide,
  EdgeIntervalGap,
  SmartDeckContext,
} from '../../utils/editor/cozyContextRules';
import { splitEdgeInterval } from '../../engine/topology/floorZoneGraphBuilder';
import { canonToWorld3D } from './world1CameraMath';
import { createExperimentalPbrFactory } from './experimental/experimentalPbrMaterials';
import { bindCachedFloorTileToMaterial } from './floorTileTextureCache';
import { buildFreeFloorSlabGroup3D } from './world1FreeFloorSlabBuilder';
import type { BuiltEntity3D } from './world1CustomPropMeshes';

const ELEV_COLORS: Record<
  ElevationMaterialStyle,
  { top: string; side: string; rail: string; soffit: string }
> = {
  WOOD_DECK: { top: '#9B653C', side: '#663D22', rail: '#D6A44A', soffit: '#3C2314' },
  STONE_TERRACE: { top: '#C7BCB0', side: '#8A8076', rail: '#475569', soffit: '#4B453F' },
  BRASS_MEZZANINE: { top: '#244A64', side: '#153145', rail: '#D4A548', soffit: '#0D1E2B' },
  GLASS_SKY: { top: '#7DD3FC', side: '#38BDF8', rail: '#E2E8F0', soffit: '#1E4E6E' },
};

const SLAB_THICK = 14;

/** Geometry/material cache key for a smart deck (excludes x/y so drags mutate in-place). */
export function computeSmartDeckGeomKey(
  z: RoomElevationZone,
  usePbr: boolean,
  activeMaterials: RoomCustomizationExtra['activeMaterials'] | undefined,
  ctx: SmartDeckContext
): string {
  const floorSwatch = z.floorMaterialId ?? activeMaterials?.floor ?? '';
  const wallSwatch = activeMaterials?.wall ?? '';
  const trimSwatch = activeMaterials?.trim ?? '';
  const openSig = (['front', 'back', 'left', 'right'] as const)
    .map((s) =>
      (ctx.openEdgeIntervals[s] ?? [])
        .map((g) => `${Math.round(g.a - (s === 'front' || s === 'back' ? z.x : z.y))}:${Math.round(g.b - (s === 'front' || s === 'back' ? z.x : z.y))}`)
        .join(',')
    )
    .join('/');
  const bridgeSig = ctx.bridgeStairs
    .map(
      (b) =>
        `${b.side}:${Math.round(b.centerAlong - (b.side === 'front' || b.side === 'back' ? z.x : z.y))}:${b.width}:${b.fromElev}:${b.toElev}`
    )
    .join(',');
  const flags = [
    ctx.tierState,
    ctx.resolvedSupport,
    ctx.suppressBackRailing ? 1 : 0,
    ctx.suppressLeftRailing ? 1 : 0,
    ctx.suppressRightRailing ? 1 : 0,
    ctx.suppressFrontRailing ? 1 : 0,
    ctx.stairSide ?? 'none',
    ctx.hasWallBrackets ? 1 : 0,
    ctx.touchingWalls.back ? 1 : 0,
    ctx.touchingWalls.left ? 1 : 0,
    ctx.touchingWalls.right ? 1 : 0,
    openSig,
    bridgeSig,
  ].join(':');
  const contourSig =
    z.contour && z.contour.length >= 4
      ? z.contour.map(([cx, cy]) => `${Math.round(cx - z.x)},${Math.round(cy - z.y)}`).join(';')
      : '';
  return `${z.isFreeFloor ? 1 : 0}|${z.w}|${z.d}|${z.elevation}|${z.hasSteps ? 1 : 0}|${z.hasRailing ? 1 : 0}|${z.materialStyle}|${usePbr ? 1 : 0}|${floorSwatch}|${wallSwatch}|${trimSwatch}|${flags}|${contourSig}`;
}

function addSmartStairFlight(params: {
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

function addDeckBridgeStairFlight(params: {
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

function addSegmentedRailing(params: {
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
 * Builds a thick 3D smart Raised Deck / Loft Floor / Sunken Bay with:
 * - Repeating seamless world floor tile texture on the top/pit surface
 * - Chunky 14-unit slab fascia + dark soffit
 * - SOLID plinth OR open walkable SUPPORTS (columns + under-beams + wall brackets)
 * - Context-aware railings (auto-suppressed along walls & joined decks) and auto-oriented stairs
 */
export function buildSmartElevationZoneGroup3D(
  z: RoomElevationZone,
  usePbr: boolean,
  activeMaterials: RoomCustomizationExtra['activeMaterials'] | undefined,
  ctx: SmartDeckContext
): BuiltEntity3D {
  if (z.isFreeFloor) {
    return buildFreeFloorSlabGroup3D(z, usePbr, activeMaterials);
  }
  const f = createExperimentalPbrFactory();
  const makeMat = (
    color: string,
    opts?: { roughness?: number; metalness?: number; opacity?: number }
  ): THREE.MeshBasicMaterial | THREE.MeshStandardMaterial => {
    if (usePbr) {
      return f.std(color, {
        roughness: opts?.roughness ?? 0.58,
        metalness: opts?.metalness ?? 0.14,
        transparent: (opts?.opacity ?? 1) < 1,
        opacity: opts?.opacity ?? 1,
      });
    }
    return f.trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color),
        transparent: (opts?.opacity ?? 1) < 1,
        opacity: opts?.opacity ?? 1,
      })
    );
  };

  const floorSwatchId = z.floorMaterialId ?? activeMaterials?.floor ?? null;
  const activeFloorSw = getCrossWorldMaterialById(floorSwatchId);
  const activeWallSw = getCrossWorldMaterialById(activeMaterials?.wall);
  const activeTrimSw = getCrossWorldMaterialById(activeMaterials?.trim);

  const [wx, , wz] = canonToWorld3D(z.x, z.y, 0);
  const pal = ELEV_COLORS[z.materialStyle] ?? ELEV_COLORS.WOOD_DECK;

  const topMat = makeMat(activeFloorSw?.primaryHex ?? pal.top, {
    roughness: z.materialStyle === 'GLASS_SKY' ? 0.14 : 0.62,
    opacity: z.materialStyle === 'GLASS_SKY' ? 0.68 : 1,
  });
  const treadMat = makeMat(activeFloorSw?.secondaryHex ?? activeFloorSw?.primaryHex ?? pal.top, {
    roughness: 0.65,
  });
  const sideMat = makeMat(activeWallSw?.secondaryHex ?? pal.side, { roughness: 0.7 });
  const soffitMat = makeMat(pal.soffit, { roughness: 0.8 });
  const railMat = makeMat(activeTrimSw?.primaryHex ?? pal.rail, {
    roughness: 0.28,
    metalness: 0.78,
  });

  // Bind seamless repeating floor pattern onto the top/pit surface when a floor swatch is set
  const unbindTex =
    z.materialStyle !== 'GLASS_SKY' && floorSwatchId
      ? bindCachedFloorTileToMaterial({
          mat: topMat,
          swatchId: floorSwatchId,
          deckW: z.w,
          deckD: z.d,
        })
      : () => {};

  const zoneGrp = new THREE.Group();
  zoneGrp.name = `elev_3d_${z.id}`;
  zoneGrp.position.set(wx, 0, wz);
  zoneGrp.userData.baseY = 0;
  zoneGrp.userData.baseScale = 1;

  if (z.elevation >= 0) {
    const h = Math.max(SLAB_THICK, z.elevation);
    const slabBottomY = h - SLAB_THICK;

    // 1. Thick 3D Deck Slab (Fascia body + Dark Soffit + Patterned Top Surface)
    zoneGrp.add(f.box(z.w + 4, SLAB_THICK, z.d + 4, sideMat, 0, slabBottomY + SLAB_THICK * 0.5, 0));
    zoneGrp.add(f.box(z.w + 8, 4, z.d + 8, railMat, 0, h - 1.5, 0));
    zoneGrp.add(f.box(z.w - 4, 2.5, z.d - 4, soffitMat, 0, slabBottomY + 1.2, 0));

    const topGeo = f.trackGeo(new THREE.PlaneGeometry(z.w, z.d));
    topGeo.rotateX(-Math.PI / 2);
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.position.set(0, h + 0.8, 0);
    topMesh.receiveShadow = usePbr;
    zoneGrp.add(topMesh);

    // 2. Beneath Slab: SOLID plinth OR open walkable SUPPORTS (columns + under-beams + brackets)
    if (slabBottomY > 1) {
      if (ctx.resolvedSupport === 'SOLID') {
        zoneGrp.add(f.box(z.w, slabBottomY, z.d, sideMat, 0, slabBottomY * 0.5, 0));
        zoneGrp.add(f.box(z.w + 6, 7, z.d + 6, soffitMat, 0, 3.5, 0));
      } else {
        // Open architectural columns & cross-beams so 2D characters & tables fit beneath
        const insetX = Math.max(14, Math.min(22, z.w * 0.14));
        const insetZ = Math.max(14, Math.min(22, z.d * 0.14));
        const colXs = z.w > 280 ? [-z.w * 0.5 + insetX, 0, z.w * 0.5 - insetX] : [-z.w * 0.5 + insetX, z.w * 0.5 - insetX];
        const colZs = z.d > 240 ? [-z.d * 0.5 + insetZ, 0, z.d * 0.5 - insetZ] : [-z.d * 0.5 + insetZ, z.d * 0.5 - insetZ];
        const colRadius = h > 220 ? 8.5 : 6.5;

        for (const cx of colXs) {
          for (const cz of colZs) {
            if (cx === 0 && cz === 0) continue; // keep center completely open underneath
            zoneGrp.add(f.cyl(colRadius, colRadius * 1.12, slabBottomY, 10, sideMat, cx, slabBottomY * 0.5, cz));
            zoneGrp.add(f.box(colRadius * 2.8, 8, colRadius * 2.8, railMat, cx, 4, cz));
            zoneGrp.add(f.box(colRadius * 2.8, 8, colRadius * 2.8, railMat, cx, slabBottomY - 4, cz));
          }
        }
        // Horizontal perimeter under-beams framing the loft underside
        const beamH = 12;
        const beamY = slabBottomY - beamH * 0.5;
        zoneGrp.add(f.box(z.w - insetX * 1.4, beamH, 10, soffitMat, 0, beamY, -z.d * 0.5 + insetZ));
        zoneGrp.add(f.box(z.w - insetX * 1.4, beamH, 10, soffitMat, 0, beamY, z.d * 0.5 - insetZ));
        zoneGrp.add(f.box(10, beamH, z.d - insetZ * 1.4, soffitMat, -z.w * 0.5 + insetX, beamY, 0));
        zoneGrp.add(f.box(10, beamH, z.d - insetZ * 1.4, soffitMat, z.w * 0.5 - insetX, beamY, 0));

        // Decorative cantilever brackets along wall-touching loft edges
        if (ctx.hasWallBrackets) {
          if (ctx.touchingWalls.back) {
            for (const bx of [-z.w * 0.34, 0, z.w * 0.34]) {
              zoneGrp.add(f.box(10, 32, 22, railMat, bx, slabBottomY - 16, -z.d * 0.5 + 11));
            }
          }
          if (ctx.touchingWalls.left) {
            for (const bz of [-z.d * 0.32, z.d * 0.32]) {
              zoneGrp.add(f.box(22, 32, 10, railMat, -z.w * 0.5 + 11, slabBottomY - 16, bz));
            }
          }
          if (ctx.touchingWalls.right) {
            for (const bz of [-z.d * 0.32, z.d * 0.32]) {
              zoneGrp.add(f.box(22, 32, 10, railMat, z.w * 0.5 - 11, slabBottomY - 16, bz));
            }
          }
        }
      }
    }

    // 3. Auto-Oriented Entry Stairs + Stepped Deck-to-Deck Bridge Stairs
    if (ctx.stairSide) {
      addSmartStairFlight({
        zoneGrp,
        f,
        w: z.w,
        d: z.d,
        h,
        side: ctx.stairSide,
        treadMat,
        railMat,
      });
    }
    for (const bridge of ctx.bridgeStairs) {
      addDeckBridgeStairFlight({
        zoneGrp,
        f,
        z,
        bridge,
        treadMat,
        railMat,
      });
    }

    // 4. Context-Aware Partial-Span Railings (open at shared seams & bridges, solid along overhangs)
    if (z.hasRailing) {
      const railH = ctx.tierState === 'LOFT' ? 44 : 38;
      const railY = h + railH;
      const postY = h + railH * 0.5;
      if (!ctx.suppressBackRailing) {
        addSegmentedRailing({
          zoneGrp,
          f,
          axis: 'x',
          edgeMin: -z.w * 0.5 + 4,
          edgeMax: z.w * 0.5 - 4,
          fixedPos: -z.d * 0.5 + 4,
          centerCoord: z.x,
          gaps: ctx.openEdgeIntervals.back,
          railH,
          railY,
          postY,
          railMat,
        });
      }
      if (!ctx.suppressLeftRailing) {
        addSegmentedRailing({
          zoneGrp,
          f,
          axis: 'z',
          edgeMin: -z.d * 0.5 + 4,
          edgeMax: z.d * 0.5 - 4,
          fixedPos: -z.w * 0.5 + 4,
          centerCoord: z.y,
          gaps: ctx.openEdgeIntervals.left,
          railH,
          railY,
          postY,
          railMat,
        });
      }
      if (!ctx.suppressRightRailing) {
        addSegmentedRailing({
          zoneGrp,
          f,
          axis: 'z',
          edgeMin: -z.d * 0.5 + 4,
          edgeMax: z.d * 0.5 - 4,
          fixedPos: z.w * 0.5 - 4,
          centerCoord: z.y,
          gaps: ctx.openEdgeIntervals.right,
          railH,
          railY,
          postY,
          railMat,
        });
      }
      if (!ctx.suppressFrontRailing && ctx.stairSide !== 'front') {
        addSegmentedRailing({
          zoneGrp,
          f,
          axis: 'x',
          edgeMin: -z.w * 0.5 + 4,
          edgeMax: z.w * 0.5 - 4,
          fixedPos: z.d * 0.5 - 4,
          centerCoord: z.x,
          gaps: ctx.openEdgeIntervals.front,
          railH,
          railY,
          postY,
          railMat,
        });
      }
    }
  } else {
    // Sunken Bay: chunky framed pit with repeating patterned floor, recessed retaining walls & inner steps
    const depth = Math.max(10, Math.abs(z.elevation));
    const rim = 14;
    const rimH = Math.min(18, 8 + depth * 0.16);
    zoneGrp.add(f.box(z.w, 4, z.d, soffitMat, 0, 1.5, 0));
    const pitGeo = f.trackGeo(new THREE.PlaneGeometry(z.w - 6, z.d - 6));
    pitGeo.rotateX(-Math.PI / 2);
    const pitMesh = new THREE.Mesh(pitGeo, topMat);
    pitMesh.position.set(0, 3.8, 0);
    zoneGrp.add(pitMesh);

    // Inner recessed lip walls around the sunken perimeter
    zoneGrp.add(f.box(z.w + rim * 2, rimH, rim, sideMat, 0, rimH * 0.5, -z.d * 0.5 - rim * 0.5));
    zoneGrp.add(f.box(z.w + rim * 2, rimH, rim, sideMat, 0, rimH * 0.5, z.d * 0.5 + rim * 0.5));
    zoneGrp.add(f.box(rim, rimH, z.d, sideMat, -z.w * 0.5 - rim * 0.5, rimH * 0.5, 0));
    zoneGrp.add(f.box(rim, rimH, z.d, sideMat, z.w * 0.5 + rim * 0.5, rimH * 0.5, 0));
    // Crisp top coping trim
    zoneGrp.add(f.box(z.w + rim * 2 + 4, 4, rim + 4, railMat, 0, rimH + 1.5, -z.d * 0.5 - rim * 0.5));
    zoneGrp.add(f.box(z.w + rim * 2 + 4, 4, rim + 4, railMat, 0, rimH + 1.5, z.d * 0.5 + rim * 0.5));
    zoneGrp.add(f.box(rim + 4, 4, z.d + 4, railMat, -z.w * 0.5 - rim * 0.5, rimH + 1.5, 0));
    zoneGrp.add(f.box(rim + 4, 4, z.d + 4, railMat, z.w * 0.5 + rim * 0.5, rimH + 1.5, 0));

    // Interior steps down along the open front edge
    const stepW = Math.min(96, z.w * 0.42);
    const steps = Math.max(2, Math.min(4, Math.round(depth / 14)));
    for (let s = 0; s < steps; s++) {
      const sh = rimH * ((steps - s) / (steps + 0.5));
      zoneGrp.add(f.box(stepW, sh, 12, treadMat, 0, sh * 0.5 + 1.5, z.d * 0.5 - 8 - s * 12));
    }

    if (z.hasRailing && !ctx.suppressBackRailing) {
      zoneGrp.add(f.box(z.w, 5, 6, railMat, 0, rimH + 22, -z.d * 0.5 - 6));
    }
  }

  return {
    group: zoneGrp,
    dispose: () => {
      unbindTex();
      f.dispose();
    },
  };
}
