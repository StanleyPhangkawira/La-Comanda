import React, { useMemo } from 'react';
import {
  buildDioramaWallGeometry,
  buildUnifiedFloorPaths,
  getDioramaRoomOuterBounds,
  lerp,
} from './dioramaPerspective';
import { DioramaOpenAirPanoramaSVG } from './walls/dioramaPanoramasOpenAir';
import { DioramaWorldAndIndoorPanoramaSVG } from './walls/dioramaPanoramasWorldAndIndoor';
import { DioramaBackWallContentSVG } from './walls/DioramaBackWallContentSVG';
import {
  DioramaForegroundBorderSVG,
  DioramaWallLayerProps,
} from './walls/DioramaForegroundBorderSVG';

export { DioramaForegroundBorderSVG };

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
export const DioramaExteriorAndBackWallSVG: React.FC<DioramaWallLayerProps> = React.memo(({
  theme,
  roomSize,
  roomLayoutRev = 0,
  tallWall = true,
  exteriorBorder,
  animateMotion,
  isDecorUpgraded = true,
  blackoutBg = false,
  customBgUrl = null,
}) => {
  const { id, layoutMode, roomShape, worldTheme, exterior } = theme;
  const g = useMemo(
    () => buildDioramaWallGeometry(tallWall, roomSize, roomShape),
    [tallWall, roomSize, roomShape, roomLayoutRev]
  );
  const floorPaths = useMemo(
    () => buildUnifiedFloorPaths(roomShape, roomSize),
    [roomShape, roomSize, roomLayoutRev]
  );
  const outerBounds = useMemo(
    () => getDioramaRoomOuterBounds(roomSize, tallWall),
    [roomSize, tallWall, roomLayoutRev]
  );

  if (customBgUrl) {
    return (
      <g pointerEvents="none">
        <rect x="-1800" y="-1300" width="5040" height="3400" fill="#000000" />
        <image
          href={customBgUrl}
          x={outerBounds.minX}
          y={outerBounds.minY}
          width={outerBounds.width}
          height={outerBounds.height}
          preserveAspectRatio="xMidYMid slice"
        />
      </g>
    );
  }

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
          const topP = sideWallPt(side, u, tallWall ? 0.91 : 0.82);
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
          const v0 = tallWall ? 0.68 : 0.24;
          const v1 = tallWall ? 0.85 : 0.58;
          const tl = sideWallPt(side, u0, v0);
          const tr = sideWallPt(side, u1, v0);
          const br = sideWallPt(side, u1, v1);
          const bl = sideWallPt(side, u0, v1);

          const inTl = sideWallPt(side, u0 + 0.025, v0 + (tallWall ? 0.025 : 0.05));
          const inTr = sideWallPt(side, u1 - 0.025, v0 + (tallWall ? 0.025 : 0.05));
          const inBr = sideWallPt(side, u1 - 0.025, v1 - (tallWall ? 0.025 : 0.05));
          const inBl = sideWallPt(side, u0 + 0.025, v1 - (tallWall ? 0.025 : 0.05));

          const sconcePt = sideWallPt(side, idx === 0 ? 0.5 : 0.12, tallWall ? 0.76 : 0.42);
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
      {/* Full-Bleed Panoramic Scenery */}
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

        {/* Ground Horizon Plane */}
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

        <DioramaOpenAirPanoramaSVG
          theme={theme}
          g={g}
          horizonY={horizonY}
          backWallSpan={backWallSpan}
        />
        <DioramaWorldAndIndoorPanoramaSVG
          theme={theme}
          g={g}
          horizonY={horizonY}
          backWallSpan={backWallSpan}
          exteriorBorder={exteriorBorder}
        />
      </g>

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
          <DioramaBackWallContentSVG
            theme={theme}
            roomSize={roomSize}
            g={g}
            tallWall={tallWall}
            animateMotion={animateMotion}
            isDecorUpgraded={isDecorUpgraded}
            backWainscotPoints={backWainscotPoints}
            backWallTransform={backWallTransform}
          />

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
});
DioramaExteriorAndBackWallSVG.displayName = 'DioramaExteriorAndBackWallSVG';
