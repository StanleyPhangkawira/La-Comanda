import { WORLD_THEMES } from '../../data/worldThemes';

export type CrossWorldMaterialCategory =
  | 'FLOOR'
  | 'WALL'
  | 'TABLE'
  | 'RUG'
  | 'WAITING'
  | 'TRIM'
  | 'ACCENT';

export interface CrossWorldMaterialSwatch {
  id: string;
  sourceWorld: number; // 1..12, or 13+ for bonus themes
  worldLabel: string;
  category: CrossWorldMaterialCategory;
  /** True for the upgraded (deluxe) world floor variant (`w1-floor-upg`..`w12-floor-upg`). */
  isUpgraded?: boolean;
  primaryHex: string;
  secondaryHex: string;
  trimHex: string;
  roughness: number;
  metalness: number;
}

const BONUS_MATERIAL_PRESETS: CrossWorldMaterialSwatch[] = [
  {
    id: 'bonus-abyss-floor',
    sourceWorld: 13,
    worldLabel: 'Abyss',
    category: 'FLOOR',
    primaryHex: '#13314A',
    secondaryHex: '#1E4C70',
    trimHex: '#38BDF8',
    roughness: 0.42,
    metalness: 0.25,
  },
  {
    id: 'bonus-neon-floor',
    sourceWorld: 14,
    worldLabel: 'Neon',
    category: 'FLOOR',
    primaryHex: '#1F1B33',
    secondaryHex: '#2E264D',
    trimHex: '#F472B6',
    roughness: 0.35,
    metalness: 0.38,
  },
  {
    id: 'bonus-streetside-floor',
    sourceWorld: 15,
    worldLabel: 'Cobble',
    category: 'FLOOR',
    primaryHex: '#7A6858',
    secondaryHex: '#594A3E',
    trimHex: '#B89F84',
    roughness: 0.78,
    metalness: 0.04,
  },
  {
    id: 'bonus-rooftop-floor',
    sourceWorld: 16,
    worldLabel: 'Terrace',
    category: 'FLOOR',
    primaryHex: '#A87450',
    secondaryHex: '#7C5035',
    trimHex: '#E0BA86',
    roughness: 0.64,
    metalness: 0.08,
  },
  {
    id: 'bonus-futuristic-floor',
    sourceWorld: 17,
    worldLabel: 'Skyline',
    category: 'FLOOR',
    primaryHex: '#25324A',
    secondaryHex: '#334666',
    trimHex: '#7DD3FC',
    roughness: 0.28,
    metalness: 0.45,
  },
  {
    id: 'bonus-rooftop-wall',
    sourceWorld: 15,
    worldLabel: 'Rooftop',
    category: 'WALL',
    primaryHex: '#7A4C38',
    secondaryHex: '#4F3022',
    trimHex: '#D6A44A',
    roughness: 0.68,
    metalness: 0.08,
  },
  {
    id: 'bonus-futuristic-trim',
    sourceWorld: 16,
    worldLabel: 'Glass',
    category: 'TRIM',
    primaryHex: '#CBD5E1',
    secondaryHex: '#64748B',
    trimHex: '#7DD3FC',
    roughness: 0.2,
    metalness: 0.78,
  },
];

function buildWorldSwatches(): CrossWorldMaterialSwatch[] {
  const out: CrossWorldMaterialSwatch[] = [];
  for (let w = 1; w <= 12; w++) {
    const pal = WORLD_THEMES[w];
    if (!pal) continue;
    out.push(
      {
        id: `w${w}-floor`,
        sourceWorld: w,
        worldLabel: `W${w}`,
        category: 'FLOOR',
        isUpgraded: false,
        primaryHex: pal.floorBase,
        secondaryHex: pal.floorTileA,
        trimHex: pal.floorTileB,
        roughness: 0.68,
        metalness: 0.06,
      },
      {
        id: `w${w}-floor-upg`,
        sourceWorld: w,
        worldLabel: `W${w} ★`,
        category: 'FLOOR',
        isUpgraded: true,
        primaryHex: pal.floorTileB,
        secondaryHex: pal.floorTileA,
        trimHex: pal.wallOuterRim,
        roughness: 0.56,
        metalness: 0.12,
      },
      {
        id: `w${w}-wall`,
        sourceWorld: w,
        worldLabel: `W${w}`,
        category: 'WALL',
        primaryHex: pal.wallBg,
        secondaryHex: pal.wainscoting,
        trimHex: pal.wallOuterRim,
        roughness: 0.72,
        metalness: 0.04,
      },
      {
        id: `w${w}-table`,
        sourceWorld: w,
        worldLabel: `W${w}`,
        category: 'TABLE',
        primaryHex: pal.tableTop,
        secondaryHex: pal.tableSide,
        trimHex: pal.chairWood,
        roughness: 0.52,
        metalness: 0.14,
      },
      {
        id: `w${w}-rug`,
        sourceWorld: w,
        worldLabel: `W${w}`,
        category: 'RUG',
        primaryHex: pal.carpetOuter,
        secondaryHex: pal.carpetInner,
        trimHex: pal.clothTop,
        roughness: 0.85,
        metalness: 0.02,
      },
      {
        id: `w${w}-waiting`,
        sourceWorld: w,
        worldLabel: `W${w}`,
        category: 'WAITING',
        primaryHex: pal.carpetOuter,
        secondaryHex: pal.carpetInner,
        trimHex: pal.wallOuterRim,
        roughness: 0.85,
        metalness: 0.02,
      },
      {
        id: `w${w}-trim`,
        sourceWorld: w,
        worldLabel: `W${w}`,
        category: 'TRIM',
        primaryHex: pal.doorWood,
        secondaryHex: pal.tableSide,
        trimHex: pal.chairWood,
        roughness: 0.48,
        metalness: 0.22,
      },
      {
        id: `w${w}-accent`,
        sourceWorld: w,
        worldLabel: `W${w}`,
        category: 'ACCENT',
        primaryHex: pal.carpetOuter,
        secondaryHex: pal.carpetInner,
        trimHex: pal.clothTop,
        roughness: 0.82,
        metalness: 0.04,
      }
    );
  }
  return [...out, ...BONUS_MATERIAL_PRESETS];
}

export const CROSS_WORLD_MATERIAL_SWATCHES: readonly CrossWorldMaterialSwatch[] =
  buildWorldSwatches();

/** Finds a material swatch by id, or undefined if missing. */
export function getCrossWorldMaterialById(
  id: string | undefined | null
): CrossWorldMaterialSwatch | undefined {
  if (!id) return undefined;
  return CROSS_WORLD_MATERIAL_SWATCHES.find((s) => s.id === id);
}

/** Returns all cross-world swatches belonging to a surface category (`FLOOR`, `WALL`, `TRIM`, `ACCENT`). */
export function getCrossWorldMaterialsByCategory(
  category: CrossWorldMaterialCategory
): CrossWorldMaterialSwatch[] {
  return CROSS_WORLD_MATERIAL_SWATCHES.filter((s) => s.category === category);
}
