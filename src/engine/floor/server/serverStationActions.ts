import { ServerTask, StationWalkKind } from '../../../types/game';
import { soundFX } from '../../../utils/sound';
import {
  DRINK_CALM_FREEZE_SEC,
  PACKAGING_WRAP_SECONDS,
  PODIUM_USE_SEC,
  VINYL_ACTIVE_SEC,
  computeServerWaypoints,
} from '../../floorSimHelpers';
import { createBadgeFloatingPopup } from '../../floatingPopups';
import { WORLD11_AWNING_CRANK_COORDS, WORLD11_AWNING_DURATION_SEC } from '../../worldMechanics';
import { getStationCooldownMultiplier } from '../../inLevelUpgrades';
import { FloorTickContext, bumpQuestEvent } from '../tickContext';
import { getServerTaskDestination, isServerTaskValid } from './serverTaskDispatch';

function triggerVinylUse(ctx: FloorTickContext): void {
  if (
    ctx.hasVinylPlayer &&
    ctx.vinylUsesRemaining > 0 &&
    ctx.vinylCooldownSec <= 0 &&
    ctx.vinylActiveSec <= 0
  ) {
    ctx.vinylUsesRemaining -= 1;
    ctx.vinylActiveSec = VINYL_ACTIVE_SEC;
    ctx.soundEvents.push(() => soundFX.playVinylStart());
    ctx.floatingPopups.push(
      createBadgeFloatingPopup(ctx.roomCoords.vinylX, ctx.roomCoords.vinylY - 38, 'star', '♪', 'gold')
    );
  }
}

function triggerAwningUse(ctx: FloorTickContext): void {
  if (ctx.hasIndoorPatio && ctx.awningExtendedSec <= 0 && ctx.awningCooldownSec <= 0) {
    ctx.awningExtendedSec = WORLD11_AWNING_DURATION_SEC;
    ctx.soundEvents.push(() => soundFX.playEditorPop(0.86));
    ctx.floatingPopups.push(
      createBadgeFloatingPopup(
        WORLD11_AWNING_CRANK_COORDS.x,
        WORLD11_AWNING_CRANK_COORDS.y - 36,
        'star',
        '☂',
        'gold'
      )
    );
  }
}

function triggerPackagingWrap(ctx: FloorTickContext): void {
  const { server, upgradeEffects, soundEvents, advanceChain } = ctx;
  const trayIdx = server.heldTrays.findIndex((t) => t.targetType === 'PACKAGING');
  if (trayIdx === -1 || ctx.packagingSlot) return;

  const [tray] = server.heldTrays.splice(trayIdx, 1);
  const phoneScore = tray.pointsValue + Math.floor(160 / 6);
  const phoneTips = Math.floor((tray.tipsValue * upgradeEffects.tipMultiplier * 1.15) / 6);
  ctx.packagingSlot = {
    id: tray.id,
    callerName: ctx.activePhoneCall?.callerName ?? 'Phone To-Go',
    dishName: tray.dishName,
    colorId: tray.colorId,
    dishSeed: tray.dishSeed,
    timerSec: PACKAGING_WRAP_SECONDS,
    totalSec: PACKAGING_WRAP_SECONDS,
    payoutAmount: phoneScore,
    tipsAmount: phoneTips,
  };
  advanceChain('SERVE');
  soundEvents.push(() => soundFX.playPackagingWrap());
  ctx.activePhoneCall = null;
}

function triggerAnswerPhone(ctx: FloorTickContext): void {
  if (!ctx.activePhoneCall) return;
  if (ctx.activePhoneCall.stage === 'RINGING') {
    ctx.activePhoneCall.stage = 'ANSWERED';
    ctx.soundEvents.push(() => soundFX.playPhonePickup());
  } else {
    ctx.soundEvents.push(() => soundFX.playMenuOpen());
  }
  ctx.openPhoneMenu = true;
}

