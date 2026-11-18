import { CURRICULUM_STEPS, WORLDS } from '../data/curriculum';
import { CustomPracticeSession, LevelConfig, VocabItem } from '../types/game';
import { computeLevelFloorDiff } from './tableProgression';

export interface IntroHighlightChip {
  kind: 'FEATURE' | 'CHARACTER' | 'LESSON' | 'FLOOR';
  label: string;
}

export interface LevelIntroBrief {
  badge: string;
  headline: string;
  speech: string;
  chips: IntroHighlightChip[];
  proceedLabel: string;
}

/**
 * Generates the Server's concise opening briefing dynamically from the level config,
 * curriculum definitions, table diff, and unlocked bistro systems.
 * Updating any level, curriculum step, or mechanic threshold updates this automatically.
 */
export function buildLevelIntroBrief(params: {
  level: LevelConfig;
  customSession: CustomPracticeSession | null;
  shiftVocabItems: VocabItem[];
  hasTutorialGuide: boolean;
}): LevelIntroBrief {
  const { level, customSession, shiftVocabItems, hasTutorialGuide } = params;
  const proceedLabel = hasTutorialGuide ? 'Tap to open Shift Guide' : 'Tap to open Café';

  if (customSession) {
    if (customSession.kind === 'TOPIC') {
      return {
        badge: `Topic ${customSession.topic.topicNumber}`,
        headline: customSession.topic.title,
        speech: `Today's service focuses on ${customSession.topic.shortTag}: ${customSession.topic.situation}`,
        chips: [
          { kind: 'LESSON', label: `${shiftVocabItems.length} Topic Words` },
          { kind: 'FEATURE', label: `${customSession.difficulty}★ Pace` },
        ],
        proceedLabel,
      };
    }
    if (customSession.kind === 'RECIPE') {
      return {
        badge: `Recipe #${customSession.step.stepNumber}`,
        headline: customSession.step.title,
        speech: `Focused grammar shift on ${customSession.step.shortTag}. ${customSession.step.summary}`,
        chips: [
          { kind: 'LESSON', label: customSession.step.shortTag },
          { kind: 'FEATURE', label: `${customSession.difficulty}★ Pace` },
        ],
        proceedLabel,
      };
    }
    return {
      badge: 'Almanac Drill',
      headline: customSession.title,
      speech: `Quick ES ↔ EN translation run on ${customSession.wordIds.length} collected words!`,
      chips: [
        { kind: 'LESSON', label: `${customSession.wordIds.length} Words` },
        { kind: 'FEATURE', label: `${customSession.difficulty}★ Pace` },
      ],
      proceedLabel,
    };
  }

  const n = level.levelNumber;
  const world = WORLDS.find((w) => w.worldNumber === level.sector) || WORLDS[0];
  const step = level.primaryStep
    ? CURRICULUM_STEPS.find((s) => s.stepNumber === level.primaryStep) || null
    : null;
  const floorDiff = computeLevelFloorDiff(n);
  const addedTables = floorDiff.entries.filter((e) => e.status === 'ADDED');
  const upgradedTables = floorDiff.entries.filter((e) => e.status === 'UPGRADED');

  const chips: IntroHighlightChip[] = [];
  const highlights: string[] = [];

  const shiftInWorld = ((n - 1) % 10) + 1;

  // 1. Exact shift mechanic & character unlocks (single-source milestone sync)
  if (n === 1) {
    highlights.push('Match Red & Blue guests to same-color chairs for heart & tip bonuses!');
    chips.push({ kind: 'FEATURE', label: 'Color Match Seating' });
    chips.push({ kind: 'CHARACTER', label: 'Regular Guests' });
  } else if (n === 5) {
    highlights.push('Watch the Breaker Box! If the lights go out, drag matching wires to restore power.');
    chips.push({ kind: 'FEATURE', label: 'Breaker Box Outages' });
  } else if (n === 6) {
    highlights.push('Café Writers arrive (very patient, typed answers) & some chairs already carry colors!');
    chips.push({ kind: 'CHARACTER', label: 'Café Writers' });
    chips.push({ kind: 'FLOOR', label: 'Pre-Colored Chairs' });
  } else if (n === 7) {
    highlights.push('The Rotary Phone is ringing! Answer To-Go calls and box orders at the Packaging Table.');
    chips.push({ kind: 'FEATURE', label: 'Phone Takeout' });
  } else if (n === 11) {
    highlights.push('Chilled Drink Cooler freezes patience for 10s (+1♥), and patient Old Men join!');
    chips.push({ kind: 'FEATURE', label: 'Drink Cooler (10s Chill)' });
    chips.push({ kind: 'CHARACTER', label: 'Old Men' });
  } else if (n === 13) {
    highlights.push('Nerds visit the bistro — super patient, but unanswered Phone rings cost them 2♥!');
    chips.push({ kind: 'CHARACTER', label: 'Nerds (-2♥ Noise)' });
  } else if (n === 16) {
    highlights.push('Food Critics arrive! Clear past mistakes at their table for 2× Tips.');
    chips.push({ kind: 'CHARACTER', label: 'Food Critics (2× Tips)' });
  } else if (n === 21) {
    highlights.push('Sunny Yellow booths open across the dining room!');
    chips.push({ kind: 'FEATURE', label: 'Yellow Tables' });
  } else if (n === 26) {
    highlights.push('Use the Host Podium anytime the door queue gets long to calm waiting guests!');
    chips.push({ kind: 'FEATURE', label: 'Host Podium' });
  } else if (n === 31) {
    highlights.push('Businessmen join (+25% Tips, mistakes cost 1♥) alongside roomy 6-seat tables!');
    chips.push({ kind: 'CHARACTER', label: 'Businessmen (+25%)' });
    chips.push({ kind: 'FLOOR', label: '6-Seat Tables' });
  } else if (n === 33) {
    highlights.push('Business Women stop by — fast readers & eaters who move at a brisk pace!');
    chips.push({ kind: 'CHARACTER', label: 'Business Women' });
  } else if (n === 34) {
    highlights.push('Acoustic Vinyl Player ready! Spin a record (2× per shift) to block phone noise & ease patience.');
    chips.push({ kind: 'FEATURE', label: 'Acoustic Vinyl' });
  } else if (n === 41) {
    highlights.push('Sweet Dessert Stand, Purple booths, and photo-loving Tourists arrive!');
    chips.push({ kind: 'FEATURE', label: 'Dessert Stand' });
    chips.push({ kind: 'CHARACTER', label: 'Tourists' });
  } else if (n === 44) {
    highlights.push('Artists arrive! Seat them on an empty or contrasting-color chair for full bonus rewards.');
    chips.push({ kind: 'CHARACTER', label: 'Artists (Contrast)' });
  } else if (n === 47) {
    highlights.push('Drag the Bistro Stylist onto an empty table — she drapes cloth & candles for +25% patience!');
    chips.push({ kind: 'FEATURE', label: 'Bistro Stylist' });
  } else if (n === 51) {
    highlights.push('Date-Night Couples arrive! Decorated candle tables boost their patience +25% (plain -25%).');
    chips.push({ kind: 'CHARACTER', label: 'Couples' });
  } else if (n === 55) {
    highlights.push('Savory Tapas Stand opens — serve appetizers to craving guests before their main meal!');
    chips.push({ kind: 'FEATURE', label: 'Pre-Meal Tapas' });
  } else if (n === 61) {
    highlights.push('Green booths open across the floor — keep chaining matching seat colors!');
    chips.push({ kind: 'FEATURE', label: 'Green Tables' });
  } else if (shiftInWorld === 6) {
    highlights.push('Notice pre-colored chairs across the dining room this shift — match or remix smartly!');
    chips.push({ kind: 'FLOOR', label: 'Pre-Colored Chairs' });
  }

  // 2. Floor layout change summary (when not Shift 1)
  if (n > 1 && (addedTables.length > 0 || upgradedTables.length > 0)) {
    const parts: string[] = [];
    if (addedTables.length > 0) parts.push(`+${addedTables.length} table${addedTables.length > 1 ? 's' : ''}`);
    if (upgradedTables.length > 0) parts.push(`${upgradedTables.length} larger table${upgradedTables.length > 1 ? 's' : ''}`);
    chips.push({ kind: 'FLOOR', label: parts.join(' · ') });
  }

  // 3. Lesson / shift type highlight
  if (level.type === 'Boss') {
    chips.push({ kind: 'LESSON', label: `W${world.worldNumber} Boss Review` });
    if (highlights.length === 0) {
      highlights.push(`${world.title} Boss service! Everything from this world is on the menu tonight.`);
    }
  } else if (level.type === 'Message') {
    chips.push({ kind: 'LESSON', label: 'Mini-Note Tickets' });
    if (highlights.length === 0) {
      highlights.push(`Guests are ordering with multi-blank Spanish notes — fill every blank carefully!`);
    }
  } else if (level.type === 'Rush') {
    chips.push({ kind: 'LESSON', label: 'Double Rush Wave' });
    if (highlights.length === 0) {
      highlights.push(`Peak rush waves inbound! Keep drinks flowing and seat matching colors fast.`);
    }
  } else if (step) {
    chips.push({ kind: 'LESSON', label: step.shortTag });
    if (highlights.length === 0) {
      highlights.push(`New recipe focus: ${step.title} — ${step.summary}`);
    }
  } else if (shiftVocabItems.length > 0) {
    chips.push({ kind: 'LESSON', label: `${shiftVocabItems.length} New Words` });
    if (highlights.length === 0) {
      highlights.push(`${shiftVocabItems.length} fresh Almanac words are hitting the menu this shift!`);
    }
  } else if (highlights.length === 0) {
    highlights.push(level.subtitle || `Fresh shift in ${world.title} — let's keep the pass moving!`);
  }

  // Ensure lesson tag appears even when a milestone feature took the main speech
  if (step && !chips.some((c) => c.kind === 'LESSON')) {
    chips.push({ kind: 'LESSON', label: step.shortTag });
  } else if (shiftVocabItems.length > 0 && !chips.some((c) => c.kind === 'LESSON')) {
    chips.push({ kind: 'LESSON', label: `${shiftVocabItems.length} New Words` });
  }

  const cleanTitle = level.title.replace(/^Shift \d+ · /, '');

  return {
    badge: `World ${world.worldNumber} · Shift ${n}`,
    headline: cleanTitle,
    speech: highlights[0],
    chips: chips.slice(0, 3),
    proceedLabel,
  };
}
