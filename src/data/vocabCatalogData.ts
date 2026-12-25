import {
  ADJECTIVE_LEXICON,
  NOUN_LEXICON,
  VERB_LEXICON,
} from './lexicon';
import {
  EXPANSION_ADJECTIVES,
  EXPANSION_NOUNS,
  EXPANSION_VERBS,
  PHRASE_LEXICON,
} from './vocabExpansion';
import {
  EXTRA_A2_ADJECTIVES,
  EXTRA_A2_NOUNS,
  EXTRA_A2_PHRASES,
  EXTRA_A2_VERBS,
} from './vocabExtrasA2';
import { W01_TO_03_VOCAB_PACK } from './vocab/w01To03Pack';
import { W04_TO_06_VOCAB_PACK } from './vocab/w04To06Pack';
import { W07_TO_09_VOCAB_PACK } from './vocab/w07To09Pack';
import { W10_TO_12_VOCAB_PACK } from './vocab/w10To12Pack';
import {
  ES_CORE_EVERYDAY_NOUNS,
  ES_CORE_EVERYDAY_PHRASES,
} from './vocab/esCoreEverydayAdditions';
import { CORE_SPECIAL_VERBS } from './vocabCatalogCoreVerbs';
import { applyPackShiftOverrides, remapLegacyItems } from './vocabCatalogLegacyRemap';
import { CAMPAIGN_LEVELS } from './curriculum/campaignLevels';
import { getWorldForLevel } from './curriculum/worldScale';
import { computeRealLifeWordShifts, ResortableWord } from '../engine/curriculum/wordFrequencyResort';
import {
  ES_PRIORITY_BY_HEADWORD,
  ES_PRIORITY_BY_ID,
} from '../engine/curriculum/esCorePriority';
import {
  defArt,
  getConditionalConjugation,
  getFutureConjugation,
} from '../engine/spanishHelpers';
import {
  AdjectiveEntry,
  NounEntry,
  PhraseEntry,
  VerbEntry,
  VerbPerson,
  VocabDomain,
  VocabItem,
} from '../types/game';

const RAW_ALL_NOUNS: NounEntry[] = [
  ...ES_CORE_EVERYDAY_NOUNS,
  ...remapLegacyItems(NOUN_LEXICON, 2),
  ...remapLegacyItems(EXPANSION_NOUNS, 2),
  ...remapLegacyItems(EXTRA_A2_NOUNS, 2),
  ...applyPackShiftOverrides(W01_TO_03_VOCAB_PACK.nouns),
  ...W04_TO_06_VOCAB_PACK.nouns,
  ...W07_TO_09_VOCAB_PACK.nouns,
  ...W10_TO_12_VOCAB_PACK.nouns,
];

const RAW_ALL_ADJECTIVES: AdjectiveEntry[] = [
  ...remapLegacyItems(ADJECTIVE_LEXICON, 6),
  ...remapLegacyItems(EXPANSION_ADJECTIVES, 6),
  ...remapLegacyItems(EXTRA_A2_ADJECTIVES, 6),
  ...applyPackShiftOverrides(W01_TO_03_VOCAB_PACK.adjectives),
  ...W04_TO_06_VOCAB_PACK.adjectives,
  ...W07_TO_09_VOCAB_PACK.adjectives,
  ...W10_TO_12_VOCAB_PACK.adjectives,
];

const RAW_ALL_VERBS: VerbEntry[] = [
  ...remapLegacyItems(VERB_LEXICON, 23),
  ...remapLegacyItems(EXPANSION_VERBS, 23),
  ...remapLegacyItems(EXTRA_A2_VERBS, 23),
  ...applyPackShiftOverrides(W01_TO_03_VOCAB_PACK.verbs),
  ...W04_TO_06_VOCAB_PACK.verbs,
  ...W07_TO_09_VOCAB_PACK.verbs,
  ...W10_TO_12_VOCAB_PACK.verbs,
];

