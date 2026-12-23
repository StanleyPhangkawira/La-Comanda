import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/sound', () => ({
  soundFX: new Proxy(
    {},
    {
      get: () => () => {},
    }
  ),
}));

import { CAMPAIGN_LEVELS } from '../../data/curriculum';
import {
  ALMANAC_CATALOG,
  ALL_NOUNS,
  VOCAB_BY_ID,
  extractVocabItemsFromText,
  getAlmanacCatalog,
  getUnlockedNounsUpToShift,
  getVocabItemsForShift,
} from '../../data/vocabCatalog';
import { TableSlot, VocabItem, WordSrsRecord } from '../../types/game';
import {
  addDiscoveredWords,
  flushAllPendingStorageWrites,
  loadProgressState,
  recordShiftClear,
  recordWordSrsOutcome,
  STORAGE_KEY,
} from '../../utils/progressStorage';
import {
  clearCoalescedStorageCacheForTest,
  hasPendingStorageWrites,
} from '../../utils/storageWriteCoalescer';
import { createFloorSimStore } from '../../state/floorSimStore';
import {
  clearPathfindingCaches,
  getPathfindingCacheStats,
  getTopologyZoneMap,
} from '../cache/pathfindingCache';
import {
  clearVocabAndSrsCaches,
  getSrsRevision,
  getVocabCacheStats,
} from '../cache/vocabIndexCache';
import { computeOrthogonalPath } from '../floorPathfinding';
import { STARTING_PERIOD_SECONDS } from '../floorSimHelpers';
import { stepFloorTick } from '../floorTickEngine';
import { buildFloorTopologyContext } from '../floorTopology';
import {
  buildIncomingPhoneCallEntity,
  buildWaitingPartyEntity,
  PartyFactoryContext,
} from '../shiftInitialization';
import { createInitialEmptyFloorState } from '../shiftTicketHelpers';
import { selectSrsReviewPool, selectSrsReviewWord } from '../srsSelector';
import { createSeededRng } from '../tableProgression';
import { DEFAULT_UPGRADES, getUpgradeEffects } from '../../utils/progressStorage';

function createInstrumentedStorage() {
  const map = new Map<string, string>();
  let setCalls = 0;
  let getCalls = 0;
  const storage: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      getCalls += 1;
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      setCalls += 1;
      map.set(key, value);
    },
  };
  return {
    storage,
    getSetCalls: () => setCalls,
    getGetCalls: () => getCalls,
  };
}

function makeTableSlot(slotIndex: number, x: number, y: number): TableSlot {
  return {
    slotIndex,
    tableNumber: slotIndex + 1,
    x,
    y,
    capacity: 4,
    state: 'EMPTY',
    party: null,
    seatColors: ['CORAL', 'GREEN', 'CORAL', 'GREEN'],
    seatStreaks: [0, 0, 0, 0],
  };
}

describe('L1 Pathfinding & Topology Caches', () => {
  beforeEach(() => {
    clearPathfindingCaches();
  });

  it('caches baked NavGrid and routes with identical output and protects cached waypoints from caller mutation', () => {
    // Place blocking tables across the direct L-bend so Dijkstra runs
    const slots: TableSlot[] = [
      makeTableSlot(0, 560, 260),
      makeTableSlot(1, 560, 460),
      makeTableSlot(2, 820, 360),
    ];

    const first = computeOrthogonalPath(360, 260, 980, 460, slots, [], 'STANDARD', true);
    expect(first.length).toBeGreaterThan(0);

    const statsAfterFirst = getPathfindingCacheStats();
    expect(statsAfterFirst.navGridMisses).toBe(1);
    expect(statsAfterFirst.routeMisses).toBe(1);

    // Mutate returned waypoints (just like serverMovement.ts .shift())
    const expectedSnapshot = first.map((p) => ({ ...p }));
    first.shift();
    if (first[0]) first[0].x = -999;

    // Second identical call should hit both NavGrid and Route LRU and match original snapshot
    const second = computeOrthogonalPath(360, 260, 980, 460, slots, [], 'STANDARD', true);
    expect(second).toEqual(expectedSnapshot);

    const statsAfterSecond = getPathfindingCacheStats();
    expect(statsAfterSecond.navGridHits).toBeGreaterThanOrEqual(1);
    expect(statsAfterSecond.routeHits).toBe(1);

    // Moving an obstacle (while keeping both L-bends blocked) invalidates the layout signature
    const shiftedSlots: TableSlot[] = [
      makeTableSlot(0, 560, 260),
      makeTableSlot(1, 560, 460),
      makeTableSlot(2, 760, 360),
    ];
    const third = computeOrthogonalPath(360, 260, 980, 460, shiftedSlots, [], 'STANDARD', true);
    expect(third.length).toBeGreaterThan(0);
    expect(getPathfindingCacheStats().navGridMisses).toBe(2);
  });

  it('memoizes default FloorTopologyContext and zone-graph lookup Maps', () => {
    const t1 = buildFloorTopologyContext('STANDARD');
    const t2 = buildFloorTopologyContext('STANDARD');
    expect(t1).toBe(t2);
    expect(t1.zoneGraph).toBeDefined();
    if (t1.zoneGraph) {
      expect(getTopologyZoneMap(t1.zoneGraph)).toBe(getTopologyZoneMap(t1.zoneGraph));
    }
  });
});

