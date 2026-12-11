import { TableSlot } from '../../types/game';
import { getLevelInWorld } from '../../data/curriculum/worldScale';
import {
  LevelFloorDiffSummary,
  buildInitialTableSlots,
} from '../../engine/tableProgression';
import {
  getStationUnlocksForLevel,
  hasStylistForLevel,
} from '../../engine/worldMechanics';
import { FloorRoomSize } from './floorCoords';

export const DECOR_UPGRADE_BEATS = {
  carpet: 6,
  furniture: 11,
  decor: 17,
  floor: 23,
} as const;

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
  const prevLevelNumber =
    floorDiff?.prevLevelNumber ?? (levelNumber > 1 ? levelNumber - 1 : null);
  const prevSlots =
    isStartingPeriod && floorDiff?.prevCapacities
      ? buildInitialTableSlots(floorDiff.prevCapacities, {
          ...(roomSize ? { roomSize } : {}),
          ...(prevLevelNumber !== null ? { levelNumber: prevLevelNumber } : {}),
        })
      : null;
  const showingPrevLayout = isOldStartingPhase && prevSlots !== null;
  const displaySlots = showingPrevLayout ? prevSlots : slots;
  const displayedLevelNumber =
    isOldStartingPhase && prevLevelNumber !== null ? prevLevelNumber : levelNumber;
  const currLevelInWorld = stageInWorldOverride ?? getLevelInWorld(levelNumber);
  const prevLevelInWorld =
    prevLevelNumber !== null ? getLevelInWorld(prevLevelNumber) : currLevelInWorld;
  const displayedLevelInWorld =
    stageInWorldOverride ?? getLevelInWorld(displayedLevelNumber);

  const bypassLevelGate = stageInWorldOverride !== undefined;
  const displayedUnlocks = getStationUnlocksForLevel(displayedLevelNumber, false, false);
  const prevUnlocks =
    prevLevelNumber !== null
      ? getStationUnlocksForLevel(prevLevelNumber, false, false)
      : null;

  const isCarpetUpgraded = displayedLevelInWorld >= DECOR_UPGRADE_BEATS.carpet;
  const isFurnitureUpgraded = displayedLevelInWorld >= DECOR_UPGRADE_BEATS.furniture;
  const isDecorUpgraded = displayedLevelInWorld >= DECOR_UPGRADE_BEATS.decor;
  const isFloorUpgraded = displayedLevelInWorld >= DECOR_UPGRADE_BEATS.floor;
  const displayedHasPodium = hasPodium && (bypassLevelGate || displayedUnlocks.hasPodium);
  const displayedHasVinylPlayer =
    hasVinylPlayer && (bypassLevelGate || displayedUnlocks.hasVinylPlayer);
  const displayedHasTapasStand =
    hasTapasStand && (bypassLevelGate || displayedUnlocks.hasTapasStand);
  const displayedHasElectricityPanel =
    hasElectricityPanel && (bypassLevelGate || displayedUnlocks.hasElectricityPanel);
  const displayedHasPhoneOrders =
    hasPhoneOrders && (bypassLevelGate || displayedUnlocks.hasPhoneOrders);

  const didCarpetUpgrade =
    isStartingPeriod &&
    !isOldStartingPhase &&
    prevLevelInWorld < DECOR_UPGRADE_BEATS.carpet &&
    currLevelInWorld >= DECOR_UPGRADE_BEATS.carpet;
  const didFurnitureUpgrade =
    isStartingPeriod &&
    !isOldStartingPhase &&
    prevLevelInWorld < DECOR_UPGRADE_BEATS.furniture &&
    currLevelInWorld >= DECOR_UPGRADE_BEATS.furniture;
  const didDecorUpgrade =
    isStartingPeriod &&
    !isOldStartingPhase &&
    prevLevelInWorld < DECOR_UPGRADE_BEATS.decor &&
    currLevelInWorld >= DECOR_UPGRADE_BEATS.decor;
  const didFloorUpgrade =
    isStartingPeriod &&
    !isOldStartingPhase &&
    prevLevelInWorld < DECOR_UPGRADE_BEATS.floor &&
    currLevelInWorld >= DECOR_UPGRADE_BEATS.floor;
  const didPodiumUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasPodium &&
    prevUnlocks !== null &&
    !prevUnlocks.hasPodium;
  const didVinylUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasVinylPlayer &&
    prevUnlocks !== null &&
    !prevUnlocks.hasVinylPlayer;
  const didStylistUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    stylistAvailable &&
    prevLevelNumber !== null &&
    !hasStylistForLevel(prevLevelNumber, false);
  const didTapasUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasTapasStand &&
    prevUnlocks !== null &&
    !prevUnlocks.hasTapasStand;
  const didPanelUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasElectricityPanel &&
    prevUnlocks !== null &&
    !prevUnlocks.hasElectricityPanel;
  const didPhoneUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasPhoneOrders &&
    prevUnlocks !== null &&
    !prevUnlocks.hasPhoneOrders;

  const effectiveStylistAvailable =
    stylistAvailable &&
    (bypassLevelGate || !isOldStartingPhase || hasStylistForLevel(displayedLevelNumber, false));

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
