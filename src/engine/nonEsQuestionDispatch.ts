import { CourseId } from '../courses/activeCourse';
import { getLoadedDeCourse, getLoadedJaCourse } from '../courses/courseBundles';
import { getCourseVocabCatalog } from '../courses/courseRegistry';
import {
  dedupeChoices,
  pickNonEquivalentDistractors,
  segmentJapaneseSentence,
  stripBracketedHints,
} from '../courses/courseSessionHelpers';
import {
  AlmanacDrillInputMode,
  CustomerWeightTier,
  LevelConfig,
  PracticeFilterMode,
  TicketQuestion,
  TopicDefinition,
  WordSrsRecord,
} from '../types/game';
import { pickFreshId, ShiftSessionTracker, TableGenerationContext } from './shiftSession';
import { pickRandom, shuffleArray } from './spanishHelpers';
import { pickNonRepeatingQuestion } from './questionGeneratorHelpers';

export function tryGenerateNonEsVocabQuestion(
  activeCourse: CourseId,
  vocabShift: number,
  filterMode: PracticeFilterMode,
  discoveredWordIds: string[],
  tracker: ShiftSessionTracker | undefined,
  tableCtx: TableGenerationContext | undefined,
  effectiveSrs: Record<string, WordSrsRecord> | undefined
): TicketQuestion | null {
  if (activeCourse === 'de') {
    const bundle = getLoadedDeCourse();
    if (!bundle) return null;
    return pickNonRepeatingQuestion(
      `de_vocab_${vocabShift}`,
      () => {
        const question = bundle.buildVocabTicket(
          vocabShift,
          vocabShift,
          filterMode,
          false,
          discoveredWordIds,
          tracker,
          tableCtx,
          effectiveSrs
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }
  if (activeCourse === 'ja') {
    const bundle = getLoadedJaCourse();
    if (!bundle) return null;
    return pickNonRepeatingQuestion(
      `ja_vocab_${vocabShift}`,
      () => {
        const question = bundle.buildVocabTicket(
          vocabShift,
          vocabShift,
          filterMode,
          false,
          discoveredWordIds,
          tracker,
          tableCtx,
          effectiveSrs
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }
  return null;
}

export function tryGenerateNonEsWordTranslationQuestion(
  activeCourse: CourseId,
  maxShift: number,
  focusShift: number | null,
  filterMode: PracticeFilterMode,
  discoveredWordIds: string[],
  tracker: ShiftSessionTracker | undefined,
  effectiveSrs: Record<string, WordSrsRecord> | undefined
): TicketQuestion | null {
  if (activeCourse === 'de') {
    const bundle = getLoadedDeCourse();
    if (!bundle) return null;
    return pickNonRepeatingQuestion(
      `de_word_tr_${maxShift}`,
      () => {
        const question = bundle.buildVocabTicket(
          maxShift,
          focusShift,
          filterMode,
          true,
          discoveredWordIds,
          tracker,
          undefined,
          effectiveSrs
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }
  if (activeCourse === 'ja') {
    const bundle = getLoadedJaCourse();
    if (!bundle) return null;
    return pickNonRepeatingQuestion(
      `ja_word_tr_${maxShift}`,
      () => {
        const question = bundle.buildVocabTicket(
          maxShift,
          focusShift,
          filterMode,
          true,
          discoveredWordIds,
          tracker,
          undefined,
          effectiveSrs
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }
  return null;
}

export function tryGenerateNonEsTopicQuestion(
  activeCourse: CourseId,
  topic: TopicDefinition,
  filterMode: PracticeFilterMode,
  discoveredWordIds: string[],
  tracker: ShiftSessionTracker | undefined,
  tableCtx: TableGenerationContext | undefined,
  effectiveSrs: Record<string, WordSrsRecord> | undefined
): TicketQuestion | null {
  if (activeCourse === 'de') {
    const bundle = getLoadedDeCourse();
    if (!bundle) return null;
    return bundle.buildTopicTicket(
      topic,
      filterMode,
      discoveredWordIds,
      tracker,
      tableCtx,
      effectiveSrs
    );
  }
  if (activeCourse === 'ja') {
    const bundle = getLoadedJaCourse();
    if (!bundle) return null;
    return bundle.buildTopicTicket(
      topic,
      filterMode,
      discoveredWordIds,
      tracker,
      tableCtx,
      effectiveSrs
    );
  }
  return null;
}

export function generateNonEsAlmanacTranslationQuestion(
  activeCourse: Exclude<CourseId, 'es'>,
  wordIds: string[],
  inputMode: AlmanacDrillInputMode,
  tracker?: ShiftSessionTracker
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `almanac_${activeCourse}_${inputMode}`,
    () => {
      const catalog = getCourseVocabCatalog(activeCourse);
      const pool =
        wordIds.length > 0 ? catalog.filter((w) => wordIds.includes(w.id)) : catalog.slice(0, 16);
      const safePool = pool.length > 0 ? pool : catalog.slice(0, 12);
      const freshId = pickFreshId(
        safePool.map((w) => w.id),
        tracker
      );
      const target = (freshId && safePool.find((w) => w.id === freshId)) || pickRandom(safePool);
      const cleanEnglish = stripBracketedHints(target.english);
      const cleanExampleEn = stripBracketedHints(target.exampleEn);
      const langName = activeCourse === 'de' ? 'German' : 'Japanese';

      if (inputMode === 'WORD_BANK') {
        const sentence = (target.exampleEs || target.headword).trim();
        const tokens =
          activeCourse === 'ja'
            ? segmentJapaneseSentence(sentence)
            : sentence.replace(/[.!?]+$/g, '').split(/\s+/).filter(Boolean);
        if (tokens.length >= 2) {
          const cleanAnswer =
            activeCourse === 'ja' ? tokens.join('') : sentence.replace(/[.!?]+$/g, '').trim();
          const question: TicketQuestion = {
            id: `alm_${activeCourse}_${target.id}_${Date.now()}`,
            stepId: 0,
            stepTitle: `Almanac Word Bank (${langName})`,
            tableLabel: 'Almanac',
            dishName: cleanEnglish,
            inputMode: 'SCRAMBLE',
            answerLanguage: 'es',
            englishPrompt: `Unscramble the ${langName} sentence:`,
            spanishPrompt: cleanExampleEn || cleanEnglish,
            scrambleTokens: shuffleArray([...tokens]),
            correctAnswer: cleanAnswer,
            acceptedAlternatives: [sentence, tokens.join(' '), ...target.forms],
            explanation: `${target.headword} = ${target.english}. ${target.exampleEs} (${cleanExampleEn})`,
            featuredWordIds: [target.id],
            conceptKey: `almanac_${activeCourse}|${target.id}|wb`,
          };
          return { question, frameId: `alm_${activeCourse}_wb`, conceptId: target.id };
        }
      }

      if (inputMode === 'FILL_BLANKS' && target.exampleEs.includes(target.headword)) {
        const blanked = target.exampleEs.replace(target.headword, '___');
        const question: TicketQuestion = {
          id: `alm_${activeCourse}_${target.id}_${Date.now()}`,
          stepId: 0,
          stepTitle: `Almanac Fill Blanks (${langName})`,
          tableLabel: 'Almanac',
          dishName: cleanEnglish,
          inputMode: 'CLOZE',
          answerLanguage: 'es',
          englishPrompt: `Fill in "${cleanEnglish}": ${cleanExampleEn}`,
          spanishPrompt: blanked,
          correctAnswer: target.headword,
          acceptedAlternatives: target.forms,
          explanation: `${target.headword} = ${target.english}. ${target.exampleEs} (${cleanExampleEn})`,
          featuredWordIds: [target.id],
          conceptKey: `almanac_${activeCourse}|${target.id}|fb`,
        };
        return { question, frameId: `alm_${activeCourse}_fb`, conceptId: target.id };
      }

      const askToTarget = Math.random() < 0.5;
      const useCloze =
        inputMode === 'WRITING_CLOZE' ||
        inputMode === 'FILL_BLANKS' ||
        (inputMode === 'MIXED' && Math.random() < 0.4);
      const sameTypePool = catalog.filter(
        (w) => w.id !== target.id && w.wordType === target.wordType
      );
      const fallbackPool = catalog.filter((w) => w.id !== target.id);

      if (askToTarget) {
        const distractorHeads = pickNonEquivalentDistractors(
          target,
          sameTypePool,
          fallbackPool,
          (d) => d.headword,
          3
        );
        const choices = dedupeChoices(target.headword, distractorHeads);
        const question: TicketQuestion = {
          id: `alm_${activeCourse}_${target.id}_${Date.now()}`,
          stepId: 0,
          stepTitle: `Almanac Drill (${langName})`,
          tableLabel: 'Almanac',
          dishName: cleanEnglish,
          inputMode: useCloze ? 'CLOZE' : 'FOUR_CHOICE',
          answerLanguage: 'es',
          isWordTranslation: true,
          englishPrompt: `Translate into ${langName}: "${cleanEnglish}"`,
          spanishPrompt: useCloze ? `Translate: "${cleanEnglish}" → ___` : `"${cleanEnglish}"`,
          correctAnswer: target.headword,
          acceptedAlternatives: target.forms,
          choices: useCloze ? undefined : choices,
          explanation: `${target.headword} = ${target.english}. ${target.exampleEs} (${cleanExampleEn})`,
          featuredWordIds: [target.id],
          conceptKey: `almanac_${activeCourse}|${target.id}`,
        };
        return { question, frameId: `alm_${activeCourse}_to_target`, conceptId: target.id };
      }

      const distractorEnglish = pickNonEquivalentDistractors(
        target,
        sameTypePool,
        fallbackPool,
        (d) => stripBracketedHints(d.english),
        3
      );
      const choices = dedupeChoices(cleanEnglish, distractorEnglish);
      const question: TicketQuestion = {
        id: `alm_${activeCourse}_${target.id}_${Date.now()}`,
        stepId: 0,
        stepTitle: 'Almanac Drill (EN)',
        tableLabel: 'Almanac',
        dishName: target.headword,
        inputMode: useCloze ? 'CLOZE' : 'FOUR_CHOICE',
        answerLanguage: 'en',
        isWordTranslation: true,
        englishPrompt: `Translate into English: ${target.headword}`,
        spanishPrompt: target.headword,
        correctAnswer: cleanEnglish,
        choices: useCloze ? undefined : choices,
        explanation: `${target.headword} = ${target.english}. ${target.exampleEs} (${cleanExampleEn})`,
        featuredWordIds: [target.id],
        conceptKey: `almanac_${activeCourse}|${target.id}`,
      };
      return { question, frameId: `alm_${activeCourse}_to_en`, conceptId: target.id };
    },
    tracker
  );
}

export function tryGenerateNonEsMessageClozeQuestion(
  activeCourse: CourseId,
  shiftNumber: number,
  worldNumber: number,
  tracker?: ShiftSessionTracker
): TicketQuestion | null {
  if (activeCourse === 'de') {
    const bundle = getLoadedDeCourse();
    if (!bundle) return null;
    return pickNonRepeatingQuestion(
      `de_msg_w${worldNumber}_s${shiftNumber}`,
      () => {
        const question = bundle.buildMessageCloze(shiftNumber);
        return { question, conceptId: question.conceptKey };
      },
      tracker
    );
  }
  if (activeCourse === 'ja') {
    const bundle = getLoadedJaCourse();
    if (!bundle) return null;
    return pickNonRepeatingQuestion(
      `ja_msg_w${worldNumber}_s${shiftNumber}`,
      () => {
        const question = bundle.buildMessageCloze(shiftNumber);
        return { question, conceptId: question.conceptKey };
      },
      tracker
    );
  }
  return null;
}

export function tryGenerateNonEsLevelQuestion(
  activeCourse: CourseId,
  level: LevelConfig,
  stepId: number,
  filterMode: PracticeFilterMode,
  discoveredWordIds: string[],
  tracker: ShiftSessionTracker | undefined,
  tableCtx: TableGenerationContext | undefined,
  requestedWeight: CustomerWeightTier | undefined,
  wrongQuestions: TicketQuestion[],
  wordSrsById: Record<string, WordSrsRecord> | undefined
): TicketQuestion | null {
  if (activeCourse === 'de') {
    const bundle = getLoadedDeCourse();
    if (!bundle) return null;
    return bundle.generateQuestionForLevel(
      level,
      stepId,
      filterMode,
      discoveredWordIds,
      tracker,
      tableCtx,
      requestedWeight,
      wrongQuestions,
      wordSrsById
    );
  }
  if (activeCourse === 'ja') {
    const bundle = getLoadedJaCourse();
    if (!bundle) return null;
    return bundle.generateQuestionForLevel(
      level,
      stepId,
      filterMode,
      discoveredWordIds,
      tracker,
      tableCtx,
      requestedWeight,
      wrongQuestions,
      wordSrsById
    );
  }
  return null;
}
