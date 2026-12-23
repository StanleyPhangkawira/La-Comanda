import React from 'react';
import { LevelConfig, PlayerProgressState, StarDifficulty, StudyHubTab } from '../../types/game';
import { COURSE_METAS, COURSE_ORDER, CourseId } from '../../courses/activeCourse';
import { soundFX } from '../../utils/sound';
import { CUSTOM_UI_ART, GameArtIcon } from '../../utils/customGameAssets';

const TOTAL_CURRICULUM_TOPICS = 70;
import {
  Music,
  Play,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface PaceOption {
  diff: StarDifficulty;
  label: string;
  sub: string;
  shortSub: string;
}

interface MainMenuMobileViewProps {
  activeCourse: CourseId;
  onSelectCourse: (courseId: CourseId) => void;
  progress: PlayerProgressState;
  playableLevel: LevelConfig;
  activeWorldNumber: number;
  totalStars: number;
  maxStars: number;
  clearedCount: number;
  selectedDifficulty: StarDifficulty;
  paceOptions: PaceOption[];
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  readyQuestCount: number;
  onOpenQuests: () => void;
  onSelectDifficulty: (diff: StarDifficulty) => void;
  onStartPlayableShift: () => void;
  onOpenServiceMap: () => void;
  onOpenStudyHub: (tab: StudyHubTab) => void;
  onToggleMusicMute: () => void;
  onToggleSfxMute: () => void;
  onOpenMobileSettings: () => void;
  children?: React.ReactNode;
}

export const MainMenuMobileView: React.FC<MainMenuMobileViewProps> = ({
  activeCourse,
  onSelectCourse,
  progress,
  playableLevel,
  activeWorldNumber,
  totalStars,
  maxStars,
  clearedCount,
  selectedDifficulty,
  paceOptions,
  isMusicMuted,
  isSfxMuted,
  readyQuestCount,
  onOpenQuests,
  onSelectDifficulty,
  onStartPlayableShift,
  onOpenServiceMap,
  onOpenStudyHub,
  onToggleMusicMute,
  onToggleSfxMute,
  onOpenMobileSettings,
  children,
}) => (
  <div className="flex flex-col justify-between h-[100dvh] overflow-hidden relative z-10 px-3 py-2.5 mobile-landscape:px-4 mobile-landscape:py-2.5">
    {/* Full-Bleed Bistro Interior Background Image (WebP 251 KiB vs 2.63 MiB JPG) */}
    <picture className="contents">
      <source srcSet="./assets/aistudio/menu-backdrop.webp" type="image/webp" />
      <img
        src="./assets/aistudio/menu-backdrop.webp"
        alt="La Comanda bistro dining room"
        decoding="async"
        fetchPriority="high"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
      />
    </picture>
    {/* Measured Edge Scrims for Button & Text Legibility (keeps center scene vibrant) */}
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(30,16,25,0.68) 0%, rgba(30,16,25,0.12) 24%, rgba(30,16,25,0.08) 68%, rgba(28,15,23,0.74) 100%), linear-gradient(90deg, rgba(30,16,25,0.42) 0%, rgba(30,16,25,0) 26%)',
      }}
    />

    {/* TOP BAR: Brand Lockup (Top-Left) + Tips & Audio/Settings Bar (Top-Right) */}
    <header className="relative z-10 flex items-center justify-between gap-2 shrink-0">
      <div className="cozy-slab-plum rounded-2xl px-2.5 py-1 flex items-center gap-2 shrink-0">
        <div className="min-w-0 flex flex-col items-start">
          <h1 className="sr-only">La Comanda</h1>
          <img
            src={CUSTOM_UI_ART.logo}
            alt="La Comanda"
            decoding="async"
            draggable={false}
            referrerPolicy="no-referrer"
            className="h-7 mobile-landscape:h-8 w-auto object-contain select-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
          />
          <div className="text-[10px] font-mono font-bold text-[#E8D8C0] flex items-center gap-1 mt-0.5 tabular-nums whitespace-nowrap pl-0.5">
            <span>W{activeWorldNumber}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-0.5 text-[#FDE68A]">
              <GameArtIcon name="star" className="w-3 h-3" />
              {totalStars}/{maxStars}
            </span>
          </div>
        </div>
      </div>

      {/* Compact Mobile Course Switcher (ES / DE / JA) */}
      <div
        role="group"
        aria-label="Choose learning language"
        className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-[#24121D]/82 border border-[#FDE68A]/22 shadow-[0_3px_0_#1E1018] shrink-0"
      >
        {COURSE_ORDER.map((cid) => {
          const meta = COURSE_METAS[cid];
          const isSelected = cid === activeCourse;
          return (
            <button
              key={cid}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onSelectCourse(cid);
              }}
              className={`px-2 py-1 rounded-full text-[10px] font-mono font-bold transition-all cursor-pointer ${
                isSelected
                  ? 'bg-gradient-to-b from-[#FDE68A] to-[#F7BA55] text-[#2A1824]'
                  : 'text-[#E8D8C0]/80 hover:text-white'
              }`}
            >
              {meta.shortCode}
            </button>
          );
        })}
      </div>

      {/* Top-Right Tips + Music + SFX + Settings */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="px-2.5 py-1.5 rounded-full bg-gradient-to-b from-[#492C3C] to-[#341E2B] shadow-[0_3px_0_#1E1018,inset_0_1px_0_rgba(255,255,255,0.14)] font-mono font-bold text-xs text-[#FDE68A] flex items-center gap-1 tabular-nums whitespace-nowrap">
          <GameArtIcon name="coin" className="w-4 h-4" />
          <span>{progress.tips.toLocaleString()}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onToggleMusicMute();
          }}
          aria-label={isMusicMuted ? 'Unmute music' : 'Mute music'}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-all active:translate-y-[2px] cursor-pointer ${
            isMusicMuted
              ? 'bg-[#341E2B] text-[#9A7B88] shadow-[0_3px_0_#1E1018]'
              : 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_3px_0_#1E1018,inset_0_1px_0_rgba(255,255,255,0.16)]'
          }`}
        >
          <Music className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onToggleSfxMute();
          }}
          aria-label={isSfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-all active:translate-y-[2px] cursor-pointer ${
            isSfxMuted
              ? 'bg-[#341E2B] text-[#9A7B88] shadow-[0_3px_0_#1E1018]'
              : 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#83D6CB] shadow-[0_3px_0_#1E1018,inset_0_1px_0_rgba(255,255,255,0.16)]'
          }`}
        >
          {isSfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onOpenMobileSettings();
          }}
          aria-label="Audio and backup settings"
          className="w-9 h-9 rounded-full bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FFFDF7] shadow-[0_3px_0_#1E1018,inset_0_1px_0_rgba(255,255,255,0.16)] active:translate-y-[2px] flex items-center justify-center cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
      </div>
    </header>

    {/* MIDDLE STAGE: 4 Icon-Only Quick Buttons Vertically Stacked on the Left */}
    <main className="relative z-10 flex-1 min-h-0 flex items-center justify-start pointer-events-none">
      <nav
        aria-label="Bistro Sections"
        className="cozy-slab-plum rounded-2xl p-1.5 flex flex-col gap-2 mobile-landscape:gap-1.5 pointer-events-auto"
      >
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onOpenStudyHub('SHOP');
          }}
          title="Study & Shop Hub · Shop"
          aria-label="Study & Shop Hub · Shop"
          className="w-11 h-11 mobile-landscape:w-10 mobile-landscape:h-10 rounded-xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.85)] active:shadow-[0_1px_0_#C9832B] active:translate-y-[3px] transition-all flex items-center justify-center cursor-pointer"
        >
          <GameArtIcon name="navShop" className="w-7 h-7" />
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onOpenStudyHub('ALMANAC');
          }}
          title="Almanac"
          aria-label="Almanac"
          className="w-11 h-11 mobile-landscape:w-10 mobile-landscape:h-10 rounded-xl bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] shadow-[0_4px_0_#469A90,inset_0_1.5px_0_rgba(255,255,255,0.85)] active:shadow-[0_1px_0_#469A90] active:translate-y-[3px] transition-all flex items-center justify-center cursor-pointer"
        >
          <GameArtIcon name="navAlmanac" className="w-7 h-7" />
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onOpenStudyHub('STEPS');
          }}
          title={`${TOTAL_CURRICULUM_TOPICS} Topics`}
          aria-label={`${TOTAL_CURRICULUM_TOPICS} Topics`}
          className="w-11 h-11 mobile-landscape:w-10 mobile-landscape:h-10 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#F3E8D4] shadow-[0_4px_0_#B79F79,inset_0_1.5px_0_rgba(255,255,255,0.9)] active:shadow-[0_1px_0_#B79F79] active:translate-y-[3px] transition-all flex items-center justify-center cursor-pointer"
        >
          <GameArtIcon name="navTopics" className="w-7 h-7" />
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onOpenStudyHub('CODEX');
          }}
          title="Recipes"
          aria-label="Recipes"
          className="w-11 h-11 mobile-landscape:w-10 mobile-landscape:h-10 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#F3E8D4] shadow-[0_4px_0_#B79F79,inset_0_1.5px_0_rgba(255,255,255,0.9)] active:shadow-[0_1px_0_#B79F79] active:translate-y-[3px] transition-all flex items-center justify-center cursor-pointer"
        >
          <GameArtIcon name="navRecipes" className="w-7 h-7" />
        </button>
      </nav>
    </main>

    {/* BOTTOM-RIGHT ACTION CLUSTER: Pace Selector + [Service Map] [Continue Shift N] */}
    <footer className="relative z-10 flex flex-col items-end gap-1.5 shrink-0">
      <div className="flex items-center gap-0.5 bg-[#341E2B]/95 p-0.5 rounded-xl shadow-[0_3px_0_#1E1018,inset_0_1px_0_rgba(255,255,255,0.12)]">
        {paceOptions.map((opt) => {
          const isSel = selectedDifficulty === opt.diff;
          return (
            <button
              key={opt.diff}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onSelectDifficulty(opt.diff);
              }}
              className={`px-2.5 py-0.5 rounded-lg font-display font-bold text-[11px] transition-all cursor-pointer whitespace-nowrap ${
                isSel
                  ? 'bg-gradient-to-b from-[#FDE68A] to-[#F7BA55] text-[#2A1824] shadow-[0_1.5px_0_#9A571A]'
                  : 'text-[#E8D8C0]/80 hover:text-[#FFFDF7]'
              }`}
            >
              {opt.diff}★
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-2 w-full">
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onOpenQuests();
          }}
          className="relative px-3.5 py-3 mobile-landscape:px-4 mobile-landscape:py-2.5 rounded-2xl bg-gradient-to-b from-[#38BDF8] to-[#0284C7] hover:brightness-105 text-white font-display font-bold text-sm mobile-landscape:text-base shadow-[0_4px_0_#075985,inset_0_1.5px_0_rgba(255,255,255,0.45)] active:shadow-[0_1px_0_#075985] active:translate-y-[3px] transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          {readyQuestCount > 0 && (
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#34D399] ring-2 ring-[#2A1824] animate-pulse" />
          )}
          <GameArtIcon name="diamond" className="w-5 h-5" />
          <span>Quests</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiNode();
            onOpenServiceMap();
          }}
          className="px-4 py-3 mobile-landscape:px-5 mobile-landscape:py-2.5 rounded-2xl bg-gradient-to-b from-[#FFF6E0] to-[#F7E5BD] hover:brightness-[1.02] text-[#2A1824] font-display font-bold text-sm mobile-landscape:text-base shadow-[0_4px_0_#D1A963,inset_0_1.5px_0_rgba(255,255,255,0.9)] active:shadow-[0_1px_0_#D1A963] active:translate-y-[3px] transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <GameArtIcon name="navMap" className="w-5 h-5" />
          <span>Service Map</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiNode();
            onStartPlayableShift();
          }}
          className="px-5 py-3 mobile-landscape:px-6 mobile-landscape:py-2.5 rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-sm mobile-landscape:text-base shadow-[0_5px_0_#17473B,0_8px_16px_rgba(23,71,59,0.34),inset_0_1.5px_0_rgba(255,255,255,0.35)] active:shadow-[0_1px_0_#17473B] active:translate-y-[4px] transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-current shrink-0" />
          <span>
            {clearedCount > 0 ? `Continue Shift ${playableLevel.levelNumber}` : 'Start Shift 1'}
          </span>
        </button>
      </div>
    </footer>

    {children}
  </div>
);
