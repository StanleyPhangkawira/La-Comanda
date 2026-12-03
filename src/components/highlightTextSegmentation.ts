import {
  ALMANAC_CATALOG,
  findVocabItemForEnglishToken,
  findVocabItemForToken,
  getEnglishMultiwordPhrases,
} from '../data/vocabCatalog';
import { VocabItem } from '../types/game';

export interface TextSegment {
  raw: string;
  vocabItem?: VocabItem;
}

interface SpanishPhraseEntry {
  item: VocabItem;
  headwordLower: string;
}

export interface EnglishPhraseEntry {
  phrase: string;
  item: VocabItem;
}

const BOUNDARY_START_RE = /[\s¡¿"'“‘([{-]/;
const BOUNDARY_END_RE = /[\s.,!?;:"'”’)\]}-]/;

const ENGLISH_WRAPPER_PREFIX_RE =
  /^(?:Complete the (?:note|checklist|postcard|sign|welcome|schedule|message):|Type the Spanish (?:noun|verb|adjective|expression|phrase) for|How do you say)\s*/i;

const ENGLISH_GRAMMAR_PAREN_RE =
  /^\((?:all [^)]+|(?:in)?formal[^)]*|polite[^)]*|familiar[^)]*|spain[^)]*|plural[^)]*|singular[^)]*|masc\.?[^)]*|fem\.?[^)]*)\)/i;

function getFirstWordKey(text: string): string {
  const spaceIdx = text.search(/\s/);
  const first = spaceIdx === -1 ? text : text.slice(0, spaceIdx);
  return first.toLowerCase();
}

/**
 * First-word index of Spanish multi-word VocabItems, sorted longest-first per bucket
 * so longest phrases always win in O(1) bucket lookup at each word boundary.
 */
export const MULTIWORD_BY_FIRST_WORD: Map<string, VocabItem[]> = new Map();
const SPANISH_BUCKET_INDEX: Map<string, SpanishPhraseEntry[]> = new Map();

(() => {
  const sorted = ALMANAC_CATALOG.filter((item) => item.headword.includes(' ')).sort(
    (a, b) => b.headword.length - a.headword.length
  );

  for (const item of sorted) {
    const headwordLower = item.headword.toLowerCase();
    const firstWord = getFirstWordKey(headwordLower);
    if (!firstWord) continue;

    let itemBucket = MULTIWORD_BY_FIRST_WORD.get(firstWord);
    if (!itemBucket) {
      itemBucket = [];
      MULTIWORD_BY_FIRST_WORD.set(firstWord, itemBucket);
    }
    itemBucket.push(item);

    let entryBucket = SPANISH_BUCKET_INDEX.get(firstWord);
    if (!entryBucket) {
      entryBucket = [];
      SPANISH_BUCKET_INDEX.set(firstWord, entryBucket);
    }
    entryBucket.push({ item, headwordLower });
  }
})();

/**
 * First-word index of English multi-word phrases, sorted longest-first per bucket.
 */
export const ENGLISH_MULTIWORD_BY_FIRST_WORD: Map<string, EnglishPhraseEntry[]> = (() => {
  const map = new Map<string, EnglishPhraseEntry[]>();
  const phrases = [...getEnglishMultiwordPhrases()].sort(
    (a, b) => b.phrase.length - a.phrase.length
  );

  for (const entry of phrases) {
    const firstWord = getFirstWordKey(entry.phrase);
    if (!firstWord) continue;
    let bucket = map.get(firstWord);
    if (!bucket) {
      bucket = [];
      map.set(firstWord, bucket);
    }
    bucket.push(entry);
  }
  return map;
})();

function matchSpanishMultiwordAtCursor(
  text: string,
  cursor: number,
  remaining: string
): { item: VocabItem; length: number } | null {
  const prevChar = cursor > 0 ? text[cursor - 1] : ' ';
  const atBoundaryStart = cursor === 0 || BOUNDARY_START_RE.test(prevChar);
  if (!atBoundaryStart) return null;

  const firstWord = getFirstWordKey(remaining);
  const bucket = SPANISH_BUCKET_INDEX.get(firstWord);
  if (!bucket) return null;

  for (let i = 0; i < bucket.length; i++) {
    const { item, headwordLower } = bucket[i];
    const len = headwordLower.length;
    if (remaining.length < len) continue;
    if (remaining.slice(0, len).toLowerCase() === headwordLower) {
      const afterChar = remaining[len] ?? ' ';
      if (BOUNDARY_END_RE.test(afterChar)) {
        return { item, length: len };
      }
    }
  }
  return null;
}

