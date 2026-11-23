import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import {
  Diorama2DThemeId,
  Diorama2DThemeSpec,
  getDioramaThemeForWorld,
} from '../diorama2d/diorama2dThemes';
import {
  DioramaRoomSize,
  FloorProjectorDelegate,
} from '../diorama2d/dioramaPerspective';
import { RoomProjectionProvider } from '../diorama2d/perspective/RoomProjectionContext';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import {
  buildIndoorRoomShellWalls,
  buildRoomContourShape,
  createShapedFloorGeometry,
} from './world1RoomShellWalls';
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
import {
  getSeamlessFloorTileSpec,
  World1FlatFloorSvg,
  World1SeamlessFloorTileSvg,
} from './World1FloorAssetSvg';
import { World1FlatBackWallSvg, World1FlatSideWallSvg } from './World1WallAssetSvgs';
import { buildWorld1OpenAirPerimeter, World1OpenAirHandle } from './world1OpenAirBuilder';
import {
  buildExperimentalWorld3D,
  isExperimental3DWorldId,
} from './experimental/buildExperimentalWorld3D';
import { ExperimentalWorld3DHandle } from './experimental/experimentalPbrMaterials';

export interface World1RoomMaterials {
  floorMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  backWallMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  leftWallMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  rightWallMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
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
  updateWallCutaways?: (camera: THREE.Camera, allowOrbit: boolean, dt: number) => void;
  dispose: () => void;
}

const FLAT_IDENTITY_PROJECTOR: FloorProjectorDelegate = {
  projectFloor: (x, y) => ({ x, y, scale: 1, p: 0.5, t: 0.5 }),
  unprojectFloor: (x, y) => ({ x, y }),
};

