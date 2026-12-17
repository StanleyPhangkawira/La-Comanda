import { useActiveCourse } from '../courses/activeCourse';
import {
  getCourseVocabById,
  getCourseVocabCatalog,
  useCourseBundleVersion,
} from '../courses/courseRegistry';
import React, { useState, useMemo, useEffect } from 'react';
import {
  DOMAIN_LABELS,
} from '../data/vocabCatalog';
import { getAlmanacWordDetails } from '../data/almanacDetails';
import {
  AlmanacDrillInputMode,
  StarDifficulty,
  TicketQuestion,
  VocabDomain,
} from '../types/game';
import { soundFX } from '../utils/sound';
import { isSpanishTtsSupported } from '../utils/spanishTts';
import { AlmanacWordModal } from './AlmanacWordModal';
import {
  ALMANAC_PAGE_SIZE,
  AlmanacSortMode,
  buildAlmanacDrillDeck,
  computeWorldWordCounts,
  extractWeakWordIds,
  filterAndSortAlmanacItems,
  paginateAlmanacItems,
  VerbPatternFilter,
  WordTypeTab,
} from './almanac/almanacFiltersAndPagination';
import { AlmanacFilterBar } from './almanac/AlmanacFilterBar';
import { AlmanacHeaderAndDrillBar } from './almanac/AlmanacHeaderAndDrillBar';
import { AlmanacWordGrid } from './almanac/AlmanacWordGrid';

interface AlmanacViewProps {
  discoveredWordIds: string[];
  unlockedWorlds: number[];
  preferredDifficulty?: StarDifficulty;
  wrongQuestions?: TicketQuestion[];
  initialDomainFilter?: VocabDomain | 'ALL';
  onJumpToTopicForDomain?: (domain: VocabDomain) => void;
  onStartAlmanacDrill?: (
    wordIds: string[],
    inputMode: AlmanacDrillInputMode,
    difficulty: StarDifficulty,
    title: string,
    subtitle: string
  ) => void;
}

