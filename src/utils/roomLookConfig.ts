export type RoomToneMappingMode = 'NEUTRAL' | 'ACES' | 'REINHARD' | 'LINEAR' | 'NONE';
export type RoomShadowQuality = 'OFF' | '512' | '1024' | '2048';
export type RoomSconceLightMode = 'OFF' | 'TWO' | 'FOUR';

export interface RoomLookConfig {
  // 1. Tone Mapping & Camera/Renderer Perf
  toneMapping: RoomToneMappingMode;
  exposure: number;
  backgroundHex: string;
  renderScale: number; // 0.5 .. 2.0 multiplier cap on DPR
  staticShadowCache: boolean;

  // 2. Key Sun, Hemisphere Ambient, Rim & IBL Reflections
  keyColor: string;
  keyIntensity: number;
  keyAzimuthDeg: number; // -180 .. 180
  keyElevationDeg: number; // 12 .. 85
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  envIntensity: number;
  shadowQuality: RoomShadowQuality;
  shadowSoftness: number;
  shadowBias: number;

  // 3. Dining Floor, Kitchen Floor & Waiting Carpet
  diningTileLight: string;
  diningTileDark: string;
  diningGrout: string;
  diningRoughness: number; // multiplier 0.2 .. 1.6 on roughness map
  diningMetalness: number;
  diningNormalScale: number;
  diningEnvIntensity: number;

  kitchenTileLight: string;
  kitchenTileDark: string;
  kitchenGrout: string;
  kitchenRoughness: number;
  kitchenEnvIntensity: number;

  carpetColor: string;
  carpetStitchColor: string;
  carpetRoughness: number;
  carpetNormalScale: number;

  // 4. Wood Walls, 3D Trim, Backsplash & COCINA Hood
  wallPlankColor: string;
  wallPanelColor: string;
  wallTrimColor: string;
  wallCapColor: string;
  wallRoughness: number;
  wallMetalness: number;
  wallNormalScale: number;
  wallEnvIntensity: number;

  backsplashTint: string;
  backsplashRoughness: number;
  backsplashNormalScale: number;

  hoodColor: string;
  hoodBrassColor: string;
  hoodRoughness: number;
  hoodMetalness: number;

  // 5. Windows, Sconces, Sunbeams, AO & Optional Bloom
  sconceGlowColor: string;
  sconceHaloOpacity: number;
  sconceConeOpacity: number;
  sconceBulbBoost: number;
  sconceLightMode: RoomSconceLightMode;

  windowGlassGlow: number;
  windowHaloOpacity: number;
  sunbeamOpacity: number;
  floorPoolsOpacity: number;
  floorAoOpacity: number;

  bloomEnabled: boolean;
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
}

export interface NamedRoomLookPreset {
  id: string;
  name: string;
  config: RoomLookConfig;
  isBuiltIn?: boolean;
}

