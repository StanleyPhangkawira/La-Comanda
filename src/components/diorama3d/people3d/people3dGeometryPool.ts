import * as THREE from 'three';
import { ServerDirection } from '../../../types/game';
import { EYE_INK } from '../../characters/characterPalettes';
import { World1UnlitMaterialPool } from '../world1LightingAndMats';
import { mergeStaticMeshesByMaterial } from '../geometryBatchHelper';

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

export interface ChibiFaceHandles {
  neutralGrp: THREE.Group;
  happyGrp: THREE.Group;
  angryGrp: THREE.Group;
}

export interface People3DGeometryPool {
  shadowGeo: THREE.PlaneGeometry;
  headGeo: THREE.SphereGeometry;
  earGeo: THREE.SphereGeometry;
  noseGeo: THREE.SphereGeometry;
  eyeGeo: THREE.SphereGeometry;
  eyeSpecGeo: THREE.SphereGeometry;
  cheekGeo: THREE.SphereGeometry;
  smileGeo: THREE.TorusGeometry;
  browGeo: THREE.CapsuleGeometry;
  torsoGeo: THREE.LatheGeometry;
  skirtTorsoGeo: THREE.LatheGeometry;
  collarRingGeo: THREE.TorusGeometry;
  neckGeo: THREE.CylinderGeometry;
  armSleeveGeo: THREE.CapsuleGeometry;
  forearmGeo: THREE.CapsuleGeometry;
  handGeo: THREE.SphereGeometry;
  legGeo: THREE.CapsuleGeometry;
  shoeGeo: THREE.CapsuleGeometry;
  shoeSoleGeo: THREE.CylinderGeometry;

  hairDomeGeo: THREE.SphereGeometry;
  hairBackDropGeo: THREE.SphereGeometry;
  hairSideLockGeo: THREE.CapsuleGeometry;
  hairTuftGeo: THREE.ConeGeometry;
  bunGeo: THREE.SphereGeometry;
  capBrimGeo: THREE.CylinderGeometry;
  beretGeo: THREE.SphereGeometry;
  beanieGeo: THREE.SphereGeometry;
  beanieCuffGeo: THREE.TorusGeometry;
  strawBrimGeo: THREE.CylinderGeometry;
  strawCrownGeo: THREE.CylinderGeometry;
  headbandGeo: THREE.TorusGeometry;
  toqueBandGeo: THREE.CylinderGeometry;

  glassesRingGeo: THREE.TorusGeometry;
  glassesBridgeGeo: THREE.CylinderGeometry;
  tieGeo: THREE.ConeGeometry;
  bowWingGeo: THREE.ConeGeometry;
  scarfRingGeo: THREE.TorusGeometry;
  pocketGeo: THREE.BoxGeometry;
  penGeo: THREE.CylinderGeometry;
  cameraBodyGeo: THREE.BoxGeometry;
  cameraLensGeo: THREE.CylinderGeometry;
  buttonGeo: THREE.SphereGeometry;
  starPinGeo: THREE.OctahedronGeometry;
  mustacheWingGeo: THREE.CapsuleGeometry;
  apronFrontGeo: THREE.CylinderGeometry;
  trayGeo: THREE.CylinderGeometry;
  plateGeo: THREE.CylinderGeometry;
  clocheGeo: THREE.SphereGeometry;
  foodMoundGeo: THREE.SphereGeometry;
  cupGeo: THREE.CylinderGeometry;
  strawGeo: THREE.CylinderGeometry;
  candleGeo: THREE.CylinderGeometry;
  flameGeo: THREE.ConeGeometry;
  bookHalfGeo: THREE.BoxGeometry;
  spongeGeo: THREE.BoxGeometry;

