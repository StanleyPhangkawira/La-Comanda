import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_VERBS,
  ALMANAC_CATALOG,
  VOCAB_BY_ID,
  areVocabItemsEquivalent,
  getEnglishMeaningVariants,
  getSpanishSynonyms,
  getTolerantSpanishAnswersForItem,
  getUnlockedAdjectivesUpToShift,
  getUnlockedNounsUpToShift,
  getUnlockedVerbsUpToShift,
  getVocabItemsForShift,
} from '../../data/vocabCatalog';
import { DINER_DISH_LABELS } from '../../data/lexicon';
import {
  AlmanacDrillInputMode,
  InputMode,
  PracticeFilterMode,
  TicketQuestion,
  TopicDefinition,
  VocabItem,
} from '../../types/game';
import {
  chooseWeightedInputMode,
  drawNextShiftVocabId,
  ShiftSessionTracker,
  TableGenerationContext,
} from '../shiftSession';
import {
  hasNounTag,
  isPhysicalNoun,
  pickRandom,
  shuffleArray,
} from '../spanishHelpers';
import { selectSpiralItem } from '../spiralSelector';
import { ContextualFrame } from './specialNounFrames';
import {
  buildAdjectiveFrames,
  buildNounFrames,
  buildPhraseFrames,
  buildSpecialVerbFrames,
  buildVerbFrames,
  escapeRegExp,
} from './vocabFrameBuilders';

export interface ContextualVocabBuildResult {
  question: TicketQuestion;
  frameId: string;
  targetWordId: string;
}

function makeTableLabel(): string {
  const zones = ['MESA', 'MESA', 'BARRA', 'TERRAZA'];
  return `${pickRandom(zones)} ${String(Math.floor(Math.random() * 14) + 1).padStart(2, '0')}`;
}

function formatPrimaryEnglishForTyping(raw: string): string {
  const noParens = raw.replace(/\s*\([^)]*\)/g, '').trim();
  return noParens.split('/')[0]?.trim() || raw.trim();
}

