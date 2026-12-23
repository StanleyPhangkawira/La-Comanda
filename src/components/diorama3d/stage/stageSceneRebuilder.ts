import * as THREE from 'three';
import { WorkerOutfitId } from '../../../types/game';
import { getDioramaThemeById, getDioramaThemeForWorld } from '../../diorama2d/diorama2dThemes';
import { Diorama2DThemeId } from '../../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import {
  createDefaultRoomLighting,
  CustomRoomShape,
  RoomCustomizationExtra,
} from '../../../utils/roomCustomizationTypes';
import { createWorld1MaterialPool } from '../world1LightingAndMats';
import {
  enablePbrShadowsOnHierarchy,
  setStylizedPbrBevelsEnabled,
} from '../world1StylizedPbr';
import { bakeWorld1RoomTextures, buildWorld1RoomShell } from '../world1RoomBuilder';
import { buildWorld1FloorZones3D } from '../world1FloorZones3D';
import { buildWorld1ArchProps } from '../world1ArchPropsBuilder';
import { createWorld1WallPanelsManager, World1WallPanelsHandle } from '../world1WallPanelsBuilder';
import { buildWorld1TablesManager } from '../world1TablesBuilder';
import { buildWorld1Stations } from '../world1StationsBuilder';
import { buildWorld1People3D } from '../world1People3DSync';
import { buildWorld1People2DBillboards } from '../world1People2DBillboards';
import { buildWorld11PatioAndAwning3D } from '../world11PatioAndAwning3D';
import { PbrLightingRigHandle } from '../pbrLightingRig';
import { getDefaultLightingMoodForExperimentalWorld } from '../experimental/buildExperimentalWorld3D';
import { getCrossWorldMaterialById } from '../../../utils/editor/crossWorldMaterials';
import { resolveDioramaThemeForSwatch } from '../svgTextureRasterizer';
import { ActiveStageHandles, IS_SOFTWARE_GL } from './stageTypes';
import { getEffectiveStageRoomLookConfig } from '../../../state/roomLookStore';
import { getWorldVisualDefinition } from '../../../worlds/worldVisualRegistry';
import { getDevicePerfProfile } from '../../../utils/devicePerfTier';
import { scheduleWorldAssetPrewarm } from '../cache/worldAssetPrewarmer';

export function resolveThemeFromMaterialSwatchId(swatchId?: string | null) {
  return resolveDioramaThemeForSwatch(swatchId, null);
}

export function resolveFloorSwatchUpgradedOverride(swatchId?: string | null): boolean | null {
  if (!swatchId) return null;
  const sw = getCrossWorldMaterialById(swatchId);
  if (!sw || sw.category !== 'FLOOR') return null;
  if (sw.isUpgraded === true) return true;
  if (sw.isUpgraded === false) return false;
  return null;
}

/**
 * Rebuilds per-world material pool, tables, stations, patio/awning, and people managers
 * cleanly without tearing down WebGLRenderer or PMREM lighting.
 */
