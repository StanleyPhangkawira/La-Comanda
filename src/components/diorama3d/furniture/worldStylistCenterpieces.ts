import * as THREE from 'three';
import { TABLE_3D_TOP_Y } from '../world1CameraMath';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from '../world1LightingAndMats';

export function buildWorldStylistCenterpiece3D(params: {
  w: number;
  isAquatic: boolean;
  mats: World1UnlitMaterialPool;
  flameGlowMat: THREE.Material;
  trackLocal: <T extends THREE.BufferGeometry>(g: T) => T;
  flameMeshes: THREE.Mesh[];
}): THREE.Group {
  const { w, isAquatic, mats, flameGlowMat, trackLocal, flameMeshes } = params;
  // 5. Unique Sculpted 3D World Centerpiece (sitting upright on tabletop at y = 81.4)
  const cp = new THREE.Group();
  cp.position.y = TABLE_3D_TOP_Y + 1.5;

  const halo = new THREE.Mesh(trackLocal(new THREE.PlaneGeometry(54, 54)), flameGlowMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 14;
  cp.add(halo);

  const addFlame = (fx: number, fy: number, fz: number, r = 3.2, hex = '#F97316') => {
    const fl = new THREE.Mesh(
      trackLocal(new THREE.ConeGeometry(r, r * 2.4, 8)),
      mats.getSolid(hex)
    );
    fl.position.set(fx, fy, fz);
    cp.add(fl);
    flameMeshes.push(fl);
  };

  const creamMat = mats.getSolid('#FFFDF7');
  const goldMat = mats.getSolid('#FACC15');
  const brassMat = mats.getSolid('#D97706');
  const leafMat = mats.getSolid('#16A34A');

  if (isAquatic) {
    // Aquatic: Glowing Coral-Reef Pearl Glass Orb + Nautical Brass Pedestal
    const base = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(9.5, 11.5, 4.5, 14)), brassMat);
    base.position.y = 2.25;
    cp.add(base);
    const bowl = new THREE.Mesh(
      trackLocal(new THREE.SphereGeometry(8.5, 14, 10)),
      mats.getSolid('#67E8F9', 0.65)
    );
    bowl.position.y = 11.5;
    cp.add(bowl);
    const pearl = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.4, 10, 8)), creamMat);
    pearl.position.y = 11.5;
    cp.add(pearl);
    flameMeshes.push(pearl);
    const coralL = new THREE.Mesh(
      trackLocal(new THREE.ConeGeometry(3.2, 11, 7)),
      mats.getSolid('#FB7185')
    );
    coralL.position.set(-7.5, 8.5, 2);
    coralL.rotation.z = 0.28;
    cp.add(coralL);
    const coralR = new THREE.Mesh(
      trackLocal(new THREE.ConeGeometry(2.8, 9.5, 7)),
      mats.getSolid('#2DD4BF')
    );
    coralR.position.set(7.5, 7.5, -2);
    coralR.rotation.z = -0.25;
    cp.add(coralR);
  } else if (w === 1) {
    // W1: Sunlit Clay Terracotta Candle Trio + Wildflowers
    const dish = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(9, 7, 5, 12)), mats.getSolid('#C2410C'));
    dish.position.set(-5, 2.5, 0);
    cp.add(dish);
    [
      [-8.5, 9, -1],
      [-5, 11.5, 0.5],
      [-1.5, 8, -0.5],
    ].forEach(([cx, ch, cz]) => {
      const c = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(1.8, 1.9, ch, 8)), creamMat);
      c.position.set(cx, 4.5 + ch * 0.5, cz);
      cp.add(c);
      addFlame(cx, 5.5 + ch, cz, 2.0);
    });
    const pot = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.5, 3.6, 7.5, 10)), mats.getSolid('#E07A5F'));
    pot.position.set(9.5, 3.75, 1);
    cp.add(pot);
    const bud1 = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(3.4, 8, 6)), creamMat);
    bud1.position.set(8.5, 10.5, 0);
    cp.add(bud1);
    const bud2 = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(3.0, 8, 6)), mats.getSolid('#E11D48'));
    bud2.position.set(11.5, 9.5, 2.5);
    cp.add(bud2);
  } else if (w === 2) {
    // W2: Pierced Moorish Andalusian Cobalt Lantern + Orange Blossoms
    const lBase = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(7.5, 8.5, 3.5, 8)), mats.getSolid('#1E293B'));
    lBase.position.set(-5, 1.8, 0);
    cp.add(lBase);
    const lBody = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(6.2, 6.2, 13, 6)), mats.getSolid('#1E3A8A'));
    lBody.position.set(-5, 10, 0);
    cp.add(lBody);
    const lCore = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.2, 4.2, 10, 6)), mats.getSolid('#FEF08A'));
    lCore.position.set(-5, 10, 0);
    cp.add(lCore);
    flameMeshes.push(lCore);
    const lDome = new THREE.Mesh(trackLocal(new THREE.ConeGeometry(7.2, 8, 6)), mats.getSolid('#0F172A'));
    lDome.position.set(-5, 20.5, 0);
    cp.add(lDome);
    const vase = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4, 4.8, 8, 10)), mats.getSolid('#DBEAFE'));
    vase.position.set(9.5, 4, 0.5);
    cp.add(vase);
    const orange = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(3.2, 8, 6)), mats.getSolid('#F97316'));
    orange.position.set(11, 10.5, 1.5);
    cp.add(orange);
    const blossom = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(3.0, 8, 6)), creamMat);
    blossom.position.set(8, 11.5, -1);
    cp.add(blossom);
  } else if (w === 3) {
    // W3: Clockwork Brass Gear Twin-Globe Oil Lamp + Pocket Watch
    const gearBase = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(9.5, 10.5, 4, 12)), brassMat);
    gearBase.position.set(-4, 2, 0);
    cp.add(gearBase);
    const stem = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(2.2, 3, 12, 8)), goldMat);
    stem.position.set(-4, 9.5, 0);
    cp.add(stem);
    ([-5, 5] as const).forEach((gx) => {
      const globe = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.2, 10, 8)), mats.getSolid('#FEF08A'));
      globe.position.set(-4 + gx, 16, 0);
      cp.add(globe);
      flameMeshes.push(globe);
    });
    const watch = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(5.5, 5.5, 2.5, 14)), goldMat);
    watch.position.set(10, 1.5, 2);
    cp.add(watch);
    const dial = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.2, 4.2, 2.8, 12)), creamMat);
    dial.position.set(10, 1.6, 2);
    cp.add(dial);
  } else if (w === 4) {
    // W4: Stained-Glass Dome Lantern + Citrus Vase
    const ped = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(6, 8, 6, 10)), mats.getSolid('#581C87'));
    ped.position.set(-4.5, 3, 0);
    cp.add(ped);
    const dome = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(7.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.65)), mats.getSolid('#F472B6'));
    dome.position.set(-4.5, 11.5, 0);
    cp.add(dome);
    const glow = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(5, 10, 8)), mats.getSolid('#FEF08A'));
    glow.position.set(-4.5, 9.5, 0);
    cp.add(glow);
    flameMeshes.push(glow);
    const vase = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.5, 3.8, 8, 10)), mats.getSolid('#9333EA'));
    vase.position.set(9.5, 4, 1);
    cp.add(vase);
    const citrus = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(3.6, 8, 6)), mats.getSolid('#FACC15'));
    citrus.position.set(9.5, 10.5, 1);
    cp.add(citrus);
  } else if (w === 5) {
    // W5: Brass Gimbal Hurricane Lantern + Pink Seashell
    const base = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(7, 8.5, 4, 12)), brassMat);
    base.position.set(-4.5, 2, 0);
    cp.add(base);
    const glass = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(5.5, 5.5, 13, 12)),
      mats.getSolid('#E0F2FE', 0.6)
    );
    glass.position.set(-4.5, 10.5, 0);
    cp.add(glass);
    addFlame(-4.5, 11, 0, 2.8, '#FDE047');
    const cap = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4, 7, 4, 12)), mats.getSolid('#1E3A8A'));
    cap.position.set(-4.5, 18.5, 0);
    cp.add(cap);
    const shell = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(5.4, 10, 8)), mats.getSolid('#FDA4AF'));
    shell.scale.set(1.2, 0.72, 1.0);
    shell.position.set(9.5, 3.6, 2);
    cp.add(shell);
  } else if (w === 6) {
    // W6: Mid-Century Dual-Taper Brass Candelabra + Ceramic Leaf Vase
    const bar = new THREE.Mesh(trackLocal(new THREE.BoxGeometry(16, 2.2, 3)), goldMat);
    bar.position.set(-4, 7, 0);
    cp.add(bar);
    const foot = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4, 6, 7, 10)), mats.getSolid('#27272A'));
    foot.position.set(-4, 3.5, 0);
    cp.add(foot);
    ([-10, 2] as const).forEach((tx) => {
      const taper = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(1.5, 1.7, 12, 8)), creamMat);
      taper.position.set(tx, 14, 0);
      cp.add(taper);
      addFlame(tx, 21.5, 0, 2.0);
    });
    const cVase = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.5, 3.5, 10, 10)), mats.getSolid('#14B8A6'));
    cVase.position.set(10.5, 5, 0.5);
    cp.add(cVase);
    const leaf = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.5, 8, 6)), leafMat);
    leaf.scale.set(0.6, 1.4, 0.9);
    leaf.position.set(10.5, 13.5, 0.5);
    cp.add(leaf);
  } else if (w === 7) {
    // W7: Glass Bell-Jar Cloche + Tropical Hibiscus
    const wood = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(9, 9.5, 3.2, 14)), mats.getSolid('#78350F'));
    wood.position.set(-4, 1.6, 0);
    cp.add(wood);
    const cloche = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(7.2, 7.6, 14, 14)),
      mats.getSolid('#ECFDF5', 0.45)
    );
    cloche.position.set(-4, 10, 0);
    cp.add(cloche);
    const innerCandle = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(2.8, 3, 8, 10)), creamMat);
    innerCandle.position.set(-4, 7, 0);
    cp.add(innerCandle);
    addFlame(-4, 13, 0, 2.4);
    const hib = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(5.2, 10, 8)), mats.getSolid('#EC4899'));
    hib.scale.set(1.15, 0.75, 1.15);
    hib.position.set(9.5, 6.5, 1.5);
    cp.add(hib);
    const stem = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(3.8, 4.2, 5, 10)), leafMat);
    stem.position.set(9.5, 2.5, 1.5);
    cp.add(stem);
  } else if (w === 8) {
    // W8: 3-Branch Turned Brass Candelabra + Crystal Rose Vase
    const base = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(5, 8, 8, 12)), goldMat);
    base.position.set(-4, 4, 0);
    cp.add(base);
    const armBar = new THREE.Mesh(trackLocal(new THREE.BoxGeometry(18, 2.2, 2.6)), goldMat);
    armBar.position.set(-4, 10, 0);
    cp.add(armBar);
    [
      [-12, 10],
      [-4, 13.5],
      [4, 10],
    ].forEach(([cx, ch]) => {
      const stick = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(1.5, 1.7, ch, 8)), creamMat);
      stick.position.set(cx, 10 + ch * 0.5, 0);
      cp.add(stick);
      addFlame(cx, 11.5 + ch, 0, 2.0, '#FDE047');
    });
    const vase = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(3.8, 3.2, 8.5, 10)), mats.getSolid('#E0F2FE', 0.72));
    vase.position.set(11, 4.2, 1);
    cp.add(vase);
    const rose = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4, 10, 8)), mats.getSolid('#E11D48'));
    rose.position.set(11, 11, 1);
    cp.add(rose);
  } else if (w === 9) {
    // W9: Pointed Amber Filigree Lantern + Saffron Spice Bowl
    const lantern = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(6.5, 5.5, 14, 8)), mats.getSolid('#9A3412'));
    lantern.position.set(-4.5, 7.5, 0);
    cp.add(lantern);
    const glow = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.5, 4.5, 11, 8)), mats.getSolid('#FBBF24'));
    glow.position.set(-4.5, 7.5, 0);
    cp.add(glow);
    flameMeshes.push(glow);
    const spire = new THREE.Mesh(trackLocal(new THREE.ConeGeometry(7.2, 10, 8)), brassMat);
    spire.position.set(-4.5, 19.5, 0);
    cp.add(spire);
    const bowl = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(6.5, 4.2, 5.2, 12)), brassMat);
    bowl.position.set(9.5, 2.6, 1.5);
    cp.add(bowl);
    const spice = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.8, 10, 8)), mats.getSolid('#EA580C'));
    spice.scale.set(1, 0.55, 1);
    spice.position.set(9.5, 5.4, 1.5);
    cp.add(spice);
  } else if (w === 10) {
    // W10: Chalet Beeswax Log Trio + Winterberries
    const log = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(5.5, 5.5, 22, 10)), mats.getSolid('#5C3A21'));
    log.rotation.z = Math.PI / 2;
    log.position.set(0, 3.8, 0);
    cp.add(log);
    [
      [-7, 9.5],
      [0, 12.5],
      [7, 8.5],
    ].forEach(([cx, ch]) => {
      const wax = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(2.1, 2.2, ch, 8)), mats.getSolid('#FEF3C7'));
      wax.position.set(cx, 6.8 + ch * 0.5, 0);
      cp.add(wax);
      addFlame(cx, 8 + ch, 0, 2.1);
    });
    ([-10, 10] as const).forEach((bx) => {
      const berry = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(2.6, 8, 6)), mats.getSolid('#DC2626'));
      berry.position.set(bx, 5.5, 4.5);
      cp.add(berry);
    });
  } else if (w === 11) {
    // W11: Striped Lighthouse Beacon + White Hydrangea
    const tower = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.2, 6.8, 16, 12)), creamMat);
    tower.position.set(-4.5, 8, 0);
    cp.add(tower);
    const stripe = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(5.1, 5.9, 5, 12)), mats.getSolid('#1D4ED8'));
    stripe.position.set(-4.5, 8.5, 0);
    cp.add(stripe);
    const beacon = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.2, 10, 8)), mats.getSolid('#FEF08A'));
    beacon.position.set(-4.5, 18.2, 0);
    cp.add(beacon);
    flameMeshes.push(beacon);
    const dome = new THREE.Mesh(trackLocal(new THREE.ConeGeometry(5, 4.5, 10)), mats.getSolid('#1E3A8A'));
    dome.position.set(-4.5, 22.8, 0);
    cp.add(dome);
    const pot = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.8, 4, 6.5, 10)), mats.getSolid('#94A3B8'));
    pot.position.set(9.5, 3.25, 1);
    cp.add(pot);
    const hydr = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(5.4, 10, 8)), creamMat);
    hydr.position.set(9.5, 9.5, 1);
    cp.add(hydr);
  } else {
    // W12: Imperial Crown 3-Branch Candelabra + Golden Goblet & Orchids
    const ped = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(5.5, 9, 8.5, 12)), mats.getSolid('#FDE047'));
    ped.position.set(-4, 4.25, 0);
    cp.add(ped);
    const bar = new THREE.Mesh(trackLocal(new THREE.BoxGeometry(20, 2.6, 3.2)), mats.getSolid('#FDE047'));
    bar.position.set(-4, 11, 0);
    cp.add(bar);
    [
      [-13, 10],
      [-4, 14.5],
      [5, 10],
    ].forEach(([cx, ch]) => {
      const stick = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(1.7, 1.9, ch, 8)), creamMat);
      stick.position.set(cx, 11 + ch * 0.5, 0);
      cp.add(stick);
      addFlame(cx, 12.5 + ch, 0, 2.2, '#FDE047');
    });
    const goblet = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.8, 2.8, 9, 12)), goldMat);
    goblet.position.set(11.5, 4.5, 1);
    cp.add(goblet);
    const orchid = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.4, 10, 8)), mats.getSolid('#C084FC'));
    orchid.position.set(11.5, 11, 1);
    cp.add(orchid);
  }

  return cp;
}
