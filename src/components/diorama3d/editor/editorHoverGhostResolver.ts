import type { TableSlot } from '../../../types/game';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type {
  FloorSlab,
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
  getActiveFloorBuildLevelY,
  isPointInSlab,
  resolveCanonicalFloorSlabs,
  SCULPT_CELL_SIZE,
  snapPointToCell64,
} from '../../../utils/editor/floorSlabModel';
import { sculptFloorSlabsAtPoint } from '../../../utils/editor/floorSlabSculpt';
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

export const DEFAULT_WALL_STAMP_LENGTH = 220;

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

function resolvePlumbBaseY(x: number, y: number, elevY: number, slabs: readonly FloorSlab[]): number {
  if (elevY <= 12) return 0;
  let best = 0;
  for (const s of slabs) {
    if (s.elevationY >= elevY - 12) continue;
    if (s.elevationY > best && isPointInSlab(x, y, s)) {
      best = s.elevationY;
    }
  }
  return best;
}

/**
 * Pure hover-ghost solver for Room Editor placement brushes:
 * computes live 3D silhouette pose, contextual wall/deck snap, COUNTER_BAR footprint,
 * overlap validity, 64x64 story cell validity, and underlying-slab plumb targets.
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

  const b = getRoomBounds(roomSize, layout);
  const slabs = resolveCanonicalFloorSlabs(extra, {
    leftX: b.canonLeftX,
    rightX: b.canonRightX,
    topY: b.canonTopY,
    botY: b.canonBotY,
  });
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
      extra,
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
      plumbBaseY: resolvePlumbBaseY(snap.canonX, snap.canonY, snap.elevationY, slabs),
      w: halfW * 2,
      d: halfD * 2,
      valid: Boolean((snap.valid || onZone) && free),
      rotation: 0,
      tableCapacity: tableBrush.capacity,
      isCounterBar: isBarBrush,
    };
  }

  if (toolMode === 'PROPS') {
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
      plumbBaseY: resolvePlumbBaseY(cozy.x, cozy.y, cozy.elevationY, slabs),
      w: Math.max(40, ext.halfW * 2),
      d: Math.max(40, ext.halfH * 2),
      valid: free,
      rotation: cozy.rotation,
      propKind: propEntry.baseKind,
      tintHex: cozy.snappedWall ? '#FBBF24' : undefined,
    };
  }

  if (toolMode !== 'BUILD') return null;

  if (buildBrush === 'ADD_ROOM' || buildBrush === 'CARVE_ROOM') {
    const mode: 'ADD' | 'CARVE' = buildBrush === 'CARVE_ROOM' ? 'CARVE' : 'ADD';
    const activeElev =
      typeof surfaceElevY === 'number' ? Math.round(surfaceElevY) : getActiveFloorBuildLevelY();
    const cell = snapPointToCell64(canonX, canonY);
    const dry = sculptFloorSlabsAtPoint({
      slabs,
      canonX,
      canonY,
      elevationY: activeElev,
      mode,
    });
    return {
      visible: true,
      kind: 'CELL',
      x: cell.cx,
      y: cell.cy,
      elevationY: activeElev,
      plumbBaseY: resolvePlumbBaseY(cell.cx, cell.cy, activeElev, slabs),
      w: SCULPT_CELL_SIZE,
      d: SCULPT_CELL_SIZE,
      valid: dry.changed,
      rotation: 0,
      tintHex: mode === 'CARVE' ? '#FB7185' : '#34D399',
    };
  }

  if (buildBrush === 'WINDOW' || buildBrush === 'ARCHWAY') {
    const panels =
      extra.wallPanels !== undefined
        ? extra.wallPanels
        : seedDefaultWallPanels({
            leftX: b.canonLeftX,
            rightX: b.canonRightX,
            topY: b.canonTopY,
            botY: b.canonBotY,
          });
    const openW = buildBrush === 'WINDOW' ? 108 : 104;
    let bestScore = Infinity;
    let snappedX = Math.round(canonX);
    let snappedY = Math.round(canonY);
    let snappedRot = 0;
    let snappedThick = DEFAULT_WALL_THICKNESS;
    let snappedElevY = buildBrush === 'WINDOW' ? 96 : 0;
    let snappedOpenH = buildBrush === 'WINDOW' ? 128 : 180;
    let valid = false;

    for (const panel of panels) {
      const { tx, ty, nx, ny } = resolveWallPanelEndpoints(panel);
      const dx = canonX - panel.x;
      const dy = canonY - panel.y;
      const along = dx * tx + dy * ty;
      const perp = Math.abs(dx * nx + dy * ny);
      if (Math.abs(along) > panel.length * 0.5 - 24 || perp > 72) continue;
      const hitVert =
        typeof surfaceElevY === 'number' &&
        surfaceElevY >= panel.bottomY - 12 &&
        surfaceElevY <= panel.bottomY + panel.height + 12;
      const score = perp + (hitVert ? 0 : 100);
      if (score < bestScore) {
        bestScore = score;
        const maxOffset = Math.max(0, panel.length * 0.5 - 16 - openW * 0.5);
        const rawAlong = snapGrid ? Math.round(along / 16) * 16 : Math.round(along);
        const clampedAlong = Math.max(-maxOffset, Math.min(maxOffset, rawAlong));
        snappedX = Math.round(panel.x + tx * clampedAlong);
        snappedY = Math.round(panel.y + ty * clampedAlong);
        snappedRot = panel.rotationY;
        snappedThick = panel.thickness;
        if (buildBrush === 'ARCHWAY') {
          snappedOpenH = Math.min(panel.height - 24, 180);
          snappedElevY = panel.bottomY;
        } else {
          snappedOpenH = Math.min(panel.height - 84, 128);
          const localY = Math.max(0, (surfaceElevY ?? panel.bottomY + 128) - panel.bottomY);
          const rawSill = Math.round((localY - snappedOpenH * 0.5) / 16) * 16;
          const sillY = Math.max(64, Math.min(Math.max(64, panel.height - snappedOpenH - 24), rawSill));
          snappedElevY = panel.bottomY + sillY;
        }
        valid = true;
      }
    }
    return {
      visible: true,
      kind: 'OPENING',
      openingKind: buildBrush,
      x: snappedX,
      y: snappedY,
      elevationY: snappedElevY,
      w: openW,
      d: snappedThick,
      valid,
      rotation: snappedRot,
      deckElevation: snappedOpenH,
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
      slabs,
      baseElevY: surfaceElevY,
    });
    const spec = getStaircaseStyleSpec(stairStyle);
    return {
      visible: true,
      kind: 'STAIR',
      stairStyleId: stairStyle,
      x: snapped.x,
      y: snapped.y,
      elevationY: snapped.bottomY,
      plumbBaseY: resolvePlumbBaseY(snapped.x, snapped.y, snapped.bottomY, slabs),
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
    const fx = Math.round(canonX / step) * step;
    const fy = Math.round(canonY / step) * step;
    const fElev = Math.round(surfaceElevY ?? 0);
    return {
      visible: true,
      kind: 'RING',
      x: fx,
      y: fy,
      elevationY: fElev,
      plumbBaseY: resolvePlumbBaseY(fx, fy, fElev, slabs),
      w: 24,
      d: 24,
      valid: true,
      rotation: 0,
      tintHex: '#FBBF24',
    };
  }

  if (buildBrush === 'WALL') {
    const step = snapGrid ? 16 : 1;
    const wx = Math.round(canonX / step) * step;
    const wy = Math.round(canonY / step) * step;
    const wElev = Math.max(0, Math.round(surfaceElevY ?? 0));
    return {
      visible: true,
      kind: 'WALL',
      x: wx,
      y: wy,
      elevationY: wElev,
      plumbBaseY: resolvePlumbBaseY(wx, wy, wElev, slabs),
      w: DEFAULT_WALL_STAMP_LENGTH,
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
    buildBrush === 'MEZZ_LOFT'
  ) {
    const step = snapGrid ? 16 : 1;
    const deckElev =
      buildBrush === 'SUNKEN_BAY' ? -24 : buildBrush === 'MEZZ_LOFT' ? 64 : 24;
    return {
      visible: true,
      kind: 'DECK',
      x: Math.round(canonX / step) * step,
      y: Math.round(canonY / step) * step,
      elevationY: 0,
      w: 220,
      d: 150,
      valid: true,
      deckElevation: deckElev,
      deckHasSteps: buildBrush !== 'SUNKEN_BAY',
      deckHasRailing: deckElev >= 64,
    };
  }

  return null;
}
