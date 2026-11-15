import React, { useState, useEffect, useMemo } from 'react';
import {
  CAMPAIGN_LEVELS,
  CURRICULUM_STEPS,
  WORLDS,
  getDifficultyProfile,
} from '../data/curriculum';
import { CURRICULUM_TOPICS } from '../data/topics';
import { ALMANAC_CATALOG } from '../data/vocabCatalog';
import { getTableLayoutForLevel } from '../engine/tableProgression';
import { getTotalStars, getWorldStars, isWorldUnlocked } from '../utils/progressStorage';
import {
  AlmanacDrillInputMode,
  LevelConfig,
  PracticeFilterMode,
  StarDifficulty,
  StepDefinition,
  TopicDefinition,
} from '../types/game';
import { AlmanacView } from './AlmanacView';
import { VoxelCustomerSVG } from './VoxelCustomerSVG';
import { soundFX } from '../utils/sound';
import {
  Play,
  Flame,
  ShieldAlert,
  BookOpen,
  ArrowLeft,
  Star,
  Lock,
  Sparkles,
  FileText,
  X,
  ChevronLeft,
  ChevronRight,
  UtensilsCrossed,
  Crown,
  Trophy,
  ShoppingBag,
  MessageSquare,
  Search,
  RotateCcw,
} from 'lucide-react';

interface CampaignSelectorProps {
  starsByShift: Record<number, StarDifficulty>;
  discoveredWordIds: string[];
  tips: number;
  bestScoresByShift: Record<number, number>;
  expertShifts: number[];
  currentLevelNumber: number;
  preferredDifficulty: StarDifficulty;
  onSelectLevel: (level: LevelConfig, difficulty: StarDifficulty) => void;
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
  onOpenShop: () => void;
  activeTab: 'CAMPAIGN' | 'STEPS' | 'ALMANAC' | 'CODEX';
  setActiveTab: (tab: 'CAMPAIGN' | 'STEPS' | 'ALMANAC' | 'CODEX') => void;
  onBack: () => void;
}

interface NodeCoord {
  x: number; // in 0..1000 SVG space
  y: number; // in 0..420 SVG space
}

// Serpentine 10-node tabletop board layout (1..5 top L->R, 6..10 bottom R->L)
const MAP_NODE_COORDS: NodeCoord[] = [
  { x: 105, y: 122 }, // 1
  { x: 300, y: 84 },  // 2
  { x: 500, y: 128 }, // 3
  { x: 700, y: 84 },  // 4
  { x: 888, y: 122 }, // 5
  { x: 888, y: 300 }, // 6
  { x: 700, y: 338 }, // 7
  { x: 500, y: 294 }, // 8
  { x: 300, y: 338 }, // 9
  { x: 105, y: 300 }, // 10 (Boss)
];

function buildSegmentPath(a: NodeCoord, b: NodeCoord, index: number): string {
  // Hairpin turn from node 5 (index 4) to node 6 (index 5) on right edge
  if (index === 4) {
    return `M ${a.x} ${a.y} C ${a.x + 88} ${a.y + 16}, ${b.x + 88} ${b.y - 16}, ${b.x} ${b.y}`;
  }
  const midX = (a.x + b.x) / 2;
  return `M ${a.x} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x} ${b.y}`;
}

