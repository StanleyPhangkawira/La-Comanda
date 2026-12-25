import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_VERBS,
  ALMANAC_CATALOG,
  areVocabItemsEquivalent,
  getTolerantSpanishAnswersForItem,
  getUnlockedAdjectivesUpToShift,
  getUnlockedNounsUpToShift,
  getUnlockedVerbsUpToShift,
  getVocabItemsForShift,
} from '../../data/vocabCatalog';
import { DINER_DISH_LABELS } from '../../data/lexicon';
import {
  InputMode,
  PracticeFilterMode,
  TicketQuestion,
  VocabItem,
  WordSrsRecord,
} from '../../types/game';
import {
  chooseWeightedInputMode,
  ShiftSessionTracker,
  TableGenerationContext,
} from '../shiftSession';
import { pickRandom, shuffleArray } from '../spanishHelpers';
import { selectSpiralItem } from '../spiralSelector';
import { applyPracticeFilterTransform } from '../practiceModeTransforms';
import { isStrictGrammaticalAccentWord } from '../answerValidation';
import { ContextualFrame } from './specialNounFrames';
import {
  buildAdjectiveFrames,
  buildNounFrames,
  buildPhraseFrames,
  buildSpecialVerbFrames,
  buildVerbFrames,
} from './vocabFrameBuilders';
import type { ContextualVocabBuildResult } from './topicAndAlmanacDrills';

function makeTableLabel(): string {
  const zones = ['MESA', 'MESA', 'BARRA', 'TERRAZA'];
  return `${pickRandom(zones)} ${String(Math.floor(Math.random() * 14) + 1).padStart(2, '0')}`;
}

function getSafeUnlockedVerbs(shiftNumber: number) {
  const unlocked = getUnlockedVerbsUpToShift(shiftNumber);
  if (unlocked.length >= 6) return unlocked;
  const seen = new Set(unlocked.map((v) => v.id));
  const merged = [...unlocked];
  const sortedByShift = ALL_VERBS.slice().sort(
    (a, b) => (a.unlockShift ?? 1) - (b.unlockShift ?? 1)
  );
  for (const fallback of sortedByShift) {
    if (merged.length >= 6) break;
    if (!seen.has(fallback.id)) {
      seen.add(fallback.id);
      merged.push(fallback);
    }
  }
  return merged;
}

/**
 * Builds a Weight-3 contextual vocab carrier ticket anchored on a specific `target` VocabItem.
 * Shared by regular Vocab shifts and SRS Review shifts so frame behavior stays 100% unified.
 */
