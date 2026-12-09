import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import {
  DioramaRoomSize,
  getRoomBounds,
  projectFloorAtHeight,
  ProjectionOverrides,
} from '../diorama2d/dioramaPerspective';
import {
  CustomRoomLayout,
  WallItemTransform,
  WallSide,
} from '../../utils/customRoomLayout';
import { CustomRoomShape, RoomWallPanel } from '../../utils/roomCustomizationTypes';
import {
  getCocinaHoodCanonPose,
  getWallSpecCanonPose,
  isFixtureSupportedByWallPanels,
} from '../../utils/editor/wallFixtureAttachment';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { buildScenicWindowContent3D } from './world1ScenicWindowMesh';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';
import {
  canonToWorld3D,
  getActive3DRoomDims,
  WORLD1_CANON_CX,
  WORLD1_CANON_CY,
} from './world1CameraMath';

export interface WallItemSpec {
  id: string;
  label: string;
  wall: WallSide;
  /** Canonical x (for back wall) or canonical y (for left/right walls). */
  defaultAlong: number;
  /** 3D elevation height on the wall. */
  defaultHeight: number;
  halfW: number;
  halfH: number;
  minAlong: number;
  maxAlong: number;
  minHeight: number;
  maxHeight: number;
}

/**
 * Returns the exact list of individual wall-mounted fixtures that exist in the
 * current world, room size, room shape, and decor upgrade tier — matching
 * `world1ArchPropsBuilder.ts` 1:1. Decoupled from Chef's Table (`kitchenZone`)
 * so moving the Chef's Table never shifts windows or wall fixtures.
 */
