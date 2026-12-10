import React, { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  Calendar,
  Check,
  CupSoda,
  Flame,
  Gem,
  Heart,
  Link2,
  Palette,
  Phone,
  RefreshCw,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Utensils,
  X,
} from 'lucide-react';
import {
  DAILY_ALL_CLEAR_BONUS_DIAMONDS,
  STREAK_MILESTONES,
  canFreeRefreshQuests,
  getRefreshCooldownRemainingMs,
} from '../engine/questsEngine';
import { PlayerProgressState, QuestInstance, QuestMetricKind } from '../types/game';
import {
  claimQuestAndSave,
  refreshCyclingQuestAndSave,
  syncDailyWeeklyQuestsAndSave,
} from '../utils/progressStorage';
import { soundFX } from '../utils/sound';

interface QuestsModalProps {
  isOpen: boolean;
  progress: PlayerProgressState;
  onUpdateProgress: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
  onClose: () => void;
}

function formatQuestTitle(q: QuestInstance): { title: string; detail: string; badge?: string } {
  switch (q.metric) {
    case 'COLOR_MATCH':
      return {
        title: `Match ${q.target} Chairs`,
        detail: 'Seat guests on chairs that match their shirt color.',
      };
    case 'HYDRATED':
      return {
        title: `Serve ${q.target} Drinks`,
        detail: 'Serve cold drinks from the Cooler to waiting or seated guests.',
      };
    case 'SATISFIED':
      return {
        title: `${q.target} 5♥ Parties`,
        detail: 'Have seated parties finish dining and pay with all 5 hearts.',
      };
    case 'BUS_TABLES':
      return {
        title: `Bus ${q.target} Tables`,
        detail: 'Clean dirty dishes after guests pay and leave.',
      };
    case 'TAKEOUT_SERVED':
      return {
        title: `${q.target} Phone Orders`,
        detail: 'Answer ringing phone calls and send packed orders out.',
      };
    case 'TREATS_SERVED':
      return {
        title: `${q.target} Desserts / Tapas`,
        detail: 'Deliver pre-meal tapas plates or post-meal dessert cravings.',
      };
    case 'CHAIN_MASTER':
      return {
        title: `${q.target} Action Chains`,
        detail: 'Perform 2+ identical server actions in a row (Order, Serve, or Bus).',
      };
    case 'SMARTY_ANSWERS':
      return {
        title: `${q.target} Right Answers`,
        detail: 'Answer Spanish prompts correctly on order tickets or phone orders.',
      };
    case 'UPGRADES_BOUGHT':
      return {
        title: `${q.target} Station Upgrades`,
        detail: 'Unlock locked tables, pass slots, or buy speed/cooldown upgrades in-shift.',
      };
    case 'SHIFTS_CLEARED':
      return {
        title: `Clear ${q.target} Shifts`,
        detail: 'Complete any campaign shifts at the goal or expert target.',
      };
    case 'COMPLETE_WORLD_LEVELS':
      return {
        title: `Clear ${q.target} in World ${q.targetWorld ?? 1}`,
        detail: `Win any shifts inside World ${q.targetWorld ?? 1}.`,
        badge: `W${q.targetWorld ?? 1}`,
      };
    case 'COMPLETE_LEVEL_3STAR':
      return {
        title: `Shift ${q.targetLevel ?? 1} on 3★`,
        detail: `Clear Shift ${q.targetLevel ?? 1} on 3★ Rush pace difficulty.`,
        badge: `3★`,
      };
    case 'COMPLETE_LEVEL_NO_MISTAKE':
      return {
        title: `Shift ${q.targetLevel ?? 1} Flawless`,
        detail: `Win Shift ${q.targetLevel ?? 1} with zero wrong ticket answers.`,
        badge: `0✕`,
      };
  }
}

const QuestMetricIcon: React.FC<{ metric: QuestMetricKind }> = ({ metric }) => {
  const cls = 'w-4 h-4';
  switch (metric) {
    case 'COLOR_MATCH': return <Palette className={cls} />;
    case 'HYDRATED': return <CupSoda className={cls} />;
    case 'SATISFIED': return <Heart className={`${cls} fill-current`} />;
    case 'BUS_TABLES': return <Utensils className={cls} />;
    case 'TAKEOUT_SERVED': return <Phone className={cls} />;
    case 'TREATS_SERVED': return <Sparkles className={cls} />;
    case 'CHAIN_MASTER': return <Link2 className={cls} />;
    case 'SMARTY_ANSWERS': return <Flame className={cls} />;
    case 'UPGRADES_BOUGHT': return <ArrowUpCircle className={cls} />;
    case 'COMPLETE_LEVEL_3STAR': return <Star className={`${cls} fill-current`} />;
    case 'COMPLETE_LEVEL_NO_MISTAKE': return <Shield className={cls} />;
    default: return <Trophy className={cls} />;
  }
};

