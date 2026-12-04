import { LevelConfig, StepDefinition, VocabItem } from '../../types/game';
import { ShiftVisualGuide, t } from '../../data/guides/types';
import { DE_STEPS } from './deCurriculum';
import { DE_ALMANAC_CATALOG } from './deVocabData';

export function getGermanVisualGuideForShift(params: {
  step: StepDefinition | null;
  topic?: { title: string; shortTag: string; situation: string; sector: number } | null;
  level: LevelConfig | null;
  vocabItems: VocabItem[];
  almanacTitle?: string | null;
}): ShiftVisualGuide {
  const { step, topic, level, vocabItems, almanacTitle } = params;
  const fallbackPool =
    vocabItems.length > 0
      ? vocabItems
      : DE_ALMANAC_CATALOG.filter((w) => !level || w.world === level.sector).slice(0, 6);
  const safeItems = fallbackPool.length > 0 ? fallbackPool : DE_ALMANAC_CATALOG.slice(0, 6);

  if (almanacTitle) {
    return {
      title: almanacTitle,
      badge: 'DE ↔ EN',
      serverGreeting:
        'Willkommen! Ready for a quick memory round? Translate cleanly between German and English straight from your Word Almanac!',
      rules: [
        {
          headline: 'Check noun genders (der / die / das) & umlauts',
          detail:
            'German nouns are always capitalized. Use the ä/ö/ü/ß buttons or type ae/oe/ue/ss when answering!',
          transformations: safeItems.slice(0, 2).map((item) => ({
            before: [t(item.headword, 'article')],
            after: [t(item.english, 'plain')],
            english: item.partOfSpeechLabel,
          })),
        },
      ],
      menuExamples: safeItems.slice(0, 4).map((item) => ({
        es: [t(item.exampleEs, 'plain')],
        en: item.exampleEn,
        note: `${item.headword} = ${item.english}`,
      })),
    };
  }

  if (topic) {
    const topicItems =
      vocabItems.length > 0
        ? vocabItems
        : DE_ALMANAC_CATALOG.filter((w) => w.world === topic.sector).slice(0, 6);
    const displayItems = topicItems.length > 0 ? topicItems : safeItems;
    return {
      title: topic.title,
      badge: `DE ↔ EN · ${topic.shortTag}`,
      serverGreeting: `Willkommen! Today's German café topic is "${topic.title}". ${topic.situation}`,
      rules: [
        {
          headline: 'Key German Phrases for Today’s Service',
          detail: topic.situation,
          transformations: displayItems.slice(0, 2).map((item) => ({
            before: [t(item.headword, 'stem')],
            after: [t(item.english, 'plain')],
            english: item.partOfSpeechLabel,
          })),
        },
      ],
      menuExamples: displayItems.slice(0, 4).map((item) => ({
        es: [t(item.exampleEs, 'plain')],
        en: item.exampleEn,
        note: `${item.headword} = ${item.english}`,
      })),
    };
  }

  const resolvedStep =
    step ??
    (level?.primaryStep ? DE_STEPS.find((s) => s.stepNumber === level.primaryStep) || null : null);

  if (level?.type === 'Review') {
    const reviewItems =
      vocabItems.length > 0
        ? vocabItems
        : DE_ALMANAC_CATALOG.filter((w) => w.unlockShift <= level.levelNumber).slice(-6);
    const items = reviewItems.length > 0 ? reviewItems : safeItems;
    return {
      title: level.title.replace(/^Shift \d+\s*·\s*/i, ''),
      badge: 'DE ↔ EN · Review',
      serverGreeting:
        'Willkommen! Time for a German recall shift — refresh due vocabulary, articles, and verb endings from earlier shifts.',
      rules: [
        {
          headline: 'Spaced-Repetition Recall (DE ↔ EN)',
          detail:
            'Watch noun gender (der/die/das), verb-second word order, and case endings across your unlocked German words.',
          transformations: items.slice(0, 2).map((item) => ({
            before: [t(item.headword, 'article')],
            after: [t(item.english, 'plain')],
            english: item.partOfSpeechLabel,
          })),
        },
      ],
      menuExamples: items.slice(0, 4).map((item) => ({
        es: [t(item.exampleEs, 'plain')],
        en: item.exampleEn,
        note: `${item.headword} = ${item.english}`,
      })),
    };
  }

  if (level?.type === 'Message') {
    const stepExamples = resolvedStep?.examples || [];
    return {
      title: level.title.replace(/^Shift \d+\s*·\s*/i, ''),
      badge: 'DE ↔ EN · Mini-Note',
      serverGreeting:
        'Willkommen! Guests are leaving multi-blank German notes today — read the whole note for case and verb clues before filling each blank!',
      rules: [
        {
          headline: resolvedStep ? resolvedStep.title : 'Multi-Blank German Notes',
          detail: resolvedStep
            ? resolvedStep.grammarRule
            : 'Match each blank to the sentence context: check subject pronouns, der/die/das articles, and V2 verb placement.',
          transformations:
            stepExamples.length > 0
              ? stepExamples.slice(0, 2).map((ex) => ({
                  before: [t(ex.es, 'stem')],
                  english: ex.en,
                }))
              : safeItems.slice(0, 2).map((item) => ({
                  before: [t(item.headword, 'stem')],
                  after: [t(item.english, 'plain')],
                  english: item.partOfSpeechLabel,
                })),
        },
      ],
      menuExamples:
        stepExamples.length > 0
          ? stepExamples.slice(0, 4).map((ex) => ({
              es: [t(ex.es, 'plain')],
              en: ex.en,
            }))
          : safeItems.slice(0, 4).map((item) => ({
              es: [t(item.exampleEs, 'plain')],
              en: item.exampleEn,
              note: `${item.headword} = ${item.english}`,
            })),
    };
  }

  if (level && (level.type === 'Boss' || level.type === 'Rush')) {
    const worldSteps = DE_STEPS.filter((s) => s.sector === level.sector);
    const bossExamples = worldSteps.flatMap((s) => s.examples).slice(0, 4);
    const isBoss = level.type === 'Boss';
    return {
      title: level.title.replace(/^Shift \d+\s*·\s*/i, ''),
      badge: isBoss ? 'DE ↔ EN · Boss' : 'DE ↔ EN · Rush',
      serverGreeting: isBoss
        ? `Willkommen! World ${level.sector} German Boss Service — combine every German recipe and word from this world!`
        : `Willkommen! Peak German Rush Wave — keep orders moving with fast DE ↔ EN recall!`,
      rules: [
        {
          headline: isBoss ? `World ${level.sector} German Synthesis` : 'High-Tempo German Service',
          detail:
            worldSteps.length > 0
              ? `Combines: ${worldSteps.map((s) => s.shortTag).slice(0, 4).join(' · ')}`
              : 'Combine your unlocked German vocabulary, articles, and sentence patterns under pressure.',
          transformations: safeItems.slice(0, 2).map((item) => ({
            before: [t(item.headword, 'article')],
            after: [t(item.english, 'plain')],
            english: item.partOfSpeechLabel,
          })),
        },
      ],
      menuExamples:
        bossExamples.length > 0
          ? bossExamples.map((ex) => ({ es: [t(ex.es, 'plain')], en: ex.en }))
          : safeItems.slice(0, 4).map((item) => ({
              es: [t(item.exampleEs, 'plain')],
              en: item.exampleEn,
              note: `${item.headword} = ${item.english}`,
            })),
    };
  }

  if (resolvedStep) {
    return {
      title: resolvedStep.title,
      badge: `DE ↔ EN · ${resolvedStep.shortTag}`,
      serverGreeting: `Willkommen! Today's German recipe is ${resolvedStep.title}. ${resolvedStep.summary}`,
      rules: [
        {
          headline: resolvedStep.title,
          detail: resolvedStep.grammarRule,
          transformations: resolvedStep.examples.slice(0, 2).map((ex) => ({
            before: [t(ex.es, 'stem')],
            english: ex.en,
          })),
        },
      ],
      menuExamples: resolvedStep.examples.map((ex) => ({
        es: [t(ex.es, 'plain')],
        en: ex.en,
      })),
    };
  }

  const cleanTitle = level ? level.title.replace(/^Shift \d+\s*·\s*/i, '') : 'German Shift Briefing';
  return {
    title: cleanTitle,
    badge: safeItems.length > 0 ? `DE ↔ EN · ${safeItems.length} Words` : 'DE ↔ EN',
    serverGreeting: `Willkommen! Review today's German vocabulary cards before opening service.`,
    rules: [
      {
        headline:
          level && level.levelNumber < 3
            ? 'Core German Café Words (Deutsch → English)'
            : 'Check each noun’s gender: der (m.) · die (f.) · das (n.)',
        detail:
          level && level.levelNumber < 3
            ? 'Focus on recognizing each German word first — articles (der/die/das) unlock in Shift 3!'
            : 'All German nouns are capitalized and belong to der, die, or das.',
        transformations: safeItems.slice(0, 2).map((item) => ({
          before: [t(item.headword, 'article')],
          after: [t(item.english, 'plain')],
          english: item.partOfSpeechLabel,
        })),
      },
    ],
    menuExamples: safeItems.slice(0, 4).map((item) => ({
      es: [t(item.exampleEs, 'plain')],
      en: item.exampleEn,
      note: `${item.headword} = ${item.english}`,
    })),
  };
}
