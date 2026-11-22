import React from 'react';
import {
  ActivePhoneCall,
  ChefWorkerState,
  CookingTicket,
  PackagingOrderState,
  PatioWeatherState,
  ServerDirection,
} from '../../../types/game';
import { WorldThemePalette } from '../../../data/worldThemes';
import { DioramaRoomSize } from '../dioramaPerspective';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { DragState } from '../../floor/floorCoords';
import { buildDioramaStaticGeo } from './dioramaStationCoords';
import { DioramaKitchenZoneSVG } from './DioramaKitchenZoneSVG';
import {
  DioramaBreakerPanelSVG,
  DioramaDoorAndPodiumSVG,
} from './DioramaFrontStationsSVG';
import { Diorama3DStationStatusSVG } from './Diorama3DStationStatusSVG';
import { DioramaPatioWeatherOverlaySVG } from './DioramaPatioWeatherOverlaySVG';

export interface DioramaStationHitboxesSVGProps {
  staticGeo: ReturnType<typeof buildDioramaStaticGeo>;
  roomSize: DioramaRoomSize;
  worldTheme: WorldThemePalette;
  hideRoomShell: boolean;
  hideShadows: boolean;
  hide3DProps: boolean;
  hideActors: boolean;
  hideSvgPeople: boolean;
  hideHighFreqInScene?: boolean;
  aiScreenshotMode: boolean;
  isStartingPeriod: boolean;
  tableEditorMode: boolean;
  playtestMode: boolean;
  isBaseGameInteractive: boolean;
  doorOpenFlag: boolean;
  showPodium: boolean;
  podiumReady: boolean;
  podiumCooldownProgress: number;
  podiumActiveSec: number;
  didPodiumUnlock: boolean;
  chef?: ChefWorkerState;
  passSlots: Array<CookingTicket | null>;
  selectedTrayId: string | null;
  dragState: DragState | null;
  electricityOutage: boolean;
  showCooler: boolean;
  coolerReady: boolean;
  coolerCooldownProgress: number;
  isDrinkArmed: boolean;
  showDessert: boolean;
  isDessertArmed: boolean;
  showTapas: boolean;
  isTapasArmed: boolean;
  didTapasUnlock: boolean;
  showVinyl: boolean;
  vinylUsesRemaining: number;
  vinylActiveSec: number;
  vinylCooldownSec: number;
  showPhone: boolean;
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  isValidPackagingTarget: boolean;
  showPanel: boolean;
  didPanelUnlock: boolean;
  hasIndoorPatio: boolean;
  patioWeather: PatioWeatherState;
  awningExtendedSec: number;
  awningCooldownSec: number;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  startTrayPointerDown?: (e: React.PointerEvent, ticket: CookingTicket) => void;
  startDrinkPointerDown?: (e: React.PointerEvent) => void;
  startDessertPointerDown?: (e: React.PointerEvent) => void;
  startTapasPointerDown?: (e: React.PointerEvent) => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
  onClickPodium?: () => void;
  onClickPassSlot?: (passIdx: number, ticket: CookingTicket | null) => void;
  onClickCooler?: () => void;
  onClickDessert?: () => void;
  onClickTapas?: () => void;
  onClickAwning?: () => void;
  onClickBreakerPanel?: () => void;
}

export const DioramaStationTopHitboxesSVG: React.FC<DioramaStationHitboxesSVGProps> = (props) => {
  const {
    staticGeo,
    roomSize,
    worldTheme,
    hideRoomShell,
    hideShadows,
    hide3DProps,
    hideActors,
    hideSvgPeople,
    aiScreenshotMode,
    isStartingPeriod,
    tableEditorMode,
    playtestMode,
    isBaseGameInteractive,
    doorOpenFlag,
    showPodium,
    podiumReady,
    podiumCooldownProgress,
    podiumActiveSec,
    didPodiumUnlock,
    chef,
    passSlots,
    selectedTrayId,
    dragState,
    electricityOutage,
    showCooler,
    coolerReady,
    coolerCooldownProgress,
    isDrinkArmed,
    showDessert,
    isDessertArmed,
    showTapas,
    isTapasArmed,
    didTapasUnlock,
    onEditorTargetPointerDown,
    startTrayPointerDown,
    startDrinkPointerDown,
    startDessertPointerDown,
    startTapasPointerDown,
    onSelectWalkTarget,
    onClickPodium,
    onClickPassSlot,
    onClickCooler,
    onClickDessert,
    onClickTapas,
  } = props;

  return (
    <>
      <DioramaDoorAndPodiumSVG
        staticGeo={staticGeo}
        worldTheme={worldTheme}
        hideRoomShell={hideRoomShell}
        hideShadows={hideShadows}
        hide3DProps={hide3DProps}
        aiScreenshotMode={aiScreenshotMode}
        isStartingPeriod={isStartingPeriod}
        tableEditorMode={tableEditorMode}
        doorOpenFlag={doorOpenFlag}
        showPodium={showPodium}
        podiumReady={podiumReady}
        podiumCooldownProgress={podiumCooldownProgress}
        podiumActiveSec={podiumActiveSec}
        didPodiumUnlock={didPodiumUnlock}
        onEditorTargetPointerDown={onEditorTargetPointerDown}
        onClickPodium={onClickPodium}
        onSelectWalkTarget={onSelectWalkTarget}
      />
      <DioramaKitchenZoneSVG
        staticGeo={staticGeo}
        roomSize={roomSize}
        worldTheme={worldTheme}
        chef={chef}
        passSlots={passSlots}
        selectedTrayId={selectedTrayId}
        dragState={dragState}
        electricityOutage={electricityOutage}
        isStartingPeriod={isStartingPeriod}
        aiScreenshotMode={aiScreenshotMode}
        hideActors={hideActors}
        hideShadows={hideShadows}
        hide3DProps={hide3DProps}
        hideSvgPeople={hideSvgPeople}
        tableEditorMode={tableEditorMode}
        playtestMode={playtestMode}
        isBaseGameInteractive={isBaseGameInteractive}
        showCooler={showCooler}
        coolerReady={coolerReady}
        coolerCooldownProgress={coolerCooldownProgress}
        isDrinkArmed={isDrinkArmed}
        showDessert={showDessert}
        isDessertArmed={isDessertArmed}
        showTapas={showTapas}
        isTapasArmed={isTapasArmed}
        didTapasUnlock={didTapasUnlock}
        onEditorTargetPointerDown={onEditorTargetPointerDown}
        startTrayPointerDown={startTrayPointerDown}
        startDrinkPointerDown={startDrinkPointerDown}
        startDessertPointerDown={startDessertPointerDown}
        startTapasPointerDown={startTapasPointerDown}
        onSelectWalkTarget={onSelectWalkTarget}
        onClickPassSlot={onClickPassSlot}
        onClickCooler={onClickCooler}
        onClickDessert={onClickDessert}
        onClickTapas={onClickTapas}
      />
    </>
  );
};