export function rebuildStageWorldManagers(params: {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  handles: ActiveStageHandles;
  worldNumber: number;
  bonusThemeId: Diorama2DThemeId | null;
  tableMaterialId?: string | null;
  stylizedPbrPrototype?: boolean;
  experimentalWorldMode?: boolean;
  workerOutfitId?: WorkerOutfitId;
}): () => void {
  const {
    scene,
    renderer,
    handles: h,
    worldNumber,
    bonusThemeId,
    tableMaterialId = null,
    stylizedPbrPrototype = false,
    experimentalWorldMode = true,
    workerOutfitId = 'classic',
  } = params;
  const theme = bonusThemeId
    ? getDioramaThemeById(bonusThemeId)
    : getDioramaThemeForWorld(worldNumber);
  const tableTheme = resolveThemeFromMaterialSwatchId(tableMaterialId) ?? theme;
  scene.background = new THREE.Color(theme.exterior.backdropTop);

  if (h.people2DMgr) {
    scene.remove(h.people2DMgr.group);
    h.people2DMgr.dispose();
  }
  if (h.people3DMgr) {
    scene.remove(h.people3DMgr.group);
    h.people3DMgr.dispose();
  }
  if (h.patioAwningMgr) {
    scene.remove(h.patioAwningMgr.group);
    h.patioAwningMgr.dispose();
  }
  if (h.stationsMgr) {
    scene.remove(h.stationsMgr.group);
    h.stationsMgr.dispose();
  }
  if (h.tablesMgr) {
    scene.remove(h.tablesMgr.group);
    h.tablesMgr.dispose();
  }
  h.mats?.dispose();

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  setStylizedPbrBevelsEnabled(stylizedPbrPrototype);
  const mats = createWorld1MaterialPool(theme, {
    stylizedPbr: stylizedPbrPrototype,
    experimentalWorldMode,
  });
  const tableMats =
    tableTheme === theme
      ? mats
      : createWorld1MaterialPool(tableTheme, {
          stylizedPbr: stylizedPbrPrototype,
          experimentalWorldMode,
        });
  const tablesMgr = buildWorld1TablesManager(tableMats, tableTheme, maxAniso);
  const stationsMgr = buildWorld1Stations(mats, theme);
  // Lazy-init World 11 Patio & Awning only on World 11 (or on-demand when hasIndoorPatio activates)
  const patioAwningMgr = worldNumber === 11 ? buildWorld11PatioAndAwning3D(mats) : null;
  const people3DMgr = buildWorld1People3D(mats, workerOutfitId);
  const people2DMgr = stylizedPbrPrototype ? null : buildWorld1People2DBillboards(mats, maxAniso);

  if (stylizedPbrPrototype) {
    const allowDynamicActorCast = !getDevicePerfProfile(IS_SOFTWARE_GL).staticShadowMapOnly;
    enablePbrShadowsOnHierarchy(tablesMgr.group);
    enablePbrShadowsOnHierarchy(stationsMgr.group);
    if (patioAwningMgr) {
      enablePbrShadowsOnHierarchy(patioAwningMgr.group);
    }
    enablePbrShadowsOnHierarchy(people3DMgr.group, { castShadow: allowDynamicActorCast });
  }

  scene.add(tablesMgr.group);
  scene.add(stationsMgr.group);
  if (patioAwningMgr) {
    scene.add(patioAwningMgr.group);
  }
  scene.add(people3DMgr.group);
  if (people2DMgr) {
    scene.add(people2DMgr.group);
  }

  h.mats = mats;
  h.tablesMgr = tablesMgr;
  h.stationsMgr = stationsMgr;
  h.patioAwningMgr = patioAwningMgr;
  h.people3DMgr = people3DMgr;
  h.people2DMgr = people2DMgr;

  scheduleWorldAssetPrewarm(worldNumber);

  return () => {
    if (people2DMgr && h.people2DMgr === people2DMgr) {
      scene.remove(people2DMgr.group);
      people2DMgr.dispose();
      h.people2DMgr = null;
    }
    if (h.people3DMgr === people3DMgr) {
      scene.remove(people3DMgr.group);
      people3DMgr.dispose();
      h.people3DMgr = null;
    }
    if (h.patioAwningMgr) {
      scene.remove(h.patioAwningMgr.group);
      h.patioAwningMgr.dispose();
      h.patioAwningMgr = null;
    }
    if (h.stationsMgr === stationsMgr) {
      scene.remove(stationsMgr.group);
      stationsMgr.dispose();
      h.stationsMgr = null;
    }
    if (h.tablesMgr === tablesMgr) {
      scene.remove(tablesMgr.group);
      tablesMgr.dispose();
      h.tablesMgr = null;
    }
    if (tableMats !== mats) {
      tableMats.dispose();
    }
    if (h.mats === mats) {
      mats.dispose();
      h.mats = null;
    }
  };
}

/**
 * Granularly swaps ONLY the 3D people manager when `workerOutfitId` changes, leaving
 * tables, stations, material pool, and patio completely untouched.
 */
export function rebuildStagePeople3DOnly(params: {
  scene: THREE.Scene;
  handles: ActiveStageHandles;
  workerOutfitId: WorkerOutfitId;
  stylizedPbrPrototype?: boolean;
}): void {
  const { scene, handles: h, workerOutfitId, stylizedPbrPrototype = false } = params;
  if (!h.mats) return;
  if (h.people3DMgr) {
    scene.remove(h.people3DMgr.group);
    h.people3DMgr.dispose();
  }
  const people3DMgr = buildWorld1People3D(h.mats, workerOutfitId);
  if (stylizedPbrPrototype) {
    const allowDynamicActorCast = !getDevicePerfProfile(IS_SOFTWARE_GL).staticShadowMapOnly;
    enablePbrShadowsOnHierarchy(people3DMgr.group, { castShadow: allowDynamicActorCast });
  }
  scene.add(people3DMgr.group);
  h.people3DMgr = people3DMgr;
}

