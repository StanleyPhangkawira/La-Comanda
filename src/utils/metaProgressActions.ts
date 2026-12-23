import {
  applyQuestEvents,
  claimQuestReward,
  refreshSingleCyclingQuest,
  syncQuestsCalendarAndSlots,
} from '../engine/questsEngine';
import {
  BoosterId,
  PlayerProgressState,
  QolUnlockId,
  ShiftQuestEventDelta,
  ShiftVictoryQuestInfo,
  TipJarSkinId,
  WorkerOutfitId,
} from '../types/game';
import {
  BOOSTER_CATALOG,
  QOL_UNLOCK_CATALOG,
  REVEAL_TOKEN_PACKS,
  TIP_JAR_SKINS,
  WORKER_OUTFIT_SKINS,
} from './diamondShopCatalog';
import { saveProgressState } from './progressStorage';

export function buyRevealTokenPack(
  prev: PlayerProgressState,
  packId: 'token_1' | 'token_5'
): PlayerProgressState {
  const pack = REVEAL_TOKEN_PACKS.find((p) => p.id === packId);
  if (!pack || prev.diamonds < pack.cost) return prev;
  const next: PlayerProgressState = {
    ...prev,
    diamonds: prev.diamonds - pack.cost,
    revealTokens: prev.revealTokens + pack.qty,
  };
  saveProgressState(next);
  return next;
}

export function spendRevealToken(prev: PlayerProgressState): PlayerProgressState {
  if (prev.revealTokens <= 0) return prev;
  const next: PlayerProgressState = {
    ...prev,
    revealTokens: prev.revealTokens - 1,
  };
  saveProgressState(next);
  return next;
}

export function buyBooster(
  prev: PlayerProgressState,
  boosterId: BoosterId
): PlayerProgressState {
  const spec = BOOSTER_CATALOG.find((b) => b.id === boosterId);
  if (!spec || prev.diamonds < spec.cost) return prev;
  const next: PlayerProgressState = {
    ...prev,
    diamonds: prev.diamonds - spec.cost,
    boosters: {
      ...prev.boosters,
      [boosterId]: (prev.boosters[boosterId] || 0) + 1,
    },
  };
  saveProgressState(next);
  return next;
}

export function setOpeningCapitalActive(
  prev: PlayerProgressState,
  active: boolean
): PlayerProgressState {
  const nextActive = active && prev.boosters.opening_capital > 0;
  if (prev.activeOpeningCapital === nextActive) return prev;
  const next: PlayerProgressState = { ...prev, activeOpeningCapital: nextActive };
  saveProgressState(next);
  return next;
}

export function consumeOpeningCapital(prev: PlayerProgressState): PlayerProgressState {
  if (prev.boosters.opening_capital <= 0) return prev;
  const remaining = prev.boosters.opening_capital - 1;
  const next: PlayerProgressState = {
    ...prev,
    boosters: { ...prev.boosters, opening_capital: remaining },
    activeOpeningCapital: remaining > 0 ? prev.activeOpeningCapital : false,
  };
  saveProgressState(next);
  return next;
}

export function consumeCalmBell(prev: PlayerProgressState): PlayerProgressState {
  if (prev.boosters.calm_bell <= 0) return prev;
  const next: PlayerProgressState = {
    ...prev,
    boosters: { ...prev.boosters, calm_bell: prev.boosters.calm_bell - 1 },
  };
  saveProgressState(next);
  return next;
}

export function buyQolUnlock(
  prev: PlayerProgressState,
  unlockId: QolUnlockId,
  nowMs: number = Date.now()
): PlayerProgressState {
  const spec = QOL_UNLOCK_CATALOG.find((u) => u.id === unlockId);
  if (!spec || prev.qolUnlocks[unlockId] || prev.diamonds < spec.cost) return prev;
  const nextQol = { ...prev.qolUnlocks, [unlockId]: true };
  const synced = syncQuestsCalendarAndSlots(
    prev.quests,
    prev.starsByShift,
    nextQol,
    prev.boosters,
    nowMs
  );
  const next: PlayerProgressState = {
    ...prev,
    diamonds: prev.diamonds - spec.cost,
    qolUnlocks: nextQol,
    quests: synced.quests,
    boosters: synced.boosters,
  };
  saveProgressState(next);
  return next;
}

