import { CustomRoomLayout, SerializedCustomLevelTable } from './customRoomLayout';
import { DioramaRoomSize } from '../components/diorama2d/dioramaPerspective';
import type { FloorZoneNode, ZonePortal } from '../engine/topology/floorZoneGraphTypes';
import type { WorldWindowStyle } from '../data/themes/types';

export type CustomRoomShape = 'RECT' | 'OCTAGON' | 'TERRACE' | 'L_LOUNGE' | 'COURTYARD';

export type LightingMoodPreset =
  | 'DEFAULT'
  | 'DAYLIGHT'
  | 'GOLDEN_HOUR'
  | 'BISTRO_EVENING'
  | 'MIDNIGHT_NEON'
  | 'DEEP_SEA';

export type ElevationMaterialStyle = 'WOOD_DECK' | 'STONE_TERRACE' | 'BRASS_MEZZANINE' | 'GLASS_SKY';

export type DeckSupportStyle = 'AUTO' | 'SOLID' | 'SUPPORTS';

export type FloorSlabKind = 'GROUND' | 'UPPER' | 'PLATFORM' | 'SUNKEN';
export type StoryId = '1F' | '2F' | '3F' | 'CUSTOM';
export type FloorSlabRailingMode = 'NONE' | 'AUTO' | 'CUSTOM';
export type FloorSlabSupportStyle = 'AUTO' | 'SOLID' | 'SUPPORTS' | 'FLOATING';

export interface FloorSlab {
  id: string;
  label: string;
  story: StoryId;
  kind: FloorSlabKind;
  /** Exact top walkable Y (0 = 1F, 128 = 2F, 256 = 3F, -24 = Sunken Pit, +24/+64 = Platforms). */
  elevationY: number;
  /** Simplified clockwise canonical outer contour polygon. */
  contour: Array<[number, number]>;
  /** Counter-clockwise interior polygon cutouts (atriums, stairwells, carved courtyards). */
  holes?: Array<Array<[number, number]>>;
  /** Optional 64×64 cell backing for grid-sculpted regions. */
  cells?: string[];
  supportStyle: FloorSlabSupportStyle;
  railingMode: FloorSlabRailingMode;
  railingStyleId?: FenceStyleId;
  hasSteps?: boolean;
  materialStyle?: ElevationMaterialStyle;
  floorMaterialId?: string;
  fasciaHex?: string;
  trimHex?: string;
  autoWalls?: boolean;
}

/** Vertical elevation bounds: -128 deep sunken bay up to +1680 (3× expanded 3-story build ceiling). */
export const DECK_ELEVATION_MIN = -128;
export const DECK_ELEVATION_MAX = 1680;

export type PlaceablePropKind =
  | 'AQUARIUM_TANK'
  | 'PLANTER'
  | 'RUG'
  | 'PARTITION'
  | 'LAMP_POST'
  | 'LOUNGE_SOFA';

export interface RoomLightingConfig {
  preset: LightingMoodPreset;
  enableShadows: boolean;
  keyIntensity: number; // 0.35..2.0
  ambientIntensity: number; // 0.25..1.6
  fixtureGlow: number; // 0.2..2.0
}

export interface RoomElevationZone {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  d: number;
  elevation: number; // -128..+1680 world units (0 = flush)
  hasSteps: boolean;
  hasRailing: boolean;
  materialStyle: ElevationMaterialStyle;
  /** Solid plinth vs open architectural columns/beams (AUTO switches to SUPPORTS above Y=112). */
  supportStyle?: DeckSupportStyle;
  /** Optional cross-world floor swatch ID (renders seamless repeating world floor texture). */
  floorMaterialId?: string;
  /** True for freely placeable height-adjustable architectural floor slabs from Build → Floor. */
  isFreeFloor?: boolean;
  /** Coarse 128×128 cells for custom-shaped upper floors (unified with Ground Floor). */
  cells?: string[];
  /** Simplified clockwise canonical contour polygon derived from `cells`. */
  contour?: Array<[number, number]>;
}

