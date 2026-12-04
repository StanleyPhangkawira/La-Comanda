import { VocabDomain } from '../../../types/game';

export interface DeNounEntry {
  id: string;
  singular: string;
  plural: string;
  gender: 'm' | 'f' | 'n';
  english: string;
  domain: VocabDomain;
  world: number;
  unlockShift: number;
}

export interface DeAdjEntry {
  id: string;
  base: string;
  english: string;
  domain: VocabDomain;
  world: number;
  unlockShift: number;
}

export interface DeVerbEntry {
  id: string;
  infinitive: string;
  english: string;
  present: Record<'ich' | 'du' | 'er' | 'wir' | 'ihr' | 'sie', string>;
  perfektAux: 'haben' | 'sein';
  participle: string;
  prateritum: string;
  separablePrefix: string;
  domain: VocabDomain;
  world: number;
  unlockShift: number;
}

export interface DePhraseEntry {
  id: string;
  german: string;
  english: string;
  domain: VocabDomain;
  world: number;
  unlockShift: number;
  exampleDe: string;
  exampleEn: string;
}
