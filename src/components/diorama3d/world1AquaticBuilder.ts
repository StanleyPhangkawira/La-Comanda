import * as THREE from 'three';
import { World1UnlitMaterialPool } from './world1LightingAndMats';
import { createAquaticBuildCtx } from './aquatic/aquaticHelpers';
import { buildAquaticBackWallAndOcean } from './aquatic/aquaticBackdropAndHull';
import { buildAquaticLeftWing } from './aquatic/aquaticLeftWingTanks';
import { buildAquaticRightWingAndBalconies } from './aquatic/aquaticRightWingBalconies';

export interface World1AquaticHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isOutage: boolean) => void;
  dispose: () => void;
}

export function buildWorld1AquaticArchitecture(
  mats: World1UnlitMaterialPool
): World1AquaticHandle {
  const group = new THREE.Group();
  group.name = 'aquatic_restaurant_3d';

  const geos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTexs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => { geos.push(g); return g; };
  const trackMat = <T extends THREE.Material>(m: T): T => { ownedMats.push(m); return m; };
  const trackTex = <T extends THREE.Texture>(t: T): T => { ownedTexs.push(t); return t; };

  const ctx = createAquaticBuildCtx(group, mats, trackGeo, trackMat, trackTex);
  buildAquaticBackWallAndOcean(ctx);
  buildAquaticLeftWing(ctx);
  buildAquaticRightWingAndBalconies(ctx);

  const { swimTracks, bubbleClusters, warmGlowMats, aquaGlowMats } = ctx;

  const update = (elapsedSec: number, isOutage: boolean) => {
    for (let i = 0; i < swimTracks.length; i++) {
      const tr = swimTracks[i];
      const t = elapsedSec * tr.speed + tr.phase;
      if (tr.mode === 'patrolX') {
        const x = tr.centerX + Math.sin(t) * tr.ampX;
        const y = tr.centerY + Math.sin(t * 2.1) * tr.ampY;
        const z = tr.centerZ + Math.cos(t) * tr.ampZ;
        tr.obj.position.set(x, y, z);
        const vx = Math.cos(t) * tr.ampX * tr.speed;
        tr.obj.rotation.y = vx >= 0 ? 0 : Math.PI;
      } else if (tr.mode === 'orbitXZ') {
        const x = tr.centerX + Math.cos(t) * tr.ampX;
        const z = tr.centerZ + Math.sin(t) * tr.ampZ;
        const y = tr.centerY + Math.sin(t * 1.8) * tr.ampY;
        tr.obj.position.set(x, y, z);
        const dx = -Math.sin(t) * tr.ampX * tr.speed;
        const dz = Math.cos(t) * tr.ampZ * tr.speed;
        tr.obj.rotation.y = Math.atan2(-dz, dx);
      } else {
        tr.obj.position.set(
          tr.centerX + Math.sin(t * 0.7) * tr.ampX,
          tr.centerY + Math.sin(t) * tr.ampY,
          tr.centerZ
        );
        const pulse = 1 + Math.sin(t * 2.2) * 0.08;
        tr.obj.scale.set(pulse, 1 / pulse, pulse);
      }
    }

    for (let i = 0; i < bubbleClusters.length; i++) {
      const b = bubbleClusters[i];
      const cyc = (elapsedSec * b.speed + b.phase) % 1;
      b.mesh.position.y = b.baseY + cyc * b.range;
    }

    const warmOpacity = isOutage ? 0.06 : 0.44 + Math.sin(elapsedSec * 1.9) * 0.06;
    for (let i = 0; i < warmGlowMats.length; i++) {
      warmGlowMats[i].opacity = warmOpacity;
    }
    const aquaOpacity = isOutage ? 0.12 : 0.2 + Math.sin(elapsedSec * 0.9) * 0.04;
    for (let i = 0; i < aquaGlowMats.length; i++) {
      aquaGlowMats[i].opacity = aquaOpacity;
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
    ownedTexs.forEach((t) => t.dispose());
  };

  return { group, update, dispose };
}
