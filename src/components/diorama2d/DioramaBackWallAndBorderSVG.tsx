import React, { useMemo } from 'react';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import {
  buildDioramaWallGeometry,
  buildUnifiedFloorPaths,
  DioramaRoomSize,
  getRoomBounds,
  lerp,
  projectFloor,
} from './dioramaPerspective';
import { WorldWindowArtSVG } from '../WorldDecorSVGs';

interface DioramaLayerProps {
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  tallWall: boolean;
  exteriorBorder: boolean;
  animateMotion: boolean;
  isDecorUpgraded?: boolean;
  blackoutBg?: boolean;
}

function quadPts(
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number },
  d: { x: number; y: number }
): string {
  return `${a.x.toFixed(1)},${a.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)} ${c.x.toFixed(1)},${c.y.toFixed(1)} ${d.x.toFixed(1)},${d.y.toFixed(1)}`;
}

/**
 * Full-bleed edge-to-edge panorama + architectural 3-walled indoor diorama shell:
 * - Zero empty margins across 16:9 desktop, 9:16 mobile, and panned camera positions
 * - Open-Air themes (Streetside, Moonlit Rooftop) drop enclosed walls for rich open-air architecture
 * - Indoor themes (W1-W12, Abyssal Reef, Cyber Neon, Orbital Pod) hug OCTAGON / TERRACE / RECT floors seamlessly
 * - Pure black (#000000) background mode removes all backdrop, walls, floors & floor deco on demand
 */
