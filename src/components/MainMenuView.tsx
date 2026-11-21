import React, { useRef, useState } from 'react';
import { LevelConfig, PlayerProgressState, StarDifficulty, StudyHubTab } from '../types/game';
import { CAMPAIGN_LEVELS, CURRICULUM_STEPS, WORLDS } from '../data/curriculum';
import { CURRICULUM_TOPICS } from '../data/topics';
import { ALMANAC_CATALOG } from '../data/vocabCatalog';
import {
  exportProgressJson,
  getTotalStars,
  getWorldStars,
  importProgressJson,
  isWorldUnlocked,
} from '../utils/progressStorage';
import { AudioVolumeControl } from './AudioVolumeControl';
import { soundFX } from '../utils/sound';
import { BistroCounterDioramaSVG } from './menu/BistroCounterDioramaSVG';
import { MainMenuMobileView } from './menu/MainMenuMobileView';
import { MainMenuSettingsModal } from './menu/MainMenuSettingsModal';
import { MainMenuPlaytestModal } from './menu/MainMenuPlaytestModal';
import {
  Play,
  Map as MapIcon,
  BookOpen,
  Sparkles,
  Star,
  UtensilsCrossed,
  ChevronRight,
  RotateCcw,
  Coins,
  ShoppingBag,
  Download,
  Upload,
  FileText,
  Wrench,
} from 'lucide-react';

interface MainMenuViewProps {
  progress: PlayerProgressState;
  playableLevel: LevelConfig;
  selectedDifficulty: StarDifficulty;
  onSelectDifficulty: (diff: StarDifficulty) => void;
  onStartPlayableShift: () => void;
  onOpenServiceMap: () => void;
  onOpenStudyHub: (tab: StudyHubTab) => void;
  onResetProgress: () => void;
  onImportProgress: (imported: PlayerProgressState) => void;
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  musicVolume: number;
  sfxVolume: number;
  onToggleMusicMute: () => void;
  onToggleSfxMute: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onChangeSfxVolume: (volume: number) => void;
  unlockAllLevels: boolean;
  onToggleUnlockAll: () => void;
  playtestMode: boolean;
  onTogglePlaytestMode: () => void;
  onLaunchPlaytestShift: () => void;
  onOpenWorldViewer: () => void;
  onOpenDioramaViewer: () => void;
  onOpenDiorama3DSandbox: () => void;
}

const PACE_OPTIONS: Array<{
  diff: StarDifficulty;
  label: string;
  sub: string;
  shortSub: string;
}> = [
  { diff: 1, label: '1★ Relaxed', sub: 'Calm service', shortSub: 'Calm' },
  { diff: 2, label: '2★ Busy', sub: 'Steady rush', shortSub: 'Steady' },
  { diff: 3, label: '3★ Rush', sub: 'Peak dinner', shortSub: 'Peak' },
];

