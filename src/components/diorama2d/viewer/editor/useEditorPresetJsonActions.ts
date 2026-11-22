import React, { useCallback, useEffect } from 'react';
import { FloorSimState } from '../../../../engine/floorSimHelpers';
import { TableSlot } from '../../../../types/game';
import { DioramaRoomSize } from '../../dioramaPerspective';
import { soundFX } from '../../../../utils/sound';
import {
  buildTableEditorPreset,
  clampTablePosition,
  createBlankTableSlot,
} from '../../../../utils/tableEditorLayout';
import {
  CustomRoomLayout,
  RoomEditorTarget,
  RoomTemplateId,
  buildRoomTemplate,
  parseCustomLevelJson,
} from '../../../../utils/customRoomLayout';
import { getPlaytestCapacities } from '../dioramaViewerFixtures';

export function useEditorPresetJsonActions(params: {
  roomSize: DioramaRoomSize;
  stageInWorld: number;
  worldNumber: number;
  isExperimental: boolean;
  levelNumber: number;
  applyCustomRoomLayout: (nextLayout: CustomRoomLayout, clampExistingTables?: boolean) => void;
  commitEditedSlots: (nextSlotsRaw: TableSlot[], resetServerTasks?: boolean) => void;
  setEditorSelection: React.Dispatch<React.SetStateAction<RoomEditorTarget | null>>;
}) {
  const {
    roomSize,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    applyCustomRoomLayout,
    commitEditedSlots,
    setEditorSelection,
  } = params;

  const handleEditorApplyRoomTemplate = useCallback(
    (templateId: RoomTemplateId) => {
      soundFX.playUiClick();
      const tpl = buildRoomTemplate(templateId, roomSize);
      applyCustomRoomLayout(tpl.layout, false);
      if (tpl.tables) {
        const nextSlots = tpl.tables.map((t, idx) => {
          const clamped = clampTablePosition(t.x, t.y, t.capacity, roomSize, 0, tpl.layout);
          return createBlankTableSlot(idx, t.capacity, clamped.x, clamped.y, {
            isDecorated: Boolean(t.isDecorated),
            seatColors: t.seatColors,
          });
        });
        commitEditedSlots(nextSlots, true);
      } else {
        const defaultCaps = getPlaytestCapacities(
          roomSize,
          stageInWorld,
          worldNumber,
          isExperimental
        );
        const defaultSlots = buildTableEditorPreset(
          'DEFAULT',
          roomSize,
          defaultCaps,
          levelNumber
        );
        commitEditedSlots(defaultSlots, true);
      }
      setEditorSelection(null);
    },
    [
      roomSize,
      stageInWorld,
      worldNumber,
      isExperimental,
      levelNumber,
      applyCustomRoomLayout,
      commitEditedSlots,
    ]
  );

  const handleEditorImportJson = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      const parsed = parseCustomLevelJson(rawJson);
      if (!parsed.ok) {
        return { ok: false, error: parsed.error };
      }
      soundFX.playUiClick();
      applyCustomRoomLayout(parsed.data.room, false);
      const importedSlots = parsed.data.tables.map((t, idx) => {
        const clamped = clampTablePosition(t.x, t.y, t.capacity, roomSize, 0, parsed.data.room);
        return createBlankTableSlot(idx, t.capacity, clamped.x, clamped.y, {
          isDecorated: Boolean(t.isDecorated),
          seatColors: t.seatColors,
        });
      });
      commitEditedSlots(importedSlots, true);
      setEditorSelection(null);
      return { ok: true };
    },
    [roomSize, applyCustomRoomLayout, commitEditedSlots]
  );

  return { handleEditorApplyRoomTemplate, handleEditorImportJson };
}

