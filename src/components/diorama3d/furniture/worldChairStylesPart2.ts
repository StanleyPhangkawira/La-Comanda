import * as THREE from 'three';
import { CHAIR_3D_SEAT_Y } from '../world1CameraMath';
import { createRoundedBlockGeo } from '../world1LightingAndMats';
import { WorldChairBuildParams, WorldChairBuildResult } from './worldTableShapeSpecs';
import { buildChairBaseAndArms } from './worldChairStylesPart1';
import { mergeStaticMeshesByMaterial } from '../geometryBatchHelper';

export function buildWorldChair3D(params: WorldChairBuildParams): WorldChairBuildResult {
  const { dir, mats, cMats, shared, trackLocal } = params;
  const base = buildChairBaseAndArms(params);
  const { cGrp, cushionFrontMesh, cushionTopMesh, armMeshes, useUpgraded, isAquatic, w, chairLegMat, chairWoodMat, goldMat } = base;
  const creamMat = mats.getSolid('#FFFDF7');
  const brightGoldMat = mats.getSolid('#FDE047');

  // 4. Backrest Core (keeps dynamic seatColor swap!) + World-Specific Upgraded Silhouette & Crest
  const backRestMesh = new THREE.Mesh(shared.chairBackBodyGeo, cMats.shadow);
  backRestMesh.position.set(dir * 14, 15.0, 0);
  cGrp.add(backRestMesh);

  const backTopMesh = new THREE.Mesh(shared.chairBackTopGeo, cMats.highlight);
  backTopMesh.position.set(dir * 14, 62.4, 0);
  cGrp.add(backTopMesh);

  if (isAquatic) {
    const staticCrestGrp = new THREE.Group();
    // Aquatic shell-fluted brass-rimmed ocean chair crest
    const brassMat = mats.getSolid('#D4A34A');
    const pearlMat = mats.getSolid('#67E8F9');
    const shellArch = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(18, 18, 13.5, 16, 1, false, 0, Math.PI)),
      cMats.shadow
    );
    shellArch.rotation.z = Math.PI / 2;
    shellArch.rotation.x = Math.PI / 2;
    shellArch.position.set(dir * 14, 65, 0);
    staticCrestGrp.add(shellArch);

    const rimArc = new THREE.Mesh(
      trackLocal(new THREE.TorusGeometry(18, 2.2, 8, 18, Math.PI)),
      brassMat
    );
    rimArc.rotation.y = Math.PI / 2;
    rimArc.position.set(dir * 14, 65, 0);
    staticCrestGrp.add(rimArc);

    const pearl = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.2, 10, 8)), pearlMat);
    pearl.position.set(dir * 14, 83.5, 0);
    staticCrestGrp.add(pearl);
    mergeStaticMeshesByMaterial(staticCrestGrp, trackLocal);
    cGrp.add(staticCrestGrp);
  } else if (useUpgraded) {
    const staticCrestGrp = new THREE.Group();
    const bx = dir * 14;
    if (w === 1) {
      // W1: Arched warm wood spindle crest & medallion
      const crest = new THREE.Mesh(
        trackLocal(new THREE.CylinderGeometry(17, 17, 11, 14, 1, false, 0, Math.PI)),
        chairWoodMat
      );
      crest.rotation.z = Math.PI / 2;
      crest.rotation.x = Math.PI / 2;
      crest.position.set(bx, 68, 0);
      staticCrestGrp.add(crest);
      const med = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(5.5, 5.5, 13, 12)), goldMat);
      med.rotation.z = Math.PI / 2;
      med.position.set(bx, 72, 0);
      staticCrestGrp.add(med);
    } else if (w === 2) {
      // W2: Wrought-iron Moorish keyhole-arch + golden finial orb
      const ironMat = mats.getSolid('#1E293B');
      const archRing = new THREE.Mesh(trackLocal(new THREE.TorusGeometry(15, 2.6, 8, 18)), ironMat);
      archRing.rotation.y = Math.PI / 2;
      archRing.position.set(bx, 74, 0);
      staticCrestGrp.add(archRing);
      const orb = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.4, 10, 8)), goldMat);
      orb.position.set(bx, 90, 0);
      staticCrestGrp.add(orb);
      ([-15, 15] as const).forEach((pz) => {
        const stile = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(2.2, 2.2, 54, 8)), ironMat);
        stile.position.set(bx, 48, pz);
        staticCrestGrp.add(stile);
      });
    } else if (w === 3) {
      // W3: Walnut + brass clockwork gear medallion crest
      const brassMat = mats.getSolid('#D97706');
      const gearRing = new THREE.Mesh(trackLocal(new THREE.TorusGeometry(10.5, 2.6, 8, 16)), brassMat);
      gearRing.rotation.y = Math.PI / 2;
      gearRing.position.set(bx, 74, 0);
      staticCrestGrp.add(gearRing);
      const gearHub = new THREE.Mesh(
        trackLocal(new THREE.CylinderGeometry(5.2, 5.2, 13.5, 12)),
        mats.getSolid('#FBBF24')
      );
      gearHub.rotation.z = Math.PI / 2;
      gearHub.position.set(bx, 74, 0);
      staticCrestGrp.add(gearHub);
      const core = new THREE.Mesh(
        trackLocal(new THREE.CylinderGeometry(2.6, 2.6, 14.5, 10)),
        mats.getSolid('#78350F')
      );
      core.rotation.z = Math.PI / 2;
      core.position.set(bx, 74, 0);
      staticCrestGrp.add(core);
    } else if (w === 4) {
      // W4: 3-lobe scalloped velvet arch + rosy amethyst jewel
      const lobeGeo = trackLocal(new THREE.CylinderGeometry(9.5, 9.5, 12.5, 12));
      const jewelMat = mats.getSolid('#F472B6');
      [
        [72, -10, 0.86],
        [76, 0, 1.05],
        [72, 10, 0.86],
      ].forEach(([ly, lz, sc]) => {
        const lobe = new THREE.Mesh(lobeGeo, cMats.highlight);
        lobe.rotation.z = Math.PI / 2;
        lobe.scale.set(sc, 1, sc);
        lobe.position.set(bx, ly, lz);
        staticCrestGrp.add(lobe);
      });
      const jewel = new THREE.Mesh(trackLocal(new THREE.OctahedronGeometry(4.6, 0)), jewelMat);
      jewel.position.set(bx, 77, 0);
      staticCrestGrp.add(jewel);
    } else if (w === 5) {
      // W5: Tall louvered slatted driftwood backrest
      const slatGeo = trackLocal(createRoundedBlockGeo(14.5, 4.2, 34, 1.5));
      for (let i = 0; i < 4; i++) {
        const slat = new THREE.Mesh(slatGeo, chairWoodMat);
        slat.position.set(bx, 68 + i * 6.5, 0);
        staticCrestGrp.add(slat);
      }
      ([-16.5, 16.5] as const).forEach((pz) => {
        const post = new THREE.Mesh(trackLocal(new THREE.BoxGeometry(14, 34, 4.2)), chairLegMat);
        post.position.set(bx, 76, pz);
        staticCrestGrp.add(post);
      });
    } else if (w === 6) {
      // W6: Mid-century wraparound curved walnut shell backrest
      const shell = new THREE.Mesh(
        trackLocal(new THREE.CylinderGeometry(19, 19, 26, 16, 1, true, -Math.PI * 0.45, Math.PI * 0.9)),
        chairWoodMat
      );
      shell.rotation.y = dir > 0 ? 0 : Math.PI;
      shell.position.set(dir * 3, 58, 0);
      staticCrestGrp.add(shell);
      const trim = new THREE.Mesh(trackLocal(createRoundedBlockGeo(14, 5, 38, 2.5)), goldMat);
      trim.position.set(bx, 71, 0);
      staticCrestGrp.add(trim);
    } else if (w === 7) {
      // W7: Forest-green iron botanical arch + emerald leaves & blush blossom
      const ironGreen = mats.getSolid('#14532D');
      const leafMat = mats.getSolid('#22C55E');
      const blossomMat = mats.getSolid('#FBCFE8');
      const arch = new THREE.Mesh(
        trackLocal(new THREE.TorusGeometry(16, 2.4, 8, 16, Math.PI)),
        ironGreen
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(bx, 66, 0);
      staticCrestGrp.add(arch);
      ([-8, 8] as const).forEach((lz) => {
        const leaf = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(5.5, 8, 6)), leafMat);
        leaf.scale.set(0.6, 1.35, 0.9);
        leaf.position.set(bx, 77, lz);
        staticCrestGrp.add(leaf);
      });
      const flower = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(5.2, 10, 8)), blossomMat);
      flower.position.set(bx, 81, 0);
      staticCrestGrp.add(flower);
    } else if (w === 8) {
      // W8: Smooth arched-crown tufted baroque + gold finial orb
      const crown = new THREE.Mesh(
        trackLocal(new THREE.CylinderGeometry(17.5, 17.5, 13.5, 16, 1, false, 0, Math.PI)),
        cMats.shadow
      );
      crown.rotation.z = Math.PI / 2;
      crown.rotation.x = Math.PI / 2;
      crown.position.set(bx, 66, 0);
      staticCrestGrp.add(crown);
      const rim = new THREE.Mesh(
        trackLocal(new THREE.TorusGeometry(17.5, 2.2, 8, 16, Math.PI)),
        brightGoldMat
      );
      rim.rotation.y = Math.PI / 2;
      rim.position.set(bx, 66, 0);
      staticCrestGrp.add(rim);
      const finial = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.4, 10, 8)), brightGoldMat);
      finial.position.set(bx, 86, 0);
      staticCrestGrp.add(finial);
    } else if (w === 9) {
      // W9: Carved cedar peaked mashrabiya arch + amber diamond
      const cedarMat = mats.getSolid('#7C2D12');
      const amberMat = mats.getSolid('#FBBF24');
      const peak = new THREE.Mesh(trackLocal(new THREE.ConeGeometry(18, 22, 4)), cedarMat);
      peak.rotation.y = Math.PI / 4;
      peak.scale.set(0.52, 1, 1.05);
      peak.position.set(bx, 78, 0);
      staticCrestGrp.add(peak);
      const diamond = new THREE.Mesh(trackLocal(new THREE.OctahedronGeometry(5.2, 0)), amberMat);
      diamond.position.set(bx, 78, 0);
      staticCrestGrp.add(diamond);
    } else if (w === 10) {
      // W10: Alpine carved timber panel + twin crisp white heart/rosette inlays
      const slab = new THREE.Mesh(trackLocal(createRoundedBlockGeo(14, 18, 36, 4)), chairWoodMat);
      slab.position.set(bx, 65, 0);
      staticCrestGrp.add(slab);
      ([-7.5, 7.5] as const).forEach((hz) => {
        const inlay = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(3.4, 3.4, 15.2, 10)), creamMat);
        inlay.rotation.z = Math.PI / 2;
        inlay.position.set(bx, 74, hz);
        staticCrestGrp.add(inlay);
      });
    } else if (w === 11) {
      // W11: Vertical scalloped shell backrest with brushed silver rim
      const silverMat = mats.getSolid('#CBD5E1');
      const shell = new THREE.Mesh(
        trackLocal(new THREE.CylinderGeometry(18, 18, 13, 18, 1, false, 0, Math.PI)),
        cMats.highlight
      );
      shell.rotation.z = Math.PI / 2;
      shell.rotation.x = Math.PI / 2;
      shell.position.set(bx, 64, 0);
      staticCrestGrp.add(shell);
      const silverRim = new THREE.Mesh(
        trackLocal(new THREE.TorusGeometry(18.2, 2.3, 8, 18, Math.PI)),
        silverMat
      );
      silverRim.rotation.y = Math.PI / 2;
      silverRim.position.set(bx, 64, 0);
      staticCrestGrp.add(silverRim);
    } else if (w === 12) {
      // W12: Peaked imperial throne backrest with #FDE047 gold border & 3-point golden crown
      const peak = new THREE.Mesh(trackLocal(new THREE.ConeGeometry(18, 22, 4)), cMats.shadow);
      peak.rotation.y = Math.PI / 4;
      peak.scale.set(0.55, 1, 1.05);
      peak.position.set(bx, 77, 0);
      staticCrestGrp.add(peak);
      const band = new THREE.Mesh(trackLocal(createRoundedBlockGeo(14.5, 4.5, 22, 2)), brightGoldMat);
      band.position.set(bx, 83, 0);
      staticCrestGrp.add(band);
      ([-7, 0, 7] as const).forEach((cz, idx) => {
        const spike = new THREE.Mesh(
          trackLocal(new THREE.ConeGeometry(3.1, idx === 1 ? 11 : 8, 6)),
          brightGoldMat
        );
        spike.position.set(bx, idx === 1 ? 91 : 89, cz);
        staticCrestGrp.add(spike);
      });
    }
    mergeStaticMeshesByMaterial(staticCrestGrp, trackLocal);
    cGrp.add(staticCrestGrp);
  }

  // 5. Chair Streak Multiplier Decal (`x2`..`x4`) & Suit Emblems
  const streakMesh = new THREE.Mesh(shared.streakDecalGeo, creamMat);
  streakMesh.rotation.x = -Math.PI / 2;
  streakMesh.position.set(dir * -2, CHAIR_3D_SEAT_Y + 4.35, 0);
  streakMesh.visible = false;
  cGrp.add(streakMesh);

  const suitTopMesh = new THREE.Mesh(shared.suitTopDecalGeo, creamMat);
  suitTopMesh.rotation.x = -Math.PI / 2;
  suitTopMesh.position.set(dir * 14, 72.65, 0);
  suitTopMesh.visible = false;
  cGrp.add(suitTopMesh);

  const suitSideMesh = new THREE.Mesh(shared.suitSideDecalGeo, creamMat);
  suitSideMesh.rotation.y = dir * (Math.PI / 2);
  suitSideMesh.position.set(dir * 20.85, 44, 0);
  suitSideMesh.visible = false;
  cGrp.add(suitSideMesh);

  return {
    group: cGrp,
    cushionTopMesh,
    cushionFrontMesh,
    backRestMesh,
    backTopMesh,
    armMeshes,
    streakMesh,
    suitTopMesh,
    suitSideMesh,
  };
}
