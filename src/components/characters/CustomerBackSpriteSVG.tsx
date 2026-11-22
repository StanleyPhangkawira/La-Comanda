import React from 'react';
import { BistroColor, CustomerArchetype, PartyPhase } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import {
  CHARACTER_STYLES,
  CharacterStyle,
  SHADOW_INK,
} from './characterPalettes';

export interface CustomerBackSpriteSVGProps {
  x: number;
  y: number;
  variant: number;
  archetype?: CustomerArchetype;
  genderHint?: 'man' | 'woman';
  served: boolean;
  isCurrentTarget: boolean;
  seatIndex: number;
  size?: 'normal' | 'mini';
  scaleMult?: number;
  isAngry?: boolean;
  isAnnoyed?: boolean;
  isHappy?: boolean;
  colorId?: BistroColor;
  phase?: PartyPhase;
  hideReadingMenu?: boolean;
}

/**
 * Dedicated back-facing (facing upward toward the counter) lineless 2.5D voxel sprite
 * covering EVERY Regular hairstyle and EVERY Special Archetype (Old Man, Business Woman,
 * Businessman, Tourist, Food Critic, Writer, Nerd, Artist, Couple Man & Woman).
 */
export const CustomerBackSpriteSVG: React.FC<CustomerBackSpriteSVGProps> = ({
  x,
  y,
  variant,
  archetype = 'REGULAR',
  genderHint,
  served,
  isCurrentTarget,
  seatIndex,
  size = 'normal',
  scaleMult = 1,
  isAngry = false,
  isAnnoyed = false,
  isHappy = false,
  colorId,
  phase,
  hideReadingMenu = false,
}) => {
  const baseStyle: CharacterStyle = CHARACTER_STYLES[Math.abs(variant) % CHARACTER_STYLES.length];
  const colorTheme = colorId ? BISTRO_COLOR_THEMES[colorId] : null;
  const shirtTop = colorTheme ? colorTheme.clothHex : baseStyle.shirtTop;
  const shirtFront = colorTheme ? colorTheme.trimHex : baseStyle.shirtFront;
  const shirtShadow = colorTheme ? colorTheme.darkHex : baseStyle.shirtShadow;
  const shirtAccent = colorTheme ? colorTheme.badgeBg : baseStyle.shirtAccent;

  const isCoupleWoman = archetype === 'COUPLE' && genderHint === 'woman';
  const isCoupleMan = archetype === 'COUPLE' && !isCoupleWoman;
  const isBusinessWoman = archetype === 'BUSINESS_WOMAN';
  const isBusinessman = archetype === 'BUSINESSMAN';
  const isOldMan = archetype === 'OLD_MAN';
  const isTourist = archetype === 'TOURIST';
  const isCritic = archetype === 'CRITIC';
  const isWriter = archetype === 'WRITER';
  const isNerd = archetype === 'NERD';
  const isArtist = archetype === 'ARTIST';

  const skinTop = isOldMan
    ? '#F7D7BE'
    : isCritic
    ? '#FFE0CC'
    : isBusinessWoman || isBusinessman || isCoupleMan || isCoupleWoman
    ? '#F8D4B8'
    : baseStyle.skinTop;
  const skinFront = isOldMan
    ? '#E3B898'
    : isCritic
    ? '#E8B899'
    : isBusinessWoman || isBusinessman || isCoupleMan || isCoupleWoman
    ? '#E0B08D'
    : baseStyle.skinFront;

  const animDelay = `${(seatIndex * 0.37) % 1.8}s`;
  const scale = (size === 'mini' ? 0.85 : 1.18) * scaleMult;
  const showAngry = isAngry && !served && !isHappy;
  const showAnnoyed = isAnnoyed && !showAngry && !isHappy;
  const hasTense = showAngry || showAnnoyed;
  const isReadingMenu = phase === 'READING_MENU' && !served && !isHappy;

  const renderBackTorsoDetails = () => {
    if (isWriter) {
      return (
        <g>
          {/* Cozy knit cardigan back + draped crimson scarf wrap with back tail */}
          <rect x="-11.5" y="1" width="23" height="12.5" rx="4.5" fill={shirtFront} />
          <rect x="-11.5" y="-1" width="23" height="8" rx="4.5" fill={shirtTop} />
          <rect x="-10" y="-2.5" width="20" height="4.8" rx="2.4" fill="#B91C1C" />
          <rect x="-9.5" y="-3.2" width="19" height="3.2" rx="1.6" fill="#E11D48" />
          {/* Scarf tail draped down the right back shoulder */}
          <rect x="2.2" y="-1" width="5.2" height="11.5" rx="2" fill="#B91C1C" />
          <rect x="2.7" y="-1.5" width="4.2" height="10" rx="1.6" fill="#F43F5E" />
          <rect x="3" y="8.5" width="3.6" height="1.8" rx="0.8" fill="#FDE68A" />
        </g>
      );
    }

    if (isOldMan) {
      return (
        <g>
          {/* Knit cardigan back with ribbed hem and center seam */}
          <rect x="-12" y="1.5" width="24" height="12" rx="5" fill={shirtFront} />
          <rect x="-12" y="-1" width="24" height="7.5" rx="5" fill={shirtTop} />
          <rect x="-6.5" y="-2" width="13" height="3.2" rx="1.6" fill="#F5EFE6" />
          <rect x="-0.8" y="2" width="1.6" height="11" rx="0.8" fill={shirtShadow} opacity="0.55" />
          <rect x="-11" y="11" width="22" height="2.6" rx="1.3" fill={shirtShadow} opacity="0.7" />
        </g>
      );
    }

    if (isBusinessman || isCoupleMan) {
      return (
        <g>
          {/* Tailored suit jacket back with crisp white shirt collar & center vent */}
          <rect x="-12" y="1.5" width="24" height="12.5" rx="4.5" fill={shirtFront} />
          <rect x="-12" y="-1" width="24" height="7.5" rx="4.5" fill={shirtTop} />
          <rect x="-6" y="-2.5" width="12" height="3.4" rx="1.5" fill="#FFFDF7" />
          <rect x="-0.9" y="8" width="1.8" height="6" rx="0.9" fill={shirtShadow} />
          <rect x="-8.5" y="1.5" width="1.4" height="10" rx="0.7" fill={shirtShadow} opacity="0.32" />
          <rect x="7.1" y="1.5" width="1.4" height="10" rx="0.7" fill={shirtShadow} opacity="0.32" />
        </g>
      );
    }

    if (isBusinessWoman) {
      return (
        <g>
          {/* Structured executive blazer back with collar & tailored waist seam */}
          <rect x="-11.5" y="1.5" width="23" height="12" rx="4.8" fill={shirtFront} />
          <rect x="-11.5" y="-1" width="23" height="7" rx="4.8" fill={shirtTop} />
          <rect x="-5.8" y="-2.4" width="11.6" height="3.2" rx="1.5" fill="#FFFDF7" />
          <rect x="-9" y="7.8" width="18" height="2" rx="1" fill={shirtShadow} opacity="0.45" />
        </g>
      );
    }

    if (isCoupleWoman) {
      return (
        <g>
          {/* Evening dress back with graceful V-neckline & waist ribbon */}
          <rect x="-11.5" y="1.5" width="23" height="12.5" rx="5" fill={shirtFront} />
          <rect x="-11.5" y="-0.8" width="23" height="7.2" rx="5" fill={shirtTop} />
          <path d="M -5.5 -1 L 0 4.2 L 5.5 -1 Z" fill={skinFront} />
          <rect x="-10.5" y="8.5" width="21" height="2.4" rx="1.2" fill={shirtAccent} />
          <circle cx="0" cy="9.7" r="2.1" fill="#FDE047" />
        </g>
      );
    }

    if (isTourist) {
      return (
        <g>
          {/* Aloha shirt back + hibiscus spots + diagonal camera strap */}
          <rect x="-12" y="1.5" width="24" height="12.5" rx="5" fill={shirtFront} />
          <rect x="-12" y="-1" width="24" height="7.5" rx="5" fill={shirtTop} />
          <circle cx="-6" cy="4.2" r="2.2" fill={shirtAccent} opacity="0.88" />
          <circle cx="6.2" cy="9.2" r="2.1" fill={shirtAccent} opacity="0.85" />
          <circle cx="4.8" cy="2.6" r="1.6" fill="#FDE047" opacity="0.85" />
          {/* Diagonal black camera strap across back */}
          <path
            d="M -9.2 -0.6 L 9.8 12.6"
            stroke="#27272A"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <rect x="-6.5" y="-2.2" width="13" height="2.8" rx="1.4" fill={shirtAccent} />
        </g>
      );
    }

    if (isCritic) {
      return (
        <g>
          {/* Plush plum velvet critic coat with gold trim */}
          <rect x="-12.2" y="1.5" width="24.4" height="12.8" rx="4.8" fill="#581C87" />
          <rect x="-12.2" y="-1" width="24.4" height="7.6" rx="4.8" fill="#7E22CE" />
          <rect x="-7" y="-2.6" width="14" height="3.6" rx="1.8" fill="#3B0764" />
          <rect x="-10" y="10.8" width="20" height="2" rx="1" fill="#F7BA55" />
          <rect x="-0.8" y="4" width="1.6" height="8" rx="0.8" fill="#3B0764" />
        </g>
      );
    }

    if (isArtist) {
      return (
        <g>
          {/* Artist color-coded shirt + criss-cross cream canvas apron straps + crimson scarf knot */}
          <rect x="-12" y="1.5" width="24" height="12.5" rx="5" fill={shirtFront} />
          <rect x="-12" y="-1" width="24" height="7.5" rx="5" fill={shirtTop} />
          <path d="M -8.5 -0.4 L 8.5 11.2" stroke="#F8FAFC" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M 8.5 -0.4 L -8.5 11.2" stroke="#F8FAFC" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="-11" y="9.8" width="22" height="2.4" rx="1.2" fill="#E2E8F0" />
          {/* Crimson neckerchief tied at nape */}
          <circle cx="0" cy="-0.6" r="2.6" fill="#E11D48" />
          <path d="M -1 0.8 L -3.5 5.2 M 1 0.8 L 3.5 5.2" stroke="#BE123C" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      );
    }

    if (isNerd) {
      return (
        <g>
          {/* Sweater vest over crisp white shirt collar */}
          <rect x="-12" y="1.5" width="24" height="12.5" rx="5" fill={shirtFront} />
          <rect x="-12" y="-1" width="24" height="7.5" rx="5" fill={shirtTop} />
          <rect x="-6.4" y="-2.6" width="12.8" height="3.5" rx="1.6" fill="#FFFDF7" />
          <rect x="-10.5" y="11" width="21" height="2.4" rx="1.2" fill={shirtShadow} opacity="0.72" />
        </g>
      );
    }

    // Standard Regular back torso
    return (
      <g>
        <rect x="-12" y="1.5" width="24" height="12.5" rx="5" fill={shirtFront} />
        <rect x="-12" y="-1" width="24" height="7.5" rx="5" fill={shirtTop} />
        <rect x="-6.2" y="-2.2" width="12.4" height="3.2" rx="1.6" fill={shirtAccent} />
        <rect x="-10.5" y="11.2" width="21" height="2.2" rx="1.1" fill={shirtShadow} opacity="0.5" />
      </g>
    );
  };

  const renderBackHeadAndHair = () => {
    // Base neck + ears + back of head slab (no eyes/mouth since facing counter)
    const earElements = (
      <>
        <rect x="-15.2" y="-15.5" width="3.8" height="6.2" rx="1.9" fill={skinFront} />
        <rect x="11.4" y="-15.5" width="3.8" height="6.2" rx="1.9" fill={skinFront} />
      </>
    );

    const headBase = (
      <>
        <rect x="-4.5" y="-5" width="9" height="5.5" rx="2.5" fill={skinFront} />
        {earElements}
        <rect x="-13.5" y="-23" width="27" height="20.5" rx="8.5" fill={skinFront} />
        <rect x="-13.5" y="-26.5" width="27" height="18.5" rx="8.5" fill={skinTop} />
      </>
    );

    if (isOldMan) {
      return (
        <g>
          {headBase}
          {/* Bald peach crown + silver horseshoe hair fringe along sides and lower back */}
          <ellipse cx="-3" cy="-21.5" rx="6.5" ry="3.2" fill="#FFF3E6" opacity="0.55" />
          <path
            d="M -14 -16 C -14 -9 -8 -4 0 -4 C 8 -4 14 -9 14 -16 L 14 -10 C 14 -4.5 8 -1.5 0 -1.5 C -8 -1.5 -14 -4.5 -14 -10 Z"
            fill="#CBD5E1"
          />
          <rect x="-14.2" y="-15" width="28.4" height="10.2" rx="4.8" fill="#E2E8F0" />
          <rect x="-13" y="-8" width="26" height="4.8" rx="2.4" fill="#CBD5E1" />
        </g>
      );
    }

    if (isBusinessWoman) {
      return (
        <g>
          {headBase}
          {/* Sleek dark swept-up back hair + high rear chignon bun + pink ribbon */}
          <rect x="-14" y="-26.5" width="28" height="21.5" rx="8.8" fill="#2A1E2E" />
          <rect x="-14" y="-27.5" width="28" height="14" rx="8.8" fill="#42314A" />
          <ellipse cx="0" cy="-28.8" rx="7.6" ry="5.6" fill="#2A1E2E" />
          <ellipse cx="0" cy="-30" rx="6.6" ry="4.4" fill="#4A3654" />
          <rect x="-6" y="-25.5" width="12" height="2.6" rx="1.3" fill="#EC4899" />
          <circle cx="0" cy="-24.2" r="2.2" fill="#F472B6" />
        </g>
      );
    }

    if (isBusinessman || isCoupleMan) {
      const hDark = isCoupleMan ? '#2E1E19' : '#1E293B';
      const hTop = isCoupleMan ? '#4E342E' : '#334155';
      const hHi = isCoupleMan ? '#6D4C41' : '#475569';
      return (
        <g>
          {headBase}
          <rect x="-14" y="-25.5" width="28" height="18.5" rx="8.2" fill={hDark} />
          <rect x="-14" y="-28" width="28" height="13.5" rx="8.2" fill={hTop} />
          <rect x="-9" y="-26.2" width="14" height="3.2" rx="1.6" fill={hHi} opacity="0.65" />
          {/* Tapered nape trim */}
          <rect x="-8" y="-8.5" width="16" height="4" rx="2" fill={hDark} />
        </g>
      );
    }

    if (isCoupleWoman) {
      return (
        <g>
          {headBase}
          {/* Gold stud earrings peeking at ears */}
          <circle cx="-13.6" cy="-10.5" r="1.7" fill="#FACC15" />
          <circle cx="13.6" cy="-10.5" r="1.7" fill="#FACC15" />
          {/* Flowing chestnut layered back hair down to upper shoulders */}
          <rect x="-14.6" y="-25" width="29.2" height="25.5" rx="9" fill="#5D3528" />
          <rect x="-14.6" y="-27.8" width="29.2" height="17" rx="9" fill="#8B4F3A" />
          <rect x="-11" y="-25.5" width="22" height="4" rx="2" fill="#B56E54" opacity="0.6" />
          {/* Soft scalloped hair hem */}
          <circle cx="-8.5" cy="0.2" r="4.2" fill="#5D3528" />
          <circle cx="0" cy="1" r="4.8" fill="#5D3528" />
          <circle cx="8.5" cy="0.2" r="4.2" fill="#5D3528" />
        </g>
      );
    }

    if (isTourist) {
      return (
        <g>
          {headBase}
          {/* Back hair beneath sunhat */}
          <rect x="-13.5" y="-17" width="27" height="12.5" rx="6" fill="#4A2E20" />
          {/* Wide straw sunhat brim + dome + teal ribbon + tucked hibiscus flower */}
          <ellipse cx="0" cy="-21.5" rx="21.5" ry="6.2" fill="#D99B2E" />
          <ellipse cx="0" cy="-23" rx="21.5" ry="5.6" fill="#F7C96E" />
          <rect x="-13" y="-31.5" width="26" height="10" rx="6.5" fill="#E6AE45" />
          <rect x="-12.5" y="-32.8" width="25" height="7" rx="6" fill="#FDE68A" />
          <rect x="-13.4" y="-24.8" width="26.8" height="3.6" rx="1.6" fill="#0D9488" />
          <circle cx="10.5" cy="-24" r="3.4" fill="#FB7185" />
          <circle cx="10.5" cy="-24" r="1.4" fill="#FDE047" />
        </g>
      );
    }

    if (isCritic) {
      return (
        <g>
          {headBase}
          {/* Wavy dark hair at nape */}
          <rect x="-13.8" y="-19" width="27.6" height="14.5" rx="7" fill="#2A1824" />
          {/* Plush plum velvet beret + gold top button */}
          <ellipse cx="0" cy="-24.5" rx="17" ry="7.4" fill="#581C87" />
          <ellipse cx="-1" cy="-26.4" rx="16.5" ry="6.4" fill="#7E22CE" />
          <ellipse cx="-2" cy="-28.5" rx="10" ry="3.2" fill="#A855F7" opacity="0.45" />
          <circle cx="0" cy="-31.8" r="2.5" fill="#F7BA55" />
        </g>
      );
    }

    if (isWriter) {
      return (
        <g>
          {headBase}
          <rect x="-13.8" y="-17.5" width="27.6" height="13" rx="6.5" fill={baseStyle.hairFront} />
          {/* Ribbed mustard beanie + fluffy top pom */}
          <rect x="-14.5" y="-30.5" width="29" height="15" rx="8.5" fill="#CA8A04" />
          <rect x="-14.5" y="-32.2" width="29" height="10.5" rx="8" fill="#EAB308" />
          <rect x="-15" y="-20.2" width="30" height="4.8" rx="2.4" fill="#A16207" />
          <circle cx="0" cy="-34.2" r="4.8" fill="#FEF08A" />
        </g>
      );
    }

    if (isNerd) {
      return (
        <g>
          {headBase}
          {/* Tiny glasses temple arms peeking at ears */}
          <rect x="-15.5" y="-14" width="3.6" height="1.8" rx="0.9" fill="#1E293B" />
          <rect x="11.9" y="-14" width="3.6" height="1.8" rx="0.9" fill="#1E293B" />
          {/* Neat brown back hair + signature twin cowlick tufts on top */}
          <rect x="-14" y="-26" width="28" height="20.5" rx="8.4" fill={baseStyle.hairFront} />
          <rect x="-14" y="-28" width="28" height="13.5" rx="8.4" fill={baseStyle.hairTop} />
          <path d="M -3 -27 Q -6 -35 -1 -33 Q 2 -36 4 -27 Z" fill={baseStyle.hairTop} />
          <rect x="-9" y="-26.2" width="12" height="3" rx="1.5" fill={baseStyle.hairHighlight} opacity="0.5" />
        </g>
      );
    }

    if (isArtist) {
      return (
        <g>
          {headBase}
          {/* Flowing wavy auburn artist hair down to shoulders */}
          <rect x="-14.6" y="-21" width="29.2" height="21" rx="8.8" fill={baseStyle.hairFront} />
          <rect x="-14" y="-21.5" width="28" height="14" rx="8" fill={baseStyle.hairTop} />
          {/* Tilted crimson beret + stem */}
          <g transform="rotate(-8 0 -24)">
            <ellipse cx="0" cy="-24.8" rx="17.5" ry="7.2" fill="#9F1239" />
            <ellipse cx="-1" cy="-26.5" rx="16.8" ry="6.2" fill="#E11D48" />
            <rect x="-1.4" y="-33.2" width="2.8" height="4" rx="1.2" fill="#881337" />
          </g>
        </g>
      );
    }

    // All Regular hairStyles from behind
    const { hairTop, hairFront, hairHighlight, hairStyle } = baseStyle;
    return (
      <g>
        {headBase}
        {hairStyle === 'spiky' && (
          <>
            <rect x="-14" y="-24.5" width="28" height="19" rx="8" fill={hairFront} />
            <rect x="-14" y="-27.2" width="28" height="13.5" rx="8" fill={hairTop} />
            <polygon points="-10,-26 -6,-34 -1,-27" fill={hairTop} />
            <polygon points="-2,-27 2,-36 7,-27" fill={hairTop} />
            <polygon points="5,-26 11,-33 13,-24" fill={hairFront} />
            <rect x="-8" y="-25" width="12" height="3" rx="1.5" fill={hairHighlight} opacity="0.55" />
          </>
        )}
        {hairStyle === 'buns' && (
          <>
            <circle cx="-13.5" cy="-25.5" r="6.6" fill={hairFront} />
            <circle cx="-13.5" cy="-26.8" r="5.6" fill={hairTop} />
            <circle cx="13.5" cy="-25.5" r="6.6" fill={hairFront} />
            <circle cx="13.5" cy="-26.8" r="5.6" fill={hairTop} />
            <rect x="-14" y="-25.5" width="28" height="20" rx="8.5" fill={hairFront} />
            <rect x="-14" y="-27.5" width="28" height="13.5" rx="8.5" fill={hairTop} />
            <rect x="-9" y="-25.5" width="14" height="3" rx="1.5" fill={hairHighlight} opacity="0.5" />
          </>
        )}
        {hairStyle === 'afro' && (
          <>
            <circle cx="-9" cy="-24" r="9.2" fill={hairFront} />
            <circle cx="9" cy="-24" r="9.2" fill={hairFront} />
            <circle cx="0" cy="-27.5" r="11.2" fill={hairTop} />
            <rect x="-15" y="-25.5" width="30" height="20.5" rx="10" fill={hairFront} />
            <ellipse cx="0" cy="-24.5" rx="14.5" ry="10.5" fill={hairTop} />
            <ellipse cx="-4" cy="-28.5" rx="6.5" ry="3.4" fill={hairHighlight} opacity="0.45" />
          </>
        )}
        {hairStyle === 'bob' && (
          <>
            <rect x="-15" y="-24.5" width="30" height="23.5" rx="9.5" fill={hairFront} />
            <rect x="-15" y="-27.5" width="30" height="15.5" rx="9.5" fill={hairTop} />
            <rect x="-10" y="-25.2" width="16" height="3.2" rx="1.6" fill={hairHighlight} opacity="0.5" />
          </>
        )}
        {hairStyle === 'cap' && (
          <>
            <rect x="-13.8" y="-17.5" width="27.6" height="13" rx="6.5" fill={hairFront} />
            {/* Baseball cap rear dome + adjuster cutout & strap */}
            <rect x="-14.5" y="-29.5" width="29" height="15" rx="9" fill={shirtFront} />
            <rect x="-14.5" y="-31.2" width="29" height="10.5" rx="8.5" fill={shirtTop} />
            <circle cx="0" cy="-31.5" r="2.2" fill={shirtShadow} />
            <path d="M -5.5 -15.5 A 5.5 4.8 0 0 1 5.5 -15.5 Z" fill={hairTop} />
            <rect x="-6.5" y="-17" width="13" height="2.4" rx="1.2" fill={shirtAccent} />
          </>
        )}
        {(hairStyle === 'beret' || hairStyle === 'beanie' || hairStyle === 'glasses') && (
          <>
            <rect x="-14" y="-25" width="28" height="20" rx="8.5" fill={hairFront} />
            <rect x="-14" y="-27.5" width="28" height="13.5" rx="8.5" fill={hairTop} />
            <rect x="-9" y="-25.5" width="14" height="3" rx="1.5" fill={hairHighlight} opacity="0.5" />
          </>
        )}
      </g>
    );
  };

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} pointerEvents="none">
      {/* Grounded contact shadow on stool */}
      <ellipse cx="0" cy="18.5" rx="13.5" ry="4.8" fill={SHADOW_INK} opacity="0.2" />

      <g
        className={
          isHappy
            ? 'animate-voxel-happy'
            : hasTense
            ? 'animate-angry-jitter'
            : 'animate-voxel-breathe'
        }
        style={{ animationDelay: animDelay }}
      >
        {/* Reading Menu Book peeking above shoulders in front of guest (when not externally layered) */}
        {isReadingMenu && !hideReadingMenu && (
          <g transform="translate(0, -14)">
            <g className="animate-reading-menu" style={{ animationDelay: animDelay }}>
              <rect x="-11" y="-11" width="22" height="15" rx="2.6" fill="#7D3D1E" />
              <rect x="-10" y="-12" width="20" height="14" rx="2.4" fill="#C97544" />
              <line x1="0" y1="-12" x2="0" y2="2" stroke="#7D3D1E" strokeWidth="1.5" />
            </g>
          </g>
        )}

        {/* Back Heels / Shoes */}
        <rect x="-9.5" y="13.5" width="7.2" height="5.8" rx="2.6" fill="#3B2330" />
        <rect x="2.3" y="13.5" width="7.2" height="5.8" rx="2.6" fill="#3B2330" />

        {/* Left & Right Arms (raise up happily when happy/waving, lean/bob gently when eating) */}
        <g
          className={served ? 'animate-voxel-eat' : ''}
          style={{ animationDelay: animDelay }}
        >
          {/* Left Arm */}
          <g transform={isHappy || (isCurrentTarget && !served) ? 'translate(-13.5, -4) rotate(-28)' : 'translate(-13.5, 2)'}>
            <rect x="-3" y="-1" width="6.2" height="11" rx="3" fill={shirtFront} />
            <rect x="-3" y="-1.5" width="6.2" height="7" rx="2.8" fill={shirtTop} />
            <rect x="-2.4" y="8" width="4.8" height="4.2" rx="2" fill={skinFront} />
          </g>
          {/* Right Arm */}
          <g transform={isHappy ? 'translate(13.5, -4) rotate(28)' : 'translate(13.5, 2)'}>
            <rect x="-3.2" y="-1" width="6.2" height="11" rx="3" fill={shirtFront} />
            <rect x="-3.2" y="-1.5" width="6.2" height="7" rx="2.8" fill={shirtTop} />
            <rect x="-2.4" y="8" width="4.8" height="4.2" rx="2" fill={skinFront} />
          </g>
        </g>

        {/* Back of Torso */}
        {renderBackTorsoDetails()}

        {/* Back of Head, Ears & Full Hairstyle / Hat */}
        {renderBackHeadAndHair()}

        {/* Emotion Indicators (Angry Puff / Annoyed Cross-Vein) clearly visible above back of head */}
        {showAngry && (
          <g transform="translate(10, -35)">
            <g className="animate-angry-particle">
              <circle cx="0" cy="0" r="4" fill="#F43F5E" />
              <circle cx="3.5" cy="-2.5" r="2.6" fill="#FB7185" />
            </g>
          </g>
        )}
        {showAnnoyed && (
          <g transform="translate(11, -35)" className="animate-annoyed-tick">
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
  );
};
