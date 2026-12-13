import type * as THREE from 'three';
import type { Diorama2DThemeSpec } from '../components/diorama2d/diorama2dThemes';
import type { World1UnlitMaterialPool } from '../components/diorama3d/world1LightingAndMats';
import type { StylizedPbrTextureSet } from '../components/diorama3d/world1StylizedPbrMaps';
import type { RoomWallOpening } from '../utils/roomCustomizationTypes';

export interface WorldLightingEnvProfile {
  id: string;
  bgHex: string;
  ceilingHex: string;
  ceilingIntensity: number;
  floorHex: string;
  floorIntensity: number;
  windowHex: string;
  windowIntensity: number;
  wallLeftHex: string;
  wallRightHex: string;
  wallFrontHex: string;
  sconceHex: string;
  sconceIntensity: number;
}

export interface WorldPbrPaletteOverrides {
  tableSide?: string;
  tableTop?: string;
  clothShadow?: string;
  clothTop?: string;
  clothInner?: string;
  runnerColor?: string;
  chairLeg?: string;
  chairFrameLeg?: string;
  chairWood?: string;
  potDark?: string;
  potRim?: string;
  leafDark?: string;
  leafMid?: string;
  leafLight?: string;
  windowFrame?: string;
  windowFrameAccent?: string;
  flowerBoxLight?: string;
  flowerBoxDark?: string;
  windowLeafDark?: string;
  windowLeafMid?: string;
  windowLeafLight?: string;
  wallTrimHex?: string;
  kitchenCurb?: string;
}

export interface WorldArchPluginUpdateState {
  isDecorUpgraded: boolean;
  decorTier?: number;
  doorOpen: boolean;
  isOutage: boolean;
  elapsedSec: number;
}

export interface WorldArchPluginHandle {
  group: THREE.Group;
  update?: (state: WorldArchPluginUpdateState) => void;
  dispose: () => void;
}

export interface WorldArchBuildContext {
  mats: World1UnlitMaterialPool;
  theme: Diorama2DThemeSpec;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  roomW: number;
  roomD: number;
  usePbr: boolean;
}

export interface WorldSurfacePbrContext {
  theme: Diorama2DThemeSpec;
  maxAnisotropy: number;
  isFloorUpgraded?: boolean;
  isCarpetUpgraded?: boolean;
}

export interface WorldWallPbrResult {
  set: StylizedPbrTextureSet;
  normalScale: number;
  roughness: number;
  metalness: number;
  envMapIntensity: number;
  lookRole?: string;
}

export interface WorldVisualDefinition {
  id: string;
  useRoomLookPaletteOverrides?: boolean;
  perimeterWallHeight?: number;
  forceIndoorCourtyardWalls?: boolean;
  hideGenericCenterRug?: boolean;
  lightingEnv: WorldLightingEnvProfile;
  pbrPalette?: WorldPbrPaletteOverrides;
  centerRugEnvIntensity?: number;
  getDefaultBackWallOpenings?: (dims: {
    width: number;
    leftX: number;
    rightX: number;
  }) => RoomWallOpening[];
  createCustomFloorTexture?: (maxAnisotropy: number) => THREE.CanvasTexture | null;
  createFloorPbrMaps?: (ctx: WorldSurfacePbrContext) => StylizedPbrTextureSet | null;
  createWallPbrMaps?: (
    ctx: WorldSurfacePbrContext & { swatchId?: string | null }
  ) => WorldWallPbrResult | null;
  createCenterRugPbrMaps?: (ctx: WorldSurfacePbrContext) => StylizedPbrTextureSet | null;
  createWaitingCarpetPbrMaps?: (ctx: WorldSurfacePbrContext) => StylizedPbrTextureSet | null;
  createKitchenFloorPbrMaps?: (ctx: WorldSurfacePbrContext) => StylizedPbrTextureSet | null;
  buildCustomArch?: (ctx: WorldArchBuildContext) => {
    arch: WorldArchPluginHandle;
    includeSunlitOverlay?: boolean;
    sunlitWindowXs?: number[];
  } | null;
  buildIndoorWallTrim?: (ctx: {
    leftX: number;
    rightX: number;
    backZ: number;
    frontZ: number;
    winWorldXs: readonly number[];
    wallH?: number;
  }) => {
    group: THREE.Group;
    miniMenuGroup?: THREE.Group | null;
    dispose: () => void;
  } | null;
}
