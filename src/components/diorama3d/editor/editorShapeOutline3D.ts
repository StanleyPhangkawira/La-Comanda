import * as THREE from 'three';

export interface EditorShapeOutline3DHandle {
  group: THREE.Group;
  sync: (params: {
    active: boolean;
    hoveredTargetKey: string | null;
    selectedTargetKey: string | null;
    groups: {
      tablesGroup?: THREE.Group | null;
      extrasGroup?: THREE.Group | null;
      stationsGroup?: THREE.Group | null;
      archPropsGroup?: THREE.Group | null;
      floorZonesGroup?: THREE.Group | null;
      wallPanelsGroup?: THREE.Group | null;
      fencesGroup?: THREE.Group | null;
      stairsGroup?: THREE.Group | null;
    };
  }) => void;
  dispose: () => void;
}

const SKIP_NAME_RE = /shadow|halo|beam|outline|glow|hitbox|drop_ring/i;

const smoothHullGeoCache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

/**
 * Clones a source geometry and computes welded smooth vertex normals (`smoothNormal`) by
 * averaging face normals across vertices sharing the same quantized position. This makes
 * hard-edged boxes, cylinders, and extrusions expand into a watertight, rounded cartoon hull
 * with zero split corners and zero internal wireframe lines.
 */
function getSmoothHullGeo(src: THREE.BufferGeometry): THREE.BufferGeometry | null {
  const existing = smoothHullGeoCache.get(src);
  if (existing) return existing;

  const posAttr = src.getAttribute('position');
  if (!posAttr || posAttr.count < 3) return null;

  const clone = src.clone();
  if (!clone.getAttribute('normal')) {
    clone.computeVertexNormals();
  }
  const normAttr = clone.getAttribute('normal');
  if (!normAttr) {
    clone.dispose();
    return null;
  }

  const acc = new Map<string, [number, number, number]>();
  const quant = (v: number) => Math.round(v * 200);
  const count = posAttr.count;

  for (let i = 0; i < count; i++) {
    const key = `${quant(posAttr.getX(i))},${quant(posAttr.getY(i))},${quant(posAttr.getZ(i))}`;
    const nx = normAttr.getX(i);
    const ny = normAttr.getY(i);
    const nz = normAttr.getZ(i);
    const cur = acc.get(key);
    if (cur) {
      cur[0] += nx;
      cur[1] += ny;
      cur[2] += nz;
    } else {
      acc.set(key, [nx, ny, nz]);
    }
  }

  const smoothArr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const key = `${quant(posAttr.getX(i))},${quant(posAttr.getY(i))},${quant(posAttr.getZ(i))}`;
    const sum = acc.get(key);
    let sx = sum ? sum[0] : normAttr.getX(i);
    let sy = sum ? sum[1] : normAttr.getY(i);
    let sz = sum ? sum[2] : normAttr.getZ(i);
    const len = Math.hypot(sx, sy, sz);
    if (len > 1e-5) {
      sx /= len;
      sy /= len;
      sz /= len;
    } else {
      sx = 0;
      sy = 1;
      sz = 0;
    }
    smoothArr[i * 3] = sx;
    smoothArr[i * 3 + 1] = sy;
    smoothArr[i * 3 + 2] = sz;
  }

  clone.setAttribute('smoothNormal', new THREE.BufferAttribute(smoothArr, 3));
  smoothHullGeoCache.set(src, clone);
  return clone;
}

