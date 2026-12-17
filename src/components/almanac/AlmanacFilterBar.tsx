import React from 'react';
import { useActiveCourse } from '../../courses/activeCourse';
import { getCourseWorlds, useCourseBundleVersion } from '../../courses/courseRegistry';
import { VocabDomain } from '../../types/game';
import { soundFX } from '../../utils/sound';
import { AlertCircle, MessageSquare } from 'lucide-react';
import {
  AlmanacSortMode,
  VerbPatternFilter,
  WordTypeTab,
  WorldWordCount,
} from './almanacFiltersAndPagination';

interface AlmanacFilterBarProps {
  selectedWorld: number | 'ALL';
  onSelectWorld: (world: number | 'ALL') => void;
  worldCounts: Map<number, WorldWordCount>;
  selectedType: WordTypeTab;
  onSelectType: (tab: WordTypeTab) => void;
  verbPattern: VerbPatternFilter;
  onSelectVerbPattern: (pattern: VerbPatternFilter) => void;
  weakOnly: boolean;
  onToggleWeakOnly: () => void;
  weakWordCount: number;
  selectedDomain: VocabDomain | 'ALL';
  onSelectDomain: (domain: VocabDomain | 'ALL') => void;
  domainOptions: Array<[VocabDomain, string]>;
  sortBy: AlmanacSortMode;
  onChangeSort: (sort: AlmanacSortMode) => void;
  onJumpToTopicForDomain?: (domain: VocabDomain) => void;
}

const TYPE_TABS: Array<{ id: WordTypeTab; label: string }> = [
  { id: 'ALL', label: 'All Types' },
  { id: 'noun', label: 'Nouns' },
  { id: 'verb', label: 'Verbs' },
  { id: 'adjective', label: 'Adjectives' },
  { id: 'phrase', label: 'Phrases' },
];

const VERB_PATTERNS: Array<{ id: VerbPatternFilter; label: string }> = [
  { id: 'ALL', label: 'All Verbs' },
  { id: 'REGULAR', label: 'Regular' },
  { id: 'BOOT', label: 'Boot / Stem-Change' },
  { id: 'IRREGULAR', label: 'Irregular' },
  { id: 'REFLEXIVE', label: 'Reflexive' },
];

export const AlmanacFilterBar: React.FC<AlmanacFilterBarProps> = ({
  selectedWorld,
  onSelectWorld,
  worldCounts,
  selectedType,
  onSelectType,
  verbPattern,
  onSelectVerbPattern,
  weakOnly,
  onToggleWeakOnly,
  weakWordCount,
  selectedDomain,
  onSelectDomain,
  domainOptions,
  sortBy,
  onChangeSort,
  onJumpToTopicForDomain,
}) => {
  const [activeCourse] = useActiveCourse();
  useCourseBundleVersion();
  const worlds = getCourseWorlds(activeCourse);
  return (
    <>
      {/* World Filter Tabs */}
      <div className="flex items-center gap-1.5 desktop:gap-2 overflow-x-auto desktop:flex-wrap bistro-scroll-none shrink-0">
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onSelectWorld('ALL');
          }}
          className={`px-2.5 py-1 desktop:px-3.5 desktop:py-2 rounded-xl desktop:rounded-2xl font-display font-bold text-[11px] desktop:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-[2px] ${
            selectedWorld === 'ALL'
              ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F3E7D3] text-[#2A1824] shadow-[0_3px_0_#C9832B] desktop:shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.9)]'
              : 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#E8D8C0] hover:brightness-110 shadow-[0_3px_0_#24131D] desktop:shadow-[0_4px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.12)]'
          }`}
        >
          All Worlds
        </button>
        {worlds.map((w) => {
          const count = worldCounts.get(w.worldNumber) ?? { total: 0, found: 0 };
          return (
            <button
              key={w.worldNumber}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onSelectWorld(w.worldNumber);
              }}
              className={`px-2.5 py-1 desktop:px-3.5 desktop:py-2 rounded-xl desktop:rounded-2xl font-display font-bold text-[11px] desktop:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-[2px] ${
                selectedWorld === w.worldNumber
                  ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F3E7D3] text-[#2A1824] shadow-[0_3px_0_#C9832B] desktop:shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.9)]'
                  : 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#E8D8C0] hover:brightness-110 shadow-[0_3px_0_#24131D] desktop:shadow-[0_4px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.12)]'
              }`}
            >
              W{w.worldNumber} ({count.found}/{count.total})
            </button>
          );
        })}
      </div>

      {/* Word Type, Domain, Sort & Weak Words Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 desktop:gap-2 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none min-w-0">
          {TYPE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onSelectType(tab.id);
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

          {weakWordCount > 0 && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleWeakOnly();
              }}
              className={`px-2.5 py-1 desktop:px-3 desktop:py-1.5 rounded-lg desktop:rounded-xl font-display font-bold text-[11px] desktop:text-xs whitespace-nowrap shrink-0 transition-all cursor-pointer flex items-center gap-1 ${
                weakOnly
                  ? 'bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                  : 'bg-[#452A39] text-[#FDE68A] hover:brightness-110 shadow-[0_2px_0_#1E1018]'
              }`}
            >
              <AlertCircle className="w-3 h-3" />
              <span>Weak ({weakWordCount})</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <select
            aria-label="Filter by domain"
            value={selectedDomain}
            onChange={(e) => {
              soundFX.playUiClick();
              onSelectDomain(e.target.value as VocabDomain | 'ALL');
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
              onChangeSort(e.target.value as AlmanacSortMode);
            }}
            className="px-2 py-1 desktop:px-2.5 desktop:py-1.5 rounded-lg desktop:rounded-xl bg-[#412735] border border-[#694656] text-[#FDE68A] font-display font-bold text-[11px] desktop:text-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#F7BA55]"
          >
            <option value="SHIFT">Order: Shift</option>
            <option value="AZ">Order: A–Z</option>
            <option value="DOMAIN">Order: Domain</option>
          </select>
        </div>
      </div>

      {/* Verb Pattern Sub-Filter */}
      {selectedType === 'verb' && (
        <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none shrink-0">
          {VERB_PATTERNS.map((pat) => (
            <button
              key={pat.id}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onSelectVerbPattern(pat.id);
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
    </>
  );
};
