import { LevelConfig, StepDefinition, VocabItem } from '../../types/game';
import { ShiftVisualGuide, t } from '../../data/guides/types';
import { JA_STEPS } from './jaCurriculum';
import { JA_ALMANAC_CATALOG } from './jaVocabData';

export function getJapaneseVisualGuideForShift(params: {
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
      : JA_ALMANAC_CATALOG.filter((w) => !level || w.world === level.sector).slice(0, 6);
  const safeItems = fallbackPool.length > 0 ? fallbackPool : JA_ALMANAC_CATALOG.slice(0, 6);

  if (almanacTitle) {
    return {
      title: almanacTitle,
      badge: 'JA ↔ EN',
      serverGreeting:
        'いらっしゃいませ！Ready for a quick memory round? Translate cleanly between Japanese and English straight from your Word Almanac!',
      rules: [
        {
          headline: 'Romaji, Kana & Kanji Are All Accepted',
          detail:
            'Answer in romaji, hiragana, katakana, or kanji — and watch key particles like は, を, に, and で!',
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
        : JA_ALMANAC_CATALOG.filter((w) => w.world === topic.sector).slice(0, 6);
    const displayItems = topicItems.length > 0 ? topicItems : safeItems;
    return {
      title: topic.title,
      badge: `JA ↔ EN · ${topic.shortTag}`,
      serverGreeting: `いらっしゃいませ！Today's Japanese café topic is "${topic.title}". ${topic.situation}`,
      rules: [
        {
          headline: 'Key Japanese Expressions for Today’s Service',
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
    (level?.primaryStep ? JA_STEPS.find((s) => s.stepNumber === level.primaryStep) || null : null);

  if (level?.type === 'Review') {
    const reviewItems =
      vocabItems.length > 0
        ? vocabItems
        : JA_ALMANAC_CATALOG.filter((w) => w.unlockShift <= level.levelNumber).slice(-6);
    const items = reviewItems.length > 0 ? reviewItems : safeItems;
    return {
      title: level.title.replace(/^Shift \d+\s*·\s*/i, ''),
      badge: 'JA ↔ EN · Review',
      serverGreeting:
        'いらっしゃいませ！Time for a Japanese recall shift — refresh due vocabulary, particles, and polite endings from earlier shifts.',
      rules: [
        {
          headline: 'Spaced-Repetition Recall (JA ↔ EN)',
          detail:
            'Review readings, particles (は/が/を/に/で), and polite forms (です/ます) across your unlocked Japanese words.',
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
      badge: 'JA ↔ EN · Mini-Note',
      serverGreeting:
        'いらっしゃいませ！Guests are leaving multi-blank Japanese notes today — check the particles and verb endings around each blank!',
      rules: [
        {
          headline: resolvedStep ? resolvedStep.title : 'Multi-Blank Japanese Notes',
          detail: resolvedStep
            ? resolvedStep.grammarRule
            : 'Read the full Japanese sentence for topic markers (は/が), object markers (を), and polite endings before filling each blank.',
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
    const worldSteps = JA_STEPS.filter((s) => s.sector === level.sector);
    const bossExamples = worldSteps.flatMap((s) => s.examples).slice(0, 4);
    const isBoss = level.type === 'Boss';
    return {
      title: level.title.replace(/^Shift \d+\s*·\s*/i, ''),
      badge: isBoss ? 'JA ↔ EN · Boss' : 'JA ↔ EN · Rush',
      serverGreeting: isBoss
        ? `いらっしゃいませ！World ${level.sector} Japanese Boss Service — combine every pattern and word from this world!`
        : `いらっしゃいませ！Peak Japanese Rush Wave — keep orders flowing with crisp JA ↔ EN recall!`,
      rules: [
        {
          headline: isBoss ? `World ${level.sector} Japanese Synthesis` : 'High-Tempo Japanese Service',
          detail:
            worldSteps.length > 0
              ? `Combines: ${worldSteps.map((s) => s.shortTag).slice(0, 4).join(' · ')}`
              : 'Combine your unlocked Japanese vocabulary, particles, and sentence structures under rush-hour pace.',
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
      badge: `JA ↔ EN · ${resolvedStep.shortTag}`,
      serverGreeting: `いらっしゃいませ！Today's Japanese pattern is ${resolvedStep.title}. ${resolvedStep.summary}`,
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

  const cleanTitle = level ? level.title.replace(/^Shift \d+\s*·\s*/i, '') : 'Japanese Shift Briefing';
  return {
    title: cleanTitle,
    badge: safeItems.length > 0 ? `JA ↔ EN · ${safeItems.length} Words` : 'JA ↔ EN',
    serverGreeting: `いらっしゃいませ！Scan today's words (Kanji, Kana & Romaji) — you can type romaji, kana, or kanji!`,
    rules: [
      {
        headline: 'Romaji, Kana & Kanji Are All Accepted',
        detail: 'Type naturally in romaji (e.g. "mizu", "koohii") or switch to a Japanese keyboard anytime.',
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
