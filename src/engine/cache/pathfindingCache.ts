import type { FloorRoomSize } from '../../components/floor/floorCoords';
import type { ServerWaypoint, TableSlot } from '../../types/game';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import type { CustomRoomShape, FloorSlab, RoomCustomizationExtra } from '../../utils/roomCustomizationTypes';
import type { ObstacleRect } from '../floorPathfinding';
import type { FloorZoneGraph, FloorZoneNode } from '../topology/floorZoneGraphTypes';
import type {
  ActiveTopologyMeta,
  ExperimentalWorldId,
  FloorTopologyContext,
} from '../topology/topologyTypesAndMeta';

// ── Topology & Zone-Graph Derived Caches ─────────────────────────────────────

const topologyIdMap = new WeakMap<FloorTopologyContext, number>();
let nextTopologyId = 1;

export function getTopologyNumericId(topo: FloorTopologyContext | undefined): number {
  if (!topo) return 0;
  let id = topologyIdMap.get(topo);
  if (id === undefined) {
    id = nextTopologyId++;
    topologyIdMap.set(topo, id);
  }
  return id;
}

const zoneMapByGraph = new WeakMap<FloorZoneGraph, Map<string, FloorZoneNode>>();

/** Returns a cached `zoneId -> FloorZoneNode` Map for the given `FloorZoneGraph`. */
export function getTopologyZoneMap(graph: FloorZoneGraph): Map<string, FloorZoneNode> {
  let map = zoneMapByGraph.get(graph);
  if (!map) {
    map = new Map<string, FloorZoneNode>();
    for (let i = 0; i < graph.zones.length; i++) {
      const z = graph.zones[i];
      map.set(z.id, z);
    }
    zoneMapByGraph.set(graph, map);
  }
  return map;
}

const querySlabsByTopo = new WeakMap<
  FloorTopologyContext,
  { groundOnly?: FloorSlab[]; withLofts?: FloorSlab[] }
>();

/** Memoizes `buildQuerySlabsFromTopology` per `(topology, includeUpperLofts)`. */
export function getCachedQuerySlabsForTopology(
  topo: FloorTopologyContext,
  includeUpperLofts: boolean,
  builder: (t: FloorTopologyContext, upper: boolean) => FloorSlab[]
): FloorSlab[] {
  let entry = querySlabsByTopo.get(topo);
  if (!entry) {
    entry = {};
    querySlabsByTopo.set(topo, entry);
  }
  if (includeUpperLofts) {
    if (!entry.withLofts) entry.withLofts = builder(topo, true);
    return entry.withLofts;
  }
  if (!entry.groundOnly) entry.groundOnly = builder(topo, false);
  return entry.groundOnly;
}

interface TopologyMemoEntry {
  roomSize: FloorRoomSize;
  extra: RoomCustomizationExtra | null;
  expId: ExperimentalWorldId | null;
  shape: CustomRoomShape | null;
  customLayout: CustomRoomLayout | null;
  meta: ActiveTopologyMeta | null;
  ctx: FloorTopologyContext;
}

const defaultTopologyByRoomSize = new Map<FloorRoomSize, FloorTopologyContext>();
const customTopologyLru: TopologyMemoEntry[] = [];
const MAX_CUSTOM_TOPOLOGY_CACHE = 12;

export function getOrBuildMemoizedTopology(
  roomSize: FloorRoomSize,
  extra: RoomCustomizationExtra | null,
  expId: ExperimentalWorldId | null,
  shape: CustomRoomShape | null,
  customLayout: CustomRoomLayout | null,
  meta: ActiveTopologyMeta | null,
  builder: () => FloorTopologyContext
): FloorTopologyContext {
  const isDefault =
    extra === null &&
    expId === null &&
    shape === null &&
    customLayout === null &&
    meta === null;

  if (isDefault) {
    const hit = defaultTopologyByRoomSize.get(roomSize);
    if (hit) return hit;
    const built = builder();
    defaultTopologyByRoomSize.set(roomSize, built);
    return built;
  }

  for (let i = customTopologyLru.length - 1; i >= 0; i--) {
    const e = customTopologyLru[i];
    if (
      e.roomSize === roomSize &&
      e.extra === extra &&
      e.expId === expId &&
      e.shape === shape &&
      e.customLayout === customLayout &&
      e.meta === meta
    ) {
      if (i !== customTopologyLru.length - 1) {
        customTopologyLru.splice(i, 1);
        customTopologyLru.push(e);
      }
      return e.ctx;
    }
  }

  const built = builder();
  if (customTopologyLru.length >= MAX_CUSTOM_TOPOLOGY_CACHE) {
    customTopologyLru.shift();
  }
  customTopologyLru.push({ roomSize, extra, expId, shape, customLayout, meta, ctx: built });
  return built;
}

