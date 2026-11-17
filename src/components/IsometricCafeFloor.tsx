import React, { useRef, useState, useEffect, useLayoutEffect, useCallback } from 'react';
import type { PanelScreenAnchor } from './PowerOutageOverlay';
import {
  ActivePhoneCall,
  BistroColor,
  ChainActionType,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  FloorTapRing,
  PackagingOrderState,
  SeatedCustomer,
  ServerTask,
  ServerWorkerState,
  TableCapacity,
  TableSlot,
} from '../types/game';
import {
  BISTRO_COLOR_THEMES,
  LevelFloorDiffSummary,
  buildInitialTableSlots,
  createInitialSeatedSlots,
  rotateSeatedSlotsClockwise,
  rotateSeatedSlotsCounterClockwise,
  snapPartyToClosestChair,
} from '../engine/tableProgression';
import { BUS_CLEAN_SECONDS } from '../engine/floorSimHelpers';
import { FloatingTipPopup } from '../engine/floatingPopups';
import { FloatingTipPopupLayerSVG } from './FloatingTipPopupSVG';
import { getWorldTheme, WorldThemePalette } from '../data/worldThemes';
import { ChefWorkerSVG, ServerWorkerSVG, VoxelCustomerSVG } from './VoxelCustomerSVG';
import {
  BistroEntranceDoorSVG,
  ChilledDrinkSVG,
  CriticRosetteSVG,
  DessertPlateSVG,
  DiningFloorArtSVG,
  HostCarpetArtSVG,
  HostLecternSVG,
  PackagingTableSVG,
  PhoneStationSVG,
  WorldPlanterArtSVG,
  WorldWindowArtSVG,
} from './WorldDecorSVGs';

export type DrinkTarget =
  | { kind: 'WAITING'; partyId: string }
  | { kind: 'TABLE'; slotIndex: number };

interface BistroFloorProps {
  worldNumber?: number;
  levelNumber?: number;
  hasMoreCustomers?: boolean;
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  selectedSlotIndex: number | null;
  selectedTrayId: string | null;
  isDrinkArmed: boolean;
  server: ServerWorkerState;
  chef: ChefWorkerState;
  passSlots: Array<CookingTicket | null>;
  actionChain: { type: ChainActionType | null; count: number; visibleSec: number };
  onSelectReadyTray: (ticketId: string | null) => void;
  onClickPassSlot?: (passSlotIndex: number) => void;
  onToggleDrinkArmed: () => void;
  onClickCoolerStation?: () => void;
  onSeatPartyImmediate: (
    partyId: string,
    slotIndex: number,
    overrideSlots?: Array<SeatedCustomer | null>
  ) => void;
  onClickTable: (slotIndex: number) => void;
  onClickFloor?: (svgX: number, svgY: number) => void;
  onDragServeTray: (ticketId: string, slotIndex: number) => void;
  hasDrinkCooler: boolean;
  coolerReady: boolean;
  coolerCooldownProgress: number; // 0 to 100
  onGiveDrink: (target: DrinkTarget) => void;
  hasPodium?: boolean;
  podiumReady?: boolean;
  podiumCooldownProgress?: number; // 0 to 100
  podiumActiveSec?: number;
  onUsePodium?: () => void;
  hasDessertStand?: boolean;
  isDessertArmed?: boolean;
  onToggleDessertArmed?: () => void;
  onClickDessertStation?: () => void;
  onGiveDessert?: (slotIndex: number) => void;
  hasElectricityPanel?: boolean;
  electricityOutage?: boolean;
  onClickElectricityPanel?: () => void;
  onPanelAnchorChange?: (anchor: PanelScreenAnchor | null) => void;
  hasPhoneOrders?: boolean;
  activePhoneCall?: ActivePhoneCall | null;
  packagingSlot?: PackagingOrderState | null;
  floatingPopups: FloatingTipPopup[];
  floorTapRing: FloorTapRing | null;
  onClickPhone?: () => void;
  onClickPackagingTable?: () => void;
  onDragServePackaging?: (ticketId: string) => void;
  startingPeriodSec?: number;
  floorDiff?: LevelFloorDiffSummary | null;
  onSkipStartingPeriod?: () => void;
  isMobileLayout?: boolean;
}

type DragState =
  | {
      type: 'PARTY';
      party: CustomerParty;
      svgX: number;
      svgY: number;
      hoveredTableIdx: number | null;
      spinAnchorX: number | null;
      previewSlots: Array<SeatedCustomer | null> | null;
    }
  | {
      type: 'DRINK';
      svgX: number;
      svgY: number;
    }
  | {
      type: 'DESSERT';
      svgX: number;
      svgY: number;
    }
  | {
      type: 'TRAY';
      ticket: CookingTicket;
      svgX: number;
      svgY: number;
    };

export const FLOOR_COORDS = {
  VIEWBOX_W: 1440,
  VIEWBOX_H: 820,
  WAITING_X: 114,
  WAITING_SLOT_Y: [184, 280, 376, 472, 568, 664] as const,
  PASS_WALK_X: 1124,
  PASS_WALK_Y: 390,
  CHEF_X: 1296,
  CHEF_Y: 178,
  COOLER_X: 1204,
  COOLER_Y: 612,
  COOLER_WALK_X: 1124,
  COOLER_WALK_Y: 612,
  DESSERT_X: 1204,
  DESSERT_Y: 742,
  DESSERT_WALK_X: 1124,
  DESSERT_WALK_Y: 742,
  PODIUM_X: 114,
  PODIUM_Y: 112,
  PODIUM_WALK_X: 204,
  PODIUM_WALK_Y: 124,
  PANEL_X: 1394,
  PANEL_Y: 682,
  PANEL_WALK_X: 1336,
  PANEL_WALK_Y: 682,
  PACKAGING_X: 605,
  PACKAGING_Y: 674,
  PACKAGING_WALK_X: 605,
  PACKAGING_WALK_Y: 626,
  PHONE_X: 775,
  PHONE_Y: 674,
  PHONE_WALK_X: 775,
  PHONE_WALK_Y: 626,
};

export function getFloorPodiumAndQueueCoords(isMobile: boolean) {
  if (!isMobile) {
    return {
      podiumX: FLOOR_COORDS.PODIUM_X,
      podiumY: FLOOR_COORDS.PODIUM_Y,
      podiumWalkX: FLOOR_COORDS.PODIUM_WALK_X,
      podiumWalkY: FLOOR_COORDS.PODIUM_WALK_Y,
      waitingSlotY: FLOOR_COORDS.WAITING_SLOT_Y as readonly number[],
    };
  }
  return {
    podiumX: FLOOR_COORDS.PODIUM_X,
    podiumY: 160,
    podiumWalkX: FLOOR_COORDS.PODIUM_WALK_X,
    podiumWalkY: 164,
    waitingSlotY: [236, 320, 404, 488, 572, 656] as readonly number[],
  };
}

const PASS_SLOT_Y = [264, 332, 400, 468];

