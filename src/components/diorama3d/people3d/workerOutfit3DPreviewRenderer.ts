import * as THREE from 'three';
import { WorkerOutfitId } from '../../../types/game';
import { WORKER_OUTFIT_SKINS } from '../../../utils/diamondShopCatalog';
import { createWorld1MaterialPool } from '../world1LightingAndMats';
import { createPeople3DGeometryPool } from './people3dGeometryPool';
import { buildChefWorker3D, buildServerWorker3D } from './people3dWorkersBuilder';

const previewCache = new Map<WorkerOutfitId, string>();
let renderAttempted = false;

/**
 * Renders the real in-game 3D voxel Server & Chef models for every Staff Couture outfit
 * using a single short-lived offscreen WebGLRenderer, caching crisp transparent PNG
 * thumbnails so Shop cards display the exact 3D characters with zero live GPU overhead.
 */
export function getWorkerOutfit3DPreviewUrl(outfitId: WorkerOutfitId): string | null {
  if (previewCache.has(outfitId)) {
    return previewCache.get(outfitId) ?? null;
  }
  if (renderAttempted || typeof document === 'undefined') {
    return previewCache.get(outfitId) ?? null;
  }
  renderAttempted = true;

  const width = 264;
  const height = 192;
  const geos: THREE.BufferGeometry[] = [];
  const matsToDispose: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    matsToDispose.push(m);
    return m;
  };

  let renderer: THREE.WebGLRenderer | null = null;
  let matPool: ReturnType<typeof createWorld1MaterialPool> | null = null;

  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight('#FFF5E4', '#5A3A4A', 1.45);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#FFF3DC', 1.55);
    key.position.set(70, 140, 160);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#FDE68A', 0.55);
    rim.position.set(-90, 80, -90);
    scene.add(rim);

    const camera = new THREE.PerspectiveCamera(28, width / height, 10, 900);
    camera.position.set(0, 88, 252);
    camera.lookAt(0, 56, 0);

    matPool = createWorld1MaterialPool();
    const pool = createPeople3DGeometryPool(matPool, trackGeo, trackMat);

    for (const spec of WORKER_OUTFIT_SKINS) {
      const stage = new THREE.Group();
      const server = buildServerWorker3D(pool, trackMat, trackGeo, spec.id);
      server.root.position.set(-30, 0, 0);
      server.root.rotation.y = 0.22;
      stage.add(server.root);

      const chef = buildChefWorker3D(pool, trackMat, trackGeo, spec.id);
      chef.root.position.set(30, 0, 0);
      chef.root.rotation.y = -0.22;
      stage.add(chef.root);

      scene.add(stage);
      renderer.render(scene, camera);
      previewCache.set(spec.id, renderer.domElement.toDataURL('image/png'));
      scene.remove(stage);
    }
  } catch {
    // WebGL unavailable in headless/test environment — caller falls back to SVG preview
  } finally {
    for (const g of geos) g.dispose();
    for (const m of matsToDispose) m.dispose();
    matPool?.dispose();
    renderer?.dispose();
  }

  return previewCache.get(outfitId) ?? null;
}
