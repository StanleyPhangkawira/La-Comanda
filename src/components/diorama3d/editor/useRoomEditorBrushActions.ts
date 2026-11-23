import React, { useCallback } from 'react';
import { TableCapacity, TableSlot } from '../../../types/game';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { CrossWorldPropEntry } from '../../../utils/editor/crossWorldPropRegistry';
import {
  buildFloorTopologyContext,
  getFloorElevationAt,
} from '../../../engine/floorTopology';
import { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import { useDioramaRoomEditor } from '../../diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from '../../diorama2d/viewer/useRoomCustomizationState';
import {
  BuildBrushKind,
  EditorHoverWhisper,
  EditorPaintDeckRect,
  EditorTactileFxEvent,
  getPropEntryDisplayName,
  PaintBrushSpec,
  RoomEditorToolMode,
  TableBrushSpec,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type { EditorGhostPreviewOptions } from './ghostPreview3D';
import { snapCanonPointToEditorSurface } from './surfaceRaycastSnap';
import {
  countDistinctTableUnits,
  TableStretchTarget,
} from '../../../utils/editor/counterBarEditorOps';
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
  liveGhost: EditorGhostPreviewOptions | null;
  setLiveGhost: React.Dispatch<React.SetStateAction<EditorGhostPreviewOptions | null>>;
  setHoverWhisper: React.Dispatch<React.SetStateAction<EditorHoverWhisper | null>>;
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
  liveGhost,
  setLiveGhost,
  setHoverWhisper,
  triggerFx,
  showToast,
}: UseRoomEditorBrushActionsParams) {
  const handleFloorHover = useCallback(
    (canonX: number, canonY: number) => {
      if (toolMode !== 'TABLES' && toolMode !== 'PROPS') {
        if (liveGhost && liveGhost.kind !== 'DECK' && liveGhost.kind !== 'WING') {
          setLiveGhost(null);
        }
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
        const w = tableBrush.capacity >= 6 ? 124 : tableBrush.capacity === 4 ? 104 : 84;
        const d = 72;
        const snapped = snapCanonPointToEditorSurface({
          rawCanonX: canonX,
          rawCanonY: canonY,
          topology: topo,
          snapGrid: roomEditor.editorSnapGrid,
          footprintHalfW: w * 0.5,
          footprintHalfD: d * 0.5,
        });
        setLiveGhost({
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
        const snapped = snapCanonPointToEditorSurface({
          rawCanonX: canonX,
          rawCanonY: canonY,
          topology: topo,
          snapGrid: roomEditor.editorSnapGrid,
          footprintHalfW: w * 0.5,
          footprintHalfD: d * 0.5,
        });
        setLiveGhost({
          visible: true,
          kind: 'PROP',
          x: snapped.canonX,
          y: snapped.canonY,
          elevationY: snapped.elevationY,
          w,
          d,
          valid: snapped.valid,
          rotation: ghostRotation,
          propKind: propEntry.baseKind,
        });
      }
    },
    [
      toolMode,
      liveGhost,
      roomSize,
      roomCustomization.extra,
      roomEditor.customRoomLayout,
      roomEditor.editorSnapGrid,
      tableBrush,
      propEntry,
      ghostRotation,
      setLiveGhost,
    ]
  );

  const handleFloorLeave = useCallback(() => {
    setLiveGhost(null);
    setHoverWhisper(null);
  }, [setLiveGhost, setHoverWhisper]);

  const handleBrushTapFloor = useCallback(
    (canonX: number, canonY: number) => {
      const topo = buildFloorTopologyContext(
        roomSize,
        roomCustomization.extra,
        null,
        null,
        roomEditor.customRoomLayout
      );
      const elevY = getFloorElevationAt(canonX, canonY, topo);

      if (toolMode === 'TABLES') {
        const newIdx = roomEditor.handleEditorStampTableAt(
          canonX,
          canonY,
          tableBrush.capacity,
          roomEditor.editorSnapGrid ? 32 : 1,
          tableBrush.seatColor ?? null
        );
        if (newIdx !== null) {
          if (tableBrush.seatingStyle !== 'STANDARD') {
            roomCustomization.handleSetTableSeatingStyle(newIdx, tableBrush.seatingStyle);
          }
          triggerFx('STAMP', canonX, canonY, elevY, '#FDE68A', `table:${newIdx}`);
          showToast(`Placed ${tableBrush.label}`);
        } else {
          showToast('Room full (max 16 tables)');
        }
        return;
      }

      if (toolMode === 'PROPS') {
        const prop = roomCustomization.handleAddCrossWorldPropAt(
          propEntry,
          canonX,
          canonY,
          ghostRotation,
          elevY
        );
        soundFX.playEditorPop(1.06);
        triggerFx('STAMP', prop.x, prop.y, elevY, propEntry.accentHex, `prop:${prop.id}`);
        showToast(`Placed ${getPropEntryDisplayName(propEntry)}`);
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

  const handleBrushTapTarget = useCallback(
    (target: RoomEditorTarget, canonX: number, canonY: number) => {
      const topo = buildFloorTopologyContext(
        roomSize,
        roomCustomization.extra,
        null,
        null,
        roomEditor.customRoomLayout
      );
      const elevY = getFloorElevationAt(canonX, canonY, topo);

      if (toolMode === 'PAINT') {
        if (paintBrush.category === 'SEAT' && target.kind === 'TABLE') {
          roomEditor.handleEditorSetSeatColor(target.slotIndex, paintBrush.seatColor ?? null);
          triggerFx('PAINT', canonX, canonY, elevY, paintBrush.hex, `table:${target.slotIndex}`);
          showToast(`Painted seats · ${paintBrush.label}`);
        } else if (paintBrush.category !== 'SEAT' && paintBrush.swatchId) {
          roomCustomization.handleSetCrossWorldMaterial(paintBrush.category, paintBrush.swatchId);
          soundFX.playEditorPaint();
          triggerFx('PAINT', canonX, canonY, elevY, paintBrush.hex);
          showToast(`Painted ${paintBrush.category.toLowerCase()} · ${paintBrush.label}`);
        }
        return;
      }

      if (toolMode === 'CLONE') {
        if (target.kind === 'TABLE') {
          roomEditor.handleEditorDuplicateTable(target.slotIndex);
          triggerFx('STAMP', canonX + 36, canonY + 24, elevY, '#34D399');
          showToast('Cloned table');
        } else if (target.kind === 'PROP') {
          const cloned = roomCustomization.handleCloneProp(target.propId);
          if (cloned) {
            soundFX.playEditorPop(1.08);
            triggerFx('STAMP', cloned.x, cloned.y, elevY, '#38BDF8', `prop:${cloned.id}`);
            showToast('Cloned prop');
          }
        } else if (target.kind === 'ELEVATION') {
          const cloned = roomCustomization.handleCloneElevationZone(target.zoneId);
          if (cloned) {
            soundFX.playEditorPop(0.92);
            triggerFx('STAMP', cloned.x, cloned.y, Math.max(0, cloned.elevation), '#C084FC', `elev:${cloned.id}`);
            showToast('Cloned deck');
          }
        }
        return;
      }

      if (toolMode === 'ERASE') {
        if (target.kind === 'PROP') {
          roomCustomization.handleDeleteCustomProp(target.propId);
          soundFX.playEditorToss();
          triggerFx('TOSS', canonX, canonY, elevY, '#FB7185');
          showToast('Removed prop');
        } else if (target.kind === 'ELEVATION') {
          roomCustomization.handleDeleteElevationZone(target.zoneId);
          soundFX.playEditorToss();
          triggerFx('TOSS', canonX, canonY, elevY, '#FB7185');
          showToast('Removed deck');
        } else if (target.kind === 'WALL_ITEM') {
          roomEditor.handleEditorHideWallItem(target.itemId, target.wall);
          soundFX.playEditorToss();
          showToast('Hid wall fixture');
        } else if (target.kind === 'TABLE' && slots.length > 1) {
          roomEditor.handleEditorDeleteTable(target.slotIndex);
          triggerFx('TOSS', canonX, canonY, elevY, '#FB7185');
          showToast('Removed table');
        }
      }
    },
    [toolMode, roomSize, roomCustomization, roomEditor, paintBrush, slots.length, triggerFx, showToast]
  );

  const handlePaintDeckUpdate = useCallback(
    (rect: EditorPaintDeckRect | null, commit: boolean) => {
      if (!rect) {
        setLiveGhost(null);
        return;
      }
      const left = Math.min(rect.startX, rect.currX);
      const right = Math.max(rect.startX, rect.currX);
      const top = Math.min(rect.startY, rect.currY);
      const bottom = Math.max(rect.startY, rect.currY);
      const w = Math.max(120, Math.round(right - left));
      const d = Math.max(96, Math.round(bottom - top));
      const cx = Math.round((left + right) * 0.5);
      const cy = Math.round((top + bottom) * 0.5);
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
        setLiveGhost({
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

      setLiveGhost(null);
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
    [buildBrush, roomCustomization, setLiveGhost, triggerFx, showToast]
  );

  const handleStretchTable = useCallback(
    (slotIndex: number, target: TableStretchTarget) => {
      const slot = slots[slotIndex];
      roomEditor.handleEditorStretchTable(slotIndex, target);
      if (slot) {
        triggerFx('STRETCH', slot.x, slot.y, 0, '#FDE68A', `table:${slotIndex}`);
      }
      if (target.variant === 'COUNTER_BAR') {
        showToast(`Counter Bar · ${target.seats}p`);
      } else {
        showToast(`Stretched to ${target.capacity}-Top`);
      }
    },
    [roomEditor, slots, triggerFx, showToast]
  );

  const handleTossTarget = useCallback(
    (target: RoomEditorTarget, rawX: number, rawY: number) => {
      if (target.kind === 'PROP') {
        roomCustomization.handleDeleteCustomProp(target.propId);
        roomEditor.setEditorSelection(null);
        soundFX.playEditorToss();
        triggerFx('TOSS', rawX, rawY, 12, '#FB7185');
        showToast('Tossed prop');
      } else if (target.kind === 'ELEVATION') {
        roomCustomization.handleDeleteElevationZone(target.zoneId);
        roomEditor.setEditorSelection(null);
        soundFX.playEditorToss();
        triggerFx('TOSS', rawX, rawY, 12, '#FB7185');
        showToast('Tossed deck');
      } else if (target.kind === 'TABLE' && countDistinctTableUnits(slots) > 1) {
        roomEditor.handleEditorDeleteTable(target.slotIndex);
        triggerFx('TOSS', rawX, rawY, 12, '#FB7185');
        showToast('Tossed table');
      }
    },
    [roomCustomization, roomEditor, slots, triggerFx, showToast]
  );

  return {
    handleFloorHover,
    handleFloorLeave,
    handleBrushTapFloor,
    handleBrushTapTarget,
    handlePaintDeckUpdate,
    handleStretchTable,
    handleTossTarget,
  };
}
