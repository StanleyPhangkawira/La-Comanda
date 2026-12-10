import { WORLD1_BISTRO_VISUAL, WORLD1_LIGHTING_ENV } from './world1BistroVisual';
import { WORLD2_ANDALUZ_VISUAL } from './world2AndaluzVisual';
import type { WorldVisualDefinition } from './worldVisualTypes';

export const DEFAULT_WORLD_VISUAL: WorldVisualDefinition = {
  id: 'default',
  useRoomLookPaletteOverrides: false,
  lightingEnv: WORLD1_LIGHTING_ENV,
  centerRugEnvIntensity: 0.18,
};

export const WORLD_VISUAL_REGISTRY: Record<string, WorldVisualDefinition> = {
  'world-1': WORLD1_BISTRO_VISUAL,
};

export const WORLD_EXPERIMENTAL_VISUAL_REGISTRY: Record<string, WorldVisualDefinition> = {
  'world-2': WORLD2_ANDALUZ_VISUAL,
};

export function getWorldVisualDefinition(
  themeId: string,
  experimental = true
): WorldVisualDefinition {
  if (experimental && WORLD_EXPERIMENTAL_VISUAL_REGISTRY[themeId]) {
    return WORLD_EXPERIMENTAL_VISUAL_REGISTRY[themeId];
  }
  return WORLD_VISUAL_REGISTRY[themeId] ?? DEFAULT_WORLD_VISUAL;
}
