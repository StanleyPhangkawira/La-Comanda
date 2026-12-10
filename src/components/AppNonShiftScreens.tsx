import React, { Suspense, lazy } from 'react';
import { CourseId } from '../courses/activeCourse';
import { getCourseCampaignLevels } from '../courses/courseRegistry';
import { isWorldUnlocked, resetProgressState } from '../utils/progressStorage';
import {
  BistroUpgradeId,
  CustomPracticeSession,
  GameScreen,
  LevelConfig,
  PlayerProgressState,
  StarDifficulty,
  StudyHubTab,
} from '../types/game';
import { MainMenuView } from './MainMenuView';
const ServiceMapView = lazy(() =>
  import('./ServiceMapView').then((m) => ({ default: m.ServiceMapView }))
);
const StudyShopHubView = lazy(() =>
  import('./StudyShopHubView').then((m) => ({ default: m.StudyShopHubView }))
);
const PlaytestStudioView = lazy(() =>
  import('./PlaytestStudioView').then((m) => ({ default: m.PlaytestStudioView }))
);
const RoomLookLabView = lazy(() =>
  import('./diorama3d/lookLab/RoomLookLabView').then((m) => ({ default: m.RoomLookLabView }))
);

const LazyScreenFallback = <div className="fixed inset-0 bg-[#2C1E16]" />;

export interface AppNonShiftScreensProps {
  activeCourse: CourseId;
  onSelectCourse: (courseId: CourseId) => void;
  screen: Exclude<GameScreen, 'PLAYING'>;
  progress: PlayerProgressState;
  setProgress: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
  currentLevel: LevelConfig;
  setCurrentLevel: React.Dispatch<React.SetStateAction<LevelConfig>>;
  selectedDifficulty: StarDifficulty;
  setSelectedDifficulty: React.Dispatch<React.SetStateAction<StarDifficulty>>;
  setCustomSession: React.Dispatch<React.SetStateAction<CustomPracticeSession | null>>;
  studyHubTab: StudyHubTab;
  setStudyHubTab: React.Dispatch<React.SetStateAction<StudyHubTab>>;
  onPurchaseUpgrade: (upgradeId: BistroUpgradeId) => void;
  onSetActiveUpgradeLevel: (upgradeId: BistroUpgradeId, level: number) => void;
  startNewShift: (
    level: LevelConfig,
    session: CustomPracticeSession | null,
    difficulty: StarDifficulty,
    options?: {
      showEntryIntro?: boolean;
      withTransition?: boolean;
      transitionLabel?: string;
    }
  ) => void;
  navigateWithTransition: (
    target: GameScreen,
    options?: { label?: string; studyTab?: StudyHubTab; showLoader?: boolean }
  ) => void;
  audio: {
    isMusicMuted: boolean;
    isSfxMuted: boolean;
    musicVolume: number;
    sfxVolume: number;
    toggleMusicMute: () => void;
    toggleSfxMute: () => void;
    handleChangeMusicVolume: (val: number) => void;
    handleChangeSfxVolume: (val: number) => void;
  };
  playtest: {
    unlockAllLevels: boolean;
    handleToggleUnlockAll: () => void;
    playtestMode: boolean;
    handleTogglePlaytestMode: () => void;
    enablePlaytestMode: () => void;
  };
}

