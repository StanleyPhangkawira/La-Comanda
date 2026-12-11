import * as THREE from 'three';
import { canonToWorld3D, TABLE_3D_TOP_Y } from './world1CameraMath';
import { World1UnlitMaterialPool } from './world1LightingAndMats';

interface SoapBubbleSpec {
  mesh: THREE.Mesh;
  startX: number;
  startZ: number;
  driftX: number;
  driftZ: number;
  riseSpeed: number;
  baseScale: number;
  phase: number;
}

interface CleanStarSpec {
  mesh: THREE.Mesh;
  angle: number;
  radius: number;
  height: number;
  phase: number;
}

interface ActiveTableCleanFx {
  group: THREE.Group;
  gleamMesh: THREE.Mesh;
  gleamMat: THREE.MeshBasicMaterial;
  ringA: THREE.Mesh;
  ringAMat: THREE.MeshBasicMaterial;
  ringB: THREE.Mesh;
  ringBMat: THREE.MeshBasicMaterial;
  bubbles: SoapBubbleSpec[];
  bubbleMat: THREE.MeshBasicMaterial;
  stars: CleanStarSpec[];
  tw: number;
  th: number;
  elapsedSec: number;
  durationSec: number;
}

export interface TableCleanFxManager {
  spawnAt: (
    canonX: number,
    canonY: number,
    elevationY?: number,
    tw?: number,
    th?: number
  ) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

/**
 * Flashy, sparkling 3D table-cleaning celebration played the moment a dirty table finishes
 * being bussed (`DIRTY → EMPTY`): diagonal gleaming tabletop polish sweep, double mint-and-gold
 * sparkle rings, 14 rising translucent iridescent soap bubbles, and 12 twinkling diamond stars.
 */
export function createTableCleanFxManager(
  parentGroup: THREE.Group,
  mats: World1UnlitMaterialPool
): TableCleanFxManager {
  const active: ActiveTableCleanFx[] = [];
  const bubbleGeo = new THREE.SphereGeometry(5.6, 12, 10);
  const starGeo = new THREE.OctahedronGeometry(5.4, 0);
  const ringGeo = new THREE.RingGeometry(18, 27, 30);
  const gleamGeo = new THREE.PlaneGeometry(34, 128);

  const starGoldMat = mats.getSolid('#FEF08A');
  const starMintMat = mats.getSolid('#99F6E4');
  const starWhiteMat = mats.getSolid('#FFFFFF');

  const spawnAt = (
    canonX: number,
    canonY: number,
    elevationY = 0,
    tw = 94,
    th = 94
  ) => {
    const [wx, , wz] = canonToWorld3D(canonX, canonY, 0);
    const root = new THREE.Group();
    root.position.set(wx, elevationY + TABLE_3D_TOP_Y + 3, wz);

    // 1. Diagonal gleaming tabletop shine flash gliding across the clean surface
    const gleamMat = new THREE.MeshBasicMaterial({
      color: '#ECFEFF',
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const gleamMesh = new THREE.Mesh(gleamGeo, gleamMat);
    gleamMesh.rotation.x = -Math.PI / 2;
    gleamMesh.rotation.z = 0.62;
    gleamMesh.position.set(-tw * 0.55, 2.2, 0);
    root.add(gleamMesh);

    // 2. Double expanding fresh-mint & sparkling-gold shockwave rings
    const ringAMat = new THREE.MeshBasicMaterial({
      color: '#5EEAD4',
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringA = new THREE.Mesh(ringGeo, ringAMat);
    ringA.rotation.x = -Math.PI / 2;
    ringA.position.y = 3.2;
    root.add(ringA);

    const ringBMat = new THREE.MeshBasicMaterial({
      color: '#FEF08A',
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringB = new THREE.Mesh(ringGeo, ringBMat);
    ringB.rotation.x = -Math.PI / 2;
    ringB.position.y = 5.0;
    root.add(ringB);

    // 3. 14 rising translucent iridescent soap bubbles
    const bubbleMat = new THREE.MeshBasicMaterial({
      color: '#CCFBF1',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const bubbles: SoapBubbleSpec[] = [];
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + (i % 3) * 0.21;
      const rad = 12 + (i % 4) * 11;
      const mesh = new THREE.Mesh(bubbleGeo, bubbleMat);
      const startX = Math.cos(ang) * rad * (tw / 96);
      const startZ = Math.sin(ang) * rad * (th / 96);
      mesh.position.set(startX, 5, startZ);
      root.add(mesh);
      bubbles.push({
        mesh,
        startX,
        startZ,
        driftX: Math.cos(ang) * (10 + (i % 3) * 8),
        driftZ: Math.sin(ang) * (10 + (i % 3) * 8),
        riseSpeed: 42 + (i % 4) * 14,
        baseScale: 0.65 + (i % 4) * 0.26,
        phase: i * 0.75,
      });
    }

    // 4. 12 twinkling diamond sparkle stars bursting outward
    const starMats = [starWhiteMat, starGoldMat, starMintMat];
    const stars: CleanStarSpec[] = [];
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(starGeo, starMats[i % starMats.length]);
      mesh.position.set(0, 14, 0);
      root.add(mesh);
      stars.push({
        mesh,
        angle: (i / 12) * Math.PI * 2,
        radius: 36 + (i % 3) * 20,
        height: 22 + (i % 4) * 12,
        phase: i * 0.9,
      });
    }

    parentGroup.add(root);
    active.push({
      group: root,
      gleamMesh,
      gleamMat,
      ringA,
      ringAMat,
      ringB,
      ringBMat,
      bubbles,
      bubbleMat,
      stars,
      tw,
      th,
      elapsedSec: 0,
      durationSec: 1.12,
    });
  };

  const update = (dt: number) => {
    for (let i = active.length - 1; i >= 0; i--) {
      const fx = active[i];
      fx.elapsedSec += dt;
      if (fx.elapsedSec >= fx.durationSec) {
        parentGroup.remove(fx.group);
        fx.gleamMat.dispose();
        fx.ringAMat.dispose();
        fx.ringBMat.dispose();
        fx.bubbleMat.dispose();
        active.splice(i, 1);
        continue;
      }

      const p = fx.elapsedSec / fx.durationSec;

      // Diagonal tabletop gleam flash sweeps quickly across the clean tabletop (0 -> 0.48)
      const gleamT = Math.min(1, p / 0.48);
      fx.gleamMesh.visible = p < 0.48;
      if (fx.gleamMesh.visible) {
        const span = Math.max(84, fx.tw * 1.15);
        fx.gleamMesh.position.x = -span * 0.55 + gleamT * span * 1.1;
        fx.gleamMat.opacity = Math.sin(gleamT * Math.PI) * 0.82;
      }

      // Double staggered sparkle rings
      const rAT = Math.min(1, p / 0.55);
      fx.ringA.visible = rAT < 1;
      if (fx.ringA.visible) {
        fx.ringA.scale.setScalar(0.5 + rAT * 2.75);
        fx.ringAMat.opacity = (1 - rAT) * 0.9;
      }

      const rBT = Math.max(0, Math.min(1, (p - 0.1) / 0.62));
      fx.ringB.visible = rBT > 0 && rBT < 1;
      if (fx.ringB.visible) {
        fx.ringB.scale.setScalar(0.45 + rBT * 3.15);
        fx.ringBMat.opacity = (1 - rBT) * 0.85;
      }

      // Rising buoyant soap bubbles that wobble & pop near the top
      fx.bubbleMat.opacity = Math.max(0, (1 - Math.pow(p, 1.8)) * 0.78);
      for (let b = 0; b < fx.bubbles.length; b++) {
        const bub = fx.bubbles[b];
        const wobbleX = Math.sin(p * 11 + bub.phase) * 5.5;
        const wobbleZ = Math.cos(p * 9 + bub.phase) * 4.0;
        bub.mesh.position.set(
          bub.startX + bub.driftX * p + wobbleX,
          5 + bub.riseSpeed * p * 1.35,
          bub.startZ + bub.driftZ * p + wobbleZ
        );
        const popScale = p < 0.16 ? p / 0.16 : p > 0.84 ? Math.max(0.01, (1 - p) / 0.16) : 1;
        const pulse = 1 + Math.sin(p * 15 + bub.phase) * 0.12;
        bub.mesh.scale.setScalar(Math.max(0.01, bub.baseScale * popScale * pulse));
      }

      // Twinkling diamond stars radiating outward in an uplifting arc
      for (let s = 0; s < fx.stars.length; s++) {
        const st = fx.stars[s];
        const ease = 1 - Math.pow(1 - p, 2.4);
        const curRad = 14 + st.radius * ease;
        st.mesh.position.set(
          Math.cos(st.angle + p * 0.7) * curRad,
          10 + Math.sin(p * Math.PI) * st.height + p * 18,
          Math.sin(st.angle + p * 0.7) * curRad
        );
        st.mesh.rotation.y += dt * 7.5;
        st.mesh.rotation.z += dt * 5.0;
        const twinkle = 0.65 + Math.abs(Math.sin(p * 16 + st.phase)) * 0.7;
        const fade = p > 0.65 ? Math.max(0.01, (1 - p) / 0.35) : Math.min(1, p / 0.12);
        st.mesh.scale.setScalar(Math.max(0.01, twinkle * fade * 1.15));
      }
    }
  };

  const dispose = () => {
    active.forEach((fx) => {
      parentGroup.remove(fx.group);
      fx.gleamMat.dispose();
      fx.ringAMat.dispose();
      fx.ringBMat.dispose();
      fx.bubbleMat.dispose();
    });
    active.length = 0;
    bubbleGeo.dispose();
    starGeo.dispose();
    ringGeo.dispose();
    gleamGeo.dispose();
  };

  return { spawnAt, update, dispose };
}
