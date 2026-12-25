import {
  InputMode,
  PracticeFilterMode,
  TicketQuestion,
  VocabItem,
  WordSrsRecord,
} from '../../types/game';
import { pickRandom, shuffleArray } from '../../engine/spanishHelpers';
import { applyPracticeFilterTransform } from '../../engine/practiceModeTransforms';
import { ShiftSessionTracker, TableGenerationContext } from '../../engine/shiftSession';
import {
  dedupeChoices,
  pickNonEquivalentDistractors,
  resolveCourseTableLabel,
  selectDueCourseVocab,
} from '../courseSessionHelpers';
import {
  DE_ALMANAC_CATALOG,
  DE_NOUNS,
  DE_VERBS,
  deAccArt,
  deDefArt,
  deIndefArt,
} from './deVocabData';

function makeQId(prefix: string): string {
  return `de_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function unlockedDeVocab(maxShift: number): VocabItem[] {
  const pool = DE_ALMANAC_CATALOG.filter((w) => w.unlockShift <= maxShift);
  return pool.length >= 6 ? pool : DE_ALMANAC_CATALOG.slice(0, 12);
}

function pickBaseMode(allowed: InputMode[], filterMode: PracticeFilterMode): InputMode {
  if (filterMode === 'WRITING_CLOZE' || filterMode === 'FILL_BLANKS') {
    return allowed.includes('CLOZE') ? 'CLOZE' : allowed[0];
  }
  if (filterMode === 'WORD_BANK') {
    return allowed.includes('SCRAMBLE') ? 'SCRAMBLE' : 'FOUR_CHOICE';
  }
  if (filterMode === 'CHOICE_ONLY') {
    if (allowed.includes('FOUR_CHOICE')) return 'FOUR_CHOICE';
    if (allowed.includes('BINARY_TOGGLE')) return 'BINARY_TOGGLE';
  }
  return pickRandom(allowed);
}

interface DeVocabFrame {
  englishPrompt: string;
  spanishPrompt: string;
  correctAnswer: string;
  acceptedAlternatives: string[];
  explanation: string;
  fullSentence?: string;
  fullEnglish?: string;
  choiceFormatter?: (item: VocabItem) => string;
}

function buildContextualDeFrame(target: VocabItem, isSingleWord: boolean): DeVocabFrame {
  const nounEntry =
    target.wordType === 'noun' ? DE_NOUNS.find((n) => n.id === target.id) : undefined;
  const verbEntry =
    target.wordType === 'verb' ? DE_VERBS.find((v) => v.id === target.id) : undefined;
  const art = nounEntry ? deDefArt(nounEntry.gender) : '';
  const cleanEn = target.english.replace(/\s*\(pl\.\)$/i, '');

  if (isSingleWord) {
    return {
      englishPrompt: `Translate into German: "${target.english}"`,
      spanishPrompt: `"${target.english}"`,
      correctAnswer: target.headword,
      acceptedAlternatives: art ? [`${art} ${target.headword}`, ...target.forms] : target.forms,
      explanation: art
        ? `"${art} ${target.headword}" means "the ${cleanEn}".`
        : `"${target.headword}" means "${target.english}".`,
      fullSentence: target.exampleEs,
      fullEnglish: target.exampleEn,
    };
  }

  if (nounEntry) {
    const isPlural = /\(pl\.\)$/i.test(nounEntry.english);
    const indef = deIndefArt(nounEntry.gender);
    const accIndef = deAccArt(nounEntry.gender, false);
    if (nounEntry.domain === 'food_drink' && !isPlural) {
      const variants = [
        {
          en: `Order: "A ${cleanEn}, please."`,
          de: `${indef[0].toUpperCase()}${indef.slice(1)} ___, bitte.`,
          full: `${indef[0].toUpperCase()}${indef.slice(1)} ${nounEntry.singular}, bitte.`,
          fullEn: `A ${cleanEn}, please.`,
        },
        {
          en: `Order: "I'll take a ${cleanEn}, please."`,
          de: `Ich nehme ${accIndef} ___, bitte.`,
          full: `Ich nehme ${accIndef} ${nounEntry.singular}, bitte.`,
          fullEn: `I'll take a ${cleanEn}, please.`,
        },
      ];
      const v = pickRandom(variants);
      return {
        englishPrompt: v.en,
        spanishPrompt: v.de,
        correctAnswer: nounEntry.singular,
        acceptedAlternatives: [`${art} ${nounEntry.singular}`, `${indef} ${nounEntry.singular}`],
        explanation: `"${art} ${nounEntry.singular}" means "the ${cleanEn}".`,
        fullSentence: v.full,
        fullEnglish: v.fullEn,
      };
    }

    const displayArt = isPlural ? 'die' : art;
    const isAre = isPlural ? 'are' : 'is';
    const deVerb = isPlural ? 'sind' : 'ist';
    return {
      englishPrompt: `Complete: "Here ${isAre} the ${cleanEn}."`,
      spanishPrompt: `Hier ${deVerb} ${displayArt} ___.`,
      correctAnswer: nounEntry.singular,
      acceptedAlternatives: [`${displayArt} ${nounEntry.singular}`],
      explanation: `"${displayArt} ${nounEntry.singular}" means "the ${cleanEn}".`,
      fullSentence: `Hier ${deVerb} ${displayArt} ${nounEntry.singular}.`,
      fullEnglish: `Here ${isAre} the ${cleanEn}.`,
    };
  }

  if (target.wordType === 'adjective') {
    const variants = [
      {
        en: `Describe: "That is very ${target.english}."`,
        de: `Das ist sehr ___.`,
        full: `Das ist sehr ${target.headword}.`,
        fullEn: `That is very ${target.english}.`,
      },
      {
        en: `Describe: "It is ${target.english} today."`,
        de: `Es ist heute ___.`,
        full: `Es ist heute ${target.headword}.`,
        fullEn: `It is ${target.english} today.`,
      },
    ];
    const v = pickRandom(variants);
    return {
      englishPrompt: v.en,
      spanishPrompt: v.de,
      correctAnswer: target.headword,
      acceptedAlternatives: target.forms,
      explanation: `"${target.headword}" means "${target.english}".`,
      fullSentence: v.full,
      fullEnglish: v.fullEn,
    };
  }

  if (verbEntry) {
    const bareEn = verbEntry.english.replace(/^to\s+/i, '');
    return {
      englishPrompt: `Choose the German verb "${target.english}".`,
      spanishPrompt: `Wir möchten ___.`,
      correctAnswer: verbEntry.infinitive,
      acceptedAlternatives: [verbEntry.infinitive, verbEntry.present.ich, verbEntry.present.wir],
      explanation: `"${verbEntry.infinitive}" means "to ${bareEn}" (ich ${verbEntry.present.ich}).`,
      fullSentence: `Ich ${verbEntry.present.ich}.`,
      fullEnglish: `I ${bareEn}.`,
    };
  }

  // Phrase / connector / greeting / pronoun
  const exDe = target.exampleEs || target.headword;
  const exEn = target.exampleEn || target.english;
  const escaped = target.headword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const blankRegex = new RegExp(escaped, 'i');
  const canBlankExample = exDe.length > target.headword.length + 3 && blankRegex.test(exDe);

  return {
    englishPrompt: canBlankExample
      ? `Complete "${target.english}": ${exEn}`
      : `How do you say "${target.english}" in German?`,
    spanishPrompt: canBlankExample ? exDe.replace(blankRegex, '___') : `"${target.english}"`,
    correctAnswer: target.headword,
    acceptedAlternatives: target.forms,
    explanation: `"${target.headword}" = "${target.english}". Example: ${exDe}`,
    fullSentence: exDe,
    fullEnglish: exEn,
  };
}

