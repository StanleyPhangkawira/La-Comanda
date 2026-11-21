import React, { useMemo, useState } from 'react';
import { CURRICULUM_STEPS, WORLDS } from '../data/curriculum';
import { CURRICULUM_TOPICS } from '../data/topics';
import { ALMANAC_CATALOG, DOMAIN_LABELS } from '../data/vocabCatalog';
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
import { AlmanacView } from './AlmanacView';
import { BistroShopPanel } from './BistroShopModal';
import { soundFX } from '../utils/sound';
import {
  ArrowLeft,
  BookOpen,
  Coins,
  MessageSquare,
  Play,
  RotateCcw,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  X,
} from 'lucide-react';

interface StudyShopHubViewProps {
  progress: PlayerProgressState;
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
  const initialWorld = Math.min(WORLDS.length, Math.max(1, Math.ceil(currentLevelNumber / 10)));
  const [topicWorldFilter, setTopicWorldFilter] = useState<number | 'ALL'>(initialWorld);
  const [topicDomainFilter, setTopicDomainFilter] = useState<VocabDomain | 'ALL'>('ALL');
  const [almanacDomainFilter, setAlmanacDomainFilter] = useState<VocabDomain | 'ALL'>('ALL');
  const [practiceSearchQuery, setPracticeSearchQuery] = useState<string>('');
  const [practiceInputMode, setPracticeInputMode] = useState<PracticeFilterMode>('MIXED');
  const [pendingPracticeTarget, setPendingPracticeTarget] = useState<
    | { kind: 'TOPIC'; topic: TopicDefinition }
    | { kind: 'RECIPE'; step: StepDefinition }
    | null
  >(null);

