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
} from '../../../../utils/customRoomLayout';
import {
  hydrateExtraFromRoomPresetV2,
  parseAndMigrateRoomPreset,
} from '../../../../utils/editor/roomPresetV2';
import type { RoomEditorStore } from '../../../../state/editor/roomEditorStore';
import { isPointInsideAnyZone, syncRidersOnDeckMoved } from '../../../../utils/editor/deckRiderSync';
import { getPlaytestCapacities } from '../dioramaViewerFixtures';
import { getActiveWallPanelBridge } from './useWallPanelActions';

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
        const pos =
          onZone || t.tableVariant === 'COUNTER_BAR'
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

export function useEditorKeyboardShortcuts(params: {
  editorStore?: RoomEditorStore;
  isTableEditorActive: boolean;
  roomSize: DioramaRoomSize;
  editorSelection: RoomEditorTarget | null;
  setEditorSelection: React.Dispatch<React.SetStateAction<RoomEditorTarget | null>>;
  floorStateRef: React.MutableRefObject<FloorSimState>;
  customRoomLayoutRef: React.MutableRefObject<CustomRoomLayout>;
  commitEditedSlots?: (nextSlotsRaw: TableSlot[], resetServerTasks?: boolean) => void;
  handleCloseTableEditor?: () => void;
  handleEditorDeleteTable: (slotIndex: number) => void;
  handleEditorDuplicateTable: (slotIndex: number) => void;
  handleEditorMoveTarget: (target: RoomEditorTarget, x: number, y: number, overrideSnap?: number) => void;
  handleEditorResetTargetPosition: (target: RoomEditorTarget) => void;
  handleEditorHideWallItem: (itemId: string, wall: 'back' | 'left' | 'right') => void;
  handleEditorUndo?: () => void;
  handleEditorRedo?: () => void;
  pushUndoSnapshot: (coalesceMove?: boolean) => void;
  onDeleteCustomProp?: (propId: string) => void;
  onDeleteElevationZone?: (zoneId: string) => void;
}) {
  const {
    editorStore,
    isTableEditorActive,
    roomSize,
    editorSelection,
    setEditorSelection,
    floorStateRef,
    customRoomLayoutRef,
    commitEditedSlots,
    handleEditorDeleteTable,
    handleEditorDuplicateTable,
    handleEditorMoveTarget,
    handleEditorResetTargetPosition,
    handleEditorHideWallItem,
    onDeleteCustomProp,
    onDeleteElevationZone,
  } = params;

  // Selection-scoped shortcuts (Delete, Duplicate, Rotate/Reset, Arrow Nudge).
  // Global Undo/Redo (Ctrl+Z/Y) and Escape live exclusively in useRoomEditorSession.
  useEffect(() => {
    if (!isTableEditorActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }

      if (editorSelection === null) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (editorSelection.kind === 'TABLE') {
          e.preventDefault();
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
        if (editorSelection.kind === 'WALL_PANEL') {
          e.preventDefault();
          soundFX.playUiClick();
          getActiveWallPanelBridge()?.deleteWallPanel(editorSelection.wallId);
          setEditorSelection(null);
          return;
        }
      }

      if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey) {
        if (
          editorSelection.kind === 'STATION' ||
          editorSelection.kind === 'WAITING_LINE' ||
          editorSelection.kind === 'KITCHEN' ||
          editorSelection.kind === 'DECOR_ZONE' ||
          editorSelection.kind === 'WALL_ITEM'
        ) {
          e.preventDefault();
          handleEditorResetTargetPosition(editorSelection);
          return;
        }
        if (editorSelection.kind === 'PROP' && editorStore) {
          e.preventDefault();
          soundFX.playEditorPop(1.08);
          editorStore.setExtra((prev) => ({
            ...prev,
            customProps: prev.customProps.map((p) =>
              p.id === editorSelection.propId
                ? { ...p, rotation: +(p.rotation + Math.PI / 4).toFixed(3) }
                : p
            ),
          }));
          return;
        }
        if (editorSelection.kind === 'WALL_PANEL') {
          e.preventDefault();
          soundFX.playEditorPop(1.08);
          getActiveWallPanelBridge()?.rotateWallPanel(editorSelection.wallId, Math.PI / 2);
          return;
        }
      }

      if ((e.key === 'd' || e.key === 'D') && !e.ctrlKey && !e.metaKey) {
        if (editorSelection.kind === 'TABLE') {
          e.preventDefault();
          handleEditorDuplicateTable(editorSelection.slotIndex);
          return;
        }
        if (editorSelection.kind === 'PROP' && editorStore) {
          const src = editorStore.getExtra().customProps.find((p) => p.id === editorSelection.propId);
          if (src) {
            e.preventDefault();
            soundFX.playEditorPop(1.1);
            const id = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
            const copy = { ...src, id, x: src.x + 36, y: src.y + 24 };
            editorStore.setExtra((prev) => ({
              ...prev,
              customProps: [...prev.customProps, copy],
            }));
            setEditorSelection({ kind: 'PROP', propId: id });
          }
          return;
        }
        if (editorSelection.kind === 'ELEVATION' && editorStore) {
          const src = editorStore.getExtra().elevationZones.find((z) => z.id === editorSelection.zoneId);
          if (src) {
            e.preventDefault();
            soundFX.playEditorPop(1.04);
            const id = `elev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
            const copy = { ...src, id, x: src.x + 48, y: src.y + 32 };
            editorStore.setExtra((prev) => ({
              ...prev,
              elevationZones: [...prev.elevationZones, copy],
            }));
            setEditorSelection({ kind: 'ELEVATION', zoneId: id });
          }
          return;
        }
        if (editorSelection.kind === 'WALL_PANEL') {
          e.preventDefault();
          const cloned = getActiveWallPanelBridge()?.cloneWallPanel(editorSelection.wallId);
          if (cloned) {
            soundFX.playEditorPop(1.06);
            setEditorSelection({ kind: 'WALL_PANEL', wallId: cloned.id });
          }
          return;
        }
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
        } else if (editorSelection.kind === 'PROP' && editorStore) {
          editorStore.setExtra(
            (prev) => ({
              ...prev,
              customProps: prev.customProps.map((p) =>
                p.id === editorSelection.propId ? { ...p, x: p.x + dx, y: p.y + dy } : p
              ),
            }),
            { coalesceUndo: true }
          );
        } else if (editorSelection.kind === 'ELEVATION' && editorStore) {
          const prevExtra = editorStore.getExtra();
          const ez = prevExtra.elevationZones.find((z) => z.id === editorSelection.zoneId);
          if (ez) {
            const riders = syncRidersOnDeckMoved(
              floorStateRef.current.slots,
              prevExtra.customProps,
              ez,
              dx,
              dy
            );
            editorStore.setExtra(
              (prev) => ({
                ...prev,
                elevationZones: prev.elevationZones.map((z) =>
                  z.id === ez.id ? { ...z, x: z.x + dx, y: z.y + dy } : z
                ),
                ...(riders.nextProps ? { customProps: riders.nextProps } : {}),
              }),
              { coalesceUndo: true }
            );
            if (riders.nextSlots && commitEditedSlots) {
              commitEditedSlots(riders.nextSlots, false);
            }
          }
        } else if (editorSelection.kind === 'WALL_PANEL' && editorStore) {
          editorStore.setExtra(
            (prev) => ({
              ...prev,
              wallPanels: (prev.wallPanels ?? []).map((w) =>
                w.id === editorSelection.wallId ? { ...w, x: w.x + dx, y: w.y + dy } : w
              ),
            }),
            { coalesceUndo: true }
          );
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
          handleEditorMoveTarget(editorSelection, curAlong + dx, curHeight - dy, 0);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    editorStore,
    isTableEditorActive,
    roomSize,
    editorSelection,
    setEditorSelection,
    floorStateRef,
    customRoomLayoutRef,
    commitEditedSlots,
    handleEditorDeleteTable,
    handleEditorDuplicateTable,
    handleEditorMoveTarget,
    handleEditorResetTargetPosition,
    handleEditorHideWallItem,
    onDeleteCustomProp,
    onDeleteElevationZone,
  ]);
}