/**
 * Granularly swaps ONLY the tables manager when a Room Editor table material swatch changes,
 * leaving stations, people, and room materials untouched.
 */
export function rebuildStageTablesOnly(params: {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  handles: ActiveStageHandles;
  worldNumber: number;
  bonusThemeId: Diorama2DThemeId | null;
  tableMaterialId: string | null;
  stylizedPbrPrototype?: boolean;
  experimentalWorldMode?: boolean;
}): () => void {
  const {
    scene,
    renderer,
    handles: h,
    worldNumber,
    bonusThemeId,
    tableMaterialId,
    stylizedPbrPrototype = false,
    experimentalWorldMode = true,
  } = params;
  if (!h.mats) return () => {};
  const theme = bonusThemeId
    ? getDioramaThemeById(bonusThemeId)
    : getDioramaThemeForWorld(worldNumber);
  const tableTheme = resolveThemeFromMaterialSwatchId(tableMaterialId) ?? theme;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  if (h.tablesMgr) {
    scene.remove(h.tablesMgr.group);
    h.tablesMgr.dispose();
  }
  const tableMats =
    tableTheme === theme
      ? h.mats
      : createWorld1MaterialPool(tableTheme, {
          stylizedPbr: stylizedPbrPrototype,
          experimentalWorldMode,
        });
  const tablesMgr = buildWorld1TablesManager(tableMats, tableTheme, maxAniso);
  if (stylizedPbrPrototype) {
    enablePbrShadowsOnHierarchy(tablesMgr.group);
  }
  scene.add(tablesMgr.group);
  h.tablesMgr = tablesMgr;

  return () => {
    if (tableMats !== h.mats) {
      tableMats.dispose();
    }
  };
}

/**
 * Granular room shell & architectural props rebuild when room dimensions or shape change.
 */
export function rebuildStageRoomAndArchProps(params: {
  scene: THREE.Scene;
  renderer?: THREE.WebGLRenderer | null;
  handles: ActiveStageHandles;
  worldNumber: number;
  bonusThemeId: Diorama2DThemeId | null;
  roomSize: DioramaRoomSize;
  customShape: CustomRoomShape | null;
  customContour?: Array<[number, number]> | null;
  groundHoles?: ReadonlyArray<ReadonlyArray<readonly [number, number]>> | null;
  customLayout?: CustomRoomLayout | null;
  usePbrLighting: boolean;
  isExperimental: boolean;
  experimentalWorldMode?: boolean;
}): () => void {
  const {
    scene,
    renderer = null,
    handles: h,
    worldNumber,
    bonusThemeId,
    roomSize,
    customShape,
    customContour = null,
    groundHoles = null,
    customLayout = null,
    usePbrLighting,
    isExperimental,
    experimentalWorldMode = true,
  } = params;

  const mats = h.mats;
  if (!mats) return () => {};

  const theme = bonusThemeId
    ? getDioramaThemeById(bonusThemeId)
    : getDioramaThemeForWorld(worldNumber);

  if (h.room) {
    (h.room.group.userData.wallPanelsMgr as World1WallPanelsHandle | undefined)?.dispose();
    scene.remove(h.room.group);
    h.room.dispose();
  }
  if (h.floorZones) {
    scene.remove(h.floorZones.group);
    h.floorZones.dispose();
  }
  if (h.archProps) {
    scene.remove(h.archProps.group);
    h.archProps.dispose();
  }

  const room = buildWorld1RoomShell(mats, theme, {
    roomSize,
    customShape,
    customContour,
    groundHoles,
    customLayout,
    usePbrLighting,
    experimentalWorldMode,
  });
  if (!room.group.userData.wallPanelsMgr) {
    const extraPanelsMgr = createWorld1WallPanelsManager();
    room.group.add(extraPanelsMgr.group);
    room.group.userData.wallPanelsMgr = extraPanelsMgr;
  }
  room.group.userData.wallTheme = theme;
  scene.add(room.group);
  h.room = room;

  const maxAnisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  const floorZones = buildWorld1FloorZones3D({
    theme,
    usePbr: isExperimental || usePbrLighting,
    maxAnisotropy,
    experimentalWorldMode,
  });
  scene.add(floorZones.group);
  h.floorZones = floorZones;

  const archProps = buildWorld1ArchProps(mats, theme, {
    roomSize,
    customShape,
    customLayout,
    experimentalWorldMode,
  });
  if (mats.stylizedPbr) {
    archProps.group.children.forEach((child) => {
      if (child.name.startsWith('planter_3d_') || child.name === 'cocina_range_hood') {
        enablePbrShadowsOnHierarchy(child);
      }
    });
  }
  archProps.group.visible = !isExperimental;
  scene.add(archProps.group);
  h.archProps = archProps;

  return () => {
    if (h.room === room) {
      (room.group.userData.wallPanelsMgr as World1WallPanelsHandle | undefined)?.dispose();
      scene.remove(room.group);
      room.dispose();
      h.room = null;
    }
    if (h.floorZones === floorZones) {
      scene.remove(floorZones.group);
      floorZones.dispose();
      h.floorZones = null;
    }
    if (h.archProps === archProps) {
      scene.remove(archProps.group);
      archProps.dispose();
      h.archProps = null;
    }
  };
}

