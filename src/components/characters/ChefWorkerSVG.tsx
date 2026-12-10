import React, { useId } from 'react';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { CookingTicket, ServerDirection } from '../../types/game';
import type { WorkerOutfitSpec } from '../../utils/diamondShopCatalog';
import { EYE_INK, SHADOW_INK } from './characterPalettes';

/**
 * Lineless Blocky 2.5D 4-Directional Voxel Chef Worker (Stands by stove, cooks, and walks to pass slots)
 */
export const ChefWorkerSVG: React.FC<{
  x: number;
  y: number;
  direction: ServerDirection;
  isCooking: boolean;
  isWalking: boolean;
  carryingOrder: CookingTicket | null;
  outfit?: WorkerOutfitSpec;
}> = ({ x, y, direction, isCooking, isWalking, carryingOrder, outfit }) => {
  const coatTop = outfit?.chefCoat ?? '#FFFFFF';
  const coatMid = outfit && outfit.id !== 'classic' ? outfit.chefCoat : '#EFF6FF';
  const hatTop = outfit?.chefHat ?? '#FFFFFF';
  const hatBand = outfit && outfit.id !== 'classic' ? outfit.chefHat : '#F1F5F9';
  const accentColor = outfit?.chefAccent ?? '#D94E5D';
  const walking = isWalking;
  const bodyAnimClass = walking
    ? 'animate-server-walk-bounce'
    : isCooking
    ? 'animate-chef-cook-bob'
    : 'animate-voxel-bob';
  const chefShadowId = `chef-shadow-${useId().replace(/:/g, '')}`;

  const renderCarriedPlate = (tx: number, ty: number) => {
    if (!carryingOrder) return null;
    const theme = BISTRO_COLOR_THEMES[carryingOrder.colorId];
    const isToGo = carryingOrder.targetType === 'PACKAGING' || carryingOrder.tableNumber === 0;
    return (
      <g transform={`translate(${tx}, ${ty})`}>
        {isToGo ? (
          <>
            <rect x="-13" y="-1" width="26" height="8" rx="3.2" fill="#9A5D2A" />
            <rect x="-13" y="-3.5" width="26" height="7.5" rx="3.2" fill="#E3AA6B" />
            <rect x="-10" y="-2.2" width="20" height="4.8" rx="2" fill="#FFFDF7" />
            <ellipse cx="0" cy="-1.2" rx="5.5" ry="2.4" fill="#E9973E" />
            <circle cx="-2" cy="-1.6" r="1.2" fill="#D94E4E" />
            <circle cx="2" cy="-1" r="1.1" fill="#6AA84F" />
          </>
        ) : (
          <>
            <ellipse cx="0" cy="4" rx="15" ry="5.5" fill={theme.trimHex} />
            <ellipse cx="0" cy="1.8" rx="15" ry="5.5" fill={theme.clothHex} />
            <ellipse cx="0" cy="1" rx="10.2" ry="4" fill="#FFFDF7" />
            <ellipse cx="0" cy="-0.2" rx="5.5" ry="2.6" fill="#E9973E" />
            <circle cx="-2" cy="-0.7" r="1.3" fill="#D94E4E" />
            <circle cx="2" cy="0" r="1.2" fill="#6AA84F" />
          </>
        )}
      </g>
    );
  };

  const renderCarriedBadge = (bx: number, by: number) => {
    if (!carryingOrder) return null;
    const theme = BISTRO_COLOR_THEMES[carryingOrder.colorId];
    const isToGo = carryingOrder.targetType === 'PACKAGING' || carryingOrder.tableNumber === 0;
    return (
      <g transform={`translate(${bx}, ${by})`}>
        <circle cx="0" cy="1.8" r="8.5" fill={isToGo ? '#0F766E' : theme.trimHex} />
        <circle cx="0" cy="0" r="8.5" fill={isToGo ? '#14B8A6' : theme.clothHex} />
        <text
          x="0"
          y={isToGo ? '3' : '3.5'}
          textAnchor="middle"
          fill="#FFFDF7"
          fontSize={isToGo ? '8.5' : '10'}
          fontWeight="800"
          fontFamily="JetBrains Mono, monospace"
        >
          {isToGo ? 'TO' : carryingOrder.tableNumber}
        </text>
      </g>
    );
  };

  const renderChefToque = (profile: boolean = false) => (
    <g>
      <rect x={profile ? -12.5 : -13.5} y="-17.5" width={profile ? 25 : 27} height="8.5" rx="2.8" fill="#CBD5E1" />
      <rect x={profile ? -12.5 : -13.5} y="-18" width={profile ? 25 : 27} height="6.8" rx="2.8" fill={hatBand} />
      <circle cx="-6.5" cy="-21.5" r="7" fill={hatTop} />
      <circle cx="6.5" cy="-21.5" r="7" fill={hatTop} />
      <circle cx="0" cy="-24.8" r="8.2" fill={hatTop} />
      <rect x="-5.5" y="-16" width="1.6" height="4.8" rx="0.8" fill="#CBD5E1" />
      <rect x="-0.8" y="-16" width="1.6" height="4.8" rx="0.8" fill="#CBD5E1" />
      <rect x="3.9" y="-16" width="1.6" height="4.8" rx="0.8" fill="#CBD5E1" />
    </g>
  );

  return (
    <g transform={`translate(${x}, ${y}) scale(1.36)`} pointerEvents="none">
      <defs>
        <radialGradient id={chefShadowId} cx="42%" cy="42%" r="60%">
          <stop offset="0%" stopColor={SHADOW_INK} stopOpacity="0.32" />
          <stop offset="65%" stopColor={SHADOW_INK} stopOpacity="0.14" />
          <stop offset="100%" stopColor={SHADOW_INK} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Ground Shadow */}
      <ellipse cx="3" cy="24.5" rx="22" ry="8" fill={`url(#${chefShadowId})`} />

      {direction === 'down' ? (
        <g className={bodyAnimClass}>
          <g className={walking ? 'animate-vert-stride-a' : ''}>
            <rect x="-10.5" y="15.5" width="8.5" height="6.5" rx="2.5" fill="#1E293B" />
            <rect x="-10.5" y="13.5" width="8.5" height="4.5" rx="2" fill="#334155" />
          </g>
          <g className={walking ? 'animate-vert-stride-b' : ''}>
            <rect x="2" y="15.5" width="8.5" height="6.5" rx="2.5" fill="#1E293B" />
            <rect x="2" y="13.5" width="8.5" height="4.5" rx="2" fill="#334155" />
          </g>

          <g transform="translate(-15, -1)">
            <g className={walking ? 'animate-arm-swing' : ''}>
              <rect x="-3" y="0" width="6.5" height="12.5" rx="2.8" fill="#CBD5E1" />
              <rect x="-3" y="0" width="6.5" height="9" rx="2.8" fill={coatTop} />
              <circle cx="0.2" cy="12" r="3.1" fill="#FFE2CC" />
            </g>
          </g>

          <rect x="-14" y="-4" width="28" height="20.5" rx="6" fill="#CBD5E1" />
          <rect x="-14" y="-4.5" width="28" height="17" rx="6" fill={coatMid} />
          <rect x="-14" y="-5" width="28" height="11" rx="5.5" fill={coatTop} />
          <path d="M -7 -4 L 0 3.5 L 7 -4 Z" fill={accentColor} />
          <circle cx="0" cy="2" r="1.8" fill={accentColor} />
          <circle cx="-3.5" cy="7" r="1.3" fill="#64748B" />
          <circle cx="3.5" cy="7" r="1.3" fill="#64748B" />
          <circle cx="-3.5" cy="11.5" r="1.3" fill="#64748B" />
          <circle cx="3.5" cy="11.5" r="1.3" fill="#64748B" />

          <g transform="translate(0, -18.5)">
            <rect x="-12.5" y="-11" width="25" height="21" rx="6" fill="#DC9F77" />
            <rect x="-12.5" y="-11.5" width="25" height="18.5" rx="6" fill="#F3C19D" />
            <rect x="-12.5" y="-12" width="25" height="15" rx="5.8" fill="#FFE2CC" />
            <ellipse cx="-7.2" cy="2.8" rx="2.3" ry="1.4" fill="#F28482" opacity={isCooking ? 0.88 : 0.7} />
            <ellipse cx="7.2" cy="2.8" rx="2.3" ry="1.4" fill="#F28482" opacity={isCooking ? 0.88 : 0.7} />
            <g className="animate-voxel-blink">
              <rect x="-6.5" y="-1.5" width="3.5" height="4.5" rx="1.5" fill={EYE_INK} />
              <rect x="3" y="-1.5" width="3.5" height="4.5" rx="1.5" fill={EYE_INK} />
              <circle cx="-4.3" cy="-2.4" r="0.9" fill="#FFFFFF" />
              <circle cx="5.2" cy="-2.4" r="0.9" fill="#FFFFFF" />
            </g>
            <path d="M -6.8 4.8 Q -3.4 2.4 0 4.8 Q 3.4 2.4 6.8 4.8" fill="none" stroke="#4A2C2A" strokeWidth="2.3" strokeLinecap="round" />
            {renderChefToque(false)}
          </g>

          <g transform="translate(14.5, -1)">
            <g className={isCooking ? 'animate-chef-stir' : walking && !carryingOrder ? 'animate-arm-swing' : ''}>
              <rect x="-3" y="0" width="6.5" height="12" rx="2.8" fill="#CBD5E1" />
              <rect x="-3" y="0" width="6.5" height="9" rx="2.8" fill={coatTop} />
              <circle cx="0.2" cy="11.8" r="3.1" fill="#FFE2CC" />
              {isCooking && !carryingOrder && (
                <g transform="translate(2, 10)">
                  <rect x="-1" y="0" width="13" height="3" rx="1.5" transform="rotate(-18)" fill="#B8653B" />
                  <ellipse cx="11.5" cy="-3.5" rx="3.8" ry="2.5" fill="#E9973E" />
                </g>
              )}
            </g>
            {carryingOrder && renderCarriedPlate(5, -3)}
          </g>
          {renderCarriedBadge(20, -10)}
        </g>
      ) : direction === 'up' ? (
        <g className={bodyAnimClass}>
          <g className={walking ? 'animate-vert-stride-a' : ''}>
            <rect x="-10.5" y="15.5" width="8.5" height="6.5" rx="2.5" fill="#1E293B" />
            <rect x="-10.5" y="13.5" width="8.5" height="4.5" rx="2" fill="#334155" />
          </g>
          <g className={walking ? 'animate-vert-stride-b' : ''}>
            <rect x="2" y="15.5" width="8.5" height="6.5" rx="2.5" fill="#1E293B" />
            <rect x="2" y="13.5" width="8.5" height="4.5" rx="2" fill="#334155" />
          </g>

          <g transform="translate(-14.5, -1)">
            <g className={walking ? 'animate-arm-swing' : ''}>
              <rect x="-3" y="0" width="6" height="12" rx="2.6" fill="#FFFFFF" />
              <circle cx="0" cy="11.8" r="2.9" fill="#FFE2CC" />
            </g>
          </g>

          <rect x="-14" y="-4" width="28" height="20.5" rx="6" fill="#CBD5E1" />
          <rect x="-14" y="-4.5" width="28" height="17" rx="6" fill="#EFF6FF" />
          <rect x="-13" y="3" width="26" height="2.8" rx="1.4" fill="#D94E5D" />

          <g transform="translate(0, -18.5)">
            <rect x="-12.5" y="-11.5" width="25" height="21" rx="6.2" fill="#DC9F77" />
            <rect x="-12.5" y="-12" width="25" height="15" rx="6.2" fill="#6D443E" />
            {renderChefToque(false)}
          </g>

          <g transform="translate(14.5, -1)">
            <g className={walking && !carryingOrder ? 'animate-arm-swing' : ''}>
              <rect x="-3" y="0" width="6" height="12" rx="2.6" fill="#FFFFFF" />
              <circle cx="0" cy="11.8" r="2.9" fill="#FFE2CC" />
            </g>
            {carryingOrder && renderCarriedPlate(5, -3)}
          </g>
          {renderCarriedBadge(20, -10)}
        </g>
      ) : (
        /* WALKING LEFT / RIGHT SIDE-PROFILE SPRITE */
        <>
          <g transform={`scale(${direction === 'left' ? -1 : 1}, 1)`}>
            <g className={bodyAnimClass}>
              <g className={walking ? 'animate-stride-b' : ''}>
                <rect x="-8" y="14" width="8.5" height="6.2" rx="2.4" fill="#334155" />
              </g>
              <g className={walking ? 'animate-stride-a' : ''}>
                <rect x="2" y="15" width="8.5" height="5.8" rx="2.4" fill="#1E293B" />
              </g>

              <rect x="-12.5" y="-4" width="24" height="19.5" rx="5.8" fill="#CBD5E1" />
              <rect x="-12.5" y="-4.5" width="24" height="16.5" rx="5.8" fill="#EFF6FF" />
              <rect x="-12.5" y="-5" width="24" height="10" rx="5.2" fill="#FFFFFF" />
              <path d="M 3 -4.5 L 11 -1.5 L 5 3 Z" fill="#D94E5D" />

              <g transform="translate(0, -18.5)">
                <rect x="-12" y="-11.5" width="24" height="21.5" rx="6" fill="#DC9F77" />
                <rect x="-12" y="-12" width="24" height="18.5" rx="6" fill="#F3C19D" />
                <rect x="-12" y="-12.5" width="24" height="15" rx="5.8" fill="#FFE2CC" />
                <rect x="10.5" y="-1" width="3.8" height="4.2" rx="1.8" fill="#FFE2CC" />
                <ellipse cx="3" cy="3.2" rx="2.2" ry="1.3" fill="#F28482" opacity={isCooking ? 0.9 : 0.72} />
                <rect x="4" y="-2.5" width="3.6" height="4.6" rx="1.5" fill={EYE_INK} />
                <circle cx="6.1" cy="-1.3" r="0.9" fill="#FFFFFF" />
                <path d="M 5 4.8 Q 8.5 2.5 11.5 4.8" fill="none" stroke="#4A2C2A" strokeWidth="2.2" strokeLinecap="round" />
                {renderChefToque(true)}
              </g>

              <g transform="translate(8, 2)">
                <g className={isCooking && !carryingOrder ? 'animate-chef-stir' : walking && !carryingOrder ? 'animate-arm-swing' : ''}>
                  <rect x="-4" y="-3" width="13.5" height="6.8" rx="3" fill="#CBD5E1" />
                  <rect x="-4" y="-3.5" width="13.5" height="4.8" rx="2.5" fill="#FFFFFF" />
                  <circle cx="9.2" cy="-1" r="2.8" fill="#FFE2CC" />
                  {isCooking && !carryingOrder && (
                    <g transform="translate(10, -2)">
                      <rect x="0" y="-1.2" width="13" height="2.8" rx="1.4" transform="rotate(-16)" fill="#B8653B" />
                      <ellipse cx="12.5" cy="-4.2" rx="3.8" ry="2.4" fill="#E9973E" />
                    </g>
                  )}
                  {carryingOrder && renderCarriedPlate(12, -5)}
                </g>
              </g>
            </g>
          </g>
          {renderCarriedBadge(direction === 'left' ? -18 : 18, -13)}
        </>
      )}
    </g>
  );
};
