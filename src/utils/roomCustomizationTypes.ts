import { CustomRoomLayout, SerializedCustomLevelTable } from './customRoomLayout';
import { DioramaRoomSize } from '../components/diorama2d/dioramaPerspective';
import type { FloorZoneNode, ZonePortal } from '../engine/topology/floorZoneGraphTypes';

export type CustomRoomShape = 'RECT' | 'OCTAGON' | 'TERRACE' | 'L_LOUNGE' | 'COURTYARD';

export type TableSeatingStyle = 'STANDARD' | 'BARISTA_COUNTER' | 'LOUNGE_BOOTH';

export type LightingMoodPreset =
  | 'DEFAULT'
  | 'DAYLIGHT'
  | 'GOLDEN_HOUR'
  | 'BISTRO_EVENING'
  | 'MIDNIGHT_NEON'
  | 'DEEP_SEA';

export type ElevationMaterialStyle = 'WOOD_DECK' | 'STONE_TERRACE' | 'BRASS_MEZZANINE' | 'GLASS_SKY';

export type DeckSupportStyle = 'AUTO' | 'SOLID' | 'SUPPORTS';

/** Vertical elevation bounds: -64 deep sunken bay up to +560 loft above back windows (top Y=456). */
export const DECK_ELEVATION_MIN = -64;
export const DECK_ELEVATION_MAX = 560;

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
  elevation: number; // -64..+560 world units (0 = flush)
  hasSteps: boolean;
  hasRailing: boolean;
  materialStyle: ElevationMaterialStyle;
  /** Solid plinth vs open architectural columns/beams (AUTO switches to SUPPORTS above Y=112). */
  supportStyle?: DeckSupportStyle;
  /** Optional cross-world floor swatch ID (renders seamless repeating world floor texture). */
  floorMaterialId?: string;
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
}

