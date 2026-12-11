import * as THREE from 'three';
import type { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import type { WallSide } from '../../utils/customRoomLayout';
import type { RoomWallOpening, RoomWallPanel } from '../../utils/roomCustomizationTypes';
import { getCrossWorldMaterialById } from '../../utils/editor/crossWorldMaterials';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from './world1CameraMath';
import {
  bindCachedWallTileToMaterial,
  computeWallTileRepeatX,
  resolveWallThemeForSwatch,
} from './wallTileTextureCache';
import { isStylizedPbrBevelsEnabled } from './world1StylizedPbr';
import { getWorldVisualDefinition } from '../../worlds/worldVisualRegistry';
import {
  SolvedWallPanelMeta,
  solveWallGraph,
} from '../../utils/editor/wallGraphSolver';
import { resolveWallOpeningsForPanel } from '../../utils/editor/wallOpeningSolver';
import {
  buildPiercedWallBody3D,
  PiercedWallBody3D,
} from './world1WallOpeningMeshBuilder';
import {
  applyCornerPostInPlace,
  buildCornerPostEntry,
  PooledCornerPostEntry,
  queryWallCutawayScaleAt,
  stepWallCutawayDuck,
} from './world1WallCornerAndCutaway';

export interface WallPanelsSyncParams {
  panels: readonly RoomWallPanel[];
  theme: Diorama2DThemeSpec;
  activeWallMaterialId?: string | null;
  activeTrimMaterialId?: string | null;
  autoOpeningsByWallId?: Record<string, RoomWallOpening[]>;
  usePbr: boolean;
  maxAnisotropy?: number;
  experimentalWorldMode?: boolean;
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
  getWallCutawayScaleAt: (canonX: number, canonY: number, wall?: WallSide) => number;
  dispose: () => void;
}

interface PooledWallPanelEntry {
  pivot: THREE.Group;
  bodyMesh: THREE.Mesh;
  bodyMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  trimMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  leftCap: THREE.Mesh;
  rightCap: THREE.Mesh;
  corniceMesh: THREE.Mesh;
  soffitMesh: THREE.Mesh;
  piercedBody: PiercedWallBody3D | null;
  openingsSig: string;
  matKey: string;
  dispose: () => void;
}

const SHARED_UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);

function applyWallPanelScaleInPlace(
  entry: PooledWallPanelEntry,
  panel: RoomWallPanel,
  meta?: SolvedWallPanelMeta
) {
  const len = Math.max(1, panel.length);
  const h = Math.max(1, panel.height);
  const t = Math.max(4, panel.thickness);
  entry.pivot.position.set(panel.x - WORLD1_CANON_CX, panel.bottomY, panel.y - WORLD1_CANON_CY);
  entry.pivot.rotation.y = panel.rotationY;
  entry.pivot.userData.baseY = panel.bottomY;
  entry.pivot.userData.storyElevY = panel.bottomY;

  const repeatX = computeWallTileRepeatX(len);
  const uvOffsetX = meta?.uvOffsetX ?? 0;
  entry.bodyMat.userData.wallRepeatX = repeatX;
  entry.bodyMat.userData.wallUvOffsetX = uvOffsetX;
  entry.bodyMesh.scale.set(len, h, t);
  entry.bodyMesh.position.set(0, h * 0.5, 0);
  if (entry.bodyMat.map) {
    entry.bodyMat.map.repeat.x = repeatX;
    entry.bodyMat.map.offset.x = uvOffsetX;
  }
  if (entry.bodyMat instanceof THREE.MeshStandardMaterial) {
    if (entry.bodyMat.normalMap) {
      entry.bodyMat.normalMap.repeat.x = repeatX;
      entry.bodyMat.normalMap.offset.x = uvOffsetX;
    }
    if (entry.bodyMat.roughnessMap) {
      entry.bodyMat.roughnessMap.repeat.x = repeatX;
      entry.bodyMat.roughnessMap.offset.x = uvOffsetX;
    }
  }

  entry.leftCap.visible = !meta?.suppressLeftCap;
  entry.leftCap.scale.set(4, h, t + 2);
  entry.leftCap.position.set(-len * 0.5, h * 0.5, 0);
  entry.rightCap.visible = !meta?.suppressRightCap;
  entry.rightCap.scale.set(4, h, t + 2);
  entry.rightCap.position.set(len * 0.5, h * 0.5, 0);

  const isHalfWall = meta ? meta.semanticKind === 'HALF_WALL' : h <= 128 && (panel.bottomY ?? 0) <= 16;
  const isFloatingLintel = meta
    ? meta.semanticKind === 'FLOATING_LINTEL'
    : (panel.bottomY ?? 0) >= 140;
  const corniceH = isHalfWall ? 10 : 24;
  const trimL = meta?.corniceTrimLeft ?? 0;
  const trimR = meta?.corniceTrimRight ?? 0;
  const corniceLen = Math.max(8, len + 8 - trimL - trimR);
  const corniceOffsetX = (trimL - trimR) * 0.5;
  entry.corniceMesh.scale.set(corniceLen, corniceH, t + (isHalfWall ? 10 : 6));
  entry.corniceMesh.position.set(corniceOffsetX, h + corniceH * 0.5, 0);

  entry.soffitMesh.visible = isFloatingLintel;
  if (isFloatingLintel) {
    entry.soffitMesh.scale.set(len + 4, 10, t + 6);
    entry.soffitMesh.position.set(0, 5, 0);
  }
}

