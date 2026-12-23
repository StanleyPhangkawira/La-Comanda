import { CAMPAIGN_LEVELS, CURRICULUM_STEPS, WORLDS } from '../data/curriculum';
import {
  extractVocabItemsFromText,
  findVocabItemForToken,
  getAlmanacCatalog,
  getVocabById,
} from '../data/vocabCatalog';
import { getCachedVocabItemsForShift } from '../engine/cache/vocabIndexCache';
import { LevelConfig, StepDefinition, VocabItem, WorldConfig } from '../types/game';
import { CourseId, getActiveCourseId } from './activeCourse';
import {
  ensureCourseLoaded,
  getLoadedDeCourse,
  getLoadedJaCourse,
  getUserCourseSwitchSeq,
  hasPendingCourseSwitch,
  isCourseLoaded,
  switchActiveCourse,
  useCourseBundleVersion,
  waitForActiveCourseReady,
} from './courseBundles';

export {
  ensureCourseLoaded,
  getUserCourseSwitchSeq,
  hasPendingCourseSwitch,
  isCourseLoaded,
  switchActiveCourse,
  useCourseBundleVersion,
  waitForActiveCourseReady,
};

export function getCourseCampaignLevels(courseId: CourseId = getActiveCourseId()): LevelConfig[] {
  if (courseId === 'de') return getLoadedDeCourse()?.levels ?? CAMPAIGN_LEVELS;
  if (courseId === 'ja') return getLoadedJaCourse()?.levels ?? CAMPAIGN_LEVELS;
  return CAMPAIGN_LEVELS;
}

export function getCourseWorlds(courseId: CourseId = getActiveCourseId()): WorldConfig[] {
  if (courseId === 'de') return getLoadedDeCourse()?.worlds ?? WORLDS;
  if (courseId === 'ja') return getLoadedJaCourse()?.worlds ?? WORLDS;
  return WORLDS;
}

export function getCourseCurriculumSteps(courseId: CourseId = getActiveCourseId()): StepDefinition[] {
  if (courseId === 'de') return getLoadedDeCourse()?.steps ?? CURRICULUM_STEPS;
  if (courseId === 'ja') return getLoadedJaCourse()?.steps ?? CURRICULUM_STEPS;
  return CURRICULUM_STEPS;
}

export function getCourseVocabCatalog(courseId: CourseId = getActiveCourseId()): VocabItem[] {
  if (courseId === 'de') return getLoadedDeCourse()?.almanacCatalog ?? [];
  if (courseId === 'ja') return getLoadedJaCourse()?.almanacCatalog ?? [];
  return getAlmanacCatalog();
}

export function getCourseVocabById(courseId: CourseId = getActiveCourseId()): Record<string, VocabItem> {
  if (courseId === 'de') return getLoadedDeCourse()?.vocabById ?? {};
  if (courseId === 'ja') return getLoadedJaCourse()?.vocabById ?? {};
  return getVocabById();
}

export function getCourseVocabItemsForShift(
  shiftNumber: number,
  courseId: CourseId = getActiveCourseId()
): VocabItem[] {
  return getCachedVocabItemsForShift(getCourseVocabCatalog(courseId), shiftNumber);
}

// ── Course-aware text-to-vocab indexing & extraction ──────────────────────────

