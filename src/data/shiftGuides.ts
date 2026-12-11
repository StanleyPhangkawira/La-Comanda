import { LevelConfig, StepDefinition, TopicDefinition, VocabItem } from '../types/game';
import { getActiveCourseId } from '../courses/activeCourse';
import { getLoadedDeCourse, getLoadedJaCourse } from '../courses/courseBundles';
import { CURRICULUM_STEPS } from './curriculum';
import {
  HighlightRole,
  HighlightToken,
  VisualTransformation,
  VisualRuleBlock,
  ShiftMenuExample,
  ShiftVisualGuide,
  t,
} from './guides/types';
import {
  buildDynamicGrammarStepGuide,
  buildSrsReviewGuide,
  buildTokensForSimpleSentence,
} from './guides/dynamicShiftGuides';
import {
  buildMessageShiftGuide,
  buildSynthesisShiftGuide,
  buildVocabShiftGuide,
} from './guides/dynamicShiftModeGuides';
import { WORLD_01_STEP_GUIDES } from './guides/world01';
import { WORLD_02_STEP_GUIDES } from './guides/world02';
import { WORLD_03_STEP_GUIDES } from './guides/world03';
import { WORLD_04_STEP_GUIDES } from './guides/world04';
import { WORLD_05_STEP_GUIDES } from './guides/world05';
import { WORLD_06_STEP_GUIDES } from './guides/world06';
import { WORLD_07_STEP_GUIDES } from './guides/world07';
import { WORLD_08_STEP_GUIDES } from './guides/world08';
import { WORLD_09_STEP_GUIDES } from './guides/world09';
import { WORLD_10_STEP_GUIDES } from './guides/world10';
import { WORLD_11_STEP_GUIDES } from './guides/world11';
import { WORLD_12_STEP_GUIDES } from './guides/world12';

export type {
  HighlightRole,
  HighlightToken,
  VisualTransformation,
  VisualRuleBlock,
  ShiftMenuExample,
  ShiftVisualGuide,
};

export const STEP_VISUAL_GUIDES: Record<number, ShiftVisualGuide> = {
  ...WORLD_01_STEP_GUIDES,
  ...WORLD_02_STEP_GUIDES,
  ...WORLD_03_STEP_GUIDES,
  ...WORLD_04_STEP_GUIDES,
  ...WORLD_05_STEP_GUIDES,
  ...WORLD_06_STEP_GUIDES,
  ...WORLD_07_STEP_GUIDES,
  ...WORLD_08_STEP_GUIDES,
  ...WORLD_09_STEP_GUIDES,
  ...WORLD_10_STEP_GUIDES,
  ...WORLD_11_STEP_GUIDES,
  ...WORLD_12_STEP_GUIDES,
};

export function getVisualGuideForShift(params: {
  step: StepDefinition | null;
  topic: TopicDefinition | null;
  level: LevelConfig | null;
  vocabItems: VocabItem[];
  almanacTitle?: string | null;
}): ShiftVisualGuide {
  const activeCourse = getActiveCourseId();
  if (activeCourse === 'de') {
    const bundle = getLoadedDeCourse();
    if (bundle) return bundle.getVisualGuideForShift(params);
  }
  if (activeCourse === 'ja') {
    const bundle = getLoadedJaCourse();
    if (bundle) return bundle.getVisualGuideForShift(params);
  }
  const { step, topic, level, vocabItems, almanacTitle } = params;

  if (almanacTitle) {
    return {
      title: almanacTitle,
      badge: 'ES ↔ EN',
      serverGreeting:
        'Ready for a quick memory round? Today’s guests will order straight from your Word Almanac—translate cleanly from Spanish to English and back!',
      rules: [
        {
          headline: 'Quick check on gender & verb base forms',
          detail:
            'When translating into Spanish, remember whether a naming word takes el/la, and check any accent marks with the accent buttons!',
          transformations: vocabItems.slice(0, 2).map((item) => ({
            before: [t(item.headword, 'article')],
            after: [t(item.english, 'plain')],
            english: item.partOfSpeechLabel,
          })),
        },
      ],
      menuExamples: vocabItems.slice(0, 4).map((item) => ({
        es: buildTokensForSimpleSentence(item.exampleEs),
        en: item.exampleEn,
      })),
    };
  }

  if (topic) {
    const dialogues = topic.sampleDialogues;
    return {
      title: topic.title,
      badge: topic.shortTag,
      serverGreeting: `Let’s practice real-life conversation for "${topic.title}"! Here’s what guests will talk about today and 4 go-to phrases you can use right away.`,
      rules: [
        {
          headline: 'Today’s Café Situation',
          detail: topic.situation,
          transformations: dialogues.slice(0, 2).map((d) => ({
            before: [t(d.es, 'stem')],
            english: d.en,
          })),
        },
      ],
      menuExamples: dialogues.slice(0, 4).map((d) => ({
        es: buildTokensForSimpleSentence(d.es),
        en: d.en,
      })),
    };
  }

  const resolvedStep =
    step ??
    (level?.primaryStep
      ? CURRICULUM_STEPS.find((s) => s.stepNumber === level.primaryStep) || null
      : null);

  if (level?.type === 'Review') {
    return buildSrsReviewGuide(level, vocabItems, STEP_VISUAL_GUIDES);
  }

  if (level?.type === 'Message') {
    return buildMessageShiftGuide(level, resolvedStep, STEP_VISUAL_GUIDES);
  }

  if (level && (level.type === 'Boss' || level.type === 'Rush')) {
    return buildSynthesisShiftGuide(level, STEP_VISUAL_GUIDES);
  }

  if (resolvedStep) {
    const bespoke = STEP_VISUAL_GUIDES[resolvedStep.stepNumber];
    if (bespoke) {
      return bespoke;
    }
    return buildDynamicGrammarStepGuide(resolvedStep, level);
  }

  if (level && level.type === 'Vocab') {
    return buildVocabShiftGuide(level, vocabItems);
  }

  if (level) {
    return buildSynthesisShiftGuide(level, STEP_VISUAL_GUIDES);
  }

  return {
    title: 'Shift Briefing',
    badge: `${vocabItems.length} Words`,
    serverGreeting:
      'Take a quick look at today’s vocabulary and menu examples—whenever you’re ready, hit Open Service!',
    rules: [],
    menuExamples: vocabItems.slice(0, 4).map((item) => ({
      es: buildTokensForSimpleSentence(item.exampleEs),
      en: item.exampleEn,
    })),
  };
}
