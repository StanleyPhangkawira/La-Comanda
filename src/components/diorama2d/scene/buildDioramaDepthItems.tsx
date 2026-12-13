import React from 'react';
import {
  CookingTicket,
  TableSlot,
} from '../../../types/game';
import { BUS_CLEAN_SECONDS } from '../../../engine/floorSimHelpers';
import { getBusCleanDurationForSlot } from '../../../engine/worldMechanics';
import { resolveBarLeadSlotIndex } from '../../../engine/counterBarLogic';
import { DioramaRoomSize } from '../dioramaPerspective';
import type { RoomProjectionApi } from '../perspective/RoomProjectionContext';
import { DragState, DropHitTarget } from '../../floor/floorCoords';
import { DioramaServerActorState, buildDioramaStaticGeo } from './dioramaStationCoords';
import { DioramaTableEntitySVG } from './DioramaTableEntitySVG';
import {
  DioramaPackagingStationItemSVG,
  DioramaPhoneStationItemSVG,
  DioramaVinylStationItemSVG,
} from './DioramaFrontStationsSVG';

export interface DepthItem {
  sortY: number;
  key: string;
  node: React.ReactNode;
}

export interface BuildDioramaDepthItemsParams {
  proj: RoomProjectionApi;
  staticGeo: ReturnType<typeof buildDioramaStaticGeo>;
  roomSize: DioramaRoomSize;
  roomLayoutRev: number;
  slots: TableSlot[];
  server: DioramaServerActorState;
  heldTrays: CookingTicket[];
  tablePerspective: boolean;
  hideHighFreqInScene: boolean;
  hide2DCharacterDragGhosts?: boolean;
  isMobileLayout?: boolean;
  isStartingPeriod: boolean;
  isOldStartingPhase: boolean;
  showingPrevLayout: boolean;
  selectedSlotIndex: number | null;
  inspectedEmptyTableIdx?: number | null;
  cleaningSlotIndex: number | null;
  cleaningProgress: number;
  dragState: DragState | null;
  hoveredHit: DropHitTarget;
  showVinyl: boolean;
  showPhone: boolean;
  isValidPackagingTarget: boolean;
  isHoveredPackagingTarget: boolean;
  hasTableClickHandler: boolean;
  handleClickTableEntity: (slot: TableSlot) => void;
  onClickVinyl?: () => void;
  onClickPackaging?: () => void;
  onClickPhone?: () => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: 'up' | 'down' | 'left' | 'right') => void;
}

