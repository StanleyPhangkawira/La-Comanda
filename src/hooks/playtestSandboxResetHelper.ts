import React from 'react';
import { getCourseCampaignLevels } from '../courses/courseRegistry';
import { getDifficultyProfile } from '../data/curriculum';
import {
  LEVELS_PER_WORLD,
  clampCampaignLevel,
  getLevelInWorld,
  getWorldForLevel,
} from '../data/curriculum/worldScale';
import { createSeededRng } from '../engine/tableProgression';
import { getStationUnlocksForLevel } from '../engine/worldMechanics';
import { FloorSimState, PODIUM_RECHARGE_SEC, PendingPartySpec } from '../engine/floorSimHelpers';
import { ShiftSessionTracker, createShiftSessionTracker } from '../engine/shiftSession';
import type { ResolvedUpgradeEffects } from '../utils/progressStorage';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';
import type { RoomEditorStore } from '../state/editor/roomEditorStore';
import { buildPlaytestResetState } from './playtestResetBuilder';
import type { DioramaRoomSize } from '../components/diorama2d/dioramaPerspective';
import type { StudioRenderer } from '../components/diorama2d/viewer/dioramaViewerFixtures';
import type { CustomerParty, LevelConfig, StarDifficulty } from '../types/game';

/** Resolves a valid LevelConfig for any 1..384 levelNumber, gracefully handling transitional 120-level data. */
function resolvePlaytestLevelConfig(levelNumber: number): LevelConfig {
  const levels = getCourseCampaignLevels();
  const clamped = clampCampaignLevel(levelNumber);
  const direct = levels.find((l) => l.levelNumber === clamped);
  if (direct) return direct;

  const targetWorld = getWorldForLevel(clamped);
  const worldSlice = levels.filter((l) => l.sector === targetWorld);
  if (worldSlice.length > 0) {
    const ratio = (getLevelInWorld(clamped) - 1) / Math.max(1, LEVELS_PER_WORLD - 1);
    const localIdx = Math.min(worldSlice.length - 1, Math.round(ratio * (worldSlice.length - 1)));
    return worldSlice[localIdx];
  }

  const fallbackIdx = Math.min(levels.length - 1, Math.max(0, clamped - 1));
  return levels[fallbackIdx] ?? levels[0];
}

/** Derives level config, heart loss interval, and station unlock flags for Playtest Studio. */
export function derivePlaytestSandboxFlags(params: {
  levelNumber: number;
  showAllStations: boolean;
  upgradeEffects: ResolvedUpgradeEffects;
}) {
  const { levelNumber, showAllStations, upgradeEffects } = params;
  const clampedLevel = clampCampaignLevel(levelNumber);
  const selectedDifficulty: StarDifficulty = 2;
  const playtestLevelConfig: LevelConfig = resolvePlaytestLevelConfig(clampedLevel);
  const difficultyProfile = getDifficultyProfile(playtestLevelConfig, selectedDifficulty);
  const activeHeartIntervalSec = Math.max(
    5,
    difficultyProfile.heartLossSeconds + upgradeEffects.extraHeartIntervalSec
  );
  const unlocks = getStationUnlocksForLevel(
    clampedLevel,
    false,
    upgradeEffects.coolerUnlockedFromStart
  );

  return {
    selectedDifficulty,
    playtestLevelConfig,
    difficultyProfile,
    activeHeartIntervalSec,
    hasElectricityPanel: showAllStations || unlocks.hasElectricityPanel,
    hasPhoneOrders: showAllStations || unlocks.hasPhoneOrders,
    hasDrinkCooler: showAllStations || unlocks.hasDrinkCooler,
    hasPodium: showAllStations || unlocks.hasPodium,
    hasVinylPlayer: showAllStations || unlocks.hasVinylPlayer,
    hasDessertStand: showAllStations || unlocks.hasDessertStand,
    hasTapasStand: showAllStations || unlocks.hasTapasStand,
  };
}

export interface ExecutePlaytestSandboxResetParams {
  effectiveRoomSize: DioramaRoomSize;
  customLayoutRef?: React.MutableRefObject<CustomRoomLayout | null>;
  customizationExtraRef?: React.MutableRefObject<RoomCustomizationExtra | null>;
  editorStore?: RoomEditorStore;
  stageInWorld: number;
  worldNumber: number;
  isExperimental: boolean;
  levelNumber: number;
  playtestLevelConfig: LevelConfig;
  difficultyTargetWeight: number;
  activeHeartIntervalSec: number;
  createWaitingParty: (
    spec: PendingPartySpec,
    levelToUse: LevelConfig,
    sessionToUse: null,
    heartIntervalSec: number,
    rng: () => number
  ) => CustomerParty;
  onResetRoomLayout: (size: DioramaRoomSize) => void;
  onResetCustomization?: () => void;
}

