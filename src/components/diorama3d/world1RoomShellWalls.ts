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

export interface IndoorRoomWallsHandle {
  updateDimsInPlace: (nextDims: Active3DRoomDims) => boolean;
  updateWallCutaways: (camera: THREE.Camera, allowOrbit: boolean, dt: number) => void;
}

/**
 * Builds indoor back walls, side walls, chamfer walls (OCTAGON/TERRACE),
 * L-LOUNGE / COURTYARD perimeter contours, and upper wall rims.
 * Returns a live handle for zero-flicker 60fps edge resizing and orbit cutaway walls.
 */
export function buildIndoorRoomShellWalls(ctx: RoomWallsBuildContext): IndoorRoomWallsHandle {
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
    const wallPivots: Array<{ pivot: THREE.Group; rim: THREE.Mesh; nx: number; nz: number }> = [];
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
      const pivot = new THREE.Group();
      pivot.position.set(midX, 0, midZ);
      pivot.rotation.y = rotY;
      const segGeo = trackGeo(new THREE.PlaneGeometry(segLen + 2, WORLD1_WALL_H));
      const segMesh = new THREE.Mesh(segGeo, segMat);
      segMesh.position.set(0, WORLD1_WALL_H * 0.5, 0);
      segMesh.receiveShadow = usePbr;
      if (Math.abs(dx) >= Math.abs(dz) && Math.abs(midZ - -dims.halfD) < 20) {
        segMesh.name = 'room_back_wall';
      }
      pivot.add(segMesh);
      group.add(pivot);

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
      wallPivots.push({ pivot, rim: rimMesh, nx, nz });
    }
    return {
      updateDimsInPlace: () => false,
      updateWallCutaways: (camera, allowOrbit, dt) => {
        const lerpAmt = Math.min(1, dt * 11);
        const camX = camera.position.x;
        const camZ = camera.position.z;
        for (const wp of wallPivots) {
          const toCamX = camX - wp.pivot.position.x;
          const toCamZ = camZ - wp.pivot.position.z;
          const dot = toCamX * wp.nx + toCamZ * wp.nz;
          const duck = allowOrbit && dot > 140;
          const targetY = duck ? 0.14 : 1.0;
          wp.pivot.scale.y += (targetY - wp.pivot.scale.y) * lerpAmt;
          wp.rim.visible = wp.pivot.scale.y > 0.72;
        }
      },
    };
  }

  const backInset = effectiveShape === 'OCTAGON' ? 76 : effectiveShape === 'TERRACE' ? 42 : 0;
  const sideDrop = effectiveShape === 'OCTAGON' ? 64 : effectiveShape === 'TERRACE' ? 38 : 0;
  const frontInset = effectiveShape === 'OCTAGON' ? 78 : effectiveShape === 'TERRACE' ? 44 : 0;
  const initWidth = Math.max(1, dims.width);
  const initSideSpanD = Math.max(1, dims.depth - sideDrop - frontInset * 0.6);

  // Ground-anchored pivots so wall cutaways smoothly duck from the bottom edge
  const backPivot = new THREE.Group();
  backPivot.position.set(centerWx, 0, backWz);
  const backWallGeo = trackGeo(new THREE.PlaneGeometry(initWidth, WORLD1_WALL_H));
  const backWallMesh = new THREE.Mesh(backWallGeo, backWallMat);
  backWallMesh.position.set(0, WORLD1_WALL_H * 0.5, 0);
  backWallMesh.receiveShadow = usePbr;
  backWallMesh.name = 'room_back_wall';
  backPivot.add(backWallMesh);
  group.add(backPivot);

  const sideCenterZ = (backWz + sideDrop + (frontWz - frontInset * 0.6)) * 0.5;
  const sideWallGeo = trackGeo(new THREE.PlaneGeometry(initSideSpanD, WORLD1_WALL_H));

  const leftPivot = new THREE.Group();
  leftPivot.position.set(leftWx, 0, sideCenterZ);
  const leftWallMesh = new THREE.Mesh(sideWallGeo, leftWallMat);
  leftWallMesh.rotation.y = Math.PI / 2;
  leftWallMesh.position.set(0, WORLD1_WALL_H * 0.5, 0);
  leftWallMesh.receiveShadow = usePbr;
  leftWallMesh.name = 'room_left_wall';
  leftPivot.add(leftWallMesh);
  group.add(leftPivot);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(rightWx, 0, sideCenterZ);
  const rightWallMesh = new THREE.Mesh(sideWallGeo, rightWallMat);
  rightWallMesh.rotation.y = -Math.PI / 2;
  rightWallMesh.position.set(0, WORLD1_WALL_H * 0.5, 0);
  rightWallMesh.receiveShadow = usePbr;
  rightWallMesh.name = 'room_right_wall';
  rightPivot.add(rightWallMesh);
  group.add(rightPivot);

  let leftChamfer: THREE.Mesh | null = null;
  let rightChamfer: THREE.Mesh | null = null;
  if (backInset > 0 && sideDrop > 0) {
    const chamferLen = Math.hypot(backInset, sideDrop) + 8;
    const chamferGeo = trackGeo(new THREE.PlaneGeometry(chamferLen, WORLD1_WALL_H));
    const chamferMat = trackMat(makeSurfaceMat(worldTheme.wallBg, 0.78, 0.05, false));
    const ang = Math.atan2(sideDrop, backInset);

    leftChamfer = new THREE.Mesh(chamferGeo, chamferMat);
    leftChamfer.position.set(leftWx + backInset * 0.5, WORLD1_WALL_H * 0.5, backWz + sideDrop * 0.5);
    leftChamfer.rotation.y = ang;
    group.add(leftChamfer);

    rightChamfer = new THREE.Mesh(chamferGeo, chamferMat);
    rightChamfer.position.set(rightWx - backInset * 0.5, WORLD1_WALL_H * 0.5, backWz + sideDrop * 0.5);
    rightChamfer.rotation.y = -ang;
    group.add(rightChamfer);
  }

  const rimThick = 24;
  const rimMat = trackMat(makeSurfaceMat(worldTheme.wallOuterRim, 0.6, 0.15));
  const initBackRimW = initWidth + rimThick * 2;
  const backRimMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(initBackRimW, rimThick, rimThick)),
    rimMat
  );
  backRimMesh.position.set(centerWx, WORLD1_WALL_H + rimThick * 0.5, backWz - rimThick * 0.5);
  group.add(backRimMesh);

  const initSideRimD = initSideSpanD + rimThick;
  const sideRimGeo = trackGeo(new THREE.BoxGeometry(rimThick, rimThick, initSideRimD));
  const leftRimMesh = new THREE.Mesh(sideRimGeo, rimMat);
  leftRimMesh.position.set(leftWx - rimThick * 0.5, WORLD1_WALL_H + rimThick * 0.5, sideCenterZ - rimThick * 0.5);
  group.add(leftRimMesh);

  const rightRimMesh = new THREE.Mesh(sideRimGeo, rimMat);
  rightRimMesh.position.set(rightWx + rimThick * 0.5, WORLD1_WALL_H + rimThick * 0.5, sideCenterZ - rimThick * 0.5);
  group.add(rightRimMesh);

  let curLeftWx = leftWx;
  let curRightWx = rightWx;
  let curBackWz = backWz;

  const updateDimsInPlace = (nextDims: Active3DRoomDims): boolean => {
    const nLeftWx = nextDims.leftX - WORLD1_CANON_CX;
    const nRightWx = nextDims.rightX - WORLD1_CANON_CX;
    const nBackWz = nextDims.topY - WORLD1_CANON_CY;
    const nFrontWz = nextDims.botY - WORLD1_CANON_CY;
    const nCenterWx = (nLeftWx + nRightWx) * 0.5;
    const nSideSpanD = Math.max(40, nextDims.depth - sideDrop - frontInset * 0.6);
    const nSideCenterZ = (nBackWz + sideDrop + (nFrontWz - frontInset * 0.6)) * 0.5;

    curLeftWx = nLeftWx;
    curRightWx = nRightWx;
    curBackWz = nBackWz;

    const sx = nextDims.width / initWidth;
    const sz = nSideSpanD / initSideSpanD;

    backPivot.position.set(nCenterWx, 0, nBackWz);
    backWallMesh.scale.x = sx;

    leftPivot.position.set(nLeftWx, 0, nSideCenterZ);
    leftWallMesh.scale.x = sz;

    rightPivot.position.set(nRightWx, 0, nSideCenterZ);
    rightWallMesh.scale.x = sz;

    if (leftChamfer && rightChamfer) {
      leftChamfer.position.set(nLeftWx + backInset * 0.5, WORLD1_WALL_H * 0.5, nBackWz + sideDrop * 0.5);
      rightChamfer.position.set(nRightWx - backInset * 0.5, WORLD1_WALL_H * 0.5, nBackWz + sideDrop * 0.5);
    }

    backRimMesh.position.set(nCenterWx, WORLD1_WALL_H + rimThick * 0.5, nBackWz - rimThick * 0.5);
    backRimMesh.scale.x = (nextDims.width + rimThick * 2) / initBackRimW;

    const rimScaleZ = (nSideSpanD + rimThick) / initSideRimD;
    leftRimMesh.position.set(nLeftWx - rimThick * 0.5, WORLD1_WALL_H + rimThick * 0.5, nSideCenterZ - rimThick * 0.5);
    leftRimMesh.scale.z = rimScaleZ;

    rightRimMesh.position.set(nRightWx + rimThick * 0.5, WORLD1_WALL_H + rimThick * 0.5, nSideCenterZ - rimThick * 0.5);
    rightRimMesh.scale.z = rimScaleZ;

    return true;
  };

  const updateWallCutaways = (camera: THREE.Camera, allowOrbit: boolean, dt: number) => {
    const lerpAmt = Math.min(1, Math.max(0.05, dt * 11));
    const camX = camera.position.x;
    const camZ = camera.position.z;
    const duckLeft = allowOrbit && camX < curLeftWx - 110;
    const duckRight = allowOrbit && camX > curRightWx + 110;
    const duckBack = allowOrbit && camZ < curBackWz + 60;

    const tLeft = duckLeft ? 0.14 : 1.0;
    const tRight = duckRight ? 0.14 : 1.0;
    const tBack = duckBack ? 0.14 : 1.0;

    leftPivot.scale.y += (tLeft - leftPivot.scale.y) * lerpAmt;
    rightPivot.scale.y += (tRight - rightPivot.scale.y) * lerpAmt;
    backPivot.scale.y += (tBack - backPivot.scale.y) * lerpAmt;

    leftRimMesh.visible = leftPivot.scale.y > 0.72;
    rightRimMesh.visible = rightPivot.scale.y > 0.72;
    backRimMesh.visible = backPivot.scale.y > 0.72;
  };

  return { updateDimsInPlace, updateWallCutaways };
}