export function buildDioramaDepthItems(p: BuildDioramaDepthItemsParams): DepthItem[] {
  const {
    proj,
    staticGeo,
    roomSize,
    roomLayoutRev,
    slots,
    server,
    heldTrays,
    tablePerspective,
    hideHighFreqInScene,
    hide2DCharacterDragGhosts = false,
    isMobileLayout = false,
    isStartingPeriod,
    isOldStartingPhase,
    showingPrevLayout,
    selectedSlotIndex,
    inspectedEmptyTableIdx = null,
    cleaningSlotIndex,
    cleaningProgress,
    dragState,
    hoveredHit,
    showVinyl,
    showPhone,
    isValidPackagingTarget,
    isHoveredPackagingTarget,
    hasTableClickHandler,
    handleClickTableEntity,
    onClickVinyl,
    onClickPackaging,
    onClickPhone,
    onSelectWalkTarget,
  } = p;

  const { shiftWalkCoords, vinylPt, packagingPt, phonePt } = staticGeo;
  const depthItems: DepthItem[] = [];

  slots.forEach((slot, idx) => {
    const isSix = slot.capacity === 6;
    const isLarge = slot.capacity >= 4;
    const isDirty = slot.state === 'DIRTY';
    const isSelectedTable = !showingPrevLayout && selectedSlotIndex === slot.slotIndex;

    const isBeingCleanedFromServer =
      !showingPrevLayout &&
      isDirty &&
      server.activeTask?.type === 'BUS' &&
      server.activeTask.slotIndex === slot.slotIndex &&
      (server.taskWaitSec ?? 0) > 0;
    const isCleaningThisTable =
      !hideHighFreqInScene &&
      (isBeingCleanedFromServer || (isDirty && cleaningSlotIndex === slot.slotIndex));
    const busDurationSec = getBusCleanDurationForSlot(slot, BUS_CLEAN_SECONDS);
    const effectiveCleanProgress = isBeingCleanedFromServer
      ? Math.max(0, Math.min(1, 1 - (server.taskWaitSec ?? 0) / busDurationSec))
      : isCleaningThisTable
      ? cleaningProgress
      : 0;

    const isHovered =
      dragState?.type === 'PARTY' && dragState.hoveredTableIdx !== null
        ? dragState.hoveredTableIdx === slot.slotIndex
        : hoveredHit?.kind === 'TABLE' &&
          resolveBarLeadSlotIndex(slots, hoveredHit.slot.slotIndex) === slot.slotIndex;
    const hasHeldTrayForThisTable = heldTrays.some(
      (t) => t.targetType !== 'PACKAGING' && t.slotIndex === slot.slotIndex
    );

    const pt = proj.projectFloor(slot.x, slot.y, roomSize);
    depthItems.push({
      key: `table-${showingPrevLayout ? 'prev' : 'curr'}-${slot.slotIndex}`,
      sortY: pt.y + (isSix ? 64 : isLarge ? 56 : 36) * pt.scale,
      node: (
        <DioramaTableEntitySVG
          key={`table-${showingPrevLayout ? 'prev' : 'curr'}-${slot.slotIndex}`}
          slot={slot}
          idx={idx}
          roomSize={roomSize}
          projectionRev={roomLayoutRev}
          tablePerspective={tablePerspective}
          isStartingPeriod={isStartingPeriod}
          isOldStartingPhase={isOldStartingPhase}
          showingPrevLayout={showingPrevLayout}
          isSelectedTable={isSelectedTable}
          isInspectedEmpty={
            inspectedEmptyTableIdx === slot.slotIndex &&
            !slot.isLocked &&
            slot.state === 'EMPTY' &&
            !slot.party
          }
          isCleaningThisTable={isCleaningThisTable}
          effectiveCleanProgress={effectiveCleanProgress}
          isHovered={isHovered}
          activeDrag={dragState}
          hide2DCharacterDragGhosts={hide2DCharacterDragGhosts}
          isMobileLayout={isMobileLayout}
          hasHeldTrayForThisTable={hasHeldTrayForThisTable}
          hasClickHandler={hasTableClickHandler}
          onClickTableEntity={handleClickTableEntity}
        />
      ),
    });
  });

  if (showVinyl) {
    depthItems.push({
      key: 'vinyl-station',
      sortY: vinylPt.y + 26 * vinylPt.scale,
      node: (
        <DioramaVinylStationItemSVG
          key="vinyl-station"
          vinylPt={vinylPt}
          vinylWalkX={shiftWalkCoords.vinylWalkX}
          vinylWalkY={shiftWalkCoords.vinylWalkY}
          isStartingPeriod={isStartingPeriod}
          onClickVinyl={onClickVinyl}
          onSelectWalkTarget={onSelectWalkTarget}
        />
      ),
    });
  }

  if (showPhone) {
    depthItems.push({
      key: 'packaging-station',
      sortY: packagingPt.y + 26 * packagingPt.scale,
      node: (
        <DioramaPackagingStationItemSVG
          key="packaging-station"
          packagingPt={packagingPt}
          packagingWalkX={shiftWalkCoords.packagingWalkX}
          packagingWalkY={shiftWalkCoords.packagingWalkY}
          isStartingPeriod={isStartingPeriod}
          isValidPackagingTarget={isValidPackagingTarget}
          isHoveredPackagingTarget={isHoveredPackagingTarget}
          onClickPackaging={onClickPackaging}
          onSelectWalkTarget={onSelectWalkTarget}
        />
      ),
    });

    depthItems.push({
      key: 'phone-station',
      sortY: phonePt.y + 26 * phonePt.scale,
      node: (
        <DioramaPhoneStationItemSVG
          key="phone-station"
          phonePt={phonePt}
          phoneWalkX={shiftWalkCoords.phoneWalkX}
          phoneWalkY={shiftWalkCoords.phoneWalkY}
          isStartingPeriod={isStartingPeriod}
          onClickPhone={onClickPhone}
          onSelectWalkTarget={onSelectWalkTarget}
        />
      ),
    });
  }

  depthItems.sort((a, b) => a.sortY - b.sortY);
  return depthItems;
}