const RAW_ALL_PHRASES: PhraseEntry[] = [
  ...ES_CORE_EVERYDAY_PHRASES,
  ...remapLegacyItems(PHRASE_LEXICON, 1),
  ...remapLegacyItems(EXTRA_A2_PHRASES, 1),
  ...applyPackShiftOverrides(W01_TO_03_VOCAB_PACK.phrases),
  ...W04_TO_06_VOCAB_PACK.phrases,
  ...W07_TO_09_VOCAB_PACK.phrases,
  ...W10_TO_12_VOCAB_PACK.phrases,
];

const ES_RESORT_INPUT: ResortableWord[] = [
  ...RAW_ALL_NOUNS.map((n) => ({
    id: n.id,
    headword: n.singular,
    english: n.englishSg,
    wordType: 'noun',
    domain: n.domain || 'food_drink',
    originalShift: n.unlockShift || 2,
    originalWorld: n.world || 1,
  })),
  ...RAW_ALL_ADJECTIVES.map((a) => ({
    id: a.id,
    headword: a.m_sg,
    english: a.english,
    wordType: 'adjective',
    domain: a.domain || 'food_drink',
    originalShift: a.unlockShift || 6,
    originalWorld: a.world || 1,
  })),
  ...RAW_ALL_VERBS.map((v) => ({
    id: v.id,
    headword: v.isReflexive ? `${v.infinitive}se` : v.infinitive,
    english: v.englishInf,
    wordType: 'verb',
    domain: v.domain || 'grammar_words',
    originalShift: v.unlockShift || 23,
    originalWorld: v.world || 3,
  })),
  ...CORE_SPECIAL_VERBS.map((v) => ({
    id: v.id,
    headword: v.headword,
    english: v.english,
    wordType: 'verb',
    domain: v.domain,
    originalShift: v.unlockShift,
    originalWorld: v.world,
  })),
  ...RAW_ALL_PHRASES.map((p) => ({
    id: p.id,
    headword: p.spanish,
    english: p.english,
    wordType: p.wordType,
    domain: p.domain,
    originalShift: p.unlockShift,
    originalWorld: p.world,
  })),
];

const ES_RESORT_MAP = computeRealLifeWordShifts(ES_RESORT_INPUT, {
  levels: CAMPAIGN_LEVELS,
  byId: ES_PRIORITY_BY_ID,
  byHeadword: ES_PRIORITY_BY_HEADWORD,
  getShiftTargetCount: (levelNumber, tour, world) => {
    if (tour === 1) {
      if (world === 1) return 10;
      if (world === 2) return 13;
      if (world === 3) return 16;
      if (world <= 6) return 20;
      return 24;
    }
    return 29;
  },
  getShiftMaxCount: (levelNumber, tour, world) => {
    if (tour === 1 && world === 1) return 10;
    if (tour === 1 && world === 2) return 14;
    if (tour === 1 && world === 3) return 18;
    if (tour === 1 && world <= 6) return 24;
    return 30;
  },
  minPerVocabShift: 8,
});

function applyEsResort<T extends { id: string; world?: number; unlockShift?: number }>(
  items: T[]
): T[] {
  return items.map((item) => {
    const mapped = ES_RESORT_MAP.get(item.id);
    if (!mapped) {
      const shift = item.unlockShift || 1;
      return { ...item, unlockShift: shift, world: getWorldForLevel(shift) };
    }
    return { ...item, unlockShift: mapped.unlockShift, world: mapped.world };
  });
}

export const ALL_NOUNS: NounEntry[] = applyEsResort(RAW_ALL_NOUNS);
export const ALL_ADJECTIVES: AdjectiveEntry[] = applyEsResort(RAW_ALL_ADJECTIVES);
export const ALL_VERBS: VerbEntry[] = applyEsResort(RAW_ALL_VERBS);
export const ALL_PHRASES: PhraseEntry[] = applyEsResort(RAW_ALL_PHRASES);
const RESORTED_SPECIAL_VERBS: VocabItem[] = applyEsResort(CORE_SPECIAL_VERBS);

