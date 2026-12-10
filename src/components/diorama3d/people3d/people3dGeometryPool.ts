import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ServerDirection } from '../../../types/game';
import { World1UnlitMaterialPool } from '../world1LightingAndMats';
import {
  buildSculptedCharacterFace,
  CharacterFaceHandles,
} from './people3dFaceBuilder';
import {
  createPeople3DMaterialFactory,
  People3DMaterialFactory,
} from './people3dMaterialFactory';

export type { CharacterFaceHandles as ChibiFaceHandles };

/**
 * Upright natural stance (zero backward body lean) paired with a gentle chin-up head
 * tilt toward the elevated camera so character faces stay easy to read.
 */
export const PEOPLE3D_STAND_TILT_X = 0;
export const PEOPLE3D_SEATED_TILT_X = 0;
export const PEOPLE3D_HEAD_TILT_X = -0.35; // ~20° camera-friendly chin-up tilt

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

export interface People3DGeometryPool extends People3DMaterialFactory {
  shadowGeo: THREE.PlaneGeometry;
  headGeo: THREE.BufferGeometry;
  facePatchGeo: THREE.PlaneGeometry;
  earGeo: THREE.BufferGeometry;

  torsoGeo: THREE.BufferGeometry;
  skirtLowerGeo: THREE.BufferGeometry;
  seatedSkirtLowerGeo: THREE.BufferGeometry;
  collarGeo: THREE.BufferGeometry;
  neckGeo: THREE.BufferGeometry;
  armSleeveGeo: THREE.BufferGeometry;
  forearmGeo: THREE.BufferGeometry;
  handGeo: THREE.BufferGeometry;
  legGeo: THREE.BufferGeometry;
  seatedThighGeo: THREE.BufferGeometry;
  seatedCalfGeo: THREE.BufferGeometry;
  shoeGeo: THREE.BufferGeometry;
  shoeSoleGeo: THREE.BufferGeometry;

  hairTopGeo: THREE.BufferGeometry;
  hairBackGeo: THREE.BufferGeometry;
  hairSideGeo: THREE.BufferGeometry;
  hairBangGeo: THREE.BufferGeometry;
  hairSideLockGeo: THREE.BufferGeometry;
  hairTuftGeo: THREE.BufferGeometry;
  bunGeo: THREE.BufferGeometry;
  capBrimGeo: THREE.BufferGeometry;
  beretGeo: THREE.BufferGeometry;
  beanieGeo: THREE.BufferGeometry;
  beanieCuffGeo: THREE.BufferGeometry;
  strawBrimGeo: THREE.BufferGeometry;
  strawCrownGeo: THREE.BufferGeometry;
  strawBandGeo: THREE.BufferGeometry;
  headbandGeo: THREE.BufferGeometry;
  toqueBandGeo: THREE.BufferGeometry;

  glassesFrameGeo: THREE.BufferGeometry;
  glassesLensGeo: THREE.BufferGeometry;
  glassesBridgeGeo: THREE.BufferGeometry;
  tieGeo: THREE.BufferGeometry;
  bowWingGeo: THREE.BufferGeometry;
  beltGeo: THREE.BufferGeometry;
  pocketGeo: THREE.BufferGeometry;
  penGeo: THREE.BufferGeometry;
  cameraBodyGeo: THREE.BufferGeometry;
  cameraLensGeo: THREE.BufferGeometry;
  buttonGeo: THREE.BufferGeometry;
  starPinGeo: THREE.BufferGeometry;
  mustacheWingGeo: THREE.BufferGeometry;
  apronFrontGeo: THREE.BufferGeometry;
  paletteGeo: THREE.BufferGeometry;
  trayGeo: THREE.BufferGeometry;
  plateGeo: THREE.BufferGeometry;
  clocheGeo: THREE.BufferGeometry;
  foodMoundGeo: THREE.BufferGeometry;
  cupGeo: THREE.BufferGeometry;
  strawGeo: THREE.BufferGeometry;
  candleGeo: THREE.BufferGeometry;
  flameGeo: THREE.BufferGeometry;
  bookHalfGeo: THREE.BufferGeometry;
  spongeGeo: THREE.BufferGeometry;
  forkHandleGeo: THREE.BufferGeometry;
  forkHeadGeo: THREE.BufferGeometry;

