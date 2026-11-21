import { DINER_DISH_LABELS } from '../data/lexicon';
import {
  ALMANAC_CATALOG,
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_VERBS,
  extractVocabItemsFromText,
  findVocabItemForToken,
  getEnglishMeaningVariants,
  getSpanishSynonyms,
  getUnlockedAdjectivesUpToShift,
  getUnlockedNounsUpToShift,
  getUnlockedVerbsUpToShift,
  getVocabItemsForShift,
} from '../data/vocabCatalog';
import { CAMPAIGN_LEVELS, CURRICULUM_STEPS } from '../data/curriculum';
import {
  AdjectiveEntry,
  AlmanacDrillInputMode,
  CustomerWeightTier,
  InputMode,
  LevelConfig,
  NounEntry,
  PracticeFilterMode,
  TicketQuestion,
  TopicDefinition,
  VerbEntry,
  VocabItem,
} from '../types/game';
import {
  buildAlmanacTranslationTicket,
  buildContextualVocabTicket,
  buildTopicTicket,
  buildWordTranslationTicket,
} from './contextualVocab';
import { buildArticlesNounsStep } from './grammar/articlesNounsSteps';
import { buildClausesNumbersStep } from './grammar/clausesNumbersSteps';
import { buildPronounsCommandsStep } from './grammar/pronounsCommandsSteps';
import { StepBuildContext, StepBuildOutput } from './grammar/types';
import { buildVerbsTenseStep } from './grammar/verbsTenseSteps';
import { buildModularMessageCloze } from './messageScenarios';
import { numberToSpanishWords } from './numbersTimeEngine';
import {
  buildPromptFingerprint,
  chooseWeightedInputMode,
  pickFreshId,
  recordGeneratedTicket,
  ShiftSessionTracker,
  shouldServeMessageNote,
  TableGenerationContext,
} from './shiftSession';
import { getTrapWordCountForLevel, pickRandom } from './spanishHelpers';
import { selectSpiralItem } from './spiralSelector';
import { applyPracticeFilterTransform } from './practiceModeTransforms';

export { getTrapWordCountForLevel };

// Anti-repeat ring buffer fallback when no ShiftSessionTracker is passed
const RECENT_PROMPT_KEYS: string[] = [];
const MAX_RECENT_KEYS = 24;

function pickNonRepeatingQuestion(
  keyPrefix: string,
  builder: () => StepBuildOutput,
  tracker?: ShiftSessionTracker
): TicketQuestion {
  let candidate = builder();
  const maxAttempts = tracker ? 24 : 10;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const fp = buildPromptFingerprint(candidate.question);
    const key = `${keyPrefix}|${fp}`;
    const seenGlobally = RECENT_PROMPT_KEYS.includes(key);
    const seenInShiftPrompt = tracker ? tracker.usedPromptKeys.has(fp) : false;
    const seenInShiftFrame =
      tracker && candidate.frameId ? tracker.usedFrameIds.has(candidate.frameId) : false;

    if (!seenGlobally && !seenInShiftPrompt && !seenInShiftFrame) {
      RECENT_PROMPT_KEYS.push(key);
      if (RECENT_PROMPT_KEYS.length > MAX_RECENT_KEYS) {
        RECENT_PROMPT_KEYS.shift();
      }
      recordGeneratedTicket(tracker, candidate.question, candidate.frameId, candidate.conceptId);
      return candidate.question;
    }

    if (attempt >= Math.floor(maxAttempts / 2) && !seenGlobally && !seenInShiftPrompt) {
      RECENT_PROMPT_KEYS.push(key);
      if (RECENT_PROMPT_KEYS.length > MAX_RECENT_KEYS) {
        RECENT_PROMPT_KEYS.shift();
      }
      recordGeneratedTicket(tracker, candidate.question, candidate.frameId, candidate.conceptId);
      return candidate.question;
    }

    candidate = builder();
  }

  const fallbackFp = buildPromptFingerprint(candidate.question);
  const fallbackKey = `${keyPrefix}|${fallbackFp}`;
  RECENT_PROMPT_KEYS.push(fallbackKey);
  if (RECENT_PROMPT_KEYS.length > MAX_RECENT_KEYS) {
    RECENT_PROMPT_KEYS.shift();
  }
  recordGeneratedTicket(tracker, candidate.question, candidate.frameId, candidate.conceptId);
  return candidate.question;
}

