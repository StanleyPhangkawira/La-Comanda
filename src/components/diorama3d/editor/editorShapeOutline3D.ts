import * as THREE from 'three';
import {
  buildEllipseRibbonGeo,
  buildRoundedRectRibbonGeo,
  createCartoonHullMaterial,
  createFresnelRimMaterial,
  createGroundAuraMesh,
  getSmoothHullGeo,
  isOutlineableMesh,
  measureZoneOutlineExtents,
} from './editorOutlineHullHelpers';

export interface EditorShapeOutline3DHandle {
  group: THREE.Group;
  sync: (params: {
    active: boolean;
    hoveredTargetKey: string | null;
    selectedTargetKey: string | null;
    dt?: number;
    elapsedSec?: number;
    groups: {
      tablesGroup?: THREE.Group | null;
      extrasGroup?: THREE.Group | null;
      stationsGroup?: THREE.Group | null;
      archPropsGroup?: THREE.Group | null;
      floorZonesGroup?: THREE.Group | null;
      floorSlabsGroup?: THREE.Group | null;
      roomGroup?: THREE.Group | null;
      wallPanelsGroup?: THREE.Group | null;
      fencesGroup?: THREE.Group | null;
      stairsGroup?: THREE.Group | null;
    };
  }) => void;
  dispose: () => void;
}

function findNamedInRoots(
  names: readonly string[],
  roots: Array<THREE.Group | null | undefined>
): THREE.Object3D | null {
  for (const r of roots) {
    if (!r) continue;
    for (const n of names) {
      const hit = r.getObjectByName(n);
      if (hit) return hit;
    }
  }
  return null;
}

export function findObjectByEditorKey(
  key: string,
  groups: Parameters<EditorShapeOutline3DHandle['sync']>[0]['groups']
): THREE.Object3D | null {
  if (key.startsWith('table:')) {
    return groups.tablesGroup?.getObjectByName(`table_3d_${key.slice(6)}`) ?? null;
  }
  if (key.startsWith('prop:')) {
    return groups.extrasGroup?.getObjectByName(`prop_3d_${key.slice(5)}`) ?? null;
  }
  if (key.startsWith('elev:') || key.startsWith('slab:') || key.startsWith('floor_slab:')) {
    const sep = key.indexOf(':');
    const id = sep >= 0 ? key.slice(sep + 1) : key;
    return findNamedInRoots(
      [`elev_3d_${id}`, `floor_slab_3d_${id}`, `slab_3d_${id}`],
      [groups.extrasGroup, groups.floorSlabsGroup, groups.floorZonesGroup, groups.roomGroup]
    );
  }
  if (key.startsWith('wall_opening:')) {
    const rest = key.slice('wall_opening:'.length);
    const sep = rest.indexOf(':');
    if (sep > 0) {
      const wallId = rest.slice(0, sep);
      const openingId = rest.slice(sep + 1);
      return (
        groups.wallPanelsGroup?.getObjectByName(`wall_opening_3d_${wallId}__${openingId}`) ?? null
      );
    }
    return null;
  }
  if (key.startsWith('wall_panel:')) {
    const id = key.slice('wall_panel:'.length);
    return findNamedInRoots(
      [`wall_panel_3d_${id}`],
      [groups.wallPanelsGroup, groups.extrasGroup, groups.roomGroup]
    );
  }
  if (key.startsWith('fence:')) {
    return groups.fencesGroup?.getObjectByName(`fence_3d_${key.slice(6)}`) ?? null;
  }
  if (key.startsWith('stair:')) {
    return groups.stairsGroup?.getObjectByName(`stair_3d_${key.slice(6)}`) ?? null;
  }
  if (key.startsWith('wall:') || key.startsWith('wall_item:')) {
    const raw = key.startsWith('wall_item:') ? key.slice('wall_item:'.length) : key.slice(5);
    const itemName = raw.includes(':') ? raw.slice(raw.indexOf(':') + 1) : raw;
    return groups.archPropsGroup?.getObjectByName(itemName) ?? null;
  }
  if (key === 'door' || key === 'station:door') {
    return groups.archPropsGroup?.getObjectByName('entrance_door_3d') ?? null;
  }
  if (key.startsWith('station:planter_')) {
    return (
      groups.archPropsGroup?.getObjectByName(`planter_3d_${key.slice('station:planter_'.length)}`) ??
      null
    );
  }
  if (key.startsWith('station:') && groups.stationsGroup) {
    let found: THREE.Object3D | null = null;
    groups.stationsGroup.traverse((child) => {
      if (!found && child.userData?.editorKey === key) found = child;
    });
    return found;
  }
  if (key === 'decor:middleCarpet') {
    return groups.floorZonesGroup?.getObjectByName('center_rug_3d') ?? null;
  }
  if (key === 'waiting_zone' || key === 'waiting_line') {
    return groups.floorZonesGroup?.getObjectByName('waiting_carpet_3d') ?? null;
  }
  if (key === 'decor:kitchenFloor' || key === 'kitchen') {
    return groups.floorZonesGroup?.getObjectByName('kitchen_floor_3d') ?? null;
  }
  return null;
}

