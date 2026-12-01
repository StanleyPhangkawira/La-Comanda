import React, { useCallback } from 'react';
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
  SerializedCustomLevelTable,
  buildRoomTemplate,
} from '../../../../utils/customRoomLayout';
import {
  hydrateExtraFromRoomPresetV2,
  parseAndMigrateRoomPreset,
} from '../../../../utils/editor/roomPresetV2';
import { isPointInSlab } from '../../../../utils/editor/floorSlabModel';
import type { RoomEditorStore } from '../../../../state/editor/roomEditorStore';
import { isPointInsideAnyZone } from '../../../../utils/editor/deckRiderSync';
import { getPlaytestCapacities } from '../dioramaViewerFixtures';

function hydrateSerializedTableSlot(
  t: SerializedCustomLevelTable,
  idx: number,
  pos: { x: number; y: number }
): TableSlot {
  const slot = createBlankTableSlot(idx, t.capacity, pos.x, pos.y, {
    isDecorated: Boolean(t.isDecorated),
    seatColors: t.seatColors,
  });
  if (typeof t.surfaceElevationY === 'number' && t.surfaceElevationY !== 0) {
    slot.surfaceElevationY = t.surfaceElevationY;
  }
  if (t.tableVariant === 'COUNTER_BAR') {
    slot.tableVariant = 'COUNTER_BAR';
    slot.barGroupId = t.barGroupId ?? 'bar_0';
    slot.barSeatIndex = t.barSeatIndex ?? 0;
    slot.barLeadSlotIndex = t.barLeadSlotIndex ?? null;
    const seatColor = t.seatColors?.[0] ?? null;
    slot.seatColors = [seatColor];
    slot.seatStreaks = [seatColor ? 1 : 0];
  }
  return slot;
}

export function useEditorPresetJsonActions(params: {
  editorStore?: RoomEditorStore;
  roomSize: DioramaRoomSize;
  stageInWorld: number;
  worldNumber: number;
  isExperimental: boolean;
  levelNumber: number;
  applyCustomRoomLayout: (nextLayout: CustomRoomLayout, clampExistingTables?: boolean) => void;
  commitEditedSlots: (nextSlotsRaw: TableSlot[], resetServerTasks?: boolean) => void;
  pushUndoSnapshot: (coalesceMove?: boolean) => void;
  setEditorSelection: React.Dispatch<React.SetStateAction<RoomEditorTarget | null>>;
}) {
  const {
    editorStore,
    roomSize,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    applyCustomRoomLayout,
    commitEditedSlots,
    pushUndoSnapshot,
    setEditorSelection,
  } = params;

  const handleEditorApplyRoomTemplate = useCallback(
    (templateId: RoomTemplateId) => {
      pushUndoSnapshot(false);
      soundFX.playUiClick();
      editorStore?.resetExtra({ skipUndo: true });
      const tpl = buildRoomTemplate(templateId, roomSize);
      applyCustomRoomLayout(tpl.layout, false);
      if (tpl.tables) {
        const nextSlots = tpl.tables.map((t, idx) => {
          const skipClamp =
            t.tableVariant === 'COUNTER_BAR' || Math.abs(t.surfaceElevationY ?? 0) > 4;
          const pos = skipClamp
            ? { x: Math.round(t.x), y: Math.round(t.y) }
            : clampTablePosition(t.x, t.y, t.capacity, roomSize, 0, tpl.layout);
          return hydrateSerializedTableSlot(t, idx, pos);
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
      editorStore,
      roomSize,
      stageInWorld,
      worldNumber,
      isExperimental,
      levelNumber,
      applyCustomRoomLayout,
      commitEditedSlots,
      pushUndoSnapshot,
      setEditorSelection,
    ]
  );

  const handleEditorImportJson = useCallback(
    (
      rawJson: string,
      opts?: { roomSizeOverride?: DioramaRoomSize; skipUndo?: boolean }
    ): { ok: boolean; error?: string } => {
      const targetSize = opts?.roomSizeOverride ?? roomSize;
      const parsed = parseAndMigrateRoomPreset(rawJson, targetSize);
      if (!parsed.ok) {
        return { ok: false, error: parsed.error };
      }
      if (!opts?.skipUndo) {
        pushUndoSnapshot(false);
      }
      soundFX.playUiClick();
      const hydratedExtra = hydrateExtraFromRoomPresetV2(parsed.data);
      if (editorStore) {
        editorStore.restoreExtra(hydratedExtra);
      }
      const activeExtra = hydratedExtra;
      applyCustomRoomLayout(parsed.data.room, false);
      const importedSlots = parsed.data.tables.map((t, idx) => {
        const onZone = isPointInsideAnyZone(t.x, t.y, activeExtra, 16);
        const onSlab = (activeExtra.floorSlabs ?? []).some((s) =>
          isPointInSlab(t.x, t.y, s, 16)
        );
        const pos =
          onZone || onSlab || t.tableVariant === 'COUNTER_BAR'
            ? { x: Math.round(t.x), y: Math.round(t.y) }
            : clampTablePosition(
                t.x,
                t.y,
                t.capacity,
                targetSize,
                0,
                parsed.data.room,
                activeExtra?.customContour
              );
        return hydrateSerializedTableSlot(t, idx, pos);
      });
      commitEditedSlots(importedSlots, true);
      setEditorSelection(null);
      return { ok: true };
    },
    [
      editorStore,
      roomSize,
      applyCustomRoomLayout,
      commitEditedSlots,
      pushUndoSnapshot,
      setEditorSelection,
    ]
  );

  return { handleEditorApplyRoomTemplate, handleEditorImportJson };
}
