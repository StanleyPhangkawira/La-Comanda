import type { FloorTopologyContext } from '../../engine/floorTopology';
import { getFloorElevationAt, isPointInsidePolygon } from '../../engine/floorTopology';
import { clampPointInsideContour } from '../tableEditorBounds';
import type {
  DeckSupportStyle,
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

export function isDeckWalkableUnderneath(zone: RoomElevationZone): boolean {
  // Any elevated free floor slab (2F, 3F, or raised balcony >= 64u) is always open underneath
  if (zone.isFreeFloor && zone.elevation >= 64) return true;
  if (zone.elevation < LOFT_SUPPORT_MIN_HEIGHT) return false;
  const style: DeckSupportStyle = zone.supportStyle ?? 'AUTO';
  return style === 'SUPPORTS' || style === 'AUTO';
}

const WALL_SNAP_THRESHOLD = 36;
const DECK_JOIN_GAP_TOL = 28;
const DECK_JOIN_HEIGHT_TOL = 8;
const DECK_JOIN_MIN_OVERLAP = 36;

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
 * - Seats props cleanly onto raised decks & multi-floor zones at exact elevation
 * - When approaching back/left/right interior walls (and not holding Shift freeform),
 *   snaps flush against the wall edge and auto-aligns directional props to the wall normal.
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
  if (
    !allowOutsideMainRoom &&
    topology.contour.length >= 4 &&
    !isPointInsidePolygon(x, y, topology.contour)
  ) {
    const clamped = clampPointInsideContour(x, y, topology.contour, 22);
    x = clamped.x;
    y = clamped.y;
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
        !hasContour || isPointInsidePolygon(px, py, topology.contour);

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

    // Snap directional props flush against custom interior wall panels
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

    // Chain adjacent PARTITION screens end-to-end when within 28u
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

function overlapSpan(aMin: number, aMax: number, bMin: number, bMax: number): number {
  return Math.min(aMax, bMax) - Math.max(aMin, bMin);
}

/**
 * Tiny Glade-inspired deck auto-join rule:
 * When two raised decks of matching height touch or overlap along a shared edge,
 * suppress the interior railing segments (and blocked front steps) so adjacent decks
 * seamlessly fuse into continuous terraces or L-shaped mezzanines.
 */
export function computeAutoJoinedDeckEdges(
  zone: RoomElevationZone,
  allZones: readonly RoomElevationZone[]
): AutoJoinedDeckEdges {
  const result: AutoJoinedDeckEdges = {
    suppressBack: false,
    suppressLeft: false,
    suppressRight: false,
    suppressSteps: false,
  };
  if (zone.elevation < 0) return result;

  const aLeft = zone.x - zone.w * 0.5;
  const aRight = zone.x + zone.w * 0.5;
  const aTop = zone.y - zone.d * 0.5;
  const aBot = zone.y + zone.d * 0.5;

  for (let i = 0; i < allZones.length; i++) {
    const other = allZones[i];
    if (other.id === zone.id || other.elevation < 0) continue;
    if (Math.abs(other.elevation - zone.elevation) > DECK_JOIN_HEIGHT_TOL) continue;

    const bLeft = other.x - other.w * 0.5;
    const bRight = other.x + other.w * 0.5;
    const bTop = other.y - other.d * 0.5;
    const bBot = other.y + other.d * 0.5;

    const xOverlap = overlapSpan(aLeft, aRight, bLeft, bRight);
    const yOverlap = overlapSpan(aTop, aBot, bTop, bBot);

    if (xOverlap >= DECK_JOIN_MIN_OVERLAP) {
      // Other deck touches/overlaps our back edge
      if (bBot >= aTop - DECK_JOIN_GAP_TOL && bTop < aTop) {
        result.suppressBack = true;
      }
      // Other deck touches/overlaps our front edge (steps side)
      if (bTop <= aBot + DECK_JOIN_GAP_TOL && bBot > aBot) {
        result.suppressSteps = true;
      }
    }

    if (yOverlap >= DECK_JOIN_MIN_OVERLAP) {
      // Other deck touches/overlaps our left edge
      if (bRight >= aLeft - DECK_JOIN_GAP_TOL && bLeft < aLeft) {
        result.suppressLeft = true;
      }
      // Other deck touches/overlaps our right edge
      if (bLeft <= aRight + DECK_JOIN_GAP_TOL && bRight > aRight) {
        result.suppressRight = true;
      }
    }
  }

  return result;
}

/**
 * Tiny Glade-inspired smart surrounding-aware deck/loft/sunken-bay state resolver:
 * - Classifies height into SUNKEN (<0), STAGE (0..48), TERRACE (49..112), or LOFT (>112)
 * - Auto-selects SOLID plinth vs open SUPPORTS (columns + beams) when supportStyle is 'AUTO'
 * - Detects touching interior walls to suppress wall-side railings & add upper loft brackets
 * - Merges shared edges with same-height neighboring decks
 * - Picks the clearest open interior edge for entry steps so stairs never clip into walls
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
      : tierState === 'LOFT'
      ? 'SUPPORTS'
      : 'SOLID';

  const walkableUnderneath = elev >= LOFT_SUPPORT_MIN_HEIGHT && resolvedSupport === 'SUPPORTS';
  const fusion = computeDeckEdgeFusion(zone, allZones);
  const joinedEdges = fusion.joinedEdges;

  const aLeft = zone.x - zone.w * 0.5;
  const aRight = zone.x + zone.w * 0.5;
  const aTop = zone.y - zone.d * 0.5;
  const aBot = zone.y + zone.d * 0.5;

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

  // Choose the best open interior side for entry steps (skip sides occupied by bridge stairs)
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

