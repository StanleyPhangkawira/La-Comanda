import * as THREE from 'three';
import { World1UnlitMaterialPool } from '../world1LightingAndMats';
import type { CharacterFaceMode } from './people3dFaceBuilder';

export interface People3DMaterialFactory {
  isStylizedPbr: boolean;
  getClay: (hex: string, roughness?: number) => THREE.Material;
  getSkinClay: (hex: string) => THREE.Material;
  getGloss: (hex: string) => THREE.Material;
  getMetal: (hex: string, roughness?: number) => THREE.Material;
  getFaceDecalMat: (
    browHex: string,
    cheekHex: string,
    mode: CharacterFaceMode,
    isFeminine: boolean,
    hasFreckles: boolean,
    paintCanvas: () => HTMLCanvasElement
  ) => THREE.Material;
  whiteMat: THREE.Material;
  creamMat: THREE.Material;
  darkShoeMat: THREE.Material;
  silverMat: THREE.Material;
  goldMat: THREE.Material;
  shadowMat: THREE.MeshBasicMaterial;
}

/**
 * Lifts a palette hex color slightly brighter and fresher so voxel characters pop
 * cleanly off the warm bistro floor without ever turning muddy or dark.
 */
function liftVoxelColor(hex: string, lightnessBoost = 0.08, satMult = 1.06): THREE.Color {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(
    hsl.h,
    Math.min(1, hsl.s * satMult),
    Math.min(0.95, hsl.l + (1 - hsl.l) * lightnessBoost)
  );
  return c;
}

/**
 * Shared bright, mostly-unlit voxel material factory for 3D bistro characters.
 * Uses high-emissive Lambert shading with `toneMapped: false` so characters stay
 * vivid, bright, and largely unaffected by dark scene lighting while preserving crisp
 * subtle top/front/side voxel facet separation and real-time floor shadow casting.
 */
export function createPeople3DMaterialFactory(
  mats: World1UnlitMaterialPool,
  trackMat: <T extends THREE.Material>(m: T) => T
): People3DMaterialFactory {
  const isStylizedPbr = Boolean(mats.stylizedPbr);
  const matCache = new Map<string, THREE.Material>();

  const makeBrightVoxelMat = (
    hex: string,
    emissiveWeight: number,
    diffuseWeight: number,
    lightnessBoost = 0.08
  ): THREE.Material => {
    const bright = liftVoxelColor(hex, lightnessBoost, 1.06);
    if (!isStylizedPbr) {
      return trackMat(
        new THREE.MeshBasicMaterial({
          color: bright,
          toneMapped: false,
        })
      );
    }
    return trackMat(
      new THREE.MeshLambertMaterial({
        color: bright.clone().multiplyScalar(diffuseWeight),
        emissive: bright,
        emissiveIntensity: emissiveWeight,
        toneMapped: false,
      })
    );
  };

  const getClay = (hex: string, _roughness = 0.54): THREE.Material => {
    const key = `voxel|${hex}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = makeBrightVoxelMat(hex, 0.76, 0.24, 0.1);
    matCache.set(key, mat);
    return mat;
  };

  // Extra-bright warm voxel skin so faces pop clearly from every corner of the room
  const getSkinClay = (hex: string): THREE.Material => {
    const key = `vskin|${hex}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = makeBrightVoxelMat(hex, 0.84, 0.19, 0.14);
    matCache.set(key, mat);
    return mat;
  };

  const getGloss = (hex: string): THREE.Material => {
    const key = `vgloss|${hex}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = makeBrightVoxelMat(hex, 0.82, 0.22, 0.12);
    matCache.set(key, mat);
    return mat;
  };

  const getMetal = (hex: string, _roughness = 0.24): THREE.Material => {
    const key = `vmetal|${hex}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = makeBrightVoxelMat(hex, 0.8, 0.26, 0.12);
    matCache.set(key, mat);
    return mat;
  };

  // 100% unlit pixel-crisp voxel face decal (zero lighting darkening, razor-sharp edges)
  const getFaceDecalMat: People3DMaterialFactory['getFaceDecalMat'] = (
    browHex,
    cheekHex,
    mode,
    isFeminine,
    hasFreckles,
    paintCanvas
  ) => {
    const key = `vface|${browHex}|${cheekHex}|${mode}|${isFeminine ? 1 : 0}|${hasFreckles ? 1 : 0}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const canvas = paintCanvas();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    matCache.set(key, mat);
    return mat;
  };

  const whiteMat = getClay('#FFFFFF');
  const creamMat = getClay('#FFF4E0');
  const darkShoeMat = getClay('#4A3636');
  const silverMat = getMetal('#E6EEF8');
  const goldMat = getMetal('#FFD166');
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  return {
    isStylizedPbr,
    getClay,
    getSkinClay,
    getGloss,
    getMetal,
    getFaceDecalMat,
    whiteMat,
    creamMat,
    darkShoeMat,
    silverMat,
    goldMat,
    shadowMat,
  };
}
