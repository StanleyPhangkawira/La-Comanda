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
  segmentJapaneseSentence,
  selectDueCourseVocab,
} from '../courseSessionHelpers';
import {
  JA_VOCAB_ENTRIES,
  JaVocabEntry,
  formatJaDisplay,
} from './jaVocabData';

function makeQId(prefix: string): string {
  return `ja_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function unlockedJaEntries(maxShift: number): JaVocabEntry[] {
  const pool = JA_VOCAB_ENTRIES.filter((e) => e.unlockShift <= maxShift);
  return pool.length >= 6 ? pool : JA_VOCAB_ENTRIES.slice(0, 12);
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

function isSameJaCategory(a: JaVocabEntry, b: JaVocabEntry): boolean {
  const bucket = (k: JaVocabEntry['kind']) => {
    if (k === 'i_adj' || k === 'na_adj') return 'adj';
    if (k === 'u_verb' || k === 'ru_verb' || k === 'irr_verb') return 'verb';
    return k;
  };
  return bucket(a.kind) === bucket(b.kind);
}

interface JaVocabFrame {
  englishPrompt: string;
  spanishPrompt: string;
  fullSentence: string;
  fullEnglish: string;
}

function buildContextualJaFrame(target: JaVocabEntry, isSingleWord: boolean): JaVocabFrame {
  const gloss = target.english.split('/')[0].trim();

  if (isSingleWord) {
    return {
      englishPrompt: `Choose the Japanese for "${target.english}".`,
      spanishPrompt: `"${target.english}"`,
      fullSentence: target.exampleJa || `これは${target.kanji}です。`,
      fullEnglish: target.exampleEn || `This is ${gloss}.`,
    };
  }

  if (target.kind === 'noun') {
    if (target.domain === 'food_drink') {
      const variants = [
        {
          en: `Order: "Please give me ${gloss}."`,
          ja: '___をください。',
          full: `${target.kanji}をください。`,
          fullEn: `Please give me ${gloss}.`,
        },
        {
          en: `Order: "${gloss}, please."`,
          ja: '___、お願いします。',
          full: `${target.kanji}、お願いします。`,
          fullEn: `${gloss}, please.`,
        },
      ];
      const v = pickRandom(variants);
      return {
        englishPrompt: v.en,
        spanishPrompt: v.ja,
        fullSentence: v.full,
        fullEnglish: v.fullEn,
      };
    }

    const isLiving =
      target.domain === 'family' || target.id === 'ja_n_inu' || target.id === 'ja_n_neko';
    if (isLiving) {
      return {
        englishPrompt: `Complete: "There is a ${gloss}."`,
        spanishPrompt: '___がいます。',
        fullSentence: `${target.kanji}がいます。`,
        fullEnglish: `There is a ${gloss}.`,
      };
    }

    return {
      englishPrompt: `Identify: "This is ${gloss}."`,
      spanishPrompt: 'これは___です。',
      fullSentence: `これは${target.kanji}です。`,
      fullEnglish: `This is ${gloss}.`,
    };
  }

  if (target.kind === 'i_adj' || target.kind === 'na_adj') {
    return {
      englishPrompt: `Describe: "It is very ${gloss}."`,
      spanishPrompt: 'とても___です。',
      fullSentence: `とても${target.kanji}です。`,
      fullEnglish: `It is very ${gloss}.`,
    };
  }

  if (target.kind === 'u_verb' || target.kind === 'ru_verb' || target.kind === 'irr_verb') {
    const bareVerb = gloss.replace(/^to\s+/i, '');
    return {
      englishPrompt: `Choose the Japanese verb for "to ${bareVerb}".`,
      spanishPrompt: `"to ${bareVerb}"`,
      fullSentence: target.exampleJa || `${target.kanji}ことができます。`,
      fullEnglish: target.exampleEn || `I can ${bareVerb}.`,
    };
  }

  // Phrase / greeting / pronoun / connector
  const exJa = target.exampleJa || '';
  const canBlank = exJa.length > target.kanji.length + 2 && exJa.includes(target.kanji);
  return {
    englishPrompt: canBlank
      ? `Complete "${target.english}": ${target.exampleEn || target.english}`
      : `How do you say "${target.english}" in Japanese?`,
    spanishPrompt: canBlank ? exJa.replace(target.kanji, '___') : `"${target.english}"`,
    fullSentence: exJa || `${target.kanji}。`,
    fullEnglish: target.exampleEn || target.english,
  };
}

export function buildJaVocabTicketForEntry(
  target: JaVocabEntry,
  allUnlocked: JaVocabEntry[],
  filterMode: PracticeFilterMode,
  isSingleWord = false,
  tableCtx?: TableGenerationContext,
  titleOverride?: string
): TicketQuestion {
  const sameTypePool = allUnlocked.filter(
    (e) => e.id !== target.id && isSameJaCategory(e, target)
  );
  const fallbackPool = allUnlocked.filter((e) => e.id !== target.id);
  const distractorChoices = pickNonEquivalentDistractors(
    target,
    sameTypePool,
    fallbackPool,
    (e) => formatJaDisplay(e),
    3
  );

  const displayTarget = formatJaDisplay(target);
  const tableLabel = resolveCourseTableLabel('テーブル', tableCtx, 1);
  const stepTitle = titleOverride || (isSingleWord ? 'Japanese Word Check' : 'Japanese Vocabulary');
  const frame = buildContextualJaFrame(target, isSingleWord);
  const chunks = segmentJapaneseSentence(frame.fullSentence);

  const allowedModes: InputMode[] =
    !isSingleWord && chunks.length >= 3
      ? ['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']
      : ['FOUR_CHOICE', 'CLOZE'];
  const mode = pickBaseMode(allowedModes, filterMode);

  let question: TicketQuestion;

  if (mode === 'SCRAMBLE' && chunks.length >= 3) {
    const cleanFull = frame.fullSentence.replace(/[。？！?!]+$/g, '');
    question = {
      id: makeQId('vscr'),
      stepId: 0,
      stepTitle,
      inputMode: 'SCRAMBLE',
      tableLabel,
      dishName: target.english,
      englishPrompt: 'Unscramble the Japanese sentence:',
      spanishPrompt: frame.fullEnglish,
      scrambleTokens: shuffleArray([...chunks]),
      correctAnswer: cleanFull,
      acceptedAlternatives: [frame.fullSentence, chunks.join(' '), target.romaji],
      explanation: `${displayTarget} [${target.romaji}] means "${target.english}".`,
      featuredWordIds: [target.id],
      conceptKey: `ja_vocab|${target.id}|scr`,
    };
  } else if (mode === 'FOUR_CHOICE' && distractorChoices.length >= 3) {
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
      choices: dedupeChoices(displayTarget, distractorChoices),
      correctAnswer: displayTarget,
      acceptedAlternatives: [target.kanji, target.kana, target.romaji, displayTarget],
      explanation: `${displayTarget} [${target.romaji}] means "${target.english}".`,
      featuredWordIds: [target.id],
      conceptKey: `ja_vocab|${target.id}`,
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
        ? `Type "${target.english}" in Japanese (romaji, kana, or kanji accepted).`
        : `${frame.englishPrompt} (romaji, kana, or kanji accepted)`,
      spanishPrompt: isSingleWord ? '___' : frame.spanishPrompt,
      correctAnswer: target.kanji,
      acceptedAlternatives: [target.kana, target.romaji, displayTarget],
      explanation: `${displayTarget} [${target.romaji}] means "${target.english}".`,
      featuredWordIds: [target.id],
      conceptKey: `ja_vocab|${target.id}`,
    };
  }

  if (filterMode === 'WRITING_CLOZE' && question.inputMode === 'CLOZE') {
    return question;
  }
  return applyPracticeFilterTransform(question, filterMode);
}

export function buildJaVocabTicket(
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
    ? JA_VOCAB_ENTRIES.filter((e) => e.unlockShift === focusShift)
    : [];
  const allUnlocked = unlockedJaEntries(maxShift);
  const selectionPool = focusPool.length > 0 ? focusPool : allUnlocked;
  const target = selectDueCourseVocab(
    selectionPool,
    wordSrsById,
    discoveredWordIds,
    tracker,
    maxShift
  );
  return buildJaVocabTicketForEntry(
    target,
    allUnlocked,
    filterMode,
    isSingleWord,
    tableCtx,
    titleOverride
  );
}

export function findJaEntryForVocabItem(item: VocabItem): JaVocabEntry | undefined {
  return JA_VOCAB_ENTRIES.find((e) => e.id === item.id);
}
