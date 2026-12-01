import React from 'react';
import type { TableSlot } from '../../../types/game';
import { isCounterBarSlot } from '../../../engine/counterBarLogic';
import type { CustomRoomLayout, RoomEditorTarget, WallSide } from '../../../utils/customRoomLayout';
import { getActiveFloorBuildLevelY } from '../../../utils/editor/floorSlabModel';
import {
  DioramaRoomSize,
  FloorProjectorDelegate,
  getRoomBounds,
  projectFloorAtHeight,
} from '../../diorama2d/dioramaPerspective';
import type {
  BuildBrushKind,
  RoomEditorToolMode,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import {
  COUNTER_BAR_STRETCH_LADDER,
  EditorDragSession,
  STANDARD_STRETCH_LADDER,
  StretchTableSession,
} from './editorDragSessionTypes';
import type { ThreeEditorPickResult, ThreeEditorWallHit } from './threeEditorRaycaster';
import { unprojectSvgToWallCoords } from '../world1DecorZoneSync';

export function buildStretchTableSession(
  pointerId: number,
  clientX: number,
  slotIndex: number,
  targetSlot: TableSlot | undefined,
  currentCapacity: number
): StretchTableSession {
  const isBar = isCounterBarSlot(targetSlot);
  const ladder = isBar ? COUNTER_BAR_STRETCH_LADDER : STANDARD_STRETCH_LADDER;
  const startStep = isBar
    ? Math.max(2, Math.min(ladder.length - 1, 2 + (currentCapacity - 4)))
    : currentCapacity >= 6
    ? 2
    : currentCapacity >= 4
    ? 1
    : 0;
  return {
    kind: 'STRETCH_TABLE',
    pointerId,
    slotIndex,
    startClientX: clientX,
    ladder,
    startStep,
    lastStep: startStep,
  };
}

export function computeWallItemOriginSvg(
  wall: WallSide,
  originX: number,
  originY: number,
  roomSize: DioramaRoomSize,
  customLayout: CustomRoomLayout | null,
  projector?: FloorProjectorDelegate | null
): { x: number; y: number } {
  const b = getRoomBounds(roomSize, customLayout);
  const env = { projector: projector ?? undefined, customLayout };
  return wall === 'back'
    ? projectFloorAtHeight(originX, b.canonTopY, originY, roomSize, env)
    : projectFloorAtHeight(
        wall === 'left' ? b.canonLeftX : b.canonRightX,
        originX,
        originY,
        roomSize,
        env
      );
}

export function buildEditorTargetSession(params: {
  pointerId: number;
  target: RoomEditorTarget;
  originX: number;
  originY: number;
  ptr: { x: number; y: number };
  svgPt: { x: number; y: number };
  clientX: number;
  clientY: number;
  roomSize: DioramaRoomSize;
  customLayout: CustomRoomLayout | null;
  projector?: FloorProjectorDelegate | null;
  dragPlaneY?: number;
}): EditorDragSession {
  const { target, originX, originY, svgPt } = params;
  const wallPt =
    target.kind === 'WALL_ITEM'
      ? computeWallItemOriginSvg(
          target.wall,
          originX,
          originY,
          params.roomSize,
          params.customLayout,
          params.projector
        )
      : svgPt;
  return {
    kind: 'TARGET',
    pointerId: params.pointerId,
    target,
    offsetX: originX - params.ptr.x,
    offsetY: originY - params.ptr.y,
    startClientX: params.clientX,
    startClientY: params.clientY,
    startSvgX: svgPt.x,
    startSvgY: svgPt.y,
    originWallSvgX: wallPt.x,
    originWallSvgY: wallPt.y,
    lastAlong: originX,
    lastHeight: originY,
    lastRawX: originX,
    lastRawY: originY,
    didDrag: false,
    isTossReady: false,
    dragPlaneY: params.dragPlaneY,
  };
}

export function stepWallItemDragProjection(params: {
  wall: WallSide;
  clientX: number;
  clientY: number;
  startSvgX: number;
  startSvgY: number;
  originWallSvgX: number;
  originWallSvgY: number;
  lastAlong: number;
  lastHeight: number;
  roomSize: DioramaRoomSize;
  customLayout: CustomRoomLayout | null;
  projector?: FloorProjectorDelegate | null;
  clientToSvgCoords?: (clientX: number, clientY: number) => { x: number; y: number };
}): { along: number; height: number } {
  const svgPt = params.clientToSvgCoords
    ? params.clientToSvgCoords(params.clientX, params.clientY)
    : { x: params.clientX, y: params.clientY };
  const targetSvgX = params.originWallSvgX + (svgPt.x - params.startSvgX);
  const targetSvgY = params.originWallSvgY + (svgPt.y - params.startSvgY);
  return unprojectSvgToWallCoords(
    params.wall,
    targetSvgX,
    targetSvgY,
    params.lastAlong,
    params.lastHeight,
    params.roomSize,
    { projector: params.projector ?? undefined, customLayout: params.customLayout }
  );
}

export function dispatchIdleEditorHover(params: {
  e: React.PointerEvent;
  editorToolMode: RoomEditorToolMode;
  activeBuildBrush: BuildBrushKind;
  raycastHoverOwnedRef: React.MutableRefObject<boolean>;
  pickEditorTargetAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number, opts?: { allowWallPanels?: boolean }) => ThreeEditorPickResult | null) | null
  >;
  raycastWallAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number) => ThreeEditorWallHit | null) | null
  >;
  raycastPlaneAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number, elevationY: number) => { x: number; y: number } | null) | null
  >;
  clientToCanonCoords: (clientX: number, clientY: number) => { x: number; y: number };
  resolveSurfaceHit: (clientX: number, clientY: number) => { x: number; y: number; elevationY?: number };
  onEditorFloorHover?: (
    canonX: number,
    canonY: number,
    clientX: number,
    clientY: number,
    surfaceElevY?: number
  ) => void;
  onEditorHoverTarget?: (
    target: RoomEditorTarget | null,
    label: string | null,
    clientX?: number,
    clientY?: number
  ) => void;
}): void {
  const { e, editorToolMode, activeBuildBrush, raycastHoverOwnedRef } = params;

  if (editorToolMode === 'TABLES' || editorToolMode === 'PROPS') {
    const hit = params.resolveSurfaceHit(e.clientX, e.clientY);
    params.onEditorFloorHover?.(hit.x, hit.y, e.clientX, e.clientY, hit.elevationY);
    return;
  }

  if (editorToolMode === 'BUILD') {
    if (activeBuildBrush === 'WINDOW' || activeBuildBrush === 'ARCHWAY') {
      const wallHit = params.raycastWallAtClientRef?.current?.(e.clientX, e.clientY) ?? null;
      if (wallHit) {
        params.onEditorFloorHover?.(
          wallHit.canonX,
          wallHit.canonY,
          e.clientX,
          e.clientY,
          wallHit.rawElevationY ?? wallHit.elevationY
        );
        return;
      }
    } else if (activeBuildBrush === 'ADD_ROOM' || activeBuildBrush === 'CARVE_ROOM') {
      const activeElev = getActiveFloorBuildLevelY();
      const planeHit =
        params.raycastPlaneAtClientRef?.current?.(e.clientX, e.clientY, activeElev) ??
        (activeElev === 0 ? params.clientToCanonCoords(e.clientX, e.clientY) : params.resolveSurfaceHit(e.clientX, e.clientY));
      params.onEditorFloorHover?.(planeHit.x, planeHit.y, e.clientX, e.clientY, activeElev);
      return;
    }

    const hit = params.resolveSurfaceHit(e.clientX, e.clientY);
    params.onEditorFloorHover?.(hit.x, hit.y, e.clientX, e.clientY, hit.elevationY);
    return;
  }

  if (
    editorToolMode === 'MOVE' ||
    editorToolMode === 'PAINT' ||
    editorToolMode === 'CLONE' ||
    editorToolMode === 'ERASE'
  ) {
    const picked = params.pickEditorTargetAtClientRef?.current?.(e.clientX, e.clientY, {
      allowWallPanels: true,
    });
    if (picked) {
      raycastHoverOwnedRef.current = true;
      params.onEditorHoverTarget?.(picked.target, picked.label, e.clientX, e.clientY);
      return;
    }
    const isOverSvgTarget = Boolean(
      (e.target as Element | null)?.closest?.('[data-diorama-interactive="true"]')
    );
    if (!isOverSvgTarget && raycastHoverOwnedRef.current) {
      raycastHoverOwnedRef.current = false;
      params.onEditorHoverTarget?.(null, null);
    } else if (isOverSvgTarget) {
      raycastHoverOwnedRef.current = false;
    }
  }
}
