/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { GameScreen, PlayerProgressState, StudyHubTab } from './types/game';
import { CourseId, useActiveCourse } from './courses/activeCourse';
import {
  ensureCourseLoaded,
  getCourseCampaignLevels,
  isCourseLoaded,
  switchActiveCourse,
  useCourseBundleVersion,
} from './courses/courseRegistry';
import { loadProgressState } from './utils/progressStorage';
import { usePlaytestShiftSettings } from './hooks/usePlaytestShiftSettings';
import { useScreenTransition } from './hooks/useScreenTransition';
import { useCampaignShiftController } from './hooks/useCampaignShiftController';
import { ShiftProvider } from './state/shift/ShiftProvider';
import { AppNonShiftScreens } from './components/AppNonShiftScreens';
import { ScreenTransitionOverlay } from './components/ScreenTransitionOverlay';
const loadPlayingShiftStage = () => import('./components/PlayingShiftStage');
const PlayingShiftStage = lazy(() =>
  loadPlayingShiftStage().then((m) => ({ default: m.PlayingShiftStage }))
);
import { useCloudHydration } from './firebase/FirebaseAuthContext';
import { useIsMobileViewport, useTransientScrollListener } from './utils/mobileViewport';

export default function App() {
  useTransientScrollListener();
  const isMobileViewport = useIsMobileViewport();
  const isMobileViewportRef = useRef<boolean>(isMobileViewport);
  useEffect(() => {
    isMobileViewportRef.current = isMobileViewport;
  }, [isMobileViewport]);

  const lastHydration = useCloudHydration();
  const [activeCourse] = useActiveCourse();
  const courseBundleVersion = useCourseBundleVersion();
  const [progress, setProgress] = useState<PlayerProgressState>(() => loadProgressState());
  const [screen, setScreen] = useState<GameScreen>('MAIN_MENU');
  const [studyHubTab, setStudyHubTab] = useState<StudyHubTab>('SHOP');
  const playtest = usePlaytestShiftSettings();
  const beforeNavigateRef = useRef<() => void>(() => {});

  const {
    transitionPhase,
    transitionLabel,
    transitionShowLoader,
    runBlackTransition,
    navigateWithTransition,
  } = useScreenTransition({
    screen,
    setScreen,
    setStudyHubTab,
    onBeforeNavigate: () => beforeNavigateRef.current(),
  });

  const campaign = useCampaignShiftController({
    progress,
    setProgress,
    screen,
    setScreen,
    playtest,
    isMobileViewport,
    isMobileViewportRef,
    beforeNavigateRef,
    runBlackTransition,
    navigateWithTransition,
  });

  // Apply cloud save hydration seamlessly when signing in or receiving updates from another device
  useEffect(() => {
    if (!lastHydration || lastHydration.courseId !== activeCourse) return;
    setProgress(lastHydration.state);
    if (screen !== 'PLAYING') {
      const nextLevels = getCourseCampaignLevels(activeCourse);
      const idx = Math.min(
        nextLevels.length - 1,
        Math.max(0, lastHydration.state.lastShiftNumber - 1)
      );
      campaign.setCurrentLevel(nextLevels[idx]);
      campaign.setSelectedDifficulty(lastHydration.state.preferredDifficulty);
    }
  }, [lastHydration, activeCourse]);

  const syncedCourseRef = useRef<CourseId>(activeCourse);
  const shiftPrefetchedRef = useRef(false);

  // React to ANY active course switch (Main Menu, Service Map/Study Hub pill, or Cloud Profile)
  // so progress, currentLevel, and difficulty never stay stuck on the previous language.
  useEffect(() => {
    if (!isCourseLoaded(activeCourse)) {
      void ensureCourseLoaded(activeCourse);
      return;
    }
    if (syncedCourseRef.current === activeCourse) return;
    syncedCourseRef.current = activeCourse;
    const nextProgress = loadProgressState(activeCourse);
    setProgress(nextProgress);
    const nextLevels = getCourseCampaignLevels(activeCourse);
    const idx = Math.min(nextLevels.length - 1, Math.max(0, nextProgress.lastShiftNumber - 1));
    campaign.setCustomSession(null);
    campaign.setCurrentLevel(nextLevels[idx]);
    campaign.setSelectedDifficulty(nextProgress.preferredDifficulty);
  }, [activeCourse, courseBundleVersion]);

  // Warm the lazy 3D shift chunk during browser idle time on menu screens so Start Shift is instant
  useEffect(() => {
    if (screen === 'PLAYING' || shiftPrefetchedRef.current) return;
    shiftPrefetchedRef.current = true;
    const prefetch = () => {
      void loadPlayingShiftStage();
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(prefetch, { timeout: 2000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetch, 900);
    return () => window.clearTimeout(timer);
  }, [screen]);

  const handleSelectCourse = async (nextCourse: CourseId) => {
    await switchActiveCourse(nextCourse);
  };

  return (
    <>
      {screen !== 'PLAYING' ? (
        <AppNonShiftScreens
          activeCourse={activeCourse}
          onSelectCourse={handleSelectCourse}
          screen={screen}
          progress={progress}
          setProgress={setProgress}
          currentLevel={campaign.currentLevel}
          setCurrentLevel={campaign.setCurrentLevel}
          selectedDifficulty={campaign.selectedDifficulty}
          setSelectedDifficulty={campaign.setSelectedDifficulty}
          setCustomSession={campaign.setCustomSession}
          studyHubTab={studyHubTab}
          setStudyHubTab={setStudyHubTab}
          onPurchaseUpgrade={campaign.handlePurchaseUpgrade}
          onSetActiveUpgradeLevel={campaign.handleSetActiveUpgradeLevel}
          startNewShift={campaign.startNewShift}
          navigateWithTransition={navigateWithTransition}
          audio={campaign.audio}
          playtest={playtest}
        />
      ) : (
        <ShiftProvider value={campaign.shiftContextValue}>
          <Suspense fallback={<div className="fixed inset-0 bg-[#2C1E16]" />}>
            <PlayingShiftStage {...campaign.playingStageProps} />
          </Suspense>
        </ShiftProvider>
      )}
      <ScreenTransitionOverlay
        phase={transitionPhase}
        label={transitionLabel}
        showLoader={transitionShowLoader}
      />
    </>
  );
}
