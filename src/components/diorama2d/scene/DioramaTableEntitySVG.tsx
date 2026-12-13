import React from 'react';
import { TableSlot } from '../../../types/game';
import { resolveTableSurfaceElevationY } from '../../../engine/floorTopology';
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
import { computeDioramaTableState } from './dioramaTableLogic';
import { DioramaTableBubblesSVG } from './DioramaTableBubblesSVG';
import { DioramaTableSeatsAndMenusSVG } from './DioramaTableSeatsAndMenusSVG';
import {
  getBarSpanCenterOffsetX,
  isCounterBarCompanion,
} from '../../../engine/counterBarLogic';

export interface DioramaTableEntitySVGProps {
  slot: TableSlot;
  idx: number;
  roomSize: DioramaRoomSize;
  projectionRev?: number;
  tablePerspective: boolean;
  isStartingPeriod: boolean;
  isOldStartingPhase: boolean;
  showingPrevLayout: boolean;
  isSelectedTable: boolean;
  isInspectedEmpty?: boolean;
  isCleaningThisTable: boolean;
  effectiveCleanProgress: number;
  isHovered: boolean;
  activeDrag: DragState | null;
  hide2DCharacterDragGhosts?: boolean;
  isMobileLayout?: boolean;
  hasHeldTrayForThisTable: boolean;
  hasClickHandler: boolean;
  onClickTableEntity: (slot: TableSlot) => void;
}

const DioramaTableEntitySVGInner: React.FC<DioramaTableEntitySVGProps> = ({
  slot,
  idx,
  roomSize,
  tablePerspective,
  isStartingPeriod,
  isOldStartingPhase,
  showingPrevLayout,
  isSelectedTable,
  isInspectedEmpty = false,
  isCleaningThisTable,
  effectiveCleanProgress,
  isHovered,
  activeDrag,
  hide2DCharacterDragGhosts = false,
  isMobileLayout = false,
  hasHeldTrayForThisTable,
  hasClickHandler,
  onClickTableEntity,
}) => {
  const st = computeDioramaTableState({ slot, idx, isHovered, activeDrag });
  const { party, isLarge, tw, th, isDirty } = st;
  const proj = useRoomProjection();

  const floorElevY = resolveTableSurfaceElevationY(slot, proj.buildTopologyContext(roomSize));
  const p =
    floorElevY !== 0
      ? proj.projectFloorAtHeight(slot.x, slot.y, floorElevY, roomSize)
      : proj.projectFloor(slot.x, slot.y, roomSize);
  const projectLocal = tablePerspective
    ? proj.createTableLocalProjector(slot.x, slot.y, p, roomSize)
    : undefined;

  const isCounterBar = slot.tableVariant === 'COUNTER_BAR';
  const isBarCompanion = isCounterBarCompanion(slot);
  const barGroupOffsetX =
    isCounterBar && !isBarCompanion
      ? getBarSpanCenterOffsetX(slot.barSpan ?? party?.size ?? 1)
      : 0;
  const invScale = 1 / Math.max(0.05, p.scale);
  const topAnchorX = slot.x + barGroupOffsetX;
  const topAnchorY = isCounterBar ? slot.y - 24 : slot.y;
  const topCenterPt = proj.projectFloorAtHeight(
    topAnchorX,
    topAnchorY,
    floorElevY + DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y,
    roomSize
  );
  const topLocalX = (topCenterPt.x - p.x) * invScale;
  const topLocalY = (topCenterPt.y - p.y) * invScale;
  const stoolHitCenterPt = isCounterBar
    ? proj.projectFloorAtHeight(slot.x, slot.y - 24, floorElevY + DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y, roomSize)
    : topCenterPt;
  const stoolHitLocalX = (stoolHitCenterPt.x - p.x) * invScale;
  const stoolHitLocalY = (stoolHitCenterPt.y - p.y) * invScale;
  const frontSkirtBottomPt = proj.projectFloorAtHeight(
    topAnchorX,
    isCounterBar ? slot.y + 34 : slot.y + th / 2,
    floorElevY + DIORAMA_3D_ELEVATIONS.TABLE_SKIRT_BOTTOM_Y,
    roomSize
  );
  const heartsX = (frontSkirtBottomPt.x - p.x) * invScale;
  const heartsY = (frontSkirtBottomPt.y - p.y) * invScale + 13;
  const seatElevY = floorElevY + DIORAMA_3D_ELEVATIONS.CHAIR_SEAT_Y;
  const customerScaleMult = isCounterBar ? 1.18 : st.isSix ? 1.14 : 1.22;

  return (
    <g
      transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) scale(${p.scale.toFixed(3)})`}
      opacity={isOldStartingPhase && !showingPrevLayout ? 0.48 : 1}
      data-diorama-interactive="true"
      className={!isStartingPeriod && hasClickHandler ? 'cursor-pointer' : undefined}
      onClick={(e) => {
        if (!hasClickHandler) return;
        e.stopPropagation();
        if (isStartingPeriod) return;
        onClickTableEntity(slot);
      }}
    >
      {!hide2DCharacterDragGhosts && (
        <DioramaTableSeatsAndMenusSVG
          slot={slot}
          roomSize={roomSize}
          st={st}
          p={p}
          invScale={invScale}
          seatElevY={seatElevY}
          seatedCustomerOffsetY={-14}
          customerScaleMult={customerScaleMult}
          activeDrag={activeDrag}
          projectLocal={projectLocal}
        />
      )}

      {/* 3D Transparent Click Hitbox */}
      <rect
        x={isCounterBar ? stoolHitLocalX - 44 : topLocalX - tw / 2 - 42}
        y={isCounterBar ? stoolHitLocalY - 36 : topLocalY - th / 2 - 14}
        width={isCounterBar ? 88 : tw + 84}
        height={isCounterBar ? 112 : th + 68}
        rx={isCounterBar ? 12 : 24}
        fill="transparent"
      />

      {/* Dirty Table Scrubbing Progress */}
      {!isBarCompanion && isDirty && isCleaningThisTable && (
        <g transform={`translate(${topLocalX.toFixed(1)}, ${topLocalY.toFixed(1)})`}>
          <DirtyTableClutterSVG
            isLarge={isLarge}
            isCleaning={isCleaningThisTable}
            cleanProgress={effectiveCleanProgress}
            hideClutter={true}
          />
        </g>
      )}

      {/* Elevated Tabletop Status Bubbles, Badges & Cravings */}
      {!isBarCompanion && (
        <DioramaTableBubblesSVG
          slot={slot}
          party={party}
          th={th}
          topLocalX={topLocalX}
          topLocalY={topLocalY}
          isSelectedTable={isSelectedTable}
          isInspectedEmpty={isInspectedEmpty}
          isCookingOrReady={st.isCookingOrReady}
          needsPreMealTapas={st.needsPreMealTapas}
          isCelebratingPayment={st.isCelebratingPayment}
          hasHeldTrayForThisTable={hasHeldTrayForThisTable}
          isAngry={st.isAngry}
          isMobileLayout={isMobileLayout}
        />
      )}

      {/* Patience Hearts Bar */}
      {!isBarCompanion && party && !st.isCelebratingPayment && (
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
