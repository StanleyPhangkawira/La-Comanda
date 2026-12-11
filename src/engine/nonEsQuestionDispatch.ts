import { CourseId } from '../courses/activeCourse';
import { getLoadedDeCourse, getLoadedJaCourse } from '../courses/courseBundles';
import { getCourseVocabCatalog } from '../courses/courseRegistry';
import { dedupeChoices } from '../courses/courseSessionHelpers';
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
import { pickRandom } from './spanishHelpers';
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
      const askToTarget = Math.random() < 0.5;
      const useCloze =
        inputMode === 'WRITING_CLOZE' || (inputMode === 'MIXED' && Math.random() < 0.4);
      const sameTypePool = catalog.filter(
        (w) => w.id !== target.id && w.wordType === target.wordType
      );
      const fallbackPool = catalog.filter((w) => w.id !== target.id);
      const distractorSource = sameTypePool.length >= 3 ? sameTypePool : fallbackPool;
      if (askToTarget) {
        const choices = dedupeChoices(
          target.headword,
          distractorSource.sort(() => Math.random() - 0.5).slice(0, 6).map((d) => d.headword)
        );
        const langName = activeCourse === 'de' ? 'German' : 'Japanese';
        const question: TicketQuestion = {
          id: `alm_${activeCourse}_${target.id}_${Date.now()}`,
          stepId: 0,
          stepTitle: `Almanac Drill (${langName})`,
          tableLabel: 'Almanac',
          dishName: target.english,
          inputMode: useCloze ? 'CLOZE' : 'FOUR_CHOICE',
          answerLanguage: 'es',
          isWordTranslation: true,
          englishPrompt: `Translate into ${langName}: "${target.english}"`,
          spanishPrompt: useCloze ? `Translate: "${target.english}" → ___` : `"${target.english}"`,
          correctAnswer: target.headword,
          acceptedAlternatives: target.forms,
          choices: useCloze ? undefined : choices,
          explanation: `${target.headword} = ${target.english}. ${target.exampleEs} (${target.exampleEn})`,
          featuredWordIds: [target.id],
          conceptKey: `almanac_${activeCourse}|${target.id}`,
        };
        return { question, frameId: `alm_${activeCourse}_to_target`, conceptId: target.id };
      }
      const choices = dedupeChoices(
        target.english,
        distractorSource.sort(() => Math.random() - 0.5).slice(0, 6).map((d) => d.english)
      );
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
        correctAnswer: target.english,
        choices: useCloze ? undefined : choices,
        explanation: `${target.headword} = ${target.english}. ${target.exampleEs} (${target.exampleEn})`,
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
