import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_PHRASES,
  ALL_VERBS,
  ALMANAC_CATALOG,
  VOCAB_BY_ID,
} from '../src/data/vocabCatalog';
import { CAMPAIGN_LEVELS, CURRICULUM_STEPS, WORLDS } from '../src/data/curriculum';
import { CURRICULUM_TOPICS } from '../src/data/topics';
import { buildModularMessageCloze } from '../src/engine/messageScenarios';
import {
  generateQuestionForLevel,
  generateQuestionForStep,
  generateQuestionForTopic,
  validateSpanishAnswer,
} from '../src/engine/questionGenerator';
import { numberToSpanishWords, formatSpanishClockTime } from '../src/engine/numbersTimeEngine';
import {
  DEFAULT_PROGRESS_STATE,
  exportProgressJson,
  importProgressJson,
} from '../src/utils/progressStorage';
import { TicketQuestion } from '../src/types/game';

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

function validateGeneratedTicket(q: TicketQuestion, contextLabel: string): void {
  assert(Boolean(q.id), `${contextLabel}: missing id`);
  assert(Boolean(q.spanishPrompt && q.spanishPrompt.trim()), `${contextLabel}: empty spanishPrompt`);
  assert(Boolean(q.englishPrompt && q.englishPrompt.trim()), `${contextLabel}: empty englishPrompt`);
  assert(Boolean(q.correctAnswer && q.correctAnswer.trim()), `${contextLabel}: empty correctAnswer`);

  if (q.inputMode === 'FOUR_CHOICE' || q.inputMode === 'BINARY_TOGGLE') {
    assert(Array.isArray(q.choices) && q.choices.length >= 2, `${contextLabel}: missing choices`);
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
    for (const blank of q.messageBlanks!) {
      assert(blank.choices.includes(blank.correctAnswer), `${contextLabel}: blank answer missing from choices`);
      assert(new Set(blank.choices).size === blank.choices.length, `${contextLabel}: duplicate blank choices`);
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

  // 2. Topic vocab references
  for (const topic of CURRICULUM_TOPICS) {
    assert(topic.vocabIds.length > 0, `Topic ${topic.topicNumber} has empty vocabIds`);
    for (const vid of topic.vocabIds) {
      assert(Boolean(VOCAB_BY_ID[vid]), `Topic ${topic.topicNumber} references unknown vocabId "${vid}"`);
    }
    const q = generateQuestionForTopic(topic, 'MIXED');
    validateGeneratedTicket(q, `Topic ${topic.topicNumber}`);
  }

  // 3. Generate & validate all 52 Grammar Steps across modes
  for (let stepId = 1; stepId <= 52; stepId++) {
    for (let iter = 0; iter < 8; iter++) {
      const q = generateQuestionForStep(stepId, 'MIXED', 110, CAMPAIGN_LEVELS.length);
      validateGeneratedTicket(q, `Step ${stepId} (iter ${iter})`);
    }
  }

  // 4. Sample all 120 Campaign Shifts
  for (const level of CAMPAIGN_LEVELS) {
    const step = level.primaryStep || level.legacySteps[0] || 1;
    const q = generateQuestionForLevel(level, step, 'MIXED', [], undefined, undefined, 3);
    validateGeneratedTicket(q, `Shift ${level.levelNumber}`);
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

  console.log(
    `Verification passed: ${WORLDS.length} Worlds, ${CAMPAIGN_LEVELS.length} Shifts, ${CURRICULUM_STEPS.length} Steps, ${CURRICULUM_TOPICS.length} Topics, ${ALMANAC_CATALOG.length} Almanac items.`
  );
}

main();
