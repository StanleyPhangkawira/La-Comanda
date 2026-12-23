import React from 'react';
import { BookOpen, Eye, HelpCircle, Sparkles } from 'lucide-react';
import { getActiveCourseMeta } from '../courses/activeCourse';

export interface OrderTicketCluelessConfirmBannerProps {
  canAffordReveal: boolean;
  revealPriceLabel: string;
  revealTokens: number;
  isPracticeMode?: boolean;
  onCancel: () => void;
  onConfirmCluelessReveal: (mode?: 'CASH' | 'TOKEN') => void;
}

export const OrderTicketCluelessConfirmBanner: React.FC<OrderTicketCluelessConfirmBannerProps> = ({
  canAffordReveal,
  revealPriceLabel,
  revealTokens,
  isPracticeMode = false,
  onCancel,
  onConfirmCluelessReveal,
}) => (
  <div className="mt-2 desktop:mt-3 rounded-xl desktop:rounded-2xl px-2.5 desktop:px-3.5 py-2 desktop:py-2.5 bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] shadow-[0_3px_0_#D8A656] flex flex-col gap-1.5 text-xs desktop:text-sm text-[#422006]">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 font-display font-bold">
        <HelpCircle className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-[#B45309] shrink-0" />
        <span>Reveal answer?</span>
      </div>
    </div>
    <div className="flex items-center justify-between gap-2 flex-wrap">
      <span className="text-[10px] desktop:text-[11px] font-semibold text-[#78350F]">
        Saved to Weak · Next Inspector
      </span>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onCancel}
          className="px-2 py-0.5 desktop:px-2.5 desktop:py-1 rounded-lg bg-[#FFFDF7] hover:bg-[#F7EFE2] text-[#3D2432] font-display font-bold text-[11px] desktop:text-xs shadow-[0_2px_0_#BEA986] active:translate-y-[1px] cursor-pointer transition-all"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onConfirmCluelessReveal('CASH')}
          disabled={!isPracticeMode && !canAffordReveal}
          className={`px-2 py-0.5 desktop:px-2.5 desktop:py-1 rounded-lg hover:brightness-105 text-white font-display font-extrabold text-[11px] desktop:text-xs active:translate-y-[1px] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-all inline-flex items-center gap-1 ${
            isPracticeMode
              ? 'bg-gradient-to-b from-[#39A086] to-[#246E5A] shadow-[0_2px_0_#154236]'
              : 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] shadow-[0_2px_0_#92400E]'
          }`}
        >
          <Eye className="w-3 h-3" />
          <span>{isPracticeMode ? 'FREE' : revealPriceLabel}</span>
        </button>
        {!isPracticeMode && revealTokens > 0 && (
          <button
            type="button"
            onClick={() => onConfirmCluelessReveal('TOKEN')}
            className="px-2 py-0.5 desktop:px-2.5 desktop:py-1 rounded-lg bg-gradient-to-b from-[#38BDF8] to-[#0284C7] hover:brightness-105 text-white font-display font-extrabold text-[11px] desktop:text-xs shadow-[0_2px_0_#075985] active:translate-y-[1px] cursor-pointer transition-all inline-flex items-center gap-1"
            title={`Use 1 Reveal Token (${revealTokens} left)`}
          >
            <Sparkles className="w-3 h-3" />
            <span>1 Token ({revealTokens})</span>
          </button>
        )}
      </div>
    </div>
  </div>
);

export interface OrderTicketFooterBarProps {
  stepTitle: string;
  canRevealAny: boolean;
  canAffordReveal: boolean;
  revealTokens: number;
  revealPriceLabel: string;
  isPracticeMode?: boolean;
  showCluelessConfirm: boolean;
  revealed: boolean;
  hasCluelessHandler: boolean;
  shiftHasNewMaterial: boolean;
  onToggleClueless: () => void;
  onOpenShiftGuide: () => void;
}

export const OrderTicketFooterBar: React.FC<OrderTicketFooterBarProps> = ({
  stepTitle,
  canRevealAny,
  canAffordReveal,
  revealTokens,
  revealPriceLabel,
  isPracticeMode = false,
  showCluelessConfirm,
  revealed,
  hasCluelessHandler,
  shiftHasNewMaterial,
  onToggleClueless,
  onOpenShiftGuide,
}) => (
  <div className="pt-2 desktop:pt-3 border-t-2 border-dashed border-[#DFCEB2] flex items-center justify-between gap-2 text-[11px] desktop:text-xs font-display font-bold text-[#694656]">
    <span className="truncate">{stepTitle}</span>
    <div className="flex items-center gap-1.5 shrink-0">
      {hasCluelessHandler && !revealed && (
        <button
          type="button"
          disabled={!canRevealAny}
          onClick={onToggleClueless}
          className={`shrink-0 inline-flex items-center gap-1 px-2 desktop:px-2.5 py-1 desktop:py-1.5 rounded-lg desktop:rounded-xl font-display font-bold text-[11px] desktop:text-xs transition-all cursor-pointer active:translate-y-[2px] disabled:opacity-45 disabled:cursor-not-allowed ${
            showCluelessConfirm
              ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-[0_2px_0_#92400E]'
              : 'bg-gradient-to-b from-[#FCE8EC] to-[#F7CCD5] hover:brightness-105 text-[#881337] shadow-[0_2px_0_#CF8A97]'
          }`}
          title={
            isPracticeMode
              ? 'Reveal answer (FREE · Practice Mode)'
              : canAffordReveal || revealTokens > 0
              ? `Reveal answer (${revealPriceLabel}${revealTokens > 0 ? ` or 1 Token` : ''})`
              : `Need ${revealPriceLabel} or 1 Reveal Token`
          }
        >
          <HelpCircle className="w-3 h-3 desktop:w-3.5 desktop:h-3.5" />
          <span>I don&apos;t know</span>
        </button>
      )}
      <button
        type="button"
        onClick={onOpenShiftGuide}
        className={`relative shrink-0 inline-flex items-center gap-1 desktop:gap-1.5 px-2.5 desktop:px-3 py-1 desktop:py-1.5 rounded-lg desktop:rounded-xl font-display font-bold text-[11px] desktop:text-xs transition-all cursor-pointer active:translate-y-[2px] ${
          shiftHasNewMaterial
            ? 'bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-105 text-[#4A2B0A] shadow-[0_2px_0_#C9832B] desktop:shadow-[0_3px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.85)] active:shadow-[0_1px_0_#C9832B]'
            : 'bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_2px_0_#BEA986] desktop:shadow-[0_3px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.85)] active:shadow-[0_1px_0_#BEA986]'
        }`}
      >
        <BookOpen
          className={`w-3 h-3 desktop:w-3.5 desktop:h-3.5 ${
            shiftHasNewMaterial ? 'text-[#9A571A]' : 'text-[#5C3A21]'
          }`}
        />
        <span>Shift Guide</span>
        {shiftHasNewMaterial && (
          <span
            className="ml-0.5 inline-flex items-center gap-0.5 px-1 desktop:px-1.5 py-0.5 rounded-md bg-gradient-to-b from-[#39A086] to-[#246E5A] text-white text-[9px] desktop:text-[10px] font-mono font-extrabold tracking-wide shadow-[0_1.5px_0_#154236]"
            title={`New ${getActiveCourseMeta().label} vocabulary or grammar rule in this shift`}
          >
            <Sparkles className="w-2.5 h-2.5" />
            NEW
          </span>
        )}
      </button>
    </div>
  </div>
);
