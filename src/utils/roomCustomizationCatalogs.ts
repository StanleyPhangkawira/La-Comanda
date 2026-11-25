import type {
  CustomRoomShape,
  LightingMoodPreset,
  LightingMoodSpec,
  PlaceablePropKind,
  RoomLightingConfig,
  TableSeatingStyle,
} from './roomCustomizationTypes';

/**
 * Extracted lighting mood presets and prop/shape catalogs from `roomCustomizationTypes.ts`
 * to keep both modules concise and well under the 450-line budget.
 */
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
