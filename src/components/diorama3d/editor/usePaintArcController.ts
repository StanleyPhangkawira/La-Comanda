import { useCallback, useState } from 'react';
import type { RoomEditorTarget } from '../../../utils/customRoomLayout';
import type {
  PaintArcSwatch,
  PaintArcTarget,
} from '../../../utils/editor/paintContextSwatches';
import type { EditorTactileFxEvent } from '../../diorama2d/viewer/editor/editorToolTypes';
import type { useDioramaRoomEditor } from '../../diorama2d/viewer/useDioramaRoomEditor';
import type { useRoomCustomizationState } from '../../diorama2d/viewer/useRoomCustomizationState';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';

export interface PaintArcAnchor {
  target: PaintArcTarget;
  screenX: number;
  screenY: number;
}

/**
 * Manages the Tiny Glade-inspired curved floating Paint swatch arc:
 * opens strictly on object/floor click in Paint mode and applies contextual swatches live.
 */
export function usePaintArcController(params: {
  roomEditor: ReturnType<typeof useDioramaRoomEditor>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
  triggerFx: (
    kind: EditorTactileFxEvent['kind'],
    canonX: number,
    canonY: number,
    elevY: number,
    colorHex: string,
    targetKey?: string
  ) => void;
  showToast: (msg: string) => void;
}) {
  const { roomEditor, roomCustomization, triggerFx, showToast } = params;
  const [paintArcAnchor, setPaintArcAnchor] = useState<PaintArcAnchor | null>(null);

  const openPaintArcForTarget = useCallback(
    (target: RoomEditorTarget, clientX: number, clientY: number, canonX = 720, canonY = 436) => {
      setPaintArcAnchor({
        target: { kind: 'OBJECT', target, canonX, canonY },
        screenX: clientX,
        screenY: clientY,
      });
    },
    []
  );

  const openPaintArcForFloor = useCallback(
    (canonX: number, canonY: number, clientX?: number, clientY?: number) => {
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
      setPaintArcAnchor({
        target: { kind: 'FLOOR_MAIN', canonX, canonY },
        screenX: clientX ?? vw * 0.5,
        screenY: clientY ?? vh * 0.5,
      });
    },
    []
  );

  const applyPaintArcSwatch = useCallback(
    (sw: PaintArcSwatch) => {
      const p = sw.payload;
      const cx = paintArcAnchor?.target.canonX ?? 720;
      const cy = paintArcAnchor?.target.canonY ?? 436;
      editorSoundFX.playBrushStep('PAINT');

      if (p.kind === 'WALL_MAT') {
        roomCustomization.handlePaintWallPanel(p.wallId, p.swatchId);
        triggerFx('PAINT', cx, cy, 48, sw.primaryHex, `wall_panel:${p.wallId}`);
      } else if (p.kind === 'TRIM_MAT') {
        roomCustomization.handleSetCrossWorldMaterial('TRIM', p.swatchId);
        triggerFx('PAINT', cx, cy, 48, sw.primaryHex);
      } else if (p.kind === 'OPENING_FRAME') {
        const panel = roomCustomization.extraRef.current.wallPanels?.find((w) => w.id === p.wallId);
        if (panel?.openings && panel.openings.length > 0) {
          roomCustomization.handleUpdateWallPanel(p.wallId, {
            openings: panel.openings.map((o) => ({ ...o, frameColor: p.frameColor })),
          });
        }
        triggerFx('PAINT', cx, cy, 80, sw.primaryHex, `wall_panel:${p.wallId}`);
      } else if (p.kind === 'WALL_OPENING_STYLE') {
        const panel = roomCustomization.extraRef.current.wallPanels?.find((w) => w.id === p.wallId);
        if (panel?.openings) {
          roomCustomization.handleUpdateWallPanel(p.wallId, {
            openings: panel.openings.map((o) =>
              o.id === p.openingId ? { ...o, windowStyle: p.windowStyle } : o
            ),
          });
        }
        triggerFx('PAINT', cx, cy, 96, sw.primaryHex);
      } else if (p.kind === 'WALL_OPENING_COLOR') {
        const panel = roomCustomization.extraRef.current.wallPanels?.find((w) => w.id === p.wallId);
        if (panel?.openings) {
          roomCustomization.handleUpdateWallPanel(p.wallId, {
            openings: panel.openings.map((o) =>
              o.id === p.openingId
                ? { ...o, frameColor: p.colorHex, shutterColor: p.colorHex }
                : o
            ),
          });
        }
        triggerFx('PAINT', cx, cy, 96, sw.primaryHex);
      } else if (p.kind === 'WALL_ITEM_WIN_STYLE') {
        roomEditor.handleEditorPaintWallItem(p.itemId, p.wall, { windowStyle: p.windowStyle });
        triggerFx('PAINT', cx, cy, 180, sw.primaryHex);
      } else if (p.kind === 'WALL_ITEM_WIN_COLOR') {
        roomEditor.handleEditorPaintWallItem(p.itemId, p.wall, {
          frameColor: p.colorHex,
          shutterColor: p.colorHex,
        });
        triggerFx('PAINT', cx, cy, 180, sw.primaryHex);
      } else if (p.kind === 'ELEV_FLOOR_MAT') {
        if (roomCustomization.handleUpdateFloorSlab) {
          roomCustomization.handleUpdateFloorSlab(p.zoneId, { floorMaterialId: p.swatchId });
        } else {
          roomCustomization.handleSetElevationFloorMaterial(p.zoneId, p.swatchId);
        }
        triggerFx('PAINT', cx, cy, 24, sw.primaryHex, `elev:${p.zoneId}`);
      } else if (p.kind === 'ELEV_TRIM_STYLE') {
        if (roomCustomization.handleUpdateFloorSlab) {
          roomCustomization.handleUpdateFloorSlab(p.zoneId, { materialStyle: p.style });
        } else {
          roomCustomization.handleUpdateElevationZone(p.zoneId, { materialStyle: p.style });
        }
        triggerFx('PAINT', cx, cy, 24, sw.primaryHex, `elev:${p.zoneId}`);
      } else if (p.kind === 'ELEV_FASCIA_HEX') {
        roomCustomization.handleUpdateFloorSlab?.(p.zoneId, {
          fasciaHex: p.fasciaHex,
          trimHex: p.fasciaHex,
        });
        triggerFx('PAINT', cx, cy, 24, sw.primaryHex, `elev:${p.zoneId}`);
      } else if (p.kind === 'ELEV_SUPPORT_STYLE') {
        roomCustomization.handleUpdateFloorSlab?.(p.zoneId, { supportStyle: p.supportStyle });
        triggerFx('PAINT', cx, cy, 24, sw.primaryHex, `elev:${p.zoneId}`);
      } else if (p.kind === 'ELEV_RAILING_STYLE') {
        roomCustomization.handleUpdateFloorSlab?.(p.zoneId, {
          railingMode: p.railingMode,
          railingStyleId: p.railingStyleId,
        });
        triggerFx('PAINT', cx, cy, 24, sw.primaryHex, `elev:${p.zoneId}`);
      } else if (p.kind === 'ROOM_MAT') {
        roomCustomization.handleSetCrossWorldMaterial(p.category, p.swatchId);
        triggerFx('PAINT', cx, cy, 12, sw.primaryHex);
      } else if (p.kind === 'SEAT_COLOR') {
        roomEditor.handleEditorSetSeatColor(p.slotIndex, p.seatColor);
        triggerFx('PAINT', cx, cy, 24, sw.primaryHex, `table:${p.slotIndex}`);
      } else if (p.kind === 'TABLE_CANDLE') {
        roomEditor.handleEditorToggleDecorated(p.slotIndex);
        triggerFx('PAINT', cx, cy, 36, sw.primaryHex, `table:${p.slotIndex}`);
      } else if (p.kind === 'FENCE_STYLE') {
        roomCustomization.handleUpdateFenceRun(p.fenceId, { styleId: p.styleId });
        triggerFx('PAINT', cx, cy, 24, sw.primaryHex, `fence:${p.fenceId}`);
      } else if (p.kind === 'FENCE_TINT') {
        roomCustomization.handleUpdateFenceRun(p.fenceId, { tintHex: p.tintHex });
        triggerFx('PAINT', cx, cy, 24, sw.primaryHex, `fence:${p.fenceId}`);
      } else if (p.kind === 'STAIR_STYLE') {
        roomCustomization.handleUpdateStaircase(p.stairId, { styleId: p.styleId });
        triggerFx('PAINT', cx, cy, 36, sw.primaryHex, `stair:${p.stairId}`);
      } else if (p.kind === 'STAIR_TINT') {
        roomCustomization.handleUpdateStaircase(p.stairId, { tintHex: p.tintHex });
        triggerFx('PAINT', cx, cy, 36, sw.primaryHex, `stair:${p.stairId}`);
      } else if (p.kind === 'PROP_VARIANT') {
        roomCustomization.handleUpdateCustomProp(p.propId, {
          variantId: p.variantId,
          tintHex: p.accentHex,
        });
        triggerFx('PAINT', cx, cy, 24, sw.primaryHex, `prop:${p.propId}`);
      } else if (p.kind === 'PROP_TINT') {
        roomCustomization.handleUpdateCustomProp(p.propId, { tintHex: p.tintHex });
        triggerFx('PAINT', cx, cy, 24, sw.primaryHex, `prop:${p.propId}`);
      }
      showToast(sw.label);
    },
    [paintArcAnchor, roomCustomization, roomEditor, triggerFx, showToast]
  );

  return {
    paintArcAnchor,
    setPaintArcAnchor,
    openPaintArcForTarget,
    openPaintArcForFloor,
    applyPaintArcSwatch,
  };
}
