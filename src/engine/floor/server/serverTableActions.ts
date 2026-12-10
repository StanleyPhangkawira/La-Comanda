import { ServerTask } from '../../../types/game';
import { soundFX } from '../../../utils/sound';
import { playCleanTableSparkleSfx } from '../../../utils/dragFeedbackSfx';
import {
  BUS_CLEAN_SECONDS,
  DESSERT_EATING_SECONDS,
  DRINK_CALM_FREEZE_SEC,
  PHOTO_SNAP_WAIT_SEC,
  PODIUM_RECHARGE_SEC,
  TAPAS_EATING_SECONDS,
  computeServerWaypoints,
} from '../../floorSimHelpers';
import { createBadgeFloatingPopup, createCleanSparklePopup } from '../../floatingPopups';
import { getTableBadgeCoords } from '../../shiftTicketHelpers';
import { ARCHETYPE_RULES } from '../../tableProgression';
import { getBarGroupCenterX, transitionBarGroupState } from '../../counterBarLogic';
import { computeWorldSeatingTipMultiplier, getBusCleanDurationForSlot } from '../../worldMechanics';
import { getStationCooldownMultiplier } from '../../inLevelUpgrades';
import { FloorTickContext, bumpQuestEvent } from '../tickContext';
import { getServerTaskDestination, isServerTaskValid } from './serverTaskDispatch';

export function serveTableSlotTray(
  ctx: FloorTickContext,
  slotIdx: number,
  trayIdx: number
): void {
  const { slots, server, upgradeEffects, advanceChain, soundEvents } = ctx;
  const s = slots[slotIdx];
  if (!s || s.state !== 'OCCUPIED' || !s.party) return;

  const [tray] = server.heldTrays.splice(trayIdx, 1);
  const arch = ARCHETYPE_RULES[s.party.archetype];
  const eatDuration = upgradeEffects.eatDurationSec * arch.eatMultiplier;
  advanceChain('SERVE');

  const worldTipMult = computeWorldSeatingTipMultiplier(s, s.party, ctx.patioWeather);
  const dishTips = Math.floor(
    (tray.tipsValue * arch.tipMultiplier * upgradeEffects.tipMultiplier * worldTipMult) / 6
  );
  const perCustomerPay = Math.floor(
    ((75 + (s.party.weightTier === 5 ? 25 : 0)) * (s.party.hearts >= 4 ? 1.15 : 1.0)) / 6
  );
  const checkoutScore = perCustomerPay * s.party.size;
  ctx.scoreDelta += tray.pointsValue;
  ctx.servedDelta += 1;
  soundEvents.push(() => soundFX.playPutPlate());

  slots[slotIdx] = {
    ...s,
    party: {
      ...s.party,
      orderStatus: 'SERVED',
      phase: 'EATING',
      phaseTimerSec: eatDuration,
      phaseTotalSec: eatDuration,
      pendingCheckoutScore: checkoutScore,
      pendingCheckoutTips: dishTips,
      perCustomerPayment: perCustomerPay,
    },
  };
}

export function stepServerWaitCompletion(ctx: FloorTickContext, task: ServerTask): void {
  const { server, slots, upgradeEffects, floatingPopups, soundEvents, advanceChain, roomCoords } =
    ctx;
  server.taskWaitSec -= ctx.serverDt;
  if (task.type === 'USE_PODIUM') {
    ctx.podiumActiveSec = Math.max(0, server.taskWaitSec);
  }
  if (server.taskWaitSec > 0) return;

  server.taskWaitSec = 0;
  if (task.type === 'PHOTO') {
    const s = slots[task.slotIndex];
    if (s?.state === 'OCCUPIED' && s.party) {
      const photoTips = Math.floor((25 * upgradeEffects.tipMultiplier * 1.1) / 6);
      ctx.scoreDelta += Math.floor(100 / 6);
      ctx.tipsDelta += photoTips;
      slots[task.slotIndex] = {
        ...s,
        party: {
          ...s.party,
          photoPending: false,
          photoCompleted: true,
          hearts: Math.min(s.party.maxHearts, s.party.hearts + 1),
        },
      };
      const badgePt = getTableBadgeCoords(s);
      floatingPopups.push(createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '+1', 'gold'));
    }
  } else if (task.type === 'USE_PODIUM') {
    ctx.podiumActiveSec = 0;
    ctx.podiumCooldownSec =
      PODIUM_RECHARGE_SEC * getStationCooldownMultiplier(ctx.inLevelUpgrades?.podiumCdTier ?? 0);
    ctx.waitingQueue = ctx.waitingQueue.map((p, wIdx) => {
      const wy =
        roomCoords.waitingSlotY[wIdx] ??
        roomCoords.waitingSlotY[roomCoords.waitingSlotY.length - 1];
      floatingPopups.push(
        createBadgeFloatingPopup(roomCoords.waitingX, wy - 50, 'heart', '+1 ❄', 'heart')
      );
      return {
        ...p,
        hearts: Math.min(p.maxHearts, p.hearts + 1),
        calmFreezeSec: Math.max(p.calmFreezeSec ?? 0, DRINK_CALM_FREEZE_SEC),
        happyTimerSec: 1.0,
      };
    });
    soundEvents.push(() => soundFX.playPodiumChime());
  } else if (task.type === 'BUS') {
    const s = slots[task.slotIndex];
    if (s?.state === 'DIRTY') {
      advanceChain('BUS');
      bumpQuestEvent(ctx, 'tablesBussed', 1);
      const busBase = Math.floor(45 / 6);
      ctx.scoreDelta += busBase + upgradeEffects.busBonusPoints;
      ctx.tipsDelta += Math.floor((6 * upgradeEffects.tipMultiplier) / 6);
      soundEvents.push(() => {
        soundFX.playTakeDishes();
        playCleanTableSparkleSfx();
      });
      const nextSlots = transitionBarGroupState(slots, task.slotIndex, 'EMPTY');
      for (let i = 0; i < slots.length; i++) slots[i] = nextSlots[i];
      floatingPopups.push(createCleanSparklePopup(getBarGroupCenterX(s), s.y - 12));
      if (upgradeEffects.busBonusPoints > 0) {
        const badgePt = getTableBadgeCoords(s);
        floatingPopups.push(
          createBadgeFloatingPopup(
            badgePt.x,
            badgePt.y,
            'star',
            `+${busBase + upgradeEffects.busBonusPoints}`,
            'green'
          )
        );
      }
    }
  }
  server.activeTask = null;
  server.waypoints = [];
}

