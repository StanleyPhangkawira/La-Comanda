import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ObstacleRect,
  resolveWalkableFloorPoint,
} from '../../../engine/tableProgression';
import { buildFloorTopologyContext } from '../../../engine/floorTopology';
import { FloorSimState } from '../../../engine/floorSimHelpers';
import { TableSlot } from '../../../types/game';
import { getFloorRoomLayoutCoords, getRoomExtraObstacles } from '../../floor/floorCoords';
import { DioramaRoomSize } from '../dioramaPerspective';
import { soundFX } from '../../../utils/sound';
import {
  clampTablePosition,
  reindexTableSlots,
  validateTableLayout,
} from '../../../utils/tableEditorLayout';
import {
  CustomRoomLayout,
  RoomEditorTarget,
  createDefaultCustomRoomLayout,
} from '../../../utils/customRoomLayout';
import {
  createEditorCommandStack,
  EditorCommand,
} from '../../../utils/editor/editorCommandStack';
import { useEditorUndoHistory } from './editor/useEditorUndoHistory';
import { useEditorTableActions } from './editor/useEditorTableActions';
import { useEditorLayoutActions } from './editor/useEditorLayoutActions';
import {
  useEditorKeyboardShortcuts,
  useEditorPresetJsonActions,
} from './editor/useEditorPresetJsonActions';

interface UseDioramaRoomEditorParams {
  enabled: boolean;
  roomSize: DioramaRoomSize;
  stageInWorld: number;
  worldNumber: number;
  isExperimental: boolean;
  levelNumber: number;
  aiScreenshotMode: boolean;
  setAiScreenshotMode: React.Dispatch<React.SetStateAction<boolean>>;
  isMobileViewportRef: React.MutableRefObject<boolean>;
  floorStateSlots: TableSlot[];
  floorStateRef: React.MutableRefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState) => void;
  setSelectedSlotIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setIsPhoneMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onDeleteCustomProp?: (propId: string) => void;
  onDeleteElevationZone?: (zoneId: string) => void;
}

