import { useCallback } from 'react';
import {
  DECK_ELEVATION_MAX,
  DECK_ELEVATION_MIN,
  RoomElevationZone,
} from '../../../utils/roomCustomizationTypes';
import {
  DioramaRoomSize,
  getRoomBounds,
} from '../../diorama2d/dioramaPerspective';
import {
  canonPointToCell,
  FREEFORM_CELL_SIZE,
} from '../../../utils/editor/freeformRoomGrid';
import { useDioramaRoomEditor } from '../../diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from '../../diorama2d/viewer/useRoomCustomizationState';
import {
  BuildBrushKind,
  EditorTactileFxEvent,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import type {
  LiveDeckResizePayload,
  LiveDeckStartPayload,
} from './editorDragSessionTypes';
import { soundFX } from '../../../utils/sound';

export interface UseDeckAndRoomSculptActionsParams {
  roomSize: DioramaRoomSize;
  buildBrush: BuildBrushKind;
  roomEditor: ReturnType<typeof useDioramaRoomEditor>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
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

/**
 * Focused deck sculpting, post-placement edge/height manipulation (with riding props & tables),
 * elevation nudging, and freeform Add/Carve Room tile sculpting.
 */
export function useDeckAndRoomSculptActions({
  roomSize,
  buildBrush,
  roomEditor,
  roomCustomization,
  interactionStore,
  triggerFx,
  showToast,
}: UseDeckAndRoomSculptActionsParams) {
  const handleLiveDeckStart = useCallback(
    (payload: LiveDeckStartPayload): string | null => {
      if (buildBrush !== 'RAISED_DECK' && buildBrush !== 'SUNKEN_BAY') return null;
      interactionStore.setLiveGhost(null);
      const isSunken = buildBrush === 'SUNKEN_BAY';
      const elev = payload.elevationOverride ?? (isSunken ? -24 : 28);
      const zone = roomCustomization.handleAddElevationZoneAt(
        isSunken ? 'SUNKEN' : 'RAISED',
        { x: payload.x, y: payload.y, w: payload.w, d: payload.d },
        {
          elevation: elev,
          supportStyle: 'AUTO',
          floorMaterialId: roomCustomization.extra.activeMaterials?.floor,
        }
      );
      soundFX.playEditorPop(elev > 112 ? 1.12 : isSunken ? 0.88 : 0.96);
      triggerFx(
        'STAMP',
        zone.x,
        zone.y,
        Math.max(0, zone.elevation),
        isSunken ? '#38BDF8' : '#C084FC',
        `elev:${zone.id}`
      );
      return zone.id;
    },
    [buildBrush, interactionStore, roomCustomization, triggerFx]
  );

  const handleLiveDeckResize = useCallback(
    (payload: LiveDeckResizePayload) => {
      const step = roomEditor.editorSnapGrid ? 16 : 1;
      const snap = (v: number) => (step > 1 ? Math.round(v / step) * step : Math.round(v));
      roomCustomization.handleUpdateElevationZone(
        payload.zoneId,
        {
          x: snap(payload.x),
          y: snap(payload.y),
          w: Math.max(96, snap(payload.w)),
          d: Math.max(84, snap(payload.d)),
        },
        true
      );
      if (payload.commit) {
        roomEditor.setEditorSelection({ kind: 'ELEVATION', zoneId: payload.zoneId });
        const z = roomCustomization.extraRef.current.elevationZones.find(
          (item) => item.id === payload.zoneId
        );
        if (z) {
          showToast(
            z.elevation < 0
              ? `Sunken Bay (${z.elevation})`
              : z.elevation > 112
              ? `Loft Floor · Y=${z.elevation}`
              : `Raised Deck · Y=${z.elevation}`
          );
        }
      }
    },
    [roomEditor.editorSnapGrid, roomCustomization, showToast]
  );

  const handleUpdateDeckGeom = useCallback(
    (
      zoneId: string,
      patch: Partial<Pick<RoomElevationZone, 'x' | 'y' | 'w' | 'd' | 'elevation'>>,
      opts?: { coalesceUndo?: boolean; prevElevation?: number }
    ) => {
      const curZone = roomCustomization.extraRef.current.elevationZones.find(
        (z) => z.id === zoneId
      );
      if (!curZone) return;
      const prevElev = opts?.prevElevation ?? curZone.elevation;
      const nextElev = patch.elevation;
      roomCustomization.handleUpdateElevationZoneWithProps(zoneId, patch, {
        coalesceUndo: opts?.coalesceUndo,
        prevElevation: prevElev,
      });
      if (typeof nextElev === 'number' && nextElev !== prevElev) {
        roomEditor.handleEditorLiftTablesInDeck(
          { x: curZone.x, y: curZone.y, w: curZone.w, d: curZone.d },
          prevElev,
          nextElev
        );
      }
    },
    [roomCustomization, roomEditor]
  );

  const handleNudgeZoneElevWithRiders = useCallback(
    (zoneId: string, delta: number) => {
      const curZone = roomCustomization.extraRef.current.elevationZones.find(
        (z) => z.id === zoneId
      );
      if (!curZone) {
        roomCustomization.handleNudgeFloorElevation(zoneId, delta);
        return;
      }
      const nextElev = Math.max(
        DECK_ELEVATION_MIN,
        Math.min(DECK_ELEVATION_MAX, curZone.elevation + delta)
      );
      if (nextElev === curZone.elevation) return;
      soundFX.playEditorPop(delta > 0 ? 1.08 : 0.92);
      handleUpdateDeckGeom(
        zoneId,
        { elevation: nextElev },
        { coalesceUndo: false, prevElevation: curZone.elevation }
      );
      showToast(
        nextElev < 0
          ? `Sunken Bay · Y=${nextElev}`
          : nextElev > 112
          ? `Loft · Y=${nextElev}`
          : `Deck · Y=${nextElev}`
      );
    },
    [roomCustomization, handleUpdateDeckGeom, showToast]
  );

  const handleSculptRoomBrush = useCallback(
    (
      canonX: number,
      canonY: number,
      mode: 'ADD' | 'CARVE',
      coalesceUndo = false
    ): boolean => {
      const b = getRoomBounds(roomSize, roomEditor.customRoomLayout);
      const changed = roomCustomization.handleSculptRoomCell(
        canonX,
        canonY,
        mode,
        {
          leftX: b.canonLeftX,
          rightX: b.canonRightX,
          topY: b.canonTopY,
          botY: b.canonBotY,
        },
        coalesceUndo
      );
      if (changed) {
        const [col, row] = canonPointToCell(canonX, canonY);
        const cx = (col + 0.5) * FREEFORM_CELL_SIZE;
        const cy = (row + 0.5) * FREEFORM_CELL_SIZE;
        triggerFx(
          mode === 'ADD' ? 'STAMP' : 'TOSS',
          cx,
          cy,
          6,
          mode === 'ADD' ? '#34D399' : '#FB7185'
        );
      }
      return changed;
    },
    [roomSize, roomEditor.customRoomLayout, roomCustomization, triggerFx]
  );

  return {
    handleLiveDeckStart,
    handleLiveDeckResize,
    handleUpdateDeckGeom,
    handleNudgeZoneElevWithRiders,
    handleSculptRoomBrush,
  };
}
