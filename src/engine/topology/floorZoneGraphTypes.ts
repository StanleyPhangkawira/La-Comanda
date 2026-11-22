export type ZonePortalKind = 'stair' | 'ramp' | 'archway';
export type ZoneEdgeSide = 'front' | 'back' | 'left' | 'right';

export interface FloorZoneBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface FloorZoneNode {
  id: string;
  label: string;
  /** 0 = ground floor, 1+ = upper mezzanine/balcony, -1 = sunken floor */
  floorLevel: number;
  /** Canonical floor elevation height (Y units in Three.js world space) */
  elevationY: number;
  bounds: FloorZoneBounds;
  contour: Array<[number, number]>;
  floorMaterialId?: string;
  wallMaterialId?: string;
  isOpenAir?: boolean;
  hasRailing?: boolean;
  hasSteps?: boolean;
}

export interface ZonePortal {
  id: string;
  kind: ZonePortalKind;
  fromZoneId: string;
  toZoneId: string;
  side: ZoneEdgeSide;
  fromPoint: { x: number; y: number };
  toPoint: { x: number; y: number };
  width: number;
  runLength: number;
  /** Optional traversal penalty weight in canonical distance units */
  cost?: number;
}

export interface FloorZoneGraph {
  zones: FloorZoneNode[];
  portals: ZonePortal[];
  rootZoneId: string;
}

export interface MultiLevelWaypoint {
  x: number;
  y: number;
  elevationY: number;
  zoneId: string;
  portalId?: string;
}
