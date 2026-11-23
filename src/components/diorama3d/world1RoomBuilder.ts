import * as THREE from 'three';
import {
  Diorama2DThemeId,
  Diorama2DThemeSpec,
  getDioramaThemeForWorld,
} from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import { buildIndoorRoomShellWalls } from './world1RoomShellWalls';
import {
  buildRoomContourShape,
  createShapedFloorGeometry,
} from './world1FloorGeometry';
import { getSeamlessFloorTileSpec } from './World1FloorAssetSvg';
import type { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import {
  Active3DRoomDims,
  canonToWorld3D,
  getActive3DRoomDims,
  WORLD1_CANON_CX,
  WORLD1_CANON_CY,
  WORLD1_PLINTH_H,
} from './world1CameraMath';
import { World1UnlitMaterialPool } from './world1LightingAndMats';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { buildWorld1OpenAirPerimeter, World1OpenAirHandle } from './world1OpenAirBuilder';
import {
  buildExperimentalWorld3D,
  isExperimental3DWorldId,
} from './experimental/buildExperimentalWorld3D';
import { ExperimentalWorld3DHandle } from './experimental/experimentalPbrMaterials';

export { bakeWorld1RoomTextures } from './world1RoomTextureBaker';

export interface World1RoomMaterials {
  floorMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  backWallMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  leftWallMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  rightWallMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  floorMesh?: THREE.Mesh;
  dispose: () => void;
}

export interface World1RoomBuildResult {
  group: THREE.Group;
  materials: World1RoomMaterials;
  dims: Active3DRoomDims;
  isExperimental3D: boolean;
  updateOpenAir?: (elapsedSec: number, isOutage: boolean) => void;
  updateDimsInPlace?: (
    nextDims: Active3DRoomDims,
    roomSize: DioramaRoomSize,
    customLayout?: CustomRoomLayout | null
  ) => boolean;
  updateFloorContourInPlace?: (
    contourPts: ReadonlyArray<readonly [number, number]> | null
  ) => void;
  updateWallCutaways?: (camera: THREE.Camera, allowOrbit: boolean, dt: number) => void;
  dispose: () => void;
}

export interface BuildWorld1RoomOptions {
  roomSize?: DioramaRoomSize;
  customShape?: CustomRoomShape | null;
  customContour?: Array<[number, number]> | null;
  customLayout?: CustomRoomLayout | null;
  usePbrLighting?: boolean;
}

/**
 * Builds the 3D room shell across all 12 campaign worlds + 5 bespoke PBR experimental worlds.
 * Dynamically adapts to STANDARD (6-table), EXPANDED (9-table), and custom Room Editor WxH & shapes.
 */
export function buildWorld1RoomShell(
  mats: World1UnlitMaterialPool,
  theme: Diorama2DThemeSpec = getDioramaThemeForWorld(1),
  options: BuildWorld1RoomOptions = {}
): World1RoomBuildResult {
  const {
    roomSize = 'STANDARD',
    customShape = null,
    customContour = null,
    customLayout = null,
    usePbrLighting = false,
  } = options;
  const { worldTheme, exterior, layoutMode } = theme;
  const dims = getActive3DRoomDims(roomSize, customLayout);
  const effectiveShape: CustomRoomShape = customShape ?? theme.roomShape;
  const isExperimental = isExperimental3DWorldId(theme.id);
  const isOpenAir = !isExperimental && layoutMode === 'OPEN_AIR';
  const usePbr = isExperimental || usePbrLighting;

  const group = new THREE.Group();
  group.name = `room_shell_${theme.id}`;

  const geometries: THREE.BufferGeometry[] = [];
  const staticMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    staticMaterials.push(m);
    return m;
  };

  const makeSurfaceMat = (
    hex: string,
    roughness = 0.72,
    metalness = 0.08,
    doubleSided = false
  ) =>
    usePbr
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color(hex),
          roughness,
          metalness,
          side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
        })
      : new THREE.MeshBasicMaterial({
          color: new THREE.Color(hex),
          side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
        });

  const floorMat = makeSurfaceMat(worldTheme.floorBase, theme.id === 'neon' ? 0.28 : 0.68, theme.id === 'neon' ? 0.32 : 0.08);
  const initTileSpec = getSeamlessFloorTileSpec(theme, false);
  floorMat.userData = {
    ...floorMat.userData,
    tileW: initTileSpec.tileW,
    tileH: initTileSpec.tileH,
    nonRepeating: Boolean(initTileSpec.nonRepeating),
  };
  const backWallMat = makeSurfaceMat(worldTheme.wallBg, 0.78, 0.05, false);
  const leftWallMat = makeSurfaceMat(worldTheme.wallBg, 0.78, 0.05, false);
  const rightWallMat = makeSurfaceMat(worldTheme.wallBg, 0.78, 0.05, false);

  // 1 & 2. Thick 3D Diorama Floor Slab + Fascia Lip + Plinth + Base Trim (zero-flicker 60fps morph)
  const floorTransformGroup = new THREE.Group();
  floorTransformGroup.name = 'room_floor_transform';
  const slabFasciaH = 12;

  const buildSlabGeos = (shape2D: THREE.Shape) => {
    const nextFasciaGeo = new THREE.ExtrudeGeometry(shape2D, {
      depth: slabFasciaH,
      bevelEnabled: false,
    });
    nextFasciaGeo.rotateX(-Math.PI / 2);
    nextFasciaGeo.scale(1.003, 1, 1.004);
    nextFasciaGeo.translate(0, -slabFasciaH - 0.3, 0);

    const nextPlinthGeo = new THREE.ExtrudeGeometry(shape2D, {
      depth: WORLD1_PLINTH_H - slabFasciaH,
      bevelEnabled: false,
    });
    nextPlinthGeo.rotateX(-Math.PI / 2);
    nextPlinthGeo.translate(0, -WORLD1_PLINTH_H - 0.4, 0);

    const nextTrimGeo = new THREE.ExtrudeGeometry(shape2D, {
      depth: 5.5,
      bevelEnabled: false,
    });
    nextTrimGeo.rotateX(-Math.PI / 2);
    nextTrimGeo.scale(1.005, 1, 1.007);
    nextTrimGeo.translate(0, -slabFasciaH - 5.2, 0);

    return { nextFasciaGeo, nextPlinthGeo, nextTrimGeo };
  };

  const roomShape2D = buildRoomContourShape(effectiveShape, dims, customContour);
  const floorGeo = trackGeo(createShapedFloorGeometry(roomShape2D, dims, initTileSpec));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(0, 0, 0);
  floorMesh.receiveShadow = usePbr;
  floorMesh.name = 'room_floor';
  floorTransformGroup.add(floorMesh);

  // Chunky upper slab fascia band directly beneath y=0 so the floor reads as a solid 3D slab
  const slabFasciaMat = trackMat(makeSurfaceMat(exterior.plinthTop, 0.58, 0.16));
  const {
    nextFasciaGeo: initFasciaGeo,
    nextPlinthGeo: initPlinthGeo,
    nextTrimGeo: initTrimGeo,
  } = buildSlabGeos(roomShape2D);
  const slabFasciaGeo = trackGeo(initFasciaGeo);
  const slabFasciaMesh = new THREE.Mesh(slabFasciaGeo, slabFasciaMat);
  slabFasciaMesh.receiveShadow = usePbr;
  slabFasciaMesh.name = 'room_floor_fascia';
  floorTransformGroup.add(slabFasciaMesh);

  const plinthMat = trackMat(makeSurfaceMat(exterior.plinthSide, 0.72, 0.14));
  const plinthGeo = trackGeo(initPlinthGeo);
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.receiveShadow = usePbr;
  plinthMesh.name = 'room_plinth';
  floorTransformGroup.add(plinthMesh);

  const plinthTrimMat = trackMat(makeSurfaceMat(exterior.plinthTrim, 0.44, 0.35));
  const plinthTrimGeo = trackGeo(initTrimGeo);
  const plinthTrimMesh = new THREE.Mesh(plinthTrimGeo, plinthTrimMat);
  plinthTrimMesh.name = 'room_plinth_trim';
  floorTransformGroup.add(plinthTrimMesh);
  group.add(floorTransformGroup);

  // 3. Front Entrance Steps beneath active entrance door
  const leftWx = dims.leftX - WORLD1_CANON_CX;
  const rightWx = dims.rightX - WORLD1_CANON_CX;
  const backWz = dims.topY - WORLD1_CANON_CY;
  const frontWz = dims.botY - WORLD1_CANON_CY;
  const centerWx = (leftWx + rightWx) * 0.5;
  const centerWz = (backWz + frontWz) * 0.5;
  let latestDims: Active3DRoomDims = dims;
  let baseCenterWx = centerWx;
  let baseCenterWz = centerWz;
  let baseWidth = Math.max(1, dims.width);
  let baseDepth = Math.max(1, dims.depth);

  const stationCoords = getDioramaStationCoords(roomSize, customLayout);
  const [doorWorldX] = canonToWorld3D(stationCoords.doorX, stationCoords.doorY, 0);
  const stepTopMat = trackMat(makeSurfaceMat(exterior.plinthTop, 0.6, 0.18));
  const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(156, 14, 20)), stepTopMat);
  step1.position.set(doorWorldX, -7, frontWz + 10);
  step1.receiveShadow = usePbr;
  group.add(step1);

  const step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(176, 16, 26)), plinthMat);
  step2.position.set(doorWorldX, -20, frontWz + 16);
  group.add(step2);

  // 4. Bespoke 3D Experimental Architecture OR Open-Air Perimeter OR Classic Indoor Walls
  let openAirHandle: World1OpenAirHandle | null = null;
  let experimentalHandle: ExperimentalWorld3DHandle | null = null;
  let indoorWallsHandle: ReturnType<typeof buildIndoorRoomShellWalls> | null = null;

  if (isExperimental) {
    experimentalHandle = buildExperimentalWorld3D(theme.id as Diorama2DThemeId, dims);
    group.add(experimentalHandle.group);
  } else if (isOpenAir) {
    openAirHandle = buildWorld1OpenAirPerimeter(mats, theme);
    const sx = dims.width / 1416;
    const sz = dims.depth / 724;
    if (Math.abs(sx - 1) > 0.01 || Math.abs(sz - 1) > 0.01) {
      openAirHandle.group.scale.set(sx, 1, sz);
    }
    group.add(openAirHandle.group);
  } else {
    indoorWallsHandle = buildIndoorRoomShellWalls({
      group,
      dims,
      worldTheme,
      effectiveShape,
      customContour,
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
    });
  }

  const updateDimsInPlace = (
    nextDims: Active3DRoomDims,
    nextRoomSize: DioramaRoomSize,
    nextCustomLayout: CustomRoomLayout | null = null
  ): boolean => {
    latestDims = nextDims;
    if (isExperimental) return false;
    if (indoorWallsHandle && !indoorWallsHandle.updateDimsInPlace(nextDims)) {
      return false;
    }

    const nLeftWx = nextDims.leftX - WORLD1_CANON_CX;
    const nRightWx = nextDims.rightX - WORLD1_CANON_CX;
    const nBackWz = nextDims.topY - WORLD1_CANON_CY;
    const nFrontWz = nextDims.botY - WORLD1_CANON_CY;
    const nCenterWx = (nLeftWx + nRightWx) * 0.5;
    const nCenterWz = (nBackWz + nFrontWz) * 0.5;

    const sx = nextDims.width / baseWidth;
    const sz = nextDims.depth / baseDepth;
    floorTransformGroup.scale.set(sx, 1, sz);
    floorTransformGroup.position.set(
      nCenterWx - baseCenterWx * sx,
      0,
      nCenterWz - baseCenterWz * sz
    );
    if (floorMat.map && floorMat.map.wrapS === THREE.RepeatWrapping) {
      const tileW = (floorMat.userData.tileW as number) || initTileSpec.tileW;
      const tileH = (floorMat.userData.tileH as number) || initTileSpec.tileH;
      const uvTileW = (floorMesh.geometry.userData.uvTileW as number) || tileW;
      const uvTileH = (floorMesh.geometry.userData.uvTileH as number) || tileH;
      floorMat.map.repeat.set((sx * uvTileW) / tileW, (sz * uvTileH) / tileH);
    }
    if (backWallMat.map && backWallMat.map.wrapS === THREE.RepeatWrapping) {
      backWallMat.map.repeat.x = sx;
    }
    if (leftWallMat.map && leftWallMat.map.wrapS === THREE.RepeatWrapping) {
      leftWallMat.map.repeat.x = sz;
    }
    if (rightWallMat.map && rightWallMat.map.wrapS === THREE.RepeatWrapping) {
      rightWallMat.map.repeat.x = sz;
    }

    if (openAirHandle) {
      openAirHandle.group.scale.set(nextDims.width / 1416, 1, nextDims.depth / 724);
      openAirHandle.group.position.set(nCenterWx, 0, nCenterWz);
    }

    const nextStations = getDioramaStationCoords(nextRoomSize, nextCustomLayout);
    const [nextDoorWorldX] = canonToWorld3D(nextStations.doorX, nextStations.doorY, 0);
    step1.position.set(nextDoorWorldX, -7, nFrontWz + 10);
    step2.position.set(nextDoorWorldX, -20, nFrontWz + 16);
    return true;
  };

  const replaceMeshGeometry = (mesh: THREE.Mesh, nextGeo: THREE.BufferGeometry) => {
    const prevGeo = mesh.geometry;
    mesh.geometry = nextGeo;
    geometries.push(nextGeo);
    if (prevGeo && prevGeo !== nextGeo) {
      const idx = geometries.indexOf(prevGeo);
      if (idx !== -1) geometries.splice(idx, 1);
      prevGeo.dispose();
    }
  };

  const updateFloorContourInPlace = (
    contourPts: ReadonlyArray<readonly [number, number]> | null
  ): void => {
    floorTransformGroup.scale.set(1, 1, 1);
    floorTransformGroup.position.set(0, 0, 0);
    if (!contourPts || contourPts.length < 4) {
      baseCenterWx =
        ((latestDims.leftX - WORLD1_CANON_CX) + (latestDims.rightX - WORLD1_CANON_CX)) * 0.5;
      baseCenterWz =
        ((latestDims.topY - WORLD1_CANON_CY) + (latestDims.botY - WORLD1_CANON_CY)) * 0.5;
      baseWidth = Math.max(1, latestDims.width);
      baseDepth = Math.max(1, latestDims.depth);
    }

    const matTileW =
      typeof floorMat.userData.tileW === 'number' && floorMat.userData.tileW > 0
        ? floorMat.userData.tileW
        : initTileSpec.tileW;
    const matTileH =
      typeof floorMat.userData.tileH === 'number' && floorMat.userData.tileH > 0
        ? floorMat.userData.tileH
        : initTileSpec.tileH;
    const nonRepeating = Boolean(floorMat.userData.nonRepeating ?? initTileSpec.nonRepeating);

    const nextShape2D = buildRoomContourShape(effectiveShape, latestDims, contourPts);
    const nextFloorGeo = createShapedFloorGeometry(nextShape2D, latestDims, {
      tileW: matTileW,
      tileH: matTileH,
      nonRepeating,
    });
    const { nextFasciaGeo, nextPlinthGeo, nextTrimGeo } = buildSlabGeos(nextShape2D);

    replaceMeshGeometry(floorMesh, nextFloorGeo);
    replaceMeshGeometry(slabFasciaMesh, nextFasciaGeo);
    replaceMeshGeometry(plinthMesh, nextPlinthGeo);
    replaceMeshGeometry(plinthTrimMesh, nextTrimGeo);

    if (floorMat.map && floorMat.map.wrapS === THREE.RepeatWrapping && !nonRepeating) {
      floorMat.map.repeat.set(1, 1);
    }
  };

  const disposeMaterials = () => {
    for (const mat of [floorMat, backWallMat, leftWallMat, rightWallMat]) {
      mat.map?.dispose();
      mat.dispose();
    }
  };

  return {
    group,
    materials: {
      floorMat,
      backWallMat,
      leftWallMat,
      rightWallMat,
      floorMesh,
      dispose: disposeMaterials,
    },
    dims,
    isExperimental3D: isExperimental,
    updateOpenAir:
      openAirHandle || experimentalHandle
        ? (elapsedSec, isOutage) => {
            openAirHandle?.update(elapsedSec, isOutage);
            experimentalHandle?.update(elapsedSec, isOutage);
          }
        : undefined,
    updateDimsInPlace,
    updateFloorContourInPlace,
    updateWallCutaways: indoorWallsHandle
      ? (camera, allowOrbit, dt) => indoorWallsHandle?.updateWallCutaways(camera, allowOrbit, dt)
      : undefined,
    dispose: () => {
      openAirHandle?.dispose();
      experimentalHandle?.dispose();
      disposeMaterials();
      staticMaterials.forEach((m) => m.dispose());
      geometries.forEach((g) => g.dispose());
    },
  };
}
