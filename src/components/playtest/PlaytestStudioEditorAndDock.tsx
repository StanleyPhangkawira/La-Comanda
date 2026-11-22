import React from 'react';
import { DioramaTableEditorBar } from '../diorama2d/DioramaTableEditorBar';
import { PlaytestStudioBottomDock } from '../diorama2d/viewer/PlaytestStudioBottomDock';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { StudioRenderer } from '../diorama2d/viewer/dioramaViewerFixtures';
import { useDioramaRoomEditor } from '../diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from '../diorama2d/viewer/useRoomCustomizationState';
import { PlaceablePropKind, cloneRoomCustomizationExtra } from '../../utils/roomCustomizationTypes';
import { EditorFloatingRadialGizmo } from '../diorama3d/editor/EditorFloatingRadialGizmo';
import { TableSlot } from '../../types/game';
import { soundFX } from '../../utils/sound';

export interface PlaytestStudioEditorAndDockProps {
  renderer: StudioRenderer;
  effectiveRoomSize: DioramaRoomSize;
  slots: TableSlot[];
  roomEditor: ReturnType<typeof useDioramaRoomEditor>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
  allowOrbitInspect: boolean;
  setAllowOrbitInspect: React.Dispatch<React.SetStateAction<boolean>>;
  setResetCamSignal: React.Dispatch<React.SetStateAction<number>>;
  controlsCollapsed: boolean;
  isMenuOpen: boolean;
  isAiCaptureActive: boolean;
  isTableEditorActive: boolean;
  isShiftHudVisible: boolean;
  ptShiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  setPtShiftStatus: React.Dispatch<
    React.SetStateAction<'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER'>
  >;
  simSpeed: 1 | 2;
  setSimSpeed: React.Dispatch<React.SetStateAction<1 | 2>>;
  infPatience: boolean;
  setInfPatience: React.Dispatch<React.SetStateAction<boolean>>;
  autoFillOrders: boolean;
  setAutoFillOrders: React.Dispatch<React.SetStateAction<boolean>>;
  hasActivePhoneCall: boolean;
  electricityOutage: boolean;
  onSpawnGuest: (count?: number) => void;
  onPopulateDemoGuests: () => void;
  onFastCook: () => void;
  onTriggerPhone: () => void;
  onToggleOutage: () => void;
  onBusAll: () => void;
  onResetPlaytest: () => void;
  showAllStations: boolean;
  setShowAllStations: React.Dispatch<React.SetStateAction<boolean>>;
  peopleMode: '2D' | '3D';
  setPeopleMode: React.Dispatch<React.SetStateAction<'2D' | '3D'>>;
  forceStylizedTables: boolean;
  setForceStylizedTables: React.Dispatch<React.SetStateAction<boolean>>;
  blackoutBg: boolean;
  setBlackoutBg: React.Dispatch<React.SetStateAction<boolean>>;
  customBgUrl: string | null;
  onClickUploadBg: () => void;
  onClearCustomBg: () => void;
  onEnterAiScreenshot: () => void;
}

