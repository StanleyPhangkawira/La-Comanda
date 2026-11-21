import { BistroUpgradeId, PlayerProgressState, StarDifficulty, TicketQuestion } from '../types/game';
import { CAMPAIGN_LEVELS, WORLDS } from '../data/curriculum';

const STORAGE_KEY = 'la_comanda_progress_v1';
const MAX_CAMPAIGN_SHIFT = CAMPAIGN_LEVELS.length;

export const DEFAULT_UPGRADES: Record<BistroUpgradeId, number> = {
  espresso_pass: 1,
  velvet_cushions: 1,
  drink_cooler: 1,
  bus_cart: 1,
  tip_jar: 1,
};

export interface BistroUpgradeSpec {
  id: BistroUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  costs: [number, number, number, number, number];
  effectLabels: [string, string, string, string, string];
}

export const BISTRO_UPGRADES: BistroUpgradeSpec[] = [
  {
    id: 'espresso_pass',
    name: 'Turbo Espresso Pass',
    description: 'Chef preps and plates incoming orders faster behind the counter.',
    maxLevel: 5,
    costs: [0, 120, 260, 520, 920],
    effectLabels: [
      '4.5s cook time',
      '4.0s cook time',
      '3.6s cook time',
      '2.0s cook time',
      '1.4s cook time',
    ],
  },
  {
    id: 'velvet_cushions',
    name: 'Velvet Booth Cushions',
    description: 'More comfortable seating slows guest heart loss across every table.',
    maxLevel: 5,
    costs: [0, 140, 300, 580, 980],
    effectLabels: [
      'Standard cushions',
      '+0.8s heart pace',
      '+1.5s heart pace',
      '+6.5s heart pace',
      '+9.0s heart pace',
    ],
  },
  {
    id: 'drink_cooler',
    name: 'Chilled Drink Cooler',
    description: 'Refreshes chilled drinks faster and unlocks early service at Lv.4+.',
    maxLevel: 5,
    costs: [0, 110, 240, 480, 840],
    effectLabels: [
      '24s refresh (Shift 11+)',
      '22s refresh (Shift 11+)',
      '20s refresh (Shift 11+)',
      '11s refresh (Shift 1+)',
      '8s refresh (Shift 1+)',
    ],
  },
  {
    id: 'bus_cart',
    name: 'Rolling Bus Cart',
    description: 'Guests dine more briskly and bussing tables awards bonus points.',
    maxLevel: 5,
    costs: [0, 130, 280, 540, 900],
    effectLabels: [
      '7.5s dine',
      '7.1s dine',
      '6.75s dine',
      '4.2s dine · +10 bus',
      '3.3s dine · +16 bus',
    ],
  },
  {
    id: 'tip_jar',
    name: 'Golden Tip Jar',
    description: 'Increases all Tips earned from tables, color matches, and chains.',
    maxLevel: 5,
    costs: [0, 150, 320, 620, 1080],
    effectLabels: [
      'Base Tips',
      '+8% Tips',
      '+18% Tips',
      '+53% Tips',
      '+76% Tips',
    ],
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
  const passLv = Math.min(5, Math.max(1, upgrades.espresso_pass || 1));
  const cushLv = Math.min(5, Math.max(1, upgrades.velvet_cushions || 1));
  const drinkLv = Math.min(5, Math.max(1, upgrades.drink_cooler || 1));
  const busLv = Math.min(5, Math.max(1, upgrades.bus_cart || 1));
  const tipLv = Math.min(5, Math.max(1, upgrades.tip_jar || 1));

  return {
    cookDurationSec: [4.5, 4.0, 3.6, 2.0, 1.4][passLv - 1],
    extraHeartIntervalSec: [-1.5, -0.75, 0, 5.0, 7.5][cushLv - 1],
    drinkCooldownSec: [24, 22, 20, 11, 8][drinkLv - 1],
    coolerUnlockedFromStart: drinkLv >= 4,
    eatDurationSec: [7.5, 7.1, 6.75, 4.2, 3.3][busLv - 1],
    busBonusPoints: [0, 0, 0, 10, 16][busLv - 1],
    tipMultiplier: [0.85, 0.92, 1.0, 1.3, 1.5][tipLv - 1],
  };
}

export const DEFAULT_PROGRESS_STATE: PlayerProgressState = {
  version: 3,
  starsByShift: {},
  discoveredWordIds: [],
  lastShiftNumber: 1,
  preferredDifficulty: 1,
  tips: 0,
  bestScoresByShift: {},
  expertShifts: [],
  upgrades: { ...DEFAULT_UPGRADES },
  activeUpgrades: { ...DEFAULT_UPGRADES },
  wrongQuestions: [],
  inspectorPriorityWrongIds: [],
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

  const isPreV3Save = typeof parsed.version !== 'number' || parsed.version < 3;
  const mapLegacyUpgradeLevel = (raw: number): number => {
    const floored = Math.floor(raw);
    if (floored <= 0) return 1;
    if (floored === 1) return 3;
    if (floored === 2) return 4;
    return 5;
  };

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
        cleanScores[shiftNum] = isPreV3Save ? Math.floor(val / 6) : Math.floor(val);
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
        cleanUpgrades[key] = isPreV3Save
          ? mapLegacyUpgradeLevel(rawLv)
          : Math.min(5, Math.max(1, Math.floor(rawLv)));
      }
    }
  }

  const cleanActiveUpgrades: Record<BistroUpgradeId, number> = { ...cleanUpgrades };
  if (parsed.activeUpgrades && typeof parsed.activeUpgrades === 'object') {
    for (const key of Object.keys(DEFAULT_UPGRADES) as BistroUpgradeId[]) {
      const rawActive = parsed.activeUpgrades[key];
      if (typeof rawActive === 'number' && Number.isFinite(rawActive)) {
        const mappedActive = isPreV3Save ? mapLegacyUpgradeLevel(rawActive) : Math.floor(rawActive);
        cleanActiveUpgrades[key] = Math.min(cleanUpgrades[key], Math.max(1, mappedActive));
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

  const validWrongIds = new Set(cleanWrongQuestions.map((q) => q.id));
  const cleanInspectorPriorityIds = Array.isArray(parsed.inspectorPriorityWrongIds)
    ? Array.from(
        new Set(
          parsed.inspectorPriorityWrongIds.filter(
            (id): id is string => typeof id === 'string' && validWrongIds.has(id)
          )
        )
      )
    : [];

  const rawTips = typeof parsed.tips === 'number' && parsed.tips >= 0 ? parsed.tips : 0;

  return {
    version: 3,
    starsByShift: cleanStars,
    discoveredWordIds: cleanWords,
    lastShiftNumber: lastShift,
    preferredDifficulty: prefDiff,
    tips: isPreV3Save ? Math.floor(rawTips / 6) : Math.floor(rawTips),
    bestScoresByShift: cleanScores,
    expertShifts: cleanExpert,
    upgrades: cleanUpgrades,
    activeUpgrades: cleanActiveUpgrades,
    wrongQuestions: cleanWrongQuestions,
    inspectorPriorityWrongIds: cleanInspectorPriorityIds,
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
    version: 3,
    starsByShift: {},
    discoveredWordIds: [],
    lastShiftNumber: 1,
    preferredDifficulty: 1,
    tips: 0,
    bestScoresByShift: {},
    expertShifts: [],
    upgrades: { ...DEFAULT_UPGRADES },
    activeUpgrades: { ...DEFAULT_UPGRADES },
    wrongQuestions: [],
    inspectorPriorityWrongIds: [],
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

export function spendTips(prev: PlayerProgressState, amount: number): PlayerProgressState {
  const cost = Math.max(0, Math.floor(amount));
  if (cost <= 0 || prev.tips < cost) return prev;
  const next: PlayerProgressState = {
    ...prev,
    tips: Math.max(0, prev.tips - cost),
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
  const currentLevel = Math.max(1, Math.min(spec.maxLevel, prev.upgrades[upgradeId] || 1));
  if (currentLevel >= spec.maxLevel) return prev;
  const cost = spec.costs[currentLevel];
  if (prev.tips < cost) return prev;

  const nextLevel = currentLevel + 1;
  const next: PlayerProgressState = {
    ...prev,
    tips: prev.tips - cost,
    upgrades: {
      ...prev.upgrades,
      [upgradeId]: nextLevel,
    },
    activeUpgrades: {
      ...prev.activeUpgrades,
      [upgradeId]: nextLevel,
    },
  };
  saveProgressState(next);
  return next;
}

export function setUpgradeActiveLevel(
  prev: PlayerProgressState,
  upgradeId: BistroUpgradeId,
  desiredLevel: number
): PlayerProgressState {
  const ownedLevel = Math.max(1, Math.min(5, prev.upgrades[upgradeId] || 1));
  const clamped = Math.min(ownedLevel, Math.max(1, Math.floor(desiredLevel)));
  if ((prev.activeUpgrades?.[upgradeId] ?? ownedLevel) === clamped) return prev;

  const next: PlayerProgressState = {
    ...prev,
    activeUpgrades: {
      ...prev.activeUpgrades,
      [upgradeId]: clamped,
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

export function recordInspectorPriorityWrongQuestion(
  prev: PlayerProgressState,
  question: TicketQuestion
): PlayerProgressState {
  const fingerprint = `${question.spanishPrompt.trim().toLowerCase()}|${question.correctAnswer.trim().toLowerCase()}`;
  const conceptKey = question.conceptKey?.trim().toLowerCase();
  const existing = prev.wrongQuestions.find(
    (q) =>
      q.id === question.id ||
      (conceptKey && q.conceptKey?.trim().toLowerCase() === conceptKey) ||
      `${q.spanishPrompt.trim().toLowerCase()}|${q.correctAnswer.trim().toLowerCase()}` ===
        fingerprint
  );

  const nextWrongQuestions = existing
    ? prev.wrongQuestions
    : [...prev.wrongQuestions, question].slice(-50);
  const targetId = existing ? existing.id : question.id;
  const validWrongIds = new Set(nextWrongQuestions.map((q) => q.id));
  const prevPriority = (prev.inspectorPriorityWrongIds || []).filter(
    (id) => id !== targetId && validWrongIds.has(id)
  );
  // Queue newly revealed clueless words ahead so the very next Inspector tests them first
  const nextPriority = [targetId, ...prevPriority];

  const next: PlayerProgressState = {
    ...prev,
    wrongQuestions: nextWrongQuestions,
    inspectorPriorityWrongIds: nextPriority,
  };
  saveProgressState(next);
  return next;
}

export function consumeInspectorPriorityWrongId(
  prev: PlayerProgressState,
  questionId: string
): PlayerProgressState {
  const current = prev.inspectorPriorityWrongIds || [];
  if (!current.includes(questionId)) return prev;
  const next: PlayerProgressState = {
    ...prev,
    inspectorPriorityWrongIds: current.filter((id) => id !== questionId),
  };
  saveProgressState(next);
  return next;
}

export function removeWrongQuestion(
  prev: PlayerProgressState,
  questionId: string
): PlayerProgressState {
  const filtered = prev.wrongQuestions.filter((q) => q.id !== questionId);
  const prevPriority = prev.inspectorPriorityWrongIds || [];
  const filteredPriority = prevPriority.filter((id) => id !== questionId);
  if (
    filtered.length === prev.wrongQuestions.length &&
    filteredPriority.length === prevPriority.length
  ) {
    return prev;
  }
  const next: PlayerProgressState = {
    ...prev,
    wrongQuestions: filtered,
    inspectorPriorityWrongIds: filteredPriority,
  };
  saveProgressState(next);
  return next;
}