  const totalStars = getTotalStars(progress.starsByShift);
  const unlockedWorlds = useMemo(
    () =>
      WORLDS.filter((w) => isWorldUnlocked(w.worldNumber, progress.starsByShift)).map(
        (w) => w.worldNumber
      ),
    [progress.starsByShift]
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
    return CURRICULUM_STEPS.filter((s) => {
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
  }, [topicWorldFilter, practiceSearchQuery]);

  const hubTabs: Array<{ id: StudyHubTab; shortLabel: string; fullLabel: string }> = [
    { id: 'SHOP', shortLabel: 'Shop', fullLabel: 'Bistro Shop' },
    { id: 'ALMANAC', shortLabel: 'Almanac', fullLabel: 'Almanac' },
    { id: 'STEPS', shortLabel: 'Topics', fullLabel: `${CURRICULUM_TOPICS.length} Topics` },
    { id: 'CODEX', shortLabel: 'Recipes', fullLabel: 'Recipes' },
  ];

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col px-2.5 py-2 desktop:block desktop:overflow-y-auto desktop:px-8 desktop:py-5 bg-[#2A1824] text-[#FFFDF7]">
      {/* Exclusive Practice Setup Modal */}
      {pendingPracticeTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2.5 desktop:p-4">
          <div className="max-w-lg mobile:max-w-[360px] mobile-landscape:max-w-[540px] w-full cozy-slab-plum rounded-[24px] desktop:rounded-[32px] p-2 desktop:p-3 animate-customer-pop">
            <div className="cozy-slab-cream rounded-[18px] desktop:rounded-[24px] p-3.5 desktop:p-6 text-[#2A1824] space-y-2.5 desktop:space-y-4">
              <div className="flex items-start justify-between gap-3 border-b-2 border-dashed border-[#DFCEB2] pb-3">
                <div className="min-w-0">
                  <span className="text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                    {pendingPracticeTarget.kind === 'TOPIC'
                      ? 'Topic Practice · Exclusive'
                      : 'Grammar Recipe · Exclusive'}
                  </span>
                  <h2 className="text-xl desktop:text-2xl font-display font-bold text-[#2A1824] leading-tight">
                    {pendingPracticeTarget.kind === 'TOPIC'
                      ? `Topic ${pendingPracticeTarget.topic.topicNumber}: ${pendingPracticeTarget.topic.title}`
                      : `Recipe #${pendingPracticeTarget.step.stepNumber}: ${pendingPracticeTarget.step.title}`}
                  </h2>
                  <p className="text-xs font-semibold text-[#694656] mt-1">
                    {pendingPracticeTarget.kind === 'TOPIC'
                      ? pendingPracticeTarget.topic.situation
                      : pendingPracticeTarget.step.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiBack();
                    setPendingPracticeTarget(null);
                  }}
                  className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_4px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] flex items-center justify-center cursor-pointer shrink-0 transition-all"
                  aria-label="Close difficulty picker"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F4EBD9] px-3 py-2 rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)]">
                <span className="text-xs font-display font-bold uppercase tracking-wider text-[#694656]">
                  Question Style
                </span>
                <div className="flex flex-wrap items-center gap-1 bg-[#E8DBC5] p-1 rounded-xl">
                  {(
                    [
                      { id: 'MIXED', label: 'Mixed' },
                      { id: 'CHOICE_ONLY', label: 'Choices' },
                      { id: 'WRITING_CLOZE', label: 'Typing' },
                      { id: 'WORD_BANK', label: 'Word Bank' },
                      { id: 'FILL_BLANKS', label: 'Fill Blanks' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setPracticeInputMode(opt.id);
                      }}
                      className={`px-2.5 py-1 rounded-lg font-display font-bold text-xs whitespace-nowrap transition-all cursor-pointer ${
                        practiceInputMode === opt.id
                          ? 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_2px_0_#24131D]'
                          : 'text-[#3D2432] hover:bg-[#DFCEB2]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 desktop:space-y-3 mobile-landscape:grid mobile-landscape:grid-cols-3 mobile-landscape:gap-2 mobile-landscape:space-y-0">
                {([1, 2, 3] as StarDifficulty[]).map((diff) => {
                  const tableCount = diff === 1 ? 8 : diff === 2 ? 10 : 12;
                  const label =
                    diff === 1 ? '1★ Relaxed' : diff === 2 ? '2★ Busy' : '3★ Peak Rush';
                  const desc =
                    diff === 1
                      ? 'Comfortable pace · Ideal for focus'
                      : diff === 2
                      ? 'Brisk café rhythm'
                      : 'Fast service challenge';

                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => {
                        soundFX.playUiNode();
                        if (pendingPracticeTarget.kind === 'TOPIC') {
                          onSelectTopicDrill(
                            pendingPracticeTarget.topic,
                            diff,
                            practiceInputMode
                          );
                        } else {
                          onSelectStepDrill(
                            pendingPracticeTarget.step,
                            diff,
                            practiceInputMode
                          );
                        }
                        setPendingPracticeTarget(null);
                      }}
                      className={`w-full p-2.5 desktop:p-4 rounded-xl desktop:rounded-2xl text-left transition-all flex items-center justify-between gap-2 cursor-pointer active:translate-y-[3px] ${
                        diff === 1
                          ? 'bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] hover:brightness-[1.02] text-[#143D33] shadow-[0_4px_0_#469A90]'
                          : diff === 2
                          ? 'bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-[1.02] text-[#4A2B0A] shadow-[0_4px_0_#C9832B]'
                          : 'bg-gradient-to-b from-[#FDE8EC] to-[#F6C8D1] hover:brightness-[1.02] text-[#4F1926] shadow-[0_4px_0_#B26070]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-0.5 text-[#D97706] shrink-0">
                            {Array.from({ length: diff }).map((_, idx) => (
                              <Star key={idx} className="w-3.5 h-3.5 fill-[#F7BA55] text-[#B45309]" />
                            ))}
                          </span>
                          <span className="font-display font-bold text-sm desktop:text-base truncate">
                            {label}
                          </span>
                        </div>
                        <div className="text-[11px] desktop:text-xs font-semibold opacity-85 mt-0.5 mobile-landscape:hidden">
                          {tableCount} Tables · {desc}
                        </div>
                      </div>
                      <Play className="w-4 h-4 fill-current shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-[1220px] mx-auto w-full flex-1 min-h-0 flex flex-col gap-2.5 desktop:block desktop:space-y-5">
        {/* Mobile Header & 4-Tab Bar */}
        <header className="flex desktop:hidden items-center justify-between gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiBack();
              onBack();
            }}
            className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] text-[#2A1824] font-display font-bold text-xs shadow-[0_3px_0_#24131D] active:translate-y-[2px] flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Menu</span>
          </button>

          <nav className="flex items-center gap-0.5 bg-[#22121B] p-1 rounded-xl shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] overflow-x-auto bistro-scroll-none min-w-0">
            {hubTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setActiveTab(tab.id);
                }}
                className={`px-2 py-1 text-[11px] font-display font-bold rounded-lg whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                    : 'text-[#E8D8C0]'
                }`}
              >
                {tab.shortLabel}
              </button>
            ))}
          </nav>

          <div className="px-2 py-1.5 rounded-xl bg-[#341E2B] text-[#FDE68A] font-mono font-bold text-[11px] shadow-[0_3px_0_#1A0D14] flex items-center gap-1 shrink-0 tabular-nums">
            <Coins className="w-3 h-3 text-[#F7BA55]" />
            <span>{progress.tips.toLocaleString()}</span>
          </div>
        </header>

        {/* Desktop Hub Header & 4 Tabs */}
        <header className="hidden desktop:flex cozy-slab-plum rounded-3xl px-6 py-4 flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiBack();
                onBack();
              }}
              className="px-4 py-2.5 rounded-2xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] hover:from-[#FDE68A] hover:to-[#F7BA55] text-[#2A1824] font-display font-bold text-sm shadow-[0_4px_0_#24131D,inset_0_2px_0_rgba(255,255,255,0.9)] active:shadow-[0_1px_0_#24131D] active:translate-y-[3px] transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              <span>Main Menu</span>
            </button>
            <div className="min-w-0">
              <h1 className="text-2xl font-display font-bold text-[#FDE68A] leading-tight">
                {activeTab === 'SHOP'
                  ? 'Bistro Upgrade Shop'
                  : activeTab === 'ALMANAC'
                  ? 'Word Almanac'
                  : activeTab === 'STEPS'
                  ? `${CURRICULUM_TOPICS.length} Conversation Topics`
                  : 'Chef’s Recipe Book · Grammar'}
              </h1>
              <div className="text-xs font-mono font-semibold text-[#E8D8C0] mt-0.5 tabular-nums">
                Tips: {progress.tips.toLocaleString()} · Stars: {totalStars}★ · Almanac:{' '}
                {progress.discoveredWordIds.length} / {ALMANAC_CATALOG.length} Words
              </div>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5 bg-[#2A1824] p-1.5 rounded-2xl shadow-[inset_0_2px_5px_rgba(0,0,0,0.4)]">
            {hubTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setActiveTab(tab.id);
                }}
                className={`px-3.5 py-2 text-xs sm:text-sm font-display font-bold rounded-xl whitespace-nowrap shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_3px_0_#9A571A,inset_0_1.5px_0_rgba(255,255,255,0.65)]'
                    : 'text-[#E8D8C0] hover:text-white'
                }`}
              >
                {tab.id === 'SHOP' && <ShoppingBag className="w-3.5 h-3.5" />}
                <span>{tab.fullLabel}</span>
              </button>
            ))}
          </nav>
        </header>

        {/* TAB 1: SHOP */}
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
                  <div className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] shadow-[0_3px_0_#C9832B] font-mono font-extrabold text-xs desktop:text-sm text-[#78350F] flex items-center gap-1.5 tabular-nums">
                    <Coins className="w-4 h-4 text-[#B45309]" />
                    <span>{progress.tips.toLocaleString()} Tips</span>
                  </div>
                </div>

                <BistroShopPanel
                  progress={progress}
                  onPurchaseUpgrade={onPurchaseUpgrade}
                  onSetActiveUpgradeLevel={onSetActiveUpgradeLevel}
                  embedded={true}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ALMANAC */}
        {activeTab === 'ALMANAC' && (
          <div className="flex-1 min-h-0 flex flex-col desktop:block">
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
          </div>
        )}

        {/* TAB 3 & 4: 55 TOPICS & RECIPES */}
        {(activeTab === 'STEPS' || activeTab === 'CODEX') && (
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
                {WORLDS.map((w) => (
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
                  placeholder={
                    activeTab === 'STEPS' ? 'Filter topics...' : 'Filter grammar rules...'
                  }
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

            {activeTab === 'STEPS' && topicDomainFilter !== 'ALL' && (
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

            {activeTab === 'STEPS' &&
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
                      className="shrink-0 w-[82vw] max-w-[330px] mobile-landscape:w-[300px] h-full snap-start rounded-2xl desktop:rounded-3xl p-3.5 desktop:p-5 cozy-slab-cream text-[#2A1824] flex flex-col justify-between gap-2.5 desktop:gap-3.5 desktop:w-auto desktop:max-w-none desktop:h-auto min-w-0"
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
                                setAlmanacDomainFilter(topic.domains[0]);
                                setActiveTab('ALMANAC');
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
                            setPendingPracticeTarget({ kind: 'TOPIC', topic });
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

            {activeTab === 'CODEX' &&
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
                      className="shrink-0 w-[84vw] max-w-[340px] mobile-landscape:w-[320px] h-full snap-start rounded-2xl desktop:rounded-3xl p-3.5 desktop:p-6 cozy-slab-cream text-[#2A1824] flex flex-col justify-between gap-2 desktop:gap-3 desktop:w-auto desktop:max-w-none desktop:h-auto min-w-0"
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
                            setPendingPracticeTarget({ kind: 'RECIPE', step });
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
        )}
      </div>
    </div>
  );
};
