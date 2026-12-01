import type { FloorTopologyContext } from '../../engine/floorTopology';
import { getFloorElevationAt, isPointInsidePolygon } from '../../engine/floorTopology';
import { clampPointInsideContour } from '../tableEditorBounds';
import type {
  DeckSupportStyle,
  FloorSlabKind,
  FloorSlabSupportStyle,
  PlaceablePropKind,
  RoomCustomProp,
  RoomElevationZone,
  RoomWallPanel,
} from '../roomCustomizationTypes';
import type { WallSide } from '../customRoomLayout';
import {
  computeDeckEdgeFusion,
  DeckBridgeStair,
  detectDeckCustomWallContacts,
  EdgeIntervalGap,
} from './deckFusionSolver';
import { isPointInSlab } from './floorSlabModel';
import { computePolygonBounds } from './polygonBoolean2d';
import { resolveWallPanelEndpoints } from './wallFixtureAttachment';

export type { DeckBridgeStair, EdgeIntervalGap } from './deckFusionSolver';

export interface CozyPropPlacementResult {
  x: number;
  y: number;
  elevationY: number;
  rotation: number;
  snappedWall: WallSide | 'panel' | null;
  chainedPropId?: string | null;
}

export interface AutoJoinedDeckEdges {
  suppressBack: boolean;
  suppressLeft: boolean;
  suppressRight: boolean;
  suppressSteps: boolean;
}

export type DeckTierState = 'SUNKEN' | 'STAGE' | 'TERRACE' | 'LOFT';
export type DeckEdgeSide = 'front' | 'back' | 'left' | 'right';

export interface SmartDeckRoomBounds {
  leftX: number;
  rightX: number;
  topY: number;
  botY: number;
}

export interface SmartDeckContext {
  tierState: DeckTierState;
  resolvedSupport: 'SOLID' | 'SUPPORTS';
  walkableUnderneath: boolean;
  touchingWalls: { back: boolean; left: boolean; right: boolean };
  joinedEdges: AutoJoinedDeckEdges;
  fullSuppressEdges: Record<DeckEdgeSide, boolean>;
  openEdgeIntervals: Record<DeckEdgeSide, EdgeIntervalGap[]>;
  bridgeStairs: DeckBridgeStair[];
  suppressBackRailing: boolean;
  suppressLeftRailing: boolean;
  suppressRightRailing: boolean;
  suppressFrontRailing: boolean;
  stairSide: DeckEdgeSide | null;
  hasWallBrackets: boolean;
}

/** Height threshold above which AUTO support switches to open walkable columns/beams. */
export const LOFT_SUPPORT_MIN_HEIGHT = 112;

export function isDeckWalkableUnderneath(
  zone: Pick<RoomElevationZone, 'elevation' | 'isFreeFloor'> & {
    supportStyle?: DeckSupportStyle | FloorSlabSupportStyle;
    kind?: FloorSlabKind;
  }
): boolean {
  if (zone.elevation < 48) return false;
  if (zone.supportStyle === 'FLOATING') return true;
  if (zone.kind === 'UPPER' || zone.isFreeFloor) {
    return zone.elevation >= 64;
  }
  if (zone.elevation < LOFT_SUPPORT_MIN_HEIGHT) return false;
  const style = zone.supportStyle ?? 'AUTO';
  return style === 'SUPPORTS' || style === 'AUTO';
}

const WALL_SNAP_THRESHOLD = 36;

const DIRECTIONAL_WALL_PROPS = new Set<PlaceablePropKind>([
  'PARTITION',
  'LOUNGE_SOFA',
  'AQUARIUM_TANK',
]);

const WALL_FLUSH_OFFSET: Record<PlaceablePropKind, number> = {
  AQUARIUM_TANK: 46,
  LOUNGE_SOFA: 36,
  PARTITION: 20,
  PLANTER: 30,
  LAMP_POST: 24,
  RUG: 56,
};

