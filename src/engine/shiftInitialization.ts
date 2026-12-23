import { getDifficultyProfile } from '../data/curriculum';
import { isWorldOpener } from '../data/curriculum/worldScale';
import { getCourseVocabItemsForShift } from '../courses/courseRegistry';
import {
  ShiftSessionTracker,
  buildPracticeWeightDeck,
  buildShiftWeightDeck,
  createShiftSessionTracker,
} from './shiftSession';
import {
  FloorSimState,
  PendingPartySpec,
  STARTING_PERIOD_SECONDS,
  VINYL_MAX_USES_PER_SHIFT,
  createInitialChef,
  createInitialInLevelUpgrades,
  createInitialPassSlots,
  createInitialServer,
} from './floorSimHelpers';
import {
  applyInitialTableUpgradeLocks,
  getInLevelUpgradeUnlocks,
  supportsCanonicalExtraTable,
} from './inLevelUpgrades';
import { getFloorRoomLayoutCoords } from '../components/floor/floorCoords';
import {
  buildDailyPartySizeQueue,
  buildInitialTableSlots,
  createSeededRng,
  getBalancedPartyIntervalMs,
  getTableLayoutForCustomSession,
  getTableLayoutForLevel,
} from './tableProgression';
import { estimateShiftDurationSec } from './spawnPacing';
import {
  getCampaignRoomSizeForLevel,
  getStationUnlocksForLevel,
  hasCriticForLevel,
  hasIndoorPatioForLevel,
  hasWorld4CenterFountain,
  hasStylistForLevel,
} from './worldMechanics';
import {
  CustomPracticeSession,
  CustomerParty,
  LevelConfig,
  StarDifficulty,
} from '../types/game';
import { ResolvedUpgradeEffects } from '../utils/progressStorage';
import {
  PartyFactoryContext,
  buildIncomingPhoneCallEntity,
  buildWaitingPartyEntity,
  computeShiftSeed,
} from './shiftInitHelpers';

export type { PartyFactoryContext };
export {
  buildIncomingPhoneCallEntity,
  buildWaitingPartyEntity,
  computeShiftSeed,
};

export interface ShiftSetupResult {
  rng: () => number;
  heartInterval: number;
  shiftTracker: ShiftSessionTracker;
  initialFloorState: FloorSimState;
  totalDailyParties: number;
  hasNewConcept: boolean;
}

