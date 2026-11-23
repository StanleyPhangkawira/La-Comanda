import * as THREE from 'three';
import type { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import type { RoomWallPanel } from '../../utils/roomCustomizationTypes';
import { getCrossWorldMaterialById } from '../../utils/editor/crossWorldMaterials';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from './world1CameraMath';
import {
  bindCachedWallTileToMaterial,
  resolveWallThemeForSwatch,
} from './wallTileTextureCache';

export interface WallPanelsSyncParams {
  panels: readonly RoomWallPanel[];
  theme: Diorama2DThemeSpec;
  activeWallMaterialId?: string | null;
  activeTrimMaterialId?: string | null;
  usePbr: boolean;
  maxAnisotropy?: number;
}

export interface World1WallPanelsHandle {
  group: THREE.Group;
  sync: (params: WallPanelsSyncParams) => void;
  updateWallCutaways: (
    camera: THREE.Camera,
    allowOrbit: boolean,
    dt: number,
    roomCenterWx?: number,
    roomCenterWz?: number
  ) => void;
  dispose: () => void;
}

interface PooledWallPanelEntry {
  pivot: THREE.Group;
  corniceMesh: THREE.Mesh;
  geomKey: string;
  dispose: () => void;
}

function buildWallPanelMeshEntry(
  panel: RoomWallPanel,
  theme: Diorama2DThemeSpec,
  effectiveWallMatId: string | null,
  activeTrimMatId: string | null,
  usePbr: boolean,
  maxAnisotropy: number,
  geomKey: string
): PooledWallPanelEntry {
  const pivot = new THREE.Group();
  pivot.name = `wall_panel_3d_${panel.id}`;
  pivot.position.set(panel.x - WORLD1_CANON_CX, panel.bottomY, panel.y - WORLD1_CANON_CY);
  pivot.rotation.y = panel.rotationY;
  pivot.userData.wallPanelId = panel.id;
  pivot.userData.baseY = panel.bottomY;
  pivot.userData.baseScale = 1;

  const resolvedTheme = resolveWallThemeForSwatch(effectiveWallMatId, theme);
  const trimSw = getCrossWorldMaterialById(activeTrimMatId);
  const trimHex = trimSw?.primaryHex ?? resolvedTheme.worldTheme.wallOuterRim;

  const bodyMat = usePbr
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(resolvedTheme.worldTheme.wallBg),
        roughness: 0.78,
        metalness: 0.05,
      })
    : new THREE.MeshBasicMaterial({
        color: new THREE.Color(resolvedTheme.worldTheme.wallBg),
      });

  const unbindTex = bindCachedWallTileToMaterial({
    mat: bodyMat,
    theme,
    swatchId: effectiveWallMatId,
    wallLength: panel.length,
    maxAnisotropy,
  });

  const trimMat = usePbr
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(trimHex),
        roughness: 0.6,
        metalness: 0.14,
      })
    : new THREE.MeshBasicMaterial({ color: new THREE.Color(trimHex) });

  const bodyGeo = new THREE.BoxGeometry(panel.length, panel.height, panel.thickness);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.name =
    panel.id === 'wall_back'
      ? 'room_back_wall'
      : panel.id === 'wall_left'
      ? 'room_left_wall'
      : panel.id === 'wall_right'
      ? 'room_right_wall'
      : '';
  bodyMesh.position.set(0, panel.height * 0.5, 0);
  bodyMesh.receiveShadow = usePbr;
  bodyMesh.userData.isWallPanelBody = true;
  bodyMesh.userData.wallPanelId = panel.id;
  pivot.add(bodyMesh);

  const capGeo = new THREE.BoxGeometry(4, panel.height, panel.thickness + 2);
  const leftCap = new THREE.Mesh(capGeo, trimMat);
  leftCap.position.set(-panel.length * 0.5, panel.height * 0.5, 0);
  pivot.add(leftCap);

  const rightCap = new THREE.Mesh(capGeo, trimMat);
  rightCap.position.set(panel.length * 0.5, panel.height * 0.5, 0);
  pivot.add(rightCap);

  const corniceGeo = new THREE.BoxGeometry(panel.length + 8, 24, panel.thickness + 6);
  const corniceMesh = new THREE.Mesh(corniceGeo, trimMat);
  corniceMesh.position.set(0, panel.height + 12, 0);
  pivot.add(corniceMesh);

  return {
    pivot,
    corniceMesh,
    geomKey,
    dispose: () => {
      unbindTex();
      bodyGeo.dispose();
      capGeo.dispose();
      corniceGeo.dispose();
      bodyMat.dispose();
      trimMat.dispose();
    },
  };
}