export const DEFAULT_ROOM_LOOK_CONFIG: RoomLookConfig = {
  toneMapping: 'NEUTRAL',
  exposure: 1.04,
  backgroundHex: '#24120C',
  renderScale: 1.25,
  staticShadowCache: true,

  keyColor: '#FFEAC0',
  keyIntensity: 1.56,
  keyAzimuthDeg: -31,
  keyElevationDeg: 66,
  hemiSkyColor: '#FFF1D4',
  hemiGroundColor: '#4E2410',
  hemiIntensity: 0.48,
  rimColor: '#FFB968',
  rimIntensity: 0.3,
  envIntensity: 0.42,
  shadowQuality: '1024',
  shadowSoftness: 2.6,
  shadowBias: -0.0003,

  diningTileLight: '#FCCC4E',
  diningTileDark: '#E5881E',
  diningGrout: '#B56114',
  diningRoughness: 1.0,
  diningMetalness: 0.04,
  diningNormalScale: 0.68,
  diningEnvIntensity: 0.72,

  kitchenTileLight: '#8FE3D6',
  kitchenTileDark: '#48BAAB',
  kitchenGrout: '#36877C',
  kitchenRoughness: 1.0,
  kitchenEnvIntensity: 0.82,

  carpetColor: '#761E34',
  carpetStitchColor: '#DFB265',
  carpetRoughness: 1.0,
  carpetNormalScale: 0.5,

  wallPlankColor: '#7E4520',
  wallPanelColor: '#6B3919',
  wallTrimColor: '#8A4F27',
  wallCapColor: '#26120A',
  wallRoughness: 1.0,
  wallMetalness: 0.03,
  wallNormalScale: 0.85,
  wallEnvIntensity: 0.56,

  backsplashTint: '#D9EFEA',
  backsplashRoughness: 1.0,
  backsplashNormalScale: 0.7,

  hoodColor: '#967B68',
  hoodBrassColor: '#C89B54',
  hoodRoughness: 0.28,
  hoodMetalness: 0.56,

  sconceGlowColor: '#FFB44A',
  sconceHaloOpacity: 0.62,
  sconceConeOpacity: 0.52,
  sconceBulbBoost: 1.65,
  sconceLightMode: 'OFF',

  windowGlassGlow: 0.88,
  windowHaloOpacity: 0.24,
  sunbeamOpacity: 0.14,
  floorPoolsOpacity: 1.0,
  floorAoOpacity: 1.0,

  bloomEnabled: false,
  bloomStrength: 0.22,
  bloomRadius: 0.45,
  bloomThreshold: 1.18,
};

export const BUILTIN_ROOM_LOOK_PRESETS: NamedRoomLookPreset[] = [
  {
    id: 'golden_bistro',
    name: 'Golden Bistro',
    isBuiltIn: true,
    config: { ...DEFAULT_ROOM_LOOK_CONFIG },
  },
  {
    id: 'warm_cafe_reference',
    name: 'Warm Honey Café',
    isBuiltIn: true,
    config: {
      ...DEFAULT_ROOM_LOOK_CONFIG,
      exposure: 1.1,
      keyColor: '#FFE5B4',
      keyIntensity: 1.72,
      keyAzimuthDeg: -26,
      keyElevationDeg: 62,
      hemiSkyColor: '#FFF4DC',
      hemiGroundColor: '#5D2C14',
      hemiIntensity: 0.54,
      envIntensity: 0.52,
      diningTileLight: '#FFD25A',
      diningTileDark: '#EE9526',
      diningGrout: '#C9721A',
      diningRoughness: 0.78,
      diningEnvIntensity: 1.05,
      kitchenTileLight: '#9BE9DC',
      kitchenTileDark: '#52C4B4',
      kitchenRoughness: 0.72,
      kitchenEnvIntensity: 1.15,
      wallPlankColor: '#905028',
      wallPanelColor: '#7B421E',
      wallTrimColor: '#A36034',
      wallRoughness: 0.85,
      hoodColor: '#B89B7E',
      hoodBrassColor: '#E0B25F',
      sconceHaloOpacity: 0.78,
      sconceConeOpacity: 0.66,
      sunbeamOpacity: 0.22,
      floorPoolsOpacity: 1.25,
      floorAoOpacity: 1.1,
    },
  },
  {
    id: 'crisp_daylight_bakery',
    name: 'Daylight Bakery',
    isBuiltIn: true,
    config: {
      ...DEFAULT_ROOM_LOOK_CONFIG,
      toneMapping: 'NEUTRAL',
      exposure: 1.14,
      keyColor: '#FFF7E6',
      keyIntensity: 1.85,
      keyAzimuthDeg: -18,
      keyElevationDeg: 72,
      hemiSkyColor: '#EBF6FF',
      hemiGroundColor: '#7A4F30',
      hemiIntensity: 0.68,
      rimColor: '#FFE4B8',
      rimIntensity: 0.36,
      envIntensity: 0.58,
      diningTileLight: '#FDE07E',
      diningTileDark: '#F2A944',
      diningGrout: '#C78230',
      wallPlankColor: '#A26438',
      wallPanelColor: '#8B522C',
      wallTrimColor: '#B87846',
      sconceHaloOpacity: 0.34,
      sconceConeOpacity: 0.26,
      sunbeamOpacity: 0.2,
    },
  },
  {
    id: 'candlelit_trattoria',
    name: 'Evening Trattoria',
    isBuiltIn: true,
    config: {
      ...DEFAULT_ROOM_LOOK_CONFIG,
      toneMapping: 'ACES',
      exposure: 0.96,
      backgroundHex: '#150908',
      keyColor: '#FFC985',
      keyIntensity: 1.12,
      keyAzimuthDeg: -42,
      keyElevationDeg: 52,
      hemiSkyColor: '#FFD6A5',
      hemiGroundColor: '#2B100A',
      hemiIntensity: 0.32,
      rimColor: '#FF9838',
      rimIntensity: 0.42,
      envIntensity: 0.28,
      wallPlankColor: '#663318',
      wallPanelColor: '#522610',
      wallTrimColor: '#783E1E',
      sconceGlowColor: '#FF9B2E',
      sconceHaloOpacity: 0.95,
      sconceConeOpacity: 0.85,
      sconceBulbBoost: 2.1,
      sconceLightMode: 'TWO',
      windowGlassGlow: 0.45,
      sunbeamOpacity: 0.04,
      floorPoolsOpacity: 0.35,
      floorAoOpacity: 1.35,
      bloomEnabled: true,
      bloomStrength: 0.28,
      bloomThreshold: 1.12,
    },
  },
  {
    id: 'ultra_fast',
    name: 'Ultra-Fast 60fps',
    isBuiltIn: true,
    config: {
      ...DEFAULT_ROOM_LOOK_CONFIG,
      renderScale: 1.0,
      staticShadowCache: true,
      shadowQuality: '512',
      shadowSoftness: 1.5,
      sconceLightMode: 'OFF',
      bloomEnabled: false,
    },
  },
];