  addSculptedFace: (
    headGrp: THREE.Group,
    cheekHex: string,
    skinHex: string,
    browHex: string,
    trackLocal?: (g: THREE.BufferGeometry) => void,
    hasFreckles?: boolean,
    isFeminine?: boolean
  ) => CharacterFaceHandles;
}

/**
 * Shared 100% blocky voxel 3D character geometry & bright material pool matching the
 * crisp, charming voxel diner aesthetic (standing ~100 world units, head width ~30).
 */
export function createPeople3DGeometryPool(
  mats: World1UnlitMaterialPool,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): People3DGeometryPool {
  const matFactory = createPeople3DMaterialFactory(mats, trackMat);

  const rbox = (w: number, h: number, d: number, r: number, segs = 1) =>
    trackGeo(
      new RoundedBoxGeometry(
        w,
        h,
        d,
        segs,
        Math.min(r, w * 0.44, h * 0.44, d * 0.44)
      )
    );

  // Crisp marshmallow-chamfered voxel anatomy (segs=1 gives 3.6x fewer tris with identical chamfer)
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(42, 32));
  const headGeo = rbox(25, 24, 18, 2.4, 1);
  const facePatchGeo = trackGeo(new THREE.PlaneGeometry(22.6, 21.2));
  const earGeo = rbox(3.0, 5.4, 4.4, 1.0);

  const torsoGeo = rbox(23.6, 29.0, 15.6, 2.4);
  const skirtLowerGeo = rbox(26.8, 15.0, 17.6, 2.4);
  const seatedSkirtLowerGeo = rbox(25.8, 9.6, 16.8, 2.2);
  const collarGeo = rbox(13.4, 3.6, 15.8, 1.0);
  const neckGeo = rbox(9.6, 4.8, 8.4, 1.4);

  const armSleeveGeo = rbox(7.0, 11.8, 7.6, 1.6);
  const forearmGeo = rbox(6.4, 11.4, 6.8, 1.5);
  const handGeo = rbox(6.4, 5.4, 6.4, 1.6);

  const legGeo = rbox(8.6, 21.0, 9.2, 1.8);
  const seatedThighGeo = rbox(8.6, 8.0, 14.8, 1.8);
  const seatedCalfGeo = rbox(8.2, 17.2, 8.4, 1.8);
  const shoeGeo = rbox(9.0, 5.2, 12.2, 1.5);
  const shoeSoleGeo = rbox(9.4, 1.8, 12.8, 0.5);

  // Softly chamfered voxel hair & headwear tailored to the 25x24x18 head
  const hairTopGeo = rbox(27.0, 6.2, 20.0, 2.0);
  const hairBackGeo = rbox(27.0, 18.6, 5.6, 1.8);
  const hairSideGeo = rbox(3.0, 10.6, 12.2, 1.0);
  const hairBangGeo = rbox(10.6, 3.8, 2.8, 1.0);
  const hairSideLockGeo = rbox(4.4, 16.0, 8.6, 1.4);
  const hairTuftGeo = rbox(5.2, 7.4, 5.2, 1.5);
  const bunGeo = rbox(9.0, 8.8, 8.8, 2.4);
  const capBrimGeo = rbox(24.2, 2.4, 8.4, 0.9);
  const beretGeo = rbox(27.4, 6.0, 21.2, 2.2);
  const beanieGeo = rbox(26.8, 9.6, 20.4, 2.6);
  const beanieCuffGeo = rbox(28.0, 4.0, 21.6, 1.4);
  const strawBrimGeo = rbox(36.0, 2.6, 29.0, 1.1);
  const strawCrownGeo = rbox(23.0, 7.0, 18.0, 2.2);
  const strawBandGeo = rbox(24.0, 3.0, 19.0, 1.0);
  const headbandGeo = rbox(27.6, 3.0, 3.8, 1.0);
  const toqueBandGeo = rbox(24.0, 6.8, 18.4, 1.8);

  // Softly chamfered voxel accessories & props
  const glassesFrameGeo = trackGeo(new THREE.BoxGeometry(8.2, 1.4, 1.4));
  const glassesLensGeo = trackGeo(new THREE.BoxGeometry(6.6, 5.0, 1.2));
  const glassesBridgeGeo = trackGeo(new THREE.BoxGeometry(3.4, 1.4, 1.4));
  const tieGeo = rbox(3.4, 15.0, 1.6, 0.5, 1);
  const bowWingGeo = rbox(4.4, 3.2, 1.8, 0.8, 1);
  const beltGeo = rbox(24.8, 3.6, 16.6, 1.1);
  const pocketGeo = rbox(5.2, 5.2, 1.6, 0.6, 1);
  const penGeo = trackGeo(new THREE.BoxGeometry(1.3, 5.4, 1.3));
  const cameraBodyGeo = rbox(10.0, 6.4, 4.6, 1.2);
  const cameraLensGeo = rbox(4.2, 4.2, 3.2, 1.2);
  const buttonGeo = trackGeo(new THREE.BoxGeometry(2.0, 2.0, 1.4));
  const starPinGeo = trackGeo(new THREE.BoxGeometry(3.4, 3.4, 1.6));
  const mustacheWingGeo = rbox(6.2, 3.0, 2.6, 1.1);
  const apronFrontGeo = rbox(19.4, 21.0, 2.0, 0.8);
  const paletteGeo = rbox(10.0, 8.2, 1.8, 0.8);
  const trayGeo = rbox(24.0, 2.4, 20.0, 1.0);
  const plateGeo = rbox(16.0, 2.0, 16.0, 0.9);
  const clocheGeo = rbox(14.6, 7.6, 14.6, 3.2);
  const foodMoundGeo = rbox(9.2, 4.6, 9.2, 2.0);
  const cupGeo = rbox(6.6, 8.4, 6.6, 1.6);
  const strawGeo = trackGeo(new THREE.BoxGeometry(1.1, 7.0, 1.1));
  const candleGeo = rbox(3.6, 9.0, 3.6, 1.1);
  const flameGeo = rbox(2.8, 4.4, 2.8, 1.1);
  const bookHalfGeo = rbox(8.6, 11.2, 1.6, 0.6, 1);
  const spongeGeo = rbox(7.4, 4.0, 5.2, 1.2);
  const forkHandleGeo = trackGeo(new THREE.BoxGeometry(1.4, 1.4, 9.6));
  const forkHeadGeo = trackGeo(new THREE.BoxGeometry(3.2, 1.4, 3.4));

  const pool: People3DGeometryPool = {
    ...matFactory,
    shadowGeo,
    headGeo,
    facePatchGeo,
    earGeo,
    torsoGeo,
    skirtLowerGeo,
    seatedSkirtLowerGeo,
    collarGeo,
    neckGeo,
    armSleeveGeo,
    forearmGeo,
    handGeo,
    legGeo,
    seatedThighGeo,
    seatedCalfGeo,
    shoeGeo,
    shoeSoleGeo,
    hairTopGeo,
    hairBackGeo,
    hairSideGeo,
    hairBangGeo,
    hairSideLockGeo,
    hairTuftGeo,
    bunGeo,
    capBrimGeo,
    beretGeo,
    beanieGeo,
    beanieCuffGeo,
    strawBrimGeo,
    strawCrownGeo,
    strawBandGeo,
    headbandGeo,
    toqueBandGeo,
    glassesFrameGeo,
    glassesLensGeo,
    glassesBridgeGeo,
    tieGeo,
    bowWingGeo,
    beltGeo,
    pocketGeo,
    penGeo,
    cameraBodyGeo,
    cameraLensGeo,
    buttonGeo,
    starPinGeo,
    mustacheWingGeo,
    apronFrontGeo,
    paletteGeo,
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
    forkHandleGeo,
    forkHeadGeo,
    addSculptedFace: (
      headGrp,
      cheekHex,
      skinHex,
      browHex,
      _trackLocal,
      hasFreckles = false,
      isFeminine = false
    ) =>
      buildSculptedCharacterFace({
        pool,
        headStaticGrp: headGrp,
        cheekHex,
        skinHex,
        browHex,
        hasFreckles,
        isFeminine,
      }),
  };

  return pool;
}