/**
 * Per-ID pooled 3D thick architectural wall panel manager (`wall_panel_3d_${panel.id}`).
 * Renders unlit exact-palette `BoxGeometry` slabs with seamless `repeat.x = length / 280`
 * tile textures, end-caps, top cornice rim, and smooth orbit cutaway ducking.
 */
export function createWorld1WallPanelsManager(): World1WallPanelsHandle {
  const group = new THREE.Group();
  group.name = 'wall_panels_3d_root';

  const pool = new Map<string, PooledWallPanelEntry>();
  let lastFastSig = '';

  const sync = (params: WallPanelsSyncParams) => {
    const {
      panels,
      theme,
      activeWallMaterialId = null,
      activeTrimMaterialId = null,
      usePbr,
      maxAnisotropy = 4,
    } = params;

    const fastSig = `${theme.id}|${activeWallMaterialId ?? ''}|${activeTrimMaterialId ?? ''}|${usePbr ? 1 : 0}|${panels.length}|${panels
      .map(
        (p) =>
          `${p.id}:${Math.round(p.x)}:${Math.round(p.y)}:${Math.round(p.length)}:${Math.round(p.bottomY)}:${Math.round(p.height)}:${Math.round(p.thickness)}:${p.rotationY.toFixed(3)}:${p.wallMaterialId ?? ''}`
      )
      .join(';')}`;
    if (fastSig === lastFastSig) return;
    lastFastSig = fastSig;

    const activeIds = new Set<string>();
    for (const panel of panels) {
      activeIds.add(panel.id);
      const effectiveMat = panel.wallMaterialId ?? activeWallMaterialId ?? null;
      const geomKey = `${Math.round(panel.length)}|${Math.round(panel.height)}|${Math.round(panel.thickness)}|${theme.id}|${effectiveMat ?? ''}|${activeTrimMaterialId ?? ''}|${usePbr ? 1 : 0}`;
      const existing = pool.get(panel.id);

      if (existing && existing.geomKey === geomKey) {
        existing.pivot.position.set(
          panel.x - WORLD1_CANON_CX,
          panel.bottomY,
          panel.y - WORLD1_CANON_CY
        );
        existing.pivot.rotation.y = panel.rotationY;
        existing.pivot.userData.baseY = panel.bottomY;
        continue;
      }

      const prevScaleY = existing ? existing.pivot.scale.y : 1;
      if (existing) {
        group.remove(existing.pivot);
        existing.dispose();
      }
      const built = buildWallPanelMeshEntry(
        panel,
        theme,
        effectiveMat,
        activeTrimMaterialId,
        usePbr,
        maxAnisotropy,
        geomKey
      );
      built.pivot.scale.y = prevScaleY;
      built.corniceMesh.visible = prevScaleY > 0.72;
      group.add(built.pivot);
      pool.set(panel.id, built);
    }

    for (const [id, entry] of pool.entries()) {
      if (!activeIds.has(id)) {
        group.remove(entry.pivot);
        entry.dispose();
        pool.delete(id);
      }
    }
  };

  const updateWallCutaways = (
    camera: THREE.Camera,
    allowOrbit: boolean,
    dt: number,
    roomCenterWx = 0,
    roomCenterWz = 0
  ) => {
    const lerpAmt = Math.min(1, Math.max(0.05, dt * 11));
    const camX = camera.position.x;
    const camZ = camera.position.z;

    for (const entry of pool.values()) {
      let duck = false;
      if (allowOrbit) {
        const outX = entry.pivot.position.x - roomCenterWx;
        const outZ = entry.pivot.position.z - roomCenterWz;
        const outLen = Math.hypot(outX, outZ);
        if (outLen > 60) {
          const toCamX = camX - entry.pivot.position.x;
          const toCamZ = camZ - entry.pivot.position.z;
          const distOutside = (toCamX * outX + toCamZ * outZ) / outLen;
          duck = distOutside > 140;
        }
      }
      const targetScaleY = duck ? 0.14 : 1.0;
      entry.pivot.scale.y += (targetScaleY - entry.pivot.scale.y) * lerpAmt;
      entry.corniceMesh.visible = entry.pivot.scale.y > 0.72;
    }
  };

  const dispose = () => {
    for (const entry of pool.values()) {
      group.remove(entry.pivot);
      entry.dispose();
    }
    pool.clear();
    lastFastSig = '';
    group.clear();
  };

  return { group, sync, updateWallCutaways, dispose };
}
