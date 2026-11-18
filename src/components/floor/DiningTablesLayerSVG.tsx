import React from 'react';
import {
  ActivePhoneCall,
  CookingTicket,
  CustomerParty,
  PackagingOrderState,
  SeatedCustomer,
  ServerTask,
  ServerWorkerState,
  TableSlot,
} from '../../types/game';
import {
  ARCHETYPE_RULES,
  LevelFloorDiffSummary,
  createInitialSeatedSlots,
} from '../../engine/tableProgression';
import {
  BUS_CLEAN_SECONDS,
  STYLIST_SETUP_SEC,
  VINYL_COOLDOWN_SEC,
  VINYL_MAX_USES,
} from '../../engine/floorSimHelpers';
import { WorldThemePalette } from '../../data/worldThemes';
import { BistroStylistSVG, ServerWorkerSVG, VoxelCustomerSVG } from '../VoxelCustomerSVG';
import {
  AcousticVinylStationSVG,
  CriticRosetteSVG,
  DessertPlateSVG,
  PackagingTableSVG,
  PhoneStationSVG,
  TableCandleDecorSVG,
  TapasPlateSVG,
  WorldPlanterArtSVG,
} from '../WorldDecorSVGs';
import {
  DragState,
  DropHitTarget,
  FLOOR_COORDS,
  PASS_SLOT_Y,
  getSeatOffsetsForCapacity,
} from './floorCoords';
import {
  AngryParticlesGroup,
  BoothChairSVG,
  DirtyTableClutterSVG,
  PatienceHeartsBarSVG,
  ServedDishSVG,
} from './FloorSharedWidgetsSVGs';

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

  // Dining Tables + Cushioned Chairs + Seated Customers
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

    const isSettingUpDecor = Boolean(slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0);
    const isHovered = hoveredHit?.kind === 'TABLE' && hoveredHit.slot.slotIndex === idx;
    const isValidPartyDrop =
      !isStartingPeriod &&
      dragState?.type === 'PARTY' &&
      dragState.party.size <= slot.capacity &&
      isEmpty &&
      !isSettingUpDecor;

    const isValidStylistDrop =
      !isStartingPeriod &&
      (dragState?.type === 'STYLIST' || isStylistArmed) &&
      isEmpty &&
      !slot.isDecorated &&
      !isSettingUpDecor;

    const isPreviewingDragHere =
      isHovered &&
      dragState?.type === 'PARTY' &&
      dragState.hoveredTableIdx === idx &&
      dragState.previewSlots !== null &&
      isEmpty &&
      !isSettingUpDecor;

    const previewSlotsForMatch = isPreviewingDragHere ? dragState.previewSlots : null;
    const previewArchSpec =
      dragState?.type === 'PARTY' ? ARCHETYPE_RULES[dragState.party.archetype] : null;

    let previewMatchCount = 0;
    const seatPreviewMatches = seats.map((_, sIdx) => {
      if (!isValidPartyDrop || !previewSlotsForMatch) return false;
      const seatColor = slot.seatColors[sIdx];
      const cust = previewSlotsForMatch[sIdx];
      const matched = cust
        ? previewArchSpec?.prefersDifferentChairColor
          ? !seatColor || seatColor !== cust.colorId
          : Boolean(seatColor && seatColor === cust.colorId)
        : false;
      if (matched) previewMatchCount++;
      return matched;
    });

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

    // Bistro Stylist 12s teleport orbit around table (left -> back -> right -> front, facing inward)
    const decorElapsed = isSettingUpDecor
      ? Math.max(0, STYLIST_SETUP_SEC - (slot.decorSetupTimerSec ?? 0))
      : 0;
    const stylistHopIdx = isSettingUpDecor ? Math.floor(decorElapsed / 1.5) % 4 : 0;
    const stylistHopPos: {
      x: number;
      y: number;
      facing: 'down' | 'up' | 'left' | 'right';
      behindTable: boolean;
    } =
      stylistHopIdx === 0
        ? { x: -tw / 2 - 20, y: 2, facing: 'right', behindTable: false }
        : stylistHopIdx === 1
        ? { x: 0, y: -th / 2 - 14, facing: 'down', behindTable: true }
        : stylistHopIdx === 2
        ? { x: tw / 2 + 20, y: 2, facing: 'left', behindTable: false }
        : { x: 0, y: th / 2 + frontDepth + 12, facing: 'up', behindTable: false };
    const hasHeldTrayForTable = server.heldTrays.some((t) => t.slotIndex === slot.slotIndex);
    const isValidTrayDrop =
      hasHeldTrayForTable ||
      (dragState?.type === 'TRAY' && dragState.ticket.slotIndex === slot.slotIndex) ||
      (selectedTrayId !== null &&
        passSlots.some((t) => t && t.id === selectedTrayId && t.slotIndex === slot.slotIndex));

    const isAngry = party !== null && party.hearts <= 1;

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

    const tapasEatProgress =
      party?.tapasEatTimerSec && party.tapasEatTimerSec > 0
        ? Math.min(
            1,
            Math.max(
              0,
              1 - party.tapasEatTimerSec / Math.max(0.1, party.tapasEatTotalSec ?? 2.2)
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

          {/* Starting Period Diff Highlight Aura */}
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
            isValidStylistDrop ||
            isInvalidHoverDrop ||
            isValidDrinkTarget ||
            isValidDessertTarget ||
            isValidTapasTarget ||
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
                  : isValidTapasTarget
                  ? '#FB923C'
                  : isValidStylistDrop
                  ? '#FBBF24'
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
                  : isValidTapasTarget
                  ? '#FDBA74'
                  : isValidStylistDrop
                  ? '#FDE68A'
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
                    genderHint={customer.genderHint}
                    facing={seat.facing}
                    served={
                      party.orderStatus === 'SERVED' ||
                      party.phase === 'EATING' ||
                      party.phase === 'EATING_DESSERT' ||
                      Boolean(party.tapasEatTimerSec && party.tapasEatTimerSec > 0)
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
                genderHint={cust.genderHint}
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

          {/* Bistro Stylist Standing Behind Table When Teleporting to Back Side */}
          {isSettingUpDecor && stylistHopPos.behindTable && (
            <BistroStylistSVG
              x={stylistHopPos.x}
              y={stylistHopPos.y}
              scale={1.12}
              facing={stylistHopPos.facing}
              isWorking
            />
          )}

          {/* Lineless 2.5D Dining Table */}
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
          {isEmpty && !slot.isDecorated && (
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

          {/* Bistro Stylist Full Draped Velvet Cloth & Candelabra Makeover (Lv. 47+) */}
          <TableCandleDecorSVG
            x={0}
            y={0}
            tw={tw}
            th={th}
            frontDepth={frontDepth}
            isDirty={isDirty}
            isDecorated={Boolean(slot.isDecorated)}
            setupTimerSec={slot.decorSetupTimerSec ?? 0}
          />
          {isSettingUpDecor && !stylistHopPos.behindTable && (
            <BistroStylistSVG
              x={stylistHopPos.x}
              y={stylistHopPos.y}
              scale={1.12}
              facing={stylistHopPos.facing}
              isWorking
            />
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

          {/* Nibbling Pre-Meal Savory Tapas Appetizer Plates */}
          {party?.tapasEatTimerSec &&
            party.tapasEatTimerSec > 0 &&
            seatedList.map((cust, sIdx) => {
              const seat = seats[sIdx];
              if (!cust || !seat) return null;
              return (
                <TapasPlateSVG
                  key={`tapas-${cust.id}`}
                  x={seat.dishX}
                  y={seat.dishY}
                  scale={1.08}
                  eatProgress={tapasEatProgress}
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
            <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -6)`}>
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
            <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -4)`}>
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
            <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -6)`}>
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

          {/* WAITING DESSERT: Pastel Cake Speech Bubble (Post-Meal) */}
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

          {/* PRE-MEAL TAPAS CRAVING: Warm Terracotta Appetizer Speech Bubble */}
          {needsPreMealTapas && (
            <g transform={`translate(${party?.phase === 'READY_TO_ORDER' ? 29 : 0}, -6)`}>
              <g className="animate-float-bubble">
                <rect x="-26" y="-14" width="52" height="32" rx="14" fill="#9A3412" />
                <path d="M -6 16 L 0 23 L 6 16 Z" fill="#9A3412" />
                <rect x="-26" y="-17" width="52" height="32" rx="14" fill="#FFF7ED" />
                <path d="M -6 14 L 0 21 L 6 14 Z" fill="#FFF7ED" />
                <TapasPlateSVG x={0} y={-2} scale={0.95} />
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
            !isCelebratingPayment && <AngryParticlesGroup x={0} y={-th / 2 - 8} />}

          {/* 5-Heart Patience Bar (Visible even after food is served!) */}
          {party && !isCelebratingPayment && (
            <PatienceHeartsBarSVG
              x={0}
              y={th / 2 + frontDepth + 14}
              hearts={party.hearts}
              calmFreezeSec={party.calmFreezeSec ?? 0}
            />
          )}
        </g>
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
