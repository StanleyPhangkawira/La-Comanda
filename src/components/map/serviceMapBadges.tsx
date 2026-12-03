import React from 'react';
import {
  Crown,
  FileText,
  Flame,
  Lock,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { LevelConfig, TableCapacity } from '../../types/game';
import { NodeMilestoneKind } from './serviceMapCoords';

/** Compact icon + short label for the inspected shift type (including SRS Review & Mid-Boss). */
export function renderShiftTypeLabel(
  type: LevelConfig['type'],
  milestone: NodeMilestoneKind = 'NONE'
): React.ReactNode {
  switch (type) {
    case 'Vocab':
      return (
        <span className="inline-flex items-center gap-1 text-[#B45309] font-display font-bold text-xs whitespace-nowrap">
          <Sparkles className="w-3.5 h-3.5 shrink-0" /> Word Shift
        </span>
      );
    case 'Review':
      return (
        <span className="inline-flex items-center gap-1 text-[#6D28D9] font-display font-bold text-xs whitespace-nowrap">
          <RefreshCw className="w-3.5 h-3.5 shrink-0" /> SRS Review
        </span>
      );
    case 'Message':
      return (
        <span className="inline-flex items-center gap-1 text-[#2E856E] font-display font-bold text-xs whitespace-nowrap">
          <FileText className="w-3.5 h-3.5 shrink-0" /> Mini-Note
        </span>
      );
    case 'Rush':
      return (
        <span className="inline-flex items-center gap-1 text-amber-700 font-display font-bold text-xs whitespace-nowrap">
          <Flame className="w-3.5 h-3.5 shrink-0" /> Rush Wave
        </span>
      );
    case 'Boss':
      if (milestone === 'MID_BOSS') {
        return (
          <span className="inline-flex items-center gap-1 text-rose-700 font-display font-bold text-xs whitespace-nowrap">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" /> Mid-Boss
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1 text-rose-700 font-display font-bold text-xs whitespace-nowrap">
          <Crown className="w-3.5 h-3.5 shrink-0" /> World Boss
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 text-[#5E3E4D] font-display font-bold text-xs whitespace-nowrap">
          <UtensilsCrossed className="w-3.5 h-3.5 shrink-0" /> Grammar Shift
        </span>
      );
  }
}

/** Renders the center icon on a Service Map coaster node. */
export function renderNodeIcon(
  type: LevelConfig['type'],
  isLocked: boolean,
  milestone: NodeMilestoneKind
): React.ReactNode {
  if (isLocked) return <Lock className="w-4 h-4 opacity-70" />;
  if (milestone === 'WORLD_BOSS') return <Crown className="w-5 h-5" />;
  if (milestone === 'MID_BOSS') return <ShieldAlert className="w-4 h-4" />;
  switch (type) {
    case 'Vocab':
      return <Sparkles className="w-4 h-4" />;
    case 'Review':
      return <RefreshCw className="w-4 h-4" />;
    case 'Message':
      return <FileText className="w-4 h-4" />;
    case 'Rush':
      return <Flame className="w-4 h-4" />;
    case 'Boss':
      return <Crown className="w-5 h-5" />;
    default:
      return <UtensilsCrossed className="w-4 h-4" />;
  }
}

/** Floating corner tag rendered on milestone nodes (Mid-Boss, SRS Review, Rush, World Boss). */
export const MilestoneCornerBadge: React.FC<{
  milestone: NodeMilestoneKind;
  locked: boolean;
}> = ({ milestone, locked }) => {
  if (milestone === 'NONE') return null;

  const base =
    'absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full font-mono font-extrabold text-[9px] leading-none tracking-tight shadow-[0_2px_0_rgba(42,24,36,0.35)] border border-white/70 pointer-events-none';

  if (locked) {
    return (
      <span className={`${base} bg-[#7C6A52] text-[#F5EAD4]`}>
        {milestone === 'WORLD_BOSS'
          ? 'BOSS'
          : milestone === 'MID_BOSS'
          ? 'MID'
          : milestone === 'SRS_REVIEW'
          ? 'SRS'
          : 'RUSH'}
      </span>
    );
  }

  switch (milestone) {
    case 'WORLD_BOSS':
      return <span className={`${base} bg-[#E11D48] text-[#FEF08A]`}>BOSS</span>;
    case 'MID_BOSS':
      return <span className={`${base} bg-[#B91C1C] text-[#FDE68A]`}>MID</span>;
    case 'SRS_REVIEW':
      return <span className={`${base} bg-[#6D28D9] text-[#F5F3FF]`}>SRS</span>;
    case 'RUSH':
      return <span className={`${base} bg-[#D97706] text-[#FFFBEB]`}>RUSH</span>;
    default:
      return null;
  }
};

/** Formats table composition (2p, 4p, and 6p counts) cleanly for the shift preview dock. */
export function formatTableComposition(layout: readonly TableCapacity[]): string {
  const count2p = layout.filter((c) => c === 2).length;
  const count4p = layout.filter((c) => c === 4).length;
  const count6p = layout.filter((c) => c === 6).length;
  const parts: string[] = [];
  if (count2p > 0) parts.push(`${count2p}×2p`);
  if (count4p > 0) parts.push(`${count4p}×4p`);
  if (count6p > 0) parts.push(`${count6p}×6p`);
  return parts.join(' + ');
}
