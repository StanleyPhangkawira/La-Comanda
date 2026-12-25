import {
  ALMANAC_CATALOG,
  VOCAB_BY_ID,
  areVocabItemsEquivalent,
  getEnglishMeaningVariants,
  getSpanishSynonyms,
  getTolerantSpanishAnswersForItem,
} from '../../data/vocabCatalog';
import { DINER_DISH_LABELS } from '../../data/lexicon';
import { AlmanacDrillInputMode, VocabItem } from '../../types/game';
import { ShiftSessionTracker } from '../shiftSession';
import { pickRandom, shuffleArray } from '../spanishHelpers';
import { isStrictGrammaticalAccentWord } from '../answerValidation';
import { escapeRegExp } from './vocabFrameBuilders';
import type { ContextualVocabBuildResult } from './topicAndAlmanacDrills';

function makeTableLabel(): string {
  const zones = ['MESA', 'MESA', 'BARRA', 'TERRAZA'];
  return `${pickRandom(zones)} ${String(Math.floor(Math.random() * 14) + 1).padStart(2, '0')}`;
}

function formatPrimaryEnglishForTyping(raw: string): string {
  const noParens = raw.replace(/\s*\([^)]*\)/g, '').trim();
  return noParens.split('/')[0]?.trim() || raw.trim();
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

  type ResolvedAlmanacStyle = 'FOUR_CHOICE' | 'FULL_TYPING' | 'WORD_BANK' | 'FILL_BLANKS';
  let resolvedStyle: ResolvedAlmanacStyle = 'FOUR_CHOICE';
  if (inputMode === 'CHOICE_ONLY') {
    resolvedStyle = 'FOUR_CHOICE';
  } else if (inputMode === 'WRITING_CLOZE') {
    resolvedStyle = 'FULL_TYPING';
  } else if (inputMode === 'WORD_BANK') {
    resolvedStyle = 'WORD_BANK';
  } else if (inputMode === 'FILL_BLANKS') {
    resolvedStyle = 'FILL_BLANKS';
  } else {
    const styles: ResolvedAlmanacStyle[] = [
      'FOUR_CHOICE',
      'FULL_TYPING',
      'WORD_BANK',
      'FILL_BLANKS',
    ];
    const lastMode = tracker?.recentModes[tracker.recentModes.length - 1];
    const filteredStyles = styles.filter((st) => {
      if (lastMode === 'FOUR_CHOICE' && st === 'FOUR_CHOICE') return false;
      if (lastMode === 'SCRAMBLE' && st === 'WORD_BANK') return false;
      return true;
    });
    resolvedStyle = pickRandom(filteredStyles.length > 0 ? filteredStyles : styles);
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
      : 'Phrase';

  if (resolvedStyle === 'WORD_BANK') {
    const exEs = target.exampleEs.trim().replace(/\s+/g, ' ');
    const words = exEs.split(' ').filter(Boolean);
    if (words.length >= 2) {
      let shuffled = shuffleArray(words);
      if (shuffled.join(' ') === exEs) {
        shuffled = [...words.slice(1), words[0]];
      }
      return {
        frameId: `alm_wb_${target.id}`,
        targetWordId: target.id,
        question: {
          id: `qalm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          stepId: 0,
          stepTitle: `Almanac · Word Bank`,
          inputMode: 'SCRAMBLE',
          isWordTranslation: false,
          answerLanguage: 'es',
          tableLabel,
          dishName,
          englishPrompt: 'Unscramble the Spanish sentence:',
          spanishPrompt: target.exampleEn,
          scrambleTokens: shuffled,
          correctAnswer: exEs,
          acceptedAlternatives: [exEs],
          strictGrammaticalAccent: false,
          hideHintsOnChoices: true,
          explanation: `"${target.headword}" (${target.english}) — ${target.exampleEs}`,
          featuredWordIds: [target.id],
        },
      };
    }
    resolvedStyle = 'FULL_TYPING';
  }

  if (resolvedStyle === 'FILL_BLANKS') {
    const cleanHeadword = target.headword
      .replace(/^(el|la|los|las|un|una)\s+/i, '')
      .trim();
    const candidateTokens = Array.from(
      new Set([target.headword, cleanHeadword, ...target.forms.filter((f) => f.length >= 2)])
    )
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);

    let matchStart = -1;
    let matchedSpan = '';
    for (const token of candidateTokens) {
      const rx = new RegExp(
        `(^|[^a-zA-ZáéíóúñüÁÉÍÓÚÑÜ])${escapeRegExp(token)}(?=$|[^a-zA-ZáéíóúñüÁÉÍÓÚÑÜ])`,
        'i'
      );
      const m = rx.exec(target.exampleEs);
      if (m) {
        matchStart = m.index + m[1].length;
        matchedSpan = target.exampleEs.slice(matchStart, matchStart + token.length);
        break;
      }
    }

    if (matchStart !== -1 && matchedSpan) {
      const blanked = `${target.exampleEs.slice(0, matchStart)}___${target.exampleEs.slice(
        matchStart + matchedSpan.length
      )}`;
      const spanSyns = getSpanishSynonyms(matchedSpan.toLowerCase());
      return {
        frameId: `alm_fb_${target.id}`,
        targetWordId: target.id,
        question: {
          id: `qalm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          stepId: 0,
          stepTitle: `Almanac · Fill Blanks`,
          inputMode: 'CLOZE',
          isWordTranslation: false,
          answerLanguage: 'es',
          tableLabel,
          dishName,
          englishPrompt: target.exampleEn,
          spanishPrompt: blanked,
          correctAnswer: matchedSpan,
          acceptedAlternatives: Array.from(new Set([matchedSpan, ...spanSyns])),
          strictGrammaticalAccent: isStrictGrammaticalAccentWord(matchedSpan),
          hideHintsOnChoices: true,
          explanation: `"${matchedSpan}" (${target.headword}) means "${target.english}".`,
          featuredWordIds: [target.id],
        },
      };
    }
    resolvedStyle = 'FULL_TYPING';
  }

  const modeTag = resolvedStyle === 'FULL_TYPING' ? 'cloze' : '4c';
  const e2sDone = tracker?.usedFrameIds.has(`alm_${modeTag}_e2s_${target.id}`) ?? false;
  const s2eDone = tracker?.usedFrameIds.has(`alm_${modeTag}_s2e_${target.id}`) ?? false;
  const askEngToSpan =
    e2sDone && !s2eDone ? false : !e2sDone && s2eDone ? true : Math.random() < 0.5;

  if (resolvedStyle === 'FULL_TYPING') {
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
          strictGrammaticalAccent: isStrictGrammaticalAccentWord(cleanSpanish || target.headword),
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