export type StaircaseStyleId =
  | 'stair_w1'
  | 'stair_w2'
  | 'stair_w3'
  | 'stair_w4'
  | 'stair_w5'
  | 'stair_w6'
  | 'stair_w7'
  | 'stair_w8'
  | 'stair_w9'
  | 'stair_w10'
  | 'stair_w11'
  | 'stair_w12';

export interface RoomStaircase {
  id: string;
  styleId: StaircaseStyleId;
  x: number;
  y: number;
  width: number;
  run: number;
  bottomY: number;
  topY: number;
  /** Radians; 0 climbs toward -Y (back), PI/2 climbs +X, PI climbs +Y (front), -PI/2 climbs -X. */
  rotationY: number;
  tintHex?: string;
}

export type FenceStyleId =
  | 'fence_wrought_iron'
  | 'fence_timber_picket'
  | 'fence_boxwood_hedge'
  | 'fence_vip_velvet'
  | 'fence_herb_planter'
  | 'fence_stone_balustrade'
  | 'fence_zen_bamboo'
  | 'fence_coastal_rope'
  | 'fence_brick_iron'
  | 'fence_cafe_glass'
  | 'fence_terracotta_lattice'
  | 'fence_bistro_glow';

export interface RoomFenceRun {
  id: string;
  styleId: FenceStyleId;
  /** Ordered canonical polyline vertices painted by the user. */
  points: Array<{ x: number; y: number }>;
  elevationY: number;
  tintHex?: string;
}

export interface RoomCustomProp {
  id: string;
  kind: PlaceablePropKind;
  x: number;
  y: number;
  rotation: number; // radians
  scale: number; // 0.7..1.45
  /** Optional cross-world variant id from `CROSS_WORLD_PROP_REGISTRY`. */
  variantId?: string;
  /** Optional accent tint override hex. */
  tintHex?: string;
  /** Optional resting Y elevation when snapped onto an elevated deck/terrace. */
  surfaceElevationY?: number;
}

export type WallOpeningKind = 'WINDOW' | 'ARCHWAY' | 'DOOR' | 'PASS_WINDOW';

export interface RoomWallOpening {
  id: string;
  kind: WallOpeningKind;
  /** Offset along panel tangent relative to panel center (-length/2 .. +length/2). */
  offsetAlong: number;
  width: number;
  /** Sill elevation relative to panel.bottomY (0 for walk-through archways/doors). */
  sillY: number;
  height: number;
  /** True when automatically carved by an intersecting deck stair or corridor. */
  autoGenerated?: boolean;
  /** Optional custom painted frame/casing hex color (set via contextual Paint arc). */
  frameColor?: string;
  /** Optional world window style override (`café`, `arched`, `clockwork`, `stained`, `porthole`, `loft`, `greenhouse`, `starry`). */
  windowStyle?: WorldWindowStyle;
  /** Optional custom shutter hex color override for shuttered window styles. */
  shutterColor?: string;
}

export interface RoomWallPanel {
  id: string;
  x: number;
  y: number;
  length: number;
  bottomY: number;
  height: number;
  thickness: number;
  rotationY: number;
  wallMaterialId?: string;
  /** True when auto-generated from sculpted `customContour` perimeter edges. */
  autoContour?: boolean;
  /** Architectural openings (windows, walk-through archways, doors, pass windows) carved in this wall. */
  openings?: RoomWallOpening[];
}

