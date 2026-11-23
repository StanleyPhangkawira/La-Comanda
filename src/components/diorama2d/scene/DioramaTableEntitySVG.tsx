import React from 'react';
import { BistroColor, TableSlot } from '../../../types/game';
import { LevelFloorDiffSummary } from '../../../engine/tableProgression';
import {
  getFloorElevationAt,
  resolveTableSurfaceElevationY,
} from '../../../engine/floorTopology';
import { WorldThemePalette } from '../../../data/worldThemes';
import {
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
} from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { DragState } from '../../floor/floorCoords';
import {
  DirtyTableClutterSVG,
  PatienceHeartsBarSVG,
} from '../../floor/FloorSharedWidgetsSVGs';
import { BistroStylistSVG } from '../../VoxelCustomerSVG';
import { TableSlotValidation } from '../../../utils/tableEditorLayout';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { computeDioramaTableState } from './dioramaTableLogic';
import { DioramaTableBubblesSVG } from './DioramaTableBubblesSVG';
import { DioramaTableSeatsAndMenusSVG } from './DioramaTableSeatsAndMenusSVG';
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

  const { party, isLarge, tw, th, frontDepth, isEmpty, isDirty } = st;
  const proj = useRoomProjection();

  const floorElevY = hide3DProps
    ? resolveTableSurfaceElevationY(slot, proj.buildTopologyContext(roomSize))
    : 0;
  const p =
    floorElevY !== 0
      ? proj.projectFloorAtHeight(slot.x, slot.y, floorElevY, roomSize)
      : proj.projectFloor(slot.x, slot.y, roomSize);
  const projectLocal = tablePerspective
    ? proj.createTableLocalProjector(slot.x, slot.y, p, roomSize)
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
    ? proj.projectFloorAtHeight(topAnchorX, topAnchorY, floorElevY + DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y, roomSize)
    : p;
  const topLocalX = hide3DProps ? (topCenterPt.x - p.x) * invScale : barGroupOffsetX;
  const topLocalY = hide3DProps ? (topCenterPt.y - p.y) * invScale : 0;
  const stoolHitCenterPt =
    hide3DProps && isCounterBar
      ? proj.projectFloorAtHeight(slot.x, slot.y - 24, floorElevY + DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y, roomSize)
      : topCenterPt;
  const stoolHitLocalX = hide3DProps ? (stoolHitCenterPt.x - p.x) * invScale : 0;
  const stoolHitLocalY = hide3DProps ? (stoolHitCenterPt.y - p.y) * invScale : 0;
  const frontSkirtBottomPt = hide3DProps
    ? proj.projectFloorAtHeight(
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
  const customerScaleMult = isCounterBar ? 1.18 : st.isSix ? 1.14 : 1.22;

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

      {/* Seats, Seated Customers & Animated Preview Ghosts */}
      <DioramaTableSeatsAndMenusSVG
        slot={slot}
        idx={idx}
        roomSize={roomSize}
        worldTheme={worldTheme}
        st={st}
        p={p}
        invScale={invScale}
        seatElevY={seatElevY}
        seatedCustomerOffsetY={seatedCustomerOffsetY}
        customerScaleMult={customerScaleMult}
        isCounterBar={isCounterBar}
        isBarCompanion={isBarCompanion}
        isFurnitureUpgraded={isFurnitureUpgraded}
        isSelectedTable={isSelectedTable}
        hasHeldTrayForThisTable={hasHeldTrayForThisTable}
        selectedWaitingPartyColor={selectedWaitingPartyColor}
        isHovered={isHovered}
        activeDrag={activeDrag}
        hideActors={hideActors}
        hideShadows={hideShadows}
        hide3DProps={hide3DProps}
        hideSvgPeople={hideSvgPeople}
        aiScreenshotMode={aiScreenshotMode}
        projectLocal={projectLocal}
      />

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
          seats={st.seats}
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
