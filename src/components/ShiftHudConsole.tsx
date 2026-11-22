import React from 'react';
import { Box, Coins, Flame, Layers, Pause, Play } from 'lucide-react';
import { CustomPracticeSession, StarDifficulty } from '../types/game';
import { ShiftVisualStyle } from '../hooks/usePlaytestShiftSettings';

interface ShiftHudConsoleProps {
  hasIncomingCustomers: boolean;
  customersServed: number;
  dailyTotalParties: number;
  angryDepartures: number;
  score: number;
  shiftTipsEarned: number;
  combo: number;
  expertScore: number;
  isExpertAchieved: boolean;
  expertProgressPct: number;
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  customSession: CustomPracticeSession | null;
  currentLevelNumber: number;
  selectedDifficulty: StarDifficulty;
  onTogglePause: () => void;
  visualStyle?: ShiftVisualStyle;
  onToggleVisualStyle?: () => void;
}

export const ShiftHudConsole: React.FC<ShiftHudConsoleProps> = ({
  hasIncomingCustomers,
  customersServed,
  dailyTotalParties,
  angryDepartures,
  score,
  shiftTipsEarned,
  combo,
  expertScore,
  isExpertAchieved,
  expertProgressPct,
  shiftStatus,
  customSession,
  currentLevelNumber,
  selectedDifficulty,
  onTogglePause,
  visualStyle = 'THREE_D',
  onToggleVisualStyle,
}) => {
  return (
    <>
      {/* MOBILE TOP-LEFT HUD POD: SHRUNKEN OPEN/CLOSED + ANGRY STRIKES */}
      <div className="flex desktop:hidden fixed top-1.5 left-2 z-[28] pointer-events-auto">
        <div className="cozy-slab-plum rounded-xl px-1.5 py-0.5 flex flex-col gap-0.5 min-w-[96px]">
          <div className="flex items-center justify-between gap-1.5 w-full">
            <span
              className={`px-1.5 py-0.5 rounded text-[#FFFDF7] font-display font-extrabold text-[9px] tracking-wider leading-none ${
                hasIncomingCustomers
                  ? 'bg-gradient-to-b from-[#39A086] to-[#246E5A] shadow-[0_1.5px_0_#154236,inset_0_1px_0_rgba(255,255,255,0.3)]'
                  : 'bg-gradient-to-b from-rose-500 to-rose-700 shadow-[0_1.5px_0_#881337,inset_0_1px_0_rgba(255,255,255,0.3)]'
              }`}
            >
              {hasIncomingCustomers ? 'OPEN' : 'CLOSED'}
            </span>
            <span className="font-mono font-extrabold text-[10px] text-[#FFFDF7] tabular-nums leading-none">
              {customersServed}/{dailyTotalParties}
            </span>
          </div>
          <div className="flex items-center justify-between gap-1 w-full">
            <span className="text-[9px] font-display font-bold uppercase text-[#E8D8C0] leading-none">
              Angry
            </span>
            <div className="flex items-center gap-0.5 font-mono text-[8px] font-extrabold">
              {[0, 1, 2].map((idx) => {
                const isLost = idx < angryDepartures;
                return (
                  <span
                    key={idx}
                    className={`w-3.5 h-3 flex items-center justify-center rounded ${
                      isLost
                        ? 'bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-[0_1px_0_#881337]'
                        : 'bg-[#2A1824] text-[#9A687E] shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.45)]'
                    }`}
                  >
                    {isLost ? 'X' : '·'}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE TOP-RIGHT HUD CLUSTER: SHRUNKEN MONEY BANK + SMALL CIRCLE PAUSE */}
      <div className="flex desktop:hidden fixed top-2 right-2 z-[28] items-center gap-1.5 pointer-events-auto">
        <div className="cozy-slab-plum rounded-xl px-2 py-1 min-w-[116px]">
          <div className="flex items-center justify-between gap-1.5 text-[8px] font-display font-extrabold uppercase tracking-wide leading-none">
            <span className={isExpertAchieved ? 'text-[#FDE68A]' : 'text-[#F7BA55]'}>
              {isExpertAchieved ? 'EXPERT!' : `EXP ${expertScore.toLocaleString()}`}
            </span>
            <span
              className={`inline-flex items-center gap-0.5 font-mono ${
                combo >= 3
                  ? 'text-[#F7BA55]'
                  : combo === 2
                  ? 'text-[#78C8BE]'
                  : 'text-[#E8D8C0]'
              }`}
            >
              <Flame className="w-2.5 h-2.5 fill-current" />
              x{combo}
            </span>
          </div>

          <div className="w-full h-1.5 rounded-full bg-[#24131D] p-[1px] shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.5)] overflow-hidden my-0.5">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isExpertAchieved
                  ? 'bg-gradient-to-r from-[#F7BA55] via-[#FDE68A] to-[#FFFBEB]'
                  : 'bg-gradient-to-r from-[#38A88D] via-[#5CD3C0] to-[#99EBE0]'
              }`}
              style={{ width: `${expertProgressPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] shadow-[0_1.5px_0_#C9B696,inset_0_1px_0_rgba(255,255,255,0.9)] rounded-md px-1.5 py-0.5 leading-none">
            <div className="flex items-center gap-0.5 font-mono font-extrabold text-[11px] text-[#2A1824] tabular-nums">
              <span className="text-[#2E856E]">$</span>
              <span>{score.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-0.5 font-mono font-bold text-[10px] text-[#B45309] tabular-nums">
              <Coins className="w-2.5 h-2.5 text-[#D97706]" />
              <span>+{shiftTipsEarned}</span>
            </div>
          </div>
        </div>

        {onToggleVisualStyle && (
          <button
            type="button"
            onClick={onToggleVisualStyle}
            className={`h-9 px-2 rounded-xl font-display font-extrabold text-[10px] tracking-wide transition-all flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap ${
              visualStyle === 'THREE_D'
                ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-[#082F49] shadow-[0_3px_0_#075985,inset_0_1px_0_rgba(255,255,255,0.45)] active:translate-y-[2px]'
                : visualStyle === 'DIORAMA'
                ? 'bg-gradient-to-b from-[#39A086] to-[#246E5A] text-[#FFFDF7] shadow-[0_3px_0_#154236,inset_0_1px_0_rgba(255,255,255,0.3)] active:translate-y-[2px]'
                : 'bg-[#3D2434] text-[#FDE68A] border border-[#6E495D] shadow-[0_3px_0_#21121B] active:translate-y-[2px]'
            }`}
            title="Cycle 3D, 2D Diorama, and Classic 2D view"
            aria-label="Cycle visual style"
          >
            {visualStyle === 'THREE_D' ? (
              <Box className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Layers className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{visualStyle === 'THREE_D' ? '3D' : visualStyle === 'DIORAMA' ? 'Diorama' : '2D'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onTogglePause}
          className="w-9 h-9 rounded-full bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#EA9A35] hover:brightness-105 text-[#2A1824] shadow-[0_3px_0_#9A571A,inset_0_1.5px_0_rgba(255,255,255,0.7)] active:shadow-[0_1px_0_#9A571A] active:translate-y-[2px] transition-all flex items-center justify-center cursor-pointer shrink-0"
          title="Pause & Settings"
          aria-label="Pause and Settings"
        >
          {shiftStatus === 'PLAYING' ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current" />
          )}
        </button>
      </div>

      {/* COZY BISTRO BOTTOM-CENTER IN-GAME HUD CONSOLE (Desktop Only) */}
      <div className="hidden desktop:flex fixed bottom-2.5 left-1/2 -translate-x-1/2 z-[28] items-end gap-2 px-2 pointer-events-auto">
        <div className="cozy-slab-plum rounded-2xl px-3 py-1.5 flex flex-col items-center gap-1 min-w-[134px]">
          <div className="flex items-center gap-2 w-full justify-between">
            <span
              className={`px-2 py-0.5 rounded-md text-[#FFFDF7] font-display font-extrabold text-[10px] tracking-wider leading-none ${
                hasIncomingCustomers
                  ? 'bg-gradient-to-b from-[#39A086] to-[#246E5A] shadow-[0_2px_0_#154236,inset_0_1px_0_rgba(255,255,255,0.3)]'
                  : 'bg-gradient-to-b from-rose-500 to-rose-700 shadow-[0_2px_0_#881337,inset_0_1px_0_rgba(255,255,255,0.3)]'
              }`}
            >
              {hasIncomingCustomers ? 'OPEN' : 'CLOSED'}
            </span>
            <span className="font-mono font-extrabold text-xs text-[#FFFDF7] tabular-nums leading-none">
              {customersServed}/{dailyTotalParties}
            </span>
          </div>
          <div className="flex items-center gap-1 w-full justify-between">
            <span className="text-[10px] font-display font-bold uppercase text-[#E8D8C0]">
              Angry
            </span>
            <div className="flex items-center gap-1 font-mono text-[10px] font-extrabold">
              {[0, 1, 2].map((idx) => {
                const isLost = idx < angryDepartures;
                return (
                  <span
                    key={idx}
                    className={`w-4 h-3.5 flex items-center justify-center rounded ${
                      isLost
                        ? 'bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-[0_1.5px_0_#881337]'
                        : 'bg-[#2A1824] text-[#9A687E] shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]'
                    }`}
                  >
                    {isLost ? 'X' : '·'}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="cozy-slab-plum rounded-2xl px-3.5 py-1.5 min-w-[234px] sm:min-w-[274px]">
          <div className="flex items-center justify-between gap-3 text-[10px] font-display font-extrabold uppercase tracking-wide leading-tight">
            <span className={isExpertAchieved ? 'text-[#FDE68A]' : 'text-[#F7BA55]'}>
              {isExpertAchieved
                ? 'EXPERT REACHED!'
                : `EXPERT ${expertScore.toLocaleString()}`}
            </span>
            <span
              className={`inline-flex items-center gap-0.5 font-mono ${
                combo >= 3
                  ? 'text-[#F7BA55]'
                  : combo === 2
                  ? 'text-[#78C8BE]'
                  : 'text-[#E8D8C0]'
              }`}
            >
              <Flame className="w-3 h-3 fill-current" />
              x{combo}
            </span>
          </div>

          <div className="w-full h-2 rounded-full bg-[#24131D] p-[2px] shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] overflow-hidden my-1">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isExpertAchieved
                  ? 'bg-gradient-to-r from-[#F7BA55] via-[#FDE68A] to-[#FFFBEB]'
                  : 'bg-gradient-to-r from-[#38A88D] via-[#5CD3C0] to-[#99EBE0]'
              }`}
              style={{ width: `${expertProgressPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] shadow-[0_2px_0_#C9B696,inset_0_1px_0_rgba(255,255,255,0.9)] rounded-lg px-2.5 py-0.5 leading-tight">
            <div className="flex items-center gap-1 font-mono font-extrabold text-sm text-[#2A1824] tabular-nums">
              <span className="text-[#2E856E]">$</span>
              <span>{score.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1 font-mono font-bold text-xs text-[#B45309] tabular-nums">
              <Coins className="w-3.5 h-3.5 text-[#D97706]" />
              <span>+{shiftTipsEarned}</span>
            </div>
          </div>
        </div>

        <div className="cozy-slab-plum rounded-2xl px-3 py-1.5 flex flex-col items-center gap-1 min-w-[104px]">
          <div className="flex items-center gap-1.5">
            {onToggleVisualStyle && (
              <button
                type="button"
                onClick={onToggleVisualStyle}
                className={`px-2.5 py-1 rounded-full font-display font-extrabold text-[10px] tracking-wider transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                  visualStyle === 'THREE_D'
                    ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-[#082F49] shadow-[0_3px_0_#075985,inset_0_1px_0_rgba(255,255,255,0.45)] active:shadow-[0_1px_0_#075985] active:translate-y-[2px]'
                    : visualStyle === 'DIORAMA'
                    ? 'bg-gradient-to-b from-[#39A086] to-[#246E5A] text-[#FFFDF7] shadow-[0_3px_0_#154236,inset_0_1px_0_rgba(255,255,255,0.3)] active:shadow-[0_1px_0_#154236] active:translate-y-[2px]'
                    : 'bg-[#3D2434] hover:bg-[#4F3044] text-[#FDE68A] shadow-[0_3px_0_#21121B,inset_0_1px_0_rgba(255,255,255,0.12)] active:shadow-[0_1px_0_#21121B] active:translate-y-[2px]'
                }`}
                title="Cycle 3D, 2D Diorama, and Classic 2D view"
                aria-label="Cycle visual style"
              >
                {visualStyle === 'THREE_D' ? (
                  <Box className="w-3 h-3 shrink-0" />
                ) : (
                  <Layers className="w-3 h-3 shrink-0" />
                )}
                <span>
                  {visualStyle === 'THREE_D'
                    ? '3D'
                    : visualStyle === 'DIORAMA'
                    ? 'DIORAMA'
                    : '2D'}
                </span>
              </button>
            )}
            <button
              onClick={onTogglePause}
              className="px-3.5 py-1 rounded-full bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#EA9A35] hover:brightness-105 text-[#2A1824] font-display font-extrabold text-[11px] tracking-wider shadow-[0_3px_0_#9A571A,inset_0_1.5px_0_rgba(255,255,255,0.7)] active:shadow-[0_1px_0_#9A571A] active:translate-y-[2px] transition-all flex items-center gap-1 cursor-pointer"
              title="Pause & Settings"
              aria-label="Pause and Settings"
            >
              {shiftStatus === 'PLAYING' ? (
                <Pause className="w-3 h-3 fill-current" />
              ) : (
                <Play className="w-3 h-3 fill-current" />
              )}
              <span>PAUSE</span>
            </button>
          </div>

          <div className="font-display font-extrabold text-[10px] uppercase tracking-wider text-[#FDE68A] tabular-nums leading-tight">
            {customSession
              ? customSession.kind === 'TOPIC'
                ? `TOPIC ${customSession.topic.topicNumber} · ${selectedDifficulty}★`
                : customSession.kind === 'RECIPE'
                ? `RECIPE #${customSession.step.stepNumber} · ${selectedDifficulty}★`
                : `ALMANAC · ${selectedDifficulty}★`
              : `SHIFT ${currentLevelNumber} · ${selectedDifficulty}★`}
          </div>
        </div>
      </div>
    </>
  );
};
