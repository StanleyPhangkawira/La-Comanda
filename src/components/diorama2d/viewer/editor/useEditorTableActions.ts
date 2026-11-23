import React, { useCallback } from 'react';
import { FloorSimState } from '../../../../engine/floorSimHelpers';
import { BistroColor, TableCapacity, TableSlot } from '../../../../types/game';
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
import { CustomRoomLayout, RoomEditorTarget } from '../../../../utils/customRoomLayout';
import { getPlaytestCapacities } from '../dioramaViewerFixtures';

export function useEditorTableActions(params: {
  roomSize: DioramaRoomSize;
  stageInWorld: number;
  worldNumber: number;
  isExperimental: boolean;
  levelNumber: number;
  floorStateRef: React.MutableRefObject<FloorSimState>;
  customRoomLayoutRef: React.RefObject<CustomRoomLayout>;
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
    commitFloorState,
    commitEditedSlots,
    pushUndoSnapshot,
    setEditorSelection,
  } = params;

  const handleEditorExpandCounterBar = useCallback(
    (delta: 1 | -1) => {
      const prev = floorStateRef.current;
      const barSlots = prev.slots
        .filter((s) => s.tableVariant === 'COUNTER_BAR')
        .sort((a, b) => (a.barSeatIndex ?? 0) - (b.barSeatIndex ?? 0));
      if (barSlots.length === 0) return;
      if (delta === 1 && barSlots.length >= 10) return;
      if (delta === -1 && barSlots.length <= 3) return;
      soundFX.playEditorPop(delta === 1 ? 1.12 : 0.92);
      pushUndoSnapshot(false);

      let nextSlots: TableSlot[];
      if (delta === 1) {
        const last = barSlots[barSlots.length - 1];
        const newSeatIdx = (last.barSeatIndex ?? barSlots.length - 1) + 1;
        const newSlot: TableSlot = {
          ...last,
          slotIndex: prev.slots.length,
          x: last.x + 88,
          y: last.y,
          barSeatIndex: newSeatIdx,
          party: null,
          state: 'EMPTY',
          barLeadSlotIndex: null,
          barSpan: undefined,
        };
        nextSlots = [...prev.slots, newSlot];
      } else {
        const removeIdx = barSlots[barSlots.length - 1].slotIndex;
        nextSlots = prev.slots
          .filter((s) => s.slotIndex !== removeIdx)
          .map((s, idx) => ({ ...s, slotIndex: idx }));
      }
      commitFloorState({ ...prev, slots: nextSlots });
    },
    [floorStateRef, commitFloorState, pushUndoSnapshot]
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
        customRoomLayoutRef.current
      );
      const newSlot = createBlankTableSlot(prevSlots.length, capacity, spot.x, spot.y);
      const nextSlots = [...prevSlots, newSlot];
      const newIdx = nextSlots.length - 1;
      commitEditedSlots(nextSlots, true);
      setEditorSelection({ kind: 'TABLE', slotIndex: newIdx });
      return newIdx;
    },
    [floorStateRef, customRoomLayoutRef, roomSize, commitEditedSlots, pushUndoSnapshot, setEditorSelection]
  );

  const handleEditorStampTableAt = useCallback(
    (
      rawX: number,
      rawY: number,
      capacity: TableCapacity,
      snapStep = 16,
      seatColor: BistroColor | null = null
    ): number => {
      pushUndoSnapshot(false);
      soundFX.playEditorPop(capacity === 2 ? 1.0 : capacity === 4 ? 1.08 : 1.16);
      const prevSlots = floorStateRef.current.slots;
      const clamped = clampTablePosition(
        rawX,
        rawY,
        capacity,
        roomSize,
        snapStep,
        customRoomLayoutRef.current
      );
      const newSlot = createBlankTableSlot(prevSlots.length, capacity, clamped.x, clamped.y, {
        seatColors: Array.from({ length: capacity }, () => seatColor),
      });
      const nextSlots = [...prevSlots, newSlot];
      const newIdx = nextSlots.length - 1;
      commitEditedSlots(nextSlots, true);
      return newIdx;
    },
    [floorStateRef, customRoomLayoutRef, roomSize, commitEditedSlots, pushUndoSnapshot]
  );

  const handleEditorUpdateCapacity = useCallback(
    (slotIndex: number, capacity: TableCapacity) => {
      const prevSlots = floorStateRef.current.slots;
      const cur = prevSlots[slotIndex];
      if (!cur || cur.capacity === capacity) return;
      pushUndoSnapshot(false);
      soundFX.playEditorPop(capacity === 2 ? 0.96 : capacity === 4 ? 1.1 : 1.24);
      const nextSlots = prevSlots.map((s) =>
        s.slotIndex === slotIndex
          ? resizeTableSlot(s, capacity, roomSize, customRoomLayoutRef.current)
          : s
      );
      commitEditedSlots(nextSlots, true);
    },
    [floorStateRef, customRoomLayoutRef, roomSize, commitEditedSlots, pushUndoSnapshot]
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
      const nextSlots = prevSlots.map((s) =>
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
      if (!source) return null;
      pushUndoSnapshot(false);
      soundFX.playEditorPop(1.12);
      const spot = findOpenSpotForNewTable(
        prevSlots,
        source.capacity,
        roomSize,
        true,
        customRoomLayoutRef.current
      );
      const copy = createBlankTableSlot(prevSlots.length, source.capacity, spot.x, spot.y, {
        isDecorated: Boolean(source.isDecorated),
        seatColors: [...source.seatColors],
      });
      const nextSlots = [...prevSlots, copy];
      const newIdx = nextSlots.length - 1;
      commitEditedSlots(nextSlots, true);
      setEditorSelection({ kind: 'TABLE', slotIndex: newIdx });
      return newIdx;
    },
    [floorStateRef, customRoomLayoutRef, roomSize, commitEditedSlots, pushUndoSnapshot, setEditorSelection]
  );

  const handleEditorDeleteTable = useCallback(
    (slotIndex: number): boolean => {
      const prevSlots = floorStateRef.current.slots;
      if (prevSlots.length <= 1) return false;
      pushUndoSnapshot(false);
      soundFX.playEditorToss();
      const filtered = prevSlots.filter((s) => s.slotIndex !== slotIndex);
      commitEditedSlots(filtered, true);
      setEditorSelection((prevSel) => {
        if (!prevSel || prevSel.kind !== 'TABLE') return prevSel;
        if (filtered.length === 0) return null;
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
      customRoomLayoutRef.current
    );
    commitEditedSlots(arranged, true);
  }, [floorStateRef, customRoomLayoutRef, roomSize, commitEditedSlots, pushUndoSnapshot]);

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

  return {
    handleEditorExpandCounterBar,
    handleEditorAddTable,
    handleEditorStampTableAt,
    handleEditorUpdateCapacity,
    handleEditorToggleDecorated,
    handleEditorSetSeatColor,
    handleEditorDuplicateTable,
    handleEditorDeleteTable,
    handleEditorAutoArrange,
    handleEditorApplyPreset,
  };
}
