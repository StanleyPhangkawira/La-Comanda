import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import {
  DioramaRoomSize,
  FloorProjectorDelegate,
  getRoomBounds,
  ProjectionOverrides,
} from '../diorama2d/dioramaPerspective';
import { RoomProjectionProvider } from '../diorama2d/perspective/RoomProjectionContext';
import { renderCenterRugByWorld } from '../diorama2d/floors/centerRugsByWorld';
import { renderProjectedWaitingCarpetByWorld } from '../diorama2d/floors/waitingCarpetsByWorld';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import { canonToWorld3D } from './world1CameraMath';
import { getWorldVisualDefinition } from '../../worlds/worldVisualRegistry';
import {
  createKitchenCheckerTexture,
  makeFloorDecalMaterial,
  rasterizeStandaloneSvgToTexture,
} from './floorZoneTextureUtils';

const FLAT_IDENTITY_PROJECTOR: FloorProjectorDelegate = {
  projectFloor: (x, y) => ({ x, y, scale: 1, p: 0.5, t: 0.5 }),
  unprojectFloor: (x, y) => ({ x, y }),
};

const FLAT_PROJ_OVERRIDES: ProjectionOverrides = {
  projector: FLAT_IDENTITY_PROJECTOR,
  customLayout: null,
};

const RUG_VIEW_W = 680;
const RUG_VIEW_H = 760;
const RUG_TEX_W = 512;
const RUG_TEX_H = 572;

const WAITING_BASE_QX = 112;
const WAITING_BASE_TOPY = 184;
const WAITING_VIEW_W = 240;
const WAITING_VIEW_H = 690;
const WAITING_VIEW_MIN_X = WAITING_BASE_QX - WAITING_VIEW_W / 2;
const WAITING_VIEW_MIN_Y = 64;
const WAITING_BASE_CY = WAITING_VIEW_MIN_Y + WAITING_VIEW_H / 2;
const WAITING_TEX_W = 256;
const WAITING_TEX_H = 736;

const DEFAULT_WAITING_SLOT_Y = [278, 372, 466, 560, 654] as const;

export interface World1FloorZones3DHandle {
  group: THREE.Group;
  syncLayout: (params: {
    roomSize: DioramaRoomSize;
    customLayout: CustomRoomLayout | null;
    isFloorUpgraded: boolean;
    isCarpetUpgraded: boolean;
    waitingSlotY?: readonly number[];
    rugThemeOverride?: Diorama2DThemeSpec | null;
    waitingThemeOverride?: Diorama2DThemeSpec | null;
  }) => void;
  getTextureRevision?: () => number;
  dispose: () => void;
}

/**
 * Dedicated 3D floor zone manager for the Kitchen Floor slab, Center Rug, and Waiting Carpet.
 * Decouples these 3 movable/upgradable floor zones from the heavy 2048x1048 room floor SVG bake
 * so moving or resizing them in the Room Editor runs at 60fps on the GPU with zero re-baking.
 */
