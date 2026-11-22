import React, { useCallback, useRef, useState } from 'react';
import { CustomRoomLayout, RoomEditorTarget } from '../../utils/customRoomLayout';
import {
  DioramaRoomSize,
  FloorProjectorDelegate,
  getRoomBounds,
  projectFloorAtHeight,
} from '../diorama2d/dioramaPerspective';
import { unprojectSvgToWallCoords } from './world1DecorZoneSync';

export interface UseWorld1EditorDragOptions {
  tableEditorMode: boolean;
  allowOrbitInspect: boolean;
  roomSize?: DioramaRoomSize;
  customLayout?: CustomRoomLayout | null;
  projectorRef?: React.RefObject<FloorProjectorDelegate | null>;
  clientToCanonCoords: (clientX: number, clientY: number) => { x: number; y: number };
  clientToSvgCoords?: (clientX: number, clientY: number) => { x: number; y: number };
  onEditorSelectTarget?: (target: RoomEditorTarget | null) => void;
  onEditorMoveTarget?: (target: RoomEditorTarget, nextX: number, nextY: number) => void;
}

interface EditorDragSession {
  pointerId: number;
  target: RoomEditorTarget;
  offsetX: number;
  offsetY: number;
  startSvgX: number;
  startSvgY: number;
  originWallSvgX: number;
  originWallSvgY: number;
  lastAlong: number;
  lastHeight: number;
}

/**
 * Extracted pointer-drag controller enabling direct drag-and-drop editing of
 * Tables, Stations, Waiting Line, Kitchen, Elevation Zones, Custom Props,
 * Wall Fixtures (via 1:1 3D wall-plane unprojection), and Room Edges
 * in both Locked Camera and Free Orbit 3D Camera modes.
 */
export function useWorld1EditorDrag({
  tableEditorMode,
  roomSize = 'STANDARD',
  customLayout = null,
  projectorRef,
  clientToCanonCoords,
  clientToSvgCoords,
  onEditorSelectTarget,
  onEditorMoveTarget,
}: UseWorld1EditorDragOptions) {
  const dragRef = useRef<EditorDragSession | null>(null);
  const [isDraggingEditorTarget, setIsDraggingEditorTarget] = useState(false);

  const handleTargetPointerDown = useCallback(
    (
      e: React.PointerEvent,
      target: RoomEditorTarget,
      originX: number,
      originY: number
    ) => {
      if (!tableEditorMode) return;
      e.stopPropagation();
      e.preventDefault();
      onEditorSelectTarget?.(target);
      const ptr = clientToCanonCoords(e.clientX, e.clientY);
      const svgPt = clientToSvgCoords
        ? clientToSvgCoords(e.clientX, e.clientY)
        : { x: e.clientX, y: e.clientY };

      let originWallSvgX = svgPt.x;
      let originWallSvgY = svgPt.y;
      if (target.kind === 'WALL_ITEM') {
        const b = getRoomBounds(roomSize, customLayout);
        const env = {
          projector: projectorRef?.current ?? undefined,
          customLayout,
        };
        const wallProj =
          target.wall === 'back'
            ? projectFloorAtHeight(originX, b.canonTopY, originY, roomSize, env)
            : projectFloorAtHeight(
                target.wall === 'left' ? b.canonLeftX : b.canonRightX,
                originX,
                originY,
                roomSize,
                env
              );
        originWallSvgX = wallProj.x;
        originWallSvgY = wallProj.y;
      }

      dragRef.current = {
        pointerId: e.pointerId,
        target,
        offsetX: originX - ptr.x,
        offsetY: originY - ptr.y,
        startSvgX: svgPt.x,
        startSvgY: svgPt.y,
        originWallSvgX,
        originWallSvgY,
        lastAlong: originX,
        lastHeight: originY,
      };
      setIsDraggingEditorTarget(true);
      try {
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture errors on SVG nodes
      }
    },
    [
      tableEditorMode,
      roomSize,
      customLayout,
      projectorRef,
      clientToCanonCoords,
      clientToSvgCoords,
      onEditorSelectTarget,
    ]
  );

  const handleSvgPointerMove = useCallback(
    (e: React.PointerEvent): boolean => {
      const session = dragRef.current;
      if (!session || session.pointerId !== e.pointerId) return false;
      if (session.target.kind === 'WALL_ITEM') {
        const svgPt = clientToSvgCoords
          ? clientToSvgCoords(e.clientX, e.clientY)
          : { x: e.clientX, y: e.clientY };
        const targetSvgX = session.originWallSvgX + (svgPt.x - session.startSvgX);
        const targetSvgY = session.originWallSvgY + (svgPt.y - session.startSvgY);
        const { along, height } = unprojectSvgToWallCoords(
          session.target.wall,
          targetSvgX,
          targetSvgY,
          session.lastAlong,
          session.lastHeight,
          roomSize,
          { projector: projectorRef?.current ?? undefined, customLayout }
        );
        session.lastAlong = along;
        session.lastHeight = height;
        onEditorMoveTarget?.(session.target, along, height);
        return true;
      }
      const ptr = clientToCanonCoords(e.clientX, e.clientY);
      onEditorMoveTarget?.(
        session.target,
        ptr.x + session.offsetX,
        ptr.y + session.offsetY
      );
      return true;
    },
    [
      roomSize,
      customLayout,
      projectorRef,
      clientToCanonCoords,
      clientToSvgCoords,
      onEditorMoveTarget,
    ]
  );

  const handleSvgPointerEnd = useCallback((e: React.PointerEvent): boolean => {
    const session = dragRef.current;
    if (!session || session.pointerId !== e.pointerId) return false;
    dragRef.current = null;
    setIsDraggingEditorTarget(false);
    return true;
  }, []);

  return {
    isDraggingEditorTarget,
    handleTargetPointerDown,
    handleSvgPointerMove,
    handleSvgPointerEnd,
  };
}