export function applyStagePbrLighting(params: {
  rig: PbrLightingRigHandle;
  worldNumber: number;
  bonusThemeId: Diorama2DThemeId | null;
  isExperimental: boolean;
  stylizedPbrPrototype?: boolean;
  experimentalWorldMode?: boolean;
  customizationExtra: RoomCustomizationExtra | null;
  isOutage: boolean;
  roomWidth?: number;
  roomDepth?: number;
}): void {
  const {
    rig,
    worldNumber,
    bonusThemeId,
    isExperimental,
    stylizedPbrPrototype = false,
    experimentalWorldMode = true,
    customizationExtra,
    isOutage,
    roomWidth,
    roomDepth,
  } = params;
  const theme = bonusThemeId
    ? getDioramaThemeById(bonusThemeId)
    : getDioramaThemeForWorld(worldNumber);
  const baseLighting = customizationExtra?.lighting ?? createDefaultRoomLighting('DEFAULT');
  const resolvedConfig =
    isExperimental && baseLighting.preset === 'DEFAULT' && bonusThemeId
      ? {
          ...createDefaultRoomLighting(getDefaultLightingMoodForExperimentalWorld(bonusThemeId)),
          enableShadows: baseLighting.enableShadows,
        }
      : baseLighting;

  const worldVisual = getWorldVisualDefinition(theme.id, experimentalWorldMode);
  rig.applyConfig(resolvedConfig, {
    isExperimental,
    stylizedPbrPrototype,
    isSoftwareGl: IS_SOFTWARE_GL,
    isOutage,
    fallbackBackdropHex: theme.exterior.backdropTop,
    roomWidth,
    roomDepth,
    lookConfig: getEffectiveStageRoomLookConfig(),
    worldEnvProfile: worldVisual.lightingEnv,
  });
}

export function triggerStageTextureBake(params: {
  handles: ActiveStageHandles;
  renderer: THREE.WebGLRenderer;
  worldNumber: number;
  bonusThemeId: Diorama2DThemeId | null;
  floorMaterialId?: string | null;
  wallMaterialId?: string | null;
  roomSize: DioramaRoomSize;
  customLayout?: CustomRoomLayout | null;
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  isDecorUpgraded: boolean;
  waitingSlotY?: readonly number[];
  experimentalWorldMode?: boolean;
}): (() => void) | undefined {
  const {
    handles,
    renderer,
    worldNumber,
    bonusThemeId,
    floorMaterialId = null,
    wallMaterialId = null,
    roomSize,
    customLayout = null,
    isFloorUpgraded,
    isCarpetUpgraded,
    isDecorUpgraded,
    waitingSlotY,
    experimentalWorldMode = true,
  } = params;
  const room = handles.room;
  if (!room) return undefined;
  const theme = bonusThemeId
    ? getDioramaThemeById(bonusThemeId)
    : getDioramaThemeForWorld(worldNumber);
  const floorUpgradedOverride = resolveFloorSwatchUpgradedOverride(floorMaterialId);
  return bakeWorld1RoomTextures({
    theme,
    floorThemeOverride: resolveThemeFromMaterialSwatchId(floorMaterialId),
    wallThemeOverride: resolveThemeFromMaterialSwatchId(wallMaterialId),
    roomSize,
    customLayout,
    materials: room.materials,
    floorMesh: room.materials.floorMesh,
    roomDims: room.getLatestDims?.() ?? room.dims,
    isFloorUpgraded: floorUpgradedOverride ?? isFloorUpgraded,
    isCarpetUpgraded,
    isDecorUpgraded,
    waitingSlotY,
    maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    experimentalWorldMode,
    onTextureApplied: () => {},
  });
}