export interface RoomCustomizationExtra {
  roomShape: CustomRoomShape | null; // null = use active world's default shape
  lighting: RoomLightingConfig;
  elevationZones: RoomElevationZone[];
  customProps: RoomCustomProp[];
  /** Cross-world material swatch IDs active in Room Editor. */
  activeMaterials?: {
    floor?: string;
    wall?: string;
    table?: string;
    rug?: string;
    waiting?: string;
    trim?: string;
  };
  /** Connected multi-floor / multi-room zone graph nodes authored in Studio v2. */
  floorZones?: FloorZoneNode[];
  /** Stair, ramp, and archway portals connecting `floorZones`. */
  zonePortals?: ZonePortal[];
  /** Coarse 128x128 grid cells for freeform Add/Carve Room sculpting ("col,row"). */
  roomCells?: string[];
  /** Derived simplified clockwise canonical polygon from `roomCells` (overrides preset shape when >=4 verts). */
  customContour?: Array<[number, number]>;
  /** Independent 3D thick wall panels (seeded from initial room bounds when absent). */
  wallPanels?: RoomWallPanel[];
  /** When true (default), floor sculpting automatically wraps outer perimeter walls along `customContour`. */
  autoWrapContourWalls?: boolean;
  /** Standalone world-themed 3D staircases (auto-snap between floor heights & walkable by pathfinding). */
  staircases?: RoomStaircase[];
  /** Paint-to-draw restaurant fences with repeating modular posts & panels (auto-connecting corners). */
  fences?: RoomFenceRun[];
  /** Unified canonical floor slabs across 1F, 2F, 3F, Platforms, and Sunken Pits (with polygon holes & islands). */
  floorSlabs?: FloorSlab[];
}

export interface NamedRoomPreset {
  id: string;
  name: string;
  updatedAt: number;
  roomSize: DioramaRoomSize;
  room: CustomRoomLayout;
  tables: SerializedCustomLevelTable[];
  extra: RoomCustomizationExtra;
}

export interface LightingMoodSpec {
  id: LightingMoodPreset;
  label: string;
  shortLabel: string;
  keyColor: string;
  hemiSky: string;
  hemiGround: string;
  fixtureColor: string;
  backdropTint: string | null;
  defaultKey: number;
  defaultAmbient: number;
  defaultGlow: number;
  sunAzimuth: number;
  sunElevation: number;
  cssOverlay: string;
}

import {
  createDefaultRoomLighting,
  LIGHTING_MOOD_SPECS,
  PLACEABLE_PROP_CATALOG,
  ROOM_SHAPE_OPTIONS,
} from './roomCustomizationCatalogs';

export {
  createDefaultRoomLighting,
  LIGHTING_MOOD_SPECS,
  PLACEABLE_PROP_CATALOG,
  ROOM_SHAPE_OPTIONS,
};

export function createDefaultRoomCustomizationExtra(): RoomCustomizationExtra {
  return {
    roomShape: null,
    lighting: createDefaultRoomLighting('DEFAULT'),
    elevationZones: [],
    customProps: [],
  };
}

export function cloneRoomCustomizationExtra(
  extra: RoomCustomizationExtra
): RoomCustomizationExtra {
  return {
    roomShape: extra.roomShape,
    lighting: { ...extra.lighting },
    elevationZones: extra.elevationZones.map((z) => ({
      ...z,
      ...(z.cells ? { cells: [...z.cells] } : {}),
      ...(z.contour ? { contour: z.contour.map(([x, y]) => [x, y] as [number, number]) } : {}),
    })),
    customProps: extra.customProps.map((p) => ({ ...p })),
    ...(extra.activeMaterials ? { activeMaterials: { ...extra.activeMaterials } } : {}),
    ...(extra.floorZones ? { floorZones: extra.floorZones.map((z) => ({ ...z })) } : {}),
    ...(extra.zonePortals ? { zonePortals: extra.zonePortals.map((p) => ({ ...p })) } : {}),
    ...(extra.roomCells ? { roomCells: [...extra.roomCells] } : {}),
    ...(extra.customContour
      ? { customContour: extra.customContour.map(([x, y]) => [x, y] as [number, number]) }
      : {}),
    ...(extra.wallPanels
      ? {
          wallPanels: extra.wallPanels.map((w) => ({
            ...w,
            ...(w.openings ? { openings: w.openings.map((o) => ({ ...o })) } : {}),
          })),
        }
      : {}),
    ...(typeof extra.autoWrapContourWalls === 'boolean'
      ? { autoWrapContourWalls: extra.autoWrapContourWalls }
      : {}),
    ...(extra.staircases ? { staircases: extra.staircases.map((s) => ({ ...s })) } : {}),
    ...(extra.fences
      ? {
          fences: extra.fences.map((f) => ({
            ...f,
            points: f.points.map((pt) => ({ x: pt.x, y: pt.y })),
          })),
        }
      : {}),
    ...(extra.floorSlabs
      ? {
          floorSlabs: extra.floorSlabs.map((s) => ({
            ...s,
            contour: s.contour.map(([x, y]) => [x, y] as [number, number]),
            ...(s.holes
              ? { holes: s.holes.map((h) => h.map(([x, y]) => [x, y] as [number, number])) }
              : {}),
            ...(s.cells ? { cells: [...s.cells] } : {}),
          })),
        }
      : {}),
  };
}

