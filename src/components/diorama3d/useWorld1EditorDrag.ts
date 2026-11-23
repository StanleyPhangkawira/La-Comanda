import React, { useCallback, useRef, useState } from 'react';
import { TableSlot } from '../../types/game';
import { isCounterBarSlot } from '../../engine/counterBarLogic';
import type { TableStretchTarget } from '../../utils/editor/counterBarEditorOps';
import { CustomRoomLayout, RoomEditorTarget } from '../../utils/customRoomLayout';
import { RoomCustomizationExtra } from '../../utils/roomCustomizationTypes';
import {
  DioramaRoomSize,
  FloorProjectorDelegate,
  getRoomBounds,
  projectFloorAtHeight,
} from '../diorama2d/dioramaPerspective';
import {
  BuildBrushKind,
  EditorDragGuides,
  EditorPaintDeckRect,
  RoomEditorToolMode,
} from '../diorama2d/viewer/editor/editorToolTypes';
import { unprojectSvgToWallCoords } from './world1DecorZoneSync';
import { evaluateEditorDragGuides } from './editor/editorDragSnapMath';

export interface UseWorld1EditorDragOptions {
  tableEditorMode: boolean;
  allowOrbitInspect: boolean;
  roomSize?: DioramaRoomSize;
  customLayout?: CustomRoomLayout | null;
  slots?: TableSlot[];
  customizationExtra?: RoomCustomizationExtra | null;
  editorToolMode?: RoomEditorToolMode;
  activeBuildBrush?: BuildBrushKind;
  projectorRef?: React.RefObject<FloorProjectorDelegate | null>;
  clientToCanonCoords: (clientX: number, clientY: number) => { x: number; y: number };
  clientToSvgCoords?: (clientX: number, clientY: number) => { x: number; y: number };
  onEditorSelectTarget?: (target: RoomEditorTarget | null) => void;
  onEditorTargetTap?: (target: RoomEditorTarget, clientX: number, clientY: number) => void;
  onEditorMoveTarget?: (
    target: RoomEditorTarget,
    nextX: number,
    nextY: number,
    opts?: { freeform?: boolean; isInitialDrag?: boolean }
  ) => void;
  onEditorTossTarget?: (target: RoomEditorTarget, rawX: number, rawY: number) => void;
  onEditorStretchTable?: (slotIndex: number, target: TableStretchTarget) => void;
  onEditorFloorHover?: (canonX: number, canonY: number, clientX: number, clientY: number) => void;
  onEditorFloorLeave?: () => void;
  onEditorBrushTapFloor?: (canonX: number, canonY: number) => void;
  onEditorBrushTapTarget?: (
    target: RoomEditorTarget,
    canonX: number,
    canonY: number
  ) => void;
  onEditorPaintDeckUpdate?: (rect: EditorPaintDeckRect | null, commit: boolean) => void;
  onEditorDragGuidesChange?: (guides: EditorDragGuides | null) => void;
}

interface EditorDragSession {
  kind: 'TARGET';
  pointerId: number;
  target: RoomEditorTarget;
  offsetX: number;
  offsetY: number;
  startClientX: number;
  startClientY: number;
  startSvgX: number;
  startSvgY: number;
  originWallSvgX: number;
  originWallSvgY: number;
  lastAlong: number;
  lastHeight: number;
  lastRawX: number;
  lastRawY: number;
  didDrag: boolean;
  isTossReady: boolean;
}

interface StretchTableSession {
  kind: 'STRETCH_TABLE';
  pointerId: number;
  slotIndex: number;
  startClientX: number;
  ladder: readonly TableStretchTarget[];
  startStep: number;
  lastStep: number;
}

const STANDARD_STRETCH_LADDER: readonly TableStretchTarget[] = [
  { variant: 'STANDARD', capacity: 2 },
  { variant: 'STANDARD', capacity: 4 },
  { variant: 'STANDARD', capacity: 6 },
  { variant: 'COUNTER_BAR', seats: 7 },
  { variant: 'COUNTER_BAR', seats: 8 },
];

const COUNTER_BAR_STRETCH_LADDER: readonly TableStretchTarget[] = [
  { variant: 'STANDARD', capacity: 2 },
  { variant: 'STANDARD', capacity: 4 },
  { variant: 'COUNTER_BAR', seats: 4 },
  { variant: 'COUNTER_BAR', seats: 5 },
  { variant: 'COUNTER_BAR', seats: 6 },
  { variant: 'COUNTER_BAR', seats: 7 },
  { variant: 'COUNTER_BAR', seats: 8 },
];

interface PaintDeckSession {
  kind: 'PAINT_DECK';
  pointerId: number;
  startX: number;
  startY: number;
  currX: number;
  currY: number;
}

type ActivePointerSession = EditorDragSession | StretchTableSession | PaintDeckSession;

