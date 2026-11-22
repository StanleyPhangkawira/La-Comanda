import React, { useId } from 'react';
import {
  BistroColor,
  CustomerArchetype,
  PartyPhase,
} from '../types/game';
import { BISTRO_COLOR_THEMES } from '../engine/tableProgression';
import { CHARACTER_STYLES, EYE_INK, SHADOW_INK } from './characters/characterPalettes';
import {
  ArtistFrontHeadAccessory,
  ArtistFrontTorsoDetails,
  ArtistSideHeadAccessory,
  ArtistSideTorsoDetails,
  CoupleFrontDetails,
  CoupleHeadHair,
  CoupleSideDetails,
  NerdFrontHeadAccessory,
  NerdFrontTorsoDetails,
  NerdSideHeadAccessory,
  NerdSideTorsoDetails,
  WriterFrontHeadAccessory,
  WriterFrontTorsoDetails,
  WriterSideHeadAccessory,
  WriterSideTorsoDetails,
} from './characters/SpecialArchetypeSVGs';
import { CustomerBackSpriteSVG } from './characters/CustomerBackSpriteSVG';

export { ChefWorkerSVG, ServerWorkerSVG } from './characters/WorkerSpritesSVGs';
export { BistroStylistSVG } from './characters/SpecialArchetypeSVGs';

interface VoxelCustomerSVGProps {
  x: number;
  y: number;
  variant: number;
  archetype?: CustomerArchetype;
  facing?: 'left' | 'right' | 'front' | 'back';
  served: boolean;
  isCurrentTarget: boolean;
  seatIndex: number;
  size?: 'normal' | 'mini';
  scaleMult?: number;
  isAngry?: boolean;
  isAnnoyed?: boolean;
  isHappy?: boolean;
  isHovered?: boolean;
  colorId?: BistroColor;
  phase?: PartyPhase;
  genderHint?: 'man' | 'woman';
  hideReadingMenu?: boolean;
}


/**
 * Lineless Blocky 2.5D Voxel Customer SVG:
 * - Zero dark outlines; defined by bright top planes, front depth lips & specular bevels
 * - Strict two-layer SVG rig (outer static translate, inner CSS animation) so heads/arms never collapse
 */
