import React, { useMemo } from 'react';
import { StepDefinition, TopicDefinition, VocabItem } from '../types/game';
import { buildSituationalVerbCard } from '../engine/verbShiftCards';
import { BookOpen, Sparkles, Check, MessageSquare, Zap } from 'lucide-react';

interface TutorialRecipeModalProps {
  step: StepDefinition | null;
  topic?: TopicDefinition | null;
  vocabItems?: VocabItem[];
  almanacTitle?: string | null;
  shiftTitle: string;
  isPreShift: boolean;
  onCloseAndStart: () => void;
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
  const { verbCards, nonVerbItems } = useMemo(() => {
    const verbs = vocabItems.filter((item) => item.wordType === 'verb');
    const others = vocabItems.filter((item) => item.wordType !== 'verb');
    return {
      verbCards: verbs.map((item) => buildSituationalVerbCard(item, step)),
      nonVerbItems: others,
    };
  }, [vocabItems, step]);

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

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="max-w-xl w-full rounded-[32px] cozy-slab-plum p-3 animate-customer-pop">
        {/* Inner Parchment Reference Card */}
        <div className="cozy-slab-cream rounded-[24px] p-5 sm:p-7 flex flex-col gap-4 text-[#2A1824] max-h-[86vh] overflow-y-auto">
          {/* Top Header */}
          <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-[#DFCEB2] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_4px_0_#9A571A,inset_0_2px_0_rgba(255,255,255,0.65)] flex items-center justify-center shrink-0">
                {topic ? <MessageSquare className="w-6 h-6" /> : <BookOpen className="w-6 h-6" />}
              </div>
              <div>
                <span className="text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                  {isPreShift ? 'Shift Briefing' : 'Quick Reference'} · {shiftTitle}
                </span>
                <h2 className="text-xl sm:text-2xl font-display font-bold text-[#2A1B12] leading-tight">
                  {headerTitle}
                </h2>
              </div>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-[#EFE4D1] shadow-[0_3px_0_#C9B696,inset_0_1.5px_0_rgba(255,255,255,0.75)] font-mono font-bold text-xs sm:text-sm text-[#5C3A21] shrink-0">
              {shortBadge}
            </div>
          </div>

          {/* Situational Topic View */}
          {topic && (
            <>
              <div className="p-3.5 rounded-2xl bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)] text-sm font-semibold text-[#4A3020] leading-relaxed">
                {topic.situation}
              </div>

              {topic.sampleDialogues.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[#7C5338]">
                    <MessageSquare className="w-4 h-4 text-[#2E856E]" />
                    <span>Sample Phrases</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {topic.sampleDialogues.map((dlg, idx) => (
                      <div
                        key={idx}
                        className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-b from-[#FFFFFF] to-[#F7F0E3] shadow-[0_4px_0_#D6C5A7,inset_0_1.5px_0_rgba(255,255,255,0.95)] flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                      >
                        <span className="text-base font-extrabold text-[#163A2E]">{dlg.es}</span>
                        <span className="text-sm font-semibold text-[#7C5338]">{dlg.en}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Situational Verb Cards (Speaker / Situation Forms + Brief Usage Cue) */}
          {verbCards.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[#7C5338]">
                <Zap className="w-4 h-4 text-[#2E856E]" />
                <span>Verbs in Context ({verbCards.length})</span>
              </div>
              <div
                className={`grid grid-cols-1 ${
                  verbCards.length > 1 ? 'sm:grid-cols-2' : ''
                } gap-2.5`}
              >
                {verbCards.map((card) => (
                  <div
                    key={card.id}
                    className="p-3 rounded-2xl bg-gradient-to-b from-[#FFFDF7] to-[#F7F0E3] shadow-[0_4px_0_#D6C5A7,inset_0_1.5px_0_rgba(255,255,255,0.95)] flex flex-col gap-2"
                  >
                    <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[#DFCEB2] pb-1.5">
                      <span className="font-display font-extrabold text-base text-[#2A1B12] leading-tight">
                        {card.infinitive}
                      </span>
                      <span className="text-xs font-bold text-[#2E856E] text-right">
                        {card.english}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {card.pills.map((pill, pIdx) => (
                        <span
                          key={pIdx}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FEF3C7] border border-[#E7C675] text-xs leading-tight"
                        >
                          <span className="text-[10px] font-bold text-[#9A571A]">
                            {pill.situation}:
                          </span>
                          <span className="font-mono font-extrabold text-[#163A2E]">
                            {pill.form}
                          </span>
                        </span>
                      ))}
                    </div>

                    <p className="text-[11px] font-semibold text-[#5C3A21] leading-snug">
                      {card.usageCue}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Non-Verb Vocabulary Deck Preview */}
          {nonVerbItems.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[#7C5338]">
                  <Sparkles className="w-4 h-4 text-[#D97706]" />
                  <span>
                    {topic || almanacTitle
                      ? `Key Words (${nonVerbItems.length})`
                      : `New Words to Collect (${nonVerbItems.length})`}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {nonVerbItems.map((item) => (
                  <div
                    key={item.id}
                    className="px-3.5 py-2.5 rounded-xl bg-gradient-to-b from-[#FEF7DC] to-[#FDEAA8] shadow-[0_4px_0_#D8A656,inset_0_1.5px_0_rgba(255,255,255,0.85)] flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-display font-bold text-base text-[#4A2B0A] leading-tight">
                        {item.headword}
                      </div>
                      <div className="text-[11px] font-medium text-[#7C5338]">
                        {item.partOfSpeechLabel}
                      </div>
                    </div>
                    <span className="text-sm font-bold text-[#163A2E] text-right">
                      {item.english}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Core Grammar Explanation (Recipe Book / Campaign Grammar Shift) */}
          {step && !topic && (
            <>
              <div className="space-y-2">
                <p className="text-base font-bold text-[#3D2618] leading-snug">
                  {step.summary}
                </p>
                <div className="p-3.5 rounded-2xl bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)] text-sm font-medium text-[#4A3020] leading-relaxed">
                  {step.grammarRule}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[#7C5338]">
                  <Sparkles className="w-4 h-4 text-[#D97706]" />
                  <span>Examples</span>
                </div>
                <div className="grid grid-cols-1 gap-2.5">
                  {step.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-b from-[#FFFFFF] to-[#F7F0E3] shadow-[0_4px_0_#D6C5A7,inset_0_1.5px_0_rgba(255,255,255,0.95)] flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                    >
                      <span className="text-base sm:text-lg font-extrabold text-[#163A2E]">{ex.es}</span>
                      <span className="text-sm font-semibold text-[#7C5338]">{ex.en}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Big Tactile Confirm Button */}
          <button
            onClick={onCloseAndStart}
            className="mt-1 w-full py-3.5 rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-lg sm:text-xl shadow-[0_6px_0_#17473B,inset_0_2px_0_rgba(255,255,255,0.35)] active:shadow-[0_2px_0_#17473B] active:translate-y-[4px] transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <Check className="w-6 h-6 stroke-[3]" />
            <span>{isPreShift ? 'Got It — Open Service!' : 'Back to Service'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
