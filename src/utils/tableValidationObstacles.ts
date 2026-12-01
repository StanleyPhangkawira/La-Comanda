import { TableSlot } from '../types/game';
import { ObstacleRect } from '../engine/floorPathfinding';
import {
  FloorSlab,
  PLACEABLE_PROP_CATALOG,
  RoomCustomizationExtra,
} from './roomCustomizationTypes';
import {
  floorSlabToElevationZone,
  getSlabBounds,
  isPointInSlab,
} from './editor/floorSlabModel';
import { isPointInRing } from './editor/polygonBoolean2d';
import { computeDeckEdgeFusion } from './editor/deckFusionSolver';
import { buildFenceObstacles } from './editor/fencePathSolver';
import { findNeedsStairsBeacons } from './editor/stairPlacementSolver';
import {
  buildWallPanelPierObstacles,
  resolveWallOpeningsForPanel,
  solveAutoWallArchways,
} from './editor/wallOpeningSolver';
import {
  buildTierFromSlab,
  buildTierRailingObstacles,
} from '../engine/topology/topologySlabSync';

/**
 * Builds ground-level obstacle rectangles from interior `wallPanels` (respecting carved
 * `ARCHWAY`/`DOOR` openings), props, `fences`, `staircases`, and non-walkable tier railings.
 */
export function getExtraGroundObstacles(
  extra: RoomCustomizationExtra | null | undefined,
  walk: { walkMinX: number; walkMaxX: number; walkMinY: number; walkMaxY: number },
  slabs: readonly FloorSlab[]
): ObstacleRect[] {
  if (!extra) return [];
  const obs: ObstacleRect[] = [];

  const nonGroundSlabs = slabs.filter((s) => s.kind !== 'GROUND');
  const asZones = nonGroundSlabs.map(floorSlabToElevationZone);
  const tiers = nonGroundSlabs.map((s) =>
    buildTierFromSlab(
      s,
      asZones,
      {
        leftX: walk.walkMinX - 26,
        rightX: walk.walkMaxX + 26,
        topY: walk.walkMinY - 14,
        botY: walk.walkMaxY + 18,
      },
      extra.wallPanels,
      extra.staircases
    )
  );

  for (const tier of tiers) {
    obs.push(...buildTierRailingObstacles(tier));
  }

  const autoOpenings = solveAutoWallArchways(
    extra.wallPanels,
    asZones,
    tiers.flatMap((t) => t.stairPortals)
  );
  for (const w of extra.wallPanels ?? []) {
    if (w.bottomY > 92 || w.bottomY + w.height < 24) continue;
    const piers = buildWallPanelPierObstacles(w, resolveWallOpeningsForPanel(w, autoOpenings[w.id]));
    for (const r of piers) {
      if (
        r.right <= walk.walkMinX + 4 ||
        r.left >= walk.walkMaxX - 4 ||
        r.bottom <= walk.walkMinY + 4 ||
        r.top >= walk.walkMaxY - 4
      ) {
        continue;
      }
      obs.push(r);
    }
  }

  for (const p of extra.customProps) {
    if (p.kind === 'RUG') continue;
    if (Math.abs(p.surfaceElevationY ?? 0) > 48) continue;
    const meta = PLACEABLE_PROP_CATALOG.find((c) => c.kind === p.kind);
    const hw = (meta?.halfW ?? 28) * p.scale * 0.78;
    const hh = (meta?.halfH ?? 24) * p.scale * 0.78;
    const cos = Math.abs(Math.cos(p.rotation));
    const sin = Math.abs(Math.sin(p.rotation));
    const halfX = hw * cos + hh * sin;
    const halfY = hw * sin + hh * cos;
    obs.push({
      left: p.x - halfX,
      right: p.x + halfX,
      top: p.y - halfY,
      bottom: p.y + halfY,
    });
  }

  for (const fObs of buildFenceObstacles(extra.fences)) {
    if (Math.abs(fObs.elevationY) <= 48) {
      obs.push(fObs.rect);
    }
  }

  for (const st of extra.staircases ?? []) {
    if (Math.min(st.bottomY, st.topY) > 20) continue;
    const cos = Math.abs(Math.cos(st.rotationY));
    const sin = Math.abs(Math.sin(st.rotationY));
    const hw = Math.max(8, (st.width * cos + st.run * sin) * 0.5 - 6);
    const hh = Math.max(8, (st.width * sin + st.run * cos) * 0.5 - 6);
    obs.push({
      left: st.x - hw,
      right: st.x + hw,
      top: st.y - hh,
      bottom: st.y + hh,
    });
  }

  return obs;
}