function makeTableLabel(): string {
  const zones = ['MESA', 'MESA', 'MESA', 'BARRA', 'TERRAZA'];
  const zone = pickRandom(zones);
  const num = String(Math.floor(Math.random() * 14) + 1).padStart(2, '0');
  return `${zone} ${num}`;
}

function getStepTitle(stepId: number): string {
  const found = CURRICULUM_STEPS.find((s) => s.stepNumber === stepId);
  return found ? `Step ${stepId}: ${found.title}` : `Step ${stepId}`;
}

function attachWordMetadata(
  q: TicketQuestion,
  extraItems: VocabItem[] = []
): TicketQuestion {
  const collected = new Map<string, VocabItem>();
  for (const item of extraItems) {
    collected.set(item.id, item);
  }

  const textSources = [q.spanishPrompt];
  if (q.inputMode === 'MESSAGE_CLOZE' && q.messageSegments && q.messageBlanks) {
    textSources.push(...q.messageSegments);
    for (const blank of q.messageBlanks) {
      textSources.push(blank.correctAnswer);
    }
  } else if (q.correctAnswer) {
    textSources.push(q.correctAnswer);
  }

  for (const src of textSources) {
    for (const item of extractVocabItemsFromText(src)) {
      collected.set(item.id, item);
    }
  }

  return {
    ...q,
    featuredWordIds: Array.from(collected.keys()),
  };
}

/**
 * Generates contextual sentence blanks, sentence scrambles, and applied orders
 * targeting a specific Vocab Shift.
 */
export function generateVocabQuestion(
  vocabShift: number,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wrongQuestions: TicketQuestion[] = []
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `vocab_${vocabShift}`,
    () => {
      const built = buildContextualVocabTicket(
        vocabShift,
        filterMode,
        discoveredWordIds,
        tracker,
        tableCtx,
        wrongQuestions
      );
      const targetItem = ALMANAC_CATALOG.find((w) => w.id === built.targetWordId);
      const qWithKey: TicketQuestion = {
        ...built.question,
        conceptKey: built.question.conceptKey || `vocab|${built.targetWordId}`,
      };
      return {
        question: attachWordMetadata(qWithKey, targetItem ? [targetItem] : []),
        frameId: built.frameId,
        conceptId: built.targetWordId,
      };
    },
    tracker
  );
}

export function generateWordTranslationQuestion(
  maxShift: number,
  focusShift: number | null,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  wrongQuestions: TicketQuestion[] = []
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `word_tr_${maxShift}`,
    () => {
      const built = buildWordTranslationTicket(
        maxShift,
        focusShift,
        filterMode,
        discoveredWordIds,
        tracker,
        wrongQuestions
      );
      const targetItem = ALMANAC_CATALOG.find((w) => w.id === built.targetWordId);
      const qWithKey: TicketQuestion = {
        ...built.question,
        conceptKey: built.question.conceptKey || `word|${built.targetWordId}`,
      };
      return {
        question: attachWordMetadata(qWithKey, targetItem ? [targetItem] : []),
        frameId: built.frameId,
        conceptId: built.targetWordId,
      };
    },
    tracker
  );
}

/**
 * Generates questions strictly scoped to a chosen conversational TopicDefinition.
 */
export function generateQuestionForTopic(
  topic: TopicDefinition,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wrongQuestions: TicketQuestion[] = []
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `topic_${topic.topicNumber}`,
    () => {
      const built = buildTopicTicket(
        topic,
        filterMode,
        discoveredWordIds,
        tracker,
        tableCtx,
        wrongQuestions
      );
      const targetItem = ALMANAC_CATALOG.find((w) => w.id === built.targetWordId);
      const qWithKey: TicketQuestion = {
        ...built.question,
        conceptKey:
          built.question.conceptKey || `topic_${topic.topicNumber}|${built.targetWordId}`,
      };
      return {
        question: attachWordMetadata(qWithKey, targetItem ? [targetItem] : []),
        frameId: built.frameId,
        conceptId: built.targetWordId,
      };
    },
    tracker
  );
}

