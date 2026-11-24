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
} from '../../../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../../../utils/roomCustomizationTypes';
import {
  isPointInsideAnyZone,
  syncDefaultPerimeterWallPanels,
  syncRidersOnDeckDeleted,
} from '../../../utils/editor/deckRiderSync';
import { EditorCommand } from '../../../utils/editor/editorCommandStack';
import {
  createRoomEditorStore,
  RoomEditorStore,
  useRoomEditorDocument,
  useRoomEditorHistory,
} from '../../../state/editor/roomEditorStore';
import { useEditorTableActions } from './editor/useEditorTableActions';
import { useEditorLayoutActions } from './editor/useEditorLayoutActions';
import {
  useEditorKeyboardShortcuts,
  useEditorPresetJsonActions,
} from './editor/useEditorPresetJsonActions';

interface UseDioramaRoomEditorParams {
  editorStore?: RoomEditorStore;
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
  customizationExtraRef?: React.MutableRefObject<RoomCustomizationExtra | null>;
  onRestoreCustomizationExtra?: (extra: RoomCustomizationExtra) => void;
  commitFloorState: (next: FloorSimState) => void;
  setSelectedSlotIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setIsPhoneMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onDeleteCustomProp?: (propId: string) => void;
  onDeleteElevationZone?: (zoneId: string) => void;
}

