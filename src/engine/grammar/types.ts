import {
  AdjectiveEntry,
  InputMode,
  NounEntry,
  TicketQuestion,
  VerbEntry,
} from '../../types/game';
import { ShiftSessionTracker } from '../shiftSession';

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
