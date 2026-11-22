import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../../diorama2d/diorama2dThemes';
import {
  WORLD1_PLINTH_H,
  WORLD1_ROOM_D,
  WORLD1_ROOM_W,
} from '../world1CameraMath';
import {
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from '../world1LightingAndMats';

export interface OpenAirBobNode {
  obj: THREE.Object3D;
  baseY: number;
  amp: number;
  speed: number;
  phase: number;
}

export interface OpenAirRippleNode {
  mesh: THREE.Mesh;
  phase: number;
}

export interface OpenAirCtx {
  theme: Diorama2DThemeSpec;
  group: THREE.Group;
  mats: World1UnlitMaterialPool;
  halfW: number;
  halfD: number;
  extY: number;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  bobbingNodes: OpenAirBobNode[];
  rippleMeshes: OpenAirRippleNode[];
  exteriorGlowMats: THREE.MeshBasicMaterial[];
  addTree: (tx: number, tz: number, style: 'orange' | 'cypress' | 'palm' | 'boulevard' | 'topiary') => void;
  addStreetLamp: (lx: number, lz: number, height?: number, lampHex?: string) => void;
  addBench: (bx: number, bz: number, rotY?: number, woodHex?: string) => void;
  addSailboat: (bx: number, bz: number, scale?: number, sailAccentHex?: string, hullHex?: string, rotY?: number) => void;
}

export function createOpenAirPropHelpers(
  group: THREE.Group,
  mats: World1UnlitMaterialPool,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  bobbingNodes: OpenAirBobNode[],
  exteriorGlowMats: THREE.MeshBasicMaterial[],
  extY: number
) {
  const addTree = (
    tx: number,
    tz: number,
    style: 'orange' | 'cypress' | 'palm' | 'boulevard' | 'topiary'
  ) => {
    const tGrp = new THREE.Group();
    tGrp.position.set(tx, extY, tz);
    const trunkMat = mats.getSolid('#6E4325');
    if (style === 'cypress') {
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6, 9, 44, 8)), trunkMat);
      trunk.position.y = 22;
      tGrp.add(trunk);
      const cone1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(28, 138, 10)), mats.getSolid('#14532D'));
      cone1.position.y = 104;
      tGrp.add(cone1);
      const cone2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(22, 110, 10)), mats.getSolid('#166534'));
      cone2.position.set(0, 126, 4);
      tGrp.add(cone2);
    } else if (style === 'palm') {
      const segGeo = trackGeo(new THREE.CylinderGeometry(7.5, 10, 48, 8));
      for (let i = 0; i < 3; i++) {
        const seg = new THREE.Mesh(segGeo, mats.getSolid('#8C5A34'));
        seg.position.set(i * 7, 24 + i * 44, -i * 4);
        seg.rotation.z = -0.14 * (i + 1);
        tGrp.add(seg);
      }
      const frondGeo = trackGeo(createRoundedBlockGeo(68, 5, 18, 6));
      for (let f = 0; f < 7; f++) {
        const ang = (f / 7) * Math.PI * 2;
        const fr = new THREE.Mesh(
          frondGeo,
          f % 2 === 0 ? mats.getSolid('#15803D') : mats.getSolid('#22C55E')
        );
        fr.position.set(22 + Math.cos(ang) * 32, 146, -12 + Math.sin(ang) * 32);
        fr.rotation.y = -ang;
        fr.rotation.z = -0.32;
        tGrp.add(fr);
      }
      const cocoGeo = trackGeo(new THREE.SphereGeometry(5.5, 8, 6));
      [
        [18, 134, -10],
        [26, 133, -15],
      ].forEach(([cx, cy, cz]) => {
        const coco = new THREE.Mesh(cocoGeo, mats.getSolid('#78350F'));
        coco.position.set(cx, cy, cz);
        tGrp.add(coco);
      });
    } else if (style === 'topiary') {
      const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(24, 18, 32, 12)), mats.getSolid('#475569'));
      pot.position.y = 16;
      tGrp.add(pot);
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.5, 5.5, 42, 8)), trunkMat);
      trunk.position.y = 46;
      tGrp.add(trunk);
      const ball1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(24, 12, 10)), mats.getSolid('#166534'));
      ball1.position.y = 74;
      tGrp.add(ball1);
      const ball2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(16, 10, 8)), mats.getSolid('#22C55E'));
      ball2.position.y = 104;
      tGrp.add(ball2);
    } else {
      // Orange tree or European boulevard tree
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8, 11, 66, 8)), trunkMat);
      trunk.position.y = 33;
      tGrp.add(trunk);
      const canopyGeo = trackGeo(new THREE.SphereGeometry(32, 12, 10));
      const c1 = new THREE.Mesh(canopyGeo, mats.getSolid('#15803D'));
      c1.position.set(0, 88, 0);
      tGrp.add(c1);
      const c2 = new THREE.Mesh(canopyGeo, mats.getSolid('#16A34A'));
      c2.scale.setScalar(0.84);
      c2.position.set(-22, 82, 10);
      tGrp.add(c2);
      const c3 = new THREE.Mesh(canopyGeo, mats.getSolid('#22C55E'));
      c3.scale.setScalar(0.8);
      c3.position.set(20, 84, -8);
      tGrp.add(c3);
      if (style === 'orange') {
        const orbGeo = trackGeo(new THREE.SphereGeometry(5, 8, 6));
        const orangeMat = mats.getSolid('#F97316');
        [
          [-16, 88, 28],
          [14, 96, 26],
          [4, 78, 30],
          [26, 86, 14],
          [-26, 78, 18],
        ].forEach(([ox, oy, oz]) => {
          const orb = new THREE.Mesh(orbGeo, orangeMat);
          orb.position.set(ox, oy, oz);
          tGrp.add(orb);
        });
      }
    }
    group.add(tGrp);
  };

  const addStreetLamp = (lx: number, lz: number, height = 148, lampHex = '#1E293B') => {
    const lGrp = new THREE.Group();
    lGrp.position.set(lx, extY, lz);
    const ironMat = mats.getSolid(lampHex);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(11, 14, 16, 10)), ironMat);
    base.position.y = 8;
    lGrp.add(base);
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 5.5, height, 8)), ironMat);
    pole.position.y = height * 0.5 + 8;
    lGrp.add(pole);
    const head = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(13, 9, 18, 8)), mats.getSolid('#FEF08A'));
    head.position.y = height + 14;
    lGrp.add(head);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(16, 10, 8)), ironMat);
    cap.position.y = height + 26;
    lGrp.add(cap);
    const haloMat = mats.getAdditive('#FEF08A', 0.45, mats.warmGlowTex);
    exteriorGlowMats.push(haloMat);
    const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(86, 86)), haloMat);
    halo.position.set(0, height + 14, 6);
    lGrp.add(halo);
    group.add(lGrp);
  };

  const addBench = (bx: number, bz: number, rotY = 0, woodHex = '#9A4424') => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, extY, bz);
    bGrp.rotation.y = rotY;
    const ironMat = mats.getSolid('#1E293B');
    const woodMat = mats.getSolid(woodHex);
    ([-28, 28] as const).forEach((px) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6, 22, 24)), ironMat);
      leg.position.set(px, 11, 0);
      bGrp.add(leg);
    });
    const seat = new THREE.Mesh(trackGeo(createRoundedBlockGeo(74, 6, 24, 3)), woodMat);
    seat.position.set(0, 22, 2);
    bGrp.add(seat);
    const back = new THREE.Mesh(trackGeo(createRoundedBlockGeo(74, 20, 6, 3)), woodMat);
    back.position.set(0, 36, -9);
    bGrp.add(back);
    group.add(bGrp);
  };

  const addSailboat = (
    bx: number,
    bz: number,
    scale = 1,
    sailAccentHex = '#E11D48',
    hullHex = '#FFFDF7',
    rotY = 0.25
  ) => {
    const boat = new THREE.Group();
    boat.position.set(bx, extY + 4, bz);
    boat.rotation.y = rotY;
    boat.scale.setScalar(scale);

    const hull = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(92, 18, 34, 14)),
      mats.getSolid(hullHex)
    );
    hull.position.y = 0;
    boat.add(hull);
    const stripe = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(88, 5, 35, 13)),
      mats.getSolid(sailAccentHex)
    );
    stripe.position.y = 14;
    boat.add(stripe);
    const deck = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(72, 4, 24, 10)),
      mats.getSolid('#B45309')
    );
    deck.position.y = 18;
    boat.add(deck);
    const mast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.4, 3.2, 92, 8)),
      mats.getSolid('#E2E8F0')
    );
    mast.position.set(0, 64, 0);
    boat.add(mast);

    const mainSailShape = new THREE.Shape();
    mainSailShape.moveTo(0, 0);
    mainSailShape.lineTo(44, 0);
    mainSailShape.lineTo(0, 76);
    mainSailShape.closePath();
    const mainSail = new THREE.Mesh(
      trackGeo(new THREE.ExtrudeGeometry(mainSailShape, { depth: 2.5, bevelEnabled: false })),
      mats.getSolid('#FFFDF7')
    );
    mainSail.position.set(3, 28, -1.2);
    boat.add(mainSail);

    const jibShape = new THREE.Shape();
    jibShape.moveTo(0, 0);
    jibShape.lineTo(-32, 0);
    jibShape.lineTo(0, 62);
    jibShape.closePath();
    const jib = new THREE.Mesh(
      trackGeo(new THREE.ExtrudeGeometry(jibShape, { depth: 2.5, bevelEnabled: false })),
      mats.getSolid(sailAccentHex)
    );
    jib.position.set(-3, 28, -1.2);
    boat.add(jib);

    group.add(boat);
    bobbingNodes.push({
      obj: boat,
      baseY: extY + 4,
      amp: 4.5,
      speed: 1.5,
      phase: bx * 0.01 + bz * 0.01,
    });
  };

  return { addTree, addStreetLamp, addBench, addSailboat };
}