function syncPiercedWallOpenings(
  entry: PooledWallPanelEntry,
  panel: RoomWallPanel,
  openings: readonly RoomWallOpening[],
  meta: SolvedWallPanelMeta | undefined,
  usePbr: boolean
) {
  if (openings.length === 0) {
    if (entry.piercedBody) {
      entry.pivot.remove(entry.piercedBody.group);
      entry.piercedBody.dispose();
      entry.piercedBody = null;
      entry.openingsSig = '';
    }
    entry.bodyMesh.visible = true;
    return;
  }
  const sig = `${Math.round(panel.length)}:${Math.round(panel.height)}:${Math.round(panel.thickness)}:${(meta?.uvOffsetX ?? 0).toFixed(3)}|${openings
    .map(
      (o) =>
        `${o.id}:${o.kind}:${o.offsetAlong}:${o.width}:${o.sillY}:${o.height}:${o.frameColor ?? ''}:${o.windowStyle ?? ''}:${o.shutterColor ?? ''}`
    )
    .join(',')}`;
  entry.bodyMesh.visible = false;
  if (entry.openingsSig === sig && entry.piercedBody) return;
  if (entry.piercedBody) {
    entry.pivot.remove(entry.piercedBody.group);
    entry.piercedBody.dispose();
  }
  const built = buildPiercedWallBody3D({
    panel,
    openings,
    bodyMat: entry.bodyMat,
    trimMat: entry.trimMat,
    uvOffsetX: meta?.uvOffsetX ?? 0,
    usePbr,
  });
  entry.pivot.add(built.group);
  entry.piercedBody = built;
  entry.openingsSig = sig;
}