export const MainMenuView: React.FC<MainMenuViewProps> = ({
  progress,
  playableLevel,
  selectedDifficulty,
  onSelectDifficulty,
  onStartPlayableShift,
  onOpenServiceMap,
  onOpenStudyHub,
  onResetProgress,
  onImportProgress,
  isMusicMuted,
  isSfxMuted,
  musicVolume,
  sfxVolume,
  onToggleMusicMute,
  onToggleSfxMute,
  onChangeMusicVolume,
  onChangeSfxVolume,
  unlockAllLevels,
  onToggleUnlockAll,
  playtestMode,
  onTogglePlaytestMode,
  onLaunchPlaytestShift,
  onOpenWorldViewer,
  onOpenDioramaViewer,
  onOpenDiorama3DSandbox,
}) => {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isMobileSettingsOpen, setIsMobileSettingsOpen] = useState(false);
  const [isPlaytestOpen, setIsPlaytestOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportBackup = () => {
    const json = exportProgressJson(progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `la-comanda-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setBackupFeedback({ ok: true, text: 'Backup exported!' });
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = importProgressJson(content);
      if (result.ok) {
        onImportProgress(result.state);
        setBackupFeedback({ ok: true, text: 'Progress restored from backup!' });
      } else {
        setBackupFeedback({ ok: false, text: result.error });
      }
    };
    reader.onerror = () => {
      setBackupFeedback({ ok: false, text: 'Could not read selected file.' });
    };
    reader.readAsText(file);
  };

  const totalStars = getTotalStars(progress.starsByShift);
  const maxStars = CAMPAIGN_LEVELS.length * 3;
  const clearedCount = Object.keys(progress.starsByShift).length;
  const almanacPct = Math.round((progress.discoveredWordIds.length / ALMANAC_CATALOG.length) * 100);
  const activeWorld = WORLDS.find((w) => w.worldNumber === playableLevel.sector) || WORLDS[0];
  const activeWorldStars = getWorldStars(activeWorld.worldNumber, progress.starsByShift);
  const shiftShortTitle = playableLevel.title.replace(/^Shift \d+ · /, '');

  return (
    <div className="h-[100dvh] w-full bg-[#2A1824] text-[#FFFDF7] flex flex-col justify-between relative overflow-hidden select-none">
      {/* Shared Hidden Backup File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleImportFileChange}
      />

      {/* Subtle Warm Ambient Pattern & Pendant Lighting */}
      <div
        className="absolute inset-0 opacity-[0.07] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#F7BA55 2px, transparent 2px)',
          backgroundSize: '34px 34px',
        }}
      />
      <div className="absolute -top-40 left-1/4 w-[520px] h-[520px] rounded-full bg-[#F7BA55]/12 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 right-1/5 w-[480px] h-[480px] rounded-full bg-[#78C8BE]/10 blur-3xl pointer-events-none" />

      {/* MOBILE MAIN MENU VIEW */}
      <MainMenuMobileView
        progress={progress}
        playableLevel={playableLevel}
        activeWorldNumber={activeWorld.worldNumber}
        totalStars={totalStars}
        maxStars={maxStars}
        clearedCount={clearedCount}
        selectedDifficulty={selectedDifficulty}
        paceOptions={PACE_OPTIONS}
        isMusicMuted={isMusicMuted}
        isSfxMuted={isSfxMuted}
        onSelectDifficulty={onSelectDifficulty}
        onStartPlayableShift={onStartPlayableShift}
        onOpenServiceMap={onOpenServiceMap}
        onOpenStudyHub={onOpenStudyHub}
        onToggleMusicMute={onToggleMusicMute}
        onToggleSfxMute={onToggleSfxMute}
        onOpenMobileSettings={() => setIsMobileSettingsOpen(true)}
      >
        {isMobileSettingsOpen && (
          <MainMenuSettingsModal
            clearedCount={clearedCount}
            isMusicMuted={isMusicMuted}
            isSfxMuted={isSfxMuted}
            musicVolume={musicVolume}
            sfxVolume={sfxVolume}
            backupFeedback={backupFeedback}
            confirmingReset={confirmingReset}
            onToggleMusicMute={onToggleMusicMute}
            onToggleSfxMute={onToggleSfxMute}
            onChangeMusicVolume={onChangeMusicVolume}
            onChangeSfxVolume={onChangeSfxVolume}
            onExportBackup={handleExportBackup}
            onTriggerImportBackup={() => fileInputRef.current?.click()}
            onOpenPlaytest={() => {
              setIsMobileSettingsOpen(false);
              setIsPlaytestOpen(true);
            }}
            onStartConfirmReset={() => setConfirmingReset(true)}
            onCancelConfirmReset={() => setConfirmingReset(false)}
            onConfirmReset={() => {
              onResetProgress();
              setConfirmingReset(false);
              setIsMobileSettingsOpen(false);
            }}
            onClose={() => setIsMobileSettingsOpen(false)}
          />
        )}
      </MainMenuMobileView>

      {/* DESKTOP MAIN MENU VIEW (Locked 100dvh, Zero Vertical Scroll) */}
      <div className="hidden desktop:flex desktop:flex-col desktop:justify-between desktop:h-[100dvh] desktop:overflow-hidden relative z-10">
        {/* Top Game Title Bar */}
        <header className="relative z-10 w-full max-w-[1200px] mx-auto px-6 pt-3.5 pb-1.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#E59835] shadow-[0_4px_0_#9A571A,inset_0_2px_0_rgba(255,255,255,0.65)] flex items-center justify-center text-[#2A1824] shrink-0">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-2xl tracking-tight text-[#FDE68A] drop-shadow-[0_2px_0_#1D0F18] whitespace-nowrap">
              La Comanda
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 shrink-0">
            <div className="px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-[#492C3C] to-[#341E2B] shadow-[0_4px_0_#1E1018,inset_0_1.5px_0_rgba(255,255,255,0.12)] font-mono font-bold text-xs text-[#FDE68A] flex items-center gap-1.5 tabular-nums whitespace-nowrap">
              <Coins className="w-3.5 h-3.5 text-[#F7BA55]" />
              <span>{progress.tips.toLocaleString()} Tips</span>
            </div>

            <AudioVolumeControl
              kind="music"
              variant="header"
              volume={musicVolume}
              isMuted={isMusicMuted}
              onToggleMute={onToggleMusicMute}
              onChangeVolume={onChangeMusicVolume}
            />

            <AudioVolumeControl
              kind="sfx"
              variant="header"
              volume={sfxVolume}
              isMuted={isSfxMuted}
              onToggleMute={onToggleSfxMute}
              onChangeVolume={onChangeSfxVolume}
            />

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setIsPlaytestOpen(true);
              }}
              aria-label="Playtest & Debug Tools"
              title="Playtest & Viewers"
              className={`px-3 py-1.5 rounded-xl hover:brightness-110 shadow-[0_4px_0_#1E1018,inset_0_1.5px_0_rgba(255,255,255,0.12)] font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer active:translate-y-[2px] transition-all ${
                playtestMode
                  ? 'bg-gradient-to-b from-[#2E856E] to-[#1E5C4B] text-[#FFFDF7]'
                  : 'bg-gradient-to-b from-[#492C3C] to-[#341E2B] text-[#E8D8C0]'
              }`}
            >
              <Wrench className="w-3.5 h-3.5 text-[#FDE68A]" />
              <span>{playtestMode ? 'Playtest ON' : 'Playtest'}</span>
            </button>
          </div>
        </header>

        {/* Main 2-Column Bistro Title Stage */}
        <main className="relative z-10 w-full max-w-[1200px] mx-auto px-6 py-2 flex-1 min-h-0 flex items-center">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch max-h-full">
            {/* LEFT STAGE: Lineless 2.5D Bistro Counter Diorama + Hero Play */}
            <section className="lg:col-span-7 cozy-slab-plum rounded-[30px] p-2.5 flex flex-col min-h-0">
              <div className="cozy-slab-cream rounded-[22px] p-4 xl:p-6 flex-1 min-h-0 flex flex-col justify-between gap-3 xl:gap-4 text-[#2A1824]">
                <div className="relative rounded-2xl bg-[#341E2B] shadow-[0_4px_0_#DFD1B8,inset_0_3px_10px_rgba(18,8,15,0.45)] overflow-hidden shrink min-h-0">
                  <BistroCounterDioramaSVG
                    idPrefix="menu"
                    className="w-full max-h-[165px] xl:max-h-[205px] object-contain mx-auto block"
                  />
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-display font-bold uppercase tracking-wider text-[#8C5B38]">
                    Everyday Spanish · CEFR A2 · {WORLDS.length} Worlds · {CAMPAIGN_LEVELS.length}{' '}
                    Shifts
                  </div>
                  <h1 className="text-3xl xl:text-4xl font-display font-bold text-[#2A1824] tracking-tight leading-none text-balance">
                    La Comanda
                  </h1>
                  <p className="text-xs xl:text-sm font-semibold text-[#5E3E4D] max-w-xl leading-snug">
                    Seat guests at color-matched tables, answer Spanish orders, chain Chef &amp;
                    Server deliveries, and upgrade your bistro from zero words to A2 mastery.
                  </p>
                </div>

                <div className="space-y-2.5 shrink-0">
                  <div className="grid grid-cols-3 gap-2.5">
                    {PACE_OPTIONS.map((opt) => {
                      const isSel = selectedDifficulty === opt.diff;
                      return (
                        <button
                          key={opt.diff}
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            onSelectDifficulty(opt.diff);
                          }}
                          className={`px-3 py-2 rounded-xl text-left transition-all cursor-pointer active:translate-y-[3px] min-w-0 ${
                            isSel
                              ? 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FFFDF7] shadow-[0_4px_0_#24131D,inset_0_2px_0_rgba(255,255,255,0.16)] active:shadow-[0_1px_0_#24131D]'
                              : 'bg-gradient-to-b from-[#F8EFE0] to-[#EADBC2] text-[#3D2432] hover:brightness-[1.02] shadow-[0_4px_0_#C9B390,inset_0_2px_0_rgba(255,255,255,0.8)] active:shadow-[0_1px_0_#C9B390]'
                          }`}
                        >
                          <div
                            className={`font-display font-bold text-xs xl:text-sm whitespace-nowrap ${
                              isSel ? 'text-[#FDE68A]' : 'text-[#2A1824]'
                            }`}
                          >
                            {opt.label}
                          </div>
                          <div
                            className={`text-[11px] font-semibold truncate ${
                              isSel ? 'text-[#E8D8C0]' : 'text-[#694656]'
                            }`}
                          >
                            {opt.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiNode();
                      onStartPlayableShift();
                    }}
                    className="w-full py-3 xl:py-3.5 px-5 rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-lg xl:text-xl shadow-[0_6px_0_#17473B,0_10px_18px_rgba(23,71,59,0.3),inset_0_2px_0_rgba(255,255,255,0.35)] active:shadow-[0_2px_0_#17473B] active:translate-y-[4px] transition-all flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Play className="w-5 h-5 fill-current shrink-0" />
                      <span className="truncate">
                        {clearedCount > 0
                          ? `Play Shift ${playableLevel.levelNumber}`
                          : 'Start Shift 1'}
                      </span>
                    </span>
                    <span className="text-xs font-mono font-bold text-[#BCECE3] whitespace-nowrap shrink-0">
                      {shiftShortTitle}
                    </span>
                  </button>
                </div>
              </div>
            </section>

            {/* RIGHT PANEL: Separated Service Map & 4-Tab Study & Shop Hub */}
            <aside className="lg:col-span-5 flex flex-col gap-3 justify-between min-h-0">
              {/* Vibrant Faceted Stat Cards */}
              <div className="cozy-slab-plum rounded-[26px] p-2.5 shrink-0">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="relative overflow-hidden rounded-[18px] p-3.5 bg-gradient-to-br from-[#F7BA55] via-[#EA9A35] to-[#C86E22] text-[#2A1824] shadow-[0_4px_0_#8C4712,inset_0_2px_0_rgba(255,255,255,0.5)]">
                    <div className="absolute -right-4 -top-4 w-14 h-14 rounded-full bg-white/20 pointer-events-none" />
                    <div className="text-[10px] font-display font-extrabold uppercase tracking-wider text-[#542806]">
                      Service Stars
                    </div>
                    <div className="text-xl xl:text-2xl font-display font-extrabold text-[#2A1824] font-mono tabular-nums flex items-center gap-1.5 mt-0.5">
                      <Star className="w-4 h-4 fill-[#FFFBEB] text-[#FFFBEB]" />
                      <span>
                        {totalStars} / {maxStars}
                      </span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-[#6E350B]/35 overflow-hidden p-[2px]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] transition-all duration-300"
                        style={{ width: `${Math.round((totalStars / maxStars) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="relative overflow-hidden rounded-[18px] p-3.5 bg-gradient-to-br from-[#83D6CB] via-[#4FB4A7] to-[#2E856E] text-[#0D2E26] shadow-[0_4px_0_#195042,inset_0_2px_0_rgba(255,255,255,0.45)]">
                    <div className="absolute -right-4 -top-4 w-14 h-14 rounded-full bg-white/20 pointer-events-none" />
                    <div className="text-[10px] font-display font-extrabold uppercase tracking-wider text-[#0F382F]">
                      Word Almanac
                    </div>
                    <div className="text-xl xl:text-2xl font-display font-extrabold text-[#0B2821] font-mono tabular-nums flex items-center gap-1.5 mt-0.5">
                      <BookOpen className="w-4 h-4 text-[#E8FCF8]" />
                      <span>
                        {progress.discoveredWordIds.length} / {ALMANAC_CATALOG.length}
                      </span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-[#114236]/35 overflow-hidden p-[2px]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#F0FDF9] to-[#BCECE3] transition-all duration-300"
                        style={{ width: `${almanacPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Dedicated Service Map Launcher */}
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiNode();
                  onOpenServiceMap();
                }}
                className="group cozy-slab-plum hover:brightness-105 rounded-[26px] p-2.5 transition-all text-left cursor-pointer active:translate-y-[3px] shrink-0"
              >
                <div className="bg-gradient-to-b from-[#FFF5DF] to-[#FBE8BF] text-[#2A1824] rounded-[18px] p-3.5 xl:p-4 shadow-[0_4px_0_#D8A656,inset_0_2px_0_rgba(255,255,255,0.85)] space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] shadow-[0_3px_0_#B45309] flex items-center justify-center text-[#2A1824] shrink-0">
                        <MapIcon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-display font-bold uppercase tracking-wider text-[#9A571A]">
                          Campaign Board · {WORLDS.length} Worlds
                        </div>
                        <h2 className="text-lg font-display font-bold text-[#2A1824] leading-tight truncate">
                          {CAMPAIGN_LEVELS.length}-Shift Service Map
                        </h2>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[#9A571A] group-hover:translate-x-1 transition-transform shrink-0" />
                  </div>

                  <div className="pt-2 border-t-2 border-dashed border-[#E4C998] flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      {WORLDS.map((w) => {
                        const unlocked = isWorldUnlocked(w.worldNumber, progress.starsByShift);
                        const isCurr = w.worldNumber === activeWorld.worldNumber;
                        return (
                          <span
                            key={w.worldNumber}
                            className={`w-5 h-5 rounded-full font-mono font-bold text-[10px] flex items-center justify-center ${
                              isCurr
                                ? 'bg-[#2E856E] text-white shadow-[0_2px_0_#17473B]'
                                : unlocked
                                  ? 'bg-[#F7BA55] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                                  : 'bg-[#E7D5B8] text-[#8C6275]'
                            }`}
                          >
                            {w.worldNumber}
                          </span>
                        );
                      })}
                    </div>
                    <span className="text-[11px] font-mono font-bold text-[#5E3E4D] whitespace-nowrap">
                      W{activeWorld.worldNumber}: {activeWorldStars}/30★
                    </span>
                  </div>
                </div>
              </button>

              {/* Grouped Study & Shop Hub */}
              <div className="cozy-slab-plum rounded-[26px] p-2.5 flex-1 min-h-0 flex flex-col justify-center">
                <div className="flex items-center justify-between px-1.5 pb-2">
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#FDE68A]">
                    Study &amp; Shop Hub
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onOpenStudyHub('SHOP');
                    }}
                    className="text-[11px] font-display font-bold text-[#BCECE3] hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <span>Open Hub</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onOpenStudyHub('SHOP');
                    }}
                    className="p-3 rounded-xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-[1.03] text-[#4A2B0A] shadow-[0_4px_0_#C9832B] active:translate-y-[3px] transition-all flex items-center justify-between gap-2 cursor-pointer min-w-0"
                  >
                    <div className="text-left min-w-0">
                      <div className="flex items-center gap-1.5 font-display font-bold text-sm leading-tight whitespace-nowrap">
                        <ShoppingBag className="w-4 h-4 text-[#B45309] shrink-0" />
                        <span>Bistro Shop</span>
                      </div>
                      <div className="text-[11px] font-mono font-bold text-[#8D4B28] mt-0.5 truncate">
                        {progress.tips.toLocaleString()} Tips
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0 text-[#8D4B28]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onOpenStudyHub('ALMANAC');
                    }}
                    className="p-3 rounded-xl bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] hover:brightness-[1.03] text-[#143D33] shadow-[0_4px_0_#469A90] active:translate-y-[3px] transition-all flex items-center justify-between gap-2 cursor-pointer min-w-0"
                  >
                    <div className="text-left min-w-0">
                      <div className="flex items-center gap-1.5 font-display font-bold text-sm leading-tight whitespace-nowrap">
                        <BookOpen className="w-4 h-4 text-[#2E856E] shrink-0" />
                        <span>Almanac</span>
                      </div>
                      <div className="text-[11px] font-semibold text-[#2E6F5E] mt-0.5 truncate">
                        {progress.discoveredWordIds.length}/{ALMANAC_CATALOG.length} words
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0 text-[#2E856E]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onOpenStudyHub('STEPS');
                    }}
                    className="p-3 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#F3E8D4] hover:brightness-[1.02] text-[#2A1824] shadow-[0_4px_0_#B79F79] active:translate-y-[3px] transition-all flex items-center justify-between gap-2 cursor-pointer min-w-0"
                  >
                    <div className="text-left min-w-0">
                      <div className="flex items-center gap-1.5 font-display font-bold text-sm leading-tight whitespace-nowrap">
                        <Sparkles className="w-4 h-4 text-[#C97544] shrink-0" />
                        <span>{CURRICULUM_TOPICS.length} Topics</span>
                      </div>
                      <div className="text-[11px] font-semibold text-[#694656] mt-0.5 truncate">
                        Situations
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0 text-[#694656]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onOpenStudyHub('CODEX');
                    }}
                    className="p-3 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#F3E8D4] hover:brightness-[1.02] text-[#2A1824] shadow-[0_4px_0_#B79F79] active:translate-y-[3px] transition-all flex items-center justify-between gap-2 cursor-pointer min-w-0"
                  >
                    <div className="text-left min-w-0">
                      <div className="flex items-center gap-1.5 font-display font-bold text-sm leading-tight whitespace-nowrap">
                        <FileText className="w-4 h-4 text-[#2E856E] shrink-0" />
                        <span>Recipes</span>
                      </div>
                      <div className="text-[11px] font-semibold text-[#694656] mt-0.5 truncate">
                        {CURRICULUM_STEPS.length} grammar guides
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0 text-[#694656]" />
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </main>

        {/* Quiet Footer */}
        <footer className="relative z-10 w-full max-w-[1200px] mx-auto px-6 pb-3 pt-1 flex flex-wrap items-center justify-between gap-3 text-xs font-display font-bold text-[#C8B28E] shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              Shifts Cleared: {clearedCount} / {CAMPAIGN_LEVELS.length}
            </span>
            <span aria-hidden="true">·</span>
            <span>Music: Jazz Study (Alex Morgan), Bossa Town &amp; Lounge Jazz</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {backupFeedback && (
              <span className={backupFeedback.ok ? 'text-[#83D6CB]' : 'text-rose-300'}>
                {backupFeedback.text}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                handleExportBackup();
              }}
              className="inline-flex items-center gap-1 hover:text-[#FDE68A] underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Backup</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-1 hover:text-[#FDE68A] underline cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import Backup</span>
            </button>

            {!confirmingReset ? (
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setConfirmingReset(true);
                }}
                className="inline-flex items-center gap-1 hover:text-[#FDE68A] underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Progress</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiBack();
                    onResetProgress();
                    setConfirmingReset(false);
                  }}
                  className="text-rose-300 hover:text-rose-200 underline cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setConfirmingReset(false);
                  }}
                  className="text-[#E8D8C0] hover:text-white underline cursor-pointer"
                >
                  Cancel
                </button>
              </span>
            )}
          </div>
        </footer>
      </div>

      {/* Playtest / Debug Settings & Viewers Modal (Desktop & Mobile) */}
      {isPlaytestOpen && (
        <MainMenuPlaytestModal
          playableLevel={playableLevel}
          playtestMode={playtestMode}
          unlockAllLevels={unlockAllLevels}
          onTogglePlaytestMode={onTogglePlaytestMode}
          onLaunchPlaytestShift={onLaunchPlaytestShift}
          onToggleUnlockAll={onToggleUnlockAll}
          onOpenDiorama3DSandbox={onOpenDiorama3DSandbox}
          onOpenDioramaViewer={onOpenDioramaViewer}
          onOpenWorldViewer={onOpenWorldViewer}
          onClose={() => setIsPlaytestOpen(false)}
        />
      )}
    </div>
  );
};
