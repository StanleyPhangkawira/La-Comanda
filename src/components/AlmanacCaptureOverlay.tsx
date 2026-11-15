import React from 'react';
import { VocabItem } from '../types/game';
import { BookOpen, Sparkles } from 'lucide-react';

interface AlmanacCaptureOverlayProps {
  capturedItems: VocabItem[];
  totalCollected: number;
}

export const AlmanacCaptureOverlay: React.FC<AlmanacCaptureOverlayProps> = ({
  capturedItems,
  totalCollected,
}) => {
  if (capturedItems.length === 0) return null;

  const visibleChips = capturedItems.slice(0, 4);
  const extraCount = Math.max(0, capturedItems.length - visibleChips.length);

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 left-5 sm:bottom-6 sm:left-6 z-40 pointer-events-none select-none animate-almanac-book"
    >
      <div className="relative flex flex-col items-start">
        {/* Jumping Word Cards leaping into the open Almanac book */}
        <div className="flex flex-wrap items-center gap-1.5 mb-2 pl-2">
          {visibleChips.map((item, idx) => (
            <div
              key={item.id}
              style={{ animationDelay: `${idx * 120}ms` }}
              className="animate-word-jump px-3 py-1 rounded-xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] text-[#4A2B0A] shadow-[0_4px_0_#C9832B,0_8px_16px_rgba(0,0,0,0.3),inset_0_1.5px_0_rgba(255,255,255,0.85)] font-display font-bold text-sm flex items-center gap-1.5"
            >
              <span>{item.headword}</span>
              <span className="text-xs font-semibold text-[#92400E]">= {item.english}</span>
            </div>
          ))}
          {extraCount > 0 && (
            <div
              style={{ animationDelay: `${visibleChips.length * 120}ms` }}
              className="animate-word-jump px-2.5 py-1 rounded-xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_4px_0_#9A571A,inset_0_1.5px_0_rgba(255,255,255,0.7)] font-display font-bold text-xs"
            >
              +{extraCount} more
            </div>
          )}
        </div>

        {/* Almanac Book Target */}
        <div className="cozy-slab-plum rounded-2xl p-2">
          <div className="cozy-slab-cream rounded-xl px-4 py-2.5 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] shadow-[0_4px_0_#9A571A,inset_0_2px_0_rgba(255,255,255,0.65)] flex items-center justify-center text-[#2A1824] shrink-0">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>+{capturedItems.length} Saved to Almanac</span>
              </div>
              <div className="text-base font-display font-bold text-[#2A1824] font-mono tabular-nums">
                {totalCollected} Words Collected
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
