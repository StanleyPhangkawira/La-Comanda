import * as THREE from 'three';
import { CustomRoomShape, getCustomRoomContour } from '../../utils/roomCustomizationTypes';
import {
  Active3DRoomDims,
  canonToWorld3D,
  WORLD1_CANON_CX,
  WORLD1_CANON_CY,
} from './world1CameraMath';

export interface FloorTileUvSpec {
  tileW: number;
  tileH: number;
  nonRepeating?: boolean;
}

export function buildRoomContourShape(
  shapeKind: CustomRoomShape,
  dims: Active3DRoomDims,
  customContour?: ReadonlyArray<readonly [number, number]> | null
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
  contour.forEach(([cx, cy], idx) => {
    const [wx, , wz] = canonToWorld3D(cx, cy, 0);
    if (idx === 0) shape.moveTo(wx, -wz);
    else shape.lineTo(wx, -wz);
  });
  shape.closePath();
  return shape;
}

export function createShapedFloorGeometry(
  shape: THREE.Shape,
  dims: Active3DRoomDims,
  tileSpec?: FloorTileUvSpec
): THREE.BufferGeometry {
  const geo = new THREE.ShapeGeometry(shape, 1);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const uvs = new Float32Array(pos.count * 2);
  const nonRepeating = Boolean(tileSpec?.nonRepeating);
  const tileW = Math.max(1, tileSpec?.tileW ?? 216);
  const tileH = Math.max(1, tileSpec?.tileH ?? 192);
  const minWx = dims.leftX - WORLD1_CANON_CX;
  const minWz = dims.topY - WORLD1_CANON_CY;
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
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.userData.uvTileW = tileW;
  geo.userData.uvTileH = tileH;
  geo.userData.nonRepeating = nonRepeating;
  return geo;
}
