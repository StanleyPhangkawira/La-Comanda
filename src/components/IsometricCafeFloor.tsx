/**
 * LEGACY / FROZEN — Classic 2D Renderer (RETIRED)
 * Active development targets 3D Hybrid mode (`World1Hybrid3DFloor.tsx`).
 * Retained solely for legacy viewing/compatibility — do NOT update for new features
 * or visual QOL unless the user explicitly asks to update Classic 2D.
 */
import React, { useRef, useLayoutEffect, useCallback, useMemo } from 'react';
import type { PanelScreenAnchor } from './PowerOutageOverlay';
import {
  ActivePhoneCall,
  ChainActionType,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  FloorTapRing,
  PackagingOrderState,
  PatioWeatherState,
  QuizComboBurst,
  SeatedCustomer,
  ServerWorkerState,
  TableSlot,
} from '../types/game';
import { LevelFloorDiffSummary } from '../engine/tableProgression';
import { FloatingTipPopup, SmokePuffParticle } from '../engine/floatingPopups';
import { getWorldTheme } from '../data/worldThemes';
import {
  BistroEntranceDoorSVG,
  DiningFloorArtSVG,
  HostCarpetArtSVG,
  HostLecternSVG,
  WorldWindowArtSVG,
} from './WorldDecorSVGs';
import {
  DINING_FLOOR_TILES,
  DrinkTarget,
  FLOOR_COORDS,
  FloorRoomSize,
  getFloorPodiumAndQueueCoords,
  getFloorRoomLayoutCoords,
  getSeatOffsetsForCapacity,
  getWaitingClusterOffsets,
} from './floor/floorCoords';
import { BistroSuitEmblemSVG } from './floor/FloorSharedWidgetsSVGs';
import { KitchenZoneLayerSVG } from './floor/KitchenZoneLayerSVG';
import { DiningTablesLayerSVG } from './floor/DiningTablesLayerSVG';
import { WaitingAndOverlayLayerSVG } from './floor/WaitingAndOverlayLayerSVG';
import { FloorSharedSvgDefs } from './floor/FloorSharedSvgDefs';
import { computeFloorUpgradeVisualFlags } from './floor/floorUpgradeVisualFlags';
import { useFloorDragController } from '../hooks/useFloorDragController';

export type { DrinkTarget, FloorRoomSize };
export {
  FLOOR_COORDS,
  getFloorPodiumAndQueueCoords,
  getFloorRoomLayoutCoords,
  getSeatOffsetsForCapacity,
  getWaitingClusterOffsets,
  BistroSuitEmblemSVG,
};

export interface BistroFloorProps {
  worldNumber?: number;
  overrideWorldTheme?: import('../data/worldThemes').WorldThemePalette;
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
  quizComboBurst?: QuizComboBurst | null;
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
  hasTapasStand?: boolean;
  isTapasArmed?: boolean;
  onToggleTapasArmed?: () => void;
  onClickTapasStation?: () => void;
  onGiveTapas?: (slotIndex: number) => void;
  hasVinylPlayer?: boolean;
  vinylUsesRemaining?: number;
  vinylActiveSec?: number;
  vinylCooldownSec?: number;
  onUseVinyl?: () => void;
  hasIndoorPatio?: boolean;
  patioWeather?: PatioWeatherState;
  awningExtendedSec?: number;
  awningCooldownSec?: number;
  onUseAwning?: () => void;
  stylistAvailable?: boolean;
  isStylistArmed?: boolean;
  onToggleStylistArmed?: () => void;
  onAssignStylist?: (slotIndex: number) => void;
  hasElectricityPanel?: boolean;
  electricityOutage?: boolean;
  onClickElectricityPanel?: () => void;
  onPanelAnchorChange?: (anchor: PanelScreenAnchor | null) => void;
  hasPhoneOrders?: boolean;
  activePhoneCall?: ActivePhoneCall | null;
  packagingSlot?: PackagingOrderState | null;
  floatingPopups: FloatingTipPopup[];
  smokePuffs?: SmokePuffParticle[];
  floorTapRing: FloorTapRing | null;
  onClickPhone?: () => void;
  onClickPackagingTable?: () => void;
  onDragServePackaging?: (ticketId: string) => void;
  startingPeriodSec?: number;
  floorDiff?: LevelFloorDiffSummary | null;
  onSkipStartingPeriod?: () => void;
  isMobileLayout?: boolean;
}

