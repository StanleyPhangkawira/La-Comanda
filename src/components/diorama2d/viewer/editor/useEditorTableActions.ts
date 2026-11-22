import React, { useCallback } from 'react';
import { FloorSimState } from '../../../../engine/floorSimHelpers';
import { BistroColor, TableCapacity, TableSlot } from '../../../../types/game';
import { DioramaRoomSize } from '../../dioramaPerspective';
import { soundFX } from '../../../../utils/sound';
import {
  TableEditorPresetId,
  autoArrangeTables,
  buildTableEditorPreset,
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
      soundFX.playUiNode();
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
    (capacity: TableCapacity) => {
      soundFX.playUiClick();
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
      commitEditedSlots(nextSlots, true);
      setEditorSelection({ kind: 'TABLE', slotIndex: nextSlots.length - 1 });
    },
    [floorStateRef, customRoomLayoutRef, roomSize, commitEditedSlots]
  );

  const handleEditorUpdateCapacity = useCallback(
    (slotIndex: number, capacity: TableCapacity) => {
      soundFX.playUiClick();
      const prevSlots = floorStateRef.current.slots;
      const nextSlots = prevSlots.map((s) =>
        s.slotIndex === slotIndex
          ? resizeTableSlot(s, capacity, roomSize, customRoomLayoutRef.current)
          : s
      );
      commitEditedSlots(nextSlots, true);
    },
    [floorStateRef, customRoomLayoutRef, roomSize, commitEditedSlots]
  );

  const handleEditorToggleDecorated = useCallback(
    (slotIndex: number) => {
      soundFX.playUiClick();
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
    [floorStateRef, commitEditedSlots]
  );

  const handleEditorSetSeatColor = useCallback(
    (slotIndex: number, color: BistroColor | null) => {
      soundFX.playUiClick();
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
    [floorStateRef, commitEditedSlots]
  );

  const handleEditorDuplicateTable = useCallback(
    (slotIndex: number) => {
      soundFX.playUiClick();
      const prevSlots = floorStateRef.current.slots;
      const source = prevSlots[slotIndex];
      if (!source) return;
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
      commitEditedSlots(nextSlots, true);
      setEditorSelection({ kind: 'TABLE', slotIndex: nextSlots.length - 1 });
    },
    [floorStateRef, customRoomLayoutRef, roomSize, commitEditedSlots]
  );

  const handleEditorDeleteTable = useCallback(
    (slotIndex: number) => {
      const prevSlots = floorStateRef.current.slots;
      if (prevSlots.length <= 1) return;
      soundFX.playUiClick();
      const filtered = prevSlots.filter((s) => s.slotIndex !== slotIndex);
      commitEditedSlots(filtered, true);
      setEditorSelection((prevSel) => {
        if (!prevSel || prevSel.kind !== 'TABLE') return prevSel;
        if (filtered.length === 0) return null;
        return { kind: 'TABLE', slotIndex: Math.min(prevSel.slotIndex, filtered.length - 1) };
      });
    },
    [floorStateRef, commitEditedSlots]
  );

  const handleEditorAutoArrange = useCallback(() => {
    soundFX.playUiClick();
    const arranged = autoArrangeTables(
      floorStateRef.current.slots,
      roomSize,
      true,
      customRoomLayoutRef.current
    );
    commitEditedSlots(arranged, true);
  }, [floorStateRef, customRoomLayoutRef, roomSize, commitEditedSlots]);

  const handleEditorApplyPreset = useCallback(
    (preset: TableEditorPresetId) => {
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
    [roomSize, stageInWorld, worldNumber, isExperimental, levelNumber, commitEditedSlots]
  );

  return {
    handleEditorExpandCounterBar,
    handleEditorAddTable,
    handleEditorUpdateCapacity,
    handleEditorToggleDecorated,
    handleEditorSetSeatColor,
    handleEditorDuplicateTable,
    handleEditorDeleteTable,
    handleEditorAutoArrange,
    handleEditorApplyPreset,
  };
}