export function getElevationAtCanonPoint(
  x: number,
  y: number,
  zones: readonly RoomElevationZone[]
): number {
  let elev = 0;
  for (const z of zones) {
    if (Math.abs(x - z.x) <= z.w * 0.5 && Math.abs(y - z.y) <= z.d * 0.5) {
      if (Math.abs(z.elevation) > Math.abs(elev)) {
        elev = z.elevation;
      }
    }
  }
  return elev;
}

export function getCustomRoomContour(
  shape: CustomRoomShape,
  leftX: number,
  rightX: number,
  topY: number,
  botY: number
): Array<[number, number]> {
  const w = rightX - leftX;
  const h = botY - topY;
  if (shape === 'OCTAGON') {
    const bx = Math.min(82, w * 0.08);
    const by = Math.min(68, h * 0.11);
    return [
      [leftX + bx, topY],
      [rightX - bx, topY],
      [rightX, topY + by],
      [rightX, botY - by],
      [rightX - bx, botY],
      [leftX + bx, botY],
      [leftX, botY - by],
      [leftX, topY + by],
    ];
  }
  if (shape === 'TERRACE') {
    const bx = Math.min(52, w * 0.05);
    const by = Math.min(44, h * 0.08);
    return [
      [leftX + bx, topY],
      [rightX - bx, topY],
      [rightX, topY + by],
      [rightX, botY - by * 0.8],
      [rightX - bx * 0.8, botY],
      [leftX + bx * 0.8, botY],
      [leftX, botY - by * 0.8],
      [leftX, topY + by],
    ];
  }
  if (shape === 'L_LOUNGE') {
    const stepX = leftX + w * 0.24;
    const extH = Math.round(Math.min(96, h * 0.14));
    return [
      [leftX, topY],
      [rightX, topY],
      [rightX, botY + extH],
      [stepX, botY + extH],
      [stepX, botY],
      [leftX, botY],
    ];
  }
  if (shape === 'COURTYARD') {
    const wing = Math.min(115, w * 0.1);
    const notch = Math.min(54, h * 0.08);
    return [
      [leftX + wing * 0.5, topY],
      [rightX - wing * 0.5, topY],
      [rightX, topY + notch],
      [rightX, botY - notch],
      [rightX - wing * 0.45, botY],
      [leftX + w * 0.62, botY],
      [leftX + w * 0.56, botY - notch * 0.8],
      [leftX + w * 0.44, botY - notch * 0.8],
      [leftX + w * 0.38, botY],
      [leftX + wing * 0.45, botY],
      [leftX, botY - notch],
      [leftX, topY + notch],
    ];
  }
  return [
    [leftX, topY],
    [rightX, topY],
    [rightX, botY],
    [leftX, botY],
  ];
}
