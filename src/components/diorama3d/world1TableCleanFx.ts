import * as THREE from 'three';
import { TABLE_3D_TOP_Y, WORLD1_CANON_CX, WORLD1_CANON_CY } from './world1CameraMath';
import { World1UnlitMaterialPool } from './world1LightingAndMats';

interface SoapBubbleSpec {
  startX: number;
  startZ: number;
  driftX: number;
  driftZ: number;
  riseSpeed: number;
  baseScale: number;
  phase: number;
}

interface CleanStarSpec {
  angle: number;
  radius: number;
  height: number;
  phase: number;
  rotY: number;
  rotZ: number;
}

interface ActiveTableCleanFx {
  group: THREE.Group;
  gleamMesh: THREE.Mesh;
  gleamMat: THREE.MeshBasicMaterial;
  ringA: THREE.Mesh;
  ringAMat: THREE.MeshBasicMaterial;
  ringB: THREE.Mesh;
  ringBMat: THREE.MeshBasicMaterial;
  bubblesMesh: THREE.InstancedMesh;
  bubbles: SoapBubbleSpec[];
  bubbleMat: THREE.MeshBasicMaterial;
  starsMesh: THREE.InstancedMesh;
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

const BUBBLE_COUNT = 14;
const STAR_COUNT = 12;
const _fxDummy = new THREE.Object3D();
const _starColors = [
  new THREE.Color('#FFFFFF'),
  new THREE.Color('#FEF08A'),
  new THREE.Color('#99F6E4'),
];

/**
 * Flashy, sparkling 3D table-cleaning celebration played the moment a dirty table finishes
 * being bussed (`DIRTY → EMPTY`): diagonal gleaming tabletop polish sweep, double mint-and-gold
 * sparkle rings, 14 instanced soap bubbles, and 12 instanced twinkling diamond stars
 * (26 particle draw calls collapsed into 2 InstancedMesh draw calls).
 */
export function createTableCleanFxManager(
  parentGroup: THREE.Group,
  _mats: World1UnlitMaterialPool
): TableCleanFxManager {
  const active: ActiveTableCleanFx[] = [];
  const bubbleGeo = new THREE.SphereGeometry(5.6, 12, 10);
  const starGeo = new THREE.OctahedronGeometry(5.4, 0);
  const ringGeo = new THREE.RingGeometry(18, 27, 30);
  const gleamGeo = new THREE.PlaneGeometry(34, 128);
  const starSharedMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const spawnAt = (
    canonX: number,
    canonY: number,
    elevationY = 0,
    tw = 94,
    th = 94
  ) => {
    const root = new THREE.Group();
    root.position.set(canonX - WORLD1_CANON_CX, elevationY + TABLE_3D_TOP_Y + 3, canonY - WORLD1_CANON_CY);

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

    // 14 instanced soap bubbles (1 draw call)
    const bubbleMat = new THREE.MeshBasicMaterial({
      color: '#CCFBF1',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const bubblesMesh = new THREE.InstancedMesh(bubbleGeo, bubbleMat, BUBBLE_COUNT);
    bubblesMesh.frustumCulled = false;
    const bubbles: SoapBubbleSpec[] = [];
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const ang = (i / BUBBLE_COUNT) * Math.PI * 2 + (i % 3) * 0.21;
      const rad = 12 + (i % 4) * 11;
      const startX = Math.cos(ang) * rad * (tw / 96);
      const startZ = Math.sin(ang) * rad * (th / 96);
      _fxDummy.position.set(startX, 5, startZ);
      _fxDummy.rotation.set(0, 0, 0);
      _fxDummy.scale.setScalar(0.01);
      _fxDummy.updateMatrix();
      bubblesMesh.setMatrixAt(i, _fxDummy.matrix);
      bubbles.push({
        startX,
        startZ,
        driftX: Math.cos(ang) * (10 + (i % 3) * 8),
        driftZ: Math.sin(ang) * (10 + (i % 3) * 8),
        riseSpeed: 42 + (i % 4) * 14,
        baseScale: 0.65 + (i % 4) * 0.26,
        phase: i * 0.75,
      });
    }
    bubblesMesh.instanceMatrix.needsUpdate = true;
    root.add(bubblesMesh);

    // 12 instanced diamond sparkle stars (1 draw call)
    const starsMesh = new THREE.InstancedMesh(starGeo, starSharedMat, STAR_COUNT);
    starsMesh.frustumCulled = false;
    const stars: CleanStarSpec[] = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      _fxDummy.position.set(0, 14, 0);
      _fxDummy.rotation.set(0, 0, 0);
      _fxDummy.scale.setScalar(0.01);
      _fxDummy.updateMatrix();
      starsMesh.setMatrixAt(i, _fxDummy.matrix);
      starsMesh.setColorAt(i, _starColors[i % _starColors.length]);
      stars.push({
        angle: (i / STAR_COUNT) * Math.PI * 2,
        radius: 36 + (i % 3) * 20,
        height: 22 + (i % 4) * 12,
        phase: i * 0.9,
        rotY: 0,
        rotZ: 0,
      });
    }
    starsMesh.instanceMatrix.needsUpdate = true;
    if (starsMesh.instanceColor) starsMesh.instanceColor.needsUpdate = true;
    root.add(starsMesh);

    parentGroup.add(root);
    active.push({
      group: root,
      gleamMesh,
      gleamMat,
      ringA,
      ringAMat,
      ringB,
      ringBMat,
      bubblesMesh,
      bubbles,
      bubbleMat,
      starsMesh,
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
        fx.bubblesMesh.dispose();
        fx.starsMesh.dispose();
        fx.gleamMat.dispose();
        fx.ringAMat.dispose();
        fx.ringBMat.dispose();
        fx.bubbleMat.dispose();
        active.splice(i, 1);
        continue;
      }

      const p = fx.elapsedSec / fx.durationSec;

      const gleamT = Math.min(1, p / 0.48);
      fx.gleamMesh.visible = p < 0.48;
      if (fx.gleamMesh.visible) {
        const span = Math.max(84, fx.tw * 1.15);
        fx.gleamMesh.position.x = -span * 0.55 + gleamT * span * 1.1;
        fx.gleamMat.opacity = Math.sin(gleamT * Math.PI) * 0.82;
      }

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

      fx.bubbleMat.opacity = Math.max(0, (1 - Math.pow(p, 1.8)) * 0.78);
      _fxDummy.rotation.set(0, 0, 0);
      const popScale = p < 0.16 ? p / 0.16 : p > 0.84 ? Math.max(0.01, (1 - p) / 0.16) : 1;
      for (let b = 0; b < fx.bubbles.length; b++) {
        const bub = fx.bubbles[b];
        const wobbleX = Math.sin(p * 11 + bub.phase) * 5.5;
        const wobbleZ = Math.cos(p * 9 + bub.phase) * 4.0;
        _fxDummy.position.set(
          bub.startX + bub.driftX * p + wobbleX,
          5 + bub.riseSpeed * p * 1.35,
          bub.startZ + bub.driftZ * p + wobbleZ
        );
        const pulse = 1 + Math.sin(p * 15 + bub.phase) * 0.12;
        _fxDummy.scale.setScalar(Math.max(0.01, bub.baseScale * popScale * pulse));
        _fxDummy.updateMatrix();
        fx.bubblesMesh.setMatrixAt(b, _fxDummy.matrix);
      }
      fx.bubblesMesh.instanceMatrix.needsUpdate = true;

      const ease = 1 - Math.pow(1 - p, 2.4);
      const fade = p > 0.65 ? Math.max(0.01, (1 - p) / 0.35) : Math.min(1, p / 0.12);
      for (let s = 0; s < fx.stars.length; s++) {
        const st = fx.stars[s];
        const curRad = 14 + st.radius * ease;
        st.rotY += dt * 7.5;
        st.rotZ += dt * 5.0;
        _fxDummy.position.set(
          Math.cos(st.angle + p * 0.7) * curRad,
          10 + Math.sin(p * Math.PI) * st.height + p * 18,
          Math.sin(st.angle + p * 0.7) * curRad
        );
        _fxDummy.rotation.set(0, st.rotY, st.rotZ);
        const twinkle = 0.65 + Math.abs(Math.sin(p * 16 + st.phase)) * 0.7;
        _fxDummy.scale.setScalar(Math.max(0.01, twinkle * fade * 1.15));
        _fxDummy.updateMatrix();
        fx.starsMesh.setMatrixAt(s, _fxDummy.matrix);
      }
      fx.starsMesh.instanceMatrix.needsUpdate = true;
    }
  };

  const dispose = () => {
    active.forEach((fx) => {
      parentGroup.remove(fx.group);
      fx.bubblesMesh.dispose();
      fx.starsMesh.dispose();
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
    starSharedMat.dispose();
  };

  return { spawnAt, update, dispose };
}