/**
 * Generates exclusively 1-to-1 Spanish <-> English translation tickets from Almanac word IDs.
 */
export function generateAlmanacTranslationQuestion(
  wordIds: string[],
  inputMode: AlmanacDrillInputMode = 'MIXED',
  tracker?: ShiftSessionTracker
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `almanac_${inputMode}`,
    () => {
      const built = buildAlmanacTranslationTicket(wordIds, inputMode, tracker);
      const targetItem = ALMANAC_CATALOG.find((w) => w.id === built.targetWordId);
      const qWithKey: TicketQuestion = {
        ...built.question,
        conceptKey: built.question.conceptKey || `almanac|${built.targetWordId}`,
      };
      return {
        question: attachWordMetadata(qWithKey, targetItem ? [targetItem] : []),
        frameId: built.frameId,
        conceptId: built.targetWordId,
      };
    },
    tracker
  );
}

/**
 * Procedurally composes connected 2–3 sentence Mini-Notes (MESSAGE_CLOZE)
 * across Worlds 2..12.
 */
export function generateMessageClozeQuestion(
  shiftNumber: number,
  worldNumber: number,
  tracker?: ShiftSessionTracker,
  discoveredWordIds: string[] = [],
  wrongQuestions: TicketQuestion[] = []
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `msg_w${worldNumber}_s${shiftNumber}`,
    () => {
      const built = buildModularMessageCloze(
        shiftNumber,
        worldNumber,
        tracker,
        false,
        discoveredWordIds,
        wrongQuestions
      );
      const qWithKey: TicketQuestion = {
        ...built.question,
        conceptKey: built.question.conceptKey || `msg|${built.frameId}`,
      };
      return {
        question: attachWordMetadata(qWithKey),
        frameId: built.frameId,
      };
    },
    tracker
  );
}

export function getWorldAppliedGrammarSteps(sector: number): number[] {
  switch (sector) {
    case 1:
      return [1, 2, 3, 8, 44];
    case 2:
      return [4, 6, 7, 33, 43];
    case 3:
      return [9, 10, 34, 42];
    case 4:
      return [5, 13, 22, 23, 36];
    case 5:
      return [11, 12, 17, 18, 41];
    case 6:
      return [14, 15, 16, 45];
    case 7:
      return [19, 20, 21, 35, 37, 38];
    case 8:
      return [24, 25, 26, 27, 28, 47];
    case 9:
      return [29, 30, 31, 46];
    case 10:
      return [18, 48, 49, 51];
    case 11:
      return [32, 39, 50, 52];
    default:
      return [30, 32, 39, 48, 49, 50, 51, 52];
  }
}

/**
 * Unified level-aware ticket generator supporting Vocab Shifts, Grammar Shifts,
 * Message Mini-Notes, Rushes, and Bosses across Worlds 1-12.
 */
