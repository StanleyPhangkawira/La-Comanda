import React, { useCallback } from 'react';
import {
  DrinkTarget,
  FloorRoomSize,
  getFloorRoomLayoutCoords,
  getRoomExtraObstacles,
} from '../components/floor/floorCoords';
import {
  FloorSimState,
  computeServerWaypoints,
  resolveStationWalkDestination,
} from '../engine/floorSimHelpers';
import { ObstacleRect } from '../engine/tableProgression';
import {
  buildFloorTopologyContext,
  getFloorElevationAt,
} from '../engine/floorTopology';
import { resolveWalkableFloorPointAtElevation } from '../engine/topology/stairPortalRouting';
import { getWorldCenterFountainObstacles, getWorldPatioDividerObstacles } from '../engine/worldMechanics';
import { isCounterBarSlot, resolveBarLeadSlotIndex } from '../engine/counterBarLogic';
import { InLevelUpgradeAction, ServerTask } from '../types/game';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';
import { soundFX } from '../utils/sound';

export interface UseFloorTableAndNavHandlersParams {
  roomSize: FloorRoomSize;
  customLayoutRef?: React.RefObject<CustomRoomLayout | null>;
  customizationExtraRef?: React.RefObject<RoomCustomizationExtra | null>;
  floorStateRef: React.RefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState) => void;
  isMobileViewportRef: React.RefObject<boolean>;
  compactTableFrontRef?: React.RefObject<boolean>;
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  isTutorialOpen: boolean;
  showServerIntro: boolean;
  isStylistArmed: boolean;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  hasDessertStand: boolean;
  hasTapasStand: boolean;
  hasVinylPlayer?: boolean;
  hasPhoneOrders: boolean;
  setSelectedTrayId: React.Dispatch<React.SetStateAction<string | null>>;
  enqueueServerTasks: (tasks: ServerTask[]) => void;
  handleAssignStylist: (slotIndex: number) => void;
  handleGiveDrink: (target: DrinkTarget) => void;
  handleGiveDessert: (slotIndex: number) => void;
  handleGiveTapas: (slotIndex: number) => void;
  onPurchaseInLevelUpgrade?: (action: InLevelUpgradeAction) => void;
}

