import * as THREE from 'three';
import type { RoomElevationZone } from '../../utils/roomCustomizationTypes';
import { canonToWorld3D } from './world1CameraMath';

export interface World1ShadowCatcherHandle {
  group: THREE.Group;
  sync: (params: {
    active: boolean;
    dims: { leftX: number; rightX: number; topY: number; botY: number } | null;
    elevationZones?: readonly RoomElevationZone[];
    casterGroups: Array<THREE.Object3D | null | undefined>;
  }) => void;
  dispose: () => void;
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
  if (obj.userData?.noShadowCast) return false;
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

/**
 * Color-faithful warm-plum soft shadow layer:
 * Keeps `renderer.toneMapping = NoToneMapping` and ALL `MeshBasicMaterial` art 100% untouched
 * while receiving soft directional sunlight shadows (`PCFSoftShadowMap`) onto floors, free slabs,
 * and wall bases so the diorama gains rich grounded depth without shifting a single base color.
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

  // Main ground shadow catcher (sized generously to cover the 300% expanded build workspace)
  const groundGeo = new THREE.PlaneGeometry(6600, 4600);
  const groundPlane = new THREE.Mesh(groundGeo, shadowMat);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.set(0, 0.55, 0);
  groundPlane.receiveShadow = true;
  groundPlane.renderOrder = 1;
  groundPlane.userData.noShadowCast = true;
  group.add(groundPlane);

  // Subtle warm-plum ambient occlusion strips hugging the inner back, left & right wall bases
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

  // Pooled elevated slab shadow catchers (so tables/props/fences on raised floors cast soft shadows too!)
  const elevCatchers = new Map<string, THREE.Mesh>();
  const elevGroup = new THREE.Group();
  elevGroup.name = 'elevated_shadow_catchers';
  group.add(elevGroup);

  let lastDimsSig = '';
  let lastZoneSig = '';
  let frameTick = 0;

  const sync: World1ShadowCatcherHandle['sync'] = ({
    active,
    dims,
    elevationZones,
    casterGroups,
  }) => {
    group.visible = active;
    if (!active) return;

    // Sync inner wall-base soft ambient occlusion strips when room dims change
    if (dims) {
      const sig = `${Math.round(dims.leftX)}:${Math.round(dims.rightX)}:${Math.round(dims.topY)}:${Math.round(dims.botY)}`;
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

    // Sync elevated floor/deck shadow-catcher planes
    const zones = elevationZones ?? [];
    const zoneSig = zones
      .map((z) => `${z.id}:${Math.round(z.x)}:${Math.round(z.y)}:${Math.round(z.w)}:${Math.round(z.d)}:${Math.round(z.elevation)}`)
      .join('|');
    if (zoneSig !== lastZoneSig) {
      lastZoneSig = zoneSig;
      const seen = new Set<string>();
      for (const z of zones) {
        if (Math.abs(z.elevation) < 2) continue;
        seen.add(z.id);
        let plane = elevCatchers.get(z.id);
        if (!plane) {
          plane = new THREE.Mesh(unitPlaneGeo, shadowMat);
          plane.rotation.x = -Math.PI / 2;
          plane.receiveShadow = true;
          plane.renderOrder = 1;
          plane.userData.noShadowCast = true;
          elevCatchers.set(z.id, plane);
          elevGroup.add(plane);
        }
        const [wx, , wz] = canonToWorld3D(z.x, z.y, 0);
        plane.position.set(wx, z.elevation + 0.55, wz);
        plane.scale.set(Math.max(16, z.w - 4), Math.max(16, z.d - 4), 1);
      }
      for (const [id, mesh] of Array.from(elevCatchers.entries())) {
        if (!seen.has(id)) {
          elevGroup.remove(mesh);
          elevCatchers.delete(id);
        }
      }
    }

    // Tag opaque scene meshes as shadow casters periodically (zero allocations; handles newly added props/fences/stairs)
    frameTick += 1;
    if (frameTick === 1 || frameTick % 12 === 0) {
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
    shadowMat.dispose();
    aoMat.dispose();
    aoTex?.dispose();
    elevCatchers.clear();
    group.clear();
  };

  return { group, sync, dispose };
}