export const DioramaStationStatusHitboxesSVG: React.FC<DioramaStationHitboxesSVGProps> = (props) => {
  const {
    staticGeo,
    roomSize,
    hide3DProps,
    hideShadows,
    hideHighFreqInScene = false,
    aiScreenshotMode,
    tableEditorMode,
    isBaseGameInteractive,
    isStartingPeriod,
    showCooler,
    coolerReady,
    coolerCooldownProgress,
    isDrinkArmed,
    showPodium,
    podiumReady,
    podiumCooldownProgress,
    podiumActiveSec,
    showVinyl,
    vinylUsesRemaining,
    vinylActiveSec,
    vinylCooldownSec,
    showPhone,
    activePhoneCall,
    packagingSlot,
    isValidPackagingTarget,
    dragState,
    hasIndoorPatio,
    patioWeather,
    awningExtendedSec,
    awningCooldownSec,
    showPanel,
    electricityOutage,
    didPanelUnlock,
    onClickAwning,
    onEditorTargetPointerDown,
    onClickBreakerPanel,
  } = props;

  const { coords, panelPt } = staticGeo;

  return (
    <>
      {!hideHighFreqInScene && hide3DProps && !aiScreenshotMode && !tableEditorMode && (
        <Diorama3DStationStatusSVG
          roomSize={roomSize}
          hasDrinkCooler={showCooler}
          coolerReady={coolerReady}
          coolerCooldownProgress={coolerCooldownProgress}
          isDrinkArmed={isDrinkArmed}
          hasPodium={showPodium}
          podiumReady={podiumReady}
          podiumCooldownProgress={podiumCooldownProgress}
          podiumActiveSec={podiumActiveSec}
          hasVinylPlayer={showVinyl}
          vinylUsesRemaining={vinylUsesRemaining}
          vinylActiveSec={vinylActiveSec}
          vinylCooldownSec={vinylCooldownSec}
          hasPhoneOrders={showPhone}
          activePhoneCall={activePhoneCall}
          packagingSlot={packagingSlot}
          isValidPackagingTarget={isValidPackagingTarget}
          isDraggingDrink={dragState?.type === 'DRINK'}
        />
      )}
      {!hideHighFreqInScene && hasIndoorPatio && (
        <DioramaPatioWeatherOverlaySVG
          roomSize={roomSize}
          hasIndoorPatio={hasIndoorPatio}
          patioWeather={patioWeather}
          awningExtendedSec={awningExtendedSec}
          awningCooldownSec={awningCooldownSec}
          isStartingPeriod={isStartingPeriod}
          aiScreenshotMode={aiScreenshotMode}
          tableEditorMode={tableEditorMode}
          onClickAwning={onClickAwning}
        />
      )}
      <DioramaBreakerPanelSVG
        panelPt={panelPt}
        panelX={coords.panelX}
        panelY={coords.panelY}
        showPanel={showPanel}
        hideShadows={hideShadows}
        hide3DProps={hide3DProps}
        aiScreenshotMode={aiScreenshotMode}
        isBaseGameInteractive={isBaseGameInteractive}
        isStartingPeriod={isStartingPeriod}
        tableEditorMode={tableEditorMode}
        electricityOutage={electricityOutage}
        didPanelUnlock={didPanelUnlock}
        onEditorTargetPointerDown={onEditorTargetPointerDown}
        onClickBreakerPanel={onClickBreakerPanel}
      />
    </>
  );
};
