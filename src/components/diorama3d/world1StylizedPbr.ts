import * as THREE from 'three';

let stylizedPbrBevelsEnabled = false;

/** Enables/disables soft bevels on procedural extruded blocks during Stylized PBR rebuilds. */
export function setStylizedPbrBevelsEnabled(enabled: boolean): void {
  stylizedPbrBevelsEnabled = enabled;
}

export function isStylizedPbrBevelsEnabled(): boolean {
  return stylizedPbrBevelsEnabled;
}

/**
 * Kept fast (no bevel extrusion triangle explosion) so 60fps holds across all devices.
 */
export function getStylizedExtrudeOptions(
  _width: number,
  height: number,
  _depth: number,
  _radius: number,
  curveSegments: number
): THREE.ExtrudeGeometryOptions {
  return {
    depth: height,
    bevelEnabled: false,
    curveSegments,
  };
}

/**
 * Classifies a hex palette color into fast 60fps stylized PBR material response
 * (low metalness so surfaces stay bright & crisp with zero IBL cubemap cost).
 */
export function createStylizedPbrSolidMaterial(
  hex: string,
  opacity = 1
): THREE.MeshStandardMaterial {
  const color = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);

  let roughness = 0.62;
  let metalness = 0.03;
  let envMapIntensity = 0.34;

  const isCoolNeutral = hsl.s < 0.24 && hsl.l >= 0.45 && hsl.l <= 0.92;
  const isWarmGold = hsl.h >= 0.08 && hsl.h <= 0.16 && hsl.s >= 0.45 && hsl.l >= 0.44;
  const isPorcelainOrCloth = hsl.l > 0.84 && hsl.s < 0.36;
  const isWarmWood = hsl.h >= 0.03 && hsl.h <= 0.13 && hsl.s >= 0.18 && hsl.l >= 0.16 && hsl.l < 0.68;
  const isDarkInk = hsl.l < 0.18;

  if (isCoolNeutral) {
    // Crisp brushed stainless steel with soft studio IBL gleam
    roughness = 0.28;
    metalness = 0.24;
    envMapIntensity = 0.84;
  } else if (isWarmGold) {
    // Warm satin brass / gold accents
    roughness = 0.28;
    metalness = 0.34;
    envMapIntensity = 0.86;
  } else if (isPorcelainOrCloth) {
    // Soft woven cream tablecloths, porcelain plates, birch chairs
    roughness = 0.72;
    metalness = 0.01;
    envMapIntensity = 0.28;
  } else if (isWarmWood) {
    // Warm luminous honey-walnut satin wood (preserve brightness, avoid muddy darkening)
    color.setHSL(hsl.h, Math.min(1, hsl.s * 0.96), Math.min(0.82, hsl.l * 1.03));
    roughness = 0.52;
    metalness = 0.04;
    envMapIntensity = 0.36;
  } else if (isDarkInk) {
    roughness = 0.68;
    metalness = 0.04;
    envMapIntensity = 0.25;
  } else {
    // Fresh sunlit foliage, cushions, food
    color.setHSL(hsl.h, Math.min(1, hsl.s * 1.04), Math.min(0.86, hsl.l * 1.02));
    roughness = 0.64;
    metalness = 0.02;
    envMapIntensity = 0.28;
  }

  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    envMapIntensity,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 0.99,
  });
}

/**
 * Enables real directional shadow casting and receiving across a 3D prop hierarchy
 * (skipping additive glow halos and flat shadow decals).
 */
export function enablePbrShadowsOnHierarchy(
  root: THREE.Object3D | null | undefined,
  options?: { castShadow?: boolean }
): void {
  if (!root) return;
  const allowCastByOption = options?.castShadow !== false;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (!mat) return;
    const firstMat = Array.isArray(mat) ? mat[0] : mat;
    if (!firstMat) return;
    const allowReceive = !mesh.userData?.skipPbrShadowReceive;
    if (
      mesh.userData?.skipPbrShadowCast ||
      firstMat.blending === THREE.AdditiveBlending ||
      firstMat.depthWrite === false ||
      (firstMat as THREE.MeshBasicMaterial).opacity < 0.7
    ) {
      if (mesh.userData?.skipPbrShadowCast) {
        mesh.castShadow = false;
        mesh.receiveShadow = allowReceive;
      }
      return;
    }
    mesh.castShadow = allowCastByOption;
    mesh.receiveShadow = allowReceive;
  });
}

/**
 * Creates a soft linear gradient CanvasTexture for warm wall-to-floor Ambient Occlusion strips.
 */
function createWallAoStripTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, 'rgba(42, 18, 12, 0.34)');
    grad.addColorStop(0.32, 'rgba(42, 18, 12, 0.16)');
    grad.addColorStop(0.7, 'rgba(42, 18, 12, 0.05)');
    grad.addColorStop(1, 'rgba(42, 18, 12, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface WallContactAoHandle {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Builds subtle warm-plum floor contact Ambient Occlusion strips tucked along
 * the back, left, and right indoor wall bases so walls feel grounded into the floor.
 */
export function buildWallContactAoStrips(params: {
  leftWx: number;
  rightWx: number;
  backWz: number;
  frontWz: number;
}): WallContactAoHandle {
  const { leftWx, rightWx, backWz, frontWz } = params;
  const group = new THREE.Group();
  group.name = 'stylized_pbr_wall_contact_ao';

  const tex = createWallAoStripTexture();
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  const stripDepth = 46;
  const roomW = Math.max(40, rightWx - leftWx);
  const roomD = Math.max(40, frontWz - backWz);
  const centerX = (leftWx + rightWx) * 0.5;
  const centerZ = (backWz + frontWz) * 0.5;

  const backGeo = new THREE.PlaneGeometry(roomW, stripDepth);
  backGeo.rotateX(-Math.PI / 2);
  const backMesh = new THREE.Mesh(backGeo, mat);
  backMesh.position.set(centerX, 0.6, backWz + stripDepth * 0.5);
  group.add(backMesh);

  const sideGeo = new THREE.PlaneGeometry(roomD, stripDepth);
  sideGeo.rotateX(-Math.PI / 2);

  const leftMesh = new THREE.Mesh(sideGeo, mat);
  leftMesh.rotation.y = Math.PI / 2;
  leftMesh.position.set(leftWx + stripDepth * 0.5, 0.58, centerZ);
  group.add(leftMesh);

  const rightMesh = new THREE.Mesh(sideGeo, mat);
  rightMesh.rotation.y = -Math.PI / 2;
  rightMesh.position.set(rightWx - stripDepth * 0.5, 0.58, centerZ);
  group.add(rightMesh);

  return {
    group,
    dispose: () => {
      backGeo.dispose();
      sideGeo.dispose();
      mat.dispose();
      tex.dispose();
      group.clear();
    },
  };
}
