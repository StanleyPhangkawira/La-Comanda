import {
  AdjectiveEntry,
  InputMode,
  NounEntry,
  TicketQuestion,
  VerbEntry,
} from '../../types/game';
import { ShiftSessionTracker } from '../shiftSession';
import { shuffleArray } from '../spanishHelpers';

export function uniqueFourChoices(correct: string, candidates: string[]): string[] {
  const seen = new Set<string>([correct]);
  const list = [correct];
  for (const cand of candidates) {
    if (!cand || seen.has(cand)) continue;
    seen.add(cand);
    list.push(cand);
    if (list.length === 4) break;
  }
  return shuffleArray(list);
}

export interface StepBuildOutput {
  question: TicketQuestion;
  conceptId?: string;
  frameId?: string;
}

export interface StepBuildContext {
  qId: string;
  stepId: number;
  stepTitle: string;
  tableLabel: string;
  dishName: string;
  levelNumber: number;
  maxVocabShift: number;
  activeNouns: NounEntry[];
  activeAdjs: AdjectiveEntry[];
  activeVerbs: VerbEntry[];
  pickNoun: (pool: NounEntry[]) => NounEntry;
  pickVerb: (pool: VerbEntry[]) => VerbEntry;
  pickAdj: (pool: AdjectiveEntry[]) => AdjectiveEntry;
  chooseMode: (allowed: InputMode[]) => InputMode;
  tracker?: ShiftSessionTracker;
  discoveredWordIds: string[];
  wrongQuestions: TicketQuestion[];
}
