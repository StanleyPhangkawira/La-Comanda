import type {
  RoomElevationZone,
  RoomStaircase,
  StaircaseStyleId,
} from '../roomCustomizationTypes';
import { DECK_ELEVATION_MAX, DECK_ELEVATION_MIN } from '../roomCustomizationTypes';
import type { StairPortal } from '../../engine/topology/topologyTypesAndMeta';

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

export function clampStaircaseDimensions(s: RoomStaircase): RoomStaircase {
  const bottomY = Math.max(DECK_ELEVATION_MIN, Math.min(DECK_ELEVATION_MAX - 24, Math.round(s.bottomY)));
  const topY = Math.max(bottomY + 24, Math.min(DECK_ELEVATION_MAX, Math.round(s.topY)));
  const width = Math.max(64, Math.min(240, Math.round(s.width)));
  const run = Math.max(84, Math.min(360, Math.round(s.run)));
  return { ...s, bottomY, topY, width, run };
}

/**
 * Inspects nearby elevated floors/decks when stamping a standalone staircase and snaps
 * its bottom/top elevation (and climb direction if right against a slab edge) cleanly.
 */
export function autoSnapStaircaseToFloors(params: {
  x: number;
  y: number;
  rotationY: number;
  zones: readonly RoomElevationZone[];
  defaultRise?: number;
}): {
  x: number;
  y: number;
  bottomY: number;
  topY: number;
  run: number;
  rotationY: number;
} {
  const { x, y, rotationY, zones, defaultRise = 128 } = params;
  const SNAP_DIST = 148;

  let bestZone: RoomElevationZone | null = null;
  let bestDist = SNAP_DIST;
  let bestEdgeRot = rotationY;

  for (const z of zones) {
    if (Math.abs(z.elevation) < 16) continue;
    const left = z.x - z.w * 0.5;
    const right = z.x + z.w * 0.5;
    const top = z.y - z.d * 0.5;
    const bot = z.y + z.d * 0.5;
    const clampedX = Math.max(left, Math.min(right, x));
    const clampedY = Math.max(top, Math.min(bot, y));
    const dist = Math.hypot(x - clampedX, y - clampedY);
    if (dist < bestDist) {
      bestDist = dist;
      bestZone = z;
      // Compute which edge of the slab the cursor is nearest so the top of the stairs meets that edge
      const dFront = Math.abs(y - bot);
      const dBack = Math.abs(y - top);
      const dLeft = Math.abs(x - left);
      const dRight = Math.abs(x - right);
      const m = Math.min(dFront, dBack, dLeft, dRight);
      if (m === dFront) bestEdgeRot = 0; // climbs toward -Y (into back of room / slab)
      else if (m === dBack) bestEdgeRot = Math.PI; // climbs toward +Y
      else if (m === dLeft) bestEdgeRot = Math.PI / 2; // climbs toward +X
      else bestEdgeRot = -Math.PI / 2; // climbs toward -X
    }
  }

  if (!bestZone) {
    return {
      x: Math.round(x),
      y: Math.round(y),
      bottomY: 0,
      topY: Math.max(32, defaultRise),
      run: Math.max(120, Math.min(240, Math.round(defaultRise * 1.15))),
      rotationY,
    };
  }

  const bottomY = Math.min(0, bestZone.elevation);
  const topY = Math.max(0, bestZone.elevation);
  const rise = Math.max(24, topY - bottomY);
  const run = Math.max(96, Math.min(260, Math.round(rise * 1.15)));
  return {
    x: Math.round(x),
    y: Math.round(y),
    bottomY,
    topY,
    run,
    rotationY: bestEdgeRot,
  };
}

/**
 * Converts standalone staircases touching a floor tier into walkable `StairPortal`s so
 * servers & guests smoothly walk up and down player-placed staircases.
 */
export function buildStairPortalsForTier(
  tierId: string,
  tierBounds: { x: number; y: number; w: number; d: number; elevation: number },
  staircases: readonly RoomStaircase[] | undefined
): StairPortal[] {
  if (!staircases || staircases.length === 0) return [];
  const out: StairPortal[] = [];
  const halfW = tierBounds.w * 0.5;
  const halfD = tierBounds.d * 0.5;
  const left = tierBounds.x - halfW;
  const right = tierBounds.x + halfW;
  const top = tierBounds.y - halfD;
  const bot = tierBounds.y + halfD;

  for (const st of staircases) {
    const matchesTop = Math.abs(st.topY - tierBounds.elevation) <= 28;
    const matchesBot = Math.abs(st.bottomY - tierBounds.elevation) <= 28 && tierBounds.elevation < 0;
    if (!matchesTop && !matchesBot) continue;

    // Stair local +Z is bottom, -Z is top (for rotationY = 0)
    const dirX = Math.sin(st.rotationY);
    const dirY = -Math.cos(st.rotationY);
    const topX = st.x + dirX * (st.run * 0.5);
    const topY = st.y + dirY * (st.run * 0.5);

    const margin = 84;
    if (
      topX < left - margin ||
      topX > right + margin ||
      topY < top - margin ||
      topY > bot + margin
    ) {
      continue;
    }

    const dFront = Math.abs(topY - bot);
    const dBack = Math.abs(topY - top);
    const dLeft = Math.abs(topX - left);
    const dRight = Math.abs(topX - right);
    const m = Math.min(dFront, dBack, dLeft, dRight);
    const side: StairPortal['side'] =
      m === dFront ? 'front' : m === dBack ? 'back' : m === dLeft ? 'left' : 'right';

    out.push({
      id: `stair_portal_${tierId}_${st.id}`,
      x: side === 'left' ? left : side === 'right' ? right : Math.max(left + 20, Math.min(right - 20, topX)),
      y: side === 'back' ? top : side === 'front' ? bot : Math.max(top + 20, Math.min(bot - 20, topY)),
      side,
      width: st.width,
      runLength: st.run,
      targetElevation: st.topY,
      fromElevation: st.bottomY,
    });
  }
  return out;
}
