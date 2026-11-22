import { WorldThemePalette, WorldPlantStyle, WorldWindowStyle } from './themes/types';
import { WORLD_THEMES_1_TO_4 } from './themes/themesWorlds1to4';
import { WORLD_THEMES_5_TO_8 } from './themes/themesWorlds5to8';
import { WORLD_THEMES_9_TO_12 } from './themes/themesWorlds9to12';

export type { WorldThemePalette, WorldPlantStyle, WorldWindowStyle };

export const WORLD_THEMES: Record<number, WorldThemePalette> = {
  ...WORLD_THEMES_1_TO_4,
  ...WORLD_THEMES_5_TO_8,
  ...WORLD_THEMES_9_TO_12,
};

export function getWorldTheme(worldNumber: number): WorldThemePalette {
  const maxWorld = Object.keys(WORLD_THEMES).length;
  const clamped = Math.max(1, Math.min(maxWorld, Math.floor(worldNumber)));
  return WORLD_THEMES[clamped] || WORLD_THEMES[1];
}
