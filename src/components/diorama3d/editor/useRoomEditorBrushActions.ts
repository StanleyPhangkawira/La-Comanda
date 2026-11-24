import React, { useCallback } from 'react';
import { TableSlot } from '../../../types/game';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { CrossWorldPropEntry } from '../../../utils/editor/crossWorldPropRegistry';
import {
  buildFloorTopologyContext,
  getFloorElevationAt,
} from '../../../engine/floorTopology';
import { DioramaRoomSize, getRoomBounds } from '../../diorama2d/dioramaPerspective';
import {
  canonPointToCell,
  createCellsFromRoomBounds,
  FREEFORM_CELL_SIZE,
  mutateRoomCells,
} from '../../../utils/editor/freeformRoomGrid';
import { useDioramaRoomEditor } from '../../diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from '../../diorama2d/viewer/useRoomCustomizationState';
import {
  BuildBrushKind,
  EditorPaintDeckRect,
  EditorTactileFxEvent,
  getPropEntryDisplayName,
  PaintBrushSpec,
  RoomEditorToolMode,
  TableBrushSpec,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import { snapCanonPointToEditorSurface } from './surfaceRaycastSnap';
import { resolveCozyPropPlacement } from '../../../utils/editor/cozyContextRules';
import { isPointInsideAnyZone } from '../../../utils/editor/deckRiderSync';
import { TableStretchTarget } from '../../../utils/editor/counterBarEditorOps';
import { useDeckAndRoomSculptActions } from './useDeckAndRoomSculptActions';
import { useWallBrushActions } from './useWallBrushActions';
import { soundFX } from '../../../utils/sound';

export interface UseRoomEditorBrushActionsParams {
  roomSize: DioramaRoomSize;
  slots: TableSlot[];
  roomEditor: ReturnType<typeof useDioramaRoomEditor>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
  toolMode: RoomEditorToolMode;
  buildBrush: BuildBrushKind;
  tableBrush: TableBrushSpec;
  propEntry: CrossWorldPropEntry;
  paintBrush: PaintBrushSpec;
  ghostRotation: number;
  interactionStore: RoomEditorInteractionStore;
  triggerFx: (
    kind: EditorTactileFxEvent['kind'],
    canonX: number,
    canonY: number,
    elevY: number,
    colorHex: string,
    targetKey?: string
  ) => void;
  showToast: (msg: string) => void;
}

export function useRoomEditorBrushActions({
  roomSize,
  slots,
  roomEditor,
  roomCustomization,
  toolMode,
  buildBrush,
  tableBrush,
  propEntry,
  paintBrush,
  ghostRotation,
  interactionStore,
  triggerFx,
  showToast,
}: UseRoomEditorBrushActionsParams) {
  const deckSculptActions = useDeckAndRoomSculptActions({
    roomSize,
    buildBrush,
    roomEditor,
    roomCustomization,
    interactionStore,
    triggerFx,
    showToast,
  });

  const wallBrushActions = useWallBrushActions({
    roomSize,
    slots,
    roomEditor,
    roomCustomization,
    toolMode,
    paintBrush,
    interactionStore,
    onDeleteZoneWithRiders: deckSculptActions.handleDeleteZoneWithRiders,
    triggerFx,
    showToast,
  });

  const handleFloorHover = useCallback(
    (canonX: number, canonY: number, _clientX?: number, _clientY?: number, surfaceElevY?: number) => {
      // RAISED_DECK & SUNKEN_BAY sculpt the real 3D geometry live on press-drag (zero hologram)
      const isWingBrush =
        toolMode === 'BUILD' && (buildBrush === 'MEZZ_WING' || buildBrush === 'ARCH_WING');
      const isRoomSculptBrush =
        toolMode === 'BUILD' && (buildBrush === 'ADD_ROOM' || buildBrush === 'CARVE_ROOM');
      const isWallBrush = toolMode === 'BUILD' && buildBrush === 'WALL';
      if (
        toolMode !== 'TABLES' &&
        toolMode !== 'PROPS' &&
        !isWingBrush &&
        !isRoomSculptBrush &&
        !isWallBrush
      ) {
        if (interactionStore.getState().liveGhost) {
          interactionStore.setLiveGhost(null);
        }
        return;
      }
      if (isWallBrush) {
        wallBrushActions.showWallHoverGhost(canonX, canonY);
        return;
      }
      if (isRoomSculptBrush) {
        const b = getRoomBounds(roomSize, roomEditor.customRoomLayout);
        const curExtra = roomCustomization.extraRef.current;
        const cells =
          curExtra.roomCells && curExtra.roomCells.length >= 6
            ? curExtra.roomCells
            : createCellsFromRoomBounds({
                leftX: b.canonLeftX,
                rightX: b.canonRightX,
                topY: b.canonTopY,
                botY: b.canonBotY,
              });
        const mode: 'ADD' | 'CARVE' = buildBrush === 'ADD_ROOM' ? 'ADD' : 'CARVE';
        const preview = mutateRoomCells(cells, canonX, canonY, mode);
        const [col, row] = canonPointToCell(canonX, canonY);
        interactionStore.setLiveGhost({
          visible: true,
          kind: 'DECK',
          x: (col + 0.5) * FREEFORM_CELL_SIZE,
          y: (row + 0.5) * FREEFORM_CELL_SIZE,
          elevationY: 0,
          w: FREEFORM_CELL_SIZE - 4,
          d: FREEFORM_CELL_SIZE - 4,
          valid: preview.changed,
          deckElevation: mode === 'ADD' ? 8 : -8,
          deckHasSteps: false,
          deckHasRailing: false,
          tintHex: mode === 'ADD' ? '#34D399' : '#FB7185',
        });
        return;
      }
      if (isWingBrush) {
        const step = roomEditor.editorSnapGrid ? 16 : 1;
        const cx = Math.round(canonX / step) * step;
        const cy = Math.round(canonY / step) * step;
        const deckElevation = buildBrush === 'MEZZ_WING' ? 64 : 0;
        interactionStore.setLiveGhost({
          visible: true,
          kind: 'WING',
          x: cx,
          y: cy,
          elevationY: 0,
          w: 220,
          d: 150,
          valid: true,
          deckElevation,
          deckHasSteps: deckElevation !== 0,
          deckHasRailing: deckElevation > 0,
        });
        return;
      }
      const topo = buildFloorTopologyContext(
        roomSize,
        roomCustomization.extra,
        null,
        null,
        roomEditor.customRoomLayout
      );
      if (toolMode === 'TABLES') {
        const isBarBrush = Boolean(tableBrush.isCounterBar || tableBrush.capacity === 8);
        const w = isBarBrush
          ? Math.max(124, tableBrush.capacity * 54)
          : tableBrush.capacity >= 6
          ? 124
          : tableBrush.capacity === 4
          ? 104
          : 84;
        const d = isBarBrush ? 82 : 72;
        const snapped = snapCanonPointToEditorSurface({
          rawCanonX: canonX,
          rawCanonY: canonY,
          topology: topo,
          snapGrid: roomEditor.editorSnapGrid,
          footprintHalfW: w * 0.5,
          footprintHalfD: d * 0.5,
          elevationOverride: surfaceElevY,
        });
        interactionStore.setLiveGhost({
          visible: true,
          kind: 'TABLE',
          x: snapped.canonX,
          y: snapped.canonY,
          elevationY: snapped.elevationY,
          w,
          d,
          valid: snapped.valid,
          rotation: 0,
          tableCapacity: tableBrush.capacity,
          tableSeatingStyle: tableBrush.seatingStyle,
        });
      } else if (toolMode === 'PROPS') {
        const w = propEntry.footprintW * propEntry.defaultScale;
        const d = propEntry.footprintD * propEntry.defaultScale;
        const allowOutside = isPointInsideAnyZone(canonX, canonY, roomCustomization.extra, 16);
        const snapped = snapCanonPointToEditorSurface({
          rawCanonX: canonX,
          rawCanonY: canonY,
          topology: topo,
          snapGrid: roomEditor.editorSnapGrid,
          footprintHalfW: w * 0.5,
          footprintHalfD: d * 0.5,
          elevationOverride: surfaceElevY,
        });
        const cozy = resolveCozyPropPlacement({
          kind: propEntry.baseKind,
          rawX: canonX,
          rawY: canonY,
          baseRotation: ghostRotation,
          topology: topo,
          snapGrid: roomEditor.editorSnapGrid,
          elevationOverride: surfaceElevY,
          allowOutsideMainRoom: allowOutside,
        });
        interactionStore.setLiveGhost({
          visible: true,
          kind: 'PROP',
          x: cozy.x,
          y: cozy.y,
          elevationY: cozy.elevationY,
          w,
          d,
          valid: snapped.valid || cozy.snappedWall !== null || allowOutside,
          rotation: cozy.rotation,
          propKind: propEntry.baseKind,
        });
      }
    },
    [
      toolMode,
      buildBrush,
      interactionStore,
      roomSize,
      roomCustomization.extra,
      roomEditor.customRoomLayout,
      roomEditor.editorSnapGrid,
      tableBrush,
      propEntry,
      ghostRotation,
      wallBrushActions,
    ]
  );

  const handleFloorLeave = useCallback(() => {
    interactionStore.setLiveGhost(null);
    interactionStore.setHoverWhisper(null);
  }, [interactionStore]);

  const handleBrushTapFloor = useCallback(
    (canonX: number, canonY: number, surfaceElevY?: number) => {
      const topo = buildFloorTopologyContext(
        roomSize,
        roomCustomization.extra,
        null,
        null,
        roomEditor.customRoomLayout
      );
      const elevY = surfaceElevY ?? getFloorElevationAt(canonX, canonY, topo, true);

      if (toolMode === 'TABLES') {
        const isBarBrush = Boolean(tableBrush.isCounterBar || tableBrush.capacity === 8);
        const newIdx = roomEditor.handleEditorStampTableAt(
          canonX,
          canonY,
          tableBrush.capacity,
          roomEditor.editorSnapGrid ? 16 : 0,
          tableBrush.seatColor ?? null,
          elevY,
          isBarBrush
        );
        if (newIdx !== null) {
          if (!isBarBrush && tableBrush.seatingStyle !== 'STANDARD') {
            roomCustomization.handleSetTableSeatingStyle(newIdx, tableBrush.seatingStyle);
          }
          triggerFx('STAMP', canonX, canonY, elevY, '#FDE68A', `table:${newIdx}`);
          showToast(
            elevY > 112 ? `Placed ${tableBrush.label} on Loft` : `Placed ${tableBrush.label}`
          );
        } else {
          showToast('Room full (max 16 tables)');
        }
        return;
      }

      if (toolMode === 'PROPS') {
        const cozy = resolveCozyPropPlacement({
          kind: propEntry.baseKind,
          rawX: canonX,
          rawY: canonY,
          baseRotation: ghostRotation,
          topology: topo,
          snapGrid: roomEditor.editorSnapGrid,
          elevationOverride: surfaceElevY,
          allowOutsideMainRoom: isPointInsideAnyZone(canonX, canonY, roomCustomization.extra, 16),
        });
        const finalElev = cozy.elevationY;
        const prop = roomCustomization.handleAddCrossWorldPropAt(
          propEntry,
          cozy.x,
          cozy.y,
          cozy.rotation,
          finalElev
        );
        soundFX.playEditorPop(1.06);
        triggerFx('STAMP', prop.x, prop.y, finalElev, propEntry.accentHex, `prop:${prop.id}`);
        showToast(
          cozy.snappedWall
            ? `Snapped ${getPropEntryDisplayName(propEntry)} to ${cozy.snappedWall} wall`
            : `Placed ${getPropEntryDisplayName(propEntry)}`
        );
        return;
      }

      if (toolMode === 'PAINT' && paintBrush.category === 'WALL') {
        showToast('Tap a wall to paint');
        return;
      }

      if (toolMode === 'PAINT' && paintBrush.category !== 'SEAT' && paintBrush.swatchId) {
        roomCustomization.handleSetCrossWorldMaterial(paintBrush.category, paintBrush.swatchId);
        soundFX.playEditorPaint();
        triggerFx('PAINT', canonX, canonY, elevY, paintBrush.hex);
        showToast(`Painted ${paintBrush.category.toLowerCase()} · ${paintBrush.label}`);
      }
    },
    [
      toolMode,
      roomSize,
      roomCustomization,
      roomEditor,
      tableBrush,
      propEntry,
      ghostRotation,
      paintBrush,
      triggerFx,
      showToast,
    ]
  );

  const handlePaintDeckUpdate = useCallback(
    (rect: EditorPaintDeckRect | null, commit: boolean) => {
      if (buildBrush === 'WALL' || rect?.brush === 'WALL') {
        wallBrushActions.handlePaintWallUpdate(rect, commit);
        return;
      }
      if (!rect) {
        interactionStore.setLiveGhost(null);
        return;
      }
      const rawW = Math.abs(rect.currX - rect.startX);
      const rawD = Math.abs(rect.currY - rect.startY);
      const isClickStamp = rawW < 24 && rawD < 24;
      const w = isClickStamp ? 220 : Math.max(120, Math.round(rawW));
      const d = isClickStamp ? 150 : Math.max(96, Math.round(rawD));
      const cx = isClickStamp
        ? Math.round(rect.startX)
        : Math.round((rect.startX + rect.currX) * 0.5);
      const cy = isClickStamp
        ? Math.round(rect.startY)
        : Math.round((rect.startY + rect.currY) * 0.5);
      const left = Math.round(cx - w * 0.5);
      const top = Math.round(cy - d * 0.5);
      const isWing = buildBrush === 'MEZZ_WING' || buildBrush === 'ARCH_WING';
      const deckElevation =
        buildBrush === 'SUNKEN_BAY'
          ? -18
          : buildBrush === 'MEZZ_WING'
          ? 64
          : buildBrush === 'ARCH_WING'
          ? 0
          : 28;

      if (!commit) {
        interactionStore.setLiveGhost({
          visible: true,
          kind: isWing ? 'WING' : 'DECK',
          x: cx,
          y: cy,
          elevationY: 0,
          w,
          d,
          valid: true,
          deckElevation,
          deckHasSteps: deckElevation !== 0,
          deckHasRailing: deckElevation > 0,
        });
        return;
      }

      interactionStore.setLiveGhost(null);
      if (isWing) {
        const zone = roomCustomization.handlePaintMultiFloorZoneRect(
          buildBrush === 'MEZZ_WING' ? 'stair' : 'archway',
          { x: left, y: top },
          { x: left + w, y: top + d }
        );
        soundFX.playEditorPop(0.88);
        triggerFx('STAMP', cx, cy, Math.max(0, zone.elevationY), '#34D399', `elev:${zone.id}`);
        showToast(buildBrush === 'MEZZ_WING' ? 'Added Mezzanine Wing' : 'Added Archway Wing');
      } else {
        const zone = roomCustomization.handleAddElevationZoneAt(
          buildBrush === 'SUNKEN_BAY' ? 'SUNKEN' : 'RAISED',
          { x: cx, y: cy, w, d }
        );
        soundFX.playEditorPop(0.92);
        triggerFx('STAMP', cx, cy, Math.max(0, zone.elevation), '#C084FC', `elev:${zone.id}`);
        showToast(buildBrush === 'SUNKEN_BAY' ? 'Carved Sunken Bay' : 'Raised Deck + Steps');
      }
    },
    [buildBrush, roomCustomization, interactionStore, triggerFx, showToast, wallBrushActions]
  );

  const handleStretchTable = useCallback(
    (slotIndex: number, target: TableStretchTarget): number => {
      const slot = slots[slotIndex];
      const leadIdx = roomEditor.handleEditorStretchTable(slotIndex, target);
      if (slot) {
        triggerFx('STRETCH', slot.x, slot.y, slot.surfaceElevationY ?? 0, '#FDE68A', `table:${leadIdx}`);
      }
      if (target.variant === 'COUNTER_BAR') {
        showToast(`Counter Bar · ${target.seats}p`);
      } else {
        showToast(`Stretched to ${target.capacity}-Top`);
      }
      return leadIdx;
    },
    [roomEditor, slots, triggerFx, showToast]
  );

  return {
    handleFloorHover,
    handleFloorLeave,
    handleBrushTapFloor,
    handleBrushTapTarget: wallBrushActions.handleBrushTapTarget,
    handlePaintDeckUpdate,
    handleStretchTable,
    handleTossTarget: wallBrushActions.handleTossTarget,
    ...deckSculptActions,
  };
}