describe('L2 Vocab, Multiword & SRS Caches', () => {
  beforeEach(() => {
    clearVocabAndSrsCaches();
  });

  it('preserves full Array/Record semantics on lazy ALMANAC_CATALOG & VOCAB_BY_ID and caches shift queries', () => {
    expect(Array.isArray(ALMANAC_CATALOG)).toBe(true);
    expect(ALMANAC_CATALOG.length).toBe(getAlmanacCatalog().length);
    expect(ALMANAC_CATALOG.length).toBeGreaterThan(4000);
    expect(VOCAB_BY_ID[ALMANAC_CATALOG[0].id]).toBe(ALMANAC_CATALOG[0]);

    const shift1A = getVocabItemsForShift(1);
    const shift1B = getVocabItemsForShift(1);
    expect(shift1A).toBe(shift1B);
    expect(shift1A.length).toBeGreaterThan(0);
    expect(shift1A.every((w) => w.unlockShift === 1)).toBe(true);
    expect(getVocabCacheStats().shiftIndexHits).toBeGreaterThanOrEqual(1);

    const nounsUpTo10 = getUnlockedNounsUpToShift(10);
    const expectedIds = new Set(
      ALL_NOUNS.filter((n) => (n.unlockShift || 1) <= 10).map((n) => n.id)
    );
    expect(new Set(nounsUpTo10.map((n) => n.id))).toEqual(expectedIds);

    // Multiword extraction via prefix map
    const extracted = extractVocabItemsFromText('Por favor, un café con leche.');
    expect(extracted.length).toBeGreaterThan(0);
  });

  it('caches SRS ranked buckets and invalidates cleanly when srsRevision bumps', () => {
    const sampleCatalog: VocabItem[] = [
      {
        id: 'w_a',
        headword: 'agua',
        english: 'water',
        wordType: 'noun',
        domain: 'food_drink',
        world: 1,
        unlockShift: 2,
        partOfSpeechLabel: 'noun',
        exampleEs: 'agua',
        exampleEn: 'water',
        forms: ['agua'],
      },
      {
        id: 'w_b',
        headword: 'pan',
        english: 'bread',
        wordType: 'noun',
        domain: 'food_drink',
        world: 1,
        unlockShift: 3,
        partOfSpeechLabel: 'noun',
        exampleEs: 'pan',
        exampleEn: 'bread',
        forms: ['pan'],
      },
      {
        id: 'w_c',
        headword: 'mesa',
        english: 'table',
        wordType: 'noun',
        domain: 'food_drink',
        world: 2,
        unlockShift: 34,
        partOfSpeechLabel: 'noun',
        exampleEs: 'mesa',
        exampleEn: 'table',
        forms: ['mesa'],
      },
    ];

    const srs: Record<string, WordSrsRecord> = {
      w_a: {
        wordId: 'w_a',
        seenCount: 1,
        correctStreak: 1,
        mistakeCount: 0,
        lastSeenShift: 5,
        nextDueShift: 7,
      },
      w_b: {
        wordId: 'w_b',
        seenCount: 1,
        correctStreak: 1,
        mistakeCount: 0,
        lastSeenShift: 5,
        nextDueShift: 9,
      },
    };

    const pick1 = selectSrsReviewWord(sampleCatalog, 10, srs, undefined, () => 0.99);
    expect(pick1?.id).toBe('w_a'); // more overdue (10-7=3 vs 10-9=1)

    const pool1 = selectSrsReviewPool(sampleCatalog, 10, 2, srs);
    expect(pool1.map((w) => w.id)).toEqual(['w_a', 'w_b']);
    expect(getVocabCacheStats().srsCacheHits).toBeGreaterThanOrEqual(1);

    // Mutate w_b to have a mistake via progress helper (bumps srsRevision)
    const revBefore = getSrsRevision();
    const { storage } = createInstrumentedStorage();
    vi.stubGlobal('window', { localStorage: storage });
    const updatedProg = recordWordSrsOutcome(
      { ...loadProgressState(), wordSrsById: srs },
      ['w_b'],
      10,
      false
    );
    expect(getSrsRevision()).toBeGreaterThan(revBefore);

    // Now w_b is Tier 0 (overdue + mistake) at shift 12 and must overtake w_a
    const pick2 = selectSrsReviewWord(
      sampleCatalog,
      12,
      updatedProg.wordSrsById,
      undefined,
      () => 0.99
    );
    expect(pick2?.id).toBe('w_b');
  });
});

