import { useCallback } from 'react';
import { TableSlot } from '../../../types/game';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import type { StaircaseStyleId } from '../../../utils/roomCustomizationTypes';
import { getStaircaseStyleSpec } from '../../../utils/editor/stairPlacementSolver';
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
  EditorPaintDeckRect,
  EditorTactileFxEvent,
  getPropEntryDisplayName,
  PaintBrushSpec,
  RoomEditorToolMode,
  TableBrushSpec,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import { resolveCozyPropPlacement } from '../../../utils/editor/cozyContextRules';
import { computeDeckEdgeFusion } from '../../../utils/editor/deckFusionSolver';
import { isPointInsideAnyZone } from '../../../utils/editor/deckRiderSync';
import { TableStretchTarget } from '../../../utils/editor/counterBarEditorOps';
import { computeEditorHoverGhost } from './editorHoverGhostResolver';
import { useDeckAndRoomSculptActions } from './useDeckAndRoomSculptActions';
import { useWallBrushActions } from './useWallBrushActions';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';

export interface UseRoomEditorBrushActionsParams {
  roomSize: DioramaRoomSize;
  slots: TableSlot[];
  roomEditor: ReturnType<typeof useDioramaRoomEditor>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
  toolMode: RoomEditorToolMode;
  buildBrush: BuildBrushKind;
  stairStyle?: StaircaseStyleId;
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
    targetKey?: string,
    rippleKeys?: string[]
  ) => void;
  showToast: (msg: string) => void;
  onOpenFloorPaintArc?: (canonX: number, canonY: number, clientX?: number, clientY?: number) => void;
}

