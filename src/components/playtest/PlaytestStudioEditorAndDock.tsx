import React from 'react';
import { PlaytestStudioBottomDock } from '../diorama2d/viewer/PlaytestStudioBottomDock';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { StudioRenderer } from '../diorama2d/viewer/dioramaViewerFixtures';
import { useDioramaRoomEditor } from '../diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from '../diorama2d/viewer/useRoomCustomizationState';
import { RoomEditorSessionHandle } from '../diorama3d/editor/useRoomEditorSession';
import { EditorTopCornerPills } from '../diorama3d/editor/EditorTopCornerPills';
import { EditorBottomToolDock } from '../diorama3d/editor/EditorBottomToolDock';
import { EditorVisualPreviewCards } from '../diorama3d/editor/EditorVisualPreviewCards';
import { EditorRadialMenuBridge } from '../diorama3d/editor/EditorRadialMenuBridge';
import { EditorPresetsSlideDrawer } from '../diorama3d/editor/EditorPresetsSlideDrawer';
import { TableSlot } from '../../types/game';
import { soundFX } from '../../utils/sound';

export interface PlaytestStudioEditorAndDockProps {
  renderer: StudioRenderer;
  effectiveRoomSize: DioramaRoomSize;
  slots: TableSlot[];
  roomEditor: ReturnType<typeof useDioramaRoomEditor>;
  roomCustomization: ReturnType<typeof useRoomCustomizationState>;
  editorSession: RoomEditorSessionHandle;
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

/**
 * Hosts the reworked Tiny Glade-inspired Room Editor HUD (Top Corner Pills,
 * Centered 6-Tool Dock, Visual SVG Preview Card Fan, Diegetic Radial Petal Menu,
 * and Compact Presets Slide-Over Drawer) with zero Lights UI and zero duplicate Undo/Redo.
 */
export const PlaytestStudioEditorAndDock: React.FC<PlaytestStudioEditorAndDockProps> = ({
  renderer,
  slots,
  roomEditor,
  roomCustomization,
  editorSession,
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
    {isTableEditorActive && (
      <>
        <EditorTopCornerPills
          canUndo={roomEditor.canUndo}
          canRedo={roomEditor.canRedo}
          onUndo={() => {
            roomEditor.handleEditorUndo();
            editorSession.showToast('Undone');
          }}
          onRedo={() => {
            roomEditor.handleEditorRedo();
            editorSession.showToast('Redone');
          }}
          snapGrid={roomEditor.editorSnapGrid}
          onToggleSnapGrid={() => {
            soundFX.playUiClick();
            roomEditor.setEditorSnapGrid((v) => {
              editorSession.showToast(!v ? 'Grid Snap On' : 'Freeform Snap');
              return !v;
            });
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
          presetsOpen={editorSession.presetsDrawerOpen}
          onTogglePresetsOpen={() => editorSession.setPresetsDrawerOpen((v) => !v)}
          toastWhisper={editorSession.toastWhisper}
          invalidCount={roomEditor.editorValidation?.invalidCount ?? 0}
          isOrbiting={editorSession.isOrbiting}
          onDone={roomEditor.handleCloseTableEditor}
        />

        <EditorVisualPreviewCards
          toolMode={editorSession.toolMode}
          buildBrush={editorSession.buildBrush}
          onSelectBuildBrush={editorSession.setBuildBrush}
          activeRoomShape={roomCustomization.extra.roomShape ?? 'RECT'}
          onSelectRoomShape={(sh) => {
            roomCustomization.handleSetRoomShape(sh);
            editorSession.showToast(`Shape · ${sh.replace('_', ' ')}`);
          }}
          tableBrush={editorSession.tableBrush}
          onSelectTableBrush={editorSession.setTableBrush}
          propEntry={editorSession.propEntry}
          onSelectPropEntry={editorSession.setPropEntry}
          ghostRotation={editorSession.ghostRotation}
          onRotateGhost={() => {
            editorSession.setGhostRotation((r) => +(r + Math.PI / 4).toFixed(3));
            soundFX.playEditorPop(1.1);
          }}
          paintBrush={editorSession.paintBrush}
          onSelectPaintBrush={editorSession.setPaintBrush}
          onApplyMaterialImmediate={(cat, swatchId, label, hex) => {
            roomCustomization.handleSetCrossWorldMaterial(cat, swatchId);
            soundFX.playEditorPaint();
            editorSession.triggerFx('PAINT', 640, 400, 12, hex);
            editorSession.showToast(`Painted ${cat.toLowerCase()} · ${label}`);
          }}
          onSelectToolMode={editorSession.setToolMode}
          isOrbiting={editorSession.isOrbiting}
        />

        <EditorBottomToolDock
          toolMode={editorSession.toolMode}
          onSelectTool={editorSession.setToolMode}
          paintSwatchHex={editorSession.paintBrush.hex}
          isOrbiting={editorSession.isOrbiting}
        />

        <EditorRadialMenuBridge
          interactionStore={editorSession.interactionStore}
          anchor={editorSession.radialAnchor}
          isOrbiting={editorSession.isOrbiting}
          slots={slots}
          extra={roomCustomization.extra}
          onClose={() => {
            editorSession.setRadialAnchor(null);
            roomEditor.setEditorSelection(null);
          }}
          onUpdateCapacity={(slotIdx, cap) => {
            const leadIdx = editorSession.handleStretchTable(
              slotIdx,
              cap === 8
                ? { variant: 'COUNTER_BAR', seats: 8 }
                : { variant: 'STANDARD', capacity: cap }
            );
            roomEditor.setEditorSelection({ kind: 'TABLE', slotIndex: leadIdx });
            editorSession.setRadialAnchor((prev) =>
              prev && prev.target.kind === 'TABLE'
                ? { ...prev, target: { kind: 'TABLE', slotIndex: leadIdx } }
                : prev
            );
          }}
          onStretchTable={(slotIdx, target) => {
            const leadIdx = editorSession.handleStretchTable(slotIdx, target);
            roomEditor.setEditorSelection({ kind: 'TABLE', slotIndex: leadIdx });
            editorSession.setRadialAnchor((prev) =>
              prev && prev.target.kind === 'TABLE'
                ? { ...prev, target: { kind: 'TABLE', slotIndex: leadIdx } }
                : prev
            );
            return leadIdx;
          }}
          onSetTableSeatingStyle={(slotIdx, style) => {
            roomCustomization.handleSetTableSeatingStyle(slotIdx, style);
            soundFX.playEditorPop(1.04);
            const s = slots[slotIdx];
            if (s) editorSession.triggerFx('STRETCH', s.x, s.y, s.surfaceElevationY ?? 0, '#FDE68A', `table:${slotIdx}`);
          }}
          onSetSeatColor={(slotIdx, color) => {
            roomEditor.handleEditorSetSeatColor(slotIdx, color);
            const s = slots[slotIdx];
            if (s) editorSession.triggerFx('PAINT', s.x, s.y, s.surfaceElevationY ?? 0, '#F59E0B', `table:${slotIdx}`);
          }}
          onToggleDecorated={(slotIdx) => {
            roomEditor.handleEditorToggleDecorated(slotIdx);
            const s = slots[slotIdx];
            if (s) editorSession.triggerFx('PAINT', s.x, s.y, s.surfaceElevationY ?? 0, '#FDE68A', `table:${slotIdx}`);
          }}
          onDuplicateTable={(slotIdx) => {
            const s = slots[slotIdx];
            roomEditor.handleEditorDuplicateTable(slotIdx);
            if (s) editorSession.triggerFx('STAMP', s.x + 32, s.y + 20, s.surfaceElevationY ?? 0, '#34D399');
          }}
          onDeleteTable={(slotIdx) => {
            const s = slots[slotIdx];
            if (roomEditor.handleEditorDeleteTable(slotIdx)) {
              if (s) editorSession.triggerFx('TOSS', s.x, s.y, s.surfaceElevationY ?? 0, '#FB7185');
            } else {
              editorSession.showToast('Keep at least 1 table');
            }
          }}
          onRotateProp={(propId) => {
            const p = roomCustomization.extra.customProps.find((cp) => cp.id === propId);
            if (!p) return;
            roomCustomization.handleUpdateCustomProp(propId, {
              rotation: +(p.rotation + Math.PI / 4).toFixed(3),
            });
            soundFX.playEditorPop(1.1);
            editorSession.triggerFx('STRETCH', p.x, p.y, p.surfaceElevationY ?? 0, '#38BDF8', `prop:${propId}`);
          }}
          onScaleProp={(propId, delta) => {
            const p = roomCustomization.extra.customProps.find((cp) => cp.id === propId);
            if (!p) return;
            const nextScale = Math.max(0.7, Math.min(1.45, +(p.scale + delta).toFixed(2)));
            roomCustomization.handleUpdateCustomProp(propId, { scale: nextScale });
            soundFX.playEditorPop(delta > 0 ? 1.12 : 0.9);
            editorSession.triggerFx('STRETCH', p.x, p.y, p.surfaceElevationY ?? 0, '#38BDF8', `prop:${propId}`);
          }}
          onNudgePropElev={(propId, delta) => {
            const p = roomCustomization.extra.customProps.find((cp) => cp.id === propId);
            if (!p) return;
            const cur = p.surfaceElevationY ?? 0;
            roomCustomization.handleUpdateCustomProp(propId, {
              surfaceElevationY: Math.max(-64, Math.min(560, cur + delta)),
            });
            soundFX.playEditorPop(delta > 0 ? 1.08 : 0.92);
          }}
          onCloneProp={(propId) => {
            const cloned = roomCustomization.handleCloneProp(propId);
            if (cloned) {
              soundFX.playEditorPop(1.06);
              editorSession.triggerFx('STAMP', cloned.x, cloned.y, cloned.surfaceElevationY ?? 0, '#38BDF8', `prop:${cloned.id}`);
            }
          }}
          onDeleteProp={(propId) => {
            const p = roomCustomization.extra.customProps.find((cp) => cp.id === propId);
            roomCustomization.handleDeleteCustomProp(propId);
            roomEditor.setEditorSelection(null);
            soundFX.playEditorToss();
            if (p) editorSession.triggerFx('TOSS', p.x, p.y, p.surfaceElevationY ?? 0, '#FB7185');
          }}
          onNudgeZoneElev={(zoneId, delta) => {
            editorSession.handleNudgeZoneElevWithRiders(zoneId, delta);
          }}
          onCycleZoneMaterial={(zoneId) => {
            roomCustomization.handleCycleElevationMaterial(zoneId);
            soundFX.playEditorPaint();
          }}
          onCycleZoneSupport={(zoneId) => {
            roomCustomization.handleCycleDeckSupportStyle(zoneId);
            const ez = roomCustomization.extraRef.current.elevationZones.find(
              (z) => z.id === zoneId
            );
            const label =
              ez?.supportStyle === 'SOLID'
                ? 'Solid'
                : ez?.supportStyle === 'SUPPORTS'
                ? 'Pillars'
                : 'Auto';
            editorSession.showToast(`Supports · ${label}`);
          }}
          onCycleZoneFloorTheme={(zoneId) => {
            roomCustomization.handleCycleElevationFloorTheme(zoneId);
            editorSession.showToast('Cycled deck tile');
          }}
          onToggleZoneSteps={(zoneId) => {
            const ez = roomCustomization.extra.elevationZones.find((z) => z.id === zoneId);
            if (!ez) return;
            roomCustomization.handleUpdateElevationZone(zoneId, { hasSteps: !ez.hasSteps });
            soundFX.playEditorPop(1);
          }}
          onToggleZoneRail={(zoneId) => {
            const ez = roomCustomization.extra.elevationZones.find((z) => z.id === zoneId);
            if (!ez) return;
            roomCustomization.handleUpdateElevationZone(zoneId, { hasRailing: !ez.hasRailing });
            soundFX.playEditorPop(1);
          }}
          onCloneZone={(zoneId) => {
            const cloned = roomCustomization.handleCloneElevationZone(zoneId);
            if (cloned) {
              soundFX.playEditorPop(0.95);
              editorSession.triggerFx('STAMP', cloned.x, cloned.y, Math.max(0, cloned.elevation), '#C084FC', `elev:${cloned.id}`);
            }
          }}
          onDeleteZone={(zoneId) => {
            editorSession.handleDeleteZoneWithRiders(zoneId);
            soundFX.playEditorToss();
          }}
          onFlipKitchenPass={() => {
            const curSide = roomEditor.customRoomLayout.kitchenZone.passSide;
            roomEditor.handleEditorFlipKitchenPassSide(curSide === 'left' ? 'right' : 'left');
          }}
          onStepWaitingSpacing={(delta) => {
            const cur = roomEditor.customRoomLayout.waitingZone.spacingY;
            roomEditor.handleEditorSetWaitingSpacing(Math.max(54, Math.min(110, cur + delta)));
          }}
          onHideWallItem={(itemId, wall) => {
            roomEditor.handleEditorHideWallItem(itemId, wall);
            soundFX.playEditorToss();
          }}
          onResetTarget={(target) => {
            roomEditor.handleEditorResetTargetPosition(target);
            soundFX.playEditorPop(1);
          }}
        />

        <EditorPresetsSlideDrawer
          open={editorSession.presetsDrawerOpen}
          onClose={() => editorSession.setPresetsDrawerOpen(false)}
          customRoomLayout={roomEditor.customRoomLayout}
          customizationExtra={roomCustomization.extra}
          slots={slots}
          savedPresets={roomCustomization.presets}
          activePresetId={roomCustomization.activePresetId}
          onSaveNamedPreset={(name) => {
            roomCustomization.handleSavePreset(name);
            editorSession.showToast(`Saved "${name}"`);
          }}
          onLoadNamedPreset={(id) => {
            const found = roomCustomization.presets.find((p) => p.id === id);
            if (!found) return;
            roomCustomization.handleLoadPreset(found);
            editorSession.showToast(`Loaded "${found.name}"`);
          }}
          onDuplicateNamedPreset={roomCustomization.handleDuplicatePreset}
          onDeleteNamedPreset={roomCustomization.handleDeletePreset}
          onApplyRoomTemplate={(tpl) => {
            roomEditor.handleEditorApplyRoomTemplate(tpl);
            if (tpl === 'DEFAULT') roomCustomization.handleResetExtra(true);
            editorSession.showToast('Applied template');
          }}
          onAutoArrange={() => {
            roomEditor.handleEditorAutoArrange();
            editorSession.showToast('Auto-tidied tables');
          }}
          onApplyTablePreset={(presetId) => {
            roomEditor.handleEditorApplyPreset(presetId);
            editorSession.showToast('Updated seating');
          }}
          onClearPropsAndZones={() => {
            editorSession.handleClearPropsAndZonesWithRiders();
            editorSession.showToast('Cleared props & decks');
          }}
          onResetRoom={() => {
            roomEditor.handleEditorApplyRoomTemplate('DEFAULT');
            roomCustomization.handleResetExtra(true);
            editorSession.showToast('Room reset');
          }}
          onImportJson={roomEditor.handleEditorImportJson}
        />
      </>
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
