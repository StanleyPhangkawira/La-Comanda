import { getSpanishSynonyms } from './spanishSynonyms';
import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_VERBS,
  ALMANAC_CATALOG,
  VOCAB_BY_ID,
  cleanVocabToken,
} from './vocabCatalogData';
import { getEnglishMeaningVariants } from './vocabCatalogEnglishIndex';
import {
  AdjectiveEntry,
  NounEntry,
  VerbEntry,
  VocabItem,
} from '../types/game';

const EXTRA_SPANISH_FORMS: Array<[string, string]> = [
  ['buen', 'a_bueno'],
  ['mal', 'a_malo'],
  ['gran', 'a20'],
  ['sábados', 'p_sabado'],
  ['domingos', 'p_domingo'],
  ['médica', 'nx_medico'],
  ['médicas', 'nx_medico'],
  ['profesora', 'nx_profesor'],
  ['profesoras', 'nx_profesor'],
  ['abogada', 'nx_abogado'],
  ['abogadas', 'nx_abogado'],
  ['ingeniera', 'nx_ingeniero'],
  ['ingenieras', 'nx_ingeniero'],
  ['camarera', 'n48'],
  ['camareras', 'n48'],
];

const DISTINCT_SEMANTIC_PAIRS = new Set([
  'p_saber|p_conocer',
  'p_conocer|p_saber',
  'v7|vx_traer',
  'vx_traer|v7',
  'v_ser|v_estar',
  'v_estar|v_ser',
]);

let cachedFormToVocabMap: Map<string, VocabItem> | null = null;
let cachedMultiwordPhrases: Array<{ item: VocabItem; headwordLower: string }> | null = null;

function getFormToVocabMap(): Map<string, VocabItem> {
  if (cachedFormToVocabMap) return cachedFormToVocabMap;
  const map = new Map<string, VocabItem>();
  // Prefer earlier-shift items when forms overlap
  const sorted = [...ALMANAC_CATALOG].sort((a, b) => a.unlockShift - b.unlockShift);
  for (const item of sorted) {
    for (const form of item.forms) {
      const cleaned = cleanVocabToken(form);
      if (cleaned && !map.has(cleaned)) {
        map.set(cleaned, item);
      }
    }
  }
  for (const [surface, id] of EXTRA_SPANISH_FORMS) {
    const target = VOCAB_BY_ID[id];
    if (target && !map.has(surface)) {
      map.set(surface, target);
    }
  }
  cachedFormToVocabMap = map;
  return map;
}

function getMultiwordPhrases(): Array<{ item: VocabItem; headwordLower: string }> {
  if (cachedMultiwordPhrases) return cachedMultiwordPhrases;
  cachedMultiwordPhrases = ALMANAC_CATALOG.filter((item) => item.headword.includes(' '))
    .sort((a, b) => b.headword.length - a.headword.length)
    .map((item) => ({ item, headwordLower: item.headword.toLowerCase() }));
  return cachedMultiwordPhrases;
}

export function findVocabItemForToken(token: string): VocabItem | undefined {
  const cleaned = cleanVocabToken(token);
  if (!cleaned) return undefined;
  return getFormToVocabMap().get(cleaned);
}

export function extractVocabItemsFromText(text: string): VocabItem[] {
  if (!text) return [];
  const found = new Map<string, VocabItem>();
  const lower = text.toLowerCase();

  for (const entry of getMultiwordPhrases()) {
    if (lower.includes(entry.headwordLower)) {
      found.set(entry.item.id, entry.item);
    }
  }

  const rawTokens = text.split(/\s+/);
  for (const raw of rawTokens) {
    const match = findVocabItemForToken(raw);
    if (match) {
      found.set(match.id, match);
    }
  }
  return Array.from(found.values());
}

export function getVocabItemsForShift(shiftNumber: number): VocabItem[] {
  return ALMANAC_CATALOG.filter((item) => item.unlockShift === shiftNumber);
}

export function getUnlockedNounsUpToShift(shiftNumber: number): NounEntry[] {
  const list = ALL_NOUNS.filter((n) => (n.unlockShift || 1) <= shiftNumber);
  return list.length > 0 ? list : ALL_NOUNS.slice(0, 10);
}

export function getUnlockedAdjectivesUpToShift(shiftNumber: number): AdjectiveEntry[] {
  const list = ALL_ADJECTIVES.filter((a) => (a.unlockShift || 1) <= shiftNumber);
  return list.length > 0 ? list : ALL_ADJECTIVES.slice(0, 8);
}

export function getUnlockedVerbsUpToShift(shiftNumber: number): VerbEntry[] {
  const list = ALL_VERBS.filter((v) => (v.unlockShift || 1) <= shiftNumber);
  return list.length > 0 ? list : ALL_VERBS.slice(0, 6);
}

