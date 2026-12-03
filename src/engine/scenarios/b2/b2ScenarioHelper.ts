import { MessageBlankSpec } from '../../../types/game';
import { ScenarioBlueprint, shuffle } from '../types';

export interface B2BlankInput {
  correct: string;
  distractors: [string, string, string];
  explanation: string;
}

export function makeB2Cloze(
  id: string,
  minWorld: number,
  title: string,
  englishPrompt: string,
  messageSegments: [string, string, string, string],
  blanks: [B2BlankInput, B2BlankInput, B2BlankInput]
): ScenarioBlueprint {
  return {
    id,
    minWorld,
    build: () => {
      const builtBlanks: MessageBlankSpec[] = blanks.map((b, idx) => ({
        id: (`b${idx + 1}` as 'b1' | 'b2' | 'b3'),
        choices: shuffle([b.correct, ...b.distractors]),
        correctAnswer: b.correct,
        explanation: b.explanation,
      }));
      return {
        title,
        englishPrompt,
        messageSegments: [...messageSegments],
        messageBlanks: builtBlanks,
      };
    },
  };
}
