import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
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
import type { World1RoomMaterials } from './world1RoomBuilder';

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

/**
 * Bakes world-faithful SVG floor & wall textures onto the active 3D room shell materials.
 * Extracted from `world1RoomBuilder.ts` to keep room geometry & texture baking cleanly separated.
 */
export function bakeWorld1RoomTextures(options: {
  theme?: Diorama2DThemeSpec;
  floorThemeOverride?: Diorama2DThemeSpec | null;
  wallThemeOverride?: Diorama2DThemeSpec | null;
  roomSize?: DioramaRoomSize;
  customLayout?: CustomRoomLayout | null;
  materials: World1RoomMaterials;
  floorMesh?: THREE.Mesh;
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
      (tex) => {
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
    const activeFloorMesh = floorMesh ?? materials.floorMesh;
    const geoUserData = activeFloorMesh?.geometry?.userData;
    const uvTileW =
      typeof geoUserData?.uvTileW === 'number' && geoUserData.uvTileW > 0
        ? geoUserData.uvTileW
        : tileSpec.tileW;
    const uvTileH =
      typeof geoUserData?.uvTileH === 'number' && geoUserData.uvTileH > 0
        ? geoUserData.uvTileH
        : tileSpec.tileH;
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
        tex.repeat.set(uvTileW / tileSpec.tileW, uvTileH / tileSpec.tileH);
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
      customLayout
    );
  }

  // Indoor walls now render via `world1WallPanelsBuilder.ts` + `wallTileTextureCache.ts`
  // (`RepeatWrapping` 280px seamless wall strips), so legacy stretched wall SVG baking is skipped.

  return () => {
    signal.cancelled = true;
  };
}
