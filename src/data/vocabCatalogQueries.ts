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

const FORM_TO_VOCAB_MAP: Map<string, VocabItem> = (() => {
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
  // Extra surface variants (apocopation, plural weekdays, feminine role nouns)
  const extraSpanishForms: Array<[string, string]> = [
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
  for (const [surface, id] of extraSpanishForms) {
    const target = VOCAB_BY_ID[id];
    if (target && !map.has(surface)) {
      map.set(surface, target);
    }
  }
  return map;
})();

const MULTIWORD_PHRASES = ALMANAC_CATALOG.filter((item) => item.headword.includes(' ')).sort(
  (a, b) => b.headword.length - a.headword.length
);

export function findVocabItemForToken(token: string): VocabItem | undefined {
  const cleaned = cleanVocabToken(token);
  if (!cleaned) return undefined;
  return FORM_TO_VOCAB_MAP.get(cleaned);
}

export function extractVocabItemsFromText(text: string): VocabItem[] {
  if (!text) return [];
  const found = new Map<string, VocabItem>();
  const lower = text.toLowerCase();

  for (const phrase of MULTIWORD_PHRASES) {
    if (lower.includes(phrase.headword.toLowerCase())) {
      found.set(phrase.id, phrase);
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

export function areVocabItemsEquivalent(a: VocabItem, b: VocabItem): boolean {
  if (a.id === b.id) return true;
  // Explicit semantic distinctions that must stay separate even if English glosses overlap
  const distinctPairs = new Set([
    'p_saber|p_conocer',
    'p_conocer|p_saber',
    'v7|vx_traer',
    'vx_traer|v7',
    'v_ser|v_estar',
    'v_estar|v_ser',
  ]);
  if (distinctPairs.has(`${a.id}|${b.id}`)) return false;

  const aEs = a.headword.replace(/^(el|la|los|las|un|una)\s+/i, '').trim().toLowerCase();
  const bEs = b.headword.replace(/^(el|la|los|las|un|una)\s+/i, '').trim().toLowerCase();
  if (aEs === bEs) return true;
  if (getSpanishSynonyms(aEs).includes(bEs)) return true;

  const aEn = getEnglishMeaningVariants(a.english).map((s) => s.replace(/^to\s+/, ''));
  const bEn = new Set(getEnglishMeaningVariants(b.english).map((s) => s.replace(/^to\s+/, '')));
  return aEn.some((token) => token.length > 0 && bEn.has(token));
}

export function expandSuppressedVocabIds(seedIds: Iterable<string>): string[] {
  const expanded = new Set<string>(seedIds);
  if (expanded.size === 0) return [];
  const seeds = Array.from(expanded)
    .map((id) => VOCAB_BY_ID[id])
    .filter((item): item is VocabItem => Boolean(item));

  for (const seed of seeds) {
    for (const candidate of ALMANAC_CATALOG) {
      if (!expanded.has(candidate.id) && areVocabItemsEquivalent(seed, candidate)) {
        expanded.add(candidate.id);
      }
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
