import * as THREE from 'three';
import { WORLD1_PLINTH_H, WORLD1_ROOM_D } from '../world1CameraMath';
import { createRoundedBlockGeo } from '../world1LightingAndMats';
import { AquaticBuildCtx } from './aquaticHelpers';

export function buildAquaticLeftWing(ctx: AquaticBuildCtx): void {
  const {
    group,
    mats,
    halfW,
    trackGeo,
    swimTracks,
    aquaGlowMats,
    hullDarkMat,
    hullMidMat,
    deckMainMat,
    deckPathMat,
    brassDarkMat,
    brassMidMat,
    brassBrightMat,
    glassCyanMat,
    waterDeepMat,
    waterBrightMat,
    sandMat,
    boothTealMat,
    boothTopMat,
    woodWarmMat,
    addCoralCluster,
    addKelpPlanter,
    addShellSconce,
    createFish,
    createSeaTurtle,
  } = ctx;

  const leftWingDeck = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(310, WORLD1_PLINTH_H + 0.5, WORLD1_ROOM_D + 24, 18)),
    deckMainMat
  );
  leftWingDeck.position.set(-halfW - 148, -WORLD1_PLINTH_H - 0.5, 0);
  group.add(leftWingDeck);

  // Curved path strip connecting left wing cleanly to floor
  const leftTrimBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(280, 1.5, 42)), deckPathMat);
  leftTrimBand.position.set(-halfW - 140, 0.8, -68);
  group.add(leftTrimBand);

  // Left Submarine Hull Bulkhead Wall
  const leftHullX = -halfW - 295;
  const leftHull = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(24, 340, WORLD1_ROOM_D + 60)),
    hullDarkMat
  );
  leftHull.position.set(leftHullX, 170, 0);
  group.add(leftHull);

  // Large Riveted Brass Hull Portholes on Left Wall
  [
    [-210, 200, 74],
    [-40, 215, 46],
    [130, 195, 62],
  ].forEach(([pz, py, r]) => {
    const phGrp = new THREE.Group();
    phGrp.position.set(leftHullX + 14, py, pz);
    phGrp.rotation.y = Math.PI / 2;
    phGrp.add(new THREE.Mesh(trackGeo(new THREE.CircleGeometry(r, 20)), waterBrightMat));
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, 8, 8, 22)), brassMidMat);
    rim.position.z = 2;
    phGrp.add(rim);
    const fish = createFish('#FDE047', '#FB7185', 0.72);
    fish.position.set(0, 4, 4);
    phGrp.add(fish);
    group.add(phGrp);
  });

  // Warm Glowing Nautilus Shell Sconces along Left Wall
  [-125, 42, 225].forEach((sz) => addShellSconce(leftHullX + 18, 128, sz, Math.PI / 2));

  // Plush Teal Lounge Booths & Coffee Tables along Left Hull
  const addLoungeBooth = (bx: number, bz: number, rotY: number) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, 0, bz);
    bGrp.rotation.y = rotY;
    const base = new THREE.Mesh(trackGeo(createRoundedBlockGeo(108, 30, 46, 10)), boothTealMat);
    bGrp.add(base);
    const cushion = new THREE.Mesh(trackGeo(createRoundedBlockGeo(102, 10, 42, 9)), boothTopMat);
    cushion.position.y = 28;
    bGrp.add(cushion);
    const back = new THREE.Mesh(trackGeo(createRoundedBlockGeo(108, 52, 16, 8)), boothTealMat);
    back.position.set(0, 24, -18);
    bGrp.add(back);
    group.add(bGrp);
  };
  addLoungeBooth(-halfW - 220, -205, Math.PI / 2);
  addLoungeBooth(-halfW - 220, 205, Math.PI / 2);

  // Small oval lounge coffee tables
  ([-205, 205] as const).forEach((tz) => {
    const tLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6, 14, 34, 10)), brassDarkMat);
    tLeg.position.set(-halfW - 145, 17, tz);
    group.add(tLeg);
    const tTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(44, 8, 72, 16)), woodWarmMat);
    tTop.position.set(-halfW - 145, 34, tz);
    group.add(tTop);
  });

  // Curved Brass Rail Divider near Waiting Queue (canonical wx = -605..-450, wz = -148)
  const waitRailGrp = new THREE.Group();
  waitRailGrp.position.set(-548, 0, -138);
  const railSpan = new THREE.Mesh(trackGeo(createRoundedBlockGeo(165, 8, 10, 4)), brassBrightMat);
  railSpan.position.y = 44;
  waitRailGrp.add(railSpan);
  const railCurb = new THREE.Mesh(trackGeo(createRoundedBlockGeo(165, 10, 12, 4)), brassDarkMat);
  railCurb.position.y = 5;
  waitRailGrp.add(railCurb);
  for (let i = -3; i <= 3; i++) {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 40, 8)), brassMidMat);
    post.position.set(i * 24, 24, 0);
    waitRailGrp.add(post);
  }
  ([-82, 82] as const).forEach((ex) => {
    const newel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7, 8, 50, 10)), brassMidMat);
    newel.position.set(ex, 25, 0);
    waitRailGrp.add(newel);
    const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(8.5, 10, 8)), mats.getSolid('#67E8F9'));
    orb.position.set(ex, 55, 0);
    waitRailGrp.add(orb);
  });
  group.add(waitRailGrp);

  // FREESTANDING CURVED STADIUM SEA-TURTLE AQUARIUM TANK (Left Wing Centerpiece!)
  const tankGrp = new THREE.Group();
  tankGrp.position.set(-halfW - 102, 0, 72);
  const tankW = 192;
  const tankD = 148;
  const tankH = 132;
  const tankBase = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(tankW + 10, 22, tankD + 10, 56)),
    brassDarkMat
  );
  tankGrp.add(tankBase);
  const tankSand = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(tankW - 10, 10, tankD - 10, 50)),
    sandMat
  );
  tankSand.position.y = 20;
  tankGrp.add(tankSand);
  const tankWater = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(tankW - 4, tankH, tankD - 4, 52)),
    mats.getSolid('#22D3EE', 0.28)
  );
  tankWater.position.y = 22;
  tankGrp.add(tankWater);
  const tankTopRim = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(tankW + 8, 12, tankD + 8, 56)),
    brassBrightMat
  );
  tankTopRim.position.y = 22 + tankH;
  tankGrp.add(tankTopRim);

  // Reef corals inside the turtle tank
  addCoralCluster(tankGrp, -44, 28, -22, 0.72);
  addCoralCluster(tankGrp, 38, 28, 22, 0.68);

  // Two animated 3D Sea Turtles & golden fish swimming inside the tank!
  const turtleA = createSeaTurtle(0.95);
  tankGrp.add(turtleA);
  swimTracks.push({
    obj: turtleA,
    centerX: 0,
    centerY: 102,
    centerZ: 0,
    ampX: 46,
    ampY: 10,
    ampZ: 28,
    speed: 0.68,
    phase: 0,
    mode: 'orbitXZ',
  });
  const turtleB = createSeaTurtle(0.78);
  tankGrp.add(turtleB);
  swimTracks.push({
    obj: turtleB,
    centerX: 0,
    centerY: 74,
    centerZ: 0,
    ampX: 38,
    ampY: 8,
    ampZ: 24,
    speed: -0.56,
    phase: 2.5,
    mode: 'orbitXZ',
  });
  for (let i = 0; i < 3; i++) {
    const tf = createFish(i === 0 ? '#FACC15' : '#FB7185', '#FFFDF7', 0.65);
    tankGrp.add(tf);
    swimTracks.push({
      obj: tf,
      centerX: 0,
      centerY: 56 + i * 22,
      centerZ: 0,
      ampX: 52,
      ampY: 7,
      ampZ: 34,
      speed: 1.05 + i * 0.22,
      phase: i * 2.1,
      mode: 'orbitXZ',
    });
  }
  group.add(tankGrp);

  // Teal viewing bench + flanking sculpted Kelp Planters in front of Turtle Tank
  addLoungeBooth(-halfW - 102, 184, 0);
  addKelpPlanter(-halfW - 188, 182, 1.05);
  addKelpPlanter(-halfW - 12, 182, 1.05);
  addKelpPlanter(-halfW - 210, -82, 0.95);
}
