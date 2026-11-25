import * as THREE from 'three';
import type { RoomElevationZone } from '../../utils/roomCustomizationTypes';
import { getCrossWorldMaterialById } from '../../utils/editor/crossWorldMaterials';
import { canonToWorld3D } from './world1CameraMath';
import { createExperimentalPbrFactory } from './experimental/experimentalPbrMaterials';
import { bindCachedFloorTileToMaterial } from './floorTileTextureCache';
import type { BuiltEntity3D } from './world1CustomPropMeshes';

const FREE_SLAB_THICK = 20;

function buildLocalShapeFromContour(
  contour: ReadonlyArray<readonly [number, number]>,
  centerX: number,
  centerY: number
): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < contour.length; i++) {
    const sx = contour[i][0] - centerX;
    const sy = -(contour[i][1] - centerY);
    if (i === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  }
  shape.closePath();
  return shape;
}

/**
 * Builds a sleek architectural Floor slab (`isFreeFloor: true`) supporting BOTH
 * custom sculpted polygons (`z.contour` — L-shapes, balconies, bridges, cutouts!)
 * and rectangular slabs, with seamless world-aligned repeating floor tiles and crisp trim.
 */
export function buildFreeFloorSlabGroup3D(
  z: RoomElevationZone,
  usePbr: boolean,
  activeMaterials: { floor?: string; wall?: string; trim?: string } | undefined
): BuiltEntity3D {
  const f = createExperimentalPbrFactory();
  const makeMat = (
    color: string,
    roughness = 0.62,
    metalness = 0.08,
    doubleSided = false
  ) =>
    usePbr
      ? f.std(color, {
          roughness,
          metalness,
          side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
        })
      : f.trackMat(
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(color),
            side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
          })
        );

  const floorSwatchId = z.floorMaterialId ?? activeMaterials?.floor ?? null;
  const floorSw = getCrossWorldMaterialById(floorSwatchId);
  const trimSw = getCrossWorldMaterialById(activeMaterials?.trim);

  const topColor = floorSw?.primaryHex ?? '#E8B878';
  const sideColor = floorSw?.secondaryHex ?? '#6E462C';
  const trimColor = trimSw?.primaryHex ?? '#D9A75A';
  const soffitColor = '#321E28';

  const topMat = makeMat(topColor, 0.58, 0.05);
  const sideMat = makeMat(sideColor, 0.68, 0.08);
  const trimMat = makeMat(trimColor, 0.42, 0.25);
  const soffitMat = makeMat(soffitColor, 0.82, 0.04, true);

  const unbindTex = floorSwatchId
    ? bindCachedFloorTileToMaterial({
        mat: topMat,
        swatchId: floorSwatchId,
        deckW: z.w,
        deckD: z.d,
      })
    : () => {};

  const [wx, , wz] = canonToWorld3D(z.x, z.y, 0);
  const zoneGrp = new THREE.Group();
  zoneGrp.name = `elev_3d_${z.id}`;
  zoneGrp.position.set(wx, 0, wz);
  zoneGrp.userData.baseY = 0;
  zoneGrp.userData.baseScale = 1;
  zoneGrp.userData.isFreeFloor = true;

  const topY = z.elevation;
  const slabThick = FREE_SLAB_THICK;
  const hasCustomContour = Boolean(z.contour && z.contour.length >= 4);

  if (hasCustomContour && z.contour) {
    const shape = buildLocalShapeFromContour(z.contour, z.x, z.y);

    // 1. Solid architectural body extruded across exact custom polygon
    const bodyGeo = f.trackGeo(
      new THREE.ExtrudeGeometry(shape, { depth: slabThick - 2, bevelEnabled: false })
    );
    bodyGeo.rotateX(-Math.PI / 2);
    bodyGeo.translate(0, topY - slabThick, 0);
    const bodyMesh = new THREE.Mesh(bodyGeo, sideMat);
    bodyMesh.receiveShadow = usePbr;
    zoneGrp.add(bodyMesh);

    // 2. Seamless world-aligned tiled walkable top surface matching exact polygon
    const topGeo = f.trackGeo(new THREE.ShapeGeometry(shape));
    topGeo.rotateX(-Math.PI / 2);
    const pos = topGeo.getAttribute('position') as THREE.BufferAttribute;
    const uv = topGeo.getAttribute('uv') as THREE.BufferAttribute;
    const invW = 1 / Math.max(1, z.w);
    const invD = 1 / Math.max(1, z.d);
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * invW + 0.5, pos.getZ(i) * invD + 0.5);
    }
    uv.needsUpdate = true;
    topGeo.translate(0, topY + 0.25, 0);
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.receiveShadow = usePbr;
    zoneGrp.add(topMesh);

    // 3. Crisp perimeter edge trim molding tracing every edge of the custom contour
    const lipH = 4;
    const lipT = 4.5;
    const lipY = topY - lipH * 0.5 + 0.3;
    for (let i = 0; i < z.contour.length; i++) {
      const [ax, ay] = z.contour[i];
      const [bx, by] = z.contour[(i + 1) % z.contour.length];
      const dx = bx - ax;
      const dy = by - ay;
      const segLen = Math.hypot(dx, dy);
      if (segLen < 4) continue;
      const mx = (ax + bx) * 0.5 - z.x;
      const mz = (ay + by) * 0.5 - z.y;
      const rotY = Math.atan2(-dy, dx);
      zoneGrp.add(f.box(segLen + lipT, lipH, lipT, trimMat, mx, lipY, mz, { rotY }));
    }

    // 4. Warm dark recessed soffit underside
    const soffitGeo = f.trackGeo(new THREE.ShapeGeometry(shape));
    soffitGeo.rotateX(Math.PI / 2);
    soffitGeo.translate(0, topY - slabThick - 0.4, 0);
    zoneGrp.add(new THREE.Mesh(soffitGeo, soffitMat));
  } else {
    const centerY = topY - slabThick * 0.5;
    zoneGrp.add(f.box(z.w, slabThick - 2, z.d, sideMat, 0, centerY - 1, 0));
    const topCap = f.box(z.w - 4, 3, z.d - 4, topMat, 0, topY - 1.5, 0);
    zoneGrp.add(topCap);

    const lipH = 3.5;
    const lipT = 4.5;
    const lipY = topY - lipH * 0.5;
    zoneGrp.add(f.box(z.w + 2, lipH, lipT, trimMat, 0, lipY, z.d * 0.5));
    zoneGrp.add(f.box(z.w + 2, lipH, lipT, trimMat, 0, lipY, -z.d * 0.5));
    zoneGrp.add(f.box(lipT, lipH, z.d + 2, trimMat, -z.w * 0.5, lipY, 0));
    zoneGrp.add(f.box(lipT, lipH, z.d + 2, trimMat, z.w * 0.5, lipY, 0));

    zoneGrp.add(
      f.box(
        Math.max(24, z.w - 10),
        4,
        Math.max(24, z.d - 10),
        soffitMat,
        0,
        topY - slabThick - 1,
        0
      )
    );
  }

  // Optional corner columns ONLY when user explicitly selects SUPPORTS mode
  if (z.supportStyle === 'SUPPORTS' && topY >= 48) {
    const colH = topY - slabThick;
    const insetX = Math.max(12, z.w * 0.5 - 14);
    const insetZ = Math.max(12, z.d * 0.5 - 14);
    const cols: Array<[number, number]> = [
      [-insetX, -insetZ],
      [insetX, -insetZ],
      [-insetX, insetZ],
      [insetX, insetZ],
    ];
    for (const [cx, cz] of cols) {
      zoneGrp.add(f.cyl(5.5, 6.5, colH, 10, sideMat, cx, colH * 0.5, cz));
      zoneGrp.add(f.cyl(8, 8.5, 6, 10, trimMat, cx, 3, cz));
      zoneGrp.add(f.cyl(7.5, 7, 5, 10, trimMat, cx, colH - 2.5, cz));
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
