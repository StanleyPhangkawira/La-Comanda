import React, { useId } from 'react';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { CookingTicket, ServerDirection } from '../../types/game';
import { EYE_INK, SHADOW_INK } from './characterPalettes';

/**
 * Lineless Blocky 2.5D 4-Directional Bistro Server Worker
 */
export const ServerWorkerSVG: React.FC<{
  x: number;
  y: number;
  direction: ServerDirection;
  isMoving: boolean;
  heldTrays: CookingTicket[];
  isTakingPhoto: boolean;
  carryingDrink?: boolean;
  carryingDessert?: boolean;
  carryingTapas?: boolean;
  isCleaning?: boolean;
}> = ({
  x,
  y,
  direction,
  isMoving,
  heldTrays,
  isTakingPhoto,
  carryingDrink = false,
  carryingDessert = false,
  carryingTapas = false,
  isCleaning = false,
}) => {
  const walking = isMoving && !isTakingPhoto && !isCleaning;
  const hasCarriedItems = heldTrays.length > 0 || carryingDrink || carryingDessert || carryingTapas;
  const bodyAnimClass = isCleaning
    ? 'animate-server-clean-body'
    : walking
    ? 'animate-server-walk-step'
    : 'animate-server-idle-breath';
  const serverShadowId = `srv-shadow-${useId().replace(/:/g, '')}`;

  const renderHeldTraysAt = (tx: number, tyBase: number) => (
    <g>
      {heldTrays.map((tray, idx) => {
        const theme = BISTRO_COLOR_THEMES[tray.colorId];
        const ty = tyBase - idx * 14;
        const isToGo = tray.targetType === 'PACKAGING' || tray.tableNumber === 0;
        return (
          <g key={tray.id} transform={`translate(${tx}, ${ty})`}>
            {isToGo ? (
              <>
                <rect x="-13" y="-1" width="26" height="8.5" rx="3.2" fill="#9A5D2A" />
                <rect x="-13" y="-3.5" width="26" height="8" rx="3.2" fill="#E3AA6B" />
                <rect x="-10" y="-2.2" width="20" height="5" rx="2" fill="#FFFDF7" />
                <ellipse cx="0" cy="-1.2" rx="5.5" ry="2.4" fill="#E9973E" />
                <circle cx="-2" cy="-1.6" r="1.2" fill="#D94E4E" />
                <circle cx="2.2" cy="-1" r="1.1" fill="#6AA84F" />
              </>
            ) : (
              <>
                <ellipse cx="0" cy="4.2" rx="15" ry="5.5" fill={theme.trimHex} />
                <ellipse cx="0" cy="2" rx="15" ry="5.5" fill={theme.clothHex} />
                <ellipse cx="0" cy="1.2" rx="10.2" ry="4" fill="#FFFDF7" />
                <ellipse cx="0" cy="0" rx="5.5" ry="2.6" fill="#E9973E" />
                <circle cx="-2" cy="-0.5" r="1.3" fill="#D94E4E" />
                <circle cx="2" cy="0.2" r="1.2" fill="#6AA84F" />
              </>
            )}
          </g>
        );
      })}
      {carryingDrink && (
        <g transform={`translate(${tx}, ${tyBase - heldTrays.length * 14 - 2})`}>
          <ellipse cx="0" cy="4" rx="10" ry="3.8" fill="#0369A1" />
          <ellipse cx="0" cy="2.2" rx="10" ry="3.8" fill="#E0F2FE" />
          <path d="M -5.5 -6 L -4 3.5 Q 0 5.5 4 3.5 L 5.5 -6 Z" fill="#38BDF8" />
          <ellipse cx="0" cy="-6" rx="5.8" ry="2.4" fill="#FFFDF7" />
          <path d="M 1.5 -6 L 4 -12 L 7.5 -12.5" fill="none" stroke="#F43F5E" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      )}
      {carryingDessert && (
        <g transform={`translate(${tx}, ${tyBase - heldTrays.length * 14 - (carryingDrink ? 14 : 0) - 2})`}>
          <ellipse cx="0" cy="4" rx="13" ry="4.5" fill="#B45309" />
          <ellipse cx="0" cy="2" rx="13" ry="4.5" fill="#FFFDF7" />
          <path d="M -6.5 1 L -5 -6 L 5 -6 L 6.5 1 Z" fill="#FDE68A" />
          <ellipse cx="0" cy="-6" rx="5.2" ry="2.2" fill="#F43F5E" />
          <circle cx="0" cy="-8.2" r="2.2" fill="#E11D48" />
        </g>
      )}
      {carryingTapas && (
        <g
          transform={`translate(${tx}, ${
            tyBase - heldTrays.length * 14 - (carryingDrink ? 14 : 0) - (carryingDessert ? 14 : 0) - 2
          })`}
        >
          <ellipse cx="0" cy="4" rx="13.5" ry="4.6" fill="#7C2D12" />
          <ellipse cx="0" cy="2" rx="13.5" ry="4.6" fill="#C2410C" />
          <ellipse cx="0" cy="1.2" rx="10" ry="3.4" fill="#FFF7ED" />
          <rect x="-5.5" y="-2.5" width="4.2" height="3.2" rx="1" fill="#F59E0B" />
          <rect x="0.5" y="-3" width="4.5" height="3.2" rx="1" fill="#FBBF24" />
          <circle cx="-1.5" cy="-3.5" r="1.5" fill="#65A30D" />
          <circle cx="3" cy="-2" r="1.4" fill="#DC2626" />
        </g>
      )}
    </g>
  );

  const renderTrayBadges = (bx: number, byBase: number) =>
    !isTakingPhoto &&
    heldTrays.map((tray, idx) => {
      const theme = BISTRO_COLOR_THEMES[tray.colorId];
      const isToGo = tray.targetType === 'PACKAGING' || tray.tableNumber === 0;
      const ty = byBase - idx * 14;
      return (
        <g key={`lbl-${tray.id}`} transform={`translate(${bx}, ${ty})`}>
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
            {isToGo ? 'TO' : tray.tableNumber}
          </text>
        </g>
      );
    });

  return (
    <g transform={`translate(${x}, ${y}) scale(1.48)`} pointerEvents="none">
      <defs>
        <radialGradient id={serverShadowId} cx="42%" cy="42%" r="60%">
          <stop offset="0%" stopColor={SHADOW_INK} stopOpacity="0.34" />
          <stop offset="65%" stopColor={SHADOW_INK} stopOpacity="0.14" />
          <stop offset="100%" stopColor={SHADOW_INK} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Soft Gradient Ground Shadow */}
      <ellipse cx="4" cy="25.5" rx="23" ry="8.5" fill={`url(#${serverShadowId})`} />

      {direction === 'down' ? (
        /* WALKING DOWN / FRONT VIEW */
        <g className={bodyAnimClass}>
          <g className={walking ? 'animate-vert-stride-a' : ''}>
            <rect x="-10.5" y="16" width="8.5" height="6.8" rx="2.6" fill="#D94E5D" />
            <rect x="-10.5" y="14.5" width="8.5" height="5.5" rx="2.6" fill="#FFFDF7" />
          </g>
          <g className={walking ? 'animate-vert-stride-b' : ''}>
            <rect x="2" y="16" width="8.5" height="6.8" rx="2.6" fill="#D94E5D" />
            <rect x="2" y="14.5" width="8.5" height="5.5" rx="2.6" fill="#FFFDF7" />
          </g>

          <g transform="translate(-14.5, -1)">
            <g className={isCleaning ? 'animate-server-clean-wipe' : walking ? 'animate-arm-swing' : ''}>
              <rect x="-3.5" y="0" width="6.5" height="13.5" rx="2.8" fill="#F3C19D" />
              <rect x="-3.5" y="0" width="6.5" height="9.5" rx="2.8" fill="#FFE2CC" />
              <rect x="-3.5" y="-0.5" width="6.5" height="5" rx="2.2" fill="#F06271" />
              {isCleaning && (
                <g transform="translate(1, 13.5)">
                  <rect x="-5.5" y="-2" width="11" height="6.5" rx="2.2" fill="#FACC15" />
                  <rect x="-5.5" y="2" width="11" height="2.6" rx="1.2" fill="#2E9E6B" />
                  <circle cx="-4" cy="-3.2" r="2.2" fill="#E0F2FE" />
                  <circle cx="3.5" cy="-2.8" r="1.8" fill="#BAE6FD" />
                </g>
              )}
            </g>
          </g>

          {/* Blocky Front Dress & Apron Slab */}
          <rect x="-13" y="-4" width="26" height="21" rx="6" fill="#A83240" />
          <rect x="-13" y="-4.5" width="26" height="17.5" rx="6" fill="#D94E5D" />
          <rect x="-13" y="-5" width="26" height="10.5" rx="5.5" fill="#F06271" />
          <rect x="-9" y="1.5" width="18" height="14.5" rx="3" fill="#EAE0CE" />
          <rect x="-9" y="1.5" width="18" height="12" rx="3" fill="#FFFDF7" />
          <rect x="-12.5" y="1" width="25" height="3" rx="1.4" fill="#FFFDF7" />
          <rect x="-5.5" y="6.5" width="6" height="5.5" rx="1.4" fill="#DCE4F2" />
          <line x1="2.5" y1="5.8" x2="2.5" y2="10.8" stroke="#2E856E" strokeWidth="1.6" strokeLinecap="round" />

          {/* Static Neck -> Blocky Head */}
          <g transform="translate(0, -18.5)">
            <rect x="-15" y="-1.5" width="3.8" height="5.8" rx="1.8" fill="#F3C19D" />
            <rect x="11.2" y="-1.5" width="3.8" height="5.8" rx="1.8" fill="#F3C19D" />
            <rect x="-12.5" y="-12" width="25" height="23" rx="6.2" fill="#DC9F77" />
            <rect x="-12.5" y="-12.5" width="25" height="20" rx="6.2" fill="#F3C19D" />
            <rect x="-12.5" y="-13" width="25" height="16" rx="6" fill="#FFE2CC" />
            <path d="M -13 -3.5 C -13 -13.5 13 -13.5 13 -3.5 C 7.5 -8.5 -7.5 -8.5 -13 -3.5 Z" fill="#5D3632" />
            <rect x="-8" y="-11.5" width="14" height="2" rx="1" fill="#85524C" />
            <rect x="-12.8" y="-13.5" width="25.6" height="4.2" rx="2" fill="#4FA89E" />
            <rect x="-12.8" y="-14" width="25.6" height="3" rx="1.6" fill="#78C8BE" />
            <ellipse cx="-7.5" cy="3.2" rx="2.3" ry="1.4" fill="#F28482" opacity="0.72" />
            <ellipse cx="7.5" cy="3.2" rx="2.3" ry="1.4" fill="#F28482" opacity="0.72" />
            <rect x="-6.8" y="-3" width="3.6" height="4.6" rx="1.5" fill={EYE_INK} />
            <circle cx="-4.3" cy="-1.7" r="0.9" fill="#FFFFFF" />
            <rect x="3.2" y="-3" width="3.6" height="4.6" rx="1.5" fill={EYE_INK} />
            <circle cx="5.7" cy="-1.7" r="0.9" fill="#FFFFFF" />
            <path d="M -3.2 5 Q 0 7.6 3.2 5" fill="none" stroke={EYE_INK} strokeWidth="1.7" strokeLinecap="round" />
          </g>

          {isTakingPhoto ? (
            <g transform="translate(0, -8)">
              <rect x="-6" y="-5" width="12" height="9" rx="2.4" fill="#1E293B" />
              <rect x="-6" y="-5.5" width="12" height="3.2" rx="1.4" fill="#475569" />
              <circle cx="0" cy="-0.5" r="2.6" fill="#38BDF8" />
              <circle cx="0" cy="-10" r="10" fill="#FEF08A" fillOpacity="0.82" />
            </g>
          ) : hasCarriedItems ? (
            <g transform="translate(13, 2)">
              <rect x="-2" y="-3" width="8.5" height="11.5" rx="3" fill="#FFE2CC" />
              <rect x="-2" y="-3" width="6.5" height="4.8" rx="2.2" fill="#F06271" />
              {renderHeldTraysAt(6, -6)}
            </g>
          ) : (
            <g transform="translate(14.5, -1)">
              <g className={walking ? 'animate-arm-swing-alt' : ''}>
                <rect x="-3" y="0" width="6.5" height="13.5" rx="2.8" fill="#F3C19D" />
                <rect x="-3" y="0" width="6.5" height="9.5" rx="2.8" fill="#FFE2CC" />
                <rect x="-3" y="-0.5" width="6.5" height="5" rx="2.2" fill="#F06271" />
              </g>
            </g>
          )}
          {renderTrayBadges(21, -13)}
        </g>
      ) : direction === 'up' ? (
        /* WALKING UP / BACK VIEW */
        <g className={bodyAnimClass}>
          <g className={walking ? 'animate-vert-stride-a' : ''}>
            <rect x="-10.5" y="16" width="8.5" height="6.8" rx="2.6" fill="#D94E5D" />
            <rect x="-10.5" y="14.5" width="8.5" height="5.5" rx="2.6" fill="#FFFDF7" />
          </g>
          <g className={walking ? 'animate-vert-stride-b' : ''}>
            <rect x="2" y="16" width="8.5" height="6.8" rx="2.6" fill="#D94E5D" />
            <rect x="2" y="14.5" width="8.5" height="5.5" rx="2.6" fill="#FFFDF7" />
          </g>

          <g transform="translate(-14, -1)">
            <g className={isCleaning ? 'animate-server-clean-wipe' : walking ? 'animate-arm-swing' : ''}>
              <rect x="-3" y={isCleaning ? '-4' : '0'} width="6.2" height="13" rx="2.6" fill="#F3C19D" />
              <rect x="-3" y={isCleaning ? '-4' : '0'} width="6.2" height="9.5" rx="2.6" fill="#FFE2CC" />
              {!isCleaning && (
                <rect x="-3" y="-0.5" width="6.2" height="5" rx="2.2" fill="#D94E5D" />
              )}
              {isCleaning && (
                <g transform="translate(0, -6)">
                  <rect x="-5.5" y="-3" width="11" height="6" rx="2" fill="#FACC15" />
                  <rect x="-5.5" y="1" width="11" height="2.4" rx="1" fill="#2E9E6B" />
                  <circle cx="-4.5" cy="-4" r="2.2" fill="#E0F2FE" />
                  <circle cx="4" cy="-3.5" r="1.8" fill="#BAE6FD" />
                </g>
              )}
            </g>
          </g>

          <rect x="-13" y="-4" width="26" height="21" rx="6" fill="#A83240" />
          <rect x="-13" y="-4.5" width="26" height="17" rx="6" fill="#D94E5D" />
          <path d="M -8 -3 L 0 4 L 8 -3" fill="none" stroke="#FFFDF7" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="-12.5" y="2" width="25" height="3" rx="1.4" fill="#FFFDF7" />
          <polygon points="0,3 -6,0 -6,6" fill="#FFFDF7" />
          <polygon points="0,3 6,0 6,6" fill="#FFFDF7" />
          <circle cx="0" cy="3" r="2.2" fill="#EAE0CE" />

          <g transform="translate(0, -18.5)">
            <rect x="-12.5" y="-12.5" width="25" height="23" rx="6.5" fill="#462623" />
            <rect x="-12.5" y="-13" width="25" height="16" rx="6.5" fill="#5D3632" />
            <rect x="-12.8" y="-13.5" width="25.6" height="4.2" rx="2" fill="#78C8BE" />
            <ellipse cx="0" cy="-3" rx="4.5" ry="3" fill="#78C8BE" />
            <path d="M -4 -1 C -7 5 -6 12 0 13 C 6 12 7 5 4 -1 Z" fill="#4A2C2A" />
          </g>

          {hasCarriedItems ? (
            <g transform="translate(13, 2)">
              <rect x="-2" y="-3" width="8" height="11.5" rx="3" fill="#FFE2CC" />
              <rect x="-2" y="-3" width="6" height="4.8" rx="2.2" fill="#D94E5D" />
              {renderHeldTraysAt(7, -6)}
            </g>
          ) : (
            <g transform="translate(14, -1)">
              <g className={walking ? 'animate-arm-swing-alt' : ''}>
                <rect x="-3.2" y="0" width="6.2" height="13" rx="2.6" fill="#F3C19D" />
                <rect x="-3.2" y="0" width="6.2" height="9.5" rx="2.6" fill="#FFE2CC" />
                <rect x="-3.2" y="-0.5" width="6.2" height="5" rx="2.2" fill="#D94E5D" />
              </g>
            </g>
          )}
          {renderTrayBadges(21, -13)}
        </g>
      ) : (
        /* WALKING LEFT / RIGHT SIDE-PROFILE SPRITE */
        <>
          <g transform={`scale(${direction === 'left' ? -1 : 1}, 1)`}>
            <g className={bodyAnimClass}>
              <g className={walking ? 'animate-stride-b' : ''}>
                <rect x="-8" y="14" width="8.5" height="6.8" rx="2.6" fill="#DCE0D9" />
              </g>
              <g className={walking ? 'animate-stride-a' : ''}>
                <rect x="2" y="15.5" width="8.5" height="5.5" rx="2.2" fill="#D94E5D" />
                <rect x="2" y="13.8" width="8.5" height="5.5" rx="2.5" fill="#FFFDF7" />
              </g>

              <rect x="-12.5" y="-4" width="23.5" height="20" rx="5.8" fill="#A83240" />
              <rect x="-12.5" y="-4.5" width="23.5" height="16.5" rx="5.8" fill="#D94E5D" />
              <rect x="-12.5" y="-5" width="23.5" height="9.5" rx="5.2" fill="#F06271" />
              <rect x="1" y="0" width="9.5" height="15" rx="2" fill="#FFFDF7" />
              <rect x="-12" y="2" width="22.5" height="2.8" rx="1.2" fill="#FFFDF7" />
              <rect x="3" y="7" width="5" height="4.8" rx="1.2" fill="#DCE4F2" />

              <g transform="translate(0, -18.5)">
                {/* Ponytail Bun */}
                <rect x="-20" y="-8.5" width="11" height="10.5" rx="5" fill="#462623" />
                <rect x="-19" y="-9" width="9" height="7" rx="3.5" fill="#5D3632" />
                <circle cx="-12" cy="-3.5" r="2.3" fill="#78C8BE" />
                {/* Blocky Head */}
                <rect x="-12" y="-12" width="24" height="22.5" rx="6" fill="#DC9F77" />
                <rect x="-12" y="-12.5" width="24" height="19.5" rx="6" fill="#F3C19D" />
                <rect x="-12" y="-13" width="24" height="15.5" rx="5.8" fill="#FFE2CC" />
                <rect x="10.5" y="-1" width="3.8" height="4.4" rx="1.8" fill="#FFE2CC" />
                <path d="M -12.5 -2 L -12.5 -14 Q 0 -17 11 -11 L -3 -8 L -8 2 Z" fill="#5D3632" />
                <rect x="-6" y="-12" width="10" height="2" rx="1" fill="#85524C" />
                <rect x="-12" y="-13.5" width="22" height="4" rx="1.8" fill="#78C8BE" />
                <ellipse cx="3" cy="3.5" rx="2.3" ry="1.4" fill="#F28482" opacity="0.72" />
                <rect x="4" y="-3" width="3.8" height="4.8" rx="1.6" fill={EYE_INK} />
                <circle cx="6.2" cy="-1.7" r="0.95" fill="#FFFFFF" />
                <path d="M 6.5 5 Q 9.5 7.5 11.5 5" fill="none" stroke={EYE_INK} strokeWidth="1.7" strokeLinecap="round" />
              </g>

              {isTakingPhoto ? (
                <g transform="translate(14, -10)">
                  <rect x="-4" y="-5" width="12" height="9" rx="2.2" fill="#1E293B" />
                  <rect x="-4" y="-5.5" width="12" height="3" rx="1.2" fill="#475569" />
                  <circle cx="4" cy="-0.5" r="2.5" fill="#38BDF8" />
                  <circle cx="13" cy="-2" r="10" fill="#FEF08A" fillOpacity="0.82" />
                  <path d="M 13 -14 L 15 -4 L 25 -2 L 15 0 L 13 10 L 11 0 L 1 -2 L 11 -4 Z" fill="#FFFFFF" />
                </g>
              ) : isCleaning || hasCarriedItems ? (
                <g transform="translate(8, 3)">
                  <g className={isCleaning ? 'animate-server-clean-wipe' : ''}>
                    <rect x="-4" y="-3" width="13.5" height="6.8" rx="3" fill="#F3C19D" />
                    <rect x="-4" y="-3.5" width="13.5" height="4.8" rx="2.5" fill="#FFE2CC" />
                    <rect x="-4" y="-3.5" width="5" height="6.8" rx="2.4" fill="#F06271" />
                    {isCleaning && (
                      <g transform="translate(9.5, -1)">
                        <rect x="-4.5" y="-4" width="10" height="6" rx="2" fill="#FACC15" />
                        <rect x="-4.5" y="0" width="10" height="2.2" rx="1" fill="#2E9E6B" />
                        <circle cx="4" cy="-4.5" r="2.1" fill="#E0F2FE" />
                      </g>
                    )}
                    {renderHeldTraysAt(9, -6)}
                  </g>
                </g>
              ) : (
                <g transform="translate(-1.5, -1)">
                  <g className={walking ? 'animate-arm-swing' : ''}>
                    <rect x="-3" y="0" width="6.5" height="13.5" rx="2.8" fill="#F3C19D" />
                    <rect x="-3" y="0" width="6.5" height="9.5" rx="2.8" fill="#FFE2CC" />
                    <rect x="-3" y="-0.5" width="6.5" height="5" rx="2.2" fill="#F06271" />
                  </g>
                </g>
              )}
            </g>
          </g>
          {renderTrayBadges(direction === 'left' ? -18 : 18, -14)}
        </>
      )}
    </g>
  );
};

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
}> = ({ x, y, direction, isCooking, isWalking, carryingOrder }) => {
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
      <rect x={profile ? -12.5 : -13.5} y="-18" width={profile ? 25 : 27} height="6.8" rx="2.8" fill="#F1F5F9" />
      <circle cx="-6.5" cy="-21.5" r="7" fill="#FFFFFF" />
      <circle cx="6.5" cy="-21.5" r="7" fill="#FFFFFF" />
      <circle cx="0" cy="-24.8" r="8.2" fill="#FFFFFF" />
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
              <rect x="-3" y="0" width="6.5" height="9" rx="2.8" fill="#FFFFFF" />
              <circle cx="0.2" cy="12" r="3.1" fill="#FFE2CC" />
            </g>
          </g>

          <rect x="-14" y="-4" width="28" height="20.5" rx="6" fill="#CBD5E1" />
          <rect x="-14" y="-4.5" width="28" height="17" rx="6" fill="#EFF6FF" />
          <rect x="-14" y="-5" width="28" height="11" rx="5.5" fill="#FFFFFF" />
          <path d="M -7 -4 L 0 3.5 L 7 -4 Z" fill="#D94E5D" />
          <circle cx="0" cy="2" r="1.8" fill="#B91C1C" />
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
              <rect x="-3" y="0" width="6.5" height="9" rx="2.8" fill="#FFFFFF" />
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
                <ellipse cx="3" cy="3.2" rx="2.2" ry="1.3" fill="#F28482" opacity="0.72" />
                <rect x="4" y="-2.5" width="3.6" height="4.6" rx="1.5" fill={EYE_INK} />
                <circle cx="6.1" cy="-1.3" r="0.9" fill="#FFFFFF" />
                <path d="M 5 4.8 Q 8.5 2.5 11.5 4.8" fill="none" stroke="#4A2C2A" strokeWidth="2.2" strokeLinecap="round" />
                {renderChefToque(true)}
              </g>

              <g transform="translate(8, 2)">
                <g className={walking && !carryingOrder ? 'animate-arm-swing' : ''}>
                  <rect x="-4" y="-3" width="13.5" height="6.8" rx="3" fill="#CBD5E1" />
                  <rect x="-4" y="-3.5" width="13.5" height="4.8" rx="2.5" fill="#FFFFFF" />
                  <circle cx="9.2" cy="-1" r="2.8" fill="#FFE2CC" />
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