export function getWorldWallItemSpecs(
  theme: Diorama2DThemeSpec,
  roomSize: DioramaRoomSize,
  customShape: CustomRoomShape | null,
  isDecorUpgraded: boolean,
  isExperimental: boolean,
  customLayout?: CustomRoomLayout | null
): WallItemSpec[] {
  if (isExperimental || theme.layoutMode === 'OPEN_AIR' || theme.id === 'underwater') {
    return [];
  }

  const roomShape: CustomRoomShape = customShape ?? theme.roomShape;
  const dims = getActive3DRoomDims(roomSize, customLayout);
  const items: WallItemSpec[] = [];

  const leftX = dims.leftX - WORLD1_CANON_CX;
  const rightX = dims.rightX - WORLD1_CANON_CX;
  const backZ = dims.topY - WORLD1_CANON_CY;
  const roomD = dims.botY - dims.topY;
  const backChamfer =
    roomShape === 'OCTAGON' || roomShape === 'COURTYARD'
      ? 90
      : roomShape === 'TERRACE'
      ? 56
      : 0;

  // 1. Back-wall Windows (anchored to room bounds, leaving safe clearance for corner sconces)
  const isPorthole = theme.worldTheme.windowStyle === 'porthole';
  const winHalfW = isPorthole ? 86 : 85;
  const winHalfH = isPorthole ? 86 : 158;
  const winCenterY = 298;
  const kitchenBackWx = rightX - 154;
  const winSpanLeft = leftX + backChamfer + 168;
  const winSpanRight = Math.min(rightX - backChamfer - 168, kitchenBackWx - 248);
  const winCount =
    winSpanRight - winSpanLeft >= 760 ? 3 : winSpanRight - winSpanLeft >= 440 ? 2 : 1;

  for (let i = 0; i < winCount; i++) {
    const t = winCount === 1 ? 0.5 : i / (winCount - 1);
    const wx = winSpanLeft + t * Math.max(0, winSpanRight - winSpanLeft);
    items.push({
      id: `window_3d_${i}`,
      label: `Window ${i + 1}`,
      wall: 'back',
      defaultAlong: wx + WORLD1_CANON_CX,
      defaultHeight: winCenterY,
      halfW: winHalfW,
      halfH: winHalfH,
      minAlong: dims.leftX + backChamfer + winHalfW + 18,
      maxAlong: dims.rightX - backChamfer - winHalfW - 18,
      minHeight: Math.max(165, winHalfH + 14),
      maxHeight: 350,
    });
  }

  // 2. Back-wall Sconces (placed cleanly outside & between windows with zero default overlap)
  const backSconceLeft = leftX + backChamfer + 38;
  const backSconceRight = rightX - backChamfer - 42;
  const winW = winHalfW * 2;
  const winXs = items.filter((it) => it.id.startsWith('window_3d_')).map((it) => it.defaultAlong - WORLD1_CANON_CX);
  const backSconceXs: number[] = [];
  if (winXs.length === 0) {
    [0.08, 0.34, 0.62, 0.88].forEach((u) => {
      backSconceXs.push(backSconceLeft + u * Math.max(200, backSconceRight - backSconceLeft));
    });
  } else {
    const firstLeftClear = winXs[0] - winHalfW - 36;
    backSconceXs.push(Math.max(backSconceLeft, Math.min(firstLeftClear, backSconceLeft + 8)));
    for (let i = 0; i < winXs.length - 1; i++) {
      backSconceXs.push((winXs[i] + winXs[i + 1]) * 0.5);
    }
    const kitchenLeftClear = kitchenBackWx - 104;
    const lastWinRight = winXs[winXs.length - 1] + winW * 0.5;
    if (kitchenLeftClear - lastWinRight >= 54) {
      backSconceXs.push((lastWinRight + kitchenLeftClear) * 0.5);
    }
  }
  backSconceXs.forEach((sx, idx) => {
    items.push({
      id: `back_sconce_${idx}`,
      label: `Back Sconce ${idx + 1}`,
      wall: 'back',
      defaultAlong: sx + WORLD1_CANON_CX,
      defaultHeight: 280,
      halfW: 26,
      halfH: 34,
      minAlong: dims.leftX + backChamfer + 40,
      maxAlong: dims.rightX - backChamfer - 40,
      minHeight: 160,
      maxHeight: 375,
    });
  });

  // 3. Side-wall Sconces & Framed Art Plaques (left & right walls — spaced cleanly to never overlap)
  const isChamfered = roomShape !== 'RECT';
  const sideSconceUs = isChamfered ? [0.16, 0.8] : [0.14, 0.8];
  const sidePlaqueUs = isChamfered ? [0.36, 0.64] : [0.34, 0.62];

  (['left', 'right'] as const).forEach((side) => {
    const maxZSpan = side === 'left' && roomShape === 'L_LOUNGE' ? roomD * 0.68 : roomD;
    const minAlong = dims.topY + 60;
    const maxAlong = dims.topY + maxZSpan - 60;
    const sideLabel = side === 'left' ? 'Left' : 'Right';

    sideSconceUs.forEach((u, idx) => {
      const wz = backZ + u * maxZSpan;
      items.push({
        id: `${side}_sconce_${idx}`,
        label: `${sideLabel} Sconce ${idx + 1}`,
        wall: side,
        defaultAlong: wz + WORLD1_CANON_CY,
        defaultHeight: 328,
        halfW: 26,
        halfH: 34,
        minAlong,
        maxAlong,
        minHeight: 160,
        maxHeight: 375,
      });
    });

    sidePlaqueUs.forEach((u, idx) => {
      const wz = backZ + u * maxZSpan;
      items.push({
        id: `${side}_plaque_${idx}`,
        label: `${sideLabel} Art ${idx + 1}`,
        wall: side,
        defaultAlong: wz + WORLD1_CANON_CY,
        defaultHeight: 248,
        halfW: 78,
        halfH: 98,
        minAlong: dims.topY + 95,
        maxAlong: dims.topY + maxZSpan - 95,
        minHeight: 155,
        maxHeight: 345,
      });
    });
  });

  // 4. Upgraded Porcelain Wall Plates (placed cleanly above the sconces between windows, zero overlap!)
  if (isDecorUpgraded) {
    const gapXs =
      winXs.length >= 3
        ? [(winXs[0] + winXs[1]) * 0.5, (winXs[1] + winXs[2]) * 0.5]
        : winXs.length === 2
        ? [backSconceLeft + 6, (winXs[0] + winXs[1]) * 0.5]
        : [leftX + backChamfer + 72, rightX - backChamfer - 120];
    gapXs.forEach((px, idx) => {
      items.push({
        id: `back_plate_${idx}`,
        label: `Wall Plate ${idx + 1}`,
        wall: 'back',
        defaultAlong: px + WORLD1_CANON_CX,
        defaultHeight: 405,
        halfW: 30,
        halfH: 30,
        minAlong: dims.leftX + backChamfer + 40,
        maxAlong: dims.rightX - backChamfer - 40,
        minHeight: 160,
        maxHeight: 440,
      });
    });
  }

  return items;
}