const ACTIVE_LOOK_KEY = 'la_comanda_room_look_active_v1';
const APPLIED_TO_GAME_KEY = 'la_comanda_room_look_apply_game_v1';
const USER_PRESETS_KEY = 'la_comanda_room_look_user_presets_v1';

export function mergeRoomLookConfig(partial?: Partial<RoomLookConfig> | null): RoomLookConfig {
  if (!partial || typeof partial !== 'object') return { ...DEFAULT_ROOM_LOOK_CONFIG };
  return { ...DEFAULT_ROOM_LOOK_CONFIG, ...partial };
}

export function loadSavedRoomLookConfig(): RoomLookConfig {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_ROOM_LOOK_CONFIG };
    const raw = localStorage.getItem(ACTIVE_LOOK_KEY);
    if (!raw) return { ...DEFAULT_ROOM_LOOK_CONFIG };
    return mergeRoomLookConfig(JSON.parse(raw) as Partial<RoomLookConfig>);
  } catch {
    return { ...DEFAULT_ROOM_LOOK_CONFIG };
  }
}

export function saveRoomLookConfig(cfg: RoomLookConfig): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(ACTIVE_LOOK_KEY, JSON.stringify(cfg));
  } catch {
    // ignore quota errors
  }
}

export function loadApplyLookToGame(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(APPLIED_TO_GAME_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveApplyLookToGame(enabled: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(APPLIED_TO_GAME_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

export function loadUserRoomLookPresets(): NamedRoomLookPreset[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(USER_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
      .map((p) => ({
        id: String(p.id),
        name: String(p.name),
        config: mergeRoomLookConfig(p.config),
      }));
  } catch {
    return [];
  }
}

export function saveUserRoomLookPresets(presets: readonly NamedRoomLookPreset[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(USER_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // ignore
  }
}
