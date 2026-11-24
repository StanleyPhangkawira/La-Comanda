import React, { useCallback } from 'react';
import { FloorSimState } from '../../../../engine/floorSimHelpers';
import { DioramaRoomSize } from '../../dioramaPerspective';
import { soundFX } from '../../../../utils/sound';
import { clampTablePosition, getContourBoundingBox } from '../../../../utils/tableEditorLayout';
import { isCounterBarSlot } from '../../../../engine/counterBarLogic';
import { moveCounterBarGroup } from '../../../../utils/editor/counterBarEditorOps';
import {
  CustomRoomLayout,
  KitchenPassSide,
  RoomEdge,
  RoomEditorTarget,
  clampKitchenZonePosition,
  clampStationPosition,
  clampWaitingZonePosition,
  createDefaultCustomRoomLayout,
  getCustomRoomCanonicalExtents,
  resizeCustomRoomEdge,
  resizeCustomRoomLayout,
} from '../../../../utils/customRoomLayout';

import type { RoomCustomizationExtra } from '../../../../utils/roomCustomizationTypes';
import { isPointInsideAnyZone } from '../../../../utils/editor/deckRiderSync';

export function useEditorLayoutActions(params: {
  roomSize: DioramaRoomSize;
  editorSnapGrid: boolean;
  floorStateRef: React.MutableRefObject<FloorSimState>;
  customRoomLayoutRef: React.MutableRefObject<CustomRoomLayout>;
  getCustomContour?: () => ReadonlyArray<readonly [number, number]> | undefined;
  getCustomizationExtra?: () => RoomCustomizationExtra | undefined;
  commitFloorState: (next: FloorSimState) => void;
  applyCustomRoomLayout: (nextLayout: CustomRoomLayout, clampExistingTables?: boolean) => void;
  pushUndoSnapshot: (coalesceMove?: boolean) => void;
  setEditorSelection: React.Dispatch<React.SetStateAction<RoomEditorTarget | null>>;
}) {
  const {
    roomSize,
    editorSnapGrid,
    floorStateRef,
    customRoomLayoutRef,
    getCustomContour,
    getCustomizationExtra,
    commitFloorState,
    applyCustomRoomLayout,
    pushUndoSnapshot,
    setEditorSelection,
  } = params;

  const handleEditorMoveTarget = useCallback(
    (
      target: RoomEditorTarget,
      rawX: number,
      rawY: number,
      overrideSnapStep?: number,
      surfaceElevationY?: number
    ) => {
      const snapStep = overrideSnapStep ?? (editorSnapGrid ? 16 : 0);
      const customContour = getCustomContour?.();

      if (target.kind === 'TABLE') {
        const prev = floorStateRef.current;
        const current = prev.slots[target.slotIndex];
        if (!current) return;
        const onZone = isPointInsideAnyZone(rawX, rawY, getCustomizationExtra?.(), 16);
        if (isCounterBarSlot(current)) {
          const movedSlots = moveCounterBarGroup(
            prev.slots,
            target.slotIndex,
            rawX,
            rawY,
            roomSize,
            snapStep,
            customRoomLayoutRef.current,
            customContour,
            surfaceElevationY,
            onZone
          );
          if (!movedSlots) return;
          pushUndoSnapshot(true);
          commitFloorState({ ...prev, slots: movedSlots });
          return;
        }
        const pos = onZone
          ? {
              x: snapStep > 1 ? Math.round(rawX / snapStep) * snapStep : Math.round(rawX),
              y: snapStep > 1 ? Math.round(rawY / snapStep) * snapStep : Math.round(rawY),
            }
          : clampTablePosition(
              rawX,
              rawY,
              current.capacity,
              roomSize,
              snapStep,
              customRoomLayoutRef.current,
              customContour
            );
        const nextElev =
          typeof surfaceElevationY === 'number'
            ? surfaceElevationY === 0
              ? undefined
              : surfaceElevationY
            : current.surfaceElevationY;
        const dx = pos.x - current.x;
        const dy = pos.y - current.y;
        if (dx === 0 && dy === 0 && nextElev === current.surfaceElevationY) return;
        pushUndoSnapshot(true);
        const nextSlots = prev.slots.map((s) =>
          s.slotIndex === target.slotIndex
            ? { ...s, x: pos.x, y: pos.y, surfaceElevationY: nextElev }
            : s
        );
        commitFloorState({
          ...prev,
          slots: nextSlots,
        });
        return;
      }

      const cur = customRoomLayoutRef.current;
      if (target.kind === 'WAITING_LINE') {
        const clamped = clampWaitingZonePosition(cur, rawX, rawY, snapStep, customContour);
        if (clamped.x === cur.waitingZone.x && clamped.topY === cur.waitingZone.topY) return;
        pushUndoSnapshot(true);
        applyCustomRoomLayout({
          ...cur,
          waitingZone: {
            ...cur.waitingZone,
            x: clamped.x,
            topY: clamped.topY,
          },
        });
        return;
      }

      if (target.kind === 'KITCHEN') {
        const clamped = clampKitchenZonePosition(
          cur,
          rawX,
          rawY,
          cur.kitchenZone.passSide,
          snapStep,
          customContour
        );
        if (clamped.x === cur.kitchenZone.x && clamped.y === cur.kitchenZone.y) return;
        pushUndoSnapshot(true);
        applyCustomRoomLayout({
          ...cur,
          kitchenZone: {
            ...cur.kitchenZone,
            x: clamped.x,
            y: clamped.y,
          },
        });
        return;
      }

      if (target.kind === 'STATION') {
        const clamped = clampStationPosition(cur, target.stationId, rawX, rawY, snapStep, customContour);
        const existing = cur.stations[target.stationId];
        if (existing.x === clamped.x && existing.y === clamped.y) return;
        pushUndoSnapshot(true);
        applyCustomRoomLayout({
          ...cur,
          stations: {
            ...cur.stations,
            [target.stationId]: clamped,
          },
        });
        return;
      }

      if (target.kind === 'DECOR_ZONE') {
        const baseExt = getCustomRoomCanonicalExtents(cur);
        const box = customContour && customContour.length >= 4 ? getContourBoundingBox(customContour) : null;
        const leftX = box ? Math.min(baseExt.canonLeftX, box.leftX) : baseExt.canonLeftX;
        const rightX = box ? Math.max(baseExt.canonRightX, box.rightX) : baseExt.canonRightX;
        const topY = box ? Math.min(baseExt.canonTopY, box.topY) : baseExt.canonTopY;
        const botY = box ? Math.max(baseExt.canonBotY, box.botY) : baseExt.canonBotY;
        const nx = snapStep > 0 ? Math.round(rawX / snapStep) * snapStep : Math.round(rawX);
        const ny = snapStep > 0 ? Math.round(rawY / snapStep) * snapStep : Math.round(rawY);
        const clampedX = Math.max(leftX + 80, Math.min(rightX - 80, nx));
        const clampedY = Math.max(topY + 120, Math.min(botY - 60, ny));
        const existing = cur.decorZones?.[target.decorId];
        if (existing && existing.x === clampedX && existing.y === clampedY) return;
        pushUndoSnapshot(true);
        applyCustomRoomLayout({
          ...cur,
          decorZones: {
            ...(cur.decorZones ?? {}),
            [target.decorId]: { x: clampedX, y: clampedY },
          },
        });
        return;
      }

      if (target.kind === 'WALL_ITEM') {
        const alongStep = snapStep > 0 ? snapStep : 1;
        const heightStep = snapStep > 0 ? 8 : 1;
        const rawAlong = Math.round(rawX / alongStep) * alongStep;
        const rawHeight = Math.round(rawY / heightStep) * heightStep;
        const ext = getCustomRoomCanonicalExtents(cur);
        const padAlong =
          target.wall === 'back'
            ? target.itemId.startsWith('window_3d_')
              ? 103
              : 40
            : target.itemId.includes('_plaque_')
            ? 95
            : 60;
        const minAlong =
          target.wall === 'back' ? ext.canonLeftX + padAlong : ext.canonTopY + padAlong;
        const maxAlong =
          target.wall === 'back' ? ext.canonRightX - padAlong : ext.canonBotY - padAlong;
        const clampedAlong = Math.max(minAlong, Math.min(maxAlong, rawAlong));
        // Strictly constrain wall fixtures to wall height range (never draggable to floor)
        const clampedHeight = Math.max(155, Math.min(375, rawHeight));
        const existing = cur.wallItems?.[target.itemId];
        if (
          existing &&
          !existing.hidden &&
          existing.along === clampedAlong &&
          existing.height === clampedHeight
        ) {
          return;
        }
        pushUndoSnapshot(true);
        applyCustomRoomLayout({
          ...cur,
          wallItems: {
            ...(cur.wallItems ?? {}),
            [target.itemId]: {
              wall: target.wall,
              along: clampedAlong,
              height: clampedHeight,
              hidden: false,
            },
          },
        });
        return;
      }

      if (target.kind === 'ROOM_EDGE') {
        const rawCoord =
          target.edge === 'left' || target.edge === 'right' ? rawX : rawY;
        const nextLayout = resizeCustomRoomEdge(cur, target.edge, rawCoord, snapStep);
        if (
          nextLayout.roomWidth === cur.roomWidth &&
          nextLayout.roomHeight === cur.roomHeight &&
          (nextLayout.offsetX ?? 0) === (cur.offsetX ?? 0) &&
          (nextLayout.offsetY ?? 0) === (cur.offsetY ?? 0)
        ) {
          return;
        }
        pushUndoSnapshot(true);
        applyCustomRoomLayout(nextLayout, true);
      }
    },
    [
      editorSnapGrid,
      floorStateRef,
      getCustomContour,
      getCustomizationExtra,
      roomSize,
      commitFloorState,
      applyCustomRoomLayout,
      pushUndoSnapshot,
    ]
  );

  const handleEditorResizeRoom = useCallback(
    (nextWidth: number, nextHeight: number) => {
      soundFX.playUiClick();
      pushUndoSnapshot(false);
      const resized = resizeCustomRoomLayout(
        customRoomLayoutRef.current,
        nextWidth,
        nextHeight
      );
      applyCustomRoomLayout(resized, true);
    },
    [applyCustomRoomLayout, pushUndoSnapshot]
  );

  const handleEditorStepEdge = useCallback(
    (edge: RoomEdge, delta: number) => {
      soundFX.playUiClick();
      pushUndoSnapshot(false);
      const cur = customRoomLayoutRef.current;
      const ext = getCustomRoomCanonicalExtents(cur);
      const targetCoord =
        edge === 'left'
          ? ext.canonLeftX - delta
          : edge === 'right'
          ? ext.canonRightX + delta
          : edge === 'back'
          ? ext.canonTopY - delta
          : ext.canonBotY + delta;
      const nextLayout = resizeCustomRoomEdge(cur, edge, targetCoord, 1);
      applyCustomRoomLayout(nextLayout, true);
    },
    [applyCustomRoomLayout, pushUndoSnapshot]
  );

  const handleEditorFlipKitchenPassSide = useCallback(
    (passSide: KitchenPassSide) => {
      pushUndoSnapshot(false);
      soundFX.playUiClick();
      const cur = customRoomLayoutRef.current;
      const clamped = clampKitchenZonePosition(
        cur,
        cur.kitchenZone.x,
        cur.kitchenZone.y,
        passSide,
        0
      );
      applyCustomRoomLayout({
        ...cur,
        kitchenZone: {
          x: clamped.x,
          y: clamped.y,
          passSide,
        },
      });
    },
    [applyCustomRoomLayout, pushUndoSnapshot]
  );

  const handleEditorSetWaitingSpacing = useCallback(
    (spacingY: number) => {
      pushUndoSnapshot(false);
      soundFX.playUiClick();
      const cur = customRoomLayoutRef.current;
      const draft: CustomRoomLayout = {
        ...cur,
        waitingZone: {
          ...cur.waitingZone,
          spacingY,
        },
      };
      const clamped = clampWaitingZonePosition(
        draft,
        draft.waitingZone.x,
        draft.waitingZone.topY,
        0
      );
      applyCustomRoomLayout({
        ...draft,
        waitingZone: {
          ...draft.waitingZone,
          x: clamped.x,
          topY: clamped.topY,
        },
      });
    },
    [applyCustomRoomLayout, pushUndoSnapshot]
  );

  const handleEditorResetTargetPosition = useCallback(
    (target: RoomEditorTarget) => {
      pushUndoSnapshot(false);
      soundFX.playUiClick();
      const cur = customRoomLayoutRef.current;
      const def = createDefaultCustomRoomLayout(roomSize);
      if (target.kind === 'WAITING_LINE') {
        const clamped = clampWaitingZonePosition(
          { ...cur, waitingZone: { ...cur.waitingZone, spacingY: def.waitingZone.spacingY } },
          def.waitingZone.x,
          def.waitingZone.topY,
          0
        );
        applyCustomRoomLayout({
          ...cur,
          waitingZone: {
            x: clamped.x,
            topY: clamped.topY,
            spacingY: def.waitingZone.spacingY,
          },
        });
      } else if (target.kind === 'KITCHEN') {
        const clamped = clampKitchenZonePosition(
          cur,
          def.kitchenZone.x,
          def.kitchenZone.y,
          def.kitchenZone.passSide,
          0
        );
        applyCustomRoomLayout({
          ...cur,
          kitchenZone: {
            x: clamped.x,
            y: clamped.y,
            passSide: def.kitchenZone.passSide,
          },
        });
      } else if (target.kind === 'STATION') {
        const defPt = def.stations[target.stationId];
        const clamped = clampStationPosition(cur, target.stationId, defPt.x, defPt.y, 0);
        applyCustomRoomLayout({
          ...cur,
          stations: {
            ...cur.stations,
            [target.stationId]: clamped,
          },
        });
      } else if (target.kind === 'DECOR_ZONE') {
        const nextDecorZones = { ...(cur.decorZones ?? {}) };
        delete nextDecorZones[target.decorId];
        applyCustomRoomLayout({
          ...cur,
          decorZones: nextDecorZones,
        });
      } else if (target.kind === 'WALL_ITEM') {
        const nextWallItems = { ...(cur.wallItems ?? {}) };
        delete nextWallItems[target.itemId];
        applyCustomRoomLayout({
          ...cur,
          wallItems: nextWallItems,
        });
      } else if (target.kind === 'ROOM_EDGE') {
        const resized = resizeCustomRoomLayout(
          { ...cur, offsetX: 0, offsetY: 0 },
          def.roomWidth,
          def.roomHeight
        );
        applyCustomRoomLayout(resized, true);
      }
    },
    [roomSize, applyCustomRoomLayout, pushUndoSnapshot]
  );

  const handleEditorHideWallItem = useCallback(
    (itemId: string, wall: 'back' | 'left' | 'right') => {
      pushUndoSnapshot(false);
      soundFX.playUiBack();
      const cur = customRoomLayoutRef.current;
      const ext = getCustomRoomCanonicalExtents(cur);
      const existing = cur.wallItems?.[itemId];
      const fallbackAlong =
        wall === 'back'
          ? Math.round(ext.canonLeftX + ext.roomWidth * 0.5)
          : Math.round(ext.canonTopY + ext.roomHeight * 0.5);
      applyCustomRoomLayout({
        ...cur,
        wallItems: {
          ...(cur.wallItems ?? {}),
          [itemId]: {
            wall,
            along: existing?.along ?? fallbackAlong,
            height: existing?.height ?? 280,
            hidden: true,
          },
        },
      });
      setEditorSelection(null);
    },
    [pushUndoSnapshot, applyCustomRoomLayout]
  );

  return {
    handleEditorMoveTarget,
    handleEditorResizeRoom,
    handleEditorStepEdge,
    handleEditorFlipKitchenPassSide,
    handleEditorSetWaitingSpacing,
    handleEditorResetTargetPosition,
    handleEditorHideWallItem,
  };
}
