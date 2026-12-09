import React from 'react';
import { getWorldTheme } from '../../data/worldThemes';

export interface WorldMapSurfaceStyle {
  isNight: boolean;
  viewportBg: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  horizonColor: string;
  groundTop: string;
  groundBottom: string;
  tileStroke: string;
  roadOuter: string;
  roadBase: string;
  roadPending: string;
  roadCleared: string;
  roadSpark: string;
  plaqueShadow: string;
  plaqueBg: string;
  plaqueBorder: string;
  plaqueText: string;
  awningA: string;
  awningB: string;
}

export function getWorldMapSurfaceStyle(worldNumber: number): WorldMapSurfaceStyle {
  const t = getWorldTheme(worldNumber);
  const w = Math.max(1, Math.min(12, Math.floor(worldNumber)));

  switch (w) {
    case 1: // Terracotta Morning Café
      return {
        isNight: false,
        viewportBg: 'linear-gradient(180deg, #D9F7FA 0%, #FDF2DA 40%, #F4D29E 100%)',
        skyTop: '#C9F4FA',
        skyMid: '#FFF3D6',
        skyBottom: '#FDE6BC',
        horizonColor: '#E59F62',
        groundTop: '#F8E3BD',
        groundBottom: '#ECC383',
        tileStroke: '#D89E54',
        roadOuter: '#C6843E',
        roadBase: '#F7E7CA',
        roadPending: '#C79B68',
        roadCleared: '#2E856E',
        roadSpark: '#F7BA55',
        plaqueShadow: '#A23342',
        plaqueBg: '#FFFDF7',
        plaqueBorder: '#D94E5D',
        plaqueText: '#7A2431',
        awningA: t.awningA,
        awningB: t.awningB,
      };
    case 2: // Patio Andaluz Courtyard
      return {
        isNight: false,
        viewportBg: 'linear-gradient(180deg, #D9F0FE 0%, #F6EDE0 40%, #E7B892 100%)',
        skyTop: '#BAE6FD',
        skyMid: '#E0F2FE',
        skyBottom: '#FBF3E4',
        horizonColor: '#E8C5A0',
        groundTop: '#F4DFC8',
        groundBottom: '#E3B087',
        tileStroke: '#C88557',
        roadOuter: '#1D4ED8',
        roadBase: '#FAF4EB',
        roadPending: '#93B4E8',
        roadCleared: '#2563EB',
        roadSpark: '#FDE047',
        plaqueShadow: '#1E3A8A',
        plaqueBg: '#FFFDF7',
        plaqueBorder: '#2563EB',
        plaqueText: '#1E3A8A',
        awningA: t.awningA,
        awningB: t.awningB,
      };
    case 3: // Madrid Clockwork Brasserie
      return {
        isNight: false,
        viewportBg: 'linear-gradient(180deg, #FEF3C7 0%, #F4D8A8 42%, #D49C62 100%)',
        skyTop: '#FEF3C7',
        skyMid: '#FDE68A',
        skyBottom: '#F6CFA0',
        horizonColor: '#B87434',
        groundTop: '#EAD0A6',
        groundBottom: '#CFA068',
        tileStroke: '#A56D34',
        roadOuter: '#78350F',
        roadBase: '#F6E5C5',
        roadPending: '#B78952',
        roadCleared: '#B45309',
        roadSpark: '#FEF08A',
        plaqueShadow: '#78350F',
        plaqueBg: '#FFFBEB',
        plaqueBorder: '#D97706',
        plaqueText: '#78350F',
        awningA: t.awningA,
        awningB: t.awningB,
      };
    case 4: // Barcelona Market Velvet
      return {
        isNight: false,
        viewportBg: 'linear-gradient(180deg, #FCE7F3 0%, #FDE2E4 42%, #EBB5BE 100%)',
        skyTop: '#FCE7F3',
        skyMid: '#FBCFE8',
        skyBottom: '#FDE6D8',
        horizonColor: '#D97B93',
        groundTop: '#F8DFDF',
        groundBottom: '#E9B7BF',
        tileStroke: '#CF8798',
        roadOuter: '#9D174D',
        roadBase: '#FFF4F6',
        roadPending: '#DB92A9',
        roadCleared: '#DB2777',
        roadSpark: '#FDE047',
        plaqueShadow: '#9D174D',
        plaqueBg: '#FFFDF7',
        plaqueBorder: '#EC4899',
        plaqueText: '#831843',
        awningA: t.awningA,
        awningB: t.awningB,
      };
    case 5: // Coastal Cantina Express
      return {
        isNight: false,
        viewportBg: 'linear-gradient(180deg, #CFFAFE 0%, #7DD3FC 34%, #EDE0C8 56%, #DEC49A 100%)',
        skyTop: '#ECFEFF',
        skyMid: '#A5F3FC',
        skyBottom: '#38BDF8',
        horizonColor: '#0284C7',
        groundTop: '#F1E2C6',
        groundBottom: '#DEC293',
        tileStroke: '#C1A173',
        roadOuter: '#0369A1',
        roadBase: '#FAF3E3',
        roadPending: '#7BBAD8',
        roadCleared: '#0284C7',
        roadSpark: '#FEF08A',
        plaqueShadow: '#075985',
        plaqueBg: '#FFFDF7',
        plaqueBorder: '#0284C7',
        plaqueText: '#0C4A6E',
        awningA: t.awningA,
        awningB: t.awningB,
      };
    case 6: // Downtown Studio & Tapas
      return {
        isNight: false,
        viewportBg: 'linear-gradient(180deg, #C7D2FE 0%, #A5B4FC 38%, #DDD1C5 62%, #C4B3A3 100%)',
        skyTop: '#C7D2FE',
        skyMid: '#A5B4FC',
        skyBottom: '#E0E7FF',
        horizonColor: '#6366F1',
        groundTop: '#E4DAD0',
        groundBottom: '#CBB9A8',
        tileStroke: '#A79381',
        roadOuter: '#3730A3',
        roadBase: '#F5F3FF',
        roadPending: '#9CA3AF',
        roadCleared: '#4F46E5',
        roadSpark: '#FDE047',
        plaqueShadow: '#312E81',
        plaqueBg: '#F8FAFC',
        plaqueBorder: '#4F46E5',
        plaqueText: '#312E81',
        awningA: t.awningA,
        awningB: t.awningB,
      };
    case 7: // Botanical Invernadero
      return {
        isNight: false,
        viewportBg: 'linear-gradient(180deg, #ECFDF5 0%, #BBF7D0 38%, #DFE7CE 65%, #C4D4B0 100%)',
        skyTop: '#ECFDF5',
        skyMid: '#A7F3D0',
        skyBottom: '#D9F99D',
        horizonColor: '#4ADE80',
        groundTop: '#E9EEDB',
        groundBottom: '#C9D6B5',
        tileStroke: '#9BB184',
        roadOuter: '#166534',
        roadBase: '#F7FAF0',
        roadPending: '#92B696',
        roadCleared: '#16A34A',
        roadSpark: '#FEF08A',
        plaqueShadow: '#14532D',
        plaqueBg: '#FFFDF7',
        plaqueBorder: '#16A34A',
        plaqueText: '#14532D',
        awningA: t.awningA,
        awningB: t.awningB,
      };
    case 8: // Gran Gala Rooftop Bistro
      return {
        isNight: true,
        viewportBg: 'linear-gradient(180deg, #121036 0%, #241F5E 42%, #3D2C4D 100%)',
        skyTop: '#110F33',
        skyMid: '#1E1B4B',
        skyBottom: '#3730A3',
        horizonColor: '#4C1D95',
        groundTop: '#4A3852',
        groundBottom: '#2F2038',
        tileStroke: '#6B5275',
        roadOuter: '#92400E',
        roadBase: '#3A2842',
        roadPending: '#8A7094',
        roadCleared: '#F59E0B',
        roadSpark: '#FFFBEB',
        plaqueShadow: '#78350F',
        plaqueBg: '#271A33',
        plaqueBorder: '#F7BA55',
        plaqueText: '#FDE68A',
        awningA: t.awningA,
        awningB: t.awningB,
      };
    case 9: // Amber Night-Market Plaza
      return {
        isNight: true,
        viewportBg: 'linear-gradient(180deg, #451A03 0%, #92400E 38%, #5C3019 100%)',
        skyTop: '#3B1606',
        skyMid: '#78350F',
        skyBottom: '#D97706',
        horizonColor: '#F59E0B',
        groundTop: '#6B3D24',
        groundBottom: '#472515',
        tileStroke: '#8F5736',
        roadOuter: '#B45309',
        roadBase: '#522E1A',
        roadPending: '#B8845B',
        roadCleared: '#F59E0B',
        roadSpark: '#FEF9C3',
        plaqueShadow: '#451A03',
        plaqueBg: '#3D1E0E',
        plaqueBorder: '#F59E0B',
        plaqueText: '#FEF3C7',
        awningA: t.awningA,
        awningB: t.awningB,
      };
    case 10: // Sierra Timber Chalet
      return {
        isNight: false,
        viewportBg: 'linear-gradient(180deg, #E0F2FE 0%, #BAE6FD 40%, #D9C4AE 66%, #BA9673 100%)',
        skyTop: '#E0F2FE',
        skyMid: '#BAE6FD',
        skyBottom: '#F0F9FF',
        horizonColor: '#64748B',
        groundTop: '#DCC3A8',
        groundBottom: '#B88D64',
        tileStroke: '#9A6F48',
        roadOuter: '#065F46',
        roadBase: '#F4EAE0',
        roadPending: '#9CA3AF',
        roadCleared: '#047857',
        roadSpark: '#FDE68A',
        plaqueShadow: '#064E3B',
        plaqueBg: '#FFFDF7',
        plaqueBorder: '#047857',
        plaqueText: '#064E3B',
        awningA: t.awningA,
        awningB: t.awningB,
      };
    case 11: // San Sebastián Harbor Terrace
      return {
        isNight: false,
        viewportBg: 'linear-gradient(180deg, #E0F2FE 0%, #7DD3FC 36%, #DCE7F0 60%, #BDD0DF 100%)',
        skyTop: '#F0F9FF',
        skyMid: '#BAE6FD',
        skyBottom: '#38BDF8',
        horizonColor: '#1D4ED8',
        groundTop: '#E2ECF3',
        groundBottom: '#C0D2E0',
        tileStroke: '#94AEC3',
        roadOuter: '#1E40AF',
        roadBase: '#F8FAFC',
        roadPending: '#8AA7C4',
        roadCleared: '#2563EB',
        roadSpark: '#FDE047',
        plaqueShadow: '#1E3A8A',
        plaqueBg: '#FFFFFF',
        plaqueBorder: '#2563EB',
        plaqueText: '#1E3A8A',
        awningA: t.awningA,
        awningB: t.awningB,
      };
    default: // World 12: Gran Plaza Real Salón
      return {
        isNight: true,
        viewportBg: 'linear-gradient(180deg, #171240 0%, #37206B 42%, #471F4F 100%)',
        skyTop: '#140F38',
        skyMid: '#312E81',
        skyBottom: '#6B21A8',
        horizonColor: '#A21CAF',
        groundTop: '#4A2B4F',
        groundBottom: '#2B1633',
        tileStroke: '#7E4D88',
        roadOuter: '#A21CAF',
        roadBase: '#3A2142',
        roadPending: '#A175AD',
        roadCleared: '#E879F9',
        roadSpark: '#FEF08A',
        plaqueShadow: '#581C87',
        plaqueBg: '#2A1436',
        plaqueBorder: '#F7BA55',
        plaqueText: '#FEF3C7',
        awningA: t.awningA,
        awningB: t.awningB,
      };
  }
}

