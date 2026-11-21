import { TableSlot } from '../../types/game';
import {
  LevelFloorDiffSummary,
  buildInitialTableSlots,
} from '../../engine/tableProgression';
import { FloorRoomSize } from './floorCoords';

export interface ComputeFloorUpgradeFlagsParams {
  isStartingPeriod: boolean;
  startingPeriodSec: number;
  slots: TableSlot[];
  floorDiff: LevelFloorDiffSummary | null;
  levelNumber: number;
  stageInWorldOverride?: number;
  roomSize?: FloorRoomSize;
  hasPodium: boolean;
  hasVinylPlayer: boolean;
  hasTapasStand: boolean;
  hasElectricityPanel: boolean;
  hasPhoneOrders: boolean;
  stylistAvailable: boolean;
}

export interface FloorUpgradeVisualFlags {
  isOldStartingPhase: boolean;
  showingPrevLayout: boolean;
  displaySlots: TableSlot[];
  displayedLevelNumber: number;
  isCarpetUpgraded: boolean;
  isFurnitureUpgraded: boolean;
  isDecorUpgraded: boolean;
  isFloorUpgraded: boolean;
  displayedHasPodium: boolean;
  displayedHasVinylPlayer: boolean;
  displayedHasTapasStand: boolean;
  displayedHasElectricityPanel: boolean;
  displayedHasPhoneOrders: boolean;
  didCarpetUpgrade: boolean;
  didFurnitureUpgrade: boolean;
  didDecorUpgrade: boolean;
  didFloorUpgrade: boolean;
  didPodiumUnlock: boolean;
  didVinylUnlock: boolean;
  didStylistUnlock: boolean;
  didTapasUnlock: boolean;
  didPanelUnlock: boolean;
  didPhoneUnlock: boolean;
  effectiveStylistAvailable: boolean;
}

export function computeFloorUpgradeVisualFlags({
  isStartingPeriod,
  startingPeriodSec,
  slots,
  floorDiff,
  levelNumber,
  stageInWorldOverride,
  roomSize,
  hasPodium,
  hasVinylPlayer,
  hasTapasStand,
  hasElectricityPanel,
  hasPhoneOrders,
  stylistAvailable,
}: ComputeFloorUpgradeFlagsParams): FloorUpgradeVisualFlags {
  const pulseHalfStep = isStartingPeriod
    ? Math.min(5, Math.floor((3.0 - Math.min(3.0, startingPeriodSec)) / 0.5))
    : 1;
  const isOldStartingPhase = isStartingPeriod && pulseHalfStep % 2 === 0;
  const prevSlots =
    isStartingPeriod && floorDiff?.prevCapacities
      ? buildInitialTableSlots(
          floorDiff.prevCapacities,
          roomSize ? { roomSize } : undefined
        )
      : null;
  const showingPrevLayout = isOldStartingPhase && prevSlots !== null;
  const displaySlots = showingPrevLayout ? prevSlots : slots;

  const prevLevelNumber =
    floorDiff?.prevLevelNumber ?? (levelNumber > 1 ? levelNumber - 1 : null);
  const displayedLevelNumber =
    isOldStartingPhase && prevLevelNumber !== null ? prevLevelNumber : levelNumber;
  const currLevelInWorld =
    stageInWorldOverride ?? ((Math.max(1, levelNumber) - 1) % 10) + 1;
  const prevLevelInWorld =
    prevLevelNumber !== null
      ? ((Math.max(1, prevLevelNumber) - 1) % 10) + 1
      : currLevelInWorld;
  const displayedLevelInWorld =
    stageInWorldOverride ?? ((Math.max(1, displayedLevelNumber) - 1) % 10) + 1;

  const bypassLevelGate = stageInWorldOverride !== undefined;

  const isCarpetUpgraded = displayedLevelInWorld >= 3;
  const isFurnitureUpgraded = displayedLevelInWorld >= 4;
  const isDecorUpgraded = displayedLevelInWorld >= 5;
  const isFloorUpgraded = displayedLevelInWorld >= 7;
  const displayedHasPodium = hasPodium && (bypassLevelGate || displayedLevelNumber >= 26);
  const displayedHasVinylPlayer =
    hasVinylPlayer && (bypassLevelGate || displayedLevelNumber >= 34);
  const displayedHasTapasStand =
    hasTapasStand && (bypassLevelGate || displayedLevelNumber >= 55);
  const displayedHasElectricityPanel =
    hasElectricityPanel && (bypassLevelGate || displayedLevelNumber >= 5);
  const displayedHasPhoneOrders =
    hasPhoneOrders && (bypassLevelGate || displayedLevelNumber >= 7);

  const didCarpetUpgrade =
    isStartingPeriod && !isOldStartingPhase && prevLevelInWorld < 3 && currLevelInWorld >= 3;
  const didFurnitureUpgrade =
    isStartingPeriod && !isOldStartingPhase && prevLevelInWorld < 4 && currLevelInWorld >= 4;
  const didDecorUpgrade =
    isStartingPeriod && !isOldStartingPhase && prevLevelInWorld < 5 && currLevelInWorld >= 5;
  const didFloorUpgrade =
    isStartingPeriod && !isOldStartingPhase && prevLevelInWorld < 7 && currLevelInWorld >= 7;
  const didPodiumUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasPodium &&
    prevLevelNumber !== null &&
    prevLevelNumber < 26;
  const didVinylUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasVinylPlayer &&
    prevLevelNumber !== null &&
    prevLevelNumber < 34;
  const didStylistUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    stylistAvailable &&
    prevLevelNumber !== null &&
    prevLevelNumber < 47;
  const didTapasUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasTapasStand &&
    prevLevelNumber !== null &&
    prevLevelNumber < 55;
  const didPanelUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasElectricityPanel &&
    prevLevelNumber !== null &&
    prevLevelNumber < 5;
  const didPhoneUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasPhoneOrders &&
    prevLevelNumber !== null &&
    prevLevelNumber < 7;

  const effectiveStylistAvailable =
    stylistAvailable &&
    (bypassLevelGate || !isOldStartingPhase || displayedLevelNumber >= 47);

  return {
    isOldStartingPhase,
    showingPrevLayout,
    displaySlots,
    displayedLevelNumber,
    isCarpetUpgraded,
    isFurnitureUpgraded,
    isDecorUpgraded,
    isFloorUpgraded,
    displayedHasPodium,
    displayedHasVinylPlayer,
    displayedHasTapasStand,
    displayedHasElectricityPanel,
    displayedHasPhoneOrders,
    didCarpetUpgrade,
    didFurnitureUpgrade,
    didDecorUpgrade,
    didFloorUpgrade,
    didPodiumUnlock,
    didVinylUnlock,
    didStylistUnlock,
    didTapasUnlock,
    didPanelUnlock,
    didPhoneUnlock,
    effectiveStylistAvailable,
  };
}
