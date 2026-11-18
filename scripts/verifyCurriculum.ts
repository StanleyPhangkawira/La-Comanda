import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_PHRASES,
  ALL_VERBS,
  ALMANAC_CATALOG,
  areVocabItemsEquivalent,
  VOCAB_BY_ID,
} from '../src/data/vocabCatalog';
import { getAlmanacWordDetails } from '../src/data/almanacDetails';
import { getGrammarShiftFeaturedVerbs } from '../src/engine/verbShiftCards';
import {
  CAMPAIGN_LEVELS,
  CURRICULUM_STEPS,
  getDifficultyProfile,
  WORLDS,
} from '../src/data/curriculum';
import { CURRICULUM_TOPICS } from '../src/data/topics';
import { buildModularMessageCloze } from '../src/engine/messageScenarios';
import {
  generateQuestionForLevel,
  generateQuestionForStep,
  generateQuestionForTopic,
  validateSpanishAnswer,
} from '../src/engine/questionGenerator';
import {
  buildShiftWeightDeck,
  createShiftSessionTracker,
} from '../src/engine/shiftSession';
import { numberToSpanishWords, formatSpanishClockTime } from '../src/engine/numbersTimeEngine';
import {
  DEFAULT_PROGRESS_STATE,
  exportProgressJson,
  getUpgradeEffects,
  importProgressJson,
  sanitizeProgressState,
} from '../src/utils/progressStorage';
import { auditShiftPacing } from '../src/engine/spawnPacing';
import { getLayoutForShiftNumber } from '../src/engine/tableProgression';
import { StarDifficulty, TicketQuestion } from '../src/types/game';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Curriculum verification failed: ${message}`);
  }
}

function verifyUniqueIds<T extends { id: string }>(items: T[], label: string): void {
  const seen = new Set<string>();
  for (const item of items) {
    assert(Boolean(item.id), `${label} has empty id`);
    assert(!seen.has(item.id), `Duplicate id "${item.id}" in ${label}`);
    seen.add(item.id);
  }
}

function assertNoInvalidTokens(text: string, label: string): void {
  assert(
    !/\bundefined\b|\bNaN\b/.test(text),
    `${label}: invalid literal token found in "${text}"`
  );
}

function validateGeneratedTicket(q: TicketQuestion, contextLabel: string): void {
  assert(Boolean(q.id), `${contextLabel}: missing id`);
  assert(Boolean(q.spanishPrompt && q.spanishPrompt.trim()), `${contextLabel}: empty spanishPrompt`);
  assert(Boolean(q.englishPrompt && q.englishPrompt.trim()), `${contextLabel}: empty englishPrompt`);
  assert(Boolean(q.correctAnswer && q.correctAnswer.trim()), `${contextLabel}: empty correctAnswer`);

  assertNoInvalidTokens(q.spanishPrompt, `${contextLabel} spanishPrompt`);
  assertNoInvalidTokens(q.englishPrompt, `${contextLabel} englishPrompt`);
  assertNoInvalidTokens(q.correctAnswer, `${contextLabel} correctAnswer`);

  if (q.inputMode === 'FOUR_CHOICE' || q.inputMode === 'BINARY_TOGGLE') {
    const minChoices = q.inputMode === 'FOUR_CHOICE' ? 4 : 2;
    assert(
      Array.isArray(q.choices) && q.choices.length >= minChoices,
      `${contextLabel}: ${q.inputMode} expected >= ${minChoices} choices, got ${JSON.stringify(q.choices)}`
    );
    for (const c of q.choices!) {
      assertNoInvalidTokens(c, `${contextLabel} choice`);
    }
    const uniqueChoices = new Set(q.choices);
    assert(uniqueChoices.size === q.choices!.length, `${contextLabel}: duplicate choice in ${JSON.stringify(q.choices)}`);
    assert(
      q.choices!.includes(q.correctAnswer),
      `${contextLabel}: correctAnswer "${q.correctAnswer}" missing from choices ${JSON.stringify(q.choices)}`
    );
  }

  if (q.inputMode === 'SCRAMBLE') {
    assert(
      Array.isArray(q.scrambleTokens) && q.scrambleTokens.length >= 2,
      `${contextLabel}: invalid scrambleTokens`
    );
    for (const tok of q.scrambleTokens!) {
      assertNoInvalidTokens(tok, `${contextLabel} scrambleToken`);
    }
  }

  if (q.inputMode === 'MESSAGE_CLOZE') {
    assert(
      Array.isArray(q.messageBlanks) && q.messageBlanks.length >= 2,
      `${contextLabel}: MESSAGE_CLOZE must have >= 2 blanks`
    );
    assert(
      Array.isArray(q.messageSegments) && q.messageSegments.length === q.messageBlanks!.length + 1,
      `${contextLabel}: MESSAGE_CLOZE segments length mismatch`
    );
    for (const seg of q.messageSegments!) {
      assertNoInvalidTokens(seg, `${contextLabel} messageSegment`);
    }
    for (const blank of q.messageBlanks!) {
      assert(blank.choices.includes(blank.correctAnswer), `${contextLabel}: blank answer missing from choices`);
      assert(new Set(blank.choices).size === blank.choices.length, `${contextLabel}: duplicate blank choices`);
      for (const bc of blank.choices) {
        assertNoInvalidTokens(bc, `${contextLabel} blank choice`);
      }
    }
  }
}

function main(): void {
  // 1. Structural & ID checks
  assert(WORLDS.length === 12, `Expected 12 worlds, found ${WORLDS.length}`);
  assert(CAMPAIGN_LEVELS.length === 120, `Expected 120 campaign levels, found ${CAMPAIGN_LEVELS.length}`);
  assert(CURRICULUM_STEPS.length === 52, `Expected 52 curriculum steps, found ${CURRICULUM_STEPS.length}`);
  assert(CURRICULUM_TOPICS.length === 55, `Expected 55 topics, found ${CURRICULUM_TOPICS.length}`);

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
  for (let i = 1; i <= 52; i++) {
    assert(stepNums.has(i), `Missing curriculum step ${i}`);
  }

  const levelNums = new Set<number>();
  for (const lvl of CAMPAIGN_LEVELS) {
    assert(!levelNums.has(lvl.levelNumber), `Duplicate levelNumber ${lvl.levelNumber}`);
    levelNums.add(lvl.levelNumber);
  }
  for (let i = 1; i <= 120; i++) {
    assert(levelNums.has(i), `Missing campaign shift ${i}`);
  }

  // 1b. Almanac unlockShift bounds (1..110) & world consistency
  for (const item of ALMANAC_CATALOG) {
    assert(
      item.unlockShift >= 1 && item.unlockShift <= 110,
      `Almanac item "${item.id}" (${item.headword}) has out-of-range unlockShift ${item.unlockShift}`
    );
  }

  // 1c. Step introduction order & Step 32 Lv.107 reachability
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
  for (let stepNum = 1; stepNum <= 52; stepNum++) {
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
  const lv107 = CAMPAIGN_LEVELS.find((l) => l.levelNumber === 107);
  assert(
    Boolean(lv107 && lv107.legacySteps.includes(32)),
    'Shift 107 must include Step 32 in legacySteps so Step 32 is actively sampled on Lv.107'
  );

  // 2. Topic vocab references
  for (const topic of CURRICULUM_TOPICS) {
    assert(topic.vocabIds.length > 0, `Topic ${topic.topicNumber} has empty vocabIds`);
    for (const vid of topic.vocabIds) {
      assert(Boolean(VOCAB_BY_ID[vid]), `Topic ${topic.topicNumber} references unknown vocabId "${vid}"`);
    }
    const q = generateQuestionForTopic(topic, 'MIXED');
    validateGeneratedTicket(q, `Topic ${topic.topicNumber}`);
  }

  // 3. Generate & validate all 52 Grammar Steps at their exact intro level and at full A2 unlock
  for (let stepId = 1; stepId <= 52; stepId++) {
    const introLvl = stepIntroLevel.get(stepId)!;
    for (let iter = 0; iter < 10; iter++) {
      const qIntro = generateQuestionForStep(stepId, 'MIXED', introLvl, introLvl);
      validateGeneratedTicket(qIntro, `Step ${stepId} @Intro Lv.${introLvl} (iter ${iter})`);
      const qFull = generateQuestionForStep(stepId, 'MIXED', 110, CAMPAIGN_LEVELS.length);
      validateGeneratedTicket(qFull, `Step ${stepId} @Full (iter ${iter})`);
    }
  }

  // 4. Exhaustive 120 Campaign Shifts x 3 Star Difficulties x 20 Tickets
  const difficulties: StarDifficulty[] = [1, 2, 3];
  for (const level of CAMPAIGN_LEVELS) {
    const step = level.primaryStep || level.legacySteps[0] || 1;
    for (const diff of difficulties) {
      const profile = getDifficultyProfile(level, diff);
      const deck = buildShiftWeightDeck(level, profile.targetWeight);
      const tracker = createShiftSessionTracker(level, profile.targetOrders, null, profile.targetWeight);
      for (let t = 0; t < 20; t++) {
        const weight = deck[t % deck.length];
        const q = generateQuestionForLevel(level, step, 'MIXED', [], tracker, undefined, weight);
        validateGeneratedTicket(q, `Shift ${level.levelNumber} (${diff}★, ticket ${t + 1}, w=${weight})`);
      }
    }
  }

  // 5. Connected Mini-Notes across Worlds 2..12
  for (let w = 2; w <= WORLDS.length; w++) {
    for (let iter = 0; iter < 5; iter++) {
      const built = buildModularMessageCloze(w * 10 - 2, w);
      validateGeneratedTicket(
        { ...built.question, featuredWordIds: [] },
        `Message World ${w} (iter ${iter})`
      );
    }
  }

  // 6. Numbers, Time & Validation checks
  assert(numberToSpanishWords(42) === 'cuarenta y dos', '42 conversion mismatch');
  assert(numberToSpanishWords(1000) === 'mil', '1000 must be mil');
  assert(numberToSpanishWords(2450) === 'dos mil cuatrocientos cincuenta', '2450 conversion mismatch');
  assert(formatSpanishClockTime(1, 0).esFull === 'Es la una en punto', '1:00 mismatch');
  assert(formatSpanishClockTime(3, 45).esFull === 'Son las cuatro menos cuarto', '3:45 mismatch');

  const digitTicket: TicketQuestion = {
    id: 'test_num',
    stepId: 41,
    stepTitle: 'Numbers',
    inputMode: 'CLOZE',
    tableLabel: 'MESA 01',
    dishName: 'Paella',
    englishPrompt: '42',
    spanishPrompt: 'Necesitamos ___ mesas.',
    correctAnswer: 'cuarenta y dos',
    acceptedAlternatives: ['42'],
    explanation: 'test',
  };
  assert(validateSpanishAnswer('42', digitTicket).isCorrect, 'Digit 42 should match cuarenta y dos');
  assert(validateSpanishAnswer('cuarenta y dos', digitTicket).isCorrect, 'Word should match');

  const synTicket: TicketQuestion = {
    id: 'test_syn',
    stepId: 3,
    stepTitle: 'Test',
    inputMode: 'CLOZE',
    tableLabel: 'MESA 01',
    dishName: 'Paella',
    englishPrompt: 'I buy the car.',
    spanishPrompt: 'Compro el ___.',
    correctAnswer: 'coche',
    explanation: 'test',
  };
  assert(validateSpanishAnswer('carro', synTicket).isCorrect, 'Regional synonym carro should match coche');

  const contrastTicket: TicketQuestion = {
    id: 'test_saber',
    stepId: 37,
    stepTitle: 'Saber vs Conocer',
    inputMode: 'CLOZE',
    tableLabel: 'MESA 01',
    dishName: 'Paella',
    englishPrompt: 'Do you want to know?',
    spanishPrompt: '___',
    correctAnswer: 'saber',
    explanation: 'test',
  };
  assert(!validateSpanishAnswer('conocer', contrastTicket).isCorrect, 'Step 37 must not conflate saber and conocer');

  const strictAccentTicket: TicketQuestion = {
    id: 'test_acc',
    stepId: 43,
    stepTitle: 'Interrogatives',
    inputMode: 'CLOZE',
    tableLabel: 'MESA 01',
    dishName: 'Paella',
    englishPrompt: 'Where?',
    spanishPrompt: '¿___ está?',
    correctAnswer: 'Dónde',
    strictGrammaticalAccent: true,
    explanation: 'test',
  };
  const accRes = validateSpanishAnswer('Donde', strictAccentTicket);
  assert(!accRes.isCorrect && Boolean(accRes.strictAccentError), 'Missing strict accent must fail with strictAccentError');

  // 7. Save Export / Import round-trip check
  const store: Record<string, string> = {};
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
    },
  };
  const sampleSave = {
    ...DEFAULT_PROGRESS_STATE,
    starsByShift: { 1: 3 as const, 95: 2 as const, 120: 1 as const },
    discoveredWordIds: ['n1', 'n2'],
    lastShiftNumber: 96,
    tips: 450,
  };
  const json = exportProgressJson(sampleSave);
  const imported = importProgressJson(json);
  assert(imported.ok && imported.state.starsByShift[120] === 1 && imported.state.lastShiftNumber === 96, 'Save export/import round-trip failed');

  // 8. 5-level upgrade progression (Lv.1 nerfed -> Lv.3 old default -> Lv.5 max) & v2->v3 migration
  const lv1Fx = getUpgradeEffects({ espresso_pass: 1, velvet_cushions: 1, drink_cooler: 1, bus_cart: 1, tip_jar: 1 });
  const lv3Fx = getUpgradeEffects({ espresso_pass: 3, velvet_cushions: 3, drink_cooler: 3, bus_cart: 3, tip_jar: 3 });
  const lv5Fx = getUpgradeEffects({ espresso_pass: 5, velvet_cushions: 5, drink_cooler: 5, bus_cart: 5, tip_jar: 5 });
  assert(lv1Fx.cookDurationSec > lv3Fx.cookDurationSec && lv3Fx.cookDurationSec === 3.6 && lv5Fx.cookDurationSec === 1.4, 'Upgrade cookDurationSec curve mismatch');
  assert(lv1Fx.extraHeartIntervalSec < 0 && lv3Fx.extraHeartIntervalSec === 0 && lv5Fx.extraHeartIntervalSec === 7.5, 'Upgrade extraHeartIntervalSec curve mismatch');
  assert(!lv3Fx.coolerUnlockedFromStart && lv5Fx.coolerUnlockedFromStart, 'Drink cooler early unlock curve mismatch');
  const migratedV2 = sanitizeProgressState({
    version: 2,
    tips: 600,
    upgrades: { espresso_pass: 0, velvet_cushions: 1, drink_cooler: 2, bus_cart: 3, tip_jar: 0 },
  });
  assert(
    migratedV2.version === 3 &&
      migratedV2.tips === 100 &&
      migratedV2.upgrades.espresso_pass === 1 &&
      migratedV2.upgrades.velvet_cushions === 3 &&
      migratedV2.upgrades.drink_cooler === 4 &&
      migratedV2.upgrades.bus_cart === 5,
    'v2 -> v3 save migration mismatch'
  );

  // 9. Zero-upgrade spawn pacing & queue-capacity audit across all 120 shifts x 3 difficulties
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

  // 10. Regression checks for vocabulary, Almanac details, commands & mass-noun filtering
  const pedirVerb = ALL_VERBS.find((v) => v.id === 'vx_pedir');
  assert(pedirVerb?.participle === 'pedido', `Expected vx_pedir participle "pedido", got "${pedirVerb?.participle}"`);
  assert(VOCAB_BY_ID['p_saber']?.wordType === 'verb' && VOCAB_BY_ID['p_conocer']?.wordType === 'verb', 'saber and conocer must be full verb entries');
  assert(!areVocabItemsEquivalent(VOCAB_BY_ID['p_saber'], VOCAB_BY_ID['p_conocer']), 'saber and conocer must not be treated as equivalent');
  assert(!areVocabItemsEquivalent(VOCAB_BY_ID['v7'], VOCAB_BY_ID['vx_traer']), 'llevar and traer must not be treated as equivalent');

  for (const step of CURRICULUM_STEPS) {
    const featured = getGrammarShiftFeaturedVerbs(step);
    for (const fv of featured) {
      assert(Boolean(VOCAB_BY_ID[fv.id]), `Step ${step.stepNumber} featured unknown verb ${fv.id}`);
    }
  }

  for (const item of ALMANAC_CATALOG) {
    const details = getAlmanacWordDetails(item);
    assert(details.forms.length > 0, `Almanac item ${item.id} has empty forms`);
    assert(Boolean(details.usageTip.trim()), `Almanac item ${item.id} has empty usageTip`);
    for (const f of details.forms) {
      assertNoInvalidTokens(f.value, `Almanac form ${item.id}`);
    }
    for (const s of details.sentences) {
      assertNoInvalidTokens(s.es, `Almanac sentence ${item.id}`);
    }
    if (details.verbTable) {
      assert(details.verbTable.rows.length > 0, `Verb ${item.id} has empty verbTable`);
      for (const r of details.verbTable.rows) {
        assert(Boolean(r.imperfect), `Verb ${item.id} missing imperfect in verbTable`);
        assert(Boolean(r.conditional), `Verb ${item.id} missing conditional in verbTable`);
      }
    }
  }

  const massFiebre = getAlmanacWordDetails(VOCAB_BY_ID['nx_fiebre']);
  const massHambre = getAlmanacWordDetails(VOCAB_BY_ID['nx_hambre']);
  assert(!massFiebre.forms.some((f) => /\buna fiebre\b/i.test(f.value)), 'nx_fiebre must not display "una fiebre"');
  assert(!massHambre.forms.some((f) => /\bun hambre\b/i.test(f.value)), 'nx_hambre must not display "un hambre"');

  console.log(
    `Verification passed: ${WORLDS.length} Worlds, ${CAMPAIGN_LEVELS.length} Shifts, ${CURRICULUM_STEPS.length} Steps, ${CURRICULUM_TOPICS.length} Topics, ${ALMANAC_CATALOG.length} Almanac items. Worst zero-upgrade peak queue: ${worstPeakQueue}/6 (${worstShiftLabel}).`
  );
}

main();
