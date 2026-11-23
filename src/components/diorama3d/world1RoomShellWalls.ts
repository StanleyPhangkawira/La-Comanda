import * as THREE from 'three';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { DioramaRoomShape } from '../diorama2d/dioramaPerspective';
import { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import { seedDefaultWallPanels } from '../../utils/editor/wallFixtureAttachment';
import { Active3DRoomDims, WORLD1_CANON_CX, WORLD1_CANON_CY } from './world1CameraMath';
import { createWorld1WallPanelsManager } from './world1WallPanelsBuilder';

export interface RoomWallsBuildContext {
  group: THREE.Group;
  dims: Active3DRoomDims;
  worldTheme: Diorama2DThemeSpec['worldTheme'];
  effectiveShape: CustomRoomShape | DioramaRoomShape;
  customContour?: Array<[number, number]> | null;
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
 * Routes indoor room shell walls through the detached thick 3D wall panel manager
 * (`world1WallPanelsBuilder.ts`) so floor sculpting & wall panels remain 100% independent.
 */
export function buildIndoorRoomShellWalls(ctx: RoomWallsBuildContext): IndoorRoomWallsHandle {
  const { group, dims, worldTheme, usePbr, leftWx, rightWx, backWz, frontWz } = ctx;

  const wallPanelsMgr = createWorld1WallPanelsManager();
  group.add(wallPanelsMgr.group);
  group.userData.wallPanelsMgr = wallPanelsMgr;
  group.userData.hasCustomWallPanels = false;

  const fallbackTheme = {
    ...getDioramaThemeForWorld(1),
    worldTheme,
  };

  wallPanelsMgr.sync({
    panels: seedDefaultWallPanels({
      leftX: dims.leftX,
      rightX: dims.rightX,
      topY: dims.topY,
      botY: dims.botY,
    }),
    theme: fallbackTheme,
    usePbr,
  });

  let curCenterWx = (leftWx + rightWx) * 0.5;
  let curCenterWz = (backWz + frontWz) * 0.5;

  const updateDimsInPlace = (nextDims: Active3DRoomDims): boolean => {
    curCenterWx = nextDims.centerX - WORLD1_CANON_CX;
    curCenterWz = nextDims.centerY - WORLD1_CANON_CY;
    return true;
  };

  const updateWallCutaways = (camera: THREE.Camera, allowOrbit: boolean, dt: number) => {
    wallPanelsMgr.updateWallCutaways(camera, allowOrbit, dt, curCenterWx, curCenterWz);
  };

  return { updateDimsInPlace, updateWallCutaways };
}
