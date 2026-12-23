import React from 'react';
import { getCourseWorlds } from '../../courses/courseRegistry';
import { DOMAIN_LABELS } from '../../data/vocabCatalog';
import {
  StepDefinition,
  TopicDefinition,
  VocabDomain,
} from '../../types/game';
import { soundFX } from '../../utils/sound';
import {
  BookOpen,
  MessageSquare,
  Play,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { PendingPracticeTarget } from './StudyHubPracticeModal';

interface StudyHubTopicsAndRecipesProps {
  mode: 'STEPS' | 'CODEX';
  topicWorldFilter: number | 'ALL';
  setTopicWorldFilter: (world: number | 'ALL') => void;
  topicDomainFilter: VocabDomain | 'ALL';
  setTopicDomainFilter: (domain: VocabDomain | 'ALL') => void;
  practiceSearchQuery: string;
  setPracticeSearchQuery: (q: string) => void;
  filteredTopics: TopicDefinition[];
  filteredSteps: StepDefinition[];
  onJumpToAlmanacDomain: (domain: VocabDomain) => void;
  onSelectPracticeTarget: (target: PendingPracticeTarget) => void;
}

export const StudyHubTopicsAndRecipes: React.FC<StudyHubTopicsAndRecipesProps> = ({
  mode,
  topicWorldFilter,
  setTopicWorldFilter,
  topicDomainFilter,
  setTopicDomainFilter,
  practiceSearchQuery,
  setPracticeSearchQuery,
  filteredTopics,
  filteredSteps,
  onJumpToAlmanacDomain,
  onSelectPracticeTarget,
}) => {
  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 desktop:block desktop:space-y-5">
      <div className="flex flex-col mobile-landscape:flex-row mobile-landscape:items-center desktop:flex-row desktop:flex-wrap desktop:items-center justify-between gap-2 desktop:gap-3 shrink-0">
        <div className="flex items-center gap-1.5 desktop:gap-2 overflow-x-auto desktop:flex-wrap bistro-scroll-none">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setTopicWorldFilter('ALL');
            }}
            className={`px-2.5 py-1.5 desktop:px-3.5 desktop:py-2 rounded-xl desktop:rounded-2xl font-display font-bold text-[11px] desktop:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-[2px] ${
              topicWorldFilter === 'ALL'
                ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F3E7D3] text-[#2A1824] shadow-[0_3px_0_#C9832B]'
                : 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#E8D8C0] hover:brightness-110 shadow-[0_3px_0_#24131D]'
            }`}
          >
            All Worlds
          </button>
          {getCourseWorlds().map((w) => (
            <button
              key={w.worldNumber}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setTopicWorldFilter(w.worldNumber);
              }}
              className={`px-2.5 py-1.5 desktop:px-3.5 desktop:py-2 rounded-xl desktop:rounded-2xl font-display font-bold text-[11px] desktop:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-[2px] ${
                topicWorldFilter === w.worldNumber
                  ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F3E7D3] text-[#2A1824] shadow-[0_3px_0_#C9832B]'
                  : 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#E8D8C0] hover:brightness-110 shadow-[0_3px_0_#24131D]'
              }`}
            >
              <span className="desktop:hidden">W{w.worldNumber}</span>
              <span className="hidden desktop:inline">World {w.worldNumber}</span>
            </button>
          ))}
        </div>

        <div className="relative min-w-[180px] w-full mobile-landscape:w-52 desktop:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-[#E8D8C0]/70 absolute left-3 desktop:left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={practiceSearchQuery}
            onChange={(e) => setPracticeSearchQuery(e.target.value)}
            placeholder={mode === 'STEPS' ? 'Filter topics...' : 'Filter grammar rules...'}
            className="w-full pl-8 desktop:pl-9 pr-8 py-1.5 desktop:py-2 rounded-xl desktop:rounded-2xl bg-[#3D2432] border border-[#5E3E4D] text-xs desktop:text-sm font-semibold text-[#FFFDF7] placeholder:text-[#E8D8C0]/55 focus:outline-none focus:ring-2 focus:ring-[#F7BA55]"
          />
          {practiceSearchQuery && (
            <button
              type="button"
              onClick={() => setPracticeSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#E8D8C0]/70 hover:text-white cursor-pointer"
              aria-label="Clear filter"
            >
              <X className="w-3.5 h-3.5 desktop:w-4 desktop:h-4" />
            </button>
          )}
        </div>
      </div>

      {mode === 'STEPS' && topicDomainFilter !== 'ALL' && (
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setTopicDomainFilter('ALL');
            }}
            className="px-3 py-1 rounded-xl bg-[#FDE68A] text-[#2A1824] font-display font-bold text-xs inline-flex items-center gap-1.5 shadow-[0_2px_0_#9A571A] cursor-pointer"
          >
            <span>Domain: {DOMAIN_LABELS[topicDomainFilter]}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {mode === 'STEPS' &&
        (filteredTopics.length === 0 ? (
          <div className="rounded-3xl p-6 desktop:p-10 cozy-slab-cream text-center text-[#5E3E4D] space-y-3 my-auto">
            <div className="font-display font-bold text-base desktop:text-lg text-[#2A1824]">
              No topics match "{practiceSearchQuery}"
            </div>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setTopicWorldFilter('ALL');
                setPracticeSearchQuery('');
              }}
              className="px-4 py-2 rounded-2xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] font-display font-bold text-xs shadow-[0_3px_0_#9A571A] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Show All Topics</span>
            </button>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-row overflow-x-auto overflow-y-hidden bistro-scroll-transient snap-x snap-mandatory gap-2.5 pb-1 desktop:grid desktop:grid-cols-2 desktop:gap-4 desktop:overflow-visible desktop:pb-0">
            {filteredTopics.map((topic) => (
              <div
                key={topic.topicNumber}
                className="cozy-contain-card shrink-0 w-[82vw] max-w-[330px] mobile-landscape:w-[300px] h-full snap-start rounded-2xl desktop:rounded-3xl p-3.5 desktop:p-5 cozy-slab-cream text-[#2A1824] flex flex-col justify-between gap-2.5 desktop:gap-3.5 desktop:w-auto desktop:max-w-none desktop:h-auto min-w-0"
              >
                <div className="space-y-1.5 desktop:space-y-2 min-h-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-2 text-[11px] desktop:text-xs font-mono font-bold text-[#694656]">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MessageSquare className="w-3.5 h-3.5 text-[#2E856E] shrink-0" />
                      Topic {topic.topicNumber} · {topic.sectorName}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-lg bg-[#EFE4D1] text-[#9A571A] shrink-0">
                      {topic.shortTag}
                    </span>
                  </div>
                  <h3 className="text-base desktop:text-xl font-display font-bold text-[#2A1824] leading-tight">
                    {topic.title}
                  </h3>
                  <p className="text-xs desktop:text-sm font-semibold text-[#5E3E4D] line-clamp-2 desktop:line-clamp-none">
                    {topic.situation}
                  </p>
                  {topic.sampleDialogues[0] && (
                    <div className="px-2.5 py-1.5 desktop:px-3.5 desktop:py-2 rounded-xl bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.07)] text-[11px] desktop:text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 desktop:gap-1">
                      <span className="font-extrabold text-[#163A2E] truncate">
                        “{topic.sampleDialogues[0].es}”
                      </span>
                      <span className="font-semibold text-[#694656] truncate">
                        {topic.sampleDialogues[0].en}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 desktop:pt-3 border-t-2 border-dashed border-[#DFCEB2] shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] desktop:text-xs font-mono font-bold text-[#694656] shrink-0">
                      {topic.vocabIds.length} Words
                    </span>
                    {topic.domains[0] && (
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          onJumpToAlmanacDomain(topic.domains[0]);
                        }}
                        className="px-2 py-1 rounded-lg bg-[#EFE4D1] hover:bg-[#E5D4B7] text-[#5C3A21] font-display font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <BookOpen className="w-3 h-3" />
                        <span>Words</span>
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onSelectPracticeTarget({ kind: 'TOPIC', topic });
                    }}
                    className="px-3.5 py-1.5 desktop:px-4 desktop:py-2 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#39A086] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-xs desktop:text-sm shadow-[0_3px_0_#17473B] active:translate-y-[2px] transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 fill-current" />
                    <span>Practice Topic</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}

      {mode === 'CODEX' &&
        (filteredSteps.length === 0 ? (
          <div className="rounded-3xl p-6 desktop:p-10 cozy-slab-cream text-center text-[#5E3E4D] space-y-3 my-auto">
            <div className="font-display font-bold text-base desktop:text-lg text-[#2A1824]">
              No recipes match "{practiceSearchQuery}"
            </div>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setTopicWorldFilter('ALL');
                setPracticeSearchQuery('');
              }}
              className="px-4 py-2 rounded-2xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] font-display font-bold text-xs shadow-[0_3px_0_#9A571A] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Show All Recipes</span>
            </button>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-row overflow-x-auto overflow-y-hidden bistro-scroll-transient snap-x snap-mandatory gap-2.5 pb-1 desktop:grid desktop:grid-cols-2 desktop:gap-4 desktop:overflow-visible desktop:pb-0">
            {filteredSteps.map((step) => (
              <div
                key={step.stepNumber}
                className="cozy-contain-card shrink-0 w-[84vw] max-w-[340px] mobile-landscape:w-[320px] h-full snap-start rounded-2xl desktop:rounded-3xl p-3.5 desktop:p-6 cozy-slab-cream text-[#2A1824] flex flex-col justify-between gap-2 desktop:gap-3 desktop:w-auto desktop:max-w-none desktop:h-auto min-w-0"
              >
                <div className="space-y-1.5 desktop:space-y-3 min-h-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-2 text-[11px] desktop:text-xs font-mono font-bold">
                    <span className="uppercase tracking-wider text-[#9A571A]">
                      Recipe #{step.stepNumber}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-lg bg-[#EFE4D1] text-[#523443] shrink-0">
                      {step.shortTag}
                    </span>
                  </div>
                  <h3 className="text-base desktop:text-xl font-display font-bold text-[#2A1824] leading-tight">
                    {step.title}
                  </h3>
                  <p className="text-xs desktop:text-sm font-medium text-[#3D2432] bg-[#F4EBD9] p-2.5 desktop:p-3.5 rounded-xl desktop:rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)] line-clamp-3 desktop:line-clamp-none">
                    {step.grammarRule}
                  </p>
                  <div className="space-y-1.5 desktop:space-y-2 pt-0.5">
                    {step.examples.slice(0, 2).map((ex, i) => (
                      <div
                        key={i}
                        className="px-2.5 py-1.5 desktop:px-3.5 desktop:py-2.5 rounded-xl bg-gradient-to-b from-[#FFFFFF] to-[#F7F0E3] shadow-[0_2px_0_#D6C5A7] flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 text-xs desktop:text-sm"
                      >
                        <span className="font-extrabold text-[#163A2E] truncate">
                          {ex.es}
                        </span>
                        <span className="font-semibold text-[#5E3E4D] truncate">
                          {ex.en}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="pt-2 flex items-center justify-between gap-2 border-t-2 border-dashed border-[#DFCEB2] shrink-0">
                  <span className="text-[11px] desktop:text-xs font-mono font-bold text-[#694656] shrink-0">
                    Grammar-Only
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onSelectPracticeTarget({ kind: 'RECIPE', step });
                    }}
                    className="px-3.5 py-1.5 desktop:px-4 desktop:py-2 rounded-xl bg-gradient-to-b from-[#5A3A4A] to-[#412836] hover:brightness-110 text-[#FDE68A] font-display font-bold text-xs shadow-[0_3px_0_#24131D] active:translate-y-[2px] flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Practice Grammar</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}
    </div>
  );
};
