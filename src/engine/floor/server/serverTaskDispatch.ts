import { ServerTask } from '../../../types/game';
import {
  computeServerWaypoints,
  resolveStationArrivalFacing,
  resolveStationWalkDestination,
} from '../../floorSimHelpers';
import {
  getFloorElevationAt,
  resolveTableSurfaceElevationY,
} from '../../floorTopology';
import { getTableServiceAnchorAtElevation } from '../../topology/stairPortalRouting';
import { WORLD11_AWNING_CRANK_COORDS } from '../../worldMechanics';
import { FloorTickContext } from '../tickContext';

export function isServerTaskValid(ctx: FloorTickContext, task: ServerTask): boolean {
  const { slots, passSlots, server, hasPodium, hasElectricityPanel, hasPhoneOrders } = ctx;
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
}

export function getServerTaskDestination(
  ctx: FloorTickContext,
  task: ServerTask,
  carryingDrinkFlag: boolean,
  carryingDessertFlag: boolean,
  carryingTapasFlag: boolean
): { x: number; y: number; elevationY: number } {
  const {
    server,
    slots,
    passSlots,
    extraObstacles,
    isMobileViewportNow,
    roomSize,
    roomCoords,
    compactTableFront,
  } = ctx;
  const groundElev = (x: number, y: number) =>
    ctx.topology ? getFloorElevationAt(x, y, ctx.topology, false) : 0;

  if (task.type === 'WALK_STATION') {
    const dest = resolveStationWalkDestination(
      task.stationKind,
      server.x,
      server.y,
      slots,
      extraObstacles,
      task.slotIndex,
      task.passSlotIndex,
      isMobileViewportNow,
      roomSize,
      compactTableFront,
      ctx.topology
    );
    if (task.stationKind === 'TABLE' && typeof task.slotIndex === 'number') {
      const sl = slots[task.slotIndex];
      return { ...dest, elevationY: sl ? resolveTableSurfaceElevationY(sl, ctx.topology) : 0 };
    }
    return { ...dest, elevationY: groundElev(dest.x, dest.y) };
  }
  if ((task.type === 'DRINK_WAITING' || task.type === 'DRINK_TABLE') && !carryingDrinkFlag) {
    return {
      x: roomCoords.coolerWalkX,
      y: roomCoords.coolerWalkY,
      elevationY: groundElev(roomCoords.coolerWalkX, roomCoords.coolerWalkY),
    };
  }
  if (task.type === 'SERVE_DESSERT' && !carryingDessertFlag) {
    return {
      x: roomCoords.dessertWalkX,
      y: roomCoords.dessertWalkY,
      elevationY: groundElev(roomCoords.dessertWalkX, roomCoords.dessertWalkY),
    };
  }
  if (task.type === 'SERVE_TAPAS' && !carryingTapasFlag) {
    return {
      x: roomCoords.tapasWalkX,
      y: roomCoords.tapasWalkY,
      elevationY: groundElev(roomCoords.tapasWalkX, roomCoords.tapasWalkY),
    };
  }
  if (task.type === 'USE_PODIUM') {
    return {
      x: roomCoords.podiumWalkX,
      y: roomCoords.podiumWalkY,
      elevationY: groundElev(roomCoords.podiumWalkX, roomCoords.podiumWalkY),
    };
  }
  if (task.type === 'USE_VINYL') {
    return {
      x: roomCoords.vinylWalkX,
      y: roomCoords.vinylWalkY,
      elevationY: groundElev(roomCoords.vinylWalkX, roomCoords.vinylWalkY),
    };
  }
  if (task.type === 'USE_AWNING') {
    return {
      x: WORLD11_AWNING_CRANK_COORDS.walkX,
      y: WORLD11_AWNING_CRANK_COORDS.walkY,
      elevationY: groundElev(WORLD11_AWNING_CRANK_COORDS.walkX, WORLD11_AWNING_CRANK_COORDS.walkY),
    };
  }
  if (task.type === 'FIX_ELECTRICITY') {
    return {
      x: roomCoords.panelWalkX,
      y: roomCoords.panelWalkY,
      elevationY: groundElev(roomCoords.panelWalkX, roomCoords.panelWalkY),
    };
  }
  if (task.type === 'ANSWER_PHONE') {
    return {
      x: roomCoords.phoneWalkX,
      y: roomCoords.phoneWalkY,
      elevationY: groundElev(roomCoords.phoneWalkX, roomCoords.phoneWalkY),
    };
  }
  if (task.type === 'SERVE_PACKAGING') {
    return {
      x: roomCoords.packagingWalkX,
      y: roomCoords.packagingWalkY,
      elevationY: groundElev(roomCoords.packagingWalkX, roomCoords.packagingWalkY),
    };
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
    if (!targetSlot) return { x: server.x, y: server.y, elevationY: server.elevationY ?? 0 };
    const anchor = getTableServiceAnchorAtElevation(
      server.x,
      server.y,
      targetSlot,
      slots,
      extraObstacles,
      roomSize,
      compactTableFront,
      ctx.topology
    );
    return {
      ...anchor,
      elevationY: resolveTableSurfaceElevationY(targetSlot, ctx.topology),
    };
  }
  if (task.type === 'PICKUP_TRAY') {
    const actualIdx = passSlots.findIndex((t) => t !== null && t.id === task.ticketId);
    const slotIdx = actualIdx >= 0 ? actualIdx : task.passSlotIndex;
    const py = roomCoords.passDropY[slotIdx] ?? roomCoords.passWalkY;
    return {
      x: roomCoords.passWalkX,
      y: py,
      elevationY: groundElev(roomCoords.passWalkX, py),
    };
  }
  if (task.type === 'MOVE_TO') {
    return {
      x: task.x,
      y: task.y,
      elevationY: task.targetElevationY ?? groundElev(task.x, task.y),
    };
  }

  const wIdx = ctx.waitingQueue.findIndex((p) => p.id === task.partyId);
  const wy = roomCoords.waitingSlotY[wIdx >= 0 ? wIdx : 0] ?? roomCoords.waitingSlotY[0];
  return {
    x: roomCoords.waitingWalkX,
    y: wy,
    elevationY: groundElev(roomCoords.waitingWalkX, wy),
  };
}

