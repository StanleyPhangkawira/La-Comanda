import { describe, expect, it } from 'vitest';
import { ALMANAC_CATALOG, getEnglishMultiwordPhrases } from '../../data/vocabCatalog';
import { getWorldForLevel, TOTAL_WORLDS } from '../../data/curriculum/worldScale';
import {
  ALMANAC_PAGE_SIZE,
  computeWorldWordCounts,
  filterAndSortAlmanacItems,
  getVisiblePageNumbers,
  paginateAlmanacItems,
} from '../almanac/almanacFiltersAndPagination';
import {
  ENGLISH_MULTIWORD_BY_FIRST_WORD,
  MULTIWORD_BY_FIRST_WORD,
  segmentEnglishText,
  segmentSpanishText,
} from '../highlightTextSegmentation';

describe('HighlightableSpanishText first-word Map indexing', () => {
  it('indexes every Spanish multiword headword longest-first per bucket', () => {
    const multiwordItems = ALMANAC_CATALOG.filter((item) => item.headword.includes(' '));
    let totalIndexed = 0;

    for (const bucket of MULTIWORD_BY_FIRST_WORD.values()) {
      totalIndexed += bucket.length;
      for (let i = 1; i < bucket.length; i++) {
        expect(bucket[i - 1].headword.length).toBeGreaterThanOrEqual(bucket[i].headword.length);
      }
    }

    expect(totalIndexed).toBe(multiwordItems.length);
    expect(MULTIWORD_BY_FIRST_WORD.size).toBeGreaterThan(50);
  });

  it('indexes every English multiword phrase longest-first per bucket', () => {
    const englishPhrases = getEnglishMultiwordPhrases();
    let totalIndexed = 0;

    for (const bucket of ENGLISH_MULTIWORD_BY_FIRST_WORD.values()) {
      totalIndexed += bucket.length;
      for (let i = 1; i < bucket.length; i++) {
        expect(bucket[i - 1].phrase.length).toBeGreaterThanOrEqual(bucket[i].phrase.length);
      }
    }

    expect(totalIndexed).toBe(englishPhrases.length);
  });

  it('segments Spanish and English multiword phrases accurately at boundaries', () => {
    const esSegs = segmentSpanishText('Buenos días, por favor. De acuerdo.');
    const esMatchedHeads = esSegs
      .filter((s) => s.vocabItem)
      .map((s) => s.vocabItem!.headword.toLowerCase());

    expect(esMatchedHeads).toContain('buenos días');
    expect(esMatchedHeads).toContain('por favor');

    const nonBoundarySegs = segmentSpanishText('buenos díasx');
    expect(nonBoundarySegs.some((s) => s.vocabItem?.headword.toLowerCase() === 'buenos días')).toBe(
      false
    );

    const enSegs = segmentEnglishText('Good morning, please!');
    expect(enSegs.some((s) => s.vocabItem && s.raw.toLowerCase() === 'good morning')).toBe(true);
  });

  it('produces identical Spanish segmentation to a linear multiword scan', () => {
    const linearMultiword = ALMANAC_CATALOG.filter((item) => item.headword.includes(' ')).sort(
      (a, b) => b.headword.length - a.headword.length
    );
    const samples = ALMANAC_CATALOG.slice(0, 100).map((i) => i.exampleEs);

    for (const sample of samples) {
      const fast = segmentSpanishText(sample);
      // Verify first multiword match via linear scan matches fast segmentation on every cursor
      let pos = 0;
      for (const seg of fast) {
        expect(sample.slice(pos, pos + seg.raw.length)).toBe(seg.raw);
        if (seg.vocabItem && seg.raw.includes(' ')) {
          const prevChar = pos > 0 ? sample[pos - 1] : ' ';
          expect(pos === 0 || /[\s¡¿"'“‘([{-]/.test(prevChar)).toBe(true);
          const remLower = sample.slice(pos).toLowerCase();
          const linearHit = linearMultiword.find((p) => {
            const hw = p.headword.toLowerCase();
            return (
              remLower.startsWith(hw) &&
              /[\s.,!?;:"'”’)\]}-]/.test(sample[pos + hw.length] ?? ' ')
            );
          });
          expect(linearHit?.id).toBe(seg.vocabItem.id);
        }
        pos += seg.raw.length;
      }
      expect(pos).toBe(sample.length);
    }
  });

  it('segments 500 Spanish and English sentences rapidly using O(1) bucket lookups', () => {
    const sampleEs = ALMANAC_CATALOG.slice(0, 250).map((item) => item.exampleEs);
    const sampleEn = ALMANAC_CATALOG.slice(0, 250).map((item) => item.exampleEn);

    const t0 = performance.now();
    for (let i = 0; i < sampleEs.length; i++) {
      segmentSpanishText(sampleEs[i]);
      segmentEnglishText(sampleEn[i]);
    }
    const elapsedMs = performance.now() - t0;

    expect(elapsedMs).toBeLessThan(1500);
  });
});

describe('Almanac 4,600+ catalog filtering and pagination', () => {
  it('computes world counts for all 12 worlds summing to full catalog', () => {
    const discovered = new Set(ALMANAC_CATALOG.slice(0, 120).map((i) => i.id));
    const counts = computeWorldWordCounts(discovered);

    let sumTotal = 0;
    let sumFound = 0;
    for (let w = 1; w <= TOTAL_WORLDS; w++) {
      const entry = counts.get(w);
      expect(entry).toBeDefined();
      expect(entry!.total).toBeGreaterThan(0);
      sumTotal += entry!.total;
      sumFound += entry!.found;
    }

    expect(sumTotal).toBe(ALMANAC_CATALOG.length);
    expect(sumFound).toBe(120);
  });

  it('paginates full ALMANAC_CATALOG into 60-item windows cleanly', () => {
    const allIds = new Set(ALMANAC_CATALOG.map((i) => i.id));
    const t0 = performance.now();
    const filtered = filterAndSortAlmanacItems({
      selectedWorld: 'ALL',
      selectedType: 'ALL',
      selectedDomain: 'ALL',
      verbPattern: 'ALL',
      weakOnly: false,
      weakWordSet: new Set(),
      searchQuery: '',
      showUndiscovered: true,
      discoveredSet: allIds,
      sortBy: 'SHIFT',
    });
    const filterMs = performance.now() - t0;

    expect(filtered.length).toBe(ALMANAC_CATALOG.length);
    expect(filtered.length).toBeGreaterThan(4000);
    expect(filterMs).toBeLessThan(500);

    const page1 = paginateAlmanacItems(filtered, 1, ALMANAC_PAGE_SIZE);
    expect(page1.pageItems.length).toBe(60);
    expect(page1.startIndex).toBe(1);
    expect(page1.endIndex).toBe(60);
    expect(page1.totalPages).toBe(Math.ceil(filtered.length / 60));

    const lastPage = paginateAlmanacItems(filtered, 9999, ALMANAC_PAGE_SIZE);
    expect(lastPage.safePage).toBe(page1.totalPages);
    expect(lastPage.endIndex).toBe(filtered.length);

    const empty = paginateAlmanacItems([], 1, ALMANAC_PAGE_SIZE);
    expect(empty).toEqual({
      pageItems: [],
      totalItems: 0,
      totalPages: 1,
      safePage: 1,
      startIndex: 0,
      endIndex: 0,
    });

    const tokens = getVisiblePageNumbers(5, page1.totalPages);
    expect(tokens.length).toBeLessThanOrEqual(9);
    expect(tokens[0]).toBe(1);
    expect(tokens[tokens.length - 1]).toBe(page1.totalPages);
  });

  it('filters by world, search query (discovered-only), and StudyHub worldScale bounds', () => {
    const w12Items = ALMANAC_CATALOG.filter((i) => i.world === 12);
    const discovered = new Set(w12Items.slice(0, 5).map((i) => i.id));

    const searchRes = filterAndSortAlmanacItems({
      selectedWorld: 12,
      selectedType: 'ALL',
      selectedDomain: 'ALL',
      verbPattern: 'ALL',
      weakOnly: false,
      weakWordSet: new Set(),
      searchQuery: w12Items[0].headword,
      showUndiscovered: true,
      discoveredSet: discovered,
      sortBy: 'AZ',
    });

    expect(searchRes.some((i) => i.id === w12Items[0].id)).toBe(true);
    expect(searchRes.every((i) => i.world === 12 && discovered.has(i.id))).toBe(true);

    expect(getWorldForLevel(16)).toBe(1);
    expect(getWorldForLevel(17)).toBe(2);
    expect(getWorldForLevel(192)).toBe(12);
    expect(getWorldForLevel(193)).toBe(1);
    expect(getWorldForLevel(384)).toBe(12);
  });
});
