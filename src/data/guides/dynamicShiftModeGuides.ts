import { LevelConfig, StepDefinition, VocabItem } from '../../types/game';
import { defArt, indefArt } from '../../engine/spanishHelpers';
import { isStepUnlocked } from '../../engine/vocab/frameUnlockHelpers';
import { CURRICULUM_STEPS } from '../curriculum';
import { isMidWorldBoss } from '../curriculum/worldScale';
import { ALL_NOUNS } from '../vocabCatalog';
import {
  buildDynamicGrammarStepGuide,
  buildTokensForSimpleSentence,
  highlightSpanishGrammar,
} from './dynamicShiftGuides';
import {
  ShiftMenuExample,
  ShiftVisualGuide,
  t,
  VisualRuleBlock,
  VisualTransformation,
} from './types';
import { WORLD_12_CAPSTONE_GUIDE } from './world12';

/** Builds a visual-first Vocab shift guide for any of the 384 shifts. */
export function buildVocabShiftGuide(level: LevelConfig, vocabItems: VocabItem[]): ShiftVisualGuide {
  const nouns = vocabItems.filter((v) => v.wordType === 'noun');
  const verbs = vocabItems.filter((v) => v.wordType === 'verb');
  const adjs = vocabItems.filter((v) => v.wordType === 'adjective');
  const phrases = vocabItems.filter((v) => v.wordType === 'phrase');
  const rules: VisualRuleBlock[] = [];

  const articlesUnlocked = isStepUnlocked(1, level.levelNumber);
  const indefUnlocked = isStepUnlocked(2, level.levelNumber);
  const adjAgreementUnlocked = isStepUnlocked(3, level.levelNumber);

  if (nouns.length > 0) {
    if (!articlesUnlocked) {
      rules.push({
        headline: 'Spot today’s café words (Spanish → English)',
        detail: 'Focus on recognizing each new word first — gender articles (el / la) arrive in Shift 3!',
        transformations: nouns.slice(0, 2).map((item) => ({
          before: [t(item.headword, 'article')],
          after: [t(item.english, 'plain')],
          english: 'Core café vocabulary',
        })),
      });
    } else {
      const nounMap = new Map(ALL_NOUNS.map((n) => [n.id, n]));
      const sampleA = nouns[0];
      const sampleB = nouns.find((n) => n.gender !== sampleA.gender) || nouns[1];
      const transformations: VisualTransformation[] = [sampleA, sampleB]
        .filter((x): x is VocabItem => Boolean(x))
        .map((item) => {
          const entry = nounMap.get(item.id);
          const def = entry ? defArt(entry) : item.gender === 'f' ? 'la' : 'el';
          const indef = entry ? indefArt(entry) : item.gender === 'f' ? 'una' : 'un';
          return indefUnlocked
            ? {
                before: [t(`${def} `, 'article'), t(item.headword, 'plain')],
                after: [t(`${indef} `, 'article'), t(item.headword, 'plain')],
                english: `the ${item.english} · a ${item.english}`,
              }
            : {
                before: [t(`${def} `, 'article'), t(item.headword, 'plain')],
                english: `the ${item.english}`,
              };
        });
      rules.push({
        headline: 'Check each noun’s team: "el" (m.) vs. "la" (f.)',
        detail: 'Scan the article on every card below to lock in gender right away.',
        transformations,
      });
    }
  }

  if (adjs.length > 0 && adjAgreementUnlocked) {
    const firstAdj = adjs[0];
    const hasFem = firstAdj.forms.length >= 2 && firstAdj.forms[1] !== firstAdj.forms[0];
    rules.push({
      headline: 'Adjectives match gender & number',
      detail: 'Words ending in -o swap to -a for feminine nouns; -e and consonant endings stay invariable in singular.',
      transformations: [
        {
          before: [t(firstAdj.forms[0] || firstAdj.headword, 'stem')],
          after: hasFem
            ? [t(firstAdj.forms[1] || firstAdj.headword, 'ending')]
            : [t(`${firstAdj.headword} (invariable)`, 'connector')],
          english: firstAdj.english,
        },
      ],
    });
  }

  if (verbs.length > 0) {
    const v = verbs[0];
    rules.push({
      headline: `Key verbs: ${verbs.slice(0, 3).map((x) => x.headword).join(', ')}`,
      detail: 'Tap any verb card on the next page to preview present, past, and stem forms.',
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
    rules.push({
      headline: 'Useful expressions travel as a single chunk',
      detail: 'Watch accent marks and word order — guests drop these into natural speech constantly.',
      transformations: phrases.slice(0, 2).map((item) => ({
        before: [t(item.headword, 'connector')],
        after: [t(item.exampleEs, 'plain')],
        english: `${item.english} — "${item.exampleEn}"`,
      })),
    });
  }

  if (rules.length === 0) {
    rules.push({
      headline: 'Scan your fresh vocabulary cards',
      detail: 'Browse the word cards on the right page and watch for gender, verb stems, and context clues.',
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

  return {
    title: level.title.replace(/^Shift \d+\s*·\s*/i, ''),
    badge: vocabItems.length > 0 ? `${vocabItems.length} New Words` : 'Vocab Shift',
    serverGreeting:
      vocabItems.length > 0
        ? `Welcome to ${level.title}! I gathered all ${vocabItems.length} new words you’ll hear today — check the examples, then flip through the cards!`
        : `Fresh vocabulary service for ${level.title}! Spot context clues and keep orders moving cleanly.`,
    rules,
    menuExamples,
  };
}

/** Builds a Message shift guide for A2 notes (Step 40) and B1/B2 notes (Steps 53..72). */
export function buildMessageShiftGuide(
  level: LevelConfig,
  step: StepDefinition | null,
  stepGuides: Record<number, ShiftVisualGuide>
): ShiftVisualGuide {
  const cleanTitle = level.title.replace(/^Shift \d+\s*·\s*/i, '');
  const cleanSub = level.subtitle.replace(/^Mini-Note #\d+:\s*/i, '');

  if (step && step.stepNumber === 40 && level.sector === 1) {
    return {
      title: cleanTitle,
      badge: 'A1 Mini-Notes',
      serverGreeting: `Let’s read some café notes together! In ${level.title}, watch how ${cleanSub} connects across 2–3 short sentences.`,
      rules: [
        {
          headline: 'Read the Whole Note Before Picking a Blank',
          detail: 'Match gender (el/la, un/una), singular vs. plural, and adjective endings across sentences [1], [2], and [3].',
          transformations: [
            {
              before: [t('Quiero '), t('un', 'article'), t(' café '), t('caliente', 'ending'), t('.')],
              after: [t('También '), t('una', 'article'), t(' tostada '), t('rica', 'ending'), t('.')],
              english: 'Match article + adjective gender across each sentence.',
            },
          ],
        },
      ],
      menuExamples: [
        { es: [t('¡Hola! Quiero '), t('un', 'article'), t(' café con leche y '), t('una', 'article'), t(' tostada.')], en: 'Hello! I want a coffee with milk and a piece of toast.' },
        { es: [t('El', 'article'), t(' té está '), t('caliente', 'ending'), t(', pero '), t('el', 'article'), t(' agua está '), t('fría', 'ending'), t('.')], en: 'The tea is hot, but the water is cold.' },
        { es: [t('Necesitamos '), t('dos', 'connector'), t(' mesas '), t('grandes', 'ending'), t(' por favor.')], en: 'We need two big tables, please.' },
        { es: [t('Los', 'article'), t(' churros son '), t('deliciosos', 'ending'), t(' y muy '), t('frescos', 'ending'), t('.')], en: 'The churros are delicious and very fresh.' },
      ],
    };
  }

  if (step && step.stepNumber === 40 && stepGuides[40]) {
    return {
      ...stepGuides[40],
      title: cleanTitle,
      serverGreeting: `Let’s read some guest notes together! In ${level.title}, watch how ${cleanSub} fits naturally across 2–3 sentences.`,
    };
  }

  const rules: VisualRuleBlock[] = [
    {
      headline: 'Read the Whole Note Before Picking a Blank',
      detail: 'Spot who is speaking, the time frame, and connectors linking sentences [1], [2], and [3].',
      transformations: [
        {
          before: [t('[1] Trigger / Time', 'connector')],
          after: [t('[2] Verb / Pronoun', 'stem'), t(' → [3] Agreement', 'ending')],
          english: 'Clues in one sentence unlock the next blank',
        },
      ],
    },
  ];

  const menuExamples: ShiftMenuExample[] = [];
  if (step) {
    const dynamicStep = stepGuides[step.stepNumber] || buildDynamicGrammarStepGuide(step, level);
    if (dynamicStep.rules[0]) rules.push(dynamicStep.rules[0]);
    menuExamples.push(...dynamicStep.menuExamples.slice(0, 4));
  } else if (stepGuides[40]) {
    menuExamples.push(...stepGuides[40].menuExamples.slice(0, 4));
  }

  return {
    title: cleanTitle,
    badge: step ? `Note · ${step.shortTag}` : 'Mini-Note Tickets',
    serverGreeting: `Guests are sending multi-blank Spanish notes today! Watch how ${cleanSub || 'tense and connectors'} flow across each message.`,
    rules,
    menuExamples,
  };
}

/** Builds a Boss (Mid-Boss x16 / World Boss x32), Rush, or mixed synthesis guide across all 384 shifts. */
export function buildSynthesisShiftGuide(
  level: LevelConfig,
  stepGuides: Record<number, ShiftVisualGuide>
): ShiftVisualGuide {
  const stepIds = Array.from(
    new Set([
      ...(level.primaryStep ? [level.primaryStep] : []),
      ...level.legacySteps,
    ])
  );
  const matchedSteps = stepIds
    .map((n) => CURRICULUM_STEPS.find((s) => s.stepNumber === n))
    .filter((s): s is StepDefinition => Boolean(s));

  const rules: VisualRuleBlock[] = matchedSteps.slice(0, 3).map((s) => {
    const g = stepGuides[s.stepNumber];
    const firstRule = g?.rules[0];
    return {
      headline: `Recipe #${s.stepNumber}: ${s.title}`,
      detail: firstRule?.detail || s.grammarRule || s.summary,
      transformations: firstRule?.transformations.slice(0, 2) || [
        {
          before: highlightSpanishGrammar(s.examples[0]?.es || s.shortTag),
          english: s.examples[0]?.en || s.summary,
        },
      ],
    };
  });

  if (rules.length === 0) {
    if (level.sector === 12) return WORLD_12_CAPSTONE_GUIDE;
    rules.push({
      headline: 'Blend All World Skills Cleanly',
      detail: 'Spot who is acting, check singular vs. plural, and read tense or mood cues before answering.',
      transformations: [
        {
          before: [t('Time / Mood Cue', 'connector')],
          after: [t('Verb + Agreement', 'ending')],
          english: 'Match every clue to the guest’s order',
        },
      ],
    });
  }

  const menuExamples: ShiftMenuExample[] = [];
  for (const s of matchedSteps) {
    if (menuExamples.length >= 4) break;
    const g = stepGuides[s.stepNumber];
    if (g?.menuExamples[0]) {
      menuExamples.push(g.menuExamples[0]);
    } else if (s.examples[0]) {
      menuExamples.push({
        es: highlightSpanishGrammar(s.examples[0].es),
        en: s.examples[0].en,
      });
    }
  }

  let fallbackIdx = 0;
  while (menuExamples.length < 4 && matchedSteps.length > 0) {
    const s = matchedSteps[fallbackIdx % matchedSteps.length];
    const g = stepGuides[s.stepNumber];
    const offset = Math.floor(fallbackIdx / matchedSteps.length) + 1;
    const candidate = g?.menuExamples[offset];
    if (candidate) {
      menuExamples.push(candidate);
    } else if (s.examples[offset]) {
      menuExamples.push({
        es: highlightSpanishGrammar(s.examples[offset].es),
        en: s.examples[offset].en,
      });
    } else {
      break;
    }
    fallbackIdx++;
  }

  const isBoss = level.type === 'Boss';
  const isMidBoss = isBoss && isMidWorldBoss(level.levelNumber);
  const isRush = level.type === 'Rush';

  return {
    title: level.title.replace(/^Shift \d+\s*·\s*/i, ''),
    badge: isMidBoss ? 'Mid-World Boss' : isBoss ? 'World Boss' : isRush ? 'Review Rush' : 'Mixed Practice',
    serverGreeting: isMidBoss
      ? `Mid-World Boss service (${level.title})! Acts 1–2 recipes and vocabulary team up for a lively checkpoint.`
      : isBoss
      ? `Big service ahead — it’s ${level.title}! Everything from this world comes together on the floor today.`
      : isRush
      ? `Heads up, it’s rush hour (${level.title})! Guests mix everything from this world at peak pace.`
      : `Today’s tickets blend ${matchedSteps.length} skills together — spot the cues and breeze through!`,
    rules,
    menuExamples: menuExamples.slice(0, 4),
  };
}
