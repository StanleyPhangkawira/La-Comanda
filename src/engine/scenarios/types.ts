import { MessageBlankSpec } from '../../types/game';

export interface ModularMessageResult {
  frameId: string;
  title: string;
  englishPrompt: string;
  messageSegments: string[];
  messageBlanks: MessageBlankSpec[];
}

export interface ScenarioBlueprint {
  id: string;
  minWorld: number;
  maxWorld?: number;
  build: () => Omit<ModularMessageResult, 'frameId'>;
}

export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