function rasterizeSvgElementToTexture(
  element: React.ReactElement,
  width: number,
  height: number,
  maxAnisotropy: number,
  onReady: (texture: THREE.CanvasTexture) => void,
  signal: { cancelled: boolean },
  useFlatProjector = false,
  customLayout: CustomRoomLayout | null = null
): void {
  const wrapped = React.createElement(
    RoomProjectionProvider,
    {
      env: {
        projector: useFlatProjector ? FLAT_IDENTITY_PROJECTOR : null,
        customLayout,
      },
      children: element,
    },
    element
  );
  const markup = renderToStaticMarkup(wrapped);

  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    URL.revokeObjectURL(url);
    if (signal.cancelled) return;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
    texture.needsUpdate = true;
    onReady(texture);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

export interface BuildWorld1RoomOptions {
  roomSize?: DioramaRoomSize;
  customShape?: CustomRoomShape | null;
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
  const backWallMat = makeSurfaceMat(worldTheme.wallBg, 0.78, 0.05, false);
  const leftWallMat = makeSurfaceMat(worldTheme.wallBg, 0.78, 0.05, false);
  const rightWallMat = makeSurfaceMat(worldTheme.wallBg, 0.78, 0.05, false);

  // 1 & 2. Shaped Floor Slab + Plinth + Rim grouped for zero-flicker 60fps in-place morphing
  const floorTransformGroup = new THREE.Group();
  floorTransformGroup.name = 'room_floor_transform';
  const roomShape2D = buildRoomContourShape(effectiveShape, dims);
  const floorGeo = trackGeo(createShapedFloorGeometry(roomShape2D, dims));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(0, 0, 0);
  floorMesh.receiveShadow = usePbr;
  floorMesh.name = 'room_floor';
  floorTransformGroup.add(floorMesh);

  const plinthMat = trackMat(makeSurfaceMat(exterior.plinthSide, 0.72, 0.14));
  const plinthGeo = trackGeo(
    new THREE.ExtrudeGeometry(roomShape2D, {
      depth: WORLD1_PLINTH_H,
      bevelEnabled: false,
    })
  );
  plinthGeo.rotateX(-Math.PI / 2);
  plinthGeo.translate(0, -WORLD1_PLINTH_H - 0.6, 0);
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.receiveShadow = usePbr;
  plinthMesh.name = 'room_plinth';
  floorTransformGroup.add(plinthMesh);

  const plinthTrimMat = trackMat(makeSurfaceMat(exterior.plinthTrim, 0.44, 0.35));
  const plinthTrimGeo = trackGeo(
    new THREE.ExtrudeGeometry(roomShape2D, {
      depth: 4.5,
      bevelEnabled: false,
    })
  );
  plinthTrimGeo.rotateX(-Math.PI / 2);
  plinthTrimGeo.scale(1.004, 1, 1.006);
  plinthTrimGeo.translate(0, -5.0, 0);
  floorTransformGroup.add(new THREE.Mesh(plinthTrimGeo, plinthTrimMat));
  group.add(floorTransformGroup);

  // 3. Front Entrance Steps beneath active entrance door
  const leftWx = dims.leftX - WORLD1_CANON_CX;
  const rightWx = dims.rightX - WORLD1_CANON_CX;
  const backWz = dims.topY - WORLD1_CANON_CY;
  const frontWz = dims.botY - WORLD1_CANON_CY;
  const centerWx = (leftWx + rightWx) * 0.5;
  const centerWz = (backWz + frontWz) * 0.5;
  const initWidth = Math.max(1, dims.width);
  const initDepth = Math.max(1, dims.depth);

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

    const sx = nextDims.width / initWidth;
    const sz = nextDims.depth / initDepth;
    floorTransformGroup.scale.set(sx, 1, sz);
    floorTransformGroup.position.set(
      nCenterWx - centerWx * sx,
      0,
      nCenterWz - centerWz * sz
    );
    if (floorMat.map && floorMat.map.wrapS === THREE.RepeatWrapping) {
      const tileW = (floorMat.userData.tileW as number) || 216;
      const tileH = (floorMat.userData.tileH as number) || 192;
      floorMat.map.repeat.set(nextDims.width / tileW, nextDims.depth / tileH);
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

export function bakeWorld1RoomTextures(options: {
  theme?: Diorama2DThemeSpec;
  floorThemeOverride?: Diorama2DThemeSpec | null;
  wallThemeOverride?: Diorama2DThemeSpec | null;
  roomSize?: DioramaRoomSize;
  customLayout?: CustomRoomLayout | null;
  materials: World1RoomMaterials;
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  isDecorUpgraded: boolean;
  waitingSlotY?: readonly number[];
  maxAnisotropy: number;
  onTextureApplied: () => void;
}): () => void {
  const {
    theme = getDioramaThemeForWorld(1),
    floorThemeOverride = null,
    wallThemeOverride = null,
    roomSize = 'STANDARD',
    customLayout = null,
    materials,
    isFloorUpgraded,
    isCarpetUpgraded,
    isDecorUpgraded,
    waitingSlotY,
    maxAnisotropy,
    onTextureApplied,
  } = options;
  const effectiveFloorTheme = floorThemeOverride ?? theme;
  const effectiveWallTheme = wallThemeOverride ?? theme;
  const signal = { cancelled: false };

  const assignTexture = (
    mat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial,
    tex: THREE.CanvasTexture
  ) => {
    if (signal.cancelled) {
      tex.dispose();
      return;
    }
    const prev = mat.map;
    mat.map = tex;
    mat.color.setHex(0xffffff);
    mat.needsUpdate = true;
    prev?.dispose();
    onTextureApplied();
  };

  const dims = getActive3DRoomDims(roomSize, customLayout);
  const tileSpec = getSeamlessFloorTileSpec(effectiveFloorTheme, isFloorUpgraded);
  if (tileSpec.nonRepeating) {
    rasterizeSvgElementToTexture(
      React.createElement(World1FlatFloorSvg, {
        theme: effectiveFloorTheme,
        roomSize,
        isFloorUpgraded,
        isCarpetUpgraded,
        waitingSlotY,
      }),
      1024,
      512,
      maxAnisotropy,
      (tex) => assignTexture(materials.floorMat, tex),
      signal,
      true,
      customLayout
    );
  } else {
    rasterizeSvgElementToTexture(
      React.createElement(World1SeamlessFloorTileSvg, {
        theme: effectiveFloorTheme,
        roomSize,
        isFloorUpgraded,
        isCarpetUpgraded,
        waitingSlotY,
      }),
      512,
      512,
      maxAnisotropy,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(dims.width / tileSpec.tileW, dims.depth / tileSpec.tileH);
        tex.needsUpdate = true;
        materials.floorMat.userData.tileW = tileSpec.tileW;
        materials.floorMat.userData.tileH = tileSpec.tileH;
        assignTexture(materials.floorMat, tex);
      },
      signal,
      true,
      customLayout
    );
  }

  // Skip baking flat indoor wall SVG textures for OPEN_AIR worlds and all 5 bespoke 3D Experimental worlds
  if (theme.layoutMode !== 'OPEN_AIR' && !isExperimental3DWorldId(theme.id)) {
    rasterizeSvgElementToTexture(
      React.createElement(World1FlatBackWallSvg, {
        theme: effectiveWallTheme,
        roomSize,
        isDecorUpgraded,
        hide3DReplacedFixtures: true,
      }),
      2048,
      1024,
      maxAnisotropy,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.needsUpdate = true;
        assignTexture(materials.backWallMat, tex);
      },
      signal,
      false,
      customLayout
    );

    rasterizeSvgElementToTexture(
      React.createElement(World1FlatSideWallSvg, {
        theme: effectiveWallTheme,
        roomSize,
        side: 'left',
        hide3DReplacedFixtures: true,
      }),
      1024,
      1024,
      maxAnisotropy,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.needsUpdate = true;
        assignTexture(materials.leftWallMat, tex);
      },
      signal,
      false,
      customLayout
    );

    rasterizeSvgElementToTexture(
      React.createElement(World1FlatSideWallSvg, {
        theme: effectiveWallTheme,
        roomSize,
        side: 'right',
        hide3DReplacedFixtures: true,
      }),
      1024,
      1024,
      maxAnisotropy,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.needsUpdate = true;
        assignTexture(materials.rightWallMat, tex);
      },
      signal,
      false,
      customLayout
    );
  }

  return () => {
    signal.cancelled = true;
  };
}