export const IsometricCafeFloor: React.FC<BistroFloorProps> = ({
  worldNumber = 1,
  overrideWorldTheme,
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
  quizComboBurst = null,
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
  hasTapasStand = false,
  isTapasArmed = false,
  onToggleTapasArmed,
  onClickTapasStation,
  onGiveTapas,
  hasVinylPlayer = false,
  vinylUsesRemaining = 2,
  vinylActiveSec = 0,
  vinylCooldownSec = 0,
  onUseVinyl,
  stylistAvailable = false,
  isStylistArmed = false,
  onToggleStylistArmed,
  onAssignStylist,
  hasElectricityPanel = false,
  electricityOutage = false,
  onClickElectricityPanel,
  onPanelAnchorChange,
  hasPhoneOrders = false,
  activePhoneCall = null,
  packagingSlot = null,
  floatingPopups,
  smokePuffs = [],
  floorTapRing,
  onClickPhone,
  onClickPackagingTable,
  onDragServePackaging,
  startingPeriodSec = 0,
  floorDiff = null,
  onSkipStartingPeriod,
  isMobileLayout = false,
}) => {
  const floorPQ = useMemo(
    () => getFloorPodiumAndQueueCoords(isMobileLayout),
    [isMobileLayout]
  );
  const worldTheme = overrideWorldTheme ?? getWorldTheme(worldNumber);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const suppressNextSvgClickRef = useRef(false);
  const isStartingPeriod = startingPeriodSec > 0;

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

  const packagingHit = useMemo(
    () => ({
      x: FLOOR_COORDS.PACKAGING_X,
      y: FLOOR_COORDS.PACKAGING_Y,
      halfW: 78,
      halfH: 52,
    }),
    []
  );
  const waitingHit = useMemo(
    () => ({
      x: FLOOR_COORDS.WAITING_X,
      slotY: floorPQ.waitingSlotY,
      halfW: 86,
      halfH: 47,
    }),
    [floorPQ.waitingSlotY]
  );

  const {
    dragState,
    dragStateRef,
    pendingDragRef,
    hoveredHit,
    hoveredWaitingMember,
    setHoveredWaitingMember,
    hoverSeatSparkles,
    wrongTableHints,
    handlePointerMoveEvent,
    handlePointerEndEvent,
    startPartyPointerDown,
    startDrinkPointerDown,
    startTrayPointerDown,
    startDessertPointerDown,
    startTapasPointerDown,
    startStylistPointerDown,
  } = useFloorDragController({
    svgRef,
    suppressNextSvgClickRef,
    clientToFloorCoords: clientToSvgCoords,
    packagingHit,
    waitingHit,
    cancelDragWhen: electricityOutage,
    isStartingPeriod,
    electricityOutage,
    slots,
    waitingQueue,
    hasPhoneOrders,
    hasDrinkCooler,
    coolerReady,
    isDrinkArmed,
    hasDessertStand,
    hasTapasStand,
    stylistAvailable,
    selectedTrayId,
    onSeatPartyImmediate,
    onSelectReadyTray,
    onToggleDrinkArmed,
    onClickCoolerStation,
    onGiveDrink,
    onToggleDessertArmed,
    onClickDessertStation,
    onGiveDessert,
    onToggleTapasArmed,
    onClickTapasStation,
    onGiveTapas,
    onToggleStylistArmed,
    onAssignStylist,
    onDragServeTray,
    onDragServePackaging,
  });

  const isChefCooking = chef.state === 'COOKING' && !electricityOutage;
  const isChefWalking = chef.state === 'WALKING_TO_PASS' || chef.state === 'WALKING_TO_STOVE';

  const {
    isOldStartingPhase,
    showingPrevLayout,
    displaySlots,
    isCarpetUpgraded,
    isFurnitureUpgraded,
    isDecorUpgraded,
    isFloorUpgraded,
    displayedHasPodium,
    displayedHasVinylPlayer,
    displayedHasTapasStand,
    displayedHasElectricityPanel,
    displayedHasPhoneOrders,
    didCarpetUpgrade,
    didFurnitureUpgrade,
    didDecorUpgrade,
    didFloorUpgrade,
    didPodiumUnlock,
    didVinylUnlock,
    didStylistUnlock,
    didTapasUnlock,
    didPanelUnlock,
    didPhoneUnlock,
    effectiveStylistAvailable,
  } = computeFloorUpgradeVisualFlags({
    isStartingPeriod,
    startingPeriodSec,
    slots,
    floorDiff,
    levelNumber,
    hasPodium,
    hasVinylPlayer,
    hasTapasStand,
    hasElectricityPanel,
    hasPhoneOrders,
    stylistAvailable,
  });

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
        <FloorSharedSvgDefs
          variant="CLASSIC"
          skyTop={worldTheme.skyTop}
          skyBottom={worldTheme.skyBottom}
        />

        {/* 1. LINELESS 2.5D PERSPECTIVE WALLS & AMBIENT ROOM FRAME */}
        <rect x="0" y="0" width="1440" height="820" fill={worldTheme.stageBg} />
        <polygon points="24,6 1416,6 1436,808 4,808" fill={worldTheme.wallOuterRim} />
        <polygon points="31,14 1409,14 1428,798 12,798" fill={worldTheme.wallBg} />
        <polygon points="35,64 1405,64 1409,75 31,75" fill={worldTheme.wainscoting} />

        {/* 2. PERSPECTIVE 2.5D DINING FLOOR */}
        <g clipPath="url(#diningFloorClip)">
          <rect x="0" y="70" width="1200" height="740" fill={worldTheme.floorBase} />
          <DiningFloorArtSVG
            worldTheme={worldTheme}
            isFloorUpgraded={isFloorUpgraded}
            perspectiveTiles={DINING_FLOOR_TILES}
            highlightUpgrade={didFloorUpgrade}
          />
          <g fill={worldTheme.pebbleColor} fillOpacity="0.22" pointerEvents="none">
            <circle cx="318" cy="182" r="3" />
            <circle cx="326" cy="186" r="1.8" />
            <circle cx="672" cy="402" r="3.2" />
            <circle cx="680" cy="396" r="1.8" />
            <circle cx="942" cy="642" r="3" />
            <circle cx="934" cy="648" r="2" />
            <circle cx="486" cy="708" r="2.8" />
          </g>
          <rect x="0" y="70" width="1200" height="740" fill="url(#diningAmbientLight)" pointerEvents="none" />
          <polygon points="37,74 1142,74 1143,102 36,102" fill="url(#wallTopShadowGrad)" />
          <polygon points="37,74 68,74 47,798 16,798" fill="url(#wallLeftShadowGrad)" />
        </g>

        {/* Back Wall Windows Styled per World */}
        {[285, 580, 875].map((wx, idx) => (
          <g key={idx}>
            <WorldWindowArtSVG
              wx={wx}
              worldTheme={worldTheme}
              isDecorUpgraded={isDecorUpgraded}
              highlightUpgrade={didDecorUpgrade}
            />
            <polygon
              points={`${wx + 6},74 ${wx + 164},74 ${wx + 420},410 ${wx + 210},410`}
              fill="url(#windowSunbeamGrad)"
              clipPath="url(#diningFloorClip)"
              pointerEvents="none"
            />
          </g>
        ))}

        {/* Lower Pickup Window Sunbeams (Level 7+) */}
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

        {/* Lineless Wall Brass Sconces & Decorative Wall Plates */}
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

        <HostCarpetArtSVG
          worldTheme={worldTheme}
          isCarpetUpgraded={isCarpetUpgraded}
          highlightUpgrade={didCarpetUpgrade}
        />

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

        <KitchenZoneLayerSVG
          worldTheme={worldTheme}
          chef={chef}
          passSlots={passSlots}
          selectedTrayId={selectedTrayId}
          dragState={dragState}
          electricityOutage={electricityOutage}
          isStartingPeriod={isStartingPeriod}
          isChefCooking={isChefCooking}
          isChefWalking={isChefWalking}
          hasDrinkCooler={hasDrinkCooler}
          isDrinkArmed={isDrinkArmed}
          coolerReady={coolerReady}
          coolerCooldownProgress={coolerCooldownProgress}
          hasDessertStand={hasDessertStand}
          isDessertArmed={isDessertArmed}
          hasTapasStand={displayedHasTapasStand}
          isTapasArmed={isTapasArmed}
          didTapasUnlock={didTapasUnlock}
          onClickPassSlot={onClickPassSlot}
          onClickCoolerStation={onClickCoolerStation}
          startTrayPointerDown={startTrayPointerDown}
          startDrinkPointerDown={startDrinkPointerDown}
          startDessertPointerDown={startDessertPointerDown}
          startTapasPointerDown={startTapasPointerDown}
        />

        <DiningTablesLayerSVG
          worldTheme={worldTheme}
          displaySlots={displaySlots}
          slots={slots}
          waitingQueue={waitingQueue}
          waitingSlotY={floorPQ.waitingSlotY}
          podiumX={floorPQ.podiumX}
          podiumY={floorPQ.podiumY}
          server={server}
          passSlots={passSlots}
          selectedSlotIndex={selectedSlotIndex}
          selectedTrayId={selectedTrayId}
          dragState={dragState}
          hoveredHit={hoveredHit}
          isDrinkArmed={isDrinkArmed}
          isDessertArmed={isDessertArmed}
          isTapasArmed={isTapasArmed}
          isStylistArmed={isStylistArmed}
          isStartingPeriod={isStartingPeriod}
          isOldStartingPhase={isOldStartingPhase}
          showingPrevLayout={showingPrevLayout}
          floorDiff={floorDiff}
          isFurnitureUpgraded={isFurnitureUpgraded}
          didFurnitureUpgrade={didFurnitureUpgrade}
          isDecorUpgraded={isDecorUpgraded}
          didDecorUpgrade={didDecorUpgrade}
          displayedHasPhoneOrders={displayedHasPhoneOrders}
          didPhoneUnlock={didPhoneUnlock}
          displayedHasVinylPlayer={displayedHasVinylPlayer}
          didVinylUnlock={didVinylUnlock}
          vinylUsesRemaining={vinylUsesRemaining}
          vinylActiveSec={vinylActiveSec}
          vinylCooldownSec={vinylCooldownSec}
          onUseVinyl={onUseVinyl}
          activePhoneCall={activePhoneCall}
          packagingSlot={packagingSlot}
          onClickTable={onClickTable}
          onClickPhone={onClickPhone}
          onClickPackagingTable={onClickPackagingTable}
        />

        <WaitingAndOverlayLayerSVG
          displaySlots={displaySlots}
          waitingQueue={waitingQueue}
          waitingSlotY={floorPQ.waitingSlotY}
          server={server}
          dragState={dragState}
          hoveredHit={hoveredHit}
          isStartingPeriod={isStartingPeriod}
          showingPrevLayout={showingPrevLayout}
          hoveredWaitingMember={hoveredWaitingMember}
          setHoveredWaitingMember={setHoveredWaitingMember}
          startPartyPointerDown={startPartyPointerDown}
          actionChain={actionChain}
          quizComboBurst={quizComboBurst}
          hoverSeatSparkles={hoverSeatSparkles}
          wrongTableHints={wrongTableHints}
          smokePuffs={smokePuffs}
          floatingPopups={floatingPopups}
          electricityOutage={electricityOutage}
          displayedHasElectricityPanel={displayedHasElectricityPanel}
          didPanelUnlock={didPanelUnlock}
          stylistAvailable={effectiveStylistAvailable}
          isStylistArmed={isStylistArmed}
          didStylistUnlock={didStylistUnlock}
          startStylistPointerDown={startStylistPointerDown}
          onClickElectricityPanel={onClickElectricityPanel}
        />
      </svg>
    </div>
  );
};
