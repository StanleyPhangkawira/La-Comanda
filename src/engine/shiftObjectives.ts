import { getLevelInWorld, getWorldForLevel } from '../data/curriculum/worldScale';
import {
  CustomPracticeSession,
  LevelConfig,
  ShiftObjectiveDef,
  ShiftObjectiveKind,
  ShiftObjectiveState,
  ShiftQuestEventDelta,
  StarDifficulty,
} from '../types/game';
import { IN_LEVEL_UPGRADE_UNLOCK_SHIFTS } from './inLevelUpgrades';
import { getTableLayoutForLevel } from './progression/shiftTableLayouts';
import {
  STATION_UNLOCK_SHIFTS,
  hasCounterBarForLevel,
  hasStylistForLevel,
} from './worldMechanics';

/**
 * Quiet campaign shift slots (Vocab/Grammar shifts with no major station/guest/boss intro)
 * selected to feature an optional-style skill challenge required for shift victory.
 */
const QUIET_OBJECTIVE_SLOTS = new Set<number>([7, 10, 13, 19, 26]);

export function hasShiftObjectiveOnLevel(
  level: LevelConfig,
  customSession: CustomPracticeSession | null
): boolean {
  return getShiftObjectiveForLevel(level, 1, customSession) !== null;
}

/**
 * Returns a deterministic, skill-only In-Level Shift Objective for selected quiet
 * campaign shifts across Worlds 1–12, guaranteed mathematically feasible across 1★–3★.
 */
export function getShiftObjectiveForLevel(
  level: LevelConfig,
  difficulty: StarDifficulty,
  customSession: CustomPracticeSession | null
): ShiftObjectiveDef | null {
  if (customSession) return null;
  if (level.type !== 'Vocab' && level.type !== 'Grammar') return null;

  const levelInWorld = getLevelInWorld(level.levelNumber);
  if (!QUIET_OBJECTIVE_SLOTS.has(levelInWorld)) return null;

  const worldNumber = getWorldForLevel(level.levelNumber);
  const candidates: ShiftObjectiveKind[] = ['COLOR_MATCH', 'SATISFIED', 'SMARTY', 'CHAIN_MASTER', 'FLAWLESS_HOST'];

  if (level.levelNumber >= STATION_UNLOCK_SHIFTS.drinkCooler) {
    candidates.push('HYDRATED');
  }
  if (hasStylistForLevel(level.levelNumber, false)) {
    candidates.push('FANCY');
  }
  if (level.levelNumber >= IN_LEVEL_UPGRADE_UNLOCK_SHIFTS.drinkCooler && difficulty >= 2) {
    candidates.push('BIG_SPENDER');
  }

  const filtered = hasCounterBarForLevel(level.levelNumber, false)
    ? candidates.filter((k) => k !== 'COLOR_MATCH')
    : candidates;

  // Deterministic spread across slots & worlds so players see varied skill goals
  const hash = (worldNumber * 17 + levelInWorld * 7) % filtered.length;
  const kind = filtered[hash];

  const orders = Math.max(6, level.targetOrders || 8);
  const diffBoost = difficulty === 3 ? 2 : difficulty === 2 ? 1 : 0;

  let target = 1;
  switch (kind) {
    case 'COLOR_MATCH': {
      const cap = Math.max(4, Math.floor(orders * 0.8));
      target = Math.min(cap, Math.max(4, Math.floor(orders * 0.55) + diffBoost));
      break;
    }
    case 'HYDRATED': {
      const cap = Math.max(3, Math.floor(orders * 0.65));
      target = Math.min(cap, Math.max(3, Math.floor(orders * 0.4) + diffBoost));
      break;
    }
    case 'SATISFIED': {
      const cap = Math.max(4, Math.floor(orders * 0.75));
      target = Math.min(cap, Math.max(4, Math.floor(orders * 0.5) + diffBoost));
      break;
    }
    case 'FANCY': {
      target = 1;
      break;
    }
    case 'SMARTY': {
      target = Math.min(orders, 5 + diffBoost);
      break;
    }
    case 'CHAIN_MASTER': {
      const tableCap = Math.max(3, Math.min(5, getTableLayoutForLevel(level, null).length + (difficulty === 3 ? 1 : 0)));
      target = Math.min(tableCap, difficulty === 3 ? 5 : difficulty === 2 ? 4 : 3);
      break;
    }
    case 'FLAWLESS_HOST': {
      target = 1;
      break;
    }
    case 'BIG_SPENDER': {
      target = difficulty === 3 ? 5 : 4;
      break;
    }
  }

  const cashBonus = 110 + difficulty * 45 + worldNumber * 15;
  return { kind, target, cashBonus };
}