export function prepareAndValidateServerTask(ctx: FloorTickContext): void {
  const { server, slots, extraObstacles, roomSize, compactTableFront } = ctx;

  while (!server.activeTask && server.taskQueue.length > 0) {
    const candidate = server.taskQueue.shift()!;
    if (isServerTaskValid(ctx, candidate)) {
      server.activeTask = candidate;
      server.taskWaitSec = 0;
      const dest = getServerTaskDestination(
        ctx,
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
        compactTableFront,
        ctx.topology,
        server.elevationY ?? 0,
        dest.elevationY
      );
    }
  }

  if (server.activeTask && !isServerTaskValid(ctx, server.activeTask)) {
    if (
      server.activeTask.type === 'DRINK_WAITING' ||
      server.activeTask.type === 'DRINK_TABLE'
    ) {
      server.carryingDrink = false;
    }
    if (server.activeTask.type === 'SERVE_DESSERT') server.carryingDessert = false;
    if (server.activeTask.type === 'SERVE_TAPAS') server.carryingTapas = false;
    server.activeTask = null;
    server.waypoints = [];
    server.taskWaitSec = 0;
  }
}

export function applyServerArrivalFacing(ctx: FloorTickContext, task: ServerTask): void {
  const { server, slots } = ctx;
  const pickingUpDrinkNow =
    (task.type === 'DRINK_WAITING' || task.type === 'DRINK_TABLE') && !server.carryingDrink;
  const pickingUpDessertNow = task.type === 'SERVE_DESSERT' && !server.carryingDessert;
  const pickingUpTapasNow = task.type === 'SERVE_TAPAS' && !server.carryingTapas;

  if (task.type === 'WALK_STATION') {
    const arr = resolveStationArrivalFacing(task.stationKind, server.y, slots, task.slotIndex);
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
  } else if (
    pickingUpTapasNow ||
    task.type === 'USE_VINYL' ||
    task.type === 'ANSWER_PHONE' ||
    task.type === 'SERVE_PACKAGING'
  ) {
    server.direction = 'down';
  } else if (task.type === 'USE_AWNING') {
    server.direction = 'up';
  } else if ('slotIndex' in task && task.slotIndex !== undefined) {
    const targetSl = slots[task.slotIndex];
    if (targetSl) {
      server.direction = targetSl.y >= server.y ? 'down' : 'up';
    }
  } else if (task.type !== 'MOVE_TO') {
    server.direction = 'left';
    server.facing = 'left';
  }
}
