import React, { Suspense, lazy, useMemo, useState } from 'react';
import { useActiveCourse } from '../courses/activeCourse';
import { getCourseCurriculumSteps, getCourseWorlds } from '../courses/courseRegistry';
import { getWorldForLevel } from '../data/curriculum/worldScale';
import { CURRICULUM_TOPICS } from '../data/topics';
import { getTotalStars, isWorldUnlocked } from '../utils/progressStorage';
import {
  AlmanacDrillInputMode,
  BistroUpgradeId,
  PlayerProgressState,
  PracticeFilterMode,
  StarDifficulty,
  StepDefinition,
  StudyHubTab,
  TopicDefinition,
  VocabDomain,
} from '../types/game';
const AlmanacView = lazy(() =>
  import('./AlmanacView').then((m) => ({ default: m.AlmanacView }))
);
import { BistroShopPanel } from './BistroShopModal';
import { QuestsModal } from './QuestsModal';
import {
  PendingPracticeTarget,
  StudyHubPracticeModal,
} from './study/StudyHubPracticeModal';
import { StudyHubTabsAndHeader } from './study/StudyHubTabsAndHeader';
import { StudyHubTopicsAndRecipes } from './study/StudyHubTopicsAndRecipes';
import { Coins, Gem } from 'lucide-react';

interface StudyShopHubViewProps {
  progress: PlayerProgressState;
  onUpdateProgress: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
  currentLevelNumber: number;
  activeTab: StudyHubTab;
  setActiveTab: (tab: StudyHubTab) => void;
  onPurchaseUpgrade: (upgradeId: BistroUpgradeId) => void;
  onSetActiveUpgradeLevel: (upgradeId: BistroUpgradeId, level: number) => void;
  onSelectTopicDrill: (
    topic: TopicDefinition,
    difficulty: StarDifficulty,
    inputMode: PracticeFilterMode
  ) => void;
  onSelectStepDrill: (
    step: StepDefinition,
    difficulty: StarDifficulty,
    inputMode: PracticeFilterMode
  ) => void;
  onStartAlmanacDrill: (
    wordIds: string[],
    inputMode: AlmanacDrillInputMode,
    difficulty: StarDifficulty,
    title: string,
    subtitle: string
  ) => void;
  onBack: () => void;
}

