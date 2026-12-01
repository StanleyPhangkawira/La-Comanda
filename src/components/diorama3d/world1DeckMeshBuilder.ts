import * as THREE from 'three';
import {
  ElevationMaterialStyle,
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../../utils/roomCustomizationTypes';
import { getCrossWorldMaterialById } from '../../utils/editor/crossWorldMaterials';
import type { SmartDeckContext } from '../../utils/editor/cozyContextRules';
import { canonToWorld3D } from './world1CameraMath';
import { createExperimentalPbrFactory } from './experimental/experimentalPbrMaterials';
import { bindCachedFloorTileToMaterial } from './floorTileTextureCache';
import { buildFreeFloorSlabGroup3D } from './world1FreeFloorSlabBuilder';
import type { BuiltEntity3D } from './world1CustomPropMeshes';
import {
  addDeckBridgeStairFlight,
  addSegmentedRailing,
  addSmartStairFlight,
  addSunkenPitWallsAndSteps,
} from './world1DeckAttachments3D';

export const ELEV_COLORS: Record<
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
  ctx: SmartDeckContext,
  defaultFloorSwatchId?: string | null
): string {
  const floorSwatch = z.floorMaterialId ?? activeMaterials?.floor ?? defaultFloorSwatchId ?? '';
  const wallSwatch = activeMaterials?.wall ?? '';
  const trimSwatch = activeMaterials?.trim ?? '';
  const openSig = (['front', 'back', 'left', 'right'] as const)
    .map((s) =>
      (ctx.openEdgeIntervals[s] ?? [])
        .map(
          (g) =>
            `${Math.round(g.a - (s === 'front' || s === 'back' ? z.x : z.y))}:${Math.round(
              g.b - (s === 'front' || s === 'back' ? z.x : z.y)
            )}`
        )
        .join(',')
    )
    .join('/');
  const bridgeSig = ctx.bridgeStairs
    .map(
      (b) =>
        `${b.side}:${Math.round(
          b.centerAlong - (b.side === 'front' || b.side === 'back' ? z.x : z.y)
        )}:${b.width}:${b.fromElev}:${b.toElev}`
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
  return `${z.isFreeFloor ? 1 : 0}|${z.w}|${z.d}|${z.elevation}|${z.hasSteps ? 1 : 0}|${
    z.hasRailing ? 1 : 0
  }|${z.materialStyle}|${usePbr ? 1 : 0}|${floorSwatch}|${wallSwatch}|${trimSwatch}|${flags}|${contourSig}`;
}

/**
 * Builds a thick 3D smart Raised Deck / Loft Floor / Sunken Pit with:
 * - Walkable `topMesh` at exact `z.elevation` (zero burial of shadow catchers)
 * - Real below-ground `SUNKEN` pits (`pitMesh` at `z.elevation`, retaining walls up to `y = 0`, inset steps)
 * - SOLID plinth OR open walkable SUPPORTS + context-aware railings & stairs
 */
export function buildSmartElevationZoneGroup3D(
  z: RoomElevationZone,
  usePbr: boolean,
  activeMaterials: RoomCustomizationExtra['activeMaterials'] | undefined,
  ctx: SmartDeckContext,
  defaultFloorSwatchId?: string | null
): BuiltEntity3D {
  if (z.isFreeFloor) {
    return buildFreeFloorSlabGroup3D(z, usePbr, activeMaterials, defaultFloorSwatchId);
  }
  const f = createExperimentalPbrFactory();
  const makeMat = (
    color: string,
    opts?: { roughness?: number; metalness?: number; opacity?: number }
  ): THREE.MeshBasicMaterial | THREE.MeshStandardMaterial =>
    usePbr
      ? f.std(color, {
          roughness: opts?.roughness ?? 0.58,
          metalness: opts?.metalness ?? 0.14,
          transparent: (opts?.opacity ?? 1) < 1,
          opacity: opts?.opacity ?? 1,
        })
      : f.trackMat(
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(color),
            transparent: (opts?.opacity ?? 1) < 1,
            opacity: opts?.opacity ?? 1,
          })
        );

  const floorSwatchId = z.floorMaterialId ?? activeMaterials?.floor ?? defaultFloorSwatchId ?? null;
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
  zoneGrp.userData.storyElevY = z.elevation;
  zoneGrp.userData.baseScale = 1;

  if (z.elevation >= 0) {
    const h = z.elevation;
    const thick = Math.max(4, Math.min(SLAB_THICK, h || SLAB_THICK));
    const slabBottomY = h - thick;

    zoneGrp.add(f.box(z.w + 2, thick - 0.2, z.d + 2, sideMat, 0, slabBottomY + (thick - 0.2) * 0.5, 0));
    zoneGrp.add(f.box(z.w + 6, 3.6, z.d + 6, railMat, 0, h - 2, 0));
    zoneGrp.add(f.box(z.w - 4, 2.5, z.d - 4, soffitMat, 0, slabBottomY + 1.2, 0));

    const topGeo = f.trackGeo(new THREE.PlaneGeometry(z.w, z.d));
    topGeo.rotateX(-Math.PI / 2);
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.position.set(0, h, 0);
    topMesh.receiveShadow = usePbr;
    zoneGrp.add(topMesh);

    if (slabBottomY > 1) {
      if (ctx.resolvedSupport === 'SOLID') {
        zoneGrp.add(f.box(z.w, slabBottomY, z.d, sideMat, 0, slabBottomY * 0.5, 0));
        zoneGrp.add(f.box(z.w + 6, 7, z.d + 6, soffitMat, 0, 3.5, 0));
      } else {
        const insetX = Math.max(14, Math.min(22, z.w * 0.14));
        const insetZ = Math.max(14, Math.min(22, z.d * 0.14));
        const colXs =
          z.w > 280 ? [-z.w * 0.5 + insetX, 0, z.w * 0.5 - insetX] : [-z.w * 0.5 + insetX, z.w * 0.5 - insetX];
        const colZs =
          z.d > 240 ? [-z.d * 0.5 + insetZ, 0, z.d * 0.5 - insetZ] : [-z.d * 0.5 + insetZ, z.d * 0.5 - insetZ];
        const colRadius = h > 220 ? 8.5 : 6.5;

        for (const cx of colXs) {
          for (const cz of colZs) {
            if (cx === 0 && cz === 0) continue;
            zoneGrp.add(f.cyl(colRadius, colRadius * 1.12, slabBottomY, 10, sideMat, cx, slabBottomY * 0.5, cz));
            zoneGrp.add(f.box(colRadius * 2.8, 8, colRadius * 2.8, railMat, cx, 4, cz));
            zoneGrp.add(f.box(colRadius * 2.8, 8, colRadius * 2.8, railMat, cx, slabBottomY - 4, cz));
          }
        }
        const beamH = 12;
        const beamY = slabBottomY - beamH * 0.5;
        zoneGrp.add(f.box(z.w - insetX * 1.4, beamH, 10, soffitMat, 0, beamY, -z.d * 0.5 + insetZ));
        zoneGrp.add(f.box(z.w - insetX * 1.4, beamH, 10, soffitMat, 0, beamY, z.d * 0.5 - insetZ));
        zoneGrp.add(f.box(10, beamH, z.d - insetZ * 1.4, soffitMat, -z.w * 0.5 + insetX, beamY, 0));
        zoneGrp.add(f.box(10, beamH, z.d - insetZ * 1.4, soffitMat, z.w * 0.5 - insetX, beamY, 0));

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

    if (ctx.stairSide && h > 4) {
      addSmartStairFlight({ zoneGrp, f, w: z.w, d: z.d, h, side: ctx.stairSide, treadMat, railMat });
    }
    for (const bridge of ctx.bridgeStairs) {
      addDeckBridgeStairFlight({ zoneGrp, f, z, bridge, treadMat, railMat });
    }

    if (z.hasRailing && h > 4) {
      const railH = ctx.tierState === 'LOFT' ? 44 : 38;
      const railY = h + railH;
      const postY = h + railH * 0.5;
      if (!ctx.suppressBackRailing) {
        addSegmentedRailing({
          zoneGrp, f, axis: 'x', edgeMin: -z.w * 0.5 + 4, edgeMax: z.w * 0.5 - 4,
          fixedPos: -z.d * 0.5 + 4, centerCoord: z.x, gaps: ctx.openEdgeIntervals.back,
          railH, railY, postY, railMat,
        });
      }
      if (!ctx.suppressLeftRailing) {
        addSegmentedRailing({
          zoneGrp, f, axis: 'z', edgeMin: -z.d * 0.5 + 4, edgeMax: z.d * 0.5 - 4,
          fixedPos: -z.w * 0.5 + 4, centerCoord: z.y, gaps: ctx.openEdgeIntervals.left,
          railH, railY, postY, railMat,
        });
      }
      if (!ctx.suppressRightRailing) {
        addSegmentedRailing({
          zoneGrp, f, axis: 'z', edgeMin: -z.d * 0.5 + 4, edgeMax: z.d * 0.5 - 4,
          fixedPos: z.w * 0.5 - 4, centerCoord: z.y, gaps: ctx.openEdgeIntervals.right,
          railH, railY, postY, railMat,
        });
      }
      if (!ctx.suppressFrontRailing && ctx.stairSide !== 'front') {
        addSegmentedRailing({
          zoneGrp, f, axis: 'x', edgeMin: -z.w * 0.5 + 4, edgeMax: z.w * 0.5 - 4,
          fixedPos: z.d * 0.5 - 4, centerCoord: z.x, gaps: ctx.openEdgeIntervals.front,
          railH, railY, postY, railMat,
        });
      }
    }
  } else {
    // True below-ground Sunken Pit: floor at exact z.elevation (< 0), retaining walls up to y = 0, inset steps
    const pitY = z.elevation;
    zoneGrp.add(f.box(z.w + 4, 6, z.d + 4, soffitMat, 0, pitY - 3.2, 0));
    const pitGeo = f.trackGeo(new THREE.PlaneGeometry(z.w, z.d));
    pitGeo.rotateX(-Math.PI / 2);
    const pitMesh = new THREE.Mesh(pitGeo, topMat);
    pitMesh.position.set(0, pitY, 0);
    pitMesh.receiveShadow = usePbr;
    zoneGrp.add(pitMesh);

    addSunkenPitWallsAndSteps({
      zoneGrp,
      f,
      w: z.w,
      d: z.d,
      pitY,
      hasSteps: z.hasSteps,
      sideMat,
      railMat,
      treadMat,
    });
  }

  return {
    group: zoneGrp,
    dispose: () => {
      unbindTex();
      f.dispose();
    },
  };
}