/**
 * Returns the set of wall-item IDs that overlap any other visible wall item
 * on the same wall (e.g. a sconce or plate overlapping a window, or two windows overlapping).
 */
export function computeWallItemOverlaps(
  specs: readonly WallItemSpec[],
  wallItems?: Record<string, WallItemTransform>
): Set<string> {
  const overlapping = new Set<string>();
  const active = specs
    .filter((s) => !wallItems?.[s.id]?.hidden)
    .map((s) => ({
      id: s.id,
      wall: s.wall,
      along: wallItems?.[s.id]?.along ?? s.defaultAlong,
      height: wallItems?.[s.id]?.height ?? s.defaultHeight,
      halfW: s.halfW,
      halfH: s.halfH,
    }));

  for (let i = 0; i < active.length; i++) {
    const a = active[i];
    for (let j = i + 1; j < active.length; j++) {
      const b = active[j];
      if (a.wall !== b.wall) continue;
      if (
        Math.abs(a.along - b.along) < a.halfW + b.halfW - 6 &&
        Math.abs(a.height - b.height) < a.halfH + b.halfH - 6
      ) {
        overlapping.add(a.id);
        overlapping.add(b.id);
      }
    }
  }
  return overlapping;
}

/**
 * Unprojects an SVG cursor delta `(targetSvgX, targetSvgY)` directly onto the 3D wall
 * plane (`'back' | 'left' | 'right'`) via 2-step 2D Jacobian inversion of `projectFloorAtHeight`,
 * so wall items follow the cursor 1:1 at any camera zoom, pan, or 3D orbit angle.
 */
export function unprojectSvgToWallCoords(
  wall: WallSide,
  targetSvgX: number,
  targetSvgY: number,
  seedAlong: number,
  seedHeight: number,
  roomSize: DioramaRoomSize,
  env?: ProjectionOverrides
): { along: number; height: number } {
  const b = getRoomBounds(roomSize, env?.customLayout);
  const evalWallPt = (a: number, h: number) => {
    if (wall === 'back') return projectFloorAtHeight(a, b.canonTopY, h, roomSize, env);
    const wx = wall === 'left' ? b.canonLeftX : b.canonRightX;
    return projectFloorAtHeight(wx, a, h, roomSize, env);
  };

  let along = seedAlong;
  let height = seedHeight;
  for (let iter = 0; iter < 2; iter++) {
    const p0 = evalWallPt(along, height);
    const errX = targetSvgX - p0.x;
    const errY = targetSvgY - p0.y;
    if (Math.abs(errX) < 0.05 && Math.abs(errY) < 0.05) break;

    const pA = evalWallPt(along + 4, height);
    const pH = evalWallPt(along, height + 4);
    const dAx = (pA.x - p0.x) * 0.25;
    const dAy = (pA.y - p0.y) * 0.25;
    const dHx = (pH.x - p0.x) * 0.25;
    const dHy = (pH.y - p0.y) * 0.25;

    const det = dAx * dHy - dAy * dHx;
    if (Math.abs(det) < 1e-5) break;
    along += (errX * dHy - errY * dHx) / det;
    height += (dAx * errY - dAy * errX) / det;
  }

  return { along, height };
}