export const StudyShopHubView: React.FC<StudyShopHubViewProps> = ({
  progress,
  onUpdateProgress,
  currentLevelNumber,
  activeTab,
  setActiveTab,
  onPurchaseUpgrade,
  onSetActiveUpgradeLevel,
  onSelectTopicDrill,
  onSelectStepDrill,
  onStartAlmanacDrill,
  onBack,
}) => {
  const initialWorld = getWorldForLevel(currentLevelNumber);
  const [topicWorldFilter, setTopicWorldFilter] = useState<number | 'ALL'>(initialWorld);
  const [topicDomainFilter, setTopicDomainFilter] = useState<VocabDomain | 'ALL'>('ALL');
  const [almanacDomainFilter, setAlmanacDomainFilter] = useState<VocabDomain | 'ALL'>('ALL');
  const [practiceSearchQuery, setPracticeSearchQuery] = useState<string>('');
  const [practiceInputMode, setPracticeInputMode] = useState<PracticeFilterMode>('MIXED');
  const [pendingPracticeTarget, setPendingPracticeTarget] =
    useState<PendingPracticeTarget | null>(null);
  const [isQuestsOpen, setIsQuestsOpen] = useState(false);

  const readyQuestCount =
    progress.quests.cycling.filter((q) => !q.claimed && q.progress >= q.target).length +
    progress.quests.daily.filter((q) => !q.claimed && q.progress >= q.target).length +
    (progress.quests.weekly && !progress.quests.weekly.claimed && progress.quests.weekly.progress >= progress.quests.weekly.target ? 1 : 0);

  const totalStars = getTotalStars(progress.starsByShift);
  const [activeCourse] = useActiveCourse();
  const unlockedWorlds = useMemo(
    () =>
      getCourseWorlds(activeCourse)
        .filter((w) => isWorldUnlocked(w.worldNumber, progress.starsByShift))
        .map((w) => w.worldNumber),
    [activeCourse, progress.starsByShift]
  );

  const filteredTopics = useMemo(() => {
    const q = practiceSearchQuery.trim().toLowerCase();
    return CURRICULUM_TOPICS.filter((t) => {
      if (topicWorldFilter !== 'ALL' && t.sector !== topicWorldFilter) return false;
      if (topicDomainFilter !== 'ALL' && !t.domains.includes(topicDomainFilter)) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.shortTag.toLowerCase().includes(q) ||
        t.situation.toLowerCase().includes(q) ||
        String(t.topicNumber) === q
      );
    });
  }, [topicWorldFilter, topicDomainFilter, practiceSearchQuery]);

  const filteredSteps = useMemo(() => {
    const q = practiceSearchQuery.trim().toLowerCase();
    return getCourseCurriculumSteps(activeCourse).filter((s) => {
      if (topicWorldFilter !== 'ALL' && s.sector !== topicWorldFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.shortTag.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.grammarRule.toLowerCase().includes(q) ||
        String(s.stepNumber) === q
      );
    });
  }, [activeCourse, topicWorldFilter, practiceSearchQuery]);

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col px-2.5 py-2 desktop:block desktop:overflow-y-auto desktop:px-8 desktop:py-5 bg-[#2A1824] text-[#FFFDF7]">
      {pendingPracticeTarget && (
        <StudyHubPracticeModal
          target={pendingPracticeTarget}
          practiceInputMode={practiceInputMode}
          setPracticeInputMode={setPracticeInputMode}
          onSelectTopicDrill={onSelectTopicDrill}
          onSelectStepDrill={onSelectStepDrill}
          onClose={() => setPendingPracticeTarget(null)}
        />
      )}

      <div className="max-w-[1220px] mx-auto w-full flex-1 min-h-0 flex flex-col gap-2.5 desktop:block desktop:space-y-5">
        <StudyHubTabsAndHeader
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          tips={progress.tips}
          totalStars={totalStars}
          discoveredCount={progress.discoveredWordIds.length}
          onBack={onBack}
        />

        {activeTab === 'SHOP' && (
          <div className="flex-1 min-h-0 overflow-y-auto bistro-scroll-transient pb-2">
            <div className="cozy-slab-plum rounded-2xl desktop:rounded-[30px] p-2 desktop:p-3">
              <div className="cozy-slab-cream rounded-xl desktop:rounded-[24px] p-3 desktop:p-6 text-[#2A1824] space-y-3 desktop:space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-[#DFCEB2] pb-2.5">
                  <div>
                    <div className="text-[10px] desktop:text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                      Equipment &amp; Challenge Tiers
                    </div>
                    <h2 className="text-base desktop:text-xl font-display font-bold text-[#2A1824]">
                      Permanent Upgrades · Toggle Active Level Freely
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsQuestsOpen(true)}
                      className="relative px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-[0_3px_0_#075985] font-mono font-extrabold text-xs desktop:text-sm flex items-center gap-1.5 cursor-pointer"
                    >
                      <Gem className="w-4 h-4" />
                      <span>Quests · {progress.diamonds}</span>
                      {readyQuestCount > 0 && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#34D399] ring-1 ring-white" />
                      )}
                    </button>
                    <div className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] shadow-[0_3px_0_#C9832B] font-mono font-extrabold text-xs desktop:text-sm text-[#78350F] flex items-center gap-1.5 tabular-nums">
                      <Coins className="w-4 h-4 text-[#B45309]" />
                      <span>{progress.tips.toLocaleString()} Tips</span>
                    </div>
                  </div>
                </div>

                <BistroShopPanel
                  progress={progress}
                  onPurchaseUpgrade={onPurchaseUpgrade}
                  onSetActiveUpgradeLevel={onSetActiveUpgradeLevel}
                  onUpdateProgress={onUpdateProgress}
                  embedded={true}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ALMANAC' && (
          <div className="flex-1 min-h-0 flex flex-col desktop:block">
            <Suspense fallback={<div className="p-8 text-center text-sm text-[#7A5542]">Loading Almanac...</div>}>
              <AlmanacView
                discoveredWordIds={progress.discoveredWordIds}
                unlockedWorlds={unlockedWorlds}
                preferredDifficulty={progress.preferredDifficulty}
                wrongQuestions={progress.wrongQuestions}
                initialDomainFilter={almanacDomainFilter}
                onJumpToTopicForDomain={(domain) => {
                  setTopicDomainFilter(domain);
                  setTopicWorldFilter('ALL');
                  setActiveTab('STEPS');
                }}
                onStartAlmanacDrill={onStartAlmanacDrill}
              />
            </Suspense>
          </div>
        )}

        {(activeTab === 'STEPS' || activeTab === 'CODEX') && (
          <StudyHubTopicsAndRecipes
            mode={activeTab}
            topicWorldFilter={topicWorldFilter}
            setTopicWorldFilter={setTopicWorldFilter}
            topicDomainFilter={topicDomainFilter}
            setTopicDomainFilter={setTopicDomainFilter}
            practiceSearchQuery={practiceSearchQuery}
            setPracticeSearchQuery={setPracticeSearchQuery}
            filteredTopics={filteredTopics}
            filteredSteps={filteredSteps}
            onJumpToAlmanacDomain={(domain) => {
              setAlmanacDomainFilter(domain);
              setActiveTab('ALMANAC');
            }}
            onSelectPracticeTarget={setPendingPracticeTarget}
          />
        )}
      </div>

      <QuestsModal
        isOpen={isQuestsOpen}
        progress={progress}
        onUpdateProgress={onUpdateProgress}
        onClose={() => setIsQuestsOpen(false)}
      />
    </div>
  );
};
