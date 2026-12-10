import * as THREE from 'three';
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
 * Option 1: 2.5D Oblique Character Tilt (Zelda / Brawl Stars / voxel diner style).
 * Keeps our exact original camera untouched while leaning every 3D voxel character
 * smoothly back around their feet/seat (y = 0) so faces & outfits read at a crisp ~32° angle!
 */
export const PEOPLE3D_STAND_TILT_X = -0.56; // ~32°
export const PEOPLE3D_SEATED_TILT_X = -0.46; // ~26°

export function directionToYaw(dir: ServerDirection | 'left' | 'right' | 'up' | 'down'): number {
  switch (dir) {
    case 'up':
      return Math.PI * 0.88;
    case 'left':
      return -Math.PI * 0.36;
    case 'right':
      return Math.PI * 0.36;
    default:
      return 0;
  }
}

export interface People3DGeometryPool extends People3DMaterialFactory {
  shadowGeo: THREE.PlaneGeometry;
  headGeo: THREE.BoxGeometry;
  facePatchGeo: THREE.PlaneGeometry;
  earGeo: THREE.BoxGeometry;

  torsoGeo: THREE.BoxGeometry;
  skirtLowerGeo: THREE.BoxGeometry;
  seatedSkirtLowerGeo: THREE.BoxGeometry;
  collarGeo: THREE.BoxGeometry;
  neckGeo: THREE.BoxGeometry;
  armSleeveGeo: THREE.BoxGeometry;
  forearmGeo: THREE.BoxGeometry;
  handGeo: THREE.BoxGeometry;
  legGeo: THREE.BoxGeometry;
  seatedThighGeo: THREE.BoxGeometry;
  seatedCalfGeo: THREE.BoxGeometry;
  shoeGeo: THREE.BoxGeometry;
  shoeSoleGeo: THREE.BoxGeometry;

  hairTopGeo: THREE.BoxGeometry;
  hairBackGeo: THREE.BoxGeometry;
  hairSideGeo: THREE.BoxGeometry;
  hairBangGeo: THREE.BoxGeometry;
  hairSideLockGeo: THREE.BoxGeometry;
  hairTuftGeo: THREE.BoxGeometry;
  bunGeo: THREE.BoxGeometry;
  capBrimGeo: THREE.BoxGeometry;
  beretGeo: THREE.BoxGeometry;
  beanieGeo: THREE.BoxGeometry;
  beanieCuffGeo: THREE.BoxGeometry;
  strawBrimGeo: THREE.BoxGeometry;
  strawCrownGeo: THREE.BoxGeometry;
  strawBandGeo: THREE.BoxGeometry;
  headbandGeo: THREE.BoxGeometry;
  toqueBandGeo: THREE.BoxGeometry;

  glassesFrameGeo: THREE.BoxGeometry;
  glassesLensGeo: THREE.BoxGeometry;
  glassesBridgeGeo: THREE.BoxGeometry;
  tieGeo: THREE.BoxGeometry;
  bowWingGeo: THREE.BoxGeometry;
  beltGeo: THREE.BoxGeometry;
  pocketGeo: THREE.BoxGeometry;
  penGeo: THREE.BoxGeometry;
  cameraBodyGeo: THREE.BoxGeometry;
  cameraLensGeo: THREE.BoxGeometry;
  buttonGeo: THREE.BoxGeometry;
  starPinGeo: THREE.BoxGeometry;
  mustacheWingGeo: THREE.BoxGeometry;
  apronFrontGeo: THREE.BoxGeometry;
  paletteGeo: THREE.BoxGeometry;
  trayGeo: THREE.BoxGeometry;
  plateGeo: THREE.BoxGeometry;
  clocheGeo: THREE.BoxGeometry;
  foodMoundGeo: THREE.BoxGeometry;
  cupGeo: THREE.BoxGeometry;
  strawGeo: THREE.BoxGeometry;
  candleGeo: THREE.BoxGeometry;
  flameGeo: THREE.BoxGeometry;
  bookHalfGeo: THREE.BoxGeometry;
  spongeGeo: THREE.BoxGeometry;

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

