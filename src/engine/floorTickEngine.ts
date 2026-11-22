import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
  getRoomExtraObstacles,
  getWaitingClusterOffsets,
} from '../components/floor/floorCoords';
import {
  ActivePhoneCall,
  ChainActionType,
  CookingTicket,
  CustomPracticeSession,
  CustomerParty,
  LevelConfig,
  StarDifficulty,
} from '../types/game';
import { ResolvedUpgradeEffects } from '../utils/progressStorage';
import { soundFX } from '../utils/sound';
import {
  FloorSimState,
  MAX_WAITING_QUEUE,
  PendingPartySpec,
  STYLIST_FINISH_SEC,
  STYLIST_SETUP_SEC,
  VINYL_COOLDOWN_SEC,
} from './floorSimHelpers';
import {
  createSmokePuff,
  tickFloatingPopups,
  tickSmokePuffs,
} from './floatingPopups';
import {
  ObstacleRect,
  getBalancedPartyIntervalMs,
} from './tableProgression';
import { tickChefAndPhoneOrders } from './floor/chefAndPhoneTick';
import { tickSeatedTables } from './floor/seatedTablesTick';
import { tickServerWorker } from './floor/serverWorkerTick';
import { FloorTickContext } from './floor/tickContext';
import {
  getWorldPatioDividerObstacles,
  stepPatioWeatherAndAwning,
} from './worldMechanics';

export interface FloorTickInput {
  roomSize?: FloorRoomSize;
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
  outageJustStarted: boolean;
  openMenuSlot: number | null;
  openPhoneMenu: boolean;
  openWiringModal: boolean;
}