function buildWallPanelMeshEntry(
  panel: RoomWallPanel,
  theme: Diorama2DThemeSpec,
  effectiveWallMatId: string | null,
  activeTrimMatId: string | null,
  usePbr: boolean,
  maxAnisotropy: number,
  matKey: string,
  meta?: SolvedWallPanelMeta,
  openings: readonly RoomWallOpening[] = [],
  experimentalWorldMode = true
): PooledWallPanelEntry {
  const pivot = new THREE.Group();
  pivot.name = `wall_panel_3d_${panel.id}`;
  pivot.userData.wallPanelId = panel.id;
  pivot.userData.baseY = panel.bottomY;
  pivot.userData.baseScale = 1;
  pivot.userData.cutawayScaleY = 1;

  const resolvedTheme = resolveWallThemeForSwatch(effectiveWallMatId, theme);
  const resolvedVisual = getWorldVisualDefinition(resolvedTheme.id, experimentalWorldMode);
  const trimSw = getCrossWorldMaterialById(activeTrimMatId);
  const isStylizedWood = usePbr && isStylizedPbrBevelsEnabled() && !effectiveWallMatId;
  const trimHex =
    trimSw?.primaryHex ??
    (isStylizedWood
      ? resolvedVisual.pbrPalette?.wallTrimHex ?? resolvedTheme.worldTheme.wallOuterRim
      : resolvedTheme.worldTheme.wallOuterRim);

  const bodyMat = usePbr
    ? new THREE.MeshStandardMaterial({
        color: resolvedTheme.worldTheme.wallBg,
        roughness: 0.56,
        metalness: 0.04,
        envMapIntensity: 0.48,
      })
    : new THREE.MeshBasicMaterial({ color: resolvedTheme.worldTheme.wallBg });

  const unbindTex = bindCachedWallTileToMaterial({
    mat: bodyMat,
    theme,
    swatchId: effectiveWallMatId,
    wallLength: panel.length,
    maxAnisotropy,
    experimentalWorldMode,
  });

  const trimMat = usePbr
    ? new THREE.MeshStandardMaterial({
        color: trimHex,
        roughness: isStylizedWood ? 0.42 : 0.6,
        metalness: isStylizedWood ? 0.05 : 0.14,
        envMapIntensity: isStylizedWood ? 0.48 : 1.0,
      })
    : new THREE.MeshBasicMaterial({ color: trimHex });

  const bodyNameMap: Record<string, string> = {
    wall_back: 'room_back_wall',
    wall_left: 'room_left_wall',
    wall_right: 'room_right_wall',
  };
  const bodyMesh = new THREE.Mesh(SHARED_UNIT_BOX_GEO, bodyMat);
  bodyMesh.name = bodyNameMap[panel.id] ?? '';
  bodyMesh.castShadow = usePbr;
  bodyMesh.receiveShadow = usePbr;
  bodyMesh.userData.isWallPanelBody = true;
  bodyMesh.userData.wallPanelId = panel.id;
  pivot.add(bodyMesh);

  const leftCap = new THREE.Mesh(SHARED_UNIT_BOX_GEO, trimMat);
  pivot.add(leftCap);

  const rightCap = new THREE.Mesh(SHARED_UNIT_BOX_GEO, trimMat);
  pivot.add(rightCap);

  const corniceMesh = new THREE.Mesh(SHARED_UNIT_BOX_GEO, trimMat);
  pivot.add(corniceMesh);

  const soffitMesh = new THREE.Mesh(SHARED_UNIT_BOX_GEO, trimMat);
  soffitMesh.visible = false;
  pivot.add(soffitMesh);

  const entry: PooledWallPanelEntry = {
    pivot,
    bodyMesh,
    bodyMat,
    trimMat,
    leftCap,
    rightCap,
    corniceMesh,
    soffitMesh,
    piercedBody: null,
    openingsSig: '',
    matKey,
    dispose: () => {
      entry.piercedBody?.dispose();
      unbindTex();
      bodyMat.dispose();
      trimMat.dispose();
    },
  };
  applyWallPanelScaleInPlace(entry, panel, meta);
  syncPiercedWallOpenings(entry, panel, openings, meta, usePbr);
  return entry;
}

/**
 * Per-ID pooled 3D thick architectural wall panel manager (`wall_panel_3d_${panel.id}`).
 * Runs `solveWallGraph` to miter L/T/`+` joints with pooled corner pilasters, suppress
 * interior end-caps, keep collinear brick/plaster UVs continuous, and duck smoothly on orbit.
 */