interface PerspectiveTileQuad {
  points: string;
  alt: boolean;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function buildPerspectiveFloorTiles(
  topY: number,
  botY: number,
  topLeftX: number,
  topRightX: number,
  botLeftX: number,
  botRightX: number,
  cols: number,
  rows: number
): PerspectiveTileQuad[] {
  const quads: PerspectiveTileQuad[] = [];
  const depthCurve = (t: number) => 0.87 * t + 0.13 * t * t;

  for (let r = 0; r < rows; r++) {
    const v0 = depthCurve(r / rows);
    const v1 = depthCurve((r + 1) / rows);
    const y0 = lerp(topY, botY, v0);
    const y1 = lerp(topY, botY, v1);
    const xl0 = lerp(topLeftX, botLeftX, v0);
    const xr0 = lerp(topRightX, botRightX, v0);
    const xl1 = lerp(topLeftX, botLeftX, v1);
    const xr1 = lerp(topRightX, botRightX, v1);

    for (let c = 0; c < cols; c++) {
      const u0 = c / cols;
      const u1 = (c + 1) / cols;
      const p1x = lerp(xl0, xr0, u0);
      const p2x = lerp(xl0, xr0, u1);
      const p3x = lerp(xl1, xr1, u1);
      const p4x = lerp(xl1, xr1, u0);
      quads.push({
        points: `${p1x.toFixed(1)},${y0.toFixed(1)} ${p2x.toFixed(1)},${y0.toFixed(1)} ${p3x.toFixed(1)},${y1.toFixed(1)} ${p4x.toFixed(1)},${y1.toFixed(1)}`,
        alt: (r + c) % 2 === 1,
      });
    }
  }
  return quads;
}

const DINING_FLOOR_TILES = buildPerspectiveFloorTiles(74, 798, 37, 1142, 16, 1155, 22, 15);
const KITCHEN_FLOOR_TILES = buildPerspectiveFloorTiles(74, 798, 1148, 1403, 1161, 1424, 5, 15);

export function getSeatOffsetsForCapacity(capacity: TableCapacity): Array<{
  x: number;
  y: number;
  side: 'left' | 'right';
  facing: 'left' | 'right';
  dishX: number;
  dishY: number;
}> {
  if (capacity === 6) {
    return [
      { x: -112, y: -42, side: 'left', facing: 'right', dishX: -35, dishY: -32 },
      { x: 112, y: -42, side: 'right', facing: 'left', dishX: 35, dishY: -32 },
      { x: -112, y: 0, side: 'left', facing: 'right', dishX: -35, dishY: 0 },
      { x: 112, y: 0, side: 'right', facing: 'left', dishX: 35, dishY: 0 },
      { x: -112, y: 42, side: 'left', facing: 'right', dishX: -35, dishY: 32 },
      { x: 112, y: 42, side: 'right', facing: 'left', dishX: 35, dishY: 32 },
    ];
  }
  return capacity === 4
    ? [
        { x: -110, y: -32, side: 'left', facing: 'right', dishX: -34, dishY: -22 },
        { x: 110, y: -32, side: 'right', facing: 'left', dishX: 34, dishY: -22 },
        { x: -110, y: 32, side: 'left', facing: 'right', dishX: -34, dishY: 22 },
        { x: 110, y: 32, side: 'right', facing: 'left', dishX: 34, dishY: 22 },
      ]
    : [
        { x: -102, y: 0, side: 'left', facing: 'right', dishX: -32, dishY: 0 },
        { x: 102, y: 0, side: 'right', facing: 'left', dishX: 32, dishY: 0 },
      ];
}

/**
 * Geometric Suit Emblem paired with every Bistro Color:
 * CORAL (Red) = Heart, TEAL (Blue) = Diamond, GOLD (Yellow) = Star,
 * PLUM (Purple) = Club, GREEN (Green) = Four-Leaf Clover
 */
export const BistroSuitEmblemSVG: React.FC<{
  colorId: BistroColor;
  x?: number;
  y?: number;
  size?: number;
}> = ({ colorId, x = 0, y = 0, size = 1 }) => {
  const theme = BISTRO_COLOR_THEMES[colorId];
  return (
    <g transform={`translate(${x}, ${y}) scale(${size})`}>
      <circle cx="0" cy="1.5" r="10.2" fill={theme.darkHex} fillOpacity="0.4" />
      <circle cx="0" cy="0" r="10.2" fill="#FFFDF7" />
      <circle cx="0" cy="-1.2" r="8.4" fill="#FFFFFF" fillOpacity="0.65" />
      {colorId === 'CORAL' && (
        <path
          d="M 0 5.5 C -1 4.2 -5.8 0.5 -5.8 -2.5 C -5.8 -4.7 -4 -6.2 -2 -6.2 C -0.8 -6.2 -0.1 -5.4 0 -4.7 C 0.1 -5.4 0.8 -6.2 2 -6.2 C 4 -6.2 5.8 -4.7 5.8 -2.5 C 5.8 0.5 1 4.2 0 5.5 Z"
          fill={theme.clothHex}
        />
      )}
      {colorId === 'TEAL' && (
        <path d="M 0 -6.2 L 5.6 0 L 0 6.2 L -5.6 0 Z" fill={theme.clothHex} />
      )}
      {colorId === 'GOLD' && (
        <path
          d="M 0 -6.2 L 1.7 -2.1 L 6.1 -1.8 L 2.7 1.1 L 3.8 5.4 L 0 3 L -3.8 5.4 L -2.7 1.1 L -6.1 -1.8 L -1.7 -2.1 Z"
          fill={theme.clothHex}
        />
      )}
      {colorId === 'PLUM' && (
        <g fill={theme.clothHex}>
          <circle cx="0" cy="-3.2" r="2.7" />
          <circle cx="-2.8" cy="1.1" r="2.7" />
          <circle cx="2.8" cy="1.1" r="2.7" />
          <path d="M -1.5 2 L 1.5 2 L 2.4 5.8 L -2.4 5.8 Z" />
        </g>
      )}
      {colorId === 'GREEN' && (
        <g fill={theme.clothHex}>
          <circle cx="0" cy="-3.3" r="2.6" />
          <circle cx="-3.3" cy="0" r="2.6" />
          <circle cx="3.3" cy="0" r="2.6" />
          <circle cx="0" cy="3.1" r="2.4" />
          <path d="M -0.8 3.5 L 0.8 3.5 L 1.4 6.5 L -1.4 6.5 Z" />
        </g>
      )}
    </g>
  );
};

const PatienceHeartsBarSVG: React.FC<{
  x: number;
  y: number;
  hearts: number;
  compact?: boolean;
}> = ({ x, y, hearts, compact = false }) => {
  const spacing = compact ? 13 : 15;
  const width = spacing * 5 + 12;
  const isCritical = hearts <= 1;

  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect
        x={-width / 2 + 1.5}
        y="-7.5"
        width={width}
        height="21"
        rx="10"
        fill="#24121D"
        fillOpacity="0.34"
      />
      <rect
        x={-width / 2}
        y="-10"
        width={width}
        height="20"
        rx="10"
        fill={isCritical ? '#9F1239' : '#563747'}
      />
      <rect
        x={-width / 2}
        y="-10"
        width={width}
        height="16.5"
        rx="9"
        fill={isCritical ? '#E11D48' : '#3F2534'}
      />
      {[0, 1, 2, 3, 4].map((idx) => {
        const filled = idx < hearts;
        const hx = -((4 * spacing) / 2) + idx * spacing;
        const scale = compact ? 0.52 : 0.6;
        return (
          <g key={idx} transform={`translate(${hx}, 0.5) scale(${scale})`}>
            <path
              d="M 0 8 C -1.5 6.5 -10 1 -10 -4.5 C -10 -8 -7 -10.5 -3.8 -10.5 C -1.7 -10.5 -0.4 -9.3 0 -8.2 C 0.4 -9.3 1.7 -10.5 3.8 -10.5 C 7 -10.5 10 -8 10 -4.5 C 10 1 1.5 6.5 0 8 Z"
              fill={filled ? '#F43F5E' : '#24131D'}
            />
            {filled && (
              <path
                d="M -6.5 -4.5 C -6.5 -6.8 -4.5 -8.5 -2.6 -8.5"
                fill="none"
                stroke="#FFE4E6"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
    </g>
  );
};

const AngryParticlesGroup: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x}, ${y})`} pointerEvents="none">
    <g className="animate-angry-particle" style={{ animationDelay: '0s' }}>
      <circle cx="-36" cy="-20" r="4.5" fill="#F43F5E" />
      <circle cx="-31" cy="-23" r="3" fill="#FDA4AF" />
    </g>
    <g className="animate-angry-particle" style={{ animationDelay: '0.35s' }}>
      <circle cx="36" cy="-22" r="4.5" fill="#F43F5E" />
      <circle cx="41" cy="-25" r="3" fill="#FDA4AF" />
    </g>
  </g>
);

/**
 * Clean Lineless 2.5D Cushioned Booth Chair:
 * - Zero black outlines, no stick armrests, no dashed lines
 * - Extruded wood base, rich front depth lip, bright top cushion, sculpted backrest + angled floor shadow
 */
const BoothChairSVG: React.FC<{
  x: number;
  y: number;
  side: 'left' | 'right';
  seatColor: BistroColor | null;
  seatStreak?: number;
  previewMatch?: boolean;
  isLeadSnap?: boolean;
  worldTheme: WorldThemePalette;
}> = ({
  x,
  y,
  side,
  seatColor,
  seatStreak = 0,
  previewMatch = false,
  isLeadSnap = false,
  worldTheme,
}) => {
  const theme = seatColor ? BISTRO_COLOR_THEMES[seatColor] : null;
  const cushionTop = theme ? theme.clothHex : worldTheme.emptyChairTop;
  const cushionHighlight = theme ? theme.badgeBg : worldTheme.emptyChairHighlight;
  const cushionFront = theme ? theme.trimHex : worldTheme.emptyChairFront;
  const backShadow = theme ? theme.darkHex : worldTheme.emptyChairShadow;
  const showStreakBadge = Boolean(theme && seatStreak >= 2);

  return (
    <g transform={`translate(${x}, ${y}) scale(1.22)`}>
      {/* Long 45° Gradient Directional Floor Shadow */}
      <ellipse cx="14" cy="22" rx="26" ry="10.5" transform="rotate(24 14 22)" fill="url(#amberCastShadowGrad)" />
      <ellipse cx="4" cy="17" rx="19" ry="7.2" fill="url(#softFloorEllipseShadow)" />

      {/* Warm Match / Lead-Snap Floor Halo */}
      {(previewMatch || isLeadSnap) && (
        <g>
          <ellipse
            cx="0"
            cy="2"
            rx="27"
            ry="23"
            fill={previewMatch ? '#FDE047' : '#78C8BE'}
            fillOpacity={previewMatch ? 0.42 : 0.28}
          />
          {previewMatch && (
            <path
              d="M 0 -24 C -1 -25.2 -5.5 -28.5 -5.5 -31 C -5.5 -33 -3.8 -34.5 -1.8 -34.5 C -0.7 -34.5 -0.1 -33.8 0 -33 C 0.1 -33.8 0.7 -34.5 1.8 -34.5 C 3.8 -34.5 5.5 -33 5.5 -31 C 5.5 -28.5 1 -25.2 0 -24 Z"
              fill="#F7BA55"
            />
          )}
        </g>
      )}

      {/* Lineless Wood Peg Legs */}
      <rect x="-12" y="10" width="5" height="8" rx="2.2" fill={worldTheme.chairLeg} />
      <rect x="7" y="10" width="5" height="8" rx="2.2" fill={worldTheme.chairLeg} />

      {/* Lineless Wood Seat Base Lip */}
      <rect x="-16" y="-2" width="32" height="15" rx="6.5" fill={worldTheme.chairWood} />

      {/* Extruded Front Cushion Depth & Bright Lit Top Cushion */}
      <rect x="-15.5" y="-6" width="31" height="16.5" rx="7" fill={cushionFront} />
      <rect x="-15.5" y="-11" width="31" height="15.5" rx="7" fill={cushionTop} />
      <rect x="-11" y="-9.2" width="22" height="4.2" rx="2.1" fill={cushionHighlight} fillOpacity="0.34" />

      {/* Darker-shade Chair Color Streak Multiplier (x2..x4; never shown at 1) */}
      {showStreakBadge && theme && (
        <text
          x={side === 'left' ? 1.5 : -1.5}
          y="0.5"
          textAnchor="middle"
          fill={theme.darkHex}
          fontSize="11.5"
          fontWeight="900"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="-0.5"
        >
          x{Math.min(4, seatStreak)}
        </text>
      )}

      {side === 'left' ? (
        <g>
          {/* Sculpted Outer Backrest Block */}
          <rect x="-22" y="-18" width="11.5" height="31" rx="5.5" fill={backShadow} />
          <rect x="-22" y="-21" width="11.5" height="29" rx="5.5" fill={cushionFront} />
          <rect x="-21" y="-21" width="9.5" height="22" rx="4.5" fill={cushionTop} />
          <rect x="-19" y="-19.5" width="5" height="3" rx="1.5" fill={cushionHighlight} fillOpacity="0.4" />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={-16.2} y={-5.5} size={0.62} />}
        </g>
      ) : (
        <g>
          {/* Sculpted Outer Backrest Block */}
          <rect x="10.5" y="-18" width="11.5" height="31" rx="5.5" fill={backShadow} />
          <rect x="10.5" y="-21" width="11.5" height="29" rx="5.5" fill={cushionFront} />
          <rect x="11.5" y="-21" width="9.5" height="22" rx="4.5" fill={cushionTop} />
          <rect x="14" y="-19.5" width="5" height="3" rx="1.5" fill={cushionHighlight} fillOpacity="0.4" />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={16.2} y={-5.5} size={0.62} />}
        </g>
      )}
    </g>
  );
};

const ServedDishSVG: React.FC<{
  x: number;
  y: number;
  dishSeed: number;
  eatProgress: number;
}> = ({ x, y, dishSeed, eatProgress }) => {
  const isDrink = dishSeed % 3 === 0;
  const clamped = Math.min(1, Math.max(0, eatProgress));
  const stage = clamped < 0.28 ? 0 : clamped < 0.62 ? 1 : clamped < 0.88 ? 2 : 3;
  const circumference = 2 * Math.PI * 14.5;
  const ringDashOffset = circumference * clamped;

  return (
    <g transform={`translate(${x}, ${y}) scale(1.18)`}>
      {/* Circular Consumption Halo */}
      <circle cx="0" cy="0" r="14.5" fill="none" stroke="#E5DAC8" strokeWidth="2.2" opacity="0.65" />
      <circle
        cx="0"
        cy="0"
        r="14.5"
        fill="none"
        stroke="#2E9E6B"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={ringDashOffset}
        transform="rotate(-90)"
      />

      {/* Angled Gradient Shadow + Lineless 2.5D Plate */}
      <ellipse cx="2.2" cy="3.2" rx="12.5" ry="9.2" fill="url(#softFloorEllipseShadow)" />
      <ellipse cx="0" cy="1.8" rx="11.5" ry="8.2" fill="#D5C8B2" />
      <ellipse cx="0" cy="0" rx="11.5" ry="8.2" fill="#FFFDF7" />
      <ellipse cx="0" cy="-0.4" rx="8.2" ry="5.6" fill="#F3EBDD" />

      {isDrink ? (
        <g>
          <circle cx="0" cy="0.6" r="5.5" fill="#C9B39C" />
          <circle cx="0" cy="-0.6" r="5.5" fill="#FFFDF7" />
          {stage === 0 && (
            <>
              <circle cx="0" cy="-0.9" r="4.3" fill="#6F4E37" />
              <circle cx="-0.8" cy="-1.5" r="2" fill="#E6CCB2" />
            </>
          )}
          {stage === 1 && (
            <>
              <circle cx="0" cy="-0.9" r="3.2" fill="#6F4E37" />
              <circle cx="0" cy="-1.1" r="1.2" fill="#D4A373" />
            </>
          )}
          {stage === 2 && <circle cx="0" cy="-0.6" r="1.8" fill="#6F4E37" opacity="0.7" />}
          {stage === 3 && <circle cx="0.5" cy="-0.6" r="1.1" fill="#A47148" opacity="0.45" />}
        </g>
      ) : (
        <g>
          {stage === 0 && (
            <>
              <ellipse cx="0" cy="0.5" rx="7" ry="4.8" fill="#C26D1F" />
              <ellipse cx="0" cy="-0.6" rx="7" ry="4.6" fill="#F29F3D" />
              <circle cx="-2.4" cy="-1.3" r="1.8" fill="#E04D2E" />
              <circle cx="2.6" cy="0.1" r="1.6" fill="#59A852" />
              <circle cx="0.2" cy="1.7" r="1.2" fill="#FDE68A" />
            </>
          )}
          {stage === 1 && (
            <>
              <path
                d="M -5.5 -2.5 Q 1 -5.5 6.2 -1 Q 5.5 3.5 -1 3.8 Q -3.5 1 -5.5 -2.5 Z"
                fill="#F29F3D"
              />
              <circle cx="2.2" cy="-0.5" r="1.5" fill="#59A852" />
              <circle cx="-3.5" cy="2" r="0.9" fill="#D97706" />
            </>
          )}
          {stage === 2 && (
            <>
              <ellipse cx="2.2" cy="0.5" rx="3.2" ry="2.2" fill="#F29F3D" />
              <circle cx="-2.5" cy="-1.5" r="1" fill="#E04D2E" opacity="0.6" />
              <circle cx="-1" cy="2.2" r="0.8" fill="#B45309" opacity="0.65" />
            </>
          )}
          {stage === 3 && (
            <>
              <circle cx="-2" cy="-1" r="0.9" fill="#B45309" opacity="0.55" />
              <circle cx="2.5" cy="1.2" r="0.8" fill="#9A3412" opacity="0.5" />
              <circle cx="0.5" cy="-1.8" r="0.7" fill="#59A852" opacity="0.55" />
              <line x1="-5" y1="3.5" x2="5" y2="-3.5" stroke="#94A3B8" strokeWidth="1.4" strokeLinecap="round" />
            </>
          )}
        </g>
      )}

      {stage <= 1 && (
        <g className="animate-steam-rise" opacity={stage === 0 ? 1 : 0.55}>
          <path d="M -3 -7 Q -5 -11 -2 -14" fill="none" stroke="#FFFDF7" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M 3 -6 Q 5 -10 2 -13" fill="none" stroke="#FFFDF7" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};

const DirtyTableClutterSVG: React.FC<{
  isLarge: boolean;
  isCleaning?: boolean;
  cleanProgress?: number;
}> = ({ isLarge, isCleaning = false, cleanProgress = 0 }) => {
  const clutterOpacity = isCleaning ? Math.max(0.12, 1 - cleanProgress * 0.92) : 1;
  const clampedProgress = Math.max(0, Math.min(1, cleanProgress));

  return (
    <g>
      {/* Stacked Lineless Soiled Plates */}
      <g transform={`translate(${isLarge ? -18 : -13}, -7)`} opacity={clutterOpacity}>
        <ellipse cx="2" cy="3" rx="12.5" ry="8.8" fill="url(#softFloorEllipseShadow)" />
        <ellipse cx="0" cy="1" rx="11.5" ry="8" fill="#C7B69B" />
        <ellipse cx="0" cy="-0.5" rx="11.5" ry="7.8" fill="#E9DEC9" />
        <ellipse cx="2" cy="-2.8" rx="9.5" ry="6.2" fill="#C7B69B" />
        <ellipse cx="2" cy="-4.2" rx="9.5" ry="6.2" fill="#F4ECE0" />
        <circle cx="-2" cy="-4.8" r="2" fill="#B45309" opacity="0.72" />
        <circle cx="4" cy="-3.2" r="1.4" fill="#991B1B" opacity="0.55" />
      </g>
      {/* Tipped Napkin & Mug */}
      <g transform={`translate(${isLarge ? 18 : 13}, 7)`} opacity={clutterOpacity}>
        <rect x="-8" y="-6" width="15" height="11" rx="3" transform="rotate(16)" fill="#DFD1B8" />
        <ellipse cx="-11" cy="5" rx="5" ry="3.2" fill="#78350F" opacity="0.38" />
        <circle cx="8" cy="-7" r="4.6" fill="#D5C3A6" />
        <circle cx="8" cy="-8.5" r="4.6" fill="#FFFDF7" />
        <circle cx="8" cy="-8.5" r="2.2" fill="#6F4E37" opacity="0.55" />
      </g>

      {isCleaning ? (
        <g pointerEvents="none">
          {/* Active Soap Suds & Sparkles */}
          <g className="animate-clean-suds">
            <circle cx="-16" cy="-12" r="4.5" fill="#E0F2FE" />
            <circle cx="-10" cy="-15" r="3" fill="#BAE6FD" />
            <circle cx="15" cy="-11" r="4.2" fill="#E0F2FE" />
            <circle cx="19" cy="-6" r="2.6" fill="#7DD3FC" />
            <circle cx="-12" cy="4" r="3.2" fill="#FFFDF7" opacity="0.9" />
            <path d="M 18 -18 L 19.2 -15 L 22 -13.8 L 19.2 -12.6 L 18 -9.5 L 16.8 -12.6 L 14 -13.8 L 16.8 -15 Z" fill="#38BDF8" />
            <path d="M -20 -4 L -19 -2 L -17 -1 L -19 0 L -20 2 L -21 0 L -23 -1 L -21 -2 Z" fill="#FFFDF7" />
          </g>

          {/* Scrubbing Sponge Motion Across Tabletop */}
          <g transform="translate(0, -8)">
            <g className="animate-table-clean-scrub">
              <ellipse cx="0" cy="4.5" rx="11" ry="4.5" fill="#0284C7" opacity="0.28" />
              <rect x="-9" y="-5" width="18" height="10" rx="3.5" fill="#FACC15" />
              <rect x="-9" y="1.5" width="18" height="3.8" rx="1.6" fill="#2E9E6B" />
              <circle cx="-4" cy="-2" r="1.3" fill="#FEF08A" />
              <circle cx="3" cy="-1.5" r="1.5" fill="#FEF08A" />
              <circle cx="-7" cy="-5.5" r="3.4" fill="#E0F2FE" />
              <circle cx="7.5" cy="-4.5" r="2.8" fill="#BAE6FD" />
            </g>
          </g>

          {/* Tactile 2.5D Tabletop Cleaning Progress Bar */}
          <g transform="translate(0, 18)">
            <rect x="-36" y="-5" width="72" height="14" rx="7" fill="#143D33" />
            <rect x="-36" y="-7" width="72" height="13" rx="6.5" fill="#24131D" />
            <rect x="-33" y="-4" width="66" height="7" rx="3.5" fill="#3B2331" />
            <rect
              x="-33"
              y="-4"
              width={Math.max(7, clampedProgress * 66)}
              height="7"
              rx="3.5"
              fill="#38BDF8"
            />
            <rect
              x="-32"
              y="-3.2"
              width={Math.max(4, clampedProgress * 64)}
              height="2.4"
              rx="1.2"
              fill="#BAE6FD"
              opacity="0.85"
            />
          </g>
        </g>
      ) : (
        /* Two-Layer Animated Sponge Icon Bubble */
        <g transform="translate(0, -4)">
          <g className="animate-float-bubble">
            <circle cx="0" cy="2" r="15" fill="#0284C7" />
            <circle cx="0" cy="0" r="15" fill="#E0F2FE" />
            <rect x="-7.5" y="-4.5" width="15" height="9" rx="3" fill="#FACC15" />
            <rect x="-7.5" y="1" width="15" height="3.5" rx="1.5" fill="#2E9E6B" />
            <path d="M 9 -9 L 10 -6 L 13 -5 L 10 -4 L 9 -1 L 8 -4 L 5 -5 L 8 -6 Z" fill="#0EA5E9" />
          </g>
        </g>
      )}
    </g>
  );
};


/**
 * Front-facing waiting party rendered directly on the Host Stand rug (NO white box, NO color dots, NO text pill!)
 */
function getWaitingClusterOffsets(count: number): Array<{ dx: number; dy: number }> {
  if (count === 1) return [{ dx: 0, dy: 4 }];
  if (count === 2) {
    return [
      { dx: -20, dy: 4 },
      { dx: 20, dy: 4 },
    ];
  }
  if (count === 3) {
    return [
      { dx: -34, dy: 4 },
      { dx: 0, dy: 4 },
      { dx: 34, dy: 4 },
    ];
  }
  if (count === 4) {
    return [
      { dx: -48, dy: 4 },
      { dx: -16, dy: 4 },
      { dx: 16, dy: 4 },
      { dx: 48, dy: 4 },
    ];
  }
  if (count === 5) {
    return [
      { dx: -60, dy: 4 },
      { dx: -30, dy: 4 },
      { dx: 0, dy: 4 },
      { dx: 30, dy: 4 },
      { dx: 60, dy: 4 },
    ];
  }
  return [
    { dx: -70, dy: 4 },
    { dx: -42, dy: 4 },
    { dx: -14, dy: 4 },
    { dx: 14, dy: 4 },
    { dx: 42, dy: 4 },
    { dx: 70, dy: 4 },
  ];
}

/**
 * Front-facing waiting party rendered directly on the Host Stand rug (NO white box, NO color dots, NO text pill!)
 */
const WaitingPartyFrontClusterSVG: React.FC<{
  party: CustomerParty;
  isAngry: boolean;
  hoveredMemberIdx?: number | null;
}> = ({ party, isAngry, hoveredMemberIdx = null }) => {
  const count = party.customers.length;
  const offsets = getWaitingClusterOffsets(count);

  const clusterScale =
    count === 1
      ? 1.24
      : count === 2
      ? 1.2
      : count === 3
      ? 1.15
      : count === 4
      ? 1.08
      : count === 5
      ? 1.0
      : 0.92;

  const isPartyHappy = Boolean(party.happyTimerSec && party.happyTimerSec > 0);

  return (
    <g>
      {party.customers.map((cust, cIdx) => {
        const pos = offsets[cIdx] || { dx: 0, dy: 0 };
        return (
          <VoxelCustomerSVG
            key={cust.id}
            x={pos.dx}
            y={pos.dy}
            variant={cust.avatarVariant}
            archetype={party.archetype}
            facing="front"
            served={false}
            isCurrentTarget={false}
            seatIndex={cIdx + party.partyNumber}
            size="mini"
            scaleMult={clusterScale}
            isAngry={isAngry}
            isHappy={isPartyHappy}
            isHovered={!isPartyHappy && hoveredMemberIdx === cIdx}
            colorId={cust.colorId}
          />
        );
      })}
    </g>
  );
};

export const IsometricCafeFloor: React.FC<BistroFloorProps> = ({
  worldNumber = 1,
  levelNumber = 1,
  hasMoreCustomers = true,
  slots,
  waitingQueue,
  selectedSlotIndex,
  selectedTrayId,
  isDrinkArmed,
  server,
  chef,
  passSlots,
  actionChain,
  onSelectReadyTray,
  onClickPassSlot,
  onToggleDrinkArmed,
  onClickCoolerStation,
  onSeatPartyImmediate,
  onClickTable,
  onClickFloor,
  onDragServeTray,
  hasDrinkCooler,
  coolerReady,
  coolerCooldownProgress,
  onGiveDrink,
  hasPodium = false,
  podiumReady = false,
  podiumCooldownProgress = 100,
  podiumActiveSec = 0,
  onUsePodium,
  hasDessertStand = false,
  isDessertArmed = false,
  onToggleDessertArmed,
  onClickDessertStation,
  onGiveDessert,
  hasElectricityPanel = false,
  electricityOutage = false,
  onClickElectricityPanel,
  onPanelAnchorChange,
  hasPhoneOrders = false,
  activePhoneCall = null,
  packagingSlot = null,
  floatingPopups,
  floorTapRing,
  onClickPhone,
  onClickPackagingTable,
  onDragServePackaging,
  startingPeriodSec = 0,
  floorDiff = null,
  onSkipStartingPeriod,
  isMobileLayout = false,
}) => {
  const floorPQ = getFloorPodiumAndQueueCoords(isMobileLayout);
  const worldTheme = getWorldTheme(worldNumber);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const suppressNextSvgClickRef = useRef(false);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const pendingDragRef = useRef<
    | {
        pointerId: number;
        startX: number;
        startY: number;
        kind: 'PARTY';
        party: CustomerParty;
      }
    | {
        pointerId: number;
        startX: number;
        startY: number;
        kind: 'DRINK' | 'DESSERT';
      }
    | {
        pointerId: number;
        startX: number;
        startY: number;
        kind: 'TRAY';
        ticket: CookingTicket;
      }
    | null
  >(null);
  const [hoveredWaitingMember, setHoveredWaitingMember] = useState<{
    partyId: string;
    memberIdx: number;
  } | null>(null);
  const isStartingPeriod = startingPeriodSec > 0;

  const commitDragState = useCallback((next: DragState | null) => {
    dragStateRef.current = next;
    setDragState(next);
  }, []);

  useEffect(() => {
    if (electricityOutage) {
      pendingDragRef.current = null;
      activePointerIdRef.current = null;
      commitDragState(null);
    }
  }, [electricityOutage, commitDragState]);

  const lastPanelAnchorRef = useRef<{ x: number; y: number; scale: number } | null>(null);

  useLayoutEffect(() => {
    if (!onPanelAnchorChange) return;
    if (!hasElectricityPanel) {
      lastPanelAnchorRef.current = null;
      onPanelAnchorChange(null);
      return;
    }
    const updateAnchor = () => {
      const svg = svgRef.current;
      if (!svg) return;
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const pt = svg.createSVGPoint();
      pt.x = FLOOR_COORDS.PANEL_X;
      pt.y = FLOOR_COORDS.PANEL_Y;
      const transformed = pt.matrixTransform(ctm);
      const next = {
        x: transformed.x,
        y: transformed.y,
        scale: ctm.a || 1,
      };
      const prev = lastPanelAnchorRef.current;
      if (
        prev &&
        Math.abs(next.x - prev.x) < 0.75 &&
        Math.abs(next.y - prev.y) < 0.75 &&
        Math.abs(next.scale - prev.scale) < 0.005
      ) {
        return;
      }
      lastPanelAnchorRef.current = next;
      onPanelAnchorChange(next);
    };
    updateAnchor();
    let observer: ResizeObserver | null = null;
    if (svgRef.current && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateAnchor);
      observer.observe(svgRef.current);
    }
    window.addEventListener('resize', updateAnchor);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateAnchor);
    };
  }, [hasElectricityPanel, electricityOutage, onPanelAnchorChange]);

  const clientToSvgCoords = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 720, y: 410 };
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 720, y: 410 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const transformed = pt.matrixTransform(ctm.inverse());
    return { x: transformed.x, y: transformed.y };
  }, []);

  const getDropTargetAt = useCallback(
    (svgX: number, svgY: number) => {
      if (
        hasPhoneOrders &&
        Math.abs(svgX - FLOOR_COORDS.PACKAGING_X) <= 78 &&
        Math.abs(svgY - FLOOR_COORDS.PACKAGING_Y) <= 52
      ) {
        return { kind: 'PACKAGING' as const };
      }
      for (const slot of slots) {
        const halfW = slot.capacity === 6 ? 150 : slot.capacity === 4 ? 146 : 132;
        const halfH = slot.capacity === 6 ? 90 : slot.capacity === 4 ? 82 : 64;
        if (Math.abs(svgX - slot.x) <= halfW && Math.abs(svgY - slot.y) <= halfH) {
          return { kind: 'TABLE' as const, slot };
        }
      }
      for (let i = 0; i < waitingQueue.length; i++) {
        const wy = floorPQ.waitingSlotY[i] ?? 664;
        if (Math.abs(svgX - FLOOR_COORDS.WAITING_X) <= 86 && Math.abs(svgY - wy) <= 47) {
          return { kind: 'WAITING' as const, party: waitingQueue[i] };
        }
      }
      return null;
    },
    [hasPhoneOrders, slots, waitingQueue, floorPQ]
  );

  const computePartyDragSnapshot = useCallback(
    (party: CustomerParty, svgX: number, svgY: number): DragState => {
      const hit = getDropTargetAt(svgX, svgY);
      const hoveredSlot =
        hit?.kind === 'TABLE' &&
        hit.slot.state === 'EMPTY' &&
        hit.slot.capacity >= party.size
          ? hit.slot
          : null;
      const hoveredValidTable = hoveredSlot ? hoveredSlot.slotIndex : null;

      if (hoveredSlot && hoveredValidTable !== null) {
        const seatOffsets = getSeatOffsetsForCapacity(hoveredSlot.capacity);
        const snapped = snapPartyToClosestChair(
          party.customers,
          hoveredSlot.capacity,
          seatOffsets,
          svgX - hoveredSlot.x,
          svgY - hoveredSlot.y
        );
        return {
          type: 'PARTY',
          party,
          svgX,
          svgY,
          hoveredTableIdx: hoveredValidTable,
          spinAnchorX: svgX,
          previewSlots: snapped,
        };
      }

      return {
        type: 'PARTY',
        party,
        svgX,
        svgY,
        hoveredTableIdx: null,
        spinAnchorX: null,
        previewSlots: null,
      };
    },
    [getDropTargetAt]
  );

  const handlePointerMoveEvent = useCallback(
    (pointerId: number, clientX: number, clientY: number) => {
      const pending = pendingDragRef.current;
      if (pending && pending.pointerId === pointerId) {
        if (pending.kind === 'DRINK' && !coolerReady) return;
        if (Math.hypot(clientX - pending.startX, clientY - pending.startY) > 7) {
          const coords = clientToSvgCoords(clientX, clientY);
          pendingDragRef.current = null;
          activePointerIdRef.current = pointerId;
          suppressNextSvgClickRef.current = true;
          try {
            svgRef.current?.setPointerCapture?.(pointerId);
          } catch {
            // Ignore synthetic pointers that cannot be captured
          }
          if (pending.kind === 'PARTY') {
            commitDragState(computePartyDragSnapshot(pending.party, coords.x, coords.y));
          } else if (pending.kind === 'TRAY') {
            commitDragState({
              type: 'TRAY',
              ticket: pending.ticket,
              svgX: coords.x,
              svgY: coords.y,
            });
          } else {
            commitDragState({
              type: pending.kind,
              svgX: coords.x,
              svgY: coords.y,
            });
          }
        }
        return;
      }

      const active = dragStateRef.current;
      if (!active || activePointerIdRef.current !== pointerId) return;

      const coords = clientToSvgCoords(clientX, clientY);
      if (active.type !== 'PARTY') {
        commitDragState({ ...active, svgX: coords.x, svgY: coords.y });
        return;
      }
      commitDragState(computePartyDragSnapshot(active.party, coords.x, coords.y));
    },
    [clientToSvgCoords, commitDragState, computePartyDragSnapshot, coolerReady]
  );

  const handlePointerEndEvent = useCallback(
    (pointerId: number, clientX: number, clientY: number, isCancel: boolean) => {
      const pending = pendingDragRef.current;
      if (pending && pending.pointerId === pointerId) {
        pendingDragRef.current = null;
        if (!isCancel) {
          if (pending.kind === 'PARTY') {
            if (isDrinkArmed) {
              onGiveDrink({ kind: 'WAITING', partyId: pending.party.id });
            }
          } else if (pending.kind === 'DRINK') {
            if (coolerReady) {
              onToggleDrinkArmed();
            }
            onClickCoolerStation?.();
          } else if (pending.kind === 'DESSERT') {
            onToggleDessertArmed?.();
            onClickDessertStation?.();
          } else if (pending.kind === 'TRAY') {
            onSelectReadyTray(
              selectedTrayId === pending.ticket.id ? null : pending.ticket.id
            );
          }
        }
        return;
      }

      const active = dragStateRef.current;
      if (!active || activePointerIdRef.current !== pointerId) return;

      activePointerIdRef.current = null;
      commitDragState(null);
      try {
        if (svgRef.current?.hasPointerCapture?.(pointerId)) {
          svgRef.current.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore if capture already released
      }

      window.requestAnimationFrame(() => {
        suppressNextSvgClickRef.current = false;
      });

      if (isCancel) return;

      const coords = clientToSvgCoords(clientX, clientY);
      const hit = getDropTargetAt(coords.x, coords.y);

      if (active.type === 'PARTY' && hit?.kind === 'TABLE') {
        const targetSlot = hit.slot;
        if (targetSlot.state === 'EMPTY' && targetSlot.capacity >= active.party.size) {
          const snappedSlots =
            active.hoveredTableIdx === targetSlot.slotIndex && active.previewSlots
              ? active.previewSlots
              : snapPartyToClosestChair(
                  active.party.customers,
                  targetSlot.capacity,
                  getSeatOffsetsForCapacity(targetSlot.capacity),
                  coords.x - targetSlot.x,
                  coords.y - targetSlot.y
                );
          onSeatPartyImmediate(
            active.party.id,
            targetSlot.slotIndex,
            snappedSlots ?? createInitialSeatedSlots(active.party.customers, targetSlot.capacity)
          );
        }
      } else if (active.type === 'DRINK' && hit) {
        if (hit.kind === 'WAITING') {
          onGiveDrink({ kind: 'WAITING', partyId: hit.party.id });
        } else if (
          hit.kind === 'TABLE' &&
          hit.slot.state === 'OCCUPIED' &&
          hit.slot.party &&
          hit.slot.party.phase !== 'EATING' &&
          hit.slot.party.phase !== 'EATING_DESSERT' &&
          hit.slot.party.phase !== 'CELEBRATING_PAYMENT'
        ) {
          onGiveDrink({ kind: 'TABLE', slotIndex: hit.slot.slotIndex });
        }
      } else if (active.type === 'DESSERT' && hit?.kind === 'TABLE') {
        if (
          hit.slot.state === 'OCCUPIED' &&
          hit.slot.party?.phase === 'WAITING_DESSERT'
        ) {
          onGiveDessert?.(hit.slot.slotIndex);
        }
      } else if (active.type === 'TRAY' && hit?.kind === 'TABLE') {
        if (active.ticket.targetType !== 'PACKAGING') {
          onDragServeTray(active.ticket.id, hit.slot.slotIndex);
        }
      } else if (active.type === 'TRAY' && hit?.kind === 'PACKAGING') {
        if (active.ticket.targetType === 'PACKAGING') {
          onDragServePackaging?.(active.ticket.id);
        }
      }
    },
    [
      clientToSvgCoords,
      commitDragState,
      coolerReady,
      getDropTargetAt,
      isDrinkArmed,
      onClickCoolerStation,
      onClickDessertStation,
      onDragServePackaging,
      onDragServeTray,
      onGiveDessert,
      onGiveDrink,
      onSeatPartyImmediate,
      onSelectReadyTray,
      onToggleDessertArmed,
      onToggleDrinkArmed,
      selectedTrayId,
    ]
  );

  const latestPointerHandlersRef = useRef({
    move: handlePointerMoveEvent,
    end: handlePointerEndEvent,
    commitDragState,
  });
  latestPointerHandlersRef.current = {
    move: handlePointerMoveEvent,
    end: handlePointerEndEvent,
    commitDragState,
  };

  useEffect(() => {
    const onWindowPointerMove = (e: PointerEvent) => {
      if (!pendingDragRef.current && !dragStateRef.current) return;
      latestPointerHandlersRef.current.move(e.pointerId, e.clientX, e.clientY);
    };
    const onWindowPointerUp = (e: PointerEvent) => {
      if (!pendingDragRef.current && !dragStateRef.current) return;
      latestPointerHandlersRef.current.end(e.pointerId, e.clientX, e.clientY, false);
    };
    const onWindowPointerCancel = (e: PointerEvent) => {
      if (!pendingDragRef.current && !dragStateRef.current) return;
      latestPointerHandlersRef.current.end(e.pointerId, e.clientX, e.clientY, true);
    };
    const onWindowWheel = (e: WheelEvent) => {
      const current = dragStateRef.current;
      if (current?.type === 'PARTY' && current.previewSlots) {
        e.preventDefault();
        latestPointerHandlersRef.current.commitDragState({
          ...current,
          previewSlots:
            e.deltaY >= 0
              ? rotateSeatedSlotsClockwise(current.previewSlots)
              : rotateSeatedSlotsCounterClockwise(current.previewSlots),
        });
      }
    };

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);
    window.addEventListener('wheel', onWindowWheel, { passive: false });
    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerCancel);
      window.removeEventListener('wheel', onWindowWheel);
    };
  }, []);

  const startPartyPointerDown = (e: React.PointerEvent, party: CustomerParty) => {
    if (isStartingPeriod || electricityOutage) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    setHoveredWaitingMember(null);
    pendingDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      kind: 'PARTY',
      party,
    };
  };

  const startDrinkPointerDown = (e: React.PointerEvent) => {
    if (!hasDrinkCooler || isStartingPeriod || electricityOutage) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    pendingDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      kind: 'DRINK',
    };
  };

  const startTrayPointerDown = (e: React.PointerEvent, ticket: CookingTicket) => {
    if (!ticket.ready || electricityOutage) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    pendingDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      kind: 'TRAY',
      ticket,
    };
  };

  const startDessertPointerDown = (e: React.PointerEvent) => {
    if (!hasDessertStand || isStartingPeriod || electricityOutage) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    pendingDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      kind: 'DESSERT',
    };
  };

  const hoveredHit = dragState ? getDropTargetAt(dragState.svgX, dragState.svgY) : null;
  const isChefCooking = chef.state === 'COOKING' && !electricityOutage;
  const isChefWalking = chef.state === 'WALKING_TO_PASS' || chef.state === 'WALKING_TO_STOVE';

  const allQueuedTasks: ServerTask[] = [
    ...(server.activeTask ? [server.activeTask] : []),
    ...server.taskQueue,
  ].filter((t) => t.type !== 'MOVE_TO' && t.type !== 'WALK_STATION');
  const getTaskTickCoord = (t: ServerTask): { x: number; y: number } => {
    if (
      t.type === 'ORDER' ||
      t.type === 'PHOTO' ||
      t.type === 'SERVE_TRAY' ||
      t.type === 'BUS' ||
      t.type === 'DRINK_TABLE' ||
      t.type === 'SERVE_DESSERT'
    ) {
      const sl = slots[t.slotIndex];
      return sl
        ? { x: sl.x, y: sl.y - (sl.capacity === 6 ? 80 : sl.capacity === 4 ? 72 : 52) }
        : { x: server.x, y: server.y };
    }
    if (t.type === 'PICKUP_TRAY') {
      const actualIdx = passSlots.findIndex((s) => s && s.id === t.ticketId);
      const slotY = PASS_SLOT_Y[actualIdx >= 0 ? actualIdx : t.passSlotIndex] ?? 390;
      return { x: FLOOR_COORDS.PASS_WALK_X + 24, y: slotY + 26 };
    }
    if (t.type === 'USE_PODIUM') {
      return { x: floorPQ.podiumX, y: floorPQ.podiumY - 22 };
    }
    if (t.type === 'FIX_ELECTRICITY') {
      return { x: FLOOR_COORDS.PANEL_X - 18, y: FLOOR_COORDS.PANEL_Y - 34 };
    }
    if (t.type === 'ANSWER_PHONE') {
      return { x: FLOOR_COORDS.PHONE_X, y: FLOOR_COORDS.PHONE_Y - 32 };
    }
    if (t.type === 'SERVE_PACKAGING') {
      return { x: FLOOR_COORDS.PACKAGING_X, y: FLOOR_COORDS.PACKAGING_Y - 32 };
    }
    if (t.type === 'MOVE_TO') {
      return { x: t.x, y: t.y };
    }
    if (t.type === 'WALK_STATION') {
      return { x: server.x, y: server.y };
    }
    const qIdx = waitingQueue.findIndex((p) => p.id === t.partyId);
    return {
      x: FLOOR_COORDS.WAITING_X + 46,
      y: floorPQ.waitingSlotY[qIdx >= 0 ? qIdx : 0] ?? 184,
    };
  };

  const pulseHalfStep = isStartingPeriod
    ? Math.min(5, Math.floor((3.0 - Math.min(3.0, startingPeriodSec)) / 0.5))
    : 1;
  const isOldStartingPhase = isStartingPeriod && pulseHalfStep % 2 === 0;
  const prevSlots =
    isStartingPeriod && floorDiff?.prevCapacities
      ? buildInitialTableSlots(floorDiff.prevCapacities)
      : null;
  const showingPrevLayout = isOldStartingPhase && prevSlots !== null;
  const displaySlots = showingPrevLayout ? prevSlots : slots;

  // Compute N-1 vs N visual state for floor, carpet, plants, windows, sconces, podium & breaker panel
  const prevLevelNumber =
    floorDiff?.prevLevelNumber ?? (levelNumber > 1 ? levelNumber - 1 : null);
  const displayedLevelNumber =
    isOldStartingPhase && prevLevelNumber !== null ? prevLevelNumber : levelNumber;
  const currLevelInWorld = ((Math.max(1, levelNumber) - 1) % 10) + 1;
  const prevLevelInWorld =
    prevLevelNumber !== null ? ((Math.max(1, prevLevelNumber) - 1) % 10) + 1 : currLevelInWorld;
  const displayedLevelInWorld = ((Math.max(1, displayedLevelNumber) - 1) % 10) + 1;

  const isCarpetUpgraded = displayedLevelInWorld >= 3;
  const isDecorUpgraded = displayedLevelInWorld >= 5;
  const isFloorUpgraded = displayedLevelInWorld >= 7;
  const displayedHasPodium = hasPodium && displayedLevelNumber >= 26;
  const displayedHasElectricityPanel = hasElectricityPanel && displayedLevelNumber >= 5;
  const displayedHasPhoneOrders = hasPhoneOrders && displayedLevelNumber >= 7;

  const didCarpetUpgrade =
    isStartingPeriod && !isOldStartingPhase && prevLevelInWorld < 3 && currLevelInWorld >= 3;
  const didDecorUpgrade =
    isStartingPeriod && !isOldStartingPhase && prevLevelInWorld < 5 && currLevelInWorld >= 5;
  const didFloorUpgrade =
    isStartingPeriod && !isOldStartingPhase && prevLevelInWorld < 7 && currLevelInWorld >= 7;
  const didPodiumUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasPodium &&
    prevLevelNumber !== null &&
    prevLevelNumber < 26;
  const didPanelUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasElectricityPanel &&
    prevLevelNumber !== null &&
    prevLevelNumber < 5;
  const didPhoneUnlock =
    isStartingPeriod &&
    !isOldStartingPhase &&
    hasPhoneOrders &&
    prevLevelNumber !== null &&
    prevLevelNumber < 7;

  return (
    <div
      className="relative w-full h-full flex items-center justify-center touch-none select-none overflow-hidden"
      style={{
        backgroundColor: worldTheme.stageBg,
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${FLOOR_COORDS.VIEWBOX_W} ${FLOOR_COORDS.VIEWBOX_H}`}
        onPointerMove={(e) => {
          if (!pendingDragRef.current && !dragStateRef.current) return;
          handlePointerMoveEvent(e.pointerId, e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (!pendingDragRef.current && !dragStateRef.current) return;
          handlePointerEndEvent(e.pointerId, e.clientX, e.clientY, false);
        }}
        onPointerCancel={(e) => {
          if (!pendingDragRef.current && !dragStateRef.current) return;
          handlePointerEndEvent(e.pointerId, e.clientX, e.clientY, true);
        }}
        onClick={(e) => {
          if (suppressNextSvgClickRef.current) {
            suppressNextSvgClickRef.current = false;
            return;
          }
          if (isStartingPeriod) {
            onSkipStartingPeriod?.();
            return;
          }
          if (onClickFloor) {
            const coords = clientToSvgCoords(e.clientX, e.clientY);
            onClickFloor(coords.x, coords.y);
          }
        }}
        className={`w-full h-full touch-none select-none ${
          dragState ? 'cursor-grabbing' : isStartingPeriod ? 'cursor-pointer' : ''
        }`}
        style={{
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {/* Perspective Trapezoid Clip Paths (Symmetric 0.97 Taper Toward Center X=720) */}
          <clipPath id="diningFloorClip">
            <polygon points="37,74 1142,74 1155,798 16,798" />
          </clipPath>

          <clipPath id="kitchenFloorClip">
            <polygon points="1148,74 1403,74 1424,798 1161,798" />
          </clipPath>

          {/* Smooth 45° Directional Gradient Shadows */}
          <linearGradient id="amberCastShadowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B1506" stopOpacity="0.30" />
            <stop offset="52%" stopColor="#4A1C08" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#5E2808" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="tealCastShadowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#082F2E" stopOpacity="0.30" />
            <stop offset="55%" stopColor="#0F4A47" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0F4A47" stopOpacity="0" />
          </linearGradient>

          <radialGradient id="softFloorEllipseShadow" cx="42%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#2B1106" stopOpacity="0.32" />
            <stop offset="65%" stopColor="#3B1708" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#3B1708" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="rugSlotShadowGrad" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#32111C" stopOpacity="0.58" />
            <stop offset="68%" stopColor="#4A1C2A" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#5D2D36" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="wallTopShadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3B1606" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#3B1606" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="wallLeftShadowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3B1606" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#3B1606" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="kitchenWallTopShadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#082F2E" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#082F2E" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="kitchenLeftShadowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#082F2E" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#082F2E" stopOpacity="0" />
          </linearGradient>

          {/* Warm Window Sunbeam Gradient */}
          <linearGradient id="windowSunbeamGrad" x1="0%" y1="0%" x2="38%" y2="100%">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.34" />
            <stop offset="48%" stopColor="#FEF3C7" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </linearGradient>

          {/* Lower Pickup Window Upward Sunbeam Gradient */}
          <linearGradient id="bottomWindowSunbeamGrad" x1="50%" y1="100%" x2="35%" y2="0%">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.36" />
            <stop offset="50%" stopColor="#FEF3C7" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </linearGradient>

          {/* Ambient Top-Down Golden Color Grading Over Floor */}
          <linearGradient id="diningAmbientLight" x1="20%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.14" />
            <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#7C2D12" stopOpacity="0.14" />
          </linearGradient>

          {/* Warm Sconce Radial Light Pool */}
          <radialGradient id="sconceWarmHalo" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.42" />
            <stop offset="55%" stopColor="#FBBF24" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          {/* Soft Room Edge Vignette */}
          <radialGradient id="roomVignette" cx="46%" cy="46%" r="64%">
            <stop offset="60%" stopColor="#1E0D17" stopOpacity="0" />
            <stop offset="100%" stopColor="#1A0A14" stopOpacity="0.24" />
          </radialGradient>

          {/* Window Glass Day Sky Gradient */}
          <linearGradient id="windowSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={worldTheme.skyTop} />
            <stop offset="100%" stopColor={worldTheme.skyBottom} />
          </linearGradient>
        </defs>

        {/* 1. LINELESS 2.5D PERSPECTIVE WALLS & AMBIENT ROOM FRAME */}
        <rect x="0" y="0" width="1440" height="820" fill={worldTheme.stageBg} />
        {/* Bevelled 2.5D Outer Wall Rim & Recessed Back Wall Face */}
        <polygon points="24,6 1416,6 1436,808 4,808" fill={worldTheme.wallOuterRim} />
        <polygon points="31,14 1409,14 1428,798 12,798" fill={worldTheme.wallBg} />
        {/* Back Wall Wainscoting Trim Strip */}
        <polygon points="35,64 1405,64 1409,75 31,75" fill={worldTheme.wainscoting} />

        {/* 2. PERSPECTIVE 2.5D DINING FLOOR (8 World Architectures + Lv 7+ Upgrades & Center Rugs) */}
        <g clipPath="url(#diningFloorClip)">
          <rect x="0" y="70" width="1200" height="740" fill={worldTheme.floorBase} />
          <DiningFloorArtSVG
            worldTheme={worldTheme}
            isFloorUpgraded={isFloorUpgraded}
            perspectiveTiles={DINING_FLOOR_TILES}
            highlightUpgrade={didFloorUpgrade}
          />
          {/* Subtle Floor Micro-Pebble Accents */}
          <g fill={worldTheme.pebbleColor} fillOpacity="0.22" pointerEvents="none">
            <circle cx="318" cy="182" r="3" />
            <circle cx="326" cy="186" r="1.8" />
            <circle cx="672" cy="402" r="3.2" />
            <circle cx="680" cy="396" r="1.8" />
            <circle cx="942" cy="642" r="3" />
            <circle cx="934" cy="648" r="2" />
            <circle cx="486" cy="708" r="2.8" />
          </g>
          {/* Warm Color Grading Wash */}
          <rect x="0" y="70" width="1200" height="740" fill="url(#diningAmbientLight)" pointerEvents="none" />
          {/* Top & Left Wall Directional Gradient Shadows on Floor */}
          <polygon points="37,74 1142,74 1143,102 36,102" fill="url(#wallTopShadowGrad)" />
          <polygon points="37,74 68,74 47,798 16,798" fill="url(#wallLeftShadowGrad)" />
        </g>

        {/* Back Wall Windows Styled per World (+ Lv 5+ Architectural Upgrade) */}
        {[285, 580, 875].map((wx, idx) => (
          <g key={idx}>
            <WorldWindowArtSVG
              wx={wx}
              worldTheme={worldTheme}
              isDecorUpgraded={isDecorUpgraded}
              highlightUpgrade={didDecorUpgrade}
            />
            {/* Diagonal Sunlight Shafts Streaming Through Window Across Floor */}
            <polygon
              points={`${wx + 6},74 ${wx + 164},74 ${wx + 420},410 ${wx + 210},410`}
              fill="url(#windowSunbeamGrad)"
              clipPath="url(#diningFloorClip)"
              pointerEvents="none"
            />
          </g>
        ))}

        {/* Invisible Lower Pickup Window Sunbeams Streaming Up Below Packaging Table (Level 7+) */}
        {displayedHasPhoneOrders && (
          <g clipPath="url(#diningFloorClip)" pointerEvents="none">
            <polygon
              points="515,798 710,798 638,615 462,615"
              fill="url(#bottomWindowSunbeamGrad)"
            />
            <polygon
              points="548,798 672,798 618,645 508,645"
              fill="url(#bottomWindowSunbeamGrad)"
              opacity="0.7"
            />
            <rect
              x="530"
              y="792"
              width="162"
              height="6"
              rx="3"
              fill="#FEF08A"
              fillOpacity="0.48"
            />
          </g>
        )}

        {/* Lineless Wall Brass Sconces & Decorative Wall Plates (Upgraded at Lv 5+) */}
        {[222, 512, 807, 1085].map((sx, idx) => (
          <g key={`sconce-${idx}`} transform={`translate(${sx}, 40) scale(1.16)`}>
            {didDecorUpgrade && (
              <circle cx="0" cy="0" r="18" fill="#FDE047" fillOpacity="0.28" stroke="#FDE047" strokeWidth="1.8" />
            )}
            {!electricityOutage && (
              <ellipse cx="0" cy="24" rx={isDecorUpgraded ? 54 : 46} ry={isDecorUpgraded ? 38 : 34} fill="url(#sconceWarmHalo)" pointerEvents="none" />
            )}
            {isDecorUpgraded && (
              <ellipse cx="0" cy="-2" rx="11" ry="13" fill="#B45309" fillOpacity="0.85" />
            )}
            <rect x="-4" y="-8" width="8" height="10" rx="2.5" fill="#B45309" />
            <path d="M -12 4 L 12 4 L 8 -5 L -8 -5 Z" fill="#F7BA55" />
            <path d="M -10 1 L 10 1 L 8 -5 L -8 -5 Z" fill="#FDE68A" />
            <circle cx="0" cy="5" r="3.6" fill={electricityOutage ? '#64748B' : '#FEF9C3'} />
          </g>
        ))}
        {[148, 1132].map((px, idx) => (
          <g key={`plate-art-${idx}`} transform={`translate(${px}, 38) scale(1.18)`}>
            {didDecorUpgrade && (
              <circle cx="0" cy="-1" r="19" fill="#FDE047" fillOpacity="0.28" stroke="#FDE047" strokeWidth="1.8" />
            )}
            <circle cx="3" cy="3.5" r="15" fill="url(#softFloorEllipseShadow)" />
            {isDecorUpgraded && (
              <circle cx="0" cy="-1" r="16" fill="none" stroke={worldTheme.passAccent} strokeWidth="2.2" strokeDasharray="3 2.5" />
            )}
            <circle cx="0" cy="0" r="14" fill={worldTheme.clothShadow} />
            <circle cx="0" cy="-1" r="12.5" fill={worldTheme.clothTop} />
            <circle cx="0" cy="-1" r="8.5" fill={worldTheme.awningA} fillOpacity="0.28" />
            <circle cx="0" cy="-1" r="3.8" fill={worldTheme.passAccent} />
          </g>
        ))}

        {/* Custom-Shaped World Host Carpet (+ Lv 3+ Woven Motif & N-1 Diff Flash) */}
        <HostCarpetArtSVG
          worldTheme={worldTheme}
          isCarpetUpgraded={isCarpetUpgraded}
          highlightUpgrade={didCarpetUpgrade}
        />

        {/* Bottom-Left Bistro Double Entrance Door & Brass-Chained OPEN / CLOSED Sign */}
        <BistroEntranceDoorSVG worldTheme={worldTheme} hasMoreCustomers={hasMoreCustomers} />

        {/* Subtle Expanding Ground Ring When Clicking Walkable Floor */}
        {floorTapRing &&
          floorTapRing.elapsedSec < floorTapRing.durationSec &&
          (() => {
            const p = Math.min(
              1,
              Math.max(0, floorTapRing.elapsedSec / Math.max(0.05, floorTapRing.durationSec))
            );
            const ease = 1 - Math.pow(1 - p, 2);
            const outerRx = 12 + ease * 26;
            const outerRy = 7 + ease * 14;
            const outerOpacity = Math.max(0, (1 - p) * 0.72);
            const innerOpacity = Math.max(0, (1 - p) * 0.45);
            return (
              <g
                transform={`translate(${floorTapRing.x}, ${floorTapRing.y + 24})`}
                pointerEvents="none"
              >
                <ellipse
                  cx="0"
                  cy="0"
                  rx={10 + ease * 8}
                  ry={5.5 + ease * 4}
                  fill="#78C8BE"
                  fillOpacity={innerOpacity}
                />
                <ellipse
                  cx="0"
                  cy="0"
                  rx={outerRx}
                  ry={outerRy}
                  fill="none"
                  stroke="#FFFDF7"
                  strokeWidth={Math.max(1.2, 3 * (1 - p))}
                  strokeOpacity={outerOpacity}
                />
              </g>
            );
          })()}

        {/* Lineless 2.5D Maître d' Host Lectern (Lv 26+: 28s recharge, 7s use -> +1 heart + happy reaction) */}
        {displayedHasPodium && (
          <HostLecternSVG
            x={floorPQ.podiumX}
            y={floorPQ.podiumY}
            worldTheme={worldTheme}
            hasPodium={displayedHasPodium}
            podiumReady={podiumReady}
            podiumCooldownProgress={podiumCooldownProgress}
            podiumActiveSec={podiumActiveSec}
            onUsePodium={onUsePodium}
            highlightUnlock={didPodiumUnlock}
          />
        )}

        {/* 3. RIGHT PERSPECTIVE 2.5D KITCHEN FLOOR, STOVE STATION, PASS COUNTER, COOLER & DESSERT STAND */}
        <g>
          {/* Kitchen Zone Gradient Cast Shadow onto Dining Floor Seam */}
          <polygon points="1140,74 1150,74 1163,798 1152,798" fill="url(#amberCastShadowGrad)" />
          {/* Raised Kitchen Slab Border */}
          <polygon points="1142,68 1411,68 1434,802 1153,802" fill={worldTheme.kitchenBorder} />
          {/* Perspective Checkered Kitchen Tiles */}
          <g clipPath="url(#kitchenFloorClip)">
            <rect x="1136" y="70" width="304" height="740" fill={worldTheme.kitchenBg} />
            {KITCHEN_FLOOR_TILES.map((tile, tIdx) => (
              <polygon
                key={`kt-${tIdx}`}
                points={tile.points}
                fill={tile.alt ? worldTheme.kitchenTileA : worldTheme.kitchenTileB}
              />
            ))}
            {/* Smooth Top & Left Recessed Kitchen Gradient Shadow */}
            <polygon points="1148,74 1403,74 1404,98 1149,98" fill="url(#kitchenWallTopShadowGrad)" />
            <polygon points="1148,74 1167,74 1180,798 1161,798" fill="url(#kitchenLeftShadowGrad)" />
          </g>

          {/* Upper Kitchen Back Wall Alcove (Awning, Hanging Pan, Queued Order Slips) */}
          <rect x="1174" y="96" width="224" height="86" rx="16" fill="url(#tealCastShadowGrad)" />
          <rect x="1162" y="84" width="224" height="84" rx="16" fill={worldTheme.alcoveOuter} />
          <rect x="1170" y="92" width="208" height="68" rx="12" fill={worldTheme.alcoveInner} />
          <g transform="translate(1194, 128) scale(1.08)">
            <rect x="-2" y="-14" width="4" height="12" rx="2" fill="#C97544" />
            <circle cx="0" cy="4.5" r="8.5" fill="#9E472D" />
            <circle cx="0" cy="3" r="8.5" fill="#E07A5F" />
            <circle cx="0" cy="3" r="4.5" fill="#C97544" />
            <rect x="13.8" y="-13" width="2.4" height="18" rx="1.2" fill="#CBD5E1" />
            <circle cx="15" cy="7" r="3.6" fill="#94A3B8" />
          </g>

          {/* Queued Order Ticket Wire + Slips */}
          <rect x="1228" y="114" width="90" height="3.2" rx="1.6" fill="#94A3B8" />
          {chef.orderQueue.slice(0, 4).map((qTicket, qIdx) => {
            const qTheme = BISTRO_COLOR_THEMES[qTicket.colorId];
            return (
              <g key={qTicket.id} transform={`translate(${1238 + qIdx * 20}, 125)`}>
                <rect x="-7" y="-10" width="14" height="20" rx="2.5" fill="#FFFDF7" />
                <rect x="-7" y="-10" width="14" height="4.5" rx="2" fill={qTheme.clothHex} />
                <rect x="-4" y="-2" width="8" height="2" rx="1" fill="#CBD5E1" />
                <rect x="-4" y="2.5" width="6" height="2" rx="1" fill="#CBD5E1" />
              </g>
            );
          })}

          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x={1174 + i * 33}
              y="91"
              width="33"
              height="14"
              rx="4"
              fill={i % 2 === 0 ? worldTheme.awningA : worldTheme.awningB}
            />
          ))}

          {/* Stationary Stove Range & Sizzling Skillet on Top-Right Kitchen Counter */}
          <g transform="translate(1352, 162)">
            <rect x="-32" y="-24" width="64" height="54" rx="12" fill="url(#tealCastShadowGrad)" />
            <rect x="-32" y="-26" width="62" height="50" rx="12" fill="#1E141C" />
            <rect x="-32" y="-30" width="62" height="46" rx="12" fill="#33202D" />
            <circle cx="0" cy="-8" r="20" fill="#1E141C" />
            {isChefCooking ? (
              <g className="animate-burner-glow">
                <circle cx="0" cy="-8" r="18" fill="#F97316" fillOpacity="0.45" />
                <circle cx="0" cy="-8" r="14.5" fill="none" stroke="#FB923C" strokeWidth="2.4" />
              </g>
            ) : (
              <circle cx="0" cy="-8" r="14.5" fill="none" stroke="#4B3646" strokeWidth="2" />
            )}
            <g transform="translate(0, -8)" className={isChefCooking ? 'animate-pan-sizzle' : ''}>
              <rect x="-25" y="-2.2" width="13" height="4.4" rx="2" fill="#9E512B" />
              <circle cx="0" cy="2" r="13" fill="#1E293B" />
              <circle cx="0" cy="-0.5" r="13" fill="#475569" />
              <circle cx="0" cy="-0.5" r="9.6" fill="#334155" />
              {isChefCooking && (
                <>
                  <circle cx="-3" cy="-2" r="2.2" fill="#FDE047" />
                  <circle cx="3.2" cy="1" r="2.2" fill="#F97316" />
                  <circle cx="0.5" cy="-2.8" r="1.8" fill="#59A852" />
                </>
              )}
            </g>
            {isChefCooking && (
              <g transform="translate(0, -24)" pointerEvents="none">
                <g className="animate-steam-rise">
                  <circle cx="-4" cy="0" r="3" fill="#FFFDF7" fillOpacity="0.72" />
                  <circle cx="4" cy="-3" r="2.3" fill="#FFFDF7" fillOpacity="0.6" />
                </g>
              </g>
            )}
            {/* Active Cooking Progress Bar on Stove */}
            {isChefCooking && chef.activeOrder && (
              <g transform="translate(-24, 18)">
                <rect x="0" y="0" width="48" height="8" rx="4" fill="#180E14" />
                <rect
                  x="1.5"
                  y="1.5"
                  width={Math.max(
                    5,
                    Math.min(
                      45,
                      ((chef.activeOrder.totalCookSec - chef.activeOrder.remainingCookSec) /
                        Math.max(0.1, chef.activeOrder.totalCookSec)) *
                        45
                    )
                  )}
                  height="5"
                  rx="2.5"
                  fill="#F7BA55"
                />
              </g>
            )}
          </g>

          {/* NARROWER CHEF'S TABLE SHIFTED SLIGHTLY LEFT: 4 Fixed Pass Tray Slots (x: 1154..1254) */}
          <g
            onClick={(e) => {
              e.stopPropagation();
              if (!isStartingPeriod) onClickPassSlot?.(-1);
            }}
            className={!isStartingPeriod ? 'cursor-pointer' : ''}
          >
            <rect x="1166" y="242" width="102" height="334" rx="16" fill="url(#tealCastShadowGrad)" />
            <rect x="1154" y="232" width="100" height="330" rx="16" fill={worldTheme.passShadow} />
            <rect x="1154" y="228" width="100" height="324" rx="16" fill={worldTheme.passOuter} />
            <rect x="1160" y="236" width="88" height="308" rx="12" fill={worldTheme.passInner} />
            <rect x="1168" y="242" width="72" height="7" rx="3.5" fill={worldTheme.passAccent} />
          </g>

          {/* Lineless Brass Kitchen Bell Mounted Above Chef's Table */}
          <g transform="translate(1204, 212) scale(1.12)">
            {chef.bellGlowSec > 0 && (
              <circle cx="0" cy="-2" r="22" fill="#FEF08A" fillOpacity="0.45" />
            )}
            <ellipse cx="0" cy="4" rx="14" ry="5.5" fill="#8D4B28" />
            <path
              d="M -11 2 C -11 -9 11 -9 11 2 Z"
              fill={chef.bellGlowSec > 0 ? '#FEF08A' : '#F7BA55'}
            />
            <circle cx="0" cy="-7" r="2.5" fill="#FFFDF7" />
          </g>

          {PASS_SLOT_Y.map((slotY, sIdx) => {
            const ticket = passSlots[sIdx] || null;
            const isSelected = ticket && selectedTrayId === ticket.id;
            const isDragged =
              dragState?.type === 'TRAY' && ticket && dragState.ticket.id === ticket.id;
            const theme = ticket ? BISTRO_COLOR_THEMES[ticket.colorId] : null;
            const slotInteractive = Boolean(ticket && !isDragged && ticket.ready);

            return (
              <g
                key={`pass-slot-${sIdx}`}
                transform={`translate(1204, ${slotY + 26}) scale(0.92)`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isStartingPeriod && !slotInteractive) {
                    onClickPassSlot?.(sIdx);
                  }
                }}
                onPointerDown={
                  slotInteractive && ticket
                    ? (e) => startTrayPointerDown(e, ticket)
                    : undefined
                }
                className={
                  slotInteractive
                    ? 'cursor-grab active:cursor-grabbing'
                    : !isStartingPeriod
                    ? 'cursor-pointer'
                    : ''
                }
              >
                <rect
                  x="-46"
                  y="-27"
                  width="92"
                  height="59"
                  rx="12"
                  fill={ticket ? (theme?.trimHex || '#C97544') : worldTheme.passShadow}
                />
                <rect
                  x="-46"
                  y="-30"
                  width="92"
                  height="57"
                  rx="12"
                  fill={
                    ticket
                      ? isSelected
                        ? '#FEF3C7'
                        : '#FFFDF7'
                      : worldTheme.passOuter
                  }
                />

                {ticket ? (
                  <g
                    opacity={isDragged ? 0 : 1}
                    pointerEvents={isDragged ? 'none' : undefined}
                  >
                    {/* Full-slot hit box covering the entire counter slot */}
                    <rect x="-46" y="-30" width="92" height="62" rx="12" fill="transparent" />
                    {!isDragged && (
                      <>
                        {/* Porcelain Plate with Dish */}
                        <g transform="translate(-15, 1)">
                          <ellipse cx="2" cy="4" rx="19" ry="12.5" fill="url(#softFloorEllipseShadow)" />
                          <ellipse
                            cx="0"
                            cy="2"
                            rx="18"
                            ry="12"
                            fill={theme?.trimHex || '#8D4B28'}
                          />
                          <ellipse cx="0" cy="0" rx="18" ry="11.5" fill="#FFFDF7" />
                          <ellipse cx="0" cy="-1" rx="10" ry="6.5" fill="#E9973E" />
                          <circle cx="-3" cy="-2" r="2" fill="#D94E4E" />
                          <circle cx="3" cy="0" r="1.8" fill="#6AA84F" />
                        </g>

                        {/* Table Number / TO-GO Badge */}
                        {(() => {
                          const isToGo =
                            ticket.targetType === 'PACKAGING' || ticket.tableNumber === 0;
                          return (
                            <g transform="translate(22, -1)">
                              <circle
                                cx="0"
                                cy="2"
                                r="13"
                                fill={isToGo ? '#0F766E' : theme?.darkHex || '#1C1018'}
                              />
                              <circle
                                cx="0"
                                cy="0"
                                r="13"
                                fill={isToGo ? '#14B8A6' : theme?.clothHex || '#4B303D'}
                              />
                              <text
                                x="0"
                                y={isToGo ? '4' : '5'}
                                textAnchor="middle"
                                fill="#FFFDF7"
                                fontSize={isToGo ? '11.5' : '14.5'}
                                fontWeight="800"
                                fontFamily="JetBrains Mono, monospace"
                              >
                                {isToGo ? 'TO' : ticket.tableNumber}
                              </text>
                            </g>
                          );
                        })()}

                        {/* Compact Ready Check Pip */}
                        <g transform="translate(33, -14)">
                          <circle cx="0" cy="0" r="6.5" fill="#2E9E6B" />
                          <path
                            d="M -2.5 0 L -0.7 2 L 2.8 -2"
                            fill="none"
                            stroke="#FFFDF7"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </g>
                      </>
                    )}
                  </g>
                ) : (
                  <rect
                    x="-38"
                    y="-17"
                    width="76"
                    height="34"
                    rx="8"
                    fill={worldTheme.passShadow}
                    fillOpacity="0.45"
                  />
                )}
              </g>
            );
          })}