export function useDioramaRoomEditor({
  editorStore: externalStore,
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
  const fallbackStore = useMemo(() => createRoomEditorStore('STANDARD'), []);
  const store = externalStore ?? fallbackStore;
  const doc = useRoomEditorDocument(store);
  const history = useRoomEditorHistory(store);

  // Keep unified store mirrored with live floor slots before any edit snapshot
  store.syncExternalSlots(floorStateSlots);

  const enabledRef = useRef<boolean>(enabled);
  enabledRef.current = enabled;

  const [tableEditorMode, setTableEditorMode] = useState<boolean>(false);
  const [editorSelection, setEditorSelection] = useState<RoomEditorTarget | null>(null);
  const [editorSnapGrid, setEditorSnapGrid] = useState<boolean>(true);
  const customRoomLayout = doc.customRoomLayout;
  const customRoomLayoutRef = useRef<CustomRoomLayout>(customRoomLayout);
  customRoomLayoutRef.current = customRoomLayout;
  const roomLayoutRev = store.getLayoutRev();

  useEffect(() => {
    if (!enabled && tableEditorMode) {
      setTableEditorMode(false);
      setEditorSelection(null);
    }
  }, [enabled, tableEditorMode]);

  const isTableEditorActive = enabled && tableEditorMode && !aiScreenshotMode;
  const customContour = doc.customizationExtra.customContour;
  const customizationRev = store.getCustomizationRev();
  const editorValidation = useMemo(
    () =>
      isTableEditorActive
        ? validateTableLayout(
            floorStateSlots,
            roomSize,
            true,
            customRoomLayout,
            customContour,
            doc.customizationExtra
          )
        : null,
    [
      isTableEditorActive,
      floorStateSlots,
      roomSize,
      roomLayoutRev,
      customizationRev,
      customRoomLayout,
      customContour,
      doc.customizationExtra,
    ]
  );

  const resetRoomLayoutToDefault = useCallback(
    (targetRoomSize: DioramaRoomSize) => {
      const freshLayout = store.resetLayout(targetRoomSize);
      customRoomLayoutRef.current = freshLayout;
      setEditorSelection(null);
    },
    [store]
  );

  const commitEditedSlots = useCallback(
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
    [floorStateRef, roomSize, isMobileViewportRef, setSelectedSlotIndex, commitFloorState, store]
  );

  const applyCustomRoomLayout = useCallback(
    (nextLayout: CustomRoomLayout, clampExistingTables = false) => {
      const prevLayout = customRoomLayoutRef.current;
      customRoomLayoutRef.current = nextLayout;
      store.setLayout(nextLayout);

      const curExtra = store.getExtra();
      const syncedWalls = syncDefaultPerimeterWallPanels(prevLayout, nextLayout, curExtra.wallPanels);
      if (syncedWalls) {
        store.setExtra((p) => ({ ...p, wallPanels: syncedWalls }), { skipUndo: true });
      }

      if (clampExistingTables) {
        const prev = floorStateRef.current;
        const activeContour = curExtra.customContour;
        let changed = false;
        const clampedSlots = prev.slots.map((slot) => {
          if (
            Math.abs(slot.surfaceElevationY ?? 0) > 0 &&
            isPointInsideAnyZone(slot.x, slot.y, curExtra, 12)
          ) {
            return slot;
          }
          const clamped = clampTablePosition(
            slot.x,
            slot.y,
            slot.capacity,
            roomSize,
            0,
            nextLayout,
            activeContour
          );
          if (clamped.x !== slot.x || clamped.y !== slot.y) {
            changed = true;
            return { ...slot, x: clamped.x, y: clamped.y };
          }
          return slot;
        });
        if (changed) {
          store.syncExternalSlots(clampedSlots);
          commitFloorState({ ...prev, slots: clampedSlots });
        }
      }
    },
    [floorStateRef, roomSize, commitFloorState, store]
  );

  const handleOpenTableEditor = useCallback(() => {
    soundFX.playUiClick();
    store.syncExternalSlots(floorStateRef.current.slots);
    setAiScreenshotMode(false);
    setSelectedSlotIndex(null);
    setIsPhoneMenuOpen(false);
    setEditorSelection(null);
    setTableEditorMode(true);
  }, [store, floorStateRef, setAiScreenshotMode, setSelectedSlotIndex, setIsPhoneMenuOpen]);

  const handleCloseTableEditor = useCallback(() => {
    soundFX.playUiClick();
    commitEditedSlots(floorStateRef.current.slots, true);
    setTableEditorMode(false);
    setEditorSelection(null);
  }, [commitEditedSlots, floorStateRef]);

  const pushUndoSnapshot = useCallback(
    (coalesceMove = false) => {
      store.syncExternalSlots(floorStateRef.current.slots);
      store.pushUndoSnapshot(coalesceMove);
    },
    [store, floorStateRef]
  );

  const handleEditorUndo = useCallback(() => {
    store.syncExternalSlots(floorStateRef.current.slots);
    const restored = store.undo();
    if (!restored) return;
    soundFX.playUiBack();
    customRoomLayoutRef.current = restored.customRoomLayout;
    commitFloorState({ ...floorStateRef.current, slots: restored.slots });
    setEditorSelection(null);
  }, [store, floorStateRef, commitFloorState]);

  const handleEditorRedo = useCallback(() => {
    store.syncExternalSlots(floorStateRef.current.slots);
    const restored = store.redo();
    if (!restored) return;
    soundFX.playUiNode();
    customRoomLayoutRef.current = restored.customRoomLayout;
    commitFloorState({ ...floorStateRef.current, slots: restored.slots });
    setEditorSelection(null);
  }, [store, floorStateRef, commitFloorState]);

  const executeEditorCommand = useCallback(
    (cmd: EditorCommand) => {
      pushUndoSnapshot(false);
      cmd.execute();
    },
    [pushUndoSnapshot]
  );

  const deletePropViaStore = useCallback(
    (propId: string) => {
      if (onDeleteCustomProp) {
        onDeleteCustomProp(propId);
        return;
      }
      soundFX.playEditorToss();
      store.setExtra((prev) => ({
        ...prev,
        customProps: prev.customProps.filter((p) => p.id !== propId),
      }));
    },
    [onDeleteCustomProp, store]
  );

  const deleteZoneViaStore = useCallback(
    (zoneId: string) => {
      if (onDeleteElevationZone) {
        onDeleteElevationZone(zoneId);
        return;
      }
      soundFX.playEditorToss();
      const prevExtra = store.getExtra();
      const ez = prevExtra.elevationZones.find((z) => z.id === zoneId);
      const fz = (prevExtra.floorZones ?? []).find((z) => z.id === zoneId);
      const deckRect = ez
        ? ez
        : fz
        ? {
            id: fz.id,
            x: (fz.bounds.left + fz.bounds.right) * 0.5,
            y: (fz.bounds.top + fz.bounds.bottom) * 0.5,
            w: fz.bounds.right - fz.bounds.left,
            d: fz.bounds.bottom - fz.bounds.top,
            elevation: fz.elevationY,
          }
        : null;
      const riders = deckRect
        ? syncRidersOnDeckDeleted(floorStateRef.current.slots, prevExtra, deckRect)
        : { nextSlots: null, nextProps: null };
      store.syncExternalSlots(floorStateRef.current.slots);
      store.setExtra((prev) => ({
        ...prev,
        elevationZones: prev.elevationZones.filter((z) => z.id !== zoneId),
        floorZones: (prev.floorZones ?? []).filter((z) => z.id !== zoneId),
        zonePortals: (prev.zonePortals ?? []).filter(
          (p) => p.fromZoneId !== zoneId && p.toZoneId !== zoneId
        ),
        ...(riders.nextProps ? { customProps: riders.nextProps } : {}),
      }));
      if (riders.nextSlots) {
        commitEditedSlots(riders.nextSlots, false);
      }
    },
    [onDeleteElevationZone, store, floorStateRef, commitEditedSlots]
  );

  const getCustomContour = useCallback(() => store.getExtra().customContour, [store]);
  const getCustomizationExtra = useCallback(() => store.getExtra(), [store]);

  const tableActions = useEditorTableActions({
    roomSize,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    floorStateRef,
    customRoomLayoutRef,
    getCustomContour,
    getCustomizationExtra,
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
    getCustomContour,
    getCustomizationExtra,
    commitFloorState,
    applyCustomRoomLayout,
    pushUndoSnapshot,
    setEditorSelection,
  });

  const presetJsonActions = useEditorPresetJsonActions({
    editorStore: store,
    roomSize,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    applyCustomRoomLayout,
    commitEditedSlots,
    pushUndoSnapshot,
    setEditorSelection,
  });

  useEditorKeyboardShortcuts({
    editorStore: store,
    isTableEditorActive,
    roomSize,
    editorSelection,
    setEditorSelection,
    floorStateRef,
    customRoomLayoutRef,
    commitEditedSlots,
    handleCloseTableEditor,
    handleEditorDeleteTable: tableActions.handleEditorDeleteTable,
    handleEditorDuplicateTable: tableActions.handleEditorDuplicateTable,
    handleEditorMoveTarget: layoutActions.handleEditorMoveTarget,
    handleEditorResetTargetPosition: layoutActions.handleEditorResetTargetPosition,
    handleEditorHideWallItem: layoutActions.handleEditorHideWallItem,
    handleEditorUndo,
    handleEditorRedo,
    pushUndoSnapshot,
    onDeleteCustomProp: deletePropViaStore,
    onDeleteElevationZone: deleteZoneViaStore,
  });

  return {
    editorStore: store,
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
    commitEditedSlots,
    ...layoutActions,
    ...presetJsonActions,
    ...tableActions,
    pushUndoSnapshot,
    beginDragUndoGroup: store.beginDragUndoGroup,
    endDragUndoGroup: store.endDragUndoGroup,
    handleEditorUndo,
    handleEditorRedo,
    executeEditorCommand,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    canUndoCommand: history.canUndo,
    canRedoCommand: history.canRedo,
  };
}
