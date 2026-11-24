import React, { useCallback } from 'react';
import { FloorSimState } from '../../../../engine/floorSimHelpers';
import { BistroColor, TableCapacity, TableSlot } from '../../../../types/game';
import {
  COUNTER_BAR_MAX_SEATS,
  COUNTER_BAR_MIN_SEATS,
  getBarGroupId,
  getBarSlotsInGroup,
  isCounterBarSlot,
} from '../../../../engine/counterBarLogic';
import { DioramaRoomSize } from '../../dioramaPerspective';
import { soundFX } from '../../../../utils/sound';
import {
  TableEditorPresetId,
  autoArrangeTables,
  buildTableEditorPreset,
  clampTablePosition,
  createBlankTableSlot,
  findOpenSpotForNewTable,
  resizeTableSlot,
} from '../../../../utils/tableEditorLayout';
import {
  collapseCounterBarToStandardTable,
  convertStandardTableToCounterBar,
  countDistinctTableUnits,
  deleteCounterBarGroup,
  duplicateCounterBarGroup,
  paintCounterBarGroup,
  resizeCounterBarGroup,
  stampCounterBarAt,
  TableStretchTarget,
} from '../../../../utils/editor/counterBarEditorOps';
import { CustomRoomLayout, RoomEditorTarget } from '../../../../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../../../../utils/roomCustomizationTypes';
import { isPointInsideAnyZone } from '../../../../utils/editor/deckRiderSync';
import { getPlaytestCapacities } from '../dioramaViewerFixtures';

export const MAX_EDITOR_TABLE_UNITS = 16;