          {/* Visible Walking & Cooking 4-Directional Chef Worker */}
          <ChefWorkerSVG
            x={chef.x}
            y={chef.y}
            direction={chef.direction}
            isCooking={isChefCooking}
            isWalking={isChefWalking}
            carryingOrder={chef.carryingOrder}
          />

          {/* Cozy Lineless 2.5D Drink Cooler Directly Below Chef's Table OR Pastry Case */}
          {hasDrinkCooler ? (
            <g
              transform={`translate(${FLOOR_COORDS.COOLER_X}, ${FLOOR_COORDS.COOLER_Y})`}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={startDrinkPointerDown}
              className={!isStartingPeriod ? 'cursor-pointer' : ''}
            >
              {/* Soft Ambient Cast Shadow */}
              <rect x="-42" y="-36" width="98" height="100" rx="20" fill="url(#tealCastShadowGrad)" />

              {/* Warm Bistro Walnut & Cream Enamel Cabinet Body */}
              <rect
                x="-48"
                y="-42"
                width="96"
                height="96"
                rx="18"
                fill={isDrinkArmed ? '#B45309' : worldTheme.passShadow}
              />
              <rect
                x="-48"
                y="-47"
                width="96"
                height="94"
                rx="18"
                fill={isDrinkArmed ? '#F7BA55' : worldTheme.passOuter}
              />
              {/* Warm Cream Top Highlight Edge */}
              <rect x="-40" y="-44" width="80" height="5" rx="2.5" fill="#FFFDF7" fillOpacity="0.3" />

              {/* Frosted Bistro Chiller Marquee Header */}
              <rect x="-40" y="-42" width="80" height="12" rx="6" fill="#FFFDF7" />
              <rect x="-32" y="-39" width="64" height="6" rx="3" fill={worldTheme.passAccent} fillOpacity="0.55" />

              {/* Beveled Frosted Glass Beverage Window */}
              <rect x="-40" y="-26" width="80" height="44" rx="10" fill={worldTheme.alcoveOuter} />
              <rect x="-36" y="-22" width="72" height="36" rx="7" fill="#173842" />
              {/* Internal Brass Shelf */}
              <rect x="-34" y="-3" width="68" height="3" rx="1.5" fill="#FDE68A" fillOpacity="0.38" />

              {/* Crafted Artisan Glass Pitchers & Bottles Inside Cooler */}
              {[
                { bx: -24, color: '#FB7185', neck: '#FFE4E6' },
                { bx: -8, color: '#F59E0B', neck: '#FEF3C7' },
                { bx: 8, color: '#34D399', neck: '#D1FAE5' },
                { bx: 24, color: '#38BDF8', neck: '#E0F2FE' },
              ].map((b, bi) => (
                <g key={bi} transform={`translate(${b.bx}, -11)`}>
                  <rect x="-5.2" y="-5" width="10.4" height="15" rx="3.4" fill={b.color} />
                  <rect x="-3.4" y="-2" width="6.8" height="5" rx="1.5" fill="#FFFDF7" fillOpacity="0.72" />
                  <rect x="-2.4" y="-9.5" width="4.8" height="5" rx="1.5" fill={b.neck} />
                  <rect x="-3" y="-11" width="6" height="2" rx="1" fill="#F7BA55" />
                  <rect x="-3.8" y="-3" width="2" height="9" rx="1" fill="#FFFFFF" fillOpacity="0.32" />
                </g>
              ))}

              {/* Diagonal Glass Glint + Brushed Brass Door Handle */}
              <polygon points="-32,-20 -16,-20 -28,12 -34,12" fill="#FFFFFF" fillOpacity="0.16" />
              <rect x="37" y="-14" width="4" height="18" rx="2" fill="#FDE68A" />

              {/* Clean Lineless Cooldown Progress Bar (NO black outline!) */}
              <rect x="-36" y="23" width="72" height="7" rx="3.5" fill="#8C6248" fillOpacity="0.65" />
              <rect
                x="-34.5"
                y="24.4"
                width={coolerReady ? 69 : Math.max(6, (coolerCooldownProgress / 100) * 69)}
                height="4.2"
                rx="2.1"
                fill={coolerReady ? '#34D399' : '#7DD3FC'}
              />

              {/* Ready Chilled Artisan Spritz Drink on Service Coaster */}
              {coolerReady && !(dragState?.type === 'DRINK') ? (
                <g className="animate-drink-pulse">
                  <ChilledDrinkSVG x={0} y={42} scale={1.06} />
                </g>
              ) : (
                <g transform="translate(0, 40)" opacity="0.45">
                  <ellipse cx="0" cy="4" rx="9" ry="3.2" fill="#C97544" />
                  <path d="M -6.5 -5 L -5 4 Q 0 6.5 5 4 L 6.5 -5 Z" fill="#BAE6FD" fillOpacity="0.45" />
                </g>
              )}
            </g>
          ) : (
            <g
              transform={`translate(${FLOOR_COORDS.COOLER_X}, ${FLOOR_COORDS.COOLER_Y})`}
              onClick={(e) => {
                e.stopPropagation();
                if (!isStartingPeriod) onClickCoolerStation?.();
              }}
              className={!isStartingPeriod ? 'cursor-pointer' : ''}
            >
              <rect x="-40" y="-26" width="94" height="82" rx="16" fill="url(#tealCastShadowGrad)" />
              <rect x="-48" y="-34" width="96" height="74" rx="16" fill={worldTheme.passOuter} />
              <rect x="-48" y="-40" width="96" height="72" rx="16" fill={worldTheme.passInner} />
              <rect x="-36" y="-28" width="72" height="48" rx="12" fill="#E0F2FE" fillOpacity="0.58" />
              <ellipse cx="-14" cy="0" rx="12" ry="7.5" fill="#B45309" />
              <ellipse cx="-14" cy="-2.5" rx="12" ry="7" fill="#F29F3D" />
              <circle cx="15" cy="0" r="9" fill="#C97544" />
              <circle cx="15" cy="-2" r="9" fill="#FDE68A" />
              <circle cx="15" cy="-2.5" r="4.5" fill="#E11D48" />
            </g>
          )}

