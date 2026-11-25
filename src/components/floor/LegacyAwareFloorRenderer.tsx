import React from 'react';
import type { WorldThemePalette } from '../../data/worldThemes';
import type { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import { IsometricCafeFloor } from '../IsometricCafeFloor';
import { World1Hybrid3DFloor } from '../diorama3d/World1Hybrid3DFloor';
import type { World1Hybrid3DFloorProps } from '../diorama3d/Hybrid3DFloorProps';
import {
  computeStationCooldownProgress,
  FloorSimStore,
  useFloorSimFrame,
} from '../../state/floorSimStore';
import { PODIUM_RECHARGE_SEC } from '../../engine/floorSimHelpers';
import { toLegacyBistroFloorProps } from './legacyFloorAdapter';

export interface LegacyFloorExtraProps {
  blackoutBg?: boolean;
  customBgUrl?: string | null;
  overrideDioramaTheme?: Diorama2DThemeSpec;
  stageInWorldOverride?: number;
  overrideWorldTheme?: WorldThemePalette;
  tablePerspective?: boolean;
  exteriorBorder?: boolean;
  animateMotion?: boolean;
  aiScreenshotMode?: boolean;
  aiShowZoneLabels?: boolean;
  onSvgElementRef?: (el: SVGSVGElement | null) => void;
}

export interface LegacyAwareFloorRendererProps {
  mode: 'THREE_D' | 'DIORAMA' | 'CLASSIC';
  floorProps: World1Hybrid3DFloorProps;
  legacyExtras?: LegacyFloorExtraProps;
}

function renderLegacyMode(
  floorProps: World1Hybrid3DFloorProps,
  legacyExtras?: LegacyFloorExtraProps
) {
  const legacyBase = toLegacyBistroFloorProps(
    floorProps,
    legacyExtras?.overrideWorldTheme
  );

  return <IsometricCafeFloor {...legacyBase} />;
}

/** Subscribes to 60fps frames only when rendering retired Classic 2D floors. */
const LegacyFloorAdapterBridge: React.FC<{
  floorProps: World1Hybrid3DFloorProps;
  floorSimStore: FloorSimStore;
  legacyExtras?: LegacyFloorExtraProps;
}> = ({ floorProps, floorSimStore, legacyExtras }) => {
  const live = useFloorSimFrame(floorSimStore);
  const drinkCooldownSec = floorProps.drinkCooldownSec ?? 18;
  const hydratedProps: World1Hybrid3DFloorProps = {
    ...floorProps,
    slots: live.slots,
    waitingQueue: live.waitingQueue,
    server: live.server,
    chef: live.chef,
    passSlots: live.passSlots,
    actionChain: live.actionChain,
    coolerReady: live.coolerReady,
    coolerCooldownProgress: computeStationCooldownProgress(
      floorProps.hasDrinkCooler,
      live.coolerReady,
      live.coolerCooldownSec,
      drinkCooldownSec
    ),
    podiumReady: live.podiumReady,
    podiumCooldownProgress: computeStationCooldownProgress(
      Boolean(floorProps.hasPodium),
      live.podiumReady,
      live.podiumCooldownSec,
      PODIUM_RECHARGE_SEC
    ),
    podiumActiveSec: live.podiumActiveSec,
    vinylUsesRemaining: live.vinylUsesRemaining,
    vinylActiveSec: live.vinylActiveSec,
    vinylCooldownSec: live.vinylCooldownSec,
    stylistAvailable: live.stylistAvailable || Boolean(floorProps.showAllStations),
    electricityOutage: Boolean(live.electricityOutage),
    activePhoneCall: live.activePhoneCall,
    packagingSlot: live.packagingSlot,
    floatingPopups: live.floatingPopups,
    smokePuffs: live.smokePuffs,
    floorTapRing: live.floorTapRing,
    hasIndoorPatio: live.hasIndoorPatio,
    patioWeather: live.patioWeather,
    awningExtendedSec: live.awningExtendedSec,
    awningCooldownSec: live.awningCooldownSec,
    startingPeriodSec: live.startingPeriodSec,
  };

  return renderLegacyMode(hydratedProps, legacyExtras);
};

/**
 * Unified stage dispatcher: renders active 3D Hybrid directly (including any legacy 'DIORAMA' mode)
 * and routes retired Classic 2D through `toLegacyBistroFloorProps`.
 */
export const LegacyAwareFloorRenderer: React.FC<LegacyAwareFloorRendererProps> = ({
  mode,
  floorProps,
  legacyExtras,
}) => {
  if (mode === 'THREE_D' || mode === 'DIORAMA') {
    return <World1Hybrid3DFloor {...floorProps} />;
  }

  if (floorProps.floorSimStore) {
    return (
      <LegacyFloorAdapterBridge
        floorProps={floorProps}
        floorSimStore={floorProps.floorSimStore}
        legacyExtras={legacyExtras}
      />
    );
  }

  return renderLegacyMode(floorProps, legacyExtras);
};
