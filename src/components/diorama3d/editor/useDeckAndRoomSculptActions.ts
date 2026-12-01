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
  floorSlabToElevationZone,
  snapPointToCell64,
  storyFromElevation,
} from '../../../utils/editor/floorSlabModel';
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
      if (
        buildBrush !== 'RAISED_DECK' &&
        buildBrush !== 'SUNKEN_BAY' &&
        buildBrush !== 'MEZZ_LOFT' &&
        !isWallLoftOnFloorBrush
      ) {
        return null;
      }
      interactionStore.setLiveGhost(null);
      const isSunken = buildBrush === 'SUNKEN_BAY';
      const isMezz = buildBrush === 'MEZZ_LOFT';
      const elev = payload.elevationOverride ?? (isSunken ? -24 : isMezz ? 64 : 24);
      const slab = roomCustomization.handleAddPlatformOrPitSlab({
        kind: isSunken ? 'SUNKEN' : 'PLATFORM',
        rect: { x: payload.x, y: payload.y, w: payload.w, d: payload.d },
        elevationY: elev,
        supportStyle: isMezz ? 'SUPPORTS' : 'AUTO',
        railingMode: isSunken ? 'NONE' : 'AUTO',
        hasSteps: !isSunken && elev > 0,
        floorMaterialId: roomCustomization.extraRef.current.activeMaterials?.floor,
      });
      editorSoundFX.playPlace(elev >= 64 ? 'METAL' : 'WOOD', isSunken ? 1.1 : 1.0);
      triggerFx(
        'STAMP',
        payload.x,
        payload.y,
        Math.max(0, slab.elevationY),
        isSunken ? '#38BDF8' : '#C084FC',
        `elev:${slab.id}`
      );
      return slab.id;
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
      const b = getRoomBounds(roomSize, roomEditor.customRoomLayout);
      const story = storyFromElevation(elevationY);
      const storyParam: '1F' | '2F' | '3F' =
        story === '2F' || story === '3F' ? story : '1F';
      const res = roomCustomization.handleSculptStoryCell({
        canonX,
        canonY,
        story: storyParam,
        elevationY,
        mode,
        roomBounds: {
          leftX: b.canonLeftX,
          rightX: b.canonRightX,
          topY: b.canonTopY,
          botY: b.canonBotY,
        },
        coalesceUndo,
      });
      if (!res.changed) return false;

      if (res.removedSlabs.length > 0) {
        const curExtra = roomCustomization.extraRef.current;
        for (const removedSlab of res.removedSlabs) {
          const riders = syncRidersOnDeckDeleted(
            roomEditor.editorStore.getSlots(),
            curExtra,
            floorSlabToElevationZone(removedSlab)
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
        }
        roomEditor.setEditorSelection(null);
      }

      editorSoundFX.playBrushStep(mode);
      const cell = snapPointToCell64(canonX, canonY);
      triggerFx(
        mode === 'ADD' ? 'STAMP' : 'TOSS',
        cell.cx,
        cell.cy,
        Math.max(6, elevationY + 4),
        mode === 'ADD' ? '#34D399' : '#FB7185'
      );
      return true;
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