          {/* DESSERT STAND (Level 41+) Placed Directly Below Cooler Near Bottom-Right Plant */}
          {hasDessertStand && (
            <g
              transform={`translate(${FLOOR_COORDS.DESSERT_X}, ${FLOOR_COORDS.DESSERT_Y})`}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={startDessertPointerDown}
              className="cursor-pointer"
            >
              <ellipse cx="4" cy="22" rx="38" ry="14" fill="url(#tealCastShadowGrad)" />
              {isDessertArmed && (
                <ellipse
                  cx="0"
                  cy="4"
                  rx="42"
                  ry="26"
                  fill="#F472B6"
                  fillOpacity="0.28"
                  className="animate-drink-pulse"
                />
              )}
              {/* Carved Patisserie Sideboard & Marble Countertop */}
              <rect x="-32" y="2" width="64" height="24" rx="10" fill={worldTheme.tableSide} />
              <rect x="-32" y="-3" width="64" height="22" rx="10" fill={worldTheme.tableTop} />
              <rect x="-26" y="3" width="52" height="10" rx="4" fill={worldTheme.clothTop} fillOpacity="0.24" />
              {/* Cream Marble Vitrine Top + Brass Cake Stand Pedestal */}
              <ellipse cx="0" cy="-4" rx="25" ry="10.5" fill="#D5C3A6" />
              <ellipse cx="0" cy="-7" rx="25" ry="10.5" fill="#FFFDF7" />
              <rect x="-4" y="-12" width="8" height="6" rx="2" fill="#D97706" />
              <ellipse cx="0" cy="-12" rx="18" ry="7.2" fill="#F7BA55" />
              {/* Dessert Tartlet on Display */}
              {!(dragState?.type === 'DESSERT') && (
                <g className="animate-drink-pulse">
                  <DessertPlateSVG x={0} y={-16} scale={1.12} />
                </g>
              )}
              {/* Frosted Glass Bell-Jar Cloche & Turned Brass Finial */}
              <path
                d="M -18 -11 A 18 20 0 0 1 18 -11"
                fill="#E0F2FE"
                fillOpacity="0.32"
              />
              <path
                d="M -13 -16 A 14 14 0 0 1 -2 -28"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.72"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="0" cy="-32" r="3.4" fill="#FACC15" />
              <circle cx="-1" cy="-33" r="1.2" fill="#FFFBEB" />
            </g>
          )}
        </g>

