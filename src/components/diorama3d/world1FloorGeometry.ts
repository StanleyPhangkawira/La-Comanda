import * as THREE from 'three';
import {
  CustomRoomShape,
  getCustomRoomContour,
  RoomCustomizationExtra,
} from '../../utils/roomCustomizationTypes';
import {
  ensureRingOrientation,
  polygonSignedArea,
  PolygonRegion,
  subtractRegionFromList,
} from '../../utils/editor/polygonBoolean2d';
import { resolveCanonicalFloorSlabs } from '../../utils/editor/floorSlabModel';
import {
  Active3DRoomDims,
  canonToWorld3D,
  WORLD1_CANON_CX,
  WORLD1_CANON_CY,
  WORLD1_PLINTH_H,
} from './world1CameraMath';
import { getExperimentalWorldTopology } from '../../engine/topology/experimentalWorldTopologies';
import { rectToContour } from '../../utils/editor/polygonGeometryHelpers';

export interface FloorTileUvSpec {
  tileW: number;
  tileH: number;
  nonRepeating?: boolean;
}

function appendContourToShape(
  shape: THREE.Shape,
  contour: ReadonlyArray<readonly [number, number]>
): void {
  contour.forEach(([cx, cy], idx) => {
    const [wx, , wz] = canonToWorld3D(cx, cy, 0);
    if (idx === 0) shape.moveTo(wx, -wz);
    else shape.lineTo(wx, -wz);
  });
  shape.closePath();
}

export function buildRoomContourShape(
  shapeKind: CustomRoomShape,
  dims: Active3DRoomDims,
  customContour?: ReadonlyArray<readonly [number, number]> | null,
  holes?: ReadonlyArray<ReadonlyArray<readonly [number, number]>> | null
): THREE.Shape {
  const contour =
    customContour && customContour.length >= 4
      ? customContour
      : getCustomRoomContour(
          shapeKind,
          dims.leftX,
          dims.rightX,
          dims.topY,
          dims.botY
        );
  const shape = new THREE.Shape();
  appendContourToShape(shape, contour);
  if (holes && holes.length > 0) {
    for (const rawHole of holes) {
      if (rawHole.length < 3 || Math.abs(polygonSignedArea(rawHole)) <= 4) continue;
      const ccwHole = ensureRingOrientation(
        rawHole.map(([x, y]) => [x, y] as [number, number]),
        false
      );
      const holePath = new THREE.Path();
      ccwHole.forEach(([cx, cy], idx) => {
        const [wx, , wz] = canonToWorld3D(cx, cy, 0);
        if (idx === 0) holePath.moveTo(wx, -wz);
        else holePath.lineTo(wx, -wz);
      });
      holePath.closePath();
      shape.holes.push(holePath);
    }
  }
  return shape;
}

/**
 * Extracts all interior cutouts that carve `room_floor`, `fascia`, and `plinth`:
 * primary `GROUND` slab `holes[]` plus all `SUNKEN` slabs (`elevationY < -4`).
 */
export function extractGroundCutoutHoles(
  extra: RoomCustomizationExtra | null | undefined
): Array<Array<[number, number]>> {
  if (!extra) return [];
  const slabs = resolveCanonicalFloorSlabs(extra);
  const groundSlabs = slabs.filter((s) => s.kind === 'GROUND');
  const primaryGround =
    groundSlabs.find((s) => s.id === 'ground_main') ?? groundSlabs[0] ?? null;

  const holes: Array<Array<[number, number]>> = [];
  if (primaryGround?.holes) {
    for (const h of primaryGround.holes) {
      if (h.length >= 3 && Math.abs(polygonSignedArea(h)) > 16) {
        holes.push(ensureRingOrientation(h.map(([x, y]) => [x, y]), false));
      }
    }
  }
  for (const s of slabs) {
    if (s.kind === 'SUNKEN' || s.elevationY < -4) {
      if (s.contour.length >= 3 && Math.abs(polygonSignedArea(s.contour)) > 16) {
        holes.push(ensureRingOrientation(s.contour.map(([x, y]) => [x, y]), false));
      }
    }
  }
  return holes;
}

export function getGroundContourHolesKey(extra?: RoomCustomizationExtra | null): string {
  const holes = extractGroundCutoutHoles(extra);
  if (holes.length === 0) return '';
  return holes
    .map((ring) => ring.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join(';'))
    .join('|');
}

/**
 * Builds one or more `THREE.Shape`s for the ground slab, clipping any overlapping sunken
 * pits or interior holes safely via `subtractRegionFromList` so `ShapeGeometry`/`ExtrudeGeometry`
 * never self-intersect even when a sunken pit touches an outer wall or splits a bridge.
 */
