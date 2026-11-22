import * as THREE from 'three';
import { WORLD1_ROOM_D, WORLD1_ROOM_W } from '../world1CameraMath';
import { createRoundedBlockGeo } from '../world1LightingAndMats';
import { AquaticBuildCtx, makeOceanBackdropTexture } from './aquaticHelpers';

export function buildAquaticBackWallAndOcean(ctx: AquaticBuildCtx): void {
  const {
    group,
    mats,
    halfW,
    halfD,
    trackGeo,
    trackMat,
    trackTex,
    swimTracks,
    warmGlowMats,
    aquaGlowMats,
    hullDarkMat,
    hullMidMat,
    hullLightMat,
    brassDarkMat,
    brassMidMat,
    brassBrightMat,
    glassCyanMat,
    glassBrightMat,
    waterDeepMat,
    sandMat,
    marbleMat,
    marbleShadowMat,
    creamMat,
    kelpDarkMat,
    kelpMidMat,
    kelpLightMat,
    coralPinkMat,
    addCoralCluster,
    createFish,
    createJellyfish,
  } = ctx;

  const oceanTex = trackTex(makeOceanBackdropTexture());
  const oceanMat = trackMat(new THREE.MeshBasicMaterial({ map: oceanTex, side: THREE.DoubleSide }));
  const oceanBackdrop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2500, 760)), oceanMat);
  oceanBackdrop.position.set(0, 260, -halfD - 310);
  oceanBackdrop.renderOrder = -15;
  group.add(oceanBackdrop);

  // Sandy sea floor behind the panoramic glass
  const seaFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2500, 18, 420)), sandMat);
  seaFloor.position.set(0, -14, -halfD - 180);
  group.add(seaFloor);

  // Sunken Classical Greek Temple Columns (Left & Right behind glass, inspired by image_4bc7625a)
  const addSunkenRuins = (rx: number, rz: number) => {
    const rGrp = new THREE.Group();
    rGrp.position.set(rx, -6, rz);
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(156, 22, 64)), marbleShadowMat);
    plinth.position.y = 11;
    rGrp.add(plinth);
    const colGeo = trackGeo(new THREE.CylinderGeometry(11, 13, 128, 12));
    [-52, -18, 18, 52].forEach((cx, idx) => {
      const colH = idx === 2 ? 0.72 : 1.0;
      const col = new THREE.Mesh(colGeo, marbleMat);
      col.scale.y = colH;
      col.position.set(cx, 22 + 64 * colH, 0);
      rGrp.add(col);
    });
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(164, 18, 56)), marbleMat);
    lintel.position.set(0, 154, 0);
    rGrp.add(lintel);
    const ped = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(88, 36, 3)), marbleShadowMat);
    ped.scale.set(1.0, 1.0, 0.3);
    ped.position.set(0, 180, 0);
    rGrp.add(ped);
    group.add(rGrp);
  };
  addSunkenRuins(-440, -halfD - 185);
  addSunkenRuins(440, -halfD - 185);

  // Sunken Center Statue Silhouette
  const statueGrp = new THREE.Group();
  statueGrp.position.set(-40, -4, -halfD - 220);
  statueGrp.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(54, 48, 44)), marbleShadowMat));
  const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(15, 20, 86, 10)), marbleMat);
  torso.position.y = 66;
  statueGrp.add(torso);
  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(14, 10, 8)), marbleMat);
  head.position.y = 122;
  statueGrp.add(head);
  group.add(statueGrp);

  // Vibrant 3D Coral Reefs lining the sea floor behind the panoramic back glass
  [-640, -490, -320, -140, 80, 270, 470, 650].forEach((cx, i) => {
    addCoralCluster(group, cx, 4, -halfD - 120 - (i % 2) * 55, 1.25 + (i % 3) * 0.25);
  });

  // Animated 3D Marine Life behind panoramic glass!
  // A. Gliding Manta Ray (left-center)
  const manta = new THREE.Group();
  const mantaMat = mats.getSolid('#1E3A5F');
  const mantaBelly = mats.getSolid('#BAE6FD');
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 42);
  wingShape.lineTo(74, 0);
  wingShape.lineTo(0, -36);
  wingShape.lineTo(-74, 0);
  wingShape.closePath();
  const wingGeo = trackGeo(new THREE.ExtrudeGeometry(wingShape, { depth: 6, bevelEnabled: false }));
  wingGeo.rotateX(-Math.PI / 2);
  const mantaBody = new THREE.Mesh(wingGeo, mantaMat);
  manta.add(mantaBody);
  const mantaUnder = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(28, 22, 4, 10)), mantaBelly);
  mantaUnder.position.y = -2;
  manta.add(mantaUnder);
  const mantaTail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 3, 76, 6)), mantaMat);
  mantaTail.rotation.x = Math.PI / 2;
  mantaTail.position.set(0, 0, -56);
  manta.add(mantaTail);
  manta.rotation.y = 0.45;
  manta.rotation.z = -0.18;
  group.add(manta);
  swimTracks.push({
    obj: manta,
    centerX: -180,
    centerY: 265,
    centerZ: -halfD - 170,
    ampX: 165,
    ampY: 22,
    ampZ: 28,
    speed: 0.42,
    phase: 0.4,
    mode: 'patrolX',
  });

  // B. Spotted Whale Shark (right-center)
  const whale = new THREE.Group();
  const whaleMat = mats.getSolid('#1E5A7A');
  const whaleBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(32, 14, 10)), whaleMat);
  whaleBody.scale.set(2.8, 0.85, 0.92);
  whale.add(whaleBody);
  const whaleTail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(26, 48, 4)), whaleMat);
  whaleTail.rotation.z = -Math.PI / 2;
  whaleTail.position.set(-96, 8, 0);
  whale.add(whaleTail);
  const whaleDorsal = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(14, 28, 4)), whaleMat);
  whaleDorsal.position.set(-10, 28, 0);
  whale.add(whaleDorsal);
  const spotGeo = trackGeo(new THREE.SphereGeometry(3.2, 6, 5));
  for (let s = 0; s < 10; s++) {
    const spot = new THREE.Mesh(spotGeo, creamMat);
    spot.position.set(-45 + s * 11, 18 + (s % 2) * 5, 18 - (s % 3) * 8);
    whale.add(spot);
  }
  group.add(whale);
  swimTracks.push({
    obj: whale,
    centerX: 250,
    centerY: 255,
    centerZ: -halfD - 205,
    ampX: 190,
    ampY: 16,
    ampZ: 24,
    speed: 0.34,
    phase: 2.1,
    mode: 'patrolX',
  });

  // C. Sleek Reef Shark (center)
  const shark = new THREE.Group();
  const sharkMat = mats.getSolid('#3B6D8C');
  const sBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(18, 12, 8)), sharkMat);
  sBody.scale.set(2.6, 0.72, 0.72);
  shark.add(sBody);
  const sTail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(16, 30, 4)), sharkMat);
  sTail.rotation.z = -Math.PI / 2;
  sTail.position.set(-54, 4, 0);
  shark.add(sTail);
  const sFin = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(9, 20, 4)), sharkMat);
  sFin.position.set(0, 18, 0);
  shark.add(sFin);
  group.add(shark);
  swimTracks.push({
    obj: shark,
    centerX: 20,
    centerY: 215,
    centerZ: -halfD - 145,
    ampX: 140,
    ampY: 14,
    ampZ: 20,
    speed: 0.58,
    phase: 4.0,
    mode: 'patrolX',
  });

  // D. Floating Jellyfish & Colorful Fish Schools behind back glass
  const backJelly = createJellyfish('#E879F9', 0.95);
  group.add(backJelly);
  swimTracks.push({
    obj: backJelly,
    centerX: 90,
    centerY: 310,
    centerZ: -halfD - 165,
    ampX: 20,
    ampY: 24,
    ampZ: 12,
    speed: 0.85,
    phase: 0.7,
    mode: 'bobY',
  });

  const fishPalette: Array<[string, string]> = [
    ['#FACC15', '#EA580C'],
    ['#38BDF8', '#1D4ED8'],
    ['#FB7185', '#FEF08A'],
    ['#4ADE80', '#0F766E'],
  ];
  for (let i = 0; i < 8; i++) {
    const [bHex, fHex] = fishPalette[i % fishPalette.length];
    const fish = createFish(bHex, fHex, 0.9 + (i % 3) * 0.25);
    group.add(fish);
    swimTracks.push({
      obj: fish,
      centerX: -520 + i * 150,
      centerY: 95 + (i % 3) * 58,
      centerZ: -halfD - 88 - (i % 2) * 45,
      ampX: 85,
      ampY: 14,
      ampZ: 18,
      speed: 0.75 + (i % 4) * 0.16,
      phase: i * 1.3,
      mode: 'patrolX',
    });
  }

  // Vaulted Curved Brass-Ribbed Back Wall Frame + Translucent Panoramic Glass
  const backZ = -halfD;
  const backGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(WORLD1_ROOM_W + 460, 410)), glassCyanMat);
  backGlass.position.set(0, 215, backZ - 4);
  group.add(backGlass);

  // Horizontal Brass Transom Beams (bottom sill, mid transom y = 175, upper crown y = 418)
  const beamFullW = WORLD1_ROOM_W + 520;
  [
    [10, 22, brassDarkMat],
    [176, 22, brassMidMat],
    [418, 26, brassBrightMat],
  ].forEach(([by, bh, mat]) => {
    const beam = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(beamFullW, bh as number, 26, 4)),
      mat as THREE.Material
    );
    beam.position.set(0, by as number, backZ + 2);
    group.add(beam);
  });

  // 7 Thick Curved Brass Vault Ribs arcing overhead along back glass
  const ribXs = [-720, -480, -240, 0, 240, 480, 720];
  ribXs.forEach((rx) => {
    const pillar = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(24, 180, 28, 5)),
      brassMidMat
    );
    pillar.position.set(rx, 0, backZ + 2);
    group.add(pillar);

    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(rx, 178, backZ + 2),
      new THREE.Vector3(rx * 0.96, 330, backZ + 26),
      new THREE.Vector3(rx * 0.88, 442, backZ + 125)
    );
    const ribTube = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 16, 11, 8, false)), brassBrightMat);
    group.add(ribTube);
  });

  // Sunbeam God-Rays pouring softly through panoramic back glass
  [-320, 0, 320].forEach((bx, idx) => {
    const rayMat = mats.getAdditive('#CFFAFE', 0.2, mats.sunbeamTex);
    aquaGlowMats.push(rayMat);
    const ray = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(220, 440)), rayMat);
    ray.position.set(bx, 180, backZ + 70);
    ray.rotation.x = -0.72;
    ray.rotation.z = (idx - 1) * 0.08;
    group.add(ray);
  });

  // Overhead Corner Brass Pipes (Upper-Left & Upper-Right)
  ([-1, 1] as const).forEach((sx) => {
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * (halfW + 250), 475, backZ + 120),
      new THREE.Vector3(sx * (halfW + 175), 395, backZ + 90),
      new THREE.Vector3(sx * (halfW + 60), 395, backZ + 55),
    ]);
    const pipe = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(pipeCurve, 16, 14, 10, false)), brassMidMat);
    group.add(pipe);
  });

  // Twin 3-Orb Hanging Glass Bubble Pendant Lamp Clusters (Left & Right Overhead)
  ([-460, 460] as const).forEach((px) => {
    const pCluster = new THREE.Group();
    pCluster.position.set(px, 340, backZ + 62);
    [
      [-32, 30, 0, 14],
      [0, -12, 12, 20],
      [34, 24, -6, 13],
    ].forEach(([ox, oy, oz, r]) => {
      const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 1.8, 110 - oy, 6)), brassBrightMat);
      rod.position.set(ox, oy + (110 - oy) * 0.5, oz);
      pCluster.add(rod);
      const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 12, 10)), glassBrightMat);
      orb.position.set(ox, oy, oz);
      pCluster.add(orb);
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r * 0.45, 8, 6)), mats.getSolid('#FEF08A'));
      bulb.position.set(ox, oy, oz);
      pCluster.add(bulb);
      const gMat = mats.getAdditive('#FEF08A', 0.46, mats.warmGlowTex);
      warmGlowMats.push(gMat);
      const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(r * 5.2, r * 5.2)), gMat);
      halo.position.set(ox, oy, oz + 4);
      pCluster.add(halo);
    });
    group.add(pCluster);
  });
}
