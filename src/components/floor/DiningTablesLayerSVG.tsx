import React from 'react';
import {
  ActivePhoneCall,
  CookingTicket,
  CustomerParty,
  PackagingOrderState,
  ServerTask,
  ServerWorkerState,
  TableSlot,
} from '../../types/game';
import { LevelFloorDiffSummary } from '../../engine/tableProgression';
import {
  BUS_CLEAN_SECONDS,
  VINYL_COOLDOWN_SEC,
  VINYL_MAX_USES,
} from '../../engine/floorSimHelpers';
import { WorldThemePalette } from '../../data/worldThemes';
import { ServerWorkerSVG } from '../VoxelCustomerSVG';
import {
  AcousticVinylStationSVG,
  PackagingTableSVG,
  PhoneStationSVG,
  WorldPlanterArtSVG,
} from '../WorldDecorSVGs';
import {
  DragState,
  DropHitTarget,
  FLOOR_COORDS,
  PASS_SLOT_Y,
} from './floorCoords';
import { PatienceHeartsBarSVG } from './FloorSharedWidgetsSVGs';
import { ClassicTableSlotSVG } from './ClassicTableSlotSVG';

interface DiningTablesLayerSVGProps {
  worldTheme: WorldThemePalette;
  displaySlots: TableSlot[];
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  podiumX: number;
  podiumY: number;
  server: ServerWorkerState;
  passSlots: Array<CookingTicket | null>;
  selectedSlotIndex: number | null;
  selectedTrayId: string | null;
  dragState: DragState | null;
  hoveredHit: DropHitTarget;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed?: boolean;
  isStylistArmed?: boolean;
  isStartingPeriod: boolean;
  isOldStartingPhase: boolean;
  showingPrevLayout: boolean;
  floorDiff: LevelFloorDiffSummary | null;
  isFurnitureUpgraded?: boolean;
  didFurnitureUpgrade?: boolean;
  isDecorUpgraded: boolean;
  didDecorUpgrade: boolean;
  displayedHasPhoneOrders: boolean;
  didPhoneUnlock: boolean;
  displayedHasVinylPlayer?: boolean;
  didVinylUnlock?: boolean;
  vinylUsesRemaining?: number;
  vinylActiveSec?: number;
  vinylCooldownSec?: number;
  onUseVinyl?: () => void;
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  onClickTable: (slotIndex: number) => void;
  onClickPhone?: () => void;
  onClickPackagingTable?: () => void;
}

const CORNER_PLANTERS = [
  { id: 'tl', x: 232, y: 108 },
  { id: 'bl', x: 232, y: 756 },
  { id: 'tr', x: 1082, y: 120 },
  { id: 'br', x: 1090, y: 756 },
] as const;

