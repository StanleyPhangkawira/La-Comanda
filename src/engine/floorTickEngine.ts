import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
  getRoomExtraObstacles,
} from '../components/floor/floorCoords';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import type { FloorTopologyContext } from './floorTopology';
import { buildFloorTopologyContext } from './floorTopology';
import {
  ActivePhoneCall,
  ChainActionType,
  CookingTicket,
  CustomPracticeSession,
  CustomerParty,
  LevelConfig,
  ShiftQuestEventDelta,
  StarDifficulty,
} from '../types/game';
import { ResolvedUpgradeEffects } from '../utils/progressStorage';
import { soundFX } from '../utils/sound';
import { FloorSimState, PendingPartySpec } from './floorSimHelpers';
import { tickFloatingPopups, tickSmokePuffs } from './floatingPopups';
import { ObstacleRect, getBalancedPartyIntervalMs } from './tableProgression';
import { tickChefAndPhoneOrders } from './floor/chefAndPhoneTick';
import { tickSeatedTables } from './floor/seatedTablesTick';
import { tickServerWorker } from './floor/serverWorkerTick';
import { FloorTickContext, bumpQuestEvent } from './floor/tickContext';
import { tickStylistAndUpgrades, tickWaitingQueueAndSpawn } from './floor/stylistAndUpgradesTick';
import { getStationUnlocksForLevel, getWorldCenterFountainObstacles, getWorldPatioDividerObstacles } from './worldMechanics';

export interface FloorTickInput {
  roomSize?: FloorRoomSize;
  customLayout?: CustomRoomLayout | null;
  topologyOverride?: FloorTopologyContext;
  prev: FloorSimState;
  dt: number;
  menuOpenNow: boolean;
  isPhoneMenuOpenNow: boolean;
  selectedSlotIndexNow: number | null;
  wiringModalNow: boolean;
  isMobileViewportNow: boolean;
  compactTableFront?: boolean;
  infinitePatience?: boolean;
  activeHeartIntervalSec: number;
  hasDrinkCooler: boolean;
  hasPodium: boolean;
  hasDessertStand: boolean;
  hasTapasStand?: boolean;
  hasVinylPlayer?: boolean;
  hasElectricityPanel: boolean;
  hasPhoneOrders: boolean;
  upgradeEffects: ResolvedUpgradeEffects;
  effectiveLevelConfig: LevelConfig;
  customSession: CustomPracticeSession | null;
  selectedDifficulty: StarDifficulty;
  spawnIntervalMs: number;
  rng: () => number;
  createWaitingParty: (
    spec: PendingPartySpec,
    levelToUse: LevelConfig,
    sessionToUse: CustomPracticeSession | null,
    heartIntervalSec: number,
    rng: () => number
  ) => CustomerParty;
  createIncomingPhoneCall: (
    levelToUse: LevelConfig,
    heartIntervalSec: number,
    rng: () => number
  ) => ActivePhoneCall;
}

export interface FloorTickOutput {
  nextFloor: FloorSimState;
  scoreDelta: number;
  tipsDelta: number;
  servedDelta: number;
  skippedPhoneCalls: number;
  soundEvents: Array<() => void>;
  questEvents: ShiftQuestEventDelta;
  outageJustStarted: boolean;
  openMenuSlot: number | null;
  openPhoneMenu: boolean;
  openWiringModal: boolean;
}

let cachedStaticFloorGeomKey = '';
let cachedStaticFloorGeom: {
  customLayout: CustomRoomLayout | null;
  roomCoords: ReturnType<typeof getFloorRoomLayoutCoords>;
  extraObstacles: ObstacleRect[];
} | null = null;

function getCachedStaticFloorGeom(
  roomSize: FloorRoomSize,
  isMobileViewportNow: boolean,
  customLayout: CustomRoomLayout | null,
  hasPhoneOrders: boolean,
  hasVinylPlayer: boolean,
  hasIndoorPatio: boolean,
  hasWorld4Fountain: boolean
) {
  const key = `${roomSize}|${isMobileViewportNow ? 1 : 0}|${hasPhoneOrders ? 1 : 0}|${hasVinylPlayer ? 1 : 0}|${hasIndoorPatio ? 1 : 0}|${hasWorld4Fountain ? 1 : 0}`;
  if (
    cachedStaticFloorGeom &&
    cachedStaticFloorGeomKey === key &&
    cachedStaticFloorGeom.customLayout === customLayout
  ) {
    return cachedStaticFloorGeom;
  }
  const roomCoords = getFloorRoomLayoutCoords(roomSize, isMobileViewportNow, customLayout);
  const extraObstacles: ObstacleRect[] = [
    ...getRoomExtraObstacles(roomCoords, hasPhoneOrders, hasVinylPlayer),
    ...getWorldPatioDividerObstacles(hasIndoorPatio),
    ...getWorldCenterFountainObstacles(hasWorld4Fountain),
  ];
  cachedStaticFloorGeomKey = key;
  cachedStaticFloorGeom = { customLayout, roomCoords, extraObstacles };
  return cachedStaticFloorGeom;
}