export function createWorld1WallPanelsManager(): World1WallPanelsHandle {
  const group = new THREE.Group();
  group.name = 'wall_panels_3d_root';

  const pool = new Map<string, PooledWallPanelEntry>();
  const panelById = new Map<string, RoomWallPanel>();
  const postPool = new Map<string, PooledCornerPostEntry>();
  let lastFastSig = '';
  let lastPanelsRef: readonly RoomWallPanel[] | null = null;
  let lastThemeRef: Diorama2DThemeSpec | null = null;
  let lastWallMatId: string | null | undefined = undefined;
  let lastTrimMatId: string | null | undefined = undefined;
  let lastAutoOpeningsRef: Record<string, RoomWallOpening[]> | undefined = undefined;
  let lastUsePbr: boolean | null = null;
  let lastExpWorldMode: boolean | null = null;
  let cutawaysSettledFull = false;

  const sync = (params: WallPanelsSyncParams) => {
    const {
      panels,
      theme,
      activeWallMaterialId = null,
      activeTrimMaterialId = null,
      autoOpeningsByWallId,
      usePbr,
      maxAnisotropy = 4,
      experimentalWorldMode = true,
    } = params;

    if (
      panels === lastPanelsRef &&
      theme === lastThemeRef &&
      activeWallMaterialId === lastWallMatId &&
      activeTrimMaterialId === lastTrimMatId &&
      autoOpeningsByWallId === lastAutoOpeningsRef &&
      usePbr === lastUsePbr &&
      experimentalWorldMode === lastExpWorldMode
    ) {
      return;
    }
    lastPanelsRef = panels;
    lastThemeRef = theme;
    lastWallMatId = activeWallMaterialId;
    lastTrimMatId = activeTrimMaterialId;
    lastAutoOpeningsRef = autoOpeningsByWallId;
    lastUsePbr = usePbr;
    lastExpWorldMode = experimentalWorldMode;

    const autoSig = autoOpeningsByWallId
      ? Object.entries(autoOpeningsByWallId)
          .map(
            ([id, list]) =>
              `${id}:${list.map((o) => `${o.offsetAlong},${o.width},${o.height}`).join('.')}`
          )
          .join('|')
      : '';
    const fastSig = `${theme.id}|${experimentalWorldMode ? 1 : 0}|${activeWallMaterialId ?? ''}|${activeTrimMaterialId ?? ''}|${usePbr ? 1 : 0}|${panels.length}|${autoSig}|${panels
      .map(
        (p) =>
          `${p.id}:${Math.round(p.x)}:${Math.round(p.y)}:${Math.round(p.length)}:${Math.round(p.bottomY)}:${Math.round(p.height)}:${Math.round(p.thickness)}:${p.rotationY.toFixed(3)}:${p.wallMaterialId ?? ''}:${(p.openings ?? []).map((o) => `${o.kind},${o.offsetAlong},${o.width},${o.sillY},${o.height},${o.windowStyle ?? ''},${o.frameColor ?? ''},${o.shutterColor ?? ''}`).join('.')}`
      )
      .join(';')}`;
    if (fastSig === lastFastSig) return;
    lastFastSig = fastSig;
    cutawaysSettledFull = false;

    const worldVisual = getWorldVisualDefinition(theme.id, experimentalWorldMode);
    const targetWallH = worldVisual.perimeterWallHeight;
    const effectivePanels =
      targetWallH != null
        ? panels.map((p) =>
            (p.id === 'wall_back' || p.id === 'wall_left' || p.id === 'wall_right') &&
            p.height >= 400
              ? { ...p, height: targetWallH }
              : p
          )
        : panels;
    const graph = solveWallGraph(effectivePanels);
    const activeIds = new Set<string>();
    panelById.clear();
    for (const panel of effectivePanels) {
      activeIds.add(panel.id);
      panelById.set(panel.id, panel);
      const meta = graph.byId[panel.id];
      const openings = resolveWallOpeningsForPanel(panel, autoOpeningsByWallId?.[panel.id]);
      const effectiveMat = panel.wallMaterialId ?? activeWallMaterialId ?? null;
      const matKey = `${theme.id}|${experimentalWorldMode ? 1 : 0}|${effectiveMat ?? ''}|${activeTrimMaterialId ?? ''}|${usePbr ? 1 : 0}`;
      const existing = pool.get(panel.id);

      if (existing && existing.matKey === matKey) {
        applyWallPanelScaleInPlace(existing, panel, meta);
        syncPiercedWallOpenings(existing, panel, openings, meta, usePbr);
        continue;
      }

      const prevScaleY = existing
        ? typeof existing.pivot.userData.cutawayScaleY === 'number'
          ? (existing.pivot.userData.cutawayScaleY as number)
          : existing.pivot.scale.y
        : 1;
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
        matKey,
        meta,
        openings,
        experimentalWorldMode
      );
      built.pivot.userData.cutawayScaleY = prevScaleY;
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

    // Sync deduplicated architectural corner pilaster posts at L/T/+ joints
    const resolvedTheme = resolveWallThemeForSwatch(activeWallMaterialId, theme);
    const resolvedVisual = getWorldVisualDefinition(resolvedTheme.id, experimentalWorldMode);
    const trimSw = getCrossWorldMaterialById(activeTrimMaterialId);
    const useStylizedTrim = usePbr && isStylizedPbrBevelsEnabled() && !activeWallMaterialId;
    const postTrimHex =
      trimSw?.primaryHex ??
      (useStylizedTrim
        ? resolvedVisual.pbrPalette?.wallTrimHex ?? resolvedTheme.worldTheme.wallOuterRim
        : resolvedTheme.worldTheme.wallOuterRim);
    const postMatKey = `${postTrimHex}|${usePbr ? 1 : 0}`;
    const activePostIds = new Set<string>();
    for (const post of graph.cornerPosts) {
      activePostIds.add(post.id);
      const existingPost = postPool.get(post.id);
      if (existingPost && existingPost.matKey === postMatKey) {
        applyCornerPostInPlace(existingPost, post);
        continue;
      }
      if (existingPost) {
        group.remove(existingPost.pivot);
        existingPost.dispose();
      }
      const created = buildCornerPostEntry(
        post,
        SHARED_UNIT_BOX_GEO,
        postTrimHex,
        usePbr,
        postMatKey
      );
      group.add(created.pivot);
      postPool.set(post.id, created);
    }
    for (const [id, postEntry] of postPool.entries()) {
      if (!activePostIds.has(id)) {
        group.remove(postEntry.pivot);
        postEntry.dispose();
        postPool.delete(id);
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
    if (!allowOrbit && cutawaysSettledFull) return;
    const lerpAmt = Math.min(1, Math.max(0.05, dt * 11));
    const camX = camera.position.x;
    const camZ = camera.position.z;
    let allFull = !allowOrbit;
    for (const entry of pool.values()) {
      stepWallCutawayDuck(
        entry.pivot,
        entry.corniceMesh,
        camX,
        camZ,
        allowOrbit,
        lerpAmt,
        roomCenterWx,
        roomCenterWz
      );
      if (allFull && entry.pivot.scale.y < 0.999) allFull = false;
    }
    for (const post of postPool.values()) {
      stepWallCutawayDuck(
        post.pivot,
        post.capMesh,
        camX,
        camZ,
        allowOrbit,
        lerpAmt,
        roomCenterWx,
        roomCenterWz
      );
      if (allFull && post.pivot.scale.y < 0.999) allFull = false;
    }
    cutawaysSettledFull = allFull;
  };

  const getWallCutawayScaleAt = (
    canonX: number,
    canonY: number,
    wall?: WallSide
  ): number => queryWallCutawayScaleAt(pool, panelById, canonX, canonY, wall);

  const dispose = () => {
    for (const entry of pool.values()) {
      group.remove(entry.pivot);
      entry.dispose();
    }
    pool.clear();
    panelById.clear();
    for (const post of postPool.values()) {
      group.remove(post.pivot);
      post.dispose();
    }
    postPool.clear();
    lastFastSig = '';
    lastPanelsRef = null;
    lastThemeRef = null;
    lastWallMatId = undefined;
    lastTrimMatId = undefined;
    lastAutoOpeningsRef = undefined;
    lastUsePbr = null;
    lastExpWorldMode = null;
    cutawaysSettledFull = false;
    group.clear();
  };

  return { group, sync, updateWallCutaways, getWallCutawayScaleAt, dispose };
}