export function generateQuestionForLevel(
  level: LevelConfig,
  stepId: number,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  requestedWeight?: CustomerWeightTier,
  wrongQuestions: TicketQuestion[] = []
): TicketQuestion {
  // Explicit Weight-1 1-word translation ticket
  if (requestedWeight === 1) {
    return generateWordTranslationQuestion(
      level.levelNumber,
      level.vocabFocusShift,
      filterMode,
      discoveredWordIds,
      tracker,
      wrongQuestions
    );
  }

  // Explicit Weight-5 Mini-Note or unrequested Message Note check
  if (
    requestedWeight === 5 ||
    (requestedWeight === undefined && shouldServeMessageNote(level, tracker, tableCtx))
  ) {
    return generateMessageClozeQuestion(
      level.levelNumber,
      level.sector,
      tracker,
      discoveredWordIds,
      wrongQuestions
    );
  }

  if (level.type === 'Message') {
    const rawSteps =
      level.legacySteps.length > 0 ? level.legacySteps : getWorldAppliedGrammarSteps(level.sector);
    const nonNoteSteps = rawSteps.filter((s) => s !== 40);
    const fallbackSteps =
      nonNoteSteps.length > 0 ? nonNoteSteps : getWorldAppliedGrammarSteps(level.sector);
    const chosenStep = pickRandom(fallbackSteps);
    return generateQuestionForStep(
      chosenStep,
      filterMode,
      level.levelNumber,
      level.levelNumber,
      tracker,
      tableCtx,
      undefined,
      wrongQuestions,
      discoveredWordIds
    );
  }

  // Vocab shifts: mix contextual sentence blanks/scrambles with focus-word-seeded grammar drills
  if (level.type === 'Vocab' && level.vocabFocusShift) {
    const shiftWords = getVocabItemsForShift(level.vocabFocusShift);
    const grammarFriendlyIds = shiftWords
      .filter((w) => w.wordType === 'noun' || w.wordType === 'adjective' || w.wordType === 'verb')
      .map((w) => w.id);

    const canRunSeededGrammar = level.levelNumber >= 2 && grammarFriendlyIds.length > 0;
    const grammarShare = level.primaryStep ? 0.42 : 0.32;

    if (canRunSeededGrammar && Math.random() < grammarShare) {
      const targetWordId =
        pickFreshId(grammarFriendlyIds, tracker) || pickRandom(grammarFriendlyIds);
      const grammarPool = level.primaryStep
        ? [level.primaryStep]
        : level.legacySteps.length > 0
        ? level.legacySteps
        : getWorldAppliedGrammarSteps(level.sector);
      const chosenStep = pickRandom(grammarPool);
      return generateQuestionForStep(
        chosenStep,
        filterMode,
        level.levelNumber,
        level.levelNumber,
        tracker,
        tableCtx,
        targetWordId,
        wrongQuestions,
        discoveredWordIds
      );
    }

    return generateVocabQuestion(
      level.vocabFocusShift,
      filterMode,
      discoveredWordIds,
      tracker,
      tableCtx,
      wrongQuestions
    );
  }

  if (level.vocabFocusShift && Math.random() < 0.25) {
    const shiftWords = getVocabItemsForShift(level.vocabFocusShift);
    const hasUnseen = shiftWords.some((w) => !discoveredWordIds.includes(w.id));
    if (hasUnseen) {
      return generateVocabQuestion(
        level.vocabFocusShift,
        filterMode,
        discoveredWordIds,
        tracker,
        tableCtx,
        wrongQuestions
      );
    }
  }

  const rawEffectiveStep = stepId || level.primaryStep || level.legacySteps[0] || 1;
  const effectiveStep =
    requestedWeight === 3 && rawEffectiveStep === 40
      ? pickRandom(getWorldAppliedGrammarSteps(level.sector))
      : rawEffectiveStep;
  return generateQuestionForStep(
    effectiveStep,
    filterMode,
    level.levelNumber,
    level.levelNumber,
    tracker,
    tableCtx,
    undefined,
    wrongQuestions,
    discoveredWordIds
  );
}

/**
 * 100% Procedural, modular Spanish grammar & sentence generator across all 52 Curriculum Steps.
 * Scoped to vocabulary unlocked up to `maxVocabShift`.
 */
