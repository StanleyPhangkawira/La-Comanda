import { WORLD_THEMES } from '../../data/worldThemes';
import type { PlaceablePropKind } from '../roomCustomizationTypes';

export type CrossWorldPropCategory =
  | 'BOTANICAL'
  | 'SEATING'
  | 'LIGHTING'
  | 'STRUCTURE'
  | 'DECOR';

export type PropPlacementSurface = 'floor' | 'wall' | 'elevated';

export interface CrossWorldPropEntry {
  id: string;
  baseKind: PlaceablePropKind;
  originWorldNumber: number; // 1..12 or 13+ for bonus worlds
  originLabel: string;
  category: CrossWorldPropCategory;
  surface: PropPlacementSurface;
  footprintW: number;
  footprintD: number;
  defaultScale: number;
  accentHex: string;
  secondaryHex: string;
}

function wColor(world: number, key: 'potDark' | 'leafMid' | 'carpetOuter' | 'carpetInner' | 'doorWood' | 'clothTop' | 'tableSide' | 'skyTop', fallback: string): string {
  return (WORLD_THEMES[world]?.[key] as string | undefined) ?? fallback;
}

export const CROSS_WORLD_PROP_REGISTRY: readonly CrossWorldPropEntry[] = [
  {
    id: 'w1-olive-planter',
    baseKind: 'PLANTER',
    originWorldNumber: 1,
    originLabel: 'W1',
    category: 'BOTANICAL',
    surface: 'floor',
    footprintW: 54,
    footprintD: 54,
    defaultScale: 1,
    accentHex: wColor(1, 'potDark', '#B55A38'),
    secondaryHex: wColor(1, 'leafMid', '#2E7D4A'),
  },
  {
    id: 'w4-citrus-planter',
    baseKind: 'PLANTER',
    originWorldNumber: 4,
    originLabel: 'W4',
    category: 'BOTANICAL',
    surface: 'elevated',
    footprintW: 54,
    footprintD: 54,
    defaultScale: 0.95,
    accentHex: wColor(4, 'potDark', '#C2410C'),
    secondaryHex: wColor(4, 'leafMid', '#65A30D'),
  },
  {
    id: 'w7-palm-urn',
    baseKind: 'PLANTER',
    originWorldNumber: 7,
    originLabel: 'W7',
    category: 'BOTANICAL',
    surface: 'floor',
    footprintW: 58,
    footprintD: 58,
    defaultScale: 1.08,
    accentHex: wColor(7, 'potDark', '#0F766E'),
    secondaryHex: wColor(7, 'leafMid', '#16A34A'),
  },
  {
    id: 'w6-koi-aquarium',
    baseKind: 'AQUARIUM_TANK',
    originWorldNumber: 6,
    originLabel: 'W6',
    category: 'DECOR',
    surface: 'floor',
    footprintW: 136,
    footprintD: 80,
    defaultScale: 1,
    accentHex: wColor(6, 'skyTop', '#38BDF8'),
    secondaryHex: wColor(6, 'doorWood', '#C89A48'),
  },
  {
    id: 'w2-woven-rug',
    baseKind: 'RUG',
    originWorldNumber: 2,
    originLabel: 'W2',
    category: 'DECOR',
    surface: 'floor',
    footprintW: 180,
    footprintD: 114,
    defaultScale: 1,
    accentHex: wColor(2, 'carpetOuter', '#8B3448'),
    secondaryHex: wColor(2, 'carpetInner', '#D6A44A'),
  },
  {
    id: 'w10-starlight-rug',
    baseKind: 'RUG',
    originWorldNumber: 10,
    originLabel: 'W10',
    category: 'DECOR',
    surface: 'elevated',
    footprintW: 180,
    footprintD: 114,
    defaultScale: 1,
    accentHex: wColor(10, 'carpetOuter', '#312E81'),
    secondaryHex: wColor(10, 'clothTop', '#FDE68A'),
  },
  {
    id: 'w5-timber-partition',
    baseKind: 'PARTITION',
    originWorldNumber: 5,
    originLabel: 'W5',
    category: 'STRUCTURE',
    surface: 'floor',
    footprintW: 132,
    footprintD: 28,
    defaultScale: 1,
    accentHex: wColor(5, 'doorWood', '#5C3A24'),
    secondaryHex: wColor(5, 'tableSide', '#9E6A40'),
  },
  {
    id: 'w8-deco-partition',
    baseKind: 'PARTITION',
    originWorldNumber: 8,
    originLabel: 'W8',
    category: 'STRUCTURE',
    surface: 'elevated',
    footprintW: 132,
    footprintD: 28,
    defaultScale: 1,
    accentHex: wColor(8, 'doorWood', '#1E293B'),
    secondaryHex: '#EAB308',
  },
  {
    id: 'w3-brass-lamp',
    baseKind: 'LAMP_POST',
    originWorldNumber: 3,
    originLabel: 'W3',
    category: 'LIGHTING',
    surface: 'floor',
    footprintW: 40,
    footprintD: 40,
    defaultScale: 1,
    accentHex: '#272932',
    secondaryHex: '#FFE49E',
  },
  {
    id: 'bonus-neon-lamp',
    baseKind: 'LAMP_POST',
    originWorldNumber: 14,
    originLabel: 'Neon',
    category: 'LIGHTING',
    surface: 'elevated',
    footprintW: 40,
    footprintD: 40,
    defaultScale: 1.05,
    accentHex: '#1E1B4B',
    secondaryHex: '#F472B6',
  },
  {
    id: 'w11-harbor-sofa',
    baseKind: 'LOUNGE_SOFA',
    originWorldNumber: 11,
    originLabel: 'W11',
    category: 'SEATING',
    surface: 'floor',
    footprintW: 124,
    footprintD: 56,
    defaultScale: 1,
    accentHex: wColor(11, 'clothTop', '#2F6F7E'),
    secondaryHex: wColor(11, 'doorWood', '#4A2E1E'),
  },
  {
    id: 'w12-velvet-sofa',
    baseKind: 'LOUNGE_SOFA',
    originWorldNumber: 12,
    originLabel: 'W12',
    category: 'SEATING',
    surface: 'elevated',
    footprintW: 124,
    footprintD: 56,
    defaultScale: 1.05,
    accentHex: wColor(12, 'carpetOuter', '#7F1D1D'),
    secondaryHex: wColor(12, 'carpetInner', '#D4A548'),
  },
];

/** Returns all cross-world props matching a category filter. */
export function getCrossWorldPropsByCategory(
  category: CrossWorldPropCategory
): CrossWorldPropEntry[] {
  return CROSS_WORLD_PROP_REGISTRY.filter((p) => p.category === category);
}

/** Looks up a single cross-world prop entry by id. */
export function findCrossWorldProp(id: string | undefined | null): CrossWorldPropEntry | undefined {
  if (!id) return undefined;
  return CROSS_WORLD_PROP_REGISTRY.find((p) => p.id === id);
}
