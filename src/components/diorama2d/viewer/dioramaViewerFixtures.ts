import { getCourseWorlds } from '../../../courses/courseRegistry';
import { TableCapacity } from '../../../types/game';
import {
  Diorama2DThemeSpec,
  EXPERIMENTAL_2D_THEMES,
  getDioramaThemeForWorld,
} from '../diorama2dThemes';
import { DioramaRoomSize } from '../dioramaPerspective';

export type StudioRenderer = 'THREE_D' | 'DIORAMA_2D' | 'CLASSIC_2D';

export const ALL_DIORAMA_THEMES: Diorama2DThemeSpec[] = [
  ...getCourseWorlds().map((w) => getDioramaThemeForWorld(w.worldNumber, w.title)),
  ...EXPERIMENTAL_2D_THEMES,
];

export const UPGRADE_STAGES = [
  { id: 1, label: 'T1 · L1 Base', desc: 'Tour 1 opener (1–16) · Starting world furniture & floor' },
  { id: 3, label: 'T1 · L6 Rugs', desc: 'Tour 1 · Waiting carpet upgraded' },
  { id: 4, label: 'T1 · L11 Chairs', desc: 'Tour 1 · World tables & unique chair silhouettes' },
  { id: 5, label: 'T2 · L17 Encore', desc: 'Tour 2 opener (17–32) · Pre-colored chairs & framed walls' },
  { id: 6, label: 'T2 · L17 Seats', desc: 'Tour 2 · Pre-colored seating booths' },
  { id: 7, label: 'T2 · L23 Floor', desc: 'Tour 2 · Custom flooring & centerpiece rug' },
  { id: 10, label: 'T2 · L32 Full', desc: 'Tour 2 Boss · Full world + all counter stations' },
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
