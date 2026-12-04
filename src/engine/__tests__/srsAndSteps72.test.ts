import { describe, expect, it } from 'vitest';
import { CURRICULUM_STEPS } from '../../data/curriculum';
import {
  getShiftNumber,
  LEVELS_PER_WORLD,
} from '../../data/curriculum/worldScale';
import { CURRICULUM_TOPICS } from '../../data/topics';
import { ALMANAC_CATALOG } from '../../data/vocabCatalog';
import {
  LevelConfig,
  NounEntry,
  PracticeFilterMode,
  TicketQuestion,
  VocabItem,
  WordSrsRecord,
} from '../../types/game';
import {
  generateQuestionForLevel,
  generateQuestionForStep,
  generateQuestionForTopic,
  getTrapWordCountForLevel,
  resolveSafeActiveVerbs,
} from '../questionGenerator';
import { createShiftSessionTracker } from '../shiftSession';
import { selectSpiralItem } from '../spiralSelector';
import {
  getReviewPoolMixPolicy,
  selectSrsReviewPool,
  selectSrsReviewWord,
} from '../srsSelector';
import { buildNounFrames, isStepUnlocked } from '../vocab/vocabFrameBuilders';

function makeVocab(id: string, world: number, unlockShift: number): VocabItem {
  return {
    id,
    headword: `palabra_${id}`,
    english: `word_${id}`,
    wordType: 'noun',
    domain: 'food_drink',
    world,
    unlockShift,
    gender: 'f',
    partOfSpeechLabel: 'noun · la (fem.)',
    exampleEs: `La palabra_${id} es clara.`,
    exampleEn: `The word_${id} is clear.`,
    forms: [`palabra_${id}`],
  };
}

function makeSrs(
  wordId: string,
  overrides: Partial<WordSrsRecord>
): WordSrsRecord {
  return {
    wordId,
    seenCount: 1,
    correctStreak: 0,
    mistakeCount: 0,
    lastSeenShift: 1,
    nextDueShift: 10,
    ...overrides,
  };
}

function assertValidTicket(q: TicketQuestion) {
  expect(q.id).toBeTruthy();
  expect(q.spanishPrompt.trim().length).toBeGreaterThan(0);
  expect(q.englishPrompt.trim().length).toBeGreaterThan(0);
  expect(q.correctAnswer.trim().length).toBeGreaterThan(0);

  if (q.inputMode === 'FOUR_CHOICE' || q.inputMode === 'BINARY_TOGGLE') {
    expect(q.choices && q.choices.length >= 2).toBe(true);
    const normalized = (q.choices || []).map((c) => c.trim().toLowerCase());
    expect(new Set(normalized).size).toBe(q.choices!.length);
    expect(q.choices).toContain(q.correctAnswer);
  }
  if (q.inputMode === 'SCRAMBLE') {
    expect(q.scrambleTokens && q.scrambleTokens.length >= 2).toBe(true);
  }
  if (q.inputMode === 'MESSAGE_CLOZE') {
    expect(q.messageBlanks && q.messageBlanks.length >= 1).toBe(true);
    for (const blank of q.messageBlanks || []) {
      expect(blank.choices.length).toBeGreaterThanOrEqual(2);
      expect(blank.choices).toContain(blank.correctAnswer);
    }
  }
}