describe('L3 Storage Write-Coalescer', () => {
  beforeEach(() => {
    clearCoalescedStorageCacheForTest();
  });

  it('serves O(1) hot in-memory progress while coalescing mid-shift writes and flushing synchronously on demand or milestone', () => {
    const inst = createInstrumentedStorage();
    vi.stubGlobal('window', {
      localStorage: inst.storage,
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
      addEventListener: () => {},
    });

    const base = loadProgressState();
    const afterWords = addDiscoveredWords(base, ['n_cafe', 'n_agua']);
    const afterSrs = recordWordSrsOutcome(afterWords, ['n_cafe'], 5, true);

    // Mid-shift saves should NOT synchronously hammer localStorage.setItem
    expect(inst.getSetCalls()).toBe(0);
    expect(hasPendingStorageWrites()).toBe(true);

    // Yet loadProgressState() immediately returns the exact latest state without touching storage.getItem
    const getsBefore = inst.getGetCalls();
    const hot = loadProgressState();
    expect(inst.getGetCalls()).toBe(getsBefore);
    expect(hot.discoveredWordIds).toContain('n_cafe');
    expect(hot.wordSrsById?.n_cafe?.seenCount).toBe(1);

    // Explicit flush writes synchronously once
    flushAllPendingStorageWrites();
    expect(inst.getSetCalls()).toBe(1);
    expect(hasPendingStorageWrites()).toBe(false);
    expect(inst.storage.getItem(STORAGE_KEY)).not.toBeNull();

    // Milestone clear writes synchronously immediately
    recordShiftClear(afterSrs, 1, 3, ['n_pan'], 200, 40, true);
    expect(inst.getSetCalls()).toBe(2);
  });
});

describe('O(1) FloorSimStore Discrete Hint Fast Path', () => {
  it('suppresses discrete notifications during continuous ticks and fires immediately on discrete transitions', () => {
    const factoryCtx: PartyFactoryContext = {
      nextPartyNumber: (() => {
        let n = 1;
        return () => n++;
      })(),
      practiceFilter: 'MIXED',
      getDiscoveredWordIds: () => [],
      getWrongQuestions: () => [],
      getShiftTracker: () => null,
    };

    const initial = createInitialEmptyFloorState();
    initial.startingPeriodSec = STARTING_PERIOD_SECONDS;
    initial.pendingParties = [{ size: 2, weightTier: 3 }];

    const store = createFloorSimStore(initial);
    const discreteSpy = vi.fn();
    store.subscribeDiscrete(discreteSpy);

    const rng = createSeededRng(123);
    const upgradeEffects = getUpgradeEffects(DEFAULT_UPGRADES);
    const level = CAMPAIGN_LEVELS[0];

    // Tiny continuous step inside same 0.5s bucket -> discreteDirty should be false, 0 discrete renders
    const out1 = stepFloorTick({
      roomSize: 'STANDARD',
      prev: store.getState(),
      dt: 0.016,
      menuOpenNow: false,
      isPhoneMenuOpenNow: false,
      selectedSlotIndexNow: null,
      wiringModalNow: false,
      isMobileViewportNow: false,
      compactTableFront: true,
      infinitePatience: false,
      activeHeartIntervalSec: 18,
      hasDrinkCooler: false,
      hasPodium: false,
      hasDessertStand: false,
      hasTapasStand: false,
      hasVinylPlayer: false,
      hasElectricityPanel: false,
      hasPhoneOrders: false,
      upgradeEffects,
      effectiveLevelConfig: level,
      customSession: null,
      selectedDifficulty: 1,
      spawnIntervalMs: 5200,
      rng,
      createWaitingParty: (spec, lvl, sess, heartSec, r) =>
        buildWaitingPartyEntity(factoryCtx, spec, lvl, sess, heartSec, r),
      createIncomingPhoneCall: (lvl, heartSec, r) =>
        buildIncomingPhoneCallEntity(factoryCtx, lvl, heartSec, r),
    });
    expect(out1.discreteDirty).toBe(false);
    store.setState(out1.nextFloor);
    expect(discreteSpy).toHaveBeenCalledTimes(0);

    // Step across the end of startingPeriodSec -> party spawns -> discreteDirty true -> discreteSpy fires
    const out2 = stepFloorTick({
      roomSize: 'STANDARD',
      prev: out1.nextFloor,
      dt: 3.5,
      menuOpenNow: false,
      isPhoneMenuOpenNow: false,
      selectedSlotIndexNow: null,
      wiringModalNow: false,
      isMobileViewportNow: false,
      compactTableFront: true,
      infinitePatience: false,
      activeHeartIntervalSec: 18,
      hasDrinkCooler: false,
      hasPodium: false,
      hasDessertStand: false,
      hasTapasStand: false,
      hasVinylPlayer: false,
      hasElectricityPanel: false,
      hasPhoneOrders: false,
      upgradeEffects,
      effectiveLevelConfig: level,
      customSession: null,
      selectedDifficulty: 1,
      spawnIntervalMs: 5200,
      rng,
      createWaitingParty: (spec, lvl, sess, heartSec, r) =>
        buildWaitingPartyEntity(factoryCtx, spec, lvl, sess, heartSec, r),
      createIncomingPhoneCall: (lvl, heartSec, r) =>
        buildIncomingPhoneCallEntity(factoryCtx, lvl, heartSec, r),
    });
    expect(out2.discreteDirty).toBe(true);
    expect(out2.nextFloor.waitingQueue).toHaveLength(1);
    store.setState(out2.nextFloor);
    expect(discreteSpy).toHaveBeenCalledTimes(1);
  });
});
