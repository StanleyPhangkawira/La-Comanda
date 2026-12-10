import { getEffectiveStageRoomLookConfig } from '../state/roomLookStore';
import { createStylizedWoodWallPbrMaps } from '../components/diorama3d/world1StylizedPbrMaps';
import { buildStylizedWallTrim3D } from '../components/diorama3d/world1StylizedWallTrim3D';
import type { WorldLightingEnvProfile, WorldVisualDefinition } from './worldVisualTypes';

export const WORLD1_LIGHTING_ENV: WorldLightingEnvProfile = {
  id: 'world-1-warm-bistro',
  bgHex: '#6A5B50',
  ceilingHex: '#FFFBF2',
  ceilingIntensity: 1.45,
  floorHex: '#D8B484',
  floorIntensity: 0.78,
  windowHex: '#F4F9FF',
  windowIntensity: 3.1,
  wallLeftHex: '#C29A78',
  wallRightHex: '#B89274',
  wallFrontHex: '#F4DFC2',
  sconceHex: '#FFE8B8',
  sconceIntensity: 2.0,
};

export const WORLD1_BISTRO_VISUAL: WorldVisualDefinition = {
  id: 'world-1',
  useRoomLookPaletteOverrides: true,
  lightingEnv: WORLD1_LIGHTING_ENV,
  centerRugEnvIntensity: 0.18,
  pbrPalette: {
    tableSide: '#8C532E',
    tableTop: '#B07244',
    clothShadow: '#E8DCC9',
    clothTop: '#FFFDF9',
    clothInner: '#FAF4EA',
    runnerColor: '#EFE2CC',
    chairLeg: '#754322',
    chairFrameLeg: '#8C5832',
    chairWood: '#A66E44',
    potDark: '#BF633A',
    potRim: '#D97E52',
    leafDark: '#2B742E',
    leafMid: '#4A9C3B',
    leafLight: '#80C94F',
    windowFrame: '#78431F',
    windowFrameAccent: '#9C5E34',
    flowerBoxLight: '#BA5E34',
    flowerBoxDark: '#964420',
    windowLeafDark: '#236926',
    windowLeafMid: '#439632',
    windowLeafLight: '#7BC744',
    wallTrimHex: '#7B4624',
    kitchenCurb: '#EEDEC3',
  },
  createWallPbrMaps: ({ maxAnisotropy, swatchId }) => {
    if (swatchId) return null;
    const look = getEffectiveStageRoomLookConfig();
    const set = createStylizedWoodWallPbrMaps(maxAnisotropy, {
      plank: look.wallPlankColor,
      panel: look.wallPanelColor,
      trim: look.wallTrimColor,
      cap: look.wallCapColor,
    });
    return {
      set,
      normalScale: look.wallNormalScale,
      roughness: look.wallRoughness,
      metalness: look.wallMetalness,
      envMapIntensity: look.wallEnvIntensity,
      lookRole: 'woodWall',
    };
  },
  buildIndoorWallTrim: ({ leftX, rightX, backZ, frontZ, winWorldXs }) =>
    buildStylizedWallTrim3D({
      leftX,
      rightX,
      backZ,
      frontZ,
      winWorldXs,
    }),
};