function createCartoonHullMaterial(thickness: number, opacity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#FFFFFF') },
      uThickness: { value: thickness },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      attribute vec3 smoothNormal;
      uniform float uThickness;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        // Extract orthonormalized view-space basis so non-uniformly scaled walls/boxes
        // inflate evenly along every axis into a crisp, chunky cartoon outer silhouette!
        vec3 c0 = modelViewMatrix[0].xyz;
        vec3 c1 = modelViewMatrix[1].xyz;
        vec3 c2 = modelViewMatrix[2].xyz;
        float l0 = length(c0);
        float l1 = length(c1);
        float l2 = length(c2);
        vec3 n0 = l0 > 1e-5 ? c0 / l0 : vec3(1.0, 0.0, 0.0);
        vec3 n1 = l1 > 1e-5 ? c1 / l1 : vec3(0.0, 1.0, 0.0);
        vec3 n2 = l2 > 1e-5 ? c2 / l2 : vec3(0.0, 0.0, 1.0);
        vec3 viewDir = normalize(n0 * smoothNormal.x + n1 * smoothNormal.y + n2 * smoothNormal.z);
        float distScale = clamp(length(mvPos.xyz) / 1400.0, 0.55, 2.35);
        mvPos.xyz += viewDir * (uThickness * distScale);
        mvPos.z += 2.2;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity);
      }
    `,
    side: THREE.DoubleSide,
    transparent: opacity < 0.99,
    depthTest: true,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.NotEqualStencilFunc,
    stencilFail: THREE.KeepStencilOp,
    stencilZFail: THREE.KeepStencilOp,
    stencilZPass: THREE.KeepStencilOp,
  });
}

function buildEllipseRibbonGeo(rx: number, rz: number, width: number, segments = 56): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, rx + width, rz + width, 0, Math.PI * 2, false, 0);
  const hole = new THREE.Path();
  hole.absellipse(0, 0, Math.max(4, rx - width * 0.25), Math.max(4, rz - width * 0.25), 0, Math.PI * 2, true, 0);
  shape.holes.push(hole);
  const geo = new THREE.ShapeGeometry(shape, segments);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 3.2, 0);
  return geo;
}

function appendRoundedRectPath(path: THREE.Shape | THREE.Path, hw: number, hd: number, r: number): void {
  const cr = Math.min(r, hw * 0.45, hd * 0.45);
  path.moveTo(-hw + cr, -hd);
  path.lineTo(hw - cr, -hd);
  path.quadraticCurveTo(hw, -hd, hw, -hd + cr);
  path.lineTo(hw, hd - cr);
  path.quadraticCurveTo(hw, hd, hw - cr, hd);
  path.lineTo(-hw + cr, hd);
  path.quadraticCurveTo(-hw, hd, -hw, hd - cr);
  path.lineTo(-hw, -hd + cr);
  path.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);
}

function buildRoundedRectRibbonGeo(hw: number, hd: number, r: number, width: number): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  appendRoundedRectPath(outer, hw + width, hd + width, r + width * 0.6);
  const hole = new THREE.Path();
  appendRoundedRectPath(hole, Math.max(4, hw - width * 0.2), Math.max(4, hd - width * 0.2), Math.max(2, r - width * 0.15));
  outer.holes.push(hole);
  const geo = new THREE.ShapeGeometry(outer, 16);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 3.2, 0);
  return geo;
}

function isChainVisible(obj: THREE.Object3D, stopAt: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    if (cur === stopAt) return true;
    cur = cur.parent;
  }
  return true;
}

function isOutlineableMesh(mesh: THREE.Mesh, root: THREE.Object3D): boolean {
  if (!mesh.geometry || !isChainVisible(mesh, root)) return false;
  if (mesh.userData?.skipEditorOutline === true || mesh.userData?.isClickHitbox === true) return false;
  if (SKIP_NAME_RE.test(mesh.name)) return false;

  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (let i = 0; i < mats.length; i++) {
    const m = mats[i] as THREE.Material | undefined;
    if (!m) continue;
    if (m.blending === THREE.AdditiveBlending) return false;
    const opacity = (m as THREE.MeshBasicMaterial).opacity;
    if (m.transparent && typeof opacity === 'number' && opacity < 0.35) return false;
  }
  // Skip flat thin ground shadow planes / paper decals so only real solid silhouettes get outlined
  if (mesh.geometry instanceof THREE.PlaneGeometry || mesh.geometry instanceof THREE.CircleGeometry) {
    return false;
  }
  return true;
}

function findObjectByEditorKey(
  key: string,
  groups: Parameters<EditorShapeOutline3DHandle['sync']>[0]['groups']
): THREE.Object3D | null {
  if (key.startsWith('table:')) {
    return groups.tablesGroup?.getObjectByName(`table_3d_${key.slice(6)}`) ?? null;
  }
  if (key.startsWith('prop:')) {
    return groups.extrasGroup?.getObjectByName(`prop_3d_${key.slice(5)}`) ?? null;
  }
  if (key.startsWith('elev:')) {
    return groups.extrasGroup?.getObjectByName(`elev_3d_${key.slice(5)}`) ?? null;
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
    return (
      groups.wallPanelsGroup?.getObjectByName(`wall_panel_3d_${id}`) ??
      groups.extrasGroup?.getObjectByName(`wall_panel_3d_${id}`) ??
      null
    );
  }
  if (key.startsWith('fence:')) {
    return groups.fencesGroup?.getObjectByName(`fence_3d_${key.slice(6)}`) ?? null;
  }
  if (key.startsWith('stair:')) {
    return groups.stairsGroup?.getObjectByName(`stair_3d_${key.slice(6)}`) ?? null;
  }
  if (key.startsWith('wall:')) {
    return groups.archPropsGroup?.getObjectByName(key.slice(5)) ?? null;
  }
  if (key === 'door' || key === 'station:door') {
    return groups.archPropsGroup?.getObjectByName('entrance_door_3d') ?? null;
  }
  if (key.startsWith('station:planter_')) {
    return groups.archPropsGroup?.getObjectByName(`planter_3d_${key.slice('station:planter_'.length)}`) ?? null;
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

/**
 * Cozy, chunky, rounded cartoon white silhouette outline rig for the Room Editor:
 * - Zero thin wireframe/CAD lines or internal mesh seams
 * - Uses smooth-normal inverted-hull inflation so only the solid outer silhouette rim appears
 * - Respects full ancestor visibility so hidden dirty dishes/decals never produce ghost lines
 * - Renders thick rounded white ribbons for flat floor rugs & waiting carpets
 */
export function createEditorShapeOutline3D(): EditorShapeOutline3DHandle {
  const group = new THREE.Group();
  group.name = 'editor_shape_outline_3d';
  group.renderOrder = 950;

  const stencilMaskMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    depthTest: true,
    depthFunc: THREE.LessEqualDepth,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    side: THREE.DoubleSide,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.AlwaysStencilFunc,
    stencilFail: THREE.KeepStencilOp,
    stencilZFail: THREE.KeepStencilOp,
    stencilZPass: THREE.ReplaceStencilOp,
  });
  const hoverHullMat = createCartoonHullMaterial(5.4, 0.92);
  const selectHullMat = createCartoonHullMaterial(7.2, 1.0);
  const hoverRibbonMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFFFFF'),
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const selectRibbonMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFFFFF'),
    transparent: false,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const rugRibbonGeo = buildEllipseRibbonGeo(282, 204, 7.5, 56);
  const waitingRibbonGeo = buildRoundedRectRibbonGeo(86, 290, 26, 7.5);
  const kitchenRibbonGeo = buildRoundedRectRibbonGeo(152, 300, 14, 7.5);

  let currentSig = '';
  let trackedTarget: THREE.Object3D | null = null;
  let trackedPairs: Array<{ src: THREE.Object3D; hull: THREE.Object3D }> = [];

  const clearOutline = () => {
    group.clear();
    trackedPairs = [];
    trackedTarget = null;
    currentSig = '';
  };

  const syncMatrices = () => {
    if (!trackedTarget) return;
    trackedTarget.updateMatrixWorld(true);
    for (let i = 0; i < trackedPairs.length; i++) {
      const { src, hull } = trackedPairs[i];
      hull.matrixAutoUpdate = false;
      hull.matrix.copy(src.matrixWorld);
      hull.matrixWorld.copy(src.matrixWorld);
    }
  };

  const sync: EditorShapeOutline3DHandle['sync'] = ({
    active,
    hoveredTargetKey,
    selectedTargetKey,
    groups,
  }) => {
    if (!active) {
      if (currentSig) clearOutline();
      group.visible = false;
      return;
    }

    const activeKey = hoveredTargetKey || selectedTargetKey || null;
    if (!activeKey) {
      if (currentSig) clearOutline();
      group.visible = false;
      return;
    }

    const targetObj = findObjectByEditorKey(activeKey, groups);
    if (!targetObj || !targetObj.visible) {
      if (currentSig) clearOutline();
      group.visible = false;
      return;
    }

    const isSelected = activeKey === selectedTargetKey;
    const hullMat = isSelected ? selectHullMat : hoverHullMat;
    const ribbonMat = isSelected ? selectRibbonMat : hoverRibbonMat;
    let visHash = 0;
    targetObj.traverse((c) => {
      if (c.visible) visHash = (visHash * 31 + 1) | 0;
    });
    const sig = `${activeKey}|${targetObj.uuid}|${isSelected ? 1 : 0}|${visHash}`;

    if (sig !== currentSig) {
      clearOutline();
      currentSig = sig;
      trackedTarget = targetObj;

      if (activeKey === 'decor:middleCarpet') {
        const ribbon = new THREE.Mesh(rugRibbonGeo, ribbonMat);
        ribbon.renderOrder = 950;
        group.add(ribbon);
        trackedPairs.push({ src: targetObj, hull: ribbon });
      } else if (activeKey === 'waiting_zone' || activeKey === 'waiting_line') {
        const ribbon = new THREE.Mesh(waitingRibbonGeo, ribbonMat);
        ribbon.renderOrder = 950;
        group.add(ribbon);
        trackedPairs.push({ src: targetObj, hull: ribbon });
      } else if (activeKey === 'decor:kitchenFloor' || activeKey === 'kitchen') {
        const ribbon = new THREE.Mesh(kitchenRibbonGeo, ribbonMat);
        ribbon.renderOrder = 950;
        group.add(ribbon);
        trackedPairs.push({ src: targetObj, hull: ribbon });
      } else {
        targetObj.updateMatrixWorld(true);
        targetObj.traverse((child) => {
          if (!(child instanceof THREE.Mesh)) return;
          if (!isOutlineableMesh(child, targetObj)) return;
          const hullGeo = getSmoothHullGeo(child.geometry);
          if (!hullGeo) return;
          // Pass 1: Stamp exact object silhouette into stencil buffer so ZERO internal seams draw!
          const maskMesh = new THREE.Mesh(child.geometry, stencilMaskMat);
          maskMesh.renderOrder = 980;
          maskMesh.frustumCulled = false;
          group.add(maskMesh);
          trackedPairs.push({ src: child, hull: maskMesh });

          // Pass 2: Draw chunky rounded white cartoon outer silhouette ONLY where stencil != 1!
          const hullMesh = new THREE.Mesh(hullGeo, hullMat);
          hullMesh.renderOrder = 981;
          hullMesh.frustumCulled = false;
          group.add(hullMesh);
          trackedPairs.push({ src: child, hull: hullMesh });
        });
      }
    }

    group.visible = trackedPairs.length > 0;
    if (group.visible) syncMatrices();
  };

  const dispose = () => {
    clearOutline();
    rugRibbonGeo.dispose();
    waitingRibbonGeo.dispose();
    kitchenRibbonGeo.dispose();
    stencilMaskMat.dispose();
    hoverHullMat.dispose();
    selectHullMat.dispose();
    hoverRibbonMat.dispose();
    selectRibbonMat.dispose();
  };

  return { group, sync, dispose };
}