export const DOMAIN_LABELS: Record<VocabDomain, string> = {
  greetings: 'Greetings & Daily Talk',
  food_drink: 'Café & Food',
  numbers_time: 'Numbers, Time & Calendar',
  family: 'Family & People',
  home: 'Home & Neighborhood',
  shopping: 'Shopping, Money & Clothes',
  travel: 'Travel & Directions',
  weather: 'Weather & Seasons',
  health: 'Health & Feelings',
  work_school: 'Work & School',
  hobbies: 'Hobbies & Free Time',
  connectors: 'Connectors',
  grammar_words: 'Pronouns & Core Verbs',
};

export function cleanVocabToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^[¡¿"'([{-]+|[.,!?;:"')\]}]+$/g, '');
}

const VERB_PERSONS: VerbPerson[] = [
  'yo',
  'tú',
  'él/ella/ud.',
  'nosotros',
  'vosotros',
  'ellos/ellas/uds.',
];

function buildCatalog(): VocabItem[] {
  const items: VocabItem[] = [];

  for (const n of ALL_NOUNS) {
    const art = defArt(n);
    const plArt = defArt(n, true);
    const capArt = art.charAt(0).toUpperCase() + art.slice(1);
    const forms = Array.from(new Set([n.singular.toLowerCase(), n.plural.toLowerCase()]));
    items.push({
      id: n.id,
      headword: n.singular,
      english: n.englishSg,
      wordType: 'noun',
      domain: n.domain || 'food_drink',
      world: n.world || 1,
      unlockShift: n.unlockShift || 2,
      gender: n.gender,
      partOfSpeechLabel: `noun · ${art} (${n.gender === 'm' ? 'masc.' : 'fem.'})`,
      exampleEs: n.exampleEs || `${capArt} ${n.singular} / ${plArt} ${n.plural}`,
      exampleEn: n.exampleEn || `the ${n.englishSg} / the ${n.englishPl}`,
      forms,
    });
  }

  for (const a of ALL_ADJECTIVES) {
    const forms = Array.from(
      new Set([a.m_sg, a.f_sg, a.m_pl, a.f_pl].map((f) => f.toLowerCase()))
    );
    items.push({
      id: a.id,
      headword: a.m_sg,
      english: a.english,
      wordType: 'adjective',
      domain: a.domain || 'food_drink',
      world: a.world || 1,
      unlockShift: a.unlockShift || 6,
      partOfSpeechLabel: 'adjective',
      exampleEs: a.exampleEs || `${a.m_sg} / ${a.f_sg}`,
      exampleEn: a.exampleEn || a.english,
      forms,
    });
  }

  for (const v of ALL_VERBS) {
    const headword = v.isReflexive ? `${v.infinitive}se` : v.infinitive;
    const futureForms = VERB_PERSONS.map((p) => getFutureConjugation(v, p));
    const conditionalForms = VERB_PERSONS.map((p) => getConditionalConjugation(v, p));
    const forms = Array.from(
      new Set(
        [
          headword,
          v.infinitive,
          v.gerund,
          v.participle,
          ...Object.values(v.present),
          ...Object.values(v.preterite),
          ...Object.values(v.imperfect),
          ...futureForms,
          ...conditionalForms,
        ].map((f) => f.toLowerCase())
      )
    );
    const englishGloss =
      v.infinitive === 'poder'
        ? 'can / to be able to'
        : /^to\s+/i.test(v.englishInf.trim())
        ? v.englishInf.trim()
        : `to ${v.englishInf.trim()}`;
    items.push({
      id: v.id,
      headword,
      english: englishGloss,
      wordType: 'verb',
      domain: v.domain || 'grammar_words',
      world: v.world || 3,
      unlockShift: v.unlockShift || 23,
      partOfSpeechLabel: v.isReflexive ? 'reflexive verb' : 'verb',
      exampleEs:
        v.exampleEs ||
        (v.sampleObjects[0]
          ? `${v.isReflexive ? 'me ' : ''}${v.present['yo']} ${v.sampleObjects[0].es}`
          : `${v.isReflexive ? 'me ' : ''}${v.present['yo']}`),
      exampleEn:
        v.exampleEn ||
        (v.sampleObjects[0]
          ? `I ${v.englishInf.split('/')[0].trim()} ${v.sampleObjects[0].en}`
          : `I ${v.englishInf}`),
      forms,
    });
  }

  items.push(...RESORTED_SPECIAL_VERBS);

  for (const p of ALL_PHRASES) {
    const baseWords = p.spanish.toLowerCase().split(' ');
    const forms = Array.from(
      new Set([
        p.spanish.toLowerCase(),
        ...(baseWords.length === 1 ? baseWords : []),
        ...(p.extraForms || []).map((f) => f.toLowerCase()),
      ])
    );
    items.push({
      id: p.id,
      headword: p.spanish,
      english: p.english,
      wordType: p.wordType,
      domain: p.domain,
      world: p.world,
      unlockShift: p.unlockShift,
      partOfSpeechLabel: p.partOfSpeechLabel,
      exampleEs: p.exampleEs,
      exampleEn: p.exampleEn,
      forms,
    });
  }

  return items;
}

