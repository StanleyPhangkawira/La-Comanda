import { BistroColor, CustomerArchetype } from '../../types/game';
import { getShiftNumber } from '../../data/curriculum/worldScale';
import { CRITIC_UNLOCK_SHIFT } from '../worldMechanics';

export const CUSTOMER_NAMES = [
  'Mateo',
  'Lucía',
  'Sofía',
  'Diego',
  'Elena',
  'Carlos',
  'Carmen',
  'Pablo',
  'Valeria',
  'Hugo',
  'Marta',
  'Leo',
];

export const BISTRO_COLORS: BistroColor[] = ['CORAL', 'TEAL', 'GOLD', 'PLUM', 'GREEN'];

export interface BistroColorTheme {
  id: BistroColor;
  label: string;
  clothHex: string;
  trimHex: string;
  darkHex: string;
  badgeBg: string;
}

export const BISTRO_COLOR_THEMES: Record<BistroColor, BistroColorTheme> = {
  CORAL: {
    id: 'CORAL',
    label: 'Red',
    clothHex: '#E04D2E',
    trimHex: '#9E2A14',
    darkHex: '#6E190A',
    badgeBg: '#FFE4DE',
  },
  TEAL: {
    id: 'TEAL',
    label: 'Blue',
    clothHex: '#3142D8',
    trimHex: '#1D2999',
    darkHex: '#121963',
    badgeBg: '#E0E7FF',
  },
  GOLD: {
    id: 'GOLD',
    label: 'Yellow',
    clothHex: '#F0A500',
    trimHex: '#B46900',
    darkHex: '#734100',
    badgeBg: '#FEF3C7',
  },
  PLUM: {
    id: 'PLUM',
    label: 'Purple',
    clothHex: '#8C35B5',
    trimHex: '#5E1D80',
    darkHex: '#3D1057',
    badgeBg: '#F3E8FF',
  },
  GREEN: {
    id: 'GREEN',
    label: 'Green',
    clothHex: '#2E9E6B',
    trimHex: '#196944',
    darkHex: '#0F422B',
    badgeBg: '#D1FAE5',
  },
};

export function getUnlockedColorsForLevel(levelNumber: number): BistroColor[] {
  const colors: BistroColor[] = ['CORAL', 'TEAL'];
  if (levelNumber >= getShiftNumber(3, 1)) colors.push('GOLD');
  if (levelNumber >= getShiftNumber(5, 1)) colors.push('PLUM');
  if (levelNumber >= getShiftNumber(7, 1)) colors.push('GREEN');
  return colors;
}

export interface ArchetypeRuleSpec {
  id: CustomerArchetype;
  label: string;
  unlockLevel: number;
  readMultiplier: number;
  eatMultiplier: number;
  patienceDrainMultiplier: number;
  plainDrainMultiplier?: number;
  decoratedDrainMultiplier?: number;
  tipMultiplier: number;
  wrongAnswerCostsHeart: boolean;
  asksForPhotos: boolean;
  forceTypedInput?: boolean;
  phoneAnnoyanceHearts?: number;
  prefersDifferentChairColor?: boolean;
  shortHint: string;
}

export const ARCHETYPE_RULES: Record<CustomerArchetype, ArchetypeRuleSpec> = {
  REGULAR: {
    id: 'REGULAR',
    label: 'Regulars',
    unlockLevel: getShiftNumber(1, 1),
    readMultiplier: 1.0,
    eatMultiplier: 1.0,
    patienceDrainMultiplier: 1.0,
    tipMultiplier: 1.0,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    shortHint: 'Balanced bistro guests',
  },
  WRITER: {
    id: 'WRITER',
    label: 'Café Writers',
    unlockLevel: getShiftNumber(1, 6),
    readMultiplier: 1.45,
    eatMultiplier: 1.45,
    patienceDrainMultiplier: 0.8,
    tipMultiplier: 1.05,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    forceTypedInput: true,
    shortHint: 'Very patient · Always typed answer',
  },
  OLD_MAN: {
    id: 'OLD_MAN',
    label: 'Old Men',
    unlockLevel: getShiftNumber(1, 14),
    readMultiplier: 1.45,
    eatMultiplier: 1.45,
    patienceDrainMultiplier: 0.8,
    tipMultiplier: 1.0,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    shortHint: 'Slow reader & eater · 20% calmer patience',
  },
  NERD: {
    id: 'NERD',
    label: 'Nerds',
    unlockLevel: getShiftNumber(2, 3),
    readMultiplier: 1.45,
    eatMultiplier: 1.45,
    patienceDrainMultiplier: 0.8,
    tipMultiplier: 1.0,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    phoneAnnoyanceHearts: 2,
    shortHint: 'Very patient · Hates noise (-2♥ on phone ring)',
  },
  BUSINESSMAN: {
    id: 'BUSINESSMAN',
    label: 'Businessmen',
    unlockLevel: getShiftNumber(4, 1),
    readMultiplier: 1.0,
    eatMultiplier: 1.0,
    patienceDrainMultiplier: 1.0,
    tipMultiplier: 1.25,
    wrongAnswerCostsHeart: true,
    asksForPhotos: false,
    shortHint: '+25% Tips · Wrong answer costs 1 heart',
  },
  BUSINESS_WOMAN: {
    id: 'BUSINESS_WOMAN',
    label: 'Business Women',
    unlockLevel: getShiftNumber(4, 7),
    readMultiplier: 0.58,
    eatMultiplier: 0.58,
    patienceDrainMultiplier: 1.1,
    tipMultiplier: 1.0,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    shortHint: 'Fast reader & eater · 10% faster drain',
  },
  TOURIST: {
    id: 'TOURIST',
    label: 'Tourists',
    unlockLevel: getShiftNumber(5, 1),
    readMultiplier: 1.05,
    eatMultiplier: 1.05,
    patienceDrainMultiplier: 1.0,
    tipMultiplier: 1.1,
    wrongAnswerCostsHeart: false,
    asksForPhotos: true,
    shortHint: '+10% Tips · Asks for 1s café photos',
  },
  ARTIST: {
    id: 'ARTIST',
    label: 'Artists',
    unlockLevel: getShiftNumber(5, 9),
    readMultiplier: 1.0,
    eatMultiplier: 1.0,
    patienceDrainMultiplier: 1.0,
    tipMultiplier: 1.05,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    prefersDifferentChairColor: true,
    shortHint: 'Happy on different chair color or empty chair',
  },
  COUPLE: {
    id: 'COUPLE',
    label: 'Couples',
    unlockLevel: getShiftNumber(6, 1),
    readMultiplier: 1.0,
    eatMultiplier: 1.0,
    patienceDrainMultiplier: 1.0,
    plainDrainMultiplier: 1.25,
    decoratedDrainMultiplier: 0.75,
    tipMultiplier: 1.1,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    shortHint: '-25% patience plain · +25% on decorated table',
  },
  CRITIC: {
    id: 'CRITIC',
    label: 'Food Critic',
    unlockLevel: CRITIC_UNLOCK_SHIFT,
    readMultiplier: 0.9,
    eatMultiplier: 0.9,
    patienceDrainMultiplier: 1.0,
    tipMultiplier: 2.0,
    wrongAnswerCostsHeart: true,
    asksForPhotos: false,
    shortHint: '2× Tips · Clears past mistake if correct',
  },
};

