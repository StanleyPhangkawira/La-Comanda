import { getWorldForLevel } from '../../data/curriculum/worldScale';
import { LevelConfig, VocabDomain } from '../../types/game';

export interface ResortableWord {
  id: string;
  headword: string;
  english: string;
  wordType: string;
  domain: VocabDomain;
  originalShift: number;
  originalWorld: number;
}

export interface WordPriorityRule {
  /** Exact target shift (e.g. grammar prerequisite or curated Shift 1..16 word). */
  shift?: number;
  /** Preferred visual world (1..12) if not pinned to an exact shift. */
  world?: number;
  /** Preferred tour (1 = Everyday Tour 1, 2 = Deeper Tour 2). */
  tour?: 1 | 2;
  /** Lower number = more common in real life (1 = Day 1 survival, 1000+ = rare/formal). */
  rank: number;
}

export interface CourseResortConfig {
  levels: LevelConfig[];
  /** Per-ID priority rules (highest authority). */
  byId: Record<string, WordPriorityRule>;
  /** Lowercase headword priority rules (convenient for curated top ~300 words). */
  byHeadword: Record<string, WordPriorityRule>;
  /** Per-shift target word count cap/target calculator for each Vocab shift. */
  getShiftTargetCount: (levelNumber: number, tour: 1 | 2, world: number) => number;
  /** Maximum allowed words on a single Vocab shift. */
  getShiftMaxCount: (levelNumber: number, tour: 1 | 2, world: number) => number;
  /** Minimum words required on every Vocab shift. */
  minPerVocabShift?: number;
}

const SPECIALIZED_ENGLISH_RE =
  /\b(shogun|shogunate|burial mound|radiocarbon|existential|arbitration|tribunal|bureaucracy|symposium|stanza|anthology|prologue|subtext|upholstery|checkbook|billfold|consuegro|co-parent-in-law|five-year|millennium|toothpick|sponge cake|whipped cream|chickpea|lentil|persimmon|clock hand|clock face|tatami|lacquerware|woodblock|calligraphy|bonsai|origami|kabuki|haiku|tanka|ukiyo-e|surcharge|deficit|surplus|liquidity|amortization|dividend|indictment|acquittal|plaintiff|verdict|statute|bylaw|ordinance|referendum|coalition|diplomacy|sovereignty|paradigm|hypothesis|methodology|empirical|chromosom|genetics|photocopy|firewall|algorithm|dossier|summons|probation|deponent|corroborate|disseminate|proviso|caveat|contingency|renunciation|temperance|fortitude|arrogance|frivolity|lenient|clemency|altruism|filial|primogeniture|veal|squid|prawn|oats|pinch|handful|muffin|churro|trench coat|high heel|cufflink|suspenders|earring|brooch|velvet|corduroy|linen|silk|hail|frost|glacier|typhoon|drought|avalanche|wetland|gorge|plateau|peninsula)\b/i;

