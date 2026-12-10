export type ShiftObjectiveKind =
  | 'COLOR_MATCH'
  | 'HYDRATED'
  | 'SATISFIED'
  | 'FANCY'
  | 'SMARTY'
  | 'CHAIN_MASTER'
  | 'FLAWLESS_HOST'
  | 'BIG_SPENDER';

export interface ShiftObjectiveDef {
  kind: ShiftObjectiveKind;
  target: number;
  cashBonus: number;
}

export interface ShiftObjectiveState {
  def: ShiftObjectiveDef;
  progress: number;
  completed: boolean;
  failed: boolean;
  bonusAwarded: boolean;
}

export type QuestCategory = 'CYCLING' | 'DAILY' | 'WEEKLY';

export type QuestMetricKind =
  | 'COLOR_MATCH'
  | 'HYDRATED'
  | 'SATISFIED'
  | 'BUS_TABLES'
  | 'TAKEOUT_SERVED'
  | 'TREATS_SERVED'
  | 'CHAIN_MASTER'
  | 'SMARTY_ANSWERS'
  | 'UPGRADES_BOUGHT'
  | 'COMPLETE_WORLD_LEVELS'
  | 'COMPLETE_LEVEL_3STAR'
  | 'COMPLETE_LEVEL_NO_MISTAKE'
  | 'SHIFTS_CLEARED';

export interface QuestInstance {
  id: string;
  category: QuestCategory;
  metric: QuestMetricKind;
  target: number;
  progress: number;
  diamondReward: number;
  claimed: boolean;
  targetWorld?: number;
  targetLevel?: number;
}

export interface DailyStreakState {
  currentStreak: number;
  bestStreak: number;
  lastCompletedDay: string | null;
  claimedMilestones: number[];
  shieldUsedOnDay: string | null;
}

export interface QuestsProgressState {
  cycling: QuestInstance[];
  daily: QuestInstance[];
  dailyDate: string;
  dailyBonusClaimed: boolean;
  weekly: QuestInstance | null;
  weeklyWeekKey: string;
  streak: DailyStreakState;
  lastFreeRefreshAt: number;
  seedCounter: number;
}

export type BoosterId = 'calm_bell' | 'opening_capital' | 'streak_shield';

export type QolUnlockId = 'extra_quest_slot' | 'fast_quest_refresh';

export type TipJarSkinId =
  | 'classic_glass'
  | 'crystal_prism'
  | 'ceramic_piggy'
  | 'golden_amphora';

export type WorkerOutfitId =
  | 'classic'
  | 'royal_gold'
  | 'matcha_cafe'
  | 'midnight_tux';

export interface CosmeticsProgressState {
  ownedTipJarSkins: TipJarSkinId[];
  equippedTipJarSkin: TipJarSkinId;
  ownedWorkerOutfits: WorkerOutfitId[];
  equippedWorkerOutfit: WorkerOutfitId;
}

export interface ShiftQuestEventDelta {
  colorMatches?: number;
  drinksServed?: number;
  satisfiedParties?: number;
  tablesBussed?: number;
  takeoutsServed?: number;
  treatsServed?: number;
  chainsTriggered?: number;
  correctAnswers?: number;
  upgradesBought?: number;
}

export interface ShiftVictoryQuestInfo {
  levelNumber: number;
  worldNumber: number;
  difficulty: 1 | 2 | 3;
  zeroMistakes: boolean;
}
