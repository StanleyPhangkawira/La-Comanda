import React, { useEffect, useRef, useState } from 'react';
import { getActiveCourseId } from '../courses/activeCourse';
import { StarDifficulty } from '../types/game';
import { soundFX } from '../utils/sound';
import { CUSTOM_UI_ART, GameArtIcon } from '../utils/customGameAssets';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Receipt,
  RotateCcw,
  XCircle,
} from 'lucide-react';

interface VictoryBillModalProps {
  selectedDifficulty: StarDifficulty;
  isExpertAchieved: boolean;
  headerTitle: string;
  score: number;
  tipsEarned: number;
  maxCombo: number;
  newWordsCount: number;
  correctCount: number;
  wrongCount: number;
  goalScore: number;
  expertScore: number;
  isCustomSession: boolean;
  isPracticeMode?: boolean;
  customReturnLabel: string;
  nextLevelInfo: {
    levelNumber: number;
    unlocked: boolean;
    requiredStars?: number;
    worldNumber?: number;
  } | null;
  onNextShift: () => void;
  onOpenMap: () => void;
  onReplay: () => void;
  onOpenSecondary: () => void;
  onMainMenu: () => void;
  mistakesCount?: number;
  onReviewMistakes?: () => void;
}

export const VictoryBillModal: React.FC<VictoryBillModalProps> = ({
  selectedDifficulty,
  isExpertAchieved,
  headerTitle,
  score,
  tipsEarned,
  maxCombo,
  newWordsCount,
  correctCount,
  wrongCount,
  goalScore,
  expertScore,
  isCustomSession,
  isPracticeMode = false,
  customReturnLabel,
  nextLevelInfo,
  onNextShift,
  onOpenMap,
  onReplay,
  onOpenSecondary,
  onMainMenu,
  mistakesCount = 0,
  onReviewMistakes,
}) => {
  const [animProgress, setAnimProgress] = useState<number>(0);
  const [isStamped, setIsStamped] = useState<boolean>(false);
  const skippedRef = useRef<boolean>(false);
  const lastTickTimeRef = useRef<number>(0);
  const stampedOnceRef = useRef<boolean>(false);

  useEffect(() => {
    skippedRef.current = false;
    stampedOnceRef.current = false;
    setAnimProgress(0);
    setIsStamped(false);

    let rafId = 0;
    const durationMs = 1050;
    const startTs = performance.now();

    const step = (now: number) => {
      if (skippedRef.current) return;
      const raw = Math.min(1, (now - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - raw, 3);
      setAnimProgress(eased);

      if (raw < 0.96 && now - lastTickTimeRef.current >= 95) {
        lastTickTimeRef.current = now;
        soundFX.playReceiptTick();
      }

      if (raw < 1) {
        rafId = window.requestAnimationFrame(step);
      } else if (!stampedOnceRef.current) {
        stampedOnceRef.current = true;
        setIsStamped(true);
        soundFX.playChaChing();
        window.setTimeout(() => {
          soundFX.playStampSlam();
        }, 90);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [score, tipsEarned, correctCount, wrongCount]);

  const handleSkipAnimation = () => {
    if (isStamped) return;
    skippedRef.current = true;
    setAnimProgress(1);
    if (!stampedOnceRef.current) {
      stampedOnceRef.current = true;
      setIsStamped(true);
      soundFX.playChaChing();
      soundFX.playStampSlam();
    }
  };

  const shownScore = Math.round(score * animProgress);
  const shownTips = isPracticeMode ? 0 : Math.round(tipsEarned * animProgress);
  const shownCorrect = Math.round(correctCount * animProgress);
  const shownWrong = Math.round(wrongCount * animProgress);
  const totalAnswered = correctCount + wrongCount;
  const accuracyPct =
    totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 100;
  const shownAccuracy = Math.round(accuracyPct * animProgress);

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 desktop:p-4 z-40">
      <div className="max-w-[360px] mobile-landscape:max-w-[600px] desktop:max-w-lg w-full cozy-slab-plum rounded-[22px] desktop:rounded-[32px] p-1.5 desktop:p-3 animate-customer-pop">
        {/* Serrated Bistro Guest Check Receipt Paper */}
        <div
          onClick={handleSkipAnimation}
          className="relative cozy-slab-cream rounded-[16px] desktop:rounded-[24px] p-3 desktop:p-6 text-[#2A1824] flex flex-col mobile-landscape:grid mobile-landscape:grid-cols-12 mobile-landscape:gap-3 mobile-landscape:items-stretch gap-2.5 desktop:gap-4 overflow-hidden"
        >
          {/* Subtle Serrated Check Top Accent */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1.5 opacity-30 pointer-events-none"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, #9A571A 0 10px, transparent 10px 18px)',
            }}
          />

          {/* LEFT / TOP RECEIPT SUMMARY */}
          <div className="mobile-landscape:col-span-7 flex flex-col justify-between gap-2 desktop:gap-3 min-w-0">
            {/* Stars + Check Title */}
            <div className="relative text-center space-y-1">
              {/* Animated Distressed Ink Stamp Drop in Header Corner */}
              {isStamped && (
                <img
                  src={CUSTOM_UI_ART.stampPaid}
                  alt={
                    getActiveCourseId() === 'de'
                      ? 'PAID · FERTIG!'
                      : getActiveCourseId() === 'ja'
                      ? 'PAID · 完了!'
                      : 'PAID · ¡LISTO!'
                  }
                  decoding="async"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute -top-2 -right-1 w-14 h-14 desktop:w-20 desktop:h-20 object-contain select-none opacity-92 rotate-6 drop-shadow-[0_2px_3px_rgba(20,61,51,0.2)] animate-customer-pop"
                />
              )}
              <div className="flex items-center justify-center gap-1.5 desktop:gap-2">
                {[1, 2, 3].map((s) => (
                  <GameArtIcon
                    key={s}
                    name="star"
                    className={`w-7 h-7 desktop:w-10 desktop:h-10 transition-transform duration-300 ${
                      !isPracticeMode && selectedDifficulty >= s
                        ? 'scale-105 drop-shadow-[0_3px_3px_rgba(154,87,26,0.45)]'
                        : 'opacity-28 grayscale scale-90'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center justify-center gap-2 text-[11px] desktop:text-xs font-display font-bold uppercase tracking-wider">
                {isPracticeMode ? (
                  <span className="px-2 py-0.5 rounded-full bg-gradient-to-b from-[#E0F2FE] to-[#BAE6FD] text-[#0C4A6E] shadow-[0_1.5px_0_#0284C7] inline-flex items-center gap-1">
                    Practice Mode · No Rewards
                  </span>
                ) : (
                  <>
                    <span className="text-[#2E856E] inline-flex items-center gap-1">
                      <Receipt className="w-3.5 h-3.5" />
                      {selectedDifficulty}★ Bistro Check
                    </span>
                    {isExpertAchieved && (
                      <span className="inline-flex items-center gap-1 text-[#B45309]">
                        <GameArtIcon name="trophy" className="w-4 h-4" /> Expert!
                      </span>
                    )}
                  </>
                )}
              </div>
              <h3 className="text-lg desktop:text-2xl font-display font-bold text-[#2A1824] leading-tight truncate">
                {headerTitle}
              </h3>
            </div>

            {/* Itemized Check Lines */}
            <div className="relative rounded-xl desktop:rounded-2xl bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.09)] p-2.5 desktop:p-4 space-y-1.5 desktop:space-y-2 font-mono text-xs desktop:text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#143D33] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2E856E] shrink-0" />
                  <span>Orders Correct</span>
                </span>
                <span className="font-extrabold text-[#143D33] tabular-nums">
                  {shownCorrect}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-rose-800 font-bold">
                  <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span>Mistakes</span>
                </span>
                <span className="font-extrabold text-rose-700 tabular-nums">
                  {shownWrong}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#5E3E4D] font-bold">Accuracy · Streak</span>
                <span className="font-extrabold text-[#2A1824] tabular-nums">
                  {shownAccuracy}% · x{maxCombo}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#5E3E4D] font-bold">New Words</span>
                <span className="font-extrabold text-[#B45309] tabular-nums">
                  +{newWordsCount}
                </span>
              </div>

              <div className="border-t-2 border-dashed border-[#D6C5A7] pt-1.5 desktop:pt-2 flex items-center justify-between gap-2">
                <span className="font-display font-bold text-[#2A1824] text-xs desktop:text-base">
                  Service Score
                </span>
                <span className="font-extrabold text-[#2A1824] text-sm desktop:text-lg tabular-nums">
                  ${shownScore.toLocaleString()}
                </span>
              </div>

              <div className={`flex items-center justify-between gap-2 ${isPracticeMode ? 'text-[#694656]' : 'text-[#B45309]'}`}>
                <span className="font-display font-extrabold text-xs desktop:text-base">
                  Tips Earned
                </span>
                <span className="font-extrabold text-sm desktop:text-lg tabular-nums">
                  {isPracticeMode ? '+0 Tips (Practice)' : `+${shownTips.toLocaleString()} Tips`}
                </span>
              </div>

            </div>

            <div className="text-[10px] desktop:text-xs font-mono font-bold text-[#694656] text-center tabular-nums">
              Goal: {goalScore.toLocaleString()} · Expert: {expertScore.toLocaleString()}
            </div>
          </div>

          {/* RIGHT / BOTTOM ACTIONS */}
          <div className="mobile-landscape:col-span-5 flex flex-col justify-center gap-2.5 desktop:gap-3.5 min-w-0">
            {!isCustomSession && nextLevelInfo && (
              nextLevelInfo.unlocked ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundFX.playUiNode();
                    onNextShift();
                  }}
                  className="w-full py-2.5 desktop:py-3.5 px-3 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-sm desktop:text-base shadow-[0_4px_0_#17473B] desktop:shadow-[0_5px_0_#17473B,inset_0_2px_0_rgba(255,255,255,0.35)] active:shadow-[0_1px_0_#17473B] active:translate-y-[3px] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="truncate">Next Shift ({nextLevelInfo.levelNumber})</span>
                  <ChevronRight className="w-4 h-4 desktop:w-5 desktop:h-5 shrink-0" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundFX.playUiClick();
                    onOpenMap();
                  }}
                  className="w-full py-2 desktop:py-3 px-2.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] text-[#4A2B0A] font-display font-bold text-[11px] desktop:text-xs shadow-[0_3px_0_#C9832B] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Award className="w-4 h-4 text-[#B45309] shrink-0" />
                  <span className="leading-tight">
                    Need {nextLevelInfo.requiredStars}★ for World {nextLevelInfo.worldNumber}
                  </span>
                </button>
              )
            )}

            {mistakesCount > 0 && onReviewMistakes && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  soundFX.playUiClick();
                  onReviewMistakes();
                }}
                className="w-full py-2 desktop:py-2.5 px-3 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#FFE4E6] to-[#FECDD3] hover:brightness-105 text-[#881337] font-display font-bold text-xs desktop:text-sm shadow-[0_3px_0_#BE123C] active:shadow-[0_1px_0_#BE123C] active:translate-y-[2px] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 shrink-0" />
                <span className="truncate">Review Mistakes ({mistakesCount})</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-1.5 desktop:gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  soundFX.playUiClick();
                  onReplay();
                }}
                className="min-w-0 py-2 desktop:py-2.5 px-2 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] hover:brightness-105 text-[#2A1824] font-display font-bold text-xs desktop:text-sm shadow-[0_3px_0_#9A571A] active:shadow-[0_1px_0_#9A571A] active:translate-y-[2px] transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isCustomSession ? 'Again' : 'Replay'}</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  soundFX.playUiClick();
                  onOpenSecondary();
                }}
                className="min-w-0 py-2 desktop:py-2.5 px-2 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] hover:brightness-105 text-[#143D33] font-display font-bold text-xs desktop:text-sm shadow-[0_3px_0_#469A90] active:shadow-[0_1px_0_#469A90] active:translate-y-[2px] transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isCustomSession ? customReturnLabel : 'Almanac'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                soundFX.playUiBack();
                onMainMenu();
              }}
              className="w-full py-2 desktop:py-2.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] font-display font-bold text-xs desktop:text-sm shadow-[0_3px_0_#BEA986] active:shadow-[0_1px_0_#BEA986] active:translate-y-[2px] transition-all cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
