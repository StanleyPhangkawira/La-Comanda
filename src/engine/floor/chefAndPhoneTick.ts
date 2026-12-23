import { CookingTicket } from '../../types/game';
import { soundFX } from '../../utils/sound';
import {
  getChefSpeedMultiplier,
} from '../inLevelUpgrades';
import {
  CHEF_SPEED_PX_PER_SEC,
  PHONE_RING_ANNOYANCE_INTERVAL_SEC,
  PHONE_RING_SOUND_INTERVAL_SEC,
} from '../floorSimHelpers';
import {
  createAlertFloatingPopup,
  createCheckoutFloatingPopup,
  createSmokePuff,
} from '../floatingPopups';
import { FloorTickContext, bumpQuestEvent } from './tickContext';

export function tickChefAndPhoneOrders(ctx: FloorTickContext): boolean {
  const {
    dt,
    slowPatienceDt,
    spawnDt,
    activeDeviceDt,
    menuOpenNow,
    isPhoneMenuOpenNow,
    wiringModalNow,
    activeHeartIntervalSec,
    hasPhoneOrders,
    effectiveLevelConfig,
    rng,
    totalTableParties,
    pendingParties,
    waitingQueue,
    slots,
    passSlots,
    chef,
    server,
    floatingPopups,
    smokePuffs,
    electricityOutage,
    soundEvents,
    createIncomingPhoneCall,
    roomCoords,
  } = ctx;

  const {
    chefStoveX: CHEF_STOVE_X,
    chefStoveY: CHEF_STOVE_Y,
    chefAisleX: CHEF_AISLE_X,
    chefPlaceX: CHEF_PLACE_X,
    passDropY: PASS_DROP_Y,
  } = roomCoords;

  // 3. Tick Chef Cooking, Orthogonal Delivery Walk, & Pass-Full Waiting
  const stepChefAlong = (destX: number, destY: number, maxStep: number) => {
    const dx = destX - chef.x;
    const dy = destY - chef.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      if (Math.abs(dx) > 0.5) chef.direction = dx < 0 ? 'left' : 'right';
      if (Math.abs(dx) <= maxStep) {
        chef.x = destX;
      } else {
        chef.x += Math.sign(dx) * maxStep;
      }
    } else {
      if (Math.abs(dy) > 0.5) chef.direction = dy < 0 ? 'up' : 'down';
      if (Math.abs(dy) <= maxStep) {
        chef.y = destY;
      } else {
        chef.y += Math.sign(dy) * maxStep;
      }
    }
  };

  const unlockedPassSlots = Math.max(
    1,
    Math.min(passSlots.length, ctx.inLevelUpgrades?.unlockedPassSlots ?? passSlots.length)
  );
  const findOpenPassSlot = (): number => {
    for (let i = 0; i < unlockedPassSlots; i++) {
      if (passSlots[i] === null) return i;
    }
    return -1;
  };
  const cookDt = activeDeviceDt * getChefSpeedMultiplier(ctx.inLevelUpgrades?.chefSpeedTier ?? 0);

  if (chef.state === 'IDLE') {
    chef.x = CHEF_STOVE_X;
    chef.y = CHEF_STOVE_Y;
    chef.direction = 'down';
    const hasOpenSlot = findOpenPassSlot() !== -1;
    if (!electricityOutage && hasOpenSlot && chef.orderQueue.length > 0) {
      const nextOrder = chef.orderQueue.shift()!;
      chef.activeOrder = nextOrder;
      chef.dishName = nextOrder.dishName;
      chef.state = 'COOKING';
    } else {
      chef.dishName = null;
    }
  } else if (chef.state === 'COOKING') {
    chef.x = CHEF_STOVE_X;
    chef.y = CHEF_STOVE_Y;
    chef.direction = 'up';
    if (!chef.activeOrder) {
      chef.state = 'IDLE';
      chef.dishName = null;
    } else {
      chef.activeOrder.remainingCookSec = Math.max(
        0,
        chef.activeOrder.remainingCookSec - cookDt
      );
      if (chef.activeOrder.remainingCookSec <= 0) {
        const dropIdx = findOpenPassSlot();
        if (dropIdx !== -1) {
          chef.carryingOrder = {
            ...chef.activeOrder,
            remainingCookSec: 0,
            ready: true,
          };
          chef.activeOrder = null;
          chef.targetPassSlot = dropIdx;
          chef.state = 'WALKING_TO_PASS';
        }
      }
    }
  } else if (chef.state === 'WALKING_TO_PASS') {
    if (!chef.carryingOrder) {
      chef.targetPassSlot = null;
      chef.dishName = null;
      chef.state = 'WALKING_TO_STOVE';
    } else {
      let targetSlot = chef.targetPassSlot;
      if (
        targetSlot === null ||
        targetSlot >= unlockedPassSlots ||
        passSlots[targetSlot] !== null
      ) {
        const fallbackIdx = findOpenPassSlot();
        targetSlot = fallbackIdx !== -1 ? fallbackIdx : null;
        chef.targetPassSlot = targetSlot;
      }
      if (targetSlot !== null) {
        const targetY = PASS_DROP_Y[targetSlot] ?? PASS_DROP_Y[0];
        const stepDist = CHEF_SPEED_PX_PER_SEC * dt;
        if (Math.abs(chef.y - targetY) > 1) {
          if (Math.abs(chef.x - CHEF_AISLE_X) > 1) {
            stepChefAlong(CHEF_AISLE_X, chef.y, stepDist);
          } else {
            chef.x = CHEF_AISLE_X;
            stepChefAlong(CHEF_AISLE_X, targetY, stepDist);
          }
        } else {
          chef.y = targetY;
          stepChefAlong(CHEF_PLACE_X, targetY, stepDist);
        }

        if (
          Math.abs(chef.x - CHEF_PLACE_X) <= 1 &&
          Math.abs(chef.y - targetY) <= 1
        ) {
          chef.x = CHEF_PLACE_X;
          chef.y = targetY;
          chef.direction = 'left';
          const placedTicket: CookingTicket = {
            ...chef.carryingOrder,
            remainingCookSec: 0,
            ready: true,
          };
          passSlots[targetSlot] = placedTicket;
          ctx.discreteDirty = true;
          chef.bellGlowSec = 1.4;
          soundEvents.push(() => soundFX.playKitchenReady());
          if (
            placedTicket.targetType === 'PACKAGING' &&
            ctx.activePhoneCall &&
            ctx.activePhoneCall.id === placedTicket.phoneOrderId
          ) {
            ctx.activePhoneCall.stage = 'READY_ON_PASS';
          } else {
            const slot = slots[placedTicket.slotIndex];
            if (slot?.state === 'OCCUPIED' && slot.party?.id === placedTicket.partyId) {
              slots[placedTicket.slotIndex] = {
                ...slot,
                party: {
                  ...slot.party,
                  orderStatus: 'READY_ON_PASS',
                },
              };
            }
          }
          chef.carryingOrder = null;
          chef.targetPassSlot = null;
          chef.dishName = null;
          chef.state = 'WALKING_TO_STOVE';
        }
      }
    }
  } else if (chef.state === 'WALKING_TO_STOVE') {
    const stepDist = CHEF_SPEED_PX_PER_SEC * dt;
    if (Math.abs(chef.y - CHEF_STOVE_Y) > 1) {
      if (Math.abs(chef.x - CHEF_AISLE_X) > 1) {
        stepChefAlong(CHEF_AISLE_X, chef.y, stepDist);
      } else {
        chef.x = CHEF_AISLE_X;
        stepChefAlong(CHEF_AISLE_X, CHEF_STOVE_Y, stepDist);
      }
    } else {
      chef.y = CHEF_STOVE_Y;
      stepChefAlong(CHEF_STOVE_X, CHEF_STOVE_Y, stepDist);
    }

    if (
      Math.abs(chef.x - CHEF_STOVE_X) <= 1 &&
      Math.abs(chef.y - CHEF_STOVE_Y) <= 1
    ) {
      chef.x = CHEF_STOVE_X;
      chef.y = CHEF_STOVE_Y;
      chef.direction = 'down';
      chef.state = 'IDLE';
    }
  }

  // 3b. Tick Telephone Takeout Orders, Hidden 10s Ring Penalty & Packaging Table Animation
  // Enforce a strict 1-minute (60s) grace period at the start of every shift before any phone call rings
  if (
    hasPhoneOrders &&
    ctx.elapsedShiftSec >= 60 &&
    ctx.pendingPhoneCalls > 0 &&
    !ctx.activePhoneCall &&
    !ctx.packagingSlot &&
    !electricityOutage
  ) {
    const spawnedPartiesNow = Math.max(0, totalTableParties - pendingParties.length);
    let occupiedCountNow = 0;
    let lastParty: (typeof slots)[number]['party'] = null;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (s.state === 'OCCUPIED' && s.party) {
        occupiedCountNow += 1;
        if (!lastParty) lastParty = s.party;
      }
    }
    const hasLiveDineIn =
      pendingParties.length > 0 || waitingQueue.length > 0 || occupiedCountNow > 0;

    if (!hasLiveDineIn) {
      ctx.skippedPhoneCalls = ctx.pendingPhoneCalls;
      ctx.pendingPhoneCalls = 0;
      ctx.phoneTriggerMilestones = [];
      ctx.discreteDirty = true;
    } else {
      const milestone = ctx.phoneTriggerMilestones[0];
      if (milestone && spawnedPartiesNow >= milestone.afterParty) {
        let nextDelay = milestone.delaySec - spawnDt;
        const isLastCustomerClosing =
          pendingParties.length === 0 &&
          waitingQueue.length === 0 &&
          occupiedCountNow <= 1 &&
          (!lastParty ||
            lastParty.phase === 'CELEBRATING_PAYMENT' ||
            lastParty.phase === 'WAITING_DESSERT' ||
            (lastParty.phase === 'EATING' && lastParty.phaseTimerSec <= 1.5));
        if (isLastCustomerClosing) {
          nextDelay = 0;
        }
        if (nextDelay <= 0) {
          ctx.phoneTriggerMilestones = ctx.phoneTriggerMilestones.slice(1);
          ctx.pendingPhoneCalls -= 1;
          ctx.activePhoneCall = createIncomingPhoneCall(
            effectiveLevelConfig,
            activeHeartIntervalSec,
            rng
          );
          ctx.discreteDirty = true;
          soundEvents.push(() => soundFX.playPhoneRing());
        } else {
          const nextMilestones = ctx.phoneTriggerMilestones.slice();
          nextMilestones[0] = { afterParty: milestone.afterParty, delaySec: nextDelay };
          ctx.phoneTriggerMilestones = nextMilestones;
        }
      }
    }
  }

  let triggerRingAnnoyance = false;
  if (ctx.activePhoneCall && ctx.activePhoneCall.stage === 'RINGING') {
    if (!electricityOutage) {
      const prevRingPhase = Math.floor(
        ctx.activePhoneCall.ringSoundCooldownSec / PHONE_RING_SOUND_INTERVAL_SEC
      );
      ctx.activePhoneCall.ringSoundCooldownSec += dt;
      if (
        Math.floor(ctx.activePhoneCall.ringSoundCooldownSec / PHONE_RING_SOUND_INTERVAL_SEC) >
        prevRingPhase
      ) {
        soundEvents.push(() => soundFX.playPhoneRing());
      }
    }

    ctx.activePhoneCall.unansweredRingTimerSec += slowPatienceDt;
    if (ctx.activePhoneCall.unansweredRingTimerSec >= PHONE_RING_ANNOYANCE_INTERVAL_SEC) {
      ctx.activePhoneCall.unansweredRingTimerSec -= PHONE_RING_ANNOYANCE_INTERVAL_SEC;
      triggerRingAnnoyance = true;
    }
  }

  if (ctx.activePhoneCall) {
    const phoneMenuBlocking = isPhoneMenuOpenNow && ctx.activePhoneCall.stage === 'ANSWERED';
    const phoneDrainDt = ctx.infinitePatience
      ? 0
      : electricityOutage
      ? wiringModalNow
        ? dt * 0.45
        : dt * 0.9
      : phoneMenuBlocking
      ? 0
      : menuOpenNow
      ? dt * 0.4
      : dt;
    ctx.activePhoneCall.secondsUntilHeartLoss -= phoneDrainDt;
    if (!ctx.infinitePatience && ctx.activePhoneCall.secondsUntilHeartLoss <= 0) {
      ctx.activePhoneCall.hearts -= 1;
      ctx.activePhoneCall.secondsUntilHeartLoss += activeHeartIntervalSec * 2;
    }
    if (ctx.infinitePatience) {
      ctx.activePhoneCall.hearts = Math.max(ctx.activePhoneCall.hearts, ctx.activePhoneCall.maxHearts);
    }
    if (!ctx.infinitePatience && ctx.activePhoneCall.hearts <= 0) {
      const deadPhoneId = ctx.activePhoneCall.id;
      ctx.angryDepartures += 1;
      ctx.activePhoneCall = null;
      smokePuffs.push(createSmokePuff(roomCoords.phoneX, roomCoords.phoneY - 26, 0.9));
      floatingPopups.push(
        createAlertFloatingPopup(roomCoords.phoneX, roomCoords.phoneY - 50, '✕')
      );
      soundEvents.push(() => soundFX.playPhoneHangup());
      for (let pIdx = 0; pIdx < passSlots.length; pIdx++) {
        if (passSlots[pIdx]?.phoneOrderId === deadPhoneId) {
          passSlots[pIdx] = null;
        }
      }
      chef.orderQueue = chef.orderQueue.filter((t) => t.phoneOrderId !== deadPhoneId);
      if (chef.activeOrder?.phoneOrderId === deadPhoneId) {
        chef.activeOrder = null;
        chef.dishName = null;
        chef.state = 'IDLE';
      }
      if (chef.carryingOrder?.phoneOrderId === deadPhoneId) {
        chef.carryingOrder = null;
        chef.targetPassSlot = null;
        chef.dishName = null;
        chef.state = 'WALKING_TO_STOVE';
      }
      server.heldTrays = server.heldTrays.filter((t) => t.phoneOrderId !== deadPhoneId);
    }
  }

  if (ctx.packagingSlot) {
    ctx.packagingSlot.timerSec -= activeDeviceDt;
    if (ctx.packagingSlot.timerSec <= 0) {
      ctx.scoreDelta += ctx.packagingSlot.payoutAmount;
      ctx.tipsDelta += ctx.packagingSlot.tipsAmount;
      ctx.servedDelta += 1;
      bumpQuestEvent(ctx, 'takeoutsServed', 1);
      floatingPopups.push(
        createCheckoutFloatingPopup(
          roomCoords.packagingX,
          roomCoords.packagingY - 50,
          ctx.packagingSlot.payoutAmount
        )
      );
      ctx.packagingSlot = null;
      soundEvents.push(() => {
        soundFX.playPackagingComplete();
        soundFX.playChaChing();
      });
    }
  }

  const effectiveRingAnnoyance = triggerRingAnnoyance && ctx.vinylActiveSec <= 0;
  if (effectiveRingAnnoyance) {
    const hasSittingGuests = slots.some(
      (s) => s.state === 'OCCUPIED' && s.party && s.party.phase !== 'CELEBRATING_PAYMENT'
    );
    if (hasSittingGuests) {
      soundEvents.push(() => soundFX.playRingAnnoyance());
    }
  }

  return effectiveRingAnnoyance;
}
