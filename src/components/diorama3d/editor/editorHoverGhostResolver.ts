import type { TableSlot } from '../../../types/game';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type {
  RoomCustomizationExtra,
  StaircaseStyleId,
} from '../../../utils/roomCustomizationTypes';
import {
  autoSnapStaircaseToFloors,
  getStaircaseStyleSpec,
} from '../../../utils/editor/stairPlacementSolver';
import type { CrossWorldPropEntry } from '../../../utils/editor/crossWorldPropRegistry';
import { buildFloorTopologyContext } from '../../../engine/floorTopology';
import {
  canonPointToCell,
  createCellsFromRoomBounds,
  FREEFORM_CELL_SIZE,
  mutateRoomCells,
} from '../../../utils/editor/freeformRoomGrid';
import {
  getActiveFloorBuildLevelY,
  sculptUpperFloorAtCell,
} from '../../../utils/editor/upperFloorSculpt';
import { resolveCozyPropPlacement } from '../../../utils/editor/cozyContextRules';
import {
  getPropHalfExtents,
  resolveNonOverlappingPosition,
} from '../../../utils/editor/editorOverlapGuard';
import { isPointInsideAnyZone } from '../../../utils/editor/deckRiderSync';
import {
  DEFAULT_WALL_THICKNESS,
  resolveWallPanelEndpoints,
  seedDefaultWallPanels,
} from '../../../utils/editor/wallFixtureAttachment';
import { DioramaRoomSize, getRoomBounds } from '../../diorama2d/dioramaPerspective';
import type {
  BuildBrushKind,
  RoomEditorToolMode,
  TableBrushSpec,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type { EditorGhostPreviewOptions } from './ghostPreview3D';
import { snapCanonPointToEditorSurface } from './surfaceRaycastSnap';

export interface ComputeHoverGhostParams {
  toolMode: RoomEditorToolMode;
  buildBrush: BuildBrushKind;
  tableBrush: TableBrushSpec;
  propEntry: CrossWorldPropEntry;
  stairStyle?: StaircaseStyleId;
  ghostRotation: number;
  roomSize: DioramaRoomSize;
  slots: readonly TableSlot[];
  layout: CustomRoomLayout;
  extra: RoomCustomizationExtra;
  snapGrid: boolean;
  canonX: number;
  canonY: number;
  surfaceElevY?: number;
}

/**
 * Pure hover-ghost solver for Room Editor placement brushes:
 * computes live 3D silhouette pose, contextual wall/deck snap, COUNTER_BAR footprint,
 * overlap validity, and freeform 128x128 sculpt cell manifold validity.
 */
export function computeEditorHoverGhost(
  params: ComputeHoverGhostParams
): EditorGhostPreviewOptions | null {
  const {
    toolMode,
    buildBrush,
    tableBrush,
    propEntry,
    stairStyle = 'stair_w1',
    ghostRotation,
    roomSize,
    slots,
    layout,
    extra,
    snapGrid,
    canonX,
    canonY,
    surfaceElevY,
  } = params;

  const topo = buildFloorTopologyContext(roomSize, extra, null, null, layout);

  if (toolMode === 'TABLES') {
    const isBarBrush = Boolean(tableBrush.isCounterBar || tableBrush.capacity === 8);
    const halfW = isBarBrush
      ? 290
      : tableBrush.capacity >= 6
      ? 94
      : tableBrush.capacity === 4
      ? 84
      : 74;
    const halfD = isBarBrush
      ? 46
      : tableBrush.capacity >= 6
      ? 78
      : tableBrush.capacity === 4
      ? 58
      : 45;
    const snap = snapCanonPointToEditorSurface({
      rawCanonX: canonX,
      rawCanonY: canonY,
      topology: topo,
      snapGrid,
      footprintHalfW: halfW,
      footprintHalfD: halfD,
      elevationOverride: surfaceElevY,
    });
    const onZone = isPointInsideAnyZone(snap.canonX, snap.canonY, extra, 16);
    const free = resolveNonOverlappingPosition({
      desiredX: snap.canonX,
      desiredY: snap.canonY,
      halfW: Math.max(24, halfW - 14),
      halfH: Math.max(20, halfD - 10),
      elevationY: snap.elevationY,
      slots,
      extra,
      roomSize,
      customLayout: layout,
    });
    return {
      visible: true,
      kind: 'TABLE',
      x: snap.canonX,
      y: snap.canonY,
      elevationY: snap.elevationY,
      w: halfW * 2,
      d: halfD * 2,
      valid: Boolean((snap.valid || onZone) && free),
      rotation: 0,
      tableCapacity: tableBrush.capacity,
      tableSeatingStyle: tableBrush.seatingStyle,
      isCounterBar: isBarBrush,
    };
  }

  const isPropsSubBuildBrush =
    toolMode === 'PROPS' &&
    (buildBrush === 'FENCE' ||
      buildBrush === 'WINDOW' ||
      buildBrush === 'ARCHWAY' ||
      buildBrush === 'RAISED_DECK' ||
      buildBrush === 'SUNKEN_BAY' ||
      buildBrush === 'MEZZ_WING' ||
      buildBrush === 'ARCH_WING');

  if (toolMode === 'PROPS' && !isPropsSubBuildBrush) {
    const cozy = resolveCozyPropPlacement({
      kind: propEntry.baseKind,
      rawX: canonX,
      rawY: canonY,
      baseRotation: ghostRotation,
      topology: topo,
      snapGrid,
      elevationOverride: surfaceElevY,
      allowOutsideMainRoom: isPointInsideAnyZone(canonX, canonY, extra, 16),
      wallPanels: extra.wallPanels,
      existingProps: extra.customProps,
    });
    const ext = getPropHalfExtents(propEntry.baseKind, 1, cozy.rotation);
    const free =
      propEntry.baseKind === 'RUG' ||
      Boolean(
        resolveNonOverlappingPosition({
          desiredX: cozy.x,
          desiredY: cozy.y,
          halfW: ext.halfW,
          halfH: ext.halfH,
          elevationY: cozy.elevationY,
          slots,
          extra,
          roomSize,
          customLayout: layout,
        })
      );
    return {
      visible: true,
      kind: 'PROP',
      x: cozy.x,
      y: cozy.y,
      elevationY: cozy.elevationY,
      w: Math.max(40, ext.halfW * 2),
      d: Math.max(40, ext.halfH * 2),
      valid: free,
      rotation: cozy.rotation,
      propKind: propEntry.baseKind,
      tintHex: cozy.snappedWall ? '#FBBF24' : undefined,
    };
  }

  if (toolMode === 'BUILD' || isPropsSubBuildBrush) {
    if (
      buildBrush === 'ADD_ROOM' ||
      buildBrush === 'CARVE_ROOM' ||
      buildBrush === 'FREE_FLOOR'
    ) {
      const mode: 'ADD' | 'CARVE' = buildBrush === 'CARVE_ROOM' ? 'CARVE' : 'ADD';
      const activeElev =
        mode === 'CARVE' && typeof surfaceElevY === 'number' && surfaceElevY > 16
          ? surfaceElevY
          : getActiveFloorBuildLevelY();
      const [col, row] = canonPointToCell(canonX, canonY);
      let valid = true;
      if (Math.abs(activeElev) > 4) {
        const dry = sculptUpperFloorAtCell({
          zones: extra.elevationZones,
          canonX,
          canonY,
          elevationY: activeElev,
          mode,
        });
        valid = dry.changed;
      } else {
        const b = getRoomBounds(roomSize, layout);
        const baseCells =
          extra.roomCells && extra.roomCells.length >= 6
            ? extra.roomCells
            : createCellsFromRoomBounds({
                leftX: b.canonLeftX,
                rightX: b.canonRightX,
                topY: b.canonTopY,
                botY: b.canonBotY,
              });
        valid = mutateRoomCells(baseCells, canonX, canonY, mode).changed;
      }
      return {
        visible: true,
        kind: 'CELL',
        x: (col + 0.5) * FREEFORM_CELL_SIZE,
        y: (row + 0.5) * FREEFORM_CELL_SIZE,
        elevationY: activeElev,
        w: FREEFORM_CELL_SIZE,
        d: FREEFORM_CELL_SIZE,
        valid,
        rotation: 0,
        tintHex: mode === 'CARVE' ? '#F59E0B' : '#34D399',
      };
    }

    if (buildBrush === 'WINDOW' || buildBrush === 'ARCHWAY') {
      const b = getRoomBounds(roomSize, layout);
      const panels =
        extra.wallPanels !== undefined
          ? extra.wallPanels
          : seedDefaultWallPanels({
              leftX: b.canonLeftX,
              rightX: b.canonRightX,
              topY: b.canonTopY,
              botY: b.canonBotY,
            });
      let bestDist = 72;
      let snappedX = Math.round(canonX);
      let snappedY = Math.round(canonY);
      let snappedRot = 0;
      let snappedThick = DEFAULT_WALL_THICKNESS;
      let valid = false;
      for (const panel of panels) {
        const { tx, ty, nx, ny } = resolveWallPanelEndpoints(panel);
        const dx = canonX - panel.x;
        const dy = canonY - panel.y;
        const along = dx * tx + dy * ty;
        const perp = Math.abs(dx * nx + dy * ny);
        if (Math.abs(along) <= panel.length * 0.5 - 24 && perp <= bestDist) {
          bestDist = perp;
          const clampedAlong = snapGrid ? Math.round(along / 16) * 16 : Math.round(along);
          snappedX = Math.round(panel.x + tx * clampedAlong);
          snappedY = Math.round(panel.y + ty * clampedAlong);
          snappedRot = panel.rotationY;
          snappedThick = panel.thickness;
          valid = true;
        }
      }
      return {
        visible: true,
        kind: 'OPENING',
        openingKind: buildBrush,
        x: snappedX,
        y: snappedY,
        elevationY: buildBrush === 'WINDOW' ? 128 : 0,
        w: buildBrush === 'WINDOW' ? 108 : 104,
        d: snappedThick,
        valid,
        rotation: snappedRot,
        deckElevation: buildBrush === 'WINDOW' ? 128 : 180,
        tintHex: valid ? '#FDE68A' : undefined,
      };
    }

    if (buildBrush === 'STAIR') {
      const step = snapGrid ? 16 : 1;
      const sx = Math.round(canonX / step) * step;
      const sy = Math.round(canonY / step) * step;
      const snapped = autoSnapStaircaseToFloors({
        x: sx,
        y: sy,
        rotationY: ghostRotation,
        zones: extra.elevationZones,
      });
      const spec = getStaircaseStyleSpec(stairStyle);
      return {
        visible: true,
        kind: 'STAIR',
        stairStyleId: stairStyle,
        x: snapped.x,
        y: snapped.y,
        elevationY: snapped.bottomY,
        w: 96,
        d: snapped.run,
        valid: true,
        rotation: -snapped.rotationY,
        deckElevation: Math.max(48, snapped.topY - snapped.bottomY),
        tintHex: spec.railHex,
      };
    }

    if (buildBrush === 'FENCE') {
      const step = snapGrid ? 16 : 1;
      return {
        visible: true,
        kind: 'RING',
        x: Math.round(canonX / step) * step,
        y: Math.round(canonY / step) * step,
        elevationY: surfaceElevY ?? 0,
        w: 22,
        d: 22,
        valid: true,
        rotation: 0,
        tintHex: '#FBBF24',
      };
    }

    if (buildBrush === 'WALL') {
      const step = snapGrid ? 16 : 1;
      return {
        visible: true,
        kind: 'WALL',
        x: Math.round(canonX / step) * step,
        y: Math.round(canonY / step) * step,
        elevationY: 0,
        w: 220,
        d: DEFAULT_WALL_THICKNESS,
        valid: true,
        rotation: 0,
        deckElevation: 360,
        deckHasSteps: false,
        deckHasRailing: false,
        tintHex: '#F59E0B',
      };
    }

    if (
      buildBrush === 'RAISED_DECK' ||
      buildBrush === 'SUNKEN_BAY' ||
      buildBrush === 'MEZZ_WING' ||
      buildBrush === 'ARCH_WING'
    ) {
      const step = snapGrid ? 16 : 1;
      const deckElev =
        buildBrush === 'SUNKEN_BAY'
          ? -24
          : buildBrush === 'MEZZ_WING'
          ? 64
          : buildBrush === 'ARCH_WING'
          ? 0
          : 28;
      return {
        visible: true,
        kind: buildBrush === 'MEZZ_WING' || buildBrush === 'ARCH_WING' ? 'WING' : 'DECK',
        x: Math.round(canonX / step) * step,
        y: Math.round(canonY / step) * step,
        elevationY: 0,
        w: 220,
        d: 150,
        valid: true,
        deckElevation: deckElev,
        deckHasSteps: deckElev !== 0,
        deckHasRailing: deckElev > 0,
      };
    }
  }

  return null;
}