export function buildContextualVocabTicket(
  vocabShift: number,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wrongQuestions: TicketQuestion[] = []
): ContextualVocabBuildResult {
  const shiftPack = getVocabItemsForShift(vocabShift);
  const pool =
    shiftPack.length > 0
      ? shiftPack
      : ALMANAC_CATALOG.filter((item) => item.unlockShift <= vocabShift);
  const safePool = pool.length > 0 ? pool : ALMANAC_CATALOG.slice(0, 10);

  const chosenId = drawNextShiftVocabId(
    safePool.map((w) => w.id),
    tracker,
    discoveredWordIds
  );
  const target =
    (Math.random() < 0.72 && chosenId ? safePool.find((w) => w.id === chosenId) : undefined) ||
    selectSpiralItem(safePool, {
      currentShift: vocabShift,
      tracker,
      discoveredWordIds,
      wrongQuestions,
    });

  const activeNouns = getUnlockedNounsUpToShift(Math.max(vocabShift, 2));
  const activeAdjs = getUnlockedAdjectivesUpToShift(Math.max(vocabShift, 6));
  const activeVerbs = getUnlockedVerbsUpToShift(vocabShift);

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
  } else if (filterMode === 'WRITING_CLOZE') {
    const writing = candidateFrames.filter((f) => f.mode === 'CLOZE' || f.mode === 'SCRAMBLE');
    if (writing.length > 0) eligible = writing;
  }

  const unusedFrames = tracker
    ? eligible.filter((f) => !tracker.usedFrameIds.has(f.frameId))
    : eligible;
  const framePool = unusedFrames.length > 0 ? unusedFrames : eligible;
  const availableModes = Array.from(new Set(framePool.map((f) => f.mode))) as InputMode[];
  const preferredMode = chooseWeightedInputMode(availableModes, filterMode, tracker, tableCtx);
  const modeMatches = framePool.filter((f) => f.mode === preferredMode);
  const chosenFrame = pickRandom(modeMatches.length > 0 ? modeMatches : framePool);

  return {
    frameId: chosenFrame.frameId,
    targetWordId: target.id,
    question: {
      id: `qv_${vocabShift}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      stepId: 0,
      stepTitle: `Word Context · Shift ${vocabShift}`,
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
    },
  };
}

export function buildWordTranslationTicket(
  maxShift: number,
  focusShift: number | null,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  wrongQuestions: TicketQuestion[] = []
): ContextualVocabBuildResult {
  const safeShift = Math.max(1, maxShift);
  const focusPack = focusShift ? getVocabItemsForShift(focusShift) : [];
  const unlockedPool = ALMANAC_CATALOG.filter((item) => item.unlockShift <= safeShift);
  const safePool = unlockedPool.length >= 6 ? unlockedPool : ALMANAC_CATALOG.slice(0, 12);

  const unusedFocus = focusPack.filter((w) => !tracker?.usedConceptIds.has(w.id));
  const anyUnusedNVA = safePool.filter(
    (w) =>
      (w.wordType === 'verb' || w.wordType === 'noun' || w.wordType === 'adjective') &&
      !tracker?.usedConceptIds.has(w.id)
  );

  const spiralSource =
    unusedFocus.length > 0 && Math.random() < 0.65
      ? unusedFocus
      : anyUnusedNVA.length > 0
      ? anyUnusedNVA
      : safePool;

  const target = selectSpiralItem(spiralSource, {
    currentShift: safeShift,
    tracker,
    discoveredWordIds,
    wrongQuestions,
  });

  const sameType = safePool.filter(
    (w) => w.id !== target.id && w.wordType === target.wordType && !areVocabItemsEquivalent(w, target)
  );
  const anyNonEquivalent = safePool.filter(
    (w) => w.id !== target.id && !areVocabItemsEquivalent(w, target)
  );
  const distractorSource = sameType.length >= 3 ? sameType : anyNonEquivalent;

  const cleanSingleSpanish = target.headword
    .replace(/^(el|la|los|las|un|una)\s+/i, '')
    .trim();
  const isSingleWord = !cleanSingleSpanish.includes(' ') && !cleanSingleSpanish.includes('/');

  const roll = Math.random();
  let mode: 'FOUR_CHOICE' | 'CLOZE' = 'FOUR_CHOICE';
  if (filterMode === 'WRITING_CLOZE' && isSingleWord) {
    mode = 'CLOZE';
  } else if (filterMode !== 'CHOICE_ONLY' && isSingleWord && roll < 0.28) {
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
        stepTitle: `Quick Word · ${posTag}`,
        inputMode: 'CLOZE',
        isWordTranslation: true,
        tableLabel,
        dishName,
        englishPrompt: `Type the Spanish ${posTag.toLowerCase()} for "${target.english}":`,
        spanishPrompt: '___',
        correctAnswer: cleanSingleSpanish,
        acceptedAlternatives: Array.from(new Set(alts)),
        strictGrammaticalAccent: /[áéíóúñ]/i.test(cleanSingleSpanish),
        hideHintsOnChoices: true,
        explanation: `"${target.headword}" means "${target.english}". Example: ${target.exampleEs}`,
        featuredWordIds: [target.id],
      },
    };
  }

  const askEngToSpan = roll >= 0.62;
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
        stepTitle: `Quick Word · ${posTag}`,
        inputMode: 'FOUR_CHOICE',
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
      stepTitle: `Quick Word · ${posTag}`,
      inputMode: 'FOUR_CHOICE',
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

export function buildTopicTicket(
  topic: TopicDefinition,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wrongQuestions: TicketQuestion[] = []
): ContextualVocabBuildResult {
  const topicShiftCeiling = Math.max(10, topic.sector * 10);
  const explicitIds = new Set(topic.vocabIds);
  const explicitItems = topic.vocabIds
    .map((id) => VOCAB_BY_ID[id])
    .filter((item): item is VocabItem => Boolean(item));

  const autoEnrolledByTagOrDomain = ALMANAC_CATALOG.filter((item) => {
    if (explicitIds.has(item.id) || item.unlockShift > topicShiftCeiling) return false;
    if (topic.matchSemanticTags && topic.matchSemanticTags.length > 0) {
      const nounMatch = ALL_NOUNS.find((n) => n.id === item.id);
      if (nounMatch && topic.matchSemanticTags.some((tag) => hasNounTag(nounMatch, tag))) {
        return true;
      }
    }
    return topic.domains.includes(item.domain) && item.world <= topic.sector;
  });

  const combinedPool = [...explicitItems, ...autoEnrolledByTagOrDomain.slice(0, 12)];
  const safePool = combinedPool.length > 0 ? combinedPool : ALMANAC_CATALOG.slice(0, 8);

  const chosenItem = selectSpiralItem(safePool, {
    currentShift: topicShiftCeiling,
    tracker,
    discoveredWordIds,
    wrongQuestions,
    preferredDomains: topic.domains,
  });
  const target = chosenItem || pickRandom(safePool);

  const topicNounIds = new Set(safePool.map((w) => w.id));
  const unlockedNouns = getUnlockedNounsUpToShift(topicShiftCeiling);
  const topicNouns = ALL_NOUNS.filter((n) => topicNounIds.has(n.id));
  const activeNouns =
    topicNouns.length >= 4
      ? topicNouns
      : [...topicNouns, ...unlockedNouns.filter((n) => isPhysicalNoun(n))];

  const topicAdjs = ALL_ADJECTIVES.filter((a) => topicNounIds.has(a.id));
  const unlockedAdjs = getUnlockedAdjectivesUpToShift(topicShiftCeiling);
  const activeAdjs = topicAdjs.length >= 4 ? topicAdjs : [...topicAdjs, ...unlockedAdjs];

  const topicVerbs = ALL_VERBS.filter((v) => topicNounIds.has(v.id));
  const unlockedVerbs = getUnlockedVerbsUpToShift(topicShiftCeiling);
  const activeVerbs = topicVerbs.length >= 4 ? topicVerbs : [...topicVerbs, ...unlockedVerbs];

  let candidateFrames: ContextualFrame[] = [];
  const nounMatch = ALL_NOUNS.find((n) => n.id === target.id);
  const adjMatch = ALL_ADJECTIVES.find((a) => a.id === target.id);
  const verbMatch = ALL_VERBS.find((v) => v.id === target.id);

  if (nounMatch) {
    candidateFrames = buildNounFrames(nounMatch, topicShiftCeiling, activeNouns);
  } else if (adjMatch) {
    candidateFrames = buildAdjectiveFrames(adjMatch, topicShiftCeiling, activeNouns, activeAdjs);
  } else if (verbMatch) {
    candidateFrames = buildVerbFrames(verbMatch, topicShiftCeiling, activeVerbs);
  } else if (target.wordType === 'verb') {
    candidateFrames = buildSpecialVerbFrames(target, topicShiftCeiling);
  } else {
    candidateFrames = buildPhraseFrames(target, topicShiftCeiling, safePool);
  }

  // Match dialogue blanks against headword OR conjugated/inflected forms on target
  const candidateTokens = Array.from(
    new Set([target.headword, ...target.forms.filter((f) => f.length >= 2)])
  ).sort((a, b) => b.length - a.length);

  for (let dIdx = 0; dIdx < topic.sampleDialogues.length; dIdx++) {
    const dlg = topic.sampleDialogues[dIdx];
    let matchStart = -1;
    let matchedSpan = '';

    for (const token of candidateTokens) {
      const rx = new RegExp(
        `(^|[^a-zA-ZáéíóúñüÁÉÍÓÚÑÜ])${escapeRegExp(token)}(?=$|[^a-zA-ZáéíóúñüÁÉÍÓÚÑÜ])`,
        'i'
      );
      const m = rx.exec(dlg.es);
      if (m) {
        matchStart = m.index + m[1].length;
        matchedSpan = dlg.es.slice(matchStart, matchStart + token.length);
        break;
      }
    }

    if (matchStart !== -1 && matchedSpan) {
      const blanked = `${dlg.es.slice(0, matchStart)}___${dlg.es.slice(matchStart + matchedSpan.length)}`;
      const samePosCatalog = ALMANAC_CATALOG.filter(
        (w) => w.id !== target.id && w.wordType === target.wordType && !areVocabItemsEquivalent(w, target)
      );
      const peerDistractors = shuffleArray([
        ...safePool.filter(
          (w) => w.id !== target.id && w.wordType === target.wordType && !areVocabItemsEquivalent(w, target)
        ),
        ...samePosCatalog.slice(0, 12),
      ])
        .filter((w, i, arr) => arr.findIndex((x) => x.id === w.id) === i)
        .slice(0, 3)
        .map((w) => w.headword);

      while (peerDistractors.length < 3) {
        const extra = pickRandom(samePosCatalog.length > 0 ? samePosCatalog : ALMANAC_CATALOG);
        if (
          extra.id !== target.id &&
          extra.headword.toLowerCase() !== matchedSpan.toLowerCase() &&
          !peerDistractors.includes(extra.headword)
        ) {
          peerDistractors.push(extra.headword);
        }
      }

      const spanSyns = getSpanishSynonyms(matchedSpan.toLowerCase());
      candidateFrames.push(
        {
          frameId: `tp_${topic.topicNumber}_dlg_${dIdx}_${target.id}_cloze`,
          mode: 'CLOZE',
          englishPrompt: `${dlg.en} (${target.english})`,
          spanishPrompt: blanked,
          correctAnswer: matchedSpan,
          acceptedAlternatives: [matchedSpan, ...spanSyns],
          strictAccent: /[áéíóúñ]/i.test(matchedSpan),
          explanation: `"${matchedSpan}" (${target.headword}) fits "${target.english}" in this ${topic.shortTag.toLowerCase()} phrase.`,
        },
        {
          frameId: `tp_${topic.topicNumber}_dlg_${dIdx}_${target.id}_4c`,
          mode: 'FOUR_CHOICE',
          englishPrompt: dlg.en,
          spanishPrompt: blanked,
          choices: shuffleArray([matchedSpan, ...peerDistractors]),
          correctAnswer: matchedSpan,
          explanation: `"${matchedSpan}" means "${target.english}".`,
        }
      );
    }
  }

  let eligible = candidateFrames;
  if (filterMode === 'CHOICE_ONLY') {
    const onlyChoice = candidateFrames.filter((f) => f.mode === 'FOUR_CHOICE');
    if (onlyChoice.length > 0) eligible = onlyChoice;
  } else if (filterMode === 'WRITING_CLOZE') {
    const writing = candidateFrames.filter((f) => f.mode === 'CLOZE' || f.mode === 'SCRAMBLE');
    if (writing.length > 0) eligible = writing;
  }

  const unusedFrames = tracker
    ? eligible.filter((f) => !tracker.usedFrameIds.has(f.frameId))
    : eligible;
  const framePool = unusedFrames.length > 0 ? unusedFrames : eligible;
  const availableModes = Array.from(new Set(framePool.map((f) => f.mode))) as InputMode[];
  const preferredMode = chooseWeightedInputMode(availableModes, filterMode, tracker, tableCtx);
  const modeMatches = framePool.filter((f) => f.mode === preferredMode);
  const chosenFrame = pickRandom(modeMatches.length > 0 ? modeMatches : framePool);

  return {
    frameId: chosenFrame.frameId,
    targetWordId: target.id,
    question: {
      id: `qtp_${topic.topicNumber}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      stepId: 0,
      stepTitle: `Topic ${topic.topicNumber} · ${topic.shortTag}`,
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
    },
  };
}