function formatCountdown(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const QuestsModal: React.FC<QuestsModalProps> = ({
  isOpen,
  progress,
  onUpdateProgress,
  onClose,
}) => {
  const [tab, setTab] = useState<'CYCLING' | 'DAILY' | 'WEEKLY'>('CYCLING');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!isOpen) return;
    setNowMs(Date.now());
    onUpdateProgress((prev) => syncDailyWeeklyQuestsAndSave(prev, Date.now()));
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen, onUpdateProgress]);

  if (!isOpen) return null;

  const { quests, qolUnlocks, boosters } = progress;
  const canRefresh = canFreeRefreshQuests(quests, qolUnlocks, nowMs);
  const cooldownMs = getRefreshCooldownRemainingMs(quests, qolUnlocks, nowMs);

  const countClaimable = (list: QuestInstance[]) =>
    list.filter((q) => !q.claimed && q.progress >= q.target).length;
  const cyclingReady = countClaimable(quests.cycling);
  const dailyReady = countClaimable(quests.daily);
  const weeklyReady = quests.weekly && !quests.weekly.claimed && quests.weekly.progress >= quests.weekly.target ? 1 : 0;

  const renderQuestCard = (q: QuestInstance, allowRefresh: boolean) => {
    const info = formatQuestTitle(q);
    const pct = Math.max(0, Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100)));
    const ready = !q.claimed && q.progress >= q.target;

    return (
      <div
        key={q.id}
        className={`rounded-2xl p-2.5 sm:p-3 border transition-all flex items-center justify-between gap-2.5 ${
          q.claimed
            ? 'bg-[#E9DFCD]/70 border-[#CBB89A] opacity-70'
            : ready
            ? 'bg-gradient-to-b from-[#E7F8F3] to-[#D1F2E8] border-[#34D399] shadow-[0_3px_0_#2E856E]'
            : 'bg-[#FFFDF7] border-[#DFCEB2] shadow-[0_2px_0_#CBB89A]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 ${
              q.claimed
                ? 'bg-[#94A3B8]'
                : ready
                ? 'bg-gradient-to-b from-[#10B981] to-[#059669]'
                : 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7]'
            }`}
          >
            <QuestMetricIcon metric={q.metric} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-xs sm:text-sm text-[#2A1824] truncate">
                {info.title}
              </span>
              {info.badge && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#FDE68A] text-[#78350F] font-mono text-[10px] font-extrabold shrink-0">
                  {info.badge}
                </span>
              )}
            </div>
            <p className="text-[10px] sm:text-[11px] font-medium text-[#694656] leading-snug mt-0.5">
              {info.detail}
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex-1 h-2 rounded-full bg-[#EADEC9] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    ready || q.claimed ? 'bg-[#10B981]' : 'bg-[#0284C7]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="font-mono text-[11px] font-extrabold text-[#5C3A21] tabular-nums shrink-0">
                {q.progress}/{q.target}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {allowRefresh && !q.claimed && !ready && (
            <button
              type="button"
              disabled={!canRefresh}
              onClick={() => {
                soundFX.playUiClick();
                onUpdateProgress((prev) => refreshCyclingQuestAndSave(prev, q.id, Date.now()));
              }}
              title={
                canRefresh
                  ? 'Free Quest Refresh'
                  : `Refresh ready in ${formatCountdown(cooldownMs)}`
              }
              className="px-2 py-1.5 rounded-xl bg-[#F4EBD9] hover:bg-[#FCE59E] text-[#5C3A21] disabled:opacity-45 disabled:cursor-not-allowed font-mono text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-all"
            >
              <RefreshCw className="w-3 h-3" />
              {!canRefresh && <span>{formatCountdown(cooldownMs)}</span>}
            </button>
          )}

          {q.claimed ? (
            <span className="px-2.5 py-1.5 rounded-xl bg-[#D1FAE5] text-[#065F46] font-display font-bold text-xs inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
            </span>
          ) : (
            <button
              type="button"
              disabled={!ready}
              onClick={() => {
                soundFX.playColorSeatMatch();
                onUpdateProgress((prev) => claimQuestAndSave(prev, q.id, Date.now()));
              }}
              className={`px-2.5 py-1.5 rounded-xl font-display font-extrabold text-xs inline-flex items-center gap-1 transition-all cursor-pointer disabled:cursor-default ${
                ready
                  ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] hover:brightness-105 text-white shadow-[0_3px_0_#075985] active:translate-y-[2px]'
                  : 'bg-[#E2F3FA] text-[#0369A1] border border-[#BAE6FD]'
              }`}
            >
              <Gem className="w-3.5 h-3.5" />
              <span>+{q.diamondReward}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 z-50">
      <div className="max-w-lg w-full cozy-slab-plum rounded-[28px] p-2 sm:p-3">
        <div className="cozy-slab-cream rounded-[22px] p-4 sm:p-5 space-y-3.5 max-h-[88dvh] overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#38BDF8] to-[#0284C7] flex items-center justify-center text-white shadow-[0_3px_0_#075985]">
                <Gem className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-[#2A1824] leading-tight">
                  Bistro Quests
                </h3>
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#0284C7]">
                  <span>{progress.diamonds} 💎</span>
                  <span className="text-[#9A571A]">🔥 {quests.streak.currentStreak}d</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onClose();
              }}
              className="w-8 h-8 rounded-xl bg-[#F4EBD9] hover:bg-[#E7D8BE] text-[#3D2432] flex items-center justify-center cursor-pointer"
              aria-label="Close Quests"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 bg-[#EADEC9] p-1 rounded-xl">
            {(
              [
                { id: 'CYCLING', label: 'Cycling', badge: cyclingReady },
                { id: 'DAILY', label: 'Daily', badge: dailyReady },
                { id: 'WEEKLY', label: 'Weekly', badge: weeklyReady },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setTab(item.id);
                }}
                className={`py-1.5 rounded-lg font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#FFFDF7] text-[#2A1824] shadow-[0_2px_0_#C9B696]'
                    : 'text-[#694656] hover:text-[#2A1824]'
                }`}
              >
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span className="w-4 h-4 rounded-full bg-[#10B981] text-white text-[10px] font-mono flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {tab === 'CYCLING' && (
            <div className="space-y-2">
              {quests.cycling.map((q) => renderQuestCard(q, true))}
              <div className="flex items-center justify-between text-[11px] font-display font-bold text-[#694656] px-1 pt-1">
                <span>Slots: {quests.cycling.length}/{qolUnlocks.extra_quest_slot ? 4 : 3}</span>
                <span>
                  Refresh: {canRefresh ? 'Ready' : formatCountdown(cooldownMs)}
                </span>
              </div>
            </div>
          )}

          {tab === 'DAILY' && (
            <div className="space-y-2.5">
              <div className="rounded-2xl p-2.5 bg-gradient-to-r from-[#FFF7ED] to-[#FEF3C7] border border-[#F59E0B]/40 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Flame className="w-5 h-5 text-[#EA580C] fill-current" />
                  <div>
                    <div className="font-display font-bold text-xs text-[#7C2D12]">
                      Daily Streak: {quests.streak.currentStreak}d
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {STREAK_MILESTONES.map((ms) => (
                        <span
                          key={ms.days}
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                            quests.streak.currentStreak >= ms.days
                              ? 'bg-[#10B981] text-white'
                              : 'bg-[#FDE68A] text-[#92400E]'
                          }`}
                        >
                          {ms.days}d +{ms.reward}💎
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end text-[11px] font-mono font-bold">
                  <span className="inline-flex items-center gap-1 text-[#0284C7]">
                    <Shield className="w-3.5 h-3.5" /> {boosters.streak_shield || 0}
                  </span>
                  <span className="text-[#92400E]">
                    All 3: +{DAILY_ALL_CLEAR_BONUS_DIAMONDS}💎
                  </span>
                </div>
              </div>

              {quests.daily.map((q) => renderQuestCard(q, false))}
            </div>
          )}

          {tab === 'WEEKLY' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-display font-bold text-[#694656] px-1">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Week {quests.weeklyWeekKey}
                </span>
                <span className="text-[#0284C7]">Resets Monday</span>
              </div>
              {quests.weekly && renderQuestCard(quests.weekly, false)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
