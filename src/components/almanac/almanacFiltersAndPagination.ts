import { CourseId, getActiveCourseId, getActiveCourseMeta } from '../../courses/activeCourse';
import {
  extractCourseVocabItemsFromText,
  getCourseVocabById,
  getCourseVocabCatalog,
} from '../../courses/courseRegistry';
import {
  ALL_VERBS,
  DOMAIN_LABELS,
} from '../../data/vocabCatalog';
import {
  TicketQuestion,
  VerbEntry,
  VocabDomain,
  VocabItem,
  VocabWordType,
} from '../../types/game';

export type WordTypeTab = 'ALL' | VocabWordType;
export type AlmanacSortMode = 'SHIFT' | 'AZ' | 'DOMAIN';
export type VerbPatternFilter = 'ALL' | 'REGULAR' | 'BOOT' | 'IRREGULAR' | 'REFLEXIVE';

export const ALMANAC_PAGE_SIZE = 60;

export interface AlmanacFilterCriteria {
  selectedWorld: number | 'ALL';
  selectedType: WordTypeTab;
  selectedDomain: VocabDomain | 'ALL';
  verbPattern: VerbPatternFilter;
  weakOnly: boolean;
  weakWordSet: Set<string>;
  searchQuery: string;
  showUndiscovered: boolean;
  discoveredSet: Set<string>;
  sortBy: AlmanacSortMode;
}

export interface WorldWordCount {
  total: number;
  found: number;
}

export interface AlmanacPaginationResult<T> {
  pageItems: T[];
  totalItems: number;
  totalPages: number;
  safePage: number;
  startIndex: number;
  endIndex: number;
}

interface IndexedAlmanacEntry {
  item: VocabItem;
  headwordLower: string;
  englishLower: string;
  domainLower: string;
  formsLower: string[];
}

const ES_COLLATOR = new Intl.Collator('es');
const EN_COLLATOR = new Intl.Collator('en');

let _verbEntryById: Map<string, VerbEntry> | null = null;
function getVerbEntryById(): Map<string, VerbEntry> {
  if (!_verbEntryById) {
    _verbEntryById = new Map<string, VerbEntry>(ALL_VERBS.map((v) => [v.id, v]));
  }
  return _verbEntryById;
}

/** Pre-lowercased search index cached lazily per course (never caches an unloaded empty bundle). */
const SEARCHABLE_BY_COURSE = new Map<CourseId, IndexedAlmanacEntry[]>();
function getSearchableCatalog(courseId: CourseId = getActiveCourseId()): IndexedAlmanacEntry[] {
  const catalog = getCourseVocabCatalog(courseId);
  if (catalog.length === 0) return [];
  let cached = SEARCHABLE_BY_COURSE.get(courseId);
  if (!cached || cached.length !== catalog.length) {
    cached = catalog.map((item) => ({
      item,
      headwordLower: item.headword.toLowerCase(),
      englishLower: item.english.toLowerCase(),
      domainLower: DOMAIN_LABELS[item.domain].toLowerCase(),
      formsLower: item.forms.map((f) => f.toLowerCase()),
    }));
    SEARCHABLE_BY_COURSE.set(courseId, cached);
  }
  return cached;
}

export function matchesVerbPattern(itemId: string, filter: VerbPatternFilter): boolean {
  if (filter === 'ALL') return true;
  const activeCourse = getActiveCourseId();
  if (activeCourse !== 'es') {
    const item = getCourseVocabById(activeCourse)[itemId];
    if (!item || item.wordType !== 'verb') return false;
    const pos = (item.partOfSpeechLabel || '').toLowerCase();
    const headLower = item.headword.toLowerCase();
    if (filter === 'REFLEXIVE') {
      return pos.includes('reflex') || headLower.startsWith('sich ');
    }
    if (filter === 'IRREGULAR') {
      return (
        pos.includes('irreg') ||
        pos.includes('modal') ||
        pos.includes('strong') ||
        pos.includes('suru') ||
        pos.includes('kuru')
      );
    }
    if (filter === 'BOOT') {
      return (
        pos.includes('stem') ||
        pos.includes('vowel') ||
        pos.includes('separable') ||
        pos.includes('ichidan') ||
        pos.includes('godan')
      );
    }
    if (filter === 'REGULAR') {
      return (
        !pos.includes('irreg') &&
        !pos.includes('reflex') &&
        !pos.includes('modal') &&
        !headLower.startsWith('sich ')
      );
    }
    return true;
  }
  if (itemId === 'v_ser' || itemId === 'v_estar' || itemId === 'v_hay') {
    return filter === 'IRREGULAR';
  }
  const verb = getVerbEntryById().get(itemId);
  if (!verb) {
    return filter === 'IRREGULAR';
  }
  if (filter === 'REFLEXIVE') return Boolean(verb.isReflexive);
  if (filter === 'REGULAR') return verb.type === 'ar' || verb.type === 'er' || verb.type === 'ir';
  if (filter === 'BOOT') {
    return (
      verb.type === 'stem_e_ie' ||
      verb.type === 'stem_o_ue' ||
      verb.type === 'stem_e_i' ||
      verb.type === 'stem_u_ue'
    );
  }
  if (filter === 'IRREGULAR') return verb.type === 'irregular';
  return true;
}