/**
 * Unified Tiny Glade-inspired direct-manipulation controller for the 3D Room Editor:
 * - Tap (<6px travel) opens the diegetic radial petal menu; drag moves smoothly at 60fps
 * - Hold Shift during drag for freeform placement (disables grid & alignment snap)
 * - Soft chalk alignment snap lines + coral walkway pinch warning
 * - Drag any prop, deck, or non-final table past the perimeter to toss-delete
 * - Hover-only seat-stretch orb drags smoothly between 2p <-> 4p <-> 6p
 * - Floor brush painting for Decks/Wings, Tables, Props, Paint, Clone, and Erase
 */
export function useWorld1EditorDrag({
  tableEditorMode,
  roomSize = 'STANDARD',
  customLayout = null,
  slots = [],
  customizationExtra = null,
  editorToolMode = 'MOVE',
  activeBuildBrush = 'WALL_PULL',
  projectorRef,
  clientToCanonCoords,
  clientToSvgCoords,
  onEditorSelectTarget,
  onEditorTargetTap,
  onEditorMoveTarget,
  onEditorTossTarget,
  onEditorStretchTable,
  onEditorFloorHover,
  onEditorFloorLeave,
  onEditorBrushTapFloor,
  onEditorBrushTapTarget,
  onEditorPaintDeckUpdate,
  onEditorDragGuidesChange,
}: UseWorld1EditorDragOptions) {
  const sessionRef = useRef<ActivePointerSession | null>(null);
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

      // In PAINT, CLONE, or ERASE mode, tapping an object applies the brush directly
      if (
        editorToolMode === 'PAINT' ||
        editorToolMode === 'CLONE' ||
        editorToolMode === 'ERASE'
      ) {
        onEditorBrushTapTarget?.(target, originX, originY);
        return;
      }

      const ptr = clientToCanonCoords(e.clientX, e.clientY);
      const svgPt = clientToSvgCoords
        ? clientToSvgCoords(e.clientX, e.clientY)
        : { x: e.clientX, y: e.clientY };

      let originWallSvgX = svgPt.x;
      let originWallSvgY = svgPt.y;
      if (target.kind === 'WALL_ITEM') {
        const b = getRoomBounds(roomSize, customLayout);
        const env = { projector: projectorRef?.current ?? undefined, customLayout };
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

      sessionRef.current = {
        kind: 'TARGET',
        pointerId: e.pointerId,
        target,
        offsetX: originX - ptr.x,
        offsetY: originY - ptr.y,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startSvgX: svgPt.x,
        startSvgY: svgPt.y,
        originWallSvgX,
        originWallSvgY,
        lastAlong: originX,
        lastHeight: originY,
        lastRawX: originX,
        lastRawY: originY,
        didDrag: false,
        isTossReady: false,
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
      editorToolMode,
      roomSize,
      customLayout,
      projectorRef,
      clientToCanonCoords,
      clientToSvgCoords,
      onEditorBrushTapTarget,
    ]
  );

  const handleStretchTableStart = useCallback(
    (
      e: React.PointerEvent,
      slotIndex: number,
      _originX: number,
      _originY: number,
      currentCapacity: number
    ) => {
      if (!tableEditorMode) return;
      e.stopPropagation();
      e.preventDefault();
      const targetSlot = slots[slotIndex];
      const isBar = isCounterBarSlot(targetSlot);
      const ladder = isBar ? COUNTER_BAR_STRETCH_LADDER : STANDARD_STRETCH_LADDER;
      const startStep = isBar
        ? Math.max(2, Math.min(ladder.length - 1, 2 + (currentCapacity - 4)))
        : currentCapacity >= 6
        ? 2
        : currentCapacity >= 4
        ? 1
        : 0;
      sessionRef.current = {
        kind: 'STRETCH_TABLE',
        pointerId: e.pointerId,
        slotIndex,
        startClientX: e.clientX,
        ladder,
        startStep,
        lastStep: startStep,
      };
      setIsDraggingEditorTarget(true);
      try {
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture errors
      }
    },
    [tableEditorMode, slots]
  );

  const handleFloorPointerDown = useCallback(
    (e: React.PointerEvent): boolean => {
      if (!tableEditorMode || e.button !== 0) return false;
      const ptr = clientToCanonCoords(e.clientX, e.clientY);

      if (editorToolMode === 'TABLES' || editorToolMode === 'PROPS' || editorToolMode === 'PAINT') {
        e.stopPropagation();
        onEditorBrushTapFloor?.(ptr.x, ptr.y);
        return true;
      }

      if (editorToolMode === 'BUILD' && activeBuildBrush !== 'WALL_PULL') {
        e.stopPropagation();
        sessionRef.current = {
          kind: 'PAINT_DECK',
          pointerId: e.pointerId,
          startX: ptr.x,
          startY: ptr.y,
          currX: ptr.x,
          currY: ptr.y,
        };
        setIsDraggingEditorTarget(true);
        onEditorPaintDeckUpdate?.(
          { startX: ptr.x, startY: ptr.y, currX: ptr.x, currY: ptr.y },
          false
        );
        return true;
      }

      return false;
    },
    [
      tableEditorMode,
      editorToolMode,
      activeBuildBrush,
      clientToCanonCoords,
      onEditorBrushTapFloor,
      onEditorPaintDeckUpdate,
    ]
  );

  const handleSvgPointerMove = useCallback(
    (e: React.PointerEvent): boolean => {
      const session = sessionRef.current;

      if (!session) {
        if (tableEditorMode) {
          const ptr = clientToCanonCoords(e.clientX, e.clientY);
          onEditorFloorHover?.(ptr.x, ptr.y, e.clientX, e.clientY);
        }
        return false;
      }

      if (session.pointerId !== e.pointerId) return false;

      if (session.kind === 'STRETCH_TABLE') {
        const dx = e.clientX - session.startClientX;
        const deltaSteps = Math.round(dx / 30);
        const nextStep = Math.max(
          0,
          Math.min(session.ladder.length - 1, session.startStep + deltaSteps)
        );
        if (nextStep !== session.lastStep) {
          session.lastStep = nextStep;
          onEditorStretchTable?.(session.slotIndex, session.ladder[nextStep]);
        }
        return true;
      }

      if (session.kind === 'PAINT_DECK') {
        const ptr = clientToCanonCoords(e.clientX, e.clientY);
        session.currX = ptr.x;
        session.currY = ptr.y;
        onEditorPaintDeckUpdate?.(
          {
            startX: session.startX,
            startY: session.startY,
            currX: ptr.x,
            currY: ptr.y,
          },
          false
        );
        return true;
      }

      // TARGET drag
      const travel = Math.hypot(
        e.clientX - session.startClientX,
        e.clientY - session.startClientY
      );
      if (!session.didDrag && travel < 6) {
        return true;
      }
      const isInitialDrag = !session.didDrag;
      if (isInitialDrag) {
        session.didDrag = true;
        onEditorSelectTarget?.(null); // hide radial petals cleanly while dragging
      }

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
        onEditorMoveTarget?.(session.target, along, height, {
          freeform: e.shiftKey,
          isInitialDrag,
        });
        return true;
      }

      const ptr = clientToCanonCoords(e.clientX, e.clientY);
      const rawX = ptr.x + session.offsetX;
      const rawY = ptr.y + session.offsetY;
      session.lastRawX = rawX;
      session.lastRawY = rawY;

      const evalRes = evaluateEditorDragGuides({
        target: session.target,
        rawX,
        rawY,
        slots,
        extra: customizationExtra,
        roomSize,
        customLayout,
        freeform: e.shiftKey,
      });
      session.isTossReady = evalRes.isTossReady;
      onEditorDragGuidesChange?.(evalRes.guides);

      onEditorMoveTarget?.(session.target, evalRes.snappedX, evalRes.snappedY, {
        freeform: e.shiftKey,
        isInitialDrag,
      });
      return true;
    },
    [
      tableEditorMode,
      roomSize,
      customLayout,
      slots,
      customizationExtra,
      projectorRef,
      clientToCanonCoords,
      clientToSvgCoords,
      onEditorFloorHover,
      onEditorStretchTable,
      onEditorPaintDeckUpdate,
      onEditorSelectTarget,
      onEditorDragGuidesChange,
      onEditorMoveTarget,
    ]
  );

  const handleSvgPointerEnd = useCallback(
    (e: React.PointerEvent): boolean => {
      const session = sessionRef.current;
      if (!session || session.pointerId !== e.pointerId) return false;
      sessionRef.current = null;
      setIsDraggingEditorTarget(false);
      onEditorDragGuidesChange?.(null);

      if (session.kind === 'PAINT_DECK') {
        onEditorPaintDeckUpdate?.(
          {
            startX: session.startX,
            startY: session.startY,
            currX: session.currX,
            currY: session.currY,
          },
          true
        );
        return true;
      }

      if (session.kind === 'TARGET') {
        if (!session.didDrag) {
          onEditorSelectTarget?.(session.target);
          onEditorTargetTap?.(session.target, e.clientX, e.clientY);
        } else if (session.isTossReady) {
          onEditorTossTarget?.(session.target, session.lastRawX, session.lastRawY);
        }
        return true;
      }

      return true;
    },
    [
      onEditorDragGuidesChange,
      onEditorPaintDeckUpdate,
      onEditorSelectTarget,
      onEditorTargetTap,
      onEditorTossTarget,
    ]
  );

  const handleSvgPointerLeave = useCallback(() => {
    if (!sessionRef.current) {
      onEditorFloorLeave?.();
    }
  }, [onEditorFloorLeave]);

  return {
    isDraggingEditorTarget,
    handleTargetPointerDown,
    handleStretchTableStart,
    handleFloorPointerDown,
    handleSvgPointerMove,
    handleSvgPointerEnd,
    handleSvgPointerLeave,
  };
}