export const AlmanacView: React.FC<AlmanacViewProps> = ({
  discoveredWordIds,
  unlockedWorlds,
  preferredDifficulty = 1,
  wrongQuestions = [],
  initialDomainFilter = 'ALL',
  onJumpToTopicForDomain,
  onStartAlmanacDrill,
}) => {
  const [selectedWorld, setSelectedWorld] = useState<number | 'ALL'>('ALL');
  const [selectedType, setSelectedType] = useState<WordTypeTab>('ALL');
  const [selectedDomain, setSelectedDomain] = useState<VocabDomain | 'ALL'>(initialDomainFilter);
  const [sortBy, setSortBy] = useState<AlmanacSortMode>('SHIFT');
  const [verbPattern, setVerbPattern] = useState<VerbPatternFilter>('ALL');
  const [weakOnly, setWeakOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showUndiscovered, setShowUndiscovered] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [drillInputMode, setDrillInputMode] = useState<AlmanacDrillInputMode>('MIXED');
  const [drillDifficulty, setDrillDifficulty] = useState<StarDifficulty>(preferredDifficulty);
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDomain(initialDomainFilter);
  }, [initialDomainFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedWorld, selectedType, selectedDomain, verbPattern, weakOnly, searchQuery, showUndiscovered, sortBy]);

  const discoveredSet = useMemo(() => new Set(discoveredWordIds), [discoveredWordIds]);
  const unlockedWorldSet = useMemo(() => new Set(unlockedWorlds), [unlockedWorlds]);
  const ttsAvailable = isSpanishTtsSupported();

  const weakWordIds = useMemo(() => extractWeakWordIds(wrongQuestions), [wrongQuestions]);
  const weakWordSet = useMemo(() => new Set(weakWordIds), [weakWordIds]);

  useEffect(() => {
    if (weakWordIds.length === 0 && weakOnly) {
      setWeakOnly(false);
    }
  }, [weakWordIds.length, weakOnly]);

  const [activeCourse] = useActiveCourse();
  const bundleVersion = useCourseBundleVersion();
  const courseCatalog = useMemo(
    () => getCourseVocabCatalog(activeCourse),
    [activeCourse, bundleVersion]
  );
  const courseVocabById = useMemo(
    () => getCourseVocabById(activeCourse),
    [activeCourse, bundleVersion]
  );
  const totalCatalog = courseCatalog.length;
  const allDiscoveredItems = useMemo(
    () => courseCatalog.filter((item) => discoveredSet.has(item.id)),
    [courseCatalog, discoveredSet]
  );
  const totalDiscovered = allDiscoveredItems.length;
  const pct = totalCatalog > 0 ? Math.round((totalDiscovered / totalCatalog) * 100) : 0;

  const worldCounts = useMemo(
    () => computeWorldWordCounts(discoveredSet),
    [discoveredSet, activeCourse, bundleVersion]
  );
  const domainOptions = useMemo(
    () => Object.entries(DOMAIN_LABELS) as Array<[VocabDomain, string]>,
    []
  );

  const filteredItems = useMemo(
    () =>
      filterAndSortAlmanacItems({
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
      }),
    [
      activeCourse,
      bundleVersion,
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
    ]
  );

  const pagination = useMemo(
    () => paginateAlmanacItems(filteredItems, currentPage, ALMANAC_PAGE_SIZE),
    [filteredItems, currentPage]
  );

  const discoveredFilteredIds = useMemo(
    () => filteredItems.filter((item) => discoveredSet.has(item.id)).map((item) => item.id),
    [filteredItems, discoveredSet]
  );

  const hasActiveFilter =
    selectedWorld !== 'ALL' ||
    selectedType !== 'ALL' ||
    selectedDomain !== 'ALL' ||
    verbPattern !== 'ALL' ||
    weakOnly ||
    searchQuery.trim().length > 0;

  const drillDeck = useMemo(
    () =>
      buildAlmanacDrillDeck({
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
      }),
    [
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
    ]
  );

  const selectedItem = useMemo(
    () => (selectedWordId && discoveredSet.has(selectedWordId) ? courseVocabById[selectedWordId] || null : null),
    [selectedWordId, discoveredSet, courseVocabById]
  );
  const selectedDetails = useMemo(
    () => (selectedItem ? getAlmanacWordDetails(selectedItem) : null),
    [selectedItem]
  );
  const selectedFilteredIdx = useMemo(
    () => (selectedItem ? discoveredFilteredIds.indexOf(selectedItem.id) : -1),
    [selectedItem, discoveredFilteredIds]
  );

  useEffect(() => {
    if (!selectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        soundFX.playUiBack();
        setSelectedWordId(null);
      } else if (e.key === 'ArrowLeft' && selectedFilteredIdx > 0) {
        e.preventDefault();
        soundFX.playUiClick();
        setSelectedWordId(discoveredFilteredIds[selectedFilteredIdx - 1]);
      } else if (
        e.key === 'ArrowRight' &&
        selectedFilteredIdx >= 0 &&
        selectedFilteredIdx < discoveredFilteredIds.length - 1
      ) {
        e.preventDefault();
        soundFX.playUiClick();
        setSelectedWordId(discoveredFilteredIds[selectedFilteredIdx + 1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem, selectedFilteredIdx, discoveredFilteredIds]);

  const handleResetFilters = () => {
    setSelectedWorld('ALL');
    setSelectedType('ALL');
    setSelectedDomain('ALL');
    setVerbPattern('ALL');
    setWeakOnly(false);
    setSearchQuery('');
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 desktop:block desktop:space-y-5">
      <AlmanacHeaderAndDrillBar
        totalDiscovered={totalDiscovered}
        totalCatalog={totalCatalog}
        pct={pct}
        searchQuery={searchQuery}
        onChangeSearch={setSearchQuery}
        showUndiscovered={showUndiscovered}
        onToggleUndiscovered={() => setShowUndiscovered((prev) => !prev)}
        drillDeck={drillDeck}
        drillInputMode={drillInputMode}
        onChangeDrillInputMode={setDrillInputMode}
        drillDifficulty={drillDifficulty}
        onChangeDrillDifficulty={setDrillDifficulty}
        onStartAlmanacDrill={onStartAlmanacDrill}
      />

      <AlmanacFilterBar
        selectedWorld={selectedWorld}
        onSelectWorld={setSelectedWorld}
        worldCounts={worldCounts}
        selectedType={selectedType}
        onSelectType={(tab) => {
          setSelectedType(tab);
          if (tab !== 'verb') setVerbPattern('ALL');
        }}
        verbPattern={verbPattern}
        onSelectVerbPattern={setVerbPattern}
        weakOnly={weakOnly}
        onToggleWeakOnly={() => setWeakOnly((prev) => !prev)}
        weakWordCount={weakWordIds.length}
        selectedDomain={selectedDomain}
        onSelectDomain={setSelectedDomain}
        domainOptions={domainOptions}
        sortBy={sortBy}
        onChangeSort={setSortBy}
        onJumpToTopicForDomain={onJumpToTopicForDomain}
      />

      <AlmanacWordGrid
        pagination={pagination}
        totalDiscovered={totalDiscovered}
        hasActiveFilter={hasActiveFilter}
        discoveredSet={discoveredSet}
        unlockedWorldSet={unlockedWorldSet}
        ttsAvailable={ttsAvailable}
        onSelectWord={setSelectedWordId}
        onPageChange={setCurrentPage}
        onResetFilters={handleResetFilters}
      />

      {selectedItem && selectedDetails && (
        <AlmanacWordModal
          item={selectedItem}
          details={selectedDetails}
          currentIndex={selectedFilteredIdx}
          totalCount={discoveredFilteredIds.length}
          onClose={() => setSelectedWordId(null)}
          onPrev={() => setSelectedWordId(discoveredFilteredIds[selectedFilteredIdx - 1])}
          onNext={() => setSelectedWordId(discoveredFilteredIds[selectedFilteredIdx + 1])}
        />
      )}
    </div>
  );
};
