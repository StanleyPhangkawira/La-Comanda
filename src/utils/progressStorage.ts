import { BistroUpgradeId, PlayerProgressState, StarDifficulty, TicketQuestion } from '../types/game';
import { CAMPAIGN_LEVELS, WORLDS } from '../data/curriculum';

const STORAGE_KEY = 'la_comanda_progress_v1';
const MAX_CAMPAIGN_SHIFT = CAMPAIGN_LEVELS.length;

export const DEFAULT_UPGRADES: Record<BistroUpgradeId, number> = {
  espresso_pass: 0,
  velvet_cushions: 0,
  drink_cooler: 0,
  bus_cart: 0,
  tip_jar: 0,
};

export interface BistroUpgradeSpec {
  id: BistroUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  costs: [number, number, number];
  effectLabels: [string, string, string];
}

export const BISTRO_UPGRADES: BistroUpgradeSpec[] = [
  {
    id: 'espresso_pass',
    name: 'Turbo Espresso Pass',
    description: 'Chef preps and plates incoming orders faster behind the counter.',
    maxLevel: 3,
    costs: [120, 260, 440],
    effectLabels: ['2.75s cook time', '2.0s cook time', '1.4s cook time'],
  },
  {
    id: 'velvet_cushions',
    name: 'Velvet Booth Cushions',
    description: 'More comfortable seating slows guest heart loss across every table.',
    maxLevel: 3,
    costs: [140, 280, 460],
    effectLabels: ['+2.5s heart interval', '+5.0s heart interval', '+7.5s heart interval'],
  },
  {
    id: 'drink_cooler',
    name: 'Chilled Drink Cooler',
    description: 'Refreshes chilled drinks faster and unlocks the cooler from Shift 1.',
    maxLevel: 3,
    costs: [110, 230, 390],
    effectLabels: ['15s refresh (Shift 1+)', '11s refresh (Shift 1+)', '8s refresh (Shift 1+)'],
  },
  {
    id: 'bus_cart',
    name: 'Rolling Bus Cart',
    description: 'Guests dine more smoothly and bussing tables awards bonus points.',
    maxLevel: 3,
    costs: [130, 260, 420],
    effectLabels: ['5.4s dine · +30 bus pts', '4.2s dine · +60 bus pts', '3.3s dine · +100 bus pts'],
  },
  {
    id: 'tip_jar',
    name: 'Golden Tip Jar',
    description: 'Increases all Tips earned from tables, color matches, and chains.',
    maxLevel: 3,
    costs: [150, 300, 500],
    effectLabels: ['+15% Tips', '+30% Tips', '+50% Tips'],
  },
];

export interface ResolvedUpgradeEffects {
  cookDurationSec: number;
  extraHeartIntervalSec: number;
  drinkCooldownSec: number;
  coolerUnlockedFromStart: boolean;
  eatDurationSec: number;
  busBonusPoints: number;
  tipMultiplier: number;
}

export function getUpgradeEffects(upgrades: Record<BistroUpgradeId, number>): ResolvedUpgradeEffects {
  const passLv = Math.min(3, Math.max(0, upgrades.espresso_pass || 0));
  const cushLv = Math.min(3, Math.max(0, upgrades.velvet_cushions || 0));
  const drinkLv = Math.min(3, Math.max(0, upgrades.drink_cooler || 0));
  const busLv = Math.min(3, Math.max(0, upgrades.bus_cart || 0));
  const tipLv = Math.min(3, Math.max(0, upgrades.tip_jar || 0));

  return {
    cookDurationSec: [3.6, 2.75, 2.0, 1.4][passLv],
    extraHeartIntervalSec: [0, 2.5, 5.0, 7.5][cushLv],
    drinkCooldownSec: [20, 15, 11, 8][drinkLv],
    coolerUnlockedFromStart: drinkLv >= 1,
    eatDurationSec: [6.75, 5.4, 4.2, 3.3][busLv],
    busBonusPoints: [0, 30, 60, 100][busLv],
    tipMultiplier: [1, 1.15, 1.3, 1.5][tipLv],
  };
}

export const DEFAULT_PROGRESS_STATE: PlayerProgressState = {
  version: 2,
  starsByShift: {},
  discoveredWordIds: [],
  lastShiftNumber: 1,
  preferredDifficulty: 1,
  tips: 0,
  bestScoresByShift: {},
  expertShifts: [],
  upgrades: { ...DEFAULT_UPGRADES },
  wrongQuestions: [],
};