const EVERYDAY_ENGLISH_RE =
  /\b(hello|hi|bye|goodbye|please|thank|sorry|excuse|yes|no|water|coffee|tea|milk|bread|food|meal|eat|drink|egg|cheese|apple|fruit|meat|chicken|fish|rice|soup|salad|sugar|salt|cup|glass|plate|table|chair|menu|bill|check|good|bad|big|small|large|little|hot|cold|warm|sweet|fresh|new|old|young|easy|hard|difficult|important|happy|sad|angry|tired|hungry|thirsty|busy|free|fast|slow|clean|dirty|open|closed|cheap|expensive|nice|kind|beautiful|pretty|funny|quiet|loud|safe|ready|true|false|same|different|right|wrong|left|straight|near|far|here|there|now|today|tomorrow|yesterday|morning|afternoon|evening|night|day|week|month|year|hour|minute|time|always|never|often|sometimes|soon|early|late|already|still|again|very|more|less|much|many|few|all|every|some|any|nothing|something|someone|everyone|and|or|but|because|if|when|where|who|what|why|how|with|without|for|from|about|before|after|between|under|over|inside|outside|family|mother|father|mom|dad|brother|sister|son|daughter|child|baby|husband|wife|friend|person|people|man|woman|boy|girl|neighbor|guest|house|home|room|kitchen|bathroom|bedroom|bed|door|window|key|street|road|city|town|shop|store|market|park|school|office|work|job|company|money|price|card|cash|bag|clothes|shirt|pants|dress|coat|shoe|hat|color|red|blue|green|white|black|yellow|car|bus|train|plane|ticket|station|airport|hotel|map|sun|rain|wind|snow|weather|summer|winter|spring|fall|autumn|book|paper|pen|phone|computer|email|question|answer|problem|idea|name|thing|place|way|part|life|world|head|hand|eye|mouth|ear|foot|leg|back|heart|body|doctor|hospital|medicine|pain|sick|healthy|music|movie|song|game|sport|party|birthday|gift|news|story|be|have|do|make|go|come|want|need|can|must|know|think|see|look|watch|hear|listen|speak|talk|say|tell|ask|read|write|give|take|get|find|put|keep|leave|start|begin|finish|stop|wait|walk|run|sit|stand|sleep|wake|live|buy|sell|pay|cost|help|try|use|play|cook|clean|wash|open|close|call|send|bring|carry|travel|stay|arrive|return|meet|visit|love|like|feel|remember|forget|understand|learn|study|teach|change|choose|decide|hope|wish)\b/i;

function domainToDefaultWorld(domain: VocabDomain, originalWorld: number): number {
  switch (domain) {
    case 'food_drink':
    case 'greetings':
      return 1;
    case 'family':
    case 'home':
      return 2;
    case 'numbers_time':
      return 3;
    case 'shopping':
      return 4;
    case 'travel':
    case 'weather':
      return 5;
    case 'work_school':
      return 6;
    case 'health':
    case 'hobbies':
      return 7;
    case 'connectors':
      return originalWorld >= 8 && originalWorld <= 12 ? originalWorld : 12;
    case 'grammar_words':
      return originalWorld >= 1 && originalWorld <= 12 ? originalWorld : 1;
    default:
      return Math.max(1, Math.min(12, originalWorld || 1));
  }
}

function cleanEnglishForScoring(raw: string): string {
  return raw.replace(/\[[^\]]*\]/g, '').replace(/\([^)]*\)/g, '').trim();
}

function computeAutoFrequencyRank(w: ResortableWord): number {
  const cleanEn = cleanEnglishForScoring(w.english);
  const wordCount = w.headword.trim().split(/\s+/).length;
  const charLen = w.headword.replace(/\s+/g, '').length;
  const isOriginallyTour2 = w.originalShift > 192;

  // Base score starts from original curriculum progression (so A1/A2 stays ahead of B2/N2)
  let score = (isOriginallyTour2 ? 1200 : 500) + w.originalShift * 1.4;

  // Strongly favor everyday concrete vocabulary (only modest bump for Tour 2 words unless curated)
  if (EVERYDAY_ENGLISH_RE.test(cleanEn)) {
    score -= isOriginallyTour2 ? 80 : 220;
  }
  // Push obviously specialized/formal/rare vocabulary later into Tour 2
  if (SPECIALIZED_ENGLISH_RE.test(cleanEn)) {
    score += 480;
  }
  // Shorter single words tend to be higher frequency than long compound idioms
  if (wordCount > 1) {
    score += 90 + (wordCount - 1) * 35;
  }
  if (charLen >= 10) {
    score += 45;
  }
  // Core verbs & basic adjectives are slightly higher utility than niche nouns
  if (w.wordType === 'verb') score -= 35;
  if (w.wordType === 'adjective') score -= 15;

  return Math.round(score);
}

/**
 * Deterministically assigns every word in a course to a balanced `(unlockShift, world)` pair
 * across the unified 12-World × 2-Tour (384-shift) campaign:
 * - Most common everyday words appear in Tour 1 (especially Worlds 1–6)
 * - Early shifts stay calm (8–10 words in W1 Tour 1) and ramp gently
 * - Every word's `world` strictly matches `getWorldForLevel(unlockShift)` (0 mismatches)
 * - Every word preserves its original `id` (100% save-compatible)
 */
