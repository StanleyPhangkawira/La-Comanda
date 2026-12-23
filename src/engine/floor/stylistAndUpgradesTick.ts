import {
  FloorRoomLayoutCoords,
  getWaitingClusterOffsets,
} from '../../components/floor/floorCoords';
import {
  CustomPracticeSession,
  CustomerParty,
  LevelConfig,
  StarDifficulty,
  TableSlot,
} from '../../types/game';
import { soundFX } from '../../utils/sound';
import { createSmokePuff, SmokePuffParticle } from '../floatingPopups';
import {
  MAX_WAITING_QUEUE,
  PendingPartySpec,
  STYLIST_FINISH_SEC,
  STYLIST_SETUP_SEC,
  VINYL_COOLDOWN_SEC,
} from '../floorSimHelpers';
import { getBalancedPartyIntervalMs } from '../tableProgression';
import { stepPatioWeatherAndAwning } from '../worldMechanics';
import { getStationCooldownMultiplier } from '../inLevelUpgrades';
import { FloorTickContext } from './tickContext';

export interface WaitingQueueTickParams {
  waitingQueue: CustomerParty[];
  pendingParties: PendingPartySpec[];
  spawnTimerSec: number;
  angryDepartures: number;
  slots: TableSlot[];
  smokePuffs: SmokePuffParticle[];
  soundEvents: Array<() => void>;
  roomCoords: FloorRoomLayoutCoords;
  dt: number;
  slowPatienceDt: number;
  spawnDt: number;
  infinitePatience: boolean;
  activeHeartIntervalSec: number;
  effectiveLevelConfig: LevelConfig;
  customSession: CustomPracticeSession | null;
  selectedDifficulty: StarDifficulty;
  spawnIntervalMs: number;
  hasDrinkCooler: boolean;
  hasPodium: boolean;
  hasPhoneOrders: boolean;
  hasDessertStand: boolean;
  hasTapasStand: boolean;
  rng: () => number;
  createWaitingParty: (
    spec: PendingPartySpec,
    levelToUse: LevelConfig,
    sessionToUse: CustomPracticeSession | null,
    heartIntervalSec: number,
    rng: () => number
  ) => CustomerParty;
}

/**
 * Updates waiting queue patience timers (pausing during chilled freeze) and spawns next party.
 */
