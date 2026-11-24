import { useCallback } from 'react';
import { TableSlot } from '../../../types/game';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { buildFloorTopologyContext, getFloorElevationAt } from '../../../engine/floorTopology';
import { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import { useDioramaRoomEditor } from '../../diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from '../../diorama2d/viewer/useRoomCustomizationState';
import {
  EditorPaintDeckRect,
  EditorTactileFxEvent,
  PaintBrushSpec,
  RoomEditorToolMode,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import { countDistinctTableUnits } from '../../../utils/editor/counterBarEditorOps';
import {
  DEFAULT_WALL_HEIGHT,
  DEFAULT_WALL_THICKNESS,
  MIN_WALL_LENGTH,
} from '../../../utils/editor/wallFixtureAttachment';
import { soundFX } from '../../../utils/sound';

export interface UseWallBrushActionsParams {
  roomSize: DioramaRoomSize;
  slots: TableSlot[];
  roomEditor: ReturnType<typeof useDioramaRoomEditor>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
  toolMode: RoomEditorToolMode;
  paintBrush: PaintBrushSpec;
  interactionStore: RoomEditorInteractionStore;
  onDeleteZoneWithRiders: (zoneId: string) => void;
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

function resolveWallSegmentFromDrag(
  rect: EditorPaintDeckRect,
  snapGrid: boolean
): { x: number; y: number; length: number; rotationY: number } {
  const snap = (v: number) => (snapGrid ? Math.round(v / 16) * 16 : Math.round(v));
  const sx = snap(rect.startX);
  const sy = snap(rect.startY);
  let ex = snap(rect.currX);
  let ey = snap(rect.currY);
  const rawDist = Math.hypot(ex - sx, ey - sy);
  if (rawDist < 24) {
    return { x: sx, y: sy, length: 240, rotationY: 0 };
  }
  if (snapGrid) {
    if (Math.abs(ex - sx) < 16) ex = sx;
    else if (Math.abs(ey - sy) < 16) ey = sy;
  }
  const dx = ex - sx;
  const dy = ey - sy;
  const length = Math.max(MIN_WALL_LENGTH, Math.round(Math.hypot(dx, dy)));
  return {
    x: Math.round((sx + ex) * 0.5),
    y: Math.round((sy + ey) * 0.5),
    length,
    rotationY: Math.atan2(-dy, dx),
  };
}

/**
 * Extracted `<300L` Wall Brush + Target Paint/Clone/Erase/Toss controller
 * separated from `useRoomEditorBrushActions.ts` (`>500L`) per `GEMINI.md`.
 */
export function useWallBrushActions({
  roomSize,
  slots,
  roomEditor,
  roomCustomization,
  toolMode,
  paintBrush,
  interactionStore,
  onDeleteZoneWithRiders,
  triggerFx,
  showToast,
}: UseWallBrushActionsParams) {
  const showWallHoverGhost = useCallback(
    (canonX: number, canonY: number) => {
      const step = roomEditor.editorSnapGrid ? 16 : 1;
      const cx = Math.round(canonX / step) * step;
      const cy = Math.round(canonY / step) * step;
      interactionStore.setLiveGhost({
        visible: true,
        kind: 'DECK',
        x: cx,
        y: cy,
        elevationY: 0,
        w: 220,
        d: DEFAULT_WALL_THICKNESS,
        valid: true,
        rotation: 0,
        deckElevation: 360,
        deckHasSteps: false,
        deckHasRailing: false,
        tintHex: '#F59E0B',
      });
    },
    [roomEditor.editorSnapGrid, interactionStore]
  );

  const handlePaintWallUpdate = useCallback(
    (rect: EditorPaintDeckRect | null, commit: boolean) => {
      if (!rect) {
        interactionStore.setLiveGhost(null);
        return;
      }
      const seg = resolveWallSegmentFromDrag(rect, roomEditor.editorSnapGrid);
      if (!commit) {
        interactionStore.setLiveGhost({
          visible: true,
          kind: 'DECK',
          x: seg.x,
          y: seg.y,
          elevationY: 0,
          w: seg.length,
          d: DEFAULT_WALL_THICKNESS,
          valid: true,
          rotation: seg.rotationY,
          deckElevation: 360,
          deckHasSteps: false,
          deckHasRailing: false,
          tintHex: '#F59E0B',
        });
        return;
      }
      interactionStore.setLiveGhost(null);
      const created = roomCustomization.handleAddWallPanel({
        ...seg,
        bottomY: 0,
        height: DEFAULT_WALL_HEIGHT,
        thickness: DEFAULT_WALL_THICKNESS,
        wallMaterialId: roomCustomization.extraRef.current.activeMaterials?.wall,
      });
      roomEditor.setEditorSelection({ kind: 'WALL_PANEL', wallId: created.id });
      soundFX.playEditorPop(0.95);
      triggerFx('STAMP', created.x, created.y, 12, '#FDE68A', `wall_panel:${created.id}`);
      showToast(`Built Wall (${created.length}u)`);
    },
    [roomEditor, roomCustomization, interactionStore, triggerFx, showToast]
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
        } else if (
          paintBrush.category === 'WALL' &&
          paintBrush.swatchId &&
          target.kind === 'WALL_PANEL'
        ) {
          roomCustomization.handlePaintWallPanel(target.wallId, paintBrush.swatchId);
          triggerFx('PAINT', canonX, canonY, 48, paintBrush.hex, `wall_panel:${target.wallId}`);
          showToast(`Painted wall · ${paintBrush.label}`);
        } else if (
          paintBrush.category === 'FLOOR' &&
          paintBrush.swatchId &&
          target.kind === 'ELEVATION'
        ) {
          roomCustomization.handleSetElevationFloorMaterial(target.zoneId, paintBrush.swatchId);
          triggerFx('PAINT', canonX, canonY, Math.max(0, elevY), paintBrush.hex, `elev:${target.zoneId}`);
          showToast(`Painted deck floor · ${paintBrush.label}`);
        } else if (
          paintBrush.category !== 'SEAT' &&
          paintBrush.category !== 'WALL' &&
          paintBrush.swatchId
        ) {
          roomCustomization.handleSetCrossWorldMaterial(paintBrush.category, paintBrush.swatchId);
          soundFX.playEditorPaint();
          triggerFx('PAINT', canonX, canonY, elevY, paintBrush.hex);
          showToast(`Painted ${paintBrush.category.toLowerCase()} · ${paintBrush.label}`);
        } else if (paintBrush.category === 'WALL') {
          showToast('Tap a wall to paint');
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
        } else if (target.kind === 'WALL_PANEL') {
          const cloned = roomCustomization.handleCloneWallPanel(target.wallId);
          if (cloned) {
            soundFX.playEditorPop(0.98);
            triggerFx('STAMP', cloned.x, cloned.y, 12, '#FDE68A', `wall_panel:${cloned.id}`);
            showToast('Cloned wall');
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
          onDeleteZoneWithRiders(target.zoneId);
          soundFX.playEditorToss();
          triggerFx('TOSS', canonX, canonY, elevY, '#FB7185');
          showToast('Removed deck');
        } else if (target.kind === 'WALL_PANEL') {
          roomCustomization.handleDeleteWallPanel(target.wallId);
          roomEditor.setEditorSelection(null);
          soundFX.playEditorToss();
          triggerFx('TOSS', canonX, canonY, 48, '#FB7185');
          showToast('Removed wall');
        } else if (target.kind === 'WALL_ITEM') {
          roomEditor.handleEditorHideWallItem(target.itemId, target.wall);
          soundFX.playEditorToss();
          showToast('Hid wall fixture');
        } else if (target.kind === 'TABLE') {
          if (countDistinctTableUnits(slots) > 1 && roomEditor.handleEditorDeleteTable(target.slotIndex)) {
            triggerFx('TOSS', canonX, canonY, elevY, '#FB7185');
            showToast('Removed table');
          } else {
            showToast('Keep at least 1 table');
          }
        }
      }
    },
    [toolMode, roomSize, roomCustomization, roomEditor, paintBrush, slots, onDeleteZoneWithRiders, triggerFx, showToast]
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
        onDeleteZoneWithRiders(target.zoneId);
        soundFX.playEditorToss();
        triggerFx('TOSS', rawX, rawY, 12, '#FB7185');
        showToast('Tossed deck');
      } else if (target.kind === 'WALL_PANEL') {
        roomCustomization.handleDeleteWallPanel(target.wallId);
        roomEditor.setEditorSelection(null);
        soundFX.playEditorToss();
        triggerFx('TOSS', rawX, rawY, 12, '#FB7185');
        showToast('Tossed wall');
      } else if (target.kind === 'TABLE') {
        if (countDistinctTableUnits(slots) > 1 && roomEditor.handleEditorDeleteTable(target.slotIndex)) {
          triggerFx('TOSS', rawX, rawY, 12, '#FB7185');
          showToast('Tossed table');
        } else {
          showToast('Keep at least 1 table');
        }
      }
    },
    [roomCustomization, roomEditor, slots, onDeleteZoneWithRiders, triggerFx, showToast]
  );

  return {
    showWallHoverGhost,
    handlePaintWallUpdate,
    handleBrushTapTarget,
    handleTossTarget,
  };
}
