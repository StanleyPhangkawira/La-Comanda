import * as THREE from 'three';
import { canonToWorld3D } from './world1CameraMath';
import {
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';

export interface World1StoveCookingFx {
  stoveGrp: THREE.Group;
  update: (isChefCooking: boolean, elapsedSec: number) => void;
}

interface SteamPuffNode {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  phase: number;
  driftX: number;
  driftZ: number;
}

interface SparkNode {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  phase: number;
  angle: number;
  radius: number;
}

interface FoodBitNode {
  mesh: THREE.Mesh;
  baseX: number;
  baseZ: number;
  phase: number;
}

/**
 * Builds the 3D kitchen stove with an animated sauté skillet, tossing food morsels,
 * pulsing burner glow, rising steam puffs, and sizzle sparks when the chef is cooking.
 */
export function createWorld1StoveCookingFx(params: {
  stoveX: number;
  stoveY: number;
  mats: World1UnlitMaterialPool;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
}): World1StoveCookingFx {
  const { stoveX, stoveY, mats, trackGeo, trackMat } = params;
  const darkIronMat = mats.getSolid('#4B3646');
  const stoveTopMat = mats.getSolid('#33202D');
  const panBodyMat = mats.getSolid('#1E293B');
  const burnerRingMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#4B3646') }));
  const panInsideMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#334155') }));

  const [stWx, , stWz] = canonToWorld3D(stoveX, stoveY, 0);
  const stoveGrp = new THREE.Group();
  stoveGrp.name = 'kitchen_stove_3d';
  stoveGrp.position.set(stWx, 0, stWz);

  stoveGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(62, 24, 54, 12)), darkIronMat));
  const stoveTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(60, 5, 50, 11)), stoveTopMat);
  stoveTop.position.y = 23;
  stoveGrp.add(stoveTop);

  const burnerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(15.5, 2.6, 8, 22)),
    burnerRingMat
  );
  burnerRing.rotation.x = Math.PI / 2;
  burnerRing.position.set(0, 29, -4);
  stoveGrp.add(burnerRing);

  // Skillet group (pivots around pan center for rhythmic sauté shake & toss)
  const skilletGroup = new THREE.Group();
  skilletGroup.position.set(0, 31.5, -4);
  stoveGrp.add(skilletGroup);

  const skilletBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(13, 12, 5.5, 16)),
    panBodyMat
  );
  skilletGroup.add(skilletBody);

  const skilletIn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(9.6, 9.6, 2, 14)),
    panInsideMat
  );
  skilletIn.position.y = 2.3;
  skilletGroup.add(skilletIn);

  const skilletHandle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(15, 3.4, 4.2)),
    mats.getSolid('#9E512B')
  );
  skilletHandle.position.set(-18, 1.0, 0);
  skilletGroup.add(skilletHandle);

  // Tossing food morsels inside the skillet
  const foodGeo = trackGeo(new THREE.DodecahedronGeometry(2.4, 0));
  const foodSpecs = [
    { color: '#F59E0B', x: -3.2, z: -2.0, phase: 0.0 },
    { color: '#EF4444', x: 3.0, z: -1.6, phase: 1.4 },
    { color: '#22C55E', x: -1.8, z: 2.8, phase: 2.8 },
    { color: '#FDE047', x: 2.6, z: 2.4, phase: 4.1 },
  ];
  const foodBits: FoodBitNode[] = foodSpecs.map((spec) => {
    const mesh = new THREE.Mesh(foodGeo, mats.getSolid(spec.color));
    mesh.position.set(spec.x, 4.2, spec.z);
    mesh.visible = false;
    skilletGroup.add(mesh);
    return { mesh, baseX: spec.x, baseZ: spec.z, phase: spec.phase };
  });

  // Rising steam puffs above the skillet
  const steamGeo = trackGeo(new THREE.SphereGeometry(3.2, 8, 6));
  const steamPuffs: SteamPuffNode[] = [0, 1, 2, 3, 4].map((i) => {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfffdf7,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(steamGeo, mat);
    mesh.visible = false;
    stoveGrp.add(mesh);
    return {
      mesh,
      mat,
      phase: i * 0.2,
      driftX: (i % 2 === 0 ? 1 : -1) * (2.5 + (i % 3) * 1.4),
      driftZ: ((i % 3) - 1) * 2.2,
    };
  });

  // Sizzle sparks popping from the hot skillet
  const sparkGeo = trackGeo(new THREE.BoxGeometry(1.6, 1.6, 1.6));
  const sparks: SparkNode[] = [0, 1, 2, 3].map((i) => {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfef08a : 0xfb923c,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(sparkGeo, mat);
    mesh.visible = false;
    stoveGrp.add(mesh);
    return {
      mesh,
      mat,
      phase: i * 0.25,
      angle: i * (Math.PI * 0.5) + 0.4,
      radius: 5.5 + (i % 2) * 3.0,
    };
  });

  const update = (isChefCooking: boolean, elapsedSec: number) => {
    if (!isChefCooking) {
      burnerRingMat.color.setHex(0x4b3646);
      panInsideMat.color.setHex(0x334155);
      skilletGroup.position.set(0, 31.5, -4);
      skilletGroup.rotation.set(0, 0, 0);
      for (const bit of foodBits) bit.mesh.visible = false;
      for (const puff of steamPuffs) puff.mesh.visible = false;
      for (const spark of sparks) spark.mesh.visible = false;
      return;
    }

    // Pulsing hot burner & golden sear inside pan
    const heatPulse = 0.5 + 0.5 * Math.sin(elapsedSec * 12);
    burnerRingMat.color.setHex(heatPulse > 0.55 ? 0xfb923c : 0xf97316);
    panInsideMat.color.setHex(heatPulse > 0.5 ? 0xf59e0b : 0xd97706);

    // Rhythmic sauté shake + periodic toss every ~1.8s
    const tossCycle = (elapsedSec * 0.56) % 1;
    const tossBoost = tossCycle < 0.22 ? Math.sin((tossCycle / 0.22) * Math.PI) : 0;
    const shakeX = Math.sin(elapsedSec * 22) * 1.1;
    const shakeZ = Math.cos(elapsedSec * 18) * 0.8;
    skilletGroup.position.set(shakeX, 31.5 + tossBoost * 4.2, -4 + shakeZ);
    skilletGroup.rotation.set(
      Math.sin(elapsedSec * 14) * 0.05,
      0,
      -tossBoost * 0.26 + Math.sin(elapsedSec * 20) * 0.04
    );

    // Tossing food morsels hop & tumble
    for (const bit of foodBits) {
      bit.mesh.visible = true;
      const hop = Math.abs(Math.sin(elapsedSec * 8.5 + bit.phase));
      const yLift = 4.0 + hop * 4.5 + tossBoost * 9.5;
      bit.mesh.position.set(
        bit.baseX + Math.sin(elapsedSec * 6 + bit.phase) * 1.6,
        yLift,
        bit.baseZ + Math.cos(elapsedSec * 5.5 + bit.phase) * 1.4
      );
      bit.mesh.rotation.set(elapsedSec * 5 + bit.phase, elapsedSec * 6.5, 0);
    }

    // Rising steam puffs
    for (const puff of steamPuffs) {
      puff.mesh.visible = true;
      const t = (elapsedSec * 0.85 + puff.phase) % 1;
      const scale = 0.55 + t * 1.35;
      puff.mesh.position.set(
        puff.driftX * t + Math.sin(elapsedSec * 3.5 + puff.phase * 6) * 1.8,
        36 + t * 28,
        -4 + puff.driftZ * t
      );
      puff.mesh.scale.setScalar(scale);
      puff.mat.opacity = Math.sin(t * Math.PI) * 0.52;
    }

    // Popping sizzle sparks
    for (const spark of sparks) {
      spark.mesh.visible = true;
      const t = (elapsedSec * 2.1 + spark.phase) % 1;
      const arc = Math.sin(t * Math.PI);
      const r = spark.radius * (0.4 + t * 1.1);
      spark.mesh.position.set(
        Math.cos(spark.angle) * r,
        35 + arc * 11,
        -4 + Math.sin(spark.angle) * r
      );
      spark.mesh.rotation.set(t * 6, t * 5, 0);
      spark.mesh.scale.setScalar(0.6 + arc * 0.7);
      spark.mat.opacity = arc * 0.92;
    }
  };

  return { stoveGrp, update };
}
