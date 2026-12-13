import * as THREE from 'three';
import { canonToWorld3D, TABLE_3D_TOP_Y } from './world1CameraMath';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';

interface ConfettiShard {
  mesh: THREE.Mesh;
  angle: number;
  speed: number;
  lift: number;
  spinX: number;
  spinY: number;
}

interface ActiveTableUnlockFx {
  group: THREE.Group;
  lockGroup: THREE.Group;
  shacklePivot: THREE.Group;
  keyGroup: THREE.Group;
  pillarMesh: THREE.Mesh;
  pillarMat: THREE.MeshBasicMaterial;
  glowDiscMesh: THREE.Mesh;
  glowDiscMat: THREE.MeshBasicMaterial;
  ringA: THREE.Mesh;
  ringAMat: THREE.MeshBasicMaterial;
  ringB: THREE.Mesh;
  ringBMat: THREE.MeshBasicMaterial;
  shards: ConfettiShard[];
  elapsedSec: number;
  durationSec: number;
}

export interface TableUnlockFxManager {
  spawnAt: (canonX: number, canonY: number, elevationY?: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

/**
 * Flashy 3D table-unlock celebration: rising golden light pillar, camera-facing 3D
 * padlock + spinning golden key twist, shackle pop-open, double gold/emerald shockwave
 * rings, and 18 bursting diamond-gold confetti shards.
 */
export function createTableUnlockFxManager(
  parentGroup: THREE.Group,
  mats: World1UnlitMaterialPool
): TableUnlockFxManager {
  const active: ActiveTableUnlockFx[] = [];
  const outlineBodyGeo = createRoundedBlockGeo(49, 40, 14, 7).center();
  const bodyGeo = createRoundedBlockGeo(43, 34, 17, 6).center();
  const shackleOutlineGeo = new THREE.TorusGeometry(14.0, 5.8, 10, 18, Math.PI);
  const shackleGeo = new THREE.TorusGeometry(14.0, 4.1, 10, 18, Math.PI);
  const keyholeGeo = new THREE.CylinderGeometry(4.2, 3.1, 3.6, 10);
  const keyslotGeo = createRoundedBlockGeo(3.6, 8.8, 2.8, 1);
  const keyBowGeo = new THREE.TorusGeometry(6.8, 2.2, 8, 14);
  const keyShaftGeo = new THREE.BoxGeometry(16, 3.2, 3.2);
  const keyToothGeo = new THREE.BoxGeometry(3.2, 5.2, 3.0);
  const shardGeo = new THREE.OctahedronGeometry(6.2, 0);
  const ringGeo = new THREE.RingGeometry(20, 30, 32);
  const pillarGeo = new THREE.CylinderGeometry(36, 54, 175, 22, 1, true);
  const glowDiscGeo = new THREE.CircleGeometry(58, 24);

  const brassMat = mats.getSolid('#F7BA55');
  const creamGoldMat = mats.getSolid('#FEF08A');
  const darkPlumMat = mats.getSolid('#2A1824');
  const emeraldMat = mats.getSolid('#34D399');
  const whiteGoldMat = mats.getSolid('#FFFBEB');

  const spawnAt = (canonX: number, canonY: number, elevationY = 0) => {
    const [wx, , wz] = canonToWorld3D(canonX, canonY, 0);
    const root = new THREE.Group();
    root.position.set(wx, elevationY + TABLE_3D_TOP_Y + 6, wz);
    root.scale.setScalar(1.25);

    // 1. Rising additive golden light beam & tabletop glow disc
    const pillarMat = new THREE.MeshBasicMaterial({
      color: '#FDE047',
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pillarMesh = new THREE.Mesh(pillarGeo, pillarMat);
    pillarMesh.position.y = 84 * 1.2;
    root.add(pillarMesh);

    const glowDiscMat = new THREE.MeshBasicMaterial({
      color: '#FEF08A',
      map: mats.warmGlowTex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowDiscMesh = new THREE.Mesh(glowDiscGeo, glowDiscMat);
    glowDiscMesh.rotation.x = -Math.PI / 2;
    glowDiscMesh.position.y = 2.5;
    root.add(glowDiscMesh);

    // 2. Double staggered expanding shockwave rings (gold + emerald)
    const ringAMat = new THREE.MeshBasicMaterial({
      color: '#FDE047',
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringA = new THREE.Mesh(ringGeo, ringAMat);
    ringA.rotation.x = -Math.PI / 2;
    ringA.position.y = 4;
    root.add(ringA);

    const ringBMat = new THREE.MeshBasicMaterial({
      color: '#34D399',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringB = new THREE.Mesh(ringGeo, ringBMat);
    ringB.rotation.x = -Math.PI / 2;
    ringB.position.y = 6;
    root.add(ringB);

    // 3. Camera-facing high-contrast 3D padlock + spinning golden key
    const lockGroup = new THREE.Group();
    lockGroup.position.set(0, 26, 0);
    lockGroup.rotation.x = -0.62;

    lockGroup.add(new THREE.Mesh(outlineBodyGeo, darkPlumMat));
    lockGroup.add(new THREE.Mesh(bodyGeo, brassMat));
    const plate = new THREE.Mesh(bodyGeo, creamGoldMat);
    plate.scale.set(0.84, 0.78, 1.08);
    lockGroup.add(plate);

    const keyhole = new THREE.Mesh(keyholeGeo, darkPlumMat);
    keyhole.rotation.x = Math.PI / 2;
    keyhole.position.set(0, 2.5, 9.2);
    lockGroup.add(keyhole);

    const keyslot = new THREE.Mesh(keyslotGeo, darkPlumMat);
    keyslot.position.set(0, -3.2, 9.2);
    lockGroup.add(keyslot);

    const shacklePivot = new THREE.Group();
    shacklePivot.position.set(-14.0, 16.5, 0);
    const shackleOutline = new THREE.Mesh(shackleOutlineGeo, darkPlumMat);
    shackleOutline.position.set(14.0, 0, -0.4);
    shacklePivot.add(shackleOutline);
    const shackle = new THREE.Mesh(shackleGeo, creamGoldMat);
    shackle.position.set(14.0, 0, 0.5);
    shacklePivot.add(shackle);
    lockGroup.add(shacklePivot);

    // Chunky golden key that zooms in & twists to pop the lock
    const keyGroup = new THREE.Group();
    keyGroup.position.set(22, -4, 15);
    const keyBow = new THREE.Mesh(keyBowGeo, creamGoldMat);
    keyBow.position.set(10, 0, 0);
    keyGroup.add(keyBow);
    const keyShaft = new THREE.Mesh(keyShaftGeo, brassMat);
    keyGroup.add(keyShaft);
    const keyTooth = new THREE.Mesh(keyToothGeo, creamGoldMat);
    keyTooth.position.set(-5.5, -3.5, 0);
    keyGroup.add(keyTooth);
    lockGroup.add(keyGroup);
    root.add(lockGroup);

    // 4. 18 bursting diamond-gold & emerald confetti shards
    const shardMats = [creamGoldMat, emeraldMat, whiteGoldMat, brassMat];
    const shards: ConfettiShard[] = [];
    for (let i = 0; i < 18; i++) {
      const sp = new THREE.Mesh(shardGeo, shardMats[i % shardMats.length]);
      sp.position.set(0, 22, 0);
      root.add(sp);
      shards.push({
        mesh: sp,
        angle: (i / 18) * Math.PI * 2 + (i % 3) * 0.14,
        speed: 48 + (i % 4) * 18,
        lift: 42 + (i % 5) * 14,
        spinX: 5 + (i % 3) * 2.5,
        spinY: 7 + (i % 4) * 2.2,
      });
    }

    parentGroup.add(root);
    active.push({
      group: root,
      lockGroup,
      shacklePivot,
      keyGroup,
      pillarMesh,
      pillarMat,
      glowDiscMesh,
      glowDiscMat,
      ringA,
      ringAMat,
      ringB,
      ringBMat,
      shards,
      elapsedSec: 0,
      durationSec: 1.55,
    });
  };

  const update = (dt: number) => {
    for (let i = active.length - 1; i >= 0; i--) {
      const fx = active[i];
      fx.elapsedSec += dt;
      if (fx.elapsedSec >= fx.durationSec) {
        parentGroup.remove(fx.group);
        fx.pillarMat.dispose();
        fx.glowDiscMat.dispose();
        fx.ringAMat.dispose();
        fx.ringBMat.dispose();
        active.splice(i, 1);
        continue;
      }

      const p = fx.elapsedSec / fx.durationSec;

      // Golden pillar bursts up immediately then narrows and fades
      const pillarFade = p < 0.18 ? p / 0.18 : Math.max(0, 1 - (p - 0.18) / 0.52);
      fx.pillarMesh.visible = pillarFade > 0.01;
      fx.pillarMesh.scale.set(0.45 + p * 1.15, (0.4 + Math.min(1, p * 3.2) * 0.85) * 1.2, 0.45 + p * 1.15);
      fx.pillarMat.opacity = pillarFade * 0.42;

      fx.glowDiscMesh.scale.setScalar(0.65 + Math.sin(Math.min(1, p * 1.8) * Math.PI) * 1.15);
      fx.glowDiscMat.opacity = Math.max(0, 1 - p * 1.35) * 0.88;

      // Padlock punch-in bounce + energetic shake + shackle pop + fly-up exit
      const popIn = p < 0.14 ? 0.25 + 1.02 * Math.sin((p / 0.14) * (Math.PI * 0.5)) : 1.15;
      const settle = p >= 0.14 && p < 0.78 ? 1.15 - (p - 0.14) * 0.15 : 1;
      const exitScale = p > 0.78 ? Math.max(0.01, 1 - (p - 0.78) / 0.22) : 1;
      fx.lockGroup.scale.setScalar(Math.max(0.01, (p < 0.14 ? popIn : settle) * exitScale));
      fx.lockGroup.position.y = (26 + p * 34 + (p > 0.2 ? Math.sin(Math.min(1, (p - 0.2) * 3) * Math.PI) * 10 : 0)) * 1.2;
      fx.lockGroup.rotation.y = Math.sin(p * Math.PI * 2.5) * 0.22;
      fx.lockGroup.rotation.z = p < 0.22 ? Math.sin(p * 52) * 0.16 : 0;

      // Key twists sharply into the keyhole then darts away as lock snaps open
      const keyT = Math.min(1, p / 0.24);
      fx.keyGroup.visible = p < 0.48;
      if (fx.keyGroup.visible) {
        if (p < 0.24) {
          fx.keyGroup.position.set(24 * (1 - keyT) + 6, -3, 15);
          fx.keyGroup.rotation.x = keyT * Math.PI * 1.4;
          fx.keyGroup.rotation.z = Math.sin(keyT * Math.PI) * 0.35;
        } else {
          const flyT = (p - 0.24) / 0.24;
          fx.keyGroup.position.set(6 + flyT * 42, -3 + flyT * 24, 15 + flyT * 12);
          fx.keyGroup.rotation.z = flyT * 4.5;
          fx.keyGroup.scale.setScalar(Math.max(0.01, 1 - flyT));
        }
      }

      const openT = Math.max(0, Math.min(1, (p - 0.18) / 0.24));
      const openEase = 1 - Math.pow(1 - openT, 2.5);
      fx.shacklePivot.position.y = 16.5 + openEase * 18;
      fx.shacklePivot.rotation.z = openEase * 1.18;

      // Double staggered shockwave rings
      const rAT = Math.max(0, Math.min(1, (p - 0.14) / 0.5));
      fx.ringA.visible = rAT > 0 && rAT < 1;
      if (fx.ringA.visible) {
        fx.ringA.scale.setScalar(0.5 + rAT * 2.9);
        fx.ringAMat.opacity = (1 - rAT) * 0.92;
      }

      const rBT = Math.max(0, Math.min(1, (p - 0.22) / 0.56));
      fx.ringB.visible = rBT > 0 && rBT < 1;
      if (fx.ringB.visible) {
        fx.ringB.scale.setScalar(0.45 + rBT * 3.35);
        fx.ringBMat.opacity = (1 - rBT) * 0.88;
      }

      // Bursting confetti shards following gravity arcs
      const burstT = Math.max(0, Math.min(1, (p - 0.15) / 0.85));
      for (let s = 0; s < fx.shards.length; s++) {
        const sh = fx.shards[s];
        sh.mesh.visible = burstT > 0;
        if (!sh.mesh.visible) continue;
        const dist = burstT * sh.speed * 1.45;
        const arcY = (24 + sh.lift * burstT - 54 * burstT * burstT) * 1.2;
        sh.mesh.position.set(
          Math.cos(sh.angle) * dist,
          Math.max(4, arcY),
          Math.sin(sh.angle) * dist
        );
        sh.mesh.rotation.x += dt * sh.spinX;
        sh.mesh.rotation.y += dt * sh.spinY;
        const sc = (1 - burstT * 0.88) * (0.85 + Math.sin(burstT * Math.PI * 5 + s) * 0.28);
        sh.mesh.scale.setScalar(Math.max(0.01, sc));
      }
    }
  };

  const dispose = () => {
    active.forEach((fx) => {
      parentGroup.remove(fx.group);
      fx.pillarMat.dispose();
      fx.glowDiscMat.dispose();
      fx.ringAMat.dispose();
      fx.ringBMat.dispose();
    });
    active.length = 0;
    outlineBodyGeo.dispose();
    bodyGeo.dispose();
    shackleOutlineGeo.dispose();
    shackleGeo.dispose();
    keyholeGeo.dispose();
    keyslotGeo.dispose();
    keyBowGeo.dispose();
    keyShaftGeo.dispose();
    keyToothGeo.dispose();
    shardGeo.dispose();
    ringGeo.dispose();
    pillarGeo.dispose();
    glowDiscGeo.dispose();
  };

  return { spawnAt, update, dispose };
}
