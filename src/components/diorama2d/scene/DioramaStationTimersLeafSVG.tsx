import React from 'react';
import { PODIUM_RECHARGE_SEC } from '../../../engine/floorSimHelpers';
import {
  createInitialInLevelUpgrades,
  getStationCooldownMultiplier,
} from '../../../engine/inLevelUpgrades';
import {
  computeStationCooldownProgress,
  FloorSimStore,
} from '../../../state/floorSimStore';
import {
  shallowEqualRecord,
  useFloorSimAdaptiveSelector,
} from '../../../state/useFloorSimSelector';
import type { DioramaRoomSize } from '../dioramaPerspective';
import type { DragState } from '../../floor/floorCoords';
import { Diorama3DStationStatusSVG } from './Diorama3DStationStatusSVG';
import { DioramaPatioWeatherOverlaySVG } from './DioramaPatioWeatherOverlaySVG';
import { DioramaStylistTimerBadgesSVG } from './DioramaFloorRingsAndDragSVG';

const DEFAULT_IN_LEVEL_UPGRADES = createInitialInLevelUpgrades(1, false);

export interface DioramaStationTimersLeafProps {
  floorSimStore: FloorSimStore;
  roomSize: DioramaRoomSize;
  drinkCooldownSec: number;
  aiScreenshotMode: boolean;
  tableEditorMode: boolean;
  showingPrevLayout: boolean;
  isStartingPeriod: boolean;
  hasDrinkCooler: boolean;
  hasPodium: boolean;
  hasVinylPlayer: boolean;
  hasPhoneOrders: boolean;
  isDrinkArmed: boolean;
  selectedTrayId: string | null;
  dragState: DragState | null;
  onClickAwning?: () => void;
}

/**
 * Isolated ~12Hz station cooldown / patio weather / stylist timer SVG leaf.
 * Drops to 0Hz when no cooldown or timer is actively counting down, and is never
 * woken up by floating tip popups, smoke puffs, or floor tap rings.
 */
