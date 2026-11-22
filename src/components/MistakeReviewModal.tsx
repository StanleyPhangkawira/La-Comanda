import React from 'react';
import { ShiftMistakeRecord } from '../types/game';
import { soundFX } from '../utils/sound';
import { ArrowRight, CheckCircle2, RotateCcw, X, XCircle } from 'lucide-react';

interface MistakeReviewModalProps {
  mistakes: ShiftMistakeRecord[];
  onClose: () => void;
}

export const MistakeReviewModal: React.FC<MistakeReviewModalProps> = ({
  mistakes,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 desktop:p-6"
      onClick={() => {
        soundFX.playUiBack();
        onClose();
      }}
    >
      <div
        className="w-full max-w-2xl max-h-[84dvh] flex flex-col rounded-[22px] desktop:rounded-[28px] bg-[#FFFDF7] border-2 border-[#D9C8AC] shadow-[0_14px_34px_rgba(0,0,0,0.55),0_7px_0_#A69072] overflow-hidden animate-customer-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Header */}
        <div className="px-4 py-3 desktop:px-6 desktop:py-4 bg-gradient-to-b from-[#4B303D] to-[#341E2A] text-[#FFFDF7] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#F43F5E]/25 border border-[#FB7185]/40 flex items-center justify-center shrink-0">
              <RotateCcw className="w-4 h-4 text-[#FDA4AF]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base desktop:text-lg leading-tight truncate">
                Mistakes ({mistakes.length})
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiBack();
              onClose();
            }}
            className="w-8 h-8 rounded-xl bg-[#2A1824] hover:bg-[#5E3E4D] text-[#E6D5BE] flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Close mistakes review"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mistake Cards List */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 desktop:p-5 space-y-2.5 bg-[#FAF4E8]">
          {mistakes.map((m, idx) => (
            <div
              key={m.id}
              className="p-3 desktop:p-4 rounded-2xl bg-[#FFFDF7] border border-[#E5D7BF] shadow-[0_2px_0_#DFD0B4] space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm desktop:text-base font-display font-bold text-[#2A1824] leading-snug break-words">
                    {m.spanishPrompt}
                  </div>
                  <div className="text-xs font-semibold text-[#7C5338] leading-snug break-words">
                    {m.englishPrompt}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-[#F3E8D2] text-[#7C5338] font-mono font-bold text-[10px] shrink-0">
                  #{idx + 1}
                </span>
              </div>

              {/* Visual Side-by-Side Answer Diff */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFE4E6] border border-[#FDA4AF] text-[#9F1239] text-xs desktop:text-sm font-mono font-bold">
                  <XCircle className="w-3.5 h-3.5 shrink-0" />
                  <span className={m.wasRevealed ? 'italic' : 'line-through'}>
                    {m.wasRevealed ? 'Revealed' : m.submittedAnswer || '—'}
                  </span>
                </div>

                <ArrowRight className="w-3.5 h-3.5 text-[#9A571A] shrink-0" />

                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#D1FAE5] border border-[#6EE7B7] text-[#065F46] text-xs desktop:text-sm font-mono font-extrabold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{m.correctAnswer}</span>
                </div>
              </div>

              {/* Concise Grammar Note */}
              {m.explanation && (
                <div className="text-[11px] desktop:text-xs font-semibold text-[#5C3A21] bg-[#F5ECD9]/75 px-2.5 py-1.5 rounded-lg leading-snug">
                  {m.explanation}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer CTA */}
        <div className="px-4 py-3 desktop:px-6 desktop:py-3.5 bg-[#F2E6D2] border-t border-[#DFCEB2] flex justify-end shrink-0">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-gradient-to-b from-[#39A086] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-sm shadow-[0_3px_0_#17473B] active:translate-y-[1px] cursor-pointer transition-all"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