export function buildDeVocabTicketForTarget(
  target: VocabItem,
  allUnlocked: VocabItem[],
  filterMode: PracticeFilterMode,
  isSingleWord = false,
  tableCtx?: TableGenerationContext,
  titleOverride?: string
): TicketQuestion {
  const sameTypePool = allUnlocked.filter(
    (w) => w.id !== target.id && w.wordType === target.wordType
  );
  const fallbackPool = allUnlocked.filter((w) => w.id !== target.id);
  const distractorHeads = pickNonEquivalentDistractors(
    target,
    sameTypePool,
    fallbackPool,
    (w) => w.headword,
    3
  );

  const tableLabel = resolveCourseTableLabel('TISCH', tableCtx, 1);
  const stepTitle = titleOverride || (isSingleWord ? 'German Word Check' : 'German Vocabulary');
  const frame = buildContextualDeFrame(target, isSingleWord);
  const fullTokens = (frame.fullSentence || '')
    .replace(/[.!?]+$/g, '')
    .split(/\s+/)
    .filter(Boolean);

  const allowedModes: InputMode[] =
    !isSingleWord && fullTokens.length >= 3
      ? ['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']
      : ['FOUR_CHOICE', 'CLOZE'];
  const mode = pickBaseMode(allowedModes, filterMode);

  let question: TicketQuestion;

  if (mode === 'SCRAMBLE' && fullTokens.length >= 3 && frame.fullSentence) {
    const cleanFull = frame.fullSentence.replace(/[.!?]+$/g, '').trim();
    question = {
      id: makeQId('vscr'),
      stepId: 0,
      stepTitle,
      inputMode: 'SCRAMBLE',
      tableLabel,
      dishName: target.english,
      englishPrompt: 'Unscramble the German sentence:',
      spanishPrompt: frame.fullEnglish || target.english,
      scrambleTokens: shuffleArray([...fullTokens]),
      correctAnswer: cleanFull,
      acceptedAlternatives: [frame.fullSentence, cleanFull],
      explanation: frame.explanation,
      featuredWordIds: [target.id],
      conceptKey: `de_vocab|${target.id}|scr`,
    };
  } else if (mode === 'FOUR_CHOICE' && distractorHeads.length >= 3) {
    question = {
      id: makeQId('v4c'),
      stepId: 0,
      stepTitle,
      inputMode: 'FOUR_CHOICE',
      tableLabel,
      dishName: target.english,
      isWordTranslation: isSingleWord,
      englishPrompt: frame.englishPrompt,
      spanishPrompt: frame.spanishPrompt,
      choices: dedupeChoices(frame.correctAnswer, distractorHeads),
      correctAnswer: frame.correctAnswer,
      acceptedAlternatives: frame.acceptedAlternatives,
      explanation: frame.explanation,
      featuredWordIds: [target.id],
      conceptKey: `de_vocab|${target.id}`,
    };
  } else {
    question = {
      id: makeQId('vcloze'),
      stepId: 0,
      stepTitle,
      inputMode: 'CLOZE',
      tableLabel,
      dishName: target.english,
      isWordTranslation: isSingleWord,
      englishPrompt: isSingleWord
        ? `Type the German word for "${target.english}".`
        : frame.englishPrompt,
      spanishPrompt: isSingleWord ? '___' : frame.spanishPrompt,
      correctAnswer: frame.correctAnswer,
      acceptedAlternatives: frame.acceptedAlternatives,
      explanation: frame.explanation,
      featuredWordIds: [target.id],
      conceptKey: `de_vocab|${target.id}`,
    };
  }

  return applyPracticeFilterTransform(question, filterMode);
}

export function buildDeVocabTicket(
  maxShift: number,
  focusShift: number | null,
  filterMode: PracticeFilterMode,
  isSingleWord = false,
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>,
  titleOverride?: string
): TicketQuestion {
  const focusPool = focusShift
    ? DE_ALMANAC_CATALOG.filter((w) => w.unlockShift === focusShift)
    : [];
  const allUnlocked = unlockedDeVocab(maxShift);
  const selectionPool = focusPool.length > 0 ? focusPool : allUnlocked;
  const target = selectDueCourseVocab(
    selectionPool,
    wordSrsById,
    discoveredWordIds,
    tracker,
    maxShift
  );
  return buildDeVocabTicketForTarget(
    target,
    allUnlocked,
    filterMode,
    isSingleWord,
    tableCtx,
    titleOverride
  );
}