export const PlaytestStudioEditorAndDock: React.FC<PlaytestStudioEditorAndDockProps> = ({
  renderer,
  effectiveRoomSize,
  slots,
  roomEditor,
  roomCustomization,
  allowOrbitInspect,
  setAllowOrbitInspect,
  setResetCamSignal,
  controlsCollapsed,
  isMenuOpen,
  isAiCaptureActive,
  isTableEditorActive,
  isShiftHudVisible,
  ptShiftStatus,
  setPtShiftStatus,
  simSpeed,
  setSimSpeed,
  infPatience,
  setInfPatience,
  autoFillOrders,
  setAutoFillOrders,
  hasActivePhoneCall,
  electricityOutage,
  onSpawnGuest,
  onPopulateDemoGuests,
  onFastCook,
  onTriggerPhone,
  onToggleOutage,
  onBusAll,
  onResetPlaytest,
  showAllStations,
  setShowAllStations,
  peopleMode,
  setPeopleMode,
  forceStylizedTables,
  setForceStylizedTables,
  blackoutBg,
  setBlackoutBg,
  customBgUrl,
  onClickUploadBg,
  onClearCustomBg,
  onEnterAiScreenshot,
}) => (
  <>
    {isTableEditorActive && roomEditor.editorValidation && (
      <DioramaTableEditorBar
        roomSize={effectiveRoomSize}
        customRoomLayout={roomEditor.customRoomLayout}
        customizationExtra={roomCustomization.extra}
        savedPresets={roomCustomization.presets}
        activePresetId={roomCustomization.activePresetId}
        slots={slots}
        selection={roomEditor.editorSelection}
        validation={roomEditor.editorValidation}
        snapGrid={roomEditor.editorSnapGrid}
        onToggleSnapGrid={() => {
          soundFX.playUiClick();
          roomEditor.setEditorSnapGrid((v) => !v);
        }}
        allowOrbitInspect={renderer === 'THREE_D' ? allowOrbitInspect : undefined}
        onToggleAllowOrbitInspect={
          renderer === 'THREE_D'
            ? () => {
                soundFX.playUiClick();
                setAllowOrbitInspect((v) => !v);
              }
            : undefined
        }
        onReset3DCamera={
          renderer === 'THREE_D'
            ? () => {
                soundFX.playUiClick();
                setResetCamSignal((n) => n + 1);
              }
            : undefined
        }
        onResizeRoom={roomEditor.handleEditorResizeRoom}
        onApplyRoomTemplate={(tpl) => {
          roomEditor.handleEditorApplyRoomTemplate(tpl);
          if (tpl === 'DEFAULT') roomCustomization.handleResetExtra();
        }}
        onFlipKitchenPassSide={roomEditor.handleEditorFlipKitchenPassSide}
        onSetWaitingSpacing={roomEditor.handleEditorSetWaitingSpacing}
        onResetTargetPosition={roomEditor.handleEditorResetTargetPosition}
        onHideWallItem={roomEditor.handleEditorHideWallItem}
        onExpandCounterBar={roomEditor.handleEditorExpandCounterBar}
        onUndo={roomEditor.handleEditorUndo}
        onRedo={roomEditor.handleEditorRedo}
        onResetRoom={() => {
          roomEditor.handleEditorApplyRoomTemplate('DEFAULT');
          roomCustomization.handleResetExtra();
        }}
        onAddTable={roomEditor.handleEditorAddTable}
        onAutoArrange={roomEditor.handleEditorAutoArrange}
        onApplyPreset={roomEditor.handleEditorApplyPreset}
        onUpdateCapacity={roomEditor.handleEditorUpdateCapacity}
        onSetTableSeatingStyle={roomCustomization.handleSetTableSeatingStyle}
        onToggleDecorated={roomEditor.handleEditorToggleDecorated}
        onSetSeatColor={roomEditor.handleEditorSetSeatColor}
        onDuplicateTable={roomEditor.handleEditorDuplicateTable}
        onDeleteTable={roomEditor.handleEditorDeleteTable}
        onSetRoomShape={roomCustomization.handleSetRoomShape}
        onAddElevationZone={(kind) => {
          const zone = roomCustomization.handleAddElevationZone(kind);
          roomEditor.setEditorSelection({ kind: 'ELEVATION', zoneId: zone.id });
        }}
        onUpdateElevationZone={roomCustomization.handleUpdateElevationZone}
        onCycleElevationMaterial={roomCustomization.handleCycleElevationMaterial}
        onDeleteElevationZone={(zoneId) => {
          roomCustomization.handleDeleteElevationZone(zoneId);
          if (
            roomEditor.editorSelection?.kind === 'ELEVATION' &&
            roomEditor.editorSelection.zoneId === zoneId
          ) {
            roomEditor.setEditorSelection(null);
          }
        }}
        onAddCustomProp={(kind: PlaceablePropKind) => {
          const prop = roomCustomization.handleAddCustomProp(kind);
          roomEditor.setEditorSelection({ kind: 'PROP', propId: prop.id });
        }}
        onUpdateCustomProp={roomCustomization.handleUpdateCustomProp}
        onDeleteCustomProp={(propId) => {
          roomCustomization.handleDeleteCustomProp(propId);
          if (
            roomEditor.editorSelection?.kind === 'PROP' &&
            roomEditor.editorSelection.propId === propId
          ) {
            roomEditor.setEditorSelection(null);
          }
        }}
        onClearPropsAndZones={roomCustomization.handleClearCustomPropsAndZones}
        onSetLightingPreset={roomCustomization.handleSetLightingPreset}
        onUpdateLighting={roomCustomization.handleUpdateLighting}
        onSaveNamedPreset={roomCustomization.handleSavePreset}
        onLoadNamedPreset={roomCustomization.handleLoadPreset}
        onDuplicateNamedPreset={roomCustomization.handleDuplicatePreset}
        onDeleteNamedPreset={roomCustomization.handleDeletePreset}
        onImportJson={roomEditor.handleEditorImportJson}
        onDone={roomEditor.handleCloseTableEditor}
      />
    )}

    {isTableEditorActive && (
      <EditorFloatingRadialGizmo
        selection={roomEditor.editorSelection}
        customizationExtra={roomCustomization.extra}
        canUndo={roomEditor.canUndoCommand}
        canRedo={roomEditor.canRedoCommand}
        onUndo={roomEditor.handleEditorUndo}
        onRedo={roomEditor.handleEditorRedo}
        onSelectCrossWorldMaterial={(cat, swatchId) => {
          const before = cloneRoomCustomizationExtra(roomCustomization.extra);
          let afterSnapshot: typeof before | null = null;
          roomEditor.executeEditorCommand({
            id: `mat-${Date.now()}`,
            label: `Material ${cat}`,
            execute: () => {
              if (afterSnapshot) {
                roomCustomization.handleRestoreExtraSnapshot(afterSnapshot);
              } else {
                roomCustomization.handleSetCrossWorldMaterial(cat, swatchId);
              }
            },
            undo: () => {
              afterSnapshot = cloneRoomCustomizationExtra(roomCustomization.extra);
              roomCustomization.handleRestoreExtraSnapshot(before);
            },
          });
        }}
        onPlaceCrossWorldProp={(entry) => {
          const prop = roomCustomization.handleAddCrossWorldProp(entry);
          roomEditor.setEditorSelection({ kind: 'PROP', propId: prop.id });
          const createdId = prop.id;
          let initialized = false;
          roomEditor.executeEditorCommand({
            id: `prop-${createdId}`,
            label: `Place ${entry.originLabel}`,
            execute: () => {
              if (!initialized) {
                initialized = true;
                return;
              }
              const restored = roomCustomization.handleAddCrossWorldProp(entry);
              roomEditor.setEditorSelection({ kind: 'PROP', propId: restored.id });
            },
            undo: () => {
              roomCustomization.handleDeleteCustomProp(createdId);
              roomEditor.setEditorSelection(null);
            },
          });
        }}
        onPaintConnectedZone={(kind) => {
          const zone = roomCustomization.handlePaintMultiFloorZone(kind);
          const before = cloneRoomCustomizationExtra(roomCustomization.extra);
          let initialized = false;
          roomEditor.executeEditorCommand({
            id: `zone-${zone.id}`,
            label: `+${kind}`,
            execute: () => {
              if (!initialized) {
                initialized = true;
                return;
              }
              roomCustomization.handlePaintMultiFloorZone(kind);
            },
            undo: () => roomCustomization.handleRestoreExtraSnapshot(before),
          });
        }}
        onRotateSelectedProp={(propId, deltaRad) => {
          const target = roomCustomization.extra.customProps.find((p) => p.id === propId);
          if (!target) return;
          const prevRot = target.rotation;
          const nextRot = prevRot + deltaRad;
          roomEditor.executeEditorCommand({
            id: `rot-${propId}-${Date.now()}`,
            label: 'Rotate Prop',
            execute: () => roomCustomization.handleUpdateCustomProp(propId, { rotation: nextRot }),
            undo: () => roomCustomization.handleUpdateCustomProp(propId, { rotation: prevRot }),
          });
        }}
        onScaleSelectedProp={(propId, deltaScale) => {
          const target = roomCustomization.extra.customProps.find((p) => p.id === propId);
          if (!target) return;
          const prevScale = target.scale;
          const nextScale = Math.max(0.7, Math.min(1.45, +(prevScale + deltaScale).toFixed(2)));
          roomEditor.executeEditorCommand({
            id: `scl-${propId}-${Date.now()}`,
            label: 'Scale Prop',
            execute: () => roomCustomization.handleUpdateCustomProp(propId, { scale: nextScale }),
            undo: () => roomCustomization.handleUpdateCustomProp(propId, { scale: prevScale }),
          });
        }}
        onNudgeSelectedElevation={(deltaY) => {
          const sel = roomEditor.editorSelection;
          if (sel?.kind === 'PROP') {
            const p = roomCustomization.extra.customProps.find((cp) => cp.id === sel.propId);
            const cur = p?.surfaceElevationY ?? 0;
            roomCustomization.handleUpdateCustomProp(sel.propId, {
              surfaceElevationY: Math.max(-24, Math.min(96, cur + deltaY)),
            });
            return;
          }
          roomCustomization.handleNudgeFloorElevation(
            sel?.kind === 'ELEVATION' ? sel.zoneId : null,
            deltaY
          );
        }}
        onDeleteSelected={() => {
          const sel = roomEditor.editorSelection;
          if (!sel) return;
          if (sel.kind === 'PROP') {
            roomCustomization.handleDeleteCustomProp(sel.propId);
            roomEditor.setEditorSelection(null);
          } else if (sel.kind === 'ELEVATION') {
            roomCustomization.handleDeleteElevationZone(sel.zoneId);
            roomEditor.setEditorSelection(null);
          } else if (sel.kind === 'TABLE') {
            roomEditor.handleEditorDeleteTable(sel.slotIndex);
          }
        }}
      />
    )}

    {!controlsCollapsed &&
      !isMenuOpen &&
      !isAiCaptureActive &&
      !isTableEditorActive &&
      !isShiftHudVisible && (
        <PlaytestStudioBottomDock
          renderer={renderer}
          isPaused={ptShiftStatus === 'PAUSED'}
          onTogglePause={() =>
            setPtShiftStatus((s) => (s === 'PLAYING' ? 'PAUSED' : 'PLAYING'))
          }
          simSpeed={simSpeed}
          onToggleSimSpeed={() => setSimSpeed((s) => (s === 1 ? 2 : 1))}
          infPatience={infPatience}
          onToggleInfPatience={() => setInfPatience((v) => !v)}
          autoFillOrders={autoFillOrders}
          onToggleAutoFillOrders={() => setAutoFillOrders((v) => !v)}
          hasActivePhoneCall={hasActivePhoneCall}
          electricityOutage={electricityOutage}
          onSpawnGuest={onSpawnGuest}
          onPopulateDemoGuests={onPopulateDemoGuests}
          onFastCook={onFastCook}
          onTriggerPhone={onTriggerPhone}
          onToggleOutage={onToggleOutage}
          onBusAll={onBusAll}
          onResetPlaytest={onResetPlaytest}
          showAllStations={showAllStations}
          onToggleShowAllStations={() => setShowAllStations((v) => !v)}
          peopleMode={peopleMode}
          onTogglePeopleMode={() => setPeopleMode((m) => (m === '2D' ? '3D' : '2D'))}
          forceStylizedTables={forceStylizedTables}
          onToggleForceStylizedTables={() => setForceStylizedTables((v) => !v)}
          blackoutBg={blackoutBg}
          onToggleBlackoutBg={() => setBlackoutBg((v) => !v)}
          customBgUrl={customBgUrl}
          onClickUploadBg={onClickUploadBg}
          onClearCustomBg={onClearCustomBg}
          onEnterAiScreenshot={onEnterAiScreenshot}
        />
      )}
  </>
);
