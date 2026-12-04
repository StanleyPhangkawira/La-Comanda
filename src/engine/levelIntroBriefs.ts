import { getActiveCourseId, getActiveCourseMeta } from '../courses/activeCourse';
import {
  getCourseCurriculumSteps,
  getCourseVocabItemsForShift,
  getCourseWorlds,
} from '../courses/courseRegistry';
import {
  getLevelInWorld,
  getShiftNumber,
  isMidWorldBoss,
} from '../data/curriculum/worldScale';
import { CustomPracticeSession, LevelConfig, VocabItem } from '../types/game';
import { ARCHETYPE_RULES } from './progression/colorAndArchetypeRules';
import { computeLevelFloorDiff } from './tableProgression';
import {
  CRITIC_UNLOCK_SHIFT,
  STATION_UNLOCK_SHIFTS,
  STYLIST_UNLOCK_SHIFT,
} from './worldMechanics';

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
  const { level, customSession, hasTutorialGuide } = params;
  const activeCourse = getActiveCourseId();
  const courseMeta = getActiveCourseMeta();
  const shiftVocabItems =
    params.shiftVocabItems.length > 0 || customSession || activeCourse === 'es'
      ? params.shiftVocabItems
      : getCourseVocabItemsForShift(level.vocabFocusShift ?? level.levelNumber, activeCourse);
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
      speech: `Quick ${courseMeta.shortCode} ↔ EN translation run on ${customSession.wordIds.length} collected words!`,
      chips: [
        { kind: 'LESSON', label: `${customSession.wordIds.length} Words` },
        { kind: 'FEATURE', label: `${customSession.difficulty}★ Pace` },
      ],
      proceedLabel,
    };
  }

  const n = level.levelNumber;
  const worlds = getCourseWorlds(activeCourse);
  const steps = getCourseCurriculumSteps(activeCourse);
  const world = worlds.find((w) => w.worldNumber === level.sector) || worlds[0];
  const step = level.primaryStep
    ? steps.find((s) => s.stepNumber === level.primaryStep) || null
    : null;
  const floorDiff = computeLevelFloorDiff(n);
  const addedTables = floorDiff.entries.filter((e) => e.status === 'ADDED');
  const upgradedTables = floorDiff.entries.filter((e) => e.status === 'UPGRADED');

  const chips: IntroHighlightChip[] = [];
  const highlights: string[] = [];

  const shiftInWorld = getLevelInWorld(n);

  // 1. Exact shift mechanic & character unlocks (single-source milestone sync)
  if (n === 1) {
    highlights.push('Match Red & Blue guests to same-color chairs for heart & tip bonuses!');
    chips.push({ kind: 'FEATURE', label: 'Color Match Seating' });
    chips.push({ kind: 'CHARACTER', label: 'Regular Guests' });
  } else if (n === STATION_UNLOCK_SHIFTS.electricityPanel) {
    highlights.push('Watch the Breaker Box! If the lights go out, drag matching wires to restore power.');
    chips.push({ kind: 'FEATURE', label: 'Breaker Box Outages' });
  } else if (n === ARCHETYPE_RULES.WRITER.unlockLevel) {
    highlights.push('Café Writers arrive — very patient guests who always prefer typed orders!');
    chips.push({ kind: 'CHARACTER', label: 'Café Writers' });
  } else if (n === STATION_UNLOCK_SHIFTS.phoneOrders) {
    highlights.push('The Rotary Phone is ringing! Answer To-Go calls and box orders at the Packaging Table.');
    chips.push({ kind: 'FEATURE', label: 'Phone Takeout' });
  } else if (n === ARCHETYPE_RULES.OLD_MAN.unlockLevel) {
    highlights.push('Patient Old Men join the café — relaxed readers who take their time dining.');
    chips.push({ kind: 'CHARACTER', label: 'Old Men' });
  } else if (n === STATION_UNLOCK_SHIFTS.drinkCooler) {
    highlights.push('Chilled Drink Cooler opens! Pour cold drinks to freeze patience for 10s (+1♥).');
    chips.push({ kind: 'FEATURE', label: 'Drink Cooler (10s Chill)' });
  } else if (n === ARCHETYPE_RULES.NERD.unlockLevel) {
    highlights.push('Nerds visit the bistro — super patient, but unanswered Phone rings cost them 2♥!');
    chips.push({ kind: 'CHARACTER', label: 'Nerds (-2♥ Noise)' });
  } else if (n === CRITIC_UNLOCK_SHIFT) {
    highlights.push('Food Critics arrive! Clear past mistakes at their table for 2× Tips.');
    chips.push({ kind: 'CHARACTER', label: 'Food Critics (2× Tips)' });
  } else if (n === getShiftNumber(3, 1)) {
    highlights.push('Sunny Yellow tables open across the dining room!');
    chips.push({ kind: 'FEATURE', label: 'Yellow Tables' });
  } else if (n === STATION_UNLOCK_SHIFTS.podium) {
    highlights.push('Use the Host Podium anytime the door queue gets long to calm waiting guests!');
    chips.push({ kind: 'FEATURE', label: 'Host Podium' });
  } else if (n === ARCHETYPE_RULES.BUSINESSMAN.unlockLevel) {
    highlights.push('Businessmen join (+25% Tips, mistakes cost 1♥) alongside roomy 6-seat tables!');
    chips.push({ kind: 'CHARACTER', label: 'Businessmen (+25%)' });
    chips.push({ kind: 'FLOOR', label: '6-Seat Tables' });
  } else if (n === ARCHETYPE_RULES.BUSINESS_WOMAN.unlockLevel) {
    highlights.push('Business Women stop by — fast readers & eaters who move at a brisk pace!');
    chips.push({ kind: 'CHARACTER', label: 'Business Women' });
  } else if (n === STATION_UNLOCK_SHIFTS.vinylPlayer) {
    highlights.push('Acoustic Vinyl Player ready! Spin a record (2× per shift) to block phone noise & ease patience.');
    chips.push({ kind: 'FEATURE', label: 'Acoustic Vinyl' });
  } else if (n === STATION_UNLOCK_SHIFTS.dessertStand) {
    highlights.push('Sweet Dessert Stand, Purple tables, and photo-loving Tourists arrive!');
    chips.push({ kind: 'FEATURE', label: 'Dessert Stand' });
    chips.push({ kind: 'CHARACTER', label: 'Tourists' });
  } else if (n === ARCHETYPE_RULES.ARTIST.unlockLevel) {
    highlights.push('Artists arrive! Seat them on an empty or contrasting-color chair for full bonus rewards.');
    chips.push({ kind: 'CHARACTER', label: 'Artists (Contrast)' });
  } else if (n === STYLIST_UNLOCK_SHIFT) {
    highlights.push('Drag the Bistro Stylist onto an empty table — she drapes cloth & candles for +25% patience!');
    chips.push({ kind: 'FEATURE', label: 'Bistro Stylist' });
    chips.push({ kind: 'FLOOR', label: 'Pre-Colored Chairs' });
  } else if (n === ARCHETYPE_RULES.COUPLE.unlockLevel) {
    highlights.push('Date-Night Couples arrive! Decorated candle tables boost their patience +25% (plain -25%).');
    chips.push({ kind: 'CHARACTER', label: 'Couples' });
  } else if (n === STATION_UNLOCK_SHIFTS.tapasStand) {
    highlights.push('Savory Tapas Stand opens — serve appetizers to craving guests before their main meal!');
    chips.push({ kind: 'FEATURE', label: 'Pre-Meal Tapas' });
  } else if (n === getShiftNumber(7, 1)) {
    highlights.push('Green tables open across the floor — keep chaining matching seat colors!');
    chips.push({ kind: 'FEATURE', label: 'Green Tables' });
  } else if (world.worldNumber === 9 && shiftInWorld === 2) {
    highlights.push('Counter Bar seating opens! Slide multiple parties along the shared tapas bar.');
    chips.push({ kind: 'FLOOR', label: 'Counter Bar' });
  } else if (world.worldNumber === 11 && shiftInWorld === 2) {
    highlights.push('Harbor Scenic Edge seats open — Tourists, Couples & Critics love the view (+1♥ & +18% Tips)!');
    chips.push({ kind: 'FLOOR', label: 'Scenic Harbor Seats' });
  } else if (world.worldNumber === 11 && shiftInWorld === 3) {
    highlights.push('Harbor Patio opens! Crank the retractable awning whenever coastal rain rolls in.');
    chips.push({ kind: 'FEATURE', label: 'Patio Awning' });
  } else if (world.worldNumber === 12 && shiftInWorld === 2) {
    highlights.push('Plush Velvet Booths open — luxury +30% patience & +20% tips with fixed booth colors.');
    chips.push({ kind: 'FLOOR', label: 'Plush Booths' });
  } else if (shiftInWorld === 17) {
    highlights.push('Pre-colored chairs activate for Acts 3–4 — match or remix seat colors smartly!');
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
    const isMidBoss = isMidWorldBoss(n);
    chips.push({
      kind: 'LESSON',
      label: isMidBoss ? `W${world.worldNumber} Mid-Boss` : `W${world.worldNumber} Boss Review`,
    });
    if (highlights.length === 0) {
      highlights.push(
        isMidBoss
          ? `Mid-world checkpoint! Acts 1–2 recipes and vocabulary team up for a lively service.`
          : `${world.title} Boss service! Everything from this world is on the menu tonight.`
      );
    }
  } else if (level.type === 'Review') {
    if (shiftInWorld >= 30) {
      chips.push({ kind: 'LESSON', label: 'SRS Gauntlet' });
      if (highlights.length === 0) {
        highlights.push('Final memory gauntlet before Rush & Boss — overdue words across all worlds return!');
      }
    } else if (shiftInWorld >= 24) {
      chips.push({ kind: 'LESSON', label: 'Global Recall' });
      if (highlights.length === 0) {
        highlights.push(`Global recall shift! Classic words from earlier worlds return alongside today's menu.`);
      }
    } else if (shiftInWorld >= 15) {
      chips.push({ kind: 'LESSON', label: 'Act 1–2 SRS' });
      if (highlights.length === 0) {
        highlights.push('Mid-world memory check! Refresh tricky Act 1–2 words and recent worlds before Mid-Boss.');
      }
    } else {
      chips.push({ kind: 'LESSON', label: 'Act 1 SRS' });
      if (highlights.length === 0) {
        highlights.push('Quick memory checkpoint! Current-world words mix with due favorites from recent shifts.');
      }
    }
  } else if (level.type === 'Message') {
    chips.push({ kind: 'LESSON', label: 'Mini-Note Tickets' });
    if (highlights.length === 0) {
      highlights.push(`Guests are ordering with multi-blank ${courseMeta.label} notes — fill every blank carefully!`);
    }
  } else if (level.type === 'Rush') {
    chips.push({ kind: 'LESSON', label: 'Double Rush Wave' });
    if (highlights.length === 0) {
      highlights.push('Peak rush waves inbound! Keep drinks flowing and seat matching colors fast.');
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

  const cleanTitle = level.title.replace(/^Shift \d+\s*·\s*/i, '');

  return {
    badge: `World ${world.worldNumber} · Shift ${n}`,
    headline: cleanTitle,
    speech: highlights[0],
    chips: chips.slice(0, 3),
    proceedLabel,
  };
}