export function useEditorTableActions(params: {
  roomSize: DioramaRoomSize;
  stageInWorld: number;
  worldNumber: number;
  isExperimental: boolean;
  levelNumber: number;
  floorStateRef: React.MutableRefObject<FloorSimState>;
  customRoomLayoutRef: React.RefObject<CustomRoomLayout>;
  getCustomContour?: () => ReadonlyArray<readonly [number, number]> | undefined;
  getCustomizationExtra?: () => RoomCustomizationExtra | undefined;
  commitFloorState: (next: FloorSimState) => void;
  commitEditedSlots: (nextSlotsRaw: TableSlot[], resetServerTasks?: boolean) => void;
  pushUndoSnapshot: (coalesceMove?: boolean) => void;
  setEditorSelection: React.Dispatch<React.SetStateAction<RoomEditorTarget | null>>;
}) {
  const {
    roomSize,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    floorStateRef,
    customRoomLayoutRef,
    getCustomContour,
    getCustomizationExtra,
    commitEditedSlots,
    pushUndoSnapshot,
    setEditorSelection,
  } = params;

  const handleEditorStretchTable = useCallback(
    (slotIndex: number, target: TableStretchTarget): number => {
      const prevSlots = floorStateRef.current.slots;
      const cur = prevSlots[slotIndex];
      if (!cur) return slotIndex;

      if (target.variant === 'COUNTER_BAR') {
        const clampedSeats = Math.max(
          COUNTER_BAR_MIN_SEATS,
          Math.min(COUNTER_BAR_MAX_SEATS, target.seats)
        );
        if (isCounterBarSlot(cur)) {
          const gid = getBarGroupId(cur);
          const curCount = gid ? getBarSlotsInGroup(prevSlots, gid).length : 6;
          if (curCount === clampedSeats) return slotIndex;
          pushUndoSnapshot(false);
          soundFX.playEditorPop(clampedSeats > curCount ? 1.14 : 0.94);
          const res = resizeCounterBarGroup(
            prevSlots,
            slotIndex,
            clampedSeats,
            roomSize,
            customRoomLayoutRef.current,
            getCustomContour?.()
          );
          commitEditedSlots(res.slots, true);
          return res.leadSlotIndex;
        }
        pushUndoSnapshot(false);
        soundFX.playEditorPop(1.22);
        const res = convertStandardTableToCounterBar(
          prevSlots,
          slotIndex,
          clampedSeats,
          roomSize,
          customRoomLayoutRef.current,
          getCustomContour?.()
        );
        commitEditedSlots(res.slots, true);
        return res.leadSlotIndex;
      }

      // Target is STANDARD (2p, 4p, or 6p)
      if (isCounterBarSlot(cur)) {
        pushUndoSnapshot(false);
        soundFX.playEditorPop(0.92);
        const res = collapseCounterBarToStandardTable(
          prevSlots,
          slotIndex,
          target.capacity,
          roomSize,
          customRoomLayoutRef.current,
          getCustomContour?.()
        );
        commitEditedSlots(res.slots, true);
        return res.leadSlotIndex;
      }

      if (cur.capacity === target.capacity) return slotIndex;
      pushUndoSnapshot(false);
      soundFX.playEditorPop(
        target.capacity === 2 ? 0.96 : target.capacity === 4 ? 1.1 : 1.24
      );
      const nextSlots = prevSlots.map((s) =>
        s.slotIndex === slotIndex
          ? resizeTableSlot(s, target.capacity, roomSize, customRoomLayoutRef.current, getCustomContour?.())
          : s
      );
      commitEditedSlots(nextSlots, true);
      return slotIndex;
    },
    [floorStateRef, customRoomLayoutRef, getCustomContour, roomSize, commitEditedSlots, pushUndoSnapshot]
  );

  const handleEditorExpandCounterBar = useCallback(
    (delta: 1 | -1, slotIndex?: number) => {
      const prevSlots = floorStateRef.current.slots;
      const targetSlot =
        slotIndex !== undefined
          ? prevSlots[slotIndex]
          : prevSlots.find((s) => isCounterBarSlot(s));
      if (!targetSlot || !isCounterBarSlot(targetSlot)) return;

      const gid = getBarGroupId(targetSlot);
      if (!gid) return;
      const barSlots = getBarSlotsInGroup(prevSlots, gid);
      const nextSeats = barSlots.length + delta;

      if (nextSeats > COUNTER_BAR_MAX_SEATS) return;
      if (nextSeats < COUNTER_BAR_MIN_SEATS) {
        const leadIdx = handleEditorStretchTable(targetSlot.slotIndex, {
          variant: 'STANDARD',
          capacity: 4,
        });
        setEditorSelection({ kind: 'TABLE', slotIndex: leadIdx });
        return;
      }
      const leadIdx = handleEditorStretchTable(targetSlot.slotIndex, {
        variant: 'COUNTER_BAR',
        seats: nextSeats as 4 | 5 | 6 | 7 | 8,
      });
      setEditorSelection({ kind: 'TABLE', slotIndex: leadIdx });
    },
    [floorStateRef, handleEditorStretchTable, setEditorSelection]
  );

  const handleEditorAddTable = useCallback(
    (capacity: TableCapacity): number => {
      pushUndoSnapshot(false);
      soundFX.playEditorPop(capacity === 2 ? 1.0 : capacity === 4 ? 1.08 : 1.16);
      const prevSlots = floorStateRef.current.slots;
      const spot = findOpenSpotForNewTable(
        prevSlots,
        capacity,
        roomSize,
        true,
        customRoomLayoutRef.current,
        getCustomContour?.()
      );
      const newSlot = createBlankTableSlot(prevSlots.length, capacity, spot.x, spot.y);
      const nextSlots = [...prevSlots, newSlot];
      const newIdx = nextSlots.length - 1;
      commitEditedSlots(nextSlots, true);
      setEditorSelection({ kind: 'TABLE', slotIndex: newIdx });
      return newIdx;
    },
    [floorStateRef, customRoomLayoutRef, getCustomContour, roomSize, commitEditedSlots, pushUndoSnapshot, setEditorSelection]
  );

  const handleEditorStampTableAt = useCallback(
    (
      rawX: number,
      rawY: number,
      capacity: TableCapacity,
      snapStep = 16,
      seatColor: BistroColor | null = null,
      surfaceElevationY?: number,
      isCounterBar = false
    ): number | null => {
      const prevSlots = floorStateRef.current.slots;
      if (countDistinctTableUnits(prevSlots) >= MAX_EDITOR_TABLE_UNITS) {
        return null;
      }
      pushUndoSnapshot(false);
      soundFX.playEditorPop(capacity === 2 ? 1.0 : capacity === 4 ? 1.08 : 1.16);
      const onZone = isPointInsideAnyZone(rawX, rawY, getCustomizationExtra?.(), 16);
      if (isCounterBar || capacity === 8) {
        const res = stampCounterBarAt(
          prevSlots,
          rawX,
          rawY,
          capacity === 8 ? 8 : Math.max(4, Math.min(8, capacity)),
          roomSize,
          snapStep,
          seatColor,
          customRoomLayoutRef.current,
          getCustomContour?.(),
          surfaceElevationY,
          onZone
        );
        commitEditedSlots(res.slots, true);
        return res.leadSlotIndex;
      }
      const pos = onZone
        ? {
            x: snapStep > 1 ? Math.round(rawX / snapStep) * snapStep : Math.round(rawX),
            y: snapStep > 1 ? Math.round(rawY / snapStep) * snapStep : Math.round(rawY),
          }
        : clampTablePosition(
            rawX,
            rawY,
            capacity,
            roomSize,
            snapStep,
            customRoomLayoutRef.current,
            getCustomContour?.()
          );
      const newSlot = createBlankTableSlot(prevSlots.length, capacity, pos.x, pos.y, {
        seatColors: Array.from({ length: capacity }, () => seatColor),
      });
      if (typeof surfaceElevationY === 'number' && surfaceElevationY !== 0) {
        newSlot.surfaceElevationY = surfaceElevationY;
      }
      const nextSlots = [...prevSlots, newSlot];
      const newIdx = nextSlots.length - 1;
      commitEditedSlots(nextSlots, true);
      return newIdx;
    },
    [
      floorStateRef,
      customRoomLayoutRef,
      getCustomContour,
      getCustomizationExtra,
      roomSize,
      commitEditedSlots,
      pushUndoSnapshot,
    ]
  );

  const handleEditorUpdateCapacity = useCallback(
    (slotIndex: number, capacity: TableCapacity) => {
      if (capacity === 8) {
        handleEditorStretchTable(slotIndex, { variant: 'COUNTER_BAR', seats: 8 });
      } else {
        handleEditorStretchTable(slotIndex, { variant: 'STANDARD', capacity });
      }
    },
    [handleEditorStretchTable]
  );

  const handleEditorToggleDecorated = useCallback(
    (slotIndex: number) => {
      pushUndoSnapshot(false);
      soundFX.playEditorPop(1.18);
      const prevSlots = floorStateRef.current.slots;
      const nextSlots = prevSlots.map((s) =>
        s.slotIndex === slotIndex
          ? {
              ...s,
              isDecorated: !s.isDecorated,
              decorSetupTimerSec: 0,
              decorFinishTimerSec: 0,
            }
          : s
      );
      commitEditedSlots(nextSlots, false);
    },
    [floorStateRef, commitEditedSlots, pushUndoSnapshot]
  );

  const handleEditorSetSeatColor = useCallback(
    (slotIndex: number, color: BistroColor | null) => {
      pushUndoSnapshot(false);
      soundFX.playEditorPaint();
      const prevSlots = floorStateRef.current.slots;
      const cur = prevSlots[slotIndex];
      const nextSlots =
        cur && isCounterBarSlot(cur)
          ? paintCounterBarGroup(prevSlots, slotIndex, color)
          : prevSlots.map((s) =>
              s.slotIndex === slotIndex
                ? {
                    ...s,
                    seatColors: Array.from({ length: s.capacity }, () => color),
                  }
                : s
            );
      commitEditedSlots(nextSlots, false);
    },
    [floorStateRef, commitEditedSlots, pushUndoSnapshot]
  );

  const handleEditorDuplicateTable = useCallback(
    (slotIndex: number): number | null => {
      const prevSlots = floorStateRef.current.slots;
      const source = prevSlots[slotIndex];
      if (!source || countDistinctTableUnits(prevSlots) >= MAX_EDITOR_TABLE_UNITS) return null;
      pushUndoSnapshot(false);
      soundFX.playEditorPop(1.12);

      if (isCounterBarSlot(source)) {
        const res = duplicateCounterBarGroup(
          prevSlots,
          slotIndex,
          roomSize,
          customRoomLayoutRef.current,
          getCustomContour?.()
        );
        if (!res) return null;
        commitEditedSlots(res.slots, true);
        setEditorSelection({ kind: 'TABLE', slotIndex: res.leadSlotIndex });
        return res.leadSlotIndex;
      }

      const spot = findOpenSpotForNewTable(
        prevSlots,
        source.capacity,
        roomSize,
        true,
        customRoomLayoutRef.current,
        getCustomContour?.()
      );
      const copy = createBlankTableSlot(prevSlots.length, source.capacity, spot.x, spot.y, {
        isDecorated: Boolean(source.isDecorated),
        seatColors: [...source.seatColors],
      });
      if (typeof source.surfaceElevationY === 'number' && source.surfaceElevationY !== 0) {
        copy.surfaceElevationY = source.surfaceElevationY;
      }
      const nextSlots = [...prevSlots, copy];
      const newIdx = nextSlots.length - 1;
      commitEditedSlots(nextSlots, true);
      setEditorSelection({ kind: 'TABLE', slotIndex: newIdx });
      return newIdx;
    },
    [floorStateRef, customRoomLayoutRef, getCustomContour, roomSize, commitEditedSlots, pushUndoSnapshot, setEditorSelection]
  );

  const handleEditorDeleteTable = useCallback(
    (slotIndex: number): boolean => {
      const prevSlots = floorStateRef.current.slots;
      const target = prevSlots[slotIndex];
      if (!target) return false;
      if (countDistinctTableUnits(prevSlots) <= 1) return false;
      pushUndoSnapshot(false);
      soundFX.playEditorToss();

      if (isCounterBarSlot(target)) {
        const nextSlots = deleteCounterBarGroup(prevSlots, slotIndex);
        if (!nextSlots) return false;
        commitEditedSlots(nextSlots, true);
        setEditorSelection(null);
        return true;
      }

      const filtered = prevSlots.filter((s) => s.slotIndex !== slotIndex);
      commitEditedSlots(filtered, true);
      setEditorSelection((prevSel) => {
        if (!prevSel || prevSel.kind !== 'TABLE') return prevSel;
        return null;
      });
      return true;
    },
    [floorStateRef, commitEditedSlots, pushUndoSnapshot, setEditorSelection]
  );

  const handleEditorAutoArrange = useCallback(() => {
    pushUndoSnapshot(false);
    soundFX.playEditorPop(1.1);
    const arranged = autoArrangeTables(
      floorStateRef.current.slots,
      roomSize,
      true,
      customRoomLayoutRef.current,
      getCustomContour?.()
    );
    commitEditedSlots(arranged, true);
  }, [floorStateRef, customRoomLayoutRef, getCustomContour, roomSize, commitEditedSlots, pushUndoSnapshot]);

  const handleEditorApplyPreset = useCallback(
    (preset: TableEditorPresetId) => {
      pushUndoSnapshot(false);
      soundFX.playUiClick();
      const defaultCaps = getPlaytestCapacities(
        roomSize,
        stageInWorld,
        worldNumber,
        isExperimental
      );
      const presetSlots = buildTableEditorPreset(preset, roomSize, defaultCaps, levelNumber);
      commitEditedSlots(presetSlots, true);
      setEditorSelection(null);
    },
    [
      roomSize,
      stageInWorld,
      worldNumber,
      isExperimental,
      levelNumber,
      commitEditedSlots,
      pushUndoSnapshot,
      setEditorSelection,
    ]
  );

  const handleEditorLiftTablesInDeck = useCallback(
    (
      rect: { x: number; y: number; w: number; d: number },
      prevElevation: number,
      nextElevation: number
    ) => {
      if (prevElevation === nextElevation) return;
      const prevSlots = floorStateRef.current.slots;
      const halfW = rect.w * 0.5 + 16;
      const halfD = rect.d * 0.5 + 16;
      let changed = false;
      const nextSlots = prevSlots.map((slot) => {
        const inside =
          Math.abs(slot.x - rect.x) <= halfW && Math.abs(slot.y - rect.y) <= halfD;
        const curElev = slot.surfaceElevationY ?? 0;
        const onDeck = Math.abs(curElev - prevElevation) <= 14;
        if (!inside || !onDeck) return slot;
        changed = true;
        return {
          ...slot,
          surfaceElevationY: nextElevation === 0 ? undefined : nextElevation,
        };
      });
      if (changed) {
        commitEditedSlots(nextSlots, false);
      }
    },
    [floorStateRef, commitEditedSlots]
  );

  return {
    handleEditorStretchTable,
    handleEditorExpandCounterBar,
    handleEditorAddTable,
    handleEditorStampTableAt,
    handleEditorLiftTablesInDeck,
    handleEditorUpdateCapacity,
    handleEditorToggleDecorated,
    handleEditorSetSeatColor,
    handleEditorDuplicateTable,
    handleEditorDeleteTable,
    handleEditorAutoArrange,
    handleEditorApplyPreset,
  };
}