describe('SRS Selector — world pool mixes & strict priority ladder', () => {
  const multiWorldCatalog: VocabItem[] = [
    ...Array.from({ length: 10 }, (_, i) => makeVocab(`w1_${i}`, 1, 1 + i)),
    ...Array.from({ length: 10 }, (_, i) => makeVocab(`w2_${i}`, 2, 33 + i)),
    ...Array.from({ length: 10 }, (_, i) => makeVocab(`w3_${i}`, 3, 65 + i)),
    ...Array.from({ length: 10 }, (_, i) => makeVocab(`w4_${i}`, 4, 97 + i)),
    ...Array.from({ length: 10 }, (_, i) => makeVocab(`w5_${i}`, 5, 129 + i)),
  ];

  it('uses 50/50 (current + previous 2 worlds) on x8 and x15 review shifts', () => {
    const w4Act1Review = getShiftNumber(4, 8);
    const w4Act2Review = getShiftNumber(4, 15);
    expect(getReviewPoolMixPolicy(w4Act1Review).priorShare).toBe(0.5);
    expect(getReviewPoolMixPolicy(w4Act2Review).priorWorldLookback).toBe(2);

    const unlockedW4 = multiWorldCatalog.filter((w) => w.world <= 4);
    for (const shift of [w4Act1Review, w4Act2Review]) {
      const pool = selectSrsReviewPool(unlockedW4, shift, 10);
      expect(pool).toHaveLength(10);
      const currentCount = pool.filter((w) => w.world === 4).length;
      const priorTwoCount = pool.filter((w) => w.world === 2 || w.world === 3).length;
      const w1Count = pool.filter((w) => w.world === 1).length;
      expect(currentCount).toBe(5);
      expect(priorTwoCount).toBe(5);
      expect(w1Count).toBe(0);
    }
  });

  it('uses 70/30 (ALL prior worlds + current world) on x24 and x30 review shifts', () => {
    const w5GlobalRecall = getShiftNumber(5, 24);
    const w5Gauntlet = getShiftNumber(5, 30);
    expect(getReviewPoolMixPolicy(w5GlobalRecall).priorShare).toBe(0.7);
    expect(getReviewPoolMixPolicy(w5Gauntlet).priorWorldLookback).toBe('ALL');

    for (const shift of [w5GlobalRecall, w5Gauntlet]) {
      const pool = selectSrsReviewPool(multiWorldCatalog, shift, 10);
      expect(pool).toHaveLength(10);
      const priorCount = pool.filter((w) => w.world < 5).length;
      const currentCount = pool.filter((w) => w.world === 5).length;
      expect(priorCount).toBe(7);
      expect(currentCount).toBe(3);
      // Verify W1 words are eligible in global recall (all worlds 1..W-1)
      expect(pool.some((w) => w.world === 1)).toBe(true);
    }
  });

  it('falls back gracefully in World 1 when no prior worlds exist', () => {
    const w1Catalog = multiWorldCatalog.filter((w) => w.world === 1);
    for (const lvlInWorld of [8, 15, 24, 30]) {
      const pool = selectSrsReviewPool(w1Catalog, lvlInWorld, 6);
      expect(pool).toHaveLength(6);
      expect(pool.every((w) => w.world === 1)).toBe(true);
      const single = selectSrsReviewWord(w1Catalog, lvlInWorld);
      expect(single?.world).toBe(1);
    }
  });

  it('enforces strict 4-tier priority: overdue+mistakes > overdue > oldest seen > unseen', () => {
    const w1Items = [
      makeVocab('unseen', 1, 1),
      makeVocab('seen_recent', 1, 2),
      makeVocab('seen_oldest', 1, 3),
      makeVocab('overdue_mild', 1, 4),
      makeVocab('overdue_very', 1, 5),
      makeVocab('overdue_mistake_1', 1, 6),
      makeVocab('overdue_mistake_3', 1, 7),
    ];

    const currentShift = 20;
    const srsMap: Record<string, WordSrsRecord> = {
      seen_recent: makeSrs('seen_recent', { seenCount: 2, lastSeenShift: 18, nextDueShift: 30 }),
      seen_oldest: makeSrs('seen_oldest', { seenCount: 2, lastSeenShift: 5, nextDueShift: 30 }),
      overdue_mild: makeSrs('overdue_mild', { seenCount: 2, lastSeenShift: 14, nextDueShift: 19 }),
      overdue_very: makeSrs('overdue_very', { seenCount: 2, lastSeenShift: 8, nextDueShift: 12 }),
      overdue_mistake_1: makeSrs('overdue_mistake_1', {
        seenCount: 3,
        mistakeCount: 1,
        lastSeenShift: 15,
        nextDueShift: 16,
      }),
      overdue_mistake_3: makeSrs('overdue_mistake_3', {
        seenCount: 4,
        mistakeCount: 3,
        lastSeenShift: 17,
        nextDueShift: 18,
      }),
    };

    const ordered = selectSrsReviewPool(w1Items, currentShift, w1Items.length, srsMap);
    expect(ordered.map((w) => w.id)).toEqual([
      'overdue_mistake_3',
      'overdue_mistake_1',
      'overdue_very',
      'overdue_mild',
      'seen_oldest',
      'seen_recent',
      'unseen',
    ]);

    const excluded = new Set(['overdue_mistake_3', 'overdue_mistake_1']);
    const nextBest = selectSrsReviewWord(w1Items, currentShift, srsMap, excluded);
    expect(nextBest?.id).toBe('overdue_very');
  });
});

