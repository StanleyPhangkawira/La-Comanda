import React from 'react';
import {
  ActivePhoneCall,
  BistroColor,
  CookingTicket,
  PackagingOrderState,
  TableSlot,
} from '../../../types/game';
import { LevelFloorDiffSummary } from '../../../engine/tableProgression';
import { BUS_CLEAN_SECONDS } from '../../../engine/floorSimHelpers';
import { getBusCleanDurationForSlot } from '../../../engine/worldMechanics';
import { resolveBarLeadSlotIndex } from '../../../engine/counterBarLogic';
import { WorldThemePalette } from '../../../data/worldThemes';
import {
  DioramaRoomSize,
  ProjectedPoint,
} from '../dioramaPerspective';
import type { RoomProjectionApi } from '../perspective/RoomProjectionContext';
import { TableSlotValidation } from '../../../utils/tableEditorLayout';
import { RoomEditorTarget, isSameRoomEditorTarget } from '../../../utils/customRoomLayout';
import { DragState, DropHitTarget } from '../../floor/floorCoords';
import { DioramaServerActorState, buildDioramaStaticGeo } from './dioramaStationCoords';
import { DioramaTableEntitySVG } from './DioramaTableEntitySVG';
import {
  DioramaPackagingStationItemSVG,
  DioramaPhoneStationItemSVG,
  DioramaPlanterItemSVG,
  DioramaVinylStationItemSVG,
} from './DioramaFrontStationsSVG';
import { buildDioramaServerDepthItem } from './DioramaServerOverlaySVG';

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
  worldTheme: WorldThemePalette;
  slots: TableSlot[];
  server: DioramaServerActorState;
  serverPt: ProjectedPoint;
  heldTrays: CookingTicket[];
  passSlots: Array<CookingTicket | null>;
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  tablePerspective: boolean;
  isFurnitureUpgraded: boolean;
  isDecorUpgraded: boolean;
  didFurnitureUpgrade: boolean;
  didDecorUpgrade: boolean;
  didVinylUnlock: boolean;
  didPhoneUnlock: boolean;
  isStartingPeriod: boolean;
  isOldStartingPhase: boolean;
  showingPrevLayout: boolean;
  floorDiff: LevelFloorDiffSummary | null;
  aiScreenshotMode: boolean;
  hideRoomShell: boolean;
  hideActors: boolean;
  hideShadows: boolean;
  hide3DProps: boolean;
  hideSvgPeople: boolean;
  isBaseGameInteractive: boolean;
  playtestMode: boolean;
  selectedSlotIndex: number | null;
  selectedTrayId: string | null;
  selectedWaitingPartyColor: BistroColor | null;
  selectedPartySize: number | null;
  cleaningSlotIndex: number | null;
  cleaningProgress: number;
  dragState: DragState | null;
  hoveredHit: DropHitTarget;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  isStylistArmed: boolean;
  showVinyl: boolean;
  showPhone: boolean;
  vinylUsesRemaining: number;
  vinylActiveSec: number;
  vinylCooldownSec: number;
  isValidPackagingTarget: boolean;
  isHoveredPackagingTarget: boolean;
  tableEditorMode: boolean;
  editorSelection: RoomEditorTarget | null;
  editorDraggingTarget: RoomEditorTarget | null;
  editorValidationBySlot?: Record<number, TableSlotValidation>;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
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
    worldTheme,
    slots,
    server,
    serverPt,
    heldTrays,
    passSlots,
    activePhoneCall,
    packagingSlot,
    tablePerspective,
    isFurnitureUpgraded,
    isDecorUpgraded,
    didFurnitureUpgrade,
    didDecorUpgrade,
    didVinylUnlock,
    didPhoneUnlock,
    isStartingPeriod,
    isOldStartingPhase,
    showingPrevLayout,
    floorDiff,
    aiScreenshotMode,
    hideRoomShell,
    hideActors,
    hideShadows,
    hide3DProps,
    hideSvgPeople,
    isBaseGameInteractive,
    playtestMode,
    selectedSlotIndex,
    selectedTrayId,
    selectedWaitingPartyColor,
    selectedPartySize,
    cleaningSlotIndex,
    cleaningProgress,
    dragState,
    hoveredHit,
    isDrinkArmed,
    isDessertArmed,
    isTapasArmed,
    isStylistArmed,
    showVinyl,
    showPhone,
    vinylUsesRemaining,
    vinylActiveSec,
    vinylCooldownSec,
    isValidPackagingTarget,
    isHoveredPackagingTarget,
    tableEditorMode,
    editorSelection,
    editorDraggingTarget,
    editorValidationBySlot,
    onEditorTargetPointerDown,
    hasTableClickHandler,
    handleClickTableEntity,
    onClickVinyl,
    onClickPackaging,
    onClickPhone,
    onSelectWalkTarget,
  } = p;

  const { coords, shiftWalkCoords, vinylPt, packagingPt, phonePt, planterPts } = staticGeo;
  const depthItems: DepthItem[] = [];

  if (!hideRoomShell && !hide3DProps) {
    planterPts.forEach(({ pid, proj: p }) => {
      depthItems.push({
        key: `planter-${pid}`,
        sortY: p.y + 34 * p.scale,
        node: (
          <DioramaPlanterItemSVG
            key={`planter-${pid}`}
            proj={p}
            worldTheme={worldTheme}
            isDecorUpgraded={isDecorUpgraded}
            didDecorUpgrade={didDecorUpgrade}
          />
        ),
      });
    });
  }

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
      isBeingCleanedFromServer || (isDirty && cleaningSlotIndex === slot.slotIndex);
    const busDurationSec = getBusCleanDurationForSlot(slot, BUS_CLEAN_SECONDS);
    const effectiveCleanProgress = isBeingCleanedFromServer
      ? Math.max(0, Math.min(1, 1 - (server.taskWaitSec ?? 0) / busDurationSec))
      : isCleaningThisTable
      ? cleaningProgress
      : 0;

    const diffEntry =
      isStartingPeriod && !showingPrevLayout && floorDiff
        ? floorDiff.entries[slot.slotIndex]
        : undefined;
    const isHovered =
      dragState?.type === 'PARTY' && dragState.hoveredTableIdx !== null
        ? dragState.hoveredTableIdx === slot.slotIndex
        : hoveredHit?.kind === 'TABLE' &&
          resolveBarLeadSlotIndex(slots, hoveredHit.slot.slotIndex) === slot.slotIndex;
    const hasHeldTrayForThisTable = heldTrays.some(
      (t) => t.targetType !== 'PACKAGING' && t.slotIndex === slot.slotIndex
    );
    const isSelectedTrayForThisTable =
      selectedTrayId !== null &&
      passSlots.some(
        (t) =>
          t &&
          t.id === selectedTrayId &&
          t.targetType !== 'PACKAGING' &&
          t.slotIndex === slot.slotIndex
      );

    const editorStatus = tableEditorMode
      ? editorValidationBySlot?.[slot.slotIndex]
      : undefined;
    const isEditorSelected =
      tableEditorMode &&
      editorSelection?.kind === 'TABLE' &&
      editorSelection.slotIndex === slot.slotIndex;
    const isEditorDragging =
      tableEditorMode &&
      editorDraggingTarget?.kind === 'TABLE' &&
      editorDraggingTarget.slotIndex === slot.slotIndex;

    const p = proj.projectFloor(slot.x, slot.y, roomSize);
    depthItems.push({
      key: `table-${showingPrevLayout ? 'prev' : 'curr'}-${slot.slotIndex}`,
      sortY: p.y + (isSix ? 64 : isLarge ? 56 : 36) * p.scale,
      node: (
        <DioramaTableEntitySVG
          key={`table-${showingPrevLayout ? 'prev' : 'curr'}-${slot.slotIndex}`}
          slot={slot}
          idx={idx}
          roomSize={roomSize}
          projectionRev={roomLayoutRev}
          worldTheme={worldTheme}
          tablePerspective={tablePerspective}
          isFurnitureUpgraded={isFurnitureUpgraded}
          didFurnitureUpgrade={didFurnitureUpgrade}
          isStartingPeriod={isStartingPeriod}
          isOldStartingPhase={isOldStartingPhase}
          showingPrevLayout={showingPrevLayout}
          diffEntry={diffEntry}
          aiScreenshotMode={aiScreenshotMode}
          hideActors={hideActors}
          hideShadows={hideShadows}
          hide3DProps={hide3DProps}
          hideSvgPeople={hideSvgPeople}
          isBaseGameInteractive={isBaseGameInteractive}
          playtestMode={playtestMode}
          isSelectedTable={isSelectedTable}
          isCleaningThisTable={isCleaningThisTable}
          effectiveCleanProgress={effectiveCleanProgress}
          isHovered={isHovered}
          activeDrag={dragState}
          isDrinkArmed={isDrinkArmed}
          isDessertArmed={isDessertArmed}
          isTapasArmed={isTapasArmed}
          isStylistArmed={isStylistArmed}
          serverCarryingDessert={Boolean(server.carryingDessert)}
          serverCarryingTapas={Boolean(server.carryingTapas)}
          hasHeldTrayForThisTable={hasHeldTrayForThisTable}
          isSelectedTrayForThisTable={isSelectedTrayForThisTable}
          selectedWaitingPartyColor={selectedWaitingPartyColor}
          selectedPartySize={selectedPartySize}
          tableEditorMode={tableEditorMode}
          editorStatus={editorStatus}
          isEditorSelected={isEditorSelected}
          isEditorDragging={isEditorDragging}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
          hasClickHandler={hasTableClickHandler}
          onClickTableEntity={handleClickTableEntity}
        />
      ),
    });
  });

  if (!hideActors && !hideSvgPeople) {
    depthItems.push(
      buildDioramaServerDepthItem({
        proj,
        slots,
        server,
        serverPt,
        heldTrays,
        coords,
        roomSize,
        hide3DProps,
        hideShadows,
        showVinyl,
        showPhone,
      })
    );
  }

  if (showVinyl) {
    const isSel =
      tableEditorMode &&
      isSameRoomEditorTarget(editorSelection, { kind: 'STATION', stationId: 'vinyl' });
    depthItems.push({
      key: 'vinyl-station',
      sortY: vinylPt.y + 26 * vinylPt.scale,
      node: (
        <DioramaVinylStationItemSVG
          key="vinyl-station"
          vinylPt={vinylPt}
          vinylX={coords.vinylX}
          vinylY={coords.vinylY}
          vinylWalkX={shiftWalkCoords.vinylWalkX}
          vinylWalkY={shiftWalkCoords.vinylWalkY}
          worldTheme={worldTheme}
          hideShadows={hideShadows}
          hide3DProps={hide3DProps}
          aiScreenshotMode={aiScreenshotMode}
          isStartingPeriod={isStartingPeriod}
          tableEditorMode={tableEditorMode}
          isSelectedInEditor={isSel}
          vinylUsesRemaining={vinylUsesRemaining}
          vinylActiveSec={vinylActiveSec}
          vinylCooldownSec={vinylCooldownSec}
          didVinylUnlock={didVinylUnlock}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
          onClickVinyl={onClickVinyl}
          onSelectWalkTarget={onSelectWalkTarget}
        />
      ),
    });
  }

  if (showPhone) {
    const isPackSel =
      tableEditorMode &&
      isSameRoomEditorTarget(editorSelection, { kind: 'STATION', stationId: 'packaging' });
    const isPhoneSel =
      tableEditorMode &&
      isSameRoomEditorTarget(editorSelection, { kind: 'STATION', stationId: 'phone' });
    depthItems.push({
      key: 'packaging-station',
      sortY: packagingPt.y + 26 * packagingPt.scale,
      node: (
        <DioramaPackagingStationItemSVG
          key="packaging-station"
          packagingPt={packagingPt}
          packagingX={coords.packagingX}
          packagingY={coords.packagingY}
          packagingWalkX={shiftWalkCoords.packagingWalkX}
          packagingWalkY={shiftWalkCoords.packagingWalkY}
          worldTheme={worldTheme}
          hideShadows={hideShadows}
          hide3DProps={hide3DProps}
          aiScreenshotMode={aiScreenshotMode}
          isStartingPeriod={isStartingPeriod}
          tableEditorMode={tableEditorMode}
          isSelectedInEditor={isPackSel}
          packagingSlot={packagingSlot}
          isValidPackagingTarget={isValidPackagingTarget}
          isHoveredPackagingTarget={isHoveredPackagingTarget}
          didPhoneUnlock={didPhoneUnlock}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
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
          phoneX={coords.phoneX}
          phoneY={coords.phoneY}
          phoneWalkX={shiftWalkCoords.phoneWalkX}
          phoneWalkY={shiftWalkCoords.phoneWalkY}
          worldTheme={worldTheme}
          hideShadows={hideShadows}
          hide3DProps={hide3DProps}
          aiScreenshotMode={aiScreenshotMode}
          isStartingPeriod={isStartingPeriod}
          tableEditorMode={tableEditorMode}
          isSelectedInEditor={isPhoneSel}
          activePhoneCall={activePhoneCall}
          didPhoneUnlock={didPhoneUnlock}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
          onClickPhone={onClickPhone}
          onSelectWalkTarget={onSelectWalkTarget}
        />
      ),
    });
  }

  depthItems.sort((a, b) => a.sortY - b.sortY);

  return depthItems;
}
