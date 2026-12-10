import * as THREE from 'three';
import { CHAIR_3D_SEAT_Y } from '../world1CameraMath';
import { createRoundedBlockGeo } from '../world1LightingAndMats';
import { WorldChairBuildParams } from './worldTableShapeSpecs';
import { getWorldVisualDefinition } from '../../../worlds/worldVisualRegistry';
import { mergeStaticMeshesByMaterial } from '../geometryBatchHelper';

export function buildChairBaseAndArms(params: WorldChairBuildParams) {
  const { dir, theme, isFurnitureUpgraded, mats, shadowMat, cMats, shared, trackLocal } = params;
  const isAquatic = theme.id === 'underwater';
  const w = theme.worldNumber ?? 1;
  const { worldTheme } = theme;
  const pbrPal = mats.stylizedPbr
    ? getWorldVisualDefinition(theme.id, mats.experimentalWorldMode ?? true).pbrPalette
    : undefined;
  const chairLegMat = mats.getSolid(pbrPal?.chairFrameLeg ?? worldTheme.chairLeg);
  const chairWoodMat = mats.getSolid(pbrPal?.chairWood ?? worldTheme.chairWood);
  const goldMat = mats.getSolid('#FACC15');

  const cGrp = new THREE.Group();
  const cShadow = new THREE.Mesh(shared.chairShadowGeo, shadowMat);
  cShadow.rotation.x = -Math.PI / 2;
  cShadow.position.set(dir * -2, 0.7, 5);
  cGrp.add(cShadow);

  const useUpgraded = isFurnitureUpgraded || isAquatic;
  const usePillSeat = useUpgraded && !isAquatic && (w === 6 || w === 11);

  const staticFrameGrp = new THREE.Group();

  // 1. World-specific Legs
  if (useUpgraded && !isAquatic && w === 11) {
    // W11 Brushed steel U-sled legs
    const steelMat = mats.getSolid('#94A3B8');
    const steelLightMat = mats.getSolid('#E2E8F0');
    const runnerGeo = trackLocal(new THREE.CylinderGeometry(2.1, 2.1, 26, 8));
    const postGeo = trackLocal(new THREE.CylinderGeometry(2.1, 2.1, 16, 8));
    ([-11, 11] as const).forEach((sz) => {
      const runner = new THREE.Mesh(runnerGeo, steelLightMat);
      runner.rotation.z = Math.PI / 2;
      runner.position.set(0, 2.2, sz);
      staticFrameGrp.add(runner);
      ([-10, 10] as const).forEach((sx) => {
        const post = new THREE.Mesh(postGeo, steelMat);
        post.position.set(sx, 9.5, sz);
        staticFrameGrp.add(post);
      });
    });
  } else if (useUpgraded && !isAquatic && w === 6) {
    // W6 Mid-century splayed tapered walnut legs with gold brass ferrules
    const splayedLegGeo = trackLocal(new THREE.CylinderGeometry(2.8, 1.8, 17, 8));
    const ferruleGeo = trackLocal(new THREE.CylinderGeometry(2.1, 1.7, 5, 8));
    [
      [-10, -10],
      [10, -10],
      [-10, 10],
      [10, 10],
    ].forEach(([fx, fz]) => {
      const leg = new THREE.Mesh(splayedLegGeo, chairLegMat);
      leg.position.set(fx * 1.05, 8.2, fz * 1.05);
      leg.rotation.z = fx < 0 ? -0.18 : 0.18;
      leg.rotation.x = fz < 0 ? 0.18 : -0.18;
      staticFrameGrp.add(leg);

      const cuff = new THREE.Mesh(ferruleGeo, goldMat);
      cuff.position.set(fx * 1.18, 2.4, fz * 1.18);
      cuff.rotation.z = leg.rotation.z;
      cuff.rotation.x = leg.rotation.x;
      staticFrameGrp.add(cuff);
    });
  } else if (isAquatic) {
    // Aquatic brass nautical pedestal ring + 4 riveted struts
    const brassMat = mats.getSolid('#C9973E');
    const ring = new THREE.Mesh(trackLocal(new THREE.TorusGeometry(12.5, 2.1, 8, 18)), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.4;
    staticFrameGrp.add(ring);
    [
      [-9, -9],
      [9, -9],
      [-9, 9],
      [9, 9],
    ].forEach(([fx, fz]) => {
      const leg = new THREE.Mesh(shared.chairFootGeo, chairLegMat);
      leg.position.set(fx, 8, fz);
      staticFrameGrp.add(leg);
    });
  } else {
    const showGoldCuffs = useUpgraded && (w === 8 || w === 12);
    const cuffGeo = showGoldCuffs
      ? trackLocal(new THREE.CylinderGeometry(3.4, 3.1, 5.2, 8))
      : null;
    [
      [-10, -10],
      [10, -10],
      [-10, 10],
      [10, 10],
    ].forEach(([fx, fz]) => {
      const leg = new THREE.Mesh(shared.chairFootGeo, chairLegMat);
      leg.position.set(fx, 7.5, fz);
      staticFrameGrp.add(leg);
      if (cuffGeo) {
        const cuff = new THREE.Mesh(cuffGeo, goldMat);
        cuff.position.set(fx, 2.6, fz);
        staticFrameGrp.add(cuff);
      }
    });
  }

  // 2. Seat Cushion Base + Top
  const cushionFrontMesh = new THREE.Mesh(
    usePillSeat ? shared.chairPillBaseGeo : shared.chairBaseGeo,
    cMats.front
  );
  cushionFrontMesh.position.y = CHAIR_3D_SEAT_Y - 21;
  cGrp.add(cushionFrontMesh);

  const cushionTopMesh = new THREE.Mesh(
    usePillSeat ? shared.chairPillSeatTopGeo : shared.chairSeatTopGeo,
    cMats.top
  );
  cushionTopMesh.position.y = CHAIR_3D_SEAT_Y - 3;
  cGrp.add(cushionTopMesh);

  // 3. Armrests (adapted per world)
  const armMeshes: THREE.Mesh[] = [];
  if (!useUpgraded || isAquatic || (w !== 2 && w !== 7 && w !== 10)) {
    ([-13, 13] as const).forEach((az) => {
      const arm = new THREE.Mesh(shared.chairArmGeo, cMats.front);
      arm.position.set(dir * 3, CHAIR_3D_SEAT_Y + 1, az);
      cGrp.add(arm);
      armMeshes.push(arm);
    });
  } else {
    // Slimmer wrought-iron / alpine side rails for W2, W7, W10
    const railGeo = trackLocal(createRoundedBlockGeo(22, 8, 4.5, 2));
    const railMat = w === 2 ? mats.getSolid('#1E293B') : w === 7 ? mats.getSolid('#14532D') : chairWoodMat;
    ([-14, 14] as const).forEach((az) => {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(dir * 3, CHAIR_3D_SEAT_Y + 7, az);
      staticFrameGrp.add(rail);
    });
  }

  mergeStaticMeshesByMaterial(staticFrameGrp, trackLocal);
  cGrp.add(staticFrameGrp);


  return {
    cGrp,
    cushionFrontMesh,
    cushionTopMesh,
    armMeshes,
    useUpgraded,
    isAquatic,
    w,
    chairLegMat,
    chairWoodMat,
    goldMat,
  };
}
