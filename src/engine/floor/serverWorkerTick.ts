import { ServerTask } from '../../types/game';
import { soundFX } from '../../utils/sound';
import {
  BUS_CLEAN_SECONDS,
  DESSERT_EATING_SECONDS,
  DRINK_CALM_FREEZE_SEC,
  PACKAGING_WRAP_SECONDS,
  PHOTO_SNAP_WAIT_SEC,
  PODIUM_RECHARGE_SEC,
  PODIUM_USE_SEC,
  SERVER_SPEED_PX_PER_SEC,
  TAPAS_EATING_SECONDS,
  VINYL_ACTIVE_SEC,
  computeServerWaypoints,
  resolveStationArrivalFacing,
  resolveStationWalkDestination,
} from '../floorSimHelpers';
import { createBadgeFloatingPopup, createCleanSparklePopup } from '../floatingPopups';
import { playCleanTableSparkleSfx } from '../../utils/dragFeedbackSfx';
import { getTableBadgeCoords } from '../shiftTicketHelpers';
import {
  ARCHETYPE_RULES,
  getTableServiceAnchor,
} from '../tableProgression';
import { FloorTickContext } from './tickContext';
import {
  WORLD11_AWNING_CRANK_COORDS,
  WORLD11_AWNING_DURATION_SEC,
  computeWorldSeatingTipMultiplier,
  getBusCleanDurationForSlot,
} from '../worldMechanics';
import {
  getBarGroupCenterX,
  transitionBarGroupState,
} from '../counterBarLogic';

