import React from 'react';
import {
  BistroColor,
  SeatedCustomer,
  TableSlot,
} from '../../../types/game';
import {
  ARCHETYPE_RULES,
  LevelFloorDiffSummary,
  createInitialSeatedSlots,
} from '../../../engine/tableProgression';
import {
  buildFloorTopologyContext,
  getFloorElevationAt,
} from '../../../engine/floorTopology';
import { STYLIST_SETUP_SEC } from '../../../engine/floorSimHelpers';
import { WorldThemePalette } from '../../../data/worldThemes';
import {
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
  createTableLocalProjector,
  projectFloor,
  projectFloorAtHeight,
  ptsToSvgPathD,
  sampleProjectedRoundedRectPts,
} from '../dioramaPerspective';
import {
  ExtrudedCharacterWrapperSVG,
  ExtrudedDioramaTableSVG,
} from '../DioramaExtrudedEntitiesSVG';
import {
  DragState,
  getSeatOffsetsForCapacity,
} from '../../floor/floorCoords';
import {
  AngryParticlesGroup,
  BoothChairSVG,
  DirtyTableClutterSVG,
  PatienceHeartsBarSVG,
  ServedDishSVG,
} from '../../floor/FloorSharedWidgetsSVGs';
import {
  BistroStylistSVG,
  CustomerReadingMenuBookSVG,
  VoxelCustomerSVG,
} from '../../VoxelCustomerSVG';
import {
  CriticRosetteSVG,
  DessertPlateSVG,
  TableCandleDecorSVG,
  TapasPlateSVG,
} from '../../WorldDecorSVGs';
import { TableSlotValidation } from '../../../utils/tableEditorLayout';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';

export interface DioramaTableEntitySVGProps {
  slot: TableSlot;
  idx: number;
  roomSize: DioramaRoomSize;
  projectionRev?: number;
  worldTheme: WorldThemePalette;
  tablePerspective: boolean;
  isFurnitureUpgraded: boolean;
  didFurnitureUpgrade: boolean;
  isStartingPeriod: boolean;
  isOldStartingPhase: boolean;
  showingPrevLayout: boolean;
  diffEntry?: LevelFloorDiffSummary['entries'][number];
  aiScreenshotMode: boolean;
  hideActors: boolean;
  hideShadows: boolean;
  hide3DProps?: boolean;
  hideSvgPeople?: boolean;
  isBaseGameInteractive: boolean;
  playtestMode: boolean;
  // Table-scoped interactive flags (primitive/stable so React.memo skips unrelated tables at 60fps!)
  isSelectedTable: boolean;
  isCleaningThisTable: boolean;
  effectiveCleanProgress: number;
  isHovered: boolean;
  activeDrag: DragState | null;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  isStylistArmed: boolean;
  serverCarryingDessert: boolean;
  serverCarryingTapas: boolean;
  hasHeldTrayForThisTable: boolean;
  isSelectedTrayForThisTable: boolean;
  selectedWaitingPartyColor: BistroColor | null;
  selectedPartySize: number | null;
  // Room editor flags
  tableEditorMode: boolean;
  editorStatus?: TableSlotValidation;
  isEditorSelected: boolean;
  isEditorDragging: boolean;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  hasClickHandler: boolean;
  onClickTableEntity: (slot: TableSlot) => void;
}

