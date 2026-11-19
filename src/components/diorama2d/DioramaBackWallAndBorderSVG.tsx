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
  tallWall?: boolean;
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
  tallWall = true,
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
            {/* Sunlit Distant European Townhouse Row & Café Storefronts Across the Street */}
            <g>
              <circle cx="720" cy={horizonY - 260} r="320" fill="#FEF08A" fillOpacity="0.18" />
              {/* Distant Street Storefronts with Striped Awnings & Outdoor Café Tables */}
              {[
                { bx: -540, w: 205, col: '#D6A488', awnA: '#D9485B', awnB: '#FFFDF7' },
                { bx: -325, w: 195, col: '#E5BE9E', awnA: '#EA7B34', awnB: '#FFFDF7' },
                { bx: -120, w: 210, col: '#CC8B74', awnA: '#D9485B', awnB: '#FFFDF7' },
                { bx: 100, w: 215, col: '#E0B594', awnA: '#2E856E', awnB: '#FFFDF7' },
                { bx: 325, w: 210, col: '#D49A7C', awnA: '#D9485B', awnB: '#FFFDF7' },
                { bx: 545, w: 225, col: '#E8C5A0', awnA: '#EA7B34', awnB: '#FFFDF7' },
                { bx: 780, w: 210, col: '#C98972', awnA: '#D9485B', awnB: '#FFFDF7' },
                { bx: 1000, w: 215, col: '#E2BA97', awnA: '#2E856E', awnB: '#FFFDF7' },
                { bx: 1225, w: 210, col: '#D4987A', awnA: '#EA7B34', awnB: '#FFFDF7' },
                { bx: 1445, w: 215, col: '#C8856F', awnA: '#D9485B', awnB: '#FFFDF7' },
                { bx: 1670, w: 210, col: '#DFB290', awnA: '#2E856E', awnB: '#FFFDF7' },
              ].map((b, i) => {
                const bh = 165 + ((i * 29) % 55);
                const topY = horizonY - bh - 34;
                return (
                  <g key={`sky-st-${i}`}>
                    <rect x={b.bx} y={topY} width={b.w} height={bh + 30} rx="5" fill={b.col} />
                    <rect x={b.bx - 3} y={topY} width={b.w + 6} height="10" rx="3" fill="#B5755C" />
                    {/* Upper arched shuttered windows */}
                    {[0, 1, 2].map((col) => (
                      <g key={col} transform={`translate(${b.bx + 32 + col * 62}, ${topY + 34})`}>
                        <rect x="-15" y="-12" width="30" height="42" rx="12" fill="#8DB8D6" stroke="#FFFDF7" strokeWidth="2.5" />
                        <rect x="-17" y="26" width="34" height="8" rx="3" fill="#7D4532" />
                        <circle cx="-8" cy="24" r="5" fill="#4A8E4D" />
                        <circle cx="2" cy="23" r="5" fill="#FB7185" />
                        <circle cx="10" cy="24" r="4.5" fill="#70B56E" />
                      </g>
                    ))}
                    {/* Ground-floor striped café awning */}
                    {[0, 1, 2, 3, 4, 5].map((sIdx) => {
                      const sw = (b.w - 28) / 6;
                      return (
                        <rect
                          key={sIdx}
                          x={b.bx + 14 + sIdx * sw}
                          y={horizonY - 92}
                          width={sw + 0.5}
                          height="24"
                          rx="2"
                          fill={sIdx % 2 === 0 ? b.awnA : b.awnB}
                        />
                      );
                    })}
                    {/* Storefront window + warm café interior */}
                    <rect x={b.bx + 22} y={horizonY - 68} width={b.w - 44} height="34" rx="4" fill="#6E4A3A" />
                    <rect x={b.bx + 28} y={horizonY - 62} width={b.w - 56} height="24" rx="3" fill="#FDE68A" fillOpacity="0.62" />
                  </g>
                );
              })}
            </g>

            {/* Distant Sidewalk & European Cobble/Asphalt Street with Zebra Crosswalks */}
            <rect x="-1800" y={horizonY - 40} width="5040" height="44" fill="#DFC9AE" />
            <rect x="-1800" y={horizonY - 40} width="5040" height="6" fill="#C4AB8D" />
            <rect x="-1800" y={horizonY + 4} width="5040" height="78" fill="#7A818E" />
            {/* Left & Right Corner Zebra Crosswalks (matching reference street feel) */}
            <g fill="#F5F0E4" fillOpacity="0.88">
              {[86, 134, 182, 230].map((cx, i) => (
                <polygon key={`cw-tl-${i}`} points={`${cx},${horizonY + 12} ${cx + 28},${horizonY + 12} ${cx + 16},${horizonY + 62} ${cx - 12},${horizonY + 62}`} />
              ))}
              {[1045, 1093, 1141, 1189].map((cx, i) => (
                <polygon key={`cw-tr-${i}`} points={`${cx},${horizonY + 12} ${cx + 28},${horizonY + 12} ${cx + 40},${horizonY + 62} ${cx + 12},${horizonY + 62}`} />
              ))}
            </g>

            {/* Lush Street Chestnut Trees & Parked Mint Scooter along Back Sidewalk */}
            {[-420, -140, 145, 725, 1010, 1340, 1650].map((tx, i) => (
              <g key={`st-tree-${i}`} transform={`translate(${tx}, ${horizonY - 36})`}>
                <ellipse cx="0" cy="6" rx="22" ry="6" fill="#8C745D" fillOpacity="0.55" />
                <rect x="-7" y="-32" width="14" height="38" rx="4" fill="#6E4735" />
                <circle cx="-22" cy="-54" r="28" fill="#3E7C41" />
                <circle cx="22" cy="-52" r="26" fill="#468C48" />
                <circle cx="0" cy="-72" r="36" fill="#5CA359" />
                <circle cx="-10" cy="-80" r="20" fill="#7FC476" />
              </g>
            ))}

            {/* Cute Vintage Mint Scooter parked across the street */}
            <g transform={`translate(930, ${horizonY - 14})`}>
              <circle cx="-14" cy="10" r="7" fill="#334155" />
              <circle cx="14" cy="10" r="7" fill="#334155" />
              <path d="M -18 6 Q -10 -12 8 -6 L 16 6 Z" fill="#5EEAD4" />
              <rect x="6" y="-20" width="4" height="16" rx="2" fill="#2DD4BF" />
              <circle cx="12" cy="-16" r="4" fill="#FEF08A" />
            </g>

            {/* Flanking Left European Townhouse Facade (Terracotta + Red/White Striped Awning + Balcony) */}
            <g>
              <polygon points="-1800,66 125,66 12,1240 -1800,1240" fill="#DFC9AE" />
              <polygon points="104,66 128,66 16,1240 -12,1240" fill="#BEA488" />
              <polygon points="-1800,-620 44,-620 44,320 -132,980 -1800,980" fill="#C4856A" />
              <polygon points="-580,-460 12,-460 12,295 -146,880 -580,880" fill="#D99C7E" />
              {/* Arched Shuttered Windows & Flower Boxes */}
              {[
                { x: -102, y: 110 },
                { x: -152, y: 345 },
                { x: -202, y: 585 },
              ].map((win, idx) => (
                <g key={`l-shop-${idx}`} transform={`translate(${win.x}, ${win.y}) skewY(-16)`}>
                  <rect x="-72" y="-56" width="132" height="104" rx="18" fill="#5C3428" />
                  <rect x="-64" y="-48" width="116" height="88" rx="12" fill="#BAE6FD" fillOpacity="0.88" />
                  <rect x="-10" y="-48" width="7" height="88" fill="#FFFDF7" />
                  <rect x="-64" y="-6" width="116" height="6" fill="#FFFDF7" />
                  <rect x="-72" y="34" width="132" height="18" rx="5" fill="#7D432B" />
                  <circle cx="-42" cy="30" r="8" fill="#4A8E4D" />
                  <circle cx="-18" cy="27" r="9" fill="#FB7185" />
                  <circle cx="8" cy="29" r="8" fill="#70B56E" />
                  <circle cx="32" cy="27" r="9" fill="#FBBF24" />
                </g>
              ))}
              {/* Red & White Striped Café Storefront Awning */}
              <g transform="translate(-32, 232) skewY(-16)">
                {[0, 1, 2, 3, 4, 5].map((sIdx) => (
                  <rect
                    key={`l-awn-${sIdx}`}
                    x={-84 + sIdx * 28}
                    y="-22"
                    width="28"
                    height="38"
                    rx="3"
                    fill={sIdx % 2 === 0 ? '#D9485B' : '#FFFDF7'}
                  />
                ))}
              </g>
              {/* Lush Foreground Boulevard Tree & European Street Sign on Left Sidewalk */}
              <g transform="translate(-52, 540)">
                <ellipse cx="0" cy="68" rx="34" ry="11" fill="#7A6558" fillOpacity="0.45" />
                <rect x="-10" y="0" width="20" height="72" rx="6" fill="#6D4432" />
                <circle cx="-32" cy="-24" r="38" fill="#3A7A3D" />
                <circle cx="30" cy="-20" r="34" fill="#468C48" />
                <circle cx="0" cy="-54" r="46" fill="#5CA359" />
                <circle cx="-14" cy="-64" r="24" fill="#7FC476" />
              </g>
              <g transform="translate(-14, 675)">
                <rect x="-2.5" y="0" width="5" height="54" rx="2" fill="#475569" />
                <circle cx="0" cy="-6" r="15" fill="#DC2626" stroke="#FFFDF7" strokeWidth="2.5" />
                <rect x="-9" y="-9" width="18" height="6" rx="2" fill="#FFFDF7" />
              </g>
            </g>

            {/* Flanking Right European Townhouse Facade with Wrought-Iron Balconies */}
            <g>
              <polygon points="1315,66 3240,66 3240,1240 1435,1240" fill="#DFC9AE" />
              <polygon points="1312,66 1336,66 1460,1240 1432,1240" fill="#BEA488" />
              <polygon points="1396,-620 3240,-620 3240,980 1568,980 1396,320" fill="#B5745C" />
              <polygon points="1428,-460 2020,-460 2020,880 1582,880 1428,295" fill="#CE8E74" />
              {[
                { x: 1545, y: 120 },
                { x: 1592, y: 355 },
                { x: 1640, y: 590 },
              ].map((win, idx) => (
                <g key={`r-shop-${idx}`} transform={`translate(${win.x}, ${win.y}) skewY(16)`}>
                  <rect x="-64" y="-56" width="132" height="104" rx="16" fill="#4A2A22" />
                  <rect x="-56" y="-48" width="116" height="88" rx="10" fill="#BAE6FD" fillOpacity="0.86" />
                  <rect x="0" y="-48" width="7" height="88" fill="#FFFDF7" />
                  <rect x="-56" y="-6" width="116" height="6" fill="#FFFDF7" />
                  {/* Wrought-iron balcony railing */}
                  <rect x="-66" y="24" width="136" height="24" rx="3" fill="none" stroke="#1F2937" strokeWidth="3.5" />
                  {[-48, -28, -8, 12, 32, 52].map((bx) => (
                    <line key={bx} x1={bx} y1="24" x2={bx} y2="48" stroke="#1F2937" strokeWidth="2.5" />
                  ))}
                </g>
              ))}
            </g>

            {/* Open-Air Piazza Back Edge: Ornate Low Wrought-Iron Fence, Parked Bicycles, Cast-Iron Streetlamps & Overhead String Lights */}
            <g transform={`translate(720, ${g.floorBackLeft.y - 2})`}>
              {/* Low ornate wrought-iron fence segments & brick planters */}
              {[-380, -45, 210].map((fx, idx) => (
                <g key={`st-fen-${idx}`} transform={`translate(${fx}, -32)`}>
                  <rect x="-86" y="0" width="172" height="6" rx="2" fill="#27272A" />
                  <rect x="-86" y="22" width="172" height="6" rx="2" fill="#27272A" />
                  {[-78, -56, -34, -12, 10, 32, 54, 76].map((bx) => (
                    <rect key={bx} x={bx} y="-4" width="4" height="34" rx="1.5" fill="#27272A" />
                  ))}
                </g>
              ))}
              {/* Leafy terracotta planter boxes separating fence sections */}
              {[-215, 118].map((px, idx) => (
                <g key={`st-plt-${idx}`} transform={`translate(${px}, -26)`}>
                  <rect x="-46" y="0" width="92" height="26" rx="5" fill="#B5684C" />
                  <rect x="-50" y="-4" width="100" height="7" rx="3" fill="#D48C6C" />
                  <circle cx="-26" cy="-10" r="12" fill="#3E7C41" />
                  <circle cx="-6" cy="-14" r="13" fill="#5CA359" />
                  <circle cx="14" cy="-11" r="12" fill="#468C48" />
                  <circle cx="30" cy="-9" r="10" fill="#FB7185" />
                </g>
              ))}

              {/* Cute Parked Coral & Teal Bicycles leaning against the back fence */}
              {[
                { x: -340, col: '#E11D48' },
                { x: 255, col: '#0D9488' },
              ].map((bike, bIdx) => (
                <g key={`bike-${bIdx}`} transform={`translate(${bike.x}, -16)`}>
                  <circle cx="-18" cy="6" r="12" fill="none" stroke="#27272A" strokeWidth="3" />
                  <circle cx="18" cy="6" r="12" fill="none" stroke="#27272A" strokeWidth="3" />
                  <path d="M -18 6 L -2 -12 L 18 6 M -2 -12 L -14 -12 M 12 -16 L 18 6" fill="none" stroke={bike.col} strokeWidth="3.2" strokeLinecap="round" />
                </g>
              ))}

              {/* Right-Side Open-Air Timber Kitchen Kiosk with Orange & White Striped Awning */}
              <g transform={`translate(${(backWallSpan * 0.36).toFixed(1)}, -6)`}>
                <rect x="-125" y="-116" width="270" height="16" rx="4" fill="#6D4432" />
                <rect x="-120" y="-102" width="12" height="106" rx="3" fill="#5A3628" />
                <rect x="130" y="-102" width="12" height="106" rx="3" fill="#5A3628" />
                {Array.from({ length: 10 }, (_, sIdx) => (
                  <rect
                    key={`k-awn-${sIdx}`}
                    x={-112 + sIdx * 24.4}
                    y="-102"
                    width="24.6"
                    height="34"
                    rx="2"
                    fill={sIdx % 2 === 0 ? '#EA7B34' : '#FFFDF7'}
                  />
                ))}
              </g>

              {/* Cast-Iron Boulevard Streetlamps with Warm Draped Bistro Fairy Lights */}
              {[-0.48, 0.08, 0.48].map((frac, sIdx) => {
                const lx = frac * (backWallSpan + 40);
                return (
                  <g key={`st-lamp-${sIdx}`} transform={`translate(${lx.toFixed(1)}, 0)`}>
                    <rect x="-5" y="-142" width="10" height="146" rx="3" fill="#27272A" />
                    <rect x="-10" y="-16" width="20" height="18" rx="4" fill="#3F3F46" />
                    <polygon points="-12,-142 12,-142 8,-168 -8,-168" fill="#FEF08A" stroke="#27272A" strokeWidth="3" />
                    <polygon points="-16,-168 16,-168 0,-182" fill="#27272A" />
                    <circle cx="0" cy="-154" r="32" fill={`url(#dioramaLampGlow-${id})`} />
                  </g>
                );
              })}
              {/* Draped string lights between streetlamps */}
              {[
                [-0.48, 0.08],
                [0.08, 0.48],
              ].map(([fA, fB], segIdx) => {
                const x1 = fA * (backWallSpan + 40);
                const x2 = fB * (backWallSpan + 40);
                const midX = (x1 + x2) / 2;
                const yTop = -146;
                return (
                  <g key={`st-str-${segIdx}`}>
                    <path d={`M ${x1} ${yTop} Q ${midX} ${yTop + 42} ${x2} ${yTop}`} fill="none" stroke="#3F3F46" strokeWidth="2.4" />
                    {[0.16, 0.33, 0.5, 0.67, 0.84].map((t, bi) => {
                      const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
                      const by = (1 - t) * (1 - t) * yTop + 2 * (1 - t) * t * (yTop + 42) + t * t * yTop;
                      return (
                        <g key={bi} transform={`translate(${bx.toFixed(1)}, ${(by + 5).toFixed(1)})`}>
                          <circle cx="0" cy="0" r="14" fill={`url(#dioramaLampGlow-${id})`} />
                          <circle cx="0" cy="0" r="4.5" fill="#FEF08A" />
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </g>
          </g>
        )}

        {id === 'rooftop' && (
          <g>
            {/* Golden-Hour Sunset Sky Clouds & Warm Sun Glow (matches reference sunset mood!) */}
            <g>
              <circle cx="720" cy={horizonY - 120} r="440" fill="#FDE68A" fillOpacity="0.22" />
              {[
                { cx: -320, cy: -165, rx: 190, ry: 42 },
                { cx: 180, cy: -210, rx: 220, ry: 46 },
                { cx: 740, cy: -185, rx: 240, ry: 48 },
                { cx: 1320, cy: -200, rx: 210, ry: 44 },
                { cx: 1780, cy: -160, rx: 180, ry: 40 },
              ].map((cl, idx) => (
                <ellipse
                  key={`rt-cld-${idx}`}
                  cx={cl.cx}
                  cy={cl.cy}
                  rx={cl.rx}
                  ry={cl.ry}
                  fill="#FFF7ED"
                  fillOpacity="0.45"
                />
              ))}
            </g>

            {/* Warm Pastel Sunset City Skyline Across Horizon */}
            {Array.from({ length: 22 }, (_, bIdx) => {
              const bx = -920 + bIdx * 150;
              const bh = 135 + ((bIdx * 53) % 145);
              const bw = 132;
              const yBase = horizonY + 14;
              return (
                <g key={`city-twr-${bIdx}`}>
                  <rect
                    x={bx}
                    y={yBase - bh}
                    width={bw}
                    height={bh + 120}
                    rx="5"
                    fill={bIdx % 2 === 0 ? exterior.panoramaBuildingA : exterior.panoramaBuildingB}
                  />
                  {[0, 1, 2, 3].map((row) =>
                    [0, 1, 2].map((col) => {
                      if ((bIdx + row + col) % 4 === 0) return null;
                      return (
                        <rect
                          key={`${row}-${col}`}
                          x={bx + 18 + col * 34}
                          y={yBase - bh + 22 + row * 28}
                          width="16"
                          height="16"
                          rx="2"
                          fill="#FEF3C7"
                          fillOpacity="0.52"
                        />
                      );
                    })
                  )}
                </g>
              );
            })}

            {/* Neighboring Warm Brick Rooftop Apartment Buildings + Iconic Left Wooden Water Tower */}
            <g>
              {/* Left Brick Apartment Rooftop + Classic Wooden Water Tower */}
              <polygon points="-1800,80 120,80 -60,1240 -1800,1240" fill="#9E6250" />
              <polygon points="-320,65 110,65 -65,920 -320,920" fill="#B57560" />
              <polygon points="-320,65 118,65 108,82 -320,82" fill="#E6D2B8" />
              {/* Wooden Water Tower on Left Rooftop */}
              <g transform="translate(-85, -10)">
                <line x1="-26" y1="68" x2="-16" y2="10" stroke="#4D3127" strokeWidth="6" />
                <line x1="26" y1="68" x2="16" y2="10" stroke="#4D3127" strokeWidth="6" />
                <line x1="-22" y1="42" x2="22" y2="42" stroke="#4D3127" strokeWidth="4" />
                <rect x="-32" y="-44" width="64" height="58" rx="6" fill="#8C5B42" stroke="#4D3127" strokeWidth="2.5" />
                <line x1="-32" y1="-22" x2="32" y2="-22" stroke="#3F2720" strokeWidth="3" />
                <line x1="-32" y1="-4" x2="32" y2="-4" stroke="#3F2720" strokeWidth="3" />
                <polygon points="-38,-44 0,-74 38,-44" fill="#6D4432" stroke="#4D3127" strokeWidth="2.5" />
              </g>

              {/* Two Cream Café Patio Umbrellas along Outer Left Deck Edge */}
              {[
                { x: -12, y: 405 },
                { x: -32, y: 555 },
              ].map((umb, uIdx) => (
                <g key={`rt-umb-${uIdx}`} transform={`translate(${umb.x}, ${umb.y})`}>
                  <ellipse cx="0" cy="48" rx="44" ry="18" fill="#54332A" fillOpacity="0.28" />
                  <rect x="-3.5" y="0" width="7" height="48" rx="2" fill="#64748B" />
                  <ellipse cx="0" cy="-4" rx="56" ry="30" fill="#E8DCC4" stroke="#B8A382" strokeWidth="2.5" />
                  <ellipse cx="0" cy="-9" rx="52" ry="26" fill="#FFFDF5" />
                  <line x1="-48" y1="-8" x2="48" y2="-8" stroke="#E2D2B5" strokeWidth="1.8" />
                  <line x1="0" y1="-34" x2="0" y2="16" stroke="#E2D2B5" strokeWidth="1.8" />
                  <circle cx="0" cy="-9" r="5" fill="#B89B72" />
                </g>
              ))}

              {/* Right Neighboring Brick Apartment Building with Chimneys */}
              <polygon points="1320,80 3240,80 3240,1240 1500,1240" fill="#8E5444" />
              <polygon points="1330,65 1760,65 1760,920 1505,920" fill="#A66654" />
              <polygon points="1322,65 1760,65 1760,82 1332,82" fill="#E6D2B8" />
              <rect x="1480" y="18" width="24" height="48" rx="3" fill="#7D4334" />
              <rect x="1520" y="26" width="20" height="40" rx="3" fill="#6D382B" />

              {/* Slatted Wooden Pergola Canopy Over Right-Side Outdoor Kitchen */}
              <g transform={`translate(${(g.floorBackRight.x - 70).toFixed(1)}, ${(g.floorBackRight.y + 85).toFixed(1)})`}>
                <rect x="-44" y="0" width="12" height="190" rx="3" fill="#6D4432" />
                <rect x="96" y="0" width="12" height="190" rx="3" fill="#6D4432" />
                {Array.from({ length: 8 }, (_, sIdx) => (
                  <polygon
                    key={`rt-perg-${sIdx}`}
                    points={`${-56 + sIdx * 6},${-28 + sIdx * 24} ${118 + sIdx * 6},${-28 + sIdx * 24} ${124 + sIdx * 6},${-15 + sIdx * 24} ${-50 + sIdx * 6},${-15 + sIdx * 24}`}
                    fill={sIdx % 2 === 0 ? '#9E6240' : '#854D32'}
                    stroke="#5A3320"
                    strokeWidth="1.5"
                  />
                ))}
              </g>
            </g>

            {/* Open-Air Dark Wrought-Iron Back Railing, Potted Olive/Cypress Trees & Tall Timber Festoon Light Posts */}
            <g>
              <rect
                x={g.floorBackLeft.x - 16}
                y={g.floorBackLeft.y - 48}
                width={backWallSpan + 32}
                height="48"
                fill="#1F2937"
                fillOpacity="0.14"
              />
              <rect
                x={g.floorBackLeft.x - 18}
                y={g.floorBackLeft.y - 52}
                width={backWallSpan + 36}
                height="7"
                rx="3.5"
                fill="#334155"
              />
              {Array.from({ length: 16 }, (_, pIdx) => {
                const px = g.floorBackLeft.x + (backWallSpan * pIdx) / 15;
                return (
                  <rect
                    key={`rt-bal-${pIdx}`}
                    x={px - 2.5}
                    y={g.floorBackLeft.y - 50}
                    width="5"
                    height="50"
                    rx="1.5"
                    fill="#334155"
                  />
                );
              })}

              {/* Potted Olive & Cypress Trees Lining the Rooftop Railing */}
              {[0.06, 0.24, 0.32, 0.66, 0.75, 0.94].map((frac, tIdx) => {
                const tx = g.floorBackLeft.x + backWallSpan * frac;
                const ty = g.floorBackLeft.y - 6;
                return (
                  <g key={`rt-tree-${tIdx}`} transform={`translate(${tx.toFixed(1)}, ${ty.toFixed(1)})`}>
                    <polygon points="-14,0 14,0 11,-24 -11,-24" fill="#9A4E38" />
                    <rect x="-16" y="-28" width="32" height="6" rx="2" fill="#B8684C" />
                    <circle cx="-12" cy="-42" r="16" fill="#3A7A3D" />
                    <circle cx="12" cy="-40" r="15" fill="#468C48" />
                    <circle cx="0" cy="-54" r="19" fill="#5CA359" />
                  </g>
                );
              })}

              {/* Tall Timber String-Light Posts & Warm Draped Festoon Bulbs + Lanterns */}
              {[0, 0.28, 0.72, 1].map((frac, sIdx) => {
                const px = g.floorBackLeft.x + backWallSpan * frac;
                return (
                  <g key={`fest-pole-${sIdx}`}>
                    <rect
                      x={px - 7}
                      y={g.floorBackLeft.y - 196}
                      width="14"
                      height="198"
                      rx="4"
                      fill="#7D4B34"
                    />
                    {(sIdx === 1 || sIdx === 2) && (
                      <g transform={`translate(${px}, ${g.floorBackLeft.y - 166})`}>
                        <circle cx="0" cy="0" r="26" fill={`url(#dioramaLampGlow-${id})`} />
                        <rect x="-8" y="-12" width="16" height="22" rx="4" fill="#FEF08A" stroke="#4D3127" strokeWidth="2.5" />
                      </g>
                    )}
                  </g>
                );
              })}
              {[
                [0, 0.28],
                [0.28, 0.72],
                [0.72, 1],
              ].map(([fA, fB], seg) => {
                const x1 = g.floorBackLeft.x + backWallSpan * fA;
                const x2 = g.floorBackLeft.x + backWallSpan * fB;
                const yPole = g.floorBackLeft.y - 188;
                const midX = (x1 + x2) / 2;
                return (
                  <g key={`fest-arc-${seg}`}>
                    <path
                      d={`M ${x1} ${yPole} Q ${midX} ${yPole + 54} ${x2} ${yPole}`}
                      fill="none"
                      stroke="#4D3127"
                      strokeWidth="3"
                    />
                    {[0.15, 0.32, 0.5, 0.68, 0.85].map((t, bIdx) => {
                      const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
                      const by = (1 - t) * (1 - t) * yPole + 2 * (1 - t) * t * (yPole + 54) + t * t * yPole;
                      return (
                        <g key={bIdx} transform={`translate(${bx.toFixed(1)}, ${(by + 7).toFixed(1)})`}>
                          <circle cx="0" cy="0" r="18" fill={`url(#dioramaLampGlow-${id})`} />
                          <circle cx="0" cy="0" r="5.5" fill="#FEF08A" />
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
            {/* Bright Sunlit Turquoise Ocean + Volumetric Sunbeams + Reef Silhouette + Manta Ray & Sea Turtle */}
            <polygon points="-580,-900 -240,-900 120,920 -360,920" fill="#CCFBF1" fillOpacity="0.14" />
            <polygon points="240,-900 680,-900 940,920 460,920" fill="#CCFBF1" fillOpacity="0.18" />
            <polygon points="1020,-900 1380,-900 1720,920 1300,920" fill="#CCFBF1" fillOpacity="0.13" />
            <path
              d="M -1600 180 Q -800 50 -200 160 Q 450 220 1100 110 Q 1750 40 3000 180 L 3000 1600 L -1600 1600 Z"
              fill="#0B4F6C"
              fillOpacity="0.65"
            />
            {/* Gliding Manta Ray in Upper Right Ocean */}
            <g transform="translate(1285, -80) scale(1.25)" opacity="0.68">
              <path d="M -38 6 Q -6 -22 36 -8 Q 6 6 -8 18 Q -24 10 -38 6 Z" fill="#0F4C69" />
              <line x1="-10" y1="14" x2="-34" y2="34" stroke="#0F4C69" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            {/* Graceful Sea Turtle Swimming Past Right Glass Dome */}
            <g transform="translate(1520, 220) scale(1.15)" opacity="0.86">
              <ellipse cx="0" cy="0" rx="28" ry="18" fill="#15803D" stroke="#064E3B" strokeWidth="2.5" />
              <ellipse cx="-26" cy="-4" rx="11" ry="8" fill="#4ADE80" />
              <path d="M -8 -16 Q -18 -34 6 -24 Z" fill="#22C55E" />
              <path d="M -8 16 Q -18 34 6 24 Z" fill="#22C55E" />
              <path d="M 18 -10 Q 32 -16 28 -4 Z" fill="#22C55E" />
            </g>
            {[
              [-230, 520, '#FB7185'],
              [-135, 735, '#2DD4BF'],
              [1665, 505, '#F59E0B'],
              [1585, 745, '#EC4899'],
            ].map(([cx, cy, col], i) => (
              <g key={`ext-coral-${i}`} transform={`translate(${cx}, ${cy}) scale(1.55)`}>
                <path d="M -20 30 C -28 0 -18 -36 -4 -26 C 6 -16 4 10 2 30 Z" fill={String(col)} />
                <path d="M 8 30 C 16 4 36 -18 42 -2 C 48 12 26 24 18 30 Z" fill="#14B8A6" />
              </g>
            ))}
          </g>
        )}

        {id === 'neon' && (
          <g>
            {/* Deep Midnight Obsidian Surround + Neon Edge Glow */}
            <rect x="-1800" y="-1300" width="5040" height="3400" fill="#090714" />
            <ellipse cx="-140" cy="560" rx="190" ry="300" fill="#EC4899" fillOpacity="0.16" />
            <ellipse cx="1580" cy="560" rx="190" ry="300" fill="#22D3EE" fillOpacity="0.16" />
            <ellipse cx="720" cy="-90" rx="580" ry="180" fill="#A855F7" fillOpacity="0.14" />
          </g>
        )}

        {id === 'futuristic' && (
          <g>
            {/* Deep Cosmic Starfield & Nebula Surrounding Orbital Dining Bay */}
            <rect x="-1800" y="-1300" width="5040" height="3400" fill="#080C1F" />
            <ellipse cx="320" cy="-120" rx="520" ry="260" fill="#6D28D9" fillOpacity="0.22" />
            <ellipse cx="1120" cy="-80" rx="480" ry="240" fill="#0284C7" fillOpacity="0.2" />
            <ellipse cx="720" cy="1280" rx="2100" ry="860" fill="#1E293B" fillOpacity="0.48" />
          </g>
        )}

        {kind === 'WORLD' && (
          <g>
            {/* Open-Air Outdoor World Scenery for W2 Courtyard, W5 Coastal, W8 Gala Rooftop, W9 Night-Market, W11 Harbor */}
            {layoutMode === 'OPEN_AIR' ? (
              <g>
                {/* Sky & Horizon Ocean/City/Courtyard Panorama */}
                {(theme.worldNumber === 5 || theme.worldNumber === 11) && (
                  <g>
                    {/* Sunlit Coastal / Harbor Ocean Horizon */}
                    <rect x="-1800" y={horizonY - 120} width="5040" height="220" fill={theme.worldNumber === 11 ? '#0369A1' : '#0EA5E9'} fillOpacity="0.72" />
                    {[-400, -80, 260, 620, 980, 1340, 1680].map((wx, idx) => (
                      <line key={`sea-w-${idx}`} x1={wx} y1={horizonY - 62 + (idx % 3) * 24} x2={wx + 120} y2={horizonY - 62 + (idx % 3) * 24} stroke="#E0F2FE" strokeOpacity="0.45" strokeWidth="3.5" strokeLinecap="round" />
                    ))}
                    {/* Distant Sailboats */}
                    {[260, 960].map((sx, idx) => (
                      <g key={`boat-${idx}`} transform={`translate(${sx}, ${horizonY - 76})`}>
                        <polygon points="0,-42 0,0 24,0" fill="#FFFDF7" />
                        <polygon points="-3,-32 -3,0 -18,0" fill="#E0F2FE" />
                        <polygon points="-24,0 28,0 20,10 -16,10" fill={theme.worldNumber === 11 ? '#1E3A8A' : '#EA580C'} />
                      </g>
                    ))}
                  </g>
                )}
                {(theme.worldNumber === 8 || theme.worldNumber === 9) && (
                  <g>
                    {/* Starry Evening / Night-Market Skyline Silhouettes */}
                    {Array.from({ length: 18 }, (_, bIdx) => {
                      const bx = -760 + bIdx * 168;
                      const bh = 120 + ((bIdx * 47) % 130);
                      return (
                        <rect
                          key={`w-night-b-${bIdx}`}
                          x={bx}
                          y={horizonY - bh}
                          width="148"
                          height={bh + 120}
                          rx="6"
                          fill={worldTheme.wallBg}
                          fillOpacity="0.72"
                        />
                      );
                    })}
                  </g>
                )}
                {theme.worldNumber === 2 && (
                  <g>
                    {/* Andalusian Courtyard Sunlit Arched Stucco Cloister Backdrop */}
                    {[-440, -180, 80, 340, 600, 860, 1120, 1380, 1640].map((ax, idx) => (
                      <g key={`w2-arch-${idx}`} transform={`translate(${ax}, ${horizonY - 115})`} opacity="0.65">
                        <path d="M -95 130 L -95 10 Q 0 -75 95 10 L 95 130 Z" fill="#F6E6D0" stroke="#D9A782" strokeWidth="4" />
                        <path d="M -62 130 L -62 28 Q 0 -30 62 28 L 62 130 Z" fill="#7DD3FC" fillOpacity="0.45" />
                      </g>
                    ))}
                  </g>
                )}

                {/* Open-Air Low Perimeter Balustrade & Festoon Lanterns (NO Enclosed Walls!) */}
                <g>
                  <rect
                    x={g.floorBackLeft.x - 16}
                    y={g.floorBackLeft.y - 44}
                    width={backWallSpan + 32}
                    height="44"
                    rx="5"
                    fill={worldTheme.wallBg}
                    fillOpacity="0.88"
                  />
                  <rect
                    x={g.floorBackLeft.x - 20}
                    y={g.floorBackLeft.y - 50}
                    width={backWallSpan + 40}
                    height="10"
                    rx="4"
                    fill={worldTheme.wallOuterRim}
                  />
                  {Array.from({ length: 12 }, (_, pIdx) => {
                    const px = g.floorBackLeft.x + (backWallSpan * pIdx) / 11;
                    return (
                      <rect
                        key={`w-bal-${pIdx}`}
                        x={px - 4}
                        y={g.floorBackLeft.y - 46}
                        width="8"
                        height="46"
                        rx="2"
                        fill={worldTheme.wainscoting}
                      />
                    );
                  })}
                  {/* Warm Draped Lanterns / String Bulbs Across Open-Air World */}
                  {[0, 0.5, 1].map((frac, pIdx) => {
                    const px = g.floorBackLeft.x + backWallSpan * frac;
                    return (
                      <rect
                        key={`w-pole-${pIdx}`}
                        x={px - 5}
                        y={g.floorBackLeft.y - 168}
                        width="10"
                        height="170"
                        rx="3"
                        fill={worldTheme.doorWood}
                      />
                    );
                  })}
                  {[
                    [0, 0.5],
                    [0.5, 1],
                  ].map(([fA, fB], sIdx) => {
                    const x1 = g.floorBackLeft.x + backWallSpan * fA;
                    const x2 = g.floorBackLeft.x + backWallSpan * fB;
                    const midX = (x1 + x2) / 2;
                    const yTop = g.floorBackLeft.y - 160;
                    return (
                      <g key={`w-str-${sIdx}`}>
                        <path d={`M ${x1} ${yTop} Q ${midX} ${yTop + 44} ${x2} ${yTop}`} fill="none" stroke={worldTheme.doorWood} strokeWidth="2.8" />
                        {[0.2, 0.4, 0.6, 0.8].map((t, bi) => {
                          const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
                          const by = (1 - t) * (1 - t) * yTop + 2 * (1 - t) * t * (yTop + 44) + t * t * yTop;
                          return (
                            <g key={bi} transform={`translate(${bx.toFixed(1)}, ${(by + 7).toFixed(1)})`}>
                              <circle cx="0" cy="0" r="16" fill={`url(#dioramaLampGlow-${id})`} />
                              <circle cx="0" cy="0" r={theme.worldNumber === 9 ? 8 : 5.5} fill={theme.worldNumber === 9 ? '#F59E0B' : '#FEF08A'} />
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}
                </g>
              </g>
            ) : (
              <g>
                {/* Full-Bleed European Neighborhood Plaza, Cobbles & Flanking Garden Walls for Indoor W1-W12 */}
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
              </g>
            )}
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
              {/* Curved Bronze-Ribbed Panoramic Ocean Observation Dome */}
              <rect x="44" y="-154" width="1352" height="186" rx="28" fill="#5D5140" />
              <clipPath id="dioramaReefGlassClip">
                <rect x="56" y="-142" width="1328" height="162" rx="22" />
              </clipPath>
              <g clipPath="url(#dioramaReefGlassClip)">
                <rect x="56" y="-144" width="1328" height="172" fill={`url(#dioramaAquariumWater-${id})`} />
                {/* Volumetric Ocean Sunbeams */}
                <polygon points="150,-144 310,-144 430,24 230,24" fill="#CCFBF1" fillOpacity="0.2" />
                <polygon points="560,-144 760,-144 900,24 660,24" fill="#CCFBF1" fillOpacity="0.24" />
                <polygon points="1010,-144 1160,-144 1280,24 1090,24" fill="#CCFBF1" fillOpacity="0.18" />
                {/* Layered Coral Reefs */}
                <path
                  d="M 56 26 L 56 -16 Q 170 -56 290 -18 Q 410 12 520 -38 Q 660 -68 790 -24 Q 930 6 1055 -44 Q 1190 -64 1384 -18 L 1384 26 Z"
                  fill="#0E5A78"
                  fillOpacity="0.72"
                />
                {[120, 315, 535, 765, 985, 1185, 1315].map((cx, idx) => (
                  <g key={`tank-coral-${idx}`} transform={`translate(${cx}, 16)`}>
                    <path
                      d="M -24 14 C -30 -18 -18 -48 -4 -36 C 6 -28 2 -2 0 14 Z"
                      fill={idx % 3 === 0 ? '#FB7185' : idx % 3 === 1 ? '#F59E0B' : '#A78BFA'}
                    />
                    <path
                      d="M 8 14 C 14 -14 34 -34 40 -18 C 44 -4 24 8 18 14 Z"
                      fill={idx % 2 === 0 ? '#2DD4BF' : '#EC4899'}
                    />
                  </g>
                ))}
                {/* Tropical Reef Fish */}
                {[
                  { x: 245, y: -56, dir: 1, body: '#FB7185', fin: '#FDE047', dur: 11 },
                  { x: 640, y: -38, dir: -1, body: '#FDE047', fin: '#FB923C', dur: 14 },
                  { x: 960, y: -62, dir: 1, body: '#5EEAD4', fin: '#F472B6', dur: 9.5 },
                  { x: 1210, y: -44, dir: -1, body: '#F97316', fin: '#FFFDF7', dur: 12 },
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
              {/* Bronze Dome Structural Arch Ribs + Circular Brass Portholes + Hanging Glass Orb Lamps */}
              {[420, 995].map((rx, rIdx) => (
                <g key={`dome-rib-${rIdx}`} transform={`translate(${rx}, 0)`}>
                  <rect x="-12" y="-156" width="24" height="190" rx="6" fill="#6E5D46" stroke="#3F3426" strokeWidth="2.5" />
                  <circle cx="0" cy="-90" r="28" fill={`url(#dioramaLampGlow-${id})`} />
                  <circle cx="0" cy="-90" r="14" fill="#E0F2FE" stroke="#6E5D46" strokeWidth="3" />
                  <circle cx="-3" cy="-94" r="5" fill="#FFFFFF" fillOpacity="0.85" />
                </g>
              ))}
              {[245, 1170].map((px, pIdx) => (
                <g key={`dome-ph-${pIdx}`} transform={`translate(${px}, -74)`}>
                  <circle cx="0" cy="0" r="34" fill="#6E5D46" stroke="#3F3426" strokeWidth="3" />
                  <circle cx="0" cy="0" r="24" fill="#22D3EE" fillOpacity="0.82" />
                  <circle cx="-6" cy="-6" r="8" fill="#ECFEFF" fillOpacity="0.45" />
                </g>
              ))}
            </g>
          )}

          {id === 'neon' && (
            <g>
              {/* Dark Obsidian Bistro Wall with Architectural Pilasters & Glowing Cyan/Pink Neon Strip Beams */}
              <rect x="34" y="-154" width="1372" height="186" rx="10" fill="#151029" />
              {[335, 710, 1085].map((px) => (
                <rect key={`npil-${px}`} x={px - 16} y="-154" width="32" height="186" fill="#241B42" />
              ))}
              {/* Top Cyan & Bottom Magenta Neon Trim Tubes */}
              <rect x="34" y="-146" width="1372" height="5" rx="2.5" fill="#22D3EE" />
              <rect x="34" y="28" width="1372" height="4" rx="2" fill="#EC4899" />

              {/* Left Bay: Glowing Neon Burger + Ramen Bowl */}
              <g transform="translate(178, -62)">
                {/* Neon Burger */}
                <g transform="translate(-52, 0)">
                  <path d="M -26 -8 A 26 20 0 0 1 26 -8 Z" fill="none" stroke="#FDE047" strokeWidth="3.2" />
                  <line x1="-28" y1="2" x2="28" y2="2" stroke="#4ADE80" strokeWidth="3.5" strokeLinecap="round" />
                  <rect x="-26" y="8" width="52" height="8" rx="4" fill="none" stroke="#FB7185" strokeWidth="3" />
                  <rect x="-24" y="18" width="48" height="7" rx="3.5" fill="none" stroke="#FDE047" strokeWidth="2.8" />
                </g>
                {/* Neon Ramen Bowl */}
                <g transform="translate(48, 2)">
                  <path d="M -24 0 Q -22 24 0 24 Q 22 24 24 0 Z" fill="none" stroke="#F472B6" strokeWidth="3.2" />
                  <line x1="-10" y1="-22" x2="22" y2="-8" stroke="#67E8F9" strokeWidth="2.8" strokeLinecap="round" />
                  <line x1="-4" y1="-28" x2="26" y2="-14" stroke="#67E8F9" strokeWidth="2.8" strokeLinecap="round" />
                  <path d="M -12 -6 Q -16 -14 -10 -20 M 0 -6 Q -4 -14 2 -20" fill="none" stroke="#FDE047" strokeWidth="2.2" />
                </g>
              </g>

              {/* Second Bay: Glowing Cyan Diamond + Cocktail Glass */}
              <g transform="translate(520, -64)">
                <g transform="translate(-48, -2)">
                  <polygon points="0,24 -32,-6 -18,-22 18,-22 32,-6" fill="none" stroke="#22D3EE" strokeWidth="3.2" strokeLinejoin="round" />
                  <line x1="-32" y1="-6" x2="32" y2="-6" stroke="#22D3EE" strokeWidth="2.2" />
                  <polyline points="-18,-22 0,24 18,-22" fill="none" stroke="#67E8F9" strokeWidth="2" />
                </g>
                <g transform="translate(52, 2)">
                  <polygon points="-16,-22 16,-22 12,18 -12,18" fill="none" stroke="#67E8F9" strokeWidth="3" />
                  <line x1="2" y1="-22" x2="18" y2="-36" stroke="#EC4899" strokeWidth="3" strokeLinecap="round" />
                  <line x1="-13" y1="-4" x2="13" y2="-4" stroke="#FDE047" strokeWidth="2.4" />
                </g>
              </g>

              {/* Center Bay: EAT + Framed NEON BISTRO + Curved Cyan Arrow */}
              <g transform="translate(895, -62)">
                <text x="-132" y="10" textAnchor="middle" fill="#FDE047" fontSize="28" fontWeight="900" fontFamily="Fredoka, sans-serif">
                  EAT
                </text>
                <rect x="-78" y="-38" width="156" height="76" rx="12" fill="#0D0820" stroke="#22D3EE" strokeWidth="3.8" />
                <text x="0" y="-4" textAnchor="middle" fill="#EC4899" fontSize="22" fontWeight="900" fontFamily="Fredoka, sans-serif">
                  NEON
                </text>
                <text x="0" y="24" textAnchor="middle" fill="#67E8F9" fontSize="22" fontWeight="900" fontFamily="Fredoka, sans-serif">
                  BISTRO
                </text>
                {/* Curved neon arrow */}
                <path d="M 102 -12 Q 134 -12 134 14 M 120 4 L 134 16 L 146 2" fill="none" stroke="#22D3EE" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              </g>

              {/* Right Kitchen Bay: Glowing Vertical Tube Lights + Neon Menu Boards */}
              <g transform="translate(1256, -62)">
                <rect x="-120" y="-46" width="240" height="86" rx="12" fill="#0B061C" stroke="#EC4899" strokeWidth="3.2" />
                {[-76, 0, 76].map((mx, mIdx) => (
                  <g key={`nmenu-${mIdx}`} transform={`translate(${mx}, -4)`}>
                    <rect x="-32" y="-28" width="64" height="56" rx="6" fill="#171133" stroke={mIdx === 1 ? '#FDE047' : '#22D3EE'} strokeWidth="2.2" />
                    <line x1="-20" y1="-12" x2="20" y2="-12" stroke="#FFFDF7" strokeWidth="2.4" strokeLinecap="round" />
                    <line x1="-20" y1="0" x2="14" y2="0" stroke="#67E8F9" strokeWidth="2" strokeLinecap="round" />
                    <line x1="-20" y1="12" x2="18" y2="12" stroke="#F472B6" strokeWidth="2" strokeLinecap="round" />
                  </g>
                ))}
              </g>
            </g>
          )}

          {id === 'futuristic' && (
            <g>
              {/* Brushed Titanium Spaceship Bulkheads + 3 Giant Rounded Space Viewports */}
              <rect x="34" y="-154" width="1372" height="186" rx="12" fill="#5A6B82" />
              {/* Bulkhead seam ribs */}
              {[430, 880, 1185].map((rx) => (
                <rect key={`sf-rib-${rx}`} x={rx - 14} y="-154" width="28" height="186" rx="6" fill="#7D8FA6" stroke="#334155" strokeWidth="2.5" />
              ))}
              {/* Three Panoramic Rounded Space Viewports */}
              {[
                { x: 64, w: 344, kind: 'nebula-ship' },
                { x: 454, w: 404, kind: 'ringed-station' },
                { x: 904, w: 262, kind: 'mars-ship' },
              ].map((vp, idx) => (
                <g key={`orb-vp-${idx}`}>
                  <rect x={vp.x - 6} y="-142" width={vp.w + 12} height="154" rx="28" fill="#334155" />
                  <clipPath id={`sfVpClip-${idx}-${roomSize}`}>
                    <rect x={vp.x} y="-136" width={vp.w} height="142" rx="22" />
                  </clipPath>
                  <g clipPath={`url(#sfVpClip-${idx}-${roomSize})`}>
                    <rect x={vp.x} y="-136" width={vp.w} height="142" fill="#0B102E" />
                    {/* Nebula Glow */}
                    <ellipse cx={vp.x + vp.w * 0.45} cy="-65" rx={vp.w * 0.42} ry="52" fill={idx === 1 ? '#0E7490' : '#7C3AED'} fillOpacity="0.34" />
                    {/* Crisp Stars */}
                    {[0.14, 0.28, 0.44, 0.62, 0.78, 0.89].map((fx, si) => (
                      <circle key={si} cx={vp.x + vp.w * fx} cy={-118 + ((si * 37) % 92)} r={si % 2 === 0 ? 2.4 : 1.6} fill="#FFFFFF" fillOpacity="0.9" />
                    ))}
                    {vp.kind === 'nebula-ship' && (
                      <g>
                        <circle cx={vp.x + 80} cy="12" r="78" fill="#1D4ED8" fillOpacity="0.65" />
                        <g transform={`translate(${vp.x + 210}, -68) rotate(-18)`}>
                          <polygon points="-24,6 26,0 -18,-10" fill="#94A3B8" />
                          <polygon points="-14,0 14,0 -6,-6" fill="#38BDF8" />
                        </g>
                      </g>
                    )}
                    {vp.kind === 'ringed-station' && (
                      <g>
                        {/* Ringed Gas Giant */}
                        <circle cx={vp.x + 76} cy="-94" r="46" fill="#64748B" />
                        <ellipse cx={vp.x + 76} cy="-94" rx="82" ry="16" fill="none" stroke="#BAE6FD" strokeOpacity="0.6" strokeWidth="6" transform={`rotate(-14, ${vp.x + 76}, -94)`} />
                        {/* Orbital Ring Space Station */}
                        <g transform={`translate(${vp.x + 278}, -64)`}>
                          <ellipse cx="0" cy="0" rx="44" ry="18" fill="none" stroke="#94A3B8" strokeWidth="7" />
                          <rect x="-8" y="-32" width="16" height="64" rx="4" fill="#CBD5E1" />
                          <circle cx="0" cy="0" r="10" fill="#38BDF8" />
                        </g>
                      </g>
                    )}
                    {vp.kind === 'mars-ship' && (
                      <g>
                        <circle cx={vp.x + 210} cy="-84" r="44" fill="#B45309" />
                        <circle cx={vp.x + 196} cy="-94" r="14" fill="#D97706" fillOpacity="0.6" />
                        <g transform={`translate(${vp.x + 86}, -62) rotate(-12)`}>
                          <polygon points="-22,6 24,0 -16,-10" fill="#CBD5E1" />
                          <circle cx="-20" cy="2" r="4" fill="#38BDF8" />
                        </g>
                      </g>
                    )}
                  </g>
                  <rect x={vp.x} y="-136" width={vp.w} height="142" rx="22" fill="none" stroke="#7DD3FC" strokeOpacity="0.42" strokeWidth="2.5" />
                </g>
              ))}

              {/* Warm Dual Orb Pendant Lamps in Upper Left & Right Corners */}
              {[92, 1295].map((lx, idx) => (
                <g key={`sf-orb-${idx}`} transform={`translate(${lx}, -112)`}>
                  <line x1="-14" y1="-44" x2="-14" y2="0" stroke="#94A3B8" strokeWidth="2.5" />
                  <line x1="16" y1="-44" x2="16" y2="-14" stroke="#94A3B8" strokeWidth="2.5" />
                  <circle cx="-14" cy="4" r="24" fill="#FEF08A" fillOpacity="0.28" />
                  <circle cx="-14" cy="4" r="14" fill="#FEF3C7" />
                  <circle cx="16" cy="-10" r="11" fill="#FDE68A" />
                </g>
              ))}

              {/* Right Kitchen Bulkhead: Glowing Neon Saturn & Rocket Wall Signs */}
              <g transform="translate(1292, -48)">
                <rect x="-74" y="-36" width="148" height="68" rx="12" fill="#1E293B" stroke="#38BDF8" strokeWidth="2.8" />
                {/* Neon Saturn */}
                <g transform="translate(-32, -2)">
                  <circle cx="0" cy="0" r="13" fill="none" stroke="#FDE047" strokeWidth="2.6" />
                  <ellipse cx="0" cy="0" rx="24" ry="7" fill="none" stroke="#38BDF8" strokeWidth="2.4" transform="rotate(-22)" />
                </g>
                {/* Neon Rocket */}
                <g transform="translate(34, -2) rotate(22)">
                  <path d="M 0 -18 C 8 -8 8 8 4 14 L -4 14 C -8 8 -8 -8 0 -18 Z" fill="none" stroke="#F472B6" strokeWidth="2.6" />
                  <circle cx="0" cy="-2" r="3" fill="#67E8F9" />
                </g>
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
};
