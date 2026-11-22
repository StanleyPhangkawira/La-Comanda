import * as THREE from 'three';
import { BistroColor, ServerDirection } from '../../types/game';
import { CHARACTER_STYLES, EYE_INK } from '../characters/characterPalettes';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';

export interface PersonRig {
  key: string;
  root: THREE.Group;
  bodyGrp: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  angryBrows: THREE.Group;
  disposables: THREE.BufferGeometry[];
}

export function directionToYaw(dir: ServerDirection | 'left' | 'right' | 'up' | 'down'): number {
  switch (dir) {
    case 'up':
      return Math.PI;
    case 'left':
      return -Math.PI / 2;
    case 'right':
      return Math.PI / 2;
    default:
      return 0;
  }
}

export interface People3DSharedAssets {
  shadowGeo: THREE.PlaneGeometry;
  legGeo: THREE.BufferGeometry;
  torsoGeo: THREE.BufferGeometry;
  collarGeo: THREE.BufferGeometry;
  armGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
  hairCapGeo: THREE.BufferGeometry;
  hairBackGeo: THREE.BufferGeometry;
  bunGeo: THREE.SphereGeometry;
  spikeGeo: THREE.ConeGeometry;
  brimGeo: THREE.BufferGeometry;
  glassesGeo: THREE.TorusGeometry;
  trayGeo: THREE.CylinderGeometry;
  clocheGeo: THREE.SphereGeometry;
  eyeMat: THREE.MeshBasicMaterial;
  whiteMat: THREE.MeshBasicMaterial;
  shoeMat: THREE.MeshBasicMaterial;
  silverMat: THREE.MeshBasicMaterial;
  goldMat: THREE.MeshBasicMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  addFaceFeatures: (headGrp: THREE.Group, cheekHex: string) => THREE.Group;
  buildCustomerRig: (
    key: string,
    variant: number,
    colorId: BistroColor | null,
    seated: boolean
  ) => PersonRig;
}

/**
 * Creates shared chibi voxel-rounded geometries/materials and the customer rig factory.
 */