/** Computes total and discovered word counts per world in a single O(N) pass. */
export function computeWorldWordCounts(discoveredSet: Set<string>): Map<number, WorldWordCount> {
  const counts = new Map<number, WorldWordCount>();
  for (let i = 0; i < getCourseVocabCatalog().length; i++) {
    const item = getCourseVocabCatalog()[i];
    let entry = counts.get(item.world);
    if (!entry) {
      entry = { total: 0, found: 0 };
      counts.set(item.world, entry);
    }
    entry.total += 1;
    if (discoveredSet.has(item.id)) {
      entry.found += 1;
    }
  }
  return counts;
}

/** Filters and sorts getCourseVocabCatalog() using pre-lowercased fields. */
export function filterAndSortAlmanacItems(criteria: AlmanacFilterCriteria): VocabItem[] {
  const {
    selectedWorld,
    selectedType,
    selectedDomain,
    verbPattern,
    weakOnly,
    weakWordSet,
    searchQuery,
    showUndiscovered,
    discoveredSet,
    sortBy,
  } = criteria;

  const q = searchQuery.trim().toLowerCase();
  const matched: VocabItem[] = [];

  for (let i = 0; i < getSearchableCatalog().length; i++) {
    const entry = getSearchableCatalog()[i];
    const { item } = entry;
    if (selectedWorld !== 'ALL' && item.world !== selectedWorld) continue;
    if (selectedType !== 'ALL' && item.wordType !== selectedType) continue;
    if (selectedDomain !== 'ALL' && item.domain !== selectedDomain) continue;
    if (selectedType === 'verb' && !matchesVerbPattern(item.id, verbPattern)) continue;
    if (weakOnly && !weakWordSet.has(item.id)) continue;

    const isFound = discoveredSet.has(item.id);
    if (!showUndiscovered && !isFound) continue;

    if (q) {
      if (!isFound) continue;
      const matches =
        entry.headwordLower.includes(q) ||
        entry.englishLower.includes(q) ||
        entry.domainLower.includes(q) ||
        entry.formsLower.some((f) => f.includes(q));
      if (!matches) continue;
    }

    matched.push(item);
  }

  matched.sort((a, b) => {
    const aFound = discoveredSet.has(a.id) ? 0 : 1;
    const bFound = discoveredSet.has(b.id) ? 0 : 1;
    if (aFound !== bFound) return aFound - bFound;
    if (sortBy === 'AZ') {
      return ES_COLLATOR.compare(a.headword, b.headword);
    }
    if (sortBy === 'DOMAIN') {
      const domCmp = EN_COLLATOR.compare(DOMAIN_LABELS[a.domain], DOMAIN_LABELS[b.domain]);
      if (domCmp !== 0) return domCmp;
    }
    return a.unlockShift - b.unlockShift;
  });

  return matched;
}

/** Returns a windowed page slice with 1-based display bounds. */
export function paginateAlmanacItems<T>(
  items: T[],
  page: number,
  pageSize: number = ALMANAC_PAGE_SIZE
): AlmanacPaginationResult<T> {
  const safeSize = Math.max(1, Math.floor(pageSize) || ALMANAC_PAGE_SIZE);
  const totalItems = items.length;
  if (totalItems === 0) {
    return {
      pageItems: [],
      totalItems: 0,
      totalPages: 1,
      safePage: 1,
      startIndex: 0,
      endIndex: 0,
    };
  }
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const rawPage = Number.isFinite(page) ? Math.floor(page) : 1;
  const safePage = Math.max(1, Math.min(totalPages, rawPage));
  const offset = (safePage - 1) * safeSize;
  const pageItems = items.slice(offset, offset + safeSize);

  return {
    pageItems,
    totalItems,
    totalPages,
    safePage,
    startIndex: offset + 1,
    endIndex: offset + pageItems.length,
  };
}