export function sanitizeProgressState(rawInput: unknown): PlayerProgressState {
  if (!rawInput || typeof rawInput !== 'object') return DEFAULT_PROGRESS_STATE;
  const parsed = rawInput as Partial<PlayerProgressState>;

  const cleanStars: Record<number, StarDifficulty> = {};
  if (parsed.starsByShift && typeof parsed.starsByShift === 'object') {
    for (const [key, val] of Object.entries(parsed.starsByShift)) {
      const shiftNum = Number(key);
      if (
        Number.isInteger(shiftNum) &&
        shiftNum >= 1 &&
        shiftNum <= MAX_CAMPAIGN_SHIFT &&
        (val === 1 || val === 2 || val === 3)
      ) {
        cleanStars[shiftNum] = val;
      }
    }
  }

  const cleanScores: Record<number, number> = {};
  if (parsed.bestScoresByShift && typeof parsed.bestScoresByShift === 'object') {
    for (const [key, val] of Object.entries(parsed.bestScoresByShift)) {
      const shiftNum = Number(key);
      if (
        Number.isInteger(shiftNum) &&
        shiftNum >= 1 &&
        shiftNum <= MAX_CAMPAIGN_SHIFT &&
        typeof val === 'number' &&
        val >= 0
      ) {
        cleanScores[shiftNum] = Math.floor(val);
      }
    }
  }

  const cleanExpert = Array.isArray(parsed.expertShifts)
    ? Array.from(
        new Set(
          parsed.expertShifts.filter(
            (n): n is number =>
              typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= MAX_CAMPAIGN_SHIFT
          )
        )
      )
    : [];

  const cleanWords = Array.isArray(parsed.discoveredWordIds)
    ? Array.from(
        new Set(parsed.discoveredWordIds.filter((id): id is string => typeof id === 'string'))
      )
    : [];

  const lastShift =
    typeof parsed.lastShiftNumber === 'number' &&
    parsed.lastShiftNumber >= 1 &&
    parsed.lastShiftNumber <= MAX_CAMPAIGN_SHIFT
      ? Math.floor(parsed.lastShiftNumber)
      : 1;

  const prefDiff: StarDifficulty =
    parsed.preferredDifficulty === 2 || parsed.preferredDifficulty === 3
      ? parsed.preferredDifficulty
      : 1;

  const cleanUpgrades: Record<BistroUpgradeId, number> = { ...DEFAULT_UPGRADES };
  if (parsed.upgrades && typeof parsed.upgrades === 'object') {
    for (const key of Object.keys(DEFAULT_UPGRADES) as BistroUpgradeId[]) {
      const rawLv = parsed.upgrades[key];
      if (typeof rawLv === 'number' && Number.isFinite(rawLv)) {
        cleanUpgrades[key] = Math.min(3, Math.max(0, Math.floor(rawLv)));
      }
    }
  }

  const cleanWrongQuestions: TicketQuestion[] = Array.isArray(parsed.wrongQuestions)
    ? parsed.wrongQuestions.filter(
        (q): q is TicketQuestion =>
          Boolean(q) &&
          typeof q === 'object' &&
          typeof q.id === 'string' &&
          typeof q.spanishPrompt === 'string' &&
          typeof q.correctAnswer === 'string'
      )
    : [];

  return {
    version: 2,
    starsByShift: cleanStars,
    discoveredWordIds: cleanWords,
    lastShiftNumber: lastShift,
    preferredDifficulty: prefDiff,
    tips: typeof parsed.tips === 'number' && parsed.tips >= 0 ? Math.floor(parsed.tips) : 0,
    bestScoresByShift: cleanScores,
    expertShifts: cleanExpert,
    upgrades: cleanUpgrades,
    wrongQuestions: cleanWrongQuestions,
  };
}

export function loadProgressState(): PlayerProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS_STATE;
    return sanitizeProgressState(JSON.parse(raw));
  } catch {
    return DEFAULT_PROGRESS_STATE;
  }
}

export function exportProgressJson(state: PlayerProgressState): string {
  return JSON.stringify(
    {
      app: 'la_comanda',
      exportedAt: new Date().toISOString(),
      progress: state,
    },
    null,
    2
  );
}

export function importProgressJson(
  jsonText: string
): { ok: true; state: PlayerProgressState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid JSON object.' };
    }
    const candidate =
      parsed.app === 'la_comanda' && parsed.progress && typeof parsed.progress === 'object'
        ? parsed.progress
        : parsed;
    if (
      typeof (candidate as Record<string, unknown>).starsByShift !== 'object' &&
      !Array.isArray((candidate as Record<string, unknown>).discoveredWordIds)
    ) {
      return { ok: false, error: 'Missing La Comanda progress fields.' };
    }
    const sanitized = sanitizeProgressState(candidate);
    saveProgressState(sanitized);
    return { ok: true, state: sanitized };
  } catch {
    return { ok: false, error: 'Could not parse JSON backup file.' };
  }
}