export function buildGroundShapesWithHoles(params: {
  shapeKind: CustomRoomShape;
  dims: Active3DRoomDims;
  customContour?: ReadonlyArray<readonly [number, number]> | null;
  holes?: ReadonlyArray<ReadonlyArray<readonly [number, number]>> | null;
}): THREE.Shape[] {
  const { shapeKind, dims, customContour, holes } = params;
  const outer =
    customContour && customContour.length >= 4
      ? customContour.map(([x, y]) => [x, y] as [number, number])
      : getCustomRoomContour(shapeKind, dims.leftX, dims.rightX, dims.topY, dims.botY);

  const validHoles = (holes ?? []).filter(
    (h) => h.length >= 3 && Math.abs(polygonSignedArea(h)) > 16
  );
  if (validHoles.length === 0) {
    return [buildRoomContourShape(shapeKind, dims, outer, null)];
  }

  let regions: PolygonRegion[] = [{ contour: ensureRingOrientation(outer, true) }];
  for (const h of validHoles) {
    regions = subtractRegionFromList(regions, {
      contour: ensureRingOrientation(h.map(([x, y]) => [x, y]), true),
    });
  }
  if (regions.length === 0) {
    return [buildRoomContourShape(shapeKind, dims, outer, validHoles)];
  }
  return regions.map((reg) => buildRoomContourShape(shapeKind, dims, reg.contour, reg.holes));
}

export function applyFloorGeometryUvs(
  geo: THREE.BufferGeometry,
  dims: Active3DRoomDims,
  tileSpec?: FloorTileUvSpec
): void {
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const nonRepeating = Boolean(tileSpec?.nonRepeating);
  const tileW = Math.max(1, tileSpec?.tileW ?? 216);
  const tileH = Math.max(1, tileSpec?.tileH ?? 192);
  const minWx = dims.leftX - WORLD1_CANON_CX;
  const minWz = dims.topY - WORLD1_CANON_CY;
  const uvAttr = geo.getAttribute('uv') as THREE.BufferAttribute | undefined;
  const uvs = uvAttr && uvAttr.count === pos.count ? (uvAttr.array as Float32Array) : new Float32Array(pos.count * 2);

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i);
    if (nonRepeating) {
      uvs[i * 2] = (wx - minWx) / Math.max(1, dims.width);
      uvs[i * 2 + 1] = 1 - (wz - minWz) / Math.max(1, dims.depth);
    } else {
      uvs[i * 2] = wx / tileW;
      uvs[i * 2 + 1] = -wz / tileH;
    }
  }
  if (uvAttr && uvAttr.count === pos.count) {
    uvAttr.needsUpdate = true;
  } else {
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  geo.userData.uvTileW = tileW;
  geo.userData.uvTileH = tileH;
  geo.userData.nonRepeating = nonRepeating;
}

export function createShapedFloorGeometry(
  shape: THREE.Shape | THREE.Shape[],
  dims: Active3DRoomDims,
  tileSpec?: FloorTileUvSpec
): THREE.BufferGeometry {
  const geo = new THREE.ShapeGeometry(shape, 1);
  geo.rotateX(-Math.PI / 2);
  applyFloorGeometryUvs(geo, dims, tileSpec);
  return geo;
}

export function resolveExpUnderwaterHoles(
  isExperimental: boolean,
  themeId: string,
  dims: Active3DRoomDims
): Array<Array<[number, number]>> {
  if (!isExperimental || themeId !== 'underwater') return [];
  const expTopo = getExperimentalWorldTopology('underwater', dims.leftX, dims.rightX, dims.topY, dims.botY);
  return expTopo.tiers
    .filter((t) => t.elevation < -4)
    .map((t) => rectToContour(t.x - t.w * 0.5, t.y - t.d * 0.5, t.x + t.w * 0.5, t.y + t.d * 0.5));
}

export function buildRoomSlabExtrudeGeos(shapes2D: THREE.Shape[], slabFasciaH = 12) {
  const nextFasciaGeo = new THREE.ExtrudeGeometry(shapes2D, { depth: slabFasciaH, bevelEnabled: false });
  nextFasciaGeo.rotateX(-Math.PI / 2);
  nextFasciaGeo.scale(1.003, 1, 1.004);
  nextFasciaGeo.translate(0, -slabFasciaH - 0.3, 0);

  const nextPlinthGeo = new THREE.ExtrudeGeometry(shapes2D, {
    depth: WORLD1_PLINTH_H - slabFasciaH,
    bevelEnabled: false,
  });
  nextPlinthGeo.rotateX(-Math.PI / 2);
  nextPlinthGeo.translate(0, -WORLD1_PLINTH_H - 0.4, 0);

  const nextTrimGeo = new THREE.ExtrudeGeometry(shapes2D, { depth: 5.5, bevelEnabled: false });
  nextTrimGeo.rotateX(-Math.PI / 2);
  nextTrimGeo.scale(1.005, 1, 1.007);
  nextTrimGeo.translate(0, -slabFasciaH - 5.2, 0);

  return { nextFasciaGeo, nextPlinthGeo, nextTrimGeo };
}