export const AppNonShiftScreens: React.FC<AppNonShiftScreensProps> = ({
  activeCourse,
  onSelectCourse,
  screen,
  progress,
  setProgress,
  currentLevel,
  setCurrentLevel,
  selectedDifficulty,
  setSelectedDifficulty,
  setCustomSession,
  studyHubTab,
  setStudyHubTab,
  onPurchaseUpgrade,
  onSetActiveUpgradeLevel,
  startNewShift,
  navigateWithTransition,
  audio,
  playtest,
}) => {
  if (screen === 'MAIN_MENU') {
    const isNextWorldLocked =
      !playtest.unlockAllLevels && !isWorldUnlocked(currentLevel.sector, progress.starsByShift);
    const courseLevels = getCourseCampaignLevels(activeCourse);
    const playableLevel = isNextWorldLocked ? courseLevels[0] : currentLevel;

    return (
      <MainMenuView
        activeCourse={activeCourse}
        onSelectCourse={onSelectCourse}
        progress={progress}
        onUpdateProgress={setProgress}
        playableLevel={playableLevel}
        selectedDifficulty={selectedDifficulty}
        onSelectDifficulty={setSelectedDifficulty}
        onStartPlayableShift={() => {
          setCustomSession(null);
          setCurrentLevel(playableLevel);
          startNewShift(playableLevel, null, selectedDifficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: `Opening Shift ${playableLevel.levelNumber}...`,
          });
        }}
        onOpenServiceMap={() =>
          navigateWithTransition('SERVICE_MAP', { label: 'Opening Service Map...', showLoader: false })
        }
        onOpenStudyHub={(tab) =>
          navigateWithTransition('STUDY_HUB', {
            studyTab: tab,
            label: tab === 'SHOP' ? 'Opening Bistro Shop...' : 'Opening Study & Shop...',
            showLoader: false,
          })
        }
        onResetProgress={() => {
          const fresh = resetProgressState();
          setProgress(fresh);
          setCurrentLevel(getCourseCampaignLevels(activeCourse)[0]);
          setSelectedDifficulty(1);
        }}
        onImportProgress={(imported) => {
          setProgress(imported);
          const targetIdx = Math.max(
            0,
            Math.min(getCourseCampaignLevels(activeCourse).length - 1, imported.lastShiftNumber - 1)
          );
          setCurrentLevel(getCourseCampaignLevels(activeCourse)[targetIdx]);
          setSelectedDifficulty(imported.preferredDifficulty);
        }}
        isMusicMuted={audio.isMusicMuted}
        isSfxMuted={audio.isSfxMuted}
        musicVolume={audio.musicVolume}
        sfxVolume={audio.sfxVolume}
        onToggleMusicMute={audio.toggleMusicMute}
        onToggleSfxMute={audio.toggleSfxMute}
        onChangeMusicVolume={audio.handleChangeMusicVolume}
        onChangeSfxVolume={audio.handleChangeSfxVolume}
        unlockAllLevels={playtest.unlockAllLevels}
        onToggleUnlockAll={playtest.handleToggleUnlockAll}
        playtestMode={playtest.playtestMode}
        onTogglePlaytestMode={playtest.handleTogglePlaytestMode}
        onLaunchPlaytestShift={() => {
          playtest.enablePlaytestMode();
          setCustomSession(null);
          setCurrentLevel(playableLevel);
          startNewShift(playableLevel, null, selectedDifficulty, {
            showEntryIntro: false,
            withTransition: true,
            transitionLabel: `Playtesting Shift ${playableLevel.levelNumber}...`,
          });
        }}
        onOpenPlaytestStudio={() =>
          navigateWithTransition('PLAYTEST_STUDIO', { showLoader: false })
        }
        onOpenRoomLookLab={() =>
          navigateWithTransition('ROOM_LOOK_LAB', { showLoader: false })
        }
      />
    );
  }

  if (screen === 'ROOM_LOOK_LAB') {
    return (
      <Suspense fallback={LazyScreenFallback}>
        <RoomLookLabView
          onBack={() => navigateWithTransition('MAIN_MENU', { showLoader: false })}
        />
      </Suspense>
    );
  }

  if (screen === 'PLAYTEST_STUDIO') {
    return (
      <Suspense fallback={LazyScreenFallback}>
        <PlaytestStudioView
          onBack={() => navigateWithTransition('MAIN_MENU', { showLoader: false })}
          onOpenRoomLookLab={() =>
            navigateWithTransition('ROOM_LOOK_LAB', { showLoader: false })
          }
        />
      </Suspense>
    );
  }

  if (screen === 'SERVICE_MAP') {
    return (
      <Suspense fallback={LazyScreenFallback}>
        <ServiceMapView
          starsByShift={progress.starsByShift}
          tips={progress.tips}
          progress={progress}
          onUpdateProgress={setProgress}
          bestScoresByShift={progress.bestScoresByShift}
          expertShifts={progress.expertShifts}
          currentLevelNumber={currentLevel.levelNumber}
          preferredDifficulty={selectedDifficulty}
          unlockAllLevels={playtest.unlockAllLevels}
          onBack={() =>
            navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...', showLoader: false })
          }
          onSelectLevel={(lvl, difficulty) => {
            setCustomSession(null);
            setCurrentLevel(lvl);
            startNewShift(lvl, null, difficulty, {
              showEntryIntro: true,
              withTransition: true,
              transitionLabel: `Opening Shift ${lvl.levelNumber}...`,
            });
          }}
        />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={LazyScreenFallback}>
      <StudyShopHubView
      progress={progress}
      onUpdateProgress={setProgress}
      currentLevelNumber={currentLevel.levelNumber}
      activeTab={studyHubTab}
      setActiveTab={setStudyHubTab}
      onPurchaseUpgrade={onPurchaseUpgrade}
      onSetActiveUpgradeLevel={onSetActiveUpgradeLevel}
      onBack={() => navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...' })}
      onSelectTopicDrill={(topic, difficulty, inputMode) => {
        const nextSession: CustomPracticeSession = { kind: 'TOPIC', topic, difficulty, inputMode };
        setCustomSession(nextSession);
        startNewShift(currentLevel, nextSession, difficulty, {
          showEntryIntro: true,
          withTransition: true,
          transitionLabel: `Opening Topic ${topic.topicNumber}...`,
        });
      }}
      onSelectStepDrill={(step, difficulty, inputMode) => {
        const nextSession: CustomPracticeSession = { kind: 'RECIPE', step, difficulty, inputMode };
        setCustomSession(nextSession);
        startNewShift(currentLevel, nextSession, difficulty, {
          showEntryIntro: true,
          withTransition: true,
          transitionLabel: `Opening Recipe #${step.stepNumber}...`,
        });
      }}
      onStartAlmanacDrill={(wordIds, inputMode, difficulty, title, subtitle) => {
        const nextSession: CustomPracticeSession = {
          kind: 'ALMANAC',
          title,
          subtitle,
          wordIds,
          inputMode,
          difficulty,
        };
        setCustomSession(nextSession);
        startNewShift(currentLevel, nextSession, difficulty, {
          showEntryIntro: true,
          withTransition: true,
          transitionLabel: 'Starting Almanac Drill...',
        });
      }}
      />
    </Suspense>
  );
};