export function buildAlmanacTranslationTicket(
  wordIds: string[],
  inputMode: AlmanacDrillInputMode = 'MIXED',
  tracker?: ShiftSessionTracker
): ContextualVocabBuildResult {
  const resolvedItems = wordIds
    .map((id) => VOCAB_BY_ID[id])
    .filter((item): item is VocabItem => Boolean(item));
  const safePool = resolvedItems.length > 0 ? resolvedItems : ALMANAC_CATALOG.slice(0, 12);

  const unused = tracker
    ? safePool.filter((w) => !tracker.usedConceptIds.has(w.id))
    : safePool;
  const pickPool = unused.length > 0 ? unused : safePool;
  const target = pickRandom(pickPool);

  const sameType = ALMANAC_CATALOG.filter(
    (w) => w.id !== target.id && w.wordType === target.wordType && !areVocabItemsEquivalent(w, target)
  );
  const fallbackPool = ALMANAC_CATALOG.filter(
    (w) => w.id !== target.id && !areVocabItemsEquivalent(w, target)
  );
  const distractorSource = sameType.length >= 3 ? sameType : fallbackPool;

  let resolvedInputMode: 'FOUR_CHOICE' | 'CLOZE' = 'FOUR_CHOICE';
  if (inputMode === 'CHOICE_ONLY') {
    resolvedInputMode = 'FOUR_CHOICE';
  } else if (inputMode === 'WRITING_CLOZE') {
    resolvedInputMode = 'CLOZE';
  } else {
    const lastMode = tracker?.recentModes[tracker.recentModes.length - 1];
    if (lastMode === 'FOUR_CHOICE') {
      resolvedInputMode = Math.random() < 0.72 ? 'CLOZE' : 'FOUR_CHOICE';
    } else if (lastMode === 'CLOZE') {
      resolvedInputMode = Math.random() < 0.72 ? 'FOUR_CHOICE' : 'CLOZE';
    } else {
      resolvedInputMode = Math.random() < 0.5 ? 'CLOZE' : 'FOUR_CHOICE';
    }
  }

  const modeTag = resolvedInputMode === 'CLOZE' ? 'cloze' : '4c';
  const e2sDone = tracker?.usedFrameIds.has(`alm_${modeTag}_e2s_${target.id}`) ?? false;
  const s2eDone = tracker?.usedFrameIds.has(`alm_${modeTag}_s2e_${target.id}`) ?? false;
  const askEngToSpan =
    e2sDone && !s2eDone ? false : !e2sDone && s2eDone ? true : Math.random() < 0.5;
  const tableLabel = makeTableLabel();
  const dishName = pickRandom(DINER_DISH_LABELS);
  const posTag =
    target.wordType === 'verb'
      ? 'Verb'
      : target.wordType === 'noun'
      ? 'Noun'
      : target.wordType === 'adjective'
      ? 'Adjective'
      : 'Phrase';

  if (resolvedInputMode === 'CLOZE') {
    if (askEngToSpan) {
      const cleanSpanish = target.headword
        .replace(/^(el|la|los|las|un|una)\s+/i, '')
        .trim();
      const alts = getTolerantSpanishAnswersForItem(target);
      return {
        frameId: `alm_cloze_e2s_${target.id}`,
        targetWordId: target.id,
        question: {
          id: `qalm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          stepId: 0,
          stepTitle: `Almanac · EN → ES`,
          inputMode: 'CLOZE',
          isWordTranslation: true,
          answerLanguage: 'es',
          tableLabel,
          dishName,
          englishPrompt: `Type the Spanish ${posTag.toLowerCase()} for "${target.english}":`,
          spanishPrompt: '___',
          correctAnswer: cleanSpanish || target.headword,
          acceptedAlternatives: Array.from(new Set([target.headword, ...alts])),
          strictGrammaticalAccent: /[áéíóúñ]/i.test(cleanSpanish || target.headword),
          hideHintsOnChoices: true,
          explanation: `"${target.english}" = "${target.headword}".`,
          featuredWordIds: [target.id],
        },
      };
    }

    const primaryEn = formatPrimaryEnglishForTyping(target.english);
    const enVariants = getEnglishMeaningVariants(target.english);
    return {
      frameId: `alm_cloze_s2e_${target.id}`,
      targetWordId: target.id,
      question: {
        id: `qalm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        stepId: 0,
        stepTitle: `Almanac · ES → EN`,
        inputMode: 'CLOZE',
        isWordTranslation: true,
        answerLanguage: 'en',
        tableLabel,
        dishName,
        englishPrompt: `Type the English translation (${posTag.toLowerCase()}):`,
        spanishPrompt: target.headword,
        correctAnswer: primaryEn,
        acceptedAlternatives: Array.from(new Set([target.english, primaryEn, ...enVariants])),
        strictGrammaticalAccent: false,
        hideHintsOnChoices: true,
        explanation: `"${target.headword}" means "${target.english}".`,
        featuredWordIds: [target.id],
      },
    };
  }

  if (askEngToSpan) {
    const pickedEsDistractors: string[] = [];
    const usedEs = new Set<string>([target.headword.toLowerCase()]);
    for (const d of shuffleArray(distractorSource)) {
      if (pickedEsDistractors.length >= 3) break;
      const key = d.headword.toLowerCase();
      if (!usedEs.has(key)) {
        usedEs.add(key);
        pickedEsDistractors.push(d.headword);
      }
    }
    return {
      frameId: `alm_4c_e2s_${target.id}`,
      targetWordId: target.id,
      question: {
        id: `qalm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        stepId: 0,
        stepTitle: `Almanac · EN → ES`,
        inputMode: 'FOUR_CHOICE',
        isWordTranslation: true,
        answerLanguage: 'es',
        tableLabel,
        dishName,
        englishPrompt: `Choose the Spanish ${posTag.toLowerCase()}:`,
        spanishPrompt: `"${target.english}"`,
        choices: shuffleArray([target.headword, ...pickedEsDistractors]),
        correctAnswer: target.headword,
        hideHintsOnChoices: true,
        explanation: `"${target.english}" = "${target.headword}".`,
        featuredWordIds: [target.id],
      },
    };
  }

  const pickedEnDistractors: string[] = [];
  const usedEn = new Set<string>([target.english.toLowerCase()]);
  for (const d of shuffleArray(distractorSource)) {
    if (pickedEnDistractors.length >= 3) break;
    const key = d.english.toLowerCase();
    if (!usedEn.has(key)) {
      usedEn.add(key);
      pickedEnDistractors.push(d.english);
    }
  }
  return {
    frameId: `alm_4c_s2e_${target.id}`,
    targetWordId: target.id,
    question: {
      id: `qalm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      stepId: 0,
      stepTitle: `Almanac · ES → EN`,
      inputMode: 'FOUR_CHOICE',
      isWordTranslation: true,
      answerLanguage: 'en',
      tableLabel,
      dishName,
      englishPrompt: `Choose the English translation (${posTag.toLowerCase()}):`,
      spanishPrompt: target.headword,
      choices: shuffleArray([target.english, ...pickedEnDistractors]),
      correctAnswer: target.english,
      hideHintsOnChoices: true,
      explanation: `"${target.headword}" means "${target.english}".`,
      featuredWordIds: [target.id],
    },
  };
}
