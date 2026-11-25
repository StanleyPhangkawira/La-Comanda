import React, { useCallback } from 'react';
import {
  ObstacleRect,
  resolveWalkableFloorPoint,
} from '../../../../engine/tableProgression';
import { buildFloorTopologyContext } from '../../../../engine/floorTopology';
import type { FloorSimState } from '../../../../engine/floorSimHelpers';
import type { TableSlot } from '../../../../types/game';
import {
  getFloorRoomLayoutCoords,
  getRoomExtraObstacles,
} from '../../../floor/floorCoords';
import type { DioramaRoomSize } from '../../dioramaPerspective';
import { reindexTableSlots } from '../../../../utils/tableEditorLayout';
import type { CustomRoomLayout } from '../../../../utils/customRoomLayout';
import type { RoomEditorStore } from '../../../../state/editor/roomEditorStore';

export interface UseEditorSlotCommitParams {
  store: RoomEditorStore;
  roomSize: DioramaRoomSize;
  enabledRef: React.MutableRefObject<boolean>;
  customRoomLayoutRef: React.MutableRefObject<CustomRoomLayout>;
  isMobileViewportRef: React.MutableRefObject<boolean>;
  floorStateRef: React.MutableRefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState) => void;
  setSelectedSlotIndex: React.Dispatch<React.SetStateAction<number | null>>;
}

/**
 * Extracted `<150L` table-slot commit & worker/pass reindexing hook
 * separated from `useDioramaRoomEditor.ts` (`>500L`) per `GEMINI.md`.
 */
export function useEditorSlotCommit({
  store,
  roomSize,
  enabledRef,
  customRoomLayoutRef,
  isMobileViewportRef,
  floorStateRef,
  commitFloorState,
  setSelectedSlotIndex,
}: UseEditorSlotCommitParams) {
  return useCallback(
    (nextSlotsRaw: TableSlot[], resetServerTasks = true) => {
      const prev = floorStateRef.current;
      const oldToNew = new Map<number, number>();
      nextSlotsRaw.forEach((s, newIdx) => {
        if (typeof s.slotIndex === 'number' && s.slotIndex >= 0 && !oldToNew.has(s.slotIndex)) {
          oldToNew.set(s.slotIndex, newIdx);
        }
      });
      const nextSlots = reindexTableSlots(nextSlotsRaw);
      store.remapTableStyles(oldToNew);
      const validSlotSet = new Set(nextSlots.map((s) => s.slotIndex));
      const activeCustomLayout = enabledRef.current ? customRoomLayoutRef.current : null;
      const roomCoords = getFloorRoomLayoutCoords(
        roomSize,
        isMobileViewportRef.current,
        activeCustomLayout
      );
      const extraObstacles: ObstacleRect[] = getRoomExtraObstacles(roomCoords, true);

      let nextServer = prev.server;
      if (resetServerTasks) {
        const topology = buildFloorTopologyContext(
          roomSize,
          store.getExtra(),
          null,
          null,
          activeCustomLayout
        );
        const safePos = resolveWalkableFloorPoint(
          prev.server.x,
          prev.server.y,
          nextSlots,
          extraObstacles,
          roomSize,
          false,
          topology
        ) ?? { x: roomCoords.serverSpawnX, y: roomCoords.serverSpawnY };
        nextServer = {
          ...prev.server,
          x: safePos.x,
          y: safePos.y,
          waypoints: [],
          activeTask: null,
          taskQueue: [],
          taskWaitSec: 0,
          heldTrays: prev.server.heldTrays.filter(
            (t) => t.targetType === 'PACKAGING' || validSlotSet.has(t.slotIndex)
          ),
        };
      }

      const nextPassSlots = prev.passSlots.map((t) =>
        t && t.targetType !== 'PACKAGING' && !validSlotSet.has(t.slotIndex) ? null : t
      );

      const validActiveOrder =
        prev.chef.activeOrder &&
        prev.chef.activeOrder.targetType !== 'PACKAGING' &&
        !validSlotSet.has(prev.chef.activeOrder.slotIndex)
          ? null
          : prev.chef.activeOrder;
      const validCarryingOrder =
        prev.chef.carryingOrder &&
        prev.chef.carryingOrder.targetType !== 'PACKAGING' &&
        !validSlotSet.has(prev.chef.carryingOrder.slotIndex)
          ? null
          : prev.chef.carryingOrder;
      const validOrderQueue = prev.chef.orderQueue.filter(
        (t) => t.targetType === 'PACKAGING' || validSlotSet.has(t.slotIndex)
      );

      let nextChef = {
        ...prev.chef,
        activeOrder: validActiveOrder,
        carryingOrder: validCarryingOrder,
        orderQueue: validOrderQueue,
      };
      if (resetServerTasks) {
        const preservedQueue = validCarryingOrder
          ? [{ ...validCarryingOrder, remainingCookSec: 0.05 }, ...validOrderQueue]
          : validOrderQueue;
        nextChef = {
          ...nextChef,
          x: roomCoords.chefStoveX,
          y: roomCoords.chefStoveY,
          direction: 'up',
          state: validActiveOrder ? 'COOKING' : 'IDLE',
          carryingOrder: null,
          targetPassSlot: null,
          orderQueue: preservedQueue,
        };
      }

      setSelectedSlotIndex(null);
      store.syncExternalSlots(nextSlots);
      commitFloorState({
        ...prev,
        slots: nextSlots,
        stylistMaxPerShift: nextSlots.length,
        server: nextServer,
        chef: nextChef,
        passSlots: nextPassSlots,
      });
    },
    [
      store,
      roomSize,
      enabledRef,
      customRoomLayoutRef,
      isMobileViewportRef,
      floorStateRef,
      commitFloorState,
      setSelectedSlotIndex,
    ]
  );
}
