import * as THREE from 'three';
import {
  FloorZoneNode,
  ZoneEdgeSide,
  ZonePortal,
} from '../../engine/topology/floorZoneGraphTypes';
import { splitEdgeInterval } from '../../engine/topology/floorZoneGraphBuilder';
import { canonToWorld3D } from './world1CameraMath';
import { ExperimentalPbrFactory } from './experimental/experimentalPbrMaterials';

export interface ZoneMaterialColors {
  floor: string;
  trim: string;
  rail: string;
  stair: string;
}

const DEFAULT_ZONE_COLORS: ZoneMaterialColors = {
  floor: '#A46F43',
  trim: '#694022',
  rail: '#D6A44A',
  stair: '#8E5A31',
};

function makeZoneMat(
  f: ExperimentalPbrFactory,
  color: string,
  usePbr: boolean,
  opts: { roughness?: number; metalness?: number } = {}
): THREE.Material {
  if (usePbr) {
    return f.std(color, {
      roughness: opts.roughness ?? 0.62,
      metalness: opts.metalness ?? 0.14,
    });
  }
  return f.trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(color) }));
}

function addZonePerimeterRailings(params: {
  group: THREE.Group;
  f: ExperimentalPbrFactory;
  zone: FloorZoneNode;
  portals: readonly ZonePortal[];
  railMat: THREE.Material;
  trimMat: THREE.Material;
}) {
  const { group, f, zone, portals, railMat, trimMat } = params;
  const { left, right, top, bottom } = zone.bounds;
  const baseElev = zone.elevationY;
  const railHeight = 36;
  const topY = baseElev + railHeight;
  const sides: ZoneEdgeSide[] = ['front', 'back', 'left', 'right'];
  const linked = portals.filter((p) => p.fromZoneId === zone.id || p.toZoneId === zone.id);

  for (const side of sides) {
    const gaps = linked
      .filter((p) => p.side === side)
      .map((p) => {
        const mid =
          side === 'front' || side === 'back'
            ? (p.fromPoint.x + p.toPoint.x) * 0.5
            : (p.fromPoint.y + p.toPoint.y) * 0.5;
        return { a: mid - p.width * 0.5, b: mid + p.width * 0.5 };
      });

    if (side === 'front' || side === 'back') {
      const canonY = side === 'front' ? bottom - 4 : top + 4;
      for (const [sx, ex] of splitEdgeInterval(left, right, gaps)) {
        const segW = Math.max(8, ex - sx);
        const [wx, , wz] = canonToWorld3D((sx + ex) * 0.5, canonY, 0);
        group.add(f.box(segW, 5, 6, railMat, wx, topY, wz));
        group.add(f.box(segW, 3, 5, trimMat, wx, baseElev + 16, wz));
        group.add(f.cyl(3, 3, railHeight, 8, railMat, wx - segW * 0.44, baseElev + railHeight * 0.5, wz));
        group.add(f.cyl(3, 3, railHeight, 8, railMat, wx + segW * 0.44, baseElev + railHeight * 0.5, wz));
      }
    } else {
      const canonX = side === 'left' ? left + 4 : right - 4;
      for (const [sy, ey] of splitEdgeInterval(top, bottom, gaps)) {
        const segD = Math.max(8, ey - sy);
        const [wx, , wz] = canonToWorld3D(canonX, (sy + ey) * 0.5, 0);
        group.add(f.box(6, 5, segD, railMat, wx, topY, wz));
        group.add(f.box(5, 3, segD, trimMat, wx, baseElev + 16, wz));
        group.add(f.cyl(3, 3, railHeight, 8, railMat, wx, baseElev + railHeight * 0.5, wz - segD * 0.44));
        group.add(f.cyl(3, 3, railHeight, 8, railMat, wx, baseElev + railHeight * 0.5, wz + segD * 0.44));
      }
    }
  }
}