describe('spiralSelector SRS bias', () => {
  it('boosts overdue+mistake SRS words in regular shift draws', () => {
    const pool = Array.from({ length: 20 }, (_, i) => ({
      id: `item_${i}`,
      unlockShift: 1,
    }));
    const srsMap: Record<string, WordSrsRecord> = {
      item_0: makeSrs('item_0', {
        seenCount: 3,
        mistakeCount: 2,
        lastSeenShift: 5,
        nextDueShift: 6,
      }),
    };

    let pickedTargetCount = 0;
    const trials = 200;
    for (let i = 0; i < trials; i++) {
      const picked = selectSpiralItem(pool, {
        currentShift: 20,
        wordSrsById: srsMap,
      });
      if (picked.id === 'item_0') pickedTargetCount += 1;
    }

    // Uniform random baseline would be ~10/200 (5%). SRS boost should push well above 25%.
    expect(pickedTargetCount).toBeGreaterThan(50);
  });
});

describe('Curriculum quirk fixes, abstract noun safety & worldScale helpers', () => {
  it('keeps >= 6 active verbs at Lv.13 instead of collapsing to [tener]', () => {
    expect(resolveSafeActiveVerbs(12).length).toBeGreaterThanOrEqual(6);
    expect(resolveSafeActiveVerbs(13).length).toBeGreaterThanOrEqual(6);
  });

  it('respects primaryStep on Message shift non-W5 tickets', () => {
    const msgLevel: LevelConfig = {
      levelNumber: 44,
      sector: 2,
      type: 'Message',
      title: 'Message Shift',
      subtitle: 'Test',
      primaryStep: 12,
      legacySteps: [1, 2],
      vocabFocusShift: null,
      targetOrders: 8,
      baseSpawnIntervalMs: 6000,
    };
    const seenSteps = new Set<number>();
    for (let i = 0; i < 30; i++) {
      const q = generateQuestionForLevel(msgLevel, 40, 'MIXED', [], undefined, undefined, 3);
      assertValidTicket(q);
      seenSteps.add(q.stepId);
    }
    expect(seenSteps.has(12)).toBe(true);
  });

  it('mixes primaryStep and legacySteps on Vocab shifts instead of dropping legacySteps', () => {
    const vocabLevel: LevelConfig = {
      levelNumber: 6,
      sector: 1,
      type: 'Vocab',
      title: 'Vocab + Grammar Mix',
      subtitle: 'Test',
      primaryStep: 6,
      legacySteps: [1, 2],
      vocabFocusShift: 2,
      targetOrders: 8,
      baseSpawnIntervalMs: 6000,
    };
    const seenSteps = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const q = generateQuestionForLevel(vocabLevel, 6, 'MIXED', [], undefined, undefined, 3);
      assertValidTicket(q);
      seenSteps.add(q.stepId);
    }
    expect(seenSteps.has(6)).toBe(true);
    expect(seenSteps.has(1) || seenSteps.has(2)).toBe(true);
  });

  it('routes Review shifts through srsSelector for both W1 and W3 tickets', () => {
    const reviewLevel: LevelConfig = {
      levelNumber: getShiftNumber(1, 30),
      sector: 1,
      type: 'Review',
      title: 'SRS Gauntlet',
      subtitle: 'Global Recall',
      primaryStep: null,
      legacySteps: [1, 2, 3],
      vocabFocusShift: null,
      targetOrders: 10,
      baseSpawnIntervalMs: 6000,
    };
    const tracker = createShiftSessionTracker(reviewLevel, 10);
    const overdueItem = ALMANAC_CATALOG.find(
      (w) => w.world === 1 && w.unlockShift <= 30 && w.wordType === 'noun'
    )!;
    const srsMap: Record<string, WordSrsRecord> = {
      [overdueItem.id]: makeSrs(overdueItem.id, {
        seenCount: 4,
        mistakeCount: 3,
        lastSeenShift: 2,
        nextDueShift: 3,
      }),
    };

    const w1Ticket = generateQuestionForLevel(
      reviewLevel,
      1,
      'MIXED',
      [],
      tracker,
      undefined,
      1,
      [],
      srsMap
    );
    assertValidTicket(w1Ticket);
    expect(w1Ticket.isWordTranslation).toBe(true);
    expect(w1Ticket.featuredWordIds).toContain(overdueItem.id);

    const w3Ticket = generateQuestionForLevel(
      reviewLevel,
      1,
      'MIXED',
      [],
      tracker,
      undefined,
      3,
      [],
      srsMap
    );
    assertValidTicket(w3Ticket);
  });

  it('never places abstract nouns into edible/drinkable/physical frames', () => {
    const abstractNoun: NounEntry = {
      id: 'nx_test_libertad',
      singular: 'libertad',
      plural: 'libertades',
      gender: 'f',
      englishSg: 'freedom',
      englishPl: 'freedoms',
      category: 'object',
      semanticTags: ['abstract'],
      world: 10,
      unlockShift: 290,
    };

    const frames = buildNounFrames(abstractNoun, 290, [abstractNoun]);
    expect(frames.length).toBeGreaterThanOrEqual(3);
    for (const f of frames) {
      expect(f.spanishPrompt).not.toMatch(/comer|beber|tomar|Dónde está|Tienes un/i);
      expect(f.englishPrompt).not.toMatch(/\beat\b|\bdrink\b|Where is/i);
    }
  });

  it('remaps getTrapWordCountForLevel by worldScale and supports semantic step unlocks', () => {
    expect(getTrapWordCountForLevel(1)).toBe(0);
    expect(getTrapWordCountForLevel(LEVELS_PER_WORLD)).toBe(0);
    expect(getTrapWordCountForLevel(LEVELS_PER_WORLD + 1)).toBe(1);
    expect(getTrapWordCountForLevel(LEVELS_PER_WORLD * 3)).toBe(1);
    expect(getTrapWordCountForLevel(LEVELS_PER_WORLD * 3 + 1)).toBe(2);
    expect(getTrapWordCountForLevel(LEVELS_PER_WORLD * 6)).toBe(2);
    expect(getTrapWordCountForLevel(LEVELS_PER_WORLD * 6 + 1)).toBe(3);
    expect(getTrapWordCountForLevel(384)).toBe(3);

    expect(isStepUnlocked(1, 1)).toBe(false);
    expect(isStepUnlocked(1, 2)).toBe(false);
    expect(isStepUnlocked(1, 3)).toBe(true);
    expect(isStepUnlocked(6, 384)).toBe(true);
    expect(isStepUnlocked(7, 384)).toBe(true);

    const topicQ = generateQuestionForTopic(CURRICULUM_TOPICS[0], 'MIXED');
    assertValidTicket(topicQ);
  });
});

describe('All Curriculum Steps 1..72 across input modes', () => {
  const modes: PracticeFilterMode[] = [
    'MIXED',
    'CHOICE_ONLY',
    'WORD_BANK',
    'FILL_BLANKS',
    'WRITING_CLOZE',
  ];

  it('registers all 72 curriculum steps and generates valid tickets for Steps 1..72 across all input modes', () => {
    expect(CURRICULUM_STEPS.length).toBe(72);

    for (let stepId = 1; stepId <= 72; stepId++) {
      const def = CURRICULUM_STEPS.find((s) => s.stepNumber === stepId);
      expect(def, `Missing StepDefinition for step ${stepId}`).toBeDefined();

      for (const mode of modes) {
        const q = generateQuestionForStep(stepId, mode, Math.min(384, stepId * 5));
        assertValidTicket(q);
      }
    }
  });
});
