import { LevelConfig, StepDefinition, TopicDefinition, VocabItem } from '../types/game';
import { CURRICULUM_STEPS } from './curriculum';
import { defArt, indefArt } from '../engine/spanishHelpers';
import { ALL_NOUNS } from './vocabCatalog';
import {
  HighlightRole,
  HighlightToken,
  VisualTransformation,
  VisualRuleBlock,
  ShiftMenuExample,
  ShiftVisualGuide,
  t,
} from './guides/types';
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
import { WORLD_12_STEP_GUIDES, WORLD_12_CAPSTONE_GUIDE } from './guides/world12';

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

function buildTokensForSimpleSentence(text: string): HighlightToken[] {
  return [t(text, 'plain')];
}

function buildVocabShiftGuide(level: LevelConfig, vocabItems: VocabItem[]): ShiftVisualGuide {
  const nouns = vocabItems.filter((v) => v.wordType === 'noun');
  const verbs = vocabItems.filter((v) => v.wordType === 'verb');
  const adjs = vocabItems.filter((v) => v.wordType === 'adjective');
  const phrases = vocabItems.filter((v) => v.wordType === 'phrase');

  const rules: VisualRuleBlock[] = [];

  if (nouns.length > 0) {
    const nounMap = new Map(ALL_NOUNS.map((n) => [n.id, n]));
    const sampleA = nouns[0];
    const sampleB = nouns.find((n) => n.gender !== sampleA.gender) || nouns[1];
    const transformations: VisualTransformation[] = [sampleA, sampleB]
      .filter((x): x is VocabItem => Boolean(x))
      .map((item) => {
        const entry = nounMap.get(item.id);
        const def = entry ? defArt(entry) : item.gender === 'f' ? 'la' : 'el';
        const indef = entry ? indefArt(entry) : item.gender === 'f' ? 'una' : 'un';
        return {
          before: [t(`${def} `, 'article'), t(item.headword, 'plain')],
          after: [t(`${indef} `, 'article'), t(item.headword, 'plain')],
          english: `the ${item.english} · a ${item.english}`,
        };
      });
    rules.push({
      headline: 'Check each word’s team: "el" (masculine) vs. "la" (feminine)',
      detail:
        'Look at the first word in each card below! Remember whether each item goes on the "el / un" team or the "la / una" team.',
      transformations,
    });
  }

  if (adjs.length > 0) {
    const firstAdj = adjs[0];
    const hasFem = firstAdj.forms.length >= 2 && firstAdj.forms[1] !== firstAdj.forms[0];
    rules.push({
      headline: 'Describing words (adjectives) match the item they describe',
      detail:
        'Words ending in -o swap to -a for feminine items; words ending in -e or a consonant stay the same (invariable) in singular!',
      transformations: [
        {
          before: [t(firstAdj.forms[0] || firstAdj.headword, 'stem')],
          after: hasFem
            ? [t(firstAdj.forms[1] || firstAdj.headword, 'ending')]
            : [t(`${firstAdj.headword} (stays the same!)`, 'connector')],
          english: firstAdj.english,
        },
      ],
    });
  }

  if (verbs.length > 0) {
    const v = verbs[0];
    rules.push({
      headline: `Action words (verbs) in this shift: ${verbs
        .slice(0, 3)
        .map((x) => x.headword)
        .join(', ')}`,
      detail:
        'Tap any verb card on the next page to see how it changes for "I", "you", and "we"!',
      transformations: [
        {
          before: [t(v.headword, 'stem')],
          after: [t(v.exampleEs, 'plain')],
          english: `${v.english} — "${v.exampleEn}"`,
        },
      ],
    });
  }

  if (phrases.length > 0 && rules.length < 2) {
    const p1 = phrases[0];
    const p2 = phrases[1];
    rules.push({
      headline: 'Ready-to-serve expressions stay together as a unit',
      detail:
        'Watch for accent marks and word order in these everyday phrases—guests use them constantly!',
      transformations: [p1, p2]
        .filter((x): x is VocabItem => Boolean(x))
        .map((item) => ({
          before: [t(item.headword, 'connector')],
          after: [t(item.exampleEs, 'plain')],
          english: `${item.english} — "${item.exampleEn}"`,
        })),
    });
  }

  if (rules.length === 0) {
    rules.push({
      headline: 'Mix and match your new café words',
      detail:
        'Read each word card on the right page, tap to see all forms, and listen closely to what guests ask for!',
      transformations: vocabItems.slice(0, 2).map((item) => ({
        before: [t(item.headword, 'article')],
        after: [t(item.exampleEs, 'plain')],
        english: item.exampleEn,
      })),
    });
  }

  const menuExamples: ShiftMenuExample[] = vocabItems.slice(0, 4).map((item) => ({
    es: buildTokensForSimpleSentence(item.exampleEs),
    en: item.exampleEn,
    note: `${item.headword} = ${item.english}`,
  }));

  while (menuExamples.length < 4 && phrases.length > menuExamples.length) {
    const p = phrases[menuExamples.length];
    menuExamples.push({
      es: buildTokensForSimpleSentence(p.exampleEs),
      en: p.exampleEn,
    });
  }

  return {
    title: level.title.replace(/^Shift \d+\s*·\s*/i, ''),
    badge: `${vocabItems.length} New Words`,
    serverGreeting: `Welcome to ${level.title}! I gathered all ${vocabItems.length} new words you’ll hear from guests today—check the examples below, then browse the word cards!`,
    rules,
    menuExamples,
  };
}

