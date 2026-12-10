import * as THREE from 'three';
import type { FloorSlab, RoomElevationZone } from '../../utils/roomCustomizationTypes';
import {
  computePolygonBounds,
  ensureRingOrientation,
  polygonSignedArea,
  rectToContour,
} from '../../utils/editor/polygonGeometryHelpers';
import { canonToWorld3D } from './world1CameraMath';

export interface World1ShadowCatcherHandle {
  group: THREE.Group;
  sync: (params: {
    active: boolean;
    dims: { leftX: number; rightX: number; topY: number; botY: number } | null;
    elevationZones?: readonly RoomElevationZone[];
    floorSlabs?: readonly FloorSlab[];
    casterGroups: Array<THREE.Object3D | null | undefined>;
  }) => void;
  dispose: () => void;
}

interface PooledElevCatcher {
  mesh: THREE.Mesh;
  geo: THREE.BufferGeometry;
  geomSig: string;
}

function makeWallAoGradientTex(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, 'rgba(45, 23, 43, 0.24)');
  grad.addColorStop(0.45, 'rgba(45, 23, 43, 0.08)');
  grad.addColorStop(1, 'rgba(45, 23, 43, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function isOpaqueShadowCaster(obj: THREE.Object3D): obj is THREE.Mesh {
  if (!(obj instanceof THREE.Mesh)) return false;
  if (!obj.visible) return false;
  if (obj.userData?.noShadowCast || obj.userData?.skipPbrShadowCast) return false;
  const name = obj.name || '';
  if (
    name.includes('shadow') ||
    name.includes('halo') ||
    name.includes('glow') ||
    name.includes('outline') ||
    name.includes('beam') ||
    name.includes('rug') ||
    name.includes('carpet')
  ) {
    return false;
  }
  const mat = obj.material;
  if (Array.isArray(mat)) return true;
  if (!mat) return false;
  if (mat.blending === THREE.AdditiveBlending) return false;
  if (mat.transparent && (mat.opacity ?? 1) < 0.55) return false;
  if (obj.geometry instanceof THREE.PlaneGeometry) return false;
  return true;
}

