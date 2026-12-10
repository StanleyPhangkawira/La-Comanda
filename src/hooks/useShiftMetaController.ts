import React, { useCallback, useEffect, useState } from 'react';
import { isCounterBarSlot } from '../engine/counterBarLogic';
import { createBadgeFloatingPopup } from '../engine/floatingPopups';
import { FloorSimState } from '../engine/floorSimHelpers';
import { applyShiftObjectiveDelta } from '../engine/shiftObjectives';
import {
  PlayerProgressState,
  ShiftObjectiveState,
  ShiftQuestEventDelta,
} from '../types/game';
import {
  applyShiftEventsToQuests,
  consumeCalmBell,
  spendRevealToken,
} from '../utils/progressStorage';
import { soundFX } from '../utils/sound';

export interface UseShiftMetaControllerParams {
  progress: PlayerProgressState;
  setProgress: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  showServerIntro: boolean;
  isTutorialOpen: boolean;
  floorState: FloorSimState;
  floorStateRef: React.RefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState, forceDiscrete?: boolean) => void;
  onAddScore: (delta: number) => void;
  onAddTips: (delta: number) => void;
}

/**
 * Coordinates in-level shift objectives, global quest telemetry, Calm Bell (+1♥),
 * and Reveal Token consumption cleanly outside `useCampaignShiftController`.
 */
export function useShiftMetaController(params: UseShiftMetaControllerParams) {
  const {
    progress,
    setProgress,
    shiftStatus,
    showServerIntro,
    isTutorialOpen,
    floorState,
    floorStateRef,
    commitFloorState,
    onAddScore,
    onAddTips,
  } = params;

  const [shiftObjective, setShiftObjective] = useState<ShiftObjectiveState | null>(null);
  const [gameOverReason, setGameOverReason] = useState<'ANGRY_GUESTS' | 'OBJECTIVE_FAILED'>('ANGRY_GUESTS');
  const [calmBellUsedThisShift, setCalmBellUsedThisShift] = useState<boolean>(false);

  const getObjectiveLiveContext = useCallback(() => {
    const cur = floorStateRef.current;
    const decoratable = cur.slots.filter((s) => !s.isLocked && !isCounterBarSlot(s));
    return {
      angryDepartures: cur.angryDepartures,
      unlockedTableCount: decoratable.length,
      decoratedUnlockedTableCount: decoratable.filter((s) => s.isDecorated).length,
      actionChainCount: cur.actionChain.count,
    };
  }, [floorStateRef]);

  const handleEmitQuestEvents = useCallback(
    (delta: ShiftQuestEventDelta) => {
      setShiftObjective((prevObj) =>
        applyShiftObjectiveDelta(prevObj, delta, null, getObjectiveLiveContext())
      );
      setProgress((prevProg) => applyShiftEventsToQuests(prevProg, delta));
    },
    [getObjectiveLiveContext, setProgress]
  );

  const handleObjectiveAnswerOutcome = useCallback(
    (isCorrect: boolean) => {
      setShiftObjective((prevObj) =>
        applyShiftObjectiveDelta(
          prevObj,
          {},
          isCorrect ? 'CORRECT' : 'WRONG',
          getObjectiveLiveContext()
        )
      );
    },
    [getObjectiveLiveContext]
  );

  // Sync continuous floor-driven objectives (FANCY, FLAWLESS_HOST & CHAIN_MASTER)
  useEffect(() => {
    if (
      !shiftObjective ||
      (shiftObjective.def.kind !== 'FANCY' &&
        shiftObjective.def.kind !== 'FLAWLESS_HOST' &&
        shiftObjective.def.kind !== 'CHAIN_MASTER')
    ) {
      return;
    }
    setShiftObjective((prevObj) =>
      applyShiftObjectiveDelta(prevObj, {}, null, getObjectiveLiveContext())
    );
  }, [
    floorState.slots,
    floorState.angryDepartures,
    floorState.actionChain.count,
    floorState.actionChain.type,
    shiftObjective?.def.kind,
    getObjectiveLiveContext,
  ]);

  // Pay out completion bonus once when an in-level objective finishes mid-shift
  useEffect(() => {
    if (!shiftObjective || !shiftObjective.completed || shiftObjective.bonusAwarded) return;
    setShiftObjective((prev) => (prev ? { ...prev, bonusAwarded: true } : prev));
    const bonus = shiftObjective.def.cashBonus;
    onAddScore(bonus);
    onAddTips(bonus);
    soundFX.playColorSeatMatch();
    soundFX.playChaChing();
    const cur = floorStateRef.current;
    commitFloorState(
      {
        ...cur,
        shiftCash: (cur.shiftCash ?? 0) + bonus,
        floatingPopups: [
          ...cur.floatingPopups,
          createBadgeFloatingPopup(cur.server.x, cur.server.y - 54, 'star', `+$${bonus}`, 'gold'),
        ],
      },
      true
    );
  }, [shiftObjective, onAddScore, onAddTips, floorStateRef, commitFloorState]);

  const handleSpendRevealToken = useCallback((): boolean => {
    if ((progress.revealTokens || 0) <= 0) return false;
    setProgress((prev) => spendRevealToken(prev));
    return true;
  }, [progress.revealTokens, setProgress]);

  const handleUseCalmBell = useCallback(() => {
    const cur = floorStateRef.current;
    if (
      shiftStatus !== 'PLAYING' ||
      showServerIntro ||
      isTutorialOpen ||
      cur.startingPeriodSec > 0 ||
      calmBellUsedThisShift ||
      (progress.boosters.calm_bell || 0) <= 0
    ) {
      return;
    }
    setCalmBellUsedThisShift(true);
    setProgress((prev) => consumeCalmBell(prev));
    soundFX.playRestaurantOpenBell();

    const newPopups = [...cur.floatingPopups];
    const nextWaiting = cur.waitingQueue.map((p, idx) => {
      newPopups.push(createBadgeFloatingPopup(80, 180 + idx * 55, 'heart', '+1', 'heart'));
      return {
        ...p,
        hearts: Math.min(p.maxHearts, p.hearts + 1),
        happyTimerSec: 1.0,
      };
    });
    const nextSlots = cur.slots.map((s) => {
      if (s.state !== 'OCCUPIED' || !s.party || s.party.phase === 'CELEBRATING_PAYMENT') return s;
      newPopups.push(createBadgeFloatingPopup(s.x, s.y - 38, 'heart', '+1', 'heart'));
      return {
        ...s,
        party: {
          ...s.party,
          hearts: Math.min(s.party.maxHearts, s.party.hearts + 1),
          happyTimerSec: 1.0,
        },
      };
    });
    const nextPhone = cur.activePhoneCall
      ? {
          ...cur.activePhoneCall,
          hearts: Math.min(cur.activePhoneCall.maxHearts, cur.activePhoneCall.hearts + 1),
        }
      : null;

    commitFloorState(
      {
        ...cur,
        waitingQueue: nextWaiting,
        slots: nextSlots,
        activePhoneCall: nextPhone,
        floatingPopups: newPopups,
      },
      true
    );
  }, [
    floorStateRef,
    shiftStatus,
    showServerIntro,
    isTutorialOpen,
    calmBellUsedThisShift,
    progress.boosters.calm_bell,
    setProgress,
    commitFloorState,
  ]);

  return {
    shiftObjective,
    setShiftObjective,
    gameOverReason,
    setGameOverReason,
    calmBellUsedThisShift,
    setCalmBellUsedThisShift,
    handleEmitQuestEvents,
    handleObjectiveAnswerOutcome,
    handleSpendRevealToken,
    handleUseCalmBell,
  };
}
