import React from 'react';
import { PlaytestStudioBottomDock } from '../diorama2d/viewer/PlaytestStudioBottomDock';
import { DioramaRoomSize, getRoomBounds } from '../diorama2d/dioramaPerspective';
import { StudioRenderer } from '../diorama2d/viewer/dioramaViewerFixtures';
import { useDioramaRoomEditor } from '../diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from '../diorama2d/viewer/useRoomCustomizationState';
import { RoomEditorSessionHandle } from '../diorama3d/editor/useRoomEditorSession';
import { EditorTopCornerPills } from '../diorama3d/editor/EditorTopCornerPills';
import { EditorBottomToolDock } from '../diorama3d/editor/EditorBottomToolDock';
import { EditorVisualPreviewCards } from '../diorama3d/editor/EditorVisualPreviewCards';
import { EditorRadialMenuBridge } from '../diorama3d/editor/EditorRadialMenuBridge';
import { EditorPaintSwatchArc } from '../diorama3d/editor/EditorPaintSwatchArc';
import { EditorPresetsSlideDrawer } from '../diorama3d/editor/EditorPresetsSlideDrawer';
import { EditorCursorDragBadge } from '../diorama3d/editor/EditorCursorDragBadge';
import { buildEditorRadialCallbacks } from './buildEditorRadialCallbacks';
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
  effectiveRoomSize,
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
        <EditorCursorDragBadge interactionStore={editorSession.interactionStore} />
        <div
          className="contents"
          onPointerOver={(e) => {
            if ((e.target as HTMLElement | null)?.closest?.('button, input, select, [role="dialog"], [data-editor-hud="true"]')) {
              editorSession.interactionStore.setOverHud(true);
            }
          }}
          onPointerOut={(e) => {
            const rel = e.relatedTarget as HTMLElement | null;
            if (!rel || !rel.closest?.('button, input, select, [role="dialog"], [data-editor-hud="true"]')) {
              editorSession.interactionStore.setOverHud(false);
            }
          }}
        >
        <EditorTopCornerPills
          canUndo={roomEditor.canUndo}
          canRedo={roomEditor.canRedo}
          lastUndoLabel={roomEditor.lastUndoLabel}
          nextRedoLabel={roomEditor.nextRedoLabel}
          onUndo={() => {
            const tr = roomEditor.handleEditorUndo();
            if (tr) editorSession.showToast(tr.label ? `Undid · ${tr.label}` : 'Undone');
          }}
          onRedo={() => {
            const tr = roomEditor.handleEditorRedo();
            if (tr) editorSession.showToast(tr.label ? `Redid · ${tr.label}` : 'Redone');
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
          floorBuildStory={editorSession.floorBuildStory}
          onSelectFloorBuildStory={editorSession.setFloorBuildStory}
          storyXRayFade={editorSession.storyXRayFade}
          onToggleStoryXRayFade={editorSession.toggleStoryXRayFade}
          needsStairsBeacons={editorSession.needsStairsBeacons}
          onJumpToStairBeacon={editorSession.handleJumpToStairBeacon}
          onRestoreScenicWindows={() => {
            if (roomEditor.handleEditorRestoreScenicWindows()) {
              editorSession.showToast('Restored Scenic Windows');
            } else {
              editorSession.showToast('All Scenic Windows visible');
            }
          }}
          stairStyle={editorSession.stairStyle}
          onSelectStairStyle={editorSession.setStairStyle}
          activeRoomShape={roomCustomization.extra.roomShape ?? 'RECT'}
          onSelectRoomShape={(sh) => {
            const b = getRoomBounds(effectiveRoomSize, roomEditor.customRoomLayout);
            roomCustomization.handleStampStoryShape({
              shape: sh,
              story: editorSession.floorBuildStory,
              mode: 'REPLACE_STORY',
              roomBounds: {
                leftX: b.canonLeftX,
                rightX: b.canonRightX,
                topY: b.canonTopY,
                botY: b.canonBotY,
              },
            });
            editorSession.showToast(
              `${editorSession.floorBuildStory} Shape · ${sh.replace('_', ' ')}`
            );
          }}
          autoWrapContourWalls={roomCustomization.extra.autoWrapContourWalls !== false}
          onToggleAutoWrapContourWalls={() => {
            const nextCoupled = roomCustomization.extra.autoWrapContourWalls === false;
            roomCustomization.handleToggleAutoWrapContourWalls();
            editorSession.showToast(nextCoupled ? 'Walls follow floor' : 'Walls decoupled');
          }}
          tableBrush={editorSession.tableBrush}
          onSelectTableBrush={editorSession.setTableBrush}
          propEntry={editorSession.propEntry}
          onSelectPropEntry={editorSession.setPropEntry}
          fenceStyle={editorSession.fenceStyle}
          onSelectFenceStyle={editorSession.setFenceStyle}
          ghostRotation={editorSession.ghostRotation}
          onRotateGhost={() => {
            editorSession.setGhostRotation((r) => +(r + Math.PI / 4).toFixed(3));
            soundFX.playEditorPop(1.1);
          }}
          onSelectToolMode={editorSession.setToolMode}
          isOrbiting={editorSession.isOrbiting}
        />

        <EditorBottomToolDock
          toolMode={editorSession.toolMode}
          onSelectTool={editorSession.setToolMode}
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
          {...buildEditorRadialCallbacks({ slots, roomEditor, roomCustomization, editorSession })}
        />

        <EditorPaintSwatchArc
          anchor={editorSession.paintArcAnchor}
          slots={slots}
          extra={roomCustomization.extra}
          customLayout={roomEditor.customRoomLayout}
          isOrbiting={editorSession.isOrbiting}
          onApplySwatch={editorSession.handleApplyPaintArcSwatch}
          onClose={() => editorSession.setPaintArcAnchor(null)}
        />

        <EditorPresetsSlideDrawer
          open={editorSession.presetsDrawerOpen}
          onClose={() => editorSession.setPresetsDrawerOpen(false)}
          roomSize={effectiveRoomSize}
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
        </div>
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
