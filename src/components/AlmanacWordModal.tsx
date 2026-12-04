import React from 'react';
import { getActiveCourseMeta } from '../courses/activeCourse';
import { AlmanacWordDetails } from '../data/almanacDetails';
import { DOMAIN_LABELS } from '../data/vocabCatalog';
import { VocabItem } from '../types/game';
import { soundFX } from '../utils/sound';
import { isSpanishTtsSupported, speakSpanish } from '../utils/spanishTts';
import {
  ChevronLeft,
  ChevronRight,
  Globe2,
  Lightbulb,
  MessageSquare,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';

interface AlmanacWordModalProps {
  item: VocabItem;
  details: AlmanacWordDetails;
  currentIndex: number;
  totalCount: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export const AlmanacWordModal: React.FC<AlmanacWordModalProps> = ({
  item,
  details,
  currentIndex,
  totalCount,
  onClose,
  onPrev,
  onNext,
}) => {
  const ttsAvailable = isSpanishTtsSupported();

  const handleSpeak = (text: string) => {
    soundFX.playUiClick();
    speakSpanish(text);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Word Details: ${item.headword}`}
      onClick={() => {
        soundFX.playUiBack();
        onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88dvh] rounded-[24px] desktop:rounded-[30px] cozy-slab-plum p-2 desktop:p-3 flex flex-col animate-customer-pop"
      >
        <div className="cozy-slab-cream rounded-[18px] desktop:rounded-[24px] text-[#2A1824] flex flex-col min-h-0 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 desktop:px-6 desktop:py-4 border-b-2 border-dashed border-[#DFCEB2] flex items-start justify-between gap-3 shrink-0 bg-[#FFFDF7]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] desktop:text-xs font-mono font-bold text-[#9A571A]">
                <span className="px-2 py-0.5 rounded-md bg-[#EFE4D1] text-[#5C3A21]">
                  {item.partOfSpeechLabel}
                </span>
                <span>
                  W{item.world} · Shift {item.unlockShift} · {DOMAIN_LABELS[item.domain]}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1">
                <h2 className="text-xl desktop:text-3xl font-display font-extrabold text-[#163A2E] break-words">
                  {item.headword}
                </h2>
                {ttsAvailable && (
                  <button
                    type="button"
                    onClick={() => handleSpeak(item.headword)}
                    aria-label={`Listen to ${item.headword}`}
                    title={`Listen in ${getActiveCourseMeta().label}`}
                    className="w-8 h-8 rounded-xl bg-gradient-to-b from-[#8CE0D5] to-[#58B9AD] hover:brightness-105 text-[#0E332B] shadow-[0_2px_0_#2E7D73] active:translate-y-[1px] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                )}
                <span className="text-sm desktop:text-lg font-display font-bold text-[#5E3E4D] break-words">
                  {item.english}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiBack();
                onClose();
              }}
              aria-label="Close word details"
              className="w-8 h-8 desktop:w-9 desktop:h-9 rounded-xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_3px_0_#BEA986] active:translate-y-[1px] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto bistro-scroll-transient p-4 desktop:p-6 space-y-4">
            {/* Regional Dialect Note (when applicable) */}
            {details.dialectNote && (
              <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-[#FEF3C7] border border-[#E7C675] text-xs font-semibold text-[#78350F] leading-snug">
                <Globe2 className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                <span>{details.dialectNote}</span>
              </div>
            )}

            {/* Forms Grid */}
            {details.forms.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] desktop:text-xs font-display font-bold uppercase tracking-wider text-[#7C5338]">
                  <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>All Forms & Variations</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {details.forms.map((f, i) => (
                    <div
                      key={i}
                      className="px-2.5 py-2 rounded-xl bg-[#F4EBD9] border border-[#E2D0AF] flex flex-col gap-0.5 min-w-0"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8C6275] truncate">
                          {f.label}
                        </span>
                        {ttsAvailable && f.value && f.value !== '—' && (
                          <button
                            type="button"
                            onClick={() => handleSpeak(f.value)}
                            aria-label={`Listen to ${f.value}`}
                            className="p-0.5 rounded text-[#2E7D73] hover:bg-[#E7F8F3] cursor-pointer shrink-0"
                          >
                            <Volume2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <span className="text-xs desktop:text-sm font-display font-extrabold text-[#163A2E] break-words">
                        {f.value}
                      </span>
                      {f.note && (
                        <span className="text-[10px] font-semibold text-[#9A571A] leading-tight">
                          {f.note}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Verb Mini-Table (Present, Preterite, Imperfect, Future, Conditional) */}
            {details.verbTable && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] desktop:text-xs font-display font-bold uppercase tracking-wider text-[#7C5338]">
                    Verb Conjugation Table
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-[#E7F8F3] border border-[#9CD9CE] text-[10px] desktop:text-xs font-display font-bold text-[#143D33]">
                    {details.verbTable.patternLabel}
                  </span>
                </div>
                <div className="rounded-2xl border border-[#E2D0AF] overflow-x-auto bg-[#FFFDF7]">
                  <table className="w-full text-left border-collapse text-[11px] desktop:text-xs min-w-[520px]">
                    <thead>
                      <tr className="bg-[#EFE4D1] text-[#5C3A21] font-display font-bold uppercase tracking-wider text-[10px]">
                        <th className="px-2.5 py-1.5">Person</th>
                        <th className="px-2.5 py-1.5">Present</th>
                        <th className="px-2.5 py-1.5">Preterite</th>
                        <th className="px-2.5 py-1.5">Imperfect</th>
                        <th className="px-2.5 py-1.5">Future</th>
                        <th className="px-2.5 py-1.5">Conditional</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE4D1]">
                      {details.verbTable.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-[#FAF4E8]">
                          <td className="px-2.5 py-1.5 font-mono font-bold text-[#694656] whitespace-nowrap">
                            {row.person}
                          </td>
                          {(
                            [
                              { val: row.present, cls: 'font-bold text-[#163A2E]' },
                              { val: row.preterite, cls: 'font-semibold text-[#7C5338]' },
                              { val: row.imperfect, cls: 'font-semibold text-[#6B4226]' },
                              { val: row.future, cls: 'font-semibold text-[#4B303D]' },
                              { val: row.conditional, cls: 'font-semibold text-[#2E7D73]' },
                            ] as const
                          ).map((cell, cIdx) => (
                            <td key={cIdx} className={`px-2.5 py-1.5 ${cell.cls}`}>
                              {cell.val && cell.val !== '—' ? (
                                ttsAvailable ? (
                                  <button
                                    type="button"
                                    onClick={() => handleSpeak(cell.val!)}
                                    title={`Listen: ${cell.val}`}
                                    className="inline-flex items-center gap-1 hover:underline decoration-dotted cursor-pointer text-left"
                                  >
                                    <span>{cell.val}</span>
                                  </button>
                                ) : (
                                  <span>{cell.val}</span>
                                )
                              ) : (
                                '—'
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 2-3 Café & Everyday Sentences */}
            {details.sentences.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] desktop:text-xs font-display font-bold uppercase tracking-wider text-[#7C5338]">
                  <MessageSquare className="w-3.5 h-3.5 text-[#2E856E]" />
                  <span>Café & Everyday Sentences</span>
                </div>
                <div className="space-y-1.5">
                  {details.sentences.map((s, sIdx) => (
                    <div
                      key={sIdx}
                      className="px-3 py-2 rounded-xl bg-[#FFFDF7] border border-[#E4D5B8] shadow-[0_2px_0_#DECDB0] flex items-center justify-between gap-2"
                    >
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="text-xs desktop:text-sm font-extrabold text-[#163A2E]">
                          {s.es}
                        </span>
                        <span className="text-[11px] desktop:text-xs font-semibold text-[#694656]">
                          {s.en}
                        </span>
                      </div>
                      {ttsAvailable && (
                        <button
                          type="button"
                          onClick={() => handleSpeak(s.es)}
                          aria-label={`Listen to sentence: ${s.es}`}
                          className="w-7 h-7 rounded-lg bg-[#E7F8F3] hover:bg-[#CBEFE5] text-[#143D33] flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Synonyms */}
            {details.synonyms.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] desktop:text-xs font-display font-bold uppercase tracking-wider text-[#7C5338] mr-1">
                  Also accepted:
                </span>
                {details.synonyms.map((syn) => (
                  <button
                    key={syn}
                    type="button"
                    onClick={() => ttsAvailable && handleSpeak(syn)}
                    className="px-2 py-0.5 rounded-lg bg-[#FEF3C7] border border-[#E7C675] text-[11px] desktop:text-xs font-bold text-[#78350F] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{syn}</span>
                    {ttsAvailable && <Volume2 className="w-2.5 h-2.5 opacity-70" />}
                  </button>
                ))}
              </div>
            )}

            {/* Practical Usage Tip */}
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-[#E7F8F3] border border-[#9CD9CE] text-xs desktop:text-sm font-semibold text-[#143D33] leading-snug">
              <Lightbulb className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
              <span>{details.usageTip}</span>
            </div>
          </div>

          {/* Footer Prev/Next Navigation */}
          {currentIndex >= 0 && totalCount > 1 && (
            <div className="px-4 py-2.5 desktop:px-6 desktop:py-3 border-t border-dashed border-[#DFCEB2] bg-[#FAF4E8] flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                disabled={currentIndex <= 0}
                onClick={() => {
                  soundFX.playUiClick();
                  onPrev();
                }}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] disabled:opacity-35 text-[#3D2432] font-display font-bold text-xs shadow-[0_2px_0_#BEA986] flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Prev Word</span>
              </button>
              <span className="text-xs font-mono font-bold text-[#8C6275] tabular-nums">
                {currentIndex + 1} / {totalCount}
              </span>
              <button
                type="button"
                disabled={currentIndex >= totalCount - 1}
                onClick={() => {
                  soundFX.playUiClick();
                  onNext();
                }}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] disabled:opacity-35 text-[#2A1824] font-display font-bold text-xs shadow-[0_2px_0_#9A571A] flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Next Word</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