/**
 * Tiny Glade-inspired context rule for prop placement & dragging:
 * - Seats props cleanly onto raised decks, slabs & sunken pits at exact elevation
 * - Honors sculpted `contour` + `holes` + detached `1F` islands
 * - Snaps directional props flush against room walls or custom wall panels
 */
export function resolveCozyPropPlacement(params: {
  kind: PlaceablePropKind;
  rawX: number;
  rawY: number;
  baseRotation: number;
  topology: FloorTopologyContext;
  snapGrid: boolean;
  freeform?: boolean;
  elevationOverride?: number;
  allowOutsideMainRoom?: boolean;
  wallPanels?: readonly RoomWallPanel[];
  existingProps?: readonly RoomCustomProp[];
  ignorePropId?: string;
}): CozyPropPlacementResult {
  const {
    kind,
    rawX,
    rawY,
    baseRotation,
    topology,
    snapGrid,
    freeform = false,
    elevationOverride,
    allowOutsideMainRoom = false,
    wallPanels,
    existingProps,
    ignorePropId,
  } = params;

  const step = snapGrid && !freeform ? 16 : 1;
  const snapCoord = (v: number) => (step > 1 ? Math.round(v / step) * step : Math.round(v));

  let x = allowOutsideMainRoom
    ? snapCoord(rawX)
    : Math.max(topology.leftX + 18, Math.min(topology.rightX - 18, snapCoord(rawX)));
  let y = allowOutsideMainRoom
    ? snapCoord(rawY)
    : Math.max(topology.topY + 18, Math.min(topology.botY - 18, snapCoord(rawY)));

  if (!allowOutsideMainRoom) {
    if (topology.groundSlabs && topology.groundSlabs.length > 0) {
      if (!topology.groundSlabs.some((gs) => isPointInSlab(x, y, gs))) {
        let bestDist = Infinity;
        let bestPt = { x, y };
        for (const gs of topology.groundSlabs) {
          const clamped = clampPointInsideContour(x, y, gs.contour, 22, gs.holes);
          const d = Math.hypot(clamped.x - x, clamped.y - y);
          if (d < bestDist) {
            bestDist = d;
            bestPt = clamped;
          }
        }
        x = bestPt.x;
        y = bestPt.y;
      }
    } else if (topology.contour.length >= 4 && !isPointInsidePolygon(x, y, topology.contour)) {
      const clamped = clampPointInsideContour(x, y, topology.contour, 22, topology.holes);
      x = clamped.x;
      y = clamped.y;
    }
  }

  let rotation = baseRotation;
  let snappedWall: WallSide | 'panel' | null = null;
  let chainedPropId: string | null = null;

  if (!freeform && kind !== 'RUG') {
    const flush = WALL_FLUSH_OFFSET[kind] ?? 28;
    if (!allowOutsideMainRoom) {
      const distBack = y - topology.topY;
      const distLeft = x - topology.leftX;
      const distRight = topology.rightX - x;
      const hasContour = topology.contour.length >= 4;
      const insideOrNoContour = (px: number, py: number) =>
        topology.groundSlabs && topology.groundSlabs.length > 0
          ? topology.groundSlabs.some((gs) => isPointInSlab(px, py, gs))
          : !hasContour || isPointInsidePolygon(px, py, topology.contour);

      const minDist = Math.min(distBack, distLeft, distRight);
      if (minDist <= WALL_SNAP_THRESHOLD) {
        if (minDist === distBack && insideOrNoContour(x, Math.round(topology.topY + flush))) {
          snappedWall = 'back';
          y = Math.round(topology.topY + flush);
          if (DIRECTIONAL_WALL_PROPS.has(kind)) rotation = 0;
        } else if (minDist === distLeft && insideOrNoContour(Math.round(topology.leftX + flush), y)) {
          snappedWall = 'left';
          x = Math.round(topology.leftX + flush);
          if (DIRECTIONAL_WALL_PROPS.has(kind)) rotation = +(Math.PI / 2).toFixed(3);
        } else if (insideOrNoContour(Math.round(topology.rightX - flush), y)) {
          snappedWall = 'right';
          x = Math.round(topology.rightX - flush);
          if (DIRECTIONAL_WALL_PROPS.has(kind)) rotation = +(-Math.PI / 2).toFixed(3);
        }
      }
    }

    if (!snappedWall && wallPanels && wallPanels.length > 0) {
      let bestDist = WALL_SNAP_THRESHOLD;
      for (const panel of wallPanels) {
        const { tx, ty, nx, ny } = resolveWallPanelEndpoints(panel);
        const dx = x - panel.x;
        const dy = y - panel.y;
        const along = dx * tx + dy * ty;
        if (Math.abs(along) > panel.length * 0.5 - 12) continue;
        const signedPerp = dx * nx + dy * ny;
        const absPerp = Math.abs(signedPerp) - panel.thickness * 0.5;
        if (absPerp >= -8 && absPerp <= bestDist) {
          bestDist = absPerp;
          const sideSign = signedPerp >= 0 ? 1 : -1;
          const offset = panel.thickness * 0.5 + flush;
          x = Math.round(panel.x + tx * along + nx * sideSign * offset);
          y = Math.round(panel.y + ty * along + ny * sideSign * offset);
          snappedWall = 'panel';
          if (DIRECTIONAL_WALL_PROPS.has(kind)) {
            rotation = +(sideSign >= 0 ? panel.rotationY : panel.rotationY + Math.PI).toFixed(3);
          }
        }
      }
    }

    if (kind === 'PARTITION' && existingProps && existingProps.length > 0) {
      const PART_SPAN = 112;
      let bestGap = 28;
      for (const other of existingProps) {
        if (other.id === ignorePropId || other.kind !== 'PARTITION') continue;
        const tx = Math.cos(other.rotation);
        const ty = -Math.sin(other.rotation);
        for (const dir of [-1, 1] as const) {
          const tipX = other.x + tx * PART_SPAN * dir;
          const tipY = other.y + ty * PART_SPAN * dir;
          const d = Math.hypot(x - tipX, y - tipY);
          if (d <= bestGap) {
            bestGap = d;
            x = Math.round(tipX);
            y = Math.round(tipY);
            rotation = other.rotation;
            chainedPropId = other.id;
          }
        }
      }
    }
  }

  const elevationY =
    typeof elevationOverride === 'number'
      ? Math.round(elevationOverride)
      : getFloorElevationAt(x, y, topology, true);
  return { x, y, elevationY, rotation, snappedWall, chainedPropId };
}

