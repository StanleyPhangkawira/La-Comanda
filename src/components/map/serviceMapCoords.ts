import {
  LEVELS_PER_WORLD,
  TOTAL_CAMPAIGN_LEVELS,
  TOTAL_WORLDS,
  WorldAct,
  clampWorldNumber,
  getLevelInWorld,
  getWorldForLevel,
  isMidWorldBoss,
  isWorldBoss,
} from '../../data/curriculum/worldScale';
import { LevelConfig } from '../../types/game';

export interface NodeCoord {
  x: number;
  y: number;
}

export type NodeMilestoneKind = 'NONE' | 'SRS_REVIEW' | 'RUSH' | 'MID_BOSS' | 'WORLD_BOSS';

export interface WorldActChunk {
  actNumber: WorldAct;
  startIndexInWorld: number;
  levels: LevelConfig[];
  hasMidBoss: boolean;
  hasWorldBoss: boolean;
  hasReview: boolean;
}

// Desktop serpentine 8-node Act board layout (1000 x 420): 4 top L->R, hairpin, 4 bottom R->L
const DESKTOP_8_NODE_COORDS: NodeCoord[] = [
  { x: 130, y: 122 },
  { x: 376, y: 84 },
  { x: 624, y: 126 },
  { x: 868, y: 112 },
  { x: 868, y: 304 },
  { x: 624, y: 338 },
  { x: 376, y: 294 },
  { x: 130, y: 306 },
];

// Desktop serpentine 10-node fallback for transitional 10-level worlds (1000 x 420)
const DESKTOP_10_NODE_COORDS: NodeCoord[] = [
  { x: 105, y: 122 },
  { x: 300, y: 84 },
  { x: 500, y: 128 },
  { x: 700, y: 84 },
  { x: 888, y: 122 },
  { x: 888, y: 300 },
  { x: 700, y: 338 },
  { x: 500, y: 294 },
  { x: 300, y: 338 },
  { x: 105, y: 300 },
];

// Mobile fullscreen scenic 8-node Act winding route (1140 x 560)
const MOBILE_8_NODE_COORDS: NodeCoord[] = [
  { x: 115, y: 288 },
  { x: 255, y: 196 },
  { x: 398, y: 318 },
  { x: 540, y: 372 },
  { x: 682, y: 238 },
  { x: 822, y: 188 },
  { x: 960, y: 316 },
  { x: 1065, y: 224 },
];

// Mobile fullscreen scenic 10-node fallback (1320 x 560)
const MOBILE_10_NODE_COORDS: NodeCoord[] = [
  { x: 110, y: 290 },
  { x: 240, y: 195 },
  { x: 375, y: 315 },
  { x: 510, y: 375 },
  { x: 645, y: 245 },
  { x: 780, y: 185 },
  { x: 915, y: 315 },
  { x: 1045, y: 375 },
  { x: 1165, y: 265 },
  { x: 1255, y: 205 },
];

/**
 * Resolves the world (1..12) for a campaign shift number.
 * Guards transitional datasets (< 384 levels) by checking the level's `sector` directly first,
 * falling back to `getWorldForLevel(levelNumber)` from worldScale.
 */
export function resolveWorldForCampaignLevel(
  levelNumber: number,
  campaignLevels: readonly LevelConfig[]
): number {
  const direct = campaignLevels.find((l) => l.levelNumber === levelNumber);
  if (direct) {
    return clampWorldNumber(direct.sector);
  }
  if (campaignLevels.length >= TOTAL_CAMPAIGN_LEVELS) {
    return getWorldForLevel(levelNumber);
  }
  return Math.min(TOTAL_WORLDS, Math.max(1, getWorldForLevel(levelNumber)));
}

/** Splits a 32-level world into 2 horizontal-scroll Tour Parts of 16 levels (Part 1: 1–16, Part 2: 17–32). */
export function buildWorldActChunks(worldLevels: readonly LevelConfig[]): WorldActChunk[] {
  if (worldLevels.length === 0) return [];
  const chunkSize = worldLevels.length > 16 ? 16 : worldLevels.length;
  const chunks: WorldActChunk[] = [];
  for (let start = 0; start < worldLevels.length; start += chunkSize) {
    const slice = worldLevels.slice(start, start + chunkSize);
    const partIndex = Math.min(2, Math.floor(start / Math.max(1, chunkSize)) + 1) as WorldAct;
    const isFullWorld = worldLevels.length >= LEVELS_PER_WORLD;
    const hasMidBoss = slice.some((lvl, i) =>
      getNodeMilestoneKind(lvl, start + i, worldLevels.length, isFullWorld) === 'MID_BOSS'
    );
    const hasWorldBoss = slice.some((lvl, i) =>
      getNodeMilestoneKind(lvl, start + i, worldLevels.length, isFullWorld) === 'WORLD_BOSS'
    );
    const hasReview = slice.some((lvl) => lvl.type === 'Review');
    chunks.push({
      actNumber: partIndex,
      startIndexInWorld: start,
      levels: slice,
      hasMidBoss,
      hasWorldBoss,
      hasReview,
    });
  }
  return chunks;
}

