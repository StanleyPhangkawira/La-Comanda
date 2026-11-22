import { CustomerParty, LevelConfig } from '../types/game';
import { DioramaRoomSize } from '../components/diorama2d/dioramaPerspective';
import { getPlaytestCapacities } from '../components/diorama2d/viewer/dioramaViewerFixtures';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import {
  buildInitialTableSlots,
  createInitialSeatedSlots,
} from '../engine/tableProgression';
import { hasIndoorPatioForLevel } from '../engine/worldMechanics';
import {
  FloorSimState,
  PendingPartySpec,
  VINYL_MAX_USES_PER_SHIFT,
  createInitialChef,
  createInitialPassSlots,
  createInitialServer,
} from '../engine/floorSimHelpers';

export interface BuildPlaytestResetStateParams {
  effectiveRoomSize: DioramaRoomSize;
  customLayout?: CustomRoomLayout | null;
  stageInWorld: number;
  worldNumber: number;
  isExperimental: boolean;
  levelNumber: number;
  playtestLevelConfig: LevelConfig;
  activeHeartIntervalSec: number;
  rng: () => number;
  createWaitingParty: (
    spec: PendingPartySpec,
    levelToUse: LevelConfig,
    sessionToUse: null,
    heartIntervalSec: number,
    rng: () => number
  ) => CustomerParty;
}

/**
 * Builds the initial Playtest Sandbox FloorSimState for a given room/world/level configuration.
 */
export function buildPlaytestResetState({
  effectiveRoomSize,
  customLayout = null,
  stageInWorld,
  worldNumber,
  isExperimental,
  levelNumber,
  playtestLevelConfig,
  activeHeartIntervalSec,
  rng,
  createWaitingParty,
}: BuildPlaytestResetStateParams): FloorSimState {
  const capacities = getPlaytestCapacities(
    effectiveRoomSize,
    stageInWorld,
    worldNumber,
    isExperimental
  );
  const baseSlots = buildInitialTableSlots(capacities, {
    levelNumber,
    roomSize: effectiveRoomSize,
    isCustomSession: isExperimental,
  });
  const maxCap = Math.max(...capacities, 2);

  const starterCap = baseSlots[0]?.capacity ?? 2;
  const starterParty = createWaitingParty(
    { size: Math.min(2, starterCap), weightTier: 3 },
    playtestLevelConfig,
    null,
    activeHeartIntervalSec,
    rng
  );
  starterParty.phase = 'READY_TO_ORDER';
  starterParty.orderStatus = 'WAITING_ORDER';
  starterParty.seatedSlots = createInitialSeatedSlots(starterParty.customers, starterCap);

  const seededSlots = baseSlots.map((slot, idx) =>
    idx === 0 ? { ...slot, state: 'OCCUPIED' as const, party: starterParty } : slot
  );

  const w1 = createWaitingParty(
    { size: Math.min(2, maxCap), weightTier: 3 },
    playtestLevelConfig,
    null,
    activeHeartIntervalSec,
    rng
  );
  const w2 = createWaitingParty(
    { size: Math.min(4, maxCap), weightTier: 3 },
    playtestLevelConfig,
    null,
    activeHeartIntervalSec,
    rng
  );

  const sizePool =
    maxCap >= 6 ? [1, 2, 2, 3, 4, 4, 6] : maxCap >= 4 ? [1, 2, 2, 3, 4] : [1, 2];
  const pendingParties: PendingPartySpec[] = Array.from({ length: 28 }, (_, i) => ({
    size: sizePool[(i + Math.floor(rng() * sizePool.length)) % sizePool.length],
    weightTier: i % 5 === 0 ? 5 : 3,
    isCritic: i % 9 === 4,
  }));

  const enablePatio =
    effectiveRoomSize === 'EXPANDED' && hasIndoorPatioForLevel(levelNumber, isExperimental);

  return {
    slots: seededSlots,
    waitingQueue: [w1, w2],
    pendingParties,
    spawnTimerSec: 4.5,
    startingPeriodSec: 0,
    angryDepartures: 0,
    coolerReady: true,
    coolerCooldownSec: 0,
    podiumReady: true,
    podiumCooldownSec: 0,
    podiumActiveSec: 0,
    vinylUsesRemaining: VINYL_MAX_USES_PER_SHIFT,
    vinylActiveSec: 0,
    vinylCooldownSec: 0,
    stylistAvailable: true,
    stylistUsedCount: 0,
    stylistMaxPerShift: seededSlots.length,
    stylistRespawnSec: 0,
    stylistTargetFinishSec: 180,
    elapsedShiftSec: 0,
    server: createInitialServer(effectiveRoomSize, customLayout),
    chef: createInitialChef(effectiveRoomSize, customLayout),
    passSlots: createInitialPassSlots(),
    actionChain: { type: null, count: 0, visibleSec: 0 },
    lastSeatColor: null,
    colorChainCount: 0,
    floatingPopups: [],
    smokePuffs: [],
    floorTapRing: null,
    electricityOutage: false,
    electricityTriggered: true,
    electricityTriggerParty: 99,
    electricityTriggerDelaySec: 999,
    totalTableParties: pendingParties.length + 3,
    activePhoneCall: null,
    packagingSlot: null,
    pendingPhoneCalls: 0,
    phoneTriggerMilestones: [],
    hasIndoorPatio: enablePatio,
    patioWeather: 'CLEAR',
    patioWeatherTimerSec: enablePatio ? 9 : 0,
    awningExtendedSec: 0,
    awningCooldownSec: 0,
  };
}
