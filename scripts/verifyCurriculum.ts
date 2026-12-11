import { setActiveCourseId } from '../src/courses/activeCourse';
import {
  ensureCourseLoaded,
  getCourseCampaignLevels,
  getCourseCurriculumSteps,
  getCourseVocabCatalog,
  getCourseWorlds,
} from '../src/courses/courseRegistry';
import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_PHRASES,
  ALL_VERBS,
  ALMANAC_CATALOG,
  VOCAB_BY_ID,
} from '../src/data/vocabCatalog';
import {
  CAMPAIGN_LEVELS,
  CURRICULUM_STEPS,
  getDifficultyProfile,
  WORLDS,
} from '../src/data/curriculum';
import {
  getLevelInWorld,
  getShiftNumber,
  LEVELS_PER_WORLD,
  TOTAL_CAMPAIGN_LEVELS,
} from '../src/data/curriculum/worldScale';
import { CURRICULUM_TOPICS } from '../src/data/topics';
import { buildModularMessageCloze } from '../src/engine/messageScenarios';
import {
  generateQuestionForLevel,
  generateQuestionForStep,
  generateQuestionForTopic,
} from '../src/engine/questionGenerator';
import {
  buildShiftWeightDeck,
  createShiftSessionTracker,
} from '../src/engine/shiftSession';
import { auditShiftPacing } from '../src/engine/spawnPacing';
import { getLayoutForShiftNumber } from '../src/engine/tableProgression';
import { StarDifficulty, WordSrsRecord } from '../src/types/game';
import {
  assert,
  validateGeneratedTicket,
  verifyAbstractNounSemanticTags,
  verifyNumbersTimeAndValidation,
  verifySaveMigrationAndUpgrades,
  verifyUniqueIds,
  verifyVocabAndAlmanacRegressions,
} from './verifyCurriculumChecks';

