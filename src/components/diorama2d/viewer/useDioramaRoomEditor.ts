import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FloorSimState } from '../../../engine/floorSimHelpers';
import { TableSlot } from '../../../types/game';
import { DioramaRoomSize, getRoomBounds } from '../dioramaPerspective';
import { soundFX } from '../../../utils/sound';
import {
  clampTablePosition,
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
import {
  floorSlabToElevationZone,
  resolveCanonicalFloorSlabs,
  syncExtraWithFloorSlabs,
} from '../../../utils/editor/floorSlabModel';
import { deriveGroundWallsIfAutoWrapped } from './editor/floorSlabActionHelpers';
import { EditorCommand } from '../../../utils/editor/editorCommandStack';
import {
  createRoomEditorStore,
  RoomEditorHistoryTransition,
  RoomEditorStore,
  useRoomEditorDocument,
  useRoomEditorHistory,
} from '../../../state/editor/roomEditorStore';
import { useEditorSlotCommit } from './editor/useEditorSlotCommit';
import { useEditorTableActions } from './editor/useEditorTableActions';
import { useEditorLayoutActions } from './editor/useEditorLayoutActions';
import { useEditorPresetJsonActions } from './editor/useEditorPresetJsonActions';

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

  // Keep unified store synced with live floor slots outside render
  useEffect(() => {
    store.syncExternalSlots(floorStateSlots);
  }, [store, floorStateSlots]);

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

  const commitEditedSlots = useEditorSlotCommit({
    store,
    roomSize,
    enabledRef,
    customRoomLayoutRef,
    isMobileViewportRef,
    floorStateRef,
    commitFloorState,
    setSelectedSlotIndex,
  });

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
    (coalesceMove = false, label?: string, affectedKeys?: string[]) => {
      store.syncExternalSlots(floorStateRef.current.slots);
      store.pushUndoSnapshot(coalesceMove, label, affectedKeys);
    },
    [store, floorStateRef]
  );

  const handleEditorUndo = useCallback((): RoomEditorHistoryTransition | null => {
    store.syncExternalSlots(floorStateRef.current.slots);
    const transition = store.undoWithMeta();
    if (!transition) return null;
    soundFX.playUiBack();
    customRoomLayoutRef.current = transition.doc.customRoomLayout;
    commitFloorState({ ...floorStateRef.current, slots: transition.doc.slots });
    setEditorSelection(null);
    return transition;
  }, [store, floorStateRef, commitFloorState]);

  const handleEditorRedo = useCallback((): RoomEditorHistoryTransition | null => {
    store.syncExternalSlots(floorStateRef.current.slots);
    const transition = store.redoWithMeta();
    if (!transition) return null;
    soundFX.playUiNode();
    customRoomLayoutRef.current = transition.doc.customRoomLayout;
    commitFloorState({ ...floorStateRef.current, slots: transition.doc.slots });
    setEditorSelection(null);
    return transition;
  }, [store, floorStateRef, commitFloorState]);

  const executeEditorCommand = useCallback(
    (cmd: EditorCommand) => {
      store.syncExternalSlots(floorStateRef.current.slots);
      store.executeCommand(cmd);
    },
    [store, floorStateRef]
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
    lastUndoLabel: history.lastUndoLabel,
    nextRedoLabel: history.nextRedoLabel,
  };
}
