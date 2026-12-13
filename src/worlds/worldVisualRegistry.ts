import { WORLD1_BISTRO_VISUAL, WORLD1_LIGHTING_ENV } from './world1BistroVisual';
import { WORLD2_ANDALUZ_VISUAL } from './world2AndaluzVisual';
import { WORLD3_CLOCKWORK_VISUAL } from './world3ClockworkVisual';
import { WORLD4_MARKET_VISUAL } from './world4MarketVisual';
import { WORLD5_COASTAL_VISUAL } from './world5CoastalVisual';
import { WORLD6_STUDIO_VISUAL } from './world6StudioVisual';
import { WORLD7_BOTANICAL_VISUAL } from './world7BotanicalVisual';
import type { WorldVisualDefinition } from './worldVisualTypes';

export const DEFAULT_WORLD_VISUAL: WorldVisualDefinition = {
  id: 'default',
  useRoomLookPaletteOverrides: false,
  lightingEnv: WORLD1_LIGHTING_ENV,
  centerRugEnvIntensity: 0.18,
};

export const WORLD_VISUAL_REGISTRY: Record<string, WorldVisualDefinition> = {
  'world-1': WORLD1_BISTRO_VISUAL,
  'world-3': WORLD3_CLOCKWORK_VISUAL,
  'world-4': WORLD4_MARKET_VISUAL,
  'world-5': WORLD5_COASTAL_VISUAL,
  'world-6': WORLD6_STUDIO_VISUAL,
  'world-7': WORLD7_BOTANICAL_VISUAL,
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
