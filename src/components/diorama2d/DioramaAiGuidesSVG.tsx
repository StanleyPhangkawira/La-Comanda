import React, { useMemo } from 'react';
import { DioramaRoomSize, lerp } from './dioramaPerspective';
import { useRoomProjection } from './perspective/RoomProjectionContext';

interface DioramaAiGuidesSVGProps {
  roomSize: DioramaRoomSize;
  showLabels: boolean;
  roomLayoutRev?: number;
}

const FLOOR_COLOR = '#22D3EE'; // Cyan — Walkable Dining Floor Perimeter
const LINE_COLOR = '#FACC15'; // Gold/Amber — Customer Waiting Line Corridor
const CHEF_COLOR = '#F472B6'; // Magenta-Coral — Chef & Kitchen Workspace

/**
 * Perspective-projected architectural zone guides for AI background generation.
 * Rendered directly inside the Diorama SVG so outlines stay 1:1 aligned live and in PNG exports.
 */
export const DioramaAiGuidesSVG: React.FC<DioramaAiGuidesSVGProps> = React.memo(
  ({ roomSize, showLabels, roomLayoutRev = 0 }) => {
    const proj = useRoomProjection();
    const geom = useMemo(() => {
      const bounds = proj.getRoomBounds(roomSize);
      const coords = proj.getDioramaStationCoords(roomSize);
      const { projectQuadPoints, projectFloor } = proj;

      // 1. Floor / Dining Room Perimeter (full interior walkable floor + dining sub-bounds)
      const fullFloorQuad = projectQuadPoints(
        [
          [bounds.canonLeftX, bounds.canonTopY],
          [bounds.canonRightX, bounds.canonTopY],
          [bounds.canonRightX, bounds.canonBotY],
          [bounds.canonLeftX, bounds.canonBotY],
        ],
        roomSize
      );

      const diningInsetPad = 14;
      const diningFloorQuad = projectQuadPoints(
        [
          [bounds.diningLeftX + diningInsetPad, bounds.canonTopY + diningInsetPad],
          [bounds.diningRightX - diningInsetPad, bounds.canonTopY + diningInsetPad],
          [bounds.diningRightX - diningInsetPad, bounds.canonBotY - diningInsetPad],
          [bounds.diningLeftX + diningInsetPad, bounds.canonBotY - diningInsetPad],
        ],
        roomSize
      );

      // Subtle perspective reference crosshairs inside the dining floor
      const floorGridLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
      for (const t of [0.25, 0.5, 0.75]) {
        const y = lerp(bounds.canonTopY, bounds.canonBotY, t);
        const pL = projectFloor(bounds.diningLeftX + diningInsetPad, y, roomSize);
        const pR = projectFloor(bounds.diningRightX - diningInsetPad, y, roomSize);
        floorGridLines.push({ x1: pL.x, y1: pL.y, x2: pR.x, y2: pR.y });
      }
      for (const t of [0.33, 0.66]) {
        const x = lerp(bounds.diningLeftX + 145, bounds.diningRightX - diningInsetPad, t);
        const pT = projectFloor(x, bounds.canonTopY + diningInsetPad, roomSize);
        const pB = projectFloor(x, bounds.canonBotY - diningInsetPad, roomSize);
        floorGridLines.push({ x1: pT.x, y1: pT.y, x2: pB.x, y2: pB.y });
      }

      // Corner registration ticks for outer floor corners
      const cornerPts = [
        projectFloor(bounds.canonLeftX, bounds.canonTopY, roomSize),
        projectFloor(bounds.canonRightX, bounds.canonTopY, roomSize),
        projectFloor(bounds.canonRightX, bounds.canonBotY, roomSize),
        projectFloor(bounds.canonLeftX, bounds.canonBotY, roomSize),
      ];

      // 2. Customer Waiting Line Zone (follows custom waiting line if relocated)
      const lineLeft = coords.waitingX - 78;
      const lineRight = coords.waitingX + 78;
      const lineTop = bounds.isCustomLayout
        ? (coords.waitingSlotY[0] ?? 180) - 42
        : coords.podiumY - 26;
      const lineBot = bounds.isCustomLayout
        ? (coords.waitingSlotY[coords.waitingSlotY.length - 1] ?? 660) + 46
        : coords.doorY + 18;
      const customerLineQuad = projectQuadPoints(
        [
          [lineLeft, lineTop],
          [lineRight, lineTop],
          [lineRight, lineBot],
          [lineLeft, lineBot],
        ],
        roomSize
      );

      const waitingSlotMarkers = coords.waitingSlotY.map((wy, idx) => {
        const pt = projectFloor(coords.waitingX, wy, roomSize);
        return { idx: idx + 1, x: pt.x, y: pt.y, scale: pt.scale };
      });

      const doorLineL = projectFloor(coords.doorX - 66, coords.doorY + 12, roomSize);
      const doorLineR = projectFloor(coords.doorX + 66, coords.doorY + 12, roomSize);

      // 3. Chef & Kitchen Area (follows relocated kitchen zone in custom layouts)
      const chefLeft = Math.min(bounds.kitchenLeftX - 8, coords.passLeftX - 10);
      const chefRight = bounds.isCustomLayout
        ? Math.max(bounds.kitchenRightX + 8, coords.passRightX + 10)
        : bounds.canonRightX - 6;
      const chefTop = bounds.isCustomLayout
        ? (bounds.kitchenTopY ?? bounds.canonTopY + 8)
        : bounds.canonTopY + 8;
      const chefBot = bounds.isCustomLayout
        ? (bounds.kitchenBotY ?? bounds.canonBotY - 12)
        : bounds.canonBotY - 12;
      const chefAreaQuad = projectQuadPoints(
        [
          [chefLeft, chefTop],
          [chefRight, chefTop],
          [chefRight, chefBot],
          [chefLeft, chefBot],
        ],
        roomSize
      );

      // Pass counter dividing line highlight
      const passLineTop = projectFloor(coords.passLeftX - 8, coords.passTopY - 8, roomSize);
      const passLineBot = projectFloor(coords.passLeftX - 8, coords.passBotY + 12, roomSize);

      // Label anchor positions (cleanly placed inside each zone)
      const floorLabelPt = projectFloor(
        (bounds.diningLeftX + 165 + bounds.diningRightX) * 0.5,
        bounds.canonTopY + 32,
        roomSize
      );
      const lineLabelPt = projectFloor(coords.waitingX, (lineTop + lineBot) * 0.5, roomSize);
      const chefLabelPt = projectFloor(
        (chefLeft + chefRight) * 0.52,
        coords.passTopY + 170,
        roomSize
      );

      return {
        fullFloorQuad,
        diningFloorQuad,
        floorGridLines,
        cornerPts,
        customerLineQuad,
        waitingSlotMarkers,
        doorLineL,
        doorLineR,
        chefAreaQuad,
        passLineTop,
        passLineBot,
        floorLabelPt,
        lineLabelPt,
        chefLabelPt,
      };
    }, [proj, roomSize, roomLayoutRev]);

    const renderZoneTag = (
      x: number,
      y: number,
      title: string,
      color: string,
      width: number
    ) => (
      <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
        <rect
          x={-width / 2}
          y={-15}
          width={width}
          height={30}
          rx={6}
          fill="#07070B"
          fillOpacity="0.92"
          stroke={color}
          strokeWidth="2.2"
        />
        <text
          x="0"
          y="4.5"
          textAnchor="middle"
          fill={color}
          fontSize="13.5"
          fontWeight="800"
          fontFamily="JetBrains Mono, ui-monospace, monospace"
          letterSpacing="1.1"
        >
          {title}
        </text>
      </g>
    );

    return (
      <g pointerEvents="none" data-ai-guides="true">
        {/* 1. FLOOR / DINING AREA GUIDE (CYAN) */}
        <polygon
          points={geom.fullFloorQuad}
          fill={FLOOR_COLOR}
          fillOpacity="0.045"
          stroke={FLOOR_COLOR}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <polygon
          points={geom.diningFloorQuad}
          fill="none"
          stroke={FLOOR_COLOR}
          strokeWidth="1.8"
          strokeOpacity="0.58"
          strokeDasharray="12 8"
          strokeLinejoin="round"
        />
        {geom.floorGridLines.map((ln, idx) => (
          <line
            key={`ai-fg-${idx}`}
            x1={ln.x1.toFixed(1)}
            y1={ln.y1.toFixed(1)}
            x2={ln.x2.toFixed(1)}
            y2={ln.y2.toFixed(1)}
            stroke={FLOOR_COLOR}
            strokeWidth="1.2"
            strokeOpacity="0.26"
            strokeDasharray="6 10"
          />
        ))}
        {geom.cornerPts.map((pt, idx) => (
          <g key={`ai-fc-${idx}`} transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`}>
            <circle cx="0" cy="0" r="6" fill="#07070B" stroke={FLOOR_COLOR} strokeWidth="2.4" />
            <circle cx="0" cy="0" r="2.2" fill={FLOOR_COLOR} />
          </g>
        ))}

        {/* 2. CUSTOMER LINE GUIDE (GOLD/AMBER) */}
        <polygon
          points={geom.customerLineQuad}
          fill={LINE_COLOR}
          fillOpacity="0.08"
          stroke={LINE_COLOR}
          strokeWidth="3.4"
          strokeDasharray="14 7"
          strokeLinejoin="round"
        />
        <line
          x1={geom.doorLineL.x.toFixed(1)}
          y1={geom.doorLineL.y.toFixed(1)}
          x2={geom.doorLineR.x.toFixed(1)}
          y2={geom.doorLineR.y.toFixed(1)}
          stroke={LINE_COLOR}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        {geom.waitingSlotMarkers.map((slot) => (
          <g
            key={`ai-ws-${slot.idx}`}
            transform={`translate(${slot.x.toFixed(1)}, ${slot.y.toFixed(1)}) scale(${slot.scale.toFixed(3)})`}
          >
            <ellipse
              cx="0"
              cy="6"
              rx="28"
              ry="13"
              fill={LINE_COLOR}
              fillOpacity="0.1"
              stroke={LINE_COLOR}
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            {showLabels && (
              <text
                x="0"
                y="10"
                textAnchor="middle"
                fill={LINE_COLOR}
                fontSize="11.5"
                fontWeight="800"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
              >
                Q{slot.idx}
              </text>
            )}
          </g>
        ))}

        {/* 3. CHEF / KITCHEN AREA GUIDE (MAGENTA-CORAL) */}
        <polygon
          points={geom.chefAreaQuad}
          fill={CHEF_COLOR}
          fillOpacity="0.08"
          stroke={CHEF_COLOR}
          strokeWidth="3.4"
          strokeDasharray="14 7"
          strokeLinejoin="round"
        />
        <line
          x1={geom.passLineTop.x.toFixed(1)}
          y1={geom.passLineTop.y.toFixed(1)}
          x2={geom.passLineBot.x.toFixed(1)}
          y2={geom.passLineBot.y.toFixed(1)}
          stroke={CHEF_COLOR}
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* TOGGLEABLE ARCHITECTURAL ZONE LABELS */}
        {showLabels && (
          <g>
            {renderZoneTag(
              geom.floorLabelPt.x,
              geom.floorLabelPt.y,
              'FLOOR / DINING AREA',
              FLOOR_COLOR,
              214
            )}
            {renderZoneTag(
              geom.lineLabelPt.x,
              geom.lineLabelPt.y,
              'CUSTOMER LINE',
              LINE_COLOR,
              164
            )}
            {renderZoneTag(
              geom.chefLabelPt.x,
              geom.chefLabelPt.y,
              'CHEF AREA',
              CHEF_COLOR,
              134
            )}
          </g>
        )}
      </g>
    );
  }
);

DioramaAiGuidesSVG.displayName = 'DioramaAiGuidesSVG';