/**
 * Performs a clean world/stage-switch or Reset-Floor teardown & rebuild:
 * resets room layout, resets `customizationExtra`, clears `editorStore` undo/redo history,
 * syncs sandbox refs before building initial floor state, and creates a fresh shift tracker.
 */
export function executePlaytestSandboxReset(params: ExecutePlaytestSandboxResetParams): {
  freshState: FloorSimState;
  rng: () => number;
  tracker: ShiftSessionTracker;
} {
  const {
    effectiveRoomSize,
    customLayoutRef,
    customizationExtraRef,
    editorStore,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    playtestLevelConfig,
    difficultyTargetWeight,
    activeHeartIntervalSec,
    createWaitingParty,
    onResetRoomLayout,
    onResetCustomization,
  } = params;

  onResetRoomLayout(effectiveRoomSize);
  onResetCustomization?.();
  editorStore?.resetExtra({ skipUndo: true });
  editorStore?.clearHistory();

  if (customLayoutRef && editorStore) {
    customLayoutRef.current = editorStore.getLayout();
  }
  if (customizationExtraRef && editorStore) {
    customizationExtraRef.current = editorStore.getExtra();
  }

  const seed = 700 + levelNumber * 17 + (effectiveRoomSize === 'EXPANDED' ? 99 : 0);
  const rng = createSeededRng(seed);
  const tracker = createShiftSessionTracker(
    playtestLevelConfig,
    28,
    null,
    difficultyTargetWeight,
    null
  );

  const freshState = buildPlaytestResetState({
    effectiveRoomSize,
    customLayout: customLayoutRef?.current ?? null,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    playtestLevelConfig,
    activeHeartIntervalSec,
    rng,
    createWaitingParty,
  });

  return { freshState, rng, tracker };
}

/** Builds the contextual top status whisper banner for Playtest Studio simulation mode. */
export function buildPlaytestHintText(params: {
  renderer: StudioRenderer;
  allowOrbitInspect: boolean;
  floorState: FloorSimState;
  isStylistArmed: boolean;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
}): string | null {
  const {
    renderer,
    allowOrbitInspect,
    floorState,
    isStylistArmed,
    isDrinkArmed,
    isDessertArmed,
    isTapasArmed,
  } = params;
  if (renderer === 'THREE_D' && allowOrbitInspect) {
    return '3D Orbit Active — Drag to rotate, scroll to zoom, or toggle Cam: Locked to interact';
  }
  if (floorState.electricityOutage) {
    return 'Power Outage — Click the Breaker Panel to restore power';
  }
  if (isStylistArmed) return 'Stylist Armed — Click or drag onto any empty table to decorate';
  if (isDrinkArmed || floorState.server.carryingDrink) {
    return 'Drink Armed — Click or drag onto any guest or waiting party';
  }
  if (isDessertArmed || floorState.server.carryingDessert) {
    return 'Dessert Armed — Click or drag onto a table craving dessert';
  }
  if (isTapasArmed || floorState.server.carryingTapas) {
    return 'Tapas Armed — Click or drag onto a table craving tapas';
  }
  if (floorState.server.heldTrays.some((t) => t.targetType === 'PACKAGING')) {
    return 'Takeout Tray Held — Click the Packaging Table to wrap & collect';
  }
  if (floorState.server.heldTrays.length > 0) {
    return `Holding ${floorState.server.heldTrays.map((t) => `T${t.tableNumber}`).join(', ')} — Click matching table to serve`;
  }
  return null;
}

/** Computes Playtest cooldown gauges and completion metrics for the HUD. */
export function computePlaytestProgressMetrics(params: {
  floorState: FloorSimState;
  drinkCooldownSec: number;
  ptScore: number;
  expertScore: number;
}) {
  const { floorState, drinkCooldownSec, ptScore, expertScore } = params;
  const coolerCooldownProgress = floorState.coolerReady
    ? 100
    : Math.max(
        0,
        Math.min(100, ((drinkCooldownSec - floorState.coolerCooldownSec) / Math.max(0.5, drinkCooldownSec)) * 100)
      );
  const podiumCooldownProgress = floorState.podiumReady
    ? 100
    : Math.max(0, Math.min(100, ((PODIUM_RECHARGE_SEC - floorState.podiumCooldownSec) / PODIUM_RECHARGE_SEC) * 100));
  return {
    coolerCooldownProgress,
    podiumCooldownProgress,
    expertScore,
    isExpertAchieved: ptScore >= expertScore,
    expertProgressPct: Math.min(100, Math.round((ptScore / Math.max(1, expertScore)) * 100)),
    hasIncomingCustomers: floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0,
  };
}
