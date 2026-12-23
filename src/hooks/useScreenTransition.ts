import { useCallback, useEffect, useRef, useState } from 'react';
import { ScreenTransitionPhase } from '../components/ScreenTransitionOverlay';
import { GameScreen, StudyHubTab } from '../types/game';
import { soundFX } from '../utils/sound';

interface UseScreenTransitionParams {
  screen: GameScreen;
  setScreen: (target: GameScreen) => void;
  setStudyHubTab: (tab: StudyHubTab) => void;
  onBeforeNavigate: () => void;
}

export function useScreenTransition({
  screen,
  setScreen,
  setStudyHubTab,
  onBeforeNavigate,
}: UseScreenTransitionParams) {
  const [transitionPhase, setTransitionPhase] = useState<ScreenTransitionPhase>('IDLE');
  const [transitionLabel, setTransitionLabel] = useState<string>('Heading to the bistro...');
  const [transitionShowLoader, setTransitionShowLoader] = useState<boolean>(false);
  const transitionTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const tid of transitionTimersRef.current) {
        window.clearTimeout(tid);
      }
      transitionTimersRef.current = [];
    };
  }, []);

  const runBlackTransition = useCallback(
    (
      label: string,
      onMidpoint: () => void,
      showLoader = false,
      waitForSceneReady = false
    ) => {
      for (const tid of transitionTimersRef.current) {
        window.clearTimeout(tid);
      }
      transitionTimersRef.current = [];
      setTransitionLabel(label);
      setTransitionShowLoader(showLoader);
      setTransitionPhase('FADING_IN');

      const t1 = window.setTimeout(() => {
        setTransitionPhase('HOLDING');
        let finished = false;
        let onReady: (() => void) | null = null;

        const beginFadeOut = () => {
          if (finished) return;
          finished = true;
          if (onReady) {
            window.removeEventListener('la-comanda-scene-ready', onReady);
            onReady = null;
          }
          setTransitionPhase('FADING_OUT');
          const t3 = window.setTimeout(() => {
            setTransitionPhase('IDLE');
          }, 210);
          transitionTimersRef.current.push(t3);
        };

        if (waitForSceneReady) {
          onReady = () => beginFadeOut();
          window.addEventListener('la-comanda-scene-ready', onReady, { once: true });
          const fallbackTimer = window.setTimeout(beginFadeOut, 4500);
          transitionTimersRef.current.push(fallbackTimer);
          onMidpoint();
        } else {
          onMidpoint();
          const t2 = window.setTimeout(beginFadeOut, showLoader ? 150 : 75);
          transitionTimersRef.current.push(t2);
        }
      }, 210);
      transitionTimersRef.current.push(t1);
    },
    []
  );

  const navigateWithTransition = useCallback(
    (
      targetScreen: GameScreen,
      options?: { studyTab?: StudyHubTab; label?: string; showLoader?: boolean }
    ) => {
      const defaultLabel =
        targetScreen === 'SERVICE_MAP'
          ? 'Opening Service Map...'
          : targetScreen === 'STUDY_HUB'
          ? options?.studyTab === 'SHOP'
            ? 'Opening Bistro Shop...'
            : 'Opening Study Hub...'
          : 'Returning to Main Menu...';
      const shouldShowLoader = options?.showLoader ?? screen === 'PLAYING';
      soundFX.playUiClick();
      runBlackTransition(
        options?.label || defaultLabel,
        () => {
          if (options?.studyTab) {
            setStudyHubTab(options.studyTab);
          }
          onBeforeNavigate();
          setScreen(targetScreen);
        },
        shouldShowLoader
      );
    },
    [runBlackTransition, screen, setStudyHubTab, onBeforeNavigate, setScreen]
  );

  return {
    transitionPhase,
    transitionLabel,
    transitionShowLoader,
    runBlackTransition,
    navigateWithTransition,
  };
}