function isFloorZoneRibbonKey(key: string): boolean {
  return (
    key === 'decor:middleCarpet' ||
    key === 'waiting_zone' ||
    key === 'waiting_line' ||
    key === 'decor:kitchenFloor' ||
    key === 'kitchen'
  );
}

interface OutlineLayerSlot {
  container: THREE.Group;
  dynamicRibbonGeo: THREE.BufferGeometry | null;
  currentSig: string;
  trackedTarget: THREE.Object3D | null;
  trackedPairs: Array<{ src: THREE.Object3D; hull: THREE.Object3D }>;
}

function createLayerSlot(name: string): OutlineLayerSlot {
  const container = new THREE.Group();
  container.name = name;
  return {
    container,
    dynamicRibbonGeo: null,
    currentSig: '',
    trackedTarget: null,
    trackedPairs: [],
  };
}

/**
 * Dual-layer 3D Room Editor Glow Envelope:
 * - Selected layer: crisp breathing white inverted-hull silhouette + additive Fresnel rim-glow
 *   + soft white ambient ground aura beneath the selected object's footprint.
 * - Unselected hover layer: subtle translucent white Fresnel shimmer + gentle thin outline,
 *   kept completely independent so hovering another object never turns off the selected glow.
 */
export function createEditorShapeOutline3D(): EditorShapeOutline3DHandle {
  const group = new THREE.Group();
  group.name = 'editor_shape_outline_3d';
  group.renderOrder = 950;

  const selectedSlot = createLayerSlot('editor_selected_outline_slot');
  const hoverSlot = createLayerSlot('editor_hover_outline_slot');
  group.add(selectedSlot.container, hoverSlot.container);

  const groundAura = createGroundAuraMesh();
  group.add(groundAura.mesh);

  const makeStencilMaskMat = (stencilRef: number) =>
    new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      depthTest: true,
      depthFunc: THREE.LessEqualDepth,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
      stencilWrite: true,
      stencilRef,
      stencilFunc: THREE.AlwaysStencilFunc,
      stencilFail: THREE.KeepStencilOp,
      stencilZFail: THREE.KeepStencilOp,
      stencilZPass: THREE.ReplaceStencilOp,
    });

  const selectMaskMat = makeStencilMaskMat(1);
  const hoverMaskMat = makeStencilMaskMat(2);

  const selectHullMat = createCartoonHullMaterial(6.8, 0.96);
  selectHullMat.stencilRef = 1;
  const hoverHullMat = createCartoonHullMaterial(4.2, 0.42);
  hoverHullMat.stencilRef = 2;

  const selectFresnelMat = createFresnelRimMaterial(0.5);
  const hoverFresnelMat = createFresnelRimMaterial(0.24);

  const selectRibbonMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFFFFF'),
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const hoverRibbonMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFFFFF'),
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });

  const _box = new THREE.Box3();
  const _boxSize = new THREE.Vector3();
  const _boxCenter = new THREE.Vector3();
  let selectionGlow = 0;

  const clearSlot = (slot: OutlineLayerSlot) => {
    slot.container.clear();
    if (slot.dynamicRibbonGeo) {
      slot.dynamicRibbonGeo.dispose();
      slot.dynamicRibbonGeo = null;
    }
    slot.trackedPairs = [];
    slot.trackedTarget = null;
    slot.currentSig = '';
    slot.container.visible = false;
  };

  const syncSlotMatrices = (slot: OutlineLayerSlot) => {
    if (!slot.trackedTarget) return;
    slot.trackedTarget.updateMatrixWorld(true);
    for (let i = 0; i < slot.trackedPairs.length; i++) {
      const { src, hull } = slot.trackedPairs[i];
      hull.matrixAutoUpdate = false;
      hull.matrix.copy(src.matrixWorld);
      hull.matrixWorld.copy(src.matrixWorld);
    }
  };

  const syncSlot = (
    slot: OutlineLayerSlot,
    key: string | null,
    groups: Parameters<EditorShapeOutline3DHandle['sync']>[0]['groups'],
    isSelected: boolean
  ): THREE.Object3D | null => {
    if (!key) {
      if (slot.currentSig) clearSlot(slot);
      return null;
    }
    const targetObj = findObjectByEditorKey(key, groups);
    if (!targetObj || !targetObj.visible) {
      if (slot.currentSig) clearSlot(slot);
      return null;
    }

    let visHash = 0;
    targetObj.traverse((c) => {
      if (c.visible) visHash = (visHash * 31 + 1) | 0;
    });
    const zoneExt = isFloorZoneRibbonKey(key) ? measureZoneOutlineExtents(key, targetObj) : null;
    const dimSig = zoneExt ? `${zoneExt.hw}x${zoneExt.hd}` : '';
    const sig = `${key}|${targetObj.uuid}|${isSelected ? 1 : 0}|${visHash}|${dimSig}`;

    if (sig !== slot.currentSig) {
      clearSlot(slot);
      slot.currentSig = sig;
      slot.trackedTarget = targetObj;

      const maskMat = isSelected ? selectMaskMat : hoverMaskMat;
      const hullMat = isSelected ? selectHullMat : hoverHullMat;
      const fresnelMat = isSelected ? selectFresnelMat : hoverFresnelMat;
      const ribbonMat = isSelected ? selectRibbonMat : hoverRibbonMat;
      const baseOrder = isSelected ? 980 : 972;

      if (zoneExt) {
        slot.dynamicRibbonGeo =
          zoneExt.kind === 'ELLIPSE'
            ? buildEllipseRibbonGeo(zoneExt.hw, zoneExt.hd, isSelected ? 7.5 : 5.2, 56)
            : buildRoundedRectRibbonGeo(
                zoneExt.hw,
                zoneExt.hd,
                zoneExt.radius,
                isSelected ? 7.5 : 5.2
              );
        const ribbon = new THREE.Mesh(slot.dynamicRibbonGeo, ribbonMat);
        ribbon.renderOrder = baseOrder;
        slot.container.add(ribbon);
        slot.trackedPairs.push({ src: targetObj, hull: ribbon });
      } else {
        targetObj.updateMatrixWorld(true);
        targetObj.traverse((child) => {
          if (!(child instanceof THREE.Mesh) || !isOutlineableMesh(child, targetObj)) return;
          const hullGeo = getSmoothHullGeo(child.geometry);
          if (!hullGeo) return;

          const maskMesh = new THREE.Mesh(child.geometry, maskMat);
          maskMesh.renderOrder = baseOrder;
          maskMesh.frustumCulled = false;
          slot.container.add(maskMesh);
          slot.trackedPairs.push({ src: child, hull: maskMesh });

          const hullMesh = new THREE.Mesh(hullGeo, hullMat);
          hullMesh.renderOrder = baseOrder + 1;
          hullMesh.frustumCulled = false;
          slot.container.add(hullMesh);
          slot.trackedPairs.push({ src: child, hull: hullMesh });

          const fresnelMesh = new THREE.Mesh(child.geometry, fresnelMat);
          fresnelMesh.renderOrder = baseOrder + 2;
          fresnelMesh.frustumCulled = false;
          slot.container.add(fresnelMesh);
          slot.trackedPairs.push({ src: child, hull: fresnelMesh });
        });
      }
    }

    slot.container.visible = slot.trackedPairs.length > 0;
    if (slot.container.visible) syncSlotMatrices(slot);
    return targetObj;
  };

  const sync: EditorShapeOutline3DHandle['sync'] = ({
    active,
    hoveredTargetKey,
    selectedTargetKey,
    dt = 1 / 60,
    elapsedSec = 0,
    groups,
  }) => {
    if (!active) {
      if (selectedSlot.currentSig) clearSlot(selectedSlot);
      if (hoverSlot.currentSig) clearSlot(hoverSlot);
      groundAura.mesh.visible = false;
      selectionGlow = 0;
      group.visible = false;
      return;
    }

    const selObj = syncSlot(selectedSlot, selectedTargetKey, groups, true);
    const hoverOnlyKey =
      hoveredTargetKey && hoveredTargetKey !== selectedTargetKey ? hoveredTargetKey : null;
    syncSlot(hoverSlot, hoverOnlyKey, groups, false);

    // Smooth breathing glow envelope on the selected object + ambient ground aura
    const medSpring = 1 - Math.exp(-14 * Math.min(0.05, Math.max(0.001, dt)));
    const targetGlow = selObj ? 1.0 : 0.0;
    selectionGlow += (targetGlow - selectionGlow) * medSpring;
    const breath = 0.94 + 0.06 * Math.sin(elapsedSec * 2.6);

    selectHullMat.uniforms.uOpacity.value = Math.max(0.01, selectionGlow * 0.96 * breath);
    selectFresnelMat.uniforms.uIntensity.value = selectionGlow * 0.48 * breath;
    selectRibbonMat.opacity = Math.max(0.01, selectionGlow * 0.96 * breath);

    if (selObj && selectionGlow > 0.02 && !isFloorZoneRibbonKey(selectedTargetKey ?? '')) {
      _box.setFromObject(selObj);
      if (!_box.isEmpty()) {
        _box.getSize(_boxSize);
        _box.getCenter(_boxCenter);
        groundAura.mesh.visible = true;
        groundAura.mesh.position.set(_boxCenter.x, Math.max(1.8, _box.min.y + 1.8), _boxCenter.z);
        groundAura.mesh.scale.set(
          Math.max(90, _boxSize.x * 1.48 + 48),
          Math.max(90, _boxSize.z * 1.48 + 48),
          1
        );
        groundAura.material.opacity = selectionGlow * 0.42 * breath;
      } else {
        groundAura.mesh.visible = false;
      }
    } else {
      groundAura.mesh.visible = false;
    }

    group.visible =
      selectedSlot.container.visible || hoverSlot.container.visible || groundAura.mesh.visible;
  };

  const dispose = () => {
    clearSlot(selectedSlot);
    clearSlot(hoverSlot);
    groundAura.dispose();
    selectMaskMat.dispose();
    hoverMaskMat.dispose();
    selectHullMat.dispose();
    hoverHullMat.dispose();
    selectFresnelMat.dispose();
    hoverFresnelMat.dispose();
    selectRibbonMat.dispose();
    hoverRibbonMat.dispose();
  };

  return { group, sync, dispose };
}
