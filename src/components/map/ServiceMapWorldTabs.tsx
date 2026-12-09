import React from 'react';
import { Crown, Lock, RefreshCw, ShieldAlert, Star } from 'lucide-react';
import { StarDifficulty, WorldConfig } from '../../types/game';
import { soundFX } from '../../utils/sound';
import { getWorldTheme } from '../../data/worldThemes';
import { CourseSwitcherPill } from '../CourseSwitcherPill';
import { WorldActChunk } from './serviceMapCoords';

interface ServiceMapWorldTabsProps {
  worlds: readonly WorldConfig[];
  selectedSector: number;
  starsByWorld: Record<number, { earned: number; max: number }>;
  unlockedByWorld: Record<number, boolean>;
  onSelectSector: (worldNumber: number) => void;
}

/** Desktop horizontal chapter strip for Worlds 1–12 with live star totals. */
export const ServiceMapWorldTabs: React.FC<ServiceMapWorldTabsProps> = ({
  worlds,
  selectedSector,
  starsByWorld,
  unlockedByWorld,
  onSelectSector,
}) => (
  <div className="flex items-center gap-2.5 overflow-x-auto bistro-scroll-none pb-1.5">
    <CourseSwitcherPill />
    {worlds.map((w) => {
      const stats = starsByWorld[w.worldNumber] || { earned: 0, max: 96 };
      const unlocked = Boolean(unlockedByWorld[w.worldNumber]);
      const isActive = selectedSector === w.worldNumber;
      const wTheme = getWorldTheme(w.worldNumber);
      return (
        <button
          key={w.worldNumber}
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onSelectSector(w.worldNumber);
          }}
          className={`px-3.5 py-2.5 rounded-2xl font-display font-bold text-sm whitespace-nowrap shrink-0 transition-all flex items-center gap-2 cursor-pointer active:translate-y-[2px] ${
            isActive
              ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F7EEDB] text-[#2A1824] shadow-[0_5px_0_#C9832B,inset_0_2px_0_rgba(255,255,255,0.95)]'
              : unlocked
              ? 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#FDE68A] hover:brightness-110 shadow-[0_5px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.14)]'
              : 'bg-gradient-to-b from-[#3E2533] to-[#2F1A26] text-[#C8B28E]/80 shadow-[0_3px_0_#1A0D14]'
          }`}
        >
          {!unlocked ? (
            <Lock className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/20"
              style={{ backgroundColor: wTheme.awningA }}
              aria-hidden="true"
            />
          )}
          <span>W{w.worldNumber}</span>
          <span className="font-mono text-xs opacity-85 tabular-nums">
            {stats.earned}/{stats.max}★
          </span>
        </button>
      );
    })}
  </div>
);

interface ServiceMapActPillsProps {
  acts: readonly WorldActChunk[];
  selectedActIndex: number;
  starsByShift: Record<number, StarDifficulty>;
  currentLevelNumber: number;
  variant: 'desktop' | 'mobile';
  partUnlocked?: boolean[];
  onSelectAct: (actIndex: number) => void;
}

/** 4-Act segment switcher (Act 1: L1–8, Act 2: L9–16, Act 3: L17–24, Act 4: L25–32). */
export const ServiceMapActPills: React.FC<ServiceMapActPillsProps> = ({
  acts,
  selectedActIndex,
  starsByShift,
  currentLevelNumber,
  variant,
  partUnlocked,
  onSelectAct,
}) => {
  if (acts.length <= 1) return null;

  const isMobile = variant === 'mobile';

  return (
    <div
      className={
        isMobile
          ? 'flex items-center justify-center gap-1.5 pointer-events-auto'
          : 'px-7 py-2.5 bg-[#EFE4CF] border-b border-[#DFCEB2] flex items-center justify-between gap-2 flex-wrap'
      }
    >
      <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none">
        {acts.map((act, idx) => {
          const isSelected = idx === selectedActIndex;
          const earned = act.levels.reduce(
            (sum, lvl) => sum + (starsByShift[lvl.levelNumber] || 0),
            0
          );
          const maxActStars = act.levels.length * 3;
          const startNum = act.startIndexInWorld + 1;
          const endNum = act.startIndexInWorld + act.levels.length;
          const containsFrontier = act.levels.some(
            (lvl) => lvl.levelNumber === currentLevelNumber
          );

          return (
            <button
              key={act.actNumber}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onSelectAct(idx);
              }}
              className={`relative rounded-xl font-display font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isMobile ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'
              } ${
                isSelected
                  ? isMobile
                    ? 'bg-gradient-to-b from-[#3EA68C] to-[#246E5A] text-white shadow-[0_3px_0_#134035]'
                    : 'bg-gradient-to-b from-[#3EA68C] to-[#246E5A] text-white shadow-[0_3px_0_#134035]'
                  : isMobile
                  ? 'bg-[#2A1824]/90 text-[#FDE68A] shadow-[0_2px_0_#1A0D14]'
                  : 'bg-[#FFFDF7] text-[#3D2432] hover:bg-[#FAF1E0] shadow-[0_2px_0_#D5C3A6]'
              }`}
            >
              {partUnlocked && partUnlocked[idx] === false && (
                <Lock className="w-3 h-3 shrink-0 opacity-85" />
              )}
              <span>Part {act.actNumber}</span>
              <span className="font-mono text-[10px] opacity-80">
                {startNum}–{endNum}
              </span>
              {act.hasWorldBoss ? (
                <Crown
                  className={`w-3 h-3 shrink-0 ${
                    isSelected ? 'text-[#FEF08A]' : 'text-[#E11D48]'
                  }`}
                />
              ) : act.hasMidBoss ? (
                <ShieldAlert
                  className={`w-3 h-3 shrink-0 ${
                    isSelected ? 'text-[#FDE68A]' : 'text-[#B91C1C]'
                  }`}
                />
              ) : act.hasReview ? (
                <RefreshCw
                  className={`w-3 h-3 shrink-0 ${
                    isSelected ? 'text-[#DDD6FE]' : 'text-[#6D28D9]'
                  }`}
                />
              ) : null}
              <span className="font-mono text-[10px] opacity-90 inline-flex items-center gap-0.5 tabular-nums">
                <Star className="w-2.5 h-2.5 fill-[#F7BA55] text-[#D97706]" />
                {earned}/{maxActStars}
              </span>
              {containsFrontier && !isSelected && (
                <span
                  className="w-2 h-2 rounded-full bg-[#F7BA55] ring-2 ring-[#2A1824]/40"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {!isMobile && (
        <div className="flex items-center gap-3 text-[11px] font-mono font-bold text-[#694656]">
          <span className="inline-flex items-center gap-1">
            <RefreshCw className="w-3 h-3 text-[#6D28D9]" /> SRS
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-[#B91C1C]" /> Mid-Boss
          </span>
          <span className="inline-flex items-center gap-1">
            <Crown className="w-3 h-3 text-[#E11D48]" /> World Boss
          </span>
        </div>
      )}
    </div>
  );
};