/** Classifies visual milestone badge kind for a shift node on the Service Map road. */
export function getNodeMilestoneKind(
  level: LevelConfig,
  indexInWorld: number,
  worldLevelCount: number,
  isFullScaleWorld = worldLevelCount >= LEVELS_PER_WORLD
): NodeMilestoneKind {
  if (isFullScaleWorld) {
    if (isWorldBoss(level.levelNumber)) return 'WORLD_BOSS';
    if (isMidWorldBoss(level.levelNumber)) return 'MID_BOSS';
  } else if (level.type === 'Boss') {
    return indexInWorld === worldLevelCount - 1 ? 'WORLD_BOSS' : 'MID_BOSS';
  }
  if (level.type === 'Boss') {
    return indexInWorld === worldLevelCount - 1 ? 'WORLD_BOSS' : 'MID_BOSS';
  }
  if (level.type === 'Review') return 'SRS_REVIEW';
  if (level.type === 'Rush') return 'RUSH';
  return 'NONE';
}

/** Returns the 1-indexed level position inside its world (1..32 in full scale, 1..N in transitional). */
export function getDisplayLevelInWorld(
  level: LevelConfig,
  indexInWorld: number,
  worldLevelCount: number
): number {
  return worldLevelCount >= LEVELS_PER_WORLD
    ? getLevelInWorld(level.levelNumber)
    : indexInWorld + 1;
}

/** Returns desktop SVG coordinates (viewBox 1000x420) and hairpin turn index for N nodes. */
export function getDesktopRoadLayout(nodeCount: number): {
  coords: NodeCoord[];
  hairpinIndex: number;
} {
  if (nodeCount <= 8) {
    return {
      coords: DESKTOP_8_NODE_COORDS.slice(0, nodeCount),
      hairpinIndex: 3,
    };
  }
  if (nodeCount <= 10) {
    return {
      coords: DESKTOP_10_NODE_COORDS.slice(0, nodeCount),
      hairpinIndex: 4,
    };
  }
  const topCount = Math.ceil(nodeCount / 2);
  const bottomCount = nodeCount - topCount;
  const coords: NodeCoord[] = [];
  for (let i = 0; i < topCount; i++) {
    const t = topCount > 1 ? i / (topCount - 1) : 0.5;
    coords.push({ x: 100 + t * 800, y: i % 2 === 0 ? 122 : 86 });
  }
  for (let i = 0; i < bottomCount; i++) {
    const t = bottomCount > 1 ? i / (bottomCount - 1) : 0.5;
    coords.push({ x: 900 - t * 800, y: i % 2 === 0 ? 302 : 338 });
  }
  return { coords, hairpinIndex: topCount - 1 };
}

/** Returns mobile scenic SVG coordinates and width for N nodes in the active Act. */
export function getMobileRoadLayout(nodeCount: number): {
  coords: NodeCoord[];
  svgWidth: number;
} {
  if (nodeCount <= 8) {
    return {
      coords: MOBILE_8_NODE_COORDS.slice(0, nodeCount),
      svgWidth: 1140,
    };
  }
  if (nodeCount <= 10) {
    return {
      coords: MOBILE_10_NODE_COORDS.slice(0, nodeCount),
      svgWidth: 1320,
    };
  }
  const spacing = 132;
  const svgWidth = Math.max(1140, 180 + (nodeCount - 1) * spacing);
  const waveY = [290, 198, 316, 372, 240, 188];
  const coords = Array.from({ length: nodeCount }, (_, idx) => ({
    x: 110 + idx * spacing,
    y: waveY[idx % waveY.length],
  }));
  return { coords, svgWidth };
}

/** Builds a smooth cubic Bézier path between adjacent road nodes (with right-side hairpin turn). */
export function buildSmoothRoadCurve(
  a: NodeCoord,
  b: NodeCoord,
  isHairpinTurn = false
): string {
  if (isHairpinTurn) {
    return `M ${a.x} ${a.y} C ${a.x + 88} ${a.y + 16}, ${b.x + 88} ${b.y - 16}, ${b.x} ${b.y}`;
  }
  const midX = (a.x + b.x) / 2;
  return `M ${a.x} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x} ${b.y}`;
}

/** Strips verbose shift prefixes to keep coaster labels compact and visual-first. */
export function getShortShiftTitle(title: string): string {
  return title
    .replace(/^Shift \d+ · /, '')
    .replace(/^(Boss|Mid-Boss|Rush|Mini-Note|Word Shift|SRS Review|Review):?\s*/i, '');
}
