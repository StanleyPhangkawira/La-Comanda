import {
  DioramaRoomShape,
  DioramaRoomSize,
  getRoomBounds,
} from './perspectiveTypes';
import {
  clamp,
  lerp,
  projectFloor,
  projectPolygonPathD,
  ProjectionOverrides,
} from './perspectiveMath';
import {
  ptsToSvgPathD,
  sampleProjectedRoundedRectPts,
} from './perspectiveExtrusion';

export function getUnifiedFloorCanonicalContour(
  shape: DioramaRoomShape,
  leftX: number,
  rightX: number,
  topY: number,
  botY: number
): Array<[number, number]> {
  if (shape === 'RECT') {
    return [
      [leftX, topY],
      [rightX, topY],
      [rightX, botY],
      [leftX, botY],
    ];
  }

  if (shape === 'OCTAGON') {
    const cBack = 76;
    const cFront = 92;
    return [
      [leftX + cBack, topY],
      [rightX - cBack, topY],
      [rightX, topY + cBack * 0.85],
      [rightX, botY - cFront * 0.85],
      [rightX - cFront, botY],
      [leftX + cFront, botY],
      [leftX, botY - cFront * 0.85],
      [leftX, topY + cBack * 0.85],
    ];
  }

  const rBack = 58;
  const rFront = 84;
  const pts: Array<[number, number]> = [];
  const addArc = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    a0: number,
    a1: number
  ) => {
    for (let i = 0; i <= 5; i++) {
      const a = lerp(a0, a1, i / 5);
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
  };
  addArc(leftX + rBack, topY + rBack, rBack, rBack * 0.85, Math.PI, Math.PI * 1.5);
  addArc(rightX - rBack, topY + rBack, rBack, rBack * 0.85, Math.PI * 1.5, Math.PI * 2);
  addArc(rightX - rFront, botY - rFront, rFront, rFront * 0.82, 0, Math.PI / 2);
  addArc(leftX + rFront, botY - rFront, rFront, rFront * 0.82, Math.PI / 2, Math.PI);
  return pts;
}

export function buildUnifiedFloorPaths(
  shape: DioramaRoomShape,
  roomSize: DioramaRoomSize,
  env?: ProjectionOverrides
) {
  const b = getRoomBounds(roomSize, env?.customLayout);
  const fullContour = getUnifiedFloorCanonicalContour(
    shape,
    b.canonLeftX,
    b.canonRightX,
    b.canonTopY,
    b.canonBotY
  );
  const diningContour = b.isCustomLayout
    ? fullContour
    : getUnifiedFloorCanonicalContour(
        shape,
        b.diningLeftX,
        b.diningRightX,
        b.canonTopY,
        b.canonBotY
      );
  const kitchenContour = b.isCustomLayout
    ? sampleProjectedRoundedRectPts(
        b.kitchenLeftX,
        b.kitchenTopY ?? b.canonTopY,
        Math.max(80, b.kitchenRightX - b.kitchenLeftX),
        Math.max(120, (b.kitchenBotY ?? b.canonBotY) - (b.kitchenTopY ?? b.canonTopY)),
        22,
        (x, y) => {
          const p = projectFloor(x, y, roomSize, env);
          return [p.x, p.y];
        }
      )
    : getUnifiedFloorCanonicalContour(
        shape,
        b.kitchenLeftX,
        b.kitchenRightX,
        b.canonTopY,
        b.canonBotY
      );

  const projectedFull = fullContour.map(([x, y]) => projectFloor(x, y, roomSize, env));
  const midY = (b.backFloorY + b.frontFloorY) * 0.56;
  const frontEdgePts = projectedFull.filter((pt) => pt.y >= midY);
  const orderedFront = [...frontEdgePts].sort((a, bPt) => a.x - bPt.x);
  const plinthDepth = 30;
  const plinthTopPath =
    orderedFront.length >= 2
      ? orderedFront
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ') +
        ' ' +
        [...orderedFront]
          .reverse()
          .map((p) => `L ${p.x.toFixed(1)} ${(p.y + plinthDepth).toFixed(1)}`)
          .join(' ') +
        ' Z'
      : '';

  const plinthRimPath =
    orderedFront.length >= 2
      ? orderedFront
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ')
      : '';

  return {
    fullClipD: projectPolygonPathD(fullContour, roomSize, true, env),
    diningClipD: projectPolygonPathD(diningContour, roomSize, true, env),
    kitchenClipD: b.isCustomLayout
      ? ptsToSvgPathD(kitchenContour as Array<[number, number]>)
      : projectPolygonPathD(kitchenContour as Array<[number, number]>, roomSize, true, env),
    plinthBodyD: plinthTopPath,
    plinthRimD: plinthRimPath,
    projectedFull,
  };
}

export function getPerspectiveSideBias(projectedX: number): number {
  return clamp((720 - projectedX) / 560, -1, 1);
}

/**
 * Builds true 3D-perspective room-box walls tailored to roomShape & tallWall:
 * - Substantially taller back & side walls with rich architectural headroom
 * - Flush chamfered back corner walls on OCTAGON & TERRACE shapes (zero gaps!)
 */
