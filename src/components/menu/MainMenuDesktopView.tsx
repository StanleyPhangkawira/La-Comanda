import React from 'react';
import { LevelConfig, PlayerProgressState, StarDifficulty, StudyHubTab } from '../../types/game';
import { COURSE_METAS, COURSE_ORDER, CourseId } from '../../courses/activeCourse';
import { getCourseCampaignLevels, getCourseCurriculumSteps, getCourseVocabCatalog, getCourseWorlds } from '../../courses/courseRegistry';
import { CURRICULUM_TOPICS } from '../../data/topics';
import { isWorldUnlocked } from '../../utils/progressStorage';
import { soundFX } from '../../utils/sound';
import { MainMenuSceneBackdrop } from './MainMenuSceneBackdrop';
import {
  BookOpen,
  ChevronRight,
  Coins,
  FileText,
  Gem,
  Map as MapIcon,
  Music,
  Play,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';

export interface MainMenuPaceOption {
  diff: StarDifficulty;
  label: string;
  sub: string;
  shortSub: string;
}

interface MainMenuDesktopViewProps {
  activeCourse: CourseId;
  onSelectCourse: (courseId: CourseId) => void;
  progress: PlayerProgressState;
  playableLevel: LevelConfig;
  activeWorldNumber: number;
  activeWorldTitle: string;
  totalStars: number;
  maxStars: number;
  clearedCount: number;
  selectedDifficulty: StarDifficulty;
  paceOptions: MainMenuPaceOption[];
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  playtestMode: boolean;
  unlockAllLevels: boolean;
  backupFeedback: { ok: boolean; text: string } | null;
  readyQuestCount: number;
  onOpenQuests: () => void;
  onSelectDifficulty: (diff: StarDifficulty) => void;
  onStartPlayableShift: () => void;
  onOpenServiceMap: () => void;
  onOpenStudyHub: (tab: StudyHubTab) => void;
  onToggleMusicMute: () => void;
  onToggleSfxMute: () => void;
  onOpenSettings: () => void;
  onOpenPlaytest: () => void;
}

export const MainMenuDesktopView: React.FC<MainMenuDesktopViewProps> = ({
  activeCourse,
  onSelectCourse,
  progress,
  playableLevel,
  activeWorldNumber,
  activeWorldTitle,
  totalStars,
  maxStars,
  clearedCount,
  selectedDifficulty,
  paceOptions,
  isMusicMuted,
  isSfxMuted,
  playtestMode,
  unlockAllLevels,
  backupFeedback,
  readyQuestCount,
  onOpenQuests,
  onSelectDifficulty,
  onStartPlayableShift,
  onOpenServiceMap,
  onOpenStudyHub,
  onToggleMusicMute,
  onToggleSfxMute,
  onOpenSettings,
  onOpenPlaytest,
}) => {
  const shiftShortTitle = playableLevel.title.replace(/^Shift \d+ · /, '');

  return (
    <div className="hidden desktop:flex relative h-[100dvh] w-full flex-col justify-between overflow-hidden select-none">
      {/* Full-bleed living bistro backdrop */}
      <MainMenuSceneBackdrop enableParallax />

      {/* TOP HUD BAR: Floating right-aligned utility pills */}
      <header className="relative z-10 w-full px-7 xl:px-10 pt-5 flex items-center justify-between gap-4 shrink-0">
        {/* Left HUD Cluster: World Pill + Language Course Switcher */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#24121D]/72 backdrop-blur-md border border-[#FDE68A]/18 shadow-[0_6px_18px_rgba(16,7,13,0.35)] text-xs font-display font-bold text-[#F5E6CC]">
            <span className="w-2 h-2 rounded-full bg-[#4ADE80] shadow-[0_0_8px_#4ADE80]" />
            <span>World {activeWorldNumber}</span>
            <span className="text-[#FDE68A]/40" aria-hidden="true">
              ·
            </span>
            <span className="text-[#FDE68A] truncate max-w-[200px]">{activeWorldTitle}</span>
          </div>

          <div
            role="group"
            aria-label="Choose learning language"
            className="inline-flex items-center gap-1 p-1 rounded-full bg-[#24121D]/78 backdrop-blur-md border border-[#FDE68A]/20 shadow-[0_6px_18px_rgba(16,7,13,0.35)]"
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
                  title={`${meta.label} (${meta.proficiencyLabel})`}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-display font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#FDE68A] to-[#F7BA55] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                      : 'text-[#E8D8C0]/80 hover:text-[#FFFDF7] hover:bg-white/10'
                  }`}
                >
                  {meta.shortCode} · {meta.nativeLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right HUD Cluster: Currency, Stars, Quick Audio, Playtest, Settings */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-3 px-3.5 py-1.5 rounded-2xl bg-[#24121D]/78 backdrop-blur-md border border-[#FDE68A]/18 shadow-[0_6px_18px_rgba(16,7,13,0.38)] font-mono font-bold text-xs tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[#FDE68A]">
              <Coins className="w-3.5 h-3.5 text-[#F7BA55]" />
              {progress.tips.toLocaleString()}
            </span>
            <span className="w-px h-3.5 bg-[#FDE68A]/20" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 text-[#FFF4D6]">
              <Star className="w-3.5 h-3.5 text-[#F7BA55] fill-current" />
              {totalStars}
              <span className="text-[#C8B28E]/70">/{maxStars}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onToggleMusicMute();
            }}
            aria-label={isMusicMuted ? 'Unmute music' : 'Mute music'}
            title={isMusicMuted ? 'Music Muted' : 'Music On'}
            className={`w-9 h-9 rounded-xl backdrop-blur-md border flex items-center justify-center transition-all cursor-pointer active:translate-y-[2px] shadow-[0_4px_0_rgba(18,8,15,0.65)] ${
              isMusicMuted
                ? 'bg-[#24121D]/75 border-white/10 text-[#9A7B88]'
                : 'bg-[#3A2230]/85 border-[#FDE68A]/25 text-[#FDE68A] hover:brightness-110'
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
            title={isSfxMuted ? 'SFX Muted' : 'SFX On'}
            className={`w-9 h-9 rounded-xl backdrop-blur-md border flex items-center justify-center transition-all cursor-pointer active:translate-y-[2px] shadow-[0_4px_0_rgba(18,8,15,0.65)] ${
              isSfxMuted
                ? 'bg-[#24121D]/75 border-white/10 text-[#9A7B88]'
                : 'bg-[#3A2230]/85 border-[#83D6CB]/30 text-[#83D6CB] hover:brightness-110'
            }`}
          >
            {isSfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onOpenPlaytest();
            }}
            aria-label="Playtest & Debug Tools"
            title="Playtest & Studio"
            className={`h-9 px-3 rounded-xl backdrop-blur-md border font-display font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer active:translate-y-[2px] shadow-[0_4px_0_rgba(18,8,15,0.65)] ${
              playtestMode
                ? 'bg-gradient-to-b from-[#2E856E] to-[#1E5C4B] border-[#83D6CB]/40 text-white'
                : 'bg-[#3A2230]/85 border-[#FDE68A]/20 text-[#F2E2C9] hover:brightness-110'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 text-[#FDE68A]" />
            <span>{playtestMode ? 'Playtest ON' : 'Studio'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onOpenSettings();
            }}
            aria-label="Audio & Save Settings"
            title="Settings & Save Data"
            className="w-9 h-9 rounded-xl bg-[#3A2230]/85 hover:brightness-110 backdrop-blur-md border border-[#FDE68A]/20 text-[#FFFDF7] flex items-center justify-center transition-all cursor-pointer active:translate-y-[2px] shadow-[0_4px_0_rgba(18,8,15,0.65)]"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* MAIN GAME TITLE & LEFT NAVIGATION RAIL */}
      <main className="relative z-10 flex-1 min-h-0 flex items-center px-7 xl:px-12 py-4">
        <div className="w-full max-w-[380px] xl:max-w-[410px] flex flex-col gap-4">
          {/* Sculptural Game Logo Lockup */}
          <div className="flex flex-col gap-1.5 pl-1">
            <div className="flex items-center gap-3.5">
              <div className="w-13 h-13 xl:w-14 xl:h-14 rounded-2xl bg-gradient-to-b from-[#FEF08A] via-[#F7BA55] to-[#D97724] shadow-[0_5px_0_#8C4712,0_12px_28px_rgba(0,0,0,0.45),inset_0_2px_0_rgba(255,255,255,0.75)] flex items-center justify-center text-[#2A1824] shrink-0">
                <UtensilsCrossed className="w-7 h-7" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display font-bold text-4xl xl:text-[46px] leading-[0.95] tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#FFFDF7] via-[#FDE68A] to-[#F5B041] drop-shadow-[0_4px_0_rgba(24,10,19,0.92)]">
                  La Comanda
                </h1>
                <div className="mt-1.5 flex items-center gap-2 text-[11px] font-mono font-bold tracking-wider uppercase text-[#F5E2C4]/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                  <span>{COURSE_METAS[activeCourse].label} Bistro</span>
                  <span className="text-[#F7BA55]">•</span>
                  <span>
                    {clearedCount}/{getCourseCampaignLevels(activeCourse).length} Shifts
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Floating Tactile Menu Rail */}
          <div className="flex flex-col gap-2.5">
            {/* Compact Difficulty / Pace Pill */}
            <div className="inline-flex self-start items-center gap-1 p-1 rounded-2xl bg-[#24121D]/82 backdrop-blur-md border border-[#FDE68A]/18 shadow-[0_6px_18px_rgba(16,7,13,0.4)]">
              {paceOptions.map((opt) => {
                const isSelected = selectedDifficulty === opt.diff;
                return (
                  <button
                    key={opt.diff}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onSelectDifficulty(opt.diff);
                    }}
                    className={`px-3 py-1.5 rounded-xl font-display font-bold text-xs transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-gradient-to-b from-[#FEF08A] to-[#F7BA55] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                        : 'text-[#E8D8C0]/80 hover:text-[#FFFDF7] hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* PRIMARY HERO CTA: Start / Continue Shift */}
            <button
              type="button"
              onClick={() => {
                soundFX.playUiNode();
                onStartPlayableShift();
              }}
              className="group relative overflow-hidden w-full px-5 py-4 rounded-[22px] bg-gradient-to-b from-[#3FB093] via-[#2E856E] to-[#216654] hover:brightness-105 hover:-translate-y-0.5 active:translate-y-[4px] text-white shadow-[0_6px_0_#144236,0_16px_32px_rgba(16,52,43,0.52),inset_0_2px_0_rgba(255,255,255,0.38)] active:shadow-[0_2px_0_#144236] transition-all flex items-center justify-between gap-3 cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/22 to-transparent skew-x-[-20deg] menu-btn-sheen"
              />
              <span className="relative flex items-center gap-3.5 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-white/18 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                </span>
                <span className="text-left min-w-0">
                  <span className="block font-display font-bold text-xl xl:text-2xl leading-none tracking-tight">
                    {clearedCount > 0 ? `Shift ${playableLevel.levelNumber}` : 'Play Shift 1'}
                  </span>
                  <span className="block text-xs font-semibold text-[#D6F5EC] mt-1 truncate">
                    {shiftShortTitle}
                  </span>
                </span>
              </span>
              <ChevronRight className="relative w-5 h-5 text-[#D6F5EC] shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>

            {/* SECONDARY CTA ROW: Service Map (~75%) + Quests (~25%) */}
            <div className="grid grid-cols-12 gap-2 items-stretch">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiNode();
                  onOpenServiceMap();
                }}
                className="col-span-9 group px-3.5 py-3 rounded-[20px] bg-gradient-to-b from-[#FFF9EC] to-[#F3E3C2] hover:brightness-[1.02] hover:-translate-y-0.5 active:translate-y-[3px] text-[#2A1824] shadow-[0_5px_0_#C29A58,0_12px_24px_rgba(16,7,13,0.42),inset_0_2px_0_rgba(255,255,255,0.9)] active:shadow-[0_2px_0_#C29A58] transition-all flex flex-col justify-between gap-2 cursor-pointer min-w-0"
              >
                <div className="w-full flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-gradient-to-b from-[#FDE68A] to-[#F5B041] shadow-[0_2px_0_#B77019] flex items-center justify-center text-[#2A1824] shrink-0">
                      <MapIcon className="w-4 h-4" />
                    </span>
                    <span className="font-display font-bold text-[15px] leading-none truncate">
                      Service Map
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="px-1.5 py-0.5 rounded-full bg-[#2A1824]/10 font-mono font-bold text-[10px] text-[#694656]">
                      12W
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#8C5B38] group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>

                {/* Minimal visual 12-world progress pips */}
                <div className="w-full grid grid-cols-12 gap-1 pt-0.5">
                  {getCourseWorlds(activeCourse).map((w) => {
                    const unlocked = unlockAllLevels || isWorldUnlocked(w.worldNumber, progress.starsByShift);
                    const isCurrent = w.worldNumber === activeWorldNumber;
                    return (
                      <span
                        key={w.worldNumber}
                        className={`h-1.5 rounded-full transition-colors ${
                          isCurrent
                            ? 'bg-[#2E856E] shadow-[0_0_6px_rgba(46,133,110,0.65)]'
                            : unlocked
                            ? 'bg-[#E59835]'
                            : 'bg-[#2A1824]/16'
                        }`}
                      />
                    );
                  })}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onOpenQuests();
                }}
                title="Bistro Quests & Diamonds"
                className="col-span-3 group relative px-2 py-2.5 rounded-[20px] bg-gradient-to-b from-[#38BDF8] via-[#0EA5E9] to-[#0284C7] hover:brightness-105 hover:-translate-y-0.5 active:translate-y-[3px] text-white shadow-[0_5px_0_#075985,0_12px_24px_rgba(16,7,13,0.42),inset_0_2px_0_rgba(255,255,255,0.45)] active:shadow-[0_2px_0_#075985] transition-all flex flex-col items-center justify-center gap-1 cursor-pointer"
              >
                {readyQuestCount > 0 && (
                  <span className="absolute -top-1.5 -right-1 w-4 h-4 rounded-full bg-[#34D399] ring-2 ring-[#2A1824] shadow-[0_0_8px_#34D399] animate-pulse" />
                )}
                <span className="w-8 h-8 rounded-xl bg-white/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Gem className="w-4 h-4 text-[#E0F2FE]" />
                </span>
                <span className="font-display font-bold text-xs leading-none">
                  Quests
                </span>
              </button>
            </div>

            {/* COMPACT 2x2 HUB TILES: Visual Icon-Forward Actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onOpenStudyHub('SHOP');
                }}
                className="group px-3.5 py-2.5 rounded-2xl bg-gradient-to-b from-[#FEF7DB] to-[#FCE49A] hover:-translate-y-0.5 active:translate-y-[3px] text-[#2A1824] shadow-[0_4px_0_#C9832B,0_10px_20px_rgba(16,7,13,0.35),inset_0_1.5px_0_rgba(255,255,255,0.85)] active:shadow-[0_1px_0_#C9832B] transition-all flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <ShoppingBag className="w-4 h-4 text-[#B45309] shrink-0" />
                  <span className="font-display font-bold text-sm truncate">Shop</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-lg bg-[#B45309]/12 font-mono font-bold text-[10px] text-[#92400E] tabular-nums shrink-0">
                  {progress.tips}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onOpenStudyHub('ALMANAC');
                }}
                className="group px-3.5 py-2.5 rounded-2xl bg-gradient-to-b from-[#E7F8F3] to-[#C6ECE2] hover:-translate-y-0.5 active:translate-y-[3px] text-[#143D33] shadow-[0_4px_0_#469A90,0_10px_20px_rgba(16,7,13,0.35),inset_0_1.5px_0_rgba(255,255,255,0.85)] active:shadow-[0_1px_0_#469A90] transition-all flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <BookOpen className="w-4 h-4 text-[#2E856E] shrink-0" />
                  <span className="font-display font-bold text-sm truncate">Almanac</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-lg bg-[#2E856E]/14 font-mono font-bold text-[10px] text-[#143D33] tabular-nums shrink-0">
                  {progress.discoveredWordIds.length}/{getCourseVocabCatalog(activeCourse).length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onOpenStudyHub('STEPS');
                }}
                className="group px-3.5 py-2.5 rounded-2xl bg-[#2A1723]/84 hover:bg-[#361E2D]/90 backdrop-blur-md border border-[#FDE68A]/18 hover:-translate-y-0.5 active:translate-y-[3px] text-[#FFFDF7] shadow-[0_4px_0_rgba(16,7,13,0.75)] active:shadow-[0_1px_0_rgba(16,7,13,0.75)] transition-all flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Sparkles className="w-4 h-4 text-[#F7BA55] shrink-0" />
                  <span className="font-display font-bold text-sm truncate">Topics</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-lg bg-white/10 font-mono font-bold text-[10px] text-[#FDE68A] tabular-nums shrink-0">
                  {CURRICULUM_TOPICS.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onOpenStudyHub('CODEX');
                }}
                className="group px-3.5 py-2.5 rounded-2xl bg-[#2A1723]/84 hover:bg-[#361E2D]/90 backdrop-blur-md border border-[#FDE68A]/18 hover:-translate-y-0.5 active:translate-y-[3px] text-[#FFFDF7] shadow-[0_4px_0_rgba(16,7,13,0.75)] active:shadow-[0_1px_0_rgba(16,7,13,0.75)] transition-all flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[#83D6CB] shrink-0" />
                  <span className="font-display font-bold text-sm truncate">Recipes</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-lg bg-white/10 font-mono font-bold text-[10px] text-[#83D6CB] tabular-nums shrink-0">
                  {getCourseCurriculumSteps(activeCourse).length}
                </span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* BOTTOM FLOATING TOAST AREA (Only visible when backup feedback is active) */}
      <footer className="relative z-10 w-full px-7 xl:px-10 pb-4 flex items-center justify-between pointer-events-none shrink-0 min-h-[28px]">
        <div className="text-[11px] font-mono font-bold text-[#F5E6CC]/65 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
          CEFR A2
        </div>
        {backupFeedback && (
          <div
            className={`px-3 py-1 rounded-full backdrop-blur-md text-xs font-display font-bold shadow-lg ${
              backupFeedback.ok
                ? 'bg-[#17473B]/90 text-[#A7F3D0] border border-[#83D6CB]/30'
                : 'bg-rose-950/90 text-rose-200 border border-rose-400/30'
            }`}
          >
            {backupFeedback.text}
          </div>
        )}
      </footer>
    </div>
  );
};
