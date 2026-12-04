import React from 'react';
import { Lock, Play, Star, Trophy } from 'lucide-react';
import { getDifficultyProfile } from '../../data/curriculum';
import { formatWorldShiftCode } from '../../data/curriculum/worldScale';
import { getTableLayoutForLevel } from '../../engine/tableProgression';
import { LevelConfig, StarDifficulty, WorldConfig } from '../../types/game';
import { soundFX } from '../../utils/sound';
import { formatTableComposition, renderShiftTypeLabel } from './serviceMapBadges';
import { NodeMilestoneKind, getShortShiftTitle } from './serviceMapCoords';

interface ServiceMapDockProps {
  variant: 'desktop' | 'mobile';
  inspectedLevel: LevelConfig;
  milestone: NodeMilestoneKind;
  actNumber: number | null;
  activeWorldMeta: WorldConfig;
  activeWorldUnlocked: boolean;
  requiredStarsForPart?: number;
  activeWorldStars: number;
  activeWorldMaxStars: number;
  totalStars: number;
  starsByShift: Record<number, StarDifficulty>;
  bestScoresByShift: Record<number, number>;
  expertShifts: number[];
  chosenDifficulty: StarDifficulty;
  onChangeDifficulty: (diff: StarDifficulty) => void;
  onPlayLevel: (level: LevelConfig, difficulty: StarDifficulty) => void;
}