export function createInitialShiftObjectiveState(
  def: ShiftObjectiveDef | null
): ShiftObjectiveState | null {
  if (!def) return null;
  return {
    def,
    progress: 0,
    completed: false,
    failed: false,
    bonusAwarded: false,
  };
}

export interface ShiftObjectiveLiveContext {
  angryDepartures: number;
  unlockedTableCount: number;
  decoratedUnlockedTableCount: number;
  actionChainCount?: number;
}

export function applyShiftObjectiveDelta(
  prev: ShiftObjectiveState | null,
  delta: ShiftQuestEventDelta,
  answerOutcome: 'CORRECT' | 'WRONG' | null,
  live: ShiftObjectiveLiveContext
): ShiftObjectiveState | null {
  if (!prev) return null;
  if (prev.failed) return prev;

  const { def } = prev;
  let nextProgress = prev.progress;
  let completed: boolean = prev.completed;
  let failed: boolean = prev.failed;

  switch (def.kind) {
    case 'COLOR_MATCH':
      nextProgress = Math.min(def.target, prev.progress + (delta.colorMatches ?? 0));
      completed = nextProgress >= def.target;
      break;
    case 'HYDRATED':
      nextProgress = Math.min(def.target, prev.progress + (delta.drinksServed ?? 0));
      completed = nextProgress >= def.target;
      break;
    case 'SATISFIED':
      nextProgress = Math.min(def.target, prev.progress + (delta.satisfiedParties ?? 0));
      completed = nextProgress >= def.target;
      break;
    case 'CHAIN_MASTER':
      if (!completed) {
        const curChain = live.actionChainCount ?? 0;
        nextProgress = curChain >= 2 ? Math.min(def.target, curChain) : 0;
        completed = nextProgress >= def.target;
      }
      break;
    case 'BIG_SPENDER':
      nextProgress = Math.min(def.target, prev.progress + (delta.upgradesBought ?? 0));
      completed = nextProgress >= def.target;
      break;
    case 'SMARTY':
      if (!completed) {
        if (answerOutcome === 'CORRECT') {
          nextProgress = Math.min(def.target, prev.progress + 1);
          completed = nextProgress >= def.target;
        } else if (answerOutcome === 'WRONG') {
          nextProgress = 0;
        }
      }
      break;
    case 'FANCY': {
      const total = Math.max(1, live.unlockedTableCount);
      const decorated = Math.min(total, Math.max(0, live.decoratedUnlockedTableCount));
      const allDecorated = decorated >= total;
      // Store ratio-scaled progress when target === 1 or update target dynamically? Wait:
      // keep def.target static (100%) or track count when unlocked changes; using percentage (0..100)
      // would change target label, so track `decorated` and check `allDecorated`!
      nextProgress = decorated;
      completed = allDecorated;
      if (completed && prev.def.target !== total) {
        return {
          ...prev,
          def: { ...def, target: total },
          progress: decorated,
          completed: true,
        };
      }
      if (prev.def.target !== total) {
        return {
          ...prev,
          def: { ...def, target: total },
          progress: decorated,
          completed: allDecorated,
        };
      }
      break;
    }
    case 'FLAWLESS_HOST':
      if (live.angryDepartures > 0) {
        failed = true;
        completed = false;
        nextProgress = 0;
      } else {
        nextProgress = 1;
      }
      break;
  }

  if (
    nextProgress === prev.progress &&
    completed === prev.completed &&
    failed === prev.failed
  ) {
    return prev;
  }

  return {
    ...prev,
    progress: nextProgress,
    completed,
    failed,
  };
}

export function finalizeShiftObjectiveOnShiftEnd(
  state: ShiftObjectiveState | null,
  angryDepartures: number
): { passed: boolean; nextState: ShiftObjectiveState | null } {
  if (!state) return { passed: true, nextState: null };

  if (state.def.kind === 'FLAWLESS_HOST') {
    const passed = angryDepartures === 0 && !state.failed;
    return {
      passed,
      nextState: {
        ...state,
        progress: passed ? 1 : 0,
        completed: passed,
        failed: !passed,
      },
    };
  }

  return {
    passed: state.completed && !state.failed,
    nextState: state.completed ? state : { ...state, failed: true },
  };
}