function buildCatcherShapeGeo(
  contour: ReadonlyArray<readonly [number, number]>,
  holes: ReadonlyArray<ReadonlyArray<readonly [number, number]>> | undefined,
  centerX: number,
  centerY: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < contour.length; i++) {
    const sx = contour[i][0] - centerX;
    const sy = -(contour[i][1] - centerY);
    if (i === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  }
  shape.closePath();
  if (holes) {
    for (const h of holes) {
      if (h.length < 3 || Math.abs(polygonSignedArea(h)) <= 4) continue;
      const ccw = ensureRingOrientation(
        h.map(([x, y]) => [x, y] as [number, number]),
        false
      );
      const path = new THREE.Path();
      for (let i = 0; i < ccw.length; i++) {
        const sx = ccw[i][0] - centerX;
        const sy = -(ccw[i][1] - centerY);
        if (i === 0) path.moveTo(sx, sy);
        else path.lineTo(sx, sy);
      }
      path.closePath();
      shape.holes.push(path);
    }
  }
  const geo = new THREE.ShapeGeometry(shape, 1);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * Color-faithful warm-plum soft shadow layer:
 * Keeps `renderer.toneMapping = NoToneMapping` and ALL base art 100% untouched while
 * rendering exact contour-matched `ShapeGeometry` shadow catchers on raised slabs (`elev + 0.35`),
 * skipping sunken pits occluded below `y = 0`.
 */
export function createWorld1ShadowCatcher3D(): World1ShadowCatcherHandle {
  const group = new THREE.Group();
  group.name = 'world1_color_faithful_shadows';

  const shadowMat = new THREE.ShadowMaterial({
    color: new THREE.Color('#2D172B'),
    opacity: 0.17,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const groundGeo = new THREE.PlaneGeometry(6600, 4600);
  const groundPlane = new THREE.Mesh(groundGeo, shadowMat);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.set(0, 0.55, 0);
  groundPlane.receiveShadow = true;
  groundPlane.renderOrder = 1;
  groundPlane.userData.noShadowCast = true;
  group.add(groundPlane);

  const aoTex = makeWallAoGradientTex();
  const aoMat = new THREE.MeshBasicMaterial({
    map: aoTex,
    color: new THREE.Color('#2D172B'),
    transparent: true,
    opacity: aoTex ? 1 : 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const unitPlaneGeo = new THREE.PlaneGeometry(1, 1);

  const backAo = new THREE.Mesh(unitPlaneGeo, aoMat);
  backAo.rotation.x = -Math.PI / 2;
  backAo.userData.noShadowCast = true;
  backAo.renderOrder = 1;

  const leftAo = new THREE.Mesh(unitPlaneGeo, aoMat);
  leftAo.rotation.x = -Math.PI / 2;
  leftAo.rotation.z = Math.PI / 2;
  leftAo.userData.noShadowCast = true;
  leftAo.renderOrder = 1;

  const rightAo = new THREE.Mesh(unitPlaneGeo, aoMat);
  rightAo.rotation.x = -Math.PI / 2;
  rightAo.rotation.z = -Math.PI / 2;
  rightAo.userData.noShadowCast = true;
  rightAo.renderOrder = 1;

  group.add(backAo, leftAo, rightAo);

  const elevCatchers = new Map<string, PooledElevCatcher>();
  const elevGroup = new THREE.Group();
  elevGroup.name = 'elevated_shadow_catchers';
  group.add(elevGroup);

  let lastDimsSig = '';
  let lastZoneSig = '';
  let lastCasterSig = '';

  const sync: World1ShadowCatcherHandle['sync'] = ({
    active,
    dims,
    elevationZones,
    floorSlabs,
    casterGroups,
  }) => {
    group.visible = active;
    if (!active) return;

    if (dims) {
      const sig = `${Math.round(dims.leftX)}:${Math.round(dims.rightX)}:${Math.round(
        dims.topY
      )}:${Math.round(dims.botY)}`;
      if (sig !== lastDimsSig) {
        lastDimsSig = sig;
        const w = Math.max(64, dims.rightX - dims.leftX);
        const d = Math.max(64, dims.botY - dims.topY);
        const cx = (dims.leftX + dims.rightX) * 0.5;
        const cy = (dims.topY + dims.botY) * 0.5;
        const stripDepth = 46;

        const [bx, , bz] = canonToWorld3D(cx, dims.topY + stripDepth * 0.5, 0);
        backAo.position.set(bx, 0.72, bz);
        backAo.scale.set(w, stripDepth, 1);

        const [lx, , lz] = canonToWorld3D(dims.leftX + stripDepth * 0.5, cy, 0);
        leftAo.position.set(lx, 0.72, lz);
        leftAo.scale.set(d, stripDepth, 1);

        const [rx, , rz] = canonToWorld3D(dims.rightX - stripDepth * 0.5, cy, 0);
        rightAo.position.set(rx, 0.72, rz);
        rightAo.scale.set(d, stripDepth, 1);
      }
      backAo.visible = true;
      leftAo.visible = true;
      rightAo.visible = true;
    } else {
      backAo.visible = false;
      leftAo.visible = false;
      rightAo.visible = false;
    }

    const targets: Array<{
      id: string;
      elevationY: number;
      contour: ReadonlyArray<readonly [number, number]>;
      holes?: ReadonlyArray<ReadonlyArray<readonly [number, number]>>;
    }> = [];

    if (floorSlabs && floorSlabs.length > 0) {
      for (const s of floorSlabs) {
        if (s.kind === 'GROUND' || s.elevationY < 2) continue;
        targets.push({ id: s.id, elevationY: s.elevationY, contour: s.contour, holes: s.holes });
      }
    } else {
      for (const z of elevationZones ?? []) {
        if (z.elevation < 2) continue;
        const contour =
          z.contour && z.contour.length >= 4
            ? z.contour
            : rectToContour(z.x - z.w * 0.5, z.y - z.d * 0.5, z.x + z.w * 0.5, z.y + z.d * 0.5);
        targets.push({ id: z.id, elevationY: z.elevation, contour });
      }
    }

    const zoneSig = targets
      .map((t) => {
        const b = computePolygonBounds(t.contour);
        return `${t.id}:${Math.round(b.centerX)}:${Math.round(b.centerY)}:${Math.round(
          t.elevationY
        )}:${t.contour.length}:${t.holes?.length ?? 0}:${Math.round(b.width)}x${Math.round(
          b.height
        )}`;
      })
      .join('|');

    if (zoneSig !== lastZoneSig) {
      lastZoneSig = zoneSig;
      const seen = new Set<string>();
      for (const t of targets) {
        seen.add(t.id);
        const b = computePolygonBounds(t.contour);
        const [wx, , wz] = canonToWorld3D(b.centerX, b.centerY, 0);
        const relContour = t.contour
          .map(([px, py]) => `${Math.round(px - b.centerX)},${Math.round(py - b.centerY)}`)
          .join(';');
        const relHoles = (t.holes ?? [])
          .map((h) =>
            h.map(([hx, hy]) => `${Math.round(hx - b.centerX)},${Math.round(hy - b.centerY)}`).join(';')
          )
          .join('/');
        const geomSig = `${relContour}|${relHoles}`;

        const existing = elevCatchers.get(t.id);
        if (existing && existing.geomSig === geomSig) {
          existing.mesh.position.set(wx, t.elevationY + 0.35, wz);
          continue;
        }
        if (existing) {
          elevGroup.remove(existing.mesh);
          existing.geo.dispose();
        }
        const geo = buildCatcherShapeGeo(t.contour, t.holes, b.centerX, b.centerY);
        const mesh = new THREE.Mesh(geo, shadowMat);
        mesh.position.set(wx, t.elevationY + 0.35, wz);
        mesh.receiveShadow = true;
        mesh.renderOrder = 1;
        mesh.userData.noShadowCast = true;
        elevGroup.add(mesh);
        elevCatchers.set(t.id, { mesh, geo, geomSig });
      }
      for (const [id, entry] of Array.from(elevCatchers.entries())) {
        if (!seen.has(id)) {
          elevGroup.remove(entry.mesh);
          entry.geo.dispose();
          elevCatchers.delete(id);
        }
      }
    }

    const casterSig = `${lastDimsSig}|${lastZoneSig}|${casterGroups
      .map((g) => (g ? `${g.id}:${g.children.length}` : '0'))
      .join(',')}`;
    if (casterSig !== lastCasterSig) {
      lastCasterSig = casterSig;
      for (let g = 0; g < casterGroups.length; g++) {
        const root = casterGroups[g];
        if (!root) continue;
        root.traverse((obj) => {
          if (isOpaqueShadowCaster(obj) && !obj.castShadow) {
            obj.castShadow = true;
          }
        });
      }
    }
  };

  const dispose = () => {
    groundGeo.dispose();
    unitPlaneGeo.dispose();
    for (const entry of elevCatchers.values()) {
      entry.geo.dispose();
    }
    elevCatchers.clear();
    shadowMat.dispose();
    aoMat.dispose();
    aoTex?.dispose();
    group.clear();
  };

  return { group, sync, dispose };
}
