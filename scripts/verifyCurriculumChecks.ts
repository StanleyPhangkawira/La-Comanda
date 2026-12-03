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
import { CURRICULUM_STEPS } from '../src/data/curriculum';
import { getGrammarShiftFeaturedVerbs } from '../src/engine/verbShiftCards';
import { validateSpanishAnswer } from '../src/engine/questionGenerator';
import {
  buildAbstractNounFrames,
  buildNounFrames,
} from '../src/engine/vocab/vocabFrameBuilders';
import { numberToSpanishWords, formatSpanishClockTime } from '../src/engine/numbersTimeEngine';
import {
  CURRENT_PROGRESS_VERSION,
  DEFAULT_PROGRESS_STATE,
  exportProgressJson,
  getUpgradeEffects,
  importProgressJson,
  sanitizeProgressState,
} from '../src/utils/progressStorage';
import { TicketQuestion } from '../src/types/game';

export function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Curriculum verification failed: ${message}`);
  }
}

export function verifyUniqueIds<T extends { id: string }>(items: T[], label: string): void {
  const seen = new Set<string>();
  for (const item of items) {
    assert(Boolean(item.id), `${label} has empty id`);
    assert(!seen.has(item.id), `Duplicate id "${item.id}" in ${label}`);
    seen.add(item.id);
  }
}

export function assertNoInvalidTokens(text: string, label: string): void {
  assert(
    !/\bundefined\b|\bNaN\b/.test(text),
    `${label}: invalid literal token found in "${text}"`
  );
}

export function validateGeneratedTicket(q: TicketQuestion, contextLabel: string): void {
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
    assert(
      uniqueChoices.size === q.choices!.length,
      `${contextLabel}: duplicate choice in ${JSON.stringify(q.choices)}`
    );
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

export function verifyAbstractNounSemanticTags(): number {
  let abstractCount = 0;
  for (const noun of ALL_NOUNS) {
    const tags = noun.semanticTags ?? [];
    if (!tags.includes('abstract')) continue;
    abstractCount += 1;

    assert(
      noun.category !== 'food' && noun.category !== 'drink',
      `Abstract noun "${noun.id}" (${noun.singular}) must not have category "${noun.category}"`
    );
    assert(
      !tags.includes('edible') && !tags.includes('drinkable'),
      `Abstract noun "${noun.id}" (${noun.singular}) must not be tagged edible/drinkable`
    );

    const frames = buildNounFrames(noun, noun.unlockShift ?? 1, ALL_NOUNS);
    assert(frames.length > 0, `Abstract noun "${noun.id}" generated 0 frames`);
    for (const f of frames) {
      assertNoInvalidTokens(f.spanishPrompt, `Abstract frame ${f.frameId} es`);
      assertNoInvalidTokens(f.englishPrompt, `Abstract frame ${f.frameId} en`);
      if (!f.frameId.startsWith('sp_')) {
        assert(
          !/\b(comer|beber|tomar)\b|Dónde está|Tienes un/i.test(f.spanishPrompt),
          `Abstract noun "${noun.id}" (${noun.singular}) leaked food/drink/location prompt: "${f.spanishPrompt}"`
        );
        assert(
          !/\b(eat|drink)\b|Where is/i.test(f.englishPrompt),
          `Abstract noun "${noun.id}" (${noun.singular}) leaked English food/drink/location prompt: "${f.englishPrompt}"`
        );
      }
    }

    const abstractFrames = buildAbstractNounFrames(noun, noun.unlockShift ?? 1, ['tema', 'idea', 'caso']);
    assert(abstractFrames.length >= 4, `buildAbstractNounFrames("${noun.id}") returned too few frames`);
    for (const af of abstractFrames) {
      assertNoInvalidTokens(af.spanishPrompt, `Abstract direct ${af.frameId} es`);
      assertNoInvalidTokens(af.englishPrompt, `Abstract direct ${af.frameId} en`);
      assert(
        !/\b(comer|beber|tomar)\b|Dónde está|Tienes un/i.test(af.spanishPrompt),
        `buildAbstractNounFrames("${noun.id}") leaked food/drink/location prompt: "${af.spanishPrompt}"`
      );
      assert(
        !/\b(eat|drink)\b|Where is/i.test(af.englishPrompt),
        `buildAbstractNounFrames("${noun.id}") leaked English food/drink/location prompt: "${af.englishPrompt}"`
      );
    }
  }
  assert(abstractCount > 0, 'Expected at least 1 abstract noun in ALL_NOUNS');
  return abstractCount;
}

export function verifyNumbersTimeAndValidation(): void {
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
}

export function verifySaveMigrationAndUpgrades(): void {
  const store: Record<string, string> = {};
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
    },
  };

  assert(CURRENT_PROGRESS_VERSION === 4, `Expected CURRENT_PROGRESS_VERSION === 4, got ${CURRENT_PROGRESS_VERSION}`);

  const sampleSave = {
    ...DEFAULT_PROGRESS_STATE,
    starsByShift: { 1: 3 as const, 192: 2 as const, 384: 1 as const },
    discoveredWordIds: ['n1', 'n2'],
    lastShiftNumber: 384,
    tips: 450,
    wordSrsById: {
      n1: {
        wordId: 'n1',
        seenCount: 3,
        correctStreak: 2,
        mistakeCount: 0,
        lastSeenShift: 24,
        nextDueShift: 29,
      },
    },
  };
  const json = exportProgressJson(sampleSave);
  const imported = importProgressJson(json);
  assert(
    imported.ok &&
      imported.state.version === 4 &&
      imported.state.starsByShift[384] === 1 &&
      imported.state.lastShiftNumber === 384 &&
      imported.state.wordSrsById?.n1?.nextDueShift === 29,
    'Save export/import v4 round-trip failed'
  );

  const lv1Fx = getUpgradeEffects({ espresso_pass: 1, velvet_cushions: 1, drink_cooler: 1, bus_cart: 1, tip_jar: 1 });
  const lv3Fx = getUpgradeEffects({ espresso_pass: 3, velvet_cushions: 3, drink_cooler: 3, bus_cart: 3, tip_jar: 3 });
  const lv5Fx = getUpgradeEffects({ espresso_pass: 5, velvet_cushions: 5, drink_cooler: 5, bus_cart: 5, tip_jar: 5 });
  assert(lv1Fx.cookDurationSec > lv3Fx.cookDurationSec && lv3Fx.cookDurationSec === 3.6 && lv5Fx.cookDurationSec === 1.4, 'Upgrade cookDurationSec curve mismatch');
  assert(lv1Fx.extraHeartIntervalSec < 0 && lv3Fx.extraHeartIntervalSec === 0 && lv5Fx.extraHeartIntervalSec === 7.5, 'Upgrade extraHeartIntervalSec curve mismatch');
  assert(!lv3Fx.coolerUnlockedFromStart && lv5Fx.coolerUnlockedFromStart, 'Drink cooler early unlock curve mismatch');

  const migratedV2 = sanitizeProgressState({
    version: 2,
    tips: 600,
    starsByShift: { 1: 3, 120: 2 },
    bestScoresByShift: { 120: 600 },
    lastShiftNumber: 120,
    upgrades: { espresso_pass: 0, velvet_cushions: 1, drink_cooler: 2, bus_cart: 3, tip_jar: 0 },
  });
  assert(
    migratedV2.version === 4 &&
      migratedV2.tips === 100 &&
      migratedV2.starsByShift[1] === 3 &&
      migratedV2.starsByShift[384] === 2 &&
      migratedV2.bestScoresByShift[384] === 100 &&
      migratedV2.lastShiftNumber === 384 &&
      migratedV2.upgrades.espresso_pass === 1 &&
      migratedV2.upgrades.velvet_cushions === 3 &&
      migratedV2.upgrades.drink_cooler === 4 &&
      migratedV2.upgrades.bus_cart === 5,
    'v2 -> v4 save migration mismatch'
  );

  const migratedV3 = sanitizeProgressState({
    version: 3,
    tips: 480,
    starsByShift: { 1: 3, 120: 3 },
    bestScoresByShift: { 1: 240, 120: 960 },
    lastShiftNumber: 120,
    upgrades: { espresso_pass: 4, velvet_cushions: 3, drink_cooler: 5, bus_cart: 2, tip_jar: 4 },
  });
  assert(
    migratedV3.version === 4 &&
      migratedV3.tips === 480 &&
      migratedV3.starsByShift[384] === 3 &&
      migratedV3.bestScoresByShift[384] === 960 &&
      migratedV3.lastShiftNumber === 384 &&
      migratedV3.upgrades.espresso_pass === 4,
    'v3 -> v4 save migration mismatch (must not double-divide v3 tips/scores)'
  );
}

export function verifyVocabAndAlmanacRegressions(): void {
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

  void ALL_ADJECTIVES;
  void ALL_PHRASES;
}