function normalizeSpanishHeadStem(headword: string): string {
  return headword.replace(/^(el|la|los|las|un|una)\s+/i, '').trim().toLowerCase();
}

function getNormalizedEnglishTokens(english: string): string[] {
  return getEnglishMeaningVariants(english)
    .map((s) => s.replace(/^to\s+/, ''))
    .filter((token) => token.length > 0);
}

interface EquivalenceLookupIndex {
  byEsStem: Map<string, VocabItem[]>;
  byEnToken: Map<string, VocabItem[]>;
}

let cachedEquivalenceIndex: EquivalenceLookupIndex | null = null;

function getEquivalenceLookupIndex(): EquivalenceLookupIndex {
  if (cachedEquivalenceIndex) return cachedEquivalenceIndex;
  const byEsStem = new Map<string, VocabItem[]>();
  const byEnToken = new Map<string, VocabItem[]>();

  for (const item of ALMANAC_CATALOG) {
    const stem = normalizeSpanishHeadStem(item.headword);
    if (stem) {
      let bucket = byEsStem.get(stem);
      if (!bucket) {
        bucket = [];
        byEsStem.set(stem, bucket);
      }
      bucket.push(item);
    }
    for (const token of getNormalizedEnglishTokens(item.english)) {
      let bucket = byEnToken.get(token);
      if (!bucket) {
        bucket = [];
        byEnToken.set(token, bucket);
      }
      bucket.push(item);
    }
  }

  cachedEquivalenceIndex = { byEsStem, byEnToken };
  return cachedEquivalenceIndex;
}

export function areVocabItemsEquivalent(a: VocabItem, b: VocabItem): boolean {
  if (a.id === b.id) return true;
  if (DISTINCT_SEMANTIC_PAIRS.has(`${a.id}|${b.id}`)) return false;

  const aEs = normalizeSpanishHeadStem(a.headword);
  const bEs = normalizeSpanishHeadStem(b.headword);
  if (aEs === bEs) return true;
  if (getSpanishSynonyms(aEs).includes(bEs)) return true;

  const aEn = getNormalizedEnglishTokens(a.english);
  const bEn = new Set(getNormalizedEnglishTokens(b.english));
  return aEn.some((token) => bEn.has(token));
}

export function expandSuppressedVocabIds(seedIds: Iterable<string>): string[] {
  const expanded = new Set<string>(seedIds);
  if (expanded.size === 0) return [];
  const seeds = Array.from(expanded)
    .map((id) => VOCAB_BY_ID[id])
    .filter((item): item is VocabItem => Boolean(item));
  if (seeds.length === 0) return Array.from(expanded);

  const { byEsStem, byEnToken } = getEquivalenceLookupIndex();

  const addBucket = (seedId: string, bucket: VocabItem[] | undefined) => {
    if (!bucket) return;
    for (const candidate of bucket) {
      if (!expanded.has(candidate.id) && !DISTINCT_SEMANTIC_PAIRS.has(`${seedId}|${candidate.id}`)) {
        expanded.add(candidate.id);
      }
    }
  };

  for (const seed of seeds) {
    const stem = normalizeSpanishHeadStem(seed.headword);
    addBucket(seed.id, byEsStem.get(stem));
    for (const syn of getSpanishSynonyms(stem)) {
      addBucket(seed.id, byEsStem.get(syn));
    }
    for (const enToken of getNormalizedEnglishTokens(seed.english)) {
      addBucket(seed.id, byEnToken.get(enToken));
    }
  }
  return Array.from(expanded);
}

export function getTolerantSpanishAnswersForItem(item: VocabItem): string[] {
  const answers = new Set<string>();
  const cleanHead = item.headword.replace(/^(el|la|los|las|un|una)\s+/i, '').trim();
  answers.add(item.headword);
  answers.add(cleanHead);

  if (item.wordType === 'adjective' || item.wordType === 'noun') {
    for (const f of item.forms) {
      answers.add(f);
    }
  } else {
    // Also add extraForms on phrases/verbs if any (like nuestro/nuestra, mucho/mucha, etc.)
    for (const f of item.forms) {
      if (item.wordType !== 'verb' || f === item.headword.toLowerCase()) {
        answers.add(f);
      }
    }
  }

  for (const ans of Array.from(answers)) {
    for (const syn of getSpanishSynonyms(ans)) {
      answers.add(syn);
      const synItem = findVocabItemForToken(syn);
      if (synItem && (synItem.wordType === 'adjective' || synItem.wordType === 'noun')) {
        for (const sf of synItem.forms) answers.add(sf);
      }
    }
  }

  return Array.from(answers);
}
