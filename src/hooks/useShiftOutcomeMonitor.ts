import React, { useEffect } from 'react';
import { getWorldForLevel } from '../data/curriculum/worldScale';
import { FloorSimState } from '../engine/floorSimHelpers';
import { finalizeShiftObjectiveOnShiftEnd } from '../engine/shiftObjectives';
import {
  CustomPracticeSession,
  GameScreen,
  LevelConfig,
  PlayerProgressState,
  ShiftObjectiveState,
  StarDifficulty,
} from '../types/game';
import {
  addBonusTips,
  applyShiftEventsToQuests,
  recordShiftClear,
} from '../utils/progressStorage';
import { soundFX } from '../utils/sound';

export interface UseShiftOutcomeMonitorParams {
  screen: GameScreen;
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  setShiftStatus: React.Dispatch<
    React.SetStateAction<'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER'>
  >;
  floorState: FloorSimState;
  selectedSlotIndex: number | null;
  setSelectedSlotIndex: React.Dispatch<React.SetStateAction<number | null>>;
  isPhoneMenuOpen: boolean;
  setIsPhoneMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  customSession: CustomPracticeSession | null;
  currentLevel: LevelConfig;
  selectedDifficulty: StarDifficulty;
  expertScore: number;
  wrongAnswersCount: number;
  isPracticeMode?: boolean;
  shiftObjective: ShiftObjectiveState | null;
  setShiftObjective: React.Dispatch<React.SetStateAction<ShiftObjectiveState | null>>;
  setGameOverReason: React.Dispatch<React.SetStateAction<'ANGRY_GUESTS' | 'OBJECTIVE_FAILED'>>;
  prevAngryCountRef: React.MutableRefObject<number>;
  victoryRecordedRef: React.MutableRefObject<boolean>;
  scoreRef: React.MutableRefObject<number>;
  tipsEarnedRef: React.MutableRefObject<number>;
  setCombo: React.Dispatch<React.SetStateAction<number>>;
  setProgress: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
}

/**
 * Monitors angry departures, objective pass/fail on shift clear, victory quest recording,
 * tab visibility auto-pausing, and Esc/P pause shortcuts.
 */
