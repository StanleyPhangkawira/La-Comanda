import React from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { WORLDS } from '../../../data/curriculum';
import { EXPERIMENTAL_2D_THEMES } from '../diorama2dThemes';
import { soundFX } from '../../../utils/sound';
import { ALL_DIORAMA_THEMES, StudioRenderer } from './dioramaViewerFixtures';

interface PlaytestWorldPickerRowProps {
  renderer: StudioRenderer;
  themeIdx: number;
  onSelectThemeIdx: (updater: number | ((idx: number) => number)) => void;
}

/**
 * World W1–W12 + 3D-Only Experimental Worlds picker row extracted from PlaytestStudioBottomDock.
 * Strictly gates the 5 experimental architectural worlds to 3D mode (renderer === 'THREE_D').
 */
export const PlaytestWorldPickerRow: React.FC<PlaytestWorldPickerRowProps> = ({
  renderer,
  themeIdx,
  onSelectThemeIdx,
}) => {
  const is3D = renderer === 'THREE_D';
  const maxThemeCount = is3D ? ALL_DIORAMA_THEMES.length : WORLDS.length;

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => {
          soundFX.playUiClick();
          onSelectThemeIdx((idx) => (idx <= 0 ? maxThemeCount - 1 : idx - 1));
        }}
        aria-label="Previous world"
        className="min-w-[40px] min-h-[40px] sm:min-w-[34px] sm:min-h-[34px] rounded-lg bg-[#3A2232] hover:bg-[#4B2C40] text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div className="flex-1 flex items-center gap-1 overflow-x-auto bistro-scroll-none py-0.5">
        {WORLDS.map((w, idx) => {
          const t = ALL_DIORAMA_THEMES[idx];
          const active = idx === themeIdx;
          return (
            <button
              key={`w-${w.worldNumber}`}
              type="button"
              onClick={() => {
                soundFX.playUiNode();
                onSelectThemeIdx(idx);
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg font-mono font-bold text-xs shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                active
                  ? 'bg-[#F7BA55] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                  : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-[3px] border border-black/25 shrink-0"
                style={{ backgroundColor: t.worldTheme.floorBase }}
              />
              <span>W{w.worldNumber}</span>
            </button>
          );
        })}

        {is3D && (
          <>
            <div className="w-px h-5 bg-[#5E3E4D] mx-1 shrink-0" />
            <span className="inline-flex items-center gap-1 px-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#38BDF8] shrink-0 whitespace-nowrap">
              <Sparkles className="w-3 h-3" />
              <span>3D Exp</span>
            </span>

            {EXPERIMENTAL_2D_THEMES.map((exp, expIdx) => {
              const targetIdx = WORLDS.length + expIdx;
              const active = targetIdx === themeIdx;
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => {
                    soundFX.playUiNode();
                    onSelectThemeIdx(targetIdx);
                  }}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg font-display font-bold text-xs shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#38BDF8] text-[#0F172A] shadow-[0_2px_0_#0284C7]'
                      : 'bg-[#2B1933] text-[#E0F2FE] hover:bg-[#3F254A]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-[3px] border border-black/25 shrink-0"
                    style={{ backgroundColor: exp.worldTheme.floorBase }}
                  />
                  <span>{exp.name}</span>
                </button>
              );
            })}
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          soundFX.playUiClick();
          onSelectThemeIdx((idx) => (idx >= maxThemeCount - 1 ? 0 : idx + 1));
        }}
        aria-label="Next world"
        className="min-w-[40px] min-h-[40px] sm:min-w-[34px] sm:min-h-[34px] rounded-lg bg-[#3A2232] hover:bg-[#4B2C40] text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
};