export function useFloorTableAndNavHandlers(params: UseFloorTableAndNavHandlersParams) {
  const {
    roomSize,
    customLayoutRef,
    customizationExtraRef,
    floorStateRef,
    commitFloorState,
    isMobileViewportRef,
    compactTableFrontRef,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    isStylistArmed,
    isDrinkArmed,
    isDessertArmed,
    isTapasArmed,
    hasDessertStand,
    hasTapasStand,
    hasVinylPlayer = false,
    hasPhoneOrders,
    setSelectedTrayId,
    enqueueServerTasks,
    handleAssignStylist,
    handleGiveDrink,
    handleGiveDessert,
    handleGiveTapas,
    onPurchaseInLevelUpgrade,
  } = params;

  const handleSelectReadyTray = useCallback(
    (ticketId: string | null) => {
      if (!ticketId) {
        setSelectedTrayId(null);
        return;
      }
      const prev = floorStateRef.current;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const passIdx = prev.passSlots.findIndex((t) => t !== null && t.id === ticketId && t.ready);
      const ticket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
      if (!ticket) return;
      const queuedPickups = prev.server.taskQueue.filter((t) => t.type === 'PICKUP_TRAY').length;
      const activePickup = prev.server.activeTask?.type === 'PICKUP_TRAY' ? 1 : 0;
      soundFX.playUiClick();
      if (prev.server.heldTrays.length + queuedPickups + activePickup < 2) {
        setSelectedTrayId(ticketId);
        enqueueServerTasks([{ type: 'PICKUP_TRAY', ticketId, passSlotIndex: passIdx }]);
      } else {
        enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PASS', passSlotIndex: passIdx }]);
      }
    },
    [floorStateRef, setSelectedTrayId, enqueueServerTasks]
  );

  const handleClickPassSlot = useCallback(
    (passSlotIndex: number) => {
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      soundFX.playUiClick();
      const unlockedPassSlots = prev.inLevelUpgrades?.unlockedPassSlots ?? 4;
      if (passSlotIndex >= unlockedPassSlots) {
        onPurchaseInLevelUpgrade?.({ type: 'UNLOCK_PASS_SLOT', passSlotIndex });
        return;
      }
      const ticket = passSlotIndex >= 0 ? prev.passSlots[passSlotIndex] ?? null : null;
      const queuedPickups = prev.server.taskQueue.filter((t) => t.type === 'PICKUP_TRAY').length;
      const activePickup = prev.server.activeTask?.type === 'PICKUP_TRAY' ? 1 : 0;
      if (ticket?.ready && prev.server.heldTrays.length + queuedPickups + activePickup < 2) {
        setSelectedTrayId(ticket.id);
        enqueueServerTasks([{ type: 'PICKUP_TRAY', ticketId: ticket.id, passSlotIndex }]);
      } else {
        enqueueServerTasks([
          {
            type: 'WALK_STATION',
            stationKind: 'PASS',
            passSlotIndex: passSlotIndex >= 0 ? passSlotIndex : undefined,
          },
        ]);
      }
    },
    [
      floorStateRef,
      shiftStatus,
      isTutorialOpen,
      showServerIntro,
      setSelectedTrayId,
      enqueueServerTasks,
      onPurchaseInLevelUpgrade,
    ]
  );

  const handleClickCoolerStation = useCallback(() => {
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'COOLER' }]);
  }, [floorStateRef, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  const handleClickDessertStation = useCallback(() => {
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'DESSERT' }]);
  }, [floorStateRef, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  const handleClickTapasStation = useCallback(() => {
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'TAPAS' }]);
  }, [floorStateRef, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  const handleClickTable = useCallback(
    (rawSlotIndex: number) => {
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const slotIndex = resolveBarLeadSlotIndex(prev.slots, rawSlotIndex);
      const slot = prev.slots[slotIndex];
      if (!slot) return;

      if (slot.isLocked) {
        const compactFront = Boolean(compactTableFrontRef?.current);
        const customLayout = customLayoutRef?.current ?? null;
        const customizationExtra = customizationExtraRef?.current ?? null;
        const topology =
          customLayout || customizationExtra
            ? buildFloorTopologyContext(
                roomSize,
                customizationExtra,
                null,
                customizationExtra?.roomShape ?? null,
                customLayout
              )
            : undefined;
        const roomCoords = getFloorRoomLayoutCoords(
          roomSize,
          isMobileViewportRef.current,
          customLayout
        );
        const extraObstacles: ObstacleRect[] = [
          ...getRoomExtraObstacles(roomCoords, hasPhoneOrders, hasVinylPlayer),
          ...getWorldPatioDividerObstacles(prev.hasIndoorPatio),
          ...getWorldCenterFountainObstacles(Boolean(prev.hasWorld4Fountain)),
        ];
        const dest = resolveStationWalkDestination(
          'TABLE',
          prev.server.x,
          prev.server.y,
          prev.slots,
          extraObstacles,
          slotIndex,
          undefined,
          isMobileViewportRef.current,
          roomSize,
          compactFront,
          topology
        );
        const dist = Math.hypot(prev.server.x - dest.x, prev.server.y - dest.y);
        const isAtLockedTable = dist <= 78 && prev.server.waypoints.length === 0;
        if (!isAtLockedTable) {
          soundFX.playUiClick();
          enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'TABLE', slotIndex }]);
        } else {
          onPurchaseInLevelUpgrade?.({ type: 'UNLOCK_TABLE', slotIndex });
        }
        return;
      }

      if (
        isStylistArmed &&
        prev.stylistAvailable &&
        !isCounterBarSlot(slot) &&
        slot.state === 'EMPTY' &&
        !slot.isDecorated &&
        !(slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0) &&
        !(slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0)
      ) {
        handleAssignStylist(slotIndex);
        return;
      }

      if (
        isDrinkArmed &&
        slot.state === 'OCCUPIED' &&
        slot.party &&
        slot.party.phase !== 'CELEBRATING_PAYMENT'
      ) {
        handleGiveDrink({ kind: 'TABLE', slotIndex });
        return;
      }

      if (slot.state === 'DIRTY') {
        soundFX.playUiClick();
        enqueueServerTasks([{ type: 'BUS', slotIndex }]);
        return;
      }

      if (slot.state === 'OCCUPIED' && slot.party) {
        const party = slot.party;

        if (party.phase === 'WAITING_DESSERT' && (isDessertArmed || hasDessertStand)) {
          handleGiveDessert(slotIndex);
          return;
        }

        const needsPreMealTapas = Boolean(
          party.wantsTapas &&
            !party.tapasServed &&
            (party.phase === 'READING_MENU' || party.phase === 'READY_TO_ORDER') &&
            party.orderStatus !== 'SERVED'
        );
        if (
          needsPreMealTapas &&
          (isTapasArmed ||
            (hasTapasStand &&
              (party.phase === 'READING_MENU' ||
                (party.phase === 'READY_TO_ORDER' && party.orderStatus === 'COOKING'))))
        ) {
          handleGiveTapas(slotIndex);
          return;
        }

        const photoAlreadyQueued =
          (prev.server.activeTask?.type === 'PHOTO' && prev.server.activeTask.slotIndex === slotIndex) ||
          prev.server.taskQueue.some((t) => t.type === 'PHOTO' && t.slotIndex === slotIndex);
        if (party.photoPending && !photoAlreadyQueued) {
          soundFX.playUiClick();
          enqueueServerTasks([{ type: 'PHOTO', slotIndex }]);
          return;
        }

        if (party.phase === 'READY_TO_ORDER' && party.orderStatus === 'READY_ON_PASS') {
          const isHeld = prev.server.heldTrays.some((t) => t.slotIndex === slotIndex);
          const passIdx = prev.passSlots.findIndex(
            (t) => t !== null && t.slotIndex === slotIndex && t.ready
          );
          const passTicket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
          const pickupAlreadyQueued =
            (prev.server.activeTask?.type === 'PICKUP_TRAY' &&
              passTicket &&
              prev.server.activeTask.ticketId === passTicket.id) ||
            prev.server.taskQueue.some(
              (t) => t.type === 'PICKUP_TRAY' && passTicket && t.ticketId === passTicket.id
            );

          setSelectedTrayId(null);
          if (isHeld || pickupAlreadyQueued) {
            soundFX.playUiClick();
            enqueueServerTasks([{ type: 'SERVE_TRAY', slotIndex }]);
            return;
          }
          if (passTicket) {
            soundFX.playUiClick();
            enqueueServerTasks([
              { type: 'PICKUP_TRAY', ticketId: passTicket.id, passSlotIndex: passIdx },
              { type: 'SERVE_TRAY', slotIndex },
            ]);
            return;
          }
        }

        if (party.phase === 'READY_TO_ORDER' && party.orderStatus === 'WAITING_ORDER') {
          soundFX.playUiClick();
          enqueueServerTasks([{ type: 'ORDER', slotIndex }]);
          return;
        }
      }

      soundFX.playUiClick();
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'TABLE', slotIndex }]);
    },
    [
      floorStateRef,
      shiftStatus,
      isTutorialOpen,
      showServerIntro,
      roomSize,
      customLayoutRef,
      customizationExtraRef,
      isMobileViewportRef,
      compactTableFrontRef,
      hasVinylPlayer,
      hasPhoneOrders,
      isStylistArmed,
      isDrinkArmed,
      isDessertArmed,
      isTapasArmed,
      hasDessertStand,
      hasTapasStand,
      setSelectedTrayId,
      handleAssignStylist,
      handleGiveDrink,
      handleGiveDessert,
      handleGiveTapas,
      enqueueServerTasks,
      onPurchaseInLevelUpgrade,
    ]
  );

  const handleClickFloor = useCallback(
    (svgX: number, svgY: number, targetElevationY?: number) => {
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;

      const compactFront = Boolean(compactTableFrontRef?.current);
      const customLayout = customLayoutRef?.current ?? null;
      const customizationExtra = customizationExtraRef?.current ?? null;
      const topology =
        customLayout || customizationExtra
          ? buildFloorTopologyContext(
              roomSize,
              customizationExtra,
              null,
              customizationExtra?.roomShape ?? null,
              customLayout
            )
          : undefined;
      const roomCoords = getFloorRoomLayoutCoords(
        roomSize,
        isMobileViewportRef.current,
        customLayout
      );
      const extraObstacles: ObstacleRect[] = [
        ...getRoomExtraObstacles(roomCoords, hasPhoneOrders, hasVinylPlayer),
        ...getWorldPatioDividerObstacles(prev.hasIndoorPatio),
          ...getWorldCenterFountainObstacles(Boolean(prev.hasWorld4Fountain)),
      ];
      const requestedElevY =
        typeof targetElevationY === 'number' && Number.isFinite(targetElevationY)
          ? targetElevationY
          : topology
          ? getFloorElevationAt(svgX, svgY, topology, false)
          : 0;
      const dest = resolveWalkableFloorPointAtElevation(
        svgX,
        svgY,
        prev.slots,
        extraObstacles,
        roomSize,
        compactFront,
        topology,
        requestedElevY
      );
      if (!dest) return;

      soundFX.playUiClick();
      const nextRing = {
        id: `tap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        x: dest.x,
        y: dest.y,
        elevationY: dest.elevationY,
        elapsedSec: 0,
        durationSec: 0.55,
      };
      const moveTask: ServerTask = {
        type: 'MOVE_TO',
        x: dest.x,
        y: dest.y,
        targetElevationY: dest.elevationY,
      };

      if (!prev.server.activeTask || prev.server.activeTask.type === 'MOVE_TO') {
        const waypoints = computeServerWaypoints(
          prev.server.x,
          prev.server.y,
          dest.x,
          dest.y,
          prev.slots,
          extraObstacles,
          roomSize,
          compactFront,
          topology,
          prev.server.elevationY ?? 0,
          dest.elevationY
        );
        commitFloorState({
          ...prev,
          floorTapRing: nextRing,
          server: {
            ...prev.server,
            activeTask: moveTask,
            waypoints,
            taskWaitSec: 0,
          },
        });
      } else {
        const queueCopy: ServerTask[] = prev.server.taskQueue.filter(
          (t) => t.type !== 'MOVE_TO'
        );
        if (queueCopy.length < 6) {
          queueCopy.push(moveTask);
        }
        commitFloorState({
          ...prev,
          floorTapRing: nextRing,
          server: {
            ...prev.server,
            taskQueue: queueCopy,
          },
        });
      }
    },
    [
      floorStateRef,
      shiftStatus,
      isTutorialOpen,
      showServerIntro,
      hasVinylPlayer,
      hasPhoneOrders,
      roomSize,
      customLayoutRef,
      customizationExtraRef,
      isMobileViewportRef,
      compactTableFrontRef,
      commitFloorState,
    ]
  );

  return {
    handleSelectReadyTray,
    handleClickPassSlot,
    handleClickCoolerStation,
    handleClickDessertStation,
    handleClickTapasStation,
    handleClickTable,
    handleClickFloor,
  };
}