export function useDioramaRoomEditor({
  enabled,
  roomSize,
  stageInWorld,
  worldNumber,
  isExperimental,
  levelNumber,
  aiScreenshotMode,
  setAiScreenshotMode,
  isMobileViewportRef,
  floorStateSlots,
  floorStateRef,
  commitFloorState,
  setSelectedSlotIndex,
  setIsPhoneMenuOpen,
  onDeleteCustomProp,
  onDeleteElevationZone,
}: UseDioramaRoomEditorParams) {
  const enabledRef = useRef<boolean>(enabled);
  enabledRef.current = enabled;

  const [tableEditorMode, setTableEditorMode] = useState<boolean>(false);
  const [editorSelection, setEditorSelection] = useState<RoomEditorTarget | null>(null);
  const [editorSnapGrid, setEditorSnapGrid] = useState<boolean>(true);
  const [customRoomLayout, setCustomRoomLayout] = useState<CustomRoomLayout>(() =>
    createDefaultCustomRoomLayout('STANDARD')
  );
  const customRoomLayoutRef = useRef<CustomRoomLayout>(customRoomLayout);
  customRoomLayoutRef.current = customRoomLayout;
  const [roomLayoutRev, setRoomLayoutRev] = useState<number>(0);

  useEffect(() => {
    if (!enabled && tableEditorMode) {
      setTableEditorMode(false);
      setEditorSelection(null);
    }
  }, [enabled, tableEditorMode]);

  const isTableEditorActive = enabled && tableEditorMode && !aiScreenshotMode;
  const editorValidation = useMemo(
    () =>
      isTableEditorActive
        ? validateTableLayout(floorStateSlots, roomSize, true, customRoomLayout)
        : null,
    [isTableEditorActive, floorStateSlots, roomSize, roomLayoutRev, customRoomLayout]
  );

  const resetRoomLayoutToDefault = useCallback((targetRoomSize: DioramaRoomSize) => {
    const freshLayout = createDefaultCustomRoomLayout(targetRoomSize);
    customRoomLayoutRef.current = freshLayout;
    setCustomRoomLayout(freshLayout);
    setRoomLayoutRev((r) => r + 1);
    setEditorSelection(null);
  }, []);

  const commitEditedSlots = useCallback(
    (nextSlotsRaw: TableSlot[], resetServerTasks = true) => {
      const prev = floorStateRef.current;
      const nextSlots = reindexTableSlots(nextSlotsRaw);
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
          null,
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
      commitFloorState({
        ...prev,
        slots: nextSlots,
        stylistMaxPerShift: nextSlots.length,
        server: nextServer,
        chef: nextChef,
        passSlots: nextPassSlots,
      });
    },
    [floorStateRef, roomSize, isMobileViewportRef, setSelectedSlotIndex, commitFloorState]
  );

  const applyCustomRoomLayout = useCallback(
    (nextLayout: CustomRoomLayout, clampExistingTables = false) => {
      customRoomLayoutRef.current = nextLayout;
      setCustomRoomLayout(nextLayout);
      setRoomLayoutRev((r) => r + 1);

      if (clampExistingTables) {
        const prev = floorStateRef.current;
        let changed = false;
        const clampedSlots = prev.slots.map((slot) => {
          const clamped = clampTablePosition(
            slot.x,
            slot.y,
            slot.capacity,
            roomSize,
            0,
            nextLayout
          );
          if (clamped.x !== slot.x || clamped.y !== slot.y) {
            changed = true;
            return { ...slot, x: clamped.x, y: clamped.y };
          }
          return slot;
        });
        if (changed) {
          commitFloorState({
            ...prev,
            slots: clampedSlots,
          });
        }
      }
    },
    [floorStateRef, roomSize, commitFloorState]
  );

  const handleOpenTableEditor = useCallback(() => {
    soundFX.playUiClick();
    setAiScreenshotMode(false);
    setSelectedSlotIndex(null);
    setIsPhoneMenuOpen(false);
    setEditorSelection(null);
    setTableEditorMode(true);
  }, [setAiScreenshotMode, setSelectedSlotIndex, setIsPhoneMenuOpen]);

  const handleCloseTableEditor = useCallback(() => {
    soundFX.playUiClick();
    commitEditedSlots(floorStateRef.current.slots, true);
    setTableEditorMode(false);
    setEditorSelection(null);
  }, [commitEditedSlots, floorStateRef]);


  const commandStackRef = useRef(createEditorCommandStack(64));
  const [, setCommandRev] = useState(0);

  const { pushUndoSnapshot, handleEditorUndo: rawHistoryUndo, handleEditorRedo: rawHistoryRedo } =
    useEditorUndoHistory({
      floorStateRef,
      customRoomLayoutRef,
      commitFloorState,
      applyCustomRoomLayout,
      setEditorSelection,
    });

  const executeEditorCommand = useCallback((cmd: EditorCommand) => {
    commandStackRef.current.execute(cmd);
    setCommandRev((n) => n + 1);
  }, []);

  const handleEditorUndo = useCallback(() => {
    if (commandStackRef.current.undo()) {
      soundFX.playUiBack();
      setCommandRev((n) => n + 1);
      return;
    }
    rawHistoryUndo();
  }, [rawHistoryUndo]);

  const handleEditorRedo = useCallback(() => {
    if (commandStackRef.current.redo()) {
      soundFX.playUiNode();
      setCommandRev((n) => n + 1);
      return;
    }
    rawHistoryRedo();
  }, [rawHistoryRedo]);

  const tableActions = useEditorTableActions({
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
  });

  const layoutActions = useEditorLayoutActions({
    roomSize,
    editorSnapGrid,
    floorStateRef,
    customRoomLayoutRef,
    commitFloorState,
    applyCustomRoomLayout,
    pushUndoSnapshot,
    setEditorSelection,
  });

  const presetJsonActions = useEditorPresetJsonActions({
    roomSize,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    applyCustomRoomLayout,
    commitEditedSlots,
    setEditorSelection,
  });

  useEditorKeyboardShortcuts({
    isTableEditorActive,
    roomSize,
    editorSelection,
    setEditorSelection,
    floorStateRef,
    customRoomLayoutRef,
    handleCloseTableEditor,
    handleEditorDeleteTable: tableActions.handleEditorDeleteTable,
    handleEditorDuplicateTable: tableActions.handleEditorDuplicateTable,
    handleEditorMoveTarget: layoutActions.handleEditorMoveTarget,
    handleEditorResetTargetPosition: layoutActions.handleEditorResetTargetPosition,
    handleEditorHideWallItem: layoutActions.handleEditorHideWallItem,
    handleEditorUndo,
    handleEditorRedo,
    pushUndoSnapshot,
    onDeleteCustomProp,
    onDeleteElevationZone,
  });

  return {
    roomSize,
    tableEditorMode,
    setTableEditorMode,
    isTableEditorActive,
    editorSelection,
    setEditorSelection,
    editorSnapGrid,
    setEditorSnapGrid,
    customRoomLayout,
    roomLayoutRev,
    editorValidation,
    resetRoomLayoutToDefault,
    handleOpenTableEditor,
    handleCloseTableEditor,
    ...layoutActions,
    ...presetJsonActions,
    ...tableActions,
    handleEditorUndo,
    handleEditorRedo,
    executeEditorCommand,
    canUndoCommand: commandStackRef.current.canUndo(),
    canRedoCommand: commandStackRef.current.canRedo(),
  };
}
