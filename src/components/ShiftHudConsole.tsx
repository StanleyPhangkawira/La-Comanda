import React, { useEffect, useRef, useState } from 'react';
import { Bell, Pause, Play } from 'lucide-react';
import { CustomPracticeSession, StarDifficulty, TipJarSkinId } from '../types/game';
import { ShiftVisualStyle } from '../hooks/usePlaytestShiftSettings';
import { ShiftTipJarHud } from './ShiftTipJarHud';
import { GameArtIcon } from '../utils/customGameAssets';
import { useIsMobileViewport } from '../utils/mobileViewport';

interface ShiftHudConsoleProps {
  isMobileViewport?: boolean;
  hasIncomingCustomers: boolean;
  customersServed: number;
  dailyTotalParties: number;
  angryDepartures: number;
  score: number;
  shiftCash?: number;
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
  onCycleVisualMode?: () => void;
  worldNumber?: number;
  experimentalWorldMode?: boolean;
  onToggleExperimentalWorldMode?: () => void;
  tipJarSkinId?: TipJarSkinId;
  calmBellCount?: number;
  calmBellUsedThisShift?: boolean;
  onUseCalmBell?: () => void;
  isPracticeMode?: boolean;
}

interface GoalProgressBarProps {
  progressPct: number;
  isExpertAchieved: boolean;
  isFilling: boolean;
  fillSurgeKey: number;
  compact?: boolean;
}

const GoalProgressBar: React.FC<GoalProgressBarProps> = ({
  progressPct,
  isExpertAchieved,
  isFilling,
  fillSurgeKey,
  compact = false,
}) => {
  const clampedPct = Math.max(0, Math.min(100, progressPct));
  const hasFill = clampedPct > 0;

  return (
    <div
      className={`relative w-full rounded-full bg-[#24131D] overflow-hidden transition-shadow duration-300 ${
        compact
          ? 'h-2.5 p-[1.5px] my-1 shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.65),0_1px_0_rgba(255,255,255,0.08)]'
          : 'h-3.5 p-[2px] my-1.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.68),0_1px_0_rgba(255,255,255,0.08)]'
      } ${
        isExpertAchieved
          ? 'ring-1 ring-[#FDE68A]/55 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6),0_0_10px_rgba(253,230,138,0.35)]'
          : isFilling
          ? 'ring-1 ring-[#78E8D6]/45'
          : ''
      }`}
    >
      <div
        className={`relative h-full w-full rounded-full overflow-hidden origin-left transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isExpertAchieved
            ? 'bg-gradient-to-r from-[#E59826] via-[#F7BA55] to-[#FEF3C7] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.65),0_0_8px_rgba(253,230,138,0.5)]'
            : 'bg-gradient-to-r from-[#288B73] via-[#45C7AE] to-[#99F6E4] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.5)]'
        } ${isFilling ? 'goal-bar-fill-pulse' : ''}`}
        style={{ transform: `scaleX(${(clampedPct / 100).toFixed(4)})` }}
      >
        {/* Continuous flowing liquid stripes */}
        {hasFill && (
          <div
            className={`absolute inset-y-0 -left-5 right-0 goal-bar-flow-stripes ${
              isExpertAchieved ? 'opacity-35' : 'opacity-30'
            }`}
          />
        )}

        {/* Top glossy highlight ridge */}
        {hasFill && (
          <div className="absolute inset-x-0 top-0 h-[42%] rounded-full bg-gradient-to-b from-white/45 to-transparent pointer-events-none" />
        )}

        {/* Reactive sheen sweep whenever progress increases */}
        {hasFill && fillSurgeKey > 0 && (
          <div
            key={fillSurgeKey}
            className="absolute inset-y-0 left-0 w-1/2 goal-bar-surge-sheen pointer-events-none"
          />
        )}

        {/* Ambient golden shimmer once Expert is achieved */}
        {isExpertAchieved && (
          <div className="absolute inset-y-0 left-0 w-1/3 goal-bar-expert-sheen pointer-events-none" />
        )}

        {/* Glowing leading edge tip */}
        {hasFill && clampedPct < 100 && (
          <div
            className={`absolute right-0 top-0 bottom-0 w-2 rounded-full transition-opacity duration-300 pointer-events-none ${
              isExpertAchieved
                ? 'bg-[#FFFBEB] shadow-[0_0_8px_2px_rgba(254,243,199,0.9)]'
                : 'bg-[#E6FFFA] shadow-[0_0_7px_2px_rgba(153,246,228,0.85)]'
            } ${isFilling ? 'opacity-100' : 'opacity-70'}`}
          />
        )}
      </div>
    </div>
  );
};