const DioramaTableEntitySVGInner: React.FC<DioramaTableEntitySVGProps> = ({
  slot,
  idx,
  roomSize,
  worldTheme,
  tablePerspective,
  isFurnitureUpgraded,
  didFurnitureUpgrade,
  isStartingPeriod,
  isOldStartingPhase,
  showingPrevLayout,
  diffEntry,
  aiScreenshotMode,
  hideActors,
  hideShadows,
  hide3DProps = false,
  hideSvgPeople = false,
  isBaseGameInteractive,
  playtestMode,
  isSelectedTable,
  isCleaningThisTable,
  effectiveCleanProgress,
  isHovered,
  activeDrag,
  isDrinkArmed,
  isDessertArmed,
  isTapasArmed,
  isStylistArmed,
  serverCarryingDessert,
  serverCarryingTapas,
  hasHeldTrayForThisTable,
  isSelectedTrayForThisTable,
  selectedWaitingPartyColor,
  selectedPartySize,
  tableEditorMode,
  editorStatus,
  isEditorSelected,
  isEditorDragging,
  onEditorTargetPointerDown,
  hasClickHandler,
  onClickTableEntity,
}) => {
  const party = slot.party;
  const isSix = slot.capacity === 6;
  const isLarge = slot.capacity >= 4;
  const tw = isSix ? 152 : isLarge ? 148 : 130;
  const th = isSix ? 136 : isLarge ? 116 : 76;
  const frontDepth = 20;
  const seats = getSeatOffsetsForCapacity(slot.capacity);
  const isEmpty = slot.state === 'EMPTY';
  const isDirty = slot.state === 'DIRTY';
  const isCelebratingPayment = party?.phase === 'CELEBRATING_PAYMENT';
  const isCookingOrReady =
    party?.phase === 'READY_TO_ORDER' &&
    (party.orderStatus === 'COOKING' || party.orderStatus === 'READY_ON_PASS');

  const isDiffChanged = Boolean(diffEntry && diffEntry.status !== 'SAME');
  const isSettingUpDecor = Boolean(slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0);
  const isFinishingDecor = Boolean(slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0);

  const isValidPartyDrop =
    !isStartingPeriod &&
    activeDrag?.type === 'PARTY' &&
    activeDrag.party.size <= slot.capacity &&
    isEmpty &&
    !isSettingUpDecor &&
    !isFinishingDecor;

  const isValidStylistDrop =
    !isStartingPeriod &&
    (activeDrag?.type === 'STYLIST' || isStylistArmed) &&
    isEmpty &&
    !slot.isDecorated &&
    !isSettingUpDecor &&
    !isFinishingDecor;

  const isPreviewingDragHere =
    isHovered &&
    activeDrag?.type === 'PARTY' &&
    activeDrag.hoveredTableIdx === idx &&
    activeDrag.previewSlots !== null &&
    isEmpty &&
    !isSettingUpDecor;

  const previewSlotsForMatch = isPreviewingDragHere ? activeDrag.previewSlots : null;
  const previewArchSpec =
    activeDrag?.type === 'PARTY' ? ARCHETYPE_RULES[activeDrag.party.archetype] : null;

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
    (activeDrag?.type === 'PARTY' &&
      isHovered &&
      (!isEmpty || isSettingUpDecor || slot.capacity < activeDrag.party.size)) ||
    (activeDrag?.type === 'STYLIST' &&
      isHovered &&
      (!isEmpty || slot.isDecorated || isSettingUpDecor));

  const isValidDrinkTarget =
    (activeDrag?.type === 'DRINK' || isDrinkArmed) &&
    slot.state === 'OCCUPIED' &&
    party !== null &&
    party.phase !== 'CELEBRATING_PAYMENT';

  const isValidDessertTarget =
    (activeDrag?.type === 'DESSERT' || isDessertArmed || serverCarryingDessert) &&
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
    (activeDrag?.type === 'TAPAS' || isTapasArmed || serverCarryingTapas) &&
    slot.state === 'OCCUPIED' &&
    needsPreMealTapas;

  const isValidTrayDrop =
    hasHeldTrayForThisTable ||
    (activeDrag?.type === 'TRAY' &&
      activeDrag.ticket.targetType !== 'PACKAGING' &&
      activeDrag.ticket.slotIndex === slot.slotIndex) ||
    isSelectedTrayForThisTable;

  const isLegacySeatTarget =
    !isBaseGameInteractive &&
    playtestMode &&
    isEmpty &&
    selectedPartySize !== null &&
    slot.capacity >= selectedPartySize;

  // Bistro Stylist 12s teleport orbit around table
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
  if (isPreviewingDragHere && activeDrag?.previewSlots) {
    const leadId = activeDrag.party.customers[0]?.id;
    activeDrag.previewSlots.forEach((cust, sIdx) => {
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
            1 - party.phaseTimerSec / Math.max(0.1, party.phaseTotalSec ?? 6.75)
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

  const showAura =
    !hideActors &&
    !hide3DProps &&
    (isValidPartyDrop ||
      isValidStylistDrop ||
      isInvalidHoverDrop ||
      isValidDrinkTarget ||
      isValidDessertTarget ||
      isValidTapasTarget ||
      isValidTrayDrop ||
      isSelectedTable ||
      isLegacySeatTarget);

  const floorElevY = hide3DProps
    ? getFloorElevationAt(slot.x, slot.y, buildFloorTopologyContext(roomSize))
    : 0;
  const p = floorElevY !== 0
    ? projectFloorAtHeight(slot.x, slot.y, floorElevY, roomSize)
    : projectFloor(slot.x, slot.y, roomSize);
  const projectLocal = tablePerspective
    ? createTableLocalProjector(slot.x, slot.y, p, roomSize)
    : undefined;
  const [frontCenterX, frontCenterY] = projectLocal
    ? projectLocal(0, th / 2)
    : [0, th / 2];

  const invScale = 1 / Math.max(0.05, p.scale);
  const topCenterPt = hide3DProps
    ? projectFloorAtHeight(slot.x, slot.y, floorElevY + DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y, roomSize)
    : p;
  const topLocalX = hide3DProps ? (topCenterPt.x - p.x) * invScale : 0;
  const topLocalY = hide3DProps ? (topCenterPt.y - p.y) * invScale : 0;
  const frontSkirtBottomPt = hide3DProps
    ? projectFloorAtHeight(
        slot.x,
        slot.y + th / 2,
        floorElevY + DIORAMA_3D_ELEVATIONS.TABLE_SKIRT_BOTTOM_Y,
        roomSize
      )
    : null;
  const heartsX = frontSkirtBottomPt
    ? (frontSkirtBottomPt.x - p.x) * invScale
    : frontCenterX;
  const heartsY = frontSkirtBottomPt
    ? (frontSkirtBottomPt.y - p.y) * invScale + 13
    : frontCenterY + frontDepth + 16;
  const seatElevY = hide3DProps ? floorElevY + DIORAMA_3D_ELEVATIONS.CHAIR_SEAT_Y : 0;
  const seatedCustomerOffsetY = hide3DProps ? -14 : -8;

  return (
    <g
      transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) scale(${p.scale.toFixed(3)})`}
      opacity={isOldStartingPhase && !showingPrevLayout ? 0.48 : 1}
      data-diorama-interactive="true"
      className={
        tableEditorMode
          ? isEditorDragging
            ? 'cursor-grabbing'
            : 'cursor-grab'
          : !aiScreenshotMode && !isStartingPeriod && hasClickHandler
          ? 'cursor-pointer'
          : undefined
      }
      onPointerDown={(e) => {
        if (tableEditorMode && onEditorTargetPointerDown) {
          onEditorTargetPointerDown(
            e,
            { kind: 'TABLE', slotIndex: slot.slotIndex },
            slot.x,
            slot.y
          );
        }
      }}
      onClick={(e) => {
        if (tableEditorMode) {
          e.stopPropagation();
          return;
        }
        if (aiScreenshotMode || !hasClickHandler) return;
        e.stopPropagation();
        if (isStartingPeriod) return;
        onClickTableEntity(slot);
      }}
    >
      {/* Starting Period Diff / x4 Furniture Upgrade Highlight Aura */}
      {!aiScreenshotMode && !isOldStartingPhase && ((isDiffChanged && diffEntry) || didFurnitureUpgrade) && (
        projectLocal ? (
          <path
            d={ptsToSvgPathD(
              sampleProjectedRoundedRectPts(-tw / 2 - 62, -th / 2 - 26, tw + 124, th + 54, 34, projectLocal, 4)
            )}
            fill={
              diffEntry && diffEntry.status !== 'SAME'
                ? diffEntry.status === 'ADDED'
                  ? '#34D399'
                  : diffEntry.status === 'UPGRADED'
                  ? '#F7BA55'
                  : '#38BDF8'
                : '#F7BA55'
            }
            fillOpacity="0.28"
            stroke={
              diffEntry && diffEntry.status !== 'SAME'
                ? diffEntry.status === 'ADDED'
                  ? '#34D399'
                  : diffEntry.status === 'UPGRADED'
                  ? '#FDE68A'
                  : '#7DD3FC'
                : '#FDE68A'
            }
            strokeWidth="4.5"
            pointerEvents="none"
          />
        ) : (
          <rect
            x={-tw / 2 - 62}
            y={-th / 2 - 26}
            width={tw + 124}
            height={th + 54}
            rx="34"
            fill={
              diffEntry && diffEntry.status !== 'SAME'
                ? diffEntry.status === 'ADDED'
                  ? '#34D399'
                  : diffEntry.status === 'UPGRADED'
                  ? '#F7BA55'
                  : '#38BDF8'
                : '#F7BA55'
            }
            fillOpacity="0.28"
            stroke={
              diffEntry && diffEntry.status !== 'SAME'
                ? diffEntry.status === 'ADDED'
                  ? '#34D399'
                  : diffEntry.status === 'UPGRADED'
                  ? '#FDE68A'
                  : '#7DD3FC'
                : '#FDE68A'
            }
            strokeWidth="4.5"
            pointerEvents="none"
          />
        )
      )}

      {/* Drop / Click Highlight Aura */}
      {showAura && (
        projectLocal ? (
          <path
            d={ptsToSvgPathD(
              sampleProjectedRoundedRectPts(
                -tw / 2 - 58,
                -th / 2 - 22,
                tw + 116,
                th + frontDepth + 28,
                32,
                projectLocal,
                4
              )
            )}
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
            pointerEvents="none"
          />
        ) : (
          <rect
            x={-tw / 2 - 58}
            y={-th / 2 - 22}
            width={tw + 116}
            height={th + frontDepth + 28}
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
            pointerEvents="none"
          />
        )
      )}

      {seats.map((seat, sIdx) => {
        const customer = seatedList[sIdx];
        const seatColor = slot.seatColors[sIdx] ?? null;
        const matchPopup = party?.seatMatchPopups?.[sIdx] ?? null;
        const isSeatMatchHappy = Boolean(matchPopup && matchPopup.timerSec > 0);
        const isHappy =
          isSeatMatchHappy ||
          isCelebratingPayment ||
          Boolean(party && (party.happyTimerSec ?? 0) > 0);
        const previewMatch =
          (isHovered && seatPreviewMatches[sIdx]) ||
          (isLegacySeatTarget &&
            selectedWaitingPartyColor !== null &&
            seatColor === selectedWaitingPartyColor);
        const isLeadSnap =
          (isPreviewingDragHere && leadSnapSeatIdx === sIdx) ||
          (isLegacySeatTarget && !previewMatch);

        const seatProj = projectLocal
          ? projectFloorAtHeight(slot.x + seat.x, slot.y + seat.y, seatElevY, roomSize)
          : null;
        const [seatLocalX, seatLocalY] = seatProj
          ? [(seatProj.x - p.x) * invScale, (seatProj.y - p.y) * invScale]
          : [seat.x, seat.y];
        const seatDepthScale = seatProj ? seatProj.scale * invScale : 1;

        return (
          <g
            key={`seat-${sIdx}`}
            transform={
              projectLocal
                ? `translate(${seatLocalX.toFixed(1)}, ${seatLocalY.toFixed(1)}) scale(${seatDepthScale.toFixed(3)}) translate(${(-seat.x).toFixed(1)}, ${(-seat.y).toFixed(1)})`
                : undefined
            }
          >
            {!hideShadows && !hide3DProps && (
              <ellipse
                cx={seat.x + (seat.side === 'left' ? -2 : 2)}
                cy={seat.y + 16}
                rx="24"
                ry="9"
                fill="url(#softFloorEllipseShadow)"
              />
            )}
            {!hide3DProps && (
              <BoothChairSVG
                x={seat.x}
                y={seat.y}
                side={seat.side}
                seatColor={seatColor}
                seatStreak={hideActors ? 0 : (slot.seatStreaks?.[sIdx] ?? 0)}
                previewMatch={!hideActors && previewMatch}
                isLeadSnap={!hideActors && isLeadSnap}
                worldTheme={worldTheme}
                isFurnitureUpgraded={isFurnitureUpgraded}
              />
            )}
            {!hideActors && !hideSvgPeople && customer && party && (
              <ExtrudedCharacterWrapperSVG
                projectedX={p.x + seatLocalX * p.scale}
                shadowRadiusX={18}
                shadowY={seat.y + 12}
                blackoutBg={hideShadows || hide3DProps}
              >
                <VoxelCustomerSVG
                  x={seat.x + (seat.side === 'left' ? 2 : -2)}
                  y={seat.y + seatedCustomerOffsetY}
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
                  isCurrentTarget={isSelectedTable || hasHeldTrayForThisTable}
                  seatIndex={sIdx + idx * 6}
                  scaleMult={isSix ? 1.14 : 1.22}
                  isAngry={isAngry}
                  isAnnoyed={Boolean(party.annoyedTimerSec && party.annoyedTimerSec > 0)}
                  isHappy={isHappy}
                  colorId={customer.colorId}
                  phase={party.phase}
                  hideReadingMenu={true}
                />
              </ExtrudedCharacterWrapperSVG>
            )}
          </g>
        );
      })}

      {/* Animated Cursor-Snap Preview Ghosts while Dragging a Party */}
      {!aiScreenshotMode &&
        animatedPreviewEntries.map(({ cust, seatX, seatY, facing }) => {
          const ghostProj = projectLocal
            ? projectFloorAtHeight(slot.x + seatX, slot.y + seatY + 8, seatElevY, roomSize)
            : null;
          const [ghostX, ghostY] = ghostProj
            ? [(ghostProj.x - p.x) * invScale, (ghostProj.y - p.y) * invScale]
            : [seatX, seatY + 8];
          return (
            <g
              key={cust.id}
              style={{
                transform: `translate(${ghostX.toFixed(1)}px, ${(ghostY + seatedCustomerOffsetY).toFixed(1)}px)`,
                transition: 'transform 135ms cubic-bezier(0.16, 1, 0.3, 1)',
                opacity: 0.95,
              }}
              pointerEvents="none"
            >
              <VoxelCustomerSVG
                x={0}
                y={0}
                variant={cust.avatarVariant}
                archetype={activeDrag?.type === 'PARTY' ? activeDrag.party.archetype : 'REGULAR'}
                genderHint={cust.genderHint}
                facing={facing}
                served={false}
                isCurrentTarget={false}
                seatIndex={0}
                scaleMult={isSix ? 1.14 : 1.22}
                isAngry={false}
                colorId={cust.colorId}
              />
            </g>
          );
        })}

      {/* Bistro Stylist Standing Behind Table During 12s Orbit */}
      {!aiScreenshotMode && !hideSvgPeople && isSettingUpDecor && stylistHopPos.behindTable && (
        <BistroStylistSVG
          x={stylistHopPos.x}
          y={stylistHopPos.y}
          scale={1.12}
          facing={stylistHopPos.facing}
          isWorking
        />
      )}

      {hide3DProps ? (
        <rect
          x={topLocalX - tw / 2 - 42}
          y={topLocalY - th / 2 - 14}
          width={tw + 84}
          height={th + 68}
          rx={24}
          fill="transparent"
        />
      ) : (
        <>
          <ExtrudedDioramaTableSVG
            worldTheme={worldTheme}
            tw={tw}
            th={th}
            frontDepth={frontDepth}
            projectedX={p.x}
            isFurnitureUpgraded={isFurnitureUpgraded}
            blackoutBg={hideShadows}
            slotX={slot.x}
            slotY={slot.y}
            roomSize={roomSize}
            tablePerspective={tablePerspective}
          />

          {!hideActors && isDirty && (
            projectLocal ? (
              <path
                d={ptsToSvgPathD(
                  sampleProjectedRoundedRectPts(-tw / 2 + 2, -th / 2 + 2, tw - 4, th - 4, 16, projectLocal, 3)
                )}
                fill="#F43F5E"
                fillOpacity="0.22"
                pointerEvents="none"
              />
            ) : (
              <rect
                x={-tw / 2 + 2}
                y={-th / 2 + 2}
                width={tw - 4}
                height={th - 4}
                rx={16}
                fill="#F43F5E"
                fillOpacity="0.22"
                pointerEvents="none"
              />
            )
          )}

          {(isEmpty || hideActors) && !slot.isDecorated && (
            <g opacity="0.95">
              {projectLocal ? (
                <path
                  d={ptsToSvgPathD(
                    sampleProjectedRoundedRectPts(-11, -th / 2 + 14, 22, th - 28, 4, projectLocal, 2)
                  )}
                  fill={worldTheme.runnerColor}
                  opacity="0.72"
                />
              ) : (
                <rect
                  x="-11"
                  y={-th / 2 + 14}
                  width="22"
                  height={th - 28}
                  rx="4"
                  fill={worldTheme.runnerColor}
                  opacity="0.72"
                />
              )}
              <circle cx="0" cy="2" r="7.5" fill={worldTheme.potDark} />
              <circle cx="0" cy="0" r="7.5" fill={worldTheme.potRim} />
              <circle cx="-3" cy="-3" r="3.4" fill={worldTheme.berryA} />
              <circle cx="3" cy="0.5" r="2.8" fill={worldTheme.berryB} />
              <circle cx="-1" cy="2.5" r="2.2" fill="#FFFDF7" />
            </g>
          )}

          <TableCandleDecorSVG
            x={0}
            y={0}
            tw={tw}
            th={th}
            frontDepth={frontDepth}
            isDirty={hideActors ? false : isDirty}
            isDecorated={Boolean(slot.isDecorated)}
            setupTimerSec={hideActors ? 0 : (slot.decorSetupTimerSec ?? 0)}
            worldNumber={worldTheme.worldNumber}
            isFurnitureUpgraded={isFurnitureUpgraded}
            projectLocal={projectLocal}
          />
        </>
      )}

      {/* Bistro Stylist Orbiting Front/Sides or Celebrating */}
      {!hideActors && !hideSvgPeople && isSettingUpDecor && !stylistHopPos.behindTable && (
        <BistroStylistSVG
          x={stylistHopPos.x}
          y={stylistHopPos.y}
          scale={1.12}
          facing={stylistHopPos.facing}
          isWorking
        />
      )}
      {!hideActors && !hideSvgPeople && isFinishingDecor && (
        <BistroStylistSVG
          x={heartsX}
          y={hide3DProps ? heartsY : frontCenterY + frontDepth + 14}
          scale={1.18}
          facing="down"
          isCelebrating
        />
      )}

      {/* Dirty Table Clutter & Scrubbing Progress */}
      {!hideActors && isDirty && (!hide3DProps || isCleaningThisTable) && (
        <g
          transform={
            hide3DProps
              ? `translate(${topLocalX.toFixed(1)}, ${topLocalY.toFixed(1)})`
              : undefined
          }
        >
          <DirtyTableClutterSVG
            isLarge={isLarge}
            isCleaning={isCleaningThisTable}
            cleanProgress={effectiveCleanProgress}
          />
        </g>
      )}

      {/* Served Dishes while Eating (2D only; 3D plates render on tabletop in 3D mode) */}
      {!hideActors &&
        !hide3DProps &&
        party?.phase === 'EATING' &&
        seatedList.map((cust, sIdx) => {
          const seat = seats[sIdx];
          if (!cust || !seat) return null;
          const [dx, dy] = projectLocal
            ? projectLocal(seat.dishX, seat.dishY)
            : [seat.dishX, seat.dishY];
          return (
            <ServedDishSVG
              key={cust.id}
              x={dx}
              y={dy}
              dishSeed={cust.avatarVariant + sIdx}
              eatProgress={eatProgress}
            />
          );
        })}

      {/* Served Dessert Plates while Eating Dessert */}
      {!hideActors &&
        !hide3DProps &&
        party?.phase === 'EATING_DESSERT' &&
        seatedList.map((cust, sIdx) => {
          const seat = seats[sIdx];
          if (!cust || !seat) return null;
          const [dx, dy] = projectLocal
            ? projectLocal(seat.dishX, seat.dishY)
            : [seat.dishX, seat.dishY];
          return (
            <DessertPlateSVG
              key={`des-${cust.id}`}
              x={dx}
              y={dy}
              scale={1.08}
              eatProgress={eatProgress}
            />
          );
        })}

      {/* Pre-Meal Savory Tapas Appetizer Plates */}
      {!hideActors &&
        !hide3DProps &&
        party?.tapasEatTimerSec &&
        party.tapasEatTimerSec > 0 &&
        seatedList.map((cust, sIdx) => {
          const seat = seats[sIdx];
          if (!cust || !seat) return null;
          const [dx, dy] = projectLocal
            ? projectLocal(seat.dishX, seat.dishY)
            : [seat.dishX, seat.dishY];
          return (
            <TapasPlateSVG
              key={`tapas-${cust.id}`}
              x={dx}
              y={dy}
              scale={1.06}
              eatProgress={tapasEatProgress}
            />
          );
        })}

      {/* Customer Open Menu Books layered ABOVE the tabletop during READING_MENU */}
      {!hideActors &&
        party?.phase === 'READING_MENU' &&
        seats.map((seat, sIdx) => {
          const customer = seatedList[sIdx];
          if (!customer) return null;
          const matchPopup = party.seatMatchPopups?.[sIdx] ?? null;
          const isSeatMatchHappy = Boolean(matchPopup && matchPopup.timerSec > 0);
          const isSeatHappy =
            isSeatMatchHappy ||
            isCelebratingPayment ||
            Boolean(party.happyTimerSec && party.happyTimerSec > 0);
          if (isSeatHappy) return null;

          const isSeatServed =
            party.orderStatus === 'SERVED' ||
            Boolean(party.tapasEatTimerSec && party.tapasEatTimerSec > 0);
          const showSeatAngry = isAngry && !isSeatServed;
          const showSeatAnnoyed =
            Boolean(party.annoyedTimerSec && party.annoyedTimerSec > 0) && !showSeatAngry;

          const seatProj = projectLocal
            ? projectFloorAtHeight(slot.x + seat.x, slot.y + seat.y, seatElevY, roomSize)
            : null;
          const [seatLocalX, seatLocalY] = seatProj
            ? [(seatProj.x - p.x) * invScale, (seatProj.y - p.y) * invScale]
            : [seat.x, seat.y];
          const seatDepthScale = seatProj ? seatProj.scale * invScale : 1;

          return (
            <g
              key={`menu-book-${sIdx}`}
              transform={
                projectLocal
                  ? `translate(${seatLocalX.toFixed(1)}, ${seatLocalY.toFixed(1)}) scale(${seatDepthScale.toFixed(3)}) translate(${(-seat.x).toFixed(1)}, ${(-seat.y).toFixed(1)})`
                  : undefined
              }
              pointerEvents="none"
            >
              <ExtrudedCharacterWrapperSVG
                projectedX={p.x + seatLocalX * p.scale}
                blackoutBg={true}
              >
                <CustomerReadingMenuBookSVG
                  x={seat.x + (seat.side === 'left' ? 2 : -2)}
                  y={seat.y + seatedCustomerOffsetY}
                  facing={seat.facing}
                  seatIndex={sIdx + idx * 6}
                  scaleMult={isSix ? 1.14 : 1.22}
                  hasTenseFace={showSeatAngry || showSeatAnnoyed}
                />
              </ExtrudedCharacterWrapperSVG>
            </g>
          );
        })}

      {/* Elevated Tabletop Status Bubbles, Badges & Cravings (lifted to TABLE_TOP_Y in 3D mode) */}
      <g
        transform={
          hide3DProps
            ? `translate(${topLocalX.toFixed(1)}, ${topLocalY.toFixed(1)})`
            : undefined
        }
      >
        {/* Table Editor Tabletop Badge & Selection Highlight */}
        {tableEditorMode && (
          <g pointerEvents="none">
          <rect
            x="-46"
            y="-15"
            width="92"
            height="30"
            rx="9"
            fill={
              editorStatus && !editorStatus.isValid
                ? '#881337'
                : isEditorSelected
                ? '#1E1118'
                : '#120D14'
            }
            fillOpacity="0.9"
            stroke={
              editorStatus && !editorStatus.isValid
                ? '#FB7185'
                : isEditorSelected
                ? '#FDE047'
                : '#34D399'
            }
            strokeWidth={isEditorSelected ? '2.6' : '1.8'}
          />
          <text
            x="0"
            y="4.5"
            textAnchor="middle"
            fill={
              editorStatus && !editorStatus.isValid
                ? '#FECDD3'
                : isEditorSelected
                ? '#FDE047'
                : '#FFFDF7'
            }
            fontSize="13.5"
            fontWeight="900"
            fontFamily="JetBrains Mono, monospace"
          >
            T{slot.tableNumber} · {slot.capacity}p
          </text>
        </g>
      )}

      {/* Reading Menu Bubble */}
      {!hideActors && party?.phase === 'READING_MENU' && (
        <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -10)`} pointerEvents="none">
          <rect x="-20" y="-12" width="40" height="24" rx="10" fill="#B49B7A" />
          <rect x="-20" y="-14" width="40" height="24" rx="10" fill="#FFFDF7" />
          <rect x="-11" y="-8" width="10" height="12" rx="2" fill="#92400E" />
          <rect x="1" y="-8" width="10" height="12" rx="2" fill="#B45309" />
          <line x1="0" y1="-8" x2="0" y2="4" stroke="#FEF3C7" strokeWidth="1.5" />
        </g>
      )}

      {/* Ready to Order Bubble */}
      {!hideActors &&
        party?.phase === 'READY_TO_ORDER' &&
        party.orderStatus === 'WAITING_ORDER' && (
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
              <path
                d="M -9 2 A 9 7.5 0 0 1 9 2 Z"
                fill={isSelectedTable ? '#2A1824' : '#2E856E'}
              />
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

      {/* Cooking Status Indicator (Pot + Table Number) */}
      {!hideActors && isCookingOrReady && party.orderStatus === 'COOKING' && (
        <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -4)`} pointerEvents="none">
          <rect x="-29" y="-12" width="58" height="30" rx="15" fill="#26141F" />
          <rect x="-29" y="-15" width="58" height="29" rx="15" fill="#4B303D" />
          <g transform="translate(-11, 2)">
            <rect x="-7" y="-5" width="14" height="9" rx="3" fill="#F7BA55" />
            <rect x="-9" y="-4" width="18" height="2" rx="1" fill="#FDE68A" />
            <path
              d="M -3 -8 Q -4 -11 -2 -13"
              fill="none"
              stroke="#FFFDF7"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M 3 -8 Q 4 -11 2 -13"
              fill="none"
              stroke="#FFFDF7"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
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

      {/* Ready on Pass Indicator (Green Cloche + Table Number) */}
      {!hideActors && isCookingOrReady && party.orderStatus === 'READY_ON_PASS' && (
        <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -6)`} pointerEvents="none">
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

      {/* Dessert Craving Bubble */}
      {!hideActors && party?.phase === 'WAITING_DESSERT' && (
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

      {/* Pre-Meal Tapas Craving Bubble */}
      {!hideActors && needsPreMealTapas && (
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

      {/* Tourist Photo Request Camera Bubble */}
      {!hideActors && party?.photoPending && (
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

      {/* Food Critic Rosette Seal */}
      {!hideActors && party?.isCritic && !isCelebratingPayment && (
        <CriticRosetteSVG x={0} y={-44} scale={1.04} />
      )}

      {/* Held Tray Delivery Arrow Indicator */}
      {!hideActors && hasHeldTrayForThisTable && (
        <g transform={`translate(0, ${-th / 2 - 22})`} pointerEvents="none">
          <g className="animate-float-bubble">
            <ellipse cx="0" cy="4" rx="16" ry="7" fill="#B45309" />
            <ellipse cx="0" cy="1" rx="16" ry="7" fill="#FDE68A" />
            <path d="M -8 1 L 0 9 L 8 1 Z" fill="#F59E0B" />
          </g>
        </g>
      )}

      {/* Angry Particles */}
      {!hideActors && isAngry && !isCelebratingPayment && (
        <AngryParticlesGroup x={0} y={-th / 2 - 8} />
      )}
      </g>

      {/* Patience Hearts Bar (centered horizontally beneath front edge of table in 1-point perspective) */}
      {!hideActors && party && !isCelebratingPayment && (
        <PatienceHeartsBarSVG
          x={heartsX}
          y={heartsY}
          hearts={party.hearts}
          calmFreezeSec={party.calmFreezeSec ?? 0}
        />
      )}
    </g>
  );
};

export const DioramaTableEntitySVG = React.memo(DioramaTableEntitySVGInner);