export function handleTableWalkArrival(ctx: FloorTickContext, slotIdx: number): void {
  const { server, slots, soundEvents } = ctx;
  const s = slots[slotIdx];
  if (s?.state === 'DIRTY') {
    server.activeTask = { type: 'BUS', slotIndex: slotIdx };
    server.taskWaitSec = getBusCleanDurationForSlot(s, BUS_CLEAN_SECONDS);
    soundEvents.push(() => soundFX.playTableWipe());
    return;
  }
  if (s?.state === 'OCCUPIED' && s.party) {
    if (s.party.photoPending) {
      soundEvents.push(() => soundFX.playCameraSnap());
      server.activeTask = { type: 'PHOTO', slotIndex: slotIdx };
      server.taskWaitSec = PHOTO_SNAP_WAIT_SEC;
      server.cameraFlashSec = PHOTO_SNAP_WAIT_SEC;
      return;
    }
    const heldTrayIdx = server.heldTrays.findIndex(
      (t) => t.slotIndex === slotIdx && t.targetType !== 'PACKAGING'
    );
    if (heldTrayIdx !== -1) {
      serveTableSlotTray(ctx, slotIdx, heldTrayIdx);
      server.activeTask = null;
      return;
    }
    if (s.party.phase === 'READY_TO_ORDER' && s.party.orderStatus === 'WAITING_ORDER') {
      ctx.openMenuSlot = slotIdx;
      soundEvents.push(() => soundFX.playMenuOpen());
    }
  }
  server.activeTask = null;
}