export function tickWaitingQueueAndSpawn(params: WaitingQueueTickParams): {
  waitingQueue: CustomerParty[];
  pendingParties: PendingPartySpec[];
  spawnTimerSec: number;
  angryDepartures: number;
  discreteDirty: boolean;
} {
  const {
    slots,
    smokePuffs,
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
  } = params;

  let nextAngry = params.angryDepartures;
  let nextPending = params.pendingParties;
  let nextSpawnTimer = params.spawnTimerSec;
  let discreteDirty = false;
  let survivingWaiting: CustomerParty[] | null =
    params.waitingQueue.length > 0 ? [] : null;

  for (let wIdx = 0; wIdx < params.waitingQueue.length; wIdx++) {
    const party = params.waitingQueue[wIdx];
    const prevCalmActive = (party.calmFreezeSec ?? 0) > 0;
    const prevHappyActive = (party.happyTimerSec ?? 0) > 0;
    const isFrozen = infinitePatience || prevCalmActive;
    const nextCalmFreeze = prevCalmActive ? Math.max(0, (party.calmFreezeSec ?? 0) - dt) : 0;
    let timeLeft = isFrozen
      ? party.secondsUntilHeartLoss
      : party.secondsUntilHeartLoss - slowPatienceDt;
    let hearts = infinitePatience ? Math.max(party.hearts, party.maxHearts) : party.hearts;
    if (!infinitePatience && timeLeft <= 0) {
      hearts -= 1;
      timeLeft += activeHeartIntervalSec;
    }
    const nextHappyTimer = prevHappyActive
      ? Math.max(0, (party.happyTimerSec ?? 0) - dt)
      : undefined;
    if (
      hearts !== party.hearts ||
      (nextCalmFreeze > 0) !== prevCalmActive ||
      ((nextHappyTimer ?? 0) > 0) !== prevHappyActive
    ) {
      discreteDirty = true;
    }
    if (hearts <= 0) {
      nextAngry += 1;
      discreteDirty = true;
      const wy =
        roomCoords.waitingSlotY[wIdx] ??
        roomCoords.waitingSlotY[roomCoords.waitingSlotY.length - 1];
      const clusterOffsets = getWaitingClusterOffsets(party.customers.length);
      clusterOffsets.forEach((off) => {
        smokePuffs.push(
          createSmokePuff(roomCoords.waitingX + off.dx, wy + off.dy - 14, 0.92)
        );
      });
    } else if (
      hearts === party.hearts &&
      nextCalmFreeze === (party.calmFreezeSec ?? 0) &&
      timeLeft === party.secondsUntilHeartLoss &&
      nextHappyTimer === party.happyTimerSec
    ) {
      survivingWaiting!.push(party);
    } else {
      survivingWaiting!.push({
        ...party,
        hearts,
        calmFreezeSec: nextCalmFreeze,
        secondsUntilHeartLoss: timeLeft,
        happyTimerSec: nextHappyTimer,
      });
    }
  }

  const currentWaitingCount = survivingWaiting ? survivingWaiting.length : 0;
  if (nextPending.length > 0 && currentWaitingCount < MAX_WAITING_QUEUE) {
    nextSpawnTimer -= spawnDt;
    if (nextSpawnTimer <= 0) {
      discreteDirty = true;
      const nextSpec = nextPending[0];
      nextPending = nextPending.slice(1);
      const spawned = createWaitingParty(
        nextSpec,
        effectiveLevelConfig,
        customSession,
        activeHeartIntervalSec,
        rng
      );
      if (!survivingWaiting) survivingWaiting = [spawned];
      else survivingWaiting.push(spawned);
      soundEvents.push(() => soundFX.playGuestArrive());

      if (nextPending.length > 0) {
        const caps = slots.map((s) => s.capacity);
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

  return {
    waitingQueue: survivingWaiting ?? params.waitingQueue,
    pendingParties: nextPending,
    spawnTimerSec: nextSpawnTimer,
    angryDepartures: nextAngry,
    discreteDirty,
  };
}

/**
 * Updates Drink Cooler, Host Podium, Acoustic Vinyl, Patio Weather/Awning,
 * and Bistro Stylist decoration & respawn timers.
 */
export function tickStylistAndUpgrades(
  ctx: FloorTickContext,
  dt: number,
  activeDeviceDt: number
): void {
  if (ctx.hasDrinkCooler && !ctx.coolerReady) {
    ctx.coolerCooldownSec -= activeDeviceDt;
    if (ctx.coolerCooldownSec <= 0) {
      ctx.coolerReady = true;
      ctx.coolerCooldownSec = 0;
    }
  }
  if (ctx.hasPodium && !ctx.podiumReady && ctx.podiumActiveSec <= 0) {
    ctx.podiumCooldownSec -= activeDeviceDt;
    if (ctx.podiumCooldownSec <= 0) {
      ctx.podiumReady = true;
      ctx.podiumCooldownSec = 0;
    }
  }
  if (ctx.hasVinylPlayer) {
    if (ctx.vinylActiveSec > 0) {
      ctx.vinylActiveSec = Math.max(0, ctx.vinylActiveSec - dt);
      if (ctx.vinylActiveSec <= 0 && ctx.vinylUsesRemaining > 0) {
        ctx.vinylCooldownSec =
          VINYL_COOLDOWN_SEC *
          getStationCooldownMultiplier(ctx.inLevelUpgrades?.vinylCdTier ?? 0);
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

  const slots = ctx.slots;
  let anyActiveDecor = false;
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0) {
      const nextFinish = slot.decorFinishTimerSec - dt;
      if (nextFinish <= 0) {
        ctx.discreteDirty = true;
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
        slots[i] = {
          ...slot,
          decorFinishTimerSec: 0,
        };
      } else {
        anyActiveDecor = true;
        slots[i] = {
          ...slot,
          decorFinishTimerSec: nextFinish,
        };
      }
      continue;
    }

    if (!slot.decorSetupTimerSec || slot.decorSetupTimerSec <= 0) continue;
    const prevSetup = slot.decorSetupTimerSec;
    const nextSetup = prevSetup - dt;
    const spanX = slot.capacity === 6 ? 132 : slot.capacity === 4 ? 126 : 110;
    const spanY = slot.capacity === 6 ? 112 : slot.capacity === 4 ? 96 : 66;

    if (nextSetup <= 0) {
      ctx.discreteDirty = true;
      ctx.smokePuffs.push(
        createSmokePuff(slot.x, slot.y - 10, 1.85, 0.56),
        createSmokePuff(slot.x - spanX * 0.34, slot.y - spanY * 0.18, 1.5, 0.52),
        createSmokePuff(slot.x + spanX * 0.34, slot.y - spanY * 0.18, 1.5, 0.52),
        createSmokePuff(slot.x - spanX * 0.28, slot.y + spanY * 0.2, 1.42, 0.52),
        createSmokePuff(slot.x + spanX * 0.28, slot.y + spanY * 0.2, 1.42, 0.52)
      );
      ctx.soundEvents.push(() => soundFX.playStylistDecorateComplete());
      anyActiveDecor = true;
      slots[i] = {
        ...slot,
        decorSetupTimerSec: 0,
        decorFinishTimerSec: STYLIST_FINISH_SEC,
        isDecorated: true,
      };
      continue;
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
    anyActiveDecor = true;
    slots[i] = {
      ...slot,
      decorSetupTimerSec: nextSetup,
    };
  }

  if (
    !ctx.stylistAvailable &&
    ctx.stylistUsedCount < ctx.stylistMaxPerShift &&
    ctx.stylistRespawnSec > 0 &&
    !anyActiveDecor
  ) {
    ctx.stylistRespawnSec = Math.max(0, ctx.stylistRespawnSec - dt);
    if (ctx.stylistRespawnSec <= 0) {
      ctx.stylistAvailable = true;
    }
  }
}
