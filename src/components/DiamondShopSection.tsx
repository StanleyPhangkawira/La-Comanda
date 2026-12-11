import React from 'react';
import { Check, Crown, Lock, Sparkles } from 'lucide-react';
import {
  CUSTOM_BOOSTER_ART,
  CUSTOM_QOL_ART,
  CUSTOM_REVEAL_TOKEN_ART,
  GameArtIcon,
} from '../utils/customGameAssets';
import { PlayerProgressState } from '../types/game';
import {
  BOOSTER_CATALOG,
  QOL_UNLOCK_CATALOG,
  REVEAL_TOKEN_PACKS,
  TIP_JAR_SKINS,
  WORKER_OUTFIT_SKINS,
} from '../utils/diamondShopCatalog';
import {
  buyBooster,
  buyOrEquipTipJarSkin,
  buyOrEquipWorkerOutfit,
  buyQolUnlock,
  buyRevealTokenPack,
} from '../utils/progressStorage';
import { soundFX } from '../utils/sound';
import { TipJarSkinPreview, WorkerOutfitPreview } from './DiamondShopPreviews';

interface DiamondShopSectionProps {
  progress: PlayerProgressState;
  onUpdateProgress: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
}

export const DiamondShopSection: React.FC<DiamondShopSectionProps> = ({
  progress,
  onUpdateProgress,
}) => {
  const diamonds = progress.diamonds || 0;
  const revealTokens = progress.revealTokens || 0;

  return (
    <div className="space-y-4">
      {/* Glowy Vaulted Diamond Vault Banner */}
      <div className="cozy-slab-plum rounded-2xl p-1 shadow-[0_5px_0_#1A0D15,0_10px_24px_rgba(14,165,233,0.18)]">
        <div className="relative overflow-hidden rounded-[13px] px-3.5 py-2.5 bg-gradient-to-r from-[#1A2E44] via-[#223B58] to-[#2B2040] flex items-center justify-between gap-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -left-6 w-28 h-28 rounded-full bg-[#38BDF8]/22 blur-xl"
          />
          <div className="relative flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#7DD3FC]/35 to-[#0284C7]/45 border border-[#7DD3FC]/40 shadow-[0_3px_0_#075985,0_0_14px_rgba(56,189,248,0.45)] flex items-center justify-center">
              <GameArtIcon name="diamond" className="w-7 h-7" />
            </div>
            <div>
              <div className="font-display font-extrabold text-sm text-[#FFFDF7] leading-none">
                Gem Vault
              </div>
              <div className="font-mono font-bold text-[11px] text-[#BAE6FD] mt-0.5 tabular-nums flex items-center gap-1">
                <span>{diamonds.toLocaleString()}</span>
                <GameArtIcon name="diamond" className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          <div className="relative flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#2A1824]/85 border border-[#FDE68A]/25 shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]">
            <img
              src={CUSTOM_REVEAL_TOKEN_ART}
              alt=""
              aria-hidden="true"
              decoding="async"
              draggable={false}
              referrerPolicy="no-referrer"
              className="w-5 h-5 rounded-md object-cover select-none"
            />
            <span className="font-mono font-extrabold text-xs text-[#FDE68A] tabular-nums">
              {revealTokens}
            </span>
          </div>
        </div>
      </div>

      {/* Reveal Tokens + Shift Boosters Grid */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 px-1 font-display font-extrabold text-[11px] uppercase tracking-wider text-[#FDE68A]">
          <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>Boosters &amp; Tokens</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {REVEAL_TOKEN_PACKS.map((pack) => {
            const canBuy = diamonds >= pack.cost;
            const isValue = pack.qty >= 5;
            return (
              <div
                key={pack.id}
                className={`relative rounded-2xl p-1 ${
                  isValue
                    ? 'bg-gradient-to-b from-[#38BDF8] to-[#0369A1] shadow-[0_4px_0_#075985,0_0_16px_rgba(56,189,248,0.28)]'
                    : 'bg-[#4B2C3E] shadow-[0_4px_0_#24111B]'
                }`}
              >
                <div className="rounded-[13px] bg-gradient-to-b from-[#FFFDF7] to-[#F4E8D2] p-2.5 h-full flex flex-col justify-between gap-2 text-center">
                  {isValue && (
                    <span className="self-center px-2 py-0.5 rounded-full bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-white font-display font-black text-[9px] uppercase tracking-wider">
                      Best Value
                    </span>
                  )}
                  <div className="w-16 h-16 mx-auto rounded-2xl overflow-hidden bg-[#24121D] border-2 border-[#7DD3FC]/70 shadow-[0_3px_0_#2A1824,0_0_12px_rgba(56,189,248,0.28)]">
                    <img
                      src={CUSTOM_REVEAL_TOKEN_ART}
                      alt={pack.label}
                      decoding="async"
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover select-none"
                    />
                  </div>
                  <div>
                    <div className="font-display font-extrabold text-xs text-[#2A1824] leading-tight">
                      {pack.label}
                    </div>
                    <div className="font-mono text-[10px] font-bold text-[#694656]">
                      Hint Reveal
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => {
                      soundFX.playColorSeatMatch();
                      onUpdateProgress((p) => buyRevealTokenPack(p, pack.id));
                    }}
                    className={`w-full py-1.5 rounded-xl font-mono text-xs font-black inline-flex items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-[2px] ${
                      canBuy
                        ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-[0_3px_0_#075985,inset_0_1px_0_rgba(255,255,255,0.45)]'
                        : 'bg-[#D6CFC4] text-[#6B5B53] shadow-[0_2px_0_#A89F91]'
                    }`}
                  >
                    <GameArtIcon name="diamond" className="w-3.5 h-3.5" /> {pack.cost}
                  </button>
                </div>
              </div>
            );
          })}

          {BOOSTER_CATALOG.map((item) => {
            const owned = progress.boosters[item.id] || 0;
            const canBuy = diamonds >= item.cost;
            return (
              <div
                key={item.id}
                className="rounded-2xl p-1 bg-[#4B2C3E] shadow-[0_4px_0_#24111B]"
              >
                <div className="relative rounded-[13px] bg-gradient-to-b from-[#FFFDF7] to-[#F4E8D2] p-2.5 h-full flex flex-col justify-between gap-2 text-center">
                  <span className="absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded-lg bg-[#2A1824] text-[#FDE68A] font-mono text-[9px] font-extrabold shadow-xs">
                    ×{owned}
                  </span>
                  <div className="w-16 h-16 mx-auto rounded-2xl overflow-hidden bg-[#24121D] border-2 border-[#4B2C3E] shadow-[0_3px_0_#2A1824]">
                    <img
                      src={CUSTOM_BOOSTER_ART[item.id]}
                      alt={item.name}
                      decoding="async"
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover select-none"
                    />
                  </div>
                  <div>
                    <div className="font-display font-extrabold text-xs text-[#2A1824] leading-tight truncate">
                      {item.name}
                    </div>
                    <div className="font-mono text-[10px] font-bold text-[#694656]">
                      {item.tag}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => {
                      soundFX.playColorSeatMatch();
                      onUpdateProgress((p) => buyBooster(p, item.id));
                    }}
                    className={`w-full py-1.5 rounded-xl font-mono text-xs font-black inline-flex items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-[2px] ${
                      canBuy
                        ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-[0_3px_0_#075985,inset_0_1px_0_rgba(255,255,255,0.45)]'
                        : 'bg-[#D6CFC4] text-[#6B5B53] shadow-[0_2px_0_#A89F91]'
                    }`}
                  >
                    <GameArtIcon name="diamond" className="w-3.5 h-3.5" /> {item.cost}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Permanent VIP QoL Upgrades */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 px-1 font-display font-extrabold text-[11px] uppercase tracking-wider text-[#FDE68A]">
          <Crown className="w-3.5 h-3.5 text-[#FACC15]" />
          <span>Permanent QoL</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {QOL_UNLOCK_CATALOG.map((u) => {
            const unlocked = Boolean(progress.qolUnlocks[u.id]);
            const canBuy = !unlocked && diamonds >= u.cost;
            return (
              <div
                key={u.id}
                className={`rounded-2xl p-1 ${
                  unlocked
                    ? 'bg-gradient-to-b from-[#34D399] to-[#059669] shadow-[0_4px_0_#065F46]'
                    : 'bg-gradient-to-b from-[#FDE68A]/70 to-[#B45309]/70 shadow-[0_4px_0_#24111B]'
                }`}
              >
                <div className="rounded-[13px] bg-gradient-to-b from-[#FFFDF7] to-[#F4E8D2] p-3 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#341E2B] to-[#24121D] border border-[#FDE68A]/35 shadow-[0_3px_0_#24111B] flex items-center justify-center p-1 shrink-0">
                      <img
                        src={CUSTOM_QOL_ART[u.id]}
                        alt={u.name}
                        decoding="async"
                        draggable={false}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain select-none"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-extrabold text-sm text-[#2A1824] truncate">
                        {u.name}
                      </div>
                      <div className="font-mono text-[11px] font-bold text-[#694656]">
                        {u.tag}
                      </div>
                    </div>
                  </div>
                  {unlocked ? (
                    <span className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#34D399] to-[#10B981] text-[#042F2E] font-display font-black text-xs shadow-[0_2px_0_#065F46] inline-flex items-center gap-1 shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[3]" /> Owned
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => {
                        soundFX.playColorSeatMatch();
                        onUpdateProgress((p) => buyQolUnlock(p, u.id));
                      }}
                      className={`px-3 py-1.5 rounded-xl font-mono text-xs font-black inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:translate-y-[2px] shrink-0 ${
                        canBuy
                          ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-[0_3px_0_#075985,inset_0_1px_0_rgba(255,255,255,0.45)]'
                          : 'bg-[#D6CFC4] text-[#5E4E46] shadow-[0_2px_0_#A89F91]'
                      }`}
                    >
                      {diamonds < u.cost ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <GameArtIcon name="diamond" className="w-3.5 h-3.5" />
                      )}
                      <span>{u.cost}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tip Jar Skins (Live Mini TipJar HUD Previews) */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 px-1 font-display font-extrabold text-[11px] uppercase tracking-wider text-[#FDE68A]">
          <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
          <span>Tip Jar Showcase</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {TIP_JAR_SKINS.map((skin) => {
            const owned = progress.cosmetics.ownedTipJarSkins.includes(skin.id);
            const equipped = progress.cosmetics.equippedTipJarSkin === skin.id;
            const canClick = owned || diamonds >= skin.cost;
            return (
              <div
                key={skin.id}
                className={`rounded-2xl p-1 transition-all ${
                  equipped
                    ? 'bg-gradient-to-b from-[#34D399] to-[#059669] shadow-[0_4px_0_#065F46,0_0_16px_rgba(52,211,153,0.3)]'
                    : owned
                    ? 'bg-gradient-to-b from-[#FDE68A] to-[#D97706] shadow-[0_4px_0_#92400E]'
                    : 'bg-[#4B2C3E] shadow-[0_4px_0_#24111B]'
                }`}
              >
                <div className="rounded-[13px] bg-gradient-to-b from-[#FFFDF7] to-[#F4E8D2] p-2 flex flex-col gap-2 h-full">
                  <TipJarSkinPreview skin={skin} equipped={equipped} />
                  <div className="font-display font-extrabold text-xs text-[#2A1824] truncate text-center">
                    {skin.name}
                  </div>
                  <button
                    type="button"
                    disabled={!canClick}
                    onClick={() => {
                      soundFX.playUiClick();
                      onUpdateProgress((p) => buyOrEquipTipJarSkin(p, skin.id));
                    }}
                    className={`w-full py-1.5 rounded-xl font-display font-black text-[11px] inline-flex items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-[2px] ${
                      equipped
                        ? 'bg-gradient-to-b from-[#34D399] to-[#10B981] text-[#042F2E] shadow-[0_2px_0_#065F46]'
                        : owned
                        ? 'bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                        : canClick
                        ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-[0_3px_0_#075985]'
                        : 'bg-[#D6CFC4] text-[#5E4E46] shadow-[0_2px_0_#A89F91]'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5 stroke-[3]" /> Equipped
                      </>
                    ) : owned ? (
                      'Equip'
                    ) : (
                      <>
                        <GameArtIcon name="diamond" className="w-3.5 h-3.5" /> {skin.cost}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Server & Chef Outfits (Live Chibi Server + Chef Duo Previews) */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 px-1 font-display font-extrabold text-[11px] uppercase tracking-wider text-[#FDE68A]">
          <Crown className="w-3.5 h-3.5 text-[#F472B6]" />
          <span>Staff Couture</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {WORKER_OUTFIT_SKINS.map((outfit) => {
            const owned = progress.cosmetics.ownedWorkerOutfits.includes(outfit.id);
            const equipped = progress.cosmetics.equippedWorkerOutfit === outfit.id;
            const canClick = owned || diamonds >= outfit.cost;
            return (
              <div
                key={outfit.id}
                className={`rounded-2xl p-1 transition-all ${
                  equipped
                    ? 'bg-gradient-to-b from-[#34D399] to-[#059669] shadow-[0_4px_0_#065F46,0_0_16px_rgba(52,211,153,0.3)]'
                    : owned
                    ? 'bg-gradient-to-b from-[#FDE68A] to-[#D97706] shadow-[0_4px_0_#92400E]'
                    : 'bg-[#4B2C3E] shadow-[0_4px_0_#24111B]'
                }`}
              >
                <div className="rounded-[13px] bg-gradient-to-b from-[#FFFDF7] to-[#F4E8D2] p-2 flex flex-col gap-2 h-full">
                  <WorkerOutfitPreview outfit={outfit} equipped={equipped} />
                  <div className="font-display font-extrabold text-xs text-[#2A1824] truncate text-center">
                    {outfit.name}
                  </div>
                  <button
                    type="button"
                    disabled={!canClick}
                    onClick={() => {
                      soundFX.playUiClick();
                      onUpdateProgress((p) => buyOrEquipWorkerOutfit(p, outfit.id));
                    }}
                    className={`w-full py-1.5 rounded-xl font-display font-black text-[11px] inline-flex items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-[2px] ${
                      equipped
                        ? 'bg-gradient-to-b from-[#34D399] to-[#10B981] text-[#042F2E] shadow-[0_2px_0_#065F46]'
                        : owned
                        ? 'bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                        : canClick
                        ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-[0_3px_0_#075985]'
                        : 'bg-[#D6CFC4] text-[#5E4E46] shadow-[0_2px_0_#A89F91]'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5 stroke-[3]" /> Equipped
                      </>
                    ) : owned ? (
                      'Equip'
                    ) : (
                      <>
                        <GameArtIcon name="diamond" className="w-3.5 h-3.5" /> {outfit.cost}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