export function stepFloorTick(input: FloorTickInput): FloorTickOutput {
  const {
    roomSize = 'STANDARD',
    customLayout = null,
    topologyOverride,
    prev,
    dt,
    menuOpenNow,
    isPhoneMenuOpenNow,
    selectedSlotIndexNow,
    wiringModalNow,
    isMobileViewportNow,
    compactTableFront = false,
    infinitePatience = false,
    activeHeartIntervalSec,
    hasDrinkCooler,
    hasPodium,
    hasDessertStand,
    effectiveLevelConfig,
    customSession,
    hasElectricityPanel,
    hasPhoneOrders,
    upgradeEffects,
    selectedDifficulty,
    spawnIntervalMs,
    rng,
    createWaitingParty,
    createIncomingPhoneCall,
  } = input;

  const stationUnlocks = getStationUnlocksForLevel(
    effectiveLevelConfig.levelNumber,
    Boolean(customSession)
  );
  const hasTapasStand = input.hasTapasStand ?? stationUnlocks.hasTapasStand;
  const hasVinylPlayer = input.hasVinylPlayer ?? stationUnlocks.hasVinylPlayer;

  // 0. Starting Period (3s floor diff preview before arrivals & timers begin)
  if (prev.startingPeriodSec > 0) {
    const nextStartingPeriod = Math.max(0, prev.startingPeriodSec - dt);
    let nextWaitingSP = prev.waitingQueue;
    let nextPendingSP = prev.pendingParties;
    let nextSpawnTimerSP = prev.spawnTimerSec;
    const soundEvents: Array<() => void> = [];

    if (nextStartingPeriod <= 0 && nextWaitingSP.length === 0 && nextPendingSP.length > 0) {
      const firstSpec = nextPendingSP[0];
      nextPendingSP = nextPendingSP.slice(1);
      nextWaitingSP = [
        createWaitingParty(
          firstSpec,
          effectiveLevelConfig,
          customSession,
          activeHeartIntervalSec,
          rng
        ),
      ];
      soundEvents.push(() => soundFX.playGuestArrive());
      if (nextPendingSP.length > 0) {
        const caps = prev.slots.map((s) => s.capacity);
        const firstInterval =
          getBalancedPartyIntervalMs(spawnIntervalMs, caps, nextPendingSP[0].weightTier) / 1000;
        nextSpawnTimerSP = Math.min(6.4, firstInterval * 0.55);
      }
    }

    return {
      nextFloor: {
        ...prev,
        startingPeriodSec: nextStartingPeriod,
        waitingQueue: nextWaitingSP,
        pendingParties: nextPendingSP,
        spawnTimerSec: nextSpawnTimerSP,
        floatingPopups: [],
        floorTapRing: null,
      },
      scoreDelta: 0,
      tipsDelta: 0,
      servedDelta: 0,
      skippedPhoneCalls: 0,
      soundEvents,
      questEvents: {},
      outageJustStarted: false,
      openMenuSlot: null,
      openPhoneMenu: false,
      openWiringModal: false,
    };
  }

  let nextOutage = prev.electricityOutage;
  let nextTriggered = prev.electricityTriggered;
  let nextElectricityDelaySec = prev.electricityTriggerDelaySec;
  let outageJustStarted = false;
  const soundEvents: Array<() => void> = [];

  // Trigger Electricity Issue at a random moment between the 1st and last customer
  if (hasElectricityPanel && !nextTriggered && !nextOutage) {
    const spawnedPartiesPrev = Math.max(0, prev.totalTableParties - prev.pendingParties.length);
    let occupiedCountPrev = 0;
    let firstOccupiedPartyPrev: CustomerParty | null = null;
    for (let i = 0; i < prev.slots.length; i++) {
      const s = prev.slots[i];
      if (s.state === 'OCCUPIED' && s.party) {
        occupiedCountPrev += 1;
        if (!firstOccupiedPartyPrev) firstOccupiedPartyPrev = s.party;
      }
    }
    const hasLiveCustomersPrev =
      prev.pendingParties.length > 0 || prev.waitingQueue.length > 0 || occupiedCountPrev > 0;

    if (hasLiveCustomersPrev && spawnedPartiesPrev >= prev.electricityTriggerParty) {
      nextElectricityDelaySec -= dt;
      const isFinalTableClosing =
        prev.pendingParties.length === 0 &&
        prev.waitingQueue.length === 0 &&
        occupiedCountPrev === 1 &&
        (firstOccupiedPartyPrev?.phase === 'CELEBRATING_PAYMENT' ||
          firstOccupiedPartyPrev?.phase === 'WAITING_DESSERT' ||
          (firstOccupiedPartyPrev?.phase === 'EATING' &&
            (firstOccupiedPartyPrev?.phaseTimerSec ?? 99) <= 1.2));
      if (nextElectricityDelaySec <= 0 || isFinalTableClosing) {
        nextOutage = true;
        nextTriggered = true;
        outageJustStarted = true;
        soundEvents.push(() => soundFX.playPowerOutage());
      }
    }
  }

  const slowPatienceDt = nextOutage
    ? wiringModalNow
      ? dt * 0.55
      : dt * 1.25
    : menuOpenNow
    ? dt * 0.4
    : dt;
  const spawnDt = nextOutage ? 0 : menuOpenNow ? dt * 0.55 : dt;
  const activeDeviceDt = nextOutage ? 0 : dt;
  const serverDt = dt;
  const nextElapsedShiftSec = prev.elapsedShiftSec + activeDeviceDt;

  let nextAngry = prev.angryDepartures;
  const nextSlots = prev.slots.slice();
  let nextWaiting = prev.waitingQueue;
  let nextPending = prev.pendingParties;
  let nextSpawnTimer = prev.spawnTimerSec;
  const nextFloatingPopups =
    prev.floatingPopups.length > 0 ? tickFloatingPopups(prev.floatingPopups, dt) : [];
  const nextSmokePuffs =
    prev.smokePuffs.length > 0 ? tickSmokePuffs(prev.smokePuffs, dt) : [];
  const nextFloorTapRing =
    prev.floorTapRing && prev.floorTapRing.elapsedSec + dt < prev.floorTapRing.durationSec
      ? { ...prev.floorTapRing, elapsedSec: prev.floorTapRing.elapsedSec + dt }
      : null;
  const nextPassSlots: Array<CookingTicket | null> = prev.passSlots.slice();
  let nextActionChain =
    prev.actionChain.visibleSec > 0
      ? {
          ...prev.actionChain,
          visibleSec: Math.max(0, prev.actionChain.visibleSec - dt),
        }
      : prev.actionChain;

  const effectiveTopology =
    topologyOverride ??
    (customLayout ? buildFloorTopologyContext(roomSize, null, null, null, customLayout) : undefined);
  const { roomCoords, extraObstacles } = getCachedStaticFloorGeom(
    roomSize,
    isMobileViewportNow,
    effectiveTopology?.customLayout ?? customLayout,
    hasPhoneOrders,
    hasVinylPlayer,
    Boolean(prev.hasIndoorPatio),
    Boolean(prev.hasWorld4Fountain)
  );

  // 1-2. Waiting Queue Patience & Next Party Spawn
  const waitingStep = tickWaitingQueueAndSpawn({
    waitingQueue: nextWaiting,
    pendingParties: nextPending,
    spawnTimerSec: nextSpawnTimer,
    angryDepartures: nextAngry,
    slots: nextSlots,
    smokePuffs: nextSmokePuffs,
    soundEvents,
    roomCoords,
    dt,
    slowPatienceDt,
    spawnDt,
    infinitePatience,
    activeHeartIntervalSec,
    effectiveLevelConfig,
    customSession,
    selectedDifficulty,
    spawnIntervalMs,
    hasDrinkCooler,
    hasPodium,
    hasPhoneOrders,
    hasDessertStand,
    hasTapasStand,
    rng,
    createWaitingParty,
  });
  nextWaiting = waitingStep.waitingQueue;
  nextPending = waitingStep.pendingParties;
  nextSpawnTimer = waitingStep.spawnTimerSec;
  nextAngry = waitingStep.angryDepartures;

  const ctx: FloorTickContext = {
    roomSize,
    roomCoords,
    topology: effectiveTopology,
    dt,
    slowPatienceDt,
    spawnDt,
    activeDeviceDt,
    serverDt,
    menuOpenNow,
    isPhoneMenuOpenNow,
    selectedSlotIndexNow,
    wiringModalNow,
    isMobileViewportNow,
    compactTableFront,
    infinitePatience,
    activeHeartIntervalSec,
    hasDrinkCooler,
    hasPodium,
    hasDessertStand,
    hasTapasStand,
    hasVinylPlayer,
    hasElectricityPanel,
    hasPhoneOrders,
    upgradeEffects,
    effectiveLevelConfig,
    rng,
    totalTableParties: prev.totalTableParties,
    pendingParties: nextPending,
    waitingQueue: nextWaiting,
    slots: nextSlots,
    passSlots: nextPassSlots,
    chef: {
      ...prev.chef,
      bellGlowSec: Math.max(0, prev.chef.bellGlowSec - dt),
      activeOrder: prev.chef.activeOrder ? { ...prev.chef.activeOrder } : null,
      carryingOrder: prev.chef.carryingOrder ? { ...prev.chef.carryingOrder } : null,
      orderQueue:
        prev.chef.orderQueue.length > 0
          ? prev.chef.orderQueue.map((t) => ({ ...t }))
          : [],
    },
    inLevelUpgrades: prev.inLevelUpgrades,
    server: {
      ...prev.server,
      heldTrays: prev.server.heldTrays.length > 0 ? prev.server.heldTrays.slice() : [],
      waypoints: prev.server.waypoints.length > 0 ? prev.server.waypoints.slice() : [],
      taskQueue: prev.server.taskQueue.length > 0 ? prev.server.taskQueue.slice() : [],
      cameraFlashSec: Math.max(0, prev.server.cameraFlashSec - dt),
    },
    floatingPopups: nextFloatingPopups,
    smokePuffs: nextSmokePuffs,
    angryDepartures: nextAngry,
    electricityOutage: nextOutage,
    coolerReady: prev.coolerReady,
    coolerCooldownSec: prev.coolerCooldownSec,
    podiumReady: prev.podiumReady,
    podiumCooldownSec: prev.podiumCooldownSec,
    podiumActiveSec: prev.podiumActiveSec,
    vinylUsesRemaining: prev.vinylUsesRemaining,
    vinylActiveSec: prev.vinylActiveSec,
    vinylCooldownSec: prev.vinylCooldownSec,
    stylistAvailable: prev.stylistAvailable,
    stylistUsedCount: prev.stylistUsedCount,
    stylistMaxPerShift: prev.stylistMaxPerShift,
    stylistRespawnSec: prev.stylistRespawnSec,
    stylistTargetFinishSec: prev.stylistTargetFinishSec,
    elapsedShiftSec: nextElapsedShiftSec,
    hasIndoorPatio: prev.hasIndoorPatio,
    patioWeather: prev.patioWeather,
    patioWeatherTimerSec: prev.patioWeatherTimerSec,
    awningExtendedSec: prev.awningExtendedSec,
    awningCooldownSec: prev.awningCooldownSec,
    pendingPhoneCalls: prev.pendingPhoneCalls,
    phoneTriggerMilestones:
      prev.phoneTriggerMilestones.length > 0
        ? prev.phoneTriggerMilestones.map((m) => ({ ...m }))
        : [],
    activePhoneCall: prev.activePhoneCall ? { ...prev.activePhoneCall } : null,
    packagingSlot: prev.packagingSlot ? { ...prev.packagingSlot } : null,
    skippedPhoneCalls: 0,
    scoreDelta: 0,
    tipsDelta: 0,
    servedDelta: 0,
    soundEvents,
    questEvents: {},
    openMenuSlot: null,
    openPhoneMenu: false,
    openWiringModal: false,
    extraObstacles,
    createIncomingPhoneCall,
    advanceChain: (type: ChainActionType) => {
      const nextCount = nextActionChain.type === type ? nextActionChain.count + 1 : 1;
      nextActionChain = { type, count: nextCount, visibleSec: nextCount >= 2 ? 1.85 : 0 };
      if (nextCount >= 2) {
        ctx.scoreDelta += Math.floor((30 * nextCount) / 6);
        ctx.tipsDelta += Math.floor((5 * nextCount * upgradeEffects.tipMultiplier) / 6);
        bumpQuestEvent(ctx, 'chainsTriggered', 1);
        soundEvents.push(() => soundFX.playActionChain(nextCount));
      }
    },
  };

  // 3. Chef cooking & telephone takeout
  const triggerRingAnnoyance = tickChefAndPhoneOrders(ctx);
  // 4. Seated tables
  tickSeatedTables(ctx, triggerRingAnnoyance);
  // 5. Drink Cooler, Host Podium, Acoustic Vinyl & Bistro Stylist Timers
  tickStylistAndUpgrades(ctx, dt, activeDeviceDt);
  // 6. Server Worker Orthogonal Waypoint Pathing & Task Execution
  tickServerWorker(ctx);

  return {
    nextFloor: {
      slots: ctx.slots,
      waitingQueue: ctx.waitingQueue,
      pendingParties: ctx.pendingParties,
      spawnTimerSec: nextSpawnTimer,
      startingPeriodSec: prev.startingPeriodSec,
      angryDepartures: ctx.angryDepartures,
      coolerReady: ctx.coolerReady,
      coolerCooldownSec: ctx.coolerCooldownSec,
      podiumReady: ctx.podiumReady,
      podiumCooldownSec: ctx.podiumCooldownSec,
      podiumActiveSec: ctx.podiumActiveSec,
      vinylUsesRemaining: ctx.vinylUsesRemaining,
      vinylActiveSec: ctx.vinylActiveSec,
      vinylCooldownSec: ctx.vinylCooldownSec,
      stylistAvailable: ctx.stylistAvailable,
      stylistUsedCount: ctx.stylistUsedCount,
      stylistMaxPerShift: ctx.stylistMaxPerShift,
      stylistRespawnSec: ctx.stylistRespawnSec,
      stylistTargetFinishSec: ctx.stylistTargetFinishSec,
      elapsedShiftSec: ctx.elapsedShiftSec,
      electricityOutage: ctx.electricityOutage,
      electricityTriggered: nextTriggered,
      electricityTriggerParty: prev.electricityTriggerParty,
      electricityTriggerDelaySec: nextElectricityDelaySec,
      totalTableParties: prev.totalTableParties,
      pendingPhoneCalls: ctx.pendingPhoneCalls,
      phoneTriggerMilestones: ctx.phoneTriggerMilestones,
      activePhoneCall: ctx.activePhoneCall,
      packagingSlot: ctx.packagingSlot,
      floatingPopups:
        ctx.floatingPopups.length === 0 && prev.floatingPopups.length === 0
          ? prev.floatingPopups
          : ctx.floatingPopups,
      smokePuffs:
        ctx.smokePuffs.length === 0 && prev.smokePuffs.length === 0
          ? prev.smokePuffs
          : ctx.smokePuffs,
      floorTapRing: nextFloorTapRing,
      passSlots: ctx.passSlots,
      server: ctx.server,
      chef: ctx.chef,
      actionChain: nextActionChain,
      lastSeatColor: prev.lastSeatColor,
      colorChainCount: prev.colorChainCount,
      hasIndoorPatio: ctx.hasIndoorPatio,
      hasWorld4Fountain: Boolean(prev.hasWorld4Fountain),
      patioWeather: ctx.patioWeather,
      patioWeatherTimerSec: ctx.patioWeatherTimerSec,
      awningExtendedSec: ctx.awningExtendedSec,
      awningCooldownSec: ctx.awningCooldownSec,
      inLevelUpgrades: ctx.inLevelUpgrades ?? prev.inLevelUpgrades,
      shiftCash: (prev.shiftCash ?? 0) + ctx.scoreDelta,
    },
    scoreDelta: ctx.scoreDelta,
    tipsDelta: ctx.tipsDelta,
    servedDelta: ctx.servedDelta,
    skippedPhoneCalls: ctx.skippedPhoneCalls,
    soundEvents: ctx.soundEvents,
    questEvents: ctx.questEvents,
    outageJustStarted,
    openMenuSlot: ctx.openMenuSlot,
    openPhoneMenu: ctx.openPhoneMenu,
    openWiringModal: ctx.openWiringModal,
  };
}