export function buildShiftSetup(params: {
  levelToRun: LevelConfig;
  effConfig: LevelConfig;
  sessionToRun: CustomPracticeSession | null;
  difficulty: StarDifficulty;
  effects: ResolvedUpgradeEffects;
  partyFactoryCtx: PartyFactoryContext;
  onAssignTracker: (tracker: ShiftSessionTracker) => void;
}): ShiftSetupResult {
  const {
    levelToRun,
    effConfig,
    sessionToRun,
    difficulty,
    effects,
    partyFactoryCtx,
    onAssignTracker,
  } = params;

  const isCustomSession = Boolean(sessionToRun);
  const profile = getDifficultyProfile(effConfig, difficulty);
  const heartInterval = Math.max(5, profile.heartLossSeconds + effects.extraHeartIntervalSec);
  const seed = computeShiftSeed(levelToRun, sessionToRun, difficulty);
  const rng = createSeededRng(seed);

  const stationUnlocks = getStationUnlocksForLevel(
    effConfig.levelNumber,
    isCustomSession,
    effects.coolerUnlockedFromStart
  );
  const campaignRoomSize = getCampaignRoomSizeForLevel(
    effConfig.levelNumber,
    isCustomSession
  );
  const shiftHasIndoorPatio = hasIndoorPatioForLevel(
    effConfig.levelNumber,
    isCustomSession
  );
  const shiftHasWorld4Fountain = hasWorld4CenterFountain(
    effConfig.levelNumber,
    isCustomSession
  );
  const shiftHasCritic = hasCriticForLevel(effConfig.levelNumber, isCustomSession);
  const shiftHasStylist = hasStylistForLevel(effConfig.levelNumber, isCustomSession);

  const layout = sessionToRun
    ? getTableLayoutForCustomSession(difficulty)
    : getTableLayoutForLevel(levelToRun, null);
  const upgradeUnlocks = getInLevelUpgradeUnlocks(effConfig.levelNumber, isCustomSession);
  const addCanonicalExtra = supportsCanonicalExtraTable(
    effConfig.levelNumber,
    layout.length,
    difficulty,
    isCustomSession,
    upgradeUnlocks.tables
  );
  const effectiveLayout = addCanonicalExtra ? [...layout, 2 as const] : layout;
  const rawInitialSlots = buildInitialTableSlots(effectiveLayout, {
    levelNumber: sessionToRun ? 1 : effConfig.levelNumber,
    rng,
    roomSize: campaignRoomSize,
  });
  const weightDeck = sessionToRun
    ? buildPracticeWeightDeck(effConfig.targetOrders)
    : buildShiftWeightDeck(effConfig, profile.targetWeight, rng);

  const shiftTracker = createShiftSessionTracker(
    effConfig,
    weightDeck.length,
    sessionToRun?.kind === 'RECIPE' ? sessionToRun.step : null,
    sessionToRun ? weightDeck.length * 3 : profile.targetWeight,
    sessionToRun
  );
  onAssignTracker(shiftTracker);

  const partySizes = buildDailyPartySizeQueue(weightDeck.length, layout, rng);
  const allPending: PendingPartySpec[] = partySizes.map((size, idx) => ({
    size,
    weightTier: weightDeck[idx] ?? 3,
  }));

  const roomCoords = getFloorRoomLayoutCoords(campaignRoomSize, false);
  const canSpawnSixSeatParties =
    allPending.some((p) => p.size >= 5) || layout.some((cap) => cap >= 6);
  const initialSlots = applyInitialTableUpgradeLocks(rawInitialSlots, {
    levelNumber: effConfig.levelNumber,
    difficulty,
    isCustomSession,
    tablesUpgradeUnlocked: upgradeUnlocks.tables,
    canSpawnSixSeatParties,
    kitchenPassX: roomCoords.passWalkX + 80,
    kitchenPassY: roomCoords.passDropY[1] ?? 390,
    extraTableSlotIndex: addCanonicalExtra ? layout.length : undefined,
  });
  const inLevelUpgrades = createInitialInLevelUpgrades(
    difficulty,
    upgradeUnlocks.passSlots
  );

  const hasInspectorPriorityWord =
    (partyFactoryCtx.getInspectorPriorityWrongIds?.().length ?? 0) > 0;
  if (
    !isCustomSession &&
    (shiftHasCritic || hasInspectorPriorityWord) &&
    allPending.length > 0
  ) {
    const nonNoteSizeOneIndices = allPending
      .map((p, idx) => (p.size === 1 && p.weightTier !== 5 ? idx : -1))
      .filter((idx) => idx !== -1);
    const nonNoteIndices = allPending
      .map((p, idx) => (p.weightTier !== 5 ? idx : -1))
      .filter((idx) => idx !== -1);
    const criticIdx =
      nonNoteSizeOneIndices.length > 0
        ? nonNoteSizeOneIndices[Math.floor(rng() * nonNoteSizeOneIndices.length)]
        : nonNoteIndices.length > 0
        ? nonNoteIndices[Math.floor(rng() * nonNoteIndices.length)]
        : Math.min(
            allPending.length - 1,
            allPending.length > 2 ? 1 + Math.floor(rng() * (allPending.length - 1)) : 0
          );
    allPending[criticIdx] = { size: 1, weightTier: 3, isCritic: true };
  }

  const openerShift = isWorldOpener(effConfig.levelNumber);
  const useStartingPeriod = !isCustomSession && !openerShift;
  const firstQueue: CustomerParty[] = [];
  let remaining = allPending;
  if (!useStartingPeriod && allPending.length > 0) {
    firstQueue.push(
      buildWaitingPartyEntity(
        partyFactoryCtx,
        allPending[0],
        effConfig,
        sessionToRun,
        heartInterval,
        rng
      )
    );
    remaining = allPending.slice(1);
  }

  const nextIntervalSec =
    remaining.length > 0
      ? getBalancedPartyIntervalMs(profile.spawnIntervalMs, layout, remaining[0].weightTier, {
          levelNumber: effConfig.levelNumber,
          difficulty,
          levelType: effConfig.type,
          hasPhoneOrders: stationUnlocks.hasPhoneOrders,
          hasDessertStand: stationUnlocks.hasDessertStand,
          hasTapasStand: stationUnlocks.hasTapasStand,
        }) / 1000
      : 0;

  const totalTableParties = Math.max(1, allPending.length);
  const avgIntervalSec = profile.spawnIntervalMs / 1000;
  const elecParty = Math.floor(Math.random() * totalTableParties) + 1;
  const elecDelaySec =
    (elecParty === 1 ? 0.9 : 0.15) + Math.random() * Math.max(2.5, avgIntervalSec * 0.9);

  const phoneCallCount = stationUnlocks.hasPhoneOrders ? (Math.random() < 0.5 ? 1 : 2) : 0;
  const partyIndices = Array.from({ length: totalTableParties }, (_, idx) => idx + 1);
  for (let i = partyIndices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [partyIndices[i], partyIndices[j]] = [partyIndices[j], partyIndices[i]];
  }
  const chosenPhoneParties = partyIndices.slice(0, phoneCallCount).sort((a, b) => a - b);
  const phoneMilestones = chosenPhoneParties.map((afterParty) => ({
    afterParty,
    delaySec:
      (afterParty === 1 ? 0.9 : 0.15) + Math.random() * Math.max(2.0, avgIntervalSec * 0.85),
  }));

  const shiftVocabPack =
    !isCustomSession && levelToRun.vocabFocusShift
      ? getCourseVocabItemsForShift(levelToRun.vocabFocusShift)
      : [];
  const hasNewConcept = sessionToRun
    ? sessionToRun.kind !== 'ALMANAC'
    : Boolean(levelToRun.primaryStep !== null || shiftVocabPack.length > 0);

  const estimatedShiftSec = estimateShiftDurationSec(
    effConfig,
    difficulty,
    layout,
    weightDeck.length,
    weightDeck
  );
  const stylistTargetFinishSec = Math.max(45, estimatedShiftSec - 30);

  return {
    rng,
    heartInterval,
    shiftTracker,
    totalDailyParties: weightDeck.length + phoneCallCount,
    hasNewConcept,
    initialFloorState: {
      slots: initialSlots,
      waitingQueue: firstQueue,
      pendingParties: remaining,
      spawnTimerSec: useStartingPeriod ? 0 : Math.min(6.4, nextIntervalSec * 0.55),
      startingPeriodSec: useStartingPeriod ? STARTING_PERIOD_SECONDS : 0,
      angryDepartures: 0,
      coolerReady: true,
      coolerCooldownSec: 0,
      podiumReady: true,
      podiumCooldownSec: 0,
      podiumActiveSec: 0,
      electricityOutage: false,
      electricityTriggered: false,
      electricityTriggerParty: elecParty,
      electricityTriggerDelaySec: elecDelaySec,
      totalTableParties,
      pendingPhoneCalls: phoneCallCount,
      phoneTriggerMilestones: phoneMilestones,
      activePhoneCall: null,
      packagingSlot: null,
      floatingPopups: [],
      smokePuffs: [],
      floorTapRing: null,
      passSlots: createInitialPassSlots(),
      server: createInitialServer(campaignRoomSize),
      chef: createInitialChef(campaignRoomSize),
      actionChain: { type: null, count: 0, visibleSec: 0 },
      lastSeatColor: null,
      colorChainCount: 0,
      hasIndoorPatio: shiftHasIndoorPatio,
      hasWorld4Fountain: shiftHasWorld4Fountain,
      patioWeather: 'CLEAR',
      patioWeatherTimerSec: shiftHasIndoorPatio ? 10.5 : 0,
      awningExtendedSec: 0,
      awningCooldownSec: 0,
      vinylUsesRemaining: VINYL_MAX_USES_PER_SHIFT,
      vinylActiveSec: 0,
      vinylCooldownSec: 0,
      stylistAvailable: shiftHasStylist,
      stylistUsedCount: 0,
      stylistMaxPerShift: shiftHasStylist ? layout.length : 0,
      stylistRespawnSec: 0,
      stylistTargetFinishSec,
      elapsedShiftSec: 0,
      inLevelUpgrades,
      shiftCash: 0,
    },
  };
}
