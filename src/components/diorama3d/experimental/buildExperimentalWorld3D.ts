import { Diorama2DThemeId } from '../../diorama2d/diorama2dThemes';
import { LightingMoodPreset } from '../../../utils/roomCustomizationTypes';
import { Active3DRoomDims } from '../world1CameraMath';
import { ExperimentalWorld3DHandle } from './experimentalPbrMaterials';
import { buildExpAquaticWorld3D } from './expAquaticWorld3D';
import { buildExpStreetsideWorld3D } from './expStreetsideWorld3D';
import { buildExpRooftopWorld3D } from './expRooftopWorld3D';
import { buildExpNeonAlleyWorld3D } from './expNeonAlleyWorld3D';
import { buildExpFuturisticWorld3D } from './expFuturisticWorld3D';

export const EXPERIMENTAL_3D_WORLD_IDS: readonly Diorama2DThemeId[] = [
  'underwater',
  'streetside',
  'rooftop',
  'neon',
  'futuristic',
] as const;

export function isExperimental3DWorldId(id: string | null | undefined): id is Diorama2DThemeId {
  if (!id) return false;
  return (EXPERIMENTAL_3D_WORLD_IDS as readonly string[]).includes(id);
}

export function getDefaultLightingMoodForExperimentalWorld(
  id: Diorama2DThemeId
): LightingMoodPreset {
  switch (id) {
    case 'underwater':
      return 'DEEP_SEA';
    case 'streetside':
      return 'DAYLIGHT';
    case 'rooftop':
      return 'GOLDEN_HOUR';
    case 'neon':
      return 'MIDNIGHT_NEON';
    case 'futuristic':
      return 'BISTRO_EVENING';
  }
}

export function buildExperimentalWorld3D(
  id: Diorama2DThemeId,
  dims: Active3DRoomDims
): ExperimentalWorld3DHandle {
  switch (id) {
    case 'underwater':
      return buildExpAquaticWorld3D(dims);
    case 'streetside':
      return buildExpStreetsideWorld3D(dims);
    case 'rooftop':
      return buildExpRooftopWorld3D(dims);
    case 'neon':
      return buildExpNeonAlleyWorld3D(dims);
    case 'futuristic':
      return buildExpFuturisticWorld3D(dims);
  }
}
