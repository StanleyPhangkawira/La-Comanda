import React, { useRef, useState } from 'react';
import { LevelConfig, PlayerProgressState, StarDifficulty, StudyHubTab } from '../types/game';
import { CourseId } from '../courses/activeCourse';
import { getCourseCampaignLevels, getCourseWorlds } from '../courses/courseRegistry';
import {
  exportProgressJson,
  getTotalStars,
  importProgressJson,
} from '../utils/progressStorage';
import { MainMenuMobileView } from './menu/MainMenuMobileView';
import { MainMenuDesktopView, MainMenuPaceOption } from './menu/MainMenuDesktopView';
import { MainMenuSettingsModal } from './menu/MainMenuSettingsModal';
import { MainMenuPlaytestModal } from './menu/MainMenuPlaytestModal';
import { QuestsModal } from './QuestsModal';

interface MainMenuViewProps {
  activeCourse: CourseId;
  onSelectCourse: (courseId: CourseId) => void;
  progress: PlayerProgressState;
  onUpdateProgress: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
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
  onOpenPlaytestStudio: () => void;
  onOpenRoomLookLab: () => void;
}

const PACE_OPTIONS: MainMenuPaceOption[] = [
  { diff: 1, label: '1★ Relaxed', sub: 'Calm service', shortSub: 'Calm' },
  { diff: 2, label: '2★ Busy', sub: 'Steady rush', shortSub: 'Steady' },
  { diff: 3, label: '3★ Rush', sub: 'Peak dinner', shortSub: 'Peak' },
];

export const MainMenuView: React.FC<MainMenuViewProps> = ({
  activeCourse,
  onSelectCourse,
  progress,
  onUpdateProgress,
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
  onOpenPlaytestStudio,
  onOpenRoomLookLab,
}) => {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPlaytestOpen, setIsPlaytestOpen] = useState(false);
  const [isQuestsOpen, setIsQuestsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const readyQuestCount =
    progress.quests.cycling.filter((q) => !q.claimed && q.progress >= q.target).length +
    progress.quests.daily.filter((q) => !q.claimed && q.progress >= q.target).length +
    (progress.quests.weekly && !progress.quests.weekly.claimed && progress.quests.weekly.progress >= progress.quests.weekly.target ? 1 : 0);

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

  const courseLevels = getCourseCampaignLevels(activeCourse);
  const courseWorlds = getCourseWorlds(activeCourse);
  const totalStars = getTotalStars(progress.starsByShift);
  const maxStars = courseLevels.length * 3;
  const clearedCount = Object.keys(progress.starsByShift).length;
  const activeWorld = courseWorlds.find((w) => w.worldNumber === playableLevel.sector) || courseWorlds[0];

  return (
    <div className="h-[100dvh] w-full bg-[#2A1824] text-[#FFFDF7] relative overflow-hidden select-none">
      {/* Shared Hidden Backup File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleImportFileChange}
      />

      {/* MOBILE MAIN MENU VIEW */}
      <MainMenuMobileView
        activeCourse={activeCourse}
        onSelectCourse={onSelectCourse}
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
        readyQuestCount={readyQuestCount}
        onOpenQuests={() => setIsQuestsOpen(true)}
        onSelectDifficulty={onSelectDifficulty}
        onStartPlayableShift={onStartPlayableShift}
        onOpenServiceMap={onOpenServiceMap}
        onOpenStudyHub={onOpenStudyHub}
        onToggleMusicMute={onToggleMusicMute}
        onToggleSfxMute={onToggleSfxMute}
        onOpenMobileSettings={() => setIsSettingsOpen(true)}
      />

      {/* DESKTOP MODERN GAME TITLE SCREEN */}
      <MainMenuDesktopView
        activeCourse={activeCourse}
        onSelectCourse={onSelectCourse}
        progress={progress}
        playableLevel={playableLevel}
        activeWorldNumber={activeWorld.worldNumber}
        activeWorldTitle={activeWorld.title}
        totalStars={totalStars}
        maxStars={maxStars}
        clearedCount={clearedCount}
        selectedDifficulty={selectedDifficulty}
        paceOptions={PACE_OPTIONS}
        isMusicMuted={isMusicMuted}
        isSfxMuted={isSfxMuted}
        playtestMode={playtestMode}
        unlockAllLevels={unlockAllLevels}
        backupFeedback={backupFeedback}
        readyQuestCount={readyQuestCount}
        onOpenQuests={() => setIsQuestsOpen(true)}
        onSelectDifficulty={onSelectDifficulty}
        onStartPlayableShift={onStartPlayableShift}
        onOpenServiceMap={onOpenServiceMap}
        onOpenStudyHub={onOpenStudyHub}
        onToggleMusicMute={onToggleMusicMute}
        onToggleSfxMute={onToggleSfxMute}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenPlaytest={() => setIsPlaytestOpen(true)}
      />

      {/* Shared Audio & Save Settings Modal (Desktop & Mobile) */}
      {isSettingsOpen && (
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
            setIsSettingsOpen(false);
            setIsPlaytestOpen(true);
          }}
          onStartConfirmReset={() => setConfirmingReset(true)}
          onCancelConfirmReset={() => setConfirmingReset(false)}
          onConfirmReset={() => {
            onResetProgress();
            setConfirmingReset(false);
            setIsSettingsOpen(false);
          }}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      {/* Playtest / Debug Settings & Viewers Modal (Desktop & Mobile) */}
      {isPlaytestOpen && (
        <MainMenuPlaytestModal
          playableLevel={playableLevel}
          playtestMode={playtestMode}
          unlockAllLevels={unlockAllLevels}
          onTogglePlaytestMode={onTogglePlaytestMode}
          onLaunchPlaytestShift={onLaunchPlaytestShift}
          onToggleUnlockAll={onToggleUnlockAll}
          onOpenPlaytestStudio={onOpenPlaytestStudio}
          onOpenRoomLookLab={onOpenRoomLookLab}
          onClose={() => setIsPlaytestOpen(false)}
        />
      )}

      <QuestsModal
        isOpen={isQuestsOpen}
        progress={progress}
        onUpdateProgress={onUpdateProgress}
        onClose={() => setIsQuestsOpen(false)}
      />
    </div>
  );
};