export function stepFloorTick(input: FloorTickInput): FloorTickOutput {
  const {
    roomSize = 'STANDARD',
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
    hasTapasStand = !customSession && effectiveLevelConfig.levelNumber >= 55,
    hasVinylPlayer = !customSession && effectiveLevelConfig.levelNumber >= 34,
    hasElectricityPanel,
    hasPhoneOrders,
    upgradeEffects,
    selectedDifficulty,
    spawnIntervalMs,
    rng,
    createWaitingParty,
    createIncomingPhoneCall,
  } = input;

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

  // Trigger Electricity Issue at a random moment between the 1st and last customer (Lv 5+)
  if (hasElectricityPanel && !nextTriggered && !nextOutage) {
    const spawnedPartiesPrev = Math.max(0, prev.totalTableParties - prev.pendingParties.length);
    const occupiedPrev = prev.slots.filter((s) => s.state === 'OCCUPIED' && s.party);
    const hasLiveCustomersPrev =
      prev.pendingParties.length > 0 || prev.waitingQueue.length > 0 || occupiedPrev.length > 0;

    if (hasLiveCustomersPrev && spawnedPartiesPrev >= prev.electricityTriggerParty) {
      nextElectricityDelaySec -= dt;
      const isFinalTableClosing =
        prev.pendingParties.length === 0 &&
        prev.waitingQueue.length === 0 &&
        occupiedPrev.length === 1 &&
        (occupiedPrev[0].party?.phase === 'CELEBRATING_PAYMENT' ||
          occupiedPrev[0].party?.phase === 'WAITING_DESSERT' ||
          (occupiedPrev[0].party?.phase === 'EATING' &&
            (occupiedPrev[0].party?.phaseTimerSec ?? 99) <= 1.2));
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
  const nextSlots = prev.slots.map((s) => ({ ...s }));
  let nextWaiting = [...prev.waitingQueue];
  let nextPending = [...prev.pendingParties];
  let nextSpawnTimer = prev.spawnTimerSec;
  const nextFloatingPopups = tickFloatingPopups(prev.floatingPopups, dt);
  const nextSmokePuffs = tickSmokePuffs(prev.smokePuffs, dt);
  const nextFloorTapRing =
    prev.floorTapRing && prev.floorTapRing.elapsedSec + dt < prev.floorTapRing.durationSec
      ? { ...prev.floorTapRing, elapsedSec: prev.floorTapRing.elapsedSec + dt }
      : null;
  const nextPassSlots: Array<CookingTicket | null> = prev.passSlots.map((t) =>
    t ? { ...t } : null
  );
  let nextActionChain = {
    ...prev.actionChain,
    visibleSec: Math.max(0, prev.actionChain.visibleSec - dt),
  };

  const roomCoords = getFloorRoomLayoutCoords(roomSize, isMobileViewportNow);
  const extraObstacles: ObstacleRect[] = [
    ...getRoomExtraObstacles(roomCoords, hasPhoneOrders, hasVinylPlayer),
    ...getWorldPatioDividerObstacles(prev.hasIndoorPatio),
  ];

  // 1. Waiting Queue Patience (10s chilled drink freeze pauses drain)
  const survivingWaiting: CustomerParty[] = [];
  for (let wIdx = 0; wIdx < nextWaiting.length; wIdx++) {
    const party = nextWaiting[wIdx];
    const isFrozen = infinitePatience || (party.calmFreezeSec ?? 0) > 0;
    const nextCalmFreeze =
      (party.calmFreezeSec ?? 0) > 0 ? Math.max(0, (party.calmFreezeSec ?? 0) - dt) : 0;
    let timeLeft = isFrozen
      ? party.secondsUntilHeartLoss
      : party.secondsUntilHeartLoss - slowPatienceDt;
    let hearts = infinitePatience ? Math.max(party.hearts, party.maxHearts) : party.hearts;
    if (!infinitePatience && timeLeft <= 0) {
      hearts -= 1;
      timeLeft += activeHeartIntervalSec;
    }
    const nextHappyTimer =
      party.happyTimerSec && party.happyTimerSec > 0
        ? Math.max(0, party.happyTimerSec - dt)
        : undefined;
    if (hearts <= 0) {
      nextAngry += 1;
      const wy =
        roomCoords.waitingSlotY[wIdx] ??
        roomCoords.waitingSlotY[roomCoords.waitingSlotY.length - 1];
      const clusterOffsets = getWaitingClusterOffsets(party.customers.length);
      clusterOffsets.forEach((off) => {
        nextSmokePuffs.push(
          createSmokePuff(roomCoords.waitingX + off.dx, wy + off.dy - 14, 0.92)
        );
      });
    } else {
      survivingWaiting.push({
        ...party,
        hearts,
        calmFreezeSec: nextCalmFreeze,
        secondsUntilHeartLoss: timeLeft,
        happyTimerSec: nextHappyTimer,
      });
    }
  }
  nextWaiting = survivingWaiting;

  // 2. Spawn Next Party from Deck
  if (nextPending.length > 0 && nextWaiting.length < MAX_WAITING_QUEUE) {
    nextSpawnTimer -= spawnDt;
    if (nextSpawnTimer <= 0) {
      const nextSpec = nextPending[0];
      nextPending = nextPending.slice(1);
      const spawned = createWaitingParty(
        nextSpec,
        effectiveLevelConfig,
        customSession,
        activeHeartIntervalSec,
        rng
      );
      nextWaiting.push(spawned);
      soundEvents.push(() => soundFX.playGuestArrive());

      if (nextPending.length > 0) {
        const caps = nextSlots.map((s) => s.capacity);
        nextSpawnTimer =
          getBalancedPartyIntervalMs(spawnIntervalMs, caps, nextPending[0].weightTier, {
            levelNumber: effectiveLevelConfig.levelNumber,
            difficulty: selectedDifficulty,
            levelType: effectiveLevelConfig.type,
            hasPhoneOrders,
            hasDessertStand,
            hasTapasStand,
          }) / 1000;
      }
    }
  }

  const ctx: FloorTickContext = {
    roomSize,
    roomCoords,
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
      orderQueue: prev.chef.orderQueue.map((t) => ({ ...t })),
    },
    server: {
      ...prev.server,
      heldTrays: [...prev.server.heldTrays],
      waypoints: [...prev.server.waypoints],
      taskQueue: [...prev.server.taskQueue],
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
    phoneTriggerMilestones: prev.phoneTriggerMilestones.map((m) => ({ ...m })),
    activePhoneCall: prev.activePhoneCall ? { ...prev.activePhoneCall } : null,
    packagingSlot: prev.packagingSlot ? { ...prev.packagingSlot } : null,
    skippedPhoneCalls: 0,
    scoreDelta: 0,
    tipsDelta: 0,
    servedDelta: 0,
    soundEvents,
    openMenuSlot: null,
    openPhoneMenu: false,
    openWiringModal: false,
    extraObstacles,
    createIncomingPhoneCall,
    advanceChain: (type: ChainActionType) => {
      const nextCount = nextActionChain.type === type ? nextActionChain.count + 1 : 1;
      nextActionChain = {
        type,
        count: nextCount,
        visibleSec: nextCount >= 2 ? 1.85 : 0,
      };
      if (nextCount >= 2) {
        ctx.scoreDelta += Math.floor((30 * nextCount) / 6);
        ctx.tipsDelta += Math.floor((5 * nextCount * upgradeEffects.tipMultiplier) / 6);
        soundEvents.push(() => soundFX.playActionChain(nextCount));
      }
    },
  };

  // 3. Chef cooking & telephone takeout
  const triggerRingAnnoyance = tickChefAndPhoneOrders(ctx);

  // 4. Seated tables
  tickSeatedTables(ctx, triggerRingAnnoyance);

  // 5. Drink Cooler, Host Podium, Acoustic Vinyl & Bistro Stylist Timers
  if (hasDrinkCooler && !ctx.coolerReady) {
    ctx.coolerCooldownSec -= activeDeviceDt;
    if (ctx.coolerCooldownSec <= 0) {
      ctx.coolerReady = true;
      ctx.coolerCooldownSec = 0;
    }
  }
  if (hasPodium && !ctx.podiumReady && ctx.podiumActiveSec <= 0) {
    ctx.podiumCooldownSec -= activeDeviceDt;
    if (ctx.podiumCooldownSec <= 0) {
      ctx.podiumReady = true;
      ctx.podiumCooldownSec = 0;
    }
  }
  if (hasVinylPlayer) {
    if (ctx.vinylActiveSec > 0) {
      ctx.vinylActiveSec = Math.max(0, ctx.vinylActiveSec - dt);
      if (ctx.vinylActiveSec <= 0 && ctx.vinylUsesRemaining > 0) {
        ctx.vinylCooldownSec = VINYL_COOLDOWN_SEC;
      }
    } else if (ctx.vinylCooldownSec > 0) {
      ctx.vinylCooldownSec = Math.max(0, ctx.vinylCooldownSec - activeDeviceDt);
    }
  }

  if (ctx.hasIndoorPatio) {
    const weatherStep = stepPatioWeatherAndAwning(
      {
        hasIndoorPatio: ctx.hasIndoorPatio,
        patioWeather: ctx.patioWeather,
        patioWeatherTimerSec: ctx.patioWeatherTimerSec,
        awningExtendedSec: ctx.awningExtendedSec,
        awningCooldownSec: ctx.awningCooldownSec,
      },
      activeDeviceDt,
      ctx.rng
    );
    ctx.patioWeather = weatherStep.patioWeather;
    ctx.patioWeatherTimerSec = weatherStep.patioWeatherTimerSec;
    ctx.awningExtendedSec = weatherStep.awningExtendedSec;
    ctx.awningCooldownSec = weatherStep.awningCooldownSec;
  }

  // Bistro Stylist 12s Table Decorating -> Faster Full-Table Cartoon Smoke + Proud Jump Finish + Customer-Like Poof Out
  ctx.slots = ctx.slots.map((slot) => {
    // Active proud celebration jump before poofing out
    if (slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0) {
      const nextFinish = slot.decorFinishTimerSec - dt;
      if (nextFinish <= 0) {
        const frontY = slot.capacity === 6 ? 88 : slot.capacity === 4 ? 78 : 58;
        ctx.smokePuffs.push(
          createSmokePuff(slot.x, slot.y + frontY - 8, 1.32, 0.56),
          createSmokePuff(slot.x - 16, slot.y + frontY, 1.05, 0.52),
          createSmokePuff(slot.x + 16, slot.y + frontY, 1.05, 0.52)
        );
        ctx.soundEvents.push(() => soundFX.playCustomerPoof());
        const remainingAppearances = ctx.stylistMaxPerShift - ctx.stylistUsedCount;
        if (remainingAppearances > 0 && ctx.stylistRespawnSec <= 0) {
          const remainingWindow =
            ctx.stylistTargetFinishSec -
            ctx.elapsedShiftSec -
            remainingAppearances * STYLIST_SETUP_SEC;
          ctx.stylistRespawnSec = Math.max(3.5, remainingWindow / remainingAppearances);
        }
        return {
          ...slot,
          decorFinishTimerSec: 0,
        };
      }
      return {
        ...slot,
        decorFinishTimerSec: nextFinish,
      };
    }

    if (!slot.decorSetupTimerSec || slot.decorSetupTimerSec <= 0) return slot;
    const prevSetup = slot.decorSetupTimerSec;
    const nextSetup = prevSetup - dt;
    const spanX = slot.capacity === 6 ? 132 : slot.capacity === 4 ? 126 : 110;
    const spanY = slot.capacity === 6 ? 112 : slot.capacity === 4 ? 96 : 66;

    if (nextSetup <= 0) {
      ctx.smokePuffs.push(
        createSmokePuff(slot.x, slot.y - 10, 1.85, 0.56),
        createSmokePuff(slot.x - spanX * 0.34, slot.y - spanY * 0.18, 1.5, 0.52),
        createSmokePuff(slot.x + spanX * 0.34, slot.y - spanY * 0.18, 1.5, 0.52),
        createSmokePuff(slot.x - spanX * 0.28, slot.y + spanY * 0.2, 1.42, 0.52),
        createSmokePuff(slot.x + spanX * 0.28, slot.y + spanY * 0.2, 1.42, 0.52)
      );
      ctx.soundEvents.push(() => soundFX.playStylistDecorateComplete());
      return {
        ...slot,
        decorSetupTimerSec: 0,
        decorFinishTimerSec: STYLIST_FINISH_SEC,
        isDecorated: true,
      };
    }

    if (
      prevSetup >= STYLIST_SETUP_SEC - dt * 1.5 ||
      Math.floor(prevSetup / 0.18) !== Math.floor(nextSetup / 0.18)
    ) {
      const rx1 = (ctx.rng() - 0.5) * spanX;
      const ry1 = (ctx.rng() - 0.5) * spanY - 4;
      const rx2 = (ctx.rng() - 0.5) * spanX;
      const ry2 = (ctx.rng() - 0.5) * spanY - 4;
      const rx3 = (ctx.rng() - 0.5) * (spanX * 0.72);
      const ry3 = (ctx.rng() - 0.5) * (spanY * 0.72) - 6;
      ctx.smokePuffs.push(
        createSmokePuff(slot.x + rx1, slot.y + ry1, 1.38 + ctx.rng() * 0.44, 0.44),
        createSmokePuff(slot.x + rx2, slot.y + ry2, 1.34 + ctx.rng() * 0.44, 0.46),
        createSmokePuff(slot.x + rx3, slot.y + ry3, 1.46 + ctx.rng() * 0.42, 0.48)
      );
    }
    return {
      ...slot,
      decorSetupTimerSec: nextSetup,
    };
  });

  // Pause respawn countdown whenever Stylist is waiting, decorating, or doing her finish jump
  if (
    !ctx.stylistAvailable &&
    ctx.stylistUsedCount < ctx.stylistMaxPerShift &&
    ctx.stylistRespawnSec > 0 &&
    !ctx.slots.some(
      (s) => (s.decorSetupTimerSec ?? 0) > 0 || (s.decorFinishTimerSec ?? 0) > 0
    )
  ) {
    ctx.stylistRespawnSec = Math.max(0, ctx.stylistRespawnSec - dt);
    if (ctx.stylistRespawnSec <= 0) {
      ctx.stylistAvailable = true;
    }
  }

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
      floatingPopups: ctx.floatingPopups,
      smokePuffs: ctx.smokePuffs,
      floorTapRing: nextFloorTapRing,
      passSlots: ctx.passSlots,
      server: ctx.server,
      chef: ctx.chef,
      actionChain: nextActionChain,
      lastSeatColor: prev.lastSeatColor,
      colorChainCount: prev.colorChainCount,
      hasIndoorPatio: ctx.hasIndoorPatio,
      patioWeather: ctx.patioWeather,
      patioWeatherTimerSec: ctx.patioWeatherTimerSec,
      awningExtendedSec: ctx.awningExtendedSec,
      awningCooldownSec: ctx.awningCooldownSec,
    },
    scoreDelta: ctx.scoreDelta,
    tipsDelta: ctx.tipsDelta,
    servedDelta: ctx.servedDelta,
    skippedPhoneCalls: ctx.skippedPhoneCalls,
    soundEvents: ctx.soundEvents,
    outageJustStarted,
    openMenuSlot: ctx.openMenuSlot,
    openPhoneMenu: ctx.openPhoneMenu,
    openWiringModal: ctx.openWiringModal,
  };
}
