import React from 'react';
import { BistroUpgradeId, PlayerProgressState } from '../types/game';
import { BISTRO_UPGRADES } from '../utils/progressStorage';
import { soundFX } from '../utils/sound';
import { Coins, Sparkles, X, Check, SlidersHorizontal } from 'lucide-react';

interface BistroShopPanelProps {
  progress: PlayerProgressState;
  onPurchaseUpgrade: (upgradeId: BistroUpgradeId) => void;
  onSetActiveUpgradeLevel: (upgradeId: BistroUpgradeId, level: number) => void;
  embedded?: boolean;
}

export const BistroShopPanel: React.FC<BistroShopPanelProps> = ({
  progress,
  onPurchaseUpgrade,
  onSetActiveUpgradeLevel,
  embedded = false,
}) => {
  return (
    <div
      className={
        embedded
          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 desktop:gap-4'
          : 'flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory gap-2.5 pb-1.5 bistro-scroll-transient desktop:grid desktop:grid-cols-2 desktop:gap-3.5 desktop:overflow-visible desktop:pb-0'
      }
    >
      {BISTRO_UPGRADES.map((spec) => {
        const ownedLevel = Math.max(1, Math.min(spec.maxLevel, progress.upgrades[spec.id] || 1));
        const activeLevel = Math.max(
          1,
          Math.min(ownedLevel, progress.activeUpgrades?.[spec.id] ?? ownedLevel)
        );
        const isMaxed = ownedLevel >= spec.maxLevel;
        const nextCost = isMaxed ? 0 : spec.costs[ownedLevel];
        const canAfford = !isMaxed && progress.tips >= nextCost;
        const activeEffect = spec.effectLabels[activeLevel - 1];
        const nextEffect = isMaxed
          ? spec.effectLabels[spec.maxLevel - 1]
          : spec.effectLabels[ownedLevel];

        return (
          <div
            key={spec.id}
            className={`${
              embedded
                ? 'w-full'
                : 'w-[74vw] max-w-[260px] shrink-0 snap-start desktop:w-auto desktop:max-w-none desktop:shrink'
            } rounded-xl desktop:rounded-2xl p-3 desktop:p-4 bg-gradient-to-b from-[#FFFDF7] to-[#F7EFE0] shadow-[0_4px_0_#C9B390] desktop:shadow-[0_5px_0_#C9B390,inset_0_2px_0_rgba(255,255,255,0.9)] flex flex-col justify-between gap-2.5 desktop:gap-3 min-w-0`}
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-sm desktop:text-lg text-[#2A1824] leading-tight truncate">
                  {spec.name}
                </h3>
                <div
                  className="flex items-center gap-1 shrink-0"
                  aria-label={`Owned ${ownedLevel} of ${spec.maxLevel}`}
                >
                  {[1, 2, 3, 4, 5].map((pip) => (
                    <span
                      key={pip}
                      className={`w-2 h-2 desktop:w-2.5 desktop:h-2.5 rounded-full ${
                        activeLevel >= pip
                          ? 'bg-gradient-to-b from-[#4FD1B8] to-[#2E856E] shadow-[0_1.5px_0_#17473B]'
                          : ownedLevel >= pip
                          ? 'bg-[#F7BA55]/60 ring-1 ring-[#9A571A]/50'
                          : 'bg-[#E5D7C0] shadow-[inset_0_1px_2px_rgba(42,24,36,0.2)]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <p className="text-[11px] desktop:text-xs font-semibold text-[#5E3E4D] leading-snug">
                {spec.description}
              </p>

              <div className="text-[11px] desktop:text-xs font-mono font-bold text-[#2E856E] flex items-center gap-1.5 pt-0.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {`Active Lv.${activeLevel}: ${activeEffect}`}
                </span>
              </div>
              {!isMaxed && (
                <div className="text-[10px] desktop:text-[11px] font-mono font-semibold text-[#8D4B28] truncate">
                  Next Lv.{ownedLevel + 1}: {nextEffect}
                </div>
              )}
            </div>

            <div className="space-y-2 pt-1">
              {/* Free Active Tier Toggle for Challenge Runs */}
              {ownedLevel > 1 && (
                <div className="flex items-center justify-between gap-1.5 bg-[#EFE4D1] px-2 py-1 rounded-xl">
                  <span className="inline-flex items-center gap-1 text-[10px] desktop:text-[11px] font-display font-bold text-[#5E3E4D] shrink-0">
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>Tier</span>
                  </span>
                  <div className="flex items-center gap-0.5 flex-wrap justify-end">
                    {Array.from({ length: ownedLevel }, (_, idx) => idx + 1).map((lv) => {
                      const isSel = activeLevel === lv;
                      return (
                        <button
                          key={lv}
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            onSetActiveUpgradeLevel(spec.id, lv);
                          }}
                          className={`px-1.5 py-0.5 rounded-lg font-mono font-bold text-[10px] desktop:text-xs transition-all cursor-pointer ${
                            isSel
                              ? 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_2px_0_#24131D]'
                              : 'text-[#4B303D] hover:bg-[#DFCEB2]'
                          }`}
                        >
                          {lv}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={isMaxed || !canAfford}
                onClick={() => {
                  soundFX.playChaChing();
                  onPurchaseUpgrade(spec.id);
                }}
                className={`w-full py-2 desktop:py-2.5 px-3 desktop:px-4 rounded-xl font-display font-bold text-xs desktop:text-sm transition-all flex items-center justify-center gap-1.5 desktop:gap-2 whitespace-nowrap ${
                  isMaxed
                    ? 'bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] text-[#143D33] shadow-[0_3px_0_#78C8BE,inset_0_1.5px_0_rgba(255,255,255,0.85)] cursor-default'
                    : canAfford
                    ? 'bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#EA9A35] hover:brightness-105 text-[#2A1824] shadow-[0_4px_0_#9A571A] desktop:shadow-[0_5px_0_#9A571A,inset_0_2px_0_rgba(255,255,255,0.65)] active:translate-y-[3px] active:shadow-[0_2px_0_#9A571A] cursor-pointer'
                    : 'bg-[#EDE1CC] text-[#8C6275] shadow-[0_3px_0_#C9B696] opacity-75 cursor-not-allowed'
                }`}
              >
                {isMaxed ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" />
                    <span>Owned Max (Lv.5)</span>
                  </>
                ) : (
                  <>
                    <Coins className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      Buy Lv.{ownedLevel + 1} · {nextCost.toLocaleString()} Tips
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface BistroShopModalProps {
  progress: PlayerProgressState;
  onPurchaseUpgrade: (upgradeId: BistroUpgradeId) => void;
  onSetActiveUpgradeLevel: (upgradeId: BistroUpgradeId, level: number) => void;
  onClose: () => void;
}

export const BistroShopModal: React.FC<BistroShopModalProps> = ({
  progress,
  onPurchaseUpgrade,
  onSetActiveUpgradeLevel,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2.5 desktop:p-4">
      <div className="max-w-3xl w-full max-h-[94dvh] desktop:max-h-[90vh] cozy-slab-plum rounded-[24px] desktop:rounded-[32px] p-2 desktop:p-3 flex flex-col animate-customer-pop">
        <div className="cozy-slab-cream rounded-[18px] desktop:rounded-[24px] p-3.5 desktop:p-6 text-[#2A1824] flex flex-col gap-3 desktop:gap-5 overflow-hidden desktop:overflow-y-auto">
          {/* Header */}
          <div className="flex items-start justify-between gap-2.5 desktop:gap-4 border-b-2 border-dashed border-[#DFCEB2] pb-2.5 desktop:pb-4 shrink-0">
            <div className="min-w-0">
              <div className="text-[10px] desktop:text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                Bistro Equipment &amp; Staff Perks
              </div>
              <h2 className="text-lg desktop:text-3xl font-display font-bold text-[#2A1824] mt-0.5 leading-tight">
                Bistro Upgrade Shop
              </h2>
            </div>

            <div className="flex items-center gap-2 desktop:gap-3 shrink-0">
              <div className="px-2.5 py-1.5 desktop:px-4 desktop:py-2 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] shadow-[0_3px_0_#C9832B] desktop:shadow-[0_4px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.85)] flex items-center gap-1.5 desktop:gap-2 font-mono font-extrabold text-xs desktop:text-base text-[#78350F] tabular-nums">
                <Coins className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-[#B45309]" />
                <span>{progress.tips.toLocaleString()} Tips</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiBack();
                  onClose();
                }}
                className="w-8 h-8 desktop:w-10 desktop:h-10 rounded-xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_3px_0_#BEA986] desktop:shadow-[0_4px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] active:shadow-[0_2px_0_#BEA986] flex items-center justify-center cursor-pointer transition-all"
                aria-label="Close Bistro Shop"
              >
                <X className="w-4 h-4 desktop:w-5 desktop:h-5" />
              </button>
            </div>
          </div>

          <BistroShopPanel
            progress={progress}
            onPurchaseUpgrade={onPurchaseUpgrade}
            onSetActiveUpgradeLevel={onSetActiveUpgradeLevel}
          />
        </div>
      </div>
    </div>
  );
};