function buildReviewSynthesisGuide(level: LevelConfig): ShiftVisualGuide {
  const stepNums = level.legacySteps;
  const matchedSteps = stepNums
    .map((n) => CURRICULUM_STEPS.find((s) => s.stepNumber === n))
    .filter((s): s is StepDefinition => Boolean(s));

  const pickedSteps = matchedSteps.slice(0, 3);
  const rules: VisualRuleBlock[] = pickedSteps.map((s) => {
    const g = STEP_VISUAL_GUIDES[s.stepNumber];
    const firstRule = g?.rules[0];
    return {
      headline: `Recipe #${s.stepNumber}: ${s.title}`,
      detail: firstRule?.detail || s.summary,
      transformations: firstRule?.transformations.slice(0, 2) || [
        {
          before: [t(s.examples[0]?.es || s.shortTag, 'stem')],
          english: s.examples[0]?.en || s.summary,
        },
      ],
    };
  });

  if (rules.length === 0) {
    if (level.sector === 12) {
      return WORLD_12_CAPSTONE_GUIDE;
    }
    rules.push({
      headline: 'Mix all your café skills cleanly',
      detail: 'Keep an eye on who is acting (subject), whether there is one or more (plural), and the time clue (past / now / future).',
      transformations: [
        {
          before: [t('el / la · un / una · soy / estoy', 'article')],
          english: 'match every piece to the guest’s request',
        },
      ],
    });
  }

  const menuExamples: ShiftMenuExample[] = [];
  for (const s of matchedSteps) {
    const g = STEP_VISUAL_GUIDES[s.stepNumber];
    if (g && g.menuExamples[0] && menuExamples.length < 4) {
      menuExamples.push(g.menuExamples[0]);
    }
  }
  let fallbackIdx = 0;
  while (menuExamples.length < 4 && matchedSteps.length > 0) {
    const s = matchedSteps[fallbackIdx % matchedSteps.length];
    const g = STEP_VISUAL_GUIDES[s.stepNumber];
    const candidate = g?.menuExamples[Math.floor(fallbackIdx / matchedSteps.length) + 1];
    if (candidate) {
      menuExamples.push(candidate);
    } else if (s.examples[0]) {
      menuExamples.push({
        es: buildTokensForSimpleSentence(s.examples[0].es),
        en: s.examples[0].en,
      });
    } else {
      break;
    }
    fallbackIdx++;
  }

  const isBoss = level.type === 'Boss';
  const isRush = level.type === 'Rush';

  return {
    title: level.title.replace(/^Shift \d+\s*·\s*/i, ''),
    badge: isBoss ? 'World Boss' : isRush ? 'Review Rush' : 'Mixed Practice',
    serverGreeting: isBoss
      ? `Big service ahead—it’s ${level.title}! Everything from this world comes together on the floor today. Here’s a quick warm-up before we unlock the doors!`
      : isRush
      ? `Heads up, it’s rush hour (${level.title})! Guests will mix and match everything you’ve practiced so far. Take a quick glance at your cheat-sheet:`
      : `Nice job reaching ${level.title}! Today’s tickets blend ${matchedSteps.length} skills together—spot the clues and you’ll breeze through!`,
    rules,
    menuExamples: menuExamples.slice(0, 4),
  };
}

export function getVisualGuideForShift(params: {
  step: StepDefinition | null;
  topic: TopicDefinition | null;
  level: LevelConfig | null;
  vocabItems: VocabItem[];
  almanacTitle?: string | null;
}): ShiftVisualGuide {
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

  if (step && STEP_VISUAL_GUIDES[step.stepNumber]) {
    const base = STEP_VISUAL_GUIDES[step.stepNumber];
    if (level && level.type === 'Message' && step.stepNumber === 40) {
      return {
        ...base,
        title: level.title.replace(/^Shift \d+\s*·\s*/i, ''),
        serverGreeting: `Let’s read some guest notes together! In ${level.title}, watch how ${level.subtitle.replace(/^Mini-Note #\d+:\s*/i, '')} fits naturally across 2–3 sentences.`,
      };
    }
    return base;
  }

  if (level && level.type === 'Vocab' && vocabItems.length > 0) {
    return buildVocabShiftGuide(level, vocabItems);
  }

  if (level) {
    return buildReviewSynthesisGuide(level);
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
