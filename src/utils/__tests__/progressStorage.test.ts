import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CURRENT_PROGRESS_VERSION,
  LEGACY_STORAGE_KEY_V1,
  SRS_INTERVALS,
  STORAGE_KEY,
  getWorldStars,
  loadProgressState,
  mapLegacy120ShiftTo384,
  recordShiftClear,
  recordWordSrsOutcome,
  sanitizeProgressState,
  updateWordSrsRecords,
} from '../progressStorage';
import { getShiftNumber, getWorldForLevel } from '../../data/curriculum/worldScale';
import { TicketQuestion } from '../../types/game';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

const sampleWrongQuestion: TicketQuestion = {
  id: 'wrong_1',
  stepId: 1,
  stepTitle: 'Articles',
  inputMode: 'FOUR_CHOICE',
  tableLabel: 'Table 1',
  dishName: 'Paella',
  englishPrompt: 'the coffee',
  spanishPrompt: '___ café',
  correctAnswer: 'el',
  explanation: 'café is masculine singular.',
  featuredWordIds: ['n_cafe'],
};

describe('progressStorage v1->v2 migration & 384-level support', () => {
  let storage: Storage;

  beforeEach(() => {
    storage = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
  });

  it('migrates a legacy pre-v3 save (version 1) with /6 tip/score scaling and preserves progress', () => {
    const legacyV1Save = {
      version: 1,
      starsByShift: { 1: 3, 10: 2, 11: 1, 21: 3 },
      discoveredWordIds: ['n_cafe', 'n_agua', 'n_cafe'],
      lastShiftNumber: 21,
      preferredDifficulty: 2,
      tips: 600,
      bestScoresByShift: { 1: 1200, 10: 1800 },
      expertShifts: [1, 10],
      upgrades: {
        espresso_pass: 1,
        velvet_cushions: 2,
        drink_cooler: 0,
        bus_cart: 3,
        tip_jar: 1,
      },
      activeUpgrades: {
        espresso_pass: 1,
        velvet_cushions: 1,
      },
      wrongQuestions: [sampleWrongQuestion],
      inspectorPriorityWrongIds: ['wrong_1', 'missing_id'],
    };

    storage.setItem(LEGACY_STORAGE_KEY_V1, JSON.stringify(legacyV1Save));

    const migrated = loadProgressState();

    expect(migrated.version).toBe(CURRENT_PROGRESS_VERSION);
    // Pre-v3 tips and scores are divided by 6 once
    expect(migrated.tips).toBe(100);
    expect(migrated.bestScoresByShift[mapLegacy120ShiftTo384(1)]).toBe(200);
    expect(migrated.bestScoresByShift[mapLegacy120ShiftTo384(10)]).toBe(300);

    // Upgrades mapped from 0..3 -> 1..5 cleanly
    expect(migrated.upgrades.espresso_pass).toBe(3);
    expect(migrated.upgrades.velvet_cushions).toBe(4);
    expect(migrated.upgrades.drink_cooler).toBe(1);
    expect(migrated.upgrades.bus_cart).toBe(5);
    expect(migrated.activeUpgrades.velvet_cushions).toBe(3);

    // Stars & world preservation (1->W1 L1, 10->W1 L32, 11->W2 L1, 21->W3 L1)
    const w1L32 = getShiftNumber(1, 32);
    const w2L1 = getShiftNumber(2, 1);
    const w3L1 = getShiftNumber(3, 1);
    expect(migrated.starsByShift[1]).toBe(3);
    expect(migrated.starsByShift[w1L32]).toBe(2);
    expect(migrated.starsByShift[w2L1]).toBe(1);
    expect(migrated.starsByShift[w3L1]).toBe(3);
    expect(migrated.lastShiftNumber).toBe(w3L1);
    expect(migrated.expertShifts).toEqual([1, w1L32]);

    // Words, wrong questions, and SRS initialized cleanly
    expect(migrated.discoveredWordIds).toEqual(['n_cafe', 'n_agua']);
    expect(migrated.wrongQuestions).toHaveLength(1);
    expect(migrated.inspectorPriorityWrongIds).toEqual(['wrong_1']);
    expect(migrated.wordSrsById).toEqual({});

    // Auto-saved to v2 storage key
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it('migrates a v3 save from v1 storage key WITHOUT double-scaling tips or scores', () => {
    const legacyV3Save = {
      version: 3,
      starsByShift: { 1: 3, 120: 3 },
      discoveredWordIds: ['n_pan'],
      lastShiftNumber: 120,
      preferredDifficulty: 3,
      tips: 480,
      bestScoresByShift: { 1: 240, 120: 960 },
      expertShifts: [120],
      upgrades: {
        espresso_pass: 4,
        velvet_cushions: 3,
        drink_cooler: 5,
        bus_cart: 2,
        tip_jar: 4,
      },
      activeUpgrades: {
        espresso_pass: 3,
        velvet_cushions: 3,
        drink_cooler: 5,
        bus_cart: 2,
        tip_jar: 4,
      },
      wrongQuestions: [sampleWrongQuestion],
    };

    storage.setItem(LEGACY_STORAGE_KEY_V1, JSON.stringify(legacyV3Save));
    const migrated = loadProgressState();

    expect(migrated.version).toBe(CURRENT_PROGRESS_VERSION);
    expect(migrated.tips).toBe(480); // NOT divided by 6 again
    expect(migrated.bestScoresByShift[1]).toBe(240);
    expect(migrated.bestScoresByShift[384]).toBe(960);
    expect(migrated.starsByShift[384]).toBe(3);
    expect(migrated.lastShiftNumber).toBe(384);
    expect(migrated.upgrades.espresso_pass).toBe(4);
    expect(migrated.activeUpgrades.espresso_pass).toBe(3);
    expect(migrated.wordSrsById).toEqual({});
  });

  it('maps every legacy 1..120 shift bijectively into the exact matching world in 1..384', () => {
    const seen = new Set<number>();
    for (let oldShift = 1; oldShift <= 120; oldShift++) {
      const mapped = mapLegacy120ShiftTo384(oldShift);
      expect(mapped).toBeGreaterThanOrEqual(1);
      expect(mapped).toBeLessThanOrEqual(384);
      expect(getWorldForLevel(mapped)).toBe(Math.ceil(oldShift / 10));
      expect(seen.has(mapped)).toBe(false);
      seen.add(mapped);
    }
  });

  it('supports 384-level shift clears and 32-level world star totals', () => {
    const fresh = sanitizeProgressState({ version: CURRENT_PROGRESS_VERSION });
    const w1End = getShiftNumber(1, 32);
    const afterW1 = recordShiftClear(fresh, w1End, 3, ['n_cafe'], 320, 45, true);
    const afterW12 = recordShiftClear(afterW1, 384, 2, ['v_lograr'], 410, 60, false);

    expect(afterW12.starsByShift[w1End]).toBe(3);
    expect(afterW12.starsByShift[384]).toBe(2);
    expect(afterW12.lastShiftNumber).toBe(384);
    expect(getWorldStars(1, afterW12.starsByShift)).toBe(3);
    expect(getWorldStars(12, afterW12.starsByShift)).toBe(2);
  });
});

describe('SRS storage helpers', () => {
  it('advances intervals along [2, 5, 12, 25, 50] on consecutive no-reveal successes', () => {
    let srs = updateWordSrsRecords(undefined, ['n_cafe', 'n_agua'], 10, true);
    expect(srs.n_cafe).toEqual({
      wordId: 'n_cafe',
      seenCount: 1,
      correctStreak: 1,
      mistakeCount: 0,
      lastSeenShift: 10,
      nextDueShift: 10 + SRS_INTERVALS[0],
    });

    srs = updateWordSrsRecords(srs, ['n_cafe'], 12, true);
    expect(srs.n_cafe.correctStreak).toBe(2);
    expect(srs.n_cafe.nextDueShift).toBe(12 + SRS_INTERVALS[1]);

    srs = updateWordSrsRecords(srs, ['n_cafe'], 17, true);
    expect(srs.n_cafe.correctStreak).toBe(3);
    expect(srs.n_cafe.nextDueShift).toBe(17 + SRS_INTERVALS[2]);

    srs = updateWordSrsRecords(srs, ['n_cafe'], 29, true);
    expect(srs.n_cafe.correctStreak).toBe(4);
    expect(srs.n_cafe.nextDueShift).toBe(29 + SRS_INTERVALS[3]);

    srs = updateWordSrsRecords(srs, ['n_cafe'], 54, true);
    expect(srs.n_cafe.correctStreak).toBe(5);
    expect(srs.n_cafe.nextDueShift).toBe(54 + SRS_INTERVALS[4]);

    // Caps cleanly at the top interval (50)
    srs = updateWordSrsRecords(srs, ['n_cafe'], 104, true);
    expect(srs.n_cafe.correctStreak).toBe(6);
    expect(srs.n_cafe.nextDueShift).toBe(104 + SRS_INTERVALS[4]);
  });

  it('resets streak, increments mistakeCount, and sets nextDueShift = shift + 1 on wrong or reveal', () => {
    const afterSuccess = updateWordSrsRecords(undefined, ['n_mesa'], 8, true);
    const afterMistake = updateWordSrsRecords(afterSuccess, ['n_mesa'], 10, false);

    expect(afterMistake.n_mesa).toEqual({
      wordId: 'n_mesa',
      seenCount: 2,
      correctStreak: 0,
      mistakeCount: 1,
      lastSeenShift: 10,
      nextDueShift: 11,
    });
  });

  it('persists wordSrsById updates cleanly via recordWordSrsOutcome', () => {
    const storage = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    const base = loadProgressState();
    const updated = recordWordSrsOutcome(base, ['n_sopa'], 15, true);
    expect(updated.wordSrsById?.n_sopa?.nextDueShift).toBe(17);

    const reloaded = loadProgressState();
    expect(reloaded.wordSrsById?.n_sopa?.seenCount).toBe(1);
    expect(reloaded.wordSrsById?.n_sopa?.nextDueShift).toBe(17);
  });

  it('migrates saves cleanly with default diamonds, revealTokens, boosters, qolUnlocks, cosmetics, and quests', () => {
    const migrated = sanitizeProgressState({ version: 4, tips: 250 });
    expect(migrated.diamonds).toBe(0);
    expect(migrated.revealTokens).toBe(0);
    expect(migrated.boosters).toEqual({ calm_bell: 0, opening_capital: 0, streak_shield: 0 });
    expect(migrated.qolUnlocks).toEqual({ extra_quest_slot: false, fast_quest_refresh: false });
    expect(migrated.cosmetics.equippedTipJarSkin).toBe('classic_glass');
    expect(migrated.cosmetics.equippedWorkerOutfit).toBe('classic');
    expect(migrated.quests.cycling.length).toBeGreaterThanOrEqual(3);
  });
});
