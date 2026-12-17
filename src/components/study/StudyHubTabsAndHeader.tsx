import React from 'react';
import { useActiveCourse } from '../../courses/activeCourse';
import { CURRICULUM_TOPICS } from '../../data/topics';
import { getCourseVocabCatalog, useCourseBundleVersion } from '../../courses/courseRegistry';
import { StudyHubTab } from '../../types/game';
import { soundFX } from '../../utils/sound';
import { CourseSwitcherPill } from '../CourseSwitcherPill';
import { ArrowLeft, Coins, ShoppingBag } from 'lucide-react';

interface StudyHubTabsAndHeaderProps {
  activeTab: StudyHubTab;
  setActiveTab: (tab: StudyHubTab) => void;
  tips: number;
  totalStars: number;
  discoveredCount: number;
  onBack: () => void;
}

export const StudyHubTabsAndHeader: React.FC<StudyHubTabsAndHeaderProps> = ({
  activeTab,
  setActiveTab,
  tips,
  totalStars,
  discoveredCount,
  onBack,
}) => {
  const [activeCourse] = useActiveCourse();
  useCourseBundleVersion();
  const catalogCount = getCourseVocabCatalog(activeCourse).length;
  const hubTabs: Array<{ id: StudyHubTab; shortLabel: string; fullLabel: string }> = [
    { id: 'SHOP', shortLabel: 'Shop', fullLabel: 'Bistro Shop' },
    { id: 'ALMANAC', shortLabel: 'Almanac', fullLabel: 'Almanac' },
    { id: 'STEPS', shortLabel: 'Topics', fullLabel: `${CURRICULUM_TOPICS.length} Topics` },
    { id: 'CODEX', shortLabel: 'Recipes', fullLabel: 'Recipes' },
  ];

  const desktopTitle =
    activeTab === 'SHOP'
      ? 'Bistro Upgrade Shop'
      : activeTab === 'ALMANAC'
      ? 'Word Almanac'
      : activeTab === 'STEPS'
      ? `${CURRICULUM_TOPICS.length} Conversation Topics`
      : 'Chef’s Recipe Book · Grammar';

  return (
    <>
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

        <div className="flex items-center gap-1 shrink-0">
          <CourseSwitcherPill compact />
          <div className="px-2 py-1.5 rounded-xl bg-[#341E2B] text-[#FDE68A] font-mono font-bold text-[11px] shadow-[0_3px_0_#1A0D14] flex items-center gap-1 shrink-0 tabular-nums">
            <Coins className="w-3 h-3 text-[#F7BA55]" />
            <span>{tips.toLocaleString()}</span>
          </div>
        </div>
      </header>

      {/* Desktop Hub Header & 4 Tabs */}
      <header className="hidden desktop:flex cozy-slab-plum rounded-3xl px-6 py-4 flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <CourseSwitcherPill />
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
              {desktopTitle}
            </h1>
            <div className="text-xs font-mono font-semibold text-[#E8D8C0] mt-0.5 tabular-nums">
              Tips: {tips.toLocaleString()} · Stars: {totalStars}★ · Almanac:{' '}
              {discoveredCount} / {catalogCount} Words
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
    </>
  );
};