export function buyOrEquipTipJarSkin(
  prev: PlayerProgressState,
  skinId: TipJarSkinId
): PlayerProgressState {
  const spec = TIP_JAR_SKINS.find((s) => s.id === skinId);
  if (!spec) return prev;
  const owned = prev.cosmetics.ownedTipJarSkins.includes(skinId);
  if (owned) {
    if (prev.cosmetics.equippedTipJarSkin === skinId) return prev;
    const next: PlayerProgressState = {
      ...prev,
      cosmetics: { ...prev.cosmetics, equippedTipJarSkin: skinId },
    };
    saveProgressState(next);
    return next;
  }
  if (prev.diamonds < spec.cost) return prev;
  const next: PlayerProgressState = {
    ...prev,
    diamonds: prev.diamonds - spec.cost,
    cosmetics: {
      ...prev.cosmetics,
      ownedTipJarSkins: [...prev.cosmetics.ownedTipJarSkins, skinId],
      equippedTipJarSkin: skinId,
    },
  };
  saveProgressState(next);
  return next;
}

export function buyOrEquipWorkerOutfit(
  prev: PlayerProgressState,
  outfitId: WorkerOutfitId
): PlayerProgressState {
  const spec = WORKER_OUTFIT_SKINS.find((o) => o.id === outfitId);
  if (!spec) return prev;
  const owned = prev.cosmetics.ownedWorkerOutfits.includes(outfitId);
  if (owned) {
    if (prev.cosmetics.equippedWorkerOutfit === outfitId) return prev;
    const next: PlayerProgressState = {
      ...prev,
      cosmetics: { ...prev.cosmetics, equippedWorkerOutfit: outfitId },
    };
    saveProgressState(next);
    return next;
  }
  if (prev.diamonds < spec.cost) return prev;
  const next: PlayerProgressState = {
    ...prev,
    diamonds: prev.diamonds - spec.cost,
    cosmetics: {
      ...prev.cosmetics,
      ownedWorkerOutfits: [...prev.cosmetics.ownedWorkerOutfits, outfitId],
      equippedWorkerOutfit: outfitId,
    },
  };
  saveProgressState(next);
  return next;
}

export function applyShiftEventsToQuests(
  prev: PlayerProgressState,
  delta: ShiftQuestEventDelta,
  victory?: ShiftVictoryQuestInfo,
  nowMs: number = Date.now()
): PlayerProgressState {
  const synced = syncQuestsCalendarAndSlots(
    prev.quests,
    prev.starsByShift,
    prev.qolUnlocks,
    prev.boosters,
    nowMs
  );
  const updatedQuests = applyQuestEvents(synced.quests, delta, victory);
  if (!synced.changed && updatedQuests === prev.quests) return prev;
  const next: PlayerProgressState = {
    ...prev,
    boosters: synced.boosters,
    quests: updatedQuests,
  };
  // Flush synchronously on shift victory/clear; coalesce mid-shift incremental quest ticks
  saveProgressState(next, undefined, { immediate: Boolean(victory) });
  return next;
}

export function claimQuestAndSave(
  prev: PlayerProgressState,
  questId: string,
  nowMs: number = Date.now()
): PlayerProgressState {
  const next = claimQuestReward(prev, questId, nowMs);
  if (next === prev) return prev;
  saveProgressState(next);
  return next;
}

export function refreshCyclingQuestAndSave(
  prev: PlayerProgressState,
  questId: string,
  nowMs: number = Date.now()
): PlayerProgressState {
  const next = refreshSingleCyclingQuest(prev, questId, nowMs);
  if (next === prev) return prev;
  saveProgressState(next);
  return next;
}

export function syncDailyWeeklyQuestsAndSave(
  prev: PlayerProgressState,
  nowMs: number = Date.now()
): PlayerProgressState {
  const synced = syncQuestsCalendarAndSlots(
    prev.quests,
    prev.starsByShift,
    prev.qolUnlocks,
    prev.boosters,
    nowMs
  );
  if (!synced.changed) return prev;
  const next: PlayerProgressState = {
    ...prev,
    boosters: synced.boosters,
    quests: synced.quests,
  };
  saveProgressState(next);
  return next;
}
