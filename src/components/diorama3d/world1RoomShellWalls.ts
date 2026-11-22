import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import { DioramaRoomShape } from '../diorama2d/dioramaPerspective';
import { CustomRoomShape, getCustomRoomContour } from '../../utils/roomCustomizationTypes';
import { Active3DRoomDims, canonToWorld3D, WORLD1_CANON_CX, WORLD1_CANON_CY, WORLD1_WALL_H } from './world1CameraMath';

export function buildRoomContourShape(
  shapeKind: CustomRoomShape,
  dims: Active3DRoomDims
): THREE.Shape {
  const contour = getCustomRoomContour(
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
  dims: Active3DRoomDims
): THREE.BufferGeometry {
  const geo = new THREE.ShapeGeometry(shape, 1);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const uvs = new Float32Array(pos.count * 2);
  const minWx = dims.leftX - WORLD1_CANON_CX;
  const minWz = dims.topY - WORLD1_CANON_CY;
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i);
    uvs[i * 2] = (wx - minWx) / Math.max(1, dims.width);
    uvs[i * 2 + 1] = 1 - (wz - minWz) / Math.max(1, dims.depth);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

export interface RoomWallsBuildContext {
  group: THREE.Group;
  dims: Active3DRoomDims;
  worldTheme: Diorama2DThemeSpec['worldTheme'];
  effectiveShape: CustomRoomShape | DioramaRoomShape;
  usePbr: boolean;
  backWallMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  leftWallMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  rightWallMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  leftWx: number;
  rightWx: number;
  backWz: number;
  frontWz: number;
  centerWx: number;
  makeSurfaceMat: (
    hex: string,
    roughness?: number,
    metalness?: number,
    doubleSided?: boolean
  ) => THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
}

/**
 * Builds indoor back walls, side walls, chamfer walls (OCTAGON/TERRACE),
 * L-LOUNGE / COURTYARD perimeter contours, and upper wall rims.
 */
export function buildIndoorRoomShellWalls(ctx: RoomWallsBuildContext): void {
  const {
    group,
    dims,
    worldTheme,
    effectiveShape,
    usePbr,
    backWallMat,
    leftWallMat,
    rightWallMat,
    leftWx,
    rightWx,
    backWz,
    frontWz,
    centerWx,
    makeSurfaceMat,
    trackGeo,
    trackMat,
  } = ctx;

  if (effectiveShape === 'L_LOUNGE' || effectiveShape === 'COURTYARD') {
    const contourPts = getCustomRoomContour(
      effectiveShape,
      dims.leftX,
      dims.rightX,
      dims.topY,
      dims.botY
    );
    const rimThick = 24;
    const rimMat = trackMat(makeSurfaceMat(worldTheme.wallOuterRim, 0.6, 0.15));
    for (let i = 0; i < contourPts.length; i++) {
      const [ax, ay] = contourPts[i];
      const [bx, by] = contourPts[(i + 1) % contourPts.length];
      const isBottomFacing = ay >= dims.botY - 65 && by >= dims.botY - 65;
      if (isBottomFacing) continue;

      const [awx, , awz] = canonToWorld3D(ax, ay, 0);
      const [bwx, , bwz] = canonToWorld3D(bx, by, 0);
      const segLen = Math.hypot(bwx - awx, bwz - awz);
      if (segLen < 8) continue;
      const midX = (awx + bwx) * 0.5;
      const midZ = (awz + bwz) * 0.5;
      const dx = bwx - awx;
      const dz = bwz - awz;
      const rotY = Math.atan2(-dz, dx);
      const segMat =
        Math.abs(dx) >= Math.abs(dz)
          ? backWallMat
          : dz > 0
          ? rightWallMat
          : leftWallMat;
      const segGeo = trackGeo(new THREE.PlaneGeometry(segLen + 2, WORLD1_WALL_H));
      const segMesh = new THREE.Mesh(segGeo, segMat);
      segMesh.position.set(midX, WORLD1_WALL_H * 0.5, midZ);
      segMesh.rotation.y = rotY;
      segMesh.receiveShadow = usePbr;
      if (Math.abs(dx) >= Math.abs(dz) && Math.abs(midZ - -dims.halfD) < 20) {
        segMesh.name = 'room_back_wall';
      }
      group.add(segMesh);

      const nx = dz / segLen;
      const nz = -dx / segLen;
      const rimMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(segLen + rimThick, rimThick, rimThick)),
        rimMat
      );
      rimMesh.position.set(
        midX + nx * rimThick * 0.5,
        WORLD1_WALL_H + rimThick * 0.5,
        midZ + nz * rimThick * 0.5
      );
      rimMesh.rotation.y = rotY;
      group.add(rimMesh);
    }
    return;
  }

  const backInset = effectiveShape === 'OCTAGON' ? 76 : effectiveShape === 'TERRACE' ? 42 : 0;
  const sideDrop = effectiveShape === 'OCTAGON' ? 64 : effectiveShape === 'TERRACE' ? 38 : 0;
  const frontInset = effectiveShape === 'OCTAGON' ? 78 : effectiveShape === 'TERRACE' ? 44 : 0;

  const backWallGeo = trackGeo(new THREE.PlaneGeometry(dims.width, WORLD1_WALL_H));
  const backWallMesh = new THREE.Mesh(backWallGeo, backWallMat);
  backWallMesh.position.set(centerWx, WORLD1_WALL_H * 0.5, backWz);
  backWallMesh.receiveShadow = usePbr;
  backWallMesh.name = 'room_back_wall';
  group.add(backWallMesh);

  const sideSpanD = dims.depth - sideDrop - frontInset * 0.6;
  const sideCenterZ = (backWz + sideDrop + (frontWz - frontInset * 0.6)) * 0.5;
  const sideWallGeo = trackGeo(new THREE.PlaneGeometry(sideSpanD, WORLD1_WALL_H));

  const leftWallMesh = new THREE.Mesh(sideWallGeo, leftWallMat);
  leftWallMesh.rotation.y = Math.PI / 2;
  leftWallMesh.position.set(leftWx, WORLD1_WALL_H * 0.5, sideCenterZ);
  leftWallMesh.receiveShadow = usePbr;
  leftWallMesh.name = 'room_left_wall';
  group.add(leftWallMesh);

  const rightWallMesh = new THREE.Mesh(sideWallGeo, rightWallMat);
  rightWallMesh.rotation.y = -Math.PI / 2;
  rightWallMesh.position.set(rightWx, WORLD1_WALL_H * 0.5, sideCenterZ);
  rightWallMesh.receiveShadow = usePbr;
  rightWallMesh.name = 'room_right_wall';
  group.add(rightWallMesh);

  if (backInset > 0 && sideDrop > 0) {
    const chamferLen = Math.hypot(backInset, sideDrop) + 8;
    const chamferGeo = trackGeo(new THREE.PlaneGeometry(chamferLen, WORLD1_WALL_H));
    const chamferMat = trackMat(makeSurfaceMat(worldTheme.wallBg, 0.78, 0.05, false));
    const ang = Math.atan2(sideDrop, backInset);

    const leftChamfer = new THREE.Mesh(chamferGeo, chamferMat);
    leftChamfer.position.set(leftWx + backInset * 0.5, WORLD1_WALL_H * 0.5, backWz + sideDrop * 0.5);
    leftChamfer.rotation.y = ang;
    group.add(leftChamfer);

    const rightChamfer = new THREE.Mesh(chamferGeo, chamferMat);
    rightChamfer.position.set(rightWx - backInset * 0.5, WORLD1_WALL_H * 0.5, backWz + sideDrop * 0.5);
    rightChamfer.rotation.y = -ang;
    group.add(rightChamfer);
  }

  const rimThick = 24;
  const rimMat = trackMat(makeSurfaceMat(worldTheme.wallOuterRim, 0.6, 0.15));
  const backRimMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(dims.width + rimThick * 2, rimThick, rimThick)),
    rimMat
  );
  backRimMesh.position.set(centerWx, WORLD1_WALL_H + rimThick * 0.5, backWz - rimThick * 0.5);
  group.add(backRimMesh);

  const sideRimGeo = trackGeo(new THREE.BoxGeometry(rimThick, rimThick, sideSpanD + rimThick));
  const leftRimMesh = new THREE.Mesh(sideRimGeo, rimMat);
  leftRimMesh.position.set(leftWx - rimThick * 0.5, WORLD1_WALL_H + rimThick * 0.5, sideCenterZ - rimThick * 0.5);
  group.add(leftRimMesh);

  const rightRimMesh = new THREE.Mesh(sideRimGeo, rimMat);
  rightRimMesh.position.set(rightWx + rimThick * 0.5, WORLD1_WALL_H + rimThick * 0.5, sideCenterZ - rimThick * 0.5);
  group.add(rightRimMesh);
}
