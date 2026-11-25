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
import {
  syncRidersOnDeckDeleted,
  syncRidersOnDeckResized,
} from '../../../utils/editor/deckRiderSync';
import { soundFX } from '../../../utils/sound';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';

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
      const isWallLoftOnFloorBrush =
        buildBrush === 'ADD_ROOM' && Boolean(payload.anchorWall);
      const isFreeFloor = buildBrush === 'FREE_FLOOR';
      if (
        !isFreeFloor &&
        buildBrush !== 'RAISED_DECK' &&
        buildBrush !== 'SUNKEN_BAY' &&
        !isWallLoftOnFloorBrush
      ) {
        return null;
      }
      interactionStore.setLiveGhost(null);
      const isSunken = buildBrush === 'SUNKEN_BAY';
      const elev = payload.elevationOverride ?? (isFreeFloor ? 0 : isSunken ? -24 : 28);
      const zone = roomCustomization.handleAddElevationZoneAt(
        isSunken ? 'SUNKEN' : 'RAISED',
        { x: payload.x, y: payload.y, w: payload.w, d: payload.d },
        {
          elevation: elev,
          supportStyle: isFreeFloor ? 'SOLID' : 'AUTO',
          floorMaterialId: roomCustomization.extra.activeMaterials?.floor,
          ...(isFreeFloor ? { isFreeFloor: true, hasSteps: false, hasRailing: false } : {}),
        }
      );
      editorSoundFX.playPlace(elev > 112 ? 'METAL' : 'WOOD', isSunken ? 1.1 : 1.0);
      triggerFx(
        'STAMP',
        zone.x,
        zone.y,
        Math.max(0, zone.elevation),
        isFreeFloor ? '#34D399' : isSunken ? '#38BDF8' : '#C084FC',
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
      const curExtra = roomCustomization.extraRef.current;
      const curZone = curExtra.elevationZones.find((z) => z.id === zoneId);
      if (!curZone) return;
      const prevElev = opts?.prevElevation ?? curZone.elevation;
      const prevZone: RoomElevationZone = { ...curZone, elevation: prevElev };
      const nextZone: RoomElevationZone = { ...curZone, ...patch };
      const riders = syncRidersOnDeckResized(
        roomEditor.editorStore.getSlots(),
        curExtra,
        prevZone,
        nextZone
      );
      roomCustomization.handleUpdateElevationZone(zoneId, patch, Boolean(opts?.coalesceUndo));
      if (riders.nextProps) {
        roomEditor.editorStore.setExtra(
          (prev) => ({ ...prev, customProps: riders.nextProps! }),
          { skipUndo: true }
        );
      }
      if (riders.nextSlots) {
        roomEditor.commitEditedSlots(riders.nextSlots, false);
      }
    },
    [roomCustomization, roomEditor]
  );

  const handleDeleteZoneWithRiders = useCallback(
    (zoneId: string) => {
      const curExtra = roomCustomization.extraRef.current;
      const ez = curExtra.elevationZones.find((z) => z.id === zoneId);
      const fz = curExtra.floorZones?.find((z) => z.id === zoneId);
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
        ? syncRidersOnDeckDeleted(roomEditor.editorStore.getSlots(), curExtra, deckRect)
        : { nextSlots: null, nextProps: null };
      roomCustomization.handleDeleteElevationZone(zoneId);
      if (riders.nextProps) {
        roomEditor.editorStore.setExtra(
          (prev) => ({ ...prev, customProps: riders.nextProps! }),
          { skipUndo: true }
        );
      }
      if (riders.nextSlots) {
        roomEditor.commitEditedSlots(riders.nextSlots, false);
      }
      roomEditor.setEditorSelection(null);
    },
    [roomCustomization, roomEditor]
  );

  const handleClearPropsAndZonesWithRiders = useCallback(() => {
    roomCustomization.handleClearCustomPropsAndZones();
    const curSlots = roomEditor.editorStore.getSlots();
    const hasElevated = curSlots.some((s) => (s.surfaceElevationY ?? 0) !== 0);
    if (hasElevated) {
      roomEditor.commitEditedSlots(
        curSlots.map((s) =>
          (s.surfaceElevationY ?? 0) !== 0 ? { ...s, surfaceElevationY: undefined } : s
        ),
        false
      );
    }
    roomEditor.setEditorSelection(null);
  }, [roomCustomization, roomEditor]);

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
      coalesceUndo = false,
      elevationY = 0
    ): boolean => {
      if (Math.abs(elevationY) > 4) {
        const res = roomCustomization.handleSculptUpperFloorCell(
          canonX,
          canonY,
          elevationY,
          mode,
          coalesceUndo
        );
        if (res.changed) {
          if (res.removedZone) {
            const curExtra = roomCustomization.extraRef.current;
            const riders = syncRidersOnDeckDeleted(
              roomEditor.editorStore.getSlots(),
              curExtra,
              res.removedZone
            );
            if (riders.nextProps) {
              roomEditor.editorStore.setExtra(
                (prev) => ({ ...prev, customProps: riders.nextProps! }),
                { skipUndo: true }
              );
            }
            if (riders.nextSlots) {
              roomEditor.commitEditedSlots(riders.nextSlots, false);
            }
            roomEditor.setEditorSelection(null);
          }
          editorSoundFX.playBrushStep(mode);
          const [col, row] = canonPointToCell(canonX, canonY);
          const cx = (col + 0.5) * FREEFORM_CELL_SIZE;
          const cy = (row + 0.5) * FREEFORM_CELL_SIZE;
          triggerFx(
            mode === 'ADD' ? 'STAMP' : 'TOSS',
            cx,
            cy,
            Math.max(6, elevationY + 4),
            mode === 'ADD' ? '#34D399' : '#FB7185'
          );
        }
        return res.changed;
      }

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
        editorSoundFX.playBrushStep(mode);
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
    [roomSize, roomEditor, roomCustomization, triggerFx]
  );

  return {
    handleLiveDeckStart,
    handleLiveDeckResize,
    handleUpdateDeckGeom,
    handleDeleteZoneWithRiders,
    handleClearPropsAndZonesWithRiders,
    handleNudgeZoneElevWithRiders,
    handleSculptRoomBrush,
  };
}