/**
 * Syncs every wall-mounted fixture, range hood, corner planter, and entrance door
 * to the active room bounds and `CustomRoomLayout.wallItems` at 60fps so nothing
 * flies or detaches when resizing the floor.
 */
export function syncArchPropsDecorZones(
  archPropsGroup: THREE.Group | null,
  roomSize: DioramaRoomSize,
  theme: Diorama2DThemeSpec,
  customShape: CustomRoomShape | null,
  isDecorUpgraded: boolean,
  isExperimental: boolean,
  customLayout?: CustomRoomLayout | null,
  wallPanels?: readonly RoomWallPanel[],
  getWallCutawayScale?: (canonX: number, canonY: number, wall?: WallSide) => number
): void {
  if (!archPropsGroup) return;
  const specs = getWorldWallItemSpecs(
    theme,
    roomSize,
    customShape,
    isDecorUpgraded,
    isExperimental,
    customLayout
  );

  const wallItems = customLayout?.wallItems;
  const bounds = getRoomBounds(roomSize, customLayout);
  const [leftWx, , backWz] = canonToWorld3D(bounds.canonLeftX, bounds.canonTopY, 0);
  const [rightWx, , frontWz] = canonToWorld3D(bounds.canonRightX, bounds.canonBotY, 0);
  const roomW = bounds.canonRightX - bounds.canonLeftX;

  const activeIds = new Set(specs.map((s) => s.id));
  for (let i = 0; i < 3; i++) {
    const winId = `window_3d_${i}`;
    if (!activeIds.has(winId)) {
      const obj = archPropsGroup.getObjectByName(winId);
      if (obj) obj.visible = false;
    }
  }
  for (let i = 0; i < 4; i++) {
    const scId = `back_sconce_${i}`;
    if (!activeIds.has(scId)) {
      const obj = archPropsGroup.getObjectByName(scId);
      if (obj) obj.visible = false;
    }
  }

  for (const spec of specs) {
    const obj = archPropsGroup.getObjectByName(spec.id);
    if (!obj) continue;
    const override = wallItems?.[spec.id];

    if (override?.hidden) {
      obj.visible = false;
      continue;
    }

    const rawAlong = override?.along ?? spec.defaultAlong;
    const rawHeight = override?.height ?? spec.defaultHeight;
    const along = Math.max(spec.minAlong, Math.min(spec.maxAlong, rawAlong));
    const height = Math.max(spec.minHeight, Math.min(spec.maxHeight, rawHeight));

    const pose = getWallSpecCanonPose(spec, bounds, wallItems);
    if (getWallCutawayScale && getWallCutawayScale(pose.x, pose.y, spec.wall) < 0.68) {
      obj.visible = false;
      continue;
    }
    if (wallPanels !== undefined) {
      if (!isFixtureSupportedByWallPanels(pose, spec.halfW, spec.halfH, wallPanels)) {
        obj.visible = false;
        continue;
      }
    }
    obj.visible = true;
    obj.scale.set(override?.scaleX ?? 1, override?.scaleY ?? 1, 1);

    // Live per-window style/color paint swap for Scenic Windows (`window_3d_*`)
    if (spec.id.startsWith('window_3d_') && obj.userData.mats) {
      const nextStyleSig = `${override?.windowStyle ?? ''}|${override?.frameColor ?? ''}|${override?.shutterColor ?? ''}`;
      if (nextStyleSig !== (obj.userData.styleSig ?? '')) {
        const prevContent = obj.getObjectByName('scenic_window_content');
        if (prevContent) obj.remove(prevContent);
        (obj.userData.disposeContent as (() => void) | undefined)?.();
        const rebuilt = buildScenicWindowContent3D({
          mats: obj.userData.mats as World1UnlitMaterialPool,
          theme,
          windowStyle: override?.windowStyle,
          frameColor: override?.frameColor,
          shutterColor: override?.shutterColor,
        });
        obj.add(rebuilt.contentGroup);
        obj.userData.styleSig = nextStyleSig;
        obj.userData.disposeContent = rebuilt.dispose;
      }
    }

    if (spec.wall === 'back') {
      const [wx] = canonToWorld3D(along, bounds.canonTopY, 0);
      obj.position.x = wx;
      obj.position.y = height;
      obj.position.z = backWz + (spec.id.startsWith('back_plate_') ? 5 : 2);
    } else if (spec.wall === 'left') {
      const [, , wz] = canonToWorld3D(bounds.canonLeftX, along, 0);
      obj.position.x = leftWx + (spec.id.includes('_plaque_') ? 6 : 2);
      obj.position.y = height;
      obj.position.z = wz;
    } else {
      const [, , wz] = canonToWorld3D(bounds.canonRightX, along, 0);
      obj.position.x = rightWx - (spec.id.includes('_plaque_') ? 6 : 2);
      obj.position.y = height;
      obj.position.z = wz;
    }
  }

  // Keep back-wall COCINA range hood attached to the back wall and hide when ducked or unsupported
  const hoodObj = archPropsGroup.getObjectByName('cocina_range_hood');
  if (hoodObj) {
    const hoodPose = getCocinaHoodCanonPose(bounds);
    const hoodDucked = Boolean(
      getWallCutawayScale && getWallCutawayScale(hoodPose.x, bounds.canonTopY, 'back') < 0.68
    );
    if (
      hoodDucked ||
      (wallPanels !== undefined &&
        !isFixtureSupportedByWallPanels(hoodPose, hoodPose.halfW, hoodPose.halfH, wallPanels))
    ) {
      hoodObj.visible = false;
    } else {
      hoodObj.visible = true;
      const [hoodWx] = canonToWorld3D(hoodPose.x, bounds.canonTopY, 0);
      hoodObj.position.set(hoodWx, 0, backWz + 2);
    }
  }

  // Keep corner planters & entrance threshold aligned to active room walls (indoor & open-air)
  const roomShape: CustomRoomShape = customShape ?? theme.roomShape;
  const coords = getDioramaStationCoords(roomSize, customLayout);
  for (const { pid, x, y } of coords.planters) {
    const planterObj = archPropsGroup.getObjectByName(`planter_3d_${pid}`);
    if (!planterObj) continue;
    let [wx, , wz] = canonToWorld3D(x, y, 0);
    if (roomShape === 'L_LOUNGE' && pid === 'bl') {
      wx = Math.max(wx, leftWx + roomW * 0.22 + 52);
    }
    wx = Math.max(leftWx + 48, Math.min(rightWx - 48, wx));
    wz = Math.max(backWz + 44, Math.min(frontWz - 36, wz));
    planterObj.position.set(wx, 0, wz);
  }

  const doorObj = archPropsGroup.getObjectByName('entrance_door_3d');
  if (doorObj) {
    const [doorWx, , doorWz] = canonToWorld3D(coords.doorX, coords.doorY, 0);
    doorObj.position.set(doorWx, 0, doorWz);
  }
}

/**
 * Computes a lightweight string key representing floor-baked room dimensions/offsets.
 * Center Rug, Waiting Carpet, and Kitchen Floor are independent 3D meshes (`world1FloorZones3D.ts`)
 * that update at 60fps on the GPU and no longer trigger 2048x1048 floor texture re-bakes.
 */
export function getFloorTextureBakeKey(
  _waitingSlotY?: readonly number[],
  customLayout?: CustomRoomLayout | null
): string {
  const custom = customLayout ?? null;
  const dimKey = custom
    ? `${custom.roomWidth}x${custom.roomHeight}@${custom.offsetX ?? 0},${custom.offsetY ?? 0}`
    : '';
  return dimKey;
}
