import { InputMode } from '../../../types/game';
import { pickFreshId } from '../../shiftSession';
import { pickRandom, shuffleArray } from '../../spanishHelpers';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from '../types';

export interface B1TemplateItem {
  id: string;
  en: string;
  es: string;
  correct: string;
  binaryDistractor: string;
  distractors: [string, string, string];
  explanation: string;
  strictAccent?: boolean;
  allowedModes?: InputMode[];
}

export function buildB1TemplateStep(
  ctx: StepBuildContext,
  pools: Record<number, B1TemplateItem[]>
): StepBuildOutput | null {
  const pool = pools[ctx.stepId];
  if (!pool || pool.length === 0) return null;

  const pickedId = pickFreshId(
    pool.map((item) => item.id),
    ctx.tracker
  );
  const item = pool.find((entry) => entry.id === pickedId) || pickRandom(pool);
  const mode = ctx.chooseMode(item.allowedModes ?? ['FOUR_CHOICE', 'BINARY_TOGGLE', 'CLOZE']);
  const choices =
    mode === 'BINARY_TOGGLE'
      ? shuffleArray([item.correct, item.binaryDistractor])
      : uniqueFourChoices(item.correct, item.distractors);

  return {
    conceptId: item.id,
    frameId: `${item.id}_${mode}`,
    question: {
      id: ctx.qId,
      stepId: ctx.stepId,
      stepTitle: ctx.stepTitle,
      inputMode: mode,
      tableLabel: ctx.tableLabel,
      dishName: ctx.dishName,
      englishPrompt: item.en,
      spanishPrompt: item.es,
      choices,
      correctAnswer: item.correct,
      strictGrammaticalAccent: item.strictAccent,
      explanation: item.explanation,
    },
  };
}