  getClay: (hex: string, roughness?: number) => THREE.Material;
  getGloss: (hex: string) => THREE.Material;
  getMetal: (hex: string, roughness?: number) => THREE.Material;
  eyeMat: THREE.Material;
  whiteMat: THREE.Material;
  creamMat: THREE.Material;
  darkShoeMat: THREE.Material;
  silverMat: THREE.Material;
  goldMat: THREE.Material;
  shadowMat: THREE.MeshBasicMaterial;
  isStylizedPbr: boolean;

  addSculptedFace: (
    headGrp: THREE.Group,
    cheekHex: string,
    skinHex: string,
    browHex: string,
    trackLocal?: (g: THREE.BufferGeometry) => void
  ) => ChibiFaceHandles;
}

function createChibiTorsoLathe(flaredSkirt: boolean): THREE.LatheGeometry {
  const pts = flaredSkirt
    ? [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(11.8, 0.5),
        new THREE.Vector2(11.5, 5.5),
        new THREE.Vector2(9.4, 12.5),
        new THREE.Vector2(9.6, 17.5),
        new THREE.Vector2(7.6, 20.8),
        new THREE.Vector2(4.2, 21.8),
        new THREE.Vector2(0, 22),
      ]
    : [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(9.4, 0.8),
        new THREE.Vector2(10.8, 5.5),
        new THREE.Vector2(10.5, 13.5),
        new THREE.Vector2(9.2, 18.8),
        new THREE.Vector2(6.8, 21.2),
        new THREE.Vector2(4.2, 21.8),
        new THREE.Vector2(0, 22),
      ];
  const geo = new THREE.LatheGeometry(pts, 11);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared low-poly, high-charm Pixar/toy-clay chibi geometry & material pool.
 * Segment counts are carefully tuned for smooth toy-vinyl shading at ~65% fewer triangles,
 * with larger camera-readable eyes/blushes/smiles and per-face draw-call batching.
 */
export function createPeople3DGeometryPool(
  mats: World1UnlitMaterialPool,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): People3DGeometryPool {
  const isStylizedPbr = Boolean(mats.stylizedPbr);
  const matCache = new Map<string, THREE.Material>();

  const getClay = (hex: string, roughness = 0.56): THREE.Material => {
    const key = `clay|${hex}|${roughness.toFixed(2)}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = isStylizedPbr
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness,
            metalness: 0.02,
            envMapIntensity: 0.38,
          })
        )
      : mats.getSolid(hex);
    matCache.set(key, mat);
    return mat;
  };

  const getGloss = (hex: string): THREE.Material => {
    const key = `gloss|${hex}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = isStylizedPbr
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness: 0.12,
            metalness: 0.06,
            envMapIntensity: 0.95,
          })
        )
      : mats.getSolid(hex);
    matCache.set(key, mat);
    return mat;
  };

  const getMetal = (hex: string, roughness = 0.24): THREE.Material => {
    const key = `metal|${hex}|${roughness.toFixed(2)}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = isStylizedPbr
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness,
            metalness: 0.68,
            envMapIntensity: 1.05,
          })
        )
      : mats.getSolid(hex);
    matCache.set(key, mat);
    return mat;
  };

  // Sculpted low-poly core anatomy (smooth silhouettes, ~65% lighter vertex budgets!)
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(46, 36));
  const headGeo = trackGeo(new THREE.SphereGeometry(14.8, 13, 10));
  const earGeo = trackGeo(new THREE.SphereGeometry(3.4, 6, 5));
  const noseGeo = trackGeo(new THREE.SphereGeometry(2.0, 6, 5));
  const eyeGeo = trackGeo(new THREE.SphereGeometry(2.85, 8, 6));
  const eyeSpecGeo = trackGeo(new THREE.SphereGeometry(1.1, 6, 5));
  const cheekGeo = trackGeo(new THREE.SphereGeometry(3.0, 6, 5));
  const smileGeo = trackGeo(new THREE.TorusGeometry(3.2, 0.72, 5, 8, Math.PI));
  const browGeo = trackGeo(new THREE.CapsuleGeometry(0.85, 4.0, 2, 5));
  const torsoGeo = trackGeo(createChibiTorsoLathe(false));
  const skirtTorsoGeo = trackGeo(createChibiTorsoLathe(true));
  const collarRingGeo = trackGeo(new THREE.TorusGeometry(6.3, 1.75, 5, 10));
  const neckGeo = trackGeo(new THREE.CylinderGeometry(4.4, 5.2, 5, 8));
  const armSleeveGeo = trackGeo(new THREE.CapsuleGeometry(3.4, 5.4, 2, 6));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(2.8, 5.0, 2, 6));
  const handGeo = trackGeo(new THREE.SphereGeometry(3.3, 6, 5));
  const legGeo = trackGeo(new THREE.CapsuleGeometry(3.5, 5.8, 2, 6));
  const shoeGeo = trackGeo(new THREE.CapsuleGeometry(3.5, 4.4, 2, 6));
  const shoeSoleGeo = trackGeo(new THREE.CylinderGeometry(4.1, 4.3, 1.8, 8));

  // Hair & headwear
  const hairDomeGeo = trackGeo(new THREE.SphereGeometry(15.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const hairBackDropGeo = trackGeo(new THREE.SphereGeometry(14.8, 10, 8));
  const hairSideLockGeo = trackGeo(new THREE.CapsuleGeometry(3.6, 8.5, 2, 6));
  const hairTuftGeo = trackGeo(new THREE.ConeGeometry(4.4, 9.5, 6));
  const bunGeo = trackGeo(new THREE.SphereGeometry(6.2, 8, 6));
  const capBrimGeo = trackGeo(new THREE.CylinderGeometry(13.8, 14.8, 2.4, 10, 1, false, -Math.PI * 0.42, Math.PI * 0.84));
  const beretGeo = trackGeo(new THREE.SphereGeometry(14.8, 11, 8));
  const beanieGeo = trackGeo(new THREE.SphereGeometry(15.5, 11, 8, 0, Math.PI * 2, 0, Math.PI * 0.54));
  const beanieCuffGeo = trackGeo(new THREE.TorusGeometry(14.2, 2.8, 5, 12));
  const strawBrimGeo = trackGeo(new THREE.CylinderGeometry(21.5, 22.5, 2.2, 14));
  const strawCrownGeo = trackGeo(new THREE.CylinderGeometry(12.6, 13.8, 10.5, 12));
  const headbandGeo = trackGeo(new THREE.TorusGeometry(14.8, 1.85, 5, 12));
  const toqueBandGeo = trackGeo(new THREE.CylinderGeometry(12.2, 13.4, 10.5, 12));

  // Accessories & props
  const glassesRingGeo = trackGeo(new THREE.TorusGeometry(4.5, 0.82, 5, 10));
  const glassesBridgeGeo = trackGeo(new THREE.CylinderGeometry(0.7, 0.7, 3.2, 5));
  const tieGeo = trackGeo(new THREE.ConeGeometry(2.7, 11.5, 5));
  const bowWingGeo = trackGeo(new THREE.ConeGeometry(2.8, 4.8, 4));
  const scarfRingGeo = trackGeo(new THREE.TorusGeometry(7.6, 2.3, 5, 10));
  const pocketGeo = trackGeo(new THREE.BoxGeometry(5.2, 5.4, 1.4));
  const penGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 5.2, 5));
  const cameraBodyGeo = trackGeo(new THREE.BoxGeometry(9.4, 6.4, 4.6));
  const cameraLensGeo = trackGeo(new THREE.CylinderGeometry(2.4, 2.6, 3.4, 8));
  const buttonGeo = trackGeo(new THREE.SphereGeometry(1.15, 5, 4));
  const starPinGeo = trackGeo(new THREE.OctahedronGeometry(2.2, 0));
  const mustacheWingGeo = trackGeo(new THREE.CapsuleGeometry(1.75, 4.4, 2, 5));
  const apronFrontGeo = trackGeo(new THREE.CylinderGeometry(10.9, 12.0, 14, 10, 1, true, -Math.PI * 0.36, Math.PI * 0.72));
  const trayGeo = trackGeo(new THREE.CylinderGeometry(14.5, 13.2, 2.2, 12));
  const plateGeo = trackGeo(new THREE.CylinderGeometry(10.2, 8.6, 1.8, 10));
  const clocheGeo = trackGeo(new THREE.SphereGeometry(9.5, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const foodMoundGeo = trackGeo(new THREE.SphereGeometry(5.6, 8, 6));
  const cupGeo = trackGeo(new THREE.CylinderGeometry(4.2, 3.2, 8.8, 8));
  const strawGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 7.5, 5));
  const candleGeo = trackGeo(new THREE.CylinderGeometry(1.8, 2.0, 9.5, 7));
  const flameGeo = trackGeo(new THREE.ConeGeometry(2.0, 4.8, 6));
  const bookHalfGeo = trackGeo(new THREE.BoxGeometry(8.6, 11.5, 1.3));
  const spongeGeo = trackGeo(new THREE.BoxGeometry(7.2, 4.0, 5.2));

  const eyeMat = getGloss(EYE_INK);
  const whiteMat = getClay('#FFFDF7', 0.5);
  const creamMat = getClay('#FAF0DD', 0.6);
  const darkShoeMat = getClay('#3B2328', 0.44);
  const silverMat = getMetal('#DCE4EE', 0.2);
  const goldMat = getMetal('#F5BE4F', 0.24);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  const addSculptedFace = (
    headGrp: THREE.Group,
    cheekHex: string,
    skinHex: string,
    browHex: string,
    trackLocal?: (g: THREE.BufferGeometry) => void
  ): ChibiFaceHandles => {
    const skinMat = getClay(skinHex, 0.54);
    const cheekMat = getClay(cheekHex, 0.66);
    const browMat = getClay(browHex, 0.6);
    const specMat = getGloss('#FFFFFF');

    // Rounded ears + cute nose bump (positioned slightly higher for crisp 45° diorama readability)
    ([-14.3, 14.3] as const).forEach((ex) => {
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.scale.set(0.68, 1.0, 0.78);
      ear.position.set(ex, 0.6, 0.5);
      ear.userData.skipPbrShadowCast = true;
      headGrp.add(ear);
    });
    const nose = new THREE.Mesh(noseGeo, skinMat);
    nose.scale.set(1.0, 0.85, 0.9);
    nose.position.set(0, -0.2, 14.5);
    nose.userData.skipPbrShadowCast = true;
    headGrp.add(nose);

    ([-8.5, 8.5] as const).forEach((cx) => {
      const cheek = new THREE.Mesh(cheekGeo, cheekMat);
      cheek.scale.set(1.25, 0.68, 0.34);
      cheek.position.set(cx, -1.8, 12.8);
      cheek.userData.skipPbrShadowCast = true;
      headGrp.add(cheek);
    });

    // 1. Neutral / Friendly Expression
    const neutralGrp = new THREE.Group();
    neutralGrp.name = 'face_neutral';
    ([-5.5, 5.5] as const).forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.scale.set(0.96, 1.2, 0.72);
      eye.position.set(ex, 2.0, 13.4);
      eye.userData.skipPbrShadowCast = true;
      neutralGrp.add(eye);

      const spec = new THREE.Mesh(eyeSpecGeo, specMat);
      spec.position.set(ex + 1.0, 3.1, 15.2);
      spec.userData.skipPbrShadowCast = true;
      neutralGrp.add(spec);

      const brow = new THREE.Mesh(browGeo, browMat);
      brow.rotation.z = Math.PI / 2 + (ex < 0 ? 0.1 : -0.1);
      brow.position.set(ex, 6.2, 13.4);
      brow.userData.skipPbrShadowCast = true;
      neutralGrp.add(brow);
    });
    const smile = new THREE.Mesh(smileGeo, eyeMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, -2.0, 13.6);
    smile.userData.skipPbrShadowCast = true;
    neutralGrp.add(smile);
    mergeStaticMeshesByMaterial(neutralGrp, trackLocal);
    headGrp.add(neutralGrp);

    // 2. Happy / Celebrating Expression
    const happyGrp = new THREE.Group();
    happyGrp.name = 'face_happy';
    ([-5.5, 5.5] as const).forEach((ex) => {
      const arc = new THREE.Mesh(smileGeo, eyeMat);
      arc.scale.set(0.88, 0.86, 0.9);
      arc.position.set(ex, 2.0, 13.8);
      arc.userData.skipPbrShadowCast = true;
      happyGrp.add(arc);
    });
    const bigSmile = new THREE.Mesh(smileGeo, eyeMat);
    bigSmile.rotation.z = Math.PI;
    bigSmile.scale.set(1.24, 1.26, 1.0);
    bigSmile.position.set(0, -1.8, 13.7);
    bigSmile.userData.skipPbrShadowCast = true;
    happyGrp.add(bigSmile);
    mergeStaticMeshesByMaterial(happyGrp, trackLocal);
    happyGrp.visible = false;
    headGrp.add(happyGrp);

    // 3. Angry / Impatient Expression
    const angryGrp = new THREE.Group();
    angryGrp.name = 'face_angry';
    ([-5.5, 5.5] as const).forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.scale.set(0.95, 1.02, 0.72);
      eye.position.set(ex, 1.6, 13.4);
      eye.userData.skipPbrShadowCast = true;
      angryGrp.add(eye);

      const brow = new THREE.Mesh(browGeo, eyeMat);
      brow.rotation.z = Math.PI / 2 + (ex < 0 ? -0.44 : 0.44);
      brow.position.set(ex, 5.6, 14.0);
      brow.userData.skipPbrShadowCast = true;
      angryGrp.add(brow);
    });
    const frown = new THREE.Mesh(smileGeo, eyeMat);
    frown.scale.set(0.95, 0.85, 0.9);
    frown.position.set(0, -4.4, 13.6);
    frown.userData.skipPbrShadowCast = true;
    angryGrp.add(frown);
    mergeStaticMeshesByMaterial(angryGrp, trackLocal);
    angryGrp.visible = false;
    headGrp.add(angryGrp);

    return { neutralGrp, happyGrp, angryGrp };
  };

  return {
    shadowGeo,
    headGeo,
    earGeo,
    noseGeo,
    eyeGeo,
    eyeSpecGeo,
    cheekGeo,
    smileGeo,
    browGeo,
    torsoGeo,
    skirtTorsoGeo,
    collarRingGeo,
    neckGeo,
    armSleeveGeo,
    forearmGeo,
    handGeo,
    legGeo,
    shoeGeo,
    shoeSoleGeo,
    hairDomeGeo,
    hairBackDropGeo,
    hairSideLockGeo,
    hairTuftGeo,
    bunGeo,
    capBrimGeo,
    beretGeo,
    beanieGeo,
    beanieCuffGeo,
    strawBrimGeo,
    strawCrownGeo,
    headbandGeo,
    toqueBandGeo,
    glassesRingGeo,
    glassesBridgeGeo,
    tieGeo,
    bowWingGeo,
    scarfRingGeo,
    pocketGeo,
    penGeo,
    cameraBodyGeo,
    cameraLensGeo,
    buttonGeo,
    starPinGeo,
    mustacheWingGeo,
    apronFrontGeo,
    trayGeo,
    plateGeo,
    clocheGeo,
    foodMoundGeo,
    cupGeo,
    strawGeo,
    candleGeo,
    flameGeo,
    bookHalfGeo,
    spongeGeo,
    getClay,
    getGloss,
    getMetal,
    eyeMat,
    whiteMat,
    creamMat,
    darkShoeMat,
    silverMat,
    goldMat,
    shadowMat,
    addSculptedFace,
    isStylizedPbr,
  };
}