export function getUnlockedArchetypesForLevel(levelNumber: number): CustomerArchetype[] {
  const list: CustomerArchetype[] = ['REGULAR'];
  if (levelNumber >= ARCHETYPE_RULES.WRITER.unlockLevel) list.push('WRITER');
  if (levelNumber >= ARCHETYPE_RULES.OLD_MAN.unlockLevel) list.push('OLD_MAN');
  if (levelNumber >= ARCHETYPE_RULES.NERD.unlockLevel) list.push('NERD');
  if (levelNumber >= ARCHETYPE_RULES.BUSINESSMAN.unlockLevel) list.push('BUSINESSMAN');
  if (levelNumber >= ARCHETYPE_RULES.BUSINESS_WOMAN.unlockLevel) list.push('BUSINESS_WOMAN');
  if (levelNumber >= ARCHETYPE_RULES.TOURIST.unlockLevel) list.push('TOURIST');
  if (levelNumber >= ARCHETYPE_RULES.ARTIST.unlockLevel) list.push('ARTIST');
  if (levelNumber >= ARCHETYPE_RULES.COUPLE.unlockLevel) list.push('COUPLE');
  return list;
}

export function pickArchetypeForParty(
  levelNumber: number,
  rng: () => number,
  partySize?: number
): CustomerArchetype {
  const rawUnlocked = getUnlockedArchetypesForLevel(levelNumber);
  const unlocked =
    partySize === undefined || partySize === 2
      ? rawUnlocked
      : rawUnlocked.filter((a) => a !== 'COUPLE');

  if (unlocked.length <= 1) return 'REGULAR';

  const newest = unlocked[unlocked.length - 1];
  const newestSpec = ARCHETYPE_RULES[newest];
  if (levelNumber - newestSpec.unlockLevel < 10 && rng() < 0.36) {
    return newest;
  }

  return unlocked[Math.floor(rng() * unlocked.length)];
}

/**
 * Generates per-customer outfit colors from the level's unlocked color pool.
 * W1+: Red & Blue | W3+: +Yellow | W5+: +Purple | W7+: +Green.
 */
export function pickPartyCustomerColors(
  size: number,
  levelNumber: number,
  rng: () => number
): BistroColor[] {
  const pool = getUnlockedColorsForLevel(levelNumber);
  const c1 = pool[Math.floor(rng() * pool.length)];
  if (size <= 1 || rng() < 0.56) {
    return Array.from({ length: size }, () => c1);
  }
  const others = pool.filter((c) => c !== c1);
  const c2 = others.length > 0 ? others[Math.floor(rng() * others.length)] : c1;
  const remaining = others.filter((c) => c !== c2);
  const c3 = remaining.length > 0 && rng() < 0.35 ? remaining[Math.floor(rng() * remaining.length)] : c1;

  if (size === 2) return [c1, c2];
  if (size === 3) return [c1, c2, rng() < 0.5 ? c1 : c2];
  if (size === 4) return rng() < 0.5 ? [c1, c1, c2, c2] : [c1, c2, c1, c2];
  if (size === 5) return rng() < 0.5 ? [c1, c1, c2, c2, c3] : [c1, c2, c3, c1, c2];
  return rng() < 0.5 ? [c1, c1, c2, c2, c3, c3] : [c1, c2, c1, c2, c3, c2];
}