// ── Baked NavGrid + Edge-Passability Cache ───────────────────────────────────

export interface BakedNavGrid {
  sig: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  step: number;
  cols: number;
  rows: number;
  /** 1 = blocked cell, 0 = walkable cell */
  blocked: Uint8Array;
  /** 4-bit passability mask per cell: bit0=R(+c), bit1=L(-c), bit2=D(+r), bit3=U(-r) */
  edgeMask: Uint8Array;
}

const navGridLru = new Map<string, BakedNavGrid>();
const MAX_NAV_GRIDS = 16;

let navGridHits = 0;
let navGridMisses = 0;

/** Builds a fast structural signature for obstacles + room topology. */
export function buildNavGridSignature(
  roomSize: FloorRoomSize,
  compactFront: boolean,
  slots: readonly TableSlot[],
  extraObstacles: readonly ObstacleRect[],
  topology: FloorTopologyContext
): string {
  const parts: string[] = [
    roomSize,
    compactFront ? '1' : '0',
    String(getTopologyNumericId(topology)),
  ];
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    parts.push(`${s.x},${s.y},${s.capacity},${s.tableVariant ?? 'S'}`);
  }
  parts.push('|');
  for (let i = 0; i < extraObstacles.length; i++) {
    const r = extraObstacles[i];
    parts.push(`${r.left},${r.right},${r.top},${r.bottom}`);
  }
  return parts.join(';');
}

export function getOrBakeNavGrid(
  sig: string,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  step: number,
  isPointBlockedFn: (x: number, y: number) => boolean,
  isSegmentClearFn: (x1: number, y1: number, x2: number, y2: number) => boolean
): BakedNavGrid {
  const existing = navGridLru.get(sig);
  if (existing) {
    navGridHits += 1;
    // Touch LRU
    navGridLru.delete(sig);
    navGridLru.set(sig, existing);
    return existing;
  }

  navGridMisses += 1;
  const cols = Math.floor((maxX - minX) / step) + 1;
  const rows = Math.floor((maxY - minY) / step) + 1;
  const cellCount = cols * rows;
  const blocked = new Uint8Array(cellCount);
  const edgeMask = new Uint8Array(cellCount);

  for (let r = 0; r < rows; r++) {
    const cy = minY + r * step;
    const rowOff = r * cols;
    for (let c = 0; c < cols; c++) {
      if (isPointBlockedFn(minX + c * step, cy)) {
        blocked[rowOff + c] = 1;
      }
    }
  }

  // Pre-bake 4-directional neighbor segment clearance so Dijkstra never loops obstacles per step
  const dcArr = [1, -1, 0, 0];
  const drArr = [0, 0, 1, -1];
  for (let r = 0; r < rows; r++) {
    const cy = minY + r * step;
    const rowOff = r * cols;
    for (let c = 0; c < cols; c++) {
      const idx = rowOff + c;
      if (blocked[idx]) continue;
      const cx = minX + c * step;
      let mask = 0;
      for (let d = 0; d < 4; d++) {
        const nc = c + dcArr[d];
        const nr = r + drArr[d];
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        if (blocked[nr * cols + nc]) continue;
        if (isSegmentClearFn(cx, cy, minX + nc * step, minY + nr * step)) {
          mask |= 1 << d;
        }
      }
      edgeMask[idx] = mask;
    }
  }

  const grid: BakedNavGrid = { sig, minX, maxX, minY, maxY, step, cols, rows, blocked, edgeMask };
  if (navGridLru.size >= MAX_NAV_GRIDS) {
    const oldestKey = navGridLru.keys().next().value;
    if (oldestKey !== undefined) navGridLru.delete(oldestKey);
  }
  navGridLru.set(sig, grid);
  return grid;
}

