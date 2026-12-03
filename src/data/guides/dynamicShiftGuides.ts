import { LevelConfig, StepDefinition, VocabItem } from '../../types/game';
import { CURRICULUM_STEPS, WORLDS } from '../curriculum';
import { getLevelInWorld } from '../curriculum/worldScale';
import {
  HighlightRole,
  HighlightToken,
  ShiftMenuExample,
  ShiftVisualGuide,
  t,
  VisualRuleBlock,
} from './types';

const CONNECTOR_PATTERNS = [
  'a pesar de que',
  'el hecho de que',
  'antes de que',
  'no obstante',
  'por lo tanto',
  'mientras que',
  'en cambio',
  'es decir',
  'para que',
  'sin que',
  'lo que',
  'el que',
  'la que',
  'los que',
  'las que',
  'aunque',
  'ojalá',
  'cuyo',
  'cuya',
  'cuyos',
  'cuyas',
  'que',
  'si',
];

const STEM_AUX_WORDS = new Set([
  'había', 'habías', 'habíamos', 'habían',
  'habré', 'habrás', 'habrá', 'habremos', 'habrán',
  'habría', 'habrías', 'habríamos', 'habrían',
  'hubiera', 'hubieras', 'hubiéramos', 'hubieran',
  'fue', 'fueron', 'sido',
  'llevo', 'lleva', 'llevan', 'sigue', 'siguen', 'llegó', 'llegar',
]);

const PRONOUN_WORDS = new Set(['se', 'me', 'te', 'le', 'les', 'nos', 'lo', 'la', 'los', 'las']);

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const GRAMMAR_TOKEN_RE = new RegExp(
  `(?<![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])(${CONNECTOR_PATTERNS.map(escapeRegex).join('|')})(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])`,
  'gi'
);

export function buildTokensForSimpleSentence(text: string): HighlightToken[] {
  return [t(text, 'plain')];
}

