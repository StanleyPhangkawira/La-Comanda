import { VocabItem } from '../../types/game';
import { getWorldForLevel } from '../../data/curriculum/worldScale';
import { computeRealLifeWordShifts, ResortableWord } from '../../engine/curriculum/wordFrequencyResort';
import { DE_PRIORITY_BY_HEADWORD, DE_PRIORITY_BY_ID } from '../../engine/curriculum/deCorePriority';
import { DE_LEVELS } from './deCurriculum';
import {
  DE_CORE_EVERYDAY_ADJECTIVES,
  DE_CORE_EVERYDAY_NOUNS,
  DE_CORE_EVERYDAY_PHRASES,
  DE_CORE_EVERYDAY_VERBS,
} from './vocab/deCoreEverydayAdditions';
import { DE_W01_04_ADJECTIVES, DE_W01_04_NOUNS, DE_W01_04_PHRASES, DE_W01_04_VERBS } from './vocab/w01_04';
import { DE_W05_08_ADJECTIVES, DE_W05_08_NOUNS, DE_W05_08_PHRASES, DE_W05_08_VERBS } from './vocab/w05_08';
import { DE_W09_12_ADJECTIVES, DE_W09_12_NOUNS, DE_W09_12_PHRASES, DE_W09_12_VERBS } from './vocab/w09_12';
import { DeAdjEntry, DeNounEntry, DePhraseEntry, DeVerbEntry } from './vocab/types';

export type { DeAdjEntry, DeNounEntry, DePhraseEntry, DeVerbEntry } from './vocab/types';

export function deDefArt(gender: 'm' | 'f' | 'n', plural = false): string {
  if (plural) return 'die';
  return gender === 'm' ? 'der' : gender === 'f' ? 'die' : 'das';
}

export function deIndefArt(gender: 'm' | 'f' | 'n'): string {
  return gender === 'f' ? 'eine' : 'ein';
}

export function deAccArt(gender: 'm' | 'f' | 'n', definite = true): string {
  if (gender === 'm') return definite ? 'den' : 'einen';
  if (gender === 'f') return definite ? 'die' : 'eine';
  return definite ? 'das' : 'ein';
}

export function deDatArt(gender: 'm' | 'f' | 'n', plural = false): string {
  if (plural) return 'den';
  return gender === 'f' ? 'der' : 'dem';
}

const RAW_DE_NOUNS: DeNounEntry[] = [
  ...DE_CORE_EVERYDAY_NOUNS,
  ...DE_W01_04_NOUNS,
  ...DE_W05_08_NOUNS,
  ...DE_W09_12_NOUNS,
];

const RAW_DE_ADJECTIVES: DeAdjEntry[] = [
  ...DE_CORE_EVERYDAY_ADJECTIVES,
  ...DE_W01_04_ADJECTIVES,
  ...DE_W05_08_ADJECTIVES,
  ...DE_W09_12_ADJECTIVES,
];

const RAW_DE_VERBS: DeVerbEntry[] = [
  ...DE_CORE_EVERYDAY_VERBS,
  ...DE_W01_04_VERBS,
  ...DE_W05_08_VERBS,
  ...DE_W09_12_VERBS,
];

const RAW_DE_PHRASES: DePhraseEntry[] = [
  ...DE_CORE_EVERYDAY_PHRASES,
  ...DE_W01_04_PHRASES,
  ...DE_W05_08_PHRASES,
  ...DE_W09_12_PHRASES,
];

const DE_RESORT_INPUT: ResortableWord[] = [
  ...RAW_DE_NOUNS.map((n) => ({
    id: n.id,
    headword: n.singular,
    english: n.english,
    wordType: 'noun',
    domain: n.domain,
    originalShift: n.unlockShift,
    originalWorld: n.world,
  })),
  ...RAW_DE_ADJECTIVES.map((a) => ({
    id: a.id,
    headword: a.base,
    english: a.english,
    wordType: 'adjective',
    domain: a.domain,
    originalShift: a.unlockShift,
    originalWorld: a.world,
  })),
  ...RAW_DE_VERBS.map((v) => ({
    id: v.id,
    headword: v.infinitive,
    english: v.english,
    wordType: 'verb',
    domain: v.domain,
    originalShift: v.unlockShift,
    originalWorld: v.world,
  })),
  ...RAW_DE_PHRASES.map((p) => ({
    id: p.id,
    headword: p.german,
    english: p.english,
    wordType: 'phrase',
    domain: p.domain,
    originalShift: p.unlockShift,
    originalWorld: p.world,
  })),
];

const DE_RESORT_MAP = computeRealLifeWordShifts(DE_RESORT_INPUT, {
  levels: DE_LEVELS,
  byId: DE_PRIORITY_BY_ID,
  byHeadword: DE_PRIORITY_BY_HEADWORD,
  getShiftTargetCount: (_levelNumber, tour, world) => {
    if (tour === 1 && world === 1) return 10;
    if (tour === 1 && world <= 3) return 12;
    if (tour === 1) return 12;
    return 14;
  },
  getShiftMaxCount: (_levelNumber, tour, world) => {
    if (tour === 1 && world === 1) return 10;
    if (tour === 1 && world <= 3) return 12;
    return 16;
  },
  minPerVocabShift: 8,
});