export function buildContextualVocabForTarget(
  target: VocabItem,
  vocabShift: number,
  safePool: VocabItem[],
  filterMode: PracticeFilterMode = 'MIXED',
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  stepTitleOverride?: string
): ContextualVocabBuildResult {
  const activeNouns = getUnlockedNounsUpToShift(Math.max(vocabShift, 2));
  const activeAdjs = getUnlockedAdjectivesUpToShift(Math.max(vocabShift, 6));
  const activeVerbs = getSafeUnlockedVerbs(vocabShift);

  let candidateFrames: ContextualFrame[] = [];
  const nounMatch = ALL_NOUNS.find((n) => n.id === target.id);
  const adjMatch = ALL_ADJECTIVES.find((a) => a.id === target.id);
  const verbMatch = ALL_VERBS.find((v) => v.id === target.id);

  if (nounMatch) {
    candidateFrames = buildNounFrames(nounMatch, vocabShift, activeNouns);
  } else if (adjMatch) {
    candidateFrames = buildAdjectiveFrames(adjMatch, vocabShift, activeNouns, activeAdjs);
  } else if (verbMatch) {
    candidateFrames = buildVerbFrames(verbMatch, vocabShift, activeVerbs);
  } else if (target.wordType === 'verb') {
    candidateFrames = buildSpecialVerbFrames(target, vocabShift);
  } else {
    candidateFrames = buildPhraseFrames(target, vocabShift, safePool);
  }

  let eligible = candidateFrames;
  if (filterMode === 'CHOICE_ONLY') {
    const onlyChoice = candidateFrames.filter((f) => f.mode === 'FOUR_CHOICE');
    if (onlyChoice.length > 0) eligible = onlyChoice;
  } else if (filterMode === 'WORD_BANK') {
    const onlyScramble = candidateFrames.filter((f) => f.mode === 'SCRAMBLE');
    if (onlyScramble.length > 0) eligible = onlyScramble;
  } else if (filterMode === 'FILL_BLANKS' || filterMode === 'WRITING_CLOZE') {
    const onlyCloze = candidateFrames.filter((f) => f.mode === 'CLOZE');
    if (onlyCloze.length > 0) eligible = onlyCloze;
  }

  const unusedFrames = tracker
    ? eligible.filter((f) => !tracker.usedFrameIds.has(f.frameId))
    : eligible;
  const framePool = unusedFrames.length > 0 ? unusedFrames : eligible;
  const availableModes = Array.from(new Set(framePool.map((f) => f.mode))) as InputMode[];
  const preferredMode = chooseWeightedInputMode(availableModes, filterMode, tracker, tableCtx);
  const modeMatches = framePool.filter((f) => f.mode === preferredMode);
  const chosenFrame = pickRandom(modeMatches.length > 0 ? modeMatches : framePool);

  const rawQuestion: TicketQuestion = {
    id: `qv_${vocabShift}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    stepId: 0,
    stepTitle: stepTitleOverride || `Word Context · Shift ${vocabShift}`,
    inputMode: chosenFrame.mode,
    tableLabel: makeTableLabel(),
    dishName: pickRandom(DINER_DISH_LABELS),
    englishPrompt: chosenFrame.englishPrompt,
    spanishPrompt: chosenFrame.spanishPrompt,
    choices: chosenFrame.choices,
    scrambleTokens: chosenFrame.scrambleTokens,
    correctAnswer: chosenFrame.correctAnswer,
    acceptedAlternatives: chosenFrame.acceptedAlternatives,
    strictGrammaticalAccent: chosenFrame.strictAccent,
    hideHintsOnChoices: chosenFrame.mode === 'FOUR_CHOICE',
    explanation: chosenFrame.explanation,
    featuredWordIds: [target.id],
    conceptKey: `vocab|${target.id}|${chosenFrame.mode}`,
  };

  return {
    frameId: chosenFrame.frameId,
    targetWordId: target.id,
    question: applyPracticeFilterTransform(rawQuestion, filterMode),
  };
}

/**
 * Builds a Weight-1 quick-word translation ticket anchored on a specific `target` VocabItem.
 * Shared by regular Weight-1 tickets and SRS Review Weight-1 tickets.
 */
export function buildWordTranslationForTarget(
  target: VocabItem,
  safePool: VocabItem[],
  safeShift: number,
  filterMode: PracticeFilterMode = 'MIXED',
  titlePrefix: string = 'Quick Word'
): ContextualVocabBuildResult {
  const sameType = safePool.filter(
    (w) => w.id !== target.id && w.wordType === target.wordType && !areVocabItemsEquivalent(w, target)
  );
  const anyNonEquivalent = safePool.filter(
    (w) => w.id !== target.id && !areVocabItemsEquivalent(w, target)
  );
  const catalogFallback = ALMANAC_CATALOG.filter(
    (w) => w.id !== target.id && !areVocabItemsEquivalent(w, target)
  );
  const distractorSource =
    sameType.length >= 3
      ? sameType
      : anyNonEquivalent.length >= 3
      ? anyNonEquivalent
      : catalogFallback;

  const cleanSingleSpanish = target.headword
    .replace(/^(el|la|los|las|un|una)\s+/i, '')
    .trim();
  const isSingleWord = !cleanSingleSpanish.includes(' ') && !cleanSingleSpanish.includes('/');

  const roll = Math.random();
  let mode: 'FOUR_CHOICE' | 'CLOZE' = 'FOUR_CHOICE';
  if ((filterMode === 'WRITING_CLOZE' || filterMode === 'FILL_BLANKS') && isSingleWord) {
    mode = 'CLOZE';
  } else if (
    filterMode !== 'CHOICE_ONLY' &&
    filterMode !== 'WORD_BANK' &&
    isSingleWord &&
    roll < 0.28
  ) {
    mode = 'CLOZE';
  }

  const tableLabel = makeTableLabel();
  const dishName = pickRandom(DINER_DISH_LABELS);
  const posTag =
    target.wordType === 'verb'
      ? 'Verb'
      : target.wordType === 'noun'
      ? 'Noun'
      : target.wordType === 'adjective'
      ? 'Adjective'
      : 'Expression';

  if (mode === 'CLOZE') {
    const alts = getTolerantSpanishAnswersForItem(target);
    return {
      frameId: `wt_cloze_${target.id}`,
      targetWordId: target.id,
      question: {
        id: `qwt_${safeShift}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        stepId: 0,
        stepTitle: `${titlePrefix} · ${posTag}`,
        inputMode: 'CLOZE',
        isWordTranslation: true,
        tableLabel,
        dishName,
        englishPrompt: `Type the Spanish ${posTag.toLowerCase()} for "${target.english}":`,
        spanishPrompt: '___',
        correctAnswer: cleanSingleSpanish,
        acceptedAlternatives: Array.from(new Set(alts)),
        strictGrammaticalAccent: isStrictGrammaticalAccentWord(cleanSingleSpanish),
        hideHintsOnChoices: true,
        explanation: `"${target.headword}" means "${target.english}". Example: ${target.exampleEs}`,
        featuredWordIds: [target.id],
      },
    };
  }

  const askEngToSpan = Math.random() < 0.5;
  if (askEngToSpan) {
    const pickedDistractors: string[] = [];
    const usedLower = new Set<string>([target.headword.toLowerCase()]);
    for (const d of shuffleArray(distractorSource)) {
      if (pickedDistractors.length >= 3) break;
      const lower = d.headword.toLowerCase();
      if (!usedLower.has(lower)) {
        usedLower.add(lower);
        pickedDistractors.push(d.headword);
      }
    }
    return {
      frameId: `wt_e2s_${target.id}`,
      targetWordId: target.id,
      question: {
        id: `qwt_${safeShift}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        stepId: 0,
        stepTitle: `${titlePrefix} · ${posTag}`,
        inputMode: 'FOUR_CHOICE',
        answerLanguage: 'es',
        isWordTranslation: true,
        tableLabel,
        dishName,
        englishPrompt: `Choose the Spanish ${posTag.toLowerCase()}:`,
        spanishPrompt: `"${target.english}"`,
        choices: shuffleArray([target.headword, ...pickedDistractors]),
        correctAnswer: target.headword,
        hideHintsOnChoices: true,
        explanation: `"${target.english}" in Spanish is "${target.headword}".`,
        featuredWordIds: [target.id],
      },
    };
  }

  const pickedEngDistractors: string[] = [];
  const usedEngLower = new Set<string>([target.english.toLowerCase()]);
  for (const d of shuffleArray(distractorSource)) {
    if (pickedEngDistractors.length >= 3) break;
    const lower = d.english.toLowerCase();
    if (!usedEngLower.has(lower)) {
      usedEngLower.add(lower);
      pickedEngDistractors.push(d.english);
    }
  }

  return {
    frameId: `wt_s2e_${target.id}`,
    targetWordId: target.id,
    question: {
      id: `qwt_${safeShift}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      stepId: 0,
      stepTitle: `${titlePrefix} · ${posTag}`,
      inputMode: 'FOUR_CHOICE',
      answerLanguage: 'en',
      isWordTranslation: true,
      tableLabel,
      dishName,
      englishPrompt: `What does this Spanish ${posTag.toLowerCase()} mean?`,
      spanishPrompt: target.headword,
      choices: shuffleArray([target.english, ...pickedEngDistractors]),
      correctAnswer: target.english,
      hideHintsOnChoices: true,
      explanation: `"${target.headword}" means "${target.english}". Example: ${target.exampleEs}`,
      featuredWordIds: [target.id],
    },
  };
}