export function createPeople3DSharedAssets(
  mats: World1UnlitMaterialPool,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): People3DSharedAssets {
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(46, 36));
  const legGeo = trackGeo(createRoundedBlockGeo(8.5, 11, 8.5, 3));
  const torsoGeo = trackGeo(createRoundedBlockGeo(24, 19, 17, 7));
  const collarGeo = trackGeo(createRoundedBlockGeo(10, 4, 3, 1.5));
  const armGeo = trackGeo(createRoundedBlockGeo(7.5, 14, 7.5, 3));
  const headGeo = trackGeo(createRoundedBlockGeo(29, 26, 25, 10));
  const eyeGeo = trackGeo(new THREE.SphereGeometry(2.3, 8, 6));
  const cheekGeo = trackGeo(new THREE.SphereGeometry(2.6, 8, 6));
  const mouthGeo = trackGeo(new THREE.BoxGeometry(6.5, 1.8, 1.5));
  const browGeo = trackGeo(new THREE.BoxGeometry(6.5, 2.0, 2.0));
  const hairCapGeo = trackGeo(createRoundedBlockGeo(31, 9, 27, 9));
  const hairBackGeo = trackGeo(createRoundedBlockGeo(30, 18, 9, 5));
  const bunGeo = trackGeo(new THREE.SphereGeometry(6.5, 10, 8));
  const spikeGeo = trackGeo(new THREE.ConeGeometry(4.5, 10, 6));
  const brimGeo = trackGeo(createRoundedBlockGeo(28, 3.5, 14, 3));
  const glassesGeo = trackGeo(new THREE.TorusGeometry(4.2, 0.9, 6, 12));
  const trayGeo = trackGeo(new THREE.CylinderGeometry(14, 13, 2.6, 14));
  const clocheGeo = trackGeo(
    new THREE.SphereGeometry(10.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)
  );

  const eyeMat = mats.getSolid(EYE_INK);
  const whiteMat = mats.getSolid('#FFFDF7');
  const shoeMat = mats.getSolid('#3B2330');
  const silverMat = mats.getSolid('#CBD5E1');
  const goldMat = mats.getSolid('#F7BA55');
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  const addFaceFeatures = (headGrp: THREE.Group, cheekHex: string): THREE.Group => {
    const cheekMat = mats.getSolid(cheekHex);
    ([-6.2, 6.2] as const).forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(ex, 13, 12.6);
      headGrp.add(eye);
      const cheek = new THREE.Mesh(cheekGeo, cheekMat);
      cheek.scale.set(1.2, 0.72, 0.5);
      cheek.position.set(ex * 1.48, 8.8, 12.2);
      headGrp.add(cheek);
    });
    const mouth = new THREE.Mesh(mouthGeo, eyeMat);
    mouth.position.set(0, 7.2, 12.6);
    headGrp.add(mouth);

    const angryBrows = new THREE.Group();
    const bL = new THREE.Mesh(browGeo, eyeMat);
    bL.position.set(-6.2, 16.8, 13.2);
    bL.rotation.z = -0.32;
    angryBrows.add(bL);
    const bR = new THREE.Mesh(browGeo, eyeMat);
    bR.position.set(6.2, 16.8, 13.2);
    bR.rotation.z = 0.32;
    angryBrows.add(bR);
    angryBrows.visible = false;
    headGrp.add(angryBrows);
    return angryBrows;
  };

  const buildCustomerRig = (
    key: string,
    variant: number,
    colorId: BistroColor | null,
    seated: boolean
  ): PersonRig => {
    const style = CHARACTER_STYLES[Math.abs(variant) % CHARACTER_STYLES.length];
    const theme = colorId ? BISTRO_COLOR_THEMES[colorId] : null;
    const shirtHex = theme ? theme.clothHex : style.shirtTop;
    const trimHex = theme ? theme.trimHex : style.shirtShadow;

    const root = new THREE.Group();
    const bodyGrp = new THREE.Group();
    root.add(bodyGrp);

    if (!seated) {
      const sh = new THREE.Mesh(shadowGeo, shadowMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.8;
      root.add(sh);
    }

    const skinMat = mats.getSolid(style.skinTop);
    const shirtMat = mats.getSolid(shirtHex);
    const trimMat = mats.getSolid(trimHex);
    const hairMat = mats.getSolid(style.hairTop);
    const hairDarkMat = mats.getSolid(style.hairFront);

    const leftLeg = new THREE.Mesh(legGeo, shoeMat);
    leftLeg.position.set(-5.8, seated ? 1 : 0, seated ? 7 : 0);
    bodyGrp.add(leftLeg);
    const rightLeg = new THREE.Mesh(legGeo, shoeMat);
    rightLeg.position.set(5.8, seated ? 1 : 0, seated ? 7 : 0);
    bodyGrp.add(rightLeg);

    const torsoY = seated ? 4 : 9;
    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.y = torsoY;
    bodyGrp.add(torso);
    const collar = new THREE.Mesh(collarGeo, whiteMat);
    collar.position.set(0, torsoY + 15.5, 9.2);
    bodyGrp.add(collar);
    const belt = new THREE.Mesh(collarGeo, trimMat);
    belt.scale.set(2.5, 0.7, 6.4);
    belt.position.set(0, torsoY + 2.5, 0);
    bodyGrp.add(belt);

    const leftArm = new THREE.Mesh(armGeo, shirtMat);
    leftArm.position.set(-15, torsoY + 4, 1);
    bodyGrp.add(leftArm);
    const rightArm = new THREE.Mesh(armGeo, shirtMat);
    rightArm.position.set(15, torsoY + 4, 1);
    bodyGrp.add(rightArm);

    const headGrp = new THREE.Group();
    headGrp.position.y = torsoY + 18.5;
    headGrp.add(new THREE.Mesh(headGeo, skinMat));
    const angryBrows = addFaceFeatures(headGrp, style.cheek);

    const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
    hairCap.position.set(0, 19, -0.5);
    headGrp.add(hairCap);
    const hairBack = new THREE.Mesh(hairBackGeo, hairDarkMat);
    hairBack.position.set(0, 6, -10.5);
    headGrp.add(hairBack);

    if (style.hairStyle === 'buns') {
      ([-13.5, 13.5] as const).forEach((bx) => {
        const bun = new THREE.Mesh(bunGeo, hairMat);
        bun.position.set(bx, 27, -1);
        headGrp.add(bun);
      });
    } else if (style.hairStyle === 'spiky') {
      [-9, 0, 9].forEach((sx, si) => {
        const sp = new THREE.Mesh(spikeGeo, hairMat);
        sp.position.set(sx, 31 + (si === 1 ? 2 : 0), 0);
        headGrp.add(sp);
      });
    } else if (style.hairStyle === 'afro') {
      const puff = new THREE.Mesh(bunGeo, hairMat);
      puff.scale.set(2.9, 1.85, 2.3);
      puff.position.set(0, 26, -2);
      headGrp.add(puff);
    } else if (style.hairStyle === 'cap') {
      const brim = new THREE.Mesh(brimGeo, trimMat);
      brim.position.set(0, 21.5, 12);
      headGrp.add(brim);
    } else if (style.hairStyle === 'beret' || style.hairStyle === 'beanie') {
      const hat = new THREE.Mesh(bunGeo, trimMat);
      hat.scale.set(2.5, 1.0, 2.2);
      hat.position.set(0, 28, -1);
      headGrp.add(hat);
    } else if (style.hairStyle === 'glasses') {
      ([-6.2, 6.2] as const).forEach((gx) => {
        const g = new THREE.Mesh(glassesGeo, eyeMat);
        g.position.set(gx, 13, 13.8);
        headGrp.add(g);
      });
    }

    bodyGrp.add(headGrp);
    return { key, root, bodyGrp, leftLeg, rightLeg, leftArm, rightArm, angryBrows, disposables: [] };
  };

  return {
    shadowGeo,
    legGeo,
    torsoGeo,
    collarGeo,
    armGeo,
    headGeo,
    hairCapGeo,
    hairBackGeo,
    bunGeo,
    spikeGeo,
    brimGeo,
    glassesGeo,
    trayGeo,
    clocheGeo,
    eyeMat,
    whiteMat,
    shoeMat,
    silverMat,
    goldMat,
    shadowMat,
    addFaceFeatures,
    buildCustomerRig,
  };
}