const DE_PUNCT_RE = /^[¿¡.,!?;:"'()«»—\-…„“”‚‘’\[\]{}]+|[.,!?;:"'()«»—\-…„“”‚‘’\[\]{}]+$/g;
const JA_SCRIPT_RE = /[\u3040-\u30ff\u3400-\u9fff]/;

function cleanGermanToken(raw: string): string {
  return raw.trim().replace(DE_PUNCT_RE, '').toLowerCase();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface DeVocabIndex {
  catalogLength: number;
  formMap: Map<string, VocabItem>;
  multiwordByFirstWord: Map<string, Array<{ phraseLower: string; regex: RegExp; item: VocabItem }>>;
}

interface JaVocabIndex {
  catalogLength: number;
  exactMap: Map<string, VocabItem>;
  scriptForms: Array<{ surface: string; item: VocabItem }>;
  asciiForms: Array<{ surfaceLower: string; regex: RegExp; item: VocabItem }>;
}

let cachedDeIndex: DeVocabIndex | null = null;
let cachedJaIndex: JaVocabIndex | null = null;

function getDeVocabIndex(): DeVocabIndex {
  const catalog = getLoadedDeCourse()?.almanacCatalog ?? [];
  if (cachedDeIndex && cachedDeIndex.catalogLength === catalog.length) {
    return cachedDeIndex;
  }
  const formMap = new Map<string, VocabItem>();
  const sorted = [...catalog].sort((a, b) => a.unlockShift - b.unlockShift);
  const multiwordRaw: Array<{ phraseLower: string; item: VocabItem }> = [];
  const seenPhrases = new Set<string>();

  for (const item of sorted) {
    const candidates = new Set<string>();
    if (item.headword) {
      candidates.add(item.headword);
      const stripped = item.headword.replace(/^(der|die|das|ein|eine|einen|einem|einer)\s+/i, '').trim();
      if (stripped) candidates.add(stripped);
    }
    for (const f of item.forms || []) {
      if (f) candidates.add(f);
    }

    for (const cand of candidates) {
      const cleaned = cleanGermanToken(cand);
      if (!cleaned) continue;
      if (cleaned.includes(' ')) {
        if (!seenPhrases.has(cleaned)) {
          seenPhrases.add(cleaned);
          multiwordRaw.push({ phraseLower: cleaned, item });
        }
      } else if (!formMap.has(cleaned)) {
        formMap.set(cleaned, item);
      }
    }
  }

  multiwordRaw.sort((a, b) => b.phraseLower.length - a.phraseLower.length);
  const multiwordByFirstWord = new Map<
    string,
    Array<{ phraseLower: string; regex: RegExp; item: VocabItem }>
  >();
  for (const { phraseLower, item } of multiwordRaw) {
    const spaceIdx = phraseLower.indexOf(' ');
    const firstWord = spaceIdx > 0 ? phraseLower.slice(0, spaceIdx) : phraseLower;
    if (!firstWord) continue;
    let bucket = multiwordByFirstWord.get(firstWord);
    if (!bucket) {
      bucket = [];
      multiwordByFirstWord.set(firstWord, bucket);
    }
    bucket.push({
      phraseLower,
      regex: new RegExp(`(?<![a-zA-ZäöüßÄÖÜ])${escapeRegExp(phraseLower)}(?![a-zA-ZäöüßÄÖÜ])`, 'i'),
      item,
    });
  }

  cachedDeIndex = { catalogLength: catalog.length, formMap, multiwordByFirstWord };
  return cachedDeIndex;
}

function getJaVocabIndex(): JaVocabIndex {
  const catalog = getLoadedJaCourse()?.almanacCatalog ?? [];
  if (cachedJaIndex && cachedJaIndex.catalogLength === catalog.length) {
    return cachedJaIndex;
  }
  const exactMap = new Map<string, VocabItem>();
  const scriptSeen = new Map<string, VocabItem>();
  const asciiSeen = new Map<string, VocabItem>();
  const sorted = [...catalog].sort((a, b) => a.unlockShift - b.unlockShift);

  for (const item of sorted) {
    const candidates = new Set<string>();
    if (item.headword) {
      candidates.add(item.headword.trim());
      // If headword contains parenthetical reading like "水 (みず)" or "コーヒー / koohii", split clean variants
      const beforeParen = item.headword.split(/[（(]/)[0].trim();
      if (beforeParen) candidates.add(beforeParen);
    }
    for (const f of item.forms || []) {
      if (f && f.trim()) candidates.add(f.trim());
    }

    for (const raw of candidates) {
      const trimmed = raw.replace(/[。、！？!?,.\s]+$/g, '').trim();
      if (!trimmed) continue;
      const lower = trimmed.toLowerCase();
      if (!exactMap.has(lower)) {
        exactMap.set(lower, item);
      }
      if (JA_SCRIPT_RE.test(trimmed)) {
        if (!scriptSeen.has(trimmed)) {
          scriptSeen.set(trimmed, item);
        }
      } else if (lower.length >= 2) {
        if (!asciiSeen.has(lower)) {
          asciiSeen.set(lower, item);
        }
      }
    }
  }

  const scriptForms = Array.from(scriptSeen.entries())
    .map(([surface, item]) => ({ surface, item }))
    .sort((a, b) => b.surface.length - a.surface.length);

  const asciiForms = Array.from(asciiSeen.entries())
    .map(([surfaceLower, item]) => ({
      surfaceLower,
      regex: new RegExp(`(?<![a-zA-Z])${escapeRegExp(surfaceLower)}(?![a-zA-Z])`, 'i'),
      item,
    }))
    .sort((a, b) => b.surfaceLower.length - a.surfaceLower.length);

  cachedJaIndex = { catalogLength: catalog.length, exactMap, scriptForms, asciiForms };
  return cachedJaIndex;
}

export function findCourseVocabItemForToken(
  token: string,
  courseId: CourseId = getActiveCourseId()
): VocabItem | undefined {
  if (!token) return undefined;
  if (courseId === 'es') {
    return findVocabItemForToken(token);
  }
  if (courseId === 'de') {
    const cleaned = cleanGermanToken(token);
    if (!cleaned) return undefined;
    const idx = getDeVocabIndex();
    const direct = idx.formMap.get(cleaned);
    if (direct) return direct;
    // Also check stripped article if a two-word token like "der Kaffee" was passed
    const stripped = cleaned.replace(/^(der|die|das|ein|eine|einen|einem|einer)\s+/i, '').trim();
    return stripped ? idx.formMap.get(stripped) : undefined;
  }
  if (courseId === 'ja') {
    const trimmed = token.trim().replace(/^[「」『』（）()、。！？!?.,\s]+|[「」『』（）()、。！？!?.,\s]+$/g, '');
    if (!trimmed) return undefined;
    const idx = getJaVocabIndex();
    const exact = idx.exactMap.get(trimmed.toLowerCase());
    if (exact) return exact;
    if (JA_SCRIPT_RE.test(trimmed)) {
      for (const entry of idx.scriptForms) {
        if (trimmed.includes(entry.surface)) {
          return entry.item;
        }
      }
    }
    return undefined;
  }
  return findVocabItemForToken(token);
}

export function extractCourseVocabItemsFromText(
  text: string,
  courseId: CourseId = getActiveCourseId()
): VocabItem[] {
  if (!text) return [];
  if (courseId === 'es') {
    return extractVocabItemsFromText(text);
  }
  if (courseId === 'de') {
    const found = new Map<string, VocabItem>();
    const idx = getDeVocabIndex();
    const rawTokens = text.split(/[\s/]+/);
    const checkedFirst = new Set<string>();
    for (const raw of rawTokens) {
      const cleaned = cleanGermanToken(raw);
      if (!cleaned) continue;
      if (!checkedFirst.has(cleaned)) {
        checkedFirst.add(cleaned);
        const bucket = idx.multiwordByFirstWord.get(cleaned);
        if (bucket) {
          for (let j = 0; j < bucket.length; j++) {
            const entry = bucket[j];
            if (!found.has(entry.item.id) && entry.regex.test(text)) {
              found.set(entry.item.id, entry.item);
            }
          }
        }
      }
      const match = idx.formMap.get(cleaned);
      if (match) found.set(match.id, match);
    }
    return Array.from(found.values());
  }
  if (courseId === 'ja') {
    const found = new Map<string, VocabItem>();
    const idx = getJaVocabIndex();
    if (JA_SCRIPT_RE.test(text)) {
      let remaining = text;
      for (const entry of idx.scriptForms) {
        if (remaining.includes(entry.surface)) {
          found.set(entry.item.id, entry.item);
          remaining = remaining.split(entry.surface).join(' ');
        }
      }
    }
    for (const entry of idx.asciiForms) {
      if (entry.regex.test(text)) {
        found.set(entry.item.id, entry.item);
      }
    }
    return Array.from(found.values());
  }
  return extractVocabItemsFromText(text);
}