export const VoxelCustomerSVG: React.FC<VoxelCustomerSVGProps> = ({
  x,
  y,
  variant,
  archetype = 'REGULAR',
  facing = 'right',
  served,
  isCurrentTarget,
  seatIndex,
  size = 'normal',
  scaleMult = 1,
  isAngry = false,
  isAnnoyed = false,
  isHappy = false,
  isHovered = false,
  colorId,
  phase,
  genderHint = 'man',
  hideReadingMenu = false,
}) => {
  if (facing === 'back') {
    return (
      <CustomerBackSpriteSVG
        x={x}
        y={y}
        variant={variant}
        archetype={archetype}
        genderHint={genderHint}
        served={served}
        isCurrentTarget={isCurrentTarget}
        seatIndex={seatIndex}
        size={size}
        scaleMult={scaleMult}
        isAngry={isAngry}
        isAnnoyed={isAnnoyed}
        isHappy={isHappy || phase === 'CELEBRATING_PAYMENT'}
        colorId={colorId}
        phase={phase}
        hideReadingMenu={hideReadingMenu}
      />
    );
  }

  const baseStyle = CHARACTER_STYLES[Math.abs(variant) % CHARACTER_STYLES.length];
  const animDelay = `${(seatIndex * 0.37) % 1.8}s`;
  const blinkDelay = `${(seatIndex * 0.9 + variant * 0.4) % 3.2}s`;
  const scale = (size === 'mini' ? 0.85 : 1.18) * scaleMult;
  const showHappy = isHappy || phase === 'CELEBRATING_PAYMENT';
  const raiseFrontRightArm = showHappy || isHovered;
  const showAngry = isAngry && !served && !showHappy;
  const showAnnoyed = isAnnoyed && !showHappy && !showAngry;
  const hasTenseFace = showAngry || showAnnoyed;
  const isReading = !showHappy && phase === 'READING_MENU';
  const isEating =
    !showHappy &&
    (phase === 'EATING' ||
      phase === 'EATING_DESSERT' ||
      (served && !phase));

  const colorTheme = colorId ? BISTRO_COLOR_THEMES[colorId] : null;
  let shirtTop = colorTheme ? colorTheme.clothHex : baseStyle.shirtTop;
  let shirtFront = colorTheme ? colorTheme.trimHex : baseStyle.shirtFront;
  let shirtShadow = colorTheme ? colorTheme.darkHex : baseStyle.shirtShadow;
  let shirtAccent = colorTheme ? colorTheme.badgeBg : baseStyle.shirtAccent;
  let hairTop = baseStyle.hairTop;
  let hairFront = baseStyle.hairFront;
  let hairHighlight = baseStyle.hairHighlight;

  if (archetype === 'OLD_MAN') {
    hairTop = '#E2E8F0';
    hairFront = '#94A3B8';
    hairHighlight = '#FFFFFF';
    if (!colorTheme) {
      shirtTop = '#A3835D';
      shirtFront = '#755A3B';
      shirtShadow = '#523C25';
      shirtAccent = '#F6EBDC';
    }
  } else if (archetype === 'BUSINESS_WOMAN' && !colorTheme) {
    shirtTop = '#475569';
    shirtFront = '#334155';
    shirtShadow = '#1E293B';
    shirtAccent = '#FBCFE8';
  } else if (archetype === 'BUSINESSMAN' && !colorTheme) {
    shirtTop = '#264975';
    shirtFront = '#1A3456';
    shirtShadow = '#10223B';
    shirtAccent = '#FDE68A';
  } else if (archetype === 'TOURIST' && !colorTheme) {
    shirtTop = '#18B8A8';
    shirtFront = '#0F7F75';
    shirtShadow = '#0B5A53';
    shirtAccent = '#FEF3C7';
  } else if (archetype === 'CRITIC' && !colorTheme) {
    shirtTop = '#7C2D50';
    shirtFront = '#581C38';
    shirtShadow = '#3B0F24';
    shirtAccent = '#FDE68A';
  } else if (archetype === 'WRITER' && !colorTheme) {
    shirtTop = '#3B8A70';
    shirtFront = '#276550';
    shirtShadow = '#1A4537';
    shirtAccent = '#FEF3C7';
  } else if (archetype === 'NERD' && !colorTheme) {
    shirtTop = '#4F5D8C';
    shirtFront = '#384369';
    shirtShadow = '#242B47';
    shirtAccent = '#E0E7FF';
  } else if (archetype === 'ARTIST' && !colorTheme) {
    shirtTop = '#5F8F47';
    shirtFront = '#42682F';
    shirtShadow = '#2B471E';
    shirtAccent = '#FEF2F2';
  } else if (archetype === 'COUPLE' && !colorTheme) {
    if (genderHint === 'woman') {
      shirtTop = '#BE3E6A';
      shirtFront = '#912A4E';
      shirtShadow = '#631934';
      shirtAccent = '#FDE68A';
    } else {
      shirtTop = '#37486B';
      shirtFront = '#24314D';
      shirtShadow = '#151E33';
      shirtAccent = '#FFFDF7';
    }
  }

  const shadowId = `char-shadow-${useId().replace(/:/g, '')}`;

  // ============================================================================
  // FRONT-FACING BLOCKY 2.5D VOXEL VIEW (Waiting Queue)
  // ============================================================================
  if (facing === 'front') {
    return (
      <g transform={`translate(${x}, ${y}) scale(${scale})`}>
        <defs>
          <radialGradient id={shadowId} cx="42%" cy="42%" r="60%">
            <stop offset="0%" stopColor={SHADOW_INK} stopOpacity="0.34" />
            <stop offset="65%" stopColor={SHADOW_INK} stopOpacity="0.14" />
            <stop offset="100%" stopColor={SHADOW_INK} stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Soft Gradient Floor Shadow */}
        <ellipse cx="4" cy="24.5" rx="20" ry="7.4" fill={`url(#${shadowId})`} />

        <g
          className={
            showHappy
              ? 'animate-happy-jump'
              : hasTenseFace
              ? 'animate-angry-jitter'
              : 'animate-voxel-bob'
          }
          style={{ animationDelay: showHappy ? `${(seatIndex * 0.08) % 0.25}s` : animDelay }}
        >
          {/* Blocky 2.5D Voxel Shoes */}
          <g>
            <rect x="-10.5" y="15.5" width="8.5" height="7.5" rx="2.6" fill="#2A1C25" />
            <rect x="-10.5" y="14.5" width="8.5" height="5.5" rx="2.4" fill="#46313E" />
            <rect x="-9" y="15.2" width="5.5" height="2" rx="1" fill="#FFFDF7" fillOpacity="0.32" />

            <rect x="2" y="15.5" width="8.5" height="7.5" rx="2.6" fill="#2A1C25" />
            <rect x="2" y="14.5" width="8.5" height="5.5" rx="2.4" fill="#46313E" />
            <rect x="3.5" y="15.2" width="5.5" height="2" rx="1" fill="#FFFDF7" fillOpacity="0.32" />
          </g>

          {/* Left & Right Blocky 2.5D Arms */}
          <g>
            <rect x="-18.5" y="-2" width="6.8" height="14" rx="2.8" fill={shirtFront} />
            <rect x="-18.5" y="-2.5" width="6.8" height="10.5" rx="2.8" fill={shirtTop} />
            <rect x="-18.5" y="7.5" width="6.8" height="2.4" rx="1" fill={shirtAccent} />
            <rect x="-17.8" y="10.8" width="5.5" height="5" rx="2" fill={baseStyle.skinFront} />
            <rect x="-17.8" y="10.2" width="5.5" height="3.6" rx="1.8" fill={baseStyle.skinTop} />

            <g className={showHappy ? 'animate-happy-arm-front' : isHovered ? 'animate-hover-hand' : ''}>
              <rect x="11.7" y={raiseFrontRightArm ? -14 : -2} width="6.8" height="14" rx="2.8" fill={shirtFront} />
              <rect x="11.7" y={raiseFrontRightArm ? -14.5 : -2.5} width="6.8" height="10.5" rx="2.8" fill={shirtTop} />
              <rect x="11.7" y={raiseFrontRightArm ? -12 : 7.5} width="6.8" height="2.4" rx="1" fill={shirtAccent} />
              <rect x="12.3" y={raiseFrontRightArm ? -18.5 : 10.8} width="5.5" height="5" rx="2" fill={baseStyle.skinFront} />
              <rect x="12.3" y={raiseFrontRightArm ? -19 : 10.2} width="5.5" height="3.6" rx="1.8" fill={baseStyle.skinTop} />
            </g>
          </g>

          {/* Blocky 2.5D Voxel Torso Slab */}
          <rect x="-13" y="-4" width="26" height="21" rx="5.5" fill={shirtShadow} />
          <rect x="-13" y="-4.5" width="26" height="18" rx="5.5" fill={shirtFront} />
          <rect x="-13" y="-5" width="26" height="13.5" rx="5.2" fill={shirtTop} />
          {/* Top Rim Specular Bevel */}
          <rect x="-10" y="-4" width="20" height="2.2" rx="1.1" fill="#FFFFFF" fillOpacity="0.28" />

          {/* Lineless Collar & Archetype Chest Details */}
          <path d="M -5.5 -4.5 L 0 2.5 L 5.5 -4.5 Z" fill={shirtAccent} />
          {archetype === 'REGULAR' && (
            <g>
              <rect x="-1.2" y="4.5" width="2.4" height="2.4" rx="1" fill={shirtAccent} />
              <rect x="-1.2" y="9" width="2.4" height="2.4" rx="1" fill={shirtAccent} />
              <rect x="4.5" y="3.5" width="5" height="4.8" rx="1.4" fill={shirtFront} />
              <rect x="4.5" y="3.5" width="5" height="1.5" rx="0.7" fill={shirtAccent} />
            </g>
          )}
          {archetype === 'BUSINESSMAN' && (
            <g>
              <path d="M -2.3 -2.2 L 2.3 -2.2 L 3.2 9.5 L 0 13.5 L -3.2 9.5 Z" fill="#E11D48" />
              <path d="M -2 -2.2 L 2 -2.2 L 2.5 5 L -2.5 5 Z" fill="#FB7185" fillOpacity="0.4" />
              <rect x="4.8" y="3" width="4.8" height="2.6" rx="0.9" fill="#FFFDF7" />
            </g>
          )}
          {archetype === 'BUSINESS_WOMAN' && (
            <g>
              <path d="M -7.5 -4.5 L -1 5.5 L -4.2 8.5 L -9.6 -1 Z" fill="#F8FAFC" />
              <path d="M 7.5 -4.5 L 1 5.5 L 4.2 8.5 L 9.6 -1 Z" fill="#F8FAFC" />
              <circle cx="-2.4" cy="3.2" r="1.2" fill="#FDE68A" />
              <circle cx="0" cy="4.6" r="1.2" fill="#FDE68A" />
              <circle cx="2.4" cy="3.2" r="1.2" fill="#FDE68A" />
            </g>
          )}
          {archetype === 'OLD_MAN' && (
            <g>
              <rect x="-5" y="-4" width="10" height="19" rx="3" fill="#EAE0CE" />
              <rect x="-1" y="-4" width="2" height="19" fill="#C8B69A" />
              <circle cx="0" cy="3.5" r="1.2" fill="#645544" />
              <circle cx="0" cy="8.5" r="1.2" fill="#645544" />
            </g>
          )}
          {archetype === 'TOURIST' && (
            <g>
              <circle cx="-6" cy="4" r="2.1" fill="#FDE68A" fillOpacity="0.7" />
              <circle cx="6.5" cy="2" r="1.7" fill="#FFFDF7" fillOpacity="0.55" />
              <path d="M -8 -4.5 L 0 4.5 L 8 -4.5" fill="none" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="-5.5" y="2.8" width="11" height="8" rx="2.4" fill="#1E293B" />
              <rect x="-5.5" y="2.8" width="11" height="2.8" rx="1.4" fill="#475569" />
              <circle cx="0" cy="7.2" r="2.6" fill="#38BDF8" />
              <circle cx="-0.8" cy="6.4" r="0.9" fill="#E0F2FE" />
            </g>
          )}
          {archetype === 'CRITIC' && (
            <g>
              <path d="M -6.5 -4.5 L 0 5.5 L 6.5 -4.5 Z" fill="#FFFDF7" />
              <path d="M -4.2 -1 L 0 1 L 4.2 -1 L 4.2 2.2 L 0 0.8 L -4.2 2.2 Z" fill="#F59E0B" />
              {/* Gold Critic Star Lapel Pin */}
              <path
                transform="translate(6.2, 4.2) scale(0.7)"
                d="M 0 -5 L 1.5 -1.6 L 5 -1.4 L 2.2 0.9 L 3.1 4.5 L 0 2.5 L -3.1 4.5 L -2.2 0.9 L -5 -1.4 L -1.5 -1.6 Z"
                fill="#FACC15"
              />
            </g>
          )}
          {archetype === 'WRITER' && <WriterFrontTorsoDetails />}
          {archetype === 'NERD' && <NerdFrontTorsoDetails />}
          {archetype === 'ARTIST' && <ArtistFrontTorsoDetails />}
          {archetype === 'COUPLE' && <CoupleFrontDetails gender={genderHint} />}

          {/* Static Neck Anchor -> Blocky 2.5D Voxel Head */}
          <g transform="translate(0, -18.5)">
            {/* Voxel Ears */}
            <rect x="-15.5" y="-2" width="4" height="6.2" rx="2" fill={baseStyle.skinFront} />
            <rect x="11.5" y="-2" width="4" height="6.2" rx="2" fill={baseStyle.skinFront} />

            {/* Blocky Head Cube (Shadow Lip + Mid Skin + Top Forehead Highlight) */}
            <rect x="-13" y="-12.5" width="26" height="24" rx="6.2" fill={baseStyle.skinShadow} />
            <rect x="-13" y="-13" width="26" height="21" rx="6.2" fill={baseStyle.skinFront} />
            <rect x="-13" y="-13.5" width="26" height="17" rx="6" fill={baseStyle.skinTop} />
            <rect x="-9" y="-12.2" width="18" height="2.4" rx="1.2" fill="#FFFFFF" fillOpacity="0.32" />

            {/* Freckles & Cheeks */}
            <ellipse
              cx="-7.8"
              cy="3.4"
              rx={hasTenseFace ? 3.2 : 2.5}
              ry={hasTenseFace ? 1.8 : 1.5}
              fill={hasTenseFace ? '#E11D48' : baseStyle.cheek}
              opacity={hasTenseFace ? 0.85 : 0.72}
            />
            <ellipse
              cx="7.8"
              cy="3.4"
              rx={hasTenseFace ? 3.2 : 2.5}
              ry={hasTenseFace ? 1.8 : 1.5}
              fill={hasTenseFace ? '#E11D48' : baseStyle.cheek}
              opacity={hasTenseFace ? 0.85 : 0.72}
            />
            {baseStyle.hasFreckles && (
              <g fill="#B86B4B" opacity="0.58">
                <circle cx="-6.8" cy="1.8" r="0.65" />
                <circle cx="-9" cy="2.3" r="0.65" />
                <circle cx="6.8" cy="1.8" r="0.65" />
                <circle cx="9" cy="2.3" r="0.65" />
              </g>
            )}

            {/* Blinking Voxel Eyes */}
            <g className="animate-voxel-blink" style={{ animationDelay: blinkDelay }}>
              <rect x="-7.4" y="-3.2" width="3.8" height="5" rx="1.6" fill={EYE_INK} />
              <circle cx="-4.8" cy="-1.8" r="1.05" fill="#FFFFFF" />
              <rect x="3.6" y="-3.2" width="3.8" height="5" rx="1.6" fill={EYE_INK} />
              <circle cx="6.2" cy="-1.8" r="1.05" fill="#FFFFFF" />
            </g>

            {/* Eyebrows */}
            {hasTenseFace ? (
              <>
                <line x1="-8.5" y1="-5.8" x2="-3" y2="-3.6" stroke={EYE_INK} strokeWidth="2.1" strokeLinecap="round" />
                <line x1="8.5" y1="-5.8" x2="3" y2="-3.6" stroke={EYE_INK} strokeWidth="2.1" strokeLinecap="round" />
              </>
            ) : (
              <>
                <rect x="-8" y="-6.2" width="4.8" height="1.7" rx="0.85" fill={archetype === 'OLD_MAN' ? '#CBD5E1' : hairFront} />
                <rect x="3.2" y="-6.2" width="4.8" height="1.7" rx="0.85" fill={archetype === 'OLD_MAN' ? '#CBD5E1' : hairFront} />
              </>
            )}

            {/* Mouth */}
            <path
              d={hasTenseFace ? 'M -3.5 6.8 Q 0 4 3.5 6.8' : 'M -3.6 4.8 Q 0 7.6 3.6 4.8'}
              fill="none"
              stroke={EYE_INK}
              strokeWidth="1.9"
              strokeLinecap="round"
            />

            {/* Lineless Blocky Voxel Hair / Hats */}
            {archetype === 'OLD_MAN' ? (
              <g>
                <rect x="-14" y="-11" width="4.5" height="10" rx="2.2" fill={hairFront} />
                <rect x="9.5" y="-11" width="4.5" height="10" rx="2.2" fill={hairFront} />
                <rect x="-12" y="-15" width="24" height="5.5" rx="2.8" fill={hairTop} />
                <path d="M -5.5 3.6 Q 0 1 5.5 3.6 Q 2.5 6 0 4.8 Q -2.5 6 -5.5 3.6 Z" fill="#F1F5F9" />
                <circle cx="-5.5" cy="-1.2" r="4" fill="#FFFFFF" fillOpacity="0.18" stroke="#475569" strokeWidth="1.5" />
                <circle cx="5.5" cy="-1.2" r="4" fill="#FFFFFF" fillOpacity="0.18" stroke="#475569" strokeWidth="1.5" />
                <line x1="-1.5" y1="-1.2" x2="1.5" y2="-1.2" stroke="#475569" strokeWidth="1.5" />
              </g>
            ) : archetype === 'BUSINESS_WOMAN' ? (
              <g>
                <rect x="-7" y="-22.5" width="14" height="9" rx="4.5" fill="#2A1D29" />
                <rect x="-5.5" y="-21.5" width="11" height="5" rx="2.5" fill="#463144" />
                <rect x="-8" y="-15.2" width="16" height="3" rx="1.5" fill="#F9A8D4" />
                <rect x="-13.8" y="-15.5" width="27.6" height="9.5" rx="4.5" fill="#3D2B3B" />
                <rect x="-12" y="-14.5" width="24" height="3.2" rx="1.6" fill="#5A4257" />
              </g>
            ) : archetype === 'BUSINESSMAN' ? (
              <g>
                <rect x="-13.8" y="-15.5" width="27.6" height="9.5" rx="4" fill="#2D221D" />
                <rect x="-11.5" y="-17.5" width="21" height="6" rx="3" fill="#4A3830" />
                <rect x="-9" y="-16.5" width="15" height="2" rx="1" fill="#6F564B" />
              </g>
            ) : archetype === 'TOURIST' ? (
              <g>
                <ellipse cx="0" cy="-10.5" rx="20" ry="5" fill="#EAB308" />
                <ellipse cx="0" cy="-11.5" rx="19" ry="4.4" fill="#FDE68A" />
                <rect x="-10" y="-20.5" width="20" height="10" rx="4" fill="#F59E0B" />
                <rect x="-10" y="-21" width="20" height="6.5" rx="3.5" fill="#FBBF24" />
                <rect x="-10.2" y="-13.2" width="20.4" height="3.2" rx="1.5" fill="#0F766E" />
                <circle cx="6.5" cy="-11.6" r="2" fill="#F43F5E" />
              </g>
            ) : archetype === 'CRITIC' ? (
              <g>
                {/* Plum Critic Velvet Beret & Gold Monocle */}
                <rect x="-13.5" y="-11" width="27" height="5.5" rx="2.5" fill="#2A1824" />
                <ellipse cx="-1" cy="-13.5" rx="16.5" ry="6.2" fill="#581C38" />
                <ellipse cx="-1" cy="-15.2" rx="15.5" ry="5.2" fill="#9D174D" />
                <rect x="-2" y="-21.8" width="3.6" height="3" rx="1.4" fill="#FACC15" />
                <circle cx="5.6" cy="-1.1" r="4.3" fill="#FEF9C3" fillOpacity="0.22" stroke="#F59E0B" strokeWidth="1.7" />
                <path d="M 9.6 0.2 Q 11.5 6 9 11" fill="none" stroke="#F59E0B" strokeWidth="1.1" />
                <path d="M -4.2 3.2 Q 0 1.4 4.2 3.2" fill="none" stroke="#2A1824" strokeWidth="1.5" strokeLinecap="round" />
              </g>
            ) : archetype === 'WRITER' ? (
              <WriterFrontHeadAccessory hairTop={hairTop} />
            ) : archetype === 'NERD' ? (
              <NerdFrontHeadAccessory hairTop={hairTop} hairFront={hairFront} hairHighlight={hairHighlight} />
            ) : archetype === 'ARTIST' ? (
              <ArtistFrontHeadAccessory hairTop={hairTop} hairFront={hairFront} />
            ) : archetype === 'COUPLE' ? (
              <CoupleHeadHair
                gender={genderHint}
                facing="front"
                hairTop={hairTop}
                hairFront={hairFront}
                hairHighlight={hairHighlight}
              />
            ) : (
              <g>
                {baseStyle.hairStyle === 'spiky' && (
                  <g>
                    <path
                      d="M -14 -6 L -12 -18 L -5 -13 L 0 -21 L 6 -13 L 12 -18 L 14 -6 Z"
                      fill={hairTop}
                    />
                    <rect x="-13.5" y="-10" width="27" height="4.5" rx="2.2" fill={hairFront} />
                    <rect x="-7" y="-16" width="5" height="2" rx="1" fill={hairHighlight} />
                  </g>
                )}
                {baseStyle.hairStyle === 'buns' && (
                  <g>
                    <rect x="-17" y="-19" width="9" height="9" rx="4.2" fill={hairFront} />
                    <rect x="-16" y="-19.5" width="7" height="6" rx="3" fill={hairTop} />
                    <rect x="8" y="-19" width="9" height="9" rx="4.2" fill={hairFront} />
                    <rect x="9" y="-19.5" width="7" height="6" rx="3" fill={hairTop} />
                    <rect x="-13.5" y="-15" width="27" height="8.5" rx="4" fill={hairTop} />
                  </g>
                )}
                {baseStyle.hairStyle === 'afro' && (
                  <g>
                    <rect x="-18" y="-20" width="36" height="16.5" rx="8" fill={hairFront} />
                    <rect x="-17" y="-21" width="34" height="13" rx="6.5" fill={hairTop} />
                    <rect x="-10" y="-19" width="18" height="3" rx="1.5" fill={hairHighlight} />
                  </g>
                )}
                {baseStyle.hairStyle === 'beret' && (
                  <g>
                    <rect x="-13.5" y="-11" width="27" height="5.5" rx="2.5" fill={hairFront} />
                    <ellipse cx="-1" cy="-13.5" rx="16" ry="6.2" fill="#B83B3B" />
                    <ellipse cx="-1" cy="-15" rx="15" ry="5.2" fill="#E36363" />
                    <rect x="-2" y="-21.5" width="3.6" height="3" rx="1.4" fill="#9E3333" />
                  </g>
                )}
                {baseStyle.hairStyle === 'cap' && (
                  <g>
                    <rect x="-14" y="-17.5" width="28" height="10" rx="5" fill="#2A6585" />
                    <rect x="-13.5" y="-18" width="27" height="8" rx="4.5" fill="#3B82A6" />
                    <circle cx="0" cy="-13" r="2.2" fill="#FDE68A" />
                    <rect x="-15" y="-9.5" width="30" height="4.2" rx="2" fill="#1E4B63" />
                  </g>
                )}
                {baseStyle.hairStyle === 'beanie' && (
                  <g>
                    <rect x="-14" y="-19" width="28" height="11" rx="5.5" fill="#E09F3E" />
                    <rect x="-15" y="-11.5" width="30" height="5.2" rx="2.4" fill="#B87A1E" />
                    <rect x="-4" y="-23.5" width="8" height="6" rx="3" fill="#FFF3B0" />
                  </g>
                )}
                {baseStyle.hairStyle === 'glasses' && (
                  <g>
                    <rect x="-13.8" y="-15" width="27.6" height="8.5" rx="4" fill={hairTop} />
                    <rect x="-10" y="-14" width="18" height="2" rx="1" fill={hairHighlight} />
                    <circle cx="-5.5" cy="-1.2" r="4" fill="#FFFFFF" fillOpacity="0.18" stroke="#334155" strokeWidth="1.6" />
                    <circle cx="5.5" cy="-1.2" r="4" fill="#FFFFFF" fillOpacity="0.18" stroke="#334155" strokeWidth="1.6" />
                    <line x1="-1.5" y1="-1.2" x2="1.5" y2="-1.2" stroke="#334155" strokeWidth="1.6" />
                  </g>
                )}
              </g>
            )}
          </g>

          {/* Bob Side Hair Locks (kept below eyes/mouth so face stays crisp) */}
          {archetype !== 'OLD_MAN' &&
            archetype !== 'BUSINESS_WOMAN' &&
            archetype !== 'BUSINESSMAN' &&
            archetype !== 'TOURIST' &&
            archetype !== 'CRITIC' &&
            archetype !== 'WRITER' &&
            archetype !== 'NERD' &&
            archetype !== 'ARTIST' &&
            archetype !== 'COUPLE' &&
            baseStyle.hairStyle === 'bob' && (
              <g transform="translate(0, -18.5)">
                <rect x="-15.2" y="-12" width="4.4" height="17" rx="2" fill={hairFront} />
                <rect x="10.8" y="-12" width="4.4" height="17" rx="2" fill={hairFront} />
                <rect x="-14" y="-16" width="28" height="9" rx="4.5" fill={hairTop} />
                <rect x="-8" y="-14.5" width="14" height="2" rx="1" fill={hairHighlight} />
              </g>
            )}

          {/* Angry Puff or Ring-Annoyed Cross-Vein Mark */}
          {showAngry && (
            <g transform="translate(13, -36)">
              <g className="animate-angry-particle">
                <circle cx="0" cy="0" r="4.5" fill="#F43F5E" />
                <circle cx="4" cy="-3" r="3" fill="#FB7185" />
              </g>
            </g>
          )}
          {showAnnoyed && (
            <g transform="translate(12, -35)" className="animate-annoyed-tick">
              <circle cx="0" cy="0" r="7.5" fill="#FFF1F2" />
              <path d="M -4 -1.5 Q -1.2 -1.2 -1.5 -4 M 4 -1.5 Q 1.2 -1.2 1.5 -4 M -4 1.5 Q -1.2 1.2 -1.5 4 M 4 1.5 Q 1.2 1.2 1.5 4" fill="none" stroke="#E11D48" strokeWidth="1.9" strokeLinecap="round" />
            </g>
          )}
        </g>
      </g>
    );
  }

  // ============================================================================
  // SIDE-PROFILE BLOCKY 2.5D VOXEL VIEW (Seated Left / Right)
  // Strict two-layer rigging: static outer translate + inner CSS animated group!
  // ============================================================================
  const flipX = facing === 'left' ? -1 : 1;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <defs>
        <radialGradient id={shadowId} cx="40%" cy="42%" r="60%">
          <stop offset="0%" stopColor={SHADOW_INK} stopOpacity="0.32" />
          <stop offset="65%" stopColor={SHADOW_INK} stopOpacity="0.14" />
          <stop offset="100%" stopColor={SHADOW_INK} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Soft Gradient Floor Shadow */}
      <ellipse cx="4" cy="21" rx="19" ry="7.2" fill={`url(#${shadowId})`} />

      <g transform={`scale(${flipX}, 1)`}>
        <g
          className={
            showHappy
              ? 'animate-happy-jump'
              : hasTenseFace
              ? 'animate-angry-jitter'
              : ''
          }
          style={{ animationDelay: showHappy ? `${(seatIndex * 0.08) % 0.25}s` : animDelay }}
        >
          {/* Side-Profile Blocky 2.5D Voxel Torso */}
          <rect x="-12.5" y="-4" width="24" height="22" rx="6" fill={shirtShadow} />
          <rect x="-12.5" y="-4.5" width="24" height="18.5" rx="6" fill={shirtFront} />
          <rect x="-12.5" y="-5" width="24" height="13" rx="5.5" fill={shirtTop} />
          <rect x="-9" y="-4" width="17" height="2.2" rx="1.1" fill="#FFFFFF" fillOpacity="0.28" />

          {/* Lineless Collar & Chest Details */}
          <path d="M 1.5 -4.5 L 10.5 2 L 4 6.8 Z" fill={shirtAccent} />
          {archetype === 'REGULAR' && (
            <g>
              <rect x="6.5" y="6" width="2.2" height="2.2" rx="1" fill={shirtAccent} />
              <rect x="6.5" y="10.5" width="2.2" height="2.2" rx="1" fill={shirtAccent} />
            </g>
          )}
          {archetype === 'BUSINESSMAN' && (
            <g>
              <path d="M 6 -2 L 9.8 6.5 L 7 13.5 L 4.2 6.5 Z" fill="#E11D48" />
              <rect x="-2" y="4" width="5" height="2.6" rx="0.8" fill="#FFFDF7" />
            </g>
          )}
          {archetype === 'BUSINESS_WOMAN' && (
            <g>
              <path d="M 3 -3.5 L 10.2 3 L 5.8 10 L 1 3 Z" fill="#F8FAFC" />
              <circle cx="6.2" cy="4.8" r="1.1" fill="#FDE68A" />
            </g>
          )}
          {archetype === 'OLD_MAN' && (
            <g>
              <rect x="2.5" y="-2" width="4.8" height="16" rx="2" fill="#EAE0CE" />
              <circle cx="4.9" cy="3.5" r="1.1" fill="#645544" />
              <circle cx="4.9" cy="8.8" r="1.1" fill="#645544" />
            </g>
          )}
          {archetype === 'TOURIST' && (
            <g>
              <circle cx="-4.5" cy="2.8" r="2" fill="#FDE68A" fillOpacity="0.65" />
              <line x1="-6" y1="-3" x2="6.5" y2="7" stroke="#1E293B" strokeWidth="2.3" strokeLinecap="round" />
              <rect x="2" y="4" width="11" height="8" rx="2.2" fill="#1E293B" />
              <rect x="2" y="4" width="11" height="2.5" rx="1.2" fill="#475569" />
              <circle cx="8" cy="8.3" r="2.3" fill="#38BDF8" />
              <circle cx="7.2" cy="7.5" r="0.8" fill="#E0F2FE" />
            </g>
          )}
          {archetype === 'CRITIC' && (
            <g>
              <path d="M 3 -3.5 L 10.5 2 L 6 8 L 2 2 Z" fill="#FFFDF7" />
              <path d="M 5.5 0.5 L 9.5 3.5 L 6.5 6.2 Z" fill="#F59E0B" />
              <path
                transform="translate(-3.2, 4) scale(0.65)"
                d="M 0 -5 L 1.5 -1.6 L 5 -1.4 L 2.2 0.9 L 3.1 4.5 L 0 2.5 L -3.1 4.5 L -2.2 0.9 L -5 -1.4 L -1.5 -1.6 Z"
                fill="#FACC15"
              />
            </g>
          )}
          {archetype === 'WRITER' && <WriterSideTorsoDetails />}
          {archetype === 'NERD' && <NerdSideTorsoDetails />}
          {archetype === 'ARTIST' && <ArtistSideTorsoDetails />}
          {archetype === 'COUPLE' && <CoupleSideDetails gender={genderHint} />}

          {/* TWO-LAYER HEAD RIG: Outer static translate, inner CSS animation! */}
          <g transform="translate(0, -18.5)">
            <g
              className={
                isEating
                  ? 'animate-eating-head'
                  : isReading
                  ? 'animate-reading-head'
                  : !showHappy && !hasTenseFace
                  ? 'animate-seated-head-idle'
                  : ''
              }
              style={{ animationDelay: animDelay }}
            >
              {/* Blocky Voxel Head Cube */}
              <rect x="-12" y="-12" width="24.5" height="23.5" rx="6.2" fill={baseStyle.skinShadow} />
              <rect x="-12" y="-12.5" width="24.5" height="20.5" rx="6.2" fill={baseStyle.skinFront} />
              <rect x="-12" y="-13" width="24.5" height="16.5" rx="6" fill={baseStyle.skinTop} />
              <rect x="-8" y="-11.8" width="16" height="2.2" rx="1.1" fill="#FFFFFF" fillOpacity="0.3" />

              {/* Voxel Ear & Profile Nose */}
              <rect x="-13.5" y="-1.5" width="4.2" height="6" rx="2" fill={baseStyle.skinFront} />
              {archetype === 'BUSINESS_WOMAN' && (
                <circle cx="-11.4" cy="5.2" r="1.5" fill="#FFFDF7" />
              )}
              <rect x="10.8" y="-0.8" width="4.2" height="4.8" rx="2" fill={baseStyle.skinTop} />

              {/* Lineless Blocky Hair / Hats */}
              {archetype === 'OLD_MAN' ? (
                <g>
                  <path
                    d="M -13 -3.5 C -14 -12 -3 -14.5 7 -12 L -2 -7.5 L -6 4.5 L -13 4.5 Z"
                    fill={hairTop}
                  />
                  <path d="M 3.5 5 Q 8.5 2.4 13.5 5.8 Q 9 7.8 3.5 6.2 Z" fill="#F1F5F9" />
                  <circle cx="6.2" cy="-1.2" r="4" fill="#FFFFFF" fillOpacity="0.18" stroke="#475569" strokeWidth="1.5" />
                  <line x1="-10" y1="-2" x2="2.2" y2="-1.2" stroke="#475569" strokeWidth="1.4" />
                </g>
              ) : archetype === 'BUSINESS_WOMAN' ? (
                <g>
                  <rect x="-13.5" y="-15.5" width="25" height="9" rx="4.2" fill="#3D2B3B" />
                  <rect x="-18.5" y="-11" width="10" height="10" rx="4.8" fill="#2A1D29" />
                  <rect x="-17" y="-10" width="6" height="6" rx="3" fill="#4B3649" />
                  <line x1="-14.5" y1="-10.5" x2="-10" y2="-5" stroke="#F9A8D4" strokeWidth="1.6" strokeLinecap="round" />
                </g>
              ) : archetype === 'BUSINESSMAN' ? (
                <g>
                  <rect x="-13.2" y="-15.2" width="24" height="8.5" rx="4" fill="#2D221D" />
                  <rect x="-9" y="-17.2" width="18" height="5.5" rx="2.6" fill="#4A3830" />
                  <rect x="-13.2" y="-10" width="5" height="11" rx="2.2" fill="#2D221D" />
                </g>
              ) : archetype === 'TOURIST' ? (
                <g>
                  <ellipse cx="0.5" cy="-9.5" rx="18" ry="4.5" fill="#EAB308" />
                  <ellipse cx="0.5" cy="-10.5" rx="17" ry="4" fill="#FDE68A" />
                  <rect x="-9" y="-19.5" width="18" height="9.5" rx="4" fill="#F59E0B" />
                  <rect x="-9" y="-20" width="18" height="6" rx="3.2" fill="#FBBF24" />
                  <rect x="-9.5" y="-12.8" width="19" height="3" rx="1.4" fill="#0F766E" />
                  <circle cx="5.5" cy="-11.3" r="1.9" fill="#F43F5E" />
                </g>
              ) : archetype === 'CRITIC' ? (
                <g>
                  <rect x="-13" y="-11" width="10" height="11" rx="4" fill="#2A1824" />
                  <ellipse cx="-1" cy="-13" rx="15.5" ry="5.8" fill="#581C38" />
                  <ellipse cx="-1" cy="-14.5" rx="14.5" ry="4.8" fill="#9D174D" />
                  <rect x="-3" y="-20.8" width="3.5" height="3" rx="1.4" fill="#FACC15" />
                  <circle cx="6.2" cy="-1.2" r="4.1" fill="#FEF9C3" fillOpacity="0.22" stroke="#F59E0B" strokeWidth="1.6" />
                  <path d="M 4 3.5 Q 7.5 1.8 11 3.8" fill="none" stroke="#2A1824" strokeWidth="1.4" strokeLinecap="round" />
                </g>
              ) : archetype === 'WRITER' ? (
                <WriterSideHeadAccessory hairFront={hairFront} />
              ) : archetype === 'NERD' ? (
                <NerdSideHeadAccessory hairTop={hairTop} hairFront={hairFront} />
              ) : archetype === 'ARTIST' ? (
                <ArtistSideHeadAccessory hairTop={hairTop} hairFront={hairFront} />
              ) : archetype === 'COUPLE' ? (
                <CoupleHeadHair
                  gender={genderHint}
                  facing="side"
                  hairTop={hairTop}
                  hairFront={hairFront}
                  hairHighlight={hairHighlight}
                />
              ) : (
                <g>
                  {baseStyle.hairStyle === 'spiky' && (
                    <g>
                      <path
                        d="M -13 3 L -13 -13.5 L -5.5 -19 L 0 -13.5 L 7 -18 L 11 -11 L -5 -8 L -8 3 Z"
                        fill={hairTop}
                      />
                      <rect x="-7" y="-14" width="6" height="2" rx="1" fill={hairHighlight} />
                    </g>
                  )}
                  {baseStyle.hairStyle === 'buns' && (
                    <g>
                      <rect x="-17" y="-18.5" width="9.5" height="9.5" rx="4.5" fill={hairFront} />
                      <rect x="-16" y="-19" width="7.5" height="6" rx="3" fill={hairTop} />
                      <circle cx="-10" cy="-12" r="2" fill={shirtAccent} />
                      <rect x="-13" y="-14.5" width="23" height="8" rx="4" fill={hairTop} />
                    </g>
                  )}
                  {baseStyle.hairStyle === 'afro' && (
                    <g>
                      <rect x="-17" y="-19.5" width="28" height="16.5" rx="8" fill={hairFront} />
                      <rect x="-16" y="-20.5" width="26" height="13" rx="6.5" fill={hairTop} />
                      <rect x="-12" y="-10" width="6" height="12" rx="3" fill={hairFront} />
                    </g>
                  )}
                  {baseStyle.hairStyle === 'beret' && (
                    <g>
                      <rect x="-13" y="-11" width="10" height="11" rx="4" fill={hairFront} />
                      <ellipse cx="-1" cy="-13" rx="15" ry="5.8" fill="#B83B3B" />
                      <ellipse cx="-1" cy="-14.5" rx="14" ry="4.8" fill="#E36363" />
                      <rect x="-3" y="-20.5" width="3.5" height="3" rx="1.4" fill="#9E3333" />
                    </g>
                  )}
                  {baseStyle.hairStyle === 'bob' && (
                    <g>
                      <rect x="-14" y="-14" width="11" height="20" rx="5" fill={hairFront} />
                      <rect x="-13.5" y="-15" width="23" height="8" rx="4" fill={hairTop} />
                    </g>
                  )}
                  {baseStyle.hairStyle === 'cap' && (
                    <g>
                      <rect x="-13" y="-17.5" width="23" height="9.5" rx="4.5" fill="#2A6585" />
                      <rect x="-12.5" y="-18" width="22" height="7.5" rx="4" fill="#3B82A6" />
                      <rect x="4" y="-10" width="13.5" height="3.8" rx="1.9" fill="#1E4B63" />
                    </g>
                  )}
                  {baseStyle.hairStyle === 'beanie' && (
                    <g>
                      <rect x="-13" y="-19" width="24" height="11" rx="5" fill="#E09F3E" />
                      <rect x="-14" y="-11.5" width="26" height="4.8" rx="2.4" fill="#B87A1E" />
                      <circle cx="-1.5" cy="-20.5" r="3.6" fill="#FFF3B0" />
                    </g>
                  )}
                  {baseStyle.hairStyle === 'glasses' && (
                    <g>
                      <rect x="-13" y="-14.5" width="23" height="8" rx="4" fill={hairTop} />
                      <circle cx="6.2" cy="-1.2" r="3.9" fill="#FFFFFF" fillOpacity="0.18" stroke="#334155" strokeWidth="1.5" />
                      <line x1="-9" y1="-2" x2="2.5" y2="-1.2" stroke="#334155" strokeWidth="1.4" />
                    </g>
                  )}
                </g>
              )}

              {/* Eye Gaze: Annoyed open glare when flinching, Happy arcs when celebrating/eating, downward reading, blink otherwise */}
              {showAnnoyed ? (
                <g>
                  <rect x="4.5" y="-2.6" width="3.8" height="4.2" rx="1.4" fill={EYE_INK} />
                  <circle cx="6.8" cy="-1.3" r="0.95" fill="#FFFFFF" />
                </g>
              ) : showHappy || isEating ? (
                <path
                  d="M 4 -1.2 Q 6.5 -4.4 9 -1.2"
                  fill="none"
                  stroke={EYE_INK}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              ) : isReading ? (
                <g>
                  <rect x="4.5" y="-1.6" width="3.8" height="4.2" rx="1.6" fill={EYE_INK} />
                  <circle cx="6.8" cy="0.2" r="1" fill="#FFFFFF" />
                </g>
              ) : (
                <g className="animate-voxel-blink" style={{ animationDelay: blinkDelay }}>
                  <rect x="4.5" y="-3.4" width="3.8" height="5" rx="1.6" fill={EYE_INK} />
                  <circle cx="6.8" cy="-1.9" r="1.05" fill="#FFFFFF" />
                </g>
              )}

              {/* Eyebrow */}
              {hasTenseFace ? (
                <line x1="3" y1="-6.2" x2="10.2" y2="-3.4" stroke={EYE_INK} strokeWidth="2.2" strokeLinecap="round" />
              ) : (
                <rect
                  x="3.6"
                  y="-6.2"
                  width="5"
                  height="1.6"
                  rx="0.8"
                  fill={archetype === 'OLD_MAN' ? '#CBD5E1' : hairFront}
                />
              )}

              {/* Cheek */}
              <ellipse
                cx="2.6"
                cy="3.8"
                rx={hasTenseFace ? 3.2 : 2.3}
                ry={hasTenseFace ? 1.8 : 1.4}
                fill={hasTenseFace ? '#E11D48' : baseStyle.cheek}
                opacity={hasTenseFace ? 0.85 : 0.72}
              />

              {/* Mouth (Brief visible frown when annoyed, chewing when eating, normal smile/frown otherwise) */}
              {isEating && !showAnnoyed ? (
                <g transform="translate(8.4, 5.8)">
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="2.6"
                    ry="2.2"
                    fill="#9F1239"
                    className="animate-eating-mouth"
                  />
                </g>
              ) : (
                <path
                  d={hasTenseFace ? 'M 6 7.4 Q 8.8 4.8 11.2 7.4' : 'M 6.5 5.4 Q 9 7.2 11 5.4'}
                  fill="none"
                  stroke={EYE_INK}
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              )}
            </g>
          </g>

          {/* TWO-LAYER FRONT ARM + LINELESS 2.5D MENU / FORK / HAPPY LIFT / WAVE */}
          {showHappy ? (
            <g transform="translate(2, 0.5)">
              <g className="animate-happy-arm">
                <rect x="-2" y="-3" width="13" height="7.5" rx="3.2" fill={shirtFront} />
                <rect x="-2" y="-3.5" width="13" height="5.5" rx="2.8" fill={shirtTop} />
                <rect x="9.5" y="-2.8" width="5.6" height="5.6" rx="2.4" fill={baseStyle.skinTop} />
              </g>
            </g>
          ) : isReading ? (
            <g transform="translate(2, 1.5)">
              <g className="animate-reading-menu" style={{ animationDelay: animDelay }}>
                {/* Blocky Arm + Hand */}
                <rect x="-2" y="-3" width="10.5" height="6.8" rx="3" fill={shirtFront} />
                <rect x="-2" y="-3.5" width="10.5" height="5" rx="2.6" fill={shirtTop} />
                <rect x="7" y="-2.5" width="4.8" height="4.8" rx="2.1" fill={baseStyle.skinTop} />
                {/* Lineless 2.5D Open Bistro Menu Book Held Clearly Above Rim */}
                {!hideReadingMenu && (
                  <g transform="translate(10.5, -6) rotate(-10)">
                    <rect x="-2" y="-9.5" width="11.5" height="18" rx="2.6" fill="#7D3D1E" />
                    <rect x="-2" y="-11" width="11.5" height="17" rx="2.6" fill="#C97544" />
                    <rect x="-0.5" y="-9.5" width="8.5" height="14" rx="1.6" fill="#EFE6D5" />
                    <rect x="-0.5" y="-9.5" width="8.5" height="12.5" rx="1.6" fill="#FFFDF7" />
                    <rect x="1" y="-7" width="5.5" height="1.8" rx="0.9" fill="#C97544" />
                    <rect x="1" y="-3.2" width="5" height="1.4" rx="0.7" fill="#D5C3A6" />
                    <rect x="1" y="0.2" width="5.5" height="1.4" rx="0.7" fill="#D5C3A6" />
                  </g>
                )}
              </g>
            </g>
          ) : isEating ? (
            <g transform="translate(2, 3.5)">
              <g className="animate-eating-arm" style={{ animationDelay: animDelay }}>
                <rect x="-2" y="-2.5" width="10.5" height="6.5" rx="3" fill={shirtFront} />
                <rect x="-2" y="-3" width="10.5" height="4.8" rx="2.5" fill={shirtTop} />
                <rect x="7" y="-2" width="4.8" height="4.8" rx="2.1" fill={baseStyle.skinTop} />
                {/* Compact Silver Fork Aimed Forward Toward Plate (never overlapping eyes/glasses) */}
                <g transform="translate(10.5, 0.5) rotate(22)">
                  <rect x="-1" y="-7.5" width="2" height="7.5" rx="0.9" fill="#CBD5E1" />
                  <rect x="-2.2" y="-10.5" width="1.1" height="3.4" rx="0.5" fill="#94A3B8" />
                  <rect x="-0.55" y="-10.5" width="1.1" height="3.4" rx="0.5" fill="#94A3B8" />
                  <rect x="1.1" y="-10.5" width="1.1" height="3.4" rx="0.5" fill="#94A3B8" />
                  <circle cx="0" cy="-10.2" r="2" fill="#E9973E" />
                </g>
              </g>
            </g>
          ) : (
            <g transform="translate(2, 3.5)">
              <g
                className={isCurrentTarget && !served ? 'animate-voxel-wave' : ''}
                style={{ transformOrigin: '-2px -2px' }}
              >
                <rect
                  x="-3"
                  y={isCurrentTarget && !served ? -8 : -2}
                  width="12.5"
                  height="7.5"
                  rx="3.2"
                  fill={shirtFront}
                />
                <rect
                  x="-3"
                  y={isCurrentTarget && !served ? -8.5 : -2.5}
                  width="12.5"
                  height="5.5"
                  rx="2.8"
                  fill={shirtTop}
                />
                <rect
                  x="7.5"
                  y={isCurrentTarget && !served ? -7.2 : -1.2}
                  width="5.2"
                  height="5.2"
                  rx="2.2"
                  fill={baseStyle.skinTop}
                />
              </g>
            </g>
          )}

          {showAngry && (
            <g transform="translate(8, -36)">
              <g className="animate-angry-particle">
                <circle cx="0" cy="0" r="4" fill="#F43F5E" />
                <circle cx="3.5" cy="-2.5" r="2.6" fill="#FB7185" />
              </g>
            </g>
          )}
          {showAnnoyed && (
            <g transform="translate(9, -36)" className="animate-annoyed-tick">
              <circle cx="0" cy="0" r="7.5" fill="#FFF1F2" />
              <path
                d="M -4 -1.5 Q -1.2 -1.2 -1.5 -4 M 4 -1.5 Q 1.2 -1.2 1.5 -4 M -4 1.5 Q -1.2 1.2 -1.5 4 M 4 1.5 Q 1.2 1.2 1.5 4"
                fill="none"
                stroke="#E11D48"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>
      </g>
    </g>
  );
};