export function buildWorld1FloorZones3D(options: {
  theme: Diorama2DThemeSpec;
  usePbr: boolean;
  maxAnisotropy: number;
  experimentalWorldMode?: boolean;
  onTextureApplied?: () => void;
}): World1FloorZones3DHandle {
  const { theme, usePbr, maxAnisotropy, experimentalWorldMode = true, onTextureApplied } = options;
  const { worldTheme } = theme;
  const worldVisual = getWorldVisualDefinition(theme.id, experimentalWorldMode);
  const group = new THREE.Group();
  group.name = `floor_zones_3d_${theme.id}`;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. 3D Kitchen Floor Slab + Curb Trim
  const kitchenGroup = new THREE.Group();
  kitchenGroup.name = 'kitchen_floor_3d';
  const customKitchenPbr = worldVisual.createKitchenFloorPbrMaps?.({
    theme,
    maxAnisotropy,
  });
  const kitchenTex =
    customKitchenPbr?.map ??
    createKitchenCheckerTexture(
      worldTheme.kitchenTileA,
      worldTheme.kitchenTileB,
      maxAnisotropy
    );
  const kitchenSlabMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          map: kitchenTex,
          normalMap: customKitchenPbr?.normalMap ?? null,
          roughnessMap: customKitchenPbr?.roughnessMap ?? null,
          roughness: customKitchenPbr ? 0.85 : 0.72,
          metalness: 0.04,
          envMapIntensity: 0.45,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      : new THREE.MeshBasicMaterial({
          map: kitchenTex,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
  );
  const kitchenSlabGeo = trackGeo(new THREE.BoxGeometry(1, 1.4, 1));
  const kitchenSlab = new THREE.Mesh(kitchenSlabGeo, kitchenSlabMat);
  kitchenSlab.position.y = 0.7;
  kitchenSlab.receiveShadow = usePbr;
  kitchenGroup.add(kitchenSlab);

  const curbMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color(worldTheme.kitchenBorder),
          roughness: 0.55,
          metalness: 0.14,
          envMapIntensity: 0.5,
        })
      : new THREE.MeshBasicMaterial({
          color: new THREE.Color(worldTheme.kitchenBorder),
        })
  );
  const curbGeo = trackGeo(new THREE.BoxGeometry(1, 2.2, 1));
  const curbLeft = new THREE.Mesh(curbGeo, curbMat);
  const curbRight = new THREE.Mesh(curbGeo, curbMat);
  const curbTop = new THREE.Mesh(curbGeo, curbMat);
  const curbBot = new THREE.Mesh(curbGeo, curbMat);
  [curbLeft, curbRight, curbTop, curbBot].forEach((m) => {
    m.position.y = 1.1;
    m.receiveShadow = usePbr;
    kitchenGroup.add(m);
  });
  group.add(kitchenGroup);

  // 2. 3D Center Rug Decal Mesh
  const rugMat = trackMat(makeFloorDecalMaterial(usePbr));
  if (rugMat instanceof THREE.MeshStandardMaterial) {
    rugMat.roughness = 0.88;
    rugMat.metalness = 0.02;
    rugMat.envMapIntensity = 0.22;
  }
  const rugGeo = trackGeo(new THREE.PlaneGeometry(RUG_VIEW_W, RUG_VIEW_H));
  rugGeo.rotateX(-Math.PI / 2);
  const rugMesh = new THREE.Mesh(rugGeo, rugMat);
  rugMesh.name = 'center_rug_3d';
  rugMesh.position.y = 0.9;
  rugMesh.receiveShadow = usePbr;
  rugMesh.visible = false;
  group.add(rugMesh);

  // 3. 3D Waiting Line Carpet Runner Mesh
  const waitingMat = trackMat(makeFloorDecalMaterial(usePbr));
  if (waitingMat instanceof THREE.MeshStandardMaterial) {
    waitingMat.roughness = 0.88;
    waitingMat.metalness = 0.02;
    waitingMat.envMapIntensity = 0.22;
  }
  const waitingGeo = trackGeo(new THREE.PlaneGeometry(WAITING_VIEW_W, WAITING_VIEW_H));
  waitingGeo.rotateX(-Math.PI / 2);
  const waitingMesh = new THREE.Mesh(waitingGeo, waitingMat);
  waitingMesh.name = 'waiting_carpet_3d';
  waitingMesh.position.y = 1.1;
  waitingMesh.receiveShadow = usePbr;
  waitingMesh.visible = false;
  group.add(waitingMesh);

  let rugBakeKey = '';
  let waitingBakeKey = '';
  let rugSignal = { cancelled: false };
  let waitingSignal = { cancelled: false };
  let disposed = false;
  let textureRev = 0;

  const bakeRugIfNeeded = (
    isFloorUpgraded: boolean,
    rugTheme: Diorama2DThemeSpec,
    hasPaintedRug: boolean
  ) => {
    if ((!isFloorUpgraded && !hasPaintedRug) || (worldVisual.hideGenericCenterRug && !hasPaintedRug)) {
      rugMesh.visible = false;
      return;
    }
    const nextKey = `${rugTheme.id}|upgraded`;
    if (nextKey === rugBakeKey) {
      rugMesh.visible = Boolean(rugMat.map);
      return;
    }
    rugBakeKey = nextKey;
    rugSignal.cancelled = true;
    const sig = { cancelled: false };
    rugSignal = sig;

    const customRugPbr =
      rugTheme.id === theme.id
        ? worldVisual.createCenterRugPbrMaps?.({
            theme: rugTheme,
            maxAnisotropy,
            isFloorUpgraded,
          }) ?? null
        : null;
    if (customRugPbr) {
      const prev = rugMat.map;
      rugMat.map = customRugPbr.map;
      if (rugMat instanceof THREE.MeshStandardMaterial) {
        rugMat.normalMap?.dispose();
        rugMat.roughnessMap?.dispose();
        rugMat.normalMap = customRugPbr.normalMap;
        rugMat.roughnessMap = customRugPbr.roughnessMap;
      } else {
        customRugPbr.normalMap.dispose();
        customRugPbr.roughnessMap.dispose();
      }
      rugMat.needsUpdate = true;
      prev?.dispose();
      rugMesh.visible = true;
      textureRev += 1;
      onTextureApplied?.();
      return;
    }

    const rugNode = renderCenterRugByWorld(rugTheme, 'STANDARD', 0, 0, FLAT_PROJ_OVERRIDES);
    if (!rugNode) {
      rugMesh.visible = false;
      return;
    }
    const wrapped = React.createElement(
      RoomProjectionProvider,
      { env: { projector: FLAT_IDENTITY_PROJECTOR, customLayout: null }, children: null },
      React.createElement(
        'svg',
        {
          xmlns: 'http://www.w3.org/2000/svg',
          viewBox: `${-RUG_VIEW_W / 2} ${-RUG_VIEW_H / 2} ${RUG_VIEW_W} ${RUG_VIEW_H}`,
          width: RUG_TEX_W,
          height: RUG_TEX_H,
        },
        rugNode
      )
    );
    const markup = renderToStaticMarkup(wrapped);
    rasterizeStandaloneSvgToTexture(
      markup,
      RUG_TEX_W,
      RUG_TEX_H,
      maxAnisotropy,
      (tex) => {
        if (disposed || sig.cancelled) {
          tex.dispose();
          return;
        }
        const prev = rugMat.map;
        rugMat.map = tex;
        rugMat.needsUpdate = true;
        prev?.dispose();
        rugMesh.visible = true;
        textureRev += 1;
        onTextureApplied?.();
      },
      sig,
      `rug_svg|${nextKey}`
    );
  };

  const bakeWaitingIfNeeded = (
    isCarpetUpgraded: boolean,
    waitingTheme: Diorama2DThemeSpec,
    waitingSlotY?: readonly number[]
  ) => {
    const slotCount = waitingSlotY?.length ?? DEFAULT_WAITING_SLOT_Y.length;
    const nextKey = `${waitingTheme.id}|${isCarpetUpgraded ? 1 : 0}|${slotCount}`;
    if (nextKey === waitingBakeKey) {
      waitingMesh.visible = Boolean(waitingMat.map);
      return;
    }
    waitingBakeKey = nextKey;
    waitingSignal.cancelled = true;
    const sig = { cancelled: false };
    waitingSignal = sig;

    const customWaitingPbr =
      waitingTheme.id === theme.id
        ? worldVisual.createWaitingCarpetPbrMaps?.({
            theme: waitingTheme,
            maxAnisotropy,
            isCarpetUpgraded,
          }) ?? null
        : null;
    if (customWaitingPbr) {
      const prev = waitingMat.map;
      waitingMat.map = customWaitingPbr.map;
      if (waitingMat instanceof THREE.MeshStandardMaterial) {
        waitingMat.normalMap?.dispose();
        waitingMat.roughnessMap?.dispose();
        waitingMat.normalMap = customWaitingPbr.normalMap;
        waitingMat.roughnessMap = customWaitingPbr.roughnessMap;
      } else {
        customWaitingPbr.normalMap.dispose();
        customWaitingPbr.roughnessMap.dispose();
      }
      waitingMat.needsUpdate = true;
      prev?.dispose();
      waitingMesh.visible = true;
      textureRev += 1;
      onTextureApplied?.();
      return;
    }

    const canonicalSlots = DEFAULT_WAITING_SLOT_Y.slice(0, Math.max(1, slotCount));
    const waitingNode = renderProjectedWaitingCarpetByWorld(
      waitingTheme,
      'STANDARD',
      canonicalSlots,
      isCarpetUpgraded,
      FLAT_PROJ_OVERRIDES,
      null
    );
    if (!waitingNode) {
      waitingMesh.visible = false;
      return;
    }
    const wrapped = React.createElement(
      RoomProjectionProvider,
      { env: { projector: FLAT_IDENTITY_PROJECTOR, customLayout: null }, children: null },
      React.createElement(
        'svg',
        {
          xmlns: 'http://www.w3.org/2000/svg',
          viewBox: `${WAITING_VIEW_MIN_X} ${WAITING_VIEW_MIN_Y} ${WAITING_VIEW_W} ${WAITING_VIEW_H}`,
          width: WAITING_TEX_W,
          height: WAITING_TEX_H,
        },
        waitingNode
      )
    );
    const markup = renderToStaticMarkup(wrapped);
    rasterizeStandaloneSvgToTexture(
      markup,
      WAITING_TEX_W,
      WAITING_TEX_H,
      maxAnisotropy,
      (tex) => {
        if (disposed || sig.cancelled) {
          tex.dispose();
          return;
        }
        const prev = waitingMat.map;
        waitingMat.map = tex;
        waitingMat.needsUpdate = true;
        prev?.dispose();
        waitingMesh.visible = true;
        textureRev += 1;
        onTextureApplied?.();
      },
      sig,
      `waiting_svg|${nextKey}`
    );
  };

  const syncLayout: World1FloorZones3DHandle['syncLayout'] = ({
    roomSize,
    customLayout,
    isFloorUpgraded,
    isCarpetUpgraded,
    waitingSlotY,
    rugThemeOverride = null,
    waitingThemeOverride = null,
  }) => {
    const bounds = getRoomBounds(roomSize, customLayout ?? undefined);
    const kLeft = bounds.kitchenLeftX;
    const kRight = bounds.kitchenRightX;
    const kTop = bounds.kitchenTopY ?? bounds.canonTopY;
    const kBot = bounds.kitchenBotY ?? bounds.canonBotY;
    const kW = Math.max(16, kRight - kLeft);
    const kD = Math.max(16, kBot - kTop);
    const [kWx, , kWz] = canonToWorld3D((kLeft + kRight) * 0.5, (kTop + kBot) * 0.5, 0);

    kitchenGroup.position.set(kWx, 0, kWz);
    kitchenSlab.scale.set(kW, 1, kD);
    const kTilePeriod = 96;
    const kRepX = Math.max(0.5, kW / kTilePeriod);
    const kRepZ = Math.max(0.5, kD / kTilePeriod);
    kitchenTex.repeat.set(kRepX, kRepZ);
    if (customKitchenPbr) {
      customKitchenPbr.normalMap.repeat.set(kRepX, kRepZ);
      customKitchenPbr.roughnessMap.repeat.set(kRepX, kRepZ);
    }

    const curbThick = 7;
    const showFullPerimeter = Boolean(bounds.isCustomLayout || customLayout?.decorZones?.kitchenFloor);
    curbLeft.visible = true;
    curbLeft.scale.set(curbThick, 1, kD);
    curbLeft.position.set(-kW * 0.5, 1.1, 0);

    curbRight.visible = showFullPerimeter;
    curbRight.scale.set(curbThick, 1, kD);
    curbRight.position.set(kW * 0.5, 1.1, 0);

    curbTop.visible = showFullPerimeter;
    curbTop.scale.set(kW, 1, curbThick);
    curbTop.position.set(0, 1.1, -kD * 0.5);

    curbBot.visible = showFullPerimeter;
    curbBot.scale.set(kW, 1, curbThick);
    curbBot.position.set(0, 1.1, kD * 0.5);

    const middleCarpetOverride = customLayout?.decorZones?.middleCarpet;
    const rugCX = middleCarpetOverride?.x ?? (roomSize === 'EXPANDED' ? 660 : 670);
    const rugCY = middleCarpetOverride?.y ?? (roomSize === 'EXPANDED' ? 425 : 405);
    const [rugWx, , rugWz] = canonToWorld3D(rugCX, rugCY, 0);
    rugMesh.position.set(rugWx, 0.9, rugWz);
    bakeRugIfNeeded(isFloorUpgraded, rugThemeOverride ?? theme, Boolean(rugThemeOverride));

    const qX = customLayout
      ? customLayout.waitingZone.x
      : roomSize === 'EXPANDED'
      ? -24
      : WAITING_BASE_QX;
    const tyOff = customLayout
      ? customLayout.waitingZone.topY - WAITING_BASE_TOPY
      : roomSize === 'EXPANDED'
      ? -36
      : 0;
    const [waitWx, , waitWz] = canonToWorld3D(qX, WAITING_BASE_CY + tyOff, 0);
    waitingMesh.position.set(waitWx, 1.1, waitWz);
    bakeWaitingIfNeeded(isCarpetUpgraded, waitingThemeOverride ?? theme, waitingSlotY);
    textureRev += 1;
  };

  return {
    group,
    syncLayout,
    getTextureRevision: () => textureRev,
    dispose: () => {
      disposed = true;
      rugSignal.cancelled = true;
      waitingSignal.cancelled = true;
      kitchenTex.dispose();
      rugMat.map?.dispose();
      waitingMat.map?.dispose();
      if (kitchenSlabMat instanceof THREE.MeshStandardMaterial) {
        kitchenSlabMat.normalMap?.dispose();
        kitchenSlabMat.roughnessMap?.dispose();
      }
      if (rugMat instanceof THREE.MeshStandardMaterial) {
        rugMat.normalMap?.dispose();
        rugMat.roughnessMap?.dispose();
      }
      if (waitingMat instanceof THREE.MeshStandardMaterial) {
        waitingMat.normalMap?.dispose();
        waitingMat.roughnessMap?.dispose();
      }
      materials.forEach((m) => m.dispose());
      geometries.forEach((g) => g.dispose());
    },
  };
}