export function handleDirectTableTaskArrival(ctx: FloorTickContext, task: ServerTask): boolean {
  const {
    server,
    slots,
    upgradeEffects,
    floatingPopups,
    soundEvents,
    extraObstacles,
    roomSize,
    compactTableFront,
  } = ctx;

  if (task.type === 'ORDER') {
    ctx.openMenuSlot = task.slotIndex;
    soundEvents.push(() => soundFX.playMenuOpen());
    server.activeTask = null;
    return true;
  }
  if (task.type === 'PHOTO') {
    soundEvents.push(() => soundFX.playCameraSnap());
    server.taskWaitSec = PHOTO_SNAP_WAIT_SEC;
    server.cameraFlashSec = PHOTO_SNAP_WAIT_SEC;
    return true;
  }
  if (task.type === 'SERVE_TRAY') {
    const trayIdx = server.heldTrays.findIndex(
      (t) => t.slotIndex === task.slotIndex && t.targetType !== 'PACKAGING'
    );
    const slot = slots[task.slotIndex];
    if (trayIdx !== -1 && slot?.state === 'OCCUPIED' && slot.party) {
      serveTableSlotTray(ctx, task.slotIndex, trayIdx);
    }
    server.activeTask = null;
    return true;
  }
  if (task.type === 'BUS') {
    const slot = slots[task.slotIndex];
    if (slot?.state === 'DIRTY') {
      server.taskWaitSec = getBusCleanDurationForSlot(slot, BUS_CLEAN_SECONDS);
      soundEvents.push(() => soundFX.playTableWipe());
    } else {
      server.activeTask = null;
    }
    return true;
  }
  if (task.type === 'DRINK_TABLE') {
    if (!server.carryingDrink) {
      server.carryingDrink = true;
      ctx.coolerReady = false;
      ctx.coolerCooldownSec =
        upgradeEffects.drinkCooldownSec *
        getStationCooldownMultiplier(ctx.inLevelUpgrades?.coolerCdTier ?? 0);
      soundEvents.push(() => soundFX.playTrayPickup());
      if (isServerTaskValid(ctx, task)) {
        const dest = getServerTaskDestination(
          ctx,
          task,
          true,
          server.carryingDessert,
          server.carryingTapas
        );
        server.waypoints = computeServerWaypoints(
          server.x,
          server.y,
          dest.x,
          dest.y,
          slots,
          extraObstacles,
          roomSize,
          compactTableFront,
          ctx.topology,
          server.elevationY ?? 0,
          dest.elevationY
        );
      } else {
        server.carryingDrink = false;
        server.activeTask = null;
      }
    } else {
      const slot = slots[task.slotIndex];
      if (slot?.state === 'OCCUPIED' && slot.party) {
        slots[task.slotIndex] = {
          ...slot,
          party: {
            ...slot.party,
            hearts: Math.min(slot.party.maxHearts, slot.party.hearts + 1),
            calmFreezeSec: DRINK_CALM_FREEZE_SEC,
          },
        };
        soundEvents.push(() => soundFX.playDrinkServe());
        bumpQuestEvent(ctx, 'drinksServed', 1);
        const badgePt = getTableBadgeCoords(slot);
        floatingPopups.push(
          createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '+1 ❄', 'heart')
        );
      }
      server.carryingDrink = false;
      server.activeTask = null;
    }
    return true;
  }
  if (task.type === 'SERVE_DESSERT') {
    if (!server.carryingDessert) {
      server.carryingDessert = true;
      soundEvents.push(() => soundFX.playTrayPickup());
      if (isServerTaskValid(ctx, task)) {
        const dest = getServerTaskDestination(
          ctx,
          task,
          server.carryingDrink,
          true,
          server.carryingTapas
        );
        server.waypoints = computeServerWaypoints(
          server.x,
          server.y,
          dest.x,
          dest.y,
          slots,
          extraObstacles,
          roomSize,
          compactTableFront,
          ctx.topology,
          server.elevationY ?? 0,
          dest.elevationY
        );
      } else {
        server.carryingDessert = false;
        server.activeTask = null;
      }
    } else {
      const slot = slots[task.slotIndex];
      if (slot?.state === 'OCCUPIED' && slot.party) {
        slots[task.slotIndex] = {
          ...slot,
          party: {
            ...slot.party,
            phase: 'EATING_DESSERT',
            phaseTimerSec: DESSERT_EATING_SECONDS,
            phaseTotalSec: DESSERT_EATING_SECONDS,
            dessertServed: true,
            hearts: Math.min(slot.party.maxHearts, slot.party.hearts + 1),
          },
        };
        soundEvents.push(() => soundFX.playDessertServe());
        bumpQuestEvent(ctx, 'treatsServed', 1);
        const badgePt = getTableBadgeCoords(slot);
        floatingPopups.push(createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '+1', 'gold'));
      }
      server.carryingDessert = false;
      server.activeTask = null;
    }
    return true;
  }
  if (task.type === 'SERVE_TAPAS') {
    if (!server.carryingTapas) {
      server.carryingTapas = true;
      soundEvents.push(() => soundFX.playTrayPickup());
      if (isServerTaskValid(ctx, task)) {
        const dest = getServerTaskDestination(
          ctx,
          task,
          server.carryingDrink,
          server.carryingDessert,
          true
        );
        server.waypoints = computeServerWaypoints(
          server.x,
          server.y,
          dest.x,
          dest.y,
          slots,
          extraObstacles,
          roomSize,
          compactTableFront,
          ctx.topology,
          server.elevationY ?? 0,
          dest.elevationY
        );
      } else {
        server.carryingTapas = false;
        server.activeTask = null;
      }
    } else {
      const slot = slots[task.slotIndex];
      if (slot?.state === 'OCCUPIED' && slot.party) {
        const arch = ARCHETYPE_RULES[slot.party.archetype];
        ctx.scoreDelta += Math.floor(80 / 6);
        ctx.tipsDelta += Math.floor((15 * arch.tipMultiplier * upgradeEffects.tipMultiplier) / 6);
        slots[task.slotIndex] = {
          ...slot,
          party: {
            ...slot.party,
            tapasServed: true,
            tapasEatTimerSec: TAPAS_EATING_SECONDS,
            tapasEatTotalSec: TAPAS_EATING_SECONDS,
            hearts: Math.min(slot.party.maxHearts, slot.party.hearts + 1),
          },
        };
        soundEvents.push(() => soundFX.playTapasServe());
        bumpQuestEvent(ctx, 'treatsServed', 1);
        const badgePt = getTableBadgeCoords(slot);
        floatingPopups.push(createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '+1', 'gold'));
      }
      server.carryingTapas = false;
      server.activeTask = null;
    }
    return true;
  }
  return false;
}