export interface RoomCustomizationExtra {
  roomShape: CustomRoomShape | null; // null = use active world's default shape
  lighting: RoomLightingConfig;
  elevationZones: RoomElevationZone[];
  customProps: RoomCustomProp[];
  tableStylesBySlot: Record<number, TableSeatingStyle>;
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

export const LIGHTING_MOOD_SPECS: Record<LightingMoodPreset, LightingMoodSpec> = {
  DEFAULT: {
    id: 'DEFAULT',
    label: 'World Default',
    shortLabel: 'Auto',
    keyColor: '#FFF4E0',
    hemiSky: '#DCEFFF',
    hemiGround: '#4A3628',
    fixtureColor: '#FFD68A',
    backdropTint: null,
    defaultKey: 1.0,
    defaultAmbient: 0.9,
    defaultGlow: 1.0,
    sunAzimuth: 0.48,
    sunElevation: 0.85,
    cssOverlay: 'transparent',
  },
  DAYLIGHT: {
    id: 'DAYLIGHT',
    label: 'Crisp Daylight',
    shortLabel: 'Day',
    keyColor: '#FFF9EC',
    hemiSky: '#CBE8FF',
    hemiGround: '#7C624A',
    fixtureColor: '#FFE8B6',
    backdropTint: '#7DD3FC',
    defaultKey: 1.35,
    defaultAmbient: 1.05,
    defaultGlow: 0.45,
    sunAzimuth: 0.55,
    sunElevation: 1.02,
    cssOverlay: 'rgba(255, 250, 232, 0.06)',
  },
  GOLDEN_HOUR: {
    id: 'GOLDEN_HOUR',
    label: 'Golden Sunset',
    shortLabel: 'Sunset',
    keyColor: '#FFAC5E',
    hemiSky: '#FFD2A6',
    hemiGround: '#5B2C38',
    fixtureColor: '#FFCA6C',
    backdropTint: '#C2593E',
    defaultKey: 1.45,
    defaultAmbient: 0.78,
    defaultGlow: 1.25,
    sunAzimuth: -0.78,
    sunElevation: 0.46,
    cssOverlay: 'rgba(251, 146, 60, 0.14)',
  },
  BISTRO_EVENING: {
    id: 'BISTRO_EVENING',
    label: 'Warm Bistro Evening',
    shortLabel: 'Evening',
    keyColor: '#FDBA74',
    hemiSky: '#524A80',
    hemiGround: '#2D1D2B',
    fixtureColor: '#FFCB6B',
    backdropTint: '#1E152E',
    defaultKey: 0.85,
    defaultAmbient: 0.62,
    defaultGlow: 1.55,
    sunAzimuth: 0.32,
    sunElevation: 0.68,
    cssOverlay: 'rgba(30, 18, 46, 0.22)',
  },
  MIDNIGHT_NEON: {
    id: 'MIDNIGHT_NEON',
    label: 'Midnight Neon',
    shortLabel: 'Neon',
    keyColor: '#67E8F9',
    hemiSky: '#7E22CE',
    hemiGround: '#0F172A',
    fixtureColor: '#F472B6',
    backdropTint: '#09091A',
    defaultKey: 0.92,
    defaultAmbient: 0.54,
    defaultGlow: 1.85,
    sunAzimuth: -0.42,
    sunElevation: 0.62,
    cssOverlay: 'rgba(49, 10, 82, 0.24)',
  },
  DEEP_SEA: {
    id: 'DEEP_SEA',
    label: 'Deep Sea Caustics',
    shortLabel: 'Deep Sea',
    keyColor: '#7CE8F8',
    hemiSky: '#38BDF8',
    hemiGround: '#082F49',
    fixtureColor: '#FDE047',
    backdropTint: '#052236',
    defaultKey: 1.15,
    defaultAmbient: 0.78,
    defaultGlow: 1.45,
    sunAzimuth: 0.15,
    sunElevation: 1.12,
    cssOverlay: 'rgba(6, 78, 112, 0.18)',
  },
};

export const ROOM_SHAPE_OPTIONS: ReadonlyArray<{ id: CustomRoomShape; label: string }> = [
  { id: 'RECT', label: 'Rect' },
  { id: 'OCTAGON', label: 'Octagon' },
  { id: 'TERRACE', label: 'Terrace' },
  { id: 'L_LOUNGE', label: 'L-Lounge' },
  { id: 'COURTYARD', label: 'Courtyard' },
];

export const PLACEABLE_PROP_CATALOG: ReadonlyArray<{
  kind: PlaceablePropKind;
  label: string;
  halfW: number;
  halfH: number;
}> = [
  { kind: 'AQUARIUM_TANK', label: 'Tank', halfW: 68, halfH: 40 },
  { kind: 'PLANTER', label: 'Planter', halfW: 32, halfH: 32 },
  { kind: 'RUG', label: 'Rug', halfW: 92, halfH: 58 },
  { kind: 'PARTITION', label: 'Divider', halfW: 66, halfH: 18 },
  { kind: 'LAMP_POST', label: 'Lamp', halfW: 24, halfH: 24 },
  { kind: 'LOUNGE_SOFA', label: 'Sofa', halfW: 62, halfH: 32 },
];

export const SEATING_STYLE_OPTIONS: ReadonlyArray<{ id: TableSeatingStyle; label: string }> = [
  { id: 'STANDARD', label: 'Standard' },
];

export function createDefaultRoomLighting(
  preset: LightingMoodPreset = 'DEFAULT'
): RoomLightingConfig {
  const spec = LIGHTING_MOOD_SPECS[preset];
  return {
    preset,
    enableShadows: true,
    keyIntensity: spec.defaultKey,
    ambientIntensity: spec.defaultAmbient,
    fixtureGlow: spec.defaultGlow,
  };
}

export function createDefaultRoomCustomizationExtra(): RoomCustomizationExtra {
  return {
    roomShape: null,
    lighting: createDefaultRoomLighting('DEFAULT'),
    elevationZones: [],
    customProps: [],
    tableStylesBySlot: {},
  };
}

export function cloneRoomCustomizationExtra(
  extra: RoomCustomizationExtra
): RoomCustomizationExtra {
  return {
    roomShape: extra.roomShape,
    lighting: { ...extra.lighting },
    elevationZones: extra.elevationZones.map((z) => ({ ...z })),
    customProps: extra.customProps.map((p) => ({ ...p })),
    tableStylesBySlot: { ...extra.tableStylesBySlot },
    ...(extra.activeMaterials ? { activeMaterials: { ...extra.activeMaterials } } : {}),
    ...(extra.floorZones ? { floorZones: extra.floorZones.map((z) => ({ ...z })) } : {}),
    ...(extra.zonePortals ? { zonePortals: extra.zonePortals.map((p) => ({ ...p })) } : {}),
    ...(extra.roomCells ? { roomCells: [...extra.roomCells] } : {}),
    ...(extra.customContour
      ? { customContour: extra.customContour.map(([x, y]) => [x, y] as [number, number]) }
      : {}),
    ...(extra.wallPanels ? { wallPanels: extra.wallPanels.map((w) => ({ ...w })) } : {}),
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
