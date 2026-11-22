import * as THREE from 'three';
import {
  WORLD1_CANON_CX,
  WORLD1_ROOM_D,
  WORLD1_ROOM_W,
} from '../world1CameraMath';
import { createRoundedBlockGeo } from '../world1LightingAndMats';
import { OpenAirCtx } from './openAirBasePerimeter';

export function buildOpenAirCourtyardOrStreetside(ctx: OpenAirCtx): boolean {
  const {
    theme,
    group,
    mats,
    halfW,
    halfD,
    extY,
    trackGeo,
    bobbingNodes,
    rippleMeshes,
    exteriorGlowMats,
    addTree,
    addStreetLamp,
    addBench,
  } = ctx;
  const { id, worldNumber, exterior } = theme;

  if (worldNumber === 2) {
    const walkMat = mats.getSolid('#E8D4B8');
    const curbTrimMat = mats.getSolid('#C26D3D');
    const flagMat = mats.getSolid('#DFC39D');

    // Wrap-around courtyard stone terrace & pathways
    const apron = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 460, 8, WORLD1_ROOM_D + 420, 32)),
      walkMat
    );
    apron.position.set(0, extY - 8, -40);
    group.add(apron);

    const apronTrim = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 478, 5, WORLD1_ROOM_D + 438, 34)),
      curbTrimMat
    );
    apronTrim.position.set(0, extY - 9, -40);
    group.add(apronTrim);

    // Flagstone paving stones along left, right, back & entrance pathways
    const stoneGeo = trackGeo(createRoundedBlockGeo(58, 2.2, 42, 6));
    for (let i = -5; i <= 5; i++) {
      const sBack = new THREE.Mesh(stoneGeo, flagMat);
      sBack.position.set(i * 115, extY + 0.5, -halfD - 76);
      group.add(sBack);
    }
    for (let i = -3; i <= 3; i++) {
      const sL = new THREE.Mesh(stoneGeo, flagMat);
      sL.position.set(-halfW - 92, extY + 0.5, i * 95);
      group.add(sL);
      const sR = new THREE.Mesh(stoneGeo, flagMat);
      sR.position.set(halfW + 92, extY + 0.5, i * 95);
      group.add(sR);
    }

    // Front entrance stepping path leading straight to entrance door
    const doorWx = 106 - WORLD1_CANON_CX;
    for (let i = 0; i < 3; i++) {
      const pStone = new THREE.Mesh(
        trackGeo(createRoundedBlockGeo(140, 3, 38, 8)),
        i % 2 === 0 ? flagMat : walkMat
      );
      pStone.position.set(doorWx, extY + 1, halfD + 54 + i * 50);
      group.add(pStone);
    }

    // Centerpiece Andalusian Azulejo Courtyard Fountain directly behind back balustrade
    const fGrp = new THREE.Group();
    fGrp.position.set(0, extY, -halfD - 155);
    const basinOuter = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(86, 94, 30, 8)),
      mats.getSolid('#1D4ED8')
    );
    basinOuter.position.y = 15;
    fGrp.add(basinOuter);
    const basinCoping = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(92, 92, 8, 8)),
      mats.getSolid('#FFFDF7')
    );
    basinCoping.position.y = 32;
    fGrp.add(basinCoping);
    const waterDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(78, 78, 4, 8)),
      mats.getSolid('#38BDF8')
    );
    waterDisc.position.y = 29;
    fGrp.add(waterDisc);
    const ripple = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(24, 34, 18)),
      mats.getSolid('#E0F2FE', 0.72)
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.y = 31.8;
    fGrp.add(ripple);
    rippleMeshes.push({ mesh: ripple, phase: 0 });
    const ped = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(16, 22, 54, 10)),
      mats.getSolid('#F5E6D3')
    );
    ped.position.y = 52;
    fGrp.add(ped);
    const bowl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(38, 16, 16, 12)),
      mats.getSolid('#1E40AF')
    );
    bowl.position.y = 82;
    fGrp.add(bowl);
    const jet = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(10, 32, 10)),
      mats.getSolid('#BAE6FD', 0.85)
    );
    jet.position.y = 104;
    fGrp.add(jet);
    bobbingNodes.push({ obj: jet, baseY: 104, amp: 4, speed: 5.5, phase: 0 });
    group.add(fGrp);

    // Flanking Whitewashed Arched Cloister Pavilions with Terracotta Tile Roofs
    ([-460, 460] as const).forEach((vx) => {
      const vGrp = new THREE.Group();
      vGrp.position.set(vx, extY, -halfD - 205);
      const wall = new THREE.Mesh(
        trackGeo(createRoundedBlockGeo(260, 148, 56, 8)),
        mats.getSolid('#FBF3E4')
      );
      vGrp.add(wall);
      const roof = new THREE.Mesh(
        trackGeo(createRoundedBlockGeo(280, 22, 74, 6)),
        mats.getSolid('#C2410C')
      );
      roof.position.y = 148;
      vGrp.add(roof);
      // Triple cobalt-trimmed Moorish shadow arches
      ([-76, 0, 76] as const).forEach((ax) => {
        const archVoid = new THREE.Mesh(
          trackGeo(createRoundedBlockGeo(48, 92, 8, 22)),
          mats.getSolid('#1E3A8A')
        );
        archVoid.position.set(ax, 12, 28);
        vGrp.add(archVoid);
        const boug = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(16, 8, 6)),
          mats.getSolid('#E11D48')
        );
        boug.position.set(ax + 24, 132, 32);
        vGrp.add(boug);
      });
      group.add(vGrp);
    });

    // Seville orange trees, cypresses, streetlamps & courtyard benches
    addTree(-halfW - 140, -halfD - 110, 'orange');
    addTree(halfW + 140, -halfD - 110, 'orange');
    addTree(-halfW - 150, 120, 'orange');
    addTree(halfW + 150, 110, 'orange');
    addTree(-210, -halfD - 175, 'cypress');
    addTree(210, -halfD - 175, 'cypress');
    addStreetLamp(-260, -halfD - 90, 138);
    addStreetLamp(260, -halfD - 90, 138);
    addStreetLamp(-halfW - 110, -90, 132);
    addStreetLamp(halfW + 110, -90, 132);
    addBench(-halfW - 125, -180, Math.PI / 2, '#9A3412');
    addBench(halfW + 125, -180, -Math.PI / 2, '#9A3412');
    return true;
  }

  if (id === 'streetside') {
    const sidewalk = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 340, 10, WORLD1_ROOM_D + 260, 16)),
      mats.getSolid(exterior.panoramaSidewalk)
    );
    sidewalk.position.set(0, extY - 6, 0);
    group.add(sidewalk);

    const road = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2400, 4, 240)),
      mats.getSolid(exterior.panoramaStreet)
    );
    road.position.set(0, extY - 8, -halfD - 220);
    group.add(road);

    for (let i = -3; i <= 3; i++) {
      const zebra = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 5, 110)), mats.getSolid('#FFFDF7'));
      zebra.position.set(i * 46, extY - 7, -halfD - 220);
      group.add(zebra);
    }

    addTree(-halfW - 120, -halfD - 80, 'boulevard');
    addTree(halfW + 120, -halfD - 80, 'boulevard');
    addStreetLamp(-320, -halfD - 95, 145);
    addStreetLamp(320, -halfD - 95, 145);
  } else {
    // Sunset Rooftop fallback
    const deck = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 320, 10, WORLD1_ROOM_D + 240, 20)),
      mats.getSolid('#A55B4B')
    );
    deck.position.set(0, extY - 6, 0);
    group.add(deck);
    addTree(-halfW - 110, -140, 'topiary');
    addTree(halfW + 110, -140, 'topiary');
    addStreetLamp(-420, -halfD - 85, 138);
    addStreetLamp(420, -halfD - 85, 138);
    return true;
  }

  return false;
}
