import { getWorldForLevel } from './curriculum/worldScale';

/**
 * Maps legacy 1..120 `unlockShift` values from `lexicon.ts`, `vocabExpansion.ts`,
 * and `vocabExtrasA2.ts` onto valid `Vocab` shifts in the 1..384 campaign while
 * preserving every existing item `id`.
 */
export const LEGACY_SHIFT_REMAP: Record<number, number> = {
  // Old W1 (1..10) -> W1 Vocab shifts (1..28)
  1: 1,
  3: 2,
  5: 5,
  6: 10,
  8: 26,

  // Old W2 (11..20) -> W2 Vocab shifts (33..60)
  11: 33,
  12: 34,
  13: 34,
  14: 42,
  15: 36,
  16: 46,
  17: 58,

  // Old W3 (21..30) -> W3 Vocab shifts (65..92)
  21: 68,
  22: 69,
  23: 65,
  25: 71,
  27: 69,

  // Old W4-W5 (31..50) -> W4 Vocab shifts (97..124)
  31: 97,
  32: 101,
  36: 105,
  41: 109,
  42: 115,
  43: 116,
  44: 103,
  45: 113,
  46: 121,
  47: 122,

  // Old W6-W7 (51..70) -> W5 Vocab shifts (129..156)
  51: 138,
  53: 130,
  55: 133,
  57: 141,
  61: 132,
  63: 142,
  64: 145,

  // Old W8-W9 (71..90) -> W6 Vocab shifts (161..188)
  71: 161,
  76: 167,
  81: 162,
  84: 179,
  86: 185,

  // Old W10-W12 (91..120) -> W7 Vocab shifts (193..220)
  91: 193,
  94: 194,
  95: 215,
  103: 220,
};

const FALLBACK_VOCAB_SHIFTS_BY_OLD_WORLD: Array<{ maxOldShift: number; vocabShift: number }> = [
  { maxOldShift: 10, vocabShift: 1 },
  { maxOldShift: 20, vocabShift: 33 },
  { maxOldShift: 30, vocabShift: 65 },
  { maxOldShift: 50, vocabShift: 97 },
  { maxOldShift: 70, vocabShift: 129 },
  { maxOldShift: 90, vocabShift: 161 },
  { maxOldShift: 120, vocabShift: 193 },
];

/** Resolves the 1..384 Vocab unlockShift corresponding to a legacy 1..120 shift. */
export function resolveRemappedLegacyShift(oldShift: number): number {
  const mapped = LEGACY_SHIFT_REMAP[oldShift];
  if (mapped !== undefined) return mapped;
  for (const band of FALLBACK_VOCAB_SHIFTS_BY_OLD_WORLD) {
    if (oldShift <= band.maxOldShift) return band.vocabShift;
  }
  return 193;
}

/** Remaps a legacy lexicon entry's `unlockShift` and `world` to the 384-level arc. */
export function remapLegacyItem<T extends { world?: number; unlockShift?: number }>(
  item: T,
  defaultOldShift = 1
): T {
  const oldShift = item.unlockShift ?? defaultOldShift;
  const unlockShift = resolveRemappedLegacyShift(oldShift);
  const world = getWorldForLevel(unlockShift);
  return {
    ...item,
    world,
    unlockShift,
  };
}

/** Batch-remaps a legacy lexicon array onto the 384-level campaign schedule. */
export function remapLegacyItems<T extends { world?: number; unlockShift?: number }>(
  items: T[],
  defaultOldShift = 1
): T[] {
  return items.map((item) => remapLegacyItem(item, defaultOldShift));
}
