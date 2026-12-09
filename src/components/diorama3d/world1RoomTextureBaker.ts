import React from 'react';
import * as THREE from 'three';
import {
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
  getSeamlessFloorTileSpec,
  World1FlatFloorSvg,
  World1SeamlessFloorTileSvg,
} from './World1FloorAssetSvg';
import { Active3DRoomDims, getActive3DRoomDims } from './world1CameraMath';
import { applyFloorGeometryUvs } from './world1FloorGeometry';
import type { World1RoomMaterials } from './world1RoomBuilder';
import { rasterizeReactSvgToCanvas } from './svgTextureRasterizer';
import { isStylizedPbrBevelsEnabled } from './world1StylizedPbr';
import { createStylizedDiningTilePbrMaps } from './world1StylizedPbrMaps';
import { getEffectiveStageRoomLookConfig } from '../../state/roomLookStore';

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
  rasterizeReactSvgToCanvas({
    element: wrapped,
    width,
    height,
    onReady: (canvas) => {
      if (signal.cancelled) return;
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
      texture.needsUpdate = true;
      onReady(texture);
    },
  });
}

/**
 * Bakes world-faithful SVG floor textures onto the active 3D room shell materials,
 * preserving live `scaleX`/`scaleZ` repeats and switching UVs cleanly between repeating & bespoke worlds.
 */
