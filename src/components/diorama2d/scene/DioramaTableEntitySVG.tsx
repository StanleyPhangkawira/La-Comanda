import React from 'react';
import { BistroColor, TableSlot } from '../../../types/game';
import { LevelFloorDiffSummary } from '../../../engine/tableProgression';
import { buildFloorTopologyContext, getFloorElevationAt } from '../../../engine/floorTopology';
import { WorldThemePalette } from '../../../data/worldThemes';
import {
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
  createTableLocalProjector,
  projectFloor,
  projectFloorAtHeight,
} from '../dioramaPerspective';
import { ExtrudedCharacterWrapperSVG } from '../DioramaExtrudedEntitiesSVG';
import { DragState } from '../../floor/floorCoords';
import {
  BoothChairSVG,
  DirtyTableClutterSVG,
  PatienceHeartsBarSVG,
} from '../../floor/FloorSharedWidgetsSVGs';
import {
  BistroStylistSVG,
  CustomerReadingMenuBookSVG,
  VoxelCustomerSVG,
} from '../../VoxelCustomerSVG';
import { TableSlotValidation } from '../../../utils/tableEditorLayout';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { computeDioramaTableState } from './dioramaTableLogic';
import { DioramaTableBubblesSVG } from './DioramaTableBubblesSVG';
import {
  DioramaTable2DSurfaceAndDishesSVG,
  DioramaTableAuraAndDiffSVG,
} from './DioramaTableLegacy2DLayerSVG';
import {
  getBarSpanCenterOffsetX,
  isCounterBarCompanion,
} from '../../../engine/counterBarLogic';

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
  const st = computeDioramaTableState({
    slot,
    idx,
    diffEntry,
    isStartingPeriod,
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
    isSelectedTable,
    isBaseGameInteractive,
    playtestMode,
    selectedPartySize,
    hideActors,
    hide3DProps,
  });

  const { party, isSix, isLarge, tw, th, frontDepth, seats, isEmpty, isDirty } = st;

  const floorElevY = hide3DProps
    ? getFloorElevationAt(slot.x, slot.y, buildFloorTopologyContext(roomSize))
    : 0;
  const p =
    floorElevY !== 0
      ? projectFloorAtHeight(slot.x, slot.y, floorElevY, roomSize)
      : projectFloor(slot.x, slot.y, roomSize);
  const projectLocal = tablePerspective
    ? createTableLocalProjector(slot.x, slot.y, p, roomSize)
    : undefined;
  const [frontCenterX, frontCenterY] = projectLocal ? projectLocal(0, th / 2) : [0, th / 2];

  const isCounterBar = slot.tableVariant === 'COUNTER_BAR';
  const isBarCompanion = isCounterBarCompanion(slot);
  const barGroupOffsetX =
    isCounterBar && !isBarCompanion
      ? getBarSpanCenterOffsetX(slot.barSpan ?? party?.size ?? 1)
      : 0;
  const invScale = 1 / Math.max(0.05, p.scale);
  const topAnchorX = slot.x + barGroupOffsetX;
  const topAnchorY = isCounterBar ? slot.y - 24 : slot.y;
  const topCenterPt = hide3DProps
    ? projectFloorAtHeight(topAnchorX, topAnchorY, floorElevY + DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y, roomSize)
    : p;
  const topLocalX = hide3DProps ? (topCenterPt.x - p.x) * invScale : barGroupOffsetX;
  const topLocalY = hide3DProps ? (topCenterPt.y - p.y) * invScale : 0;
  const stoolHitCenterPt =
    hide3DProps && isCounterBar
      ? projectFloorAtHeight(slot.x, slot.y - 24, floorElevY + DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y, roomSize)
      : topCenterPt;
  const stoolHitLocalX = hide3DProps ? (stoolHitCenterPt.x - p.x) * invScale : 0;
  const stoolHitLocalY = hide3DProps ? (stoolHitCenterPt.y - p.y) * invScale : 0;
  const frontSkirtBottomPt = hide3DProps
    ? projectFloorAtHeight(
        topAnchorX,
        isCounterBar ? slot.y + 34 : slot.y + th / 2,
        floorElevY + DIORAMA_3D_ELEVATIONS.TABLE_SKIRT_BOTTOM_Y,
        roomSize
      )
    : null;
  const heartsX = frontSkirtBottomPt
    ? (frontSkirtBottomPt.x - p.x) * invScale
    : frontCenterX + barGroupOffsetX;
  const heartsY = frontSkirtBottomPt
    ? (frontSkirtBottomPt.y - p.y) * invScale + 13
    : frontCenterY + frontDepth + 16;
  const seatElevY = hide3DProps ? floorElevY + DIORAMA_3D_ELEVATIONS.CHAIR_SEAT_Y : 0;
  const seatedCustomerOffsetY = hide3DProps ? -14 : -8;
  const customerScaleMult = isCounterBar ? 1.18 : isSix ? 1.14 : 1.22;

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
          onEditorTargetPointerDown(e, { kind: 'TABLE', slotIndex: slot.slotIndex }, slot.x, slot.y);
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
      {/* Legacy 2D-only Drop Aura & Starting Diff Outline (3D mode renders depth-tested outlines in Three.js) */}
      {!hide3DProps && (
        <DioramaTableAuraAndDiffSVG
          tw={tw}
          th={th}
          frontDepth={frontDepth}
          projectLocal={projectLocal}
          aiScreenshotMode={aiScreenshotMode}
          isOldStartingPhase={isOldStartingPhase}
          isDiffChanged={st.isDiffChanged}
          diffEntry={diffEntry}
          didFurnitureUpgrade={didFurnitureUpgrade}
          showAura={st.showAura}
          isInvalidHoverDrop={st.isInvalidHoverDrop}
          isValidDessertTarget={st.isValidDessertTarget}
          isValidTapasTarget={st.isValidTapasTarget}
          isValidStylistDrop={st.isValidStylistDrop}
          isValidDrinkTarget={st.isValidDrinkTarget}
          previewMatchCount={st.previewMatchCount}
          isValidTrayDrop={st.isValidTrayDrop}
          isSelectedTable={isSelectedTable}
          isHovered={isHovered}
        />
      )}

      {/* Seats & Seated Customers */}
      {seats.map((seat, sIdx) => {
        const customer = st.seatedList[sIdx];
        const seatColor = slot.seatColors[sIdx] ?? null;
        const matchPopup = party?.seatMatchPopups?.[sIdx] ?? null;
        const isHappy =
          Boolean(matchPopup && matchPopup.timerSec > 0) ||
          st.isCelebratingPayment ||
          Boolean(party && (party.happyTimerSec ?? 0) > 0);
        const previewMatch =
          (isHovered && st.seatPreviewMatches[sIdx]) ||
          (st.isLegacySeatTarget &&
            selectedWaitingPartyColor !== null &&
            seatColor === selectedWaitingPartyColor);
        const isLeadSnap =
          (st.isPreviewingDragHere && st.leadSnapSeatIdx === sIdx) ||
          (st.isLegacySeatTarget && !previewMatch);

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
                  x={seat.x + (seat.facing === 'back' ? 0 : seat.side === 'left' ? 2 : -2)}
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
                  scaleMult={customerScaleMult}
                  isAngry={st.isAngry}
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
        st.animatedPreviewEntries.map(({ cust, seatX, seatY, facing }) => {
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
                scaleMult={customerScaleMult}
                isAngry={false}
                colorId={cust.colorId}
              />
            </g>
          );
        })}

      {/* Bistro Stylist Standing Behind Table */}
      {!aiScreenshotMode && !hideSvgPeople && st.isSettingUpDecor && st.stylistHopPos.behindTable && (
        <BistroStylistSVG
          x={st.stylistHopPos.x}
          y={st.stylistHopPos.y}
          scale={1.12}
          facing={st.stylistHopPos.facing}
          isWorking
        />
      )}

      {/* 3D Transparent Click Hitbox vs Legacy 2D Extruded Surface & Dishes */}
      {hide3DProps ? (
        <rect
          x={isCounterBar ? stoolHitLocalX - 44 : topLocalX - tw / 2 - 42}
          y={isCounterBar ? stoolHitLocalY - 36 : topLocalY - th / 2 - 14}
          width={isCounterBar ? 88 : tw + 84}
          height={isCounterBar ? 112 : th + 68}
          rx={isCounterBar ? 12 : 24}
          fill="transparent"
        />
      ) : (
        <DioramaTable2DSurfaceAndDishesSVG
          slot={slot}
          worldTheme={worldTheme}
          tw={tw}
          th={th}
          frontDepth={frontDepth}
          projectedX={p.x}
          isFurnitureUpgraded={isFurnitureUpgraded}
          hideShadows={hideShadows}
          hideActors={hideActors}
          isEmpty={isEmpty}
          isDirty={isDirty}
          roomSize={roomSize}
          tablePerspective={tablePerspective}
          projectLocal={projectLocal}
          party={party}
          seats={seats}
          seatedList={st.seatedList}
          eatProgress={st.eatProgress}
          tapasEatProgress={st.tapasEatProgress}
        />
      )}

      {/* Bistro Stylist Orbiting Front/Sides or Celebrating */}
      {!hideActors && !hideSvgPeople && st.isSettingUpDecor && !st.stylistHopPos.behindTable && (
        <BistroStylistSVG
          x={st.stylistHopPos.x}
          y={st.stylistHopPos.y}
          scale={1.12}
          facing={st.stylistHopPos.facing}
          isWorking
        />
      )}
      {!hideActors && !hideSvgPeople && st.isFinishingDecor && (
        <BistroStylistSVG
          x={heartsX}
          y={hide3DProps ? heartsY : frontCenterY + frontDepth + 14}
          scale={1.18}
          facing="down"
          isCelebrating
        />
      )}

      {/* Dirty Table Scrubbing Progress (and 2D Clutter) */}
      {!isBarCompanion && !hideActors && isDirty && (!hide3DProps || isCleaningThisTable) && (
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

      {/* Customer Open Menu Books layered ABOVE the tabletop during READING_MENU */}
      {!isBarCompanion &&
        !hideActors &&
        party?.phase === 'READING_MENU' &&
        seats.map((seat, sIdx) => {
          const customer = st.seatedList[sIdx];
          if (!customer) return null;
          const matchPopup = party.seatMatchPopups?.[sIdx] ?? null;
          const isSeatHappy =
            Boolean(matchPopup && matchPopup.timerSec > 0) ||
            st.isCelebratingPayment ||
            Boolean(party.happyTimerSec && party.happyTimerSec > 0);
          if (isSeatHappy) return null;

          const isSeatServed =
            party.orderStatus === 'SERVED' ||
            Boolean(party.tapasEatTimerSec && party.tapasEatTimerSec > 0);
          const showSeatAngry = st.isAngry && !isSeatServed;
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
              <ExtrudedCharacterWrapperSVG projectedX={p.x + seatLocalX * p.scale} blackoutBg={true}>
                <CustomerReadingMenuBookSVG
                  x={seat.x + (seat.facing === 'back' ? 0 : seat.side === 'left' ? 2 : -2)}
                  y={seat.y + seatedCustomerOffsetY}
                  facing={seat.facing}
                  seatIndex={sIdx + idx * 6}
                  scaleMult={customerScaleMult}
                  hasTenseFace={showSeatAngry || showSeatAnnoyed}
                />
              </ExtrudedCharacterWrapperSVG>
            </g>
          );
        })}

      {/* Elevated Tabletop Status Bubbles, Badges & Cravings */}
      {!isBarCompanion && (
        <DioramaTableBubblesSVG
          slot={slot}
          party={party}
          th={th}
          hideActors={hideActors}
          hide3DProps={hide3DProps}
          topLocalX={topLocalX}
          topLocalY={topLocalY}
          tableEditorMode={tableEditorMode}
          editorStatus={editorStatus}
          isEditorSelected={isEditorSelected}
          isSelectedTable={isSelectedTable}
          isCookingOrReady={st.isCookingOrReady}
          needsPreMealTapas={st.needsPreMealTapas}
          isCelebratingPayment={st.isCelebratingPayment}
          hasHeldTrayForThisTable={hasHeldTrayForThisTable}
          isAngry={st.isAngry}
        />
      )}

      {/* Patience Hearts Bar */}
      {!isBarCompanion && !hideActors && party && !st.isCelebratingPayment && (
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
