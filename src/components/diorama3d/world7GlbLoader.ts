import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type World7GlbId =
  | 'fountain'
  | 'garden_bench'
  | 'lantern_sconce'
  | 'hanging_basket'
  | 'botanical_planter'
  | 'arched_window';

const W7_GLB_URLS: Record<World7GlbId, string> = {
  fountain: './assets/models/w7/w7_fountain.glb',
  garden_bench: './assets/models/w7/w7_garden_bench.glb',
  lantern_sconce: './assets/models/w7/w7_lantern_sconce.glb',
  hanging_basket: './assets/models/w7/w7_hanging_basket.glb',
  botanical_planter: './assets/models/w7/w7_botanical_planter.glb',
  arched_window: './assets/models/w7/w7_arched_window.glb',
};

const gltfLoader = new GLTFLoader();
const protoCache = new Map<World7GlbId, THREE.Group | null>();
const inflight = new Map<World7GlbId, Promise<THREE.Group | null>>();

let sharedBlobShadowGeo: THREE.PlaneGeometry | null = null;
let sharedBlobShadowMat: THREE.MeshBasicMaterial | null = null;

function getSharedBlobShadowAssets(): {
  geo: THREE.PlaneGeometry;
  mat: THREE.MeshBasicMaterial;
} {
  if (!sharedBlobShadowGeo) {
    sharedBlobShadowGeo = new THREE.PlaneGeometry(2, 2);
    sharedBlobShadowGeo.rotateX(-Math.PI * 0.5);
  }
  if (!sharedBlobShadowMat) {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
      grad.addColorStop(0, 'rgba(18, 30, 22, 0.52)');
      grad.addColorStop(0.55, 'rgba(18, 30, 22, 0.22)');
      grad.addColorStop(1, 'rgba(18, 30, 22, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    sharedBlobShadowMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }
  return { geo: sharedBlobShadowGeo, mat: sharedBlobShadowMat };
}

function normalizePrototype(scene: THREE.Group, castShadows: boolean): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.add(scene);
  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Normalize to unit height (1.0) with pivot centered on XZ and grounded at y = 0
  const invH = size.y > 0.0001 ? 1 / size.y : 1;
  scene.scale.setScalar(invH);
  scene.position.set(-center.x * invH, -box.min.y * invH, -center.z * invH);

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = castShadows;
    mesh.receiveShadow = true;
    const mat = mesh.material;
    if (mat instanceof THREE.MeshStandardMaterial) {
      mat.envMapIntensity = Math.max(0.55, mat.envMapIntensity ?? 0.65);
      if (mat.opacity < 0.98) {
        mat.transparent = true;
        mesh.castShadow = false;
      }
    }
  });

  return wrapper;
}

function loadWorld7Prototype(id: World7GlbId): Promise<THREE.Group | null> {
  if (protoCache.has(id)) {
    return Promise.resolve(protoCache.get(id) ?? null);
  }
  const existing = inflight.get(id);
  if (existing) return existing;

  const promise = new Promise<THREE.Group | null>((resolve) => {
    gltfLoader.load(
      W7_GLB_URLS[id],
      (gltf) => {
        // Only hero floor props cast directional shadows; wall sconces/baskets/windows skip shadow pass
        const castShadows =
          id === 'fountain' || id === 'garden_bench' || id === 'botanical_planter';
        const normalized = normalizePrototype(gltf.scene, castShadows);
        protoCache.set(id, normalized);
        inflight.delete(id);
        resolve(normalized);
      },
      undefined,
      () => {
        protoCache.set(id, null);
        inflight.delete(id);
        resolve(null);
      }
    );
  });

  inflight.set(id, promise);
  return promise;
}

export function preloadWorld7GlbPrototypes(): void {
  (Object.keys(W7_GLB_URLS) as World7GlbId[]).forEach((id) => {
    void loadWorld7Prototype(id);
  });
}

export interface World7GlbPlacement {
  id: World7GlbId;
  parent: THREE.Group;
  position: [number, number, number];
  targetHeight: number;
  rotationY?: number;
  scaleXZ?: number;
  contactShadow?: { radiusX: number; radiusZ?: number };
  onLoaded?: (instance: THREE.Group) => void;
}

/**
 * Asynchronously mounts a zero-duplicate-geometry clone of a Blender-crafted World 7 GLB prop
 * into `parent`, optionally grounding it with a shared zero-cost radial contact AO shadow disc.
 */
export function mountWorld7GlbProp(
  placement: World7GlbPlacement,
  isDisposed: () => boolean
): THREE.Group {
  const anchor = new THREE.Group();
  anchor.name = `w7_glb_${placement.id}`;
  anchor.position.set(placement.position[0], placement.position[1], placement.position[2]);
  if (placement.rotationY) anchor.rotation.y = placement.rotationY;
  placement.parent.add(anchor);

  if (placement.contactShadow) {
    const { geo, mat } = getSharedBlobShadowAssets();
    const shadow = new THREE.Mesh(geo, mat);
    shadow.position.set(0, 0.7, 0);
    shadow.scale.set(
      placement.contactShadow.radiusX,
      1,
      placement.contactShadow.radiusZ ?? placement.contactShadow.radiusX
    );
    shadow.renderOrder = 1;
    anchor.add(shadow);
  }

  void loadWorld7Prototype(placement.id).then((proto) => {
    if (!proto || isDisposed()) return;
    // Clone shares BufferGeometry & Material references on GPU for minimal VRAM & fast draw
    const clone = proto.clone(true);
    const sXZ = (placement.scaleXZ ?? 1) * placement.targetHeight;
    clone.scale.set(sXZ, placement.targetHeight, sXZ);
    anchor.add(clone);
    placement.onLoaded?.(clone);
  });

  return anchor;
}