export function useRoomEditorBrushActions({
  roomSize,
  slots,
  roomEditor,
  roomCustomization,
  toolMode,
  buildBrush,
  stairStyle = 'stair_w1',
  tableBrush,
  propEntry,
  paintBrush,
  ghostRotation,
  interactionStore,
  triggerFx,
  showToast,
  onOpenFloorPaintArc,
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
      const ghost = computeEditorHoverGhost({
        toolMode,
        buildBrush,
        stairStyle,
        tableBrush,
        propEntry,
        ghostRotation,
        roomSize,
        slots,
        layout: roomEditor.customRoomLayout,
        extra: roomCustomization.extraRef.current,
        snapGrid: roomEditor.editorSnapGrid,
        canonX,
        canonY,
        surfaceElevY,
      });
      interactionStore.setLiveGhost(ghost);
    },
    [
      toolMode,
      buildBrush,
      stairStyle,
      tableBrush,
      propEntry,
      ghostRotation,
      roomSize,
      slots,
      roomCustomization,
      roomEditor,
      interactionStore,
    ]
  );

  const handleFloorLeave = useCallback(() => {
    interactionStore.setLiveGhost(null);
    interactionStore.setHoverWhisper(null);
  }, [interactionStore]);

  const handleBrushTapFloor = useCallback(
    (
      canonX: number,
      canonY: number,
      surfaceElevY?: number,
      clientX?: number,
      clientY?: number
    ): { target: RoomEditorTarget; originX: number; originY: number } | void => {
      const topo = buildFloorTopologyContext(
        roomSize,
        roomCustomization.extra,
        null,
        null,
        roomEditor.customRoomLayout
      );
      const elevY = surfaceElevY ?? getFloorElevationAt(canonX, canonY, topo, true);

      if (toolMode === 'BUILD' && buildBrush === 'STAIR') {
        const step = roomEditor.editorSnapGrid ? 16 : 1;
        const sx = Math.round(canonX / step) * step;
        const sy = Math.round(canonY / step) * step;
        const created = roomCustomization.handleAddStaircaseAt(stairStyle, sx, sy, ghostRotation);
        const spec = getStaircaseStyleSpec(created.styleId);
        editorSoundFX.playPlace('WOOD', 1.08);
        triggerFx('STAMP', created.x, created.y, created.bottomY, spec.railHex, `stair:${created.id}`);
        showToast(`Placed ${spec.label} Stairs`);
        return {
          target: { kind: 'STAIR', stairId: created.id },
          originX: created.x,
          originY: created.y,
        };
      }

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
          editorSoundFX.playPlace('WOOD', isBarBrush ? 1.22 : tableBrush.capacity >= 6 ? 1.1 : 0.9);
          triggerFx('STAMP', canonX, canonY, elevY, '#FDE68A', `table:${newIdx}`);
          showToast(
            elevY > 112 ? `Placed ${tableBrush.label} on Loft` : `Placed ${tableBrush.label}`
          );
          return {
            target: { kind: 'TABLE', slotIndex: newIdx },
            originX: canonX,
            originY: canonY,
          };
        } else {
          showToast('Room full (max 16 tables)');
        }
        return;
      }

      if (toolMode === 'PROPS') {
        const curExtra = roomCustomization.extraRef.current;
        const cozy = resolveCozyPropPlacement({
          kind: propEntry.baseKind,
          rawX: canonX,
          rawY: canonY,
          baseRotation: ghostRotation,
          topology: topo,
          snapGrid: roomEditor.editorSnapGrid,
          elevationOverride: surfaceElevY,
          allowOutsideMainRoom: isPointInsideAnyZone(canonX, canonY, curExtra, 16),
          wallPanels: curExtra.wallPanels,
          existingProps: curExtra.customProps,
        });
        const finalElev = cozy.elevationY;
        const prop = roomCustomization.handleAddCrossWorldPropAt(
          propEntry,
          cozy.x,
          cozy.y,
          cozy.rotation,
          finalElev
        );
        const propMat =
          propEntry.baseKind === 'RUG' || propEntry.baseKind === 'LOUNGE_SOFA'
            ? 'SOFT'
            : propEntry.baseKind === 'LAMP_POST' || propEntry.baseKind === 'AQUARIUM_TANK'
            ? 'METAL'
            : 'WOOD';
        editorSoundFX.playPlace(propMat, propEntry.baseKind === 'AQUARIUM_TANK' ? 1.15 : 0.85);
        if (cozy.snappedWall || cozy.chainedPropId) editorSoundFX.playSnapTick('JOIN');
        triggerFx(
          'STAMP',
          prop.x,
          prop.y,
          finalElev,
          propEntry.accentHex,
          `prop:${prop.id}`,
          cozy.chainedPropId ? [`prop:${cozy.chainedPropId}`] : undefined
        );
        showToast(
          cozy.chainedPropId
            ? `Chained ${getPropEntryDisplayName(propEntry)}`
            : cozy.snappedWall
            ? `Snapped ${getPropEntryDisplayName(propEntry)} to wall`
            : `Placed ${getPropEntryDisplayName(propEntry)}`
        );
        return {
          target: { kind: 'PROP', propId: prop.id },
          originX: prop.x,
          originY: prop.y,
        };
      }

      if (toolMode === 'PAINT') {
        onOpenFloorPaintArc?.(canonX, canonY, clientX, clientY);
        return;
      }
    },
    [
      toolMode,
      buildBrush,
      stairStyle,
      roomSize,
      roomCustomization,
      roomEditor,
      tableBrush,
      propEntry,
      ghostRotation,
      triggerFx,
      showToast,
      onOpenFloorPaintArc,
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
      const floorMatId = roomCustomization.extraRef.current.activeMaterials?.floor;
      const zone =
        buildBrush === 'MEZZ_WING'
          ? roomCustomization.handleAddElevationZoneAt(
              'RAISED',
              { x: cx, y: cy, w, d },
              {
                elevation: 64,
                materialStyle: 'BRASS_MEZZANINE',
                supportStyle: 'AUTO',
                floorMaterialId: floorMatId,
                label: 'Mezzanine Wing',
                hasSteps: true,
                hasRailing: true,
              }
            )
          : buildBrush === 'ARCH_WING'
          ? roomCustomization.handleAddElevationZoneAt(
              'RAISED',
              { x: cx, y: cy, w, d },
              {
                elevation: 0,
                materialStyle: 'STONE_TERRACE',
                supportStyle: 'SOLID',
                floorMaterialId: floorMatId,
                label: 'Archway Wing',
                hasSteps: false,
                hasRailing: false,
              }
            )
          : roomCustomization.handleAddElevationZoneAt(
              buildBrush === 'SUNKEN_BAY' ? 'SUNKEN' : 'RAISED',
              { x: cx, y: cy, w, d },
              { floorMaterialId: floorMatId }
            );
      const fusion = computeDeckEdgeFusion(
        zone,
        roomCustomization.extraRef.current.elevationZones
      );
      const rippleKeys = fusion.joinedNeighborIds.map((id) => `elev:${id}`);
      editorSoundFX.playPlace(isWing ? 'STONE' : 'WOOD', 1.05);
      if (rippleKeys.length > 0) editorSoundFX.playSnapTick('JOIN');
      triggerFx(
        'STAMP',
        cx,
        cy,
        Math.max(0, zone.elevation),
        isWing ? '#34D399' : '#C084FC',
        `elev:${zone.id}`,
        rippleKeys
      );
      showToast(
        buildBrush === 'MEZZ_WING'
          ? 'Added Mezzanine Wing'
          : buildBrush === 'ARCH_WING'
          ? 'Added Archway Wing'
          : buildBrush === 'SUNKEN_BAY'
          ? 'Carved Sunken Bay'
          : 'Raised Deck + Steps'
      );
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