export function saveProgressState(state: PlayerProgressState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetProgressState(): PlayerProgressState {
  const fresh: PlayerProgressState = {
    version: 2,
    starsByShift: {},
    discoveredWordIds: [],
    lastShiftNumber: 1,
    preferredDifficulty: 1,
    tips: 0,
    bestScoresByShift: {},
    expertShifts: [],
    upgrades: { ...DEFAULT_UPGRADES },
    wrongQuestions: [],
  };
  saveProgressState(fresh);
  return fresh;
}

export function getTotalStars(starsByShift: Record<number, StarDifficulty>): number {
  let sum = 0;
  for (const val of Object.values(starsByShift)) {
    sum += val || 0;
  }
  return sum;
}

export function getWorldStars(
  worldNumber: number,
  starsByShift: Record<number, StarDifficulty>
): number {
  const startShift = (worldNumber - 1) * 10 + 1;
  const endShift = worldNumber * 10;
  let sum = 0;
  for (let s = startShift; s <= endShift; s++) {
    sum += starsByShift[s] || 0;
  }
  return sum;
}

export function isWorldUnlocked(
  worldNumber: number,
  starsByShift: Record<number, StarDifficulty>
): boolean {
  const world = WORLDS.find((w) => w.worldNumber === worldNumber);
  if (!world) return false;
  return getTotalStars(starsByShift) >= world.requiredTotalStars;
}

export function recordShiftClear(
  prev: PlayerProgressState,
  shiftNumber: number,
  earnedDifficulty: StarDifficulty,
  newlyDiscoveredIds: string[] = [],
  shiftScore: number = 0,
  tipsEarned: number = 0,
  achievedExpert: boolean = false
): PlayerProgressState {
  const existing = prev.starsByShift[shiftNumber] || 0;
  const bestStar = Math.max(existing, earnedDifficulty) as StarDifficulty;
  const prevBestScore = prev.bestScoresByShift[shiftNumber] || 0;
  const bestScore = Math.max(prevBestScore, Math.floor(shiftScore));

  const mergedWords =
    newlyDiscoveredIds.length > 0
      ? Array.from(new Set([...prev.discoveredWordIds, ...newlyDiscoveredIds]))
      : prev.discoveredWordIds;

  const mergedExpert =
    achievedExpert && !prev.expertShifts.includes(shiftNumber)
      ? [...prev.expertShifts, shiftNumber]
      : prev.expertShifts;

  const next: PlayerProgressState = {
    ...prev,
    starsByShift: {
      ...prev.starsByShift,
      [shiftNumber]: bestStar,
    },
    bestScoresByShift: {
      ...prev.bestScoresByShift,
      [shiftNumber]: bestScore,
    },
    expertShifts: mergedExpert,
    tips: prev.tips + Math.max(0, Math.floor(tipsEarned)),
    discoveredWordIds: mergedWords,
    lastShiftNumber: Math.min(MAX_CAMPAIGN_SHIFT, Math.max(prev.lastShiftNumber, shiftNumber + 1)),
    preferredDifficulty: earnedDifficulty,
  };
  saveProgressState(next);
  return next;
}

export function addBonusTips(prev: PlayerProgressState, amount: number): PlayerProgressState {
  if (amount <= 0) return prev;
  const next: PlayerProgressState = {
    ...prev,
    tips: prev.tips + Math.floor(amount),
  };
  saveProgressState(next);
  return next;
}

export function purchaseUpgrade(
  prev: PlayerProgressState,
  upgradeId: BistroUpgradeId
): PlayerProgressState {
  const spec = BISTRO_UPGRADES.find((u) => u.id === upgradeId);
  if (!spec) return prev;
  const currentLevel = prev.upgrades[upgradeId] || 0;
  if (currentLevel >= spec.maxLevel) return prev;
  const cost = spec.costs[currentLevel];
  if (prev.tips < cost) return prev;

  const next: PlayerProgressState = {
    ...prev,
    tips: prev.tips - cost,
    upgrades: {
      ...prev.upgrades,
      [upgradeId]: currentLevel + 1,
    },
  };
  saveProgressState(next);
  return next;
}

export function addDiscoveredWords(
  prev: PlayerProgressState,
  wordIds: string[]
): PlayerProgressState {
  if (wordIds.length === 0) return prev;
  const set = new Set(prev.discoveredWordIds);
  let changed = false;
  for (const id of wordIds) {
    if (!set.has(id)) {
      set.add(id);
      changed = true;
    }
  }
  if (!changed) return prev;
  const next: PlayerProgressState = {
    ...prev,
    discoveredWordIds: Array.from(set),
  };
  saveProgressState(next);
  return next;
}

export function recordWrongQuestion(
  prev: PlayerProgressState,
  question: TicketQuestion
): PlayerProgressState {
  const fingerprint = `${question.spanishPrompt.trim().toLowerCase()}|${question.correctAnswer.trim().toLowerCase()}`;
  const conceptKey = question.conceptKey?.trim().toLowerCase();
  const alreadyStored = prev.wrongQuestions.some(
    (q) =>
      q.id === question.id ||
      (conceptKey && q.conceptKey?.trim().toLowerCase() === conceptKey) ||
      `${q.spanishPrompt.trim().toLowerCase()}|${q.correctAnswer.trim().toLowerCase()}` ===
        fingerprint
  );
  if (alreadyStored) return prev;

  const trimmed = [...prev.wrongQuestions, question].slice(-50);
  const next: PlayerProgressState = {
    ...prev,
    wrongQuestions: trimmed,
  };
  saveProgressState(next);
  return next;
}

export function removeWrongQuestion(
  prev: PlayerProgressState,
  questionId: string
): PlayerProgressState {
  const filtered = prev.wrongQuestions.filter((q) => q.id !== questionId);
  if (filtered.length === prev.wrongQuestions.length) return prev;
  const next: PlayerProgressState = {
    ...prev,
    wrongQuestions: filtered,
  };
  saveProgressState(next);
  return next;
}
