import { WORLDS } from '../../../data/curriculum';
import { TableCapacity } from '../../../types/game';
import {
  Diorama2DThemeSpec,
  EXPERIMENTAL_2D_THEMES,
  getDioramaThemeForWorld,
} from '../diorama2dThemes';
import { DioramaRoomSize } from '../dioramaPerspective';

export type StudioRenderer = 'THREE_D' | 'DIORAMA_2D' | 'CLASSIC_2D';

export const ALL_DIORAMA_THEMES: Diorama2DThemeSpec[] = [
  ...WORLDS.map((w) => getDioramaThemeForWorld(w.worldNumber, w.title)),
  ...EXPERIMENTAL_2D_THEMES,
];

export const UPGRADE_STAGES = [
  { id: 1, label: 'x1 Base', desc: 'Starting world furniture & floor' },
  { id: 3, label: 'x3 Rugs', desc: 'Waiting carpet upgraded' },
  { id: 4, label: 'x4 Chairs', desc: 'World tables & unique chair silhouettes' },
  { id: 5, label: 'x5 Walls', desc: 'Framed windows & botanical plants' },
  { id: 6, label: 'x6 Seats', desc: 'Pre-colored seating booths' },
  { id: 7, label: 'x7 Floor', desc: 'Custom flooring & centerpiece rug' },
  { id: 10, label: 'x10 Full', desc: 'Full world + all counter stations' },
] as const;

export function getPlaytestCapacities(
  roomSize: DioramaRoomSize,
  stageInWorld: number,
  worldNumber: number,
  isExperimental: boolean
): TableCapacity[] {
  if (roomSize === 'EXPANDED') {
    if (stageInWorld >= 7) return [2, 4, 2, 4, 6, 4, 4, 6, 6];
    if (stageInWorld >= 4) return [2, 4, 2, 4, 4, 4, 2, 4, 4];
    return [2, 2, 4, 4, 4, 4, 2, 4, 4];
  }
  if (stageInWorld >= 7 || worldNumber >= 6 || isExperimental) {
    return [2, 4, 2, 6, 4, 6];
  }
  if (stageInWorld >= 4) {
    return [2, 4, 2, 4, 2, 4];
  }
  return [2, 2, 4, 4];
}
