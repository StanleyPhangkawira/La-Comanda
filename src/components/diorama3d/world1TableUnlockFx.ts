import * as THREE from 'three';
import { canonToWorld3D, TABLE_3D_TOP_Y } from './world1CameraMath';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';

interface ActiveTableUnlockFx {
  group: THREE.Group;
  shacklePivot: THREE.Group;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  sparkles: THREE.Mesh[];
  elapsedSec: number;
  durationSec: number;
}

export interface TableUnlockFxManager {
  spawnAt: (canonX: number, canonY: number, elevationY?: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

/**
 * Cozy in-style 3D golden padlock + shackle pop-open + sparkle burst animation
 * played high above a locked table the moment it unlocks, tilted toward the camera.
 */
export function createTableUnlockFxManager(
  parentGroup: THREE.Group,
  mats: World1UnlitMaterialPool
): TableUnlockFxManager {
  const active: ActiveTableUnlockFx[] = [];
  const outlineBodyGeo = createRoundedBlockGeo(43, 35, 13, 6);
  const bodyGeo = createRoundedBlockGeo(37, 29, 16, 5);
  const shackleOutlineGeo = new THREE.TorusGeometry(12.2, 5.4, 10, 18, Math.PI);
  const shackleGeo = new THREE.TorusGeometry(12.2, 3.8, 10, 18, Math.PI);
  const keyholeGeo = new THREE.CylinderGeometry(3.8, 2.8, 3.2, 10);
  const keyslotGeo = createRoundedBlockGeo(3.2, 7.8, 2.6, 1);
  const sparkGeo = new THREE.OctahedronGeometry(5.4, 0);
  const ringGeo = new THREE.RingGeometry(18, 25, 28);

  const brassMat = mats.getSolid('#F7BA55');
  const creamGoldMat = mats.getSolid('#FDE68A');
  const darkPlumMat = mats.getSolid('#2A1824');
  const sparkleMat = mats.getSolid('#34D399');

  const spawnAt = (canonX: number, canonY: number, elevationY = 0) => {
    const [wx, , wz] = canonToWorld3D(canonX, canonY, 0);
    const root = new THREE.Group();
    // Anchor directly on the table surface (below floating -$N popup)
    root.position.set(wx, elevationY + TABLE_3D_TOP_Y + 18, wz);
    root.rotation.x = -0.64;

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#FDE047',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI * 0.5 - 0.64;
    ringMesh.position.set(0, -10, 0);
    root.add(ringMesh);

    const outline = new THREE.Mesh(outlineBodyGeo, darkPlumMat);
    root.add(outline);

    const body = new THREE.Mesh(bodyGeo, brassMat);
    root.add(body);

    const plate = new THREE.Mesh(bodyGeo, creamGoldMat);
    plate.scale.set(0.84, 0.78, 1.08);
    root.add(plate);

    const keyhole = new THREE.Mesh(keyholeGeo, darkPlumMat);
    keyhole.rotation.x = Math.PI / 2;
    keyhole.position.set(0, 1.8, 8.2);
    root.add(keyhole);

    const keyslot = new THREE.Mesh(keyslotGeo, darkPlumMat);
    keyslot.position.set(0, -3.4, 8.4);
    root.add(keyslot);

    const shacklePivot = new THREE.Group();
    shacklePivot.position.set(-12.2, 14, 0);
    const shackleOutline = new THREE.Mesh(shackleOutlineGeo, darkPlumMat);
    shackleOutline.position.set(12.2, 0, -0.4);
    shacklePivot.add(shackleOutline);
    const shackle = new THREE.Mesh(shackleGeo, creamGoldMat);
    shackle.position.set(12.2, 0, 0.4);
    shacklePivot.add(shackle);
    root.add(shacklePivot);

    const sparkles: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Mesh(sparkGeo, i % 2 === 0 ? creamGoldMat : sparkleMat);
      root.add(sp);
      sparkles.push(sp);
    }

    parentGroup.add(root);
    active.push({
      group: root,
      shacklePivot,
      ringMesh,
      ringMat,
      sparkles,
      elapsedSec: 0,
      durationSec: 1.45,
    });
  };

  const update = (dt: number) => {
    for (let i = active.length - 1; i >= 0; i--) {
      const fx = active[i];
      fx.elapsedSec += dt;
      if (fx.elapsedSec >= fx.durationSec) {
        parentGroup.remove(fx.group);
        fx.ringMat.dispose();
        active.splice(i, 1);
        continue;
      }

      const p = fx.elapsedSec / fx.durationSec;
      const scaleIn = p < 0.16 ? 0.35 + 0.85 * Math.sin((p / 0.16) * (Math.PI * 0.5)) : 1.08;
      const scaleOut = p > 0.78 ? Math.max(0.01, 1 - (p - 0.78) / 0.22) : 1;
      const scale = Math.max(0.01, (p < 0.16 ? scaleIn : 1.12 - (p - 0.16) * 0.14) * scaleOut);
      fx.group.scale.setScalar(scale);
      fx.group.position.y += dt * 8 * (1 - p * 0.75);
      fx.group.rotation.x = -0.64;
      fx.group.rotation.y = Math.sin(p * Math.PI * 2) * 0.16;
      // Crisp key-turn wiggle right before the shackle snaps open
      fx.group.rotation.z = p < 0.22 ? Math.sin(p * 42) * 0.12 : 0;

      // Hold momentarily, then pop shackle cleanly open
      const openT = Math.max(0, Math.min(1, (p - 0.16) / 0.3));
      const openEase = 1 - Math.pow(1 - openT, 2.2);
      fx.shacklePivot.position.y = 14 + openEase * 14;
      fx.shacklePivot.rotation.z = openEase * 1.05;

      // Tabletop burst halo ring on unlock pop
      const ringT = Math.max(0, Math.min(1, (p - 0.14) / 0.52));
      fx.ringMesh.visible = ringT > 0 && ringT < 1;
      if (fx.ringMesh.visible) {
        fx.ringMesh.scale.setScalar(0.55 + ringT * 2.15);
        fx.ringMat.opacity = (1 - ringT) * 0.85;
      }

      fx.sparkles.forEach((sp, sIdx) => {
        const angle = (sIdx / fx.sparkles.length) * Math.PI * 2 + p * 1.8;
        const radius = 22 + p * 46;
        sp.position.set(
          Math.cos(angle) * radius,
          6 + Math.sin(p * Math.PI) * 20 + (sIdx % 2 === 0 ? 5 : -5),
          Math.sin(angle) * radius * 0.65 + 4
        );
        sp.rotation.y += dt * 6;
        sp.scale.setScalar(Math.max(0.01, (1 - p * 0.85) * 1.2));
      });
    }
  };

  const dispose = () => {
    active.forEach((fx) => {
      parentGroup.remove(fx.group);
      fx.ringMat.dispose();
    });
    active.length = 0;
    outlineBodyGeo.dispose();
    bodyGeo.dispose();
    shackleOutlineGeo.dispose();
    shackleGeo.dispose();
    keyholeGeo.dispose();
    keyslotGeo.dispose();
    sparkGeo.dispose();
    ringGeo.dispose();
  };

  return { spawnAt, update, dispose };
}
