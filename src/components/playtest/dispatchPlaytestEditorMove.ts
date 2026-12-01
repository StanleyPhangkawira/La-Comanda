import { useDioramaRoomEditor } from '../diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from '../diorama2d/viewer/useRoomCustomizationState';
import type { RoomEditorTarget } from '../../utils/customRoomLayout';
import { buildFloorTopologyContext } from '../../engine/floorTopology';
import { resolveCozyPropPlacement } from '../../utils/editor/cozyContextRules';
import {
  isPointInsideAnyZone,
  isPointInsideDeckRect,
  syncRidersOnDeckMoved,
} from '../../utils/editor/deckRiderSync';

/**
 * Routes Room Editor drag updates across custom props, elevation zones / upper floors,
 * wall panels, staircases, fence runs, and base room targets (tables, stations, carpets).
 */
export function dispatchCombinedEditorMoveTarget(
  target: RoomEditorTarget,
  rawCanonX: number,
  rawCanonY: number,
  roomEditor: ReturnType<typeof useDioramaRoomEditor>,
  roomCustomization: ReturnType<typeof useRoomCustomizationState>,
  opts?: { freeform?: boolean; isInitialDrag?: boolean; surfaceElevationY?: number }
): void {
  const useSnap = roomEditor.editorSnapGrid && !opts?.freeform;
  const snap = useSnap ? 16 : 1;
  const coalesceUndo = !opts?.isInitialDrag;

  if (target.kind === 'PROP') {
    const extra = roomCustomization.extraRef?.current ?? roomCustomization.extra;
    const existingProp = extra.customProps.find((p) => p.id === target.propId);
    const topo = buildFloorTopologyContext(
      roomEditor.roomSize ?? 'STANDARD',
      extra,
      null,
      null,
      roomEditor.customRoomLayout
    );
    const prevElev = existingProp?.surfaceElevationY ?? 0;
    const wasRidingDeck =
      existingProp !== undefined &&
      prevElev !== 0 &&
      (extra.elevationZones.some(
        (z) =>
          Math.abs(z.elevation - prevElev) <= 18 &&
          isPointInsideDeckRect(existingProp.x, existingProp.y, z, 14)
      ) ||
        (extra.floorZones ?? []).some(
          (fz) =>
            Math.abs(fz.elevationY - prevElev) <= 18 &&
            existingProp.x >= fz.bounds.left - 14 &&
            existingProp.x <= fz.bounds.right + 14 &&
            existingProp.y >= fz.bounds.top - 14 &&
            existingProp.y <= fz.bounds.bottom + 14
        ));
    let elevationOverride = opts?.surfaceElevationY;
    // Preserve manually lifted prop height when dragging horizontally over open ground
    if (
      elevationOverride !== undefined &&
      elevationOverride === 0 &&
      prevElev !== 0 &&
      !wasRidingDeck
    ) {
      elevationOverride = prevElev;
    }
    const cozy = resolveCozyPropPlacement({
      kind: existingProp?.kind ?? 'PLANTER',
      rawX: rawCanonX,
      rawY: rawCanonY,
      baseRotation: existingProp?.rotation ?? 0,
      topology: topo,
      snapGrid: useSnap,
      freeform: Boolean(opts?.freeform),
      elevationOverride,
      allowOutsideMainRoom: isPointInsideAnyZone(rawCanonX, rawCanonY, extra, 16),
      wallPanels: extra.wallPanels,
      existingProps: extra.customProps,
      ignorePropId: target.propId,
    });
    roomCustomization.handleUpdateCustomProp(
      target.propId,
      {
        x: cozy.x,
        y: cozy.y,
        surfaceElevationY: cozy.elevationY,
        ...(cozy.snappedWall ? { rotation: cozy.rotation } : {}),
      },
      coalesceUndo
    );
    return;
  }

  if (target.kind === 'ELEVATION') {
    const nx = Math.round(rawCanonX / snap) * snap;
    const ny = Math.round(rawCanonY / snap) * snap;
    const extra = roomCustomization.extraRef?.current ?? roomCustomization.extra;
    const curSlots = roomEditor.editorStore?.getSlots() ?? [];
    const fz = extra.floorZones?.find((z) => z.id === target.zoneId);
    if (fz) {
      const prevCx = Math.round((fz.bounds.left + fz.bounds.right) * 0.5);
      const prevCy = Math.round((fz.bounds.top + fz.bounds.bottom) * 0.5);
      const dx = nx - prevCx;
      const dy = ny - prevCy;
      const riders =
        dx !== 0 || dy !== 0
          ? syncRidersOnDeckMoved(
              curSlots,
              extra.customProps,
              {
                id: fz.id,
                x: prevCx,
                y: prevCy,
                w: fz.bounds.right - fz.bounds.left,
                d: fz.bounds.bottom - fz.bounds.top,
                elevation: fz.elevationY,
              },
              dx,
              dy
            )
          : { nextSlots: null, nextProps: null };
      roomCustomization.handleMoveFloorZone(target.zoneId, nx, ny, coalesceUndo);
      if (riders.nextProps && roomEditor.editorStore) {
        roomEditor.editorStore.setExtra(
          (prev) => ({ ...prev, customProps: riders.nextProps! }),
          { skipUndo: true }
        );
      }
      if (riders.nextSlots && roomEditor.commitEditedSlots) {
        roomEditor.commitEditedSlots(riders.nextSlots, false);
      }
      return;
    }
    const ez = extra.elevationZones.find((z) => z.id === target.zoneId);
    const riders =
      ez && (nx !== ez.x || ny !== ez.y)
        ? syncRidersOnDeckMoved(curSlots, extra.customProps, ez, nx - ez.x, ny - ez.y)
        : { nextSlots: null, nextProps: null };
    roomCustomization.handleUpdateElevationZone(target.zoneId, { x: nx, y: ny }, coalesceUndo);
    if (riders.nextProps && roomEditor.editorStore) {
      roomEditor.editorStore.setExtra(
        (prev) => ({ ...prev, customProps: riders.nextProps! }),
        { skipUndo: true }
      );
    }
    if (riders.nextSlots && roomEditor.commitEditedSlots) {
      roomEditor.commitEditedSlots(riders.nextSlots, false);
    }
    return;
  }

  if (target.kind === 'WALL_PANEL') {
    const nx = Math.round(rawCanonX / snap) * snap;
    const ny = Math.round(rawCanonY / snap) * snap;
    roomCustomization.handleMoveWallPanel(target.wallId, nx, ny, coalesceUndo);
    return;
  }

  if (target.kind === 'STAIR') {
    const nx = Math.round(rawCanonX / snap) * snap;
    const ny = Math.round(rawCanonY / snap) * snap;
    const extra = roomCustomization.extraRef?.current ?? roomCustomization.extra;
    const curStair = extra.staircases?.find((s) => s.id === target.stairId);
    const elevPatch =
      curStair && typeof opts?.surfaceElevationY === 'number'
        ? {
            bottomY: Math.round(opts.surfaceElevationY),
            topY: Math.round(opts.surfaceElevationY + Math.max(48, curStair.topY - curStair.bottomY)),
          }
        : {};
    roomCustomization.handleUpdateStaircase(target.stairId, { x: nx, y: ny, ...elevPatch }, coalesceUndo);
    return;
  }

  if (target.kind === 'FENCE') {
    const nx = Math.round(rawCanonX / snap) * snap;
    const ny = Math.round(rawCanonY / snap) * snap;
    roomCustomization.handleMoveFenceRun(
      target.fenceId,
      nx,
      ny,
      coalesceUndo,
      opts?.surfaceElevationY
    );
    return;
  }

  if (opts?.surfaceElevationY !== undefined) {
    roomEditor.handleEditorMoveTarget(
      target,
      rawCanonX,
      rawCanonY,
      opts?.freeform ? 0 : undefined,
      opts.surfaceElevationY
    );
  } else {
    roomEditor.handleEditorMoveTarget(
      target,
      rawCanonX,
      rawCanonY,
      opts?.freeform ? 0 : undefined
    );
  }
}