interface CustomerReadingMenuBookSVGProps {
  x: number;
  y: number;
  facing: 'left' | 'right' | 'back';
  seatIndex: number;
  size?: 'normal' | 'mini';
  scaleMult?: number;
  hasTenseFace?: boolean;
}

/**
 * Overlay pass for a seated customer's open menu book so 2.5D Diorama tables
 * render underneath the raised menu book rather than clipping over it.
 */
export const CustomerReadingMenuBookSVG: React.FC<CustomerReadingMenuBookSVGProps> = ({
  x,
  y,
  facing,
  seatIndex,
  size = 'normal',
  scaleMult = 1,
  hasTenseFace = false,
}) => {
  const animDelay = `${(seatIndex * 0.37) % 1.8}s`;
  const scale = (size === 'mini' ? 0.85 : 1.18) * scaleMult;
  if (facing === 'back') {
    return (
      <g transform={`translate(${x}, ${y}) scale(${scale})`} pointerEvents="none">
        <g
          className={hasTenseFace ? 'animate-angry-jitter' : ''}
          style={{ animationDelay: animDelay }}
        >
          <g transform="translate(0, -34)">
            <g className="animate-reading-menu" style={{ animationDelay: animDelay }}>
              <rect x="-11" y="-7.5" width="22" height="12.5" rx="2.6" fill="#7D3D1E" />
              <rect x="-10" y="-8.5" width="20" height="11.5" rx="2.2" fill="#C97544" />
              <line x1="0" y1="-8.5" x2="0" y2="3" stroke="#7D3D1E" strokeWidth="1.5" />
            </g>
          </g>
        </g>
      </g>
    );
  }
  const flipX = facing === 'left' ? -1 : 1;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} pointerEvents="none">
      <g transform={`scale(${flipX}, 1)`}>
        <g
          className={hasTenseFace ? 'animate-angry-jitter' : ''}
          style={{ animationDelay: animDelay }}
        >
          <g transform="translate(2, 1.5)">
            <g className="animate-reading-menu" style={{ animationDelay: animDelay }}>
              <g transform="translate(10.5, -6) rotate(-10)">
                <rect x="-2" y="-9.5" width="11.5" height="18" rx="2.6" fill="#7D3D1E" />
                <rect x="-2" y="-11" width="11.5" height="17" rx="2.6" fill="#C97544" />
                <rect x="-0.5" y="-9.5" width="8.5" height="14" rx="1.6" fill="#EFE6D5" />
                <rect x="-0.5" y="-9.5" width="8.5" height="12.5" rx="1.6" fill="#FFFDF7" />
                <rect x="1" y="-7" width="5.5" height="1.8" rx="0.9" fill="#C97544" />
                <rect x="1" y="-3.2" width="5" height="1.4" rx="0.7" fill="#D5C3A6" />
                <rect x="1" y="0.2" width="5.5" height="1.4" rx="0.7" fill="#D5C3A6" />
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  );
};
