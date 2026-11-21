import {
  CustomRoomShape,
  getCustomRoomContour,
  PLACEABLE_PROP_CATALOG,
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../utils/roomCustomizationTypes';
import { getActiveRoomCustomizationExtra } from '../utils/roomPresetsStorage';
import { getRoomBounds, DioramaRoomSize } from '../components/diorama2d/dioramaPerspective';
import { ObstacleRect } from './floorPathfinding';

export type ExperimentalWorldId =
  | 'underwater'
  | 'streetside'
  | 'rooftop'
  | 'neon'
  | 'futuristic';

export interface StairPortal {
  id: string;
  /** Center of the opening along the tier edge (canonical coords) */
  x: number;
  y: number;
  /** Direction the stairs extend outward from the tier edge */
  side: 'front' | 'back' | 'left' | 'right';
  /** Clear walkable opening width along the edge */
  width: number;
  /** Walkable ramp length outward from tier edge */
  runLength: number;
  /** Tier elevation at the top/inner edge */
  targetElevation: number;
}

export interface FloorTierZone {
  id: string;
  x: number;
  y: number;
  w: number;
  d: number;
  elevation: number;
  hasRailing: boolean;
  hasSteps: boolean;
  stairPortals: StairPortal[];
}

export interface FloorTopologyContext {
  roomSize: DioramaRoomSize;
  leftX: number;
  rightX: number;
  topY: number;
  botY: number;
  roomShape: CustomRoomShape;
  contour: Array<[number, number]>;
  tiers: FloorTierZone[];
  solidObstacles: ObstacleRect[];
}

// ============================================================================
// ACTIVE TOPOLOGY METADATA REGISTRY
// ============================================================================
// Tracks active world shape & experimental theme ID so pathfinding and 3D
// builders always share identical floor boundaries, tiers, and obstacles.
interface ActiveTopologyMeta {
  roomShape: CustomRoomShape;
  experimentalWorldId: ExperimentalWorldId | null;
}

let activeTopologyMeta: ActiveTopologyMeta = {
  roomShape: 'RECT',
  experimentalWorldId: null,
};

export function setActiveFloorTopologyMeta(
  roomShape: CustomRoomShape,
  experimentalWorldId: ExperimentalWorldId | null
): void {
  activeTopologyMeta = { roomShape, experimentalWorldId };
}

export function getActiveFloorTopologyMeta(): ActiveTopologyMeta {
  return activeTopologyMeta;
}

export function isExperimentalWorldThemeId(id: string | null | undefined): id is ExperimentalWorldId {
  return (
    id === 'underwater' ||
    id === 'streetside' ||
    id === 'rooftop' ||
    id === 'neon' ||
    id === 'futuristic'
  );
}

/**
 * Standard ray-casting point-in-polygon test in canonical floor coordinates.
 * Includes a small inward margin option so characters stay cleanly inside walls.
 */
export function isPointInsidePolygon(
  x: number,
  y: number,
  poly: ReadonlyArray<[number, number]>
): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersects =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/**
 * Converts a user-placed RoomElevationZone into a FloorTierZone with an explicit
 * front stair portal (when hasSteps is enabled or elevation diff is significant).
 */
function buildTierFromCustomZone(z: RoomElevationZone): FloorTierZone {
  const stepW = Math.max(76, Math.min(130, z.w * 0.45));
  const portals: StairPortal[] =
    z.hasSteps || Math.abs(z.elevation) > 8
      ? [
          {
            id: `${z.id}-front-stairs`,
            x: z.x,
            y: z.y + z.d * 0.5,
            side: 'front',
            width: stepW,
            runLength: 48,
            targetElevation: z.elevation,
          },
        ]
      : [];
  return {
    id: z.id,
    x: z.x,
    y: z.y,
    w: z.w,
    d: z.d,
    elevation: z.elevation,
    hasRailing: z.hasRailing,
    hasSteps: z.hasSteps,
    stairPortals: portals,
  };
}

/**
 * Grounded, playable multi-level Hotel Dash-style architecture specs for the
 * 5 Experimental 3D Worlds. Returns exact tiers, stair portals, and interior
 * solid obstacles in canonical floor coordinates so pathfinding & 3D geometry match 1:1.
 */
export function getExperimentalWorldTopology(
  expId: ExperimentalWorldId,
  leftX: number,
  rightX: number,
  topY: number,
  botY: number
): { tiers: FloorTierZone[]; obstacles: ObstacleRect[]; defaultShape: CustomRoomShape } {
  const w = rightX - leftX;
  const h = botY - topY;

  switch (expId) {
    case 'underwater': {
      // Back-left Captain's Observation Deck (+36) + Front-right Sunken Coral Alcove (-18)
      const deckW = Math.min(460, w * 0.34);
      const deckD = Math.min(250, h * 0.34);
      const deckX = leftX + 200 + deckW * 0.5;
      const deckY = topY + 34 + deckD * 0.5;

      const sunkenW = Math.min(340, w * 0.25);
      const sunkenD = Math.min(190, h * 0.26);
      const sunkenX = rightX - 240 - sunkenW * 0.5;
      const sunkenY = botY - 40 - sunkenD * 0.5;

      return {
        defaultShape: 'RECT',
        tiers: [
          {
            id: 'exp-aquatic-deck',
            x: deckX,
            y: deckY,
            w: deckW,
            d: deckD,
            elevation: 36,
            hasRailing: true,
            hasSteps: true,
            stairPortals: [
              {
                id: 'exp-aquatic-deck-stairs',
                x: deckX + 24,
                y: deckY + deckD * 0.5,
                side: 'front',
                width: 110,
                runLength: 52,
                targetElevation: 36,
              },
            ],
          },
          {
            id: 'exp-aquatic-sunken',
            x: sunkenX,
            y: sunkenY,
            w: sunkenW,
            d: sunkenD,
            elevation: -18,
            hasRailing: true,
            hasSteps: true,
            stairPortals: [
              {
                id: 'exp-aquatic-sunken-stairs',
                x: sunkenX - sunkenW * 0.5,
                y: sunkenY,
                side: 'left',
                width: 96,
                runLength: 42,
                targetElevation: -18,
              },
            ],
          },
        ],
        obstacles: [],
      };
    }

    case 'streetside': {
      // Back-left Raised Timber Indoor Parlor (+24) stepping down to cobblestone terrace
      const deckW = Math.min(540, w * 0.39);
      const deckD = Math.min(270, h * 0.37);
      const deckX = leftX + 160 + deckW * 0.5;
      const deckY = topY + 26 + deckD * 0.5;

      // Grounded right-wing espresso bar counter (flush inside right apron)
      const barCx = rightX - 245;
      const barCy = topY + h * 0.52;

      return {
        defaultShape: 'TERRACE',
        tiers: [
          {
            id: 'exp-streetside-parlor',
            x: deckX,
            y: deckY,
            w: deckW,
            d: deckD,
            elevation: 24,
            hasRailing: true,
            hasSteps: true,
            stairPortals: [
              {
                id: 'exp-streetside-stairs',
                x: deckX + 32,
                y: deckY + deckD * 0.5,
                side: 'front',
                width: 116,
                runLength: 46,
                targetElevation: 24,
              },
            ],
          },
        ],
        obstacles: [
          {
            left: barCx - 76,
            right: barCx + 48,
            top: barCy - 134,
            bottom: barCy + 134,
          },
        ],
      };
    }

    case 'rooftop': {
      // Back-left Elevated VIP Sunset Terrace (+34) with firepit tucked cleanly in back-left corner
      const vipW = Math.min(480, w * 0.35);
      const vipD = Math.min(240, h * 0.34);
      const vipX = leftX + 175 + vipW * 0.5;
      const vipY = topY + 26 + vipD * 0.5;

      // Right-side Cocktail Bar counter + stools
      const barCx = rightX - 240;
      const barCy = topY + h * 0.56;

      return {
        defaultShape: 'TERRACE',
        tiers: [
          {
            id: 'exp-rooftop-vip',
            x: vipX,
            y: vipY,
            w: vipW,
            d: vipD,
            elevation: 34,
            hasRailing: true,
            hasSteps: true,
            stairPortals: [
              {
                id: 'exp-rooftop-vip-stairs',
                x: vipX + 40,
                y: vipY + vipD * 0.5,
                side: 'front',
                width: 118,
                runLength: 48,
                targetElevation: 34,
              },
            ],
          },
        ],
        obstacles: [
          // Firepit corner obstacle on VIP deck
          {
            left: vipX - vipW * 0.5 + 14,
            right: vipX - vipW * 0.5 + 136,
            top: vipY - vipD * 0.5 + 14,
            bottom: vipY - vipD * 0.5 + 122,
          },
          // Cocktail bar + stools
          {
            left: barCx - 78,
            right: barCx + 48,
            top: barCy - 144,
            bottom: barCy + 144,
          },
        ],
      };
    }

    case 'neon': {
      // Split-level Izakaya Mezzanine (+40) along back-left with industrial neon staircase
      const mezzW = Math.min(540, w * 0.39);
      const mezzD = Math.min(235, h * 0.33);
      const mezzX = leftX + 165 + mezzW * 0.5;
      const mezzY = topY + 26 + mezzD * 0.5;

      // Right-wing Izakaya bar counter
      const barCx = rightX - 242;
      const barCy = topY + h * 0.54;

      return {
        defaultShape: 'RECT',
        tiers: [
          {
            id: 'exp-neon-mezz',
            x: mezzX,
            y: mezzY,
            w: mezzW,
            d: mezzD,
            elevation: 40,
            hasRailing: true,
            hasSteps: true,
            stairPortals: [
              {
                id: 'exp-neon-mezz-stairs',
                x: mezzX + 36,
                y: mezzY + mezzD * 0.5,
                side: 'front',
                width: 112,
                runLength: 54,
                targetElevation: 40,
              },
            ],
          },
        ],
        obstacles: [
          {
            left: barCx - 78,
            right: barCx + 48,
            top: barCy - 156,
            bottom: barCy + 156,
          },
        ],
      };
    }

    case 'futuristic': {
      // Grounded Elevated Orbital Mezzanine Terrace (+38) along back center-left with dual gangway ramps
      const mezzW = Math.min(620, w * 0.45);
      const mezzD = Math.min(220, h * 0.31);
      const mezzX = leftX + 200 + mezzW * 0.5;
      const mezzY = topY + 28 + mezzD * 0.5;

      // Central holographic atrium tree plinth at back center-right
      const treeX = mezzX + mezzW * 0.5 - 64;
      const treeY = mezzY - mezzD * 0.5 + 56;

      return {
        defaultShape: 'COURTYARD',
        tiers: [
          {
            id: 'exp-futuristic-mezz',
            x: mezzX,
            y: mezzY,
            w: mezzW,
            d: mezzD,
            elevation: 38,
            hasRailing: true,
            hasSteps: true,
            stairPortals: [
              {
                id: 'exp-futuristic-ramp-left',
                x: mezzX - mezzW * 0.24,
                y: mezzY + mezzD * 0.5,
                side: 'front',
                width: 110,
                runLength: 56,
                targetElevation: 38,
              },
              {
                id: 'exp-futuristic-ramp-right',
                x: mezzX + mezzW * 0.2,
                y: mezzY + mezzD * 0.5,
                side: 'front',
                width: 100,
                runLength: 56,
                targetElevation: 38,
              },
            ],
          },
        ],
        obstacles: [
          {
            left: treeX - 52,
            right: treeX + 52,
            top: treeY - 48,
            bottom: treeY + 48,
          },
        ],
      };
    }
  }
}

/**
 * Converts a FloorTierZone's perimeter into thin railing/ledge ObstacleRects,
 * carving out clean walkable openings wherever a StairPortal sits.
 */
function buildTierRailingObstacles(tier: FloorTierZone): ObstacleRect[] {
  if (!tier.hasRailing && !tier.hasSteps && Math.abs(tier.elevation) <= 10) {
    return [];
  }
  const halfW = tier.w * 0.5;
  const halfD = tier.d * 0.5;
  const left = tier.x - halfW;
  const right = tier.x + halfW;
  const top = tier.y - halfD;
  const bottom = tier.y + halfD;
  const thick = 10;

  const splitInterval = (
    start: number,
    end: number,
    gaps: Array<{ a: number; b: number }>
  ): Array<[number, number]> => {
    const sorted = gaps
      .map((g) => [Math.max(start, g.a), Math.min(end, g.b)] as [number, number])
      .filter(([a, b]) => b > a)
      .sort((u, v) => u[0] - v[0]);
    const segs: Array<[number, number]> = [];
    let cursor = start;
    for (const [ga, gb] of sorted) {
      if (ga > cursor + 4) segs.push([cursor, ga]);
      cursor = Math.max(cursor, gb);
    }
    if (end > cursor + 4) segs.push([cursor, end]);
    return segs;
  };

  const out: ObstacleRect[] = [];

  // Front edge (y = bottom)
  const frontGaps = tier.stairPortals
    .filter((p) => p.side === 'front')
    .map((p) => ({ a: p.x - p.width * 0.5, b: p.x + p.width * 0.5 }));
  for (const [sx, ex] of splitInterval(left, right, frontGaps)) {
    out.push({ left: sx, right: ex, top: bottom - thick * 0.5, bottom: bottom + thick * 0.5 });
  }

  // Back edge (y = top)
  const backGaps = tier.stairPortals
    .filter((p) => p.side === 'back')
    .map((p) => ({ a: p.x - p.width * 0.5, b: p.x + p.width * 0.5 }));
  for (const [sx, ex] of splitInterval(left, right, backGaps)) {
    out.push({ left: sx, right: ex, top: top - thick * 0.5, bottom: top + thick * 0.5 });
  }

  // Left edge (x = left)
  const leftGaps = tier.stairPortals
    .filter((p) => p.side === 'left')
    .map((p) => ({ a: p.y - p.width * 0.5, b: p.y + p.width * 0.5 }));
  for (const [sy, ey] of splitInterval(top, bottom, leftGaps)) {
    out.push({ left: left - thick * 0.5, right: left + thick * 0.5, top: sy, bottom: ey });
  }

  // Right edge (x = right)
  const rightGaps = tier.stairPortals
    .filter((p) => p.side === 'right')
    .map((p) => ({ a: p.y - p.width * 0.5, b: p.y + p.width * 0.5 }));
  for (const [sy, ey] of splitInterval(top, bottom, rightGaps)) {
    out.push({ left: right - thick * 0.5, right: right + thick * 0.5, top: sy, bottom: ey });
  }

  return out;
}

/**
 * Builds the complete FloorTopologyContext for pathfinding and 3D height queries.
 * Reads active customization extra + active experimental world automatically when omitted.
 */
export function buildFloorTopologyContext(
  roomSize: DioramaRoomSize = 'STANDARD',
  overrideExtra?: RoomCustomizationExtra | null,
  overrideExpId?: ExperimentalWorldId | null,
  overrideShape?: CustomRoomShape | null
): FloorTopologyContext {
  const b = getRoomBounds(roomSize);
  const extra = overrideExtra !== undefined ? overrideExtra : getActiveRoomCustomizationExtra();
  const meta = getActiveFloorTopologyMeta();
  const expId = overrideExpId !== undefined ? overrideExpId : meta.experimentalWorldId;

  const tiers: FloorTierZone[] = [];
  const solidObstacles: ObstacleRect[] = [];

  let roomShape: CustomRoomShape = overrideShape ?? extra?.roomShape ?? meta.roomShape ?? 'RECT';

  if (expId) {
    const expTopo = getExperimentalWorldTopology(
      expId,
      b.canonLeftX,
      b.canonRightX,
      b.canonTopY,
      b.canonBotY
    );
    if (!overrideShape && !extra?.roomShape) {
      roomShape = expTopo.defaultShape;
    }
    tiers.push(...expTopo.tiers);
    solidObstacles.push(...expTopo.obstacles);
  }

  if (extra) {
    for (const z of extra.elevationZones) {
      tiers.push(buildTierFromCustomZone(z));
    }
    for (const p of extra.customProps) {
      if (p.kind === 'RUG') continue; // Rugs are walkable floor coverings
      const spec = PLACEABLE_PROP_CATALOG.find((c) => c.kind === p.kind);
      const hw = (spec?.halfW ?? 32) * p.scale;
      const hh = (spec?.halfH ?? 32) * p.scale;
      solidObstacles.push({
        left: p.x - hw,
        right: p.x + hw,
        top: p.y - hh,
        bottom: p.y + hh,
      });
    }
  }

  for (const tier of tiers) {
    solidObstacles.push(...buildTierRailingObstacles(tier));
  }

  const contour = getCustomRoomContour(
    roomShape,
    b.canonLeftX,
    b.canonRightX,
    b.canonTopY,
    b.canonBotY
  );

  return {
    roomSize,
    leftX: b.canonLeftX,
    rightX: b.canonRightX,
    topY: b.canonTopY,
    botY: b.canonBotY,
    roomShape,
    contour,
    tiers,
    solidObstacles,
  };
}

/**
 * Returns the exact 3D floor surface height (in canonical/Three.js Y units)
 * at canonical floor point `(x, y)`, smoothly interpolating along stair portals.
 */
export function getFloorElevationAt(
  x: number,
  y: number,
  ctx?: FloorTopologyContext
): number {
  const topo = ctx ?? buildFloorTopologyContext('STANDARD');
  if (topo.tiers.length === 0) return 0;

  // 1. Check stair ramp portals first so stepping up/down transitions smoothly
  for (const tier of topo.tiers) {
    for (const portal of tier.stairPortals) {
      const halfW = portal.width * 0.5 + 8;
      if (portal.side === 'front') {
        if (
          Math.abs(x - portal.x) <= halfW &&
          y >= portal.y - 4 &&
          y <= portal.y + portal.runLength
        ) {
          const t = Math.max(0, Math.min(1, 1 - (y - portal.y) / Math.max(1, portal.runLength)));
          return portal.targetElevation * t;
        }
      } else if (portal.side === 'back') {
        if (
          Math.abs(x - portal.x) <= halfW &&
          y <= portal.y + 4 &&
          y >= portal.y - portal.runLength
        ) {
          const t = Math.max(0, Math.min(1, 1 - (portal.y - y) / Math.max(1, portal.runLength)));
          return portal.targetElevation * t;
        }
      } else if (portal.side === 'left') {
        if (
          Math.abs(y - portal.y) <= halfW &&
          x <= portal.x + 4 &&
          x >= portal.x - portal.runLength
        ) {
          const t = Math.max(0, Math.min(1, 1 - (portal.x - x) / Math.max(1, portal.runLength)));
          return portal.targetElevation * t;
        }
      } else if (portal.side === 'right') {
        if (
          Math.abs(y - portal.y) <= halfW &&
          x >= portal.x - 4 &&
          x <= portal.x + portal.runLength
        ) {
          const t = Math.max(0, Math.min(1, 1 - (x - portal.x) / Math.max(1, portal.runLength)));
          return portal.targetElevation * t;
        }
      }
    }
  }

  // 2. Check tier footprints
  let bestElev = 0;
  for (const tier of topo.tiers) {
    if (Math.abs(x - tier.x) <= tier.w * 0.5 && Math.abs(y - tier.y) <= tier.d * 0.5) {
      if (Math.abs(tier.elevation) > Math.abs(bestElev)) {
        bestElev = tier.elevation;
      }
    }
  }
  return bestElev;
}
