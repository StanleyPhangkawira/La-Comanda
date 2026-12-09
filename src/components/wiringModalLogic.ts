import { getShiftNumber } from '../data/curriculum/worldScale';
import { VocabItem } from '../types/game';

export interface WirePair {
  id: string;
  spanish: string;
  english: string;
  color: string;
  shadowColor: string;
}

export interface WirePoint {
  x: number;
  y: number;
}

export const WIRE_COLORS = [
  { color: '#F43F5E', shadowColor: '#9F1239' },
  { color: '#38BDF8', shadowColor: '#0369A1' },
  { color: '#FACC15', shadowColor: '#A16207' },
  { color: '#34D399', shadowColor: '#047857' },
  { color: '#C084FC', shadowColor: '#6B21A8' },
] as const;

/** Scales breaker-panel wire count by campaign World (W1–3: 3, W4–7: 4, W8–12: 5). */
export function getWirePairCountForLevel(levelNumber: number): number {
  if (levelNumber >= getShiftNumber(8, 1)) return 5;
  if (levelNumber >= getShiftNumber(4, 1)) return 4;
  return 3;
}

export function formatEnglishShort(raw: string): string {
  const cleaned = raw
    .replace(/\s*\([^)]*\)/g, '')
    .split('/')[0]
    .replace(/^(to\s+){2,}/i, 'to ')
    .trim();
  return cleaned || raw;
}

export function shuffleWireItems<T>(arr: T[], rng: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildWirePuzzlePairs(
  levelNumber: number,
  discoveredWordIds: string[],
  catalog: VocabItem[],
  rng: () => number = Math.random
): { leftPairs: WirePair[]; rightItems: WirePair[] } {
  const pairCount = getWirePairCountForLevel(levelNumber);
  const discoveredSet = new Set(discoveredWordIds);
  const discoveredOnly = catalog.filter(
    (item) =>
      discoveredSet.has(item.id) &&
      item.unlockShift <= levelNumber &&
      item.headword.length <= 20
  );
  const secondary = catalog.filter(
    (item) => item.unlockShift <= levelNumber && item.headword.length <= 22
  );
  const allUnlocked = catalog.filter((item) => item.unlockShift <= levelNumber);
  const pool =
    discoveredOnly.length >= pairCount
      ? discoveredOnly
      : secondary.length >= pairCount
      ? secondary
      : allUnlocked.length >= pairCount
      ? allUnlocked
      : catalog;

  const shuffled = shuffleWireItems<VocabItem>(pool, rng);
  const picked: VocabItem[] = [];
  const seenEs = new Set<string>();
  const seenEn = new Set<string>();

  for (const item of shuffled) {
    const esKey = item.headword.trim().toLowerCase();
    const enShort = formatEnglishShort(item.english);
    const enKey = enShort.toLowerCase();
    if (!esKey || !enKey || seenEs.has(esKey) || seenEn.has(enKey)) continue;
    seenEs.add(esKey);
    seenEn.add(enKey);
    picked.push(item);
    if (picked.length >= pairCount) break;
  }

  const pairs: WirePair[] = picked.map((item, idx) => ({
    id: item.id,
    spanish: item.headword,
    english: formatEnglishShort(item.english),
    color: WIRE_COLORS[idx % WIRE_COLORS.length].color,
    shadowColor: WIRE_COLORS[idx % WIRE_COLORS.length].shadowColor,
  }));

  // Ensure right side isn't trivially identical in order to left side
  let shuffledRight = shuffleWireItems(pairs, rng);
  if (
    shuffledRight.length > 1 &&
    shuffledRight.every((p, idx) => p.id === pairs[idx].id)
  ) {
    shuffledRight = [...shuffledRight.slice(1), shuffledRight[0]];
  }

  return { leftPairs: pairs, rightItems: shuffledRight };
}

export function buildCablePath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.max(38, Math.abs(x2 - x1) * 0.5);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

export function areWirePointMapsEqual(
  a: Record<string, WirePoint>,
  b: Record<string, WirePoint>
): boolean {
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (const k of aKeys) {
    const av = a[k];
    const bv = b[k];
    if (
      !bv ||
      !Number.isFinite(bv.x) ||
      !Number.isFinite(bv.y) ||
      Math.abs(av.x - bv.x) >= 0.5 ||
      Math.abs(av.y - bv.y) >= 0.5
    ) {
      return false;
    }
  }
  return true;
}

export function findClosestRightWireId(
  pt: WirePoint,
  rightItems: WirePair[],
  rightCenters: Record<string, WirePoint>,
  maxDist = 48
): string | null {
  let hitRightId: string | null = null;
  let bestDist = maxDist;
  for (const p of rightItems) {
    const center = rightCenters[p.id];
    if (!center) continue;
    const d = Math.hypot(pt.x - center.x, pt.y - center.y);
    if (d < bestDist) {
      bestDist = d;
      hitRightId = p.id;
    }
  }
  return hitRightId;
}
