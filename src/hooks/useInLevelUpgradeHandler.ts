import React, { useCallback } from 'react';
import { getWorldForLevel } from '../data/curriculum/worldScale';
import { createBadgeFloatingPopup } from '../engine/floatingPopups';
import { FloorSimState } from '../engine/floorSimHelpers';
import { applyInLevelUpgradePurchase } from '../engine/inLevelUpgrades';
import { getDioramaStationCoords } from '../components/diorama2d/scene/dioramaStationCoords';
import { FloorRoomSize } from '../components/floor/floorCoords';
import { InLevelUpgradeAction, ShiftQuestEventDelta } from '../types/game';
import { soundFX } from '../utils/sound';

export interface UseInLevelUpgradeHandlerParams {
  floorStateRef: React.RefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState, forceDiscrete?: boolean) => void;
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  isTutorialOpen: boolean;
  showServerIntro: boolean;
  levelNumber: number;
  roomSize: FloorRoomSize;
  onEmitQuestEvents?: (delta: ShiftQuestEventDelta) => void;
}

/**
 * Handles purchasing in-level shift upgrades (tables, size expansions, pass slots,
 * chef speed, and station cooldown tiers) using current shift cash only.
 */
export function useInLevelUpgradeHandler(params: UseInLevelUpgradeHandlerParams) {
  const {
    floorStateRef,
    commitFloorState,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    levelNumber,
    roomSize,
    onEmitQuestEvents,
  } = params;

  return useCallback(
    (action: InLevelUpgradeAction) => {
      const prev = floorStateRef.current;
      if (
        shiftStatus !== 'PLAYING' ||
        isTutorialOpen ||
        showServerIntro ||
        prev.startingPeriodSec > 0
      ) {
        return;
      }
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }

      const worldNumber = getWorldForLevel(levelNumber);
      const res = applyInLevelUpgradePurchase(prev, action, worldNumber);
      if (!res.purchased) {
        soundFX.playWrongPenalty();
        return;
      }

      soundFX.playColorSeatMatch();
      const coords = getDioramaStationCoords(roomSize);
      let px = res.x;
      let py = res.y;
      if (px === undefined || py === undefined) {
        if (action.type === 'UNLOCK_PASS_SLOT') {
          const idx = Math.max(
            0,
            Math.min(3, (res.nextState.inLevelUpgrades?.unlockedPassSlots ?? 4) - 1)
          );
          px = coords.passSlotCenterX;
          py = coords.passSlotYs[idx] ?? coords.passTopY + 80;
        } else if (action.type === 'CHEF_SPEED') {
          px = coords.stoveX;
          py = coords.stoveY;
        } else if (action.type === 'UPGRADE_COOLER_CD') {
          px = coords.coolerX;
          py = coords.coolerY;
        } else if (action.type === 'UPGRADE_PODIUM_CD') {
          px = coords.podiumX;
          py = coords.podiumY;
        } else if (action.type === 'UPGRADE_VINYL_CD') {
          px = coords.vinylX;
          py = coords.vinylY;
        } else {
          px = coords.passSlotCenterX;
          py = coords.passTopY;
        }
      }

      const popupYOffset = action.type === 'UNLOCK_TABLE' ? 92 : 46;
      const popup = createBadgeFloatingPopup(
        px,
        py - popupYOffset,
        'none',
        `-$${res.cost}`,
        'gold'
      );
      commitFloorState(
        {
          ...res.nextState,
          floatingPopups: [...res.nextState.floatingPopups, popup],
        },
        true
      );
      onEmitQuestEvents?.({ upgradesBought: 1 });
    },
    [
      floorStateRef,
      commitFloorState,
      shiftStatus,
      isTutorialOpen,
      showServerIntro,
      levelNumber,
      roomSize,
      onEmitQuestEvents,
    ]
  );
}
