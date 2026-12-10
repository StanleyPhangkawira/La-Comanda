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
  buildGroundShapesWithHoles,
  buildRoomSlabExtrudeGeos,
  createShapedFloorGeometry,
  extractGroundCutoutHoles,
  resolveExpUnderwaterHoles,
} from './world1FloorGeometry';
import { getSeamlessFloorTileSpec } from './World1FloorAssetSvg';
import type {
  CustomRoomShape,
  RoomCustomizationExtra,
} from '../../utils/roomCustomizationTypes';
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
import { getWorldVisualDefinition } from '../../worlds/worldVisualRegistry';

function createOuterVistaBackdropTex(skyTop: string, skyBottom: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, 210);
    sky.addColorStop(0, skyTop);
    sky.addColorStop(1, skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    [
      [96, 54, 42, 16],
      [280, 42, 54, 18],
      [420, 62, 38, 14],
    ].forEach(([cx, cy, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Distant rolling sunlit hills & garden trees visible through glassy windows & loggia
    ctx.fillStyle = '#86C25A';
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(0, 178);
    ctx.quadraticCurveTo(130, 142, 260, 172);
    ctx.quadraticCurveTo(390, 138, 512, 174);
    ctx.lineTo(512, 256);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#559638';
    [48, 128, 198, 294, 376, 458].forEach((tx, idx) => {
      ctx.beginPath();
      ctx.arc(tx, 186 + (idx % 2) * 8, 28 + (idx % 3) * 6, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export { bakeWorld1RoomTextures } from './world1RoomTextureBaker';

export interface World1RoomMaterials {
  floorMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  floorMesh?: THREE.Mesh;
  dispose: () => void;
}

export interface World1RoomBuildResult {
  group: THREE.Group;
  materials: World1RoomMaterials;
  dims: Active3DRoomDims;
  getLatestDims: () => Active3DRoomDims;
  isExperimental3D: boolean;
  updateOpenAir?: (elapsedSec: number, isOutage: boolean) => void;
  updateDimsInPlace?: (
    nextDims: Active3DRoomDims,
    roomSize: DioramaRoomSize,
    customLayout?: CustomRoomLayout | null
  ) => boolean;
  updateFloorContourInPlace?: (
    contourPts: ReadonlyArray<readonly [number, number]> | null,
    holes?: ReadonlyArray<ReadonlyArray<readonly [number, number]>> | null
  ) => void;
  updateWallCutaways?: (camera: THREE.Camera, allowOrbit: boolean, dt: number) => void;
  dispose: () => void;
}

export interface BuildWorld1RoomOptions {
  roomSize?: DioramaRoomSize;
  customShape?: CustomRoomShape | null;
  customContour?: Array<[number, number]> | null;
  groundHoles?: ReadonlyArray<ReadonlyArray<readonly [number, number]>> | null;
  extra?: RoomCustomizationExtra | null;
  customLayout?: CustomRoomLayout | null;
  usePbrLighting?: boolean;
  experimentalWorldMode?: boolean;
}

/**
 * Builds the 3D room shell across all 12 campaign worlds + 5 bespoke PBR experimental worlds.
 * Dynamically adapts to STANDARD, EXPANDED, sculpted contours, sunken pit holes, and custom WxH.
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
    groundHoles = null,
    extra = null,
    customLayout = null,
    usePbrLighting = false,
    experimentalWorldMode = true,
  } = options;
  const { worldTheme, exterior, layoutMode } = theme;
  const worldVisual = getWorldVisualDefinition(theme.id, experimentalWorldMode);
  const dims = getActive3DRoomDims(roomSize, customLayout);
  const liveDims: Active3DRoomDims = { ...dims };
  const effectiveShape: CustomRoomShape = customShape ?? theme.roomShape;
  const isExperimental = isExperimental3DWorldId(theme.id);
  const isOpenAir = !isExperimental && layoutMode === 'OPEN_AIR' && !worldVisual.forceIndoorCourtyardWalls;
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

  const floorMat = makeSurfaceMat(
    worldTheme.floorBase,
    theme.id === 'neon' ? 0.28 : mats.stylizedPbr ? 1.0 : 0.68,
    theme.id === 'neon' ? 0.32 : mats.stylizedPbr ? 0.04 : 0.08
  );
  if (mats.stylizedPbr && floorMat instanceof THREE.MeshStandardMaterial) {
    floorMat.envMapIntensity = 0.72;
    floorMat.normalScale.set(0.68, 0.68);
  }
  const initTileSpec = getSeamlessFloorTileSpec(theme, false);
  floorMat.userData = {
    ...floorMat.userData,
    tileW: initTileSpec.tileW,
    tileH: initTileSpec.tileH,
    nonRepeating: Boolean(initTileSpec.nonRepeating),
    scaleX: 1,
    scaleZ: 1,
    baseDims: { ...dims },
  };

  const floorTransformGroup = new THREE.Group();
  floorTransformGroup.name = 'room_floor_transform';
  const slabFasciaH = 12;

  const initHoles = [
    ...(groundHoles ?? extractGroundCutoutHoles(extra)),
    ...resolveExpUnderwaterHoles(isExperimental, theme.id, dims),
  ];
  const roomShapes2D = buildGroundShapesWithHoles({
    shapeKind: effectiveShape,
    dims,
    customContour,
    holes: initHoles,
  });
  const floorGeo = trackGeo(createShapedFloorGeometry(roomShapes2D, dims, initTileSpec));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(0, 0, 0);
  floorMesh.receiveShadow = usePbr;
  floorMesh.name = 'room_floor';
  floorTransformGroup.add(floorMesh);

  const slabFasciaMat = trackMat(makeSurfaceMat(exterior.plinthTop, 0.58, 0.16));
  const {
    nextFasciaGeo: initFasciaGeo,
    nextPlinthGeo: initPlinthGeo,
    nextTrimGeo: initTrimGeo,
  } = buildRoomSlabExtrudeGeos(roomShapes2D, slabFasciaH);
  const slabFasciaMesh = new THREE.Mesh(trackGeo(initFasciaGeo), slabFasciaMat);
  slabFasciaMesh.receiveShadow = usePbr;
  slabFasciaMesh.name = 'room_floor_fascia';
  floorTransformGroup.add(slabFasciaMesh);

  const plinthMat = trackMat(makeSurfaceMat(exterior.plinthSide, 0.72, 0.14));
  const plinthMesh = new THREE.Mesh(trackGeo(initPlinthGeo), plinthMat);
  plinthMesh.receiveShadow = usePbr;
  plinthMesh.name = 'room_plinth';
  floorTransformGroup.add(plinthMesh);

  const plinthTrimMat = trackMat(makeSurfaceMat(exterior.plinthTrim, 0.44, 0.35));
  const plinthTrimMesh = new THREE.Mesh(trackGeo(initTrimGeo), plinthTrimMat);
  plinthTrimMesh.name = 'room_plinth_trim';
  floorTransformGroup.add(plinthTrimMesh);
  group.add(floorTransformGroup);

  const leftWx = dims.leftX - WORLD1_CANON_CX;
  const rightWx = dims.rightX - WORLD1_CANON_CX;
  const backWz = dims.topY - WORLD1_CANON_CY;
  const frontWz = dims.botY - WORLD1_CANON_CY;
  const centerWx = (leftWx + rightWx) * 0.5;
  const centerWz = (backWz + frontWz) * 0.5;
  let baseCenterWx = centerWx;
  let baseCenterWz = centerWz;
  let baseWidth = Math.max(1, dims.width);
  let baseDepth = Math.max(1, dims.depth);

  // Indoor-only entrance steps (omitted in Open-Air & Experimental shells)
  let step1: THREE.Mesh | null = null;
  let step2: THREE.Mesh | null = null;
  if (!isOpenAir && !isExperimental) {
    const stationCoords = getDioramaStationCoords(roomSize, customLayout);
    const [doorWorldX] = canonToWorld3D(stationCoords.doorX, stationCoords.doorY, 0);
    const stepTopMat = trackMat(makeSurfaceMat(exterior.plinthTop, 0.6, 0.18));
    step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(156, 14, 20)), stepTopMat);
    step1.position.set(doorWorldX, -7, frontWz + 10);
    step1.receiveShadow = usePbr;
    group.add(step1);

    step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(176, 16, 26)), plinthMat);
    step2.position.set(doorWorldX, -20, frontWz + 16);
    group.add(step2);
  }

  let openAirHandle: World1OpenAirHandle | null = null;
  let experimentalHandle: ExperimentalWorld3DHandle | null = null;
  let indoorWallsHandle: ReturnType<typeof buildIndoorRoomShellWalls> | null = null;
  let outerVistaTex: THREE.CanvasTexture | null = null;

  if (isExperimental) {
    experimentalHandle = buildExperimentalWorld3D(theme.id as Diorama2DThemeId, dims);
    group.add(experimentalHandle.group);
  } else if (isOpenAir) {
    openAirHandle = buildWorld1OpenAirPerimeter(mats, theme);
    openAirHandle.group.position.set(centerWx, 0, centerWz);
    group.add(openAirHandle.group);
  } else {
    indoorWallsHandle = buildIndoorRoomShellWalls({
      group,
      dims,
      worldTheme,
      effectiveShape,
      customContour,
      usePbr,
      backWallMat: floorMat,
      leftWallMat: floorMat,
      rightWallMat: floorMat,
      leftWx,
      rightWx,
      backWz,
      frontWz,
      centerWx,
      makeSurfaceMat,
      trackGeo,
      trackMat,
    });
    outerVistaTex = createOuterVistaBackdropTex(
      worldVisual.forceIndoorCourtyardWalls ? '#7DD3FC' : worldTheme.skyTop,
      worldVisual.forceIndoorCourtyardWalls ? '#E0F2FE' : worldTheme.skyBottom
    );
    const outerVistaMat = trackMat(
      new THREE.MeshBasicMaterial(
        outerVistaTex
          ? { map: outerVistaTex, depthWrite: false }
          : { color: worldVisual.forceIndoorCourtyardWalls ? '#7DD3FC' : worldTheme.skyTop, depthWrite: false }
      )
    );
    const outerVistaPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(dims.width + 1200, 720)),
      outerVistaMat
    );
    outerVistaPlane.position.set(centerWx, 220, backWz - 210);
    outerVistaPlane.renderOrder = -10;
    outerVistaPlane.name = 'outer_world_vista';
    group.add(outerVistaPlane);
  }

  const updateDimsInPlace = (
    nextDims: Active3DRoomDims,
    nextRoomSize: DioramaRoomSize,
    nextCustomLayout: CustomRoomLayout | null = null
  ): boolean => {
    Object.assign(liveDims, nextDims);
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
    floorMat.userData.scaleX = sx;
    floorMat.userData.scaleZ = sz;

    if (
      floorMat.map &&
      floorMat.map.wrapS === THREE.RepeatWrapping &&
      !floorMat.userData.nonRepeating
    ) {
      const tileW = (floorMat.userData.tileW as number) || initTileSpec.tileW;
      const tileH = (floorMat.userData.tileH as number) || initTileSpec.tileH;
      const uvTileW = (floorMesh.geometry.userData.uvTileW as number) || tileW;
      const uvTileH = (floorMesh.geometry.userData.uvTileH as number) || tileH;
      const repX = (sx * uvTileW) / tileW;
      const repZ = (sz * uvTileH) / tileH;
      floorMat.map.repeat.set(repX, repZ);
      if (floorMat instanceof THREE.MeshStandardMaterial) {
        floorMat.normalMap?.repeat.set(repX, repZ);
        floorMat.roughnessMap?.repeat.set(repX, repZ);
      }
    }

    if (openAirHandle) {
      openAirHandle.group.position.set(nCenterWx, 0, nCenterWz);
    }

    if (step1 && step2) {
      const nextStations = getDioramaStationCoords(nextRoomSize, nextCustomLayout);
      const [nextDoorWorldX] = canonToWorld3D(nextStations.doorX, nextStations.doorY, 0);
      step1.position.set(nextDoorWorldX, -7, nFrontWz + 10);
      step2.position.set(nextDoorWorldX, -20, nFrontWz + 16);
    }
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
    contourPts: ReadonlyArray<readonly [number, number]> | null,
    holes: ReadonlyArray<ReadonlyArray<readonly [number, number]>> | null = null
  ): void => {
    floorTransformGroup.scale.set(1, 1, 1);
    floorTransformGroup.position.set(0, 0, 0);
    baseCenterWx =
      ((liveDims.leftX - WORLD1_CANON_CX) + (liveDims.rightX - WORLD1_CANON_CX)) * 0.5;
    baseCenterWz =
      ((liveDims.topY - WORLD1_CANON_CY) + (liveDims.botY - WORLD1_CANON_CY)) * 0.5;
    baseWidth = Math.max(1, liveDims.width);
    baseDepth = Math.max(1, liveDims.depth);
    floorMat.userData.scaleX = 1;
    floorMat.userData.scaleZ = 1;
    floorMat.userData.baseDims = { ...liveDims };

    const matTileW =
      typeof floorMat.userData.tileW === 'number' && floorMat.userData.tileW > 0
        ? floorMat.userData.tileW
        : initTileSpec.tileW;
    const matTileH =
      typeof floorMat.userData.tileH === 'number' && floorMat.userData.tileH > 0
        ? floorMat.userData.tileH
        : initTileSpec.tileH;
    const nonRepeating = Boolean(floorMat.userData.nonRepeating ?? initTileSpec.nonRepeating);

    const effectiveHoles = [
      ...(holes ?? []),
      ...resolveExpUnderwaterHoles(isExperimental, theme.id, liveDims),
    ];
    const nextShapes2D = buildGroundShapesWithHoles({
      shapeKind: effectiveShape,
      dims: liveDims,
      customContour: contourPts,
      holes: effectiveHoles,
    });
    const nextFloorGeo = createShapedFloorGeometry(nextShapes2D, liveDims, {
      tileW: matTileW,
      tileH: matTileH,
      nonRepeating,
    });
    const { nextFasciaGeo, nextPlinthGeo, nextTrimGeo } = buildRoomSlabExtrudeGeos(
      nextShapes2D,
      slabFasciaH
    );

    replaceMeshGeometry(floorMesh, nextFloorGeo);
    replaceMeshGeometry(slabFasciaMesh, nextFasciaGeo);
    replaceMeshGeometry(plinthMesh, nextPlinthGeo);
    replaceMeshGeometry(plinthTrimMesh, nextTrimGeo);

    if (floorMat.map && floorMat.map.wrapS === THREE.RepeatWrapping && !nonRepeating) {
      floorMat.map.repeat.set(1, 1);
      if (floorMat instanceof THREE.MeshStandardMaterial) {
        floorMat.normalMap?.repeat.set(1, 1);
        floorMat.roughnessMap?.repeat.set(1, 1);
      }
    }
  };

  const disposeMaterials = () => {
    floorMat.map?.dispose();
    if (floorMat instanceof THREE.MeshStandardMaterial) {
      floorMat.normalMap?.dispose();
      floorMat.roughnessMap?.dispose();
    }
    floorMat.dispose();
  };

  return {
    group,
    materials: {
      floorMat,
      floorMesh,
      dispose: disposeMaterials,
    },
    dims: liveDims,
    getLatestDims: () => ({ ...liveDims }),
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
      outerVistaTex?.dispose();
      disposeMaterials();
      staticMaterials.forEach((m) => m.dispose());
      geometries.forEach((g) => g.dispose());
    },
  };
}
