import React, { useMemo } from 'react';
import { TipJarSkinSpec, WorkerOutfitSpec } from '../utils/diamondShopCatalog';
import { ShiftTipJarHud } from './ShiftTipJarHud';
import { ChefWorkerSVG } from './characters/ChefWorkerSVG';
import { ServerWorkerSVG } from './characters/WorkerSpritesSVGs';
import { getWorkerOutfit3DPreviewUrl } from './diorama3d/people3d/workerOutfit3DPreviewRenderer';

/**
 * Live interactive Tip Jar preview rendered inside a glowing dark-plum spotlight pedestal.
 */
export const TipJarSkinPreview: React.FC<{
  skin: TipJarSkinSpec;
  equipped: boolean;
}> = ({ skin, equipped }) => (
  <div className="relative w-full h-24 rounded-2xl bg-gradient-to-b from-[#2E1927] to-[#1A0D15] border border-[#FDE68A]/20 flex items-center justify-center overflow-hidden shadow-[inset_0_2px_10px_rgba(0,0,0,0.6)]">
    <div
      aria-hidden="true"
      className="absolute inset-0 opacity-45 pointer-events-none"
      style={{
        background: `radial-gradient(circle at 50% 54%, ${skin.accentGlow} 0%, transparent 66%)`,
      }}
    />
    <div
      aria-hidden="true"
      className="absolute bottom-2.5 w-14 h-3 rounded-full bg-[#4A2B3D]/80 border border-[#FDE68A]/25 shadow-[0_2px_8px_rgba(0,0,0,0.65)]"
    />
    <div className="relative z-10 scale-[1.08] translate-y-0.5 pointer-events-none">
      <ShiftTipJarHud shiftTipsEarned={185} compact skinId={skin.id} />
    </div>
    {equipped && (
      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-[#10B981] text-[#042F2E] font-mono text-[9px] font-black shadow-[0_0_8px_rgba(52,211,153,0.75)]">
        ON
      </span>
    )}
  </div>
);

/**
 * Live Staff Couture preview rendering the real in-game 3D voxel Server & Chef
 * models parameterized with each outfit palette (with SVG fallback if WebGL is unavailable).
 */
export const WorkerOutfitPreview: React.FC<{
  outfit: WorkerOutfitSpec;
  equipped: boolean;
}> = ({ outfit, equipped }) => {
  const preview3DUrl = useMemo(() => getWorkerOutfit3DPreviewUrl(outfit.id), [outfit.id]);

  return (
    <div className="relative w-full h-24 rounded-2xl bg-gradient-to-b from-[#2E1927] to-[#1A0D15] border border-[#FDE68A]/20 flex items-center justify-center overflow-hidden shadow-[inset_0_2px_10px_rgba(0,0,0,0.6)]">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 56%, ${outfit.serverTrim} 0%, transparent 68%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="absolute bottom-2 w-24 h-3.5 rounded-full bg-[#4A2B3D]/85 border border-[#FDE68A]/25"
      />
      {preview3DUrl ? (
        <img
          src={preview3DUrl}
          alt={`${outfit.name} 3D Server and Chef preview`}
          draggable={false}
          className="relative z-10 w-[132px] h-[96px] object-contain select-none pointer-events-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
        />
      ) : (
        <svg
          viewBox="0 0 156 108"
          className="relative z-10 w-[132px] h-[90px] overflow-visible drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]"
          aria-hidden="true"
        >
          <ServerWorkerSVG
            x={46}
            y={64}
            direction="down"
            isMoving={false}
            heldTrays={[]}
            isTakingPhoto={false}
            outfit={outfit}
          />
          <ChefWorkerSVG
            x={110}
            y={64}
            direction="down"
            isCooking={false}
            isWalking={false}
            carryingOrder={null}
            outfit={outfit}
          />
        </svg>
      )}
      {equipped && (
        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-[#10B981] text-[#042F2E] font-mono text-[9px] font-black shadow-[0_0_8px_rgba(52,211,153,0.75)]">
          ON
        </span>
      )}
    </div>
  );
};