export function computeRealLifeWordShifts(
  words: readonly ResortableWord[],
  config: CourseResortConfig
): Map<string, { unlockShift: number; world: number }> {
  const result = new Map<string, { unlockShift: number; world: number }>();
  const vocabShiftsByWorldTour = new Map<string, number[]>();
  const allVocabShifts: number[] = [];

  for (const lvl of config.levels) {
    if (lvl.type !== 'Vocab') continue;
    const world = getWorldForLevel(lvl.levelNumber);
    const tour: 1 | 2 = lvl.levelNumber <= 192 ? 1 : 2;
    const key = `${tour}:${world}`;
    let list = vocabShiftsByWorldTour.get(key);
    if (!list) {
      list = [];
      vocabShiftsByWorldTour.set(key, list);
    }
    list.push(lvl.levelNumber);
    allVocabShifts.push(lvl.levelNumber);
  }
  allVocabShifts.sort((a, b) => a - b);

  const shiftBuckets = new Map<number, ResortableWord[]>();
  for (const s of allVocabShifts) shiftBuckets.set(s, []);

  const unpinned: Array<{
    word: ResortableWord;
    rank: number;
    targetWorld: number;
    preferredTour?: 1 | 2;
  }> = [];

  // 1. Place explicitly pinned words first (curated early shifts + grammar anchor verbs)
  for (const word of words) {
    const rule = config.byId[word.id] ?? config.byHeadword[word.headword.trim().toLowerCase()];
    if (rule?.shift !== undefined) {
      const shift = rule.shift;
      result.set(word.id, { unlockShift: shift, world: getWorldForLevel(shift) });
      const bucket = shiftBuckets.get(shift);
      if (bucket) bucket.push(word);
      continue;
    }

    const rank = rule ? rule.rank : computeAutoFrequencyRank(word);
    const targetWorld = rule?.world ?? domainToDefaultWorld(word.domain, word.originalWorld);
    const inferredTour: 1 | 2 | undefined =
      rule?.tour ??
      (SPECIALIZED_ENGLISH_RE.test(cleanEnglishForScoring(word.english)) || word.originalShift > 192
        ? 2
        : undefined);
    unpinned.push({
      word,
      rank,
      targetWorld: Math.max(1, Math.min(12, targetWorld)),
      preferredTour: inferredTour,
    });
  }

  // Sort all unpinned words by real-life frequency rank (most common first, deterministic tie-break)
  unpinned.sort(
    (a, b) =>
      a.rank - b.rank ||
      a.word.originalShift - b.word.originalShift ||
      (a.word.id < b.word.id ? -1 : a.word.id > b.word.id ? 1 : 0)
  );

  const tryPlaceInShifts = (
    item: ResortableWord,
    candidateShifts: number[],
    useHardMax: boolean
  ): boolean => {
    for (const shift of candidateShifts) {
      const bucket = shiftBuckets.get(shift);
      if (!bucket) continue;
      const tour: 1 | 2 = shift <= 192 ? 1 : 2;
      const world = getWorldForLevel(shift);
      const cap = useHardMax
        ? config.getShiftMaxCount(shift, tour, world)
        : config.getShiftTargetCount(shift, tour, world);
      if (bucket.length < cap) {
        bucket.push(item);
        result.set(item.id, { unlockShift: shift, world });
        return true;
      }
    }
    return false;
  };

  const overflow: typeof unpinned = [];

  // 2. First pass: place each word into its matching World's Tour 1 (if common) or Tour 2 shifts up to target cap
  for (const entry of unpinned) {
    const t1Shifts = vocabShiftsByWorldTour.get(`1:${entry.targetWorld}`) ?? [];
    const t2Shifts = vocabShiftsByWorldTour.get(`2:${entry.targetWorld}`) ?? [];
    const orderedShifts =
      entry.preferredTour === 2
        ? [...t2Shifts, ...t1Shifts]
        : [...t1Shifts, ...t2Shifts];

    if (!tryPlaceInShifts(entry.word, orderedShifts, false)) {
      overflow.push(entry);
    }
  }

  // 3. Second pass: place overflow into matching World up to hard max, then nearest Tour-2/same-tour shifts
  const stillLeft: typeof unpinned = [];
  for (const entry of overflow) {
    const t1Shifts = vocabShiftsByWorldTour.get(`1:${entry.targetWorld}`) ?? [];
    const t2Shifts = vocabShiftsByWorldTour.get(`2:${entry.targetWorld}`) ?? [];
    const orderedShifts =
      entry.preferredTour === 2 ? [...t2Shifts, ...t1Shifts] : [...t2Shifts, ...t1Shifts];

    if (tryPlaceInShifts(entry.word, orderedShifts, true)) continue;

    // Try neighboring worlds in Tour 2 first (never bloat early World 1–2 shifts!), then Tour 1 W4–W12
    const t2All = allVocabShifts.filter((s) => s > 192);
    const t1MidLate = allVocabShifts.filter((s) => s >= 49 && s <= 192);
    const t1Early = allVocabShifts.filter((s) => s < 49);
    const globalOrder =
      entry.rank < 450
        ? [...t1MidLate, ...t2All, ...t1Early]
        : [...t2All, ...t1MidLate, ...t1Early];

    if (!tryPlaceInShifts(entry.word, globalOrder, false)) {
      stillLeft.push(entry);
    }
  }

  // 4. Final pass: guarantee every single word is placed using hard max (and least-filled shift fallback)
  for (const entry of stillLeft) {
    const t2All = allVocabShifts.filter((s) => s > 192);
    const t1Late = allVocabShifts.filter((s) => s >= 49 && s <= 192);
    const t1Early = allVocabShifts.filter((s) => s < 49);
    if (!tryPlaceInShifts(entry.word, [...t2All, ...t1Late, ...t1Early], true)) {
      let bestShift = t2All[0] ?? allVocabShifts[allVocabShifts.length - 1];
      let bestLen = Infinity;
      for (const s of [...t2All, ...t1Late, ...t1Early]) {
        const len = shiftBuckets.get(s)?.length ?? 0;
        if (len < bestLen) {
          bestLen = len;
          bestShift = s;
        }
      }
      shiftBuckets.get(bestShift)!.push(entry.word);
      result.set(entry.word.id, { unlockShift: bestShift, world: getWorldForLevel(bestShift) });
    }
  }

  // 5. Rebalance guard: ensure no Vocab shift ever falls below minPerVocabShift
  const minCount = config.minPerVocabShift ?? 8;
  for (const s of allVocabShifts) {
    const bucket = shiftBuckets.get(s)!;
    while (bucket.length < minCount) {
      // Borrow one unpinned word from the fullest shift in the same tour (or globally)
      const sameTour = allVocabShifts.filter((other) => (other <= 192) === (s <= 192) && other !== s);
      let donorShift = -1;
      let donorLen = minCount;
      for (const other of [...sameTour, ...allVocabShifts]) {
        if (other === s) continue;
        const cand = shiftBuckets.get(other)!;
        if (cand.length > donorLen) {
          // Ensure donor has at least one non-pinned item
          const hasMovable = cand.some(
            (w) => config.byId[w.id]?.shift === undefined && config.byHeadword[w.headword.trim().toLowerCase()]?.shift === undefined
          );
          if (hasMovable) {
            donorLen = cand.length;
            donorShift = other;
          }
        }
      }
      if (donorShift === -1) break;
      const donor = shiftBuckets.get(donorShift)!;
      let moveIdx = -1;
      for (let idx = donor.length - 1; idx >= 0; idx--) {
        const w = donor[idx];
        if (
          config.byId[w.id]?.shift === undefined &&
          config.byHeadword[w.headword.trim().toLowerCase()]?.shift === undefined
        ) {
          moveIdx = idx;
          break;
        }
      }
      if (moveIdx === -1) break;
      const [moved] = donor.splice(moveIdx, 1);
      bucket.push(moved);
      result.set(moved.id, { unlockShift: s, world: getWorldForLevel(s) });
    }
  }

  return result;
}