export function generateQuestionForStep(
  stepId: number,
  filterMode: PracticeFilterMode = 'MIXED',
  levelNumber: number = 1,
  maxVocabShift: number = CAMPAIGN_LEVELS.length,
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  preferredConceptId?: string,
  wrongQuestions: TicketQuestion[] = [],
  discoveredWordIds: string[] = []
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `step_${stepId}`,
    () => {
      const qId = `q_${stepId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const tableLabel = makeTableLabel();
      const dishName = pickRandom(DINER_DISH_LABELS);
      const stepTitle = getStepTitle(stepId);

      const rawNouns = getUnlockedNounsUpToShift(maxVocabShift);
      const rawAdjs = getUnlockedAdjectivesUpToShift(maxVocabShift);
      const rawVerbs = getUnlockedVerbsUpToShift(maxVocabShift);
      const activeNouns = rawNouns.length > 0 ? rawNouns : ALL_NOUNS.slice(0, 12);
      const activeAdjs = rawAdjs.length > 0 ? rawAdjs : ALL_ADJECTIVES.slice(0, 8);
      const activeVerbs = rawVerbs.length > 0 ? rawVerbs : ALL_VERBS.slice(0, 8);

      const pickNoun = (pool: NounEntry[]): NounEntry => {
        const safePool = pool.length > 0 ? pool : activeNouns;
        return selectSpiralItem(safePool, {
          currentShift: maxVocabShift,
          tracker,
          preferredId: preferredConceptId,
          discoveredWordIds,
          wrongQuestions,
        });
      };

      const pickVerb = (pool: VerbEntry[]): VerbEntry => {
        const safePool = pool.length > 0 ? pool : activeVerbs;
        return selectSpiralItem(safePool, {
          currentShift: maxVocabShift,
          tracker,
          preferredId: preferredConceptId,
          discoveredWordIds,
          wrongQuestions,
        });
      };

      const pickAdj = (pool: AdjectiveEntry[]): AdjectiveEntry => {
        const safePool = pool.length > 0 ? pool : activeAdjs;
        return selectSpiralItem(safePool, {
          currentShift: maxVocabShift,
          tracker,
          preferredId: preferredConceptId,
          discoveredWordIds,
          wrongQuestions,
        });
      };

      const chooseMode = (allowed: InputMode[]): InputMode =>
        chooseWeightedInputMode(allowed, filterMode, tracker, tableCtx);

      const ctx: StepBuildContext = {
        qId,
        stepId,
        stepTitle,
        tableLabel,
        dishName,
        levelNumber,
        maxVocabShift,
        activeNouns,
        activeAdjs,
        activeVerbs,
        pickNoun,
        pickVerb,
        pickAdj,
        chooseMode,
        tracker,
        discoveredWordIds,
        wrongQuestions,
      };

      const built =
        buildArticlesNounsStep(ctx) ||
        buildVerbsTenseStep(ctx) ||
        buildPronounsCommandsStep(ctx) ||
        buildClausesNumbersStep(ctx) ||
        buildClausesNumbersStep({ ...ctx, stepId: 40 })!;

      const resolvedConceptId = preferredConceptId || built.conceptId || built.question.inputMode;
      const questionWithConcept: TicketQuestion = {
        ...built.question,
        conceptKey: built.question.conceptKey || `step_${stepId}|${resolvedConceptId}`,
      };
      const modeAdjustedQuestion = applyPracticeFilterTransform(
        questionWithConcept,
        filterMode
      );

      return {
        question: attachWordMetadata(modeAdjustedQuestion),
        frameId: built.frameId,
        conceptId: resolvedConceptId,
      };
    },
    tracker
  );
}

function stripAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function stripLeadingPronoun(str: string): string {
  return str
    .replace(
      /^(yo|tú|tu|él|el|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes)\s+/i,
      ''
    )
    .trim();
}

const CONTRAST_GUARDED_WORDS = new Set(['saber', 'conocer']);

function getRegionalSynonymsSafe(word: string, allowContrastPairs: boolean): string[] {
  const syns = getSpanishSynonyms(word);
  if (allowContrastPairs) return syns;
  const clean = word.trim().toLowerCase();
  if (CONTRAST_GUARDED_WORDS.has(clean)) return [];
  return syns.filter((s) => !CONTRAST_GUARDED_WORDS.has(s));
}

export interface AnswerValidationResult {
  isCorrect: boolean;
  softAccentWarning?: string;
  strictAccentError?: boolean;
}

export function validateSpanishAnswer(
  rawInput: string,
  question: TicketQuestion
): AnswerValidationResult {
  const cleanInput = rawInput.trim().replace(/\s+/g, ' ').replace(/[.,!?¡¿]/g, '').toLowerCase();
  const baseTargets = [question.correctAnswer, ...(question.acceptedAlternatives || [])].map((t) =>
    t.trim().replace(/\s+/g, ' ').replace(/[.,!?¡¿]/g, '').toLowerCase()
  );

  // Clean 1-to-1 English validation path for ES -> EN typing drills
  if (question.answerLanguage === 'en') {
    const engSet = new Set<string>(baseTargets);
    for (const t of baseTargets) {
      for (const variant of getEnglishMeaningVariants(t)) {
        engSet.add(variant);
        const stripped = variant.replace(/^(to|a|an|the)\s+/i, '').trim();
        if (stripped) engSet.add(stripped);
      }
      const bare = t.replace(/^(to|a|an|the)\s+/i, '').trim();
      if (bare) engSet.add(bare);
    }
    const cleanInputBare = cleanInput.replace(/^(to|a|an|the)\s+/i, '').trim();
    if (engSet.has(cleanInput) || (cleanInputBare && engSet.has(cleanInputBare))) {
      return { isCorrect: true };
    }
    return { isCorrect: false };
  }

  const expandedSet = new Set<string>(baseTargets);
  const isWordLevelDrill = question.stepId === 0 || Boolean(question.isWordTranslation);

  // Expand numeric literals into Spanish words symmetrically
  for (const t of baseTargets) {
    if (/^\d{1,4}$/.test(t)) {
      const n = Number(t);
      if (n >= 0 && n <= 9999) {
        expandedSet.add(numberToSpanishWords(n));
        expandedSet.add(numberToSpanishWords(n, 'm'));
        expandedSet.add(numberToSpanishWords(n, 'f'));
      }
    }
  }

  // Regional synonym expansion (all drills accept regional lexical synonyms, protecting contrast steps like Saber vs Conocer)
  const allowContrast = isWordLevelDrill;
  for (const t of baseTargets) {
    for (const syn of getRegionalSynonymsSafe(t, allowContrast)) {
      expandedSet.add(syn);
    }
    const bare = t.replace(/^(el|la|los|las|un|una)\s+/i, '').trim();
    if (bare) {
      for (const syn of getRegionalSynonymsSafe(bare, allowContrast)) {
        expandedSet.add(syn);
        const prefix = t.slice(0, t.length - bare.length);
        if (prefix) expandedSet.add(`${prefix}${syn}`);
      }
    }
  }

  if (isWordLevelDrill) {
    for (const t of baseTargets) {
      const bare = t.replace(/^(el|la|los|las|un|una)\s+/i, '').trim();
      if (bare) expandedSet.add(bare);
      for (const enVar of getEnglishMeaningVariants(t)) expandedSet.add(enVar);
      const item = findVocabItemForToken(bare || t);
      if (
        item &&
        (item.wordType === 'adjective' || (question.isWordTranslation && item.wordType === 'noun'))
      ) {
        for (const f of item.forms) {
          expandedSet.add(f.toLowerCase());
        }
      }
    }
    for (const syn of getRegionalSynonymsSafe(cleanInput, allowContrast)) {
      if (expandedSet.has(syn)) {
        return { isCorrect: true };
      }
    }
  }

  // Build candidate forms for player input (including digit -> word expansion if numeric)
  const inputCandidates = new Set<string>([cleanInput]);
  if (/^\d{1,4}$/.test(cleanInput)) {
    const numVal = Number(cleanInput);
    if (numVal >= 0 && numVal <= 9999) {
      inputCandidates.add(numberToSpanishWords(numVal));
      inputCandidates.add(numberToSpanishWords(numVal, 'm'));
      inputCandidates.add(numberToSpanishWords(numVal, 'f'));
    }
  }

  const targets = Array.from(expandedSet);

  for (const candidateInput of inputCandidates) {
    for (const target of targets) {
      if (candidateInput === target) {
        return { isCorrect: true };
      }
      if (question.stepId !== 4) {
        if (stripLeadingPronoun(candidateInput) === stripLeadingPronoun(target)) {
          return { isCorrect: true };
        }
      }
    }
  }

  for (const candidateInput of inputCandidates) {
    for (const target of targets) {
      const inputNoAccent = stripAccents(candidateInput);
      const targetNoAccent = stripAccents(target);
      const proDropMatch =
        question.stepId !== 4 &&
        stripAccents(stripLeadingPronoun(candidateInput)) ===
          stripAccents(stripLeadingPronoun(target));

      if (inputNoAccent === targetNoAccent || proDropMatch) {
        if (question.strictGrammaticalAccent) {
          return {
            isCorrect: false,
            strictAccentError: true,
          };
        } else {
          return {
            isCorrect: true,
            softAccentWarning: `Accepted! Watch the written accent in "${question.correctAnswer}".`,
          };
        }
      }
    }
  }

  return { isCorrect: false };
}
