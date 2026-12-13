import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  Coins,
  CupSoda,
  Flame,
  Heart,
  Link2,
  Palette,
  ScrollText,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { ShiftObjectiveKind, ShiftObjectiveState } from '../types/game';

export function getObjectiveVisualMeta(kind: ShiftObjectiveKind, target: number = 1): {
  tag: string;
  title: string;
  detail: string;
  accentBg: string;
  barColor: string;
} {
  switch (kind) {
    case 'COLOR_MATCH':
      return {
        tag: 'MATCH',
        title: 'Color Match',
        detail: `Seat ${target} parties on matching-colored chairs`,
        accentBg: 'from-[#F472B6] to-[#DB2777]',
        barColor: 'bg-[#EC4899]',
      };
    case 'HYDRATED':
      return {
        tag: 'DRINKS',
        title: 'Stay Hydrated',
        detail: `Serve ${target} drinks from the Cooler`,
        accentBg: 'from-[#38BDF8] to-[#0284C7]',
        barColor: 'bg-[#0EA5E9]',
      };
    case 'SATISFIED':
      return {
        tag: '5♥',
        title: '5-Heart Service',
        detail: `Check out ${target} parties with full 5♥ patience`,
        accentBg: 'from-[#FB7185] to-[#E11D48]',
        barColor: 'bg-[#F43F5E]',
      };
    case 'FANCY':
      return {
        tag: 'DECOR',
        title: 'Full Makeovers',
        detail: 'Have the Stylist decorate all unlocked tables',
        accentBg: 'from-[#C084FC] to-[#9333EA]',
        barColor: 'bg-[#A855F7]',
      };
    case 'SMARTY':
      return {
        tag: 'STREAK',
        title: 'Answer Streak',
        detail: `Answer ${target} orders in a row without mistakes`,
        accentBg: 'from-[#FBBF24] to-[#D97706]',
        barColor: 'bg-[#F59E0B]',
      };
    case 'CHAIN_MASTER':
      return {
        tag: 'CHAIN',
        title: 'Action Chain',
        detail: `Reach a ${target}x server action chain`,
        accentBg: 'from-[#34D399] to-[#059669]',
        barColor: 'bg-[#10B981]',
      };
    case 'FLAWLESS_HOST':
      return {
        tag: '0✕',
        title: 'Flawless Host',
        detail: 'Finish the shift with 0 angry departures',
        accentBg: 'from-[#2DD4BF] to-[#0D9488]',
        barColor: 'bg-[#14B8A6]',
      };
    case 'BIG_SPENDER':
      return {
        tag: 'UPGRADE',
        title: 'Bistro Investor',
        detail: `Buy ${target} in-level upgrades during the shift`,
        accentBg: 'from-[#FACC15] to-[#CA8A04]',
        barColor: 'bg-[#EAB308]',
      };
  }
}

export const ObjectiveKindIcon: React.FC<{ kind: ShiftObjectiveKind; className?: string }> = ({
  kind,
  className = 'w-4 h-4',
}) => {
  switch (kind) {
    case 'COLOR_MATCH':
      return <Palette className={className} />;
    case 'HYDRATED':
      return <CupSoda className={className} />;
    case 'SATISFIED':
      return <Heart className={`${className} fill-current`} />;
    case 'FANCY':
      return <Sparkles className={className} />;
    case 'SMARTY':
      return <Flame className={`${className} fill-current`} />;
    case 'CHAIN_MASTER':
      return <Link2 className={className} />;
    case 'FLAWLESS_HOST':
      return <ShieldCheck className={className} />;
    case 'BIG_SPENDER':
      return <ArrowUpCircle className={className} />;
  }
};

interface ShiftObjectiveHudProps {
  objective: ShiftObjectiveState;
  isIntroActive: boolean;
}

/**
 * Quest-styled In-Level Objective HUD:
 * Introduces large and centered as an ornate Quest Card with sub-text during the
 * 3s shift start pulse, then glides into the top-left HUD where hovering reveals details.
 */
