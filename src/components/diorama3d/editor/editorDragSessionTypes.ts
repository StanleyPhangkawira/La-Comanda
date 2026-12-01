import React from 'react';
import type { TableSlot } from '../../../types/game';
import type { TableStretchTarget } from '../../../utils/editor/counterBarEditorOps';
import type {
  CustomRoomLayout,
  RoomEditorTarget,
  WallSide,
} from '../../../utils/customRoomLayout';
import type {
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../../../utils/roomCustomizationTypes';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import type { Diorama2DThemeId } from '../../diorama2d/diorama2dThemes';
import type { ResolvedHandleTarget } from './editorManipulatorHoverSolver';
import type * as THREE from 'three';
import type {
  DioramaRoomSize,
  FloorProjectorDelegate,
} from '../../diorama2d/dioramaPerspective';
import type {
  BuildBrushKind,
  EditorDragGuides,
  EditorPaintDeckRect,
  RoomEditorToolMode,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type {
  ThreeEditorPickResult,
  ThreeEditorWallHit,
} from './threeEditorRaycaster';
import type { EditorSurfaceSnapResult } from './surfaceRaycastSnap';

export interface LiveDeckStartPayload {
  x: number;
  y: number;
  w: number;
  d: number;
  elevationOverride?: number;
  anchorWall?: WallSide | null;
}

export interface LiveDeckResizePayload {
  zoneId: string;
  x: number;
  y: number;
  w: number;
  d: number;
  commit: boolean;
}

export interface UseWorld1EditorDragOptions {
  tableEditorMode: boolean;
  allowOrbitInspect: boolean;
  worldNumber?: number;
  bonusThemeId?: Diorama2DThemeId | null;
  isDecorUpgraded?: boolean;
  isExperimental?: boolean;
  roomSize?: DioramaRoomSize;
  customLayout?: CustomRoomLayout | null;
  slots?: TableSlot[];
  customizationExtra?: RoomCustomizationExtra | null;
  editorSnapGrid?: boolean;
  editorToolMode?: RoomEditorToolMode;
  activeBuildBrush?: BuildBrushKind;
  editorInteractionStore?: RoomEditorInteractionStore;
  projectorRef?: React.RefObject<FloorProjectorDelegate | null>;
  getActiveCameraAndRectRef?: React.RefObject<
    (() => { camera: THREE.Camera; rect: DOMRect } | null) | null
  >;
  pickEditorTargetAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number, opts?: { allowWallPanels?: boolean }) => ThreeEditorPickResult | null) | null
  >;
  raycastSurfaceAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number, snapGrid: boolean) => EditorSurfaceSnapResult | null) | null
  >;
  raycastWallAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number) => ThreeEditorWallHit | null) | null
  >;
  raycastPlaneAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number, elevationY: number) => { x: number; y: number } | null) | null
  >;
  clientToCanonCoords: (clientX: number, clientY: number) => { x: number; y: number };
  clientToSvgCoords?: (clientX: number, clientY: number) => { x: number; y: number };
  onStartUnifiedHandleDrag?: (e: React.PointerEvent, handle: ResolvedHandleTarget) => boolean;
  onEditorUpdateDeckGeom?: (
    zoneId: string,
    patch: Partial<Pick<RoomElevationZone, 'x' | 'y' | 'w' | 'd' | 'elevation'>>,
    opts?: { coalesceUndo?: boolean; prevElevation?: number }
  ) => void;
  onEditorSelectTarget?: (target: RoomEditorTarget | null) => void;
  onEditorTargetTap?: (target: RoomEditorTarget, clientX: number, clientY: number) => void;
  onEditorTargetContextMenu?: (target: RoomEditorTarget, clientX: number, clientY: number) => void;
  editorSelection?: RoomEditorTarget | null;
  onEditorHoverTarget?: (
    target: RoomEditorTarget | null,
    label: string | null,
    clientX?: number,
    clientY?: number
  ) => void;
  onEditorMoveTarget?: (
    target: RoomEditorTarget,
    nextX: number,
    nextY: number,
    opts?: { freeform?: boolean; isInitialDrag?: boolean; surfaceElevationY?: number }
  ) => void;
  onEditorTossTarget?: (target: RoomEditorTarget, rawX: number, rawY: number) => void;
  onEditorStretchTable?: (slotIndex: number, target: TableStretchTarget) => number | void;
  onEditorDragUndoGroupChange?: (active: boolean) => void;
  onEditorFloorHover?: (
    canonX: number,
    canonY: number,
    clientX: number,
    clientY: number,
    surfaceElevY?: number
  ) => void;
  onEditorFloorLeave?: () => void;
  onEditorBrushTapFloor?: (
    canonX: number,
    canonY: number,
    surfaceElevY?: number,
    clientX?: number,
    clientY?: number
  ) => { target: RoomEditorTarget; originX: number; originY: number } | void;
  onEditorBrushTapTarget?: (
    target: RoomEditorTarget,
    canonX: number,
    canonY: number
  ) => void;
  onEditorPaintDeckUpdate?: (rect: EditorPaintDeckRect | null, commit: boolean) => void;
  onEditorLiveDeckStart?: (payload: LiveDeckStartPayload) => string | null;
  onEditorLiveDeckResize?: (payload: LiveDeckResizePayload) => void;
  onEditorSculptRoomCell?: (
    canonX: number,
    canonY: number,
    mode: 'ADD' | 'CARVE',
    coalesceUndo: boolean,
    elevationY?: number
  ) => boolean;
  onEditorDragGuidesChange?: (guides: EditorDragGuides | null) => void;
}

