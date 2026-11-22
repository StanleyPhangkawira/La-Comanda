import * as THREE from 'three';
import { WORLD1_PLINTH_H, WORLD1_ROOM_D } from '../world1CameraMath';
import { createRoundedBlockGeo } from '../world1LightingAndMats';
import { AquaticBuildCtx } from './aquaticHelpers';

export function buildAquaticRightWingAndBalconies(ctx: AquaticBuildCtx): void {
  const {
    group,
    mats,
    halfW,
    halfD,
    trackGeo,
    swimTracks,
    warmGlowMats,
    aquaGlowMats,
    hullDarkMat,
    hullMidMat,
    deckMainMat,
    deckPathMat,
    brassDarkMat,
    brassMidMat,
    brassBrightMat,
    glassCyanMat,
    glassBrightMat,
    waterDeepMat,
    waterBrightMat,
    hullLightMat,
    woodWarmMat,
    boothTealMat,
    boothTopMat,
    addCoralCluster,
    addKelpPlanter,
    addShellSconce,
    createFish,
    createJellyfish,
    addBubbleColumn,
  } = ctx;

  const rightWingDeck = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(320, WORLD1_PLINTH_H + 0.5, WORLD1_ROOM_D + 24, 18)),
    deckMainMat
  );
  rightWingDeck.position.set(halfW + 154, -WORLD1_PLINTH_H - 0.5, 0);
  group.add(rightWingDeck);

  const rightHullX = halfW + 305;
  const rightHull = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(24, 340, WORLD1_ROOM_D + 60)),
    hullDarkMat
  );
  rightHull.position.set(rightHullX, 170, 0);
  group.add(rightHull);

  // GIANT CIRCULAR SUBMARINE OBSERVATORY VIEWPORT (Upper-Right Hull)
  const obsGrp = new THREE.Group();
  obsGrp.position.set(rightHullX - 14, 152, -165);
  obsGrp.rotation.y = -Math.PI / 2;
  const obsRadius = 132;
  const obsDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(obsRadius, 28)), waterDeepMat);
  obsGrp.add(obsDisc);
  const obsInnerWater = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(obsRadius - 14, 26)),
    waterBrightMat
  );
  obsInnerWater.position.z = 2;
  obsGrp.add(obsInnerWater);
  const obsRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(obsRadius, 14, 10, 32)), brassBrightMat);
  obsRim.position.z = 6;
  obsGrp.add(obsRim);
  const obsOuterRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(obsRadius + 14, 7, 8, 32)), brassDarkMat);
  obsOuterRim.position.z = 4;
  obsGrp.add(obsOuterRim);

  // Floating Jellyfish inside right Observatory Viewport
  [
    [-46, 36, 0.72],
    [-12, 62, 0.58],
    [-64, -12, 0.52],
  ].forEach(([jx, jy, sc], idx) => {
    const jf = createJellyfish(idx === 1 ? '#C084FC' : '#F472B6', sc);
    jf.position.set(jx, jy, 14);
    obsGrp.add(jf);
    swimTracks.push({
      obj: jf,
      centerX: jx,
      centerY: jy,
      centerZ: 14,
      ampX: 6,
      ampY: 14,
      ampZ: 0,
      speed: 1.0 + idx * 0.25,
      phase: idx * 1.8,
      mode: 'bobY',
    });
  });

  // Glowing Vertical Cylindrical Specimen Tank on right side of Observatory
  const specGrp = new THREE.Group();
  specGrp.position.set(52, -32, 16);
  specGrp.add(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(36, 38, 128, 18)), mats.getSolid('#38BDF8', 0.45)));
  const specCapTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(40, 40, 14, 18)), hullLightMat);
  specCapTop.position.y = 68;
  specGrp.add(specCapTop);
  const specCapBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(42, 44, 16, 18)), hullLightMat);
  specCapBot.position.y = -68;
  specGrp.add(specCapBot);
  addCoralCluster(specGrp, 0, -50, 0, 0.75);
  obsGrp.add(specGrp);
  group.add(obsGrp);

  // Glowing Bubble Columns flanking the Kitchen Pass & Lower-Right Drink Bay (matches reference!)
  addBubbleColumn(416, -222, 92, 14);
  addBubbleColumn(468, 108, 86, 14);

  // Curved Glass Coral Partition behind Drink/Dessert/Tapas bay
  const partGlass = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(180, 96, 10, 4)),
    mats.getSolid('#67E8F9', 0.36)
  );
  partGlass.position.set(600, 10, 74);
  group.add(partGlass);
  const partBase = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(186, 16, 18, 4)),
    brassMidMat
  );
  partBase.position.set(600, 0, 74);
  group.add(partBase);
  addCoralCluster(group, 600, 26, 74, 0.85);
  addKelpPlanter(686, 74, 0.92);

  // Warm-Lit Side VIP Dining Booth Alcove (Lower-Right Wing)
  const vipGrp = new THREE.Group();
  vipGrp.position.set(halfW + 178, 0, 168);
  const vipFloor = new THREE.Mesh(trackGeo(createRoundedBlockGeo(224, 4, 210, 10)), mats.getSolid('#1D4E68'));
  vipFloor.position.y = 1;
  vipGrp.add(vipFloor);
  // Half-wall brass partitions framing the VIP booth
  const vipBackWall = new THREE.Mesh(trackGeo(createRoundedBlockGeo(224, 106, 14, 4)), hullMidMat);
  vipBackWall.position.set(0, 0, -104);
  vipGrp.add(vipBackWall);
  const vipWindow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(132, 64)), waterBrightMat);
  vipWindow.position.set(0, 62, -96);
  vipGrp.add(vipWindow);
  const vipTable = new THREE.Mesh(trackGeo(createRoundedBlockGeo(72, 46, 54, 10)), woodWarmMat);
  vipTable.position.set(-14, 0, 14);
  vipGrp.add(vipTable);
  const vipSofa = new THREE.Mesh(trackGeo(createRoundedBlockGeo(44, 52, 128, 10)), boothTealMat);
  vipSofa.position.set(66, 0, 14);
  vipGrp.add(vipSofa);
  const vipGlowMat = mats.getAdditive('#FEF08A', 0.42, mats.warmGlowTex);
  warmGlowMats.push(vipGlowMat);
  const vipGlow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(160, 160)), vipGlowMat);
  vipGlow.rotation.x = -Math.PI / 2;
  vipGlow.position.set(0, 96, 0);
  vipGrp.add(vipGlow);
  group.add(vipGrp);

  // =========================================================================
  // 4. LOWER-LEFT & LOWER-RIGHT CURVED BRASS BALCONIES OVER SUNKEN REEF PITS
  //    + TWIN CIRCULAR BRASS FLOOR GRATES
  // =========================================================================
  ([-1, 1] as const).forEach((sx) => {
    const pitCenterX = sx * (halfW + 25);
    const pitCenterZ = halfD + 96;

    // Illuminated Sunken Sub-Floor Ocean Pit
    const pitWater = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(490, 14, 190, 28)),
      waterDeepMat
    );
    pitWater.position.set(pitCenterX, -WORLD1_PLINTH_H - 12, pitCenterZ);
    group.add(pitWater);

    const pitGlow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(460, 165)),
      mats.getSolid('#22D3EE', 0.25)
    );
    pitGlow.rotation.x = -Math.PI / 2;
    pitGlow.position.set(pitCenterX, -WORLD1_PLINTH_H + 2, pitCenterZ);
    group.add(pitGlow);

    addCoralCluster(group, pitCenterX - sx * 120, -WORLD1_PLINTH_H + 2, pitCenterZ + 12, 1.1);
    addCoralCluster(group, pitCenterX + sx * 90, -WORLD1_PLINTH_H + 2, pitCenterZ - 10, 0.92);

    const subFish = createFish(sx < 0 ? '#FACC15' : '#38BDF8', '#FB7185', 0.85);
    group.add(subFish);
    swimTracks.push({
      obj: subFish,
      centerX: pitCenterX,
      centerY: -WORLD1_PLINTH_H + 14,
      centerZ: pitCenterZ,
      ampX: 95,
      ampY: 4,
      ampZ: 28,
      speed: 0.72 * sx,
      phase: sx > 0 ? 1.5 : 0.2,
      mode: 'orbitXZ',
    });

    // Sweeping Curved Brass Balcony Railing bordering the sunken pit
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * (halfW + 280), 42, halfD - 28),
      new THREE.Vector3(sx * (halfW + 80), 42, halfD + 4),
      new THREE.Vector3(sx * (halfW - 110), 42, halfD + 16),
      new THREE.Vector3(sx * (halfW - 185), 42, halfD + 108),
    ]);
    const railTop = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(railCurve, 22, 6.5, 8, false)), brassBrightMat);
    group.add(railTop);
    const curbCurvePts = railCurve.getPoints(22).map((p) => new THREE.Vector3(p.x, 6, p.z));
    const curbTube = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curbCurvePts), 22, 7.5, 8, false)),
      brassDarkMat
    );
    group.add(curbTube);

    // Balusters along the curved railing
    for (let k = 0; k <= 10; k++) {
      const pt = railCurve.getPoint(k / 10);
      const bal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 36, 6)), brassMidMat);
      bal.position.set(pt.x, 22, pt.z);
      group.add(bal);
    }
  });

  // Twin Ornate Circular Brass Floor Grates on Front Dining Promenade
  ([-345, 345] as const).forEach((gx) => {
    const gGrp = new THREE.Group();
    gGrp.position.set(gx, 1.2, halfD - 54);
    const outerRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(42, 44, 2.4, 24)), brassMidMat);
    gGrp.add(outerRing);
    const darkWell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(35, 35, 2.6, 20)), mats.getSolid('#07293D'));
    gGrp.add(darkWell);
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10, 10, 3.0, 14)), brassBrightMat);
    gGrp.add(hub);
    for (let s = 0; s < 8; s++) {
      const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(68, 2.8, 3.6)), brassBrightMat);
      spoke.rotation.y = (s / 8) * Math.PI;
      gGrp.add(spoke);
    }
    group.add(gGrp);
  });
}