/** Returns obstacles (`wallPanels`, `customProps`, `fences`) resting on an elevated/sunken slab at `targetElev`. */
export function getElevatedObstaclesForLevel(
  extra: RoomCustomizationExtra | null | undefined,
  targetElev: number
): ObstacleRect[] {
  if (!extra) return [];
  const obs: ObstacleRect[] = [];
  for (const w of extra.wallPanels ?? []) {
    if (w.bottomY >= targetElev + 72 || w.bottomY + w.height <= targetElev + 4) continue;
    obs.push(...buildWallPanelPierObstacles(w, resolveWallOpeningsForPanel(w)));
  }
  for (const p of extra.customProps) {
    if (p.kind === 'RUG') continue;
    if (Math.abs((p.surfaceElevationY ?? 0) - targetElev) > 20) continue;
    const meta = PLACEABLE_PROP_CATALOG.find((c) => c.kind === p.kind);
    const hw = (meta?.halfW ?? 28) * p.scale * 0.78;
    const hh = (meta?.halfH ?? 24) * p.scale * 0.78;
    const cos = Math.abs(Math.cos(p.rotation));
    const sin = Math.abs(Math.sin(p.rotation));
    obs.push({
      left: p.x - (hw * cos + hh * sin),
      right: p.x + (hw * cos + hh * sin),
      top: p.y - (hw * sin + hh * cos),
      bottom: p.y + (hw * sin + hh * cos),
    });
  }
  for (const fObs of buildFenceObstacles(extra.fences)) {
    if (Math.abs(fObs.elevationY - targetElev) <= 20) obs.push(fObs.rect);
  }
  return obs;
}

/**
 * Verifies an elevated or sunken table sits on a real `FloorSlab` and is reachable from `1F`
 * via built-in deck steps, `extra.staircases` (`1F <-> 2F <-> 3F` / `Pit`), or bridge stairs.
 * Never returns `true` for floating tables outside every slab.
 */
export function isElevatedTableReachable(
  sl: TableSlot,
  extra: RoomCustomizationExtra | null | undefined,
  slabs: readonly FloorSlab[]
): boolean {
  const elev = sl.surfaceElevationY ?? 0;
  const hostSlab = slabs.find(
    (s) =>
      s.kind !== 'GROUND' &&
      Math.abs(s.elevationY - elev) <= 24 &&
      !(s.holes?.some((h) => isPointInRing(sl.x, sl.y, h))) &&
      isPointInSlab(sl.x, sl.y, s, 16)
  );
  if (!hostSlab) return false;

  const beacons = findNeedsStairsBeacons(slabs, extra?.staircases);
  if (!beacons.some((b) => b.slabId === hostSlab.id)) {
    return true;
  }

  // Augment beacon reachability with legacy built-in deck steps (any height) & bridge stairs
  const nonGround = slabs.filter((s) => s.kind !== 'GROUND');
  const asZones = nonGround.map(floorSlabToElevationZone);
  const reachable = new Set<string>(slabs.filter((s) => s.kind === 'GROUND').map((s) => s.id));
  const queue: FloorSlab[] = [];

  for (const s of nonGround) {
    if (!beacons.some((b) => b.slabId === s.id) || s.hasSteps) {
      reachable.add(s.id);
      queue.push(s);
    }
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curB = getSlabBounds(cur);
    const curZone = asZones.find((z) => z.id === cur.id);
    const curFusion = curZone ? computeDeckEdgeFusion(curZone, asZones) : null;

    for (const next of nonGround) {
      if (reachable.has(next.id)) continue;
      const nextB = getSlabBounds(next);
      const sameHeightTouch =
        Math.abs(cur.elevationY - next.elevationY) <= 12 &&
        curB.left <= nextB.right + 28 &&
        curB.right >= nextB.left - 28 &&
        curB.top <= nextB.bottom + 28 &&
        curB.bottom >= nextB.top - 28;
      const nextZone = asZones.find((z) => z.id === next.id);
      const nextFusion = nextZone ? computeDeckEdgeFusion(nextZone, asZones) : null;
      const bridged =
        Boolean(curFusion?.bridgeStairs.some((bs) => bs.targetZoneId === next.id)) ||
        Boolean(nextFusion?.bridgeStairs.some((bs) => bs.targetZoneId === cur.id));
      const stairLinked = (extra?.staircases ?? []).some((st) => {
        const dirX = Math.sin(st.rotationY);
        const dirY = -Math.cos(st.rotationY);
        const topX = st.x + dirX * (st.run * 0.5);
        const topY = st.y + dirY * (st.run * 0.5);
        const botX = st.x - dirX * (st.run * 0.5);
        const botY = st.y - dirY * (st.run * 0.5);
        return (
          (Math.abs(cur.elevationY - st.bottomY) <= 28 &&
            Math.abs(next.elevationY - st.topY) <= 28 &&
            isPointInSlab(botX, botY, cur, 84) &&
            isPointInSlab(topX, topY, next, 84)) ||
          (Math.abs(next.elevationY - st.bottomY) <= 28 &&
            Math.abs(cur.elevationY - st.topY) <= 28 &&
            isPointInSlab(botX, botY, next, 84) &&
            isPointInSlab(topX, topY, cur, 84))
        );
      });
      if (sameHeightTouch || bridged || stairLinked) {
        reachable.add(next.id);
        queue.push(next);
      }
    }
  }

  return reachable.has(hostSlab.id);
}