  // Pure blocky voxel anatomy (BoxGeometry primitives)
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(42, 32));
  const headGeo = trackGeo(new THREE.BoxGeometry(26, 23, 24));
  const facePatchGeo = trackGeo(new THREE.PlaneGeometry(25.2, 22.2));
  const earGeo = trackGeo(new THREE.BoxGeometry(2.8, 5.4, 4.6));

  const torsoGeo = trackGeo(new THREE.BoxGeometry(20.5, 27.0, 12.6));
  const skirtLowerGeo = trackGeo(new THREE.BoxGeometry(23.5, 14.0, 15.0));
  const seatedSkirtLowerGeo = trackGeo(new THREE.BoxGeometry(22.5, 9.0, 14.5));
  const collarGeo = trackGeo(new THREE.BoxGeometry(11.0, 3.2, 13.2));
  const neckGeo = trackGeo(new THREE.BoxGeometry(9.0, 4.5, 8.0));

  const armSleeveGeo = trackGeo(new THREE.BoxGeometry(6.2, 11.0, 6.8));
  const forearmGeo = trackGeo(new THREE.BoxGeometry(5.6, 10.6, 6.0));
  const handGeo = trackGeo(new THREE.BoxGeometry(5.6, 4.8, 5.8));

  const legGeo = trackGeo(new THREE.BoxGeometry(7.6, 20.0, 8.2));
  const seatedThighGeo = trackGeo(new THREE.BoxGeometry(7.6, 7.2, 14.0));
  const seatedCalfGeo = trackGeo(new THREE.BoxGeometry(7.2, 16.5, 7.6));
  const shoeGeo = trackGeo(new THREE.BoxGeometry(8.0, 4.6, 11.2));
  const shoeSoleGeo = trackGeo(new THREE.BoxGeometry(8.4, 1.4, 11.8));

  // Stepped blocky voxel hair & headwear
  const hairTopGeo = trackGeo(new THREE.BoxGeometry(28.4, 7.2, 26.4));
  const hairBackGeo = trackGeo(new THREE.BoxGeometry(28.4, 18.0, 6.2));
  const hairSideGeo = trackGeo(new THREE.BoxGeometry(2.8, 10.4, 15.0));
  const hairBangGeo = trackGeo(new THREE.BoxGeometry(11.0, 4.2, 3.4));
  const hairSideLockGeo = trackGeo(new THREE.BoxGeometry(4.6, 16.0, 10.0));
  const hairTuftGeo = trackGeo(new THREE.BoxGeometry(5.2, 7.4, 5.2));
  const bunGeo = trackGeo(new THREE.BoxGeometry(9.2, 9.0, 9.0));
  const capBrimGeo = trackGeo(new THREE.BoxGeometry(26.0, 2.8, 12.0));
  const beretGeo = trackGeo(new THREE.BoxGeometry(29.0, 6.4, 27.0));
  const beanieGeo = trackGeo(new THREE.BoxGeometry(28.2, 11.0, 26.2));
  const beanieCuffGeo = trackGeo(new THREE.BoxGeometry(29.6, 4.4, 27.6));
  const strawBrimGeo = trackGeo(new THREE.BoxGeometry(40.0, 3.0, 36.0));
  const strawCrownGeo = trackGeo(new THREE.BoxGeometry(24.0, 7.2, 22.0));
  const strawBandGeo = trackGeo(new THREE.BoxGeometry(25.2, 3.2, 23.2));
  const headbandGeo = trackGeo(new THREE.BoxGeometry(29.4, 3.2, 4.2));
  const toqueBandGeo = trackGeo(new THREE.BoxGeometry(25.0, 7.0, 23.0));

  // Blocky voxel accessories & props
  const glassesFrameGeo = trackGeo(new THREE.BoxGeometry(8.4, 6.8, 1.6));
  const glassesLensGeo = trackGeo(new THREE.BoxGeometry(6.6, 5.0, 1.8));
  const glassesBridgeGeo = trackGeo(new THREE.BoxGeometry(4.0, 1.4, 1.6));
  const tieGeo = trackGeo(new THREE.BoxGeometry(3.4, 15.0, 1.6));
  const bowWingGeo = trackGeo(new THREE.BoxGeometry(4.2, 3.0, 1.6));
  const beltGeo = trackGeo(new THREE.BoxGeometry(21.8, 3.2, 13.8));
  const pocketGeo = trackGeo(new THREE.BoxGeometry(4.8, 4.8, 1.4));
  const penGeo = trackGeo(new THREE.BoxGeometry(1.3, 5.4, 1.3));
  const cameraBodyGeo = trackGeo(new THREE.BoxGeometry(10.0, 6.4, 4.6));
  const cameraLensGeo = trackGeo(new THREE.BoxGeometry(4.2, 4.2, 3.2));
  const buttonGeo = trackGeo(new THREE.BoxGeometry(2.0, 2.0, 1.4));
  const starPinGeo = trackGeo(new THREE.BoxGeometry(3.4, 3.4, 1.6));
  const mustacheWingGeo = trackGeo(new THREE.BoxGeometry(6.0, 2.8, 2.4));
  const apronFrontGeo = trackGeo(new THREE.BoxGeometry(17.0, 19.5, 1.8));
  const paletteGeo = trackGeo(new THREE.BoxGeometry(10.0, 8.2, 1.6));
  const trayGeo = trackGeo(new THREE.BoxGeometry(24.0, 2.2, 20.0));
  const plateGeo = trackGeo(new THREE.BoxGeometry(16.0, 1.8, 16.0));
  const clocheGeo = trackGeo(new THREE.BoxGeometry(14.5, 7.5, 14.5));
  const foodMoundGeo = trackGeo(new THREE.BoxGeometry(9.0, 4.4, 9.0));
  const cupGeo = trackGeo(new THREE.BoxGeometry(6.4, 8.2, 6.4));
  const strawGeo = trackGeo(new THREE.BoxGeometry(1.1, 7.0, 1.1));
  const candleGeo = trackGeo(new THREE.BoxGeometry(3.4, 9.0, 3.4));
  const flameGeo = trackGeo(new THREE.BoxGeometry(2.8, 4.4, 2.8));
  const bookHalfGeo = trackGeo(new THREE.BoxGeometry(8.6, 11.2, 1.4));
  const spongeGeo = trackGeo(new THREE.BoxGeometry(7.2, 3.8, 5.0));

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
