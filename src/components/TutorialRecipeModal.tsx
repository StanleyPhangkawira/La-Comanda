import React, { useEffect, useMemo, useState } from 'react';
import { StepDefinition, TopicDefinition, VocabItem } from '../types/game';
import { buildSituationalVerbCard, SituationalVerbCardData } from '../engine/verbShiftCards';
import { soundFX } from '../utils/sound';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Sparkles,
  Utensils,
  Zap,
} from 'lucide-react';

interface TutorialRecipeModalProps {
  step: StepDefinition | null;
  topic?: TopicDefinition | null;
  vocabItems?: VocabItem[];
  almanacTitle?: string | null;
  shiftTitle: string;
  isPreShift: boolean;
  onCloseAndStart: () => void;
}

type BookPage =
  | {
      kind: 'TOPIC_OVERVIEW';
      topic: TopicDefinition;
    }
  | {
      kind: 'GRAMMAR_RULE';
      step: StepDefinition;
    }
  | {
      kind: 'VERBS';
      cards: SituationalVerbCardData[];
      partLabel: string;
    }
  | {
      kind: 'WORDS';
      items: VocabItem[];
      partLabel: string;
      heading: string;
    }
  | {
      kind: 'SERVICE_EPILOGUE';
      verbCount: number;
      wordCount: number;
      shiftTitle: string;
    };

interface BookSpread {
  left: BookPage;
  right: BookPage;
}

function chunkArray<T>(items: T[], chunkSize: number): T[][] {
  if (items.length === 0) return [];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  return chunks;
}