export const DioramaExteriorAndBackWallSVG: React.FC<DioramaLayerProps> = ({
  theme,
  roomSize,
  tallWall,
  exteriorBorder,
  animateMotion,
  isDecorUpgraded = true,
  blackoutBg = false,
}) => {
  const { id, kind, layoutMode, roomShape, worldTheme, exterior } = theme;
  const g = useMemo(
    () => buildDioramaWallGeometry(tallWall, roomSize, roomShape),
    [tallWall, roomSize, roomShape]
  );
  const floorPaths = useMemo(
    () => buildUnifiedFloorPaths(roomShape, roomSize),
    [roomShape, roomSize]
  );

  if (blackoutBg) {
    return (
      <g pointerEvents="none">
        <rect x="-1800" y="-1300" width="5040" height="3400" fill="#000000" />
      </g>
    );
  }

  const rimThick = 14;
  const backWallPoints = quadPts(g.backTopLeft, g.backTopRight, g.floorBackRight, g.floorBackLeft);
  const backLeftChamferPoints = quadPts(
    g.sideBackTopLeft,
    g.backTopLeft,
    g.floorBackLeft,
    g.floorSideBackLeft
  );
  const backRightChamferPoints = quadPts(
    g.backTopRight,
    g.sideBackTopRight,
    g.floorSideBackRight,
    g.floorBackRight
  );

  const sideStartTopLeft = g.hasChamferCorners ? g.sideBackTopLeft : g.backTopLeft;
  const sideStartFloorLeft = g.hasChamferCorners ? g.floorSideBackLeft : g.floorBackLeft;
  const sideStartWainscotLeft = g.hasChamferCorners ? g.sideBackWainscotLeft : g.backWainscotLeft;

  const sideStartTopRight = g.hasChamferCorners ? g.sideBackTopRight : g.backTopRight;
  const sideStartFloorRight = g.hasChamferCorners ? g.floorSideBackRight : g.floorBackRight;
  const sideStartWainscotRight = g.hasChamferCorners
    ? g.sideBackWainscotRight
    : g.backWainscotRight;

  const leftWallPoints = quadPts(
    g.frontTopLeft,
    sideStartTopLeft,
    sideStartFloorLeft,
    g.floorFrontLeft
  );
  const rightWallPoints = quadPts(
    sideStartTopRight,
    g.frontTopRight,
    g.floorFrontRight,
    sideStartFloorRight
  );

  const backWainscotPoints = quadPts(
    g.backWainscotLeft,
    g.backWainscotRight,
    g.floorBackRight,
    g.floorBackLeft
  );
  const backLeftChamferWainscot = quadPts(
    g.sideBackWainscotLeft,
    g.backWainscotLeft,
    g.floorBackLeft,
    g.floorSideBackLeft
  );
  const backRightChamferWainscot = quadPts(
    g.backWainscotRight,
    g.sideBackWainscotRight,
    g.floorSideBackRight,
    g.floorBackRight
  );
  const leftWainscotPoints = quadPts(
    g.frontWainscotLeft,
    sideStartWainscotLeft,
    sideStartFloorLeft,
    g.floorFrontLeft
  );
  const rightWainscotPoints = quadPts(
    sideStartWainscotRight,
    g.frontWainscotRight,
    g.floorFrontRight,
    sideStartFloorRight
  );

  const leftRimPoints = `${(g.frontTopLeft.x - 10).toFixed(1)},${(g.frontTopLeft.y - rimThick).toFixed(1)} ${(sideStartTopLeft.x - 8).toFixed(1)},${(sideStartTopLeft.y - rimThick).toFixed(1)} ${sideStartTopLeft.x.toFixed(1)},${sideStartTopLeft.y.toFixed(1)} ${g.frontTopLeft.x.toFixed(1)},${g.frontTopLeft.y.toFixed(1)}`;
  const backLeftChamferRimPoints = `${(g.sideBackTopLeft.x - 8).toFixed(1)},${(g.sideBackTopLeft.y - rimThick).toFixed(1)} ${(g.backTopLeft.x - 6).toFixed(1)},${(g.backTopLeft.y - rimThick).toFixed(1)} ${g.backTopLeft.x.toFixed(1)},${g.backTopLeft.y.toFixed(1)} ${g.sideBackTopLeft.x.toFixed(1)},${g.sideBackTopLeft.y.toFixed(1)}`;
  const backRimPoints = `${(g.backTopLeft.x - 6).toFixed(1)},${(g.backTopLeft.y - rimThick).toFixed(1)} ${(g.backTopRight.x + 6).toFixed(1)},${(g.backTopRight.y - rimThick).toFixed(1)} ${g.backTopRight.x.toFixed(1)},${g.backTopRight.y.toFixed(1)} ${g.backTopLeft.x.toFixed(1)},${g.backTopLeft.y.toFixed(1)}`;
  const backRightChamferRimPoints = `${(g.backTopRight.x + 6).toFixed(1)},${(g.backTopRight.y - rimThick).toFixed(1)} ${(g.sideBackTopRight.x + 8).toFixed(1)},${(g.sideBackTopRight.y - rimThick).toFixed(1)} ${g.sideBackTopRight.x.toFixed(1)},${g.sideBackTopRight.y.toFixed(1)} ${g.backTopRight.x.toFixed(1)},${g.backTopRight.y.toFixed(1)}`;
  const rightRimPoints = `${sideStartTopRight.x.toFixed(1)},${sideStartTopRight.y.toFixed(1)} ${(sideStartTopRight.x + 8).toFixed(1)},${(sideStartTopRight.y - rimThick).toFixed(1)} ${(g.frontTopRight.x + 10).toFixed(1)},${(g.frontTopRight.y - rimThick).toFixed(1)} ${g.frontTopRight.x.toFixed(1)},${g.frontTopRight.y.toFixed(1)}`;

  const backWallSpan = Math.max(600, g.floorBackRight.x - g.floorBackLeft.x);
  const backWallHeight = Math.max(110, g.floorBackLeft.y - g.wallTopY);
  const bwScaleX = backWallSpan / 1380;
  const bwScaleY = tallWall ? (roomSize === 'EXPANDED' ? 1.06 : 1.0) : 0.72;
  const backWallTransform = `translate(720, ${g.floorBackLeft.y.toFixed(1)}) scale(${bwScaleX.toFixed(3)}, ${bwScaleY.toFixed(3)}) translate(-720, -76)`;

  const horizonY = g.floorBackLeft.y - 8;

  // Perspective-aligned side-wall projection helper (u = 0 at back corner -> 1 at front corner, v = 0 at top -> 1 at floor)
  const sideWallPt = (
    side: 'left' | 'right',
    u: number,
    v: number
  ): { x: number; y: number } => {
    const topA = side === 'left' ? sideStartTopLeft : sideStartTopRight;
    const topB = side === 'left' ? g.frontTopLeft : g.frontTopRight;
    const botA = side === 'left' ? sideStartFloorLeft : sideStartFloorRight;
    const botB = side === 'left' ? g.floorFrontLeft : g.floorFrontRight;
    const tx = lerp(topA.x, topB.x, u);
    const ty = lerp(topA.y, topB.y, u);
    const bx = lerp(botA.x, botB.x, u);
    const by = lerp(botA.y, botB.y, u);
    return { x: lerp(tx, bx, v), y: lerp(ty, by, v) };
  };

  /**
   * 100% Full-Bleed Panoramic Scenery covering extreme camera overscan (-1800..3240, -1300..2100)
   * so there is zero dead/empty margin in 16:9, 9:16, or during drag-pan.
   */
  const renderFullBleedPanorama = () => {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`dioramaSky-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={exterior.backdropTop} />
            <stop offset="65%" stopColor={exterior.backdropBottom} />
            <stop offset="100%" stopColor={exterior.outerGroundA} />
          </linearGradient>
          <linearGradient id={`dioramaAquariumWater-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.92" />
            <stop offset="48%" stopColor="#0E7490" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#082F49" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id={`dioramaPlinthFront-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={exterior.plinthTop} />
            <stop offset="40%" stopColor={exterior.plinthSide} />
            <stop offset="100%" stopColor={exterior.backdropTop} />
          </linearGradient>
          <radialGradient id={`dioramaLampGlow-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={exterior.accentGlow} stopOpacity="0.58" />
            <stop offset="50%" stopColor={exterior.accentGlow} stopOpacity="0.18" />
            <stop offset="100%" stopColor={exterior.accentGlow} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`dioramaSecondaryGlow-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={exterior.secondaryGlow} stopOpacity="0.5" />
            <stop offset="60%" stopColor={exterior.secondaryGlow} stopOpacity="0.12" />
            <stop offset="100%" stopColor={exterior.secondaryGlow} stopOpacity="0" />
          </radialGradient>
          <clipPath id={`dioramaBackWallClip-${id}-${roomSize}`}>
            <polygon points={backWallPoints} />
          </clipPath>
        </defs>

        {/* Continuous Sky / Cosmos / Ocean Overscan */}
        <rect x="-1800" y="-1300" width="5040" height="3400" fill={`url(#dioramaSky-${id})`} />

        {/* Ground Horizon Plane (Fills entire lower half + side margins edge-to-edge) */}
        <rect
          x="-1800"
          y={horizonY - 26}
          width="5040"
          height="2150"
          fill={exterior.panoramaStreet}
        />

        {/* Perspective Radiating Pavement / Ground Lines */}
        <g stroke={exterior.outerGroundB} strokeOpacity="0.38" strokeWidth="2.5">
          {[-700, -400, -100, 200, 500, 800, 1100, 1400, 1700, 2000].map((gx, i) => (
            <line key={`ray-${i}`} x1={gx} y1={horizonY - 24} x2={gx + (gx - 720) * 0.75} y2="1750" />
          ))}
          {[140, 260, 410, 580, 770, 960, 1180, 1420].map((gy, i) => (
            <line key={`hband-${i}`} x1="-1800" y1={gy} x2="3240" y2={gy} strokeOpacity="0.28" />
          ))}
        </g>

        {/* THEME-SPECIFIC FULL-BLEED PANORAMA */}
        {id === 'streetside' && (
          <g>
            {/* Sunlit Distant European Townhouse Skyline & Clocktower */}
            <g>
              {/* Soft warm sky sun glow */}
              <circle cx="720" cy={horizonY - 250} r="280" fill="#FEF08A" fillOpacity="0.16" />
              {/* Distant skyline blocks with pitched gables */}
              {[-680, -480, -290, -90, 110, 310, 510, 710, 910, 1110, 1310, 1510, 1710].map(
                (bx, i) => {
                  const bh = 165 + ((i * 41) % 95);
                  const wSeg = 178;
                  const topY = horizonY - bh - 26;
                  const wallCol = i % 3 === 0 ? '#9F7470' : i % 3 === 1 ? '#B88977' : '#8A6775';
                  return (
                    <g key={`sky-b-${i}`} fillOpacity="0.72">
                      <rect x={bx} y={topY} width={wSeg} height={bh + 32} rx="6" fill={wallCol} />
                      <polygon
                        points={`${bx - 6},${topY + 4} ${bx + wSeg / 2},${topY - 34} ${bx + wSeg + 6},${topY + 4}`}
                        fill="#7B4344"
                      />
                      {/* Distant sunlit windows */}
                      {[0, 1, 2].map((col) =>
                        [0, 1].map((row) => (
                          <rect
                            key={`${col}-${row}`}
                            x={bx + 24 + col * 50}
                            y={topY + 26 + row * 42}
                            width="26"
                            height="28"
                            rx="5"
                            fill="#FDE68A"
                            fillOpacity="0.58"
                          />
                        ))
                      )}
                    </g>
                  );
                }
              )}
              {/* Clocktower accent silhouette */}
              <g transform={`translate(720, ${horizonY - 235})`} opacity="0.62">
                <rect x="-26" y="-75" width="52" height="110" rx="4" fill="#8C595D" />
                <polygon points="-32,-75 0,-122 32,-75" fill="#5D353A" />
                <circle cx="0" cy="-42" r="12" fill="#FEF3C7" />
              </g>
            </g>

            {/* Distant Sidewalk & Back Avenue Roadway Behind Open-Air Terrace */}
            <rect
              x="-1800"
              y={horizonY - 46}
              width="5040"
              height="48"
              fill={exterior.panoramaSidewalk}
            />
            <rect x="-1800" y={horizonY - 46} width="5040" height="7" fill="#D5C1A5" />
            <rect x="-1800" y={horizonY + 2} width="5040" height="92" fill="#464E69" />
            {/* Back Avenue Dashed Lane Lines */}
            <g fill="#FDE68A" fillOpacity="0.75">
              {[-620, -440, -260, -80, 100, 280, 460, 640, 820, 1000, 1180, 1360, 1540, 1720].map(
                (lx, idx) => (
                  <rect key={`back-dash-${idx}`} x={lx} y={horizonY + 42} width="84" height="7" rx="3.5" />
                )
              )}
            </g>

            {/* Lush Boulevard Chestnut Trees along Distant Sidewalk (Layered Lineless Crowns) */}
            {[-540, -310, -70, 160, 430, 990, 1260, 1490, 1720].map((tx, i) => (
              <g key={`st-tree-${i}`} transform={`translate(${tx}, ${horizonY - 38})`}>
                <ellipse cx="0" cy="6" rx="22" ry="6" fill="#7A6558" />
                <rect x="-8" y="-26" width="16" height="34" rx="5" fill="#5C3D2E" />
                <circle cx="-20" cy="-44" r="28" fill="#2A6232" />
                <circle cx="20" cy="-42" r="27" fill="#2F6E37" />
                <circle cx="0" cy="-62" r="36" fill="#3C8444" />
                <circle cx="-10" cy="-70" r="22" fill="#63AD64" />
                <circle cx="14" cy="-66" r="16" fill="#82C97D" />
              </g>
            ))}

            {/* Side Boulevard Asphalt & Zebra Crosswalks Framing Left, Right & Front */}
            <polygon points="88,120 268,120 140,1240 -210,1240" fill="#464E69" />
            <polygon points="1172,120 1352,120 1650,1240 1300,1240" fill="#464E69" />
            <g fill="#F5F0E4" fillOpacity="0.76">
              {[-520, -380, -240, 1540, 1680, 1820].map((cx, i) => (
                <polygon
                  key={`cw-side-${i}`}
                  points={`${cx},455 ${cx + 82},455 ${cx + 68},536 ${cx - 18},536`}
                />
              ))}
              {/* Foreground Avenue Zebra Crosswalk */}
              {[110, 240, 370, 500, 630, 760, 890, 1020, 1150, 1280].map((cx, i) => (
                <polygon
                  key={`cw-bot-${i}`}
                  points={`${cx},892 ${cx + 76},892 ${cx + 86},978 ${cx - 10},978`}
                />
              ))}
            </g>

            {/* Left Neighboring European Café & Bakery Facade (Cornice, Shuttered Windows, Striped Awning) */}
            <g>
              {/* Warm Flagstone Boulevard Sidewalk + Granite Curb */}
              <polygon points="-1800,72 135,72 12,1240 -1800,1240" fill={exterior.panoramaSidewalk} />
              <polygon points="108,72 136,72 12,1240 -18,1240" fill="#BDA88E" />
              {/* Main Sandstone & Terracotta Storefront Mass */}
              <polygon points="-1800,-620 44,-620 44,340 -128,980 -1800,980" fill="#9A5442" />
              <polygon points="-580,-460 12,-460 12,315 -142,880 -580,880" fill="#B56852" />
              {/* Stone Cornice Band */}
              <polygon points="-580,-90 18,-90 -142,275 -580,275" fill="#E6D2B8" fillOpacity="0.24" />
              {/* Arched Shuttered 2nd-Story Windows + Flower Boxes */}
              {[
                { x: -120, y: 120 },
                { x: -168, y: 365 },
                { x: -215, y: 615 },
              ].map((win, idx) => (
                <g key={`l-shop-${idx}`} transform={`translate(${win.x}, ${win.y}) skewY(-16)`}>
                  <rect x="-78" y="-58" width="142" height="106" rx="12" fill="#4A2721" />
                  <rect x="-70" y="-50" width="126" height="90" rx="8" fill="#FDE68A" fillOpacity="0.88" />
                  <rect x="-12" y="-50" width="8" height="90" fill="#6E3C31" />
                  <rect x="-70" y="-8" width="126" height="7" fill="#6E3C31" />
                  {/* Shutters */}
                  <rect x="-102" y="-50" width="24" height="90" rx="4" fill="#2E856E" />
                  <rect x="64" y="-50" width="24" height="90" rx="4" fill="#2E856E" />
                  {/* Window Flower Box */}
                  <rect x="-76" y="34" width="138" height="18" rx="5" fill="#6D3F2B" />
                  <circle cx="-46" cy="30" r="8" fill="#22C55E" />
                  <circle cx="-22" cy="28" r="9" fill="#FB7185" />
                  <circle cx="4" cy="30" r="8" fill="#4ADE80" />
                  <circle cx="28" cy="28" r="9" fill="#FBBF24" />
                  <circle cx="48" cy="31" r="7" fill="#FB7185" />
                </g>
              ))}
              {/* Boutique Striped Sidewalk Awning along Curb */}
              <g transform="translate(-52, 470) skewY(-16)">
                {[0, 1, 2, 3, 4, 5].map((sIdx) => (
                  <rect
                    key={`l-awn-${sIdx}`}
                    x={-84 + sIdx * 28}
                    y="-22"
                    width="28"
                    height="36"
                    rx="3"
                    fill={sIdx % 2 === 0 ? '#D9485B' : '#FFFDF7'}
                  />
                ))}
              </g>
            </g>

            {/* Right Neighboring Bistro & Florist Facade */}
            <g>
              <polygon points="1305,72 3240,72 3240,1240 1428,1240" fill={exterior.panoramaSidewalk} />
              <polygon points="1304,72 1332,72 1458,1240 1428,1240" fill="#BDA88E" />
              <polygon points="1396,-620 3240,-620 3240,980 1568,980 1396,340" fill="#783E3A" />
              <polygon points="1428,-460 2020,-460 2020,880 1582,880 1428,315" fill="#924F49" />
              <polygon points="1422,-90 2020,-90 2020,275 1582,275" fill="#E6D2B8" fillOpacity="0.2" />
              {[
                { x: 1560, y: 120 },
                { x: 1608, y: 365 },
                { x: 1655, y: 615 },
              ].map((win, idx) => (
                <g key={`r-shop-${idx}`} transform={`translate(${win.x}, ${win.y}) skewY(16)`}>
                  <rect x="-64" y="-58" width="142" height="106" rx="12" fill="#3B1E1D" />
                  <rect x="-56" y="-50" width="126" height="90" rx="8" fill="#FDE68A" fillOpacity="0.88" />
                  <rect x="3" y="-50" width="8" height="90" fill="#5D322E" />
                  <rect x="-56" y="-8" width="126" height="7" fill="#5D322E" />
                  <rect x="-88" y="-50" width="24" height="90" rx="4" fill="#B45309" />
                  <rect x="78" y="-50" width="24" height="90" rx="4" fill="#B45309" />
                  <rect x="-62" y="34" width="138" height="18" rx="5" fill="#5C3224" />
                  <circle cx="-36" cy="30" r="8" fill="#4ADE80" />
                  <circle cx="-12" cy="28" r="9" fill="#F59E0B" />
                  <circle cx="14" cy="30" r="8" fill="#22C55E" />
                  <circle cx="38" cy="28" r="9" fill="#FB7185" />
                  <circle cx="58" cy="31" r="7" fill="#FDE047" />
                </g>
              ))}
              <g transform="translate(1492, 470) skewY(16)">
                {[0, 1, 2, 3, 4, 5].map((sIdx) => (
                  <rect
                    key={`r-awn-${sIdx}`}
                    x={-84 + sIdx * 28}
                    y="-22"
                    width="28"
                    height="36"
                    rx="3"
                    fill={sIdx % 2 === 0 ? '#2E856E' : '#FFFDF7'}
                  />
                ))}
              </g>
            </g>

            {/* Open-Air Back Terrace Bistro Pergola Canopy & Low Brick Balustrade (ZERO Enclosed Walls!) */}
            <g transform={`translate(720, ${g.floorBackLeft.y - 4})`}>
              {/* Low Brick & Stone Knee Balustrade + Herb Planters Behind Pass (Sky & Trees Open Above!) */}
              <rect
                x={g.floorBackLeft.x - 726}
                y="-34"
                width={backWallSpan + 12}
                height="34"
                rx="6"
                fill="#B86852"
              />
              <rect
                x={g.floorBackLeft.x - 730}
                y="-40"
                width={backWallSpan + 20}
                height="10"
                rx="4"
                fill="#E8D8C0"
              />
              {[-330, -135, 65, 260].map((hx, idx) => (
                <g key={`back-herb-${idx}`} transform={`translate(${hx}, -44)`}>
                  <rect x="-48" y="-12" width="96" height="16" rx="5" fill="#8C4B3B" />
                  <circle cx="-26" cy="-16" r="11" fill="#2E856E" />
                  <circle cx="-8" cy="-20" r="12" fill="#4ADE80" />
                  <circle cx="12" cy="-17" r="11" fill="#22C55E" />
                  <circle cx="28" cy="-15" r="10" fill="#FB7185" />
                </g>
              ))}

              {/* Timber Pergola Columns Supporting Open-Air Bistro Awning */}
              {[-0.5, -0.17, 0.17, 0.5].map((frac, idx) => {
                const px = frac * (backWallSpan - 12);
                return (
                  <g key={`perg-col-${idx}`} transform={`translate(${px.toFixed(1)}, 0)`}>
                    <rect x="-9" y="-186" width="18" height="190" rx="4" fill="#3A1F1E" />
                    <rect x="-13" y="-14" width="26" height="16" rx="4" fill="#6D4438" />
                  </g>
                );
              })}

              {/* Top Pergola Header Beam + Sloped Striped Bistro Awning Canopy */}
              <rect
                x={g.floorBackLeft.x - 742}
                y="-196"
                width={backWallSpan + 44}
                height="20"
                rx="6"
                fill="#422223"
              />
              {Array.from({ length: 18 }, (_, aIdx) => {
                const spanW = backWallSpan + 26;
                const wSeg = spanW / 18;
                const ax = g.floorBackLeft.x - 733 + aIdx * wSeg;
                const isRed = aIdx % 2 === 0;
                return (
                  <g key={`open-awn-${aIdx}`}>
                    <rect
                      x={ax}
                      y="-178"
                      width={wSeg + 0.6}
                      height="58"
                      fill={isRed ? '#D9485B' : '#FFFDF7'}
                    />
                    <rect
                      x={ax}
                      y="-126"
                      width={wSeg + 0.6}
                      height="10"
                      fill={isRed ? '#B53345' : '#E7DCC6'}
                    />
                    <path
                      d={`M ${ax} -116 A ${wSeg / 2} 12 0 0 0 ${ax + wSeg} -116 Z`}
                      fill={isRed ? '#A82E3F' : '#EAE0CC'}
                    />
                  </g>
                );
              })}

              {/* Warm Hanging String Bulbs Under Pergola Canopy */}
              {[-0.38, -0.24, -0.1, 0.1, 0.24, 0.38].map((frac, bIdx) => {
                const bx = frac * backWallSpan;
                return (
                  <g key={`perg-bulb-${bIdx}`} transform={`translate(${bx.toFixed(1)}, -96)`}>
                    <line x1="0" y1="-22" x2="0" y2="0" stroke="#3A1F1E" strokeWidth="2.5" />
                    <circle cx="0" cy="4" r="18" fill={`url(#dioramaLampGlow-${id})`} />
                    <circle cx="0" cy="4" r="5.5" fill="#FEF08A" />
                  </g>
                );
              })}

              {/* Crisp Café Awning Sign */}
              <rect x="-126" y="-140" width="252" height="44" rx="10" fill="#3A1F1E" />
              <rect x="-120" y="-134" width="240" height="32" rx="7" fill="#1F2937" />
              <text
                x="0"
                y="-112"
                textAnchor="middle"
                fill="#FDE68A"
                fontSize="16"
                fontWeight="900"
                fontFamily="Fredoka, sans-serif"
              >
                LA COMANDA · TERRAZA
              </text>
            </g>
          </g>
        )}

        {id === 'rooftop' && (
          <g>
            {/* Starry Night Sky + Crescent Moon */}
            <g fill="#FFFDF7">
              {[
                [-950, -320, 2.5],
                [-640, -180, 2.2],
                [-320, -290, 2.8],
                [-80, -140, 2.1],
                [210, -260, 2.6],
                [510, -195, 2.2],
                [840, -280, 2.8],
                [1120, -170, 2.0],
                [1460, -250, 2.7],
                [1790, -190, 2.3],
                [2120, -310, 2.6],
              ].map(([sx, sy, sr], idx) => (
                <circle key={`rf-star-${idx}`} cx={sx} cy={sy} r={sr} fillOpacity="0.82">
                  {animateMotion && idx % 2 === 0 && (
                    <animate
                      attributeName="fill-opacity"
                      values="0.85;0.3;0.85"
                      dur={`${2.5 + (idx % 3) * 0.7}s`}
                      repeatCount="indefinite"
                    />
                  )}
                </circle>
              ))}
            </g>
            <g transform="translate(1150, -180)">
              <circle cx="0" cy="0" r="54" fill="#FDE047" fillOpacity="0.16" />
              <path d="M -12 -30 A 32 32 0 1 0 26 20 A 25 25 0 1 1 -12 -30 Z" fill="#FEF08A" />
            </g>

            {/* Full-Bleed Continuous City Skyline Across Entire Width */}
            {Array.from({ length: 24 }, (_, bIdx) => {
              const bx = -980 + bIdx * 144;
              const bh = 180 + ((bIdx * 59) % 210);
              const bw = 128;
              const yBase = horizonY + 12;
              return (
                <g key={`city-twr-${bIdx}`}>
                  <rect
                    x={bx}
                    y={yBase - bh}
                    width={bw}
                    height={bh + 140}
                    rx="6"
                    fill={bIdx % 2 === 0 ? exterior.panoramaBuildingA : exterior.panoramaBuildingB}
                  />
                  {[0, 1, 2, 3, 4].map((row) =>
                    [0, 1, 2].map((col) => {
                      if ((bIdx + row + col) % 3 === 0) return null;
                      return (
                        <rect
                          key={`${row}-${col}`}
                          x={bx + 18 + col * 34}
                          y={yBase - bh + 24 + row * 28}
                          width="16"
                          height="16"
                          rx="2"
                          fill={(bIdx + col) % 2 === 0 ? '#FDE047' : '#60A5FA'}
                          fillOpacity="0.62"
                        />
                      );
                    })
                  )}
                </g>
              );
            })}

            {/* Neighboring Flanking Rooftop Parapets & Lower Terrace Decks (No Empty Margins!) */}
            <rect
              x="-1800"
              y={horizonY + 8}
              width="5040"
              height="1650"
              fill="#121A30"
              fillOpacity="0.88"
            />
            <polygon points="-1800,200 180,200 -40,1200 -1800,1200" fill="#1C2947" />
            <polygon points="1260,200 3240,200 3240,1200 1480,1200" fill="#1C2947" />

            {/* Open-Air Low Glass & Brass Perimeter Balustrade Behind Deck (Zero Wall!) */}
            <g>
              <rect
                x={g.floorBackLeft.x - 16}
                y={g.floorBackLeft.y - 54}
                width={backWallSpan + 32}
                height="56"
                fill="#60A5FA"
                fillOpacity="0.16"
              />
              <rect
                x={g.floorBackLeft.x - 18}
                y={g.floorBackLeft.y - 58}
                width={backWallSpan + 36}
                height="8"
                rx="4"
                fill="#FBBF24"
              />
              {Array.from({ length: 8 }, (_, pIdx) => {
                const px = g.floorBackLeft.x + (backWallSpan * pIdx) / 7;
                return (
                  <rect
                    key={`bal-p-${pIdx}`}
                    x={px - 4}
                    y={g.floorBackLeft.y - 58}
                    width="8"
                    height="60"
                    rx="2"
                    fill="#334155"
                  />
                );
              })}

              {/* Slim Overhead Festoon Light Poles & Warm Draped String Bulbs */}
              {Array.from({ length: 5 }, (_, sIdx) => {
                const px = g.floorBackLeft.x + (backWallSpan * sIdx) / 4;
                return (
                  <rect
                    key={`fest-pole-${sIdx}`}
                    x={px - 5}
                    y={g.floorBackLeft.y - 178}
                    width="10"
                    height="180"
                    rx="3"
                    fill="#334155"
                  />
                );
              })}
              {Array.from({ length: 4 }, (_, seg) => {
                const x1 = g.floorBackLeft.x + (backWallSpan * seg) / 4;
                const x2 = g.floorBackLeft.x + (backWallSpan * (seg + 1)) / 4;
                const yPole = g.floorBackLeft.y - 166;
                const midX = (x1 + x2) / 2;
                return (
                  <g key={`fest-arc-${seg}`}>
                    <path
                      d={`M ${x1} ${yPole} Q ${midX} ${yPole + 46} ${x2} ${yPole}`}
                      fill="none"
                      stroke="#64748B"
                      strokeWidth="3"
                    />
                    {[0.2, 0.4, 0.6, 0.8].map((t, bIdx) => {
                      const bx =
                        (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
                      const by =
                        (1 - t) * (1 - t) * yPole +
                        2 * (1 - t) * t * (yPole + 46) +
                        t * t * yPole;
                      return (
                        <g key={bIdx} transform={`translate(${bx}, ${by + 7})`}>
                          <circle cx="0" cy="0" r="18" fill={`url(#dioramaLampGlow-${id})`} />
                          <circle cx="0" cy="0" r="6" fill="#FEF08A" />
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </g>
          </g>
        )}

        {id === 'underwater' && (
          <g>
            {/* Ocean Reef Ridge & Sunbeam Shafts Behind & Around Aquarium Lounge */}
            <polygon points="-700,-900 -420,-900 -90,900 -480,900" fill="#A5F3FC" fillOpacity="0.09" />
            <polygon points="350,-900 690,-900 980,900 580,900" fill="#A5F3FC" fillOpacity="0.09" />
            <polygon points="1500,-900 1820,-900 2120,900 1760,900" fill="#A5F3FC" fillOpacity="0.08" />
            <path
              d="M -1600 180 Q -800 50 -200 160 Q 450 220 1100 110 Q 1750 40 3000 180 L 3000 1600 L -1600 1600 Z"
              fill="#0A3A54"
              fillOpacity="0.72"
            />
            {[
              [-280, 520, '#FB7185'],
              [-140, 740, '#2DD4BF'],
              [1720, 510, '#F59E0B'],
              [1620, 760, '#EC4899'],
            ].map(([cx, cy, col], i) => (
              <g key={`ext-coral-${i}`} transform={`translate(${cx}, ${cy}) scale(1.6)`}>
                <path d="M -20 30 C -28 0 -18 -36 -4 -26 C 6 -16 4 10 2 30 Z" fill={String(col)} />
                <path d="M 8 30 C 16 4 36 -18 42 -2 C 48 12 26 24 18 30 Z" fill="#14B8A6" />
              </g>
            ))}
          </g>
        )}

        {id === 'neon' && (
          <g>
            {/* Surrounding Rain-Slick Cyber Alleyway Towers & Glow Signs */}
            {[-540, -320, 1620, 1840].map((bx, i) => (
              <g key={`cy-bld-${i}`}>
                <rect x={bx} y="-380" width="190" height="860" rx="10" fill="#140D29" />
                <rect
                  x={bx + 26}
                  y="-60"
                  width="138"
                  height="52"
                  rx="8"
                  fill="none"
                  stroke={i % 2 === 0 ? '#22D3EE' : '#EC4899'}
                  strokeWidth="4"
                />
              </g>
            ))}
            <ellipse cx="-160" cy="600" rx="160" ry="260" fill="#EC4899" fillOpacity="0.16" />
            <ellipse cx="1600" cy="600" rx="160" ry="260" fill="#22D3EE" fillOpacity="0.16" />
          </g>
        )}

        {id === 'futuristic' && (
          <g>
            {/* Full-Bleed Exoplanet Limb & Solar Array Wings */}
            <ellipse cx="720" cy="1280" rx="2100" ry="860" fill="#0B2E6B" fillOpacity="0.55" />
            <ellipse
              cx="720"
              cy="1280"
              rx="2080"
              ry="845"
              fill="none"
              stroke="#38BDF8"
              strokeOpacity="0.45"
              strokeWidth="6"
            />
            <g transform="translate(-260, 280)">
              <rect x="0" y="0" width="180" height="310" rx="14" fill="#1E293B" />
              <rect x="14" y="16" width="152" height="278" rx="8" fill="#0F172A" />
              {[48, 108, 168, 228].map((gy) => (
                <rect key={gy} x="22" y={gy} width="136" height="4" rx="2" fill="#38BDF8" fillOpacity="0.5" />
              ))}
            </g>
            <g transform="translate(1520, 280)">
              <rect x="0" y="0" width="180" height="310" rx="14" fill="#1E293B" />
              <rect x="14" y="16" width="152" height="278" rx="8" fill="#0F172A" />
              {[48, 108, 168, 228].map((gy) => (
                <rect key={gy} x="22" y={gy} width="136" height="4" rx="2" fill="#38BDF8" fillOpacity="0.5" />
              ))}
            </g>
          </g>
        )}

        {kind === 'WORLD' && (
          <g>
            {/* Full-Bleed European Neighborhood Plaza, Cobbles & Flanking Garden Walls for W1-W12 */}
            <g fill={exterior.panoramaBuildingB} fillOpacity="0.32">
              {[-640, -390, -140, 120, 1280, 1520, 1770].map((bx, i) => (
                <rect
                  key={`w-bg-b-${i}`}
                  x={bx}
                  y={horizonY - 210 - ((i * 29) % 85)}
                  width="210"
                  height="230"
                  rx="8"
                />
              ))}
            </g>
            <polygon
              points={`-320,120 1760,120 2120,1180 -680,1180`}
              fill={exterior.outerGroundB}
              fillOpacity="0.45"
            />
            {exteriorBorder && (
              <>
                <g transform="translate(-165, 560)">
                  <rect x="-34" y="0" width="68" height="86" rx="16" fill={worldTheme.potDark} />
                  <circle cx="0" cy="24" r="28" fill={worldTheme.leafDark} />
                  <circle cx="0" cy="14" r="19" fill={worldTheme.leafMid} />
                </g>
                <g transform="translate(1605, 560)">
                  <rect x="-34" y="0" width="68" height="86" rx="16" fill={worldTheme.potDark} />
                  <circle cx="0" cy="24" r="28" fill={worldTheme.leafDark} />
                  <circle cx="0" cy="14" r="19" fill={worldTheme.leafMid} />
                </g>
              </>
            )}
          </g>
        )}
      </g>
    );
  };

  /**
   * Kitchen Backsplash + Range Hood + Copper Cookware on Right Side of Back Wall
   */
  const renderBackKitchenArch = () => (
    <g transform="translate(1278, -56)">
      {/* Kitchen tiled backsplash panel behind range */}
      <rect x="-102" y="-58" width="204" height="92" rx="10" fill={worldTheme.kitchenTileB} fillOpacity="0.42" />
      {[-76, -38, 0, 38, 76].map((tx) => (
        <line
          key={`k-tile-${tx}`}
          x1={tx}
          y1="-56"
          x2={tx}
          y2="32"
          stroke={worldTheme.kitchenBorder}
          strokeOpacity="0.28"
          strokeWidth="2"
        />
      ))}
      <line x1="-100" y1="-14" x2="100" y2="-14" stroke={worldTheme.kitchenBorder} strokeOpacity="0.28" strokeWidth="2" />

      {/* Stainless Range Hood Canopy */}
      <rect x="-26" y="-118" width="52" height="58" rx="4" fill="#64748B" />
      <polygon points="-84,-56 84,-56 54,-82 -54,-82" fill="#94A3B8" />
      <rect x="-86" y="-58" width="172" height="8" rx="3" fill="#CBD5E1" />
      {/* Warm under-hood glow */}
      <rect x="-74" y="-50" width="148" height="10" rx="4" fill="#FEF08A" fillOpacity="0.42" />

      {/* Crisp COCINA Awning Pass Header */}
      <rect x="-92" y="-32" width="184" height="72" rx="12" fill={worldTheme.alcoveOuter} />
      <rect x="-84" y="-24" width="168" height="56" rx="8" fill={worldTheme.alcoveInner} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect
          key={i}
          x={-84 + i * 28}
          y="-24"
          width="28"
          height="14"
          rx="3"
          fill={i % 2 === 0 ? worldTheme.awningA : worldTheme.awningB}
        />
      ))}
      <text
        x="0"
        y="16"
        textAnchor="middle"
        fill="#FDE68A"
        fontSize="16"
        fontWeight="900"
        fontFamily="Fredoka, sans-serif"
      >
        COCINA
      </text>

      {/* Hanging Copper Pan & Skillet Accent */}
      <g transform="translate(114, -46)">
        <rect x="-18" y="-3" width="36" height="6" rx="3" fill="#92400E" />
        <line x1="-9" y1="3" x2="-9" y2="18" stroke="#D97706" strokeWidth="3" />
        <circle cx="-9" cy="24" r="9" fill="#D97706" />
        <circle cx="-9" cy="24" r="5" fill="#FBBF24" />
        <line x1="10" y1="3" x2="10" y2="20" stroke="#B45309" strokeWidth="3" />
        <circle cx="10" cy="27" r="7" fill="#B45309" />
      </g>
    </g>
  );

  const renderBackWallContent = () => {
    if (kind === 'WORLD') {
      return (
        <g clipPath={`url(#dioramaBackWallClip-${id}-${roomSize})`}>
          <polygon points={backWainscotPoints} fill={worldTheme.wainscoting} />
          {/* Dado Rail + Vertical Wainscot Grooves */}
          <line
            x1={g.backWainscotLeft.x}
            y1={g.backWainscotLeft.y}
            x2={g.backWainscotRight.x}
            y2={g.backWainscotRight.y}
            stroke={worldTheme.wallOuterRim}
            strokeWidth="4.5"
            strokeOpacity="0.65"
          />
          <g transform={backWallTransform}>
            {/* Architectural Crown Molding & Wall Pilasters */}
            {tallWall && (
              <g>
                <rect x="20" y="-170" width="1400" height="16" rx="4" fill={worldTheme.wallOuterRim} />
                <rect x="20" y="-154" width="1400" height="6" rx="2" fill="#FFFDF7" fillOpacity="0.22" />
                {[145, 438, 728, 1020, 1142].map((px) => (
                  <rect
                    key={`pilaster-${px}`}
                    x={px - 9}
                    y="-152"
                    width="18"
                    height="160"
                    rx="3"
                    fill={worldTheme.wallOuterRim}
                    fillOpacity="0.2"
                  />
                ))}
              </g>
            )}

            {/* Natural-Proportion Windows (Never Stretched!) */}
            {[285, 580, 875].map((wx, idx) => (
              <g
                key={`bw-win-${idx}`}
                transform={tallWall ? 'translate(0, -68) scale(1, 1.08)' : undefined}
              >
                <WorldWindowArtSVG
                  wx={wx}
                  worldTheme={worldTheme}
                  isDecorUpgraded={isDecorUpgraded}
                />
              </g>
            ))}

            {/* Decorative Porcelain Wall Plates */}
            {isDecorUpgraded &&
              [172, 1076].map((px, idx) => (
                <g
                  key={`plate-${idx}`}
                  transform={`translate(${px}, ${tallWall ? -42 : 16})`}
                >
                  <circle cx="0" cy="0" r="22" fill="#FFFDF7" />
                  <circle
                    cx="0"
                    cy="0"
                    r="16"
                    fill="none"
                    stroke={worldTheme.awningA}
                    strokeWidth="3.2"
                  />
                  <circle cx="0" cy="0" r="6" fill={worldTheme.awningB} />
                </g>
              ))}

            {/* Warm Brass Wall Sconces */}
            {[222, 512, 807, 1098].map((sx, idx) => (
              <g
                key={`bw-sc-${idx}`}
                transform={`translate(${sx}, ${tallWall ? -34 : 28}) scale(1.14)`}
              >
                <ellipse cx="0" cy="24" rx="48" ry="36" fill="url(#sconceWarmHalo)" pointerEvents="none" />
                <rect x="-4" y="-8" width="8" height="10" rx="2.5" fill="#B45309" />
                <path d="M -12 4 L 12 4 L 8 -5 L -8 -5 Z" fill="#F7BA55" />
                <circle cx="0" cy="5" r="3.6" fill="#FEF9C3" />
              </g>
            ))}

            {tallWall && renderBackKitchenArch()}
          </g>
        </g>
      );
    }

    // Experimental Indoor themes (underwater, neon, futuristic)
    return (
      <g clipPath={`url(#dioramaBackWallClip-${id}-${roomSize})`}>
        <polygon points={backWainscotPoints} fill={worldTheme.wainscoting} />
        <line
          x1={g.backWainscotLeft.x}
          y1={g.backWainscotLeft.y}
          x2={g.backWainscotRight.x}
          y2={g.backWainscotRight.y}
          stroke={exterior.wallCornice}
          strokeWidth="4"
          strokeOpacity="0.65"
        />
        <g transform={backWallTransform}>
          <rect x="20" y="34" width="1400" height="8" rx="3" fill={exterior.wallCornice} fillOpacity="0.65" />

          {id === 'underwater' && (
            <g>
              <rect
                x="44"
                y={tallWall ? -148 : -84}
                width="1090"
                height={tallWall ? 178 : 114}
                rx="22"
                fill="#0B354D"
              />
              <clipPath id="dioramaReefGlassClip">
                <rect
                  x="54"
                  y={tallWall ? -138 : -74}
                  width="1070"
                  height={tallWall ? 158 : 94}
                  rx="16"
                />
              </clipPath>
              <g clipPath="url(#dioramaReefGlassClip)">
                <rect
                  x="54"
                  y="-140"
                  width="1070"
                  height="170"
                  fill={`url(#dioramaAquariumWater-${id})`}
                />
                <polygon points="150,-140 270,-140 380,24 230,24" fill="#A5F3FC" fillOpacity="0.16" />
                <polygon points="520,-140 680,-140 810,24 620,24" fill="#A5F3FC" fillOpacity="0.18" />
                <polygon points="890,-140 1010,-140 1110,24 960,24" fill="#A5F3FC" fillOpacity="0.14" />
                <path
                  d="M 54 24 L 54 -14 Q 160 -52 270 -18 Q 390 10 490 -36 Q 610 -66 730 -24 Q 860 6 975 -42 Q 1060 -62 1124 -22 L 1124 24 Z"
                  fill="#0E4F6B"
                  fillOpacity="0.65"
                />
                {[130, 390, 690, 995].map((cx, idx) => (
                  <g key={`tank-coral-${idx}`} transform={`translate(${cx}, 14)`}>
                    <path
                      d="M -24 14 C -30 -18 -18 -48 -4 -36 C 6 -28 2 -2 0 14 Z"
                      fill={idx % 2 === 0 ? '#FB7185' : '#F59E0B'}
                    />
                    <path
                      d="M 8 14 C 14 -14 34 -34 40 -18 C 44 -4 24 8 18 14 Z"
                      fill={idx % 2 === 0 ? '#2DD4BF' : '#EC4899'}
                    />
                  </g>
                ))}
                {[
                  { x: 240, y: -52, dir: 1, body: '#FB7185', fin: '#FDE047', dur: 11 },
                  { x: 590, y: -32, dir: -1, body: '#FDE047', fin: '#FB923C', dur: 14 },
                  { x: 870, y: -58, dir: 1, body: '#5EEAD4', fin: '#F472B6', dur: 9.5 },
                ].map((fish, fIdx) => (
                  <g key={`fish-${fIdx}`} transform={`translate(${fish.x}, ${fish.y}) scale(${fish.dir}, 1)`}>
                    <g>
                      {animateMotion && (
                        <animateTransform
                          attributeName="transform"
                          type="translate"
                          values="-35 0; 35 -6; -35 0"
                          dur={`${fish.dur}s`}
                          repeatCount="indefinite"
                        />
                      )}
                      <polygon points="-18,0 -30,-9 -30,9" fill={fish.fin} />
                      <ellipse cx="0" cy="0" rx="18" ry="10" fill={fish.body} />
                      <circle cx="10" cy="-2" r="2.2" fill="#0F172A" />
                    </g>
                  </g>
                ))}
              </g>
              <g transform={`translate(1275, ${tallWall ? -56 : -28})`}>
                <rect x="-105" y="-58" width="210" height="114" rx="18" fill="#0A2E42" />
                <circle cx="0" cy="0" r="42" fill="#0E556B" />
                <circle cx="0" cy="0" r="32" fill="#22D3EE" fillOpacity="0.82" />
              </g>
            </g>
          )}

          {id === 'neon' && (
            <g>
              {/* Cyberpunk Acoustic Wall Panels & Neon Signage (NEVER sunlit windows!) */}
              {[80, 380, 680, 980].map((px, idx) => (
                <g key={`neon-panel-${idx}`}>
                  <rect
                    x={px}
                    y={tallWall ? -132 : -76}
                    width="240"
                    height={tallWall ? 160 : 104}
                    rx="10"
                    fill="#140D29"
                  />
                  <rect
                    x={px + 10}
                    y={tallWall ? -122 : -66}
                    width="220"
                    height={tallWall ? 140 : 84}
                    rx="6"
                    fill="#211642"
                  />
                </g>
              ))}
              <rect x="34" y={tallWall ? -144 : -84} width="1372" height="5" rx="2.5" fill="#22D3EE" />
              <rect x="34" y="34" width="1372" height="4" rx="2" fill="#EC4899" />
              <g transform={`translate(360, ${tallWall ? -52 : -24})`}>
                <rect x="-150" y="-44" width="300" height="88" rx="14" fill="#0B061A" />
                <rect x="-144" y="-38" width="288" height="76" rx="10" fill="none" stroke="#22D3EE" strokeWidth="4" />
                <text x="0" y="9" textAnchor="middle" fill="#FFFDF7" fontSize="28" fontWeight="900" fontFamily="JetBrains Mono, monospace">
                  LA COMANDA
                </text>
              </g>
              <g transform={`translate(830, ${tallWall ? -52 : -24})`}>
                <rect x="-132" y="-44" width="264" height="88" rx="14" fill="#0B061A" />
                <rect x="-126" y="-38" width="252" height="76" rx="10" fill="none" stroke="#EC4899" strokeWidth="4" />
                <text x="0" y="8" textAnchor="middle" fill="#67E8F9" fontSize="25" fontWeight="900" fontFamily="JetBrains Mono, monospace">
                  TAPAS · 24H
                </text>
              </g>
              {/* Cyber Kitchen Neon Alcove */}
              <g transform={`translate(1278, ${tallWall ? -52 : -24})`}>
                <rect x="-92" y="-44" width="184" height="84" rx="12" fill="#090418" />
                <rect x="-86" y="-38" width="172" height="72" rx="9" fill="none" stroke="#38BDF8" strokeWidth="3.5" />
                <text x="0" y="8" textAnchor="middle" fill="#F472B6" fontSize="18" fontWeight="900" fontFamily="JetBrains Mono, monospace">
                  COCINA // 01
                </text>
              </g>
            </g>
          )}

          {id === 'futuristic' && (
            <g>
              {[180, 530, 880].map((vx, idx) => (
                <g key={`orb-win-${idx}`}>
                  <polygon
                    points={`${vx},${tallWall ? -132 : -76} ${vx + 280},${tallWall ? -132 : -76} ${vx + 296},28 ${vx - 16},28`}
                    fill="#334155"
                  />
                  <polygon
                    points={`${vx + 10},${tallWall ? -122 : -66} ${vx + 270},${tallWall ? -122 : -66} ${vx + 284},20 ${vx - 4},20`}
                    fill="#020617"
                  />
                  <ellipse cx={vx + 140} cy="25" rx="135" ry="26" fill="#0369A1" fillOpacity="0.65" />
                </g>
              ))}
              <rect x="40" y={tallWall ? -142 : -84} width="1360" height="4" rx="2" fill="#38BDF8" />
              <g transform={`translate(1280, ${tallWall ? -52 : -24})`}>
                <rect x="-84" y="-42" width="168" height="80" rx="12" fill="#0F172A" />
                <rect x="-78" y="-36" width="156" height="68" rx="8" fill="#1E293B" />
                <rect x="-56" y="-8" width="112" height="10" rx="4" fill="#38BDF8" fillOpacity="0.7" />
              </g>
            </g>
          )}
        </g>
      </g>
    );
  };

  /**
   * Perspective-Flush Side Wall Architectural Decor (Framed Menu Art, Sconces, Dado Rails & Wainscot Grooves)
   */
  const renderSideWallDetails = (side: 'left' | 'right') => {
    const dadoA = side === 'left' ? g.frontWainscotLeft : sideStartWainscotRight;
    const dadoB = side === 'left' ? sideStartWainscotLeft : g.frontWainscotRight;
    const isNeon = id === 'neon';

    return (
      <g pointerEvents="none">
        {/* Dado Rail Molding Line */}
        <line
          x1={dadoA.x}
          y1={dadoA.y}
          x2={dadoB.x}
          y2={dadoB.y}
          stroke={isNeon ? '#EC4899' : worldTheme.wallOuterRim}
          strokeWidth="3.5"
          strokeOpacity="0.75"
        />

        {/* Subtle Vertical Wainscot Panel Grooves */}
        {[0.25, 0.5, 0.75].map((u) => {
          const topP = sideWallPt(side, u, 0.85);
          const botP = sideWallPt(side, u, 0.99);
          return (
            <line
              key={`sw-grv-${side}-${u}`}
              x1={topP.x}
              y1={topP.y}
              x2={botP.x}
              y2={botP.y}
              stroke="#0F0812"
              strokeOpacity="0.16"
              strokeWidth="2.2"
            />
          );
        })}

        {/* Two Perspective-Matched Framed Art Plaques / Neon Strips + Sconce */}
        {[0.3, 0.7].map((uMid, idx) => {
          const u0 = uMid - 0.11;
          const u1 = uMid + 0.11;
          const v0 = tallWall ? 0.28 : 0.24;
          const v1 = tallWall ? 0.62 : 0.58;
          const tl = sideWallPt(side, u0, v0);
          const tr = sideWallPt(side, u1, v0);
          const br = sideWallPt(side, u1, v1);
          const bl = sideWallPt(side, u0, v1);

          const inTl = sideWallPt(side, u0 + 0.025, v0 + 0.05);
          const inTr = sideWallPt(side, u1 - 0.025, v0 + 0.05);
          const inBr = sideWallPt(side, u1 - 0.025, v1 - 0.05);
          const inBl = sideWallPt(side, u0 + 0.025, v1 - 0.05);

          const sconcePt = sideWallPt(side, idx === 0 ? 0.5 : 0.12, 0.42);
          return (
            <g key={`sw-art-${side}-${idx}`}>
              <polygon
                points={quadPts(tl, tr, br, bl)}
                fill={isNeon ? '#0B061A' : worldTheme.windowFrame}
                stroke={isNeon ? (idx === 0 ? '#22D3EE' : '#EC4899') : undefined}
                strokeWidth={isNeon ? 2.5 : undefined}
              />
              <polygon
                points={quadPts(inTl, inTr, inBr, inBl)}
                fill={
                  isNeon
                    ? '#1A1038'
                    : idx === 0
                    ? worldTheme.awningB
                    : worldTheme.awningA
                }
                fillOpacity={isNeon ? 0.95 : 0.85}
              />
              {!isNeon && (
                <g transform={`translate(${sconcePt.x.toFixed(1)}, ${sconcePt.y.toFixed(1)})`}>
                  <ellipse cx="0" cy="14" rx="28" ry="20" fill="url(#sconceWarmHalo)" />
                  <path d="M -8 2 L 8 2 L 5 -6 L -5 -6 Z" fill="#F7BA55" />
                  <circle cx="0" cy="3" r="3" fill="#FEF9C3" />
                </g>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <g>
      {renderFullBleedPanorama()}

      {/* Unified Room Floor Plinth Drop Shadow + Extruded Front Plinth Fascia */}
      <g pointerEvents="none">
        <g transform="translate(0, 26)">
          <path d={floorPaths.fullClipD} fill="#070409" fillOpacity="0.34" />
        </g>
        {floorPaths.plinthBodyD && (
          <path d={floorPaths.plinthBodyD} fill={`url(#dioramaPlinthFront-${id})`} />
        )}
        {floorPaths.plinthRimD && (
          <path
            d={floorPaths.plinthRimD}
            fill="none"
            stroke={exterior.plinthTrim}
            strokeOpacity="0.82"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </g>

      {/* Enclosed 3-Walled Room-Box Shell (ONLY on INDOOR themes; Open-Air drops enclosing walls!) */}
      {layoutMode === 'INDOOR' && (
        <g>
          <polygon points={backWallPoints} fill={worldTheme.wallBg} />
          {renderBackWallContent()}

          {/* Chamfered Back Corner Facets (Hug OCTAGON & TERRACE Floors Flush!) */}
          {g.hasChamferCorners && (
            <g>
              <polygon points={backLeftChamferPoints} fill={worldTheme.wallBg} />
              <polygon points={backLeftChamferPoints} fill="#000000" fillOpacity="0.035" />
              <polygon points={backLeftChamferWainscot} fill={worldTheme.wainscoting} />
              <line
                x1={g.sideBackWainscotLeft.x}
                y1={g.sideBackWainscotLeft.y}
                x2={g.backWainscotLeft.x}
                y2={g.backWainscotLeft.y}
                stroke={worldTheme.wallOuterRim}
                strokeWidth="4"
                strokeOpacity="0.65"
              />

              <polygon points={backRightChamferPoints} fill={worldTheme.wallBg} />
              <polygon points={backRightChamferPoints} fill="#000000" fillOpacity="0.065" />
              <polygon points={backRightChamferWainscot} fill={worldTheme.wainscoting} />
              <line
                x1={g.backWainscotRight.x}
                y1={g.backWainscotRight.y}
                x2={g.sideBackWainscotRight.x}
                y2={g.sideBackWainscotRight.y}
                stroke={worldTheme.wallOuterRim}
                strokeWidth="4"
                strokeOpacity="0.65"
              />
            </g>
          )}

          {/* Left & Right Angled Side Walls */}
          <polygon points={leftWallPoints} fill={worldTheme.wallBg} />
          <polygon points={leftWallPoints} fill="#000000" fillOpacity="0.06" />
          <polygon points={leftWainscotPoints} fill={worldTheme.wainscoting} />
          {renderSideWallDetails('left')}

          <polygon points={rightWallPoints} fill={worldTheme.wallBg} />
          <polygon points={rightWallPoints} fill="#000000" fillOpacity="0.11" />
          <polygon points={rightWainscotPoints} fill={worldTheme.wainscoting} />
          {renderSideWallDetails('right')}

          {/* Interior Vertical Corner Creases */}
          <line
            x1={g.backTopLeft.x}
            y1={g.backTopLeft.y}
            x2={g.floorBackLeft.x}
            y2={g.floorBackLeft.y}
            stroke="#0F0812"
            strokeOpacity="0.18"
            strokeWidth="3"
          />
          <line
            x1={g.backTopRight.x}
            y1={g.backTopRight.y}
            x2={g.floorBackRight.x}
            y2={g.floorBackRight.y}
            stroke="#0F0812"
            strokeOpacity="0.22"
            strokeWidth="3"
          />
          {g.hasChamferCorners && (
            <>
              <line
                x1={g.sideBackTopLeft.x}
                y1={g.sideBackTopLeft.y}
                x2={g.floorSideBackLeft.x}
                y2={g.floorSideBackLeft.y}
                stroke="#0F0812"
                strokeOpacity="0.16"
                strokeWidth="2.5"
              />
              <line
                x1={g.sideBackTopRight.x}
                y1={g.sideBackTopRight.y}
                x2={g.floorSideBackRight.x}
                y2={g.floorSideBackRight.y}
                stroke="#0F0812"
                strokeOpacity="0.18"
                strokeWidth="2.5"
              />
            </>
          )}

          {/* Wall Cutaway Rims */}
          <polygon points={leftRimPoints} fill={worldTheme.wallOuterRim} />
          {g.hasChamferCorners && (
            <>
              <polygon points={backLeftChamferRimPoints} fill={worldTheme.wallOuterRim} />
              <polygon points={backRightChamferRimPoints} fill={worldTheme.wallOuterRim} />
            </>
          )}
          <polygon points={backRimPoints} fill={worldTheme.wallOuterRim} />
          <polygon points={rightRimPoints} fill={worldTheme.wallOuterRim} />
        </g>
      )}
    </g>
  );
};

/**
 * Foreground exterior details rendered AFTER the diorama floor & characters
 */
export const DioramaForegroundBorderSVG: React.FC<DioramaLayerProps> = ({
  theme,
  roomSize,
  exteriorBorder,
  animateMotion,
  blackoutBg = false,
}) => {
  if (!exteriorBorder || blackoutBg) return null;
  const { id, exterior } = theme;
  const bounds = getRoomBounds(roomSize);
  const doorFrontPt = projectFloor(roomSize === 'EXPANDED' ? -24 : 106, bounds.canonBotY, roomSize);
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
          {/* Front Open-Air Glass & Brass Balustrade Posts */}
          <rect
            x={doorFrontPt.x + 95}
            y={doorFrontPt.y - 8}
            width={Math.max(200, frontRightPt.x - doorFrontPt.x - 110)}
            height="4"
            rx="2"
            fill="#FBBF24"
            fillOpacity="0.85"
          />
          {[0.2, 0.45, 0.7, 0.94].map((t, i) => {
            const px = doorFrontPt.x + 110 + (frontRightPt.x - doorFrontPt.x - 130) * t;
            return (
              <g key={`r-post-${i}`} transform={`translate(${px}, ${doorFrontPt.y - 18})`}>
                <rect x="-5" y="0" width="10" height="24" rx="2" fill="#334155" />
                <circle cx="0" cy="-2" r="4.5" fill="#FEF08A" />
              </g>
            );
          })}
        </g>
      )}

      {id === 'neon' && animateMotion && (
        <g stroke="#67E8F9" strokeWidth="1.6" strokeOpacity="0.32" strokeLinecap="round">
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

      {id === 'underwater' && animateMotion && (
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
  );
};