interface ServiceMapWorldBackdropSVGProps {
  worldNumber: number;
  svgWidth: number;
  svgHeight: number;
  style: WorldMapSurfaceStyle;
}

/**
 * Illustrated panoramic backdrop giving each of the 12 Worlds an unmistakable architectural
 * silhouette, sky, ground texture, and signature landmark props behind the service road.
 */
export const ServiceMapWorldBackdropSVG: React.FC<ServiceMapWorldBackdropSVGProps> = ({
  worldNumber,
  svgWidth,
  svgHeight,
  style,
}) => {
  const w = Math.max(1, Math.min(12, Math.floor(worldNumber)));
  const horizonY = Math.round(svgHeight * 0.34);
  const gradSkyId = `map-sky-w${w}`;
  const gradGroundId = `map-ground-w${w}`;
  const patTileId = `map-tile-w${w}`;

  // Evenly distribute scenic landmarks across any map width (1000..2200+)
  const spanCount = Math.max(3, Math.round(svgWidth / 420));
  const landmarkXs = Array.from({ length: spanCount }, (_, i) =>
    Math.round(((i + 0.5) / spanCount) * svgWidth)
  );

  return (
    <g pointerEvents="none">
      <defs>
        <linearGradient id={gradSkyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={style.skyTop} />
          <stop offset="58%" stopColor={style.skyMid} />
          <stop offset="100%" stopColor={style.skyBottom} />
        </linearGradient>
        <linearGradient id={gradGroundId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={style.groundTop} />
          <stop offset="100%" stopColor={style.groundBottom} />
        </linearGradient>
        <pattern
          id={patTileId}
          width={w === 5 || w === 10 ? 52 : 44}
          height={w === 5 || w === 10 ? 22 : 44}
          patternUnits="userSpaceOnUse"
        >
          {w === 5 || w === 10 ? (
            /* Timber boardwalk / chalet planks */
            <g stroke={style.tileStroke} strokeOpacity="0.24" strokeWidth="1.2" fill="none">
              <line x1="0" y1="11" x2="52" y2="11" />
              <line x1="0" y1="22" x2="52" y2="22" />
              <line x1="26" y1="0" x2="26" y2="11" />
              <line x1="10" y1="11" x2="10" y2="22" />
            </g>
          ) : w === 2 || w === 4 || w === 12 ? (
            /* Diamond azulejo / mosaic / marble floor tiles */
            <path
              d="M 22 0 L 44 22 L 22 44 L 0 22 Z"
              fill="none"
              stroke={style.tileStroke}
              strokeOpacity="0.22"
              strokeWidth="1.1"
            />
          ) : (
            /* Warm cobblestone / terracotta grid */
            <g stroke={style.tileStroke} strokeOpacity="0.18" strokeWidth="1" fill="none">
              <rect x="2" y="2" width="40" height="40" rx="6" />
            </g>
          )}
        </pattern>
      </defs>

      {/* Sky Band */}
      <rect x="0" y="0" width={svgWidth} height={horizonY + 26} fill={`url(#${gradSkyId})`} />

      {/* Ground / Plaza / Terrace Band */}
      <rect
        x="0"
        y={horizonY}
        width={svgWidth}
        height={svgHeight - horizonY}
        fill={`url(#${gradGroundId})`}
      />
      <rect
        x="0"
        y={horizonY}
        width={svgWidth}
        height={svgHeight - horizonY}
        fill={`url(#${patTileId})`}
      />

      {/* Soft Horizon Band */}
      <rect
        x="0"
        y={horizonY - 4}
        width={svgWidth}
        height="10"
        fill={style.horizonColor}
        opacity={style.isNight ? '0.32' : '0.22'}
      />

      {/* ================================================================= */}
      {/* WORLD-SPECIFIC ARCHITECTURE, SKYLINE & SIGNATURE LANDMARKS        */}
      {/* ================================================================= */}

      {/* WORLD 1: Terracotta Morning Café */}
      {w === 1 && (
        <g>
          {/* Warm morning sun + soft clouds */}
          <circle cx={svgWidth * 0.14} cy={58} r={34} fill="#FEF08A" opacity="0.7" />
          <circle cx={svgWidth * 0.14} cy={58} r={22} fill="#FFFBEB" opacity="0.9" />
          {landmarkXs.map((lx, i) => (
            <g key={`w1-${i}`}>
              {/* Terracotta cafe facade & striped awning along horizon */}
              <g transform={`translate(${lx}, ${horizonY})`}>
                <rect x="-72" y="-68" width="144" height="68" rx="6" fill="#E8C69B" opacity="0.72" />
                <polygon points="-80,-66 0,-94 80,-66" fill="#C95E3E" opacity="0.78" />
                {/* Arched cafe windows */}
                <path d="M -46 -10 L -46 -42 A 14 14 0 0 1 -18 -42 L -18 -10 Z" fill="#9CE6DD" opacity="0.75" />
                <path d="M 18 -10 L 18 -42 A 14 14 0 0 1 46 -42 L 46 -10 Z" fill="#9CE6DD" opacity="0.75" />
                {/* Crimson & cream striped cafe awning */}
                {[-64, -48, -32, -16, 0, 16, 32, 48].map((ax, ai) => (
                  <rect
                    key={ai}
                    x={ax}
                    y="-54"
                    width="16"
                    height="16"
                    rx="3"
                    fill={ai % 2 === 0 ? '#D94E5D' : '#FFFDF7'}
                    opacity="0.9"
                  />
                ))}
              </g>
              {/* Potted terrace cafe bush + espresso/croissant accents in lower margin */}
              <g transform={`translate(${lx + (i % 2 === 0 ? -95 : 95)}, ${svgHeight - 66})`} opacity="0.88">
                <ellipse cx="0" cy="18" rx="18" ry="6" fill="#8D4B28" opacity="0.22" />
                <path d="M -11 2 L 11 2 L 8 18 L -8 18 Z" fill="#B8653B" />
                <rect x="-13" y="-2" width="26" height="5" rx="2.5" fill="#C97544" />
                <circle cx="-8" cy="-10" r="10" fill="#2E7D32" />
                <circle cx="8" cy="-9" r="9.5" fill="#3B8C3F" />
                <circle cx="0" cy="-16" r="11" fill="#4CA950" />
                <circle cx="-4" cy="-15" r="2.2" fill="#F43F5E" />
                <circle cx="6" cy="-10" r="2.2" fill="#FDE047" />
              </g>
            </g>
          ))}
        </g>
      )}

      {/* WORLD 2: Patio Andaluz Courtyard */}
      {w === 2 && (
        <g>
          {/* Whitewashed Andalusian horseshoe arcade along the horizon */}
          {landmarkXs.map((lx, i) => (
            <g key={`w2-${i}`}>
              <g transform={`translate(${lx}, ${horizonY})`}>
                <rect x="-92" y="-76" width="184" height="76" rx="4" fill="#FFFDF7" opacity="0.85" />
                {/* Terracotta barrel tile roof */}
                <rect x="-96" y="-84" width="192" height="12" rx="4" fill="#C95E3E" opacity="0.85" />
                {/* Horseshoe Moorish arches */}
                {[-56, 0, 56].map((ax, ai) => (
                  <g key={ai} transform={`translate(${ax}, 0)`}>
                    <path
                      d="M -18 0 L -18 -34 A 20 20 0 1 1 18 -34 L 18 0 Z"
                      fill="#2563EB"
                      opacity="0.28"
                    />
                    <path
                      d="M -14 0 L -14 -32 A 16 16 0 1 1 14 -32 L 14 0 Z"
                      fill="#7DD3FC"
                      opacity="0.55"
                    />
                  </g>
                ))}
                {/* Cobalt azulejo decorative band */}
                <rect x="-92" y="-12" width="184" height="10" fill="#2563EB" opacity="0.45" />
              </g>
              {/* Courtyard fountain / olive tree in lower foreground */}
              {i % 2 === 0 ? (
                <g transform={`translate(${lx}, ${svgHeight - 62})`} opacity="0.9">
                  <ellipse cx="0" cy="8" rx="36" ry="15" fill="#1E40AF" opacity="0.22" />
                  <ellipse cx="0" cy="4" rx="34" ry="14" fill="#2563EB" />
                  <ellipse cx="0" cy="2" rx="28" ry="11" fill="#7DD3FC" />
                  <ellipse cx="0" cy="2" rx="16" ry="6" fill="none" stroke="#E0F2FE" strokeWidth="1.8" />
                  <circle cx="0" cy="-2" r="5" fill="#FFFDF7" />
                  <path d="M 0 -4 Q -8 -16 -14 -6 M 0 -4 Q 8 -16 14 -6" fill="none" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
                </g>
              ) : (
                <g transform={`translate(${lx + 30}, ${svgHeight - 64})`} opacity="0.9">
                  <path d="M -9 4 L 9 4 L 7 18 L -7 18 Z" fill="#C97544" />
                  <rect x="-2.5" y="-16" width="5" height="20" fill="#7C4D33" />
                  <ellipse cx="0" cy="-22" rx="22" ry="14" fill="#65A30D" opacity="0.9" />
                  <ellipse cx="-6" cy="-26" rx="14" ry="9" fill="#84CC16" opacity="0.85" />
                </g>
              )}
            </g>
          ))}
        </g>
      )}

      {/* WORLD 3: Madrid Clockwork Brasserie */}
      {w === 3 && (
        <g>
          {/* Decorative background brass gears */}
          {landmarkXs.map((lx, i) => (
            <g key={`w3-${i}`}>
              <g transform={`translate(${lx - 90}, ${horizonY - 46})`} opacity="0.25">
                <circle cx="0" cy="0" r="34" fill="none" stroke="#92400E" strokeWidth="7" strokeDasharray="10 8" />
                <circle cx="0" cy="0" r="20" fill="none" stroke="#B45309" strokeWidth="4" />
                <circle cx="0" cy="0" r="6" fill="#92400E" />
              </g>
              {/* Grand Madrid Clocktower silhouette */}
              <g transform={`translate(${lx}, ${horizonY})`}>
                <rect x="-36" y="-92" width="72" height="92" rx="4" fill="#C98A4B" opacity="0.72" />
                <polygon points="-42,-92 0,-124 42,-92" fill="#78350F" opacity="0.78" />
                <line x1="0" y1="-124" x2="0" y2="-138" stroke="#78350F" strokeWidth="3" />
                {/* Illuminated clock face */}
                <circle cx="0" cy="-58" r="20" fill="#FFFBEB" stroke="#92400E" strokeWidth="4" />
                <line x1="0" y1="-58" x2="0" y2="-70" stroke="#451A03" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="0" y1="-58" x2="10" y2="-54" stroke="#451A03" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="0" cy="-58" r="2.6" fill="#D97706" />
              </g>
              {/* Spiral topiary + brass streetlamp */}
              <g transform={`translate(${lx + 88}, ${svgHeight - 64})`} opacity="0.88">
                <rect x="-8" y="4" width="16" height="14" rx="2" fill="#78350F" />
                <circle cx="0" cy="-4" r="12" fill="#15803D" />
                <circle cx="0" cy="-16" r="9.5" fill="#16A34A" />
                <circle cx="0" cy="-26" r="6.5" fill="#22C55E" />
              </g>
            </g>
          ))}
        </g>
      )}

      {/* WORLD 4: Barcelona Market Velvet */}
      {w === 4 && (
        <g>
          {landmarkXs.map((lx, i) => (
            <g key={`w4-${i}`}>
              {/* La Boqueria stained-glass ironwork arch canopy */}
              <g transform={`translate(${lx}, ${horizonY})`}>
                <path
                  d="M -96 0 L -96 -46 A 96 58 0 0 1 96 -46 L 96 0 Z"
                  fill="#FDF2F8"
                  stroke="#BE185D"
                  strokeWidth="4"
                  opacity="0.75"
                />
                {/* Stained-glass jewel segments */}
                <path d="M -72 -44 A 72 42 0 0 1 -24 -76 L -18 -44 Z" fill="#F472B6" opacity="0.55" />
                <path d="M -20 -78 A 72 42 0 0 1 20 -78 L 16 -44 L -16 -44 Z" fill="#FBBF24" opacity="0.6" />
                <path d="M 24 -76 A 72 42 0 0 1 72 -44 L 18 -44 Z" fill="#38BDF8" opacity="0.5" />
                {/* Velvet market stall awning */}
                {[-72, -54, -36, -18, 0, 18, 36, 54].map((ax, ai) => (
                  <rect
                    key={ai}
                    x={ax}
                    y="-38"
                    width="18"
                    height="14"
                    rx="3"
                    fill={ai % 2 === 0 ? '#EC4899' : '#FEF3C7'}
                    opacity="0.9"
                  />
                ))}
              </g>
              {/* Potted citrus tree with bright oranges */}
              <g transform={`translate(${lx + (i % 2 === 0 ? -85 : 85)}, ${svgHeight - 62})`} opacity="0.9">
                <path d="M -10 4 L 10 4 L 8 18 L -8 18 Z" fill="#BE185D" />
                <circle cx="0" cy="-10" r="15" fill="#15803D" />
                <circle cx="-5" cy="-14" r="10" fill="#22C55E" />
                <circle cx="-6" cy="-12" r="3" fill="#FB923C" />
                <circle cx="6" cy="-8" r="3" fill="#F97316" />
                <circle cx="1" cy="-18" r="2.8" fill="#FBBF24" />
              </g>
            </g>
          ))}
        </g>
      )}

      {/* WORLD 5: Coastal Cantina Express */}
      {w === 5 && (
        <g>
          {/* Turquoise Mediterranean Sea Strip above sandy boardwalk */}
          <rect x="0" y={horizonY - 46} width={svgWidth} height="52" fill="#0EA5E9" opacity="0.72" />
          {/* Gentle shimmering wave crests */}
          {Array.from({ length: Math.ceil(svgWidth / 90) }, (_, i) => (
            <path
              key={`wave-${i}`}
              d={`M ${i * 90 + 10} ${horizonY - 24 + (i % 2) * 10} Q ${i * 90 + 35} ${horizonY - 30 + (i % 2) * 10} ${i * 90 + 60} ${horizonY - 24 + (i % 2) * 10}`}
              fill="none"
              stroke="#E0F2FE"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.75"
            />
          ))}
          {landmarkXs.map((lx, i) => (
            <g key={`w5-${i}`}>
              {/* Sailboat on sea */}
              <g transform={`translate(${lx - 65}, ${horizonY - 30})`} opacity="0.9">
                <path d="M -18 0 L 18 0 L 12 8 L -12 8 Z" fill="#FFFDF7" />
                <polygon points="0,-32 0,-2 15,-2" fill="#FFFDF7" />
                <polygon points="-2,-26 -2,-2 -13,-2" fill="#BAE6FD" />
              </g>
              {/* Striped coastal cabana & swaying palm */}
              <g transform={`translate(${lx + 55}, ${horizonY + 2})`}>
                <path d="M -2 0 Q 6 -36 16 -64" fill="none" stroke="#92400E" strokeWidth="6" strokeLinecap="round" />
                <path d="M 16 -64 Q -8 -74 -20 -56" fill="none" stroke="#16A34A" strokeWidth="6" strokeLinecap="round" />
                <path d="M 16 -64 Q 36 -74 44 -54" fill="none" stroke="#15803D" strokeWidth="6" strokeLinecap="round" />
                <path d="M 16 -64 Q 8 -86 -4 -78" fill="none" stroke="#22C55E" strokeWidth="5.5" strokeLinecap="round" />
                <path d="M 16 -64 Q 26 -84 36 -76" fill="none" stroke="#22C55E" strokeWidth="5.5" strokeLinecap="round" />
              </g>
              {/* Lifebuoy accent near bottom boardwalk */}
              <g transform={`translate(${lx}, ${svgHeight - 54})`} opacity="0.86">
                <circle cx="0" cy="0" r="14" fill="none" stroke="#FFFDF7" strokeWidth="6" />
                <circle cx="0" cy="0" r="14" fill="none" stroke="#0284C7" strokeWidth="6" strokeDasharray="8 14" />
              </g>
            </g>
          ))}
        </g>
      )}

      {/* WORLD 6: Downtown Studio & Tapas */}
      {w === 6 && (
        <g>
          {/* Modern urban loft skyline */}
          {landmarkXs.map((lx, i) => (
            <g key={`w6-${i}`}>
              <g transform={`translate(${lx}, ${horizonY})`}>
                <rect x="-110" y="-88" width="64" height="88" rx="3" fill="#6366F1" opacity="0.38" />
                <rect x="-40" y="-114" width="76" height="114" rx="3" fill="#4F46E5" opacity="0.46" />
                <rect x="42" y="-74" width="66" height="74" rx="3" fill="#818CF8" opacity="0.42" />
                {/* Glowing loft studio grid windows */}
                {[-26, -6, 14].map((wx, wi) =>
                  [-96, -72, -48, -24].map((wy, wj) => (
                    <rect
                      key={`${wi}-${wj}`}
                      x={wx}
                      y={wy}
                      width="12"
                      height="14"
                      rx="2"
                      fill={(wi + wj + i) % 3 === 0 ? '#FEF08A' : '#E0E7FF'}
                      opacity="0.78"
                    />
                  ))
                )}
              </g>
              {/* Potted studio monstera plant */}
              <g transform={`translate(${lx + (i % 2 === 0 ? -70 : 70)}, ${svgHeight - 62})`} opacity="0.88">
                <rect x="-10" y="2" width="20" height="16" rx="4" fill="#312E81" />
                <ellipse cx="-8" cy="-10" rx="10" ry="13" transform="rotate(-24 -8 -10)" fill="#15803D" />
                <ellipse cx="9" cy="-12" rx="10" ry="13" transform="rotate(24 9 -12)" fill="#16A34A" />
                <ellipse cx="0" cy="-18" rx="9" ry="12" fill="#22C55E" />
              </g>
            </g>
          ))}
        </g>
      )}

      {/* WORLD 7: Botanical Invernadero */}
      {w === 7 && (
        <g>
          {/* Arched Victorian glass conservatory domes */}
          {landmarkXs.map((lx, i) => (
            <g key={`w7-${i}`}>
              <g transform={`translate(${lx}, ${horizonY})`}>
                <path
                  d="M -98 0 L -98 -44 A 98 76 0 0 1 98 -44 L 98 0 Z"
                  fill="#F0FDF4"
                  fillOpacity="0.62"
                  stroke="#15803D"
                  strokeWidth="3.2"
                  strokeOpacity="0.55"
                />
                {/* Conservatory glass ribs */}
                <path d="M -52 0 L -52 -44 A 52 72 0 0 1 52 -44 L 52 0" fill="none" stroke="#15803D" strokeWidth="2" strokeOpacity="0.4" />
                <line x1="0" y1="-120" x2="0" y2="0" stroke="#15803D" strokeWidth="2" strokeOpacity="0.4" />
                <line x1="-98" y1="-44" x2="98" y2="-44" stroke="#15803D" strokeWidth="2" strokeOpacity="0.4" />
                {/* Lush greenhouse greenery inside */}
                <circle cx="-48" cy="-18" r="24" fill="#22C55E" opacity="0.48" />
                <circle cx="0" cy="-28" r="30" fill="#16A34A" opacity="0.42" />
                <circle cx="50" cy="-16" r="22" fill="#4ADE80" opacity="0.48" />
              </g>
              {/* Hibiscus blossom planter in foreground */}
              <g transform={`translate(${lx + (i % 2 === 0 ? -80 : 80)}, ${svgHeight - 62})`} opacity="0.9">
                <path d="M -12 4 L 12 4 L 9 18 L -9 18 Z" fill="#C97544" />
                <circle cx="-8" cy="-8" r="11" fill="#15803D" />
                <circle cx="8" cy="-8" r="11" fill="#16A34A" />
                <circle cx="0" cy="-16" r="12" fill="#22C55E" />
                <circle cx="-6" cy="-14" r="4.5" fill="#F43F5E" />
                <circle cx="-6" cy="-14" r="1.6" fill="#FEF08A" />
                <circle cx="8" cy="-12" r="4" fill="#FB7185" />
                <circle cx="8" cy="-12" r="1.4" fill="#FEF08A" />
              </g>
            </g>
          ))}
        </g>
      )}

      {/* WORLD 8: Gran Gala Rooftop Bistro */}
      {w === 8 && (
        <g>
          {/* Starry night sky + crescent moon */}
          <g transform={`translate(${svgWidth * 0.14}, 54)`}>
            <circle cx="0" cy="0" r="22" fill="#FEF3C7" opacity="0.92" />
            <circle cx="9" cy="-5" r="19" fill={style.skyTop} />
          </g>
          {Array.from({ length: Math.ceil(svgWidth / 75) }, (_, i) => (
            <circle
              key={`star8-${i}`}
              cx={((i * 83 + 29) % (svgWidth - 40)) + 20}
              cy={18 + ((i * 37) % Math.max(40, horizonY - 40))}
              r={i % 3 === 0 ? 2.4 : 1.5}
              fill={i % 2 === 0 ? '#FEF08A' : '#E0E7FF'}
              opacity={i % 3 === 0 ? 0.9 : 0.6}
            />
          ))}
          {/* Rooftop skyline + golden festoon string lights */}
          {landmarkXs.map((lx, i) => (
            <g key={`w8-${i}`}>
              <g transform={`translate(${lx}, ${horizonY})`}>
                <rect x="-105" y="-66" width="52" height="66" fill="#1E1B4B" opacity="0.88" />
                <rect x="-46" y="-98" width="64" height="98" fill="#2E1065" opacity="0.88" />
                <rect x="24" y="-76" width="70" height="76" fill="#1E1B4B" opacity="0.88" />
                {[-34, -14, 4, 42, 62].map((wx, wi) => (
                  <rect key={wi} x={wx} y={-52 - (wi % 2) * 20} width="8" height="10" rx="1" fill="#FDE68A" opacity="0.72" />
                ))}
              </g>
              {/* Draped warm gala fairy lights */}
              <path
                d={`M ${lx - 210} ${horizonY - 26} Q ${lx} ${horizonY + 12} ${lx + 210} ${horizonY - 26}`}
                fill="none"
                stroke="#FDE68A"
                strokeWidth="1.5"
                strokeOpacity="0.55"
              />
              {[-140, -70, 0, 70, 140].map((dx, bi) => {
                const tNorm = Math.abs(dx) / 210;
                const by = horizonY + 12 - tNorm * tNorm * 38;
                return (
                  <g key={bi} transform={`translate(${lx + dx}, ${by.toFixed(1)})`}>
                    <circle cx="0" cy="0" r="6" fill="#F59E0B" opacity="0.28" />
                    <circle cx="0" cy="0" r="2.8" fill="#FEF3C7" />
                  </g>
                );
              })}
            </g>
          ))}
        </g>
      )}

      {/* WORLD 9: Amber Night-Market Plaza */}
      {w === 9 && (
        <g>
          {/* Glowing amber night-market arches & overhead paper lanterns */}
          {landmarkXs.map((lx, i) => (
            <g key={`w9-${i}`}>
              <g transform={`translate(${lx}, ${horizonY})`}>
                <rect x="-86" y="-68" width="172" height="68" rx="6" fill="#5C2812" opacity="0.82" />
                <path d="M -56 0 L -56 -34 A 24 24 0 0 1 -8 -34 L -8 0 Z" fill="#F59E0B" opacity="0.45" />
                <path d="M 8 0 L 8 -34 A 24 24 0 0 1 56 -34 L 56 0 Z" fill="#FBBF24" opacity="0.45" />
              </g>
              {/* Hanging glowing market lanterns */}
              <path
                d={`M ${lx - 210} 26 Q ${lx} 76 ${lx + 210} 26`}
                fill="none"
                stroke="#FDE68A"
                strokeWidth="1.6"
                strokeOpacity="0.55"
              />
              {[-120, -40, 40, 120].map((dx, li) => {
                const tNorm = Math.abs(dx) / 210;
                const ly = 76 - tNorm * tNorm * 50;
                return (
                  <g key={li} transform={`translate(${lx + dx}, ${ly.toFixed(1)})`}>
                    <circle cx="0" cy="8" r="16" fill="#F59E0B" opacity="0.24" />
                    <ellipse cx="0" cy="8" rx="8.5" ry="11" fill={li % 2 === 0 ? '#F97316' : '#FBBF24'} stroke="#FEF3C7" strokeWidth="1.2" />
                    <rect x="-4" y="-3" width="8" height="3" rx="1" fill="#78350F" />
                  </g>
                );
              })}
            </g>
          ))}
        </g>
      )}

      {/* WORLD 10: Sierra Timber Chalet */}
      {w === 10 && (
        <g>
          {/* Snow-capped Sierra mountain range */}
          {landmarkXs.map((lx, i) => (
            <g key={`w10-${i}`}>
              <g transform={`translate(${lx}, ${horizonY})`}>
                <polygon points="-160,0 -48,-128 64,0" fill="#64748B" opacity="0.58" />
                <polygon points="-48,-128 -78,-94 -58,-88 -42,-98 -24,-88 -18,-94" fill="#FFFFFF" opacity="0.92" />
                <polygon points="-20,0 92,-106 180,0" fill="#475569" opacity="0.5" />
                <polygon points="92,-106 68,-82 86,-78 102,-86 116,-80" fill="#F8FAFC" opacity="0.9" />
                {/* Cozy A-frame timber chalet */}
                <g transform="translate(10, 0)">
                  <rect x="-34" y="-36" width="68" height="36" fill="#9A5B32" />
                  <polygon points="-44,-34 0,-68 44,-34" fill="#065F46" />
                  <polygon points="-44,-34 0,-68 44,-34 36,-34 0,-60 -36,-34" fill="#FFFFFF" opacity="0.88" />
                  {/* Warm hearth glowing windows */}
                  <rect x="-20" y="-26" width="14" height="14" rx="2" fill="#FDE047" />
                  <rect x="6" y="-26" width="14" height="14" rx="2" fill="#FDE047" />
                </g>
              </g>
              {/* Alpine pine trees */}
              <g transform={`translate(${lx - 92}, ${svgHeight - 60})`} opacity="0.88">
                <rect x="-3" y="4" width="6" height="12" fill="#78350F" />
                <polygon points="-16,6 0,-14 16,6" fill="#065F46" />
                <polygon points="-13,-4 0,-22 13,-4" fill="#047857" />
                <polygon points="-9,-14 0,-28 9,-14" fill="#10B981" />
              </g>
            </g>
          ))}
        </g>
      )}

      {/* WORLD 11: San Sebastián Harbor Terrace */}
      {w === 11 && (
        <g>
          {/* La Concha coastal bay water + white harbor balustrade */}
          <rect x="0" y={horizonY - 48} width={svgWidth} height="52" fill="#2563EB" opacity="0.48" />
          {/* Iconic white La Concha terrace railing along horizon */}
          <rect x="0" y={horizonY - 12} width={svgWidth} height="6" fill="#FFFFFF" opacity="0.9" />
          {Array.from({ length: Math.ceil(svgWidth / 34) }, (_, i) => (
            <rect
              key={`bal-${i}`}
              x={i * 34 + 12}
              y={horizonY - 8}
              width="6"
              height="12"
              rx="2"
              fill="#FFFFFF"
              opacity="0.82"
            />
          ))}
          {landmarkXs.map((lx, i) => (
            <g key={`w11-${i}`}>
              {/* Harbor lighthouse / sailboat */}
              {i % 2 === 0 ? (
                <g transform={`translate(${lx - 40}, ${horizonY - 14})`} opacity="0.9">
                  <path d="M -10 0 L -7 -52 L 7 -52 L 10 0 Z" fill="#FFFFFF" stroke="#1E40AF" strokeWidth="1.5" />
                  <rect x="-8" y="-34" width="16" height="10" fill="#2563EB" />
                  <circle cx="0" cy="-58" r="6" fill="#FEF08A" />
                  <polygon points="-9,-62 0,-72 9,-62" fill="#1E3A8A" />
                </g>
              ) : (
                <g transform={`translate(${lx}, ${horizonY - 30})`} opacity="0.9">
                  <path d="M -16 0 L 16 0 L 11 7 L -11 7 Z" fill="#1E3A8A" />
                  <polygon points="0,-28 0,-2 13,-2" fill="#FFFFFF" />
                  <polygon points="-2,-22 -2,-2 -11,-2" fill="#DBEAFE" />
                </g>
              )}
              {/* Soaring harbor seagulls */}
              <path
                d={`M ${lx + 65} 48 Q ${lx + 73} 41 ${lx + 80} 48 Q ${lx + 87} 41 ${lx + 95} 48`}
                fill="none"
                stroke="#1E3A8A"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.5"
              />
            </g>
          ))}
        </g>
      )}

      {/* WORLD 12: Gran Plaza Real Salón */}
      {w === 12 && (
        <g>
          {/* Royal starlight sparkles */}
          {Array.from({ length: Math.ceil(svgWidth / 70) }, (_, i) => (
            <circle
              key={`star12-${i}`}
              cx={((i * 79 + 17) % (svgWidth - 40)) + 20}
              cy={16 + ((i * 41) % Math.max(40, horizonY - 34))}
              r={i % 3 === 0 ? 2.5 : 1.6}
              fill={i % 2 === 0 ? '#FEF08A' : '#F5D0FE'}
              opacity={i % 3 === 0 ? 0.92 : 0.65}
            />
          ))}
          {/* Grand palatial Plaza Real illuminated arches & gilded chandeliers */}
          {landmarkXs.map((lx, i) => (
            <g key={`w12-${i}`}>
              <g transform={`translate(${lx}, ${horizonY})`}>
                <rect x="-100" y="-82" width="200" height="82" rx="4" fill="#3B1D5A" opacity="0.86" />
                <rect x="-104" y="-88" width="208" height="10" rx="3" fill="#F7BA55" opacity="0.82" />
                {/* Gilded ballroom arches */}
                {[-60, 0, 60].map((ax, ai) => (
                  <g key={ai} transform={`translate(${ax}, 0)`}>
                    <path
                      d="M -20 0 L -20 -42 A 20 22 0 0 1 20 -42 L 20 0 Z"
                      fill="#FDE68A"
                      fillOpacity="0.28"
                      stroke="#F7BA55"
                      strokeWidth="2.4"
                    />
                    {/* Miniature chandelier glow inside each arch */}
                    <circle cx="0" cy="-42" r="10" fill="#FEF08A" opacity="0.32" />
                    <circle cx="0" cy="-42" r="4" fill="#FFFBEB" />
                  </g>
                ))}
              </g>
              {/* Gilded royal urns in foreground */}
              <g transform={`translate(${lx + (i % 2 === 0 ? -85 : 85)}, ${svgHeight - 62})`} opacity="0.9">
                <path d="M -11 2 L 11 2 L 7 18 L -7 18 Z" fill="#F59E0B" />
                <rect x="-13" y="-2" width="26" height="4.5" rx="2" fill="#FDE68A" />
                <circle cx="0" cy="-14" r="12" fill="#A21CAF" />
                <circle cx="-6" cy="-12" r="8" fill="#C026D3" />
                <circle cx="6" cy="-12" r="8" fill="#E879F9" opacity="0.7" />
              </g>
            </g>
          ))}
        </g>
      )}
    </g>
  );
};
