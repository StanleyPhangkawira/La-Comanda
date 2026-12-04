import { VocabDomain } from '../../../types/game';
import { getShiftNumber } from '../../../data/curriculum/worldScale';

export type JaWordKind =
  | 'noun'
  | 'i_adj'
  | 'na_adj'
  | 'u_verb'
  | 'ru_verb'
  | 'irr_verb'
  | 'phrase';

export interface JaVocabEntry {
  id: string;
  kind: JaWordKind;
  kanji: string;
  kana: string;
  romaji: string;
  english: string;
  domain: VocabDomain;
  world: number;
  unlockShift: number;
  exampleJa?: string;
  exampleEn?: string;
}

export type JaVocabTuple = readonly [
  id: string,
  kind: JaWordKind,
  kanji: string,
  kana: string,
  romaji: string,
  english: string,
  domain: VocabDomain,
  world: number,
  levelInWorld: number,
  exampleJa?: string,
  exampleEn?: string,
];

export function expandJaVocabTuples(
  tuples: ReadonlyArray<JaVocabTuple>
): JaVocabEntry[] {
  return tuples.map(
    ([
      id,
      kind,
      kanji,
      kana,
      romaji,
      english,
      domain,
      world,
      levelInWorld,
      exampleJa,
      exampleEn,
    ]): JaVocabEntry => {
      const entry: JaVocabEntry = {
        id,
        kind,
        kanji,
        kana,
        romaji,
        english,
        domain,
        world,
        unlockShift: getShiftNumber(world, levelInWorld),
      };
      if (exampleJa) entry.exampleJa = exampleJa;
      if (exampleEn) entry.exampleEn = exampleEn;
      return entry;
    }
  );
}