/**
 * Scales vocab-translation word count by seated party size:
 * - 1–2 guests -> 1 word
 * - 3–4 guests -> 2 words
 * - 5–6 guests -> 3 words
 */
export function getWordTranslationCountForPartySize(partySize?: number): 1 | 2 | 3 {
  if (!partySize || partySize <= 2) return 1;
  if (partySize <= 4) return 2;
  return 3;
}

/**
 * Builds 2 or 3 sequential, independent single-word vocab translation questions (1/2, 2/2, etc.)
 * so every customer archetype (Regulars, Café Writers typing, etc.) works natively on each word.
 */
export function buildSequentialWordTranslationsForTargets(
  targets: VocabItem[],
  safePool: VocabItem[],
  safeShift: number,
  filterMode: PracticeFilterMode = 'MIXED',
  titlePrefix: string = 'Quick Word'
): ContextualVocabBuildResult {
  const stepResults = targets.map((target) =>
    buildWordTranslationForTarget(target, safePool, safeShift, filterMode, titlePrefix)
  );
  const steps = stepResults.map((r) => r.question);
  const first = steps[0];

  return {
    frameId: `wt_seq_${targets.map((t) => t.id).join('_')}`,
    targetWordId: targets[0].id,
    question: {
      ...first,
      // Keep step 0's featuredWordIds scoped ONLY to targets[0] so answering word 1
      // never gives premature SRS credit to words 2 and 3 before they are answered.
      featuredWordIds: [targets[0].id],
      conceptKey: `word_seq|${targets.map((t) => t.id).join('+')}`,
      sequentialSteps: steps,
    },
  };
}

