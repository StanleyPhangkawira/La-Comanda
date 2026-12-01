import type { TableSlot } from '../../types/game';
import type { FloorSlabSupportStyle } from '../../utils/roomCustomizationTypes';
import type { useDioramaRoomEditor } from '../diorama2d/viewer/useDioramaRoomEditor';
import type { useRoomCustomizationState } from '../diorama2d/viewer/useRoomCustomizationState';
import type { RoomEditorSessionHandle } from '../diorama3d/editor/useRoomEditorSession';
import type { RadialPetalsBuilderInput } from '../diorama3d/editor/editorRadialPetalsBuilder';
import { soundFX } from '../../utils/sound';

const SUPPORT_CYCLE: readonly FloorSlabSupportStyle[] = ['AUTO', 'SOLID', 'SUPPORTS', 'FLOATING'];

type RadialActionCallbacks = Omit<RadialPetalsBuilderInput, 'anchor' | 'slots' | 'extra' | 'onClose'>;

/**
 * Extracts all radial top-bar action callbacks out of `PlaytestStudioEditorAndDock.tsx`
 * so the JSX container stays crisp and well below 380 lines.
 */
export function buildEditorRadialCallbacks(params: {
  slots: TableSlot[];
  roomEditor: ReturnType<typeof useDioramaRoomEditor>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
  editorSession: RoomEditorSessionHandle;
}): RadialActionCallbacks {
  const { slots, roomEditor, roomCustomization, editorSession } = params;
  return {
    onUpdateCapacity: (slotIdx, cap) => {
      const leadIdx = editorSession.handleStretchTable(
        slotIdx,
        cap === 8
          ? { variant: 'COUNTER_BAR', seats: 8 }
          : { variant: 'STANDARD', capacity: cap }
      );
      roomEditor.setEditorSelection({ kind: 'TABLE', slotIndex: leadIdx });
      editorSession.setRadialAnchor((prev) =>
        prev && prev.target.kind === 'TABLE'
          ? { ...prev, target: { kind: 'TABLE', slotIndex: leadIdx } }
          : prev
      );
    },
    onStretchTable: (slotIdx, target) => {
      const leadIdx = editorSession.handleStretchTable(slotIdx, target);
      roomEditor.setEditorSelection({ kind: 'TABLE', slotIndex: leadIdx });
      editorSession.setRadialAnchor((prev) =>
        prev && prev.target.kind === 'TABLE'
          ? { ...prev, target: { kind: 'TABLE', slotIndex: leadIdx } }
          : prev
      );
      return leadIdx;
    },
    onSetSeatColor: (slotIdx, color) => {
      roomEditor.handleEditorSetSeatColor(slotIdx, color);
      const s = slots[slotIdx];
      if (s) editorSession.triggerFx('PAINT', s.x, s.y, s.surfaceElevationY ?? 0, '#F59E0B', `table:${slotIdx}`);
    },
    onToggleDecorated: (slotIdx) => {
      roomEditor.handleEditorToggleDecorated(slotIdx);
      const s = slots[slotIdx];
      if (s) editorSession.triggerFx('PAINT', s.x, s.y, s.surfaceElevationY ?? 0, '#FDE68A', `table:${slotIdx}`);
    },
    onDuplicateTable: (slotIdx) => {
      const s = slots[slotIdx];
      roomEditor.handleEditorDuplicateTable(slotIdx);
      if (s) editorSession.triggerFx('STAMP', s.x + 32, s.y + 20, s.surfaceElevationY ?? 0, '#34D399');
    },
    onDeleteTable: (slotIdx) => {
      const s = slots[slotIdx];
      if (roomEditor.handleEditorDeleteTable(slotIdx)) {
        if (s) editorSession.triggerFx('TOSS', s.x, s.y, s.surfaceElevationY ?? 0, '#FB7185');
      } else {
        editorSession.showToast('Keep at least 1 table');
      }
    },
    onRotateProp: (propId) => {
      const p = roomCustomization.extra.customProps.find((cp) => cp.id === propId);
      if (!p) return;
      roomCustomization.handleUpdateCustomProp(propId, { rotation: +(p.rotation + Math.PI / 4).toFixed(3) });
      soundFX.playEditorPop(1.1);
      editorSession.triggerFx('STRETCH', p.x, p.y, p.surfaceElevationY ?? 0, '#38BDF8', `prop:${propId}`);
    },
    onScaleProp: (propId, delta) => {
      const p = roomCustomization.extra.customProps.find((cp) => cp.id === propId);
      if (!p) return;
      const nextScale = Math.max(0.7, Math.min(1.45, +(p.scale + delta).toFixed(2)));
      roomCustomization.handleUpdateCustomProp(propId, { scale: nextScale });
      soundFX.playEditorPop(delta > 0 ? 1.12 : 0.9);
      editorSession.triggerFx('STRETCH', p.x, p.y, p.surfaceElevationY ?? 0, '#38BDF8', `prop:${propId}`);
    },
    onNudgePropElev: (propId, delta) => {
      const p = roomCustomization.extra.customProps.find((cp) => cp.id === propId);
      if (!p) return;
      roomCustomization.handleUpdateCustomProp(propId, {
        surfaceElevationY: Math.max(-128, Math.min(1680, (p.surfaceElevationY ?? 0) + delta)),
      });
      soundFX.playEditorPop(delta > 0 ? 1.08 : 0.92);
    },
    onCloneProp: (propId) => {
      const cloned = roomCustomization.handleCloneProp(propId);
      if (cloned) {
        soundFX.playEditorPop(1.06);
        editorSession.triggerFx('STAMP', cloned.x, cloned.y, cloned.surfaceElevationY ?? 0, '#38BDF8', `prop:${cloned.id}`);
      }
    },
    onDeleteProp: (propId) => {
      const p = roomCustomization.extra.customProps.find((cp) => cp.id === propId);
      roomCustomization.handleDeleteCustomProp(propId);
      roomEditor.setEditorSelection(null);
      soundFX.playEditorToss();
      if (p) editorSession.triggerFx('TOSS', p.x, p.y, p.surfaceElevationY ?? 0, '#FB7185');
    },
    onNudgeZoneElev: (zoneId, delta) => editorSession.handleNudgeZoneElevWithRiders(zoneId, delta),
    onCycleZoneMaterial: (zoneId) => {
      roomCustomization.handleCycleElevationMaterial(zoneId);
      soundFX.playEditorPaint();
    },
    onCycleZoneSupport: (zoneId) => {
      const slab = roomCustomization.extraRef.current.floorSlabs?.find((s) => s.id === zoneId);
      if (slab && roomCustomization.handleUpdateFloorSlab) {
        const cur = slab.supportStyle ?? 'AUTO';
        const next = SUPPORT_CYCLE[(SUPPORT_CYCLE.indexOf(cur) + 1) % SUPPORT_CYCLE.length];
        roomCustomization.handleUpdateFloorSlab(zoneId, { supportStyle: next });
        const label =
          next === 'SOLID'
            ? 'Solid'
            : next === 'SUPPORTS'
            ? 'Pillars'
            : next === 'FLOATING'
            ? 'Floating'
            : 'Auto';
        editorSession.showToast(`Supports · ${label}`);
        soundFX.playEditorPop(1.04);
        return;
      }
      roomCustomization.handleCycleDeckSupportStyle(zoneId);
      const ez = roomCustomization.extraRef.current.elevationZones.find((z) => z.id === zoneId);
      const label = ez?.supportStyle === 'SOLID' ? 'Solid' : ez?.supportStyle === 'SUPPORTS' ? 'Pillars' : 'Auto';
      editorSession.showToast(`Supports · ${label}`);
    },
    onCycleZoneFloorTheme: (zoneId) => {
      roomCustomization.handleCycleElevationFloorTheme(zoneId);
      editorSession.showToast('Cycled floor tile');
    },
    onToggleZoneSteps: (zoneId) => {
      const ez = roomCustomization.extra.elevationZones.find((z) => z.id === zoneId);
      if (!ez) return;
      roomCustomization.handleUpdateElevationZone(zoneId, { hasSteps: !ez.hasSteps });
      soundFX.playEditorPop(1);
    },
    onToggleZoneRail: (zoneId) => {
      const ez = roomCustomization.extra.elevationZones.find((z) => z.id === zoneId);
      if (!ez) return;
      roomCustomization.handleUpdateElevationZone(zoneId, { hasRailing: !ez.hasRailing });
      soundFX.playEditorPop(1);
    },
    onCloneZone: (zoneId) => {
      const cloned = roomCustomization.handleCloneElevationZone(zoneId);
      if (cloned) {
        soundFX.playEditorPop(0.95);
        editorSession.triggerFx('STAMP', cloned.x, cloned.y, Math.max(0, cloned.elevation), '#C084FC', `elev:${cloned.id}`);
      }
    },
    onDeleteZone: (zoneId) => {
      editorSession.handleDeleteZoneWithRiders(zoneId);
      soundFX.playEditorToss();
    },
    onFlipKitchenPass: () => {
      const curSide = roomEditor.customRoomLayout.kitchenZone.passSide;
      roomEditor.handleEditorFlipKitchenPassSide(curSide === 'left' ? 'right' : 'left');
    },
    onStepWaitingSpacing: (delta) => {
      const cur = roomEditor.customRoomLayout.waitingZone.spacingY;
      roomEditor.handleEditorSetWaitingSpacing(Math.max(54, Math.min(110, cur + delta)));
    },
    onHideWallItem: (itemId, wall) => {
      roomEditor.handleEditorHideWallItem(itemId, wall);
      soundFX.playEditorToss();
    },
    onResetTarget: (target) => {
      roomEditor.handleEditorResetTargetPosition(target);
      soundFX.playEditorPop(1);
    },
    onUpdateStair: (id, patch) => {
      roomCustomization.handleUpdateStaircase(id, patch);
      soundFX.playEditorPop(1.06);
    },
    onCloneStair: (id) => {
      const c = roomCustomization.handleCloneStaircase(id);
      if (c) editorSession.triggerFx('STAMP', c.x, c.y, c.bottomY, '#FDE68A', `stair:${c.id}`);
    },
    onDeleteStair: (id) => {
      roomCustomization.handleDeleteStaircase(id);
      roomEditor.setEditorSelection(null);
      soundFX.playEditorToss();
    },
    onUpdateFence: (id, patch) => {
      roomCustomization.handleUpdateFenceRun(id, patch);
      soundFX.playEditorPop(1.06);
    },
    onCloneFence: (id) => {
      const c = roomCustomization.handleCloneFenceRun(id);
      if (c && c.points[0]) editorSession.triggerFx('STAMP', c.points[0].x, c.points[0].y, c.elevationY, '#FDE68A', `fence:${c.id}`);
    },
    onDeleteFence: (id) => {
      roomCustomization.handleDeleteFenceRun(id);
      roomEditor.setEditorSelection(null);
      soundFX.playEditorToss();
    },
    onOpenPaintArc: (target, screenX, screenY) => {
      editorSession.setRadialAnchor(null);
      editorSession.openPaintArcForTarget(target, screenX, screenY);
    },
    onCloneWallOpening: (wallId, openingId) => {
      const cloned = roomCustomization.handleCloneWallOpening(wallId, openingId);
      if (cloned) {
        roomEditor.setEditorSelection({ kind: 'WALL_OPENING', wallId, openingId: cloned.id });
        editorSession.showToast(cloned.kind === 'ARCHWAY' ? 'Cloned archway' : 'Cloned wall window');
      }
    },
    onRemoveWallOpening: (wallId, openingId) => {
      roomCustomization.handleRemoveWallOpening(wallId, openingId);
      roomEditor.setEditorSelection(null);
      soundFX.playEditorToss();
    },
  };
}