export const ShiftObjectiveHud: React.FC<ShiftObjectiveHudProps> = React.memo(
  ({ objective, isIntroActive }) => {
    const [isHovered, setIsHovered] = useState(false);
    const { def, progress, completed, failed } = objective;
    const meta = getObjectiveVisualMeta(def.kind, def.target);
    const pct =
      def.kind === 'FLAWLESS_HOST'
        ? failed
          ? 0
          : 100
        : Math.max(0, Math.min(100, Math.round((progress / Math.max(1, def.target)) * 100)));

    const progressLabel =
      def.kind === 'FLAWLESS_HOST'
        ? failed
          ? 'FAIL'
          : '0✕'
        : `${progress}/${def.target}`;

    if (isIntroActive) {
      return (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[35] pointer-events-none select-none transition-all duration-500 ease-out w-[min(90vw,336px)]">
          {/* Ornate Quest Ribbon Crest */}
          <div className="flex justify-center -mb-2.5 relative z-10">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#D97706] border-2 border-[#2A1824] shadow-[0_3px_0_#2A1824] text-[#2A1824] font-display font-black text-[11px] tracking-widest uppercase">
              <ScrollText className="w-3.5 h-3.5" />
              <span>Shift Quest</span>
            </div>
          </div>

          {/* Double-Framed Cozy Quest Slab */}
          <div className="rounded-3xl bg-[#2A1824] p-1.5 shadow-[0_10px_0_#160A11,0_18px_34px_rgba(18,8,16,0.58)] border-2 border-[#5A394C]">
            <div className="rounded-[18px] bg-gradient-to-b from-[#FFFDF7] to-[#F7ECDA] border border-[#E7D4B6] px-4 pt-4 pb-3.5 text-[#2A1824]">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-b ${meta.accentBg} flex items-center justify-center text-white shadow-[0_3px_0_rgba(42,24,36,0.35),inset_0_1.5px_0_rgba(255,255,255,0.5)] shrink-0`}
                >
                  <ObjectiveKindIcon kind={def.kind} className="w-6 h-6" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-black text-base tracking-tight text-[#2A1824] truncate">
                      {meta.title}
                    </span>
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#2A1824] text-[#FDE047] font-mono text-xs font-extrabold shrink-0 shadow-[0_2px_0_#160A11]">
                      <Coins className="w-3.5 h-3.5" />
                      <span>+${def.cashBonus}</span>
                    </div>
                  </div>
                  <p className="mt-1 text-xs font-semibold leading-snug text-[#684C5B]">
                    {meta.detail}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <div className="flex-1 h-2.5 rounded-full bg-[#3B2330] p-[2px] shadow-[inset_0_1.5px_2px_rgba(0,0,0,0.45)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      completed ? 'bg-[#34D399]' : failed ? 'bg-[#F43F5E]' : meta.barColor
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-mono font-extrabold tabular-nums text-[#2A1824]">
                  {progressLabel}
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    const ringClass = completed
      ? 'ring-2 ring-[#34D399] shadow-[0_4px_0_#14532D] animate-objective-complete'
      : failed
      ? 'ring-2 ring-[#F43F5E] shadow-[0_4px_0_#881337]'
      : 'shadow-[0_3px_0_#24111B]';

    return (
      <div
        className="fixed top-1.5 left-[114px] desktop:top-3 desktop:left-3 z-[29] transition-all duration-500 ease-out pointer-events-auto select-none"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={() => setIsHovered((v) => !v)}
      >
        <div
          className={`flex items-center gap-1.5 desktop:gap-2 rounded-xl desktop:rounded-2xl bg-[#2A1824]/92 backdrop-blur-sm border border-[#724D61] px-2 py-1 desktop:px-3 desktop:py-2 text-[#FFFDF7] cursor-help ${ringClass}`}
        >
          <div
            className={`w-6 h-6 desktop:w-8 desktop:h-8 rounded-lg desktop:rounded-xl bg-gradient-to-b ${meta.accentBg} flex items-center justify-center text-white shadow-[0_2px_0_rgba(0,0,0,0.35)] shrink-0`}
          >
            <ObjectiveKindIcon kind={def.kind} className="w-3.5 h-3.5 desktop:w-4 desktop:h-4" />
          </div>

          <div className="min-w-[54px] desktop:min-w-[82px]">
            <div className="flex items-center justify-between gap-1 desktop:gap-1.5 leading-none">
              <span className="text-[9px] desktop:text-[11px] font-display font-extrabold tracking-wide text-[#FDE68A]">
                {meta.tag}
              </span>
              <span className="text-[10px] desktop:text-xs font-mono font-extrabold tabular-nums">
                {progressLabel}
              </span>
            </div>

            <div className="mt-0.5 desktop:mt-1 h-1 desktop:h-1.5 w-full rounded-full bg-[#4A2E3F] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  completed ? 'bg-[#34D399]' : failed ? 'bg-[#F43F5E]' : meta.barColor
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {completed ? (
            <div className="w-4 h-4 desktop:w-5 desktop:h-5 rounded-full bg-[#10B981] text-white flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 desktop:w-3.5 desktop:h-3.5 stroke-[3]" />
            </div>
          ) : failed ? (
            <div className="w-4 h-4 desktop:w-5 desktop:h-5 rounded-full bg-[#E11D48] text-white flex items-center justify-center shrink-0">
              <X className="w-3 h-3 desktop:w-3.5 desktop:h-3.5 stroke-[3]" />
            </div>
          ) : (
            <div className="inline-flex items-center gap-0.5 px-1 desktop:px-1.5 py-0.5 rounded-md desktop:rounded-lg bg-[#4A2E3F] text-[#FDE047] font-mono text-[9px] desktop:text-[11px] font-extrabold shrink-0">
              <Coins className="w-2.5 h-2.5 desktop:w-3 desktop:h-3" />
              <span>+${def.cashBonus}</span>
            </div>
          )}
        </div>

        {/* Hover/Tap Quest Detail Popover */}
        {isHovered && (
          <div className="mt-1.5 w-[220px] desktop:w-[252px] rounded-2xl bg-[#2A1824] p-1 shadow-[0_6px_0_#160A11,0_12px_20px_rgba(18,8,16,0.45)] border border-[#724D61] pointer-events-none">
            <div className="rounded-xl bg-[#FFF8EB] px-3 py-2 text-[#2A1824]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-black text-xs text-[#2A1824]">
                  {meta.title}
                </span>
                <span className="font-mono font-extrabold text-[10px] text-[#9A3412] bg-[#FEF3C7] px-1.5 py-0.5 rounded-md">
                  +${def.cashBonus}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] font-semibold leading-snug text-[#684C5B]">
                {meta.detail}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }
);