export function handleStationWalkArrival(
  ctx: FloorTickContext,
  stationKind: StationWalkKind,
  passSlotIndex?: number
): void {
  const { server, passSlots, soundEvents, hasPodium, hasElectricityPanel, hasPhoneOrders } = ctx;

  if (stationKind === 'PASS') {
    const candidateIdx =
      passSlotIndex !== undefined && passSlots[passSlotIndex]?.ready
        ? passSlotIndex
        : passSlots.findIndex((t) => t !== null && t.ready);
    if (candidateIdx !== -1 && passSlots[candidateIdx] && server.heldTrays.length < 2) {
      const picked = passSlots[candidateIdx]!;
      passSlots[candidateIdx] = null;
      server.heldTrays.push(picked);
      soundEvents.push(() => soundFX.playTrayPickup());
    }
    server.activeTask = null;
    return;
  }
  if (stationKind === 'PODIUM') {
    if (hasPodium && ctx.podiumReady && ctx.podiumActiveSec <= 0) {
      ctx.podiumReady = false;
      ctx.podiumActiveSec = PODIUM_USE_SEC;
      server.taskWaitSec = PODIUM_USE_SEC;
      server.activeTask = { type: 'USE_PODIUM' };
      soundEvents.push(() => soundFX.playPodiumStart());
    } else {
      server.activeTask = null;
    }
    return;
  }
  if (stationKind === 'VINYL') {
    triggerVinylUse(ctx);
  } else if (stationKind === 'AWNING') {
    triggerAwningUse(ctx);
  } else if (stationKind === 'PANEL') {
    if (hasElectricityPanel && ctx.electricityOutage) ctx.openWiringModal = true;
  } else if (stationKind === 'PHONE') {
    if (
      hasPhoneOrders &&
      ctx.activePhoneCall &&
      (ctx.activePhoneCall.stage === 'RINGING' || ctx.activePhoneCall.stage === 'ANSWERED')
    ) {
      triggerAnswerPhone(ctx);
    }
  } else if (stationKind === 'PACKAGING') {
    if (hasPhoneOrders) triggerPackagingWrap(ctx);
  }
  server.activeTask = null;
}

export function handleDirectStationTaskArrival(ctx: FloorTickContext, task: ServerTask): void {
  const {
    server,
    slots,
    passSlots,
    upgradeEffects,
    floatingPopups,
    soundEvents,
    extraObstacles,
    roomSize,
    roomCoords,
    compactTableFront,
  } = ctx;

  if (task.type === 'PICKUP_TRAY') {
    const tIdx = passSlots.findIndex((t) => t !== null && t.id === task.ticketId && t.ready);
    if (tIdx !== -1 && server.heldTrays.length < 2) {
      const picked = passSlots[tIdx]!;
      passSlots[tIdx] = null;
      server.heldTrays.push(picked);
      soundEvents.push(() => soundFX.playTrayPickup());
    }
    server.activeTask = null;
  } else if (task.type === 'DRINK_WAITING') {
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
      const wIdx = ctx.waitingQueue.findIndex((p) => p.id === task.partyId);
      if (wIdx >= 0) {
        const wy = roomCoords.waitingSlotY[wIdx] ?? roomCoords.waitingSlotY[0];
        floatingPopups.push(
          createBadgeFloatingPopup(roomCoords.waitingX, wy - 50, 'heart', '+1 ❄', 'heart')
        );
      }
      ctx.waitingQueue = ctx.waitingQueue.map((p) =>
        p.id === task.partyId
          ? {
              ...p,
              hearts: Math.min(p.maxHearts, p.hearts + 1),
              happyTimerSec: 0.9,
              calmFreezeSec: DRINK_CALM_FREEZE_SEC,
            }
          : p
      );
      server.carryingDrink = false;
      bumpQuestEvent(ctx, 'drinksServed', 1);
      soundEvents.push(() => soundFX.playDrinkServe());
      server.activeTask = null;
    }
  } else if (task.type === 'USE_PODIUM') {
    ctx.podiumReady = false;
    ctx.podiumActiveSec = PODIUM_USE_SEC;
    server.taskWaitSec = PODIUM_USE_SEC;
    soundEvents.push(() => soundFX.playPodiumStart());
  } else if (task.type === 'USE_VINYL') {
    triggerVinylUse(ctx);
    server.activeTask = null;
  } else if (task.type === 'USE_AWNING') {
    triggerAwningUse(ctx);
    server.activeTask = null;
  } else if (task.type === 'FIX_ELECTRICITY') {
    ctx.openWiringModal = true;
    server.activeTask = null;
  } else if (task.type === 'ANSWER_PHONE') {
    if (ctx.activePhoneCall && ctx.activePhoneCall.id === task.phoneOrderId) {
      triggerAnswerPhone(ctx);
    }
    server.activeTask = null;
  } else if (task.type === 'SERVE_PACKAGING') {
    triggerPackagingWrap(ctx);
    server.activeTask = null;
  }
}