export function tickServerWorker(ctx: FloorTickContext): void {
  const {
    serverDt,
    isMobileViewportNow,
    hasPodium,
    hasElectricityPanel,
    hasPhoneOrders,
    upgradeEffects,
    slots,
    passSlots,
    server,
    floatingPopups,
    soundEvents,
    extraObstacles,
    advanceChain,
    roomSize,
    roomCoords,
    compactTableFront,
  } = ctx;

  const isTaskStillValid = (task: ServerTask): boolean => {
    switch (task.type) {
      case 'ORDER': {
        const s = slots[task.slotIndex];
        return Boolean(
          s?.state === 'OCCUPIED' &&
            s.party?.phase === 'READY_TO_ORDER' &&
            s.party.orderStatus === 'WAITING_ORDER'
        );
      }
      case 'PHOTO': {
        const s = slots[task.slotIndex];
        return Boolean(
          s?.state === 'OCCUPIED' &&
            s.party?.photoPending &&
            s.party.phase !== 'CELEBRATING_PAYMENT'
        );
      }
      case 'PICKUP_TRAY':
        return (
          server.heldTrays.length < 2 &&
          passSlots.some((t) => t !== null && t.id === task.ticketId && t.ready)
        );
      case 'SERVE_TRAY': {
        const s = slots[task.slotIndex];
        const hasTray = server.heldTrays.some((t) => t.slotIndex === task.slotIndex);
        return Boolean(s?.state === 'OCCUPIED' && s.party && hasTray);
      }
      case 'BUS':
        return slots[task.slotIndex]?.state === 'DIRTY';
      case 'DRINK_WAITING':
        return (
          (ctx.coolerReady || server.carryingDrink) &&
          ctx.waitingQueue.some((w) => w.id === task.partyId)
        );
      case 'DRINK_TABLE': {
        const s = slots[task.slotIndex];
        return Boolean(
          (ctx.coolerReady || server.carryingDrink) &&
            s?.state === 'OCCUPIED' &&
            s.party &&
            s.party.phase !== 'CELEBRATING_PAYMENT'
        );
      }
      case 'USE_PODIUM':
        return hasPodium && (ctx.podiumReady || ctx.podiumActiveSec > 0);
      case 'USE_VINYL':
        return (
          ctx.hasVinylPlayer &&
          ctx.vinylUsesRemaining > 0 &&
          ctx.vinylCooldownSec <= 0 &&
          ctx.vinylActiveSec <= 0
        );
      case 'USE_AWNING':
        return (
          ctx.hasIndoorPatio &&
          ctx.awningExtendedSec <= 0 &&
          ctx.awningCooldownSec <= 0
        );
      case 'SERVE_DESSERT': {
        const s = slots[task.slotIndex];
        return Boolean(s?.state === 'OCCUPIED' && s.party?.phase === 'WAITING_DESSERT');
      }
      case 'SERVE_TAPAS': {
        const s = slots[task.slotIndex];
        return Boolean(
          s?.state === 'OCCUPIED' &&
            s.party &&
            s.party.wantsTapas &&
            !s.party.tapasServed &&
            (s.party.phase === 'READING_MENU' || s.party.phase === 'READY_TO_ORDER') &&
            s.party.orderStatus !== 'SERVED'
        );
      }
      case 'FIX_ELECTRICITY':
        return hasElectricityPanel && ctx.electricityOutage;
      case 'ANSWER_PHONE':
        return Boolean(
          hasPhoneOrders &&
            ctx.activePhoneCall &&
            ctx.activePhoneCall.id === task.phoneOrderId &&
            (ctx.activePhoneCall.stage === 'RINGING' ||
              ctx.activePhoneCall.stage === 'ANSWERED')
        );
      case 'SERVE_PACKAGING':
        return Boolean(
          hasPhoneOrders &&
            !ctx.packagingSlot &&
            server.heldTrays.some((t) => t.targetType === 'PACKAGING')
        );
      case 'MOVE_TO':
      case 'WALK_STATION':
        return true;
    }
  };

  const getTaskDestination = (
    task: ServerTask,
    carryingDrinkFlag: boolean,
    carryingDessertFlag: boolean,
    carryingTapasFlag: boolean
  ): { x: number; y: number } => {
    if (task.type === 'WALK_STATION') {
      return resolveStationWalkDestination(
        task.stationKind,
        server.x,
        server.y,
        slots,
        extraObstacles,
        task.slotIndex,
        task.passSlotIndex,
        isMobileViewportNow,
        roomSize,
        compactTableFront
      );
    }
    if (task.type === 'DRINK_WAITING' || task.type === 'DRINK_TABLE') {
      if (!carryingDrinkFlag) {
        return { x: roomCoords.coolerWalkX, y: roomCoords.coolerWalkY };
      }
    }
    if (task.type === 'SERVE_DESSERT') {
      if (!carryingDessertFlag) {
        return { x: roomCoords.dessertWalkX, y: roomCoords.dessertWalkY };
      }
    }
    if (task.type === 'SERVE_TAPAS') {
      if (!carryingTapasFlag) {
        return { x: roomCoords.tapasWalkX, y: roomCoords.tapasWalkY };
      }
    }
    if (task.type === 'USE_PODIUM') {
      return { x: roomCoords.podiumWalkX, y: roomCoords.podiumWalkY };
    }
    if (task.type === 'USE_VINYL') {
      return { x: roomCoords.vinylWalkX, y: roomCoords.vinylWalkY };
    }
    if (task.type === 'USE_AWNING') {
      return { x: WORLD11_AWNING_CRANK_COORDS.walkX, y: WORLD11_AWNING_CRANK_COORDS.walkY };
    }
    if (task.type === 'FIX_ELECTRICITY') {
      return { x: roomCoords.panelWalkX, y: roomCoords.panelWalkY };
    }
    if (task.type === 'ANSWER_PHONE') {
      return { x: roomCoords.phoneWalkX, y: roomCoords.phoneWalkY };
    }
    if (task.type === 'SERVE_PACKAGING') {
      return { x: roomCoords.packagingWalkX, y: roomCoords.packagingWalkY };
    }
    if (
      task.type === 'ORDER' ||
      task.type === 'PHOTO' ||
      task.type === 'SERVE_TRAY' ||
      task.type === 'BUS' ||
      task.type === 'DRINK_TABLE' ||
      task.type === 'SERVE_DESSERT' ||
      task.type === 'SERVE_TAPAS'
    ) {
      const targetSlot = slots[task.slotIndex];
      if (!targetSlot) return { x: server.x, y: server.y };
      return getTableServiceAnchor(
        server.x,
        server.y,
        targetSlot,
        slots,
        extraObstacles,
        roomSize,
        compactTableFront
      );
    }
    if (task.type === 'PICKUP_TRAY') {
      const actualIdx = passSlots.findIndex((t) => t !== null && t.id === task.ticketId);
      const slotIdx = actualIdx >= 0 ? actualIdx : task.passSlotIndex;
      return {
        x: roomCoords.passWalkX,
        y: roomCoords.passDropY[slotIdx] ?? roomCoords.passWalkY,
      };
    }
    if (task.type === 'MOVE_TO') {
      return { x: task.x, y: task.y };
    }
    const wIdx = ctx.waitingQueue.findIndex((p) => p.id === task.partyId);
    return {
      x: roomCoords.waitingWalkX,
      y: roomCoords.waitingSlotY[wIdx >= 0 ? wIdx : 0] ?? roomCoords.waitingSlotY[0],
    };
  };

  while (!server.activeTask && server.taskQueue.length > 0) {
    const candidate = server.taskQueue.shift()!;
    if (isTaskStillValid(candidate)) {
      server.activeTask = candidate;
      server.taskWaitSec = 0;
      const dest = getTaskDestination(
        candidate,
        server.carryingDrink,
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
        compactTableFront
      );
    }
  }

  if (server.activeTask && !isTaskStillValid(server.activeTask)) {
    if (
      server.activeTask.type === 'DRINK_WAITING' ||
      server.activeTask.type === 'DRINK_TABLE'
    ) {
      server.carryingDrink = false;
    }
    if (server.activeTask.type === 'SERVE_DESSERT') {
      server.carryingDessert = false;
    }
    if (server.activeTask.type === 'SERVE_TAPAS') {
      server.carryingTapas = false;
    }
    server.activeTask = null;
    server.waypoints = [];
    server.taskWaitSec = 0;
  }

  if (!server.activeTask) return;

  const task = server.activeTask;
  if (server.taskWaitSec > 0) {
    server.taskWaitSec -= serverDt;
    if (task.type === 'USE_PODIUM') {
      ctx.podiumActiveSec = Math.max(0, server.taskWaitSec);
    }
    if (server.taskWaitSec <= 0) {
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
          floatingPopups.push(
            createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '+1', 'gold')
          );
        }
      } else if (task.type === 'USE_PODIUM') {
        ctx.podiumActiveSec = 0;
        ctx.podiumCooldownSec = PODIUM_RECHARGE_SEC;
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
          const busBase = Math.floor(45 / 6);
          ctx.scoreDelta += busBase + upgradeEffects.busBonusPoints;
          ctx.tipsDelta += Math.floor((6 * upgradeEffects.tipMultiplier) / 6);
          soundEvents.push(() => {
            soundFX.playTakeDishes();
            playCleanTableSparkleSfx();
          });
          const nextSlots = transitionBarGroupState(slots, task.slotIndex, 'EMPTY');
          for (let i = 0; i < slots.length; i++) {
            slots[i] = nextSlots[i];
          }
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
    return;
  }

  let remainingStep = SERVER_SPEED_PX_PER_SEC * serverDt;
  while (remainingStep > 0 && server.waypoints.length > 0) {
    const wp = server.waypoints[0];
    const dx = wp.x - server.x;
    const dy = wp.y - server.y;
    const segDist = Math.abs(dx) + Math.abs(dy);

    if (Math.abs(dx) >= Math.abs(dy)) {
      if (Math.abs(dx) > 0.5) {
        const dir = dx < 0 ? 'left' : 'right';
        server.facing = dir;
        server.direction = dir;
      }
    } else if (Math.abs(dy) > 0.5) {
      server.direction = dy < 0 ? 'up' : 'down';
    }

    if (segDist <= remainingStep) {
      server.x = wp.x;
      server.y = wp.y;
      server.waypoints.shift();
      remainingStep -= segDist;
    } else {
      if (Math.abs(dx) >= Math.abs(dy)) {
        server.x += Math.sign(dx) * remainingStep;
      } else {
        server.y += Math.sign(dy) * remainingStep;
      }
      remainingStep = 0;
    }
  }

  if (server.waypoints.length > 0) return;

  const pickingUpDrinkNow =
    (task.type === 'DRINK_WAITING' || task.type === 'DRINK_TABLE') && !server.carryingDrink;
  const pickingUpDessertNow = task.type === 'SERVE_DESSERT' && !server.carryingDessert;
  const pickingUpTapasNow = task.type === 'SERVE_TAPAS' && !server.carryingTapas;

  if (task.type === 'WALK_STATION') {
    const arr = resolveStationArrivalFacing(
      task.stationKind,
      server.y,
      slots,
      task.slotIndex
    );
    server.direction = arr.direction;
    if (arr.facing) server.facing = arr.facing;
  } else if (
    pickingUpDrinkNow ||
    pickingUpDessertNow ||
    task.type === 'PICKUP_TRAY' ||
    task.type === 'FIX_ELECTRICITY'
  ) {
    server.direction = 'right';
    server.facing = 'right';
  } else if (pickingUpTapasNow || task.type === 'USE_VINYL') {
    server.direction = 'down';
  } else if (task.type === 'USE_AWNING') {
    server.direction = 'up';
  } else if (task.type === 'ANSWER_PHONE' || task.type === 'SERVE_PACKAGING') {
    server.direction = 'down';
  } else if ('slotIndex' in task && task.slotIndex !== undefined) {
    const targetSl = slots[task.slotIndex];
    if (targetSl) {
      server.direction = targetSl.y >= server.y ? 'down' : 'up';
    }
  } else if (task.type === 'MOVE_TO') {
    // Keep current arrival facing direction on open floor
  } else {
    server.direction = 'left';
    server.facing = 'left';
  }

  const serveTableSlotTray = (slotIdx: number, trayIdx: number) => {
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
  };

  if (task.type === 'MOVE_TO') {
    server.activeTask = null;
  } else if (task.type === 'WALK_STATION') {
    if (task.stationKind === 'TABLE' && task.slotIndex !== undefined) {
      const sIdx = task.slotIndex;
      const s = slots[sIdx];
      if (s?.state === 'DIRTY') {
        server.activeTask = { type: 'BUS', slotIndex: sIdx };
        server.taskWaitSec = getBusCleanDurationForSlot(s, BUS_CLEAN_SECONDS);
        soundEvents.push(() => soundFX.playTableWipe());
      } else if (s?.state === 'OCCUPIED' && s.party) {
        if (s.party.photoPending) {
          soundEvents.push(() => soundFX.playCameraSnap());
          server.activeTask = { type: 'PHOTO', slotIndex: sIdx };
          server.taskWaitSec = PHOTO_SNAP_WAIT_SEC;
          server.cameraFlashSec = PHOTO_SNAP_WAIT_SEC;
        } else {
          const heldTrayIdx = server.heldTrays.findIndex(
            (t) => t.slotIndex === sIdx && t.targetType !== 'PACKAGING'
          );
          if (heldTrayIdx !== -1) {
            serveTableSlotTray(sIdx, heldTrayIdx);
            server.activeTask = null;
          } else if (
            s.party.phase === 'READY_TO_ORDER' &&
            s.party.orderStatus === 'WAITING_ORDER'
          ) {
            ctx.openMenuSlot = sIdx;
            soundEvents.push(() => soundFX.playMenuOpen());
            server.activeTask = null;
          } else {
            server.activeTask = null;
          }
        }
      } else {
        server.activeTask = null;
      }
    } else if (task.stationKind === 'PASS') {
      const candidateIdx =
        task.passSlotIndex !== undefined && passSlots[task.passSlotIndex]?.ready
          ? task.passSlotIndex
          : passSlots.findIndex((t) => t !== null && t.ready);
      if (candidateIdx !== -1 && passSlots[candidateIdx] && server.heldTrays.length < 2) {
        const picked = passSlots[candidateIdx]!;
        passSlots[candidateIdx] = null;
        server.heldTrays.push(picked);
        soundEvents.push(() => soundFX.playTrayPickup());
      }
      server.activeTask = null;
    } else if (task.stationKind === 'PODIUM') {
      if (hasPodium && ctx.podiumReady && ctx.podiumActiveSec <= 0) {
        ctx.podiumReady = false;
        ctx.podiumActiveSec = PODIUM_USE_SEC;
        server.taskWaitSec = PODIUM_USE_SEC;
        server.activeTask = { type: 'USE_PODIUM' };
        soundEvents.push(() => soundFX.playPodiumStart());
      } else {
        server.activeTask = null;
      }
    } else if (task.stationKind === 'VINYL') {
      if (
        ctx.hasVinylPlayer &&
        ctx.vinylUsesRemaining > 0 &&
        ctx.vinylCooldownSec <= 0 &&
        ctx.vinylActiveSec <= 0
      ) {
        ctx.vinylUsesRemaining -= 1;
        ctx.vinylActiveSec = VINYL_ACTIVE_SEC;
        soundEvents.push(() => soundFX.playVinylStart());
        floatingPopups.push(
          createBadgeFloatingPopup(roomCoords.vinylX, roomCoords.vinylY - 38, 'star', '♪', 'gold')
        );
      }
      server.activeTask = null;
    } else if (task.stationKind === 'AWNING') {
      if (ctx.hasIndoorPatio && ctx.awningExtendedSec <= 0 && ctx.awningCooldownSec <= 0) {
        ctx.awningExtendedSec = WORLD11_AWNING_DURATION_SEC;
        soundEvents.push(() => soundFX.playUiClick());
        floatingPopups.push(
          createBadgeFloatingPopup(
            WORLD11_AWNING_CRANK_COORDS.x,
            WORLD11_AWNING_CRANK_COORDS.y - 36,
            'star',
            '☂',
            'gold'
          )
        );
      }
      server.activeTask = null;
    } else if (task.stationKind === 'PANEL') {
      if (hasElectricityPanel && ctx.electricityOutage) {
        ctx.openWiringModal = true;
      }
      server.activeTask = null;
    } else if (task.stationKind === 'PHONE') {
      if (
        hasPhoneOrders &&
        ctx.activePhoneCall &&
        (ctx.activePhoneCall.stage === 'RINGING' || ctx.activePhoneCall.stage === 'ANSWERED')
      ) {
        if (ctx.activePhoneCall.stage === 'RINGING') {
          ctx.activePhoneCall.stage = 'ANSWERED';
          soundEvents.push(() => soundFX.playPhonePickup());
        } else {
          soundEvents.push(() => soundFX.playMenuOpen());
        }
        ctx.openPhoneMenu = true;
      }
      server.activeTask = null;
    } else if (task.stationKind === 'PACKAGING') {
      const toGoIdx = server.heldTrays.findIndex((t) => t.targetType === 'PACKAGING');
      if (hasPhoneOrders && toGoIdx !== -1 && !ctx.packagingSlot) {
        const [tray] = server.heldTrays.splice(toGoIdx, 1);
        const phoneScore = tray.pointsValue + Math.floor(160 / 6);
        const phoneTips = Math.floor(
          (tray.tipsValue * upgradeEffects.tipMultiplier * 1.15) / 6
        );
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
      server.activeTask = null;
    } else {
      server.activeTask = null;
    }
  } else if (task.type === 'ORDER') {
    ctx.openMenuSlot = task.slotIndex;
    soundEvents.push(() => soundFX.playMenuOpen());
    server.activeTask = null;
  } else if (task.type === 'PHOTO') {
    soundEvents.push(() => soundFX.playCameraSnap());
    server.taskWaitSec = PHOTO_SNAP_WAIT_SEC;
    server.cameraFlashSec = PHOTO_SNAP_WAIT_SEC;
  } else if (task.type === 'PICKUP_TRAY') {
    const tIdx = passSlots.findIndex((t) => t !== null && t.id === task.ticketId && t.ready);
    if (tIdx !== -1 && server.heldTrays.length < 2) {
      const picked = passSlots[tIdx]!;
      passSlots[tIdx] = null;
      server.heldTrays.push(picked);
      soundEvents.push(() => soundFX.playTrayPickup());
    }
    server.activeTask = null;
  } else if (task.type === 'SERVE_TRAY') {
    const trayIdx = server.heldTrays.findIndex(
      (t) => t.slotIndex === task.slotIndex && t.targetType !== 'PACKAGING'
    );
    const slot = slots[task.slotIndex];
    if (trayIdx !== -1 && slot?.state === 'OCCUPIED' && slot.party) {
      serveTableSlotTray(task.slotIndex, trayIdx);
    }
    server.activeTask = null;
  } else if (task.type === 'BUS') {
    const slot = slots[task.slotIndex];
    if (slot?.state === 'DIRTY') {
      server.taskWaitSec = getBusCleanDurationForSlot(slot, BUS_CLEAN_SECONDS);
      soundEvents.push(() => soundFX.playTableWipe());
    } else {
      server.activeTask = null;
    }
  } else if (task.type === 'DRINK_WAITING') {
    if (!server.carryingDrink) {
      server.carryingDrink = true;
      ctx.coolerReady = false;
      ctx.coolerCooldownSec = upgradeEffects.drinkCooldownSec;
      soundEvents.push(() => soundFX.playTrayPickup());
      if (isTaskStillValid(task)) {
        const dest = getTaskDestination(task, true, server.carryingDessert, server.carryingTapas);
        server.waypoints = computeServerWaypoints(
          server.x,
          server.y,
          dest.x,
          dest.y,
          slots,
          extraObstacles,
          roomSize,
          compactTableFront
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
      soundEvents.push(() => soundFX.playDrinkServe());
      server.activeTask = null;
    }
  } else if (task.type === 'DRINK_TABLE') {
    if (!server.carryingDrink) {
      server.carryingDrink = true;
      ctx.coolerReady = false;
      ctx.coolerCooldownSec = upgradeEffects.drinkCooldownSec;
      soundEvents.push(() => soundFX.playTrayPickup());
      if (isTaskStillValid(task)) {
        const dest = getTaskDestination(task, true, server.carryingDessert, server.carryingTapas);
        server.waypoints = computeServerWaypoints(
          server.x,
          server.y,
          dest.x,
          dest.y,
          slots,
          extraObstacles,
          roomSize,
          compactTableFront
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
        const badgePt = getTableBadgeCoords(slot);
        floatingPopups.push(
          createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '+1 ❄', 'heart')
        );
      }
      server.carryingDrink = false;
      server.activeTask = null;
    }
  } else if (task.type === 'USE_PODIUM') {
    ctx.podiumReady = false;
    ctx.podiumActiveSec = PODIUM_USE_SEC;
    server.taskWaitSec = PODIUM_USE_SEC;
    soundEvents.push(() => soundFX.playPodiumStart());
  } else if (task.type === 'USE_VINYL') {
    if (
      ctx.hasVinylPlayer &&
      ctx.vinylUsesRemaining > 0 &&
      ctx.vinylCooldownSec <= 0 &&
      ctx.vinylActiveSec <= 0
    ) {
      ctx.vinylUsesRemaining -= 1;
      ctx.vinylActiveSec = VINYL_ACTIVE_SEC;
      soundEvents.push(() => soundFX.playVinylStart());
      floatingPopups.push(
        createBadgeFloatingPopup(roomCoords.vinylX, roomCoords.vinylY - 38, 'star', '♪', 'gold')
      );
    }
    server.activeTask = null;
  } else if (task.type === 'USE_AWNING') {
    if (ctx.hasIndoorPatio && ctx.awningExtendedSec <= 0 && ctx.awningCooldownSec <= 0) {
      ctx.awningExtendedSec = WORLD11_AWNING_DURATION_SEC;
      soundEvents.push(() => soundFX.playUiClick());
      floatingPopups.push(
        createBadgeFloatingPopup(
          WORLD11_AWNING_CRANK_COORDS.x,
          WORLD11_AWNING_CRANK_COORDS.y - 36,
          'star',
          '☂',
          'gold'
        )
      );
    }
    server.activeTask = null;
  } else if (task.type === 'SERVE_DESSERT') {
    if (!server.carryingDessert) {
      server.carryingDessert = true;
      soundEvents.push(() => soundFX.playTrayPickup());
      if (isTaskStillValid(task)) {
        const dest = getTaskDestination(task, server.carryingDrink, true, server.carryingTapas);
        server.waypoints = computeServerWaypoints(
          server.x,
          server.y,
          dest.x,
          dest.y,
          slots,
          extraObstacles,
          roomSize,
          compactTableFront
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
        const badgePt = getTableBadgeCoords(slot);
        floatingPopups.push(
          createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '+1', 'gold')
        );
      }
      server.carryingDessert = false;
      server.activeTask = null;
    }
  } else if (task.type === 'SERVE_TAPAS') {
    if (!server.carryingTapas) {
      server.carryingTapas = true;
      soundEvents.push(() => soundFX.playTrayPickup());
      if (isTaskStillValid(task)) {
        const dest = getTaskDestination(task, server.carryingDrink, server.carryingDessert, true);
        server.waypoints = computeServerWaypoints(
          server.x,
          server.y,
          dest.x,
          dest.y,
          slots,
          extraObstacles,
          roomSize,
          compactTableFront
        );
      } else {
        server.carryingTapas = false;
        server.activeTask = null;
      }
    } else {
      const slot = slots[task.slotIndex];
      if (slot?.state === 'OCCUPIED' && slot.party) {
        const arch = ARCHETYPE_RULES[slot.party.archetype];
        const tapasScore = Math.floor(80 / 6);
        const tapasTip = Math.floor(
          (15 * arch.tipMultiplier * upgradeEffects.tipMultiplier) / 6
        );
        ctx.scoreDelta += tapasScore;
        ctx.tipsDelta += tapasTip;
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
        const badgePt = getTableBadgeCoords(slot);
        floatingPopups.push(
          createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '+1', 'gold')
        );
      }
      server.carryingTapas = false;
      server.activeTask = null;
    }
  } else if (task.type === 'FIX_ELECTRICITY') {
    ctx.openWiringModal = true;
    server.activeTask = null;
  } else if (task.type === 'ANSWER_PHONE') {
    if (ctx.activePhoneCall && ctx.activePhoneCall.id === task.phoneOrderId) {
      if (ctx.activePhoneCall.stage === 'RINGING') {
        ctx.activePhoneCall.stage = 'ANSWERED';
        soundEvents.push(() => soundFX.playPhonePickup());
      } else {
        soundEvents.push(() => soundFX.playMenuOpen());
      }
      ctx.openPhoneMenu = true;
    }
    server.activeTask = null;
  } else if (task.type === 'SERVE_PACKAGING') {
    const trayIdx = server.heldTrays.findIndex((t) => t.targetType === 'PACKAGING');
    if (trayIdx !== -1 && !ctx.packagingSlot) {
      const [tray] = server.heldTrays.splice(trayIdx, 1);
      const phoneScore = tray.pointsValue + Math.floor(160 / 6);
      const phoneTips = Math.floor(
        (tray.tipsValue * upgradeEffects.tipMultiplier * 1.15) / 6
      );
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
    server.activeTask = null;
  }
}