// ── O(1) Generation-Stamped Reusable Dijkstra Scratch Pool ───────────────────

export interface DijkstraScratchPool {
  capacityStates: number;
  stamp: number;
  gScore: Float32Array;
  parent: Int32Array;
  seenStamp: Uint32Array;
  closedStamp: Uint32Array;
  heapStates: Int32Array;
  heapF: Float32Array;
}

const scratchPool: DijkstraScratchPool = {
  capacityStates: 0,
  stamp: 1,
  gScore: new Float32Array(0),
  parent: new Int32Array(0),
  seenStamp: new Uint32Array(0),
  closedStamp: new Uint32Array(0),
  heapStates: new Int32Array(0),
  heapF: new Float32Array(0),
};

/**
 * Acquires the reusable TypedArray scratch pool for a Dijkstra run of `totalStates`.
 * Increments `stamp` for O(1) clearing with zero allocations and zero `.fill()` overhead.
 */
export function acquireDijkstraScratch(totalStates: number): DijkstraScratchPool {
  if (scratchPool.capacityStates < totalStates) {
    const nextCap = Math.max(totalStates, 24576);
    scratchPool.capacityStates = nextCap;
    scratchPool.gScore = new Float32Array(nextCap);
    scratchPool.parent = new Int32Array(nextCap);
    scratchPool.seenStamp = new Uint32Array(nextCap);
    scratchPool.closedStamp = new Uint32Array(nextCap);
    scratchPool.heapStates = new Int32Array(nextCap * 2 + 16);
    scratchPool.heapF = new Float32Array(nextCap * 2 + 16);
    scratchPool.stamp = 1;
  } else {
    scratchPool.stamp += 1;
    if (scratchPool.stamp >= 0xfffffff0) {
      scratchPool.seenStamp.fill(0);
      scratchPool.closedStamp.fill(0);
      scratchPool.stamp = 1;
    }
  }
  return scratchPool;
}

// ── Bounded Route LRU Cache ──────────────────────────────────────────────────

const routeLru = new Map<string, readonly ServerWaypoint[]>();
const MAX_ROUTE_CACHE = 192;

let routeHits = 0;
let routeMisses = 0;

export function getCachedRoute(key: string): ServerWaypoint[] | null {
  const hit = routeLru.get(key);
  if (!hit) {
    routeMisses += 1;
    return null;
  }
  routeHits += 1;
  routeLru.delete(key);
  routeLru.set(key, hit);
  const copy = new Array<ServerWaypoint>(hit.length);
  for (let i = 0; i < hit.length; i++) {
    const wp = hit[i];
    copy[i] = wp.elevationY !== undefined
      ? { x: wp.x, y: wp.y, elevationY: wp.elevationY }
      : { x: wp.x, y: wp.y };
  }
  return copy;
}

export function setCachedRoute(key: string, waypoints: readonly ServerWaypoint[]): void {
  if (routeLru.size >= MAX_ROUTE_CACHE) {
    const oldestKey = routeLru.keys().next().value;
    if (oldestKey !== undefined) routeLru.delete(oldestKey);
  }
  const stored = new Array<ServerWaypoint>(waypoints.length);
  for (let i = 0; i < waypoints.length; i++) {
    const wp = waypoints[i];
    stored[i] = wp.elevationY !== undefined
      ? { x: wp.x, y: wp.y, elevationY: wp.elevationY }
      : { x: wp.x, y: wp.y };
  }
  routeLru.set(key, stored);
}

export function clearPathfindingCaches(): void {
  defaultTopologyByRoomSize.clear();
  customTopologyLru.length = 0;
  navGridLru.clear();
  routeLru.clear();
  navGridHits = 0;
  navGridMisses = 0;
  routeHits = 0;
  routeMisses = 0;
}

export function getPathfindingCacheStats() {
  return {
    navGridCount: navGridLru.size,
    navGridHits,
    navGridMisses,
    routeCount: routeLru.size,
    routeHits,
    routeMisses,
    scratchCapacityStates: scratchPool.capacityStates,
  };
}
