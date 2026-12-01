import type { StaircaseStyleId } from '../roomCustomizationTypes';

export type StairRailMotif =
  | 'TURNED_BRASS'
  | 'WROUGHT_SCROLL'
  | 'CLOCKWORK_GEARS'
  | 'STAINED_NOUVEAU'
  | 'HARBOR_ROPE'
  | 'GLASS_CANTILEVER'
  | 'BOTANICAL_TRELLIS'
  | 'GALA_GLOBES'
  | 'PAPER_LANTERNS'
  | 'CHALET_XBRACE'
  | 'MARINE_CABLE'
  | 'ROYAL_BALUSTER';

export interface StaircaseStyleSpec {
  id: StaircaseStyleId;
  worldNumber: number;
  label: string;
  shortLabel: string;
  treadHex: string;
  riserHex: string;
  stringerHex: string;
  railHex: string;
  accentHex: string;
  runnerHex?: string;
  motif: StairRailMotif;
}

export const STAIRCASE_STYLE_CATALOG: readonly StaircaseStyleSpec[] = [
  {
    id: 'stair_w1',
    worldNumber: 1,
    label: 'W1 Terracotta Café',
    shortLabel: 'W1 Café',
    treadHex: '#C97544',
    riserHex: '#FBC04E',
    stringerHex: '#412435',
    railHex: '#F7BA55',
    accentHex: '#FDE68A',
    runnerHex: '#8C4853',
    motif: 'TURNED_BRASS',
  },
  {
    id: 'stair_w2',
    worldNumber: 2,
    label: 'W2 Patio Andaluz',
    shortLabel: 'W2 Patio',
    treadHex: '#E59F71',
    riserHex: '#2563EB',
    stringerHex: '#5C4337',
    railHex: '#29201B',
    accentHex: '#F6E6D0',
    motif: 'WROUGHT_SCROLL',
  },
  {
    id: 'stair_w3',
    worldNumber: 3,
    label: 'W3 Clockwork Brasserie',
    shortLabel: 'W3 Brass',
    treadHex: '#854D27',
    riserHex: '#452412',
    stringerHex: '#1D382D',
    railHex: '#FBBF24',
    accentHex: '#FCD34D',
    runnerHex: '#B91C1C',
    motif: 'CLOCKWORK_GEARS',
  },
  {
    id: 'stair_w4',
    worldNumber: 4,
    label: 'W4 Barcelona Velvet',
    shortLabel: 'W4 Velvet',
    treadHex: '#FCE4D8',
    riserHex: '#E89B9E',
    stringerHex: '#4E224A',
    railHex: '#FDE047',
    accentHex: '#F472B6',
    motif: 'STAINED_NOUVEAU',
  },
  {
    id: 'stair_w5',
    worldNumber: 5,
    label: 'W5 Coastal Cantina',
    shortLabel: 'W5 Coast',
    treadHex: '#E5CFAA',
    riserHex: '#D5BA90',
    stringerHex: '#1D3550',
    railHex: '#F3E4CA',
    accentHex: '#38BDF8',
    motif: 'HARBOR_ROPE',
  },
  {
    id: 'stair_w6',
    worldNumber: 6,
    label: 'W6 Downtown Loft',
    shortLabel: 'W6 Loft',
    treadHex: '#6B4F41',
    riserHex: '#3F2E26',
    stringerHex: '#27272A',
    railHex: '#2DD4BF',
    accentHex: '#C7D2FE',
    motif: 'GLASS_CANTILEVER',
  },
  {
    id: 'stair_w7',
    worldNumber: 7,
    label: 'W7 Invernadero',
    shortLabel: 'W7 Garden',
    treadHex: '#E3E5CE',
    riserHex: '#CED6B6',
    stringerHex: '#274231',
    railHex: '#166534',
    accentHex: '#F472B6',
    motif: 'BOTANICAL_TRELLIS',
  },
  {
    id: 'stair_w8',
    worldNumber: 8,
    label: 'W8 Gran Gala Rooftop',
    shortLabel: 'W8 Gala',
    treadHex: '#F7EBD5',
    riserHex: '#D1B990',
    stringerHex: '#2F1D42',
    railHex: '#FACC15',
    accentHex: '#FEF08A',
    runnerHex: '#DC2626',
    motif: 'GALA_GLOBES',
  },
  {
    id: 'stair_w9',
    worldNumber: 9,
    label: 'W9 Night Market',
    shortLabel: 'W9 Market',
    treadHex: '#C79B63',
    riserHex: '#8C6239',
    stringerHex: '#4A341E',
    railHex: '#92400E',
    accentHex: '#F59E0B',
    motif: 'PAPER_LANTERNS',
  },
  {
    id: 'stair_w10',
    worldNumber: 10,
    label: 'W10 Sierra Chalet',
    shortLabel: 'W10 Chalet',
    treadHex: '#C89D72',
    riserHex: '#784421',
    stringerHex: '#2A3D3A',
    railHex: '#5C3419',
    accentHex: '#34D399',
    motif: 'CHALET_XBRACE',
  },
  {
    id: 'stair_w11',
    worldNumber: 11,
    label: 'W11 Harbor Terrace',
    shortLabel: 'W11 Harbor',
    treadHex: '#F1F6FA',
    riserHex: '#BCCCD8',
    stringerHex: '#1C2F4A',
    railHex: '#60A5FA',
    accentHex: '#2563EB',
    motif: 'MARINE_CABLE',
  },
  {
    id: 'stair_w12',
    worldNumber: 12,
    label: 'W12 Plaza Real',
    shortLabel: 'W12 Royal',
    treadHex: '#FFF8EB',
    riserHex: '#DAC6A4',
    stringerHex: '#401F3E',
    railHex: '#CA8A04',
    accentHex: '#FACC15',
    runnerHex: '#A21CAF',
    motif: 'ROYAL_BALUSTER',
  },
];

export function getStaircaseStyleSpec(styleId?: string | null): StaircaseStyleSpec {
  return (
    STAIRCASE_STYLE_CATALOG.find((s) => s.id === styleId) ?? STAIRCASE_STYLE_CATALOG[0]
  );
}

export function getDefaultStairStyleForWorld(worldNumber: number): StaircaseStyleId {
  const clamped = Math.max(1, Math.min(12, Math.round(worldNumber)));
  return `stair_w${clamped}` as StaircaseStyleId;
}
