import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Merges static, non-interactive child meshes inside `root` that share the exact same
 * `THREE.Material` instance into single batched draw calls. Automatically normalizes
 * mixed indexed/non-indexed geometries inside a material bucket so Box/Sphere + Extrude
 * shapes merge cleanly. Preserves transforms, UVs, normals, shadows, and renderOrder 100%.
 */
export function mergeStaticMeshesByMaterial(
  root: THREE.Object3D,
  trackMergedGeo?: (geo: THREE.BufferGeometry) => void
): number {
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();

  const buckets = new Map<
    string,
    {
      material: THREE.Material;
      castShadow: boolean;
      receiveShadow: boolean;
      renderOrder: number;
      meshes: THREE.Mesh[];
      geoms: THREE.BufferGeometry[];
      hasNonIndexed: boolean;
      hasIndexed: boolean;
    }
  >();

  const candidates: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (!obj.visible) return;
    if (obj.userData?.noMerge || obj.userData?.dynamic || obj.name) return;
    if (Array.isArray(obj.material)) return;
    if (!obj.geometry || !(obj.geometry instanceof THREE.BufferGeometry)) return;
    if (obj.children.length > 0) return;
    candidates.push(obj);
  });

  if (candidates.length < 2) return 0;

  for (const mesh of candidates) {
    const mat = mesh.material as THREE.Material;
    const geom = mesh.geometry;
    const attrSig = Object.keys(geom.attributes).sort().join(',');
    const key = `${mat.uuid}|${attrSig}|${mesh.castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}|${mesh.renderOrder}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: mat,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        renderOrder: mesh.renderOrder,
        meshes: [],
        geoms: [],
        hasNonIndexed: false,
        hasIndexed: false,
      };
      buckets.set(key, bucket);
    }
    const relMat = new THREE.Matrix4().multiplyMatrices(rootInv, mesh.matrixWorld);
    const cloned = geom.clone();
    cloned.applyMatrix4(relMat);
    if (cloned.index) {
      bucket.hasIndexed = true;
    } else {
      bucket.hasNonIndexed = true;
    }
    bucket.meshes.push(mesh);
    bucket.geoms.push(cloned);
  }

  let savedDrawCalls = 0;
  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < 2) {
      for (const g of bucket.geoms) g.dispose();
      continue;
    }
    let geomsToMerge = bucket.geoms;
    if (bucket.hasIndexed && bucket.hasNonIndexed) {
      geomsToMerge = bucket.geoms.map((g) => {
        if (!g.index) return g;
        const nonIdx = g.toNonIndexed();
        g.dispose();
        return nonIdx;
      });
    }
    const merged = mergeGeometries(geomsToMerge, false);
    for (const g of geomsToMerge) g.dispose();
    if (!merged) continue;

    const mergedMesh = new THREE.Mesh(merged, bucket.material);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.renderOrder = bucket.renderOrder;
    mergedMesh.userData.mergedBatch = true;
    mergedMesh.matrixAutoUpdate = false;
    mergedMesh.updateMatrix();
    if (bucket.meshes.every((m) => Boolean(m.userData?.skipPbrShadowCast))) {
      mergedMesh.userData.skipPbrShadowCast = true;
    }
    trackMergedGeo?.(merged);
    root.add(mergedMesh);

    for (const oldMesh of bucket.meshes) {
      oldMesh.parent?.remove(oldMesh);
    }
    savedDrawCalls += bucket.meshes.length - 1;
  }

  return savedDrawCalls;
}