export const CampaignView: React.FC<CampaignSelectorProps> = ({
  starsByShift,
  discoveredWordIds,
  tips,
  bestScoresByShift,
  expertShifts,
  currentLevelNumber,
  preferredDifficulty,
  onSelectLevel,
  onSelectTopicDrill,
  onSelectStepDrill,
  onStartAlmanacDrill,
  onOpenShop,
  activeTab,
  setActiveTab,
  onBack,
}) => {
  const initialWorld = Math.min(WORLDS.length, Math.max(1, Math.ceil(currentLevelNumber / 10)));
  const [selectedSector, setSelectedSector] = useState<number>(initialWorld);
  const [topicWorldFilter, setTopicWorldFilter] = useState<number | 'ALL'>(initialWorld);
  const [practiceSearchQuery, setPracticeSearchQuery] = useState<string>('');
  const [practiceInputMode, setPracticeInputMode] = useState<PracticeFilterMode>('MIXED');
  const [selectedNodeShift, setSelectedNodeShift] = useState<number>(currentLevelNumber);
  const [chosenDifficulty, setChosenDifficulty] = useState<StarDifficulty>(preferredDifficulty);

  // Pending setup modal state for 40 Topics / Recipe Book exclusive practice
  const [pendingPracticeTarget, setPendingPracticeTarget] = useState<
    | { kind: 'TOPIC'; topic: TopicDefinition }
    | { kind: 'RECIPE'; step: StepDefinition }
    | null
  >(null);

  const totalStars = getTotalStars(starsByShift);
  const maxStars = CAMPAIGN_LEVELS.length * 3;
  const unlockedWorlds = WORLDS.filter((w) => isWorldUnlocked(w.worldNumber, starsByShift)).map(
    (w) => w.worldNumber
  );

  const worldLevels = useMemo(
    () => CAMPAIGN_LEVELS.filter((l) => l.sector === selectedSector),
    [selectedSector]
  );

  // Sync selected node when switching worlds on the map
  useEffect(() => {
    const inWorld = worldLevels.find((l) => l.levelNumber === selectedNodeShift);
    if (!inWorld && worldLevels.length > 0) {
      // Pick first uncleared shift in this world, or currentLevelNumber if inside, else first shift
      const firstUncleared = worldLevels.find((l) => !(starsByShift[l.levelNumber] > 0));
      const fallback =
        worldLevels.find((l) => l.levelNumber === currentLevelNumber) ||
        firstUncleared ||
        worldLevels[0];
      setSelectedNodeShift(fallback.levelNumber);
    }
  }, [selectedSector, worldLevels, selectedNodeShift, currentLevelNumber, starsByShift]);

  const activeWorldMeta = WORLDS.find((w) => w.worldNumber === selectedSector) || WORLDS[0];
  const activeWorldUnlocked = isWorldUnlocked(activeWorldMeta.worldNumber, starsByShift);
  const activeWorldStars = getWorldStars(activeWorldMeta.worldNumber, starsByShift);

  const inspectedLevel =
    worldLevels.find((l) => l.levelNumber === selectedNodeShift) || worldLevels[0];
  const inspectedLayout = getTableLayoutForLevel(inspectedLevel, null);
  const inspectedBigTables = inspectedLayout.filter((c) => c === 4).length;
  const inspectedSmallTables = inspectedLayout.filter((c) => c === 2).length;
  const inspectedProfile = getDifficultyProfile(inspectedLevel, chosenDifficulty);

  const filteredTopics = useMemo(() => {
    const q = practiceSearchQuery.trim().toLowerCase();
    return CURRICULUM_TOPICS.filter((t) => {
      if (topicWorldFilter !== 'ALL' && t.sector !== topicWorldFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.shortTag.toLowerCase().includes(q) ||
        t.situation.toLowerCase().includes(q) ||
        String(t.topicNumber) === q
      );
    });
  }, [topicWorldFilter, practiceSearchQuery]);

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

  const renderShiftTypeLabel = (type: LevelConfig['type']) => {
    switch (type) {
      case 'Vocab':
        return (
          <span className="inline-flex items-center gap-1.5 text-[#B45309] font-display font-bold text-xs whitespace-nowrap">
            <Sparkles className="w-3.5 h-3.5" /> Word Shift
          </span>
        );
      case 'Message':
        return (
          <span className="inline-flex items-center gap-1.5 text-[#2E856E] font-display font-bold text-xs whitespace-nowrap">
            <FileText className="w-3.5 h-3.5" /> Mini-Note
          </span>
        );
      case 'Rush':
        return (
          <span className="inline-flex items-center gap-1.5 text-amber-700 font-display font-bold text-xs whitespace-nowrap">
            <Flame className="w-3.5 h-3.5" /> Rush Wave
          </span>
        );
      case 'Boss':
        return (
          <span className="inline-flex items-center gap-1.5 text-rose-700 font-display font-bold text-xs whitespace-nowrap">
            <ShieldAlert className="w-3.5 h-3.5" /> Boss Shift
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-[#5E3E4D] font-display font-bold text-xs whitespace-nowrap">
            <UtensilsCrossed className="w-3.5 h-3.5" /> Grammar Shift
          </span>
        );
    }
  };

  const renderNodeIcon = (type: LevelConfig['type'], isLocked: boolean) => {
    if (isLocked) return <Lock className="w-4 h-4 opacity-70" />;
    switch (type) {
      case 'Vocab':
        return <Sparkles className="w-4 h-4" />;
      case 'Message':
        return <FileText className="w-4 h-4" />;
      case 'Rush':
        return <Flame className="w-4 h-4" />;
      case 'Boss':
        return <Crown className="w-5 h-5" />;
      default:
        return <UtensilsCrossed className="w-4 h-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#2A1824] text-[#FFFDF7] px-4 sm:px-8 py-5">
      {/* PRACTICE SETUP MODAL FOR 40 TOPICS / GRAMMAR RECIPES */}
      {pendingPracticeTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-lg w-full cozy-slab-plum rounded-[32px] p-3 animate-customer-pop">
            <div className="cozy-slab-cream rounded-[24px] p-6 text-[#2A1824] space-y-4">
              <div className="flex items-start justify-between gap-3 border-b-2 border-dashed border-[#DFCEB2] pb-3">
                <div>
                  <span className="text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                    {pendingPracticeTarget.kind === 'TOPIC'
                      ? 'Topic Practice · Exclusive'
                      : 'Grammar Recipe · Exclusive'}
                  </span>
                  <h2 className="text-2xl font-display font-bold text-[#2A1824] leading-tight">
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
                  className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_4px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] active:shadow-[0_2px_0_#BEA986] flex items-center justify-center cursor-pointer shrink-0 transition-all"
                  aria-label="Close difficulty picker"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Question Style Selector */}
              <div className="flex items-center justify-between gap-3 bg-[#F4EBD9] px-3.5 py-2.5 rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)]">
                <span className="text-xs font-display font-bold uppercase tracking-wider text-[#694656]">
                  Question Style
                </span>
                <div className="flex items-center gap-1 bg-[#E8DBC5] p-1 rounded-xl">
                  {(
                    [
                      { id: 'MIXED', label: 'Mixed' },
                      { id: 'CHOICE_ONLY', label: 'Choices' },
                      { id: 'WRITING_CLOZE', label: 'Typing' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setPracticeInputMode(opt.id);
                      }}
                      className={`px-3 py-1 rounded-lg font-display font-bold text-xs transition-all cursor-pointer ${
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

              <div className="space-y-3">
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
                      className={`w-full p-4 rounded-2xl text-left transition-all flex items-center justify-between gap-3 cursor-pointer active:translate-y-[3px] ${
                        diff === 1
                          ? 'bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] hover:brightness-[1.02] text-[#143D33] shadow-[0_5px_0_#469A90,inset_0_2px_0_rgba(255,255,255,0.85)] active:shadow-[0_2px_0_#469A90]'
                          : diff === 2
                          ? 'bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-[1.02] text-[#4A2B0A] shadow-[0_5px_0_#C9832B,inset_0_2px_0_rgba(255,255,255,0.85)] active:shadow-[0_2px_0_#C9832B]'
                          : 'bg-gradient-to-b from-[#FDE8EC] to-[#F6C8D1] hover:brightness-[1.02] text-[#4F1926] shadow-[0_5px_0_#B26070,inset_0_2px_0_rgba(255,255,255,0.85)] active:shadow-[0_2px_0_#B26070]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-0.5 text-[#D97706]">
                            {Array.from({ length: diff }).map((_, idx) => (
                              <Star key={idx} className="w-4 h-4 fill-[#F7BA55] text-[#B45309]" />
                            ))}
                          </span>
                          <span className="font-display font-bold text-lg">{label}</span>
                        </div>
                        <div className="text-xs font-semibold opacity-85 mt-0.5">
                          {tableCount} Tables · {desc}
                        </div>
                      </div>
                      <Play className="w-5 h-5 fill-current shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-[1220px] mx-auto space-y-5">
        {/* Top Game Navigation Header */}
        <header className="cozy-slab-plum rounded-3xl px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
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
            <div>
              <h1 className="text-xl sm:text-2xl font-display font-bold text-[#FDE68A] leading-tight">
                {activeTab === 'CAMPAIGN'
                  ? 'Bistro Service Map'
                  : activeTab === 'STEPS'
                  ? `${CURRICULUM_TOPICS.length} Conversation Topics`
                  : activeTab === 'ALMANAC'
                  ? 'Word Almanac'
                  : 'Chef’s Recipe Book · Grammar'}
              </h1>
              <div className="text-xs font-mono font-semibold text-[#E8D8C0] mt-0.5 tabular-nums">
                Stars: {totalStars} / {maxStars} ★ · Tips: {tips.toLocaleString()} · Almanac: {discoveredWordIds.length} /{' '}
                {ALMANAC_CATALOG.length} Words
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onOpenShop();
              }}
              className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-105 text-[#4A2B0A] font-display font-bold text-xs sm:text-sm shadow-[0_4px_0_#9A571A,inset_0_1.5px_0_rgba(255,255,255,0.85)] active:shadow-[0_1px_0_#9A571A] active:translate-y-[3px] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#B45309]" />
              <span>Shop ({tips.toLocaleString()})</span>
            </button>

            {/* Segmented Tab Switcher */}
            <nav className="flex flex-wrap items-center gap-1.5 bg-[#2A1824] p-1.5 rounded-2xl shadow-[inset_0_2px_5px_rgba(0,0,0,0.4)]">
              {(
                [
                  { id: 'CAMPAIGN', label: 'Service Map' },
                  { id: 'ALMANAC', label: 'Almanac' },
                  { id: 'STEPS', label: `${CURRICULUM_TOPICS.length} Topics` },
                  { id: 'CODEX', label: 'Recipe Book' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setActiveTab(tab.id);
                  }}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-display font-bold rounded-xl whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_3px_0_#9A571A,inset_0_1.5px_0_rgba(255,255,255,0.65)]'
                      : 'text-[#E8D8C0] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </header>

        {/* ALMANAC TAB */}
        {activeTab === 'ALMANAC' ? (
          <AlmanacView
            discoveredWordIds={discoveredWordIds}
            unlockedWorlds={unlockedWorlds}
            preferredDifficulty={preferredDifficulty}
            onStartAlmanacDrill={onStartAlmanacDrill}
          />
        ) : activeTab === 'CAMPAIGN' ? (
          /* ============================================================================
             MAP-LIKE SERVICE PATH BOARD (8 WORLDS × 10 WINDING NODES)
             ============================================================================ */
          <div className="space-y-5">
            {/* World Chapter Strip */}
            <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
              {WORLDS.map((w) => {
                const worldStars = getWorldStars(w.worldNumber, starsByShift);
                const unlocked = isWorldUnlocked(w.worldNumber, starsByShift);
                const isActive = selectedSector === w.worldNumber;
                return (
                  <button
                    key={w.worldNumber}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setSelectedSector(w.worldNumber);
                    }}
                    className={`px-3.5 py-2.5 rounded-2xl font-display font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all flex items-center gap-2 cursor-pointer active:translate-y-[3px] ${
                      isActive
                        ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F7EEDB] text-[#2A1824] shadow-[0_5px_0_#C9832B,inset_0_2px_0_rgba(255,255,255,0.95)] active:shadow-[0_2px_0_#C9832B]'
                        : unlocked
                        ? 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#FDE68A] hover:brightness-110 shadow-[0_5px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.14)] active:shadow-[0_2px_0_#24131D]'
                        : 'bg-gradient-to-b from-[#3E2533] to-[#2F1A26] text-[#C8B28E]/80 shadow-[0_4px_0_#1A0D14]'
                    }`}
                  >
                    {!unlocked && <Lock className="w-3.5 h-3.5 shrink-0" />}
                    <span>World {w.worldNumber}</span>
                    <span className="font-mono text-xs opacity-85 tabular-nums">
                      {worldStars}/30★
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Tabletop Service Path Board */}
            <section className="cozy-slab-plum rounded-[34px] p-3.5">
              <div className="cozy-slab-cream rounded-[26px] text-[#2A1824] overflow-hidden">
                {/* World Banner Plaque */}
                <div className="px-5 sm:px-7 py-4 bg-[#F5ECDB] border-b-2 border-[#E5D6BC] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={selectedSector <= 1}
                      onClick={() => {
                        soundFX.playUiClick();
                        setSelectedSector((s) => Math.max(1, s - 1));
                      }}
                      className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EAE0CC] hover:from-[#FDE68A] hover:to-[#F7BA55] disabled:opacity-35 text-[#2A1824] shadow-[0_3px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.9)] active:translate-y-[2px] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed shrink-0 transition-all"
                      aria-label="Previous World"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div>
                      <div className="text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                        {activeWorldMeta.domainFocus}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-display font-bold text-[#2A1824] leading-tight">
                        {activeWorldMeta.title}
                      </h2>
                    </div>
                    <button
                      type="button"
                      disabled={selectedSector >= WORLDS.length}
                      onClick={() => {
                        soundFX.playUiClick();
                        setSelectedSector((s) => Math.min(WORLDS.length, s + 1));
                      }}
                      className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EAE0CC] hover:from-[#FDE68A] hover:to-[#F7BA55] disabled:opacity-35 text-[#2A1824] shadow-[0_3px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.9)] active:translate-y-[2px] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed shrink-0 transition-all"
                      aria-label="Next World"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {activeWorldUnlocked ? (
                    <div className="px-4 py-2 rounded-2xl bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] shadow-[0_3px_0_#78C8BE,inset_0_1.5px_0_rgba(255,255,255,0.85)] text-[#143D33] font-display font-bold text-sm font-mono tabular-nums">
                      {activeWorldStars} / 30 ★ Earned
                    </div>
                  ) : (
                    <div className="px-4 py-2 rounded-2xl bg-gradient-to-b from-[#FCE8EC] to-[#F7CCD5] shadow-[0_3px_0_#CF8A97,inset_0_1.5px_0_rgba(255,255,255,0.8)] text-rose-950 font-display font-bold text-sm flex items-center gap-2">
                      <Lock className="w-4 h-4 text-rose-700 shrink-0" />
                      <span>
                        Locked · Need {activeWorldMeta.requiredTotalStars}★ ({totalStars}/
                        {activeWorldMeta.requiredTotalStars}★)
                      </span>
                    </div>
                  )}
                </div>

                {/* DESKTOP WINDING PATH CANVAS (1000 × 420 coordinate frame) */}
                <div className="hidden md:block relative w-full aspect-[1000/420] bg-[#FBF4E6] overflow-hidden">
                  {/* Subtle Tabletop Checkered Runner Edge */}
                  <div
                    className="absolute inset-x-0 top-0 h-3 opacity-35"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(90deg, #D94E5D 0 24px, transparent 24px 48px)',
                    }}
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-3 opacity-35"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(90deg, #2E856E 0 24px, transparent 24px 48px)',
                    }}
                  />

                  {/* SVG Curved Path & Lineless 2.5D Decorative Bistro Board Props */}
                  <svg
                    viewBox="0 0 1000 420"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                  >
                    {/* Lineless 2.5D Banner Placemat */}
                    <g transform="translate(500, 210)" opacity="0.95">
                      <rect x="-125" y="-23" width="250" height="56" rx="28" fill="#DFCEB2" />
                      <rect x="-125" y="-28" width="250" height="54" rx="27" fill="#F4E8D2" />
                      <text
                        x="0"
                        y="4"
                        textAnchor="middle"
                        fill="#8D4B28"
                        fontSize="13"
                        fontWeight="700"
                        fontFamily="Fredoka, sans-serif"
                      >
                        WORLD {activeWorldMeta.worldNumber} SERVICE ROUTE
                      </text>
                    </g>

                    {/* Decorative Skillet Top-Left Pocket (Lineless 2.5D) */}
                    <g transform="translate(202, 212)" opacity="0.92">
                      <ellipse cx="4" cy="7" rx="22" ry="15" fill="#2A1824" opacity="0.18" />
                      <ellipse cx="0" cy="3" rx="22" ry="15" fill="#3B2331" />
                      <ellipse cx="0" cy="0" rx="17" ry="11" fill="#64748B" />
                      <rect x="16" y="-2.5" width="18" height="5" rx="2.5" fill="#9A5B32" />
                      <circle cx="-5" cy="-1" r="4" fill="#F7BA55" />
                      <circle cx="5" cy="2" r="3" fill="#D94E5D" />
                    </g>

                    {/* Decorative Espresso & Croissant Bottom-Right Pocket (Lineless 2.5D) */}
                    <g transform="translate(795, 210)" opacity="0.92">
                      <ellipse cx="-11" cy="6" rx="15" ry="11" fill="#2A1824" opacity="0.14" />
                      <ellipse cx="-14" cy="3" rx="15" ry="11" fill="#DFCEB2" />
                      <ellipse cx="-14" cy="1" rx="14" ry="10" fill="#FFFDF7" />
                      <circle cx="-14" cy="1" r="7" fill="#6F4E37" />
                      <path d="M 10 -4 Q 22 -12 30 0 Q 20 10 10 -4 Z" fill="#B86B29" />
                      <path d="M 10 -6 Q 22 -14 30 -2 Q 20 8 10 -6 Z" fill="#E9973E" />
                    </g>

                    {/* Outer Path Road Shadow */}
                    {MAP_NODE_COORDS.slice(0, -1).map((coord, idx) => {
                      const next = MAP_NODE_COORDS[idx + 1];
                      const d = buildSegmentPath(coord, next, idx);
                      return (
                        <path
                          key={`road-bg-${idx}`}
                          d={d}
                          fill="none"
                          stroke="#E7D5B8"
                          strokeWidth="22"
                          strokeLinecap="round"
                        />
                      );
                    })}

                    {/* Active vs Upcoming Path Segments */}
                    {MAP_NODE_COORDS.slice(0, -1).map((coord, idx) => {
                      const next = MAP_NODE_COORDS[idx + 1];
                      const d = buildSegmentPath(coord, next, idx);
                      const lvl = worldLevels[idx];
                      const cleared = lvl ? (starsByShift[lvl.levelNumber] || 0) > 0 : false;
                      return (
                        <g key={`road-seg-${idx}`}>
                          <path
                            d={d}
                            fill="none"
                            stroke={cleared && activeWorldUnlocked ? '#2E856E' : '#C8B28E'}
                            strokeWidth="7"
                            strokeDasharray={cleared && activeWorldUnlocked ? 'none' : '11 10'}
                            strokeLinecap="round"
                          />
                          {cleared && activeWorldUnlocked && (
                            <path
                              d={d}
                              fill="none"
                              stroke="#F7BA55"
                              strokeWidth="2.5"
                              strokeDasharray="6 14"
                              strokeLinecap="round"
                            />
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  {/* Interactive Shift Nodes Overlay (Lineless 2.5D Coasters) */}
                  {worldLevels.map((lvl, idx) => {
                    const coord = MAP_NODE_COORDS[idx];
                    if (!coord) return null;
                    const earnedStars = starsByShift[lvl.levelNumber] || 0;
                    const isSelected = inspectedLevel?.levelNumber === lvl.levelNumber;
                    const isCurrentFrontier = lvl.levelNumber === currentLevelNumber;
                    const isBoss = lvl.type === 'Boss';
                    const shortTitle = lvl.title
                      .replace(/^Shift \d+ · /, '')
                      .replace(/^(Boss|Rush|Mini-Note|Word Shift):?\s*/i, '');

                    return (
                      <div
                        key={lvl.levelNumber}
                        style={{
                          left: `${(coord.x / 1000) * 100}%`,
                          top: `${(coord.y / 420) * 100}%`,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10"
                      >
                        {/* Bouncing Voxel Avatar Marker on Frontier Shift */}
                        {isCurrentFrontier && activeWorldUnlocked && (
                          <div className="absolute -top-11 pointer-events-none animate-voxel-bob">
                            <svg viewBox="-20 -30 40 42" className="w-10 h-10 drop-shadow">
                              <VoxelCustomerSVG
                                x={0}
                                y={4}
                                variant={3}
                                served={false}
                                isCurrentTarget={true}
                                seatIndex={0}
                                size="mini"
                              />
                            </svg>
                          </div>
                        )}

                        {/* Lineless 2.5D Node Coaster Button */}
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiNode();
                            setSelectedNodeShift(lvl.levelNumber);
                          }}
                          className={`relative flex flex-col items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F7BA55] active:translate-y-[4px] ${
                            isBoss ? 'w-[74px] h-[74px] rounded-[24px]' : 'w-[62px] h-[62px] rounded-full'
                          } ${
                            !activeWorldUnlocked
                              ? 'bg-gradient-to-b from-[#EDE4D3] to-[#D9CCB5] text-[#7C6A52] shadow-[0_6px_0_#A69478,0_10px_14px_rgba(42,24,36,0.16),inset_0_2px_0_rgba(255,255,255,0.6)] active:shadow-[0_2px_0_#A69478]'
                              : isSelected
                              ? 'bg-gradient-to-b from-[#3EA68C] to-[#246E5A] text-white scale-110 shadow-[0_6px_0_#134035,0_0_0_5px_rgba(247,186,85,0.65),0_12px_18px_rgba(23,71,59,0.35),inset_0_2px_0_rgba(255,255,255,0.4)] active:shadow-[0_2px_0_#134035]'
                              : earnedStars > 0
                              ? 'bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#E59835] text-[#2A1824] hover:scale-105 shadow-[0_6px_0_#9A571A,0_10px_14px_rgba(42,24,36,0.2),inset_0_2px_0_rgba(255,255,255,0.7)] active:shadow-[0_2px_0_#9A571A]'
                              : 'bg-gradient-to-b from-[#FFFFFF] to-[#F3E8D4] text-[#2A1824] hover:scale-105 shadow-[0_6px_0_#B79F79,0_10px_14px_rgba(42,24,36,0.18),inset_0_2px_0_rgba(255,255,255,0.9)] active:shadow-[0_2px_0_#B79F79]'
                          }`}
                          aria-label={`Shift ${lvl.levelNumber}: ${shortTitle}`}
                        >
                          <div className="opacity-90">
                            {renderNodeIcon(lvl.type, !activeWorldUnlocked)}
                          </div>
                          <span className="font-mono font-extrabold text-sm leading-none mt-0.5 tabular-nums">
                            {lvl.levelNumber}
                          </span>
                        </button>

                        {/* 3-Star Cluster + Single-Line Shift Label */}
                        <div className="mt-2 flex items-center gap-0.5 bg-[#FFFDF7] px-2 py-0.5 rounded-full shadow-[0_3px_0_#DFD1B8] ">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                earnedStars >= s
                                  ? 'fill-[#F7BA55] text-[#D97706]'
                                  : 'text-[#D5C3A6]'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="mt-1 text-[11px] font-display font-bold text-[#3D2432] bg-[#FFFDF7]/95 px-2 py-0.5 rounded-md shadow-[0_2px_0_#E7D8BE] max-w-[120px] truncate whitespace-nowrap">
                          {shortTitle}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* MOBILE WINDING S-PATH (< md screens) */}
                <div className="md:hidden p-4 bg-[#FBF4E6] space-y-3">
                  {worldLevels.map((lvl, idx) => {
                    const earnedStars = starsByShift[lvl.levelNumber] || 0;
                    const isSelected = inspectedLevel?.levelNumber === lvl.levelNumber;
                    const alignRight = idx % 2 === 1;
                    const shortTitle = lvl.title.replace(/^Shift \d+ · /, '');

                    return (
                      <div
                        key={lvl.levelNumber}
                        className={`flex ${alignRight ? 'justify-end' : 'justify-start'}`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiNode();
                            setSelectedNodeShift(lvl.levelNumber);
                          }}
                          className={`w-[86%] p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left transition-all cursor-pointer active:translate-y-[3px] ${
                            !activeWorldUnlocked
                              ? 'bg-[#E5DCCB] text-[#695944] shadow-[0_4px_0_#B9A98E]'
                              : isSelected
                              ? 'bg-gradient-to-b from-[#39A086] to-[#246E5A] text-white shadow-[0_5px_0_#134035,inset_0_2px_0_rgba(255,255,255,0.3)]'
                              : earnedStars > 0
                              ? 'bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] text-[#2A1824] shadow-[0_5px_0_#C9832B,inset_0_2px_0_rgba(255,255,255,0.8)]'
                              : 'bg-gradient-to-b from-[#FFFDF7] to-[#F3E8D4] text-[#2A1824] shadow-[0_5px_0_#B79F79,inset_0_2px_0_rgba(255,255,255,0.9)]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-10 h-10 rounded-full bg-[#4B303D] text-[#FDE68A] font-mono font-bold text-sm flex items-center justify-center shrink-0">
                              {lvl.levelNumber}
                            </span>
                            <div className="min-w-0">
                              <div className="font-display font-bold text-sm truncate">
                                {shortTitle}
                              </div>
                              <div className="text-xs opacity-80 truncate">{lvl.subtitle}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  earnedStars >= s
                                    ? 'fill-[#F7BA55] text-[#B45309]'
                                    : 'text-[#C8B28E]'
                                }`}
                              />
                            ))}
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* SELECTED SHIFT TICKET INSPECTOR DOCK */}
                <div className="px-5 sm:px-7 py-5 bg-[#F5ECDB] border-t-2 border-dashed border-[#DFCEB2] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono font-bold text-[#694656]">
                      <span>
                        World {inspectedLevel.sector} · Shift {inspectedLevel.levelNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      {renderShiftTypeLabel(inspectedLevel.type)}
                      <span aria-hidden="true">·</span>
                      <span>
                        ~{inspectedProfile.estimatedMinGuests}–{inspectedProfile.estimatedMaxGuests} Tables ·{' '}
                        {inspectedSmallTables > 0 ? `${inspectedSmallTables}×2p` : ''}
                        {inspectedSmallTables > 0 && inspectedBigTables > 0 ? ' + ' : ''}
                        {inspectedBigTables > 0 ? `${inspectedBigTables}×4p` : ''}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-xl sm:text-2xl font-display font-bold text-[#2A1824]">
                        {inspectedLevel.title.replace(/^Shift \d+ · /, '')}
                      </h3>
                      {expertShifts.includes(inspectedLevel.levelNumber) && (
                        <span className="inline-flex items-center gap-1 text-xs font-display font-bold text-[#B45309]">
                          <Trophy className="w-4 h-4 text-[#D97706]" /> Expert Cleared
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#5E3E4D]">
                      {inspectedLevel.subtitle}
                    </p>
                    <div className="text-xs font-mono font-bold text-[#694656] flex flex-wrap items-center gap-2 tabular-nums">
                      <span>Goal: {inspectedProfile.goalScore.toLocaleString()}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#B45309]">Expert: {inspectedProfile.expertScore.toLocaleString()}</span>
                      {(bestScoresByShift[inspectedLevel.levelNumber] || 0) > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#2E856E]">
                            Best: {bestScoresByShift[inspectedLevel.levelNumber].toLocaleString()}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Direct 1★ / 2★ / 3★ Tier Selector + Launch Button */}
                  {activeWorldUnlocked ? (
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className="flex items-center gap-1.5 bg-[#E8DBC5] p-1.5 rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.14)]">
                        {([1, 2, 3] as StarDifficulty[]).map((diff) => {
                          const earned = (starsByShift[inspectedLevel.levelNumber] || 0) >= diff;
                          const isSel = chosenDifficulty === diff;
                          const label = diff === 1 ? '1★' : diff === 2 ? '2★' : '3★';
                          return (
                            <button
                              key={diff}
                              type="button"
                              onClick={() => {
                                soundFX.playUiClick();
                                setChosenDifficulty(diff);
                              }}
                              className={`px-3 py-2 rounded-xl font-display font-bold text-xs sm:text-sm whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 ${
                                isSel
                                  ? 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_3px_0_#24131D,inset_0_1px_0_rgba(255,255,255,0.16)]'
                                  : 'text-[#3D2432] hover:bg-[#DFCEB2]'
                              }`}
                            >
                              <span>{label}</span>
                              {earned && (
                                <Star className="w-3.5 h-3.5 fill-[#F7BA55] text-[#B45309]" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiNode();
                          onSelectLevel(inspectedLevel, chosenDifficulty);
                        }}
                        className="px-6 py-3 rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-base shadow-[0_5px_0_#17473B,inset_0_2px_0_rgba(255,255,255,0.35)] active:shadow-[0_2px_0_#17473B] active:translate-y-[3px] transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-5 h-5 fill-current" />
                        <span>Start Shift {inspectedLevel.levelNumber}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="px-5 py-3 rounded-2xl bg-gradient-to-b from-[#FCE8EC] to-[#F7CCD5] shadow-[0_4px_0_#CF8A97] text-rose-950 font-display font-bold text-sm flex items-center gap-2 shrink-0">
                      <Lock className="w-4 h-4 text-rose-700 shrink-0" />
                      <span>
                        Earn {activeWorldMeta.requiredTotalStars - totalStars} more ★ in earlier Worlds to unlock
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        ) : (
          /* ============================================================================
             40 CONVERSATION TOPICS & CHEF'S GRAMMAR RECIPE BOOK
             ============================================================================ */
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setTopicWorldFilter('ALL');
                  }}
                  className={`px-3.5 py-2 rounded-2xl font-display font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-[2px] ${
                    topicWorldFilter === 'ALL'
                      ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F3E7D3] text-[#2A1824] shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.9)]'
                      : 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#E8D8C0] hover:brightness-110 shadow-[0_4px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.12)]'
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
                    className={`px-3.5 py-2 rounded-2xl font-display font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-[2px] ${
                      topicWorldFilter === w.worldNumber
                        ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F3E7D3] text-[#2A1824] shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.9)]'
                        : 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#E8D8C0] hover:brightness-110 shadow-[0_4px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.12)]'
                    }`}
                  >
                    World {w.worldNumber}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[210px] w-full sm:w-64">
                <Search className="w-4 h-4 text-[#E8D8C0]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={practiceSearchQuery}
                  onChange={(e) => setPracticeSearchQuery(e.target.value)}
                  placeholder={activeTab === 'STEPS' ? 'Filter topics...' : 'Filter grammar rules...'}
                  className="w-full pl-9 pr-8 py-2 rounded-2xl bg-[#3D2432] border border-[#5E3E4D] text-sm font-semibold text-[#FFFDF7] placeholder:text-[#E8D8C0]/55 focus:outline-none focus:ring-2 focus:ring-[#F7BA55]"
                />
                {practiceSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setPracticeSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#E8D8C0]/70 hover:text-white cursor-pointer"
                    aria-label="Clear filter"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {activeTab === 'STEPS' && (
              filteredTopics.length === 0 ? (
                <div className="rounded-3xl p-10 cozy-slab-cream text-center text-[#5E3E4D] space-y-3">
                  <div className="font-display font-bold text-lg text-[#2A1824]">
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredTopics.map((topic) => (
                    <div
                      key={topic.topicNumber}
                      className="rounded-3xl p-5 cozy-slab-cream text-[#2A1824] flex flex-col justify-between gap-3.5"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs font-mono font-bold text-[#694656]">
                          <span className="inline-flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-[#2E856E]" />
                            Topic {topic.topicNumber} · {topic.sectorName}
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-[#EFE4D1] text-[#9A571A]">
                            {topic.shortTag}
                          </span>
                        </div>
                        <h3 className="text-xl font-display font-bold text-[#2A1824]">
                          {topic.title}
                        </h3>
                        <p className="text-sm font-semibold text-[#5E3E4D]">{topic.situation}</p>
                        {topic.sampleDialogues[0] && (
                          <div className="px-3.5 py-2 rounded-xl bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.07)] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                            <span className="font-extrabold text-[#163A2E]">
                              “{topic.sampleDialogues[0].es}”
                            </span>
                            <span className="font-semibold text-[#694656]">
                              {topic.sampleDialogues[0].en}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t-2 border-dashed border-[#DFCEB2]">
                        <span className="text-xs font-mono font-bold text-[#694656]">
                          {topic.vocabIds.length} Words · Topic-Only Shift
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setPendingPracticeTarget({ kind: 'TOPIC', topic });
                          }}
                          className="px-4 py-2 rounded-2xl bg-gradient-to-b from-[#39A086] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-sm shadow-[0_4px_0_#17473B,inset_0_1.5px_0_rgba(255,255,255,0.35)] active:shadow-[0_1px_0_#17473B] active:translate-y-[3px] transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Practice Topic</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {activeTab === 'CODEX' && (
              filteredSteps.length === 0 ? (
                <div className="rounded-3xl p-10 cozy-slab-cream text-center text-[#5E3E4D] space-y-3">
                  <div className="font-display font-bold text-lg text-[#2A1824]">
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredSteps.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="rounded-3xl p-6 cozy-slab-cream text-[#2A1824] flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs font-mono font-bold">
                          <span className="uppercase tracking-wider text-[#9A571A]">
                            Grammar Recipe #{step.stepNumber}
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-[#EFE4D1] text-[#523443]">
                            {step.shortTag}
                          </span>
                        </div>
                        <h3 className="text-xl font-display font-bold text-[#2A1824]">{step.title}</h3>
                        <p className="text-sm font-medium text-[#3D2432] bg-[#F4EBD9] p-3.5 rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)]">
                          {step.grammarRule}
                        </p>
                        <div className="space-y-2 pt-1">
                          {step.examples.map((ex, i) => (
                            <div
                              key={i}
                              className="px-3.5 py-2.5 rounded-xl bg-gradient-to-b from-[#FFFFFF] to-[#F7F0E3] shadow-[0_3px_0_#D6C5A7,inset_0_1.5px_0_rgba(255,255,255,0.95)] flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm"
                            >
                              <span className="font-extrabold text-[#163A2E]">{ex.es}</span>
                              <span className="font-semibold text-[#5E3E4D]">{ex.en}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="pt-2 flex items-center justify-between border-t-2 border-dashed border-[#DFCEB2]">
                        <span className="text-xs font-mono font-bold text-[#694656]">
                          Grammar-Only Shift
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setPendingPracticeTarget({ kind: 'RECIPE', step });
                          }}
                          className="px-4 py-2 rounded-xl bg-gradient-to-b from-[#5A3A4A] to-[#412836] hover:brightness-110 text-[#FDE68A] font-display font-bold text-xs shadow-[0_4px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.14)] active:translate-y-[2px] active:shadow-[0_2px_0_#24131D] flex items-center gap-1.5 cursor-pointer transition-all"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Practice Grammar</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
};
