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
 * Harmonizes a palette hex color into the warm, cozy bistro storybook PBR palette:
 * tames overly neon saturation and warms sterile pure whites slightly toward sunlit
 * cream so characters belong naturally in the warm golden-hour room.
 */
function harmonizeCozyVoxelColor(hex: string, lightnessLift = 0.03): THREE.Color {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (hsl.l > 0.94 && hsl.s < 0.08) {
    // Soften blinding pure #FFFFFF into warm sunlit linen cream matching tablecloths
    c.set('#FFF6E8');
    return c;
  }
  const tamedSat = hsl.s > 0.68 ? 0.68 + (hsl.s - 0.68) * 0.45 : hsl.s;
  const liftedL = Math.min(0.92, hsl.l + (1 - hsl.l) * lightnessLift);
  c.setHSL(hsl.h, Math.min(1, tamedSat), liftedL);
  return c;
}

/**
 * Shared cozy chamfered-voxel PBR material factory for 3D bistro characters.
 * Uses the exact same standard PBR shader and lighting/IBL response as the room & furniture
 * (zero custom shader overrides or self-emissive glow) so characters belong naturally in every world.
 */
export function createPeople3DMaterialFactory(
  mats: World1UnlitMaterialPool,
  trackMat: <T extends THREE.Material>(m: T) => T
): People3DMaterialFactory {
  const isStylizedPbr = Boolean(mats.stylizedPbr);
  const matCache = new Map<string, THREE.Material>();

  const makeCozyVoxelMat = (
    hex: string,
    opts: {
      roughness: number;
      metalness: number;
      envMapIntensity: number;
      lightnessLift?: number;
    }
  ): THREE.Material => {
    const col = harmonizeCozyVoxelColor(hex, opts.lightnessLift ?? 0.03);
    if (!isStylizedPbr) {
      return trackMat(
        new THREE.MeshBasicMaterial({
          color: col,
        })
      );
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: col,
        roughness: opts.roughness,
        metalness: opts.metalness,
        envMapIntensity: opts.envMapIntensity,
      })
    );
  };

  const getClay = (hex: string, roughness = 0.68): THREE.Material => {
    const key = `voxel|${hex}|${roughness.toFixed(2)}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = makeCozyVoxelMat(hex, {
      roughness,
      metalness: 0.02,
      envMapIntensity: 0.36,
      lightnessLift: 0.03,
    });
    matCache.set(key, mat);
    return mat;
  };

  const getSkinClay = (hex: string): THREE.Material => {
    const key = `vskin|${hex}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = makeCozyVoxelMat(hex, {
      roughness: 0.64,
      metalness: 0.01,
      envMapIntensity: 0.36,
      lightnessLift: 0.04,
    });
    matCache.set(key, mat);
    return mat;
  };

  const getGloss = (hex: string): THREE.Material => {
    const key = `vgloss|${hex}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = makeCozyVoxelMat(hex, {
      roughness: 0.28,
      metalness: 0.06,
      envMapIntensity: 0.56,
      lightnessLift: 0.02,
    });
    matCache.set(key, mat);
    return mat;
  };

  const getMetal = (hex: string, roughness = 0.28): THREE.Material => {
    const key = `vmetal|${hex}|${roughness.toFixed(2)}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = makeCozyVoxelMat(hex, {
      roughness,
      metalness: 0.3,
      envMapIntensity: 0.8,
      lightnessLift: 0.02,
    });
    matCache.set(key, mat);
    return mat;
  };

  // Pixel-crisp voxel face decal sharing the exact same PBR lighting as the head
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
      isStylizedPbr
        ? new THREE.MeshStandardMaterial({
            map: tex,
            roughness: 0.72,
            metalness: 0.0,
            envMapIntensity: 0.34,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          })
        : new THREE.MeshBasicMaterial({
            map: tex,
            transparent: true,
            depthWrite: false,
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