export const TutorialRecipeModal: React.FC<TutorialRecipeModalProps> = ({
  step,
  topic = null,
  vocabItems = [],
  almanacTitle = null,
  shiftTitle,
  isPreShift,
  onCloseAndStart,
}) => {
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < 768 || (window.innerHeight <= 520 && window.innerWidth < 1024)
      : false
  );
  const [spreadIdx, setSpreadIdx] = useState<number>(0);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onResize = () => {
      setIsCompactViewport(
        window.innerWidth < 768 || (window.innerHeight <= 520 && window.innerWidth < 1024)
      );
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const { verbCards, nonVerbItems } = useMemo(() => {
    const verbs = vocabItems.filter((item) => item.wordType === 'verb');
    const others = vocabItems.filter((item) => item.wordType !== 'verb');
    return {
      verbCards: verbs.map((item) => buildSituationalVerbCard(item, step)),
      nonVerbItems: others,
    };
  }, [vocabItems, step]);

  const spreads: BookSpread[] = useMemo(() => {
    const built: BookPage[] = [];
    if (topic) {
      built.push({ kind: 'TOPIC_OVERVIEW', topic });
    }
    if (step && !topic) {
      built.push({ kind: 'GRAMMAR_RULE', step });
    }

    const verbPageSize = isCompactViewport ? 4 : 5;
    const verbChunks = chunkArray(verbCards, verbPageSize);
    verbChunks.forEach((cards, i) => {
      built.push({
        kind: 'VERBS',
        cards,
        partLabel: verbChunks.length > 1 ? `(${i + 1}/${verbChunks.length})` : '',
      });
    });

    const wordPageSize = isCompactViewport ? 4 : 6;
    const wordChunks = chunkArray(nonVerbItems, wordPageSize);
    const wordHeading =
      topic || almanacTitle
        ? `Key Words (${nonVerbItems.length})`
        : `New Words (${nonVerbItems.length})`;
    wordChunks.forEach((items, i) => {
      built.push({
        kind: 'WORDS',
        items,
        partLabel: wordChunks.length > 1 ? `(${i + 1}/${wordChunks.length})` : '',
        heading: wordHeading,
      });
    });

    if (built.length === 0) {
      built.push({
        kind: 'WORDS',
        items: [],
        partLabel: '',
        heading: 'Shift Notes',
      });
    }

    if (built.length % 2 === 1) {
      built.push({
        kind: 'SERVICE_EPILOGUE',
        verbCount: verbCards.length,
        wordCount: nonVerbItems.length,
        shiftTitle,
      });
    }

    const paired: BookSpread[] = [];
    for (let i = 0; i < built.length; i += 2) {
      paired.push({
        left: built[i],
        right: built[i + 1],
      });
    }
    return paired;
  }, [topic, step, verbCards, nonVerbItems, almanacTitle, isCompactViewport, shiftTitle]);

  const safeSpreadIdx = Math.min(spreadIdx, Math.max(0, spreads.length - 1));
  const currentSpread = spreads[safeSpreadIdx];
  const hasMultipleSpreads = spreads.length > 1;
  const isLastSpread = safeSpreadIdx >= spreads.length - 1;
  const leftPageNum = safeSpreadIdx * 2 + 1;
  const rightPageNum = safeSpreadIdx * 2 + 2;

  const hasVocabPack = vocabItems.length > 0;
  const headerTitle = almanacTitle
    ? almanacTitle
    : topic
    ? topic.title
    : hasVocabPack && !step
    ? 'New Word Pack'
    : step
    ? step.title
    : 'Shift Guide';

  const shortBadge = almanacTitle
    ? 'ES ↔ EN'
    : topic
    ? topic.shortTag
    : step
    ? step.shortTag
    : `${vocabItems.length} Words`;

  const toggleCard = (id: string) => {
    soundFX.playUiClick();
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const goSpread = (dir: 'next' | 'prev') => {
    const target = dir === 'next' ? safeSpreadIdx + 1 : safeSpreadIdx - 1;
    if (target < 0 || target >= spreads.length) return;
    soundFX.playPageTurn();
    setSpreadIdx(target);
  };

  const renderPageContent = (page: BookPage) => {
    if (page.kind === 'TOPIC_OVERVIEW') {
      return (
        <div className="space-y-2.5 desktop:space-y-3">
          <div className="p-2.5 desktop:p-3.5 rounded-lg desktop:rounded-xl bg-[#F3E8D2] border border-[#E2D0AF] text-[11px] desktop:text-sm font-semibold text-[#4A3020] leading-snug">
            {page.topic.situation}
          </div>

          {page.topic.sampleDialogues.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] desktop:text-xs font-display font-bold uppercase tracking-wider text-[#7C5338]">
                <MessageSquare className="w-3.5 h-3.5 text-[#2E856E]" />
                <span>Sample Phrases</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {page.topic.sampleDialogues.slice(0, 3).map((dlg, idx) => (
                  <div
                    key={idx}
                    className="px-2.5 py-1.5 desktop:px-3 desktop:py-2 rounded-lg bg-[#FFFDF7] border border-[#E4D5B8] shadow-[0_2px_0_#DECDB0] flex flex-col gap-0.5"
                  >
                    <span className="text-[11px] desktop:text-sm font-extrabold text-[#163A2E] leading-tight">
                      {dlg.es}
                    </span>
                    <span className="text-[10px] desktop:text-xs font-semibold text-[#7C5338] leading-tight">
                      {dlg.en}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (page.kind === 'GRAMMAR_RULE') {
      return (
        <div className="space-y-2.5 desktop:space-y-3">
          <p className="text-[11px] desktop:text-sm font-bold text-[#3D2618] leading-snug">
            {page.step.summary}
          </p>
          <div className="p-2.5 desktop:p-3.5 rounded-lg desktop:rounded-xl bg-[#F3E8D2] border border-[#E2D0AF] text-[11px] desktop:text-sm font-medium text-[#4A3020] leading-snug">
            {page.step.grammarRule}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] desktop:text-xs font-display font-bold uppercase tracking-wider text-[#7C5338]">
              <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
              <span>Menu Examples</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {page.step.examples.slice(0, 3).map((ex, idx) => (
                <div
                  key={idx}
                  className="px-2.5 py-1.5 desktop:px-3 desktop:py-2 rounded-lg bg-[#FFFDF7] border border-[#E4D5B8] shadow-[0_2px_0_#DECDB0] flex flex-col gap-0.5"
                >
                  <span className="text-[11px] desktop:text-sm font-extrabold text-[#163A2E] leading-tight">
                    {ex.es}
                  </span>
                  <span className="text-[10px] desktop:text-xs font-semibold text-[#7C5338] leading-tight">
                    {ex.en}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (page.kind === 'VERBS') {
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-1 text-[10px] desktop:text-xs font-display font-bold uppercase tracking-wider text-[#7C5338]">
            <span className="inline-flex items-center gap-1 truncate">
              <Zap className="w-3.5 h-3.5 text-[#2E856E] shrink-0" />
              <span className="truncate">Verbs {page.partLabel}</span>
            </span>
            <span className="text-[9px] desktop:text-[10px] font-semibold lowercase text-[#8C6275] shrink-0">
              tap to expand
            </span>
          </div>

          <div className="grid grid-cols-1 gap-1.5 desktop:gap-2">
            {page.cards.map((card) => {
              const cardKey = `verb-${card.id}`;
              const isOpen = Boolean(expandedCards[cardKey]);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => toggleCard(cardKey)}
                  className="w-full text-left px-2.5 py-2 desktop:px-3 desktop:py-2.5 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#F7F0E3] border border-[#E4D5B8] shadow-[0_2px_0_#D6C5A7] hover:brightness-[1.01] transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                      <span className="font-display font-extrabold text-xs desktop:text-base text-[#2A1B12]">
                        {card.infinitive}
                      </span>
                      <ArrowRight className="w-3 h-3 text-[#9A571A] shrink-0" />
                      <span className="text-[11px] desktop:text-sm font-bold text-[#163A2E]">
                        {card.english}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-[#7C5338] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </div>

                  {isOpen && (
                    <div className="mt-2 pt-1.5 border-t border-dashed border-[#DFCEB2] space-y-1.5">
                      <div className="flex flex-wrap gap-1">
                        {card.pills.map((pill, pIdx) => (
                          <span
                            key={pIdx}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FEF3C7] border border-[#E7C675] text-[9px] desktop:text-xs"
                          >
                            <span className="font-bold text-[#9A571A]">{pill.situation}:</span>
                            <span className="font-mono font-extrabold text-[#163A2E]">
                              {pill.form}
                            </span>
                          </span>
                        ))}
                      </div>
                      <p className="text-[10px] desktop:text-[11px] font-semibold text-[#5C3A21] leading-snug">
                        {card.usageCue}
                      </p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (page.kind === 'WORDS') {
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-1 text-[10px] desktop:text-xs font-display font-bold uppercase tracking-wider text-[#7C5338]">
            <span className="inline-flex items-center gap-1 truncate">
              <Sparkles className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
              <span className="truncate">
                {page.heading} {page.partLabel}
              </span>
            </span>
            {page.items.length > 0 && (
              <span className="text-[9px] desktop:text-[10px] font-semibold lowercase text-[#8C6275] shrink-0">
                tap to expand
              </span>
            )}
          </div>

          {page.items.length === 0 ? (
            <div className="p-3 desktop:p-4 rounded-xl bg-[#F4EBD9] border border-[#E2D0AF] text-[11px] desktop:text-xs font-semibold text-[#5C3A21] text-center">
              Vocabulary for this shift is prepped — open service whenever ready!
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-1.5 desktop:gap-2">
              {page.items.map((item) => {
                const cardKey = `word-${item.id}`;
                const isOpen = Boolean(expandedCards[cardKey]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleCard(cardKey)}
                    className="w-full text-left px-2.5 py-1.5 desktop:px-3 desktop:py-2 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#FEF8DF] to-[#FDEBA9] border border-[#E5C572] shadow-[0_2px_0_#D8A656] hover:brightness-[1.01] transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                        <span className="font-display font-bold text-xs desktop:text-base text-[#4A2B0A]">
                          {item.headword}
                        </span>
                        <ArrowRight className="w-3 h-3 text-[#9A571A] shrink-0" />
                        <span className="text-[11px] desktop:text-sm font-bold text-[#163A2E]">
                          {item.english}
                        </span>
                      </div>
                      <ChevronDown
                        className={`w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-[#7C5338] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </div>

                    {isOpen && (
                      <div className="mt-1.5 pt-1.5 border-t border-dashed border-[#DFC070] flex flex-wrap items-center justify-between gap-1 text-[9px] desktop:text-xs font-semibold text-[#5C3A21]">
                        <span className="px-1.5 py-0.5 rounded bg-[#FFFDF7]/80 font-mono font-bold text-[#7C5338]">
                          {item.partOfSpeechLabel}
                        </span>
                        {item.forms.length > 1 && (
                          <span className="font-mono text-[#163A2E] truncate">
                            {item.forms.slice(0, 3).join(' · ')}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // SERVICE_EPILOGUE right-hand page
    return (
      <div className="h-full flex flex-col items-center justify-center text-center gap-3 desktop:gap-4 px-2">
        <div className="w-14 h-14 desktop:w-20 desktop:h-20 rounded-full bg-gradient-to-b from-[#FEF6D8] to-[#F7BA55]/35 border-2 border-dashed border-[#C9832B] flex items-center justify-center shadow-inner">
          <Utensils className="w-6 h-6 desktop:w-9 desktop:h-9 text-[#9A571A]" />
        </div>
        <div className="space-y-1 max-w-xs">
          <div className="font-display font-bold text-[10px] desktop:text-xs uppercase tracking-widest text-[#9A571A]">
            Kitchen Check
          </div>
          <h3 className="font-display font-extrabold text-sm desktop:text-xl text-[#2A1B12]">
            Ready for Service
          </h3>
          <p className="text-[11px] desktop:text-sm font-semibold text-[#5C3A21] leading-snug">
            {page.shiftTitle}
          </p>
        </div>

        <div className="w-full max-w-[230px] rounded-xl bg-[#F3E8D2] border border-[#E2D0AF] px-3 py-2 space-y-1 font-mono text-[10px] desktop:text-xs text-[#4A3020]">
          <div className="flex items-center justify-between">
            <span>Featured Verbs</span>
            <span className="font-extrabold text-[#163A2E]">{page.verbCount}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>New Words</span>
            <span className="font-extrabold text-[#9A571A]">{page.wordCount}</span>
          </div>
        </div>

        <div className="px-3 py-1 rounded-lg border-2 border-[#2E856E]/60 text-[#2E856E] font-display font-extrabold text-[10px] desktop:text-xs tracking-widest uppercase -rotate-3">
          ¡BUEN PROVECHO!
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-1.5 sm:p-3 desktop:p-4">
      {/* Hardcover Leather Book Shell (~78-86% of viewport height consistently across all spreads) */}
      <div className="relative w-[97vw] max-w-5xl h-[78dvh] mobile-landscape:h-[86dvh] desktop:h-[82dvh] rounded-[20px] desktop:rounded-[30px] bg-gradient-to-b from-[#4F2F40] via-[#3B202E] to-[#26121C] p-2 sm:p-3 desktop:p-4 shadow-[0_14px_38px_rgba(0,0,0,0.65),0_8px_0_#1A0A12,inset_0_2px_0_rgba(255,255,255,0.16)] flex flex-col animate-customer-pop">
        {/* Decorative Gold Corner Studs */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute top-1.5 left-1.5 w-4 h-4 desktop:w-5 desktop:h-5 text-[#F7BA55]/75"
        >
          <path d="M2 14 L2 2 L14 2 L11 5 L5 5 L5 11 Z" fill="currentColor" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute top-1.5 right-1.5 w-4 h-4 desktop:w-5 desktop:h-5 text-[#F7BA55]/75 rotate-90"
        >
          <path d="M2 14 L2 2 L14 2 L11 5 L5 5 L5 11 Z" fill="currentColor" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute bottom-1.5 left-1.5 w-4 h-4 desktop:w-5 desktop:h-5 text-[#F7BA55]/75 -rotate-90"
        >
          <path d="M2 14 L2 2 L14 2 L11 5 L5 5 L5 11 Z" fill="currentColor" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute bottom-1.5 right-1.5 w-4 h-4 desktop:w-5 desktop:h-5 text-[#F7BA55]/75 rotate-180"
        >
          <path d="M2 14 L2 2 L14 2 L11 5 L5 5 L5 11 Z" fill="currentColor" />
        </svg>

        {/* Stacked Paper-Edge Block */}
        <div className="relative flex-1 min-h-0 rounded-[12px] desktop:rounded-[18px] bg-[#E8DAC0] p-[3px] desktop:p-[5px] shadow-[0_4px_0_#C4B18E,inset_0_0_0_1px_#B9A37F] flex">
          {/* Hanging Ribbon Bookmark over Center Spine */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 -top-2.5 desktop:-top-3 -translate-x-1/2 z-30 flex flex-col items-center"
          >
            <div className="w-3.5 desktop:w-4 h-7 desktop:h-10 bg-gradient-to-b from-[#BE123C] via-[#9F1239] to-[#881337] shadow-md relative">
              <div
                className="absolute bottom-0 inset-x-0 h-2 bg-[#FFFDF7]/0"
                style={{
                  clipPath: 'polygon(0 100%, 50% 0, 100% 100%)',
                  backgroundColor: '#3B202E',
                }}
              />
            </div>
          </div>

          {/* Open Two-Page Book Spread */}
          <div className="relative flex-1 min-h-0 grid grid-cols-2 rounded-[10px] desktop:rounded-[14px] overflow-hidden bg-[#FFFDF7]">
            {/* LEFT PAGE */}
            <section
              aria-label={`Page ${leftPageNum}`}
              className="relative flex flex-col min-h-0 bg-[#FFFDF7] p-2.5 sm:p-4 desktop:p-6 pr-3 sm:pr-5 desktop:pr-7 border-r border-[#DECDB0]"
              style={{
                backgroundImage:
                  'radial-gradient(#EAE0CC 1.15px, transparent 1.15px), linear-gradient(to left, rgba(61, 36, 21, 0.13) 0%, rgba(61, 36, 21, 0.03) 7%, transparent 18%)',
                backgroundSize: '20px 20px, 100% 100%',
              }}
            >
              {/* Left Page Running Header */}
              <div className="flex items-center gap-2 border-b-2 border-double border-[#DFCEB2] pb-1.5 desktop:pb-2.5 shrink-0">
                <div className="w-6 h-6 desktop:w-9 desktop:h-9 rounded-lg bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_2px_0_#9A571A] flex items-center justify-center shrink-0">
                  {topic ? (
                    <MessageSquare className="w-3.5 h-3.5 desktop:w-4 desktop:h-4" />
                  ) : (
                    <BookOpen className="w-3.5 h-3.5 desktop:w-4 desktop:h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <span className="text-[9px] desktop:text-[11px] font-display font-bold uppercase tracking-wider text-[#9A571A] block truncate leading-tight">
                    {isPreShift ? 'Shift Briefing' : 'Quick Reference'} · {shiftTitle}
                  </span>
                  <h2 className="text-xs sm:text-sm desktop:text-lg font-display font-bold text-[#2A1B12] leading-tight truncate">
                    {headerTitle}
                  </h2>
                </div>
              </div>

              {/* Left Page Body */}
              <div
                key={`left-body-${safeSpreadIdx}`}
                className="flex-1 min-h-0 overflow-y-auto bistro-scroll-transient py-2 desktop:py-3.5"
              >
                {renderPageContent(currentSpread.left)}
              </div>

              {/* Left Page Bottom Margin & Prev Button */}
              <div className="pt-1.5 desktop:pt-2.5 border-t border-dashed border-[#DFCEB2] flex items-center justify-between gap-2 shrink-0">
                <span className="font-mono font-bold text-[10px] desktop:text-xs text-[#8C6275] tabular-nums">
                  Page {leftPageNum}
                </span>

                {hasMultipleSpreads && (
                  <button
                    type="button"
                    disabled={safeSpreadIdx <= 0}
                    onClick={() => goSpread('prev')}
                    className="px-2 py-1.5 desktop:px-3 desktop:py-2 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] disabled:opacity-35 text-[#3D2432] font-display font-bold text-[11px] desktop:text-xs shadow-[0_2px_0_#BEA986] active:translate-y-[1px] flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed transition-all"
                    aria-label="Previous Spread"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 shrink-0" />
                    <span className="hidden sm:inline">Prev</span>
                  </button>
                )}
              </div>
            </section>

            {/* RIGHT PAGE */}
            <section
              aria-label={`Page ${rightPageNum}`}
              className="relative flex flex-col min-h-0 bg-[#FFFDF7] p-2.5 sm:p-4 desktop:p-6 pl-3 sm:pl-5 desktop:pl-7"
              style={{
                backgroundImage:
                  'radial-gradient(#EAE0CC 1.15px, transparent 1.15px), linear-gradient(to right, rgba(61, 36, 21, 0.13) 0%, rgba(61, 36, 21, 0.03) 7%, transparent 18%)',
                backgroundSize: '20px 20px, 100% 100%',
              }}
            >
              {/* Right Page Running Header */}
              <div className="flex items-center justify-between gap-1.5 border-b-2 border-double border-[#DFCEB2] pb-1.5 desktop:pb-2.5 min-h-[30px] desktop:min-h-[44px] shrink-0">
                <div className="px-2 py-0.5 desktop:px-2.5 desktop:py-1 rounded-md bg-[#EFE4D1] shadow-[0_2px_0_#C9B696] font-mono font-bold text-[9px] desktop:text-xs text-[#5C3A21] truncate">
                  {shortBadge}
                </div>
                <div className="px-2 py-0.5 rounded-md bg-[#412836] text-[#FDE68A] font-mono font-bold text-[9px] desktop:text-xs tabular-nums shrink-0">
                  {safeSpreadIdx + 1}/{spreads.length}
                </div>
              </div>

              {/* Right Page Body */}
              <div
                key={`right-body-${safeSpreadIdx}`}
                className="flex-1 min-h-0 overflow-y-auto bistro-scroll-transient py-2 desktop:py-3.5"
              >
                {renderPageContent(currentSpread.right)}
              </div>

              {/* Right Page Bottom Margin: Next / Open Service CTA */}
              <div className="pt-1.5 desktop:pt-2.5 border-t border-dashed border-[#DFCEB2] flex items-center justify-between gap-1.5 desktop:gap-2 shrink-0">
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  {hasMultipleSpreads && !isLastSpread && (
                    <button
                      type="button"
                      onClick={() => goSpread('next')}
                      className="px-2 py-1.5 desktop:px-3 desktop:py-2 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] font-display font-bold text-[11px] desktop:text-xs shadow-[0_2px_0_#9A571A] active:translate-y-[1px] flex items-center gap-1 cursor-pointer transition-all shrink-0"
                      aria-label="Next Spread"
                    >
                      <span className="hidden sm:inline">Next</span>
                      <ChevronRight className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 shrink-0" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onCloseAndStart}
                    className="flex-1 min-w-0 py-1.5 desktop:py-2.5 px-2.5 desktop:px-3.5 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-[11px] sm:text-xs desktop:text-base shadow-[0_3px_0_#17473B] active:shadow-[0_1px_0_#17473B] active:translate-y-[2px] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 stroke-[3] shrink-0" />
                    <span className="truncate">
                      {isPreShift ? 'Open Service!' : 'Back to Service'}
                    </span>
                  </button>
                </div>

                <span className="font-mono font-bold text-[10px] desktop:text-xs text-[#8C6275] tabular-nums shrink-0">
                  Page {rightPageNum}
                </span>
              </div>
            </section>

            {/* Center Spine Gutter Stitches */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] bg-gradient-to-r from-[#C8B493]/75 via-[#7A593E]/40 to-[#C8B493]/75 z-10"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