export interface EditorDragSession {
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
  dragPlaneY?: number;
  // Vertical Shift-lift state for Raised Decks & Wall Panels
  shiftVerticalActive?: boolean;
  verticalPlane?: THREE.Plane;
  verticalGrabWorld?: THREE.Vector3;
  verticalStartElev?: number;
  verticalLastElev?: number;
}

export interface StretchTableSession {
  kind: 'STRETCH_TABLE';
  pointerId: number;
  slotIndex: number;
  startClientX: number;
  ladder: readonly TableStretchTarget[];
  startStep: number;
  lastStep: number;
}

export interface PaintDeckSession {
  kind: 'PAINT_DECK';
  pointerId: number;
  startX: number;
  startY: number;
  currX: number;
  currY: number;
  liveZoneId?: string | null;
  anchorWall?: WallSide | null;
  elevationY: number;
  roomLeftX: number;
  roomRightX: number;
  roomTopY: number;
  roomBotY: number;
}

/** Computes live deck center + size during press-drag (supports wall-anchored loft extrusion). */
export function computeLiveDeckDragRect(session: PaintDeckSession): {
  x: number;
  y: number;
  w: number;
  d: number;
} {
  const { startX, startY, currX, currY, anchorWall, roomLeftX, roomRightX, roomTopY, roomBotY } =
    session;
  const rawW = Math.abs(currX - startX);
  const rawD = Math.abs(currY - startY);
  const isTap = rawW < 22 && rawD < 22;

  if (anchorWall === 'back') {
    const w = isTap ? 240 : Math.max(120, Math.round(rawW * 2));
    const d = isTap ? 160 : Math.max(104, Math.round(Math.max(0, currY - roomTopY)));
    const cx = Math.max(roomLeftX + w * 0.5, Math.min(roomRightX - w * 0.5, Math.round(startX)));
    return { x: cx, y: Math.round(roomTopY + d * 0.5), w, d };
  }
  if (anchorWall === 'left') {
    const w = isTap ? 180 : Math.max(104, Math.round(Math.max(0, currX - roomLeftX)));
    const d = isTap ? 220 : Math.max(120, Math.round(rawD * 2));
    const cy = Math.max(roomTopY + d * 0.5, Math.min(roomBotY - d * 0.5, Math.round(startY)));
    return { x: Math.round(roomLeftX + w * 0.5), y: cy, w, d };
  }
  if (anchorWall === 'right') {
    const w = isTap ? 180 : Math.max(104, Math.round(Math.max(0, roomRightX - currX)));
    const d = isTap ? 220 : Math.max(120, Math.round(rawD * 2));
    const cy = Math.max(roomTopY + d * 0.5, Math.min(roomBotY - d * 0.5, Math.round(startY)));
    return { x: Math.round(roomRightX - w * 0.5), y: cy, w, d };
  }

  const w = isTap ? 220 : Math.max(112, Math.round(rawW));
  const d = isTap ? 150 : Math.max(96, Math.round(rawD));
  const cx = isTap ? Math.round(startX) : Math.round((startX + currX) * 0.5);
  const cy = isTap ? Math.round(startY) : Math.round((startY + currY) * 0.5);
  return { x: cx, y: cy, w, d };
}

export interface SweepBrushSession {
  kind: 'SWEEP_BRUSH';
  pointerId: number;
  mode: 'PAINT' | 'ERASE';
  visitedKeys: Set<string>;
}

export type ActivePointerSession =
  | EditorDragSession
  | StretchTableSession
  | PaintDeckSession
  | SweepBrushSession;

export const STANDARD_STRETCH_LADDER: readonly TableStretchTarget[] = [
  { variant: 'STANDARD', capacity: 2 },
  { variant: 'STANDARD', capacity: 4 },
  { variant: 'STANDARD', capacity: 6 },
  { variant: 'COUNTER_BAR', seats: 7 },
  { variant: 'COUNTER_BAR', seats: 8 },
];

export const COUNTER_BAR_STRETCH_LADDER: readonly TableStretchTarget[] = [
  { variant: 'STANDARD', capacity: 2 },
  { variant: 'STANDARD', capacity: 4 },
  { variant: 'COUNTER_BAR', seats: 4 },
  { variant: 'COUNTER_BAR', seats: 5 },
  { variant: 'COUNTER_BAR', seats: 6 },
  { variant: 'COUNTER_BAR', seats: 7 },
  { variant: 'COUNTER_BAR', seats: 8 },
];
