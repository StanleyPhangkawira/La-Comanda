import type { LevelConfig, FloorTapRing, TableSlot } from '../../types/game';
import type { FloorSimState } from '../../engine/floorSimHelpers';
import type { LevelFloorDiffSummary } from '../../engine/tableProgression';
import type { ShiftContextValue } from '../../state/shift/ShiftContextTypes';
import type { World1Hybrid3DFloorProps } from '../diorama3d/Hybrid3DFloorProps';
import type { PlayingShiftStageProps } from '../PlayingShiftStage';
import type { StudioRenderer } from '../diorama2d/viewer/dioramaViewerFixtures';
import type { LegacyFloorExtraProps } from '../floor/LegacyAwareFloorRenderer';
import { soundFX } from '../../utils/sound';
import { usePlaytestSandbox } from '../../hooks/usePlaytestSandbox';
import { useDioramaRoomEditor } from '../diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from '../diorama2d/viewer/useRoomCustomizationState';
import type { Diorama2DThemeId, Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import type { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import type { RoomEditorTarget, SerializedCustomLevelTable } from '../../utils/customRoomLayout';
import { buildFloorTopologyContext } from '../../engine/floorTopology';
import { resolveCozyPropPlacement } from '../../utils/editor/cozyContextRules';
import type { RoomEditorSessionHandle } from '../diorama3d/editor/useRoomEditorSession';

import {
  isPointInsideAnyZone,
  isPointInsideDeckRect,
  syncRidersOnDeckMoved,
} from '../../utils/editor/deckRiderSync';

/** Serializes live floor table slots into compact JSON-ready preset descriptors. */
export function snapshotPlaytestTables(slots: TableSlot[]): SerializedCustomLevelTable[] {
  return slots.map((s) => ({
    capacity: s.capacity,
    x: Math.round(s.x),
    y: Math.round(s.y),
    isDecorated: s.isDecorated,
    seatColors: s.seatColors ? [...s.seatColors] : undefined,
    ...(typeof s.surfaceElevationY === 'number' && s.surfaceElevationY !== 0
      ? { surfaceElevationY: Math.round(s.surfaceElevationY) }
      : {}),
    ...(s.tableVariant === 'COUNTER_BAR'
      ? {
          tableVariant: 'COUNTER_BAR' as const,
          barGroupId: s.barGroupId ?? null,
          barSeatIndex: s.barSeatIndex ?? null,
          barLeadSlotIndex: s.barLeadSlotIndex ?? null,
        }
      : {}),
  }));
}

/** Routes editor drag updates across custom props, elevation zones, and base room targets. */
export function dispatchCombinedEditorMoveTarget(
  target: RoomEditorTarget,
  rawCanonX: number,
  rawCanonY: number,
  roomEditor: ReturnType<typeof useDioramaRoomEditor>,
  roomCustomization: ReturnType<typeof useRoomCustomizationState>,
  opts?: { freeform?: boolean; isInitialDrag?: boolean; surfaceElevationY?: number }
): void {
  const useSnap = roomEditor.editorSnapGrid && !opts?.freeform;
  const snap = useSnap ? 16 : 1;
  const coalesceUndo = !opts?.isInitialDrag;
  if (target.kind === 'PROP') {
    const extra = roomCustomization.extraRef?.current ?? roomCustomization.extra;
    const existingProp = extra.customProps.find((p) => p.id === target.propId);
    const topo = buildFloorTopologyContext(
      roomEditor.roomSize ?? 'STANDARD',
      extra,
      null,
      null,
      roomEditor.customRoomLayout
    );
    const prevElev = existingProp?.surfaceElevationY ?? 0;
    const wasRidingDeck =
      existingProp !== undefined &&
      prevElev !== 0 &&
      (extra.elevationZones.some(
        (z) =>
          Math.abs(z.elevation - prevElev) <= 18 &&
          isPointInsideDeckRect(existingProp.x, existingProp.y, z, 14)
      ) ||
        (extra.floorZones ?? []).some(
          (fz) =>
            Math.abs(fz.elevationY - prevElev) <= 18 &&
            existingProp.x >= fz.bounds.left - 14 &&
            existingProp.x <= fz.bounds.right + 14 &&
            existingProp.y >= fz.bounds.top - 14 &&
            existingProp.y <= fz.bounds.bottom + 14
        ));
    let elevationOverride = opts?.surfaceElevationY;
    // Preserve manually lifted prop height when dragging horizontally over open ground
    if (
      elevationOverride !== undefined &&
      elevationOverride === 0 &&
      prevElev !== 0 &&
      !wasRidingDeck
    ) {
      elevationOverride = prevElev;
    }
    const cozy = resolveCozyPropPlacement({
      kind: existingProp?.kind ?? 'PLANTER',
      rawX: rawCanonX,
      rawY: rawCanonY,
      baseRotation: existingProp?.rotation ?? 0,
      topology: topo,
      snapGrid: useSnap,
      freeform: Boolean(opts?.freeform),
      elevationOverride,
      allowOutsideMainRoom: isPointInsideAnyZone(rawCanonX, rawCanonY, extra, 16),
    });
    roomCustomization.handleUpdateCustomProp(
      target.propId,
      {
        x: cozy.x,
        y: cozy.y,
        surfaceElevationY: cozy.elevationY,
        ...(cozy.snappedWall ? { rotation: cozy.rotation } : {}),
      },
      coalesceUndo
    );
    return;
  }
  if (target.kind === 'ELEVATION') {
    const nx = Math.round(rawCanonX / snap) * snap;
    const ny = Math.round(rawCanonY / snap) * snap;
    const extra = roomCustomization.extraRef?.current ?? roomCustomization.extra;
    const curSlots = roomEditor.editorStore?.getSlots() ?? [];
    const fz = extra.floorZones?.find((z) => z.id === target.zoneId);
    if (fz) {
      const prevCx = Math.round((fz.bounds.left + fz.bounds.right) * 0.5);
      const prevCy = Math.round((fz.bounds.top + fz.bounds.bottom) * 0.5);
      const dx = nx - prevCx;
      const dy = ny - prevCy;
      const riders =
        dx !== 0 || dy !== 0
          ? syncRidersOnDeckMoved(
              curSlots,
              extra.customProps,
              {
                id: fz.id,
                x: prevCx,
                y: prevCy,
                w: fz.bounds.right - fz.bounds.left,
                d: fz.bounds.bottom - fz.bounds.top,
                elevation: fz.elevationY,
              },
              dx,
              dy
            )
          : { nextSlots: null, nextProps: null };
      roomCustomization.handleMoveFloorZone(target.zoneId, nx, ny, coalesceUndo);
      if (riders.nextProps && roomEditor.editorStore) {
        roomEditor.editorStore.setExtra(
          (prev) => ({ ...prev, customProps: riders.nextProps! }),
          { skipUndo: true }
        );
      }
      if (riders.nextSlots && roomEditor.commitEditedSlots) {
        roomEditor.commitEditedSlots(riders.nextSlots, false);
      }
      return;
    }
    const ez = extra.elevationZones.find((z) => z.id === target.zoneId);
    const riders =
      ez && (nx !== ez.x || ny !== ez.y)
        ? syncRidersOnDeckMoved(curSlots, extra.customProps, ez, nx - ez.x, ny - ez.y)
        : { nextSlots: null, nextProps: null };
    roomCustomization.handleUpdateElevationZone(target.zoneId, { x: nx, y: ny }, coalesceUndo);
    if (riders.nextProps && roomEditor.editorStore) {
      roomEditor.editorStore.setExtra(
        (prev) => ({ ...prev, customProps: riders.nextProps! }),
        { skipUndo: true }
      );
    }
    if (riders.nextSlots && roomEditor.commitEditedSlots) {
      roomEditor.commitEditedSlots(riders.nextSlots, false);
    }
    return;
  }
  if (target.kind === 'WALL_PANEL') {
    const nx = Math.round(rawCanonX / snap) * snap;
    const ny = Math.round(rawCanonY / snap) * snap;
    roomCustomization.handleMoveWallPanel(target.wallId, nx, ny, coalesceUndo);
    return;
  }
  if (opts?.surfaceElevationY !== undefined) {
    roomEditor.handleEditorMoveTarget(
      target,
      rawCanonX,
      rawCanonY,
      opts?.freeform ? 0 : undefined,
      opts.surfaceElevationY
    );
  } else {
    roomEditor.handleEditorMoveTarget(
      target,
      rawCanonX,
      rawCanonY,
      opts?.freeform ? 0 : undefined
    );
  }
}

const NOOP = () => {};

/**
 * Extracts `commonFloorProps` assembly out of `PlayingShiftStage.tsx` so the component
 * stays concise and cleanly typed against `World1Hybrid3DFloorProps`.
 */
export function buildCampaignFloorProps(
  props: PlayingShiftStageProps,
  effectiveLevelConfig: LevelConfig,
  floorState: FloorSimState,
  currentFloorDiff: LevelFloorDiffSummary | null,
  shiftCtx: ShiftContextValue | null = null
): World1Hybrid3DFloorProps {
  const sel = shiftCtx?.selection;
  const act = shiftCtx?.actions;
  return {
    worldNumber: effectiveLevelConfig.sector,
    levelNumber: effectiveLevelConfig.levelNumber,
    hasMoreCustomers:
      floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0,
    slots: floorState.slots,
    waitingQueue: floorState.waitingQueue,
    selectedSlotIndex: props.selectedSlotIndex ?? sel?.selectedSlotIndex ?? null,
    selectedTrayId: props.selectedTrayId ?? sel?.selectedTrayId ?? null,
    isDrinkArmed: props.isDrinkArmed ?? sel?.isDrinkArmed ?? false,
    server: floorState.server,
    chef: floorState.chef,
    passSlots: floorState.passSlots,
    actionChain: floorState.actionChain,
    quizComboBurst: props.quizComboBurst,
    onSelectReadyTray: props.onSelectReadyTray ?? act?.onSelectReadyTray ?? NOOP,
    onClickPassSlot: props.onClickPassSlot ?? act?.onClickPassSlot,
    onToggleDrinkArmed: props.onToggleDrinkArmed ?? act?.onToggleDrinkArmed ?? NOOP,
    onClickCoolerStation: props.onClickCoolerStation ?? act?.onClickCoolerStation,
    onSeatPartyImmediate: props.onSeatPartyImmediate ?? act?.onSeatPartyImmediate ?? NOOP,
    onClickTable: props.onClickTable ?? act?.onClickTable ?? NOOP,
    onClickFloor: props.onClickFloor ?? act?.onClickFloor,
    onDragServeTray: props.onDragServeTray ?? act?.onDragServeTray ?? NOOP,
    hasDrinkCooler: props.hasDrinkCooler,
    coolerReady: floorState.coolerReady,
    coolerCooldownProgress: props.coolerCooldownProgress,
    onGiveDrink: props.onGiveDrink ?? act?.onGiveDrink ?? NOOP,
    hasPodium: props.hasPodium,
    podiumReady: floorState.podiumReady,
    podiumCooldownProgress: props.podiumCooldownProgress,
    podiumActiveSec: floorState.podiumActiveSec,
    onUsePodium: props.onUsePodium ?? act?.onUsePodium,
    hasDessertStand: props.hasDessertStand,
    isDessertArmed: props.isDessertArmed ?? sel?.isDessertArmed ?? false,
    onToggleDessertArmed: props.onToggleDessertArmed ?? act?.onToggleDessertArmed,
    onClickDessertStation: props.onClickDessertStation ?? act?.onClickDessertStation,
    onGiveDessert: props.onGiveDessert ?? act?.onGiveDessert,
    hasTapasStand: props.hasTapasStand,
    isTapasArmed: props.isTapasArmed ?? sel?.isTapasArmed ?? false,
    onToggleTapasArmed: props.onToggleTapasArmed ?? act?.onToggleTapasArmed,
    onClickTapasStation: props.onClickTapasStation ?? act?.onClickTapasStation,
    onGiveTapas: props.onGiveTapas ?? act?.onGiveTapas,
    hasVinylPlayer: props.hasVinylPlayer,
    vinylUsesRemaining: floorState.vinylUsesRemaining,
    vinylActiveSec: floorState.vinylActiveSec,
    vinylCooldownSec: floorState.vinylCooldownSec,
    onUseVinyl: props.onUseVinyl ?? act?.onUseVinyl,
    stylistAvailable: floorState.stylistAvailable,
    isStylistArmed: props.isStylistArmed ?? sel?.isStylistArmed ?? false,
    onToggleStylistArmed: props.onToggleStylistArmed ?? act?.onToggleStylistArmed,
    onAssignStylist: props.onAssignStylist ?? act?.onAssignStylist,
    hasElectricityPanel: props.hasElectricityPanel,
    electricityOutage: floorState.electricityOutage,
    onClickElectricityPanel: props.onClickElectricityPanel ?? act?.onClickElectricityPanel,
    onPanelAnchorChange: props.setPanelAnchor ?? act?.onPanelAnchorChange,
    hasPhoneOrders: props.hasPhoneOrders,
    activePhoneCall: floorState.activePhoneCall,
    packagingSlot: floorState.packagingSlot,
    floatingPopups: floorState.floatingPopups,
    smokePuffs: floorState.smokePuffs,
    floorTapRing: floorState.floorTapRing as FloorTapRing | null,
    onClickPhone: props.onClickPhone ?? act?.onClickPhone,
    onClickPackagingTable: props.onClickPackagingTable ?? act?.onClickPackagingTable,
    onDragServePackaging: props.onDragServePackaging ?? act?.onDragServePackaging,
    hasIndoorPatio: floorState.hasIndoorPatio,
    patioWeather: floorState.patioWeather,
    awningExtendedSec: floorState.awningExtendedSec,
    awningCooldownSec: floorState.awningCooldownSec,
    onUseAwning: props.onUseAwning ?? act?.onUseAwning,
    startingPeriodSec: floorState.startingPeriodSec,
    floorDiff: currentFloorDiff,
    onSkipStartingPeriod: props.onSkipStartingPeriod ?? act?.onSkipStartingPeriod,
    isMobileLayout: props.isMobileViewport,
    roomSize: props.roomSize,
    floorSimStore: props.floorSimStore ?? shiftCtx?.floorSimStore,
    drinkCooldownSec: props.drinkCooldownSec ?? sel?.drinkCooldownSec,
  };
}

export interface PlaytestFloorBuildArgs {
  worldNumber: number;
  levelNumber: number;
  effectiveRoomSize: DioramaRoomSize;
  bonusThemeId: Diorama2DThemeId | null;
  forceStylizedTables: boolean;
  allowOrbitInspect: boolean;
  onRequestEnableOrbit?: () => void;
  resetCamSignal: number;
  showAllStations: boolean;
  peopleMode: '2D' | '3D';
  isTableEditorActive: boolean;
  isMobileViewport: boolean;
  sandbox: ReturnType<typeof usePlaytestSandbox>;
  roomEditor: ReturnType<typeof useDioramaRoomEditor>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
  editorSession?: RoomEditorSessionHandle;
  handleCombinedEditorMoveTarget: (
    target: RoomEditorTarget,
    x: number,
    y: number,
    opts?: { freeform?: boolean; isInitialDrag?: boolean; surfaceElevationY?: number }
  ) => void;
}

export function buildPlaytestFloorProps(args: PlaytestFloorBuildArgs): World1Hybrid3DFloorProps {
  const { sandbox, roomEditor, roomCustomization } = args;
  const fc = sandbox.floorController;
  const fs = fc.floorState;
  return {
    worldNumber: args.worldNumber,
    levelNumber: args.levelNumber,
    hasMoreCustomers: sandbox.hasIncomingCustomers,
    slots: fs.slots,
    waitingQueue: fs.waitingQueue,
    selectedSlotIndex: fc.selectedSlotIndex,
    selectedTrayId: fc.selectedTrayId,
    isDrinkArmed: fc.isDrinkArmed,
    server: fs.server,
    chef: fs.chef,
    passSlots: fs.passSlots,
    actionChain: fs.actionChain,
    onSelectReadyTray: fc.handleSelectReadyTray,
    onClickPassSlot: fc.handleClickPassSlot,
    onToggleDrinkArmed: () => { soundFX.playUiClick(); fc.setIsDrinkArmed((p) => !p); },
    onClickCoolerStation: fc.handleClickCoolerStation,
    onSeatPartyImmediate: fc.handleSeatPartyImmediate,
    onClickTable: fc.handleClickTable,
    onClickFloor: fc.handleClickFloor,
    onDragServeTray: fc.handleDragServeTray,
    hasDrinkCooler: sandbox.hasDrinkCooler,
    coolerReady: fs.coolerReady,
    coolerCooldownProgress: sandbox.coolerCooldownProgress,
    onGiveDrink: fc.handleGiveDrink,
    hasPodium: sandbox.hasPodium,
    podiumReady: fs.podiumReady,
    podiumCooldownProgress: sandbox.podiumCooldownProgress,
    podiumActiveSec: fs.podiumActiveSec,
    onUsePodium: fc.handleUsePodium,
    hasDessertStand: sandbox.hasDessertStand,
    isDessertArmed: fc.isDessertArmed,
    onToggleDessertArmed: () => { soundFX.playUiClick(); fc.setIsDessertArmed((p) => !p); },
    onClickDessertStation: fc.handleClickDessertStation,
    onGiveDessert: fc.handleGiveDessert,
    hasTapasStand: sandbox.hasTapasStand,
    isTapasArmed: fc.isTapasArmed,
    onToggleTapasArmed: () => { soundFX.playUiClick(); fc.setIsTapasArmed((p) => !p); },
    onClickTapasStation: fc.handleClickTapasStation,
    onGiveTapas: fc.handleGiveTapas,
    hasVinylPlayer: sandbox.hasVinylPlayer,
    vinylUsesRemaining: fs.vinylUsesRemaining,
    vinylActiveSec: fs.vinylActiveSec,
    vinylCooldownSec: fs.vinylCooldownSec,
    onUseVinyl: fc.handleUseVinyl,
    stylistAvailable: fs.stylistAvailable || args.showAllStations,
    isStylistArmed: fc.isStylistArmed,
    onToggleStylistArmed: () => { soundFX.playUiClick(); fc.setIsStylistArmed((p) => !p); },
    onAssignStylist: fc.handleAssignStylist,
    hasElectricityPanel: sandbox.hasElectricityPanel,
    electricityOutage: fs.electricityOutage,
    onClickElectricityPanel: fc.handleClickElectricityPanel,
    onPanelAnchorChange: fc.setPanelAnchor,
    hasPhoneOrders: sandbox.hasPhoneOrders,
    activePhoneCall: fs.activePhoneCall,
    packagingSlot: fs.packagingSlot,
    floatingPopups: fs.floatingPopups,
    smokePuffs: fs.smokePuffs,
    floorTapRing: fs.floorTapRing,
    onClickPhone: fc.handleClickPhone,
    onClickPackagingTable: fc.handleClickPackagingTable,
    onDragServePackaging: fc.handleDragServePackaging,
    hasIndoorPatio: fs.hasIndoorPatio,
    patioWeather: fs.patioWeather,
    awningExtendedSec: fs.awningExtendedSec,
    awningCooldownSec: fs.awningCooldownSec,
    onUseAwning: fc.handleUseAwning,
    startingPeriodSec: 0,
    floorDiff: null,
    isMobileLayout: args.isMobileViewport,
    roomSize: args.effectiveRoomSize,
    floorSimStore: fc.floorSimStore,
    drinkCooldownSec: sandbox.upgradeEffects.drinkCooldownSec,
    customRoomLayout: roomEditor.customRoomLayout,
    roomLayoutRev: roomEditor.roomLayoutRev,
    customizationExtra: roomCustomization.extra,
    customizationRev: roomCustomization.customizationRev,
    bonusThemeId: args.bonusThemeId,
    forceStylizedTables: args.forceStylizedTables,
    allowOrbitInspect: args.allowOrbitInspect,
    resetCameraSignal: args.resetCamSignal,
    showAllStations: args.showAllStations,
    peopleMode: args.peopleMode,
    tableEditorMode: args.isTableEditorActive,
    editorInteractionStore: args.editorSession?.interactionStore,
    editorSelection: roomEditor.editorSelection,
    editorValidationBySlot: roomEditor.editorValidation?.bySlotIndex,
    editorSnapGrid: roomEditor.editorSnapGrid,
    editorToolMode: args.editorSession?.toolMode,
    activeBuildBrush: args.editorSession?.buildBrush,
    onOrbitDragStateChange: args.editorSession?.setIsOrbiting,
    onRequestEnableOrbit: args.onRequestEnableOrbit,
    onEditorSelectTarget: roomEditor.setEditorSelection,
    onEditorTargetTap: args.editorSession?.handleTargetTap,
    onEditorHoverTarget: args.editorSession?.handleHoverTarget,
    onEditorMoveTarget: args.handleCombinedEditorMoveTarget,
    onEditorTossTarget: args.editorSession?.handleTossTarget,
    onEditorStretchTable: args.editorSession?.handleStretchTable,
    onEditorDragUndoGroupChange: (active) =>
      active ? roomEditor.beginDragUndoGroup() : roomEditor.endDragUndoGroup(),
    onEditorFloorHover: args.editorSession?.handleFloorHover,
    onEditorFloorLeave: args.editorSession?.handleFloorLeave,
    onEditorBrushTapFloor: args.editorSession?.handleBrushTapFloor,
    onEditorBrushTapTarget: args.editorSession?.handleBrushTapTarget,
    onEditorPaintDeckUpdate: args.editorSession?.handlePaintDeckUpdate,
    onEditorLiveDeckStart: args.editorSession?.handleLiveDeckStart,
    onEditorLiveDeckResize: args.editorSession?.handleLiveDeckResize,
    onEditorUpdateDeckGeom: args.editorSession?.handleUpdateDeckGeom,
    onEditorSculptRoomCell: args.editorSession?.handleSculptRoomBrush,
    onEditorDragGuidesChange: args.editorSession?.setDragGuides,
    onEditorAnchorScreenUpdate: args.editorSession?.handleAnchorScreenUpdate,
    onStepRoomEdge: roomEditor.handleEditorStepEdge,
  };
}

export function toLegacyRendererMode(renderer: StudioRenderer): 'THREE_D' | 'DIORAMA' | 'CLASSIC' {
  if (renderer === 'THREE_D') return 'THREE_D';
  return renderer === 'DIORAMA_2D' ? 'DIORAMA' : 'CLASSIC';
}

export function buildPlaytestLegacyExtras(args: {
  currentTheme: Diorama2DThemeSpec;
  stageInWorld: number;
  isExperimental: boolean;
  blackoutBg: boolean;
  customBgUrl: string | null;
  isAiCaptureActive: boolean;
  aiShowLabels: boolean;
  onSvgElementRef: (el: SVGSVGElement | null) => void;
}): LegacyFloorExtraProps {
  return {
    overrideDioramaTheme: args.currentTheme,
    stageInWorldOverride: args.stageInWorld,
    overrideWorldTheme: args.isExperimental ? args.currentTheme.worldTheme : undefined,
    blackoutBg: args.blackoutBg,
    customBgUrl: args.customBgUrl,
    tablePerspective: true,
    exteriorBorder: true,
    animateMotion: true,
    aiScreenshotMode: args.isAiCaptureActive,
    aiShowZoneLabels: args.aiShowLabels,
    onSvgElementRef: args.onSvgElementRef,
  };
}