/** Shift preview & launch dock (Desktop bottom bar and Mobile floating overlay). */
export const ServiceMapDock: React.FC<ServiceMapDockProps> = ({
  variant,
  inspectedLevel,
  milestone,
  actNumber,
  activeWorldMeta,
  activeWorldUnlocked,
  requiredStarsForPart,
  activeWorldStars,
  activeWorldMaxStars,
  totalStars,
  starsByShift,
  bestScoresByShift,
  expertShifts,
  chosenDifficulty,
  onChangeDifficulty,
  onPlayLevel,
}) => {
  const inspectedLayout = getTableLayoutForLevel(inspectedLevel, null);
  const tableSummary = formatTableComposition(inspectedLayout);
  const inspectedProfile = getDifficultyProfile(inspectedLevel, chosenDifficulty);
  const cleanTitle = getShortShiftTitle(inspectedLevel.title);
  const shiftCode = formatWorldShiftCode(inspectedLevel.levelNumber);
  const neededStars = Math.max(0, (requiredStarsForPart ?? activeWorldMeta.requiredTotalStars) - totalStars);

  if (variant === 'mobile') {
    return (
      <footer className="absolute bottom-2 inset-x-2.5 z-20 pointer-events-none flex justify-center">
        <div className="pointer-events-auto w-full max-w-[540px] desktop:max-w-[680px] cozy-slab-plum rounded-[20px] p-1.5 shadow-xl">
          <div className="cozy-slab-cream rounded-[14px] px-3 py-2 text-[#2A1824] flex items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#694656]">
                <span>{shiftCode}</span>
                <span>·</span>
                <span>Shift {inspectedLevel.levelNumber}</span>
                {actNumber !== null && (
                  <>
                    <span>·</span>
                    <span>Part {actNumber}</span>
                  </>
                )}
                <span>·</span>
                {renderShiftTypeLabel(inspectedLevel.type, milestone)}
              </div>
              <div className="font-display font-bold text-sm text-[#2A1824] leading-tight truncate">
                {cleanTitle}
              </div>
              <div className="text-[10px] font-mono font-bold text-[#694656] truncate tabular-nums">
                Goal {inspectedProfile.goalScore.toLocaleString()}
                {tableSummary ? ` · ${tableSummary}` : ''} · {activeWorldStars}/
                {activeWorldMaxStars}★
              </div>
            </div>

            {activeWorldUnlocked ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="flex items-center gap-0.5 bg-[#E8DBC5] p-0.5 rounded-xl">
                  {([1, 2, 3] as StarDifficulty[]).map((diff) => {
                    const isSel = chosenDifficulty === diff;
                    return (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          onChangeDifficulty(diff);
                        }}
                        className={`px-2 py-1 rounded-lg font-display font-bold text-[11px] transition-all cursor-pointer ${
                          isSel
                            ? 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_2px_0_#24131D]'
                            : 'text-[#3D2432]'
                        }`}
                      >
                        {diff}★
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiNode();
                    onPlayLevel(inspectedLevel, chosenDifficulty);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-xs shadow-[0_3px_0_#17473B] active:translate-y-[2px] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                  <span>Play</span>
                </button>
              </div>
            ) : (
              <div className="px-2.5 py-1.5 rounded-xl bg-[#FCE8EC] text-rose-900 font-display font-bold text-[11px] flex items-center gap-1 shrink-0">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>Need {neededStars}★</span>
              </div>
            )}
          </div>
        </div>
      </footer>
    );
  }

  return (
    <div className="px-7 py-5 bg-[#F5ECDB] border-t-2 border-dashed border-[#DFCEB2] flex flex-wrap items-center justify-between gap-5">
      <div className="space-y-1.5 max-w-2xl">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono font-bold text-[#694656]">
          <span>
            World {inspectedLevel.sector}
            {actNumber !== null ? ` · Act ${actNumber}` : ''} · Shift {inspectedLevel.levelNumber}
          </span>
          <span aria-hidden="true">·</span>
          {renderShiftTypeLabel(inspectedLevel.type, milestone)}
          <span aria-hidden="true">·</span>
          <span>
            ~{inspectedProfile.estimatedMinGuests}–{inspectedProfile.estimatedMaxGuests} Tables
            {tableSummary ? ` · ${tableSummary}` : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-2xl font-display font-bold text-[#2A1824]">{cleanTitle}</h3>
          {expertShifts.includes(inspectedLevel.levelNumber) && (
            <span className="inline-flex items-center gap-1 text-xs font-display font-bold text-[#B45309]">
              <Trophy className="w-4 h-4 text-[#D97706]" /> Expert Cleared
            </span>
          )}
        </div>
        <p className="text-sm font-semibold text-[#5E3E4D]">{inspectedLevel.subtitle}</p>
        <div className="text-xs font-mono font-bold text-[#694656] flex flex-wrap items-center gap-2 tabular-nums">
          <span>Goal: {inspectedProfile.goalScore.toLocaleString()}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#B45309]">
            Expert: {inspectedProfile.expertScore.toLocaleString()}
          </span>
          {(bestScoresByShift[inspectedLevel.levelNumber] || 0) > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#2E856E]">
                Best: {bestScoresByShift[inspectedLevel.levelNumber].toLocaleString()}
              </span>
            </>
          )}
        </div>
      </div>

      {activeWorldUnlocked ? (
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5 bg-[#E8DBC5] p-1.5 rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.14)]">
            {([1, 2, 3] as StarDifficulty[]).map((diff) => {
              const earned = (starsByShift[inspectedLevel.levelNumber] || 0) >= diff;
              const isSel = chosenDifficulty === diff;
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onChangeDifficulty(diff);
                  }}
                  className={`px-3 py-2 rounded-xl font-display font-bold text-sm whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 ${
                    isSel
                      ? 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_3px_0_#24131D,inset_0_1px_0_rgba(255,255,255,0.16)]'
                      : 'text-[#3D2432] hover:bg-[#DFCEB2]'
                  }`}
                >
                  <span>{diff}★</span>
                  {earned && <Star className="w-3.5 h-3.5 fill-[#F7BA55] text-[#B45309]" />}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiNode();
              onPlayLevel(inspectedLevel, chosenDifficulty);
            }}
            className="px-6 py-3 rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-base shadow-[0_5px_0_#17473B,inset_0_2px_0_rgba(255,255,255,0.35)] active:shadow-[0_2px_0_#17473B] active:translate-y-[3px] transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Start Shift {inspectedLevel.levelNumber}</span>
          </button>
        </div>
      ) : (
        <div className="px-5 py-3 rounded-2xl bg-gradient-to-b from-[#FCE8EC] to-[#F7CCD5] shadow-[0_4px_0_#CF8A97] text-rose-950 font-display font-bold text-sm flex items-center gap-2 shrink-0">
          <Lock className="w-4 h-4 text-rose-700 shrink-0" />
          <span>
            Earn {neededStars} more ★ in earlier
            Worlds
          </span>
        </div>
      )}
    </div>
  );
};
