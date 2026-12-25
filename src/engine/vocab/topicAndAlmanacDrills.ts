import { LEVELS_PER_WORLD } from '../../data/curriculum/worldScale';
import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_VERBS,
  ALMANAC_CATALOG,
  VOCAB_BY_ID,
  areVocabItemsEquivalent,
  getSpanishSynonyms,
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
  TopicDefinition,
  VocabItem,
  WordSrsRecord,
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
import { applyPracticeFilterTransform } from '../practiceModeTransforms';
import { isStrictGrammaticalAccentWord } from '../answerValidation';
import { ContextualFrame } from './specialNounFrames';
import {
  buildAdjectiveFrames,
  buildNounFrames,
  buildPhraseFrames,
  buildSpecialVerbFrames,
  buildVerbFrames,
  escapeRegExp,
} from './vocabFrameBuilders';
import { buildAlmanacTranslationTicket } from './almanacDrillHelpers';
import {
  buildContextualVocabForTarget,
  buildWordTranslationForTarget,
  buildWordTranslationTicket,
} from './wordTranslationBuilder';

export {
  buildAlmanacTranslationTicket,
  buildContextualVocabForTarget,
  buildWordTranslationForTarget,
  buildWordTranslationTicket,
};

export interface ContextualVocabBuildResult {
  question: TicketQuestion;
  frameId: string;
  targetWordId: string;
}

function makeTableLabel(): string {
  const zones = ['MESA', 'MESA', 'BARRA', 'TERRAZA'];
  return `${pickRandom(zones)} ${String(Math.floor(Math.random() * 14) + 1).padStart(2, '0')}`;
}

export function buildContextualVocabTicket(
  vocabShift: number,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wrongQuestions: TicketQuestion[] = [],
  wordSrsById?: Record<string, WordSrsRecord>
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
      wordSrsById,
    });

  return buildContextualVocabForTarget(
    target,
    vocabShift,
    safePool,
    filterMode,
    tracker,
    tableCtx
  );
}

export function buildTopicTicket(
  topic: TopicDefinition,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wrongQuestions: TicketQuestion[] = [],
  wordSrsById?: Record<string, WordSrsRecord>
): ContextualVocabBuildResult {
  const topicShiftCeiling = Math.max(LEVELS_PER_WORLD, topic.sector * LEVELS_PER_WORLD);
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
    wordSrsById,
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
          englishPrompt: dlg.en,
          spanishPrompt: blanked,
          correctAnswer: matchedSpan,
          acceptedAlternatives: [matchedSpan, ...spanSyns],
          strictAccent: isStrictGrammaticalAccentWord(matchedSpan),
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
  };

  return {
    frameId: chosenFrame.frameId,
    targetWordId: target.id,
    question: applyPracticeFilterTransform(rawQuestion, filterMode),
  };
}