export function buildWordTranslationTicket(
  maxShift: number,
  focusShift: number | null,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  wrongQuestions: TicketQuestion[] = [],
  wordSrsById?: Record<string, WordSrsRecord>,
  partySize?: number
): ContextualVocabBuildResult {
  const safeShift = Math.max(1, maxShift);
  const focusPack = focusShift ? getVocabItemsForShift(focusShift) : [];
  const unlockedPool = ALMANAC_CATALOG.filter((item) => item.unlockShift <= safeShift);
  const safePool = unlockedPool.length >= 6 ? unlockedPool : ALMANAC_CATALOG.slice(0, 12);

  const desiredCount = getWordTranslationCountForPartySize(partySize);
  const discoveredSet = new Set(discoveredWordIds);
  const picked: VocabItem[] = [];

  const isAlreadyPicked = (cand: VocabItem) =>
    picked.some((p) => p.id === cand.id || areVocabItemsEquivalent(p, cand));

  for (let i = 0; i < desiredCount; i += 1) {
    // Strict Unseen-First priority: always drain undiscovered & unused focus words first!
    const unseenUnusedFocus = focusPack.filter(
      (w) => !discoveredSet.has(w.id) && !tracker?.usedConceptIds.has(w.id) && !isAlreadyPicked(w)
    );
    const unusedFocus = focusPack.filter(
      (w) => !tracker?.usedConceptIds.has(w.id) && !isAlreadyPicked(w)
    );
    const anyUnusedNVA = safePool.filter(
      (w) =>
        (w.wordType === 'verb' || w.wordType === 'noun' || w.wordType === 'adjective') &&
        !tracker?.usedConceptIds.has(w.id) &&
        !isAlreadyPicked(w)
    );
    const fallbackPool = safePool.filter((w) => !isAlreadyPicked(w));

    const spiralSource =
      unseenUnusedFocus.length > 0
        ? unseenUnusedFocus
        : unusedFocus.length > 0
        ? unusedFocus
        : anyUnusedNVA.length > 0
        ? anyUnusedNVA
        : fallbackPool;

    if (spiralSource.length === 0) break;

    const chosen = selectSpiralItem(spiralSource, {
      currentShift: safeShift,
      tracker,
      discoveredWordIds,
      wrongQuestions,
      wordSrsById,
    });
    picked.push(chosen);
  }

  if (picked.length >= 2) {
    return buildSequentialWordTranslationsForTargets(picked, safePool, safeShift, filterMode);
  }

  const singleTarget = picked[0] ?? safePool[0];
  return buildWordTranslationForTarget(singleTarget, safePool, safeShift, filterMode);
}