export const DiningTablesLayerSVG: React.FC<DiningTablesLayerSVGProps> = ({
  worldTheme,
  displaySlots,
  slots,
  waitingQueue,
  waitingSlotY,
  podiumX,
  podiumY,
  server,
  passSlots,
  selectedSlotIndex,
  selectedTrayId,
  dragState,
  hoveredHit,
  isDrinkArmed,
  isDessertArmed,
  isTapasArmed = false,
  isStylistArmed = false,
  isStartingPeriod,
  isOldStartingPhase,
  showingPrevLayout,
  floorDiff,
  isFurnitureUpgraded = false,
  didFurnitureUpgrade = false,
  isDecorUpgraded,
  didDecorUpgrade,
  displayedHasPhoneOrders,
  didPhoneUnlock,
  displayedHasVinylPlayer = false,
  didVinylUnlock = false,
  vinylUsesRemaining = VINYL_MAX_USES,
  vinylActiveSec = 0,
  vinylCooldownSec = 0,
  onUseVinyl,
  activePhoneCall,
  packagingSlot,
  onClickTable,
  onClickPhone,
  onClickPackagingTable,
}) => {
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
      t.type === 'SERVE_DESSERT' ||
      t.type === 'SERVE_TAPAS'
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
      return { x: podiumX, y: podiumY - 22 };
    }
    if (t.type === 'USE_VINYL') {
      return { x: FLOOR_COORDS.VINYL_X, y: FLOOR_COORDS.VINYL_Y - 26 };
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
    if (t.type === 'USE_AWNING') {
      return { x: 640, y: 295 };
    }
    if (t.type === 'WALK_STATION') {
      return { x: server.x, y: server.y };
    }
    const qIdx = waitingQueue.findIndex((p) => p.id === t.partyId);
    return {
      x: FLOOR_COORDS.WAITING_X + 46,
      y: waitingSlotY[qIdx >= 0 ? qIdx : 0] ?? 184,
    };
  };

  type DepthLayerItem = {
    sortY: number;
    key: string;
    node: React.ReactNode;
  };
  const depthItems: DepthLayerItem[] = [];

  // Corner Planters (Rich Botanical Variants + Lv 5+ Decorative Pots & Extra Blooms)
  CORNER_PLANTERS.forEach((pt) => {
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

  // Dining Tables + Cushioned Chairs + Seated Customers
  displaySlots.forEach((slot, idx) => {
    const party = slot.party;
    const isSix = slot.capacity === 6;
    const isLarge = slot.capacity >= 4;
    const isDirty = slot.state === 'DIRTY';
    const isEmpty = slot.state === 'EMPTY';
    const isSettingUpDecor = Boolean(slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0);
    const isFinishingDecor = Boolean(slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0);

    const isBeingCleaned =
      !showingPrevLayout &&
      isDirty &&
      server.activeTask?.type === 'BUS' &&
      server.activeTask.slotIndex === slot.slotIndex &&
      server.taskWaitSec > 0;
    const cleanProgress = isBeingCleaned
      ? Math.max(0, Math.min(1, 1 - server.taskWaitSec / BUS_CLEAN_SECONDS))
      : 0;
    const isSelectedTable = !showingPrevLayout && selectedSlotIndex === slot.slotIndex;
    const diffEntry =
      isStartingPeriod && !showingPrevLayout && floorDiff
        ? floorDiff.entries[slot.slotIndex]
        : undefined;

    const isHovered = hoveredHit?.kind === 'TABLE' && hoveredHit.slot.slotIndex === idx;
    const isValidPartyDrop =
      !isStartingPeriod &&
      dragState?.type === 'PARTY' &&
      dragState.party.size <= slot.capacity &&
      isEmpty &&
      !isSettingUpDecor &&
      !isFinishingDecor;
    const isValidStylistDrop =
      !isStartingPeriod &&
      (dragState?.type === 'STYLIST' || isStylistArmed) &&
      isEmpty &&
      !slot.isDecorated &&
      !isSettingUpDecor &&
      !isFinishingDecor;
    const isInvalidHoverDrop =
      (dragState?.type === 'PARTY' &&
        isHovered &&
        (!isEmpty || isSettingUpDecor || slot.capacity < dragState.party.size)) ||
      (dragState?.type === 'STYLIST' &&
        isHovered &&
        (!isEmpty || slot.isDecorated || isSettingUpDecor));
    const isValidDrinkTarget =
      (dragState?.type === 'DRINK' || isDrinkArmed) &&
      slot.state === 'OCCUPIED' &&
      party !== null &&
      party.phase !== 'CELEBRATING_PAYMENT';
    const isValidDessertTarget =
      (dragState?.type === 'DESSERT' || isDessertArmed || server.carryingDessert) &&
      slot.state === 'OCCUPIED' &&
      party?.phase === 'WAITING_DESSERT';
    const needsPreMealTapas = Boolean(
      party &&
        party.wantsTapas &&
        !party.tapasServed &&
        (party.phase === 'READING_MENU' || party.phase === 'READY_TO_ORDER') &&
        party.orderStatus !== 'SERVED'
    );
    const isValidTapasTarget =
      (dragState?.type === 'TAPAS' || isTapasArmed || server.carryingTapas) &&
      slot.state === 'OCCUPIED' &&
      needsPreMealTapas;

    const hasHeldTrayForTable = server.heldTrays.some((t) => t.slotIndex === slot.slotIndex);
    const isValidTrayDrop =
      hasHeldTrayForTable ||
      (dragState?.type === 'TRAY' && dragState.ticket.slotIndex === slot.slotIndex) ||
      (selectedTrayId !== null &&
        passSlots.some((t) => t && t.id === selectedTrayId && t.slotIndex === slot.slotIndex));

    const isPreviewingDragHere =
      isHovered &&
      dragState?.type === 'PARTY' &&
      dragState.hoveredTableIdx === idx &&
      dragState.previewSlots !== null;

    depthItems.push({
      key: `table-${slot.slotIndex}`,
      sortY: slot.y + (isSix ? 64 : isLarge ? 56 : 36),
      node: (
        <ClassicTableSlotSVG
          key={`${showingPrevLayout ? 'prev' : 'curr'}-${slot.slotIndex}`}
          slot={slot}
          idx={idx}
          worldTheme={worldTheme}
          isSelectedTable={isSelectedTable}
          isBeingCleaned={isBeingCleaned}
          cleanProgress={cleanProgress}
          hasHeldTrayForTable={hasHeldTrayForTable}
          isValidTrayDrop={isValidTrayDrop}
          isHovered={isHovered}
          isValidPartyDrop={isValidPartyDrop}
          isValidStylistDrop={isValidStylistDrop}
          isInvalidHoverDrop={isInvalidHoverDrop}
          isValidDrinkTarget={isValidDrinkTarget}
          isValidDessertTarget={isValidDessertTarget}
          isValidTapasTarget={isValidTapasTarget}
          previewSlots={isPreviewingDragHere && dragState?.type === 'PARTY' ? dragState.previewSlots : null}
          previewPartyArchetype={
            isPreviewingDragHere && dragState?.type === 'PARTY' ? dragState.party.archetype : null
          }
          previewLeadId={
            isPreviewingDragHere && dragState?.type === 'PARTY'
              ? dragState.party.customers[0]?.id ?? null
              : null
          }
          isStartingPeriod={isStartingPeriod}
          isOldStartingPhase={isOldStartingPhase}
          showingPrevLayout={showingPrevLayout}
          diffEntry={diffEntry}
          isFurnitureUpgraded={isFurnitureUpgraded}
          didFurnitureUpgrade={didFurnitureUpgrade}
          onClickTable={onClickTable}
        />
      ),
    });
  });

  // Visible 4-Directional Lineless Voxel Server Worker (Y-Depth Sorted)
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
        carryingTapas={server.carryingTapas}
      />
    ),
  });

  // Acoustic Vinyl Turntable Station (Lv. 34+)
  if (displayedHasVinylPlayer) {
    depthItems.push({
      key: 'vinyl-station',
      sortY: FLOOR_COORDS.VINYL_Y + 26,
      node: (
        <AcousticVinylStationSVG
          key="vinyl-station"
          x={FLOOR_COORDS.VINYL_X}
          y={FLOOR_COORDS.VINYL_Y}
          worldTheme={worldTheme}
          usesRemaining={vinylUsesRemaining}
          maxUses={VINYL_MAX_USES}
          activeSec={vinylActiveSec}
          cooldownSec={vinylCooldownSec}
          cooldownTotalSec={VINYL_COOLDOWN_SEC}
          highlightUnlock={didVinylUnlock}
          onClick={onUseVinyl}
        />
      ),
    });
  }

  // Bottom-Center Packaging Table & Telephone Takeout Station (Shift 7+)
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

  return (
    <>
      {depthItems.map((item) => item.node)}

      {/* Phone Caller Patience Hearts Bar */}
      {displayedHasPhoneOrders && activePhoneCall && (
        <PatienceHeartsBarSVG
          x={FLOOR_COORDS.PHONE_X}
          y={FLOOR_COORDS.PHONE_Y + 34}
          hearts={activePhoneCall.hearts}
          compact
        />
      )}

      {/* Checkmark Ticks on Queued Destinations */}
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
    </>
  );
};
