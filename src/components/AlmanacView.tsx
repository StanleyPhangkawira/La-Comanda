import React, { useState, useMemo } from 'react';
import { ALMANAC_CATALOG, DOMAIN_LABELS } from '../data/vocabCatalog';
import { WORLDS } from '../data/curriculum';
import { VocabWordType } from '../types/game';
import { Search, Lock, BookOpen } from 'lucide-react';

interface AlmanacViewProps {
  discoveredWordIds: string[];
  unlockedWorlds: number[];
}

type WordTypeTab = 'ALL' | VocabWordType;

export const AlmanacView: React.FC<AlmanacViewProps> = ({
  discoveredWordIds,
  unlockedWorlds,
}) => {
  const [selectedWorld, setSelectedWorld] = useState<number | 'ALL'>('ALL');
  const [selectedType, setSelectedType] = useState<WordTypeTab>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showUndiscovered, setShowUndiscovered] = useState<boolean>(true);

  const discoveredSet = useMemo(() => new Set(discoveredWordIds), [discoveredWordIds]);
  const unlockedWorldSet = useMemo(() => new Set(unlockedWorlds), [unlockedWorlds]);

  const totalCatalog = ALMANAC_CATALOG.length;
  const totalDiscovered = useMemo(
    () => ALMANAC_CATALOG.filter((item) => discoveredSet.has(item.id)).length,
    [discoveredSet]
  );

  const typeTabs: Array<{ id: WordTypeTab; label: string }> = [
    { id: 'ALL', label: 'All Types' },
    { id: 'noun', label: 'Nouns' },
    { id: 'verb', label: 'Verbs' },
    { id: 'adjective', label: 'Adjectives' },
    { id: 'phrase', label: 'Phrases & Connectors' },
  ];

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALMANAC_CATALOG.filter((item) => {
      if (selectedWorld !== 'ALL' && item.world !== selectedWorld) return false;
      if (selectedType !== 'ALL' && item.wordType !== selectedType) return false;
      const isFound = discoveredSet.has(item.id);
      if (!showUndiscovered && !isFound) return false;
      if (q) {
        if (!isFound) return false; // Search only reveals discovered words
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
      return a.unlockShift - b.unlockShift;
    });
  }, [selectedWorld, selectedType, searchQuery, showUndiscovered, discoveredSet]);

  const pct = totalCatalog > 0 ? Math.round((totalDiscovered / totalCatalog) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Progress & Search Header */}
      <div className="rounded-3xl cozy-slab-cream text-[#2A1824] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] shadow-[0_4px_0_#9A571A,inset_0_2px_0_rgba(255,255,255,0.65)] flex items-center justify-center text-[#2A1824]">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                Spanish Word Almanac
              </div>
              <div className="text-2xl font-display font-bold text-[#2A1824] font-mono tabular-nums">
                {totalDiscovered} / {totalCatalog} Words ({pct}%)
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 flex-1 max-w-md justify-end">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#694656] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search collected Spanish or English..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F3E9D8] shadow-[inset_0_2px_4px_rgba(42,24,36,0.12)] text-sm font-semibold text-[#2A1824] placeholder:text-[#8C6275] focus:outline-none focus:ring-2 focus:ring-[#F7BA55]"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowUndiscovered((prev) => !prev)}
              className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-b from-[#F7EFE2] to-[#E6D6BC] hover:brightness-105 text-[#3D2432] shadow-[0_4px_0_#C2AF8E,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] active:shadow-[0_2px_0_#C2AF8E] text-xs font-display font-bold whitespace-nowrap cursor-pointer transition-all"
            >
              {showUndiscovered ? 'Showing Locked Slots' : 'Collected Only'}
            </button>
          </div>
        </div>

        {/* Collection Progress Bar */}
        <div className="h-3.5 w-full rounded-full bg-[#E8DBC5] p-[3px] shadow-[inset_0_2px_3px_rgba(42,24,36,0.14)] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#38A88D] via-[#4FD1B8] to-[#83E4D1] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* World Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedWorld('ALL')}
          className={`px-3.5 py-2 rounded-2xl font-display font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-[2px] ${
            selectedWorld === 'ALL'
              ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F3E7D3] text-[#2A1824] shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.9)]'
              : 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#E8D8C0] hover:brightness-110 shadow-[0_4px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.12)]'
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
              onClick={() => setSelectedWorld(w.worldNumber)}
              className={`px-3.5 py-2 rounded-2xl font-display font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-[2px] ${
                selectedWorld === w.worldNumber
                  ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F3E7D3] text-[#2A1824] shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.9)]'
                  : 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#E8D8C0] hover:brightness-110 shadow-[0_4px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.12)]'
              }`}
            >
              W{w.worldNumber} ({worldFound}/{worldItems.length})
            </button>
          );
        })}
      </div>

      {/* Word Type Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {typeTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSelectedType(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-xs whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-[2px] ${
              selectedType === tab.id
                ? 'bg-gradient-to-b from-[#8CE0D5] to-[#58B9AD] text-[#0E332B] shadow-[0_3px_0_#2E7D73,inset_0_1.5px_0_rgba(255,255,255,0.7)]'
                : 'bg-gradient-to-b from-[#452A39] to-[#341E2B] text-[#E8D8C0] hover:brightness-110 shadow-[0_3px_0_#1E1018,inset_0_1px_0_rgba(255,255,255,0.1)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Word Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-3xl cozy-slab-cream text-[#2A1824] p-10 text-center space-y-2">
          <div className="text-xl font-display font-bold">
            {totalDiscovered === 0
              ? 'Your Almanac is empty right now!'
              : 'No matching words found.'}
          </div>
          <p className="text-sm font-semibold text-[#5E3E4D]">
            {totalDiscovered === 0
              ? 'Start Shift 1 and complete guest orders — every new word card you serve will leap straight into this Almanac!'
              : 'Try clearing the search box or switching World / Word Type tabs.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredItems.map((item) => {
            const isFound = discoveredSet.has(item.id);
            const isWorldOpen = unlockedWorldSet.has(item.world);

            if (!isFound) {
              return (
                <div
                  key={item.id}
                  className="rounded-2xl p-4 bg-gradient-to-b from-[#3E2533] to-[#2F1A26] text-[#C8B28E] shadow-[0_4px_0_#1C0E16,inset_0_2px_6px_rgba(0,0,0,0.28)] flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span>
                      World {item.world} · Shift {item.unlockShift}
                    </span>
                    <Lock className="w-3.5 h-3.5 opacity-70" />
                  </div>
                  <div className="text-base font-display font-bold text-[#E8D8C0]/70">
                    ??? ({item.partOfSpeechLabel})
                  </div>
                  <div className="text-xs font-medium text-[#C8B28E]/80">
                    {isWorldOpen
                      ? `Play Shift ${item.unlockShift} to discover this word`
                      : `Unlock World ${item.world} to discover`}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={item.id}
                className="rounded-2xl p-4 bg-gradient-to-b from-[#FFFDF7] to-[#F7EFE0] text-[#2A1824] shadow-[0_5px_0_#C9B390,inset_0_2px_0_rgba(255,255,255,0.9)] flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="text-[11px] font-mono font-semibold text-[#694656]">
                    {item.partOfSpeechLabel} · World {item.world} · {DOMAIN_LABELS[item.domain]}
                  </div>
                  <div className="flex items-baseline justify-between gap-2 mt-1">
                    <h3 className="text-xl font-display font-bold text-[#163A2E]">
                      {item.headword}
                    </h3>
                    <span className="text-sm font-bold text-[#5E3E4D] text-right">
                      {item.english}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-dashed border-[#DFCEB2] text-xs space-y-0.5">
                  <div className="font-bold text-[#2A1824]">{item.exampleEs}</div>
                  <div className="font-medium text-[#694656]">{item.exampleEn}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
