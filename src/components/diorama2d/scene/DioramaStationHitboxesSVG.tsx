import React from 'react';
import {
  ActivePhoneCall,
  CookingTicket,
  PackagingOrderState,
  PatioWeatherState,
  ServerDirection,
} from '../../../types/game';
import { DioramaRoomSize } from '../dioramaPerspective';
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
  hideHighFreqInScene?: boolean;
  isStartingPeriod: boolean;
  isBaseGameInteractive: boolean;
  showPodium: boolean;
  podiumReady: boolean;
  podiumCooldownProgress: number;
  podiumActiveSec: number;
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

export const DioramaStationTopHitboxesSVG: React.FC<DioramaStationHitboxesSVGProps> = (props) => (
  <>
    <DioramaDoorAndPodiumSVG
      staticGeo={props.staticGeo}
      isStartingPeriod={props.isStartingPeriod}
      showPodium={props.showPodium}
      onClickPodium={props.onClickPodium}
      onSelectWalkTarget={props.onSelectWalkTarget}
    />
    <DioramaKitchenZoneSVG
      staticGeo={props.staticGeo}
      roomSize={props.roomSize}
      hideHighFreqInScene={props.hideHighFreqInScene}
      passSlots={props.passSlots}
      selectedTrayId={props.selectedTrayId}
      dragState={props.dragState}
      isStartingPeriod={props.isStartingPeriod}
      showCooler={props.showCooler}
      coolerReady={props.coolerReady}
      isDrinkArmed={props.isDrinkArmed}
      showDessert={props.showDessert}
      isDessertArmed={props.isDessertArmed}
      showTapas={props.showTapas}
      isTapasArmed={props.isTapasArmed}
      startTrayPointerDown={props.startTrayPointerDown}
      startDrinkPointerDown={props.startDrinkPointerDown}
      startDessertPointerDown={props.startDessertPointerDown}
      startTapasPointerDown={props.startTapasPointerDown}
      onSelectWalkTarget={props.onSelectWalkTarget}
      onClickPassSlot={props.onClickPassSlot}
      onClickCooler={props.onClickCooler}
      onClickDessert={props.onClickDessert}
      onClickTapas={props.onClickTapas}
    />
  </>
);

export const DioramaStationStatusHitboxesSVG: React.FC<DioramaStationHitboxesSVGProps> = (props) => (
  <>
    {!props.hideHighFreqInScene && (
      <Diorama3DStationStatusSVG
        roomSize={props.roomSize}
        hasDrinkCooler={props.showCooler}
        coolerReady={props.coolerReady}
        coolerCooldownProgress={props.coolerCooldownProgress}
        isDrinkArmed={props.isDrinkArmed}
        hasPodium={props.showPodium}
        podiumReady={props.podiumReady}
        podiumCooldownProgress={props.podiumCooldownProgress}
        podiumActiveSec={props.podiumActiveSec}
        hasVinylPlayer={props.showVinyl}
        vinylUsesRemaining={props.vinylUsesRemaining}
        vinylActiveSec={props.vinylActiveSec}
        vinylCooldownSec={props.vinylCooldownSec}
        hasPhoneOrders={props.showPhone}
        activePhoneCall={props.activePhoneCall}
        packagingSlot={props.packagingSlot}
        isValidPackagingTarget={props.isValidPackagingTarget}
        isDraggingDrink={props.dragState?.type === 'DRINK'}
      />
    )}
    {!props.hideHighFreqInScene && props.hasIndoorPatio && (
      <DioramaPatioWeatherOverlaySVG
        roomSize={props.roomSize}
        hasIndoorPatio={props.hasIndoorPatio}
        patioWeather={props.patioWeather}
        awningExtendedSec={props.awningExtendedSec}
        awningCooldownSec={props.awningCooldownSec}
        isStartingPeriod={props.isStartingPeriod}
        aiScreenshotMode={false}
        tableEditorMode={false}
        onClickAwning={props.onClickAwning}
      />
    )}
    <DioramaBreakerPanelSVG
      panelPt={props.staticGeo.panelPt}
      showPanel={props.showPanel}
      isBaseGameInteractive={props.isBaseGameInteractive}
      isStartingPeriod={props.isStartingPeriod}
      electricityOutage={props.electricityOutage}
      didPanelUnlock={props.didPanelUnlock}
      onClickBreakerPanel={props.onClickBreakerPanel}
    />
  </>
);