function matchEnglishMultiwordAtCursor(
  text: string,
  cursor: number,
  remaining: string
): { item: VocabItem; length: number } | null {
  const prevChar = cursor > 0 ? text[cursor - 1] : ' ';
  const atBoundaryStart = cursor === 0 || BOUNDARY_START_RE.test(prevChar);
  if (!atBoundaryStart) return null;

  const firstWord = getFirstWordKey(remaining);
  const bucket = ENGLISH_MULTIWORD_BY_FIRST_WORD.get(firstWord);
  if (!bucket) return null;

  for (let i = 0; i < bucket.length; i++) {
    const { item, phrase } = bucket[i];
    const len = phrase.length;
    if (remaining.length < len) continue;
    if (remaining.slice(0, len).toLowerCase() === phrase) {
      const afterChar = remaining[len] ?? ' ';
      if (BOUNDARY_END_RE.test(afterChar)) {
        return { item, length: len };
      }
    }
  }
  return null;
}

export function segmentSpanishText(text: string): TextSegment[] {
  if (!text) return [];
  const segments: TextSegment[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const wsMatch = text.slice(cursor).match(/^\s+/);
    if (wsMatch) {
      segments.push({ raw: wsMatch[0] });
      cursor += wsMatch[0].length;
      continue;
    }

    const remaining = text.slice(cursor);
    const matchedPhrase = matchSpanishMultiwordAtCursor(text, cursor, remaining);

    if (matchedPhrase) {
      segments.push({
        raw: text.slice(cursor, cursor + matchedPhrase.length),
        vocabItem: matchedPhrase.item,
      });
      cursor += matchedPhrase.length;
      continue;
    }

    const tokMatch = remaining.match(/^\S+/);
    if (!tokMatch) break;
    const rawToken = tokMatch[0];
    const leadMatch = rawToken.match(/^[¡¿"'“‘([{-]+/);
    const trailMatch = rawToken.match(/[.,!?;:"'”’)\]}]+$/);
    const lead = leadMatch ? leadMatch[0] : '';
    const trail = trailMatch ? trailMatch[0] : '';
    const coreStart = lead.length;
    const coreEnd = rawToken.length - trail.length;
    const core = coreEnd > coreStart ? rawToken.slice(coreStart, coreEnd) : '';

    if (lead) segments.push({ raw: lead });
    if (core) {
      const item = findVocabItemForToken(core);
      segments.push({ raw: core, vocabItem: item });
    } else if (!lead && !trail) {
      segments.push({ raw: rawToken });
    }
    if (trail) segments.push({ raw: trail });

    cursor += rawToken.length;
  }

  return segments;
}

export function segmentEnglishText(text: string): TextSegment[] {
  if (!text) return [];
  const segments: TextSegment[] = [];
  let cursor = 0;

  const prefixMatch = text.match(ENGLISH_WRAPPER_PREFIX_RE);
  if (prefixMatch) {
    segments.push({ raw: prefixMatch[0] });
    cursor = prefixMatch[0].length;
  }

  while (cursor < text.length) {
    const wsMatch = text.slice(cursor).match(/^\s+/);
    if (wsMatch) {
      segments.push({ raw: wsMatch[0] });
      cursor += wsMatch[0].length;
      continue;
    }

    const remaining = text.slice(cursor);
    const parenMatch = remaining.match(ENGLISH_GRAMMAR_PAREN_RE);
    if (parenMatch) {
      segments.push({ raw: parenMatch[0] });
      cursor += parenMatch[0].length;
      continue;
    }

    const matchedPhrase = matchEnglishMultiwordAtCursor(text, cursor, remaining);

    if (matchedPhrase) {
      segments.push({
        raw: text.slice(cursor, cursor + matchedPhrase.length),
        vocabItem: matchedPhrase.item,
      });
      cursor += matchedPhrase.length;
      continue;
    }

    const tokMatch = remaining.match(/^\S+/);
    if (!tokMatch) break;
    const rawToken = tokMatch[0];
    const leadMatch = rawToken.match(/^[¡¿"'“‘([{-]+/);
    const trailMatch = rawToken.match(/(?:['’]s|[.,!?;:"'”’)\]}])+$/i);
    const lead = leadMatch ? leadMatch[0] : '';
    const trail = trailMatch ? trailMatch[0] : '';
    const coreStart = lead.length;
    const coreEnd = rawToken.length - trail.length;
    const core = coreEnd > coreStart ? rawToken.slice(coreStart, coreEnd) : '';

    if (lead) segments.push({ raw: lead });
    if (core) {
      const item = findVocabItemForEnglishToken(core);
      segments.push({ raw: core, vocabItem: item });
    } else if (!lead && !trail) {
      segments.push({ raw: rawToken });
    }
    if (trail) segments.push({ raw: trail });

    cursor += rawToken.length;
  }

  return segments;
}