async function main(): Promise<void> {
  // 1. Structural & ID checks (12 Worlds × 32 Levels = 384 Shifts, 72 Steps, 70 Topics)
  assert(WORLDS.length === 12, `Expected 12 worlds, found ${WORLDS.length}`);
  assert(
    CAMPAIGN_LEVELS.length === TOTAL_CAMPAIGN_LEVELS && CAMPAIGN_LEVELS.length === 384,
    `Expected 384 campaign levels, found ${CAMPAIGN_LEVELS.length}`
  );
  assert(CURRICULUM_STEPS.length === 72, `Expected 72 curriculum steps, found ${CURRICULUM_STEPS.length}`);
  assert(CURRICULUM_TOPICS.length === 70, `Expected 70 topics, found ${CURRICULUM_TOPICS.length}`);
  assert(ALMANAC_CATALOG.length >= 3800, `Expected >= 3800 Almanac items, found ${ALMANAC_CATALOG.length}`);

  verifyUniqueIds(ALL_NOUNS, 'ALL_NOUNS');
  verifyUniqueIds(ALL_ADJECTIVES, 'ALL_ADJECTIVES');
  verifyUniqueIds(ALL_VERBS, 'ALL_VERBS');
  verifyUniqueIds(ALL_PHRASES, 'ALL_PHRASES');
  verifyUniqueIds(ALMANAC_CATALOG, 'ALMANAC_CATALOG');

  const stepNums = new Set<number>();
  for (const s of CURRICULUM_STEPS) {
    assert(!stepNums.has(s.stepNumber), `Duplicate stepNumber ${s.stepNumber}`);
    stepNums.add(s.stepNumber);
  }
  for (let i = 1; i <= 72; i++) {
    assert(stepNums.has(i), `Missing curriculum step ${i}`);
  }

  const levelNums = new Set<number>();
  for (const lvl of CAMPAIGN_LEVELS) {
    assert(!levelNums.has(lvl.levelNumber), `Duplicate levelNumber ${lvl.levelNumber}`);
    levelNums.add(lvl.levelNumber);
  }
  for (let i = 1; i <= 384; i++) {
    assert(levelNums.has(i), `Missing campaign shift ${i}`);
  }

  for (let world = 1; world <= 12; world++) {
    const worldLevels = CAMPAIGN_LEVELS.filter((l) => l.sector === world);
    assert(
      worldLevels.length === LEVELS_PER_WORLD,
      `World ${world} expected ${LEVELS_PER_WORLD} levels, found ${worldLevels.length}`
    );
    const reviewSlots = worldLevels
      .filter((l) => l.type === 'Review')
      .map((l) => getLevelInWorld(l.levelNumber))
      .sort((a, b) => a - b);
    assert(
      reviewSlots.length === 4 &&
        reviewSlots.filter((s) => s <= 16).length === 2 &&
        reviewSlots.filter((s) => s >= 17).length === 2,
      `World ${world} expected 4 Review shifts (2 in Tour 1, 2 in Tour 2), got ${JSON.stringify(reviewSlots)}`
    );
  }

  // 1b. Almanac unlockShift bounds (1..384) & per-shift pacing caps
  const newWordsPerShift = new Map<number, number>();
  for (const item of ALMANAC_CATALOG) {
    assert(
      item.unlockShift >= 1 && item.unlockShift <= 384,
      `Almanac item "${item.id}" (${item.headword}) has out-of-range unlockShift ${item.unlockShift}`
    );
    newWordsPerShift.set(item.unlockShift, (newWordsPerShift.get(item.unlockShift) || 0) + 1);
  }
  for (const lvl of CAMPAIGN_LEVELS) {
    const count = newWordsPerShift.get(lvl.levelNumber) || 0;
    if (lvl.type === 'Vocab') {
      const cap = lvl.levelNumber === 1 ? 14 : lvl.levelNumber === 2 ? 18 : 30;
      assert(
        count >= 8 && count <= cap,
        `Vocab Shift ${lvl.levelNumber} (${lvl.title}) has ${count} new words (expected 8..${cap})`
      );
    }
  }

  // 1c. Step introduction order (Steps 1..72) & Step 32 W6+ placement
  const stepIntroLevel = new Map<number, number>();
  for (const lvl of CAMPAIGN_LEVELS) {
    if (lvl.primaryStep !== null && !stepIntroLevel.has(lvl.primaryStep)) {
      stepIntroLevel.set(lvl.primaryStep, lvl.levelNumber);
    }
  }
  for (const lvl of CAMPAIGN_LEVELS) {
    for (const ls of lvl.legacySteps) {
      if (!stepIntroLevel.has(ls)) {
        stepIntroLevel.set(ls, lvl.levelNumber);
      }
    }
  }
  for (let stepNum = 1; stepNum <= 72; stepNum++) {
    assert(stepIntroLevel.has(stepNum), `Step ${stepNum} is never introduced in CAMPAIGN_LEVELS`);
  }
  for (const lvl of CAMPAIGN_LEVELS) {
    if (lvl.primaryStep !== null) {
      const intro = stepIntroLevel.get(lvl.primaryStep)!;
      assert(
        intro <= lvl.levelNumber,
        `Shift ${lvl.levelNumber} references primaryStep ${lvl.primaryStep} introduced later at Shift ${intro}`
      );
    }
    for (const ls of lvl.legacySteps) {
      const intro = stepIntroLevel.get(ls)!;
      assert(
        intro <= lvl.levelNumber,
        `Shift ${lvl.levelNumber} references legacyStep ${ls} introduced later at Shift ${intro}`
      );
    }
  }

  const step32Intro = stepIntroLevel.get(32)!;
  assert(
    step32Intro >= getShiftNumber(6, 1),
    `Step 32 must be introduced in W6+, found Shift ${step32Intro}`
  );
  const step32WorldBoss = CAMPAIGN_LEVELS.find(
    (l) => l.sector >= 6 && l.type === 'Boss' && l.legacySteps.includes(32)
  );
  assert(
    Boolean(step32WorldBoss),
    'Step 32 must be actively sampled in a W6+ Boss shift'
  );

  // 1d. Semantic-tag lint for all abstract nouns
  const abstractNounCount = verifyAbstractNounSemanticTags();

  // 2. Topic vocab references across all 70 topics
  for (const topic of CURRICULUM_TOPICS) {
    assert(topic.vocabIds.length > 0, `Topic ${topic.topicNumber} has empty vocabIds`);
    for (const vid of topic.vocabIds) {
      assert(Boolean(VOCAB_BY_ID[vid]), `Topic ${topic.topicNumber} references unknown vocabId "${vid}"`);
    }
    const q = generateQuestionForTopic(topic, 'MIXED');
    validateGeneratedTicket(q, `Topic ${topic.topicNumber}`);
  }

  // 3. Generate & validate all 72 Grammar Steps at their exact intro level and at full 384 unlock
  for (let stepId = 1; stepId <= 72; stepId++) {
    const introLvl = stepIntroLevel.get(stepId)!;
    for (let iter = 0; iter < 10; iter++) {
      const qIntro = generateQuestionForStep(stepId, 'MIXED', introLvl, introLvl);
      validateGeneratedTicket(qIntro, `Step ${stepId} @Intro Lv.${introLvl} (iter ${iter})`);
      const qFull = generateQuestionForStep(stepId, 'MIXED', TOTAL_CAMPAIGN_LEVELS, CAMPAIGN_LEVELS.length);
      validateGeneratedTicket(qFull, `Step ${stepId} @Full (iter ${iter})`);
    }
  }

  // 4. Exhaustive 384 Campaign Shifts x 3 Star Difficulties x 12 Tickets (including Review shifts)
  const sampleSrsById: Record<string, WordSrsRecord> = {
    [ALMANAC_CATALOG[0].id]: {
      wordId: ALMANAC_CATALOG[0].id,
      seenCount: 3,
      correctStreak: 0,
      mistakeCount: 2,
      lastSeenShift: 1,
      nextDueShift: 2,
    },
  };
  const difficulties: StarDifficulty[] = [1, 2, 3];
  for (const level of CAMPAIGN_LEVELS) {
    const step = level.primaryStep || level.legacySteps[0] || 1;
    for (const diff of difficulties) {
      const profile = getDifficultyProfile(level, diff);
      const deck = buildShiftWeightDeck(level, profile.targetWeight);
      const tracker = createShiftSessionTracker(level, profile.targetOrders, null, profile.targetWeight);
      for (let t = 0; t < 12; t++) {
        const weight = deck[t % deck.length];
        const q = generateQuestionForLevel(
          level,
          step,
          'MIXED',
          [],
          tracker,
          undefined,
          weight,
          [],
          sampleSrsById
        );
        validateGeneratedTicket(q, `Shift ${level.levelNumber} (${diff}★, ${level.type}, ticket ${t + 1}, w=${weight})`);
      }
    }
  }

  // 5. Connected Mini-Notes across Worlds 2..12
  for (let w = 2; w <= WORLDS.length; w++) {
    for (let iter = 0; iter < 5; iter++) {
      const built = buildModularMessageCloze(getShiftNumber(w, 12), w);
      validateGeneratedTicket(
        { ...built.question, featuredWordIds: [] },
        `Message World ${w} (iter ${iter})`
      );
    }
  }

  // 6-8. Numbers/time, answer validation, v4 save export/import/migration & upgrade curves
  verifyNumbersTimeAndValidation();
  verifySaveMigrationAndUpgrades();

  // 9. Zero-upgrade spawn pacing & queue-capacity audit across all 384 x 3 = 1,152 shift configs
  let worstPeakQueue = 0;
  let worstShiftLabel = '';
  for (const level of CAMPAIGN_LEVELS) {
    const capacities = getLayoutForShiftNumber(level.levelNumber);
    for (const diff of difficulties) {
      const profile = getDifficultyProfile(level, diff);
      const weights = buildShiftWeightDeck(level, profile.targetWeight);
      const audit = auditShiftPacing(level, diff, capacities, profile.targetOrders, weights);
      if (audit.estimatedPeakQueue > worstPeakQueue) {
        worstPeakQueue = audit.estimatedPeakQueue;
        worstShiftLabel = `Shift ${level.levelNumber} (${diff}★, tables=${audit.tableCount}, interval=${audit.avgIntervalSec}s vs sustain=${audit.sustainableIntervalSec}s)`;
      }
      assert(
        audit.estimatedPeakQueue <= 5,
        `Queue overflow risk on Shift ${level.levelNumber} (${diff}★): peakQueue=${audit.estimatedPeakQueue}, tables=${audit.tableCount}, avgInterval=${audit.avgIntervalSec}s, sustain=${audit.sustainableIntervalSec}s`
      );
    }
  }

  // 10. Vocab & Almanac detail regressions
  verifyVocabAndAlmanacRegressions();

  // 11. Multi-language (DE & JA) curriculum, vocab, and 48-step ticket audit
  await Promise.all([ensureCourseLoaded('de'), ensureCourseLoaded('ja')]);
  for (const cid of ['de', 'ja'] as const) {
    setActiveCourseId(cid);
    const cWorlds = getCourseWorlds(cid);
    const cLevels = getCourseCampaignLevels(cid);
    const cSteps = getCourseCurriculumSteps(cid);
    const cVocab = getCourseVocabCatalog(cid);
    assert(cWorlds.length === 12, `[${cid}] Expected 12 worlds, found ${cWorlds.length}`);
    assert(cLevels.length === 384, `[${cid}] Expected 384 shifts, found ${cLevels.length}`);
    assert(cSteps.length === 48, `[${cid}] Expected 48 steps, found ${cSteps.length}`);
    assert(cVocab.length >= 2000, `[${cid}] Expected >= 2000 vocab items, found ${cVocab.length}`);
    for (let stepId = 1; stepId <= 48; stepId++) {
      const q = generateQuestionForStep(stepId, 'MIXED', 120);
      assert(
        q.correctAnswer.trim().length > 0 && q.spanishPrompt.trim().length > 0,
        `[${cid}] Step ${stepId} produced empty prompt or answer`
      );
    }
  }
  setActiveCourseId('es');

  console.log(
    `Verification passed: ES (${WORLDS.length}W/${CAMPAIGN_LEVELS.length}S/${CURRICULUM_STEPS.length} steps/${ALMANAC_CATALOG.length} words) + DE & JA (12W/384S/48 steps each). Worst zero-upgrade peak queue: ${worstPeakQueue}/6 (${worstShiftLabel}).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