export const ShiftHudConsole: React.FC<ShiftHudConsoleProps> = React.memo(({
  isMobileViewport: isMobileViewportProp,
  hasIncomingCustomers,
  customersServed,
  dailyTotalParties,
  angryDepartures,
  score,
  shiftCash,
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
  tipJarSkinId = 'classic_glass',
  calmBellCount = 0,
  calmBellUsedThisShift = false,
  onUseCalmBell,
  isPracticeMode = false,
}) => {
  const detectedMobile = useIsMobileViewport();
  const isMobile = isMobileViewportProp ?? detectedMobile;
  const clampedProgress = Math.max(0, Math.min(100, expertProgressPct));
  const prevProgressRef = useRef(clampedProgress);
  const [fillSurgeKey, setFillSurgeKey] = useState(0);
  const [isFilling, setIsFilling] = useState(false);

  useEffect(() => {
    const prev = prevProgressRef.current;
    prevProgressRef.current = clampedProgress;
    if (clampedProgress > prev) {
      setFillSurgeKey((k) => k + 1);
      setIsFilling(true);
      const timer = window.setTimeout(() => setIsFilling(false), 720);
      return () => window.clearTimeout(timer);
    }
  }, [clampedProgress]);

  if (isMobile) {
    return (
      <>
        {/* MOBILE TOP-LEFT HUD POD: SHRUNKEN OPEN/CLOSED + ANGRY STRIKES */}
        <div className="flex fixed top-1.5 left-2 z-[28] pointer-events-auto cozy-contain-hud">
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
            {isPracticeMode && (
              <span
                className="px-1 py-0.5 rounded bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white font-display font-extrabold text-[8px] tracking-wider leading-none shadow-[0_1px_0_#075985]"
                title="Practice Mode: Free reveals, no stars or coins"
              >
                PRAC
              </span>
            )}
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
                    {isLost ? (
                      <svg
                        viewBox="0 0 16 16"
                        className="w-2.5 h-2.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3.5 5.2 L6.5 6.8" />
                        <path d="M12.5 5.2 L9.5 6.8" />
                        <circle cx="5.2" cy="8.2" r="0.9" fill="currentColor" stroke="none" />
                        <circle cx="10.8" cy="8.2" r="0.9" fill="currentColor" stroke="none" />
                        <path d="M5 12.2 Q8 9.6 11 12.2" />
                      </svg>
                    ) : (
                      '·'
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE TOP-RIGHT HUD CLUSTER: LARGE TIP JAR + MONEY BANK + PAUSE */}
      <div className="flex fixed top-2 right-2 z-[28] items-center gap-1.5 pointer-events-auto cozy-contain-hud">
        <div className="relative flex items-center">
          <div className="relative z-[2] -mr-5 -my-3">
            <ShiftTipJarHud shiftTipsEarned={shiftTipsEarned} compact skinId={tipJarSkinId} />
          </div>
          <div className="cozy-slab-plum rounded-xl pl-6 pr-2 py-1 min-w-[126px]">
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
                <GameArtIcon name="flame" className="w-3 h-3" />
                x{combo}
              </span>
            </div>

            <GoalProgressBar
              progressPct={clampedProgress}
              isExpertAchieved={isExpertAchieved}
              isFilling={isFilling}
              fillSurgeKey={fillSurgeKey}
              compact
            />

            <div className="flex items-center justify-between gap-1.5 bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] shadow-[0_1.5px_0_#C9B696,inset_0_1px_0_rgba(255,255,255,0.9)] rounded-md px-1.5 py-0.5 leading-none">
              <div className="flex items-center gap-0.5 font-mono font-extrabold text-[11px] text-[#2A1824] tabular-nums">
                <span className="text-[#2E856E]">$</span>
                <span>{(shiftCash ?? score).toLocaleString()}</span>
                {shiftCash !== undefined && shiftCash !== score && (
                  <span className="text-[8px] font-bold text-[#78614E]">/{score}</span>
                )}
              </div>
              <div className="flex items-center gap-0.5 font-mono font-bold text-[10px] text-[#B45309] tabular-nums">
                <GameArtIcon name="coin" className="w-3 h-3" />
                <span>+${shiftTipsEarned}</span>
              </div>
            </div>
          </div>
        </div>

        {calmBellCount > 0 && !calmBellUsedThisShift && onUseCalmBell && shiftStatus === 'PLAYING' && (
          <button
            type="button"
            onClick={onUseCalmBell}
            className="h-9 px-2 rounded-xl bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] hover:brightness-105 text-[#422006] shadow-[0_3px_0_#92400E] active:translate-y-[2px] font-display font-extrabold text-[10px] inline-flex items-center gap-1 cursor-pointer shrink-0"
            title={`Ring Calm Bell (+1♥ to all guests · ${calmBellCount} left)`}
          >
            <Bell className="w-3.5 h-3.5 fill-current" />
            <span>+1♥</span>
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
      </>
    );
  }

  return (
    <div className="flex fixed bottom-2.5 left-1/2 -translate-x-1/2 z-[28] items-end gap-2 px-2 pointer-events-auto cozy-contain-hud">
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
                    {isLost ? (
                      <svg
                        viewBox="0 0 16 16"
                        className="w-2.5 h-2.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3.5 5.2 L6.5 6.8" />
                        <path d="M12.5 5.2 L9.5 6.8" />
                        <circle cx="5.2" cy="8.2" r="0.9" fill="currentColor" stroke="none" />
                        <circle cx="10.8" cy="8.2" r="0.9" fill="currentColor" stroke="none" />
                        <path d="M5 12.2 Q8 9.6 11 12.2" />
                      </svg>
                    ) : (
                      '·'
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="relative flex items-end">
          <div className="relative z-[2] -mr-7 mb-[-8px]">
            <ShiftTipJarHud shiftTipsEarned={shiftTipsEarned} skinId={tipJarSkinId} />
          </div>
          <div className="cozy-slab-plum rounded-2xl pl-9 pr-3.5 py-1.5 min-w-[252px] sm:min-w-[292px]">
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
                <GameArtIcon name="flame" className="w-3.5 h-3.5" />
                x{combo}
              </span>
            </div>

            <GoalProgressBar
              progressPct={clampedProgress}
              isExpertAchieved={isExpertAchieved}
              isFilling={isFilling}
              fillSurgeKey={fillSurgeKey}
            />

            <div className="flex items-center justify-between gap-2 bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] shadow-[0_2px_0_#C9B696,inset_0_1px_0_rgba(255,255,255,0.9)] rounded-lg px-2.5 py-0.5 leading-tight">
              <div className="flex items-center gap-1 font-mono font-extrabold text-sm text-[#2A1824] tabular-nums">
                <span className="text-[#2E856E]">$</span>
                <span>{(shiftCash ?? score).toLocaleString()}</span>
                {shiftCash !== undefined && shiftCash !== score && (
                  <span
                    className="text-[10px] font-bold text-[#78614E]"
                    title="Spendable shift cash / Total shift score"
                  >
                    /{score.toLocaleString()}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 font-mono font-bold text-xs text-[#B45309] tabular-nums">
                <GameArtIcon name="coin" className="w-3.5 h-3.5" />
                <span>+${shiftTipsEarned}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="cozy-slab-plum rounded-2xl px-3 py-1.5 flex flex-col items-center gap-1 min-w-[104px]">
          <div className="flex items-center gap-1.5">
            {calmBellCount > 0 && !calmBellUsedThisShift && onUseCalmBell && shiftStatus === 'PLAYING' && (
              <button
                type="button"
                onClick={onUseCalmBell}
                className="px-2.5 py-1 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] hover:brightness-105 text-[#422006] font-display font-extrabold text-[10px] shadow-[0_3px_0_#92400E,inset_0_1px_0_rgba(255,255,255,0.65)] active:translate-y-[2px] inline-flex items-center gap-1 cursor-pointer shrink-0"
                title={`Ring Calm Bell (+1♥ all guests · ${calmBellCount} owned)`}
              >
                <Bell className="w-3 h-3 fill-current" />
                <span>+1♥ ({calmBellCount})</span>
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

          <div className="font-display font-extrabold text-[10px] uppercase tracking-wider text-[#FDE68A] tabular-nums leading-tight flex items-center gap-1.5">
            <span>
              {customSession
                ? customSession.kind === 'TOPIC'
                  ? `TOPIC ${customSession.topic.topicNumber} · ${selectedDifficulty}★`
                  : customSession.kind === 'RECIPE'
                  ? `RECIPE #${customSession.step.stepNumber} · ${selectedDifficulty}★`
                  : `ALMANAC · ${selectedDifficulty}★`
                : `SHIFT ${currentLevelNumber} · ${selectedDifficulty}★`}
            </span>
            {isPracticeMode && (
              <span
                className="px-1.5 py-0.5 rounded bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white font-display font-extrabold text-[9px] tracking-wider leading-none shadow-[0_1.5px_0_#075985]"
                title="Practice Mode: Free reveals, no stars or coins"
              >
                PRACTICE
              </span>
            )}
          </div>
        </div>
      </div>
  );
});