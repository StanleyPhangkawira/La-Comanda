import React from 'react';
import { DOMAIN_LABELS } from '../../data/vocabCatalog';
import { VocabItem } from '../../types/game';
import { soundFX } from '../../utils/sound';
import { speakSpanish } from '../../utils/spanishTts';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import {
  AlmanacPaginationResult,
  getVisiblePageNumbers,
} from './almanacFiltersAndPagination';

interface AlmanacWordGridProps {
  pagination: AlmanacPaginationResult<VocabItem>;
  totalDiscovered: number;
  hasActiveFilter: boolean;
  discoveredSet: Set<string>;
  unlockedWorldSet: Set<number>;
  ttsAvailable: boolean;
  onSelectWord: (wordId: string) => void;
  onPageChange: (page: number) => void;
  onResetFilters: () => void;
}

export const AlmanacWordGrid: React.FC<AlmanacWordGridProps> = ({
  pagination,
  totalDiscovered,
  hasActiveFilter,
  discoveredSet,
  unlockedWorldSet,
  ttsAvailable,
  onSelectWord,
  onPageChange,
  onResetFilters,
}) => {
  const { pageItems, totalItems, totalPages, safePage, startIndex, endIndex } = pagination;
  const pageTokens = getVisiblePageNumbers(safePage, totalPages);

  if (totalItems === 0) {
    return (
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
              onResetFilters();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] font-display font-bold text-xs shadow-[0_3px_0_#9A571A] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 desktop:block desktop:space-y-4">
      <div className="flex-1 min-h-[96px] grid grid-flow-col grid-rows-2 mobile-landscape:grid-rows-1 auto-cols-[minmax(220px,68vw)] mobile-landscape:auto-cols-[248px] gap-2 overflow-x-auto overflow-y-hidden snap-x snap-mandatory bistro-scroll-transient pb-1 desktop:min-h-0 desktop:grid-flow-row desktop:grid-rows-none desktop:auto-cols-auto desktop:grid-cols-3 desktop:gap-3.5 desktop:overflow-visible desktop:pb-0">
        {pageItems.map((item) => {
          const isFound = discoveredSet.has(item.id);
          const isWorldOpen = unlockedWorldSet.has(item.world);

          if (!isFound) {
            return (
              <div
                key={item.id}
                className="cozy-contain-card snap-start rounded-2xl p-3 mobile-landscape:py-2 desktop:p-4 bg-gradient-to-b from-[#3E2533] to-[#2F1A26] text-[#C8B28E] shadow-[0_4px_0_#1C0E16,inset_0_2px_6px_rgba(0,0,0,0.28)] flex flex-col justify-between gap-1.5 desktop:gap-2 min-h-0 overflow-hidden"
              >
                <div className="flex items-center justify-between text-[11px] desktop:text-xs font-mono shrink-0">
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
                onSelectWord(item.id);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  soundFX.playUiClick();
                  onSelectWord(item.id);
                }
              }}
              className="cozy-contain-card snap-start text-left rounded-2xl p-3 mobile-landscape:px-3 mobile-landscape:py-2 desktop:p-4 bg-gradient-to-b from-[#FFFDF7] to-[#F7EFE0] hover:brightness-[1.02] active:translate-y-[2px] text-[#2A1824] shadow-[0_4px_0_#C9B390] desktop:shadow-[0_5px_0_#C9B390,inset_0_2px_0_rgba(255,255,255,0.9)] flex flex-col justify-between gap-1.5 mobile-landscape:gap-1 desktop:gap-2.5 min-h-0 overflow-hidden cursor-pointer transition-transform"
            >
              <div className="shrink-0 w-full">
                <div className="flex items-center justify-between gap-1.5 text-[10px] desktop:text-[11px] leading-tight font-mono font-semibold text-[#694656]">
                  <span className="truncate min-w-0">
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
                        className="w-5 h-5 desktop:w-6 desktop:h-6 rounded-lg bg-[#E7F8F3] hover:bg-[#CBEFE5] text-[#143D33] flex items-center justify-center cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" />
                      </button>
                    )}
                    <ChevronRight className="w-3.5 h-3.5 text-[#9A571A]" />
                  </div>
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-0.5 desktop:mt-1 min-w-0">
                  <h3 className="text-[15px] desktop:text-xl leading-tight font-display font-bold text-[#163A2E] truncate min-w-0 shrink">
                    {item.headword}
                  </h3>
                  <span className="text-[11px] desktop:text-sm leading-tight font-bold text-[#5E3E4D] text-right truncate min-w-0 shrink">
                    {item.english}
                  </span>
                </div>
              </div>

              <div className="pt-1 desktop:pt-2 border-t border-dashed border-[#DFCEB2] text-[11px] desktop:text-xs leading-snug space-y-0.5 w-full min-h-0 overflow-hidden">
                <div className="font-bold text-[#2A1824] truncate">{item.exampleEs}</div>
                <div className="font-medium text-[#694656] truncate text-[10px] desktop:text-xs">{item.exampleEn}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 desktop:px-4 desktop:py-2.5 rounded-xl desktop:rounded-2xl bg-[#341E2B] text-[#E8D8C0] shadow-[0_3px_0_#1A0D14] shrink-0">
        <span className="text-[11px] desktop:text-xs font-mono font-bold tabular-nums text-[#FDE68A]">
          {startIndex.toLocaleString()}–{endIndex.toLocaleString()} / {totalItems.toLocaleString()}
        </span>

        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => {
                soundFX.playUiClick();
                onPageChange(safePage - 1);
              }}
              aria-label="Previous page"
              className="px-2 py-1 rounded-lg bg-[#452A39] hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-[#FFFDF7] font-display font-bold text-[11px] desktop:text-xs inline-flex items-center gap-0.5 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            {pageTokens.map((token, idx) =>
              token === 'ellipsis' ? (
                <span key={`e-${idx}`} className="px-1 text-xs font-mono text-[#C8B28E]">
                  …
                </span>
              ) : (
                <button
                  key={token}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onPageChange(token);
                  }}
                  aria-current={token === safePage ? 'page' : undefined}
                  className={`min-w-[26px] px-1.5 py-1 rounded-lg font-mono font-bold text-[11px] desktop:text-xs tabular-nums transition-all cursor-pointer ${
                    token === safePage
                      ? 'bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                      : 'bg-[#452A39] text-[#E8D8C0] hover:brightness-110'
                  }`}
                >
                  {token}
                </button>
              )
            )}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => {
                soundFX.playUiClick();
                onPageChange(safePage + 1);
              }}
              aria-label="Next page"
              className="px-2 py-1 rounded-lg bg-[#452A39] hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-[#FFFDF7] font-display font-bold text-[11px] desktop:text-xs inline-flex items-center gap-0.5 cursor-pointer"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
