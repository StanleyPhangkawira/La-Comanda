import {
  BoosterId,
  QolUnlockId,
  TipJarSkinId,
  WorkerOutfitId,
} from '../types/metaProgression';

export interface RevealTokenPackSpec {
  id: 'token_1' | 'token_5';
  qty: number;
  cost: number;
  label: string;
}

export const REVEAL_TOKEN_PACKS: readonly RevealTokenPackSpec[] = [
  { id: 'token_1', qty: 1, cost: 2, label: '1 Token' },
  { id: 'token_5', qty: 5, cost: 8, label: '5 Tokens' },
];

export interface BoosterCatalogItem {
  id: BoosterId;
  name: string;
  tag: string;
  cost: number;
  accentColor: string;
}

export const BOOSTER_CATALOG: readonly BoosterCatalogItem[] = [
  {
    id: 'calm_bell',
    name: 'Calm Bell',
    tag: '+1 Heart All',
    cost: 3,
    accentColor: '#F59E0B',
  },
  {
    id: 'opening_capital',
    name: 'Opening Capital',
    tag: '+$250 Start',
    cost: 4,
    accentColor: '#10B981',
  },
  {
    id: 'streak_shield',
    name: 'Streak Shield',
    tag: 'Save 1 Day',
    cost: 5,
    accentColor: '#38BDF8',
  },
];

export interface QolUnlockSpec {
  id: QolUnlockId;
  name: string;
  tag: string;
  cost: number;
}

export const QOL_UNLOCK_CATALOG: readonly QolUnlockSpec[] = [
  {
    id: 'extra_quest_slot',
    name: '4th Quest Slot',
    tag: '3 → 4 Cycling',
    cost: 100,
  },
  {
    id: 'fast_quest_refresh',
    name: 'Fast Refresh',
    tag: '20m → 10m',
    cost: 100,
  },
];

export interface TipJarSkinSpec {
  id: TipJarSkinId;
  name: string;
  cost: number;
  glassStart: string;
  glassMid: string;
  glassEnd: string;
  stroke: string;
  rimFill: string;
  corkStart: string;
  corkMid: string;
  corkEnd: string;
  accentGlow: string;
}

export const TIP_JAR_SKINS: readonly TipJarSkinSpec[] = [
  {
    id: 'classic_glass',
    name: 'Classic Glass',
    cost: 0,
    glassStart: '#F0F9FF',
    glassMid: '#BAE6FD',
    glassEnd: '#7DD3FC',
    stroke: '#5C7C99',
    rimFill: '#E0F2FE',
    corkStart: '#FDE68A',
    corkMid: '#D99B4E',
    corkEnd: '#92400E',
    accentGlow: '#FACC15',
  },
  {
    id: 'crystal_prism',
    name: 'Crystal Prism',
    cost: 18,
    glassStart: '#ECFEFF',
    glassMid: '#67E8F9',
    glassEnd: '#A855F7',
    stroke: '#0E7490',
    rimFill: '#CFFAFE',
    corkStart: '#E0F2FE',
    corkMid: '#38BDF8',
    corkEnd: '#0369A1',
    accentGlow: '#22D3EE',
  },
  {
    id: 'ceramic_piggy',
    name: 'Rosy Ceramic',
    cost: 22,
    glassStart: '#FFF1F2',
    glassMid: '#FDA4AF',
    glassEnd: '#FB7185',
    stroke: '#9F1239',
    rimFill: '#FFE4E6',
    corkStart: '#FEF3C7',
    corkMid: '#F59E0B',
    corkEnd: '#B45309',
    accentGlow: '#FDA4AF',
  },
  {
    id: 'golden_amphora',
    name: 'Golden Amphora',
    cost: 30,
    glassStart: '#FEF9C3',
    glassMid: '#FBBF24',
    glassEnd: '#D97706',
    stroke: '#78350F',
    rimFill: '#FDE68A',
    corkStart: '#FFFBEB',
    corkMid: '#F59E0B',
    corkEnd: '#78350F',
    accentGlow: '#FDE047',
  },
];

export interface WorkerOutfitSpec {
  id: WorkerOutfitId;
  name: string;
  cost: number;
  serverDress: string;
  serverTrim: string;
  serverApron: string;
  chefCoat: string;
  chefHat: string;
  chefAccent: string;
}

export const WORKER_OUTFIT_SKINS: readonly WorkerOutfitSpec[] = [
  {
    id: 'classic',
    name: 'Classic Bistro',
    cost: 0,
    serverDress: '#EE6678',
    serverTrim: '#48B8B0',
    serverApron: '#FFFFFF',
    chefCoat: '#FFFFFF',
    chefHat: '#FFFFFF',
    chefAccent: '#D95F4B',
  },
  {
    id: 'matcha_cafe',
    name: 'Matcha Café',
    cost: 20,
    serverDress: '#3E8E68',
    serverTrim: '#F4C95D',
    serverApron: '#FFFDF7',
    chefCoat: '#ECFDF5',
    chefHat: '#FFFFFF',
    chefAccent: '#2E856E',
  },
  {
    id: 'royal_gold',
    name: 'Royal Gold',
    cost: 25,
    serverDress: '#D97706',
    serverTrim: '#FEF08A',
    serverApron: '#FFFBEB',
    chefCoat: '#FEF3C7',
    chefHat: '#FDE68A',
    chefAccent: '#B45309',
  },
  {
    id: 'midnight_tux',
    name: 'Midnight Tux',
    cost: 30,
    serverDress: '#2E2338',
    serverTrim: '#38BDF8',
    serverApron: '#F8FAFC',
    chefCoat: '#1E293B',
    chefHat: '#F8FAFC',
    chefAccent: '#F59E0B',
  },
];

export function getTipJarSkinSpec(id: TipJarSkinId): TipJarSkinSpec {
  return TIP_JAR_SKINS.find((s) => s.id === id) ?? TIP_JAR_SKINS[0];
}

export function getWorkerOutfitSpec(id: WorkerOutfitId): WorkerOutfitSpec {
  return WORKER_OUTFIT_SKINS.find((s) => s.id === id) ?? WORKER_OUTFIT_SKINS[0];
}