export function useShiftOutcomeMonitor(params: UseShiftOutcomeMonitorParams): void {
  const {
    screen,
    shiftStatus,
    setShiftStatus,
    floorState,
    selectedSlotIndex,
    setSelectedSlotIndex,
    isPhoneMenuOpen,
    setIsPhoneMenuOpen,
    customSession,
    currentLevel,
    selectedDifficulty,
    expertScore,
    wrongAnswersCount,
    isPracticeMode = false,
    shiftObjective,
    setShiftObjective,
    setGameOverReason,
    prevAngryCountRef,
    victoryRecordedRef,
    scoreRef,
    tipsEarnedRef,
    setCombo,
    setProgress,
  } = params;

  useEffect(() => {
    if (screen !== 'PLAYING' || shiftStatus !== 'PLAYING') return;

    if (floorState.angryDepartures > prevAngryCountRef.current) {
      prevAngryCountRef.current = floorState.angryDepartures;
      soundFX.playCustomerPoof();
      soundFX.playBacklogStrike();
      setCombo(1);
    }

    if (floorState.angryDepartures >= 3) {
      soundFX.playShiftDefeat();
      setSelectedSlotIndex(null);
      setIsPhoneMenuOpen(false);
      setGameOverReason('ANGRY_GUESTS');
      setShiftStatus('GAME_OVER');
      return;
    }

    if (selectedSlotIndex !== null) {
      const slot = floorState.slots[selectedSlotIndex];
      const stillValid =
        slot?.state === 'OCCUPIED' &&
        slot.party?.phase === 'READY_TO_ORDER' &&
        slot.party.orderStatus === 'WAITING_ORDER';
      if (!stillValid) setSelectedSlotIndex(null);
    }

    if (isPhoneMenuOpen && floorState.activePhoneCall?.stage !== 'ANSWERED') {
      setIsPhoneMenuOpen(false);
    }

    const anyOccupied = floorState.slots.some((s) => s.state === 'OCCUPIED');
    const anyDirty = floorState.slots.some((s) => s.state === 'DIRTY');
    const allPassSlotsEmpty = floorState.passSlots.every((t) => t === null);
    const chefClear =
      !floorState.chef.activeOrder &&
      !floorState.chef.carryingOrder &&
      floorState.chef.orderQueue.length === 0;
    const phoneClear =
      floorState.pendingPhoneCalls === 0 &&
      !floorState.activePhoneCall &&
      !floorState.packagingSlot;

    if (
      !floorState.electricityOutage &&
      floorState.pendingParties.length === 0 &&
      floorState.waitingQueue.length === 0 &&
      !anyOccupied &&
      !anyDirty &&
      allPassSlotsEmpty &&
      chefClear &&
      phoneClear &&
      floorState.server.heldTrays.length === 0 &&
      floorState.angryDepartures < 3 &&
      !victoryRecordedRef.current
    ) {
      victoryRecordedRef.current = true;
      setSelectedSlotIndex(null);
      setIsPhoneMenuOpen(false);

      const objEnd = finalizeShiftObjectiveOnShiftEnd(
        shiftObjective,
        floorState.angryDepartures
      );
      if (objEnd.nextState && objEnd.nextState !== shiftObjective) {
        setShiftObjective(objEnd.nextState);
      }

      if (!objEnd.passed) {
        soundFX.playShiftDefeat();
        setGameOverReason('OBJECTIVE_FAILED');
        setShiftStatus('GAME_OVER');
        return;
      }

      soundFX.playShiftVictory();
      setShiftStatus('VICTORY');

      if (isPracticeMode) {
        return;
      }

      const finalScore = scoreRef.current;
      const finalTips = tipsEarnedRef.current;
      const achievedExpert = finalScore >= expertScore;

      if (!customSession) {
        setProgress((prev) => {
          const withClear = recordShiftClear(
            prev,
            currentLevel.levelNumber,
            selectedDifficulty,
            [],
            finalScore,
            finalTips,
            achievedExpert
          );
          return applyShiftEventsToQuests(withClear, {}, {
            levelNumber: currentLevel.levelNumber,
            worldNumber: getWorldForLevel(currentLevel.levelNumber),
            difficulty: selectedDifficulty,
            zeroMistakes: wrongAnswersCount === 0,
          });
        });
      } else {
        setProgress((prev) => {
          const withTips = finalTips > 0 ? addBonusTips(prev, finalTips) : prev;
          return applyShiftEventsToQuests(withTips, {}, {
            levelNumber: currentLevel.levelNumber,
            worldNumber: getWorldForLevel(currentLevel.levelNumber),
            difficulty: selectedDifficulty,
            zeroMistakes: wrongAnswersCount === 0,
          });
        });
      }
    }
  }, [
    screen,
    shiftStatus,
    floorState,
    selectedSlotIndex,
    isPhoneMenuOpen,
    customSession,
    currentLevel.levelNumber,
    selectedDifficulty,
    expertScore,
    wrongAnswersCount,
    isPracticeMode,
    shiftObjective,
    setShiftObjective,
    setGameOverReason,
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
    setCombo,
    setShiftStatus,
    setProgress,
    prevAngryCountRef,
    victoryRecordedRef,
    scoreRef,
    tipsEarnedRef,
  ]);

  // Auto-pause active shifts when switching browser tabs or mobile apps
  useEffect(() => {
    if (screen !== 'PLAYING' || shiftStatus !== 'PLAYING') return;

    const pauseIfActive = () => {
      setShiftStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev));
    };

    const handleVisibilityChange = () => {
      if (document.hidden) pauseIfActive();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('pause', pauseIfActive);
    window.addEventListener('pagehide', pauseIfActive);
    window.addEventListener('blur', pauseIfActive);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('pause', pauseIfActive);
      window.removeEventListener('pagehide', pauseIfActive);
      window.removeEventListener('blur', pauseIfActive);
    };
  }, [screen, shiftStatus, setShiftStatus]);

  // Global Esc / P pause shortcut during active shifts
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    if (shiftStatus !== 'PLAYING' && shiftStatus !== 'PAUSED') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      const isEsc = e.key === 'Escape';
      const isP = e.key === 'p' || e.key === 'P';
      if (!isEsc && !isP) return;

      if (shiftStatus === 'PLAYING' && (selectedSlotIndex !== null || isPhoneMenuOpen)) {
        return;
      }

      e.preventDefault();
      soundFX.playUiClick();
      setShiftStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev));
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen, shiftStatus, selectedSlotIndex, isPhoneMenuOpen, setShiftStatus]);
}
