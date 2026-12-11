import React, { useState } from 'react';
import { BistroUpgradeId, PlayerProgressState } from '../types/game';
import { BISTRO_UPGRADES } from '../utils/progressStorage';
import { soundFX } from '../utils/sound';
import { Sparkles, Check, SlidersHorizontal } from 'lucide-react';
import { CUSTOM_SHOP_UPGRADE_ART, GameArtIcon } from '../utils/customGameAssets';
import { DiamondShopSection } from './DiamondShopSection';

interface BistroShopPanelProps {
  progress: PlayerProgressState;
  onPurchaseUpgrade: (upgradeId: BistroUpgradeId) => void;
  onSetActiveUpgradeLevel: (upgradeId: BistroUpgradeId, level: number) => void;
  onUpdateProgress?: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
  embedded?: boolean;
}

export const BistroShopPanel: React.FC<BistroShopPanelProps> = ({
  progress,
  onPurchaseUpgrade,
  onSetActiveUpgradeLevel,
  onUpdateProgress,
  embedded = false,
}) => {
  const [shopSection, setShopSection] = useState<'TIPS' | 'DIAMONDS'>('TIPS');

  return (
    <div className="space-y-3">
      {onUpdateProgress && (
        <div className="inline-flex items-center gap-1 bg-[#24131D]/70 p-1 rounded-xl border border-[#724D61]">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setShopSection('TIPS');
            }}
            className={`px-3 py-1 rounded-lg font-display font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              shopSection === 'TIPS'
                ? 'bg-[#FDE68A] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                : 'text-[#E8D8C0] hover:text-white'
            }`}
          >
            <GameArtIcon name="coin" className="w-4 h-4" />
            <span>Tips Upgrades</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setShopSection('DIAMONDS');
            }}
            className={`px-3 py-1 rounded-lg font-display font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              shopSection === 'DIAMONDS'
                ? 'bg-[#38BDF8] text-[#082F49] shadow-[0_2px_0_#075985]'
                : 'text-[#BAE6FD] hover:text-white'
            }`}
          >
            <GameArtIcon name="diamond" className="w-4 h-4" />
            <span>Diamond Shop ({progress.diamonds || 0})</span>
          </button>
        </div>
      )}

      {shopSection === 'DIAMONDS' && onUpdateProgress ? (
        <DiamondShopSection progress={progress} onUpdateProgress={onUpdateProgress} />
      ) : (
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
            <div className="space-y-2 min-w-0">
              <div className="flex items-start gap-2.5">
                <div className="relative w-14 h-14 desktop:w-16 desktop:h-16 rounded-xl desktop:rounded-2xl overflow-hidden bg-[#24121D] border-2 border-[#492C3C] shadow-[0_3px_0_#2A1824,inset_0_1px_0_rgba(255,255,255,0.18)] shrink-0">
                  <img
                    src={CUSTOM_SHOP_UPGRADE_ART[spec.id]}
                    alt={spec.name}
                    decoding="async"
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover select-none"
                  />
                  <span className="absolute bottom-0.5 right-0.5 px-1 py-[1px] rounded bg-[#2A1824]/90 text-[#FDE68A] font-mono font-extrabold text-[9px] leading-none">
                    Lv.{activeLevel}
                  </span>
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <h3 className="font-display font-bold text-sm desktop:text-base text-[#2A1824] leading-tight truncate">
                      {spec.name}
                    </h3>
                  </div>
                  <div
                    className="flex items-center gap-1"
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
                  <p className="text-[11px] desktop:text-xs font-semibold text-[#5E3E4D] leading-snug line-clamp-2">
                    {spec.description}
                  </p>
                </div>
              </div>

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
                    <GameArtIcon name="coin" className="w-4 h-4" />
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
      )}
    </div>
  );
};
