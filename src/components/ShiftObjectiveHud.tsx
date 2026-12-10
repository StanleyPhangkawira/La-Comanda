import React from 'react';
import {
  ArrowUpCircle,
  Check,
  Coins,
  CupSoda,
  Flame,
  Heart,
  Link2,
  Palette,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { ShiftObjectiveKind, ShiftObjectiveState } from '../types/game';

export function getObjectiveVisualMeta(kind: ShiftObjectiveKind): {
  tag: string;
  accentBg: string;
  barColor: string;
} {
  switch (kind) {
    case 'COLOR_MATCH':
      return { tag: 'MATCH', accentBg: 'from-[#F472B6] to-[#DB2777]', barColor: 'bg-[#EC4899]' };
    case 'HYDRATED':
      return { tag: 'DRINKS', accentBg: 'from-[#38BDF8] to-[#0284C7]', barColor: 'bg-[#0EA5E9]' };
    case 'SATISFIED':
      return { tag: '5♥', accentBg: 'from-[#FB7185] to-[#E11D48]', barColor: 'bg-[#F43F5E]' };
    case 'FANCY':
      return { tag: 'DECOR', accentBg: 'from-[#C084FC] to-[#9333EA]', barColor: 'bg-[#A855F7]' };
    case 'SMARTY':
      return { tag: 'STREAK', accentBg: 'from-[#FBBF24] to-[#D97706]', barColor: 'bg-[#F59E0B]' };
    case 'CHAIN_MASTER':
      return { tag: 'CHAIN', accentBg: 'from-[#34D399] to-[#059669]', barColor: 'bg-[#10B981]' };
    case 'FLAWLESS_HOST':
      return { tag: '0✕', accentBg: 'from-[#2DD4BF] to-[#0D9488]', barColor: 'bg-[#14B8A6]' };
    case 'BIG_SPENDER':
      return { tag: 'UPGRADE', accentBg: 'from-[#FACC15] to-[#CA8A04]', barColor: 'bg-[#EAB308]' };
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
 * Visual-first In-Level Objective HUD:
 * Pops near top-center during the 3s shift intro, then glides into top-left HUD.
 */
export const ShiftObjectiveHud: React.FC<ShiftObjectiveHudProps> = React.memo(
  ({ objective, isIntroActive }) => {
    const { def, progress, completed, failed } = objective;
    const meta = getObjectiveVisualMeta(def.kind);
    const pct =
      def.kind === 'FLAWLESS_HOST'
        ? failed
          ? 0
          : 100
        : Math.max(0, Math.min(100, Math.round((progress / Math.max(1, def.target)) * 100)));

    const positionClass = isIntroActive
      ? 'top-14 left-1/2 -translate-x-1/2 scale-110 z-[34]'
      : 'top-1.5 left-[114px] desktop:top-3 desktop:left-3 z-[29]';

    const ringClass = completed
      ? 'ring-2 ring-[#34D399] shadow-[0_4px_0_#14532D]'
      : failed
      ? 'ring-2 ring-[#F43F5E] shadow-[0_4px_0_#881337]'
      : 'shadow-[0_3px_0_#24111B]';

    return (
      <div
        className={`fixed ${positionClass} transition-all duration-500 ease-out pointer-events-none select-none`}
        title={`Shift Objective: ${meta.tag} (+$${def.cashBonus})`}
      >
        <div
          className={`flex items-center gap-1.5 desktop:gap-2 rounded-xl desktop:rounded-2xl bg-[#2A1824]/92 backdrop-blur-sm border border-[#724D61] px-2 py-1 desktop:px-3 desktop:py-2 text-[#FFFDF7] ${ringClass}`}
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
                {def.kind === 'FLAWLESS_HOST'
                  ? failed
                    ? 'FAIL'
                    : '0✕'
                  : `${progress}/${def.target}`}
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
      </div>
    );
  }
);
