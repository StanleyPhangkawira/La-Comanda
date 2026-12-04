import React from 'react';
import { getActiveCourseMeta } from '../../courses/activeCourse';
import { AlmanacDrillInputMode, StarDifficulty } from '../../types/game';
import { soundFX } from '../../utils/sound';
import { ArrowLeftRight, BookOpen, Play, Search, Star } from 'lucide-react';
import { AlmanacDrillDeck } from './almanacFiltersAndPagination';

interface AlmanacHeaderAndDrillBarProps {
  totalDiscovered: number;
  totalCatalog: number;
  pct: number;
  searchQuery: string;
  onChangeSearch: (value: string) => void;
  showUndiscovered: boolean;
  onToggleUndiscovered: () => void;
  drillDeck: AlmanacDrillDeck;
  drillInputMode: AlmanacDrillInputMode;
  onChangeDrillInputMode: (mode: AlmanacDrillInputMode) => void;
  drillDifficulty: StarDifficulty;
  onChangeDrillDifficulty: (diff: StarDifficulty) => void;
  onStartAlmanacDrill?: (
    wordIds: string[],
    inputMode: AlmanacDrillInputMode,
    difficulty: StarDifficulty,
    title: string,
    subtitle: string
  ) => void;
}

const DRILL_INPUT_MODES = [
  { id: 'MIXED', label: 'Mixed' },
  { id: 'CHOICE_ONLY', label: 'Choices' },
  { id: 'WRITING_CLOZE', label: 'Typing' },
  { id: 'WORD_BANK', label: 'Word Bank' },
  { id: 'FILL_BLANKS', label: 'Fill Blanks' },
] as const;

export const AlmanacHeaderAndDrillBar: React.FC<AlmanacHeaderAndDrillBarProps> = ({
  totalDiscovered,
  totalCatalog,
  pct,
  searchQuery,
  onChangeSearch,
  showUndiscovered,
  onToggleUndiscovered,
  drillDeck,
  drillInputMode,
  onChangeDrillInputMode,
  drillDifficulty,
  onChangeDrillDifficulty,
  onStartAlmanacDrill,
}) => {
  const courseMeta = getActiveCourseMeta();
  return (
    <div className="rounded-2xl desktop:rounded-3xl cozy-slab-cream text-[#2A1824] p-2.5 desktop:p-5 space-y-2 desktop:space-y-4 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-2 desktop:gap-4">
        <div className="flex items-center gap-2 desktop:gap-3">
          <div className="w-8 h-8 desktop:w-12 desktop:h-12 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] shadow-[0_3px_0_#9A571A] desktop:shadow-[0_4px_0_#9A571A,inset_0_2px_0_rgba(255,255,255,0.65)] flex items-center justify-center text-[#2A1824] shrink-0">
            <BookOpen className="w-4 h-4 desktop:w-6 desktop:h-6" />
          </div>
          <div>
            <div className="hidden desktop:block text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
              {courseMeta.label} Word Almanac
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
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Search words..."
              className="w-full pl-8 desktop:pl-10 pr-2.5 desktop:pr-4 py-1.5 desktop:py-2.5 rounded-xl desktop:rounded-2xl bg-[#F3E9D8] shadow-[inset_0_2px_4px_rgba(42,24,36,0.12)] text-xs desktop:text-sm font-semibold text-[#2A1824] placeholder:text-[#8C6275] focus:outline-none focus:ring-2 focus:ring-[#F7BA55]"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onToggleUndiscovered();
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
                1-to-1 Translations ({courseMeta.shortCode} ↔ EN)
              </div>
              <div className="text-xs font-mono font-bold text-[#2E856E]">
                Deck: {drillDeck.deckLabel}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 desktop:gap-2.5 w-full desktop:w-auto justify-between desktop:justify-end">
            <div className="flex flex-wrap items-center gap-0.5 desktop:gap-1 bg-[#E8DBC5] p-0.5 desktop:p-1 rounded-xl desktop:rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.12)]">
              {DRILL_INPUT_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onChangeDrillInputMode(mode.id);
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
              <div className="flex items-center gap-0.5 desktop:gap-1 bg-[#E8DBC5] p-0.5 desktop:p-1 rounded-xl desktop:rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.12)] shrink-0">
                {([1, 2, 3] as StarDifficulty[]).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onChangeDrillDifficulty(diff);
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
  );
};
