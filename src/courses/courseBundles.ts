import type { LevelConfig, StepDefinition, VocabItem, WorldConfig } from '../types/game';
import type { CourseId } from './activeCourse';
import type { DeVerbEntry } from './de/deVocabData';
import type * as DeQuestionEngine from './de/deQuestionEngine';
import type * as JaQuestionEngine from './ja/jaQuestionEngine';
import type { normalizeJapaneseForCompare } from './ja/jaRomaji';

export interface DeCourseBundle {
  levels: LevelConfig[];
  worlds: WorldConfig[];
  steps: StepDefinition[];
  almanacCatalog: VocabItem[];
  vocabById: Record<string, VocabItem>;
  verbs: DeVerbEntry[];
  buildVocabTicket: typeof DeQuestionEngine.buildDeVocabTicket;
  buildTopicTicket: typeof DeQuestionEngine.buildDeTopicTicket;
  buildMessageCloze: typeof DeQuestionEngine.buildDeMessageCloze;
  generateQuestionForLevel: typeof DeQuestionEngine.generateGermanQuestionForLevel;
  generateQuestionForStep: typeof DeQuestionEngine.generateGermanQuestionForStep;
  getVisualGuideForShift: typeof DeQuestionEngine.getGermanVisualGuideForShift;
}

export interface JaCourseBundle {
  levels: LevelConfig[];
  worlds: WorldConfig[];
  steps: StepDefinition[];
  almanacCatalog: VocabItem[];
  vocabById: Record<string, VocabItem>;
  buildVocabTicket: typeof JaQuestionEngine.buildJaVocabTicket;
  buildTopicTicket: typeof JaQuestionEngine.buildJaTopicTicket;
  buildMessageCloze: typeof JaQuestionEngine.buildJaMessageCloze;
  generateQuestionForLevel: typeof JaQuestionEngine.generateJapaneseQuestionForLevel;
  generateQuestionForStep: typeof JaQuestionEngine.generateJapaneseQuestionForStep;
  getVisualGuideForShift: typeof JaQuestionEngine.getJapaneseVisualGuideForShift;
  normalizeJapaneseForCompare: typeof normalizeJapaneseForCompare;
}

let deBundle: DeCourseBundle | null = null;
let jaBundle: JaCourseBundle | null = null;
let deLoadingPromise: Promise<void> | null = null;
let jaLoadingPromise: Promise<void> | null = null;

export function getLoadedDeCourse(): DeCourseBundle | null {
  return deBundle;
}

export function getLoadedJaCourse(): JaCourseBundle | null {
  return jaBundle;
}

export function isCourseLoaded(courseId: CourseId): boolean {
  if (courseId === 'es') return true;
  if (courseId === 'de') return deBundle !== null;
  if (courseId === 'ja') return jaBundle !== null;
  return true;
}

/**
 * Dynamically loads and registers non-default language courses (`de`, `ja`) on demand
 * so inactive curricula and vocab databases are excluded from initial app startup.
 */
export function ensureCourseLoaded(courseId: CourseId): Promise<void> {
  if (courseId === 'es') return Promise.resolve();

  if (courseId === 'de') {
    if (deBundle) return Promise.resolve();
    if (!deLoadingPromise) {
      deLoadingPromise = Promise.all([
        import('./de/deCurriculum'),
        import('./de/deVocabData'),
        import('./de/deQuestionEngine'),
      ])
        .then(([curr, vocab, engine]) => {
          deBundle = {
            levels: curr.DE_LEVELS,
            worlds: curr.DE_WORLDS,
            steps: curr.DE_STEPS,
            almanacCatalog: vocab.DE_ALMANAC_CATALOG,
            vocabById: vocab.DE_VOCAB_BY_ID,
            verbs: vocab.DE_VERBS,
            buildVocabTicket: engine.buildDeVocabTicket,
            buildTopicTicket: engine.buildDeTopicTicket,
            buildMessageCloze: engine.buildDeMessageCloze,
            generateQuestionForLevel: engine.generateGermanQuestionForLevel,
            generateQuestionForStep: engine.generateGermanQuestionForStep,
            getVisualGuideForShift: engine.getGermanVisualGuideForShift,
          };
        })
        .catch((err) => {
          deLoadingPromise = null;
          throw err;
        });
    }
    return deLoadingPromise;
  }

  if (courseId === 'ja') {
    if (jaBundle) return Promise.resolve();
    if (!jaLoadingPromise) {
      jaLoadingPromise = Promise.all([
        import('./ja/jaCurriculum'),
        import('./ja/jaVocabData'),
        import('./ja/jaQuestionEngine'),
        import('./ja/jaRomaji'),
      ])
        .then(([curr, vocab, engine, romaji]) => {
          jaBundle = {
            levels: curr.JA_LEVELS,
            worlds: curr.JA_WORLDS,
            steps: curr.JA_STEPS,
            almanacCatalog: vocab.JA_ALMANAC_CATALOG,
            vocabById: vocab.JA_VOCAB_BY_ID,
            buildVocabTicket: engine.buildJaVocabTicket,
            buildTopicTicket: engine.buildJaTopicTicket,
            buildMessageCloze: engine.buildJaMessageCloze,
            generateQuestionForLevel: engine.generateJapaneseQuestionForLevel,
            generateQuestionForStep: engine.generateJapaneseQuestionForStep,
            getVisualGuideForShift: engine.getJapaneseVisualGuideForShift,
            normalizeJapaneseForCompare: romaji.normalizeJapaneseForCompare,
          };
        })
        .catch((err) => {
          jaLoadingPromise = null;
          throw err;
        });
    }
    return jaLoadingPromise;
  }

  return Promise.resolve();
}
