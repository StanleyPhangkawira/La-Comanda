import {
  DEFAULT_ROOM_LOOK_CONFIG,
  loadApplyLookToGame,
  loadSavedRoomLookConfig,
  mergeRoomLookConfig,
  RoomLookConfig,
  saveApplyLookToGame,
  saveRoomLookConfig,
} from '../utils/roomLookConfig';

export interface RendererPerfStats {
  fps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
  activeLights: number;
  dpr: number;
  bloomActive: boolean;
}

export interface RoomLookLabVisibility {
  showWallArt: boolean;
  showWallTrim: boolean;
  showPlanters: boolean;
  showHood: boolean;
  showWindows: boolean;
  showSconces: boolean;
}

export const DEFAULT_LAB_VISIBILITY: RoomLookLabVisibility = {
  showWallArt: true,
  showWallTrim: true,
  showPlanters: true,
  showHood: true,
  showWindows: true,
  showSconces: true,
};

type LookListener = () => void;
type PerfListener = (stats: RendererPerfStats) => void;

let currentLookConfig: RoomLookConfig = loadSavedRoomLookConfig();
let appliedToGame: boolean = loadApplyLookToGame();
let labVisibility: RoomLookLabVisibility = { ...DEFAULT_LAB_VISIBILITY };
let labActiveCount = 0;
let lookRevision = 1;

const lookListeners = new Set<LookListener>();
const perfListeners = new Set<PerfListener>();

let latestPerfStats: RendererPerfStats = {
  fps: 60,
  frameMs: 16.6,
  drawCalls: 0,
  triangles: 0,
  activeLights: 0,
  dpr: 1,
  bloomActive: false,
};

function emitLookChange(): void {
  lookRevision += 1;
  lookListeners.forEach((fn) => fn());
}

export function getRoomLookConfig(): RoomLookConfig {
  return currentLookConfig;
}

export function getRoomLookRevision(): number {
  return lookRevision;
}

/**
 * Returns the live Look Config that the 3D stage should actively apply:
 * - Always active when inside the dedicated 3D Look Lab
 * - Active in shifts/Playtest Studio when user enables "Apply to Game"
 * - Otherwise returns DEFAULT_ROOM_LOOK_CONFIG (our fast 60fps default!)
 */
export function getEffectiveStageRoomLookConfig(): RoomLookConfig {
  return labActiveCount > 0 || appliedToGame ? currentLookConfig : DEFAULT_ROOM_LOOK_CONFIG;
}

export function isRoomLookLabActive(): boolean {
  return labActiveCount > 0;
}

export function enterRoomLookLab(): () => void {
  labActiveCount += 1;
  emitLookChange();
  return () => {
    labActiveCount = Math.max(0, labActiveCount - 1);
    if (labActiveCount === 0) {
      labVisibility = { ...DEFAULT_LAB_VISIBILITY };
    }
    emitLookChange();
  };
}

export function getRoomLookLabVisibility(): RoomLookLabVisibility {
  return labActiveCount > 0 ? labVisibility : DEFAULT_LAB_VISIBILITY;
}

export function patchRoomLookLabVisibility(patch: Partial<RoomLookLabVisibility>): RoomLookLabVisibility {
  labVisibility = { ...labVisibility, ...patch };
  emitLookChange();
  return labVisibility;
}

export function isRoomLookAppliedToGame(): boolean {
  return appliedToGame;
}

export function setRoomLookAppliedToGame(enabled: boolean): void {
  if (appliedToGame === enabled) return;
  appliedToGame = enabled;
  saveApplyLookToGame(enabled);
  emitLookChange();
}

export function patchRoomLookConfig(patch: Partial<RoomLookConfig>): RoomLookConfig {
  currentLookConfig = mergeRoomLookConfig({ ...currentLookConfig, ...patch });
  saveRoomLookConfig(currentLookConfig);
  emitLookChange();
  return currentLookConfig;
}

export function replaceRoomLookConfig(next: RoomLookConfig): RoomLookConfig {
  currentLookConfig = mergeRoomLookConfig(next);
  saveRoomLookConfig(currentLookConfig);
  emitLookChange();
  return currentLookConfig;
}

export function resetRoomLookConfig(): RoomLookConfig {
  return replaceRoomLookConfig({ ...DEFAULT_ROOM_LOOK_CONFIG });
}

export function subscribeRoomLookConfig(listener: LookListener): () => void {
  lookListeners.add(listener);
  return () => {
    lookListeners.delete(listener);
  };
}

export function hasPerfStatsListeners(): boolean {
  return perfListeners.size > 0;
}

export function publishRendererPerfStats(stats: RendererPerfStats): void {
  latestPerfStats = stats;
  perfListeners.forEach((fn) => fn(stats));
}

export function getLatestRendererPerfStats(): RendererPerfStats {
  return latestPerfStats;
}

export function subscribeRendererPerfStats(listener: PerfListener): () => void {
  perfListeners.add(listener);
  listener(latestPerfStats);
  return () => {
    perfListeners.delete(listener);
  };
}
