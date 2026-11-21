import React from 'react';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import { DioramaRoomSize, getRoomBounds, projectFloor } from '../dioramaPerspective';
import { getActiveCustomRoomLayout } from '../../../utils/customRoomLayout';

export interface DioramaWallLayerProps {
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  roomLayoutRev?: number;
  tallWall?: boolean;
  exteriorBorder: boolean;
  animateMotion: boolean;
  isDecorUpgraded?: boolean;
  blackoutBg?: boolean;
  customBgUrl?: string | null;
}

/**
 * Foreground exterior details rendered AFTER the diorama floor & characters
 */
export const DioramaForegroundBorderSVG: React.FC<DioramaWallLayerProps> = React.memo(({
  theme,
  roomSize,
  roomLayoutRev: _roomLayoutRev = 0,
  exteriorBorder,
  animateMotion,
  blackoutBg = false,
  customBgUrl = null,
}) => {
  if (!exteriorBorder || blackoutBg || customBgUrl) return null;
  const { id, exterior } = theme;
  const bounds = getRoomBounds(roomSize);
  const customLayout = getActiveCustomRoomLayout();
  const doorX = customLayout ? customLayout.stations.door.x : (roomSize === 'EXPANDED' ? -24 : 106);
  const doorFrontPt = projectFloor(doorX, bounds.canonBotY, roomSize);
  const frontLeftPt = projectFloor(bounds.canonLeftX, bounds.canonBotY, roomSize);
  const frontRightPt = projectFloor(bounds.canonRightX, bounds.canonBotY, roomSize);

  return (
    <g pointerEvents="none">
      {/* Front Entrance Steps beneath BistroEntranceDoorSVG */}
      <g transform={`translate(${doorFrontPt.x.toFixed(1)}, ${doorFrontPt.y.toFixed(1)})`}>
        <rect x="-78" y="0" width="156" height="14" rx="4" fill={exterior.plinthTop} />
        <rect x="-86" y="12" width="172" height="16" rx="4" fill={exterior.plinthSide} />
        <rect x="-94" y="26" width="188" height="14" rx="5" fill={exterior.plinthTop} fillOpacity="0.88" />
        <rect x="-70" y="2" width="140" height="3" rx="1.5" fill={exterior.plinthTrim} fillOpacity="0.7" />
      </g>

      {id === 'streetside' && (
        <g>
          {/* Wrought-Iron & Brass Café Terrace Fence */}
          <rect
            x={doorFrontPt.x + 100}
            y={doorFrontPt.y - 8}
            width={Math.max(200, frontRightPt.x - doorFrontPt.x - 108)}
            height="6"
            rx="3"
            fill="#292026"
          />
          {[0.18, 0.34, 0.5, 0.66, 0.82, 0.96].map((t, i) => {
            const rx = doorFrontPt.x + 110 + (frontRightPt.x - doorFrontPt.x - 120) * t;
            return (
              <g key={`fence-${i}`}>
                <rect x={rx - 3.5} y={doorFrontPt.y - 16} width="7" height="34" rx="2" fill="#292026" />
                <circle cx={rx} cy={doorFrontPt.y - 18} r="4.5" fill="#FBBF24" />
              </g>
            );
          })}

          {/* Cute A-Frame Chalkboard Menu Board near Entrance */}
          <g transform={`translate(${(doorFrontPt.x + 116).toFixed(1)}, ${(doorFrontPt.y + 4).toFixed(1)})`}>
            <polygon points="-20,24 -12,-18 14,-18 22,24" fill="#6D4438" />
            <rect x="-13" y="-14" width="26" height="30" rx="3" fill="#1E293B" />
            <line x1="-8" y1="-6" x2="8" y2="-6" stroke="#FDE68A" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="-8" y1="2" x2="6" y2="2" stroke="#E2E8F0" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="-8" y1="8" x2="8" y2="8" stroke="#F472B6" strokeWidth="1.8" strokeLinecap="round" />
          </g>

          {/* Ornate Boulevard Cast-Iron Streetlamps */}
          {[
            [frontLeftPt.x - 95, 480],
            [frontRightPt.x + 95, 480],
            [frontLeftPt.x - 85, doorFrontPt.y - 12],
            [frontRightPt.x + 85, doorFrontPt.y - 12],
          ].map(([lx, ly], idx) => (
            <g key={`lamp-${idx}`} transform={`translate(${lx}, ${ly})`}>
              <ellipse cx="0" cy="48" rx="56" ry="26" fill={`url(#dioramaLampGlow-${id})`} />
              <ellipse cx="0" cy="48" rx="16" ry="7" fill="#1F1824" />
              <rect x="-5" y="4" width="10" height="44" rx="3" fill="#292026" />
              <rect x="-9" y="0" width="18" height="6" rx="2" fill="#3A2933" />
              <circle cx="0" cy="-10" r="34" fill={`url(#dioramaLampGlow-${id})`} />
              <circle cx="0" cy="-10" r="14" fill="#FEF08A" />
              <path d="M -12 -18 L 12 -18 L 0 -28 Z" fill="#292026" />
            </g>
          ))}
        </g>
      )}

      {id === 'rooftop' && (
        <g>
          {/* Warm Brick Rooftop Foreground Parapet + Ornate Dark Wrought-Iron Railing + Planters */}
          <rect
            x={frontLeftPt.x - 18}
            y={doorFrontPt.y + 8}
            width={Math.max(120, doorFrontPt.x - frontLeftPt.x - 74)}
            height="28"
            rx="4"
            fill="#8E5444"
          />
          <rect
            x={doorFrontPt.x + 92}
            y={doorFrontPt.y + 8}
            width={Math.max(200, frontRightPt.x - doorFrontPt.x - 76)}
            height="28"
            rx="4"
            fill="#8E5444"
          />
          <rect
            x={doorFrontPt.x + 92}
            y={doorFrontPt.y - 16}
            width={Math.max(200, frontRightPt.x - doorFrontPt.x - 92)}
            height="5"
            rx="2"
            fill="#1F2937"
          />
          {[0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92].map((t, i) => {
            const px = doorFrontPt.x + 104 + (frontRightPt.x - doorFrontPt.x - 118) * t;
            return (
              <rect
                key={`r-post-${i}`}
                x={px - 2.5}
                y={doorFrontPt.y - 16}
                width="5"
                height="26"
                rx="1.5"
                fill="#1F2937"
              />
            );
          })}
          {/* Blooming foreground railing flower box */}
          <g transform={`translate(${(doorFrontPt.x + 310).toFixed(1)}, ${(doorFrontPt.y - 10).toFixed(1)})`}>
            <rect x="-52" y="0" width="104" height="18" rx="4" fill="#6D4432" />
            <circle cx="-32" cy="-4" r="9" fill="#3E7C41" />
            <circle cx="-12" cy="-6" r="10" fill="#5CA359" />
            <circle cx="8" cy="-5" r="9" fill="#FEF08A" />
            <circle cx="28" cy="-4" r="9" fill="#468C48" />
          </g>
        </g>
      )}

      {id === 'neon' && (
        <g>
          {/* Neon Perimeter Glow Trim Along Front Floor Edge */}
          <line
            x1={frontLeftPt.x}
            y1={doorFrontPt.y + 4}
            x2={frontRightPt.x}
            y2={doorFrontPt.y + 4}
            stroke="#EC4899"
            strokeWidth="4"
            strokeOpacity="0.82"
          />
          <line
            x1={frontLeftPt.x + 24}
            y1={doorFrontPt.y + 9}
            x2={frontRightPt.x - 24}
            y2={doorFrontPt.y + 9}
            stroke="#22D3EE"
            strokeWidth="2"
            strokeOpacity="0.65"
          />
          {animateMotion && (
            <g stroke="#67E8F9" strokeWidth="1.6" strokeOpacity="0.28" strokeLinecap="round">
              {[-260, -80, 140, 480, 920, 1480, 1740].map((rx, idx) => (
                <line
                  key={`rain-${idx}`}
                  x1={rx}
                  y1={-120 + (idx % 3) * 140}
                  x2={rx - 14}
                  y2={-70 + (idx % 3) * 140}
                >
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    values="0 -80; -24 620"
                    dur={`${1.1 + (idx % 3) * 0.35}s`}
                    repeatCount="indefinite"
                  />
                </line>
              ))}
            </g>
          )}
        </g>
      )}

      {id === 'futuristic' && (
        <g>
          {/* Left Hydroponic Glass Terrarium Pod + Right Glowing Holographic Orb Pedestal */}
          <g transform={`translate(${(frontLeftPt.x - 42).toFixed(1)}, ${(doorFrontPt.y - 34).toFixed(1)})`}>
            <ellipse cx="0" cy="30" rx="34" ry="12" fill="#334155" />
            <rect x="-28" y="-36" width="56" height="62" rx="18" fill="#38BDF8" fillOpacity="0.22" stroke="#7DD3FC" strokeWidth="2.5" />
            <circle cx="-8" cy="-4" r="14" fill="#10B981" />
            <circle cx="8" cy="0" r="13" fill="#059669" />
            <circle cx="0" cy="-14" r="12" fill="#34D399" />
          </g>
          <g transform={`translate(${(frontRightPt.x - 210).toFixed(1)}, ${(doorFrontPt.y - 16).toFixed(1)})`}>
            <rect x="-18" y="0" width="36" height="24" rx="6" fill="#475569" stroke="#94A3B8" strokeWidth="2" />
            <circle cx="0" cy="-18" r="22" fill="#38BDF8" fillOpacity="0.28" />
            <circle cx="0" cy="-18" r="13" fill="#7DD3FC" fillOpacity="0.82" />
            <ellipse cx="0" cy="-18" rx="16" ry="5" fill="none" stroke="#E0F2FE" strokeWidth="1.8" />
          </g>
        </g>
      )}

      {id === 'underwater' && (
        <g>
          {/* Vibrant Foreground Reef Coral, Kelp & Shells Framing Bottom Edge */}
          <g transform={`translate(${(frontLeftPt.x + 28).toFixed(1)}, ${(doorFrontPt.y + 18).toFixed(1)})`}>
            <path d="M -32 22 C -40 -26 -16 -58 -6 -32 C 0 -10 -4 8 -8 22 Z" fill="#0D9488" />
            <path d="M -6 22 C -4 -18 14 -44 24 -24 C 30 -10 18 10 14 22 Z" fill="#14B8A6" />
            <circle cx="38" cy="14" r="16" fill="#F59E0B" />
            <path d="M 64 22 C 60 -6 74 -26 84 -14 C 90 -4 82 14 80 22 Z" fill="#EC4899" />
          </g>
          <g transform={`translate(${(frontRightPt.x - 54).toFixed(1)}, ${(doorFrontPt.y + 18).toFixed(1)})`}>
            <path d="M -28 22 C -34 -18 -14 -46 -2 -30 C 6 -16 0 10 -4 22 Z" fill="#FB7185" />
            <path d="M 10 22 C 16 -24 38 -52 46 -26 C 52 -6 34 10 28 22 Z" fill="#0F766E" />
            <circle cx="-46" cy="16" r="13" fill="#FBBF24" />
          </g>
          {animateMotion && (
            <g fill="#ECFEFF" fillOpacity="0.45">
              {[-140, -80, 1520, 1590].map((bx, idx) => (
                <circle key={`fg-bub-${idx}`} cx={bx} cy={720 - idx * 80} r={4 + (idx % 2) * 2}>
                  <animate
                    attributeName="cy"
                    values="860;110"
                    dur={`${4.5 + idx * 0.8}s`}
                    repeatCount="indefinite"
                  />
                </circle>
              ))}
            </g>
          )}
        </g>
      )}
    </g>
  );
});
DioramaForegroundBorderSVG.displayName = 'DioramaForegroundBorderSVG';