/** Highlights high-signal connectors, auxiliaries, and pronouns so dynamic B1/B2 cards scan visually. */
export function highlightSpanishGrammar(text: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let lastIndex = 0;
  GRAMMAR_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  const pushWordRun = (segment: string) => {
    const parts = segment.split(/([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)/g);
    for (const part of parts) {
      if (!part) continue;
      const low = part.toLowerCase();
      let role: HighlightRole = 'plain';
      if (STEM_AUX_WORDS.has(low)) role = 'stem';
      else if (PRONOUN_WORDS.has(low) && part.length <= 3) role = 'pronoun';
      tokens.push(t(part, role));
    }
  };

  while ((match = GRAMMAR_TOKEN_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      pushWordRun(text.slice(lastIndex, match.index));
    }
    tokens.push(t(match[0], 'connector'));
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    pushWordRun(text.slice(lastIndex));
  }

  return tokens.length > 0 ? tokens : [t(text, 'plain')];
}

function getB1B2ReadingTip(stepNumber: number): string | undefined {
  if (stepNumber >= 53 && stepNumber <= 57) {
    return 'Spot the trigger + "que" first, then look for the flipped subjunctive vowel (-ar → -e, -er/-ir → -a).';
  }
  if (stepNumber >= 58 && stepNumber <= 61) {
    return 'Check the frame verb: "había" marks an earlier past, "se + verb" hides the actor, and reported speech shifts one tense back.';
  }
  if (stepNumber >= 62 && stepNumber <= 65) {
    return 'Look for "-ra" verbs after "si", "ojalá", or "aunque" to tell hypothetical wishes apart from real facts.';
  }
  if (stepNumber >= 66 && stepNumber <= 69) {
    return 'Read complex clauses in chunks: match "hubiera... habría" in 3rd conditionals and track what "lo que / cuyo" points back to.';
  }
  if (stepNumber >= 70 && stepNumber <= 72) {
    return 'Watch the nuance verb or discourse connector first — it signals contrast, duration, or sudden change before the main clause.';
  }
  return undefined;
}

/** Synthesizes a clean visual-first grammar guide for Steps 53..72 (or any step without bespoke cards). */
export function buildDynamicGrammarStepGuide(
  step: StepDefinition,
  level?: LevelConfig | null
): ShiftVisualGuide {
  const cleanTitle = level
    ? level.title.replace(/^Shift \d+\s*·\s*/i, '')
    : step.title;
  const examples = step.examples || [];

  const rules: VisualRuleBlock[] = [
    {
      headline: `${step.title} (${step.shortTag})`,
      detail: step.grammarRule || step.summary,
      transformations: examples.slice(0, 2).map((ex) => ({
        before: highlightSpanishGrammar(ex.es),
        english: ex.en,
      })),
    },
  ];

  if (examples.length >= 4) {
    rules.push({
      headline: 'In Context: Spot the Pattern Quickly',
      detail: step.summary,
      transformations: examples.slice(2, 4).map((ex) => ({
        before: highlightSpanishGrammar(ex.es),
        english: ex.en,
      })),
    });
  }

  const menuExamples: ShiftMenuExample[] = examples.slice(0, 4).map((ex) => ({
    es: highlightSpanishGrammar(ex.es),
    en: ex.en,
  }));

  return {
    title: cleanTitle,
    badge: step.shortTag,
    serverGreeting: `${step.summary} Scan the highlighted cues below before opening the doors!`,
    rules,
    menuExamples,
    tip: getB1B2ReadingTip(step.stepNumber),
  };
}

/** Builds a dedicated visual SRS Review guide for x8, x15, x24, and x30 Review shifts across all 384 shifts. */
export function buildSrsReviewGuide(
  level: LevelConfig,
  vocabItems: VocabItem[],
  stepGuides: Record<number, ShiftVisualGuide>
): ShiftVisualGuide {
  const shiftInWorld = getLevelInWorld(level.levelNumber);
  const world = WORLDS.find((w) => w.worldNumber === level.sector);
  const isGlobal = shiftInWorld >= 24;
  const isGauntlet = shiftInWorld >= 30;

  const badge = isGauntlet
    ? 'SRS Gauntlet · 70/30'
    : isGlobal
    ? 'Global Recall · 70/30'
    : shiftInWorld >= 15
    ? 'Act 1–2 SRS · 50/50'
    : 'Act 1 SRS · 50/50';

  const mixBefore = isGlobal ? '70% Earlier Worlds' : '50% Current World';
  const mixAfter = isGlobal ? '30% Current World' : '50% Recent Worlds';

  const rules: VisualRuleBlock[] = [
    {
      headline: isGauntlet
        ? 'Global SRS Gauntlet — Due Words First'
        : isGlobal
        ? 'Global Recall — Classic Worlds Return'
        : 'Spaced-Repetition Memory Check',
      detail: isGlobal
        ? 'Overdue and previously missed words across all unlocked worlds are prioritized automatically before Rush & Boss.'
        : `Refreshes overdue words from ${world?.title || `World ${level.sector}`} alongside recent worlds so nothing fades.`,
      transformations: [
        {
          before: [t(mixBefore, 'connector')],
          after: [t(mixAfter, 'article')],
          english: 'Automatic SRS pool balance for this checkpoint',
        },
        {
          before: [t('Missed / Overdue', 'stem')],
          after: [t('Served First', 'ending')],
          english: 'Clean answers stretch the interval; slips resurface next shift',
        },
      ],
    },
  ];

  const matchedSteps = level.legacySteps
    .map((n) => CURRICULUM_STEPS.find((s) => s.stepNumber === n))
    .filter((s): s is StepDefinition => Boolean(s));

  const sampleStep = matchedSteps[0];
  if (sampleStep) {
    const g = stepGuides[sampleStep.stepNumber];
    rules.push({
      headline: `Active Skill Carrier: ${sampleStep.title}`,
      detail: g?.rules[0]?.detail || sampleStep.grammarRule || sampleStep.summary,
      transformations: g?.rules[0]?.transformations.slice(0, 1) || [
        {
          before: highlightSpanishGrammar(sampleStep.examples[0]?.es || sampleStep.shortTag),
          english: sampleStep.examples[0]?.en || sampleStep.summary,
        },
      ],
    });
  }

  const menuExamples: ShiftMenuExample[] = vocabItems.slice(0, 4).map((item) => ({
    es: buildTokensForSimpleSentence(item.exampleEs),
    en: item.exampleEn,
    note: `${item.headword} = ${item.english}`,
  }));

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

  return {
    title: level.title.replace(/^Shift \d+\s*·\s*/i, ''),
    badge,
    serverGreeting: isGauntlet
      ? 'Final SRS Gauntlet before Rush & Boss! Your trickiest words from across the campaign are stepping back to the counter.'
      : isGlobal
      ? 'Global Recall service! Older worlds return alongside this world’s menu to lock vocabulary into long-term memory.'
      : 'Quick SRS memory check! Today’s orders resurface overdue words and recent favorites at a steady pace.',
    rules,
    menuExamples: menuExamples.slice(0, 4),
    tip: 'No need to memorize everything at once — every slip automatically comes back sooner until it sticks!',
  };
}
