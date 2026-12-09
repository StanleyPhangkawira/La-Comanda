import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type BistroGlbSlotId =
  | 'table_2p'
  | 'table_4p'
  | 'chair'
  | 'plant_pot'
  | 'prep_counter'
  | 'stove'
  | 'character_server'
  | 'character_chef'
  | 'character_customer';

export interface BistroGlbSlotSpec {
  id: BistroGlbSlotId;
  url: string;
  targetHeight: number;
}

/**
 * Drop-in `.glb` asset manifest under `/public/models/`.
 * Any file placed at these paths is automatically loaded, normalized to `targetHeight`,
 * grounded to `y = 0`, shadow-enabled, and cached for zero-allocation cloning.
 */
export const BISTRO_GLB_SLOTS: Record<BistroGlbSlotId, BistroGlbSlotSpec> = {
  table_2p: { id: 'table_2p', url: '/models/table_2p.glb', targetHeight: 46 },
  table_4p: { id: 'table_4p', url: '/models/table_4p.glb', targetHeight: 46 },
  chair: { id: 'chair', url: '/models/chair.glb', targetHeight: 48 },
  plant_pot: { id: 'plant_pot', url: '/models/plant_pot.glb', targetHeight: 74 },
  prep_counter: { id: 'prep_counter', url: '/models/prep_counter.glb', targetHeight: 42 },
  stove: { id: 'stove', url: '/models/stove.glb', targetHeight: 44 },
  character_server: { id: 'character_server', url: '/models/character_server.glb', targetHeight: 72 },
  character_chef: { id: 'character_chef', url: '/models/character_chef.glb', targetHeight: 74 },
  character_customer: { id: 'character_customer', url: '/models/character_customer.glb', targetHeight: 68 },
};

const loader = new GLTFLoader();
const prototypeCache = new Map<BistroGlbSlotId, THREE.Group | null>();
const inflightLoads = new Map<BistroGlbSlotId, Promise<THREE.Group | null>>();

function normalizeLoadedGlb(scene: THREE.Group, targetHeight: number): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.add(scene);

  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = size.y > 0.001 ? targetHeight / size.y : 1;
  scene.scale.setScalar(scale);
  scene.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });

  return wrapper;
}

/**
 * Loads and caches a stylized `.glb` model from `/public/models/`.
 * Returns `null` cleanly (without throwing) when the optional file is not present,
 * allowing procedural 3D meshes to act as an instant 60fps fallback.
 */
export function loadBistroGlbClone(slotId: BistroGlbSlotId): Promise<THREE.Group | null> {
  if (prototypeCache.has(slotId)) {
    const cached = prototypeCache.get(slotId) ?? null;
    return Promise.resolve(cached ? cached.clone(true) : null);
  }
  const existing = inflightLoads.get(slotId);
  if (existing) {
    return existing.then((proto) => (proto ? proto.clone(true) : null));
  }

  const spec = BISTRO_GLB_SLOTS[slotId];
  const promise = new Promise<THREE.Group | null>((resolve) => {
    loader.load(
      spec.url,
      (gltf) => {
        const normalized = normalizeLoadedGlb(gltf.scene, spec.targetHeight);
        prototypeCache.set(slotId, normalized);
        inflightLoads.delete(slotId);
        resolve(normalized);
      },
      undefined,
      () => {
        prototypeCache.set(slotId, null);
        inflightLoads.delete(slotId);
        resolve(null);
      }
    );
  });

  inflightLoads.set(slotId, promise);
  return promise.then((proto) => (proto ? proto.clone(true) : null));
}

/** Disposes cached GLB prototypes on full engine teardown. */
export function clearBistroGlbCache(): void {
  prototypeCache.forEach((proto) => {
    proto?.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => m?.dispose());
    });
  });
  prototypeCache.clear();
  inflightLoads.clear();
}