export function useEditorKeyboardShortcuts(params: {
  isTableEditorActive: boolean;
  roomSize: DioramaRoomSize;
  editorSelection: RoomEditorTarget | null;
  setEditorSelection: React.Dispatch<React.SetStateAction<RoomEditorTarget | null>>;
  floorStateRef: React.MutableRefObject<FloorSimState>;
  customRoomLayoutRef: React.MutableRefObject<CustomRoomLayout>;
  handleCloseTableEditor: () => void;
  handleEditorDeleteTable: (slotIndex: number) => void;
  handleEditorDuplicateTable: (slotIndex: number) => void;
  handleEditorMoveTarget: (target: RoomEditorTarget, x: number, y: number, overrideSnap?: number) => void;
  handleEditorResetTargetPosition: (target: RoomEditorTarget) => void;
  handleEditorHideWallItem: (itemId: string, wall: 'back' | 'left' | 'right') => void;
  handleEditorUndo: () => void;
  handleEditorRedo: () => void;
  pushUndoSnapshot: (coalesceMove?: boolean) => void;
  onDeleteCustomProp?: (propId: string) => void;
  onDeleteElevationZone?: (zoneId: string) => void;
}) {
  const {
    isTableEditorActive,
    roomSize,
    editorSelection,
    setEditorSelection,
    floorStateRef,
    customRoomLayoutRef,
    handleCloseTableEditor,
    handleEditorDeleteTable,
    handleEditorDuplicateTable,
    handleEditorMoveTarget,
    handleEditorResetTargetPosition,
    handleEditorHideWallItem,
    handleEditorUndo,
    handleEditorRedo,
    pushUndoSnapshot,
    onDeleteCustomProp,
    onDeleteElevationZone,
  } = params;

  useEffect(() => {
    if (!isTableEditorActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const lower = e.key.toLowerCase();
        if (lower === 'z' && !e.shiftKey) {
          e.preventDefault();
          handleEditorUndo();
          return;
        }
        if (lower === 'y' || (lower === 'z' && e.shiftKey)) {
          e.preventDefault();
          handleEditorRedo();
          return;
        }
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (editorSelection !== null) {
          soundFX.playUiClick();
          setEditorSelection(null);
        } else {
          handleCloseTableEditor();
        }
        return;
      }

      if (editorSelection === null) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (editorSelection.kind === 'TABLE') {
          e.preventDefault();
          pushUndoSnapshot(false);
          handleEditorDeleteTable(editorSelection.slotIndex);
          return;
        }
        if (editorSelection.kind === 'PROP' && onDeleteCustomProp) {
          e.preventDefault();
          soundFX.playUiClick();
          onDeleteCustomProp(editorSelection.propId);
          setEditorSelection(null);
          return;
        }
        if (editorSelection.kind === 'ELEVATION' && onDeleteElevationZone) {
          e.preventDefault();
          soundFX.playUiClick();
          onDeleteElevationZone(editorSelection.zoneId);
          setEditorSelection(null);
          return;
        }
        if (editorSelection.kind === 'WALL_ITEM') {
          e.preventDefault();
          handleEditorHideWallItem(editorSelection.itemId, editorSelection.wall);
          return;
        }
      }

      if (
        (e.key === 'r' || e.key === 'R') &&
        !e.ctrlKey &&
        !e.metaKey &&
        (editorSelection.kind === 'STATION' ||
          editorSelection.kind === 'WAITING_LINE' ||
          editorSelection.kind === 'KITCHEN' ||
          editorSelection.kind === 'DECOR_ZONE' ||
          editorSelection.kind === 'WALL_ITEM')
      ) {
        e.preventDefault();
        pushUndoSnapshot(false);
        handleEditorResetTargetPosition(editorSelection);
        return;
      }

      if (editorSelection.kind === 'TABLE' && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        pushUndoSnapshot(false);
        handleEditorDuplicateTable(editorSelection.slotIndex);
        return;
      }

      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown'
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 4 : 16;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const curLayout = customRoomLayoutRef.current;

        if (editorSelection.kind === 'TABLE') {
          const selected = floorStateRef.current.slots[editorSelection.slotIndex];
          if (!selected) return;
          handleEditorMoveTarget(editorSelection, selected.x + dx, selected.y + dy, 0);
        } else if (editorSelection.kind === 'WAITING_LINE') {
          handleEditorMoveTarget(
            editorSelection,
            curLayout.waitingZone.x + dx,
            curLayout.waitingZone.topY + dy,
            0
          );
        } else if (editorSelection.kind === 'KITCHEN') {
          handleEditorMoveTarget(
            editorSelection,
            curLayout.kitchenZone.x + dx,
            curLayout.kitchenZone.y + dy,
            0
          );
        } else if (editorSelection.kind === 'STATION') {
          const pt = curLayout.stations[editorSelection.stationId];
          handleEditorMoveTarget(editorSelection, pt.x + dx, pt.y + dy, 0);
        } else if (editorSelection.kind === 'DECOR_ZONE') {
          const fallback =
            editorSelection.decorId === 'middleCarpet'
              ? { x: roomSize === 'EXPANDED' ? 660 : 670, y: roomSize === 'EXPANDED' ? 425 : 405 }
              : { x: curLayout.kitchenZone.x, y: curLayout.kitchenZone.y };
          const pt = curLayout.decorZones?.[editorSelection.decorId] ?? fallback;
          handleEditorMoveTarget(editorSelection, pt.x + dx, pt.y + dy, 0);
        } else if (editorSelection.kind === 'WALL_ITEM') {
          const curItem = curLayout.wallItems?.[editorSelection.itemId];
          const curAlong = curItem?.along ?? curLayout.roomWidth * 0.5;
          const curHeight = curItem?.height ?? 280;
          // ArrowLeft/Right moves along the wall; ArrowUp/Down adjusts wall height
          handleEditorMoveTarget(editorSelection, curAlong + dx, curHeight - dy, 0);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isTableEditorActive,
    editorSelection,
    floorStateRef,
    handleCloseTableEditor,
    handleEditorDeleteTable,
    handleEditorDuplicateTable,
    handleEditorMoveTarget,
    handleEditorResetTargetPosition,
    handleEditorHideWallItem,
    handleEditorUndo,
    handleEditorRedo,
    pushUndoSnapshot,
    onDeleteCustomProp,
    onDeleteElevationZone,
  ]);
}
