import * as THREE from 'three';
import { createSoftRadialCursorTexture } from './editorCursorGeometries3D';

const SKIP_NAME_RE = /shadow|halo|beam|outline|glow|hitbox|drop_ring/i;

const smoothHullGeoCache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

/**
 * Clones a source geometry and computes welded smooth vertex normals (`smoothNormal`) by
 * averaging face normals across vertices sharing the same quantized position so hard-edged
 * meshes inflate into a watertight, rounded cartoon silhouette.
 */
export function getSmoothHullGeo(src: THREE.BufferGeometry): THREE.BufferGeometry | null {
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

export function createCartoonHullMaterial(thickness: number, opacity: number): THREE.ShaderMaterial {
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
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.NotEqualStencilFunc,
    stencilFail: THREE.KeepStencilOp,
    stencilZFail: THREE.KeepStencilOp,
    stencilZPass: THREE.KeepStencilOp,
  });
}

/**
 * Soft additive Fresnel rim-glow shader overlay for selected and hovered 3D objects,
 * illuminating grazing edges without obscuring textures or interior colors.
 */
export function createFresnelRimMaterial(intensity = 0.45): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#FFFFFF') },
      uIntensity: { value: intensity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalWorld), normalize(vViewDir))), 0.0, 1.0);
        float rim = pow(1.0 - ndotv, 2.25);
        gl_FragColor = vec4(uColor, rim * uIntensity);
      }
    `,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

/**
 * Creates the soft white ambient ground aura plane placed beneath the selected 3D object.
 */
export function createGroundAuraMesh(): {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  dispose: () => void;
} {
  const tex = createSoftRadialCursorTexture('rgba(255, 255, 255, 0.58)', 'rgba(255, 255, 255, 0.0)');
  const geo = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.MeshBasicMaterial({
    ...(tex ? { map: tex } : { color: 0xffffff }),
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'editor_selected_ground_aura';
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 945;
  mesh.visible = false;
  return {
    mesh,
    material,
    dispose: () => {
      geo.dispose();
      material.dispose();
      tex?.dispose();
    },
  };
}

export function buildEllipseRibbonGeo(rx: number, rz: number, width: number, segments = 56): THREE.BufferGeometry {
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

export function buildRoundedRectRibbonGeo(hw: number, hd: number, r: number, width: number): THREE.BufferGeometry {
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

export function isOutlineableMesh(mesh: THREE.Mesh, root: THREE.Object3D): boolean {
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
  if (mesh.geometry instanceof THREE.PlaneGeometry || mesh.geometry instanceof THREE.CircleGeometry) {
    return false;
  }
  return true;
}

/** Measures the live local XZ half-extents of a floor-zone object (`center_rug_3d`, `waiting_carpet_3d`, `kitchen_floor_3d`). */
export function measureZoneOutlineExtents(
  activeKey: string,
  targetObj: THREE.Object3D
): { kind: 'ELLIPSE' | 'ROUND_RECT'; hw: number; hd: number; radius: number } {
  const ud = targetObj.userData;
  if (typeof ud?.outlineHalfW === 'number' && typeof ud?.outlineHalfD === 'number') {
    return {
      kind: activeKey === 'decor:middleCarpet' ? 'ELLIPSE' : 'ROUND_RECT',
      hw: ud.outlineHalfW,
      hd: ud.outlineHalfD,
      radius: activeKey === 'waiting_zone' || activeKey === 'waiting_line' ? 26 : 14,
    };
  }

  let hw = 0;
  let hd = 0;
  const box = new THREE.Box3();
  targetObj.traverse((c) => {
    if (!(c instanceof THREE.Mesh) || !c.visible || !c.geometry) return;
    if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
    const bb = c.geometry.boundingBox;
    if (!bb) return;
    const size = new THREE.Vector3();
    bb.getSize(size);
    const ex = (size.x * Math.abs(c.scale.x)) * 0.5 + Math.abs(c.position.x);
    const ez = (size.z * Math.abs(c.scale.z)) * 0.5 + Math.abs(c.position.z);
    if (ex > hw) hw = ex;
    if (ez > hd) hd = ez;
  });
  void box;

  if (activeKey === 'decor:middleCarpet') {
    return {
      kind: 'ELLIPSE',
      hw: Math.max(48, Math.round((hw > 10 ? hw : 340) * (282 / 340))),
      hd: Math.max(40, Math.round((hd > 10 ? hd : 380) * (204 / 380))),
      radius: 0,
    };
  }
  if (activeKey === 'waiting_zone' || activeKey === 'waiting_line') {
    return {
      kind: 'ROUND_RECT',
      hw: Math.max(40, Math.round((hw > 10 ? hw : 120) * (86 / 120))),
      hd: Math.max(80, Math.round((hd > 10 ? hd : 345) * (290 / 345))),
      radius: 26,
    };
  }
  return {
    kind: 'ROUND_RECT',
    hw: Math.max(48, Math.round(hw > 10 ? hw : 152)),
    hd: Math.max(64, Math.round(hd > 10 ? hd : 300)),
    radius: 14,
  };
}