export const DioramaStationTimersLeafSVG: React.FC<DioramaStationTimersLeafProps> = React.memo(({
  floorSimStore,
  roomSize,
  drinkCooldownSec,
  aiScreenshotMode,
  tableEditorMode,
  showingPrevLayout,
  isStartingPeriod,
  hasDrinkCooler,
  hasPodium,
  hasVinylPlayer,
  hasPhoneOrders,
  isDrinkArmed,
  selectedTrayId,
  dragState,
  onClickAwning,
}) => {
  const snap = useFloorSimAdaptiveSelector(
    floorSimStore,
    (s) => {
      const upgrades = s.inLevelUpgrades ?? DEFAULT_IN_LEVEL_UPGRADES;
      const effCoolerMax = drinkCooldownSec * getStationCooldownMultiplier(upgrades.coolerCdTier);
      const effPodiumMax = PODIUM_RECHARGE_SEC * getStationCooldownMultiplier(upgrades.podiumCdTier);
      const coolerPct = Math.round(
        computeStationCooldownProgress(hasDrinkCooler, s.coolerReady, s.coolerCooldownSec, effCoolerMax)
      );
      const podiumPct = Math.round(
        computeStationCooldownProgress(hasPodium, s.podiumReady, s.podiumCooldownSec, effPodiumMax)
      );
      let stylistTickKey = '';
      for (let i = 0; i < s.slots.length; i++) {
        const t = s.slots[i].decorSetupTimerSec ?? 0;
        if (t > 0) stylistTickKey += `${i}:${Math.round(t * 10)},`;
      }
      return {
        coolerReady: s.coolerReady,
        coolerPct,
        podiumReady: s.podiumReady,
        podiumPct,
        podiumActiveSec: Math.ceil(s.podiumActiveSec * 10) / 10,
        vinylUsesRemaining: s.vinylUsesRemaining,
        vinylActiveSec: Math.ceil(s.vinylActiveSec * 10) / 10,
        vinylCooldownSec: Math.ceil(s.vinylCooldownSec * 10) / 10,
        activePhoneCall: s.activePhoneCall,
        packagingSlot: s.packagingSlot,
        packagingTick: s.packagingSlot ? Math.round(s.packagingSlot.timerSec * 10) : -1,
        hasTakeoutTray: s.server.heldTrays.some((t) => t.targetType === 'PACKAGING'),
        passSlots: s.passSlots,
        hasIndoorPatio: s.hasIndoorPatio,
        patioWeather: s.patioWeather,
        awningExtendedSec: Math.ceil(s.awningExtendedSec * 10) / 10,
        awningCooldownSec: Math.ceil(s.awningCooldownSec * 10) / 10,
        stylistTickKey,
        slots: stylistTickKey ? s.slots : null,
      };
    },
    (_prev, next) => {
      if (
        !next.coolerReady ||
        !next.podiumReady ||
        next.podiumActiveSec > 0 ||
        next.vinylActiveSec > 0 ||
        next.vinylCooldownSec > 0 ||
        next.awningExtendedSec > 0 ||
        next.awningCooldownSec > 0 ||
        next.packagingSlot !== null
      ) {
        return 85;
      }
      for (let i = 0; i < next.slots.length; i++) {
        if ((next.slots[i].decorSetupTimerSec ?? 0) > 0) return 85;
      }
      return Number.POSITIVE_INFINITY;
    },
    shallowEqualRecord
  );

  const isDraggingToGo =
    dragState?.type === 'TRAY' && dragState.ticket.targetType === 'PACKAGING';
  const isSelectedToGo =
    selectedTrayId !== null &&
    snap.passSlots.some((t) => t && t.id === selectedTrayId && t.targetType === 'PACKAGING');
  const isValidPackagingTarget =
    !aiScreenshotMode && (snap.hasTakeoutTray || isDraggingToGo || isSelectedToGo);

  return (
    <>
      {!aiScreenshotMode && !tableEditorMode && (
        <Diorama3DStationStatusSVG
          roomSize={roomSize}
          hasDrinkCooler={hasDrinkCooler}
          coolerReady={snap.coolerReady}
          coolerCooldownProgress={snap.coolerPct}
          isDrinkArmed={isDrinkArmed}
          hasPodium={hasPodium}
          podiumReady={snap.podiumReady}
          podiumCooldownProgress={snap.podiumPct}
          podiumActiveSec={snap.podiumActiveSec}
          hasVinylPlayer={hasVinylPlayer}
          vinylUsesRemaining={snap.vinylUsesRemaining}
          vinylActiveSec={snap.vinylActiveSec}
          vinylCooldownSec={snap.vinylCooldownSec}
          hasPhoneOrders={hasPhoneOrders}
          activePhoneCall={snap.activePhoneCall}
          packagingSlot={snap.packagingSlot}
          isValidPackagingTarget={isValidPackagingTarget}
          isDraggingDrink={dragState?.type === 'DRINK'}
        />
      )}

      {snap.hasIndoorPatio && (
        <DioramaPatioWeatherOverlaySVG
          roomSize={roomSize}
          hasIndoorPatio={snap.hasIndoorPatio}
          patioWeather={snap.patioWeather}
          awningExtendedSec={snap.awningExtendedSec}
          awningCooldownSec={snap.awningCooldownSec}
          isStartingPeriod={isStartingPeriod}
          aiScreenshotMode={aiScreenshotMode}
          tableEditorMode={tableEditorMode}
          onClickAwning={onClickAwning}
        />
      )}

      {snap.slots && (
        <DioramaStylistTimerBadgesSVG
          slots={snap.slots}
          roomSize={roomSize}
          aiScreenshotMode={aiScreenshotMode}
          showingPrevLayout={showingPrevLayout}
        />
      )}
    </>
  );
});