const _catalogStorage: VocabItem[] = [];
const _vocabByIdStorage: Record<string, VocabItem> = {};
let _catalogBuilt = false;

function ensureCatalogBuilt(): void {
  if (_catalogBuilt) return;
  _catalogBuilt = true;
  const built = buildCatalog();
  for (let i = 0; i < built.length; i++) {
    const item = built[i];
    _catalogStorage.push(item);
    _vocabByIdStorage[item.id] = item;
  }
}

/** Returns whether the 4,619-item Spanish Almanac catalog has been lazily constructed. */
export function isAlmanacCatalogBuilt(): boolean {
  return _catalogBuilt;
}

/** Fast unproxied accessor for hot internal loops (triggers one-time lazy build). */
export function getAlmanacCatalog(): VocabItem[] {
  ensureCatalogBuilt();
  return _catalogStorage;
}

/** Fast unproxied lookup map accessor (triggers one-time lazy build). */
export function getVocabById(): Record<string, VocabItem> {
  ensureCatalogBuilt();
  return _vocabByIdStorage;
}

/**
 * Lazily constructed 4,619-item Almanac catalog backed by an in-place populated Array Proxy.
 * Avoids synchronous catalog/conjugation construction on cold boot while remaining 100%
 * compatible with `Array.isArray`, indexing, iteration, and all array methods.
 */
export const ALMANAC_CATALOG: VocabItem[] = new Proxy(_catalogStorage, {
  get(target, prop) {
    ensureCatalogBuilt();
    const val = Reflect.get(target, prop, target);
    return typeof val === 'function' ? val.bind(target) : val;
  },
  has(target, prop) {
    ensureCatalogBuilt();
    return Reflect.has(target, prop);
  },
  ownKeys(target) {
    ensureCatalogBuilt();
    return Reflect.ownKeys(target);
  },
  getOwnPropertyDescriptor(target, prop) {
    ensureCatalogBuilt();
    return Reflect.getOwnPropertyDescriptor(target, prop);
  },
});

export const VOCAB_BY_ID: Record<string, VocabItem> = new Proxy(_vocabByIdStorage, {
  get(target, prop) {
    ensureCatalogBuilt();
    return Reflect.get(target, prop, target);
  },
  has(target, prop) {
    ensureCatalogBuilt();
    return Reflect.has(target, prop);
  },
  ownKeys(target) {
    ensureCatalogBuilt();
    return Reflect.ownKeys(target);
  },
  getOwnPropertyDescriptor(target, prop) {
    ensureCatalogBuilt();
    return Reflect.getOwnPropertyDescriptor(target, prop);
  },
});