        {/* 4 & 5 & 8. Y-DEPTH SORTED CORNER PLANTERS (2x), DINING TABLES & SERVER WORKER */}
        {(() => {
          type DepthLayerItem = {
            sortY: number;
            key: string;
            node: React.ReactNode;
          };
          const depthItems: DepthLayerItem[] = [];

          // 4. Corner Planters (Rich Botanical Variants + Lv 5+ Decorative Pots & Extra Blooms)
          const cornerPlanters = [
            { id: 'tl', x: 232, y: 108 },
            { id: 'bl', x: 232, y: 756 },
            { id: 'tr', x: 1082, y: 120 },
            { id: 'br', x: 1090, y: 756 },
          ];
          cornerPlanters.forEach((pt) => {
            depthItems.push({
              key: `planter-${pt.id}`,
              sortY: pt.y + 34,
              node: (
                <WorldPlanterArtSVG
                  key={`planter-${pt.id}`}
                  x={pt.x}
                  y={pt.y}
                  worldTheme={worldTheme}
                  isDecorUpgraded={isDecorUpgraded}
                  highlightUpgrade={didDecorUpgrade}
                />
              ),
            });
          });

          // 5. Dining Tables + Cushioned Chairs + Seated Customers
          displaySlots.forEach((slot, idx) => {
            const party = slot.party;
            const isSix = slot.capacity === 6;
            const isLarge = slot.capacity >= 4;
            const isDirty = slot.state === 'DIRTY';
            const isBeingCleaned =
              !showingPrevLayout &&
              isDirty &&
              server.activeTask?.type === 'BUS' &&
              server.activeTask.slotIndex === slot.slotIndex &&
              server.taskWaitSec > 0;
            const cleanProgress = isBeingCleaned
              ? Math.max(0, Math.min(1, 1 - server.taskWaitSec / BUS_CLEAN_SECONDS))
              : 0;
            const isEmpty = slot.state === 'EMPTY';
            const isSelectedTable = !showingPrevLayout && selectedSlotIndex === slot.slotIndex;
            const isCelebratingPayment = party?.phase === 'CELEBRATING_PAYMENT';
            const isCookingOrReady =
              party?.phase === 'READY_TO_ORDER' &&
              (party.orderStatus === 'COOKING' || party.orderStatus === 'READY_ON_PASS');

            const tw = isSix ? 152 : isLarge ? 148 : 130;
            const th = isSix ? 136 : isLarge ? 116 : 76;
            const frontDepth = 18;

            const seats = getSeatOffsetsForCapacity(slot.capacity);

            const diffEntry =
              isStartingPeriod && !showingPrevLayout && floorDiff
                ? floorDiff.entries[slot.slotIndex]
                : undefined;
            const isDiffChanged = Boolean(diffEntry && diffEntry.status !== 'SAME');

            const isHovered = hoveredHit?.kind === 'TABLE' && hoveredHit.slot.slotIndex === idx;
            const isValidPartyDrop =
              !isStartingPeriod &&
              dragState?.type === 'PARTY' &&
              dragState.party.size <= slot.capacity &&
              isEmpty;

            const isPreviewingDragHere =
              isHovered &&
              dragState?.type === 'PARTY' &&
              dragState.hoveredTableIdx === idx &&
              dragState.previewSlots !== null &&
              isEmpty;

            const previewSlotsForMatch = isPreviewingDragHere ? dragState.previewSlots : null;

            let previewMatchCount = 0;
            const seatPreviewMatches = seats.map((_, sIdx) => {
              if (!isValidPartyDrop || !previewSlotsForMatch) return false;
              const seatColor = slot.seatColors[sIdx];
              const cust = previewSlotsForMatch[sIdx];
              const matched = Boolean(seatColor && cust && seatColor === cust.colorId);
              if (matched) previewMatchCount++;
              return matched;
            });

            const isInvalidHoverDrop =
              dragState?.type === 'PARTY' &&
              isHovered &&
              (!isEmpty || slot.capacity < dragState.party.size);
            const isValidDrinkTarget =
              (dragState?.type === 'DRINK' || isDrinkArmed) &&
              slot.state === 'OCCUPIED' &&
              party !== null &&
              party.phase !== 'EATING' &&
              party.phase !== 'EATING_DESSERT' &&
              party.phase !== 'CELEBRATING_PAYMENT';
            const isValidDessertTarget =
              (dragState?.type === 'DESSERT' || isDessertArmed || server.carryingDessert) &&
              slot.state === 'OCCUPIED' &&
              party?.phase === 'WAITING_DESSERT';
            const hasHeldTrayForTable = server.heldTrays.some((t) => t.slotIndex === slot.slotIndex);
            const isValidTrayDrop =
              hasHeldTrayForTable ||
              (dragState?.type === 'TRAY' && dragState.ticket.slotIndex === slot.slotIndex) ||
              (selectedTrayId !== null &&
                passSlots.some((t) => t && t.id === selectedTrayId && t.slotIndex === slot.slotIndex));

            const isAngry = party !== null && party.hearts <= 1;
            const partyIsInteractive =
              !isStartingPeriod &&
              (isDirty ||
                isValidPartyDrop ||
                isValidDrinkTarget ||
                isValidDessertTarget ||
                isValidTrayDrop ||
                (party !== null &&
                  (party.photoPending ||
                    party.phase === 'WAITING_DESSERT' ||
                    (party.phase === 'READY_TO_ORDER' &&
                      (party.orderStatus === 'WAITING_ORDER' ||
                        party.orderStatus === 'READY_ON_PASS')))));

            const seatedList: Array<SeatedCustomer | null> = party
              ? party.seatedSlots ?? createInitialSeatedSlots(party.customers, slot.capacity)
              : [];

            const animatedPreviewEntries: Array<{
              cust: SeatedCustomer;
              seatX: number;
              seatY: number;
              facing: 'left' | 'right';
            }> = [];
            let leadSnapSeatIdx = -1;
            if (isPreviewingDragHere && dragState?.previewSlots) {
              const leadId = dragState.party.customers[0]?.id;
              dragState.previewSlots.forEach((cust, sIdx) => {
                const seat = seats[sIdx];
                if (cust && seat) {
                  if (cust.id === leadId) leadSnapSeatIdx = sIdx;
                  animatedPreviewEntries.push({
                    cust,
                    seatX: seat.x + (seat.side === 'left' ? 2 : -2),
                    seatY: seat.y - 8,
                    facing: seat.facing,
                  });
                }
              });
            }

            const eatProgress =
              party?.phase === 'EATING' || party?.phase === 'EATING_DESSERT'
                ? Math.min(
                    1,
                    Math.max(
                      0,
                      1 -
                        party.phaseTimerSec /
                          Math.max(0.1, party.phaseTotalSec ?? 6.75)
                    )
                  )
                : 0;

            depthItems.push({
              key: `table-${slot.slotIndex}`,
              sortY: slot.y + (isSix ? 64 : isLarge ? 56 : 36),
              node: (
                <g
                  key={`${showingPrevLayout ? 'prev' : 'curr'}-${slot.slotIndex}`}
                  transform={`translate(${slot.x}, ${slot.y})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isStartingPeriod) onClickTable(slot.slotIndex);
                  }}
                  opacity={isOldStartingPhase && !showingPrevLayout ? 0.48 : 1}
                  className={!isStartingPeriod ? 'cursor-pointer' : ''}
                >
                  {/* Long 45° Gradient Cast Floor Shadow for Table Mass */}
                  <polygon
                    points={`${-tw / 2 + 12},${th / 2 + frontDepth - 4} ${tw / 2 - 6},${-th / 2 + 10} ${tw / 2 + 52},${-th / 2 + 60} ${tw / 2 + 52},${th / 2 + frontDepth + 44} ${-tw / 2 + 62},${th / 2 + frontDepth + 44}`}
                    fill="url(#amberCastShadowGrad)"
                    pointerEvents="none"
                  />

                  {/* Starting Period Diff Highlight Aura (shown on New phase of each pulse) */}
                  {!isOldStartingPhase && isDiffChanged && diffEntry && (
                    <rect
                      x={-tw / 2 - 62}
                      y={-th / 2 - 26}
                      width={tw + 124}
                      height={th + 54}
                      rx="34"
                      fill={
                        diffEntry.status === 'ADDED'
                          ? '#34D399'
                          : diffEntry.status === 'UPGRADED'
                          ? '#F7BA55'
                          : '#38BDF8'
                      }
                      fillOpacity="0.28"
                      stroke={
                        diffEntry.status === 'ADDED'
                          ? '#34D399'
                          : diffEntry.status === 'UPGRADED'
                          ? '#FDE68A'
                          : '#7DD3FC'
                      }
                      strokeWidth="4.5"
                    />
                  )}

                  {/* Drop / Click Highlight Aura */}
                  {(isValidPartyDrop ||
                    isInvalidHoverDrop ||
                    isValidDrinkTarget ||
                    isValidDessertTarget ||
                    isValidTrayDrop ||
                    isSelectedTable) && (
                    <rect
                      x={-tw / 2 - 58}
                      y={-th / 2 - 22}
                      width={tw + 116}
                      height={th + 46}
                      rx="32"
                      fill={
                        isInvalidHoverDrop
                          ? '#F43F5E'
                          : isValidDessertTarget
                          ? '#F472B6'
                          : isValidDrinkTarget
                          ? '#38BDF8'
                          : previewMatchCount > 0 || isValidTrayDrop || isSelectedTable
                          ? '#F7BA55'
                          : '#34D399'
                      }
                      fillOpacity={isHovered || isSelectedTable ? 0.32 : 0.16}
                      stroke={
                        isInvalidHoverDrop
                          ? '#F43F5E'
                          : isValidDessertTarget
                          ? '#F9A8D4'
                          : isValidDrinkTarget
                          ? '#7AD0E3'
                          : previewMatchCount > 0 || isValidTrayDrop || isSelectedTable
                          ? '#FDE68A'
                          : '#34D399'
                      }
                      strokeWidth={isHovered || previewMatchCount > 0 ? 4 : 2.8}
                      strokeDasharray={isHovered || isSelectedTable ? 'none' : '9 6'}
                    />
                  )}

                  {/* Booth Chairs + Seated Customers */}
                  {seats.map((seat, sIdx) => {
                    const customer = seatedList[sIdx];
                    const matchPopup = party?.seatMatchPopups?.[sIdx] ?? null;
                    const isSeatMatchHappy = Boolean(matchPopup && matchPopup.timerSec > 0);
                    return (
                      <g key={`seat-${sIdx}`}>
                        <BoothChairSVG
                          x={seat.x}
                          y={seat.y}
                          side={seat.side}
                          seatColor={slot.seatColors[sIdx] ?? null}
                          seatStreak={slot.seatStreaks?.[sIdx] ?? 0}
                          previewMatch={isHovered && seatPreviewMatches[sIdx]}
                          isLeadSnap={isPreviewingDragHere && leadSnapSeatIdx === sIdx}
                          worldTheme={worldTheme}
                        />

                        {customer && party && (
                          <VoxelCustomerSVG
                            x={seat.x + (seat.side === 'left' ? 2 : -2)}
                            y={seat.y - 8}
                            variant={customer.avatarVariant}
                            archetype={party.archetype}
                            facing={seat.facing}
                            served={
                              party.orderStatus === 'SERVED' ||
                              party.phase === 'EATING' ||
                              party.phase === 'EATING_DESSERT'
                            }
                            isCurrentTarget={isSelectedTable}
                            seatIndex={sIdx + idx * 6}
                            scaleMult={isSix ? 1.14 : 1.24}
                            isAngry={isAngry}
                            isAnnoyed={Boolean(
                              party.annoyedTimerSec && party.annoyedTimerSec > 0
                            )}
                            isHappy={isSeatMatchHappy || isCelebratingPayment}
                            colorId={customer.colorId}
                            phase={party.phase}
                          />
                        )}
                      </g>
                    );
                  })}

                  {/* Animated Cursor-Snap Preview */}
                  {animatedPreviewEntries.map(({ cust, seatX, seatY, facing }) => (
                    <g
                      key={cust.id}
                      style={{
                        transform: `translate(${seatX}px, ${seatY}px)`,
                        transition: 'transform 135ms cubic-bezier(0.16, 1, 0.3, 1)',
                        opacity: 0.95,
                      }}
                      pointerEvents="none"
                    >
                      <VoxelCustomerSVG
                        x={0}
                        y={0}
                        variant={cust.avatarVariant}
                        archetype={dragState?.type === 'PARTY' ? dragState.party.archetype : 'REGULAR'}
                        facing={facing}
                        served={false}
                        isCurrentTarget={false}
                        seatIndex={0}
                        scaleMult={isSix ? 1.14 : 1.24}
                        isAngry={false}
                        colorId={cust.colorId}
                      />
                    </g>
                  ))}

                  {/* Lineless 2.5D Dining Table (World-themed wood & linen!) */}
                  <rect
                    x={-tw / 2 + 8}
                    y={-th / 2 + 9}
                    width={tw + 6}
                    height={th + frontDepth + 4}
                    rx="20"
                    fill="url(#amberCastShadowGrad)"
                  />
                  <rect
                    x={-tw / 2}
                    y={-th / 2 + 2}
                    width={tw}
                    height={th + frontDepth - 2}
                    rx="18"
                    fill={isDirty ? '#78350F' : worldTheme.tableSide}
                  />
                  <rect
                    x={-tw / 2}
                    y={-th / 2}
                    width={tw}
                    height={th}
                    rx="18"
                    fill={isDirty ? worldTheme.tableDirtyTop : worldTheme.tableTop}
                  />
                  {isDirty && (
                    <rect
                      x={-tw / 2 + 2}
                      y={-th / 2 + 2}
                      width={tw - 4}
                      height={th - 4}
                      rx="16"
                      fill="#F43F5E"
                      fillOpacity="0.24"
                    />
                  )}

                  {/* Lineless 2.5D Tablecloth Slab */}
                  <rect
                    x={-tw / 2 + 10}
                    y={-th / 2 + 11}
                    width={tw - 20}
                    height={th - 18}
                    rx="13"
                    fill={isDirty ? '#C7B69B' : worldTheme.clothShadow}
                  />
                  <rect
                    x={-tw / 2 + 10}
                    y={-th / 2 + 8}
                    width={tw - 20}
                    height={th - 20}
                    rx="12"
                    fill={isDirty ? '#EFE6D5' : worldTheme.clothTop}
                  />
                  <rect
                    x={-tw / 2 + 17}
                    y={-th / 2 + 13}
                    width={tw - 34}
                    height={th - 30}
                    rx="8"
                    fill={worldTheme.clothInner}
                    fillOpacity={isDirty ? 0.5 : 0.72}
                  />
                  {isEmpty && (
                    <g opacity="0.95">
                      <rect
                        x="-11"
                        y={-th / 2 + 14}
                        width="22"
                        height={th - 28}
                        rx="4"
                        fill={worldTheme.runnerColor}
                        opacity="0.72"
                      />
                      <circle cx="0" cy="2" r="7.5" fill={worldTheme.potDark} />
                      <circle cx="0" cy="0" r="7.5" fill={worldTheme.potRim} />
                      <circle cx="-3" cy="-3" r="3.4" fill={worldTheme.berryA} />
                      <circle cx="3" cy="0.5" r="2.8" fill={worldTheme.berryB} />
                      <circle cx="-1" cy="2.5" r="2.2" fill="#FFFDF7" />
                    </g>
                  )}

                  {/* Eating Dishes with Visual Food Consumption Progress */}
                  {party?.phase === 'EATING' &&
                    seatedList.map((cust, sIdx) => {
                      const seat = seats[sIdx];
                      if (!cust || !seat) return null;
                      return (
                        <ServedDishSVG
                          key={cust.id}
                          x={seat.dishX}
                          y={seat.dishY}
                          dishSeed={cust.avatarVariant + sIdx}
                          eatProgress={eatProgress}
                        />
                      );
                    })}

                  {/* Eating Dessert Plates with Consumption Progress */}
                  {party?.phase === 'EATING_DESSERT' &&
                    seatedList.map((cust, sIdx) => {
                      const seat = seats[sIdx];
                      if (!cust || !seat) return null;
                      return (
                        <DessertPlateSVG
                          key={cust.id}
                          x={seat.dishX}
                          y={seat.dishY}
                          scale={1.12}
                          eatProgress={eatProgress}
                        />
                      );
                    })}

                  {isDirty && (
                    <DirtyTableClutterSVG
                      isLarge={isLarge}
                      isCleaning={isBeingCleaned}
                      cleanProgress={cleanProgress}
                    />
                  )}

                  {/* READY TO ORDER: Lineless 2.5D Cloche Bell Speech Bubble */}
                  {party?.phase === 'READY_TO_ORDER' && party.orderStatus === 'WAITING_ORDER' && (
                    <g transform="translate(0, -6)">
                      <g className="animate-float-bubble">
                        <rect
                          x="-26"
                          y="-14"
                          width="52"
                          height="32"
                          rx="14"
                          fill={isSelectedTable ? '#B45309' : '#D5C3A6'}
                        />
                        <path
                          d="M -6 16 L 0 23 L 6 16 Z"
                          fill={isSelectedTable ? '#B45309' : '#D5C3A6'}
                        />
                        <rect
                          x="-26"
                          y="-17"
                          width="52"
                          height="32"
                          rx="14"
                          fill={isSelectedTable ? '#F7BA55' : '#FFFDF7'}
                        />
                        <path
                          d="M -6 14 L 0 21 L 6 14 Z"
                          fill={isSelectedTable ? '#F7BA55' : '#FFFDF7'}
                        />
                        <path d="M -9 2 A 9 7.5 0 0 1 9 2 Z" fill={isSelectedTable ? '#2A1824' : '#2E856E'} />
                        <circle cx="0" cy="-7" r="2.2" fill={isSelectedTable ? '#2A1824' : '#2E856E'} />
                        <rect
                          x="-11"
                          y="3"
                          width="22"
                          height="2.6"
                          rx="1.3"
                          fill={isSelectedTable ? '#2A1824' : '#2E856E'}
                        />
                      </g>
                    </g>
                  )}

                  {/* COOKING MODE: Lineless 2.5D Pot Icon + Table Number */}
                  {isCookingOrReady && party.orderStatus === 'COOKING' && (
                    <g transform="translate(0, -4)">
                      <rect x="-29" y="-12" width="58" height="30" rx="15" fill="#26141F" />
                      <rect x="-29" y="-15" width="58" height="29" rx="15" fill="#4B303D" />
                      <g transform="translate(-11, 2)">
                        <rect x="-7" y="-5" width="14" height="9" rx="3" fill="#F7BA55" />
                        <rect x="-9" y="-4" width="18" height="2" rx="1" fill="#FDE68A" />
                        <path d="M -3 -8 Q -4 -11 -2 -13" fill="none" stroke="#FFFDF7" strokeWidth="1.5" strokeLinecap="round" />
                        <path d="M 3 -8 Q 4 -11 2 -13" fill="none" stroke="#FFFDF7" strokeWidth="1.5" strokeLinecap="round" />
                      </g>
                      <circle cx="13" cy="0" r="10.5" fill="#F7BA55" />
                      <circle cx="13" cy="-0.5" r="9.5" fill="#2A1824" />
                      <text
                        x="13"
                        y="4"
                        textAnchor="middle"
                        fill="#FDE68A"
                        fontSize="12.5"
                        fontWeight="800"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {slot.tableNumber}
                      </text>
                    </g>
                  )}

                  {/* READY ON PASS: Lineless 2.5D Cloche + Table Number */}
                  {isCookingOrReady && party.orderStatus === 'READY_ON_PASS' && (
                    <g transform="translate(0, -6)">
                      <g className="animate-float-bubble">
                        <rect x="-31" y="-13" width="62" height="32" rx="16" fill="#166534" />
                        <rect x="-31" y="-16" width="62" height="32" rx="16" fill="#34D399" />
                        <g transform="translate(-12, 2)">
                          <path d="M -9 3 A 9 7.5 0 0 1 9 3 Z" fill="#064E3B" />
                          <circle cx="0" cy="-6" r="2" fill="#064E3B" />
                          <rect x="-11" y="4" width="22" height="2.4" rx="1.2" fill="#064E3B" />
                        </g>
                        <circle cx="14" cy="0" r="11" fill="#FFFDF7" />
                        <text
                          x="14"
                          y="4.2"
                          textAnchor="middle"
                          fill="#064E3B"
                          fontSize="13"
                          fontWeight="800"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {slot.tableNumber}
                        </text>
                      </g>
                    </g>
                  )}

                  {/* WAITING DESSERT: Pastel Cake Speech Bubble */}
                  {party?.phase === 'WAITING_DESSERT' && (
                    <g transform="translate(0, -6)">
                      <g className="animate-float-bubble">
                        <rect x="-26" y="-14" width="52" height="32" rx="14" fill="#BE185D" />
                        <path d="M -6 16 L 0 23 L 6 16 Z" fill="#BE185D" />
                        <rect x="-26" y="-17" width="52" height="32" rx="14" fill="#FDF2F8" />
                        <path d="M -6 14 L 0 21 L 6 14 Z" fill="#FDF2F8" />
                        <path d="M -9 4 L -7 -4 L 7 -4 L 9 4 Z" fill="#F59E0B" />
                        <ellipse cx="0" cy="-4" rx="7" ry="2.6" fill="#FDE68A" />
                        <circle cx="0" cy="-6.5" r="2.8" fill="#E11D48" />
                      </g>
                    </g>
                  )}

                  {/* TOURIST PHOTO REQUEST: Lineless 2.5D Camera Icon */}
                  {party?.photoPending && (
                    <g transform="translate(0, -38)">
                      <g className="animate-float-bubble">
                        <rect x="-18" y="-12" width="36" height="28" rx="14" fill="#0F766E" />
                        <rect x="-18" y="-15" width="36" height="28" rx="14" fill="#14B8A6" />
                        <rect x="-10" y="-6" width="20" height="13" rx="3.5" fill="#FFFDF7" />
                        <rect x="-5" y="-9" width="8" height="3.5" rx="1.5" fill="#FFFDF7" />
                        <circle cx="0" cy="0.5" r="4" fill="#0F766E" />
                        <circle cx="6.5" cy="-3" r="1.3" fill="#FACC15" />
                      </g>
                    </g>
                  )}

                  {/* FOOD CRITIC ROSETTE RIBBON SEAL */}
                  {party?.isCritic && !isCelebratingPayment && (
                    <CriticRosetteSVG x={0} y={-44} scale={1.04} />
                  )}

                  {/* HELD FOOD DELIVERY TARGET INDICATOR */}
                  {hasHeldTrayForTable && (
                    <g transform={`translate(0, ${-th / 2 - 22})`} pointerEvents="none">
                      <g className="animate-float-bubble">
                        <ellipse cx="0" cy="4" rx="16" ry="7" fill="#B45309" />
                        <ellipse cx="0" cy="1" rx="16" ry="7" fill="#FDE68A" />
                        <path d="M -8 1 L 0 9 L 8 1 Z" fill="#F59E0B" />
                      </g>
                    </g>
                  )}

                  {/* Angry Particles */}
                  {isAngry &&
                    party.phase !== 'EATING' &&
                    party.phase !== 'EATING_DESSERT' &&
                    !isCelebratingPayment && <AngryParticlesGroup x={0} y={-th / 2 - 8} />}

                  {/* 5-Heart Patience Bar */}
                  {party &&
                    party.phase !== 'EATING' &&
                    party.phase !== 'EATING_DESSERT' &&
                    !isCelebratingPayment && (
                      <PatienceHeartsBarSVG x={0} y={th / 2 + frontDepth + 14} hearts={party.hearts} />
                    )}
                </g>
              ),
            });
          });

          // 8. Visible 4-Directional Lineless Voxel Server Worker (Y-Depth Sorted)
          depthItems.push({
            key: 'server-worker',
            sortY: server.y + 24,
            node: (
              <ServerWorkerSVG
                key="server-worker"
                x={server.x}
                y={server.y}
                direction={server.direction}
                isMoving={
                  server.activeTask !== null && server.taskWaitSec <= 0 && server.waypoints.length > 0
                }
                heldTrays={server.heldTrays}
                isTakingPhoto={server.cameraFlashSec > 0}
                isCleaning={server.activeTask?.type === 'BUS' && server.taskWaitSec > 0}
                carryingDrink={server.carryingDrink}
                carryingDessert={server.carryingDessert}
              />
            ),
          });

          // 8b. Bottom-Center Packaging Table & Telephone Takeout Station (Shift 7+)
          if (displayedHasPhoneOrders) {
            const hasHeldToGo = server.heldTrays.some((t) => t.targetType === 'PACKAGING');
            const isDraggingToGo =
              dragState?.type === 'TRAY' && dragState.ticket.targetType === 'PACKAGING';
            const isSelectedToGo =
              selectedTrayId !== null &&
              passSlots.some((t) => t && t.id === selectedTrayId && t.targetType === 'PACKAGING');
            const isValidPackagingTarget = hasHeldToGo || isDraggingToGo || isSelectedToGo;
            const isHoveredPackagingTarget = isDraggingToGo && hoveredHit?.kind === 'PACKAGING';

            depthItems.push({
              key: 'packaging-station',
              sortY: FLOOR_COORDS.PACKAGING_Y + 26,
              node: (
                <PackagingTableSVG
                  key="packaging-station"
                  x={FLOOR_COORDS.PACKAGING_X}
                  y={FLOOR_COORDS.PACKAGING_Y}
                  worldTheme={worldTheme}
                  packagingSlot={packagingSlot}
                  isValidTarget={isValidPackagingTarget}
                  isHoveredTarget={isHoveredPackagingTarget}
                  highlightUnlock={didPhoneUnlock}
                  onClick={onClickPackagingTable}
                />
              ),
            });

            depthItems.push({
              key: 'phone-station',
              sortY: FLOOR_COORDS.PHONE_Y + 26,
              node: (
                <PhoneStationSVG
                  key="phone-station"
                  x={FLOOR_COORDS.PHONE_X}
                  y={FLOOR_COORDS.PHONE_Y}
                  worldTheme={worldTheme}
                  stage={activePhoneCall?.stage ?? null}
                  highlightUnlock={didPhoneUnlock}
                  onClick={onClickPhone}
                />
              ),
            });
          }

          depthItems.sort((a, b) => a.sortY - b.sortY);
          return depthItems.map((item) => item.node);
        })()}

        {/* 8c. Phone Caller Patience Hearts Bar */}
        {displayedHasPhoneOrders && activePhoneCall && (
          <PatienceHeartsBarSVG
            x={FLOOR_COORDS.PHONE_X}
            y={FLOOR_COORDS.PHONE_Y + 34}
            hearts={activePhoneCall.hearts}
            compact
          />
        )}

        {/* 6. LINELESS 2.5D CHECKMARK TICKS ON QUEUED DESTINATIONS */}
        {allQueuedTasks.length > 0 && (
          <g pointerEvents="none">
            {allQueuedTasks.map((task, idx) => {
              const coord = getTaskTickCoord(task);
              const isActive = idx === 0;
              return (
                <g key={`tick-${idx}`} transform={`translate(${coord.x}, ${coord.y})`}>
                  <circle cx="0" cy="2" r="12" fill={isActive ? '#166534' : '#B45309'} />
                  <circle cx="0" cy="0" r="12" fill={isActive ? '#34D399' : '#F7BA55'} />
                  <path
                    d="M -4.5 0 L -1.2 3.4 L 5 -3.6"
                    fill="none"
                    stroke={isActive ? '#FFFFFF' : '#2A1824'}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* 7. WAITING LINE PARTIES (6 Tightly Spaced Drag-Only Slots + Touch/Pointer Drag + Hover Wave) */}
        {waitingQueue.map((party, wIdx) => {
          const wy = floorPQ.waitingSlotY[wIdx] ?? 664;
          const isBeingDragged = dragState?.type === 'PARTY' && dragState.party.id === party.id;
          const isHoveredDrinkTarget =
            dragState?.type === 'DRINK' &&
            hoveredHit?.kind === 'WAITING' &&
            hoveredHit.party.id === party.id;
          const isAngry = party.hearts <= 1;

          const offsets = getWaitingClusterOffsets(party.customers.length);
          const hoveredIdxForParty =
            !dragState &&
            !isStartingPeriod &&
            hoveredWaitingMember?.partyId === party.id
              ? hoveredWaitingMember.memberIdx
              : null;

          return (
            <g
              key={party.id}
              transform={`translate(${FLOOR_COORDS.WAITING_X}, ${wy})`}
              opacity={isBeingDragged ? 0 : 1}
              pointerEvents={isBeingDragged ? 'none' : undefined}
              onClick={(e) => e.stopPropagation()}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'touch') {
                  setHoveredWaitingMember((prev) => (prev?.partyId === party.id ? null : prev));
                }
              }}
              onPointerDown={(e) => startPartyPointerDown(e, party)}
              className="cursor-grab active:cursor-grabbing"
            >
              {isHoveredDrinkTarget && (
                <ellipse
                  cx="0"
                  cy="20"
                  rx="80"
                  ry="20"
                  fill="#38BDF8"
                  fillOpacity="0.34"
                />
              )}

              {party.isCritic && <CriticRosetteSVG x={0} y={-48} scale={0.9} />}

              <WaitingPartyFrontClusterSVG
                party={party}
                isAngry={isAngry}
                hoveredMemberIdx={hoveredIdxForParty}
              />

              <PatienceHeartsBarSVG x={0} y={35} hearts={party.hearts} compact />

              {/* Expanded, non-overlapping per-customer pointer hit zones */}
              {party.customers.map((cust, cIdx) => {
                const count = party.customers.length;
                const xStart =
                  cIdx === 0 ? -86 : (offsets[cIdx - 1].dx + offsets[cIdx].dx) / 2;
                const xEnd =
                  cIdx === count - 1 ? 86 : (offsets[cIdx].dx + offsets[cIdx + 1].dx) / 2;
                return (
                  <rect
                    key={`hit-${cust.id}`}
                    x={xStart}
                    y={-47}
                    width={Math.max(12, xEnd - xStart)}
                    height={93}
                    fill="transparent"
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch' && !dragState && !isStartingPeriod) {
                        setHoveredWaitingMember({ partyId: party.id, memberIdx: cIdx });
                      }
                    }}
                    onPointerMove={(e) => {
                      if (e.pointerType !== 'touch' && !dragState && !isStartingPeriod) {
                        setHoveredWaitingMember((prev) =>
                          prev?.partyId === party.id && prev.memberIdx === cIdx
                            ? prev
                            : { partyId: party.id, memberIdx: cIdx }
                        );
                      }
                    }}
                  />
                );
              })}
            </g>
          );
        })}

        {/* 9. TEMPORARY LINELESS 2.5D ACTION CHAIN & COMBO PAYMENT BADGE */}
        {actionChain.type && actionChain.count >= 2 && actionChain.visibleSec > 0 && (
          <g
            transform="translate(260, 108)"
            pointerEvents="none"
            style={{ opacity: Math.min(1, actionChain.visibleSec / 0.45) }}
          >
            <rect x="0" y="-18" width="166" height="44" rx="22" fill="#180D14" />
            <rect x="0" y="-22" width="166" height="44" rx="22" fill="#4B303D" />
            {actionChain.type === 'ORDER' && (
              <g transform="translate(24, 0)">
                <rect x="-7" y="-9" width="14" height="18" rx="2.5" fill="#FFFDF7" />
                <rect x="-4" y="-4" width="8" height="2" rx="1" fill="#8D4B28" />
                <rect x="-4" y="1" width="8" height="2" rx="1" fill="#8D4B28" />
              </g>
            )}
            {actionChain.type === 'SERVE' && (
              <g transform="translate(24, 3)">
                <path d="M -9 2 A 9 7.5 0 0 1 9 2 Z" fill="#34D399" />
                <circle cx="0" cy="-7" r="2" fill="#34D399" />
                <rect x="-11" y="3" width="22" height="2.4" rx="1.2" fill="#34D399" />
              </g>
            )}
            {actionChain.type === 'BUS' && (
              <g transform="translate(24, 0)">
                <rect x="-8" y="-5" width="16" height="10" rx="3" fill="#FACC15" />
                <rect x="-8" y="1" width="16" height="4" rx="1.5" fill="#16A34A" />
              </g>
            )}
            <text
              x="98"
              y="7"
              textAnchor="middle"
              fill="#FDE68A"
              fontSize="20"
              fontWeight="900"
              fontFamily="JetBrains Mono, monospace"
            >
              ×{actionChain.count} +${30 * actionChain.count}
            </text>
          </g>
        )}

        {/* 10. DRAGGED ITEM GHOST LAYER */}
        {dragState?.type === 'PARTY' && dragState.hoveredTableIdx === null && (
          <g transform={`translate(${dragState.svgX}, ${dragState.svgY})`} pointerEvents="none">
            <WaitingPartyFrontClusterSVG
              party={dragState.party}
              isAngry={dragState.party.hearts <= 1}
            />
          </g>
        )}
        {dragState?.type === 'DRINK' && (
          <g transform={`translate(${dragState.svgX}, ${dragState.svgY})`} pointerEvents="none">
            <ChilledDrinkSVG x={0} y={0} scale={1.35} />
          </g>
        )}
        {dragState?.type === 'DESSERT' && (
          <g transform={`translate(${dragState.svgX}, ${dragState.svgY})`} pointerEvents="none">
            <DessertPlateSVG x={0} y={0} scale={1.45} />
          </g>
        )}
        {dragState?.type === 'TRAY' && (
          <g transform={`translate(${dragState.svgX}, ${dragState.svgY})`} pointerEvents="none">
            <ellipse
              cx="0"
              cy="2.5"
              rx="22"
              ry="14"
              fill={
                dragState.ticket.targetType === 'PACKAGING'
                  ? '#0F766E'
                  : BISTRO_COLOR_THEMES[dragState.ticket.colorId].trimHex
              }
            />
            <ellipse cx="0" cy="0" rx="22" ry="14" fill="#FFFDF7" />
            <text
              x="0"
              y="4.5"
              textAnchor="middle"
              fill="#2A1824"
              fontSize="13"
              fontWeight="800"
              fontFamily="JetBrains Mono, monospace"
            >
              {dragState.ticket.targetType === 'PACKAGING' || dragState.ticket.tableNumber === 0
                ? 'TO'
                : dragState.ticket.tableNumber}
            </text>
          </g>
        )}

        {/* 11. UNIFIED 60FPS FLOATING TIP / REWARD / ALERT POPUPS */}
        {!showingPrevLayout && <FloatingTipPopupLayerSVG popups={floatingPopups} />}

        {/* SUBTLE COOL UNPOWERED AMBIENT TINT INSIDE FLASHLIGHT BEAM */}
        {electricityOutage && (
          <rect
            x="0"
            y="0"
            width="1440"
            height="820"
            fill="#070A18"
            fillOpacity="0.18"
            pointerEvents="none"
          />
        )}

        {/* ELECTRICITY BREAKER PANEL ON BOTTOM-RIGHT WALL (Level 5+) */}
        {displayedHasElectricityPanel && (
          <g
            transform={`translate(${FLOOR_COORDS.PANEL_X}, ${FLOOR_COORDS.PANEL_Y})`}
            onClick={(e) => {
              e.stopPropagation();
              if (!isStartingPeriod) onClickElectricityPanel?.();
            }}
            className={!isStartingPeriod ? 'cursor-pointer' : ''}
          >
            <rect x="-48" y="-92" width="90" height="130" rx="14" fill="transparent" />
            {didPanelUnlock && (
              <rect
                x="-32"
                y="-56"
                width="56"
                height="76"
                rx="14"
                fill="#FDE047"
                fillOpacity="0.28"
                stroke="#FDE047"
                strokeWidth="3.2"
                pointerEvents="none"
              />
            )}
            {/* Copper Wall Conduit Pipes */}
            <rect x="-6" y="-82" width="6" height="40" rx="3" fill="#B45309" />
            <rect x="-5" y="-82" width="2.2" height="40" rx="1.1" fill="#FDE68A" fillOpacity="0.45" />
            <rect x="-6" y="6" width="6" height="28" rx="3" fill="#B45309" />

            {/* Cast-Bronze & Slate Breaker Enclosure */}
            <rect x="-25" y="-44" width="42" height="58" rx="8" fill="#1E293B" />
            <rect x="-25" y="-48" width="42" height="56" rx="8" fill="#475569" />
            <rect x="-19" y="-41" width="30" height="42" rx="5" fill="#334155" />
            {/* Side Brass Piano Hinges & Handle Latch */}
            <rect x="14" y="-36" width="4" height="10" rx="1.5" fill="#F7BA55" />
            <rect x="14" y="-16" width="4" height="10" rx="1.5" fill="#F7BA55" />
            <rect x="-23" y="-23" width="3.5" height="12" rx="1.5" fill="#FDE68A" />

            {/* Recessed Jewel Indicator Light */}
            <circle cx="-4" cy="-31" r="5.4" fill="#1E141C" />
            <circle
              cx="-4"
              cy="-31.4"
              r="4"
              fill={electricityOutage ? '#F43F5E' : '#34D399'}
            />
            <circle cx="-5.2" cy="-32.6" r="1.4" fill="#FFFDF7" fillOpacity="0.7" />

            {/* Copper Lightning Plate Emblem */}
            <path
              d="M -2 -22 L -10 -10 L -3 -10 L -6 1 L 4 -12 L -3 -12 Z"
              fill={electricityOutage ? '#FACC15' : '#94A3B8'}
            />

            {/* Animated Electrical Spark Arcs When Tripped (Lineless Shield) */}
            {electricityOutage && (
              <g pointerEvents="none">
                <path
                  d="M -30 -28 L -38 -20 L -31 -16 L -40 -6"
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-spark-flicker"
                />
                <g transform="translate(-14, -56)" className="animate-spark-flicker">
                  <rect x="-15" y="-12" width="30" height="26" rx="11" fill="#991B1B" />
                  <rect x="-15" y="-15" width="30" height="26" rx="11" fill="#FACC15" />
                  <path
                    d="M 1 -10 L -5 -1 L 0 -1 L -2 7 L 6 -3 L 1 -3 Z"
                    fill="#991B1B"
                  />
                </g>
              </g>
            )}
          </g>
        )}

        {/* Soft Ambient Vignette Overlay (Non-interactive) */}
        <rect
          x="0"
          y="0"
          width="1440"
          height="820"
          fill="url(#roomVignette)"
          pointerEvents="none"
        />
      </svg>
    </div>
  );
};