function applyDeResort<T extends { id: string; world: number; unlockShift: number }>(items: T[]): T[] {
  return items.map((item) => {
    const mapped = DE_RESORT_MAP.get(item.id);
    if (!mapped) return { ...item, world: getWorldForLevel(item.unlockShift) };
    return { ...item, unlockShift: mapped.unlockShift, world: mapped.world };
  });
}

export const DE_NOUNS: DeNounEntry[] = applyDeResort(RAW_DE_NOUNS);
export const DE_ADJECTIVES: DeAdjEntry[] = applyDeResort(RAW_DE_ADJECTIVES);
export const DE_VERBS: DeVerbEntry[] = applyDeResort(RAW_DE_VERBS);
export const DE_PHRASES: DePhraseEntry[] = applyDeResort(RAW_DE_PHRASES);

function buildNounExample(n: DeNounEntry): { exampleEs: string; exampleEn: string } {
  const art = deDefArt(n.gender);
  const acc = deAccArt(n.gender, true);
  const cleanEn = n.english.replace(/\s*\(pl\.\)$/i, '');
  if (/\(pl\.\)$/i.test(n.english)) {
    return {
      exampleEs: `Die ${n.singular} sind heute wichtig.`,
      exampleEn: `The ${cleanEn} are important today.`,
    };
  }
  if (n.domain === 'food_drink') {
    return {
      exampleEs: `Ich nehme ${acc} ${n.singular}, bitte.`,
      exampleEn: `I'll take the ${cleanEn}, please.`,
    };
  }
  if (n.domain === 'home' || n.domain === 'shopping' || n.domain === 'travel') {
    return {
      exampleEs: `Hier ist ${art} ${n.singular}.`,
      exampleEn: `Here is the ${cleanEn}.`,
    };
  }
  return {
    exampleEs: `Wir sprechen über ${acc} ${n.singular}.`,
    exampleEn: `We are talking about the ${cleanEn}.`,
  };
}

export const DE_ALMANAC_CATALOG: VocabItem[] = [
  ...DE_NOUNS.map((n): VocabItem => {
    const art = deDefArt(n.gender);
    const ex = buildNounExample(n);
    const posLabel =
      n.gender === 'm'
        ? 'Noun (der · masculine)'
        : n.gender === 'f'
          ? 'Noun (die · feminine)'
          : 'Noun (das · neuter)';
    return {
      id: n.id,
      headword: n.singular,
      english: n.english,
      wordType: 'noun',
      domain: n.domain,
      world: n.world,
      unlockShift: n.unlockShift,
      ...(n.gender === 'm' || n.gender === 'f' ? { gender: n.gender } : {}),
      partOfSpeechLabel: posLabel,
      exampleEs: ex.exampleEs,
      exampleEn: ex.exampleEn,
      forms: Array.from(
        new Set([
          n.singular.toLowerCase(),
          n.plural.toLowerCase(),
          `${art} ${n.singular}`.toLowerCase(),
          `die ${n.plural}`.toLowerCase(),
        ])
      ),
    };
  }),
  ...DE_ADJECTIVES.map((a): VocabItem => ({
    id: a.id,
    headword: a.base,
    english: a.english,
    wordType: 'adjective',
    domain: a.domain,
    world: a.world,
    unlockShift: a.unlockShift,
    partOfSpeechLabel: 'Adjective',
    exampleEs: `Das ist sehr ${a.base}.`,
    exampleEn: `That is very ${a.english}.`,
    forms: Array.from(
      new Set([
        a.base.toLowerCase(),
        `${a.base}e`.toLowerCase(),
        `${a.base}er`.toLowerCase(),
        `${a.base}es`.toLowerCase(),
        `${a.base}en`.toLowerCase(),
      ])
    ),
  })),
  ...DE_VERBS.map((v): VocabItem => ({
    id: v.id,
    headword: v.infinitive,
    english: `to ${v.english}`,
    wordType: 'verb',
    domain: v.domain,
    world: v.world,
    unlockShift: v.unlockShift,
    partOfSpeechLabel: v.separablePrefix ? 'Separable verb' : 'Verb',
    exampleEs: `Ich ${v.present.ich}.`,
    exampleEn: `I ${v.english}.`,
    forms: Array.from(
      new Set([v.infinitive, ...Object.values(v.present), v.participle, v.prateritum].map((f) => f.toLowerCase()))
    ),
  })),
  ...DE_PHRASES.map((p): VocabItem => ({
    id: p.id,
    headword: p.german,
    english: p.english,
    wordType: 'phrase',
    domain: p.domain,
    world: p.world,
    unlockShift: p.unlockShift,
    partOfSpeechLabel: 'Phrase',
    exampleEs: p.exampleDe,
    exampleEn: p.exampleEn,
    forms: [p.german.toLowerCase()],
  })),
];

export const DE_VOCAB_BY_ID: Record<string, VocabItem> = Object.fromEntries(
  DE_ALMANAC_CATALOG.map((w) => [w.id, w])
);