/** Builds compact page numbers with ellipsis markers for large page counts. */
export function getVisiblePageNumbers(
  currentPage: number,
  totalPages: number
): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    pages.push('ellipsis');
  }
  for (let p = windowStart; p <= windowEnd; p++) {
    pages.push(p);
  }
  if (windowEnd < totalPages - 1) {
    pages.push('ellipsis');
  }
  pages.push(totalPages);
  return pages;
}

/** Collects unique vocab IDs referenced in missed shift tickets. */
export function extractWeakWordIds(wrongQuestions: TicketQuestion[]): string[] {
  const ids = new Set<string>();
  for (const q of wrongQuestions) {
    for (const fid of q.featuredWordIds || []) {
      if (getCourseVocabById()[fid]) ids.add(fid);
    }
    for (const item of extractCourseVocabItemsFromText(q.spanishPrompt)) {
      ids.add(item.id);
    }
    for (const item of extractCourseVocabItemsFromText(q.correctAnswer)) {
      ids.add(item.id);
    }
  }
  return Array.from(ids);
}

export interface AlmanacDrillDeck {
  wordIds: string[];
  deckLabel: string;
  title: string;
  subtitle: string;
}

/** Builds the active 1-to-1 ES<->EN drill deck from current filters or collected words. */
export function buildAlmanacDrillDeck(params: {
  weakOnly: boolean;
  weakWordIds: string[];
  totalDiscovered: number;
  hasActiveFilter: boolean;
  discoveredFilteredIds: string[];
  selectedWorld: number | 'ALL';
  selectedDomain: VocabDomain | 'ALL';
  selectedType: WordTypeTab;
  searchQuery: string;
  allDiscoveredItems: VocabItem[];
}): AlmanacDrillDeck {
  const {
    weakOnly,
    weakWordIds,
    totalDiscovered,
    hasActiveFilter,
    discoveredFilteredIds,
    selectedWorld,
    selectedDomain,
    selectedType,
    searchQuery,
    allDiscoveredItems,
  } = params;

  const pairTag = `${getActiveCourseMeta().shortCode} ↔ EN`;
  if (weakOnly && weakWordIds.length > 0) {
    return {
      wordIds: weakWordIds,
      deckLabel: `Weak Words (${weakWordIds.length})`,
      title: 'Weak Words Review',
      subtitle: `${weakWordIds.length} missed words · ${pairTag}`,
    };
  }
  if (totalDiscovered === 0) {
    const starterWords = [...getCourseVocabCatalog()]
      .sort((a, b) => a.unlockShift - b.unlockShift)
      .slice(0, 12);
    return {
      wordIds: starterWords.map((w) => w.id),
      deckLabel: 'Starter Pack (12)',
      title: 'Almanac Starter Pack',
      subtitle: `12 World-1 words · ${pairTag}`,
    };
  }
  if (hasActiveFilter && discoveredFilteredIds.length > 0 && discoveredFilteredIds.length < totalDiscovered) {
    const parts: string[] = [];
    if (selectedWorld !== 'ALL') parts.push(`W${selectedWorld}`);
    if (selectedDomain !== 'ALL') parts.push(DOMAIN_LABELS[selectedDomain]);
    if (selectedType !== 'ALL') parts.push(`${selectedType}s`);
    if (searchQuery.trim()) parts.push(`"${searchQuery.trim()}"`);
    return {
      wordIds: discoveredFilteredIds,
      deckLabel: `Filtered (${discoveredFilteredIds.length})`,
      title: `Almanac · ${parts.join(' ')}`,
      subtitle: `${discoveredFilteredIds.length} words · ${pairTag}`,
    };
  }
  return {
    wordIds: allDiscoveredItems.map((i) => i.id),
    deckLabel: `Collected (${totalDiscovered})`,
    title: 'Almanac Translations',
    subtitle: `${totalDiscovered} collected words · ${pairTag}`,
  };
}
