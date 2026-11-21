import React, { useState, useMemo, useEffect } from 'react';
import {
  ALMANAC_CATALOG,
  ALL_VERBS,
  DOMAIN_LABELS,
  extractVocabItemsFromText,
  VOCAB_BY_ID,
} from '../data/vocabCatalog';
import { getAlmanacWordDetails } from '../data/almanacDetails';
import { WORLDS } from '../data/curriculum';
import {
  AlmanacDrillInputMode,
  StarDifficulty,
  TicketQuestion,
  VerbEntry,
  VocabDomain,
  VocabWordType,
} from '../types/game';
import { soundFX } from '../utils/sound';
import { isSpanishTtsSupported, speakSpanish } from '../utils/spanishTts';
import { AlmanacWordModal } from './AlmanacWordModal';
import {
  Search,
  Lock,
  BookOpen,
  Play,
  ArrowLeftRight,
  Star,
  RotateCcw,
  ChevronRight,
  Volume2,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';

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

type WordTypeTab = 'ALL' | VocabWordType;
type AlmanacSortMode = 'SHIFT' | 'AZ' | 'DOMAIN';
type VerbPatternFilter = 'ALL' | 'REGULAR' | 'BOOT' | 'IRREGULAR' | 'REFLEXIVE';

const VERB_ENTRY_BY_ID = new Map<string, VerbEntry>(ALL_VERBS.map((v) => [v.id, v]));

function matchesVerbPattern(itemId: string, filter: VerbPatternFilter): boolean {
  if (filter === 'ALL') return true;
  if (itemId === 'v_ser' || itemId === 'v_estar' || itemId === 'v_hay') {
    return filter === 'IRREGULAR';
  }
  const verb = VERB_ENTRY_BY_ID.get(itemId);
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
  const [drillInputMode, setDrillInputMode] = useState<AlmanacDrillInputMode>('MIXED');
  const [drillDifficulty, setDrillDifficulty] = useState<StarDifficulty>(preferredDifficulty);
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDomain(initialDomainFilter);
  }, [initialDomainFilter]);

  const discoveredSet = useMemo(() => new Set(discoveredWordIds), [discoveredWordIds]);
  const unlockedWorldSet = useMemo(() => new Set(unlockedWorlds), [unlockedWorlds]);
  const ttsAvailable = isSpanishTtsSupported();

  const weakWordIds = useMemo(() => {
    const ids = new Set<string>();
    for (const q of wrongQuestions) {
      for (const fid of q.featuredWordIds || []) {
        if (VOCAB_BY_ID[fid]) ids.add(fid);
      }
      for (const item of extractVocabItemsFromText(q.spanishPrompt)) {
        ids.add(item.id);
      }
      for (const item of extractVocabItemsFromText(q.correctAnswer)) {
        ids.add(item.id);
      }
    }
    return Array.from(ids);
  }, [wrongQuestions]);

  const weakWordSet = useMemo(() => new Set(weakWordIds), [weakWordIds]);

  useEffect(() => {
    if (weakWordIds.length === 0 && weakOnly) {
      setWeakOnly(false);
    }
  }, [weakWordIds.length, weakOnly]);

  const totalCatalog = ALMANAC_CATALOG.length;
  const allDiscoveredItems = useMemo(
    () => ALMANAC_CATALOG.filter((item) => discoveredSet.has(item.id)),
    [discoveredSet]
  );
  const totalDiscovered = allDiscoveredItems.length;

  const typeTabs: Array<{ id: WordTypeTab; label: string }> = [
    { id: 'ALL', label: 'All Types' },
    { id: 'noun', label: 'Nouns' },
    { id: 'verb', label: 'Verbs' },
    { id: 'adjective', label: 'Adjectives' },
    { id: 'phrase', label: 'Phrases' },
  ];

  const domainOptions = useMemo(
    () => Object.entries(DOMAIN_LABELS) as Array<[VocabDomain, string]>,
    []
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALMANAC_CATALOG.filter((item) => {
      if (selectedWorld !== 'ALL' && item.world !== selectedWorld) return false;
      if (selectedType !== 'ALL' && item.wordType !== selectedType) return false;
      if (selectedDomain !== 'ALL' && item.domain !== selectedDomain) return false;
      if (selectedType === 'verb' && !matchesVerbPattern(item.id, verbPattern)) return false;
      if (weakOnly && !weakWordSet.has(item.id)) return false;
      const isFound = discoveredSet.has(item.id);
      if (!showUndiscovered && !isFound) return false;
      if (q) {
        if (!isFound) return false;
        const matchesHead = item.headword.toLowerCase().includes(q);
        const matchesEng = item.english.toLowerCase().includes(q);
        const matchesDomain = DOMAIN_LABELS[item.domain].toLowerCase().includes(q);
        const matchesForms = item.forms.some((f) => f.includes(q));
        if (!matchesHead && !matchesEng && !matchesDomain && !matchesForms) return false;
      }
      return true;
    }).sort((a, b) => {
      const aFound = discoveredSet.has(a.id) ? 0 : 1;
      const bFound = discoveredSet.has(b.id) ? 0 : 1;
      if (aFound !== bFound) return aFound - bFound;
      if (sortBy === 'AZ') {
        return a.headword.localeCompare(b.headword, 'es');
      }
      if (sortBy === 'DOMAIN') {
        const domCmp = DOMAIN_LABELS[a.domain].localeCompare(DOMAIN_LABELS[b.domain]);
        if (domCmp !== 0) return domCmp;
      }
      return a.unlockShift - b.unlockShift;
    });
  }, [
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
  ]);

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

  const drillDeck = useMemo(() => {
    if (weakOnly && weakWordIds.length > 0) {
      return {
        wordIds: weakWordIds,
        deckLabel: `Weak Words (${weakWordIds.length})`,
        title: 'Weak Words Review',
        subtitle: `${weakWordIds.length} missed words · ES ↔ EN`,
      };
    }
    if (totalDiscovered === 0) {
      const starterWords = [...ALMANAC_CATALOG]
        .sort((a, b) => a.unlockShift - b.unlockShift)
        .slice(0, 12);
      return {
        wordIds: starterWords.map((w) => w.id),
        deckLabel: 'Starter Pack (12)',
        title: 'Almanac Starter Pack',
        subtitle: '12 World-1 words · ES ↔ EN',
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
        subtitle: `${discoveredFilteredIds.length} words · ES ↔ EN`,
      };
    }
    return {
      wordIds: allDiscoveredItems.map((i) => i.id),
      deckLabel: `Collected (${totalDiscovered})`,
      title: 'Almanac Translations',
      subtitle: `${totalDiscovered} collected words · ES ↔ EN`,
    };
  }, [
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
  ]);

  const pct = totalCatalog > 0 ? Math.round((totalDiscovered / totalCatalog) * 100) : 0;

  const selectedItem = useMemo(
    () => (selectedWordId && discoveredSet.has(selectedWordId) ? VOCAB_BY_ID[selectedWordId] || null : null),
    [selectedWordId, discoveredSet]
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

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 desktop:block desktop:space-y-5">
      {/* Progress, Search & 1-to-1 Translation Drill Bar */}
      <div className="rounded-2xl desktop:rounded-3xl cozy-slab-cream text-[#2A1824] p-2.5 desktop:p-5 space-y-2 desktop:space-y-4 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2 desktop:gap-4">
          <div className="flex items-center gap-2 desktop:gap-3">
            <div className="w-8 h-8 desktop:w-12 desktop:h-12 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] shadow-[0_3px_0_#9A571A] desktop:shadow-[0_4px_0_#9A571A,inset_0_2px_0_rgba(255,255,255,0.65)] flex items-center justify-center text-[#2A1824] shrink-0">
              <BookOpen className="w-4 h-4 desktop:w-6 desktop:h-6" />
            </div>
            <div>
              <div className="hidden desktop:block text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                Spanish Word Almanac
              </div>
              <div className="text-sm desktop:text-2xl font-display font-bold text-[#2A1824] font-mono tabular-nums">
                {totalDiscovered}/{totalCatalog} <span className="hidden desktop:inline">Words</span> ({pct}%)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 desktop:gap-3 flex-1 max-w-lg justify-end">
            <div className="relative flex-1 min-w-[120px]">
              <Search className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-[#694656] absolute left-2.5 desktop:left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search words..."
                className="w-full pl-8 desktop:pl-10 pr-2.5 desktop:pr-4 py-1.5 desktop:py-2.5 rounded-xl desktop:rounded-2xl bg-[#F3E9D8] shadow-[inset_0_2px_4px_rgba(42,24,36,0.12)] text-xs desktop:text-sm font-semibold text-[#2A1824] placeholder:text-[#8C6275] focus:outline-none focus:ring-2 focus:ring-[#F7BA55]"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setShowUndiscovered((prev) => !prev);
              }}
              className="px-2.5 py-1.5 desktop:px-3.5 desktop:py-2.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#F7EFE2] to-[#E6D6BC] hover:brightness-105 text-[#3D2432] shadow-[0_3px_0_#C2AF8E] desktop:shadow-[0_4px_0_#C2AF8E,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] text-[11px] desktop:text-xs font-display font-bold whitespace-nowrap cursor-pointer transition-all"
            >
              <span className="desktop:hidden">{showUndiscovered ? 'All' : 'Found'}</span>
              <span className="hidden desktop:inline">
                {showUndiscovered ? 'Showing Locked Slots' : 'Collected Only'}
              </span>
            </button>
          </div>
        </div>

        {/* Collection Progress Bar (Desktop only) */}
        <div className="hidden desktop:block h-3.5 w-full rounded-full bg-[#E8DBC5] p-[3px] shadow-[inset_0_2px_3px_rgba(42,24,36,0.14)] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#38A88D] via-[#4FD1B8] to-[#83E4D1] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* 1-to-1 Translation Play Deck */}
        {onStartAlmanacDrill && (
          <div className="pt-1.5 desktop:pt-3 border-t border-dashed desktop:border-t-2 border-[#DFCEB2] flex flex-wrap items-center justify-between gap-2 desktop:gap-3">
            <div className="hidden desktop:flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#412836] text-[#FDE68A] shadow-[0_3px_0_#24131D] flex items-center justify-center shrink-0">
                <ArrowLeftRight className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-display font-bold text-[#2A1824] leading-tight">
                  1-to-1 Translations (ES ↔ EN)
                </div>
                <div className="text-xs font-mono font-bold text-[#2E856E]">
                  Deck: {drillDeck.deckLabel}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 desktop:gap-2.5 w-full desktop:w-auto justify-between desktop:justify-end">
              {/* Input Mode Selector */}
              <div className="flex flex-wrap items-center gap-0.5 desktop:gap-1 bg-[#E8DBC5] p-0.5 desktop:p-1 rounded-xl desktop:rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.12)]">
                {(
                  [
                    { id: 'MIXED', label: 'Mixed' },
                    { id: 'CHOICE_ONLY', label: 'Choices' },
                    { id: 'WRITING_CLOZE', label: 'Typing' },
                    { id: 'WORD_BANK', label: 'Word Bank' },
                    { id: 'FILL_BLANKS', label: 'Fill Blanks' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setDrillInputMode(mode.id);
                    }}
                    className={`px-2 py-1 desktop:px-2.5 desktop:py-1.5 rounded-lg desktop:rounded-xl font-display font-bold text-[11px] desktop:text-xs whitespace-nowrap transition-all cursor-pointer ${
                      drillInputMode === mode.id
                        ? 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_2px_0_#24131D]'
                        : 'text-[#4B303D] hover:bg-[#DFCEB2]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 shrink-0 ml-auto desktop:ml-0">
                {/* Difficulty Selector */}
                <div className="flex items-center gap-0.5 desktop:gap-1 bg-[#E8DBC5] p-0.5 desktop:p-1 rounded-xl desktop:rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.12)] shrink-0">
                  {([1, 2, 3] as StarDifficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setDrillDifficulty(diff);
                      }}
                      className={`px-2 py-1 desktop:px-2.5 desktop:py-1.5 rounded-lg desktop:rounded-xl font-display font-bold text-[11px] desktop:text-xs flex items-center gap-0.5 transition-all cursor-pointer ${
                        drillDifficulty === diff
                          ? 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_2px_0_#24131D]'
                          : 'text-[#4B303D] hover:bg-[#DFCEB2]'
                      }`}
                    >
                      <span>{diff}</span>
                      <Star className="w-2.5 h-2.5 desktop:w-3 desktop:h-3 fill-[#F7BA55] text-[#B45309]" />
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiNode();
                    onStartAlmanacDrill(
                      drillDeck.wordIds,
                      drillInputMode,
                      drillDifficulty,
                      drillDeck.title,
                      drillDeck.subtitle
                    );
                  }}
                  className="px-3 py-1.5 desktop:px-5 desktop:py-2.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-xs desktop:text-sm shadow-[0_3px_0_#17473B] desktop:shadow-[0_4px_0_#17473B,inset_0_1.5px_0_rgba(255,255,255,0.35)] active:shadow-[0_1px_0_#17473B] active:translate-y-[3px] transition-all flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0"
                >
                  <Play className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 fill-current" />
                  <span>Play</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* World Filter Tabs */}
      <div className="flex items-center gap-1.5 desktop:gap-2 overflow-x-auto desktop:flex-wrap bistro-scroll-none shrink-0">
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            setSelectedWorld('ALL');
          }}
          className={`px-2.5 py-1 desktop:px-3.5 desktop:py-2 rounded-xl desktop:rounded-2xl font-display font-bold text-[11px] desktop:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-[2px] ${
            selectedWorld === 'ALL'
              ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F3E7D3] text-[#2A1824] shadow-[0_3px_0_#C9832B] desktop:shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.9)]'
              : 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#E8D8C0] hover:brightness-110 shadow-[0_3px_0_#24131D] desktop:shadow-[0_4px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.12)]'
          }`}
        >
          All Worlds
        </button>
        {WORLDS.map((w) => {
          const worldItems = ALMANAC_CATALOG.filter((i) => i.world === w.worldNumber);
          const worldFound = worldItems.filter((i) => discoveredSet.has(i.id)).length;
          return (
            <button
              key={w.worldNumber}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setSelectedWorld(w.worldNumber);
              }}
              className={`px-2.5 py-1 desktop:px-3.5 desktop:py-2 rounded-xl desktop:rounded-2xl font-display font-bold text-[11px] desktop:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-[2px] ${
                selectedWorld === w.worldNumber
                  ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F3E7D3] text-[#2A1824] shadow-[0_3px_0_#C9832B] desktop:shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.9)]'
                  : 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#E8D8C0] hover:brightness-110 shadow-[0_3px_0_#24131D] desktop:shadow-[0_4px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.12)]'
              }`}
            >
              W{w.worldNumber} ({worldFound}/{worldItems.length})
            </button>
          );
        })}
      </div>

      {/* Word Type, Domain, Sort & Weak Words Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 desktop:gap-2 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none min-w-0">
          {typeTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setSelectedType(tab.id);
                if (tab.id !== 'verb') setVerbPattern('ALL');
              }}
              className={`px-2.5 py-1 desktop:px-3.5 desktop:py-1.5 rounded-lg desktop:rounded-xl font-display font-bold text-[11px] desktop:text-xs whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-[2px] ${
                selectedType === tab.id
                  ? 'bg-gradient-to-b from-[#8CE0D5] to-[#58B9AD] text-[#0E332B] shadow-[0_2px_0_#2E7D73] desktop:shadow-[0_3px_0_#2E7D73,inset_0_1.5px_0_rgba(255,255,255,0.7)]'
                  : 'bg-gradient-to-b from-[#452A39] to-[#341E2B] text-[#E8D8C0] hover:brightness-110 shadow-[0_2px_0_#1E1018] desktop:shadow-[0_3px_0_#1E1018,inset_0_1px_0_rgba(255,255,255,0.1)]'
              }`}
            >
              {tab.label}
            </button>
          ))}

          {weakWordIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setWeakOnly((prev) => !prev);
              }}
              className={`px-2.5 py-1 desktop:px-3 desktop:py-1.5 rounded-lg desktop:rounded-xl font-display font-bold text-[11px] desktop:text-xs whitespace-nowrap shrink-0 transition-all cursor-pointer flex items-center gap-1 ${
                weakOnly
                  ? 'bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                  : 'bg-[#452A39] text-[#FDE68A] hover:brightness-110 shadow-[0_2px_0_#1E1018]'
              }`}
            >
              <AlertCircle className="w-3 h-3" />
              <span>Weak ({weakWordIds.length})</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <select
            aria-label="Filter by domain"
            value={selectedDomain}
            onChange={(e) => {
              soundFX.playUiClick();
              setSelectedDomain(e.target.value as VocabDomain | 'ALL');
            }}
            className="px-2 py-1 desktop:px-2.5 desktop:py-1.5 rounded-lg desktop:rounded-xl bg-[#412735] border border-[#694656] text-[#FFFDF7] font-display font-bold text-[11px] desktop:text-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#F7BA55]"
          >
            <option value="ALL">All Domains</option>
            {domainOptions.map(([dom, label]) => (
              <option key={dom} value={dom}>
                {label}
              </option>
            ))}
          </select>

          {selectedDomain !== 'ALL' && onJumpToTopicForDomain && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onJumpToTopicForDomain(selectedDomain);
              }}
              className="px-2 py-1 desktop:px-2.5 desktop:py-1.5 rounded-lg desktop:rounded-xl bg-[#2E856E] hover:brightness-110 text-white font-display font-bold text-[11px] desktop:text-xs inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-3 h-3" />
              <span>Topics</span>
            </button>
          )}

          <select
            aria-label="Sort words"
            value={sortBy}
            onChange={(e) => {
              soundFX.playUiClick();
              setSortBy(e.target.value as AlmanacSortMode);
            }}
            className="px-2 py-1 desktop:px-2.5 desktop:py-1.5 rounded-lg desktop:rounded-xl bg-[#412735] border border-[#694656] text-[#FDE68A] font-display font-bold text-[11px] desktop:text-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#F7BA55]"
          >
            <option value="SHIFT">Order: Shift</option>
            <option value="AZ">Order: A–Z</option>
            <option value="DOMAIN">Order: Domain</option>
          </select>
        </div>
      </div>

      {/* Verb Pattern Sub-Filter (only when Verbs tab is active) */}
      {selectedType === 'verb' && (
        <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none shrink-0">
          {(
            [
              { id: 'ALL', label: 'All Verbs' },
              { id: 'REGULAR', label: 'Regular' },
              { id: 'BOOT', label: 'Boot / Stem-Change' },
              { id: 'IRREGULAR', label: 'Irregular' },
              { id: 'REFLEXIVE', label: 'Reflexive' },
            ] as Array<{ id: VerbPatternFilter; label: string }>
          ).map((pat) => (
            <button
              key={pat.id}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setVerbPattern(pat.id);
              }}
              className={`px-2.5 py-1 rounded-lg font-display font-bold text-[11px] whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                verbPattern === pat.id
                  ? 'bg-[#FDE68A] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                  : 'bg-[#341E2B] text-[#E8D8C0]/85 hover:text-white'
              }`}
            >
              {pat.label}
            </button>
          ))}
        </div>
      )}

      {/* Word Deck */}
      {filteredItems.length === 0 ? (
        <div className="rounded-3xl cozy-slab-cream text-[#2A1824] p-6 desktop:p-10 text-center space-y-3 my-auto">
          <div className="text-lg desktop:text-xl font-display font-bold">
            {totalDiscovered === 0 ? 'No Collected Words Yet' : 'No Matching Words'}
          </div>
          <p className="text-xs desktop:text-sm font-semibold text-[#5E3E4D]">
            {totalDiscovered === 0
              ? 'Serve Shift 1 orders to collect words—or press Play above to practice the Starter Pack.'
              : 'Clear search or adjust World / Type / Domain filters.'}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setSelectedWorld('ALL');
                setSelectedType('ALL');
                setSelectedDomain('ALL');
                setVerbPattern('ALL');
                setWeakOnly(false);
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] font-display font-bold text-xs shadow-[0_3px_0_#9A571A] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex-1 min-h-0 grid grid-flow-col grid-rows-2 mobile-landscape:grid-rows-1 auto-cols-[minmax(220px,68vw)] mobile-landscape:auto-cols-[235px] gap-2 overflow-x-auto overflow-y-hidden snap-x snap-mandatory bistro-scroll-transient pb-1 desktop:grid-flow-row desktop:grid-rows-none desktop:auto-cols-auto desktop:grid-cols-3 desktop:gap-3.5 desktop:overflow-visible desktop:pb-0">
          {filteredItems.map((item) => {
            const isFound = discoveredSet.has(item.id);
            const isWorldOpen = unlockedWorldSet.has(item.world);

            if (!isFound) {
              return (
                <div
                  key={item.id}
                  className="snap-start rounded-2xl p-3 desktop:p-4 bg-gradient-to-b from-[#3E2533] to-[#2F1A26] text-[#C8B28E] shadow-[0_4px_0_#1C0E16,inset_0_2px_6px_rgba(0,0,0,0.28)] flex flex-col justify-between gap-1.5 desktop:gap-2 min-h-0"
                >
                  <div className="flex items-center justify-between text-[11px] desktop:text-xs font-mono">
                    <span>
                      W{item.world} · Shift {item.unlockShift}
                    </span>
                    <Lock className="w-3.5 h-3.5 opacity-70" />
                  </div>
                  <div className="text-sm desktop:text-base font-display font-bold text-[#E8D8C0]/70 truncate">
                    ??? ({item.partOfSpeechLabel})
                  </div>
                  <div className="text-[11px] desktop:text-xs font-medium text-[#C8B28E]/80 truncate">
                    {isWorldOpen ? `Shift ${item.unlockShift}` : `Unlock World ${item.world}`}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  soundFX.playUiClick();
                  setSelectedWordId(item.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    soundFX.playUiClick();
                    setSelectedWordId(item.id);
                  }
                }}
                className="snap-start text-left rounded-2xl p-3 desktop:p-4 bg-gradient-to-b from-[#FFFDF7] to-[#F7EFE0] hover:brightness-[1.02] active:translate-y-[2px] text-[#2A1824] shadow-[0_4px_0_#C9B390] desktop:shadow-[0_5px_0_#C9B390,inset_0_2px_0_rgba(255,255,255,0.9)] flex flex-col justify-between gap-1.5 desktop:gap-2.5 min-h-0 cursor-pointer transition-all"
              >
                <div className="min-h-0 w-full">
                  <div className="flex items-center justify-between gap-1.5 text-[10px] desktop:text-[11px] font-mono font-semibold text-[#694656]">
                    <span className="truncate">
                      {item.partOfSpeechLabel} · W{item.world} · {DOMAIN_LABELS[item.domain]}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {ttsAvailable && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            soundFX.playUiClick();
                            speakSpanish(item.headword);
                          }}
                          aria-label={`Listen to ${item.headword}`}
                          className="w-6 h-6 rounded-lg bg-[#E7F8F3] hover:bg-[#CBEFE5] text-[#143D33] flex items-center justify-center cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" />
                        </button>
                      )}
                      <ChevronRight className="w-3.5 h-3.5 text-[#9A571A]" />
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 mt-0.5 desktop:mt-1">
                    <h3 className="text-base desktop:text-xl font-display font-bold text-[#163A2E] truncate">
                      {item.headword}
                    </h3>
                    <span className="text-xs desktop:text-sm font-bold text-[#5E3E4D] text-right truncate">
                      {item.english}
                    </span>
                  </div>
                </div>

                <div className="pt-1.5 desktop:pt-2 border-t border-dashed border-[#DFCEB2] text-[11px] desktop:text-xs space-y-0.5 w-full">
                  <div className="font-bold text-[#2A1824] truncate">{item.exampleEs}</div>
                  <div className="font-medium text-[#694656] truncate">{item.exampleEn}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detailed Word Inspector Modal */}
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