export function computeAutoJoinedDeckEdges(
  zone: RoomElevationZone,
  allZones: readonly RoomElevationZone[]
): AutoJoinedDeckEdges {
  return computeDeckEdgeFusion(zone, allZones).joinedEdges;
}

/**
 * Tiny Glade-inspired smart surrounding-aware deck/loft/sunken-bay state resolver:
 * - Classifies height into SUNKEN (<0), STAGE (0..48), TERRACE (49..112), or LOFT (>112)
 * - Auto-selects SOLID plinth vs open SUPPORTS (columns + beams) when supportStyle is 'AUTO'
 * - Detects touching interior walls & contour edges to suppress wall-side railings & add brackets
 */
export function resolveSmartDeckContext(
  zone: RoomElevationZone,
  allZones: readonly RoomElevationZone[],
  roomBounds?: SmartDeckRoomBounds | null,
  wallPanels?: readonly RoomWallPanel[] | null
): SmartDeckContext {
  const elev = zone.elevation;
  const tierState: DeckTierState =
    elev < 0
      ? 'SUNKEN'
      : elev <= 48
      ? 'STAGE'
      : elev <= LOFT_SUPPORT_MIN_HEIGHT
      ? 'TERRACE'
      : 'LOFT';

  const style: DeckSupportStyle = zone.supportStyle ?? 'AUTO';
  const resolvedSupport: 'SOLID' | 'SUPPORTS' =
    style === 'SOLID'
      ? 'SOLID'
      : style === 'SUPPORTS'
      ? 'SUPPORTS'
      : tierState === 'LOFT' || (zone.isFreeFloor && elev >= 64)
      ? 'SUPPORTS'
      : 'SOLID';

  const walkableUnderneath = isDeckWalkableUnderneath(zone);
  const fusion = computeDeckEdgeFusion(zone, allZones);
  const joinedEdges = fusion.joinedEdges;

  const box =
    zone.contour && zone.contour.length >= 4
      ? computePolygonBounds(zone.contour)
      : {
          left: zone.x - zone.w * 0.5,
          right: zone.x + zone.w * 0.5,
          top: zone.y - zone.d * 0.5,
          bottom: zone.y + zone.d * 0.5,
        };
  const aLeft = box.left;
  const aRight = box.right;
  const aTop = box.top;
  const aBot = box.bottom;

  const WALL_TOUCH_TOL = 28;
  const customWallContacts = detectDeckCustomWallContacts(zone, wallPanels);
  const touchingWalls = {
    back: Boolean((roomBounds && aTop <= roomBounds.topY + WALL_TOUCH_TOL) || customWallContacts.back),
    left: Boolean((roomBounds && aLeft <= roomBounds.leftX + WALL_TOUCH_TOL) || customWallContacts.left),
    right: Boolean((roomBounds && aRight >= roomBounds.rightX - WALL_TOUCH_TOL) || customWallContacts.right),
  };

  const suppressBackRailing = fusion.fullSuppress.back || touchingWalls.back;
  const suppressLeftRailing = fusion.fullSuppress.left || touchingWalls.left;
  const suppressRightRailing = fusion.fullSuppress.right || touchingWalls.right;
  const suppressFrontRailing =
    tierState === 'STAGE' || tierState === 'SUNKEN' || fusion.fullSuppress.front;

  const hasBridgeOn = (side: DeckEdgeSide) => fusion.bridgeStairs.some((b) => b.side === side);
  let stairSide: DeckEdgeSide | null = null;
  if (zone.hasSteps && elev !== 0) {
    const frontClear =
      !joinedEdges.suppressSteps &&
      !hasBridgeOn('front') &&
      (!roomBounds || aBot + 52 <= roomBounds.botY);
    const rightClear =
      !joinedEdges.suppressRight &&
      !touchingWalls.right &&
      !hasBridgeOn('right') &&
      (!roomBounds || aRight + 52 <= roomBounds.rightX);
    const leftClear =
      !joinedEdges.suppressLeft &&
      !touchingWalls.left &&
      !hasBridgeOn('left') &&
      (!roomBounds || aLeft - 52 >= roomBounds.leftX);
    const backClear =
      !joinedEdges.suppressBack &&
      !touchingWalls.back &&
      !hasBridgeOn('back') &&
      (!roomBounds || aTop - 52 >= roomBounds.topY);

    if (frontClear) stairSide = 'front';
    else if (rightClear) stairSide = 'right';
    else if (leftClear) stairSide = 'left';
    else if (backClear) stairSide = 'back';
  }

  const hasWallBrackets =
    tierState === 'LOFT' &&
    resolvedSupport === 'SUPPORTS' &&
    (touchingWalls.back || touchingWalls.left || touchingWalls.right);

  return {
    tierState,
    resolvedSupport,
    walkableUnderneath,
    touchingWalls,
    joinedEdges,
    fullSuppressEdges: fusion.fullSuppress,
    openEdgeIntervals: fusion.openEdgeIntervals,
    bridgeStairs: fusion.bridgeStairs,
    suppressBackRailing,
    suppressLeftRailing,
    suppressRightRailing,
    suppressFrontRailing,
    stairSide,
    hasWallBrackets,
  };
}