export function buildDioramaWallGeometry(
  tallWall: boolean,
  roomSize: DioramaRoomSize = 'STANDARD',
  roomShape: DioramaRoomShape = 'RECT'
) {
  const b = getRoomBounds(roomSize);
  const wallTopY = tallWall ? Math.round(b.backFloorY - 620) : Math.round(b.backFloorY - 220);
  const rimTopY = wallTopY - 14;
  // Side walls rise above the top of the viewport so indoor walls fill the full screen cleanly
  const frontTopY = tallWall
    ? b.frontFloorY - (roomSize === 'EXPANDED' ? 1060 : 1020)
    : b.frontFloorY - 250;

  const backCornerInset = roomShape === 'OCTAGON' ? 76 : roomShape === 'TERRACE' ? 42 : 0;
  const sideCornerDrop = roomShape === 'OCTAGON' ? 64 : roomShape === 'TERRACE' ? 38 : 0;
  const frontCornerInset = roomShape === 'OCTAGON' ? 92 : roomShape === 'TERRACE' ? 54 : 0;

  const floorBackLeft = projectFloor(b.canonLeftX + backCornerInset, b.canonTopY, roomSize);
  const floorBackRight = projectFloor(b.canonRightX - backCornerInset, b.canonTopY, roomSize);
  const floorSideBackLeft = projectFloor(b.canonLeftX, b.canonTopY + sideCornerDrop, roomSize);
  const floorSideBackRight = projectFloor(b.canonRightX, b.canonTopY + sideCornerDrop, roomSize);

  const floorFrontLeft = projectFloor(b.canonLeftX, b.canonBotY - frontCornerInset * 0.72, roomSize);
  const floorFrontRight = projectFloor(b.canonRightX, b.canonBotY - frontCornerInset * 0.72, roomSize);

  const flareBack = tallWall ? 96 : 42;
  const flareFront = tallWall ? 132 : 58;
  const backTopLeft = { x: floorBackLeft.x - flareBack * 0.7, y: wallTopY };
  const backTopRight = { x: floorBackRight.x + flareBack * 0.7, y: wallTopY };

  const sideBackTopLeft = {
    x: floorSideBackLeft.x - flareBack,
    y: lerp(wallTopY, frontTopY, 0.06),
  };
  const sideBackTopRight = {
    x: floorSideBackRight.x + flareBack,
    y: lerp(wallTopY, frontTopY, 0.06),
  };

  const frontTopLeft = { x: floorFrontLeft.x - flareFront, y: frontTopY };
  const frontTopRight = { x: floorFrontRight.x + flareFront, y: frontTopY };

  const wainscotRatio = tallWall ? 0.095 : 0.24;
  const backWainscotLeft = {
    x: lerp(floorBackLeft.x, backTopLeft.x, wainscotRatio),
    y: lerp(floorBackLeft.y, backTopLeft.y, wainscotRatio),
  };
  const backWainscotRight = {
    x: lerp(floorBackRight.x, backTopRight.x, wainscotRatio),
    y: lerp(floorBackRight.y, backTopRight.y, wainscotRatio),
  };
  const sideBackWainscotLeft = {
    x: lerp(floorSideBackLeft.x, sideBackTopLeft.x, wainscotRatio),
    y: lerp(floorSideBackLeft.y, sideBackTopLeft.y, wainscotRatio),
  };
  const sideBackWainscotRight = {
    x: lerp(floorSideBackRight.x, sideBackTopRight.x, wainscotRatio),
    y: lerp(floorSideBackRight.y, sideBackTopRight.y, wainscotRatio),
  };
  const frontWainscotLeft = {
    x: lerp(floorFrontLeft.x, frontTopLeft.x, wainscotRatio),
    y: lerp(floorFrontLeft.y, frontTopLeft.y, wainscotRatio),
  };
  const frontWainscotRight = {
    x: lerp(floorFrontRight.x, frontTopRight.x, wainscotRatio),
    y: lerp(floorFrontRight.y, frontTopRight.y, wainscotRatio),
  };

  return {
    wallTopY,
    rimTopY,
    frontTopY,
    hasChamferCorners: backCornerInset > 0,
    floorBackLeft,
    floorBackRight,
    floorSideBackLeft,
    floorSideBackRight,
    floorFrontLeft,
    floorFrontRight,
    backTopLeft,
    backTopRight,
    sideBackTopLeft,
    sideBackTopRight,
    frontTopLeft,
    frontTopRight,
    backWainscotLeft,
    backWainscotRight,
    sideBackWainscotLeft,
    sideBackWainscotRight,
    frontWainscotLeft,
    frontWainscotRight,
  };
}

export interface DioramaRoomOuterBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

/**
 * Playable projected framing bounds of the room box (floor + architectural wall band + plinth)
 * so camera viewBox and pan targets stay tightly framed while taller indoor walls fill the viewport.
 */
export function getDioramaRoomOuterBounds(
  roomSize: DioramaRoomSize = 'STANDARD',
  tallWall = true,
  env?: ProjectionOverrides
): DioramaRoomOuterBounds {
  const b = getRoomBounds(roomSize, env?.customLayout);
  const plinthDepth = 30;
  const frameFlareX = tallWall ? 82 : 54;
  const frameWallBandH = tallWall ? 324 : 210;
  const floorFrontLeft = projectFloor(b.canonLeftX, b.canonBotY, roomSize, env);
  const floorFrontRight = projectFloor(b.canonRightX, b.canonBotY, roomSize, env);
  const minX = floorFrontLeft.x - frameFlareX;
  const maxX = floorFrontRight.x + frameFlareX;
  const minY = Math.round(b.backFloorY - frameWallBandH);
  const maxY = b.frontFloorY + plinthDepth;
  const width = maxX - minX;
  const height = maxY - minY;
  return {
    minX,
    maxX,
    minY,
    maxY,
    width,
    height,
    centerX: (minX + maxX) * 0.5,
    centerY: (minY + maxY) * 0.5,
  };
}