export function bakeWorld1RoomTextures(options: {
  theme?: Diorama2DThemeSpec;
  floorThemeOverride?: Diorama2DThemeSpec | null;
  wallThemeOverride?: Diorama2DThemeSpec | null;
  roomSize?: DioramaRoomSize;
  customLayout?: CustomRoomLayout | null;
  materials: World1RoomMaterials;
  floorMesh?: THREE.Mesh;
  roomDims?: Active3DRoomDims;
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
    roomSize = 'STANDARD',
    customLayout = null,
    materials,
    floorMesh,
    roomDims,
    isFloorUpgraded,
    isCarpetUpgraded,
    waitingSlotY,
    maxAnisotropy,
    onTextureApplied,
  } = options;
  const effectiveFloorTheme = floorThemeOverride ?? theme;
  const signal = { cancelled: false };

  const assignTexture = (
    mat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial,
    tex: THREE.CanvasTexture,
    normalMap: THREE.Texture | null = null,
    roughnessMap: THREE.Texture | null = null
  ) => {
    if (signal.cancelled) {
      tex.dispose();
      normalMap?.dispose();
      roughnessMap?.dispose();
      return;
    }
    const prev = mat.map;
    mat.map = tex;
    mat.color.setHex(0xffffff);
    if (mat instanceof THREE.MeshStandardMaterial) {
      const prevNorm = mat.normalMap;
      const prevRough = mat.roughnessMap;
      mat.normalMap = normalMap;
      mat.roughnessMap = roughnessMap;
      mat.roughness = roughnessMap ? 1.0 : 0.68;
      if (normalMap) mat.normalScale.set(0.68, 0.68);
      prevNorm?.dispose();
      prevRough?.dispose();
    } else {
      normalMap?.dispose();
      roughnessMap?.dispose();
    }
    mat.needsUpdate = true;
    prev?.dispose();
    onTextureApplied();
  };

  const activeFloorMesh = floorMesh ?? materials.floorMesh;
  const baseDims =
    (materials.floorMat.userData?.baseDims as Active3DRoomDims | undefined) ??
    roomDims ??
    getActive3DRoomDims(roomSize, customLayout);
  const tileSpec = getSeamlessFloorTileSpec(effectiveFloorTheme, isFloorUpgraded);

  if (isStylizedPbrBevelsEnabled() && !floorThemeOverride && !tileSpec.nonRepeating) {
    // 4x4 seamless glazed tile atlas spans 2x2 periods of tileSpec so individual tile scale stays 1:1
    const look = getEffectiveStageRoomLookConfig();
    const pbrSet = createStylizedDiningTilePbrMaps(maxAnisotropy, {
      light: look.diningTileLight,
      dark: look.diningTileDark,
      grout: look.diningGrout,
    });
    materials.floorMat.userData.lookRole = 'diningFloor';
    const atlasTileW = tileSpec.tileW * 2;
    const atlasTileH = tileSpec.tileH * 2;
    if (activeFloorMesh?.geometry && activeFloorMesh.geometry.userData.nonRepeating) {
      applyFloorGeometryUvs(activeFloorMesh.geometry, baseDims, tileSpec);
    }
    const geoUserData = activeFloorMesh?.geometry?.userData;
    const uvTileW =
      typeof geoUserData?.uvTileW === 'number' && geoUserData.uvTileW > 0
        ? geoUserData.uvTileW
        : tileSpec.tileW;
    const uvTileH =
      typeof geoUserData?.uvTileH === 'number' && geoUserData.uvTileH > 0
        ? geoUserData.uvTileH
        : tileSpec.tileH;
    materials.floorMat.userData = {
      ...materials.floorMat.userData,
      tileW: atlasTileW,
      tileH: atlasTileH,
      nonRepeating: false,
    };
    const scaleX = Number(materials.floorMat.userData.scaleX) || 1;
    const scaleZ = Number(materials.floorMat.userData.scaleZ) || 1;
    const repX = (scaleX * uvTileW) / atlasTileW;
    const repZ = (scaleZ * uvTileH) / atlasTileH;
    pbrSet.map.repeat.set(repX, repZ);
    pbrSet.normalMap.repeat.set(repX, repZ);
    pbrSet.roughnessMap.repeat.set(repX, repZ);
    assignTexture(materials.floorMat, pbrSet.map, pbrSet.normalMap, pbrSet.roughnessMap);
    return () => {
      signal.cancelled = true;
    };
  }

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
      (tex) => {
        if (activeFloorMesh?.geometry && !activeFloorMesh.geometry.userData.nonRepeating) {
          applyFloorGeometryUvs(activeFloorMesh.geometry, baseDims, tileSpec);
        }
        materials.floorMat.userData = {
          ...materials.floorMat.userData,
          tileW: tileSpec.tileW,
          tileH: tileSpec.tileH,
          nonRepeating: true,
        };
        assignTexture(materials.floorMat, tex);
      },
      signal,
      true,
      customLayout
    );
  } else {
    rasterizeSvgElementToTexture(
      React.createElement(World1SeamlessFloorTileSvg, {
        theme: effectiveFloorTheme,
        roomSize: 'STANDARD',
        isFloorUpgraded,
        isCarpetUpgraded,
        waitingSlotY,
      }),
      512,
      512,
      maxAnisotropy,
      (tex) => {
        if (activeFloorMesh?.geometry && activeFloorMesh.geometry.userData.nonRepeating) {
          applyFloorGeometryUvs(activeFloorMesh.geometry, baseDims, tileSpec);
        }
        const geoUserData = activeFloorMesh?.geometry?.userData;
        const uvTileW =
          typeof geoUserData?.uvTileW === 'number' && geoUserData.uvTileW > 0
            ? geoUserData.uvTileW
            : tileSpec.tileW;
        const uvTileH =
          typeof geoUserData?.uvTileH === 'number' && geoUserData.uvTileH > 0
            ? geoUserData.uvTileH
            : tileSpec.tileH;
        const sx =
          Number(materials.floorMat.userData?.scaleX ?? activeFloorMesh?.parent?.scale.x ?? 1) || 1;
        const sz =
          Number(materials.floorMat.userData?.scaleZ ?? activeFloorMesh?.parent?.scale.z ?? 1) || 1;

        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set((sx * uvTileW) / tileSpec.tileW, (sz * uvTileH) / tileSpec.tileH);
        tex.needsUpdate = true;
        materials.floorMat.userData = {
          ...materials.floorMat.userData,
          tileW: tileSpec.tileW,
          tileH: tileSpec.tileH,
          nonRepeating: false,
        };
        assignTexture(materials.floorMat, tex);
      },
      signal,
      true,
      null
    );
  }

  return () => {
    signal.cancelled = true;
  };
}
