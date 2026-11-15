import React from 'react';
import { BistroUpgradeId, PlayerProgressState } from '../types/game';
import { BISTRO_UPGRADES } from '../utils/progressStorage';
import { soundFX } from '../utils/sound';
import { Coins, Sparkles, X, Check } from 'lucide-react';

interface BistroShopModalProps {
  progress: PlayerProgressState;
  onPurchaseUpgrade: (upgradeId: BistroUpgradeId) => void;
  onClose: () => void;
}

export const BistroShopModal: React.FC<BistroShopModalProps> = ({
  progress,
  onPurchaseUpgrade,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="max-w-3xl w-full max-h-[90vh] cozy-slab-plum rounded-[32px] p-3 flex flex-col animate-customer-pop">
        <div className="cozy-slab-cream rounded-[24px] p-6 text-[#2A1824] flex flex-col gap-5 overflow-y-auto">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b-2 border-dashed border-[#DFCEB2] pb-4">
            <div>
              <div className="text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                Bistro Equipment & Staff Perks
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#2A1824] mt-0.5">
                Bistro Upgrade Shop
              </h2>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="px-4 py-2 rounded-2xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.85)] flex items-center gap-2 font-mono font-extrabold text-base text-[#78350F] tabular-nums">
                <Coins className="w-4 h-4 text-[#B45309]" />
                <span>{progress.tips.toLocaleString()} Tips</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiBack();
                  onClose();
                }}
                className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_4px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] active:shadow-[0_2px_0_#BEA986] flex items-center justify-center cursor-pointer transition-all"
                aria-label="Close Bistro Shop"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Upgrade Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {BISTRO_UPGRADES.map((spec) => {
              const currentLevel = progress.upgrades[spec.id] || 0;
              const isMaxed = currentLevel >= spec.maxLevel;
              const nextCost = isMaxed ? 0 : spec.costs[currentLevel];
              const canAfford = !isMaxed && progress.tips >= nextCost;
              const nextEffect = isMaxed
                ? spec.effectLabels[spec.maxLevel - 1]
                : spec.effectLabels[currentLevel];

              return (
                <div
                  key={spec.id}
                  className="rounded-2xl p-4 bg-gradient-to-b from-[#FFFDF7] to-[#F7EFE0] shadow-[0_5px_0_#C9B390,inset_0_2px_0_rgba(255,255,255,0.9)] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-lg text-[#2A1824] leading-tight">
                        {spec.name}
                      </h3>
                      <div className="flex items-center gap-1.5 shrink-0" aria-label={`Level ${currentLevel} of ${spec.maxLevel}`}>
                        {[1, 2, 3].map((pip) => (
                          <span
                            key={pip}
                            className={`w-3.5 h-3.5 rounded-full ${
                              currentLevel >= pip
                                ? 'bg-gradient-to-b from-[#4FD1B8] to-[#2E856E] shadow-[0_2px_0_#17473B,inset_0_1px_0_rgba(255,255,255,0.6)]'
                                : 'bg-[#E5D7C0] shadow-[inset_0_1.5px_2px_rgba(42,24,36,0.2)]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-xs font-semibold text-[#5E3E4D] leading-relaxed">
                      {spec.description}
                    </p>

                    <div className="text-xs font-mono font-bold text-[#2E856E] flex items-center gap-1.5 pt-1">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{isMaxed ? `Maxed: ${nextEffect}` : `Next: ${nextEffect}`}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isMaxed || !canAfford}
                    onClick={() => {
                      soundFX.playCashTip();
                      onPurchaseUpgrade(spec.id);
                    }}
                    className={`w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm transition-all flex items-center justify-center gap-2 whitespace-nowrap ${
                      isMaxed
                        ? 'bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] text-[#143D33] shadow-[0_3px_0_#78C8BE,inset_0_1.5px_0_rgba(255,255,255,0.85)] cursor-default'
                        : canAfford
                        ? 'bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#EA9A35] hover:brightness-105 text-[#2A1824] shadow-[0_5px_0_#9A571A,inset_0_2px_0_rgba(255,255,255,0.65)] active:translate-y-[3px] active:shadow-[0_2px_0_#9A571A] cursor-pointer'
                        : 'bg-[#EDE1CC] text-[#8C6275] shadow-[0_3px_0_#C9B696] opacity-75 cursor-not-allowed'
                    }`}
                  >
                    {isMaxed ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Max Level</span>
                      </>
                    ) : (
                      <>
                        <Coins className="w-4 h-4" />
                        <span>
                          Upgrade Lv.{currentLevel + 1} · {nextCost} Tips
                        </span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