function addPortalGeometry(params: {
  group: THREE.Group;
  f: ExperimentalPbrFactory;
  portal: ZonePortal;
  zoneById: Map<string, FloorZoneNode>;
  stairMat: THREE.Material;
  railMat: THREE.Material;
  trimMat: THREE.Material;
}) {
  const { group, f, portal, zoneById, stairMat, railMat, trimMat } = params;
  const fromY = zoneById.get(portal.fromZoneId)?.elevationY ?? 0;
  const toY = zoneById.get(portal.toZoneId)?.elevationY ?? 0;
  const [fx, , fz] = canonToWorld3D(portal.fromPoint.x, portal.fromPoint.y, 0);
  const [tx, , tz] = canonToWorld3D(portal.toPoint.x, portal.toPoint.y, 0);
  const span = Math.max(18, Math.hypot(tx - fx, tz - fz));
  const yaw = Math.atan2(tx - fx, tz - fz);

  const portalGrp = new THREE.Group();
  portalGrp.position.set((fx + tx) * 0.5, 0, (fz + tz) * 0.5);
  portalGrp.rotation.y = yaw;

  if (portal.kind === 'archway') {
    const baseElev = Math.max(fromY, toY);
    const halfSpanW = portal.width * 0.5;
    portalGrp.add(f.box(10, 74, 12, trimMat, -halfSpanW, baseElev + 37, 0));
    portalGrp.add(f.box(10, 74, 12, trimMat, halfSpanW, baseElev + 37, 0));
    portalGrp.add(f.box(portal.width + 14, 10, 14, railMat, 0, baseElev + 76, 0));
    group.add(portalGrp);
    return;
  }

  if (portal.kind === 'ramp') {
    const low = Math.min(fromY, toY);
    const high = Math.max(fromY, toY);
    const rise = high - low;
    const slopeLen = Math.hypot(span, rise);
    const pitch = Math.atan2(rise, span) * (toY >= fromY ? -1 : 1);
    const plank = f.box(portal.width, 6, slopeLen, stairMat, 0, (fromY + toY) * 0.5, 0);
    plank.rotation.x = pitch;
    portalGrp.add(plank);
    for (const sx of [-portal.width * 0.5, portal.width * 0.5]) {
      const cheek = f.box(5, 16, slopeLen, railMat, sx, (fromY + toY) * 0.5 + 8, 0);
      cheek.rotation.x = pitch;
      portalGrp.add(cheek);
    }
    group.add(portalGrp);
    return;
  }

  // Stepped 3D Staircase
  const steps = Math.max(3, Math.min(8, Math.round(Math.abs(toY - fromY) / 9)));
  const treadD = span / steps;
  for (let i = 0; i < steps; i++) {
    const t = (i + 1) / steps;
    const stepTop = fromY + (toY - fromY) * t;
    const h = Math.max(6, Math.abs(stepTop));
    const zPos = -span * 0.5 + (i + 0.5) * treadD;
    portalGrp.add(f.box(portal.width, h, treadD + 2, stairMat, 0, h * 0.5, zPos));
  }
  const midElev = (fromY + toY) * 0.5 + 22;
  portalGrp.add(f.box(4, 24, span, railMat, -portal.width * 0.5 - 2, midElev, 0));
  portalGrp.add(f.box(4, 24, span, railMat, portal.width * 0.5 + 2, midElev, 0));
  group.add(portalGrp);
}

/**
 * Generates multi-floor zone floor slabs, auto-joined perimeter railings with portal gaps,
 * stepped 3D staircases, inclined ramps, and framed archways inside a Three.js `Group`.
 */
export function buildZoneStairsAndRailings3D(params: {
  f: ExperimentalPbrFactory;
  zones: readonly FloorZoneNode[];
  portals: readonly ZonePortal[];
  usePbr: boolean;
  resolveColors?: (zone: FloorZoneNode) => Partial<ZoneMaterialColors>;
}): THREE.Group {
  const { f, zones, portals, usePbr, resolveColors } = params;
  const group = new THREE.Group();
  group.name = 'multi_floor_zones_and_portals_3d';

  const zoneById = new Map(zones.map((z) => [z.id, z]));
  const groundElevColor = resolveColors?.(zones[0]) ?? {};
  const sharedRail = makeZoneMat(f, groundElevColor.rail ?? DEFAULT_ZONE_COLORS.rail, usePbr, {
    roughness: 0.3,
    metalness: 0.72,
  });
  const sharedTrim = makeZoneMat(f, groundElevColor.trim ?? DEFAULT_ZONE_COLORS.trim, usePbr, {
    roughness: 0.7,
  });
  const sharedStair = makeZoneMat(f, groundElevColor.stair ?? DEFAULT_ZONE_COLORS.stair, usePbr, {
    roughness: 0.65,
  });

  for (const z of zones) {
    if (z.id === 'ground') continue;
    const colors = { ...DEFAULT_ZONE_COLORS, ...resolveColors?.(z) };
    const floorMat = makeZoneMat(f, colors.floor, usePbr, { roughness: 0.62 });
    const trimMat = makeZoneMat(f, colors.trim, usePbr, { roughness: 0.72 });
    const railMat = makeZoneMat(f, colors.rail, usePbr, { roughness: 0.3, metalness: 0.72 });

    const w = Math.max(40, z.bounds.right - z.bounds.left);
    const d = Math.max(40, z.bounds.bottom - z.bounds.top);
    const cx = (z.bounds.left + z.bounds.right) * 0.5;
    const cy = (z.bounds.top + z.bounds.bottom) * 0.5;
    const [wx, , wz] = canonToWorld3D(cx, cy, 0);

    const slabH = Math.max(10, Math.min(28, Math.abs(z.elevationY) * 0.45 + 10));
    const zoneGrp = new THREE.Group();
    zoneGrp.name = `elev_3d_${z.id}`;
    zoneGrp.userData.baseY = 0;
    zoneGrp.userData.baseScale = 1;
    zoneGrp.add(f.box(w + 6, 4, d + 6, floorMat, wx, z.elevationY + 2, wz));
    zoneGrp.add(f.box(w, slabH, d, trimMat, wx, z.elevationY - slabH * 0.5, wz));

    if (z.hasRailing !== false) {
      addZonePerimeterRailings({ group: zoneGrp, f, zone: z, portals, railMat, trimMat });
    }
    group.add(zoneGrp);
  }

  for (const portal of portals) {
    addPortalGeometry({
      group,
      f,
      portal,
      zoneById,
      stairMat: sharedStair,
      railMat: sharedRail,
      trimMat: sharedTrim,
    });
  }

  return group;
}
