import React from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { RoomCustomizationExtra } from '../../../utils/roomCustomizationTypes';
import { RoomEditorToolMode } from '../viewer/editor/editorToolTypes';
import { seedDefaultWallPanels } from '../../../utils/editor/wallFixtureAttachment';
import { getActiveWallPanelBridge } from '../viewer/editor/useWallPanelActions';
import { DioramaWallHandlesOverlaySVG } from './DioramaWallHandlesOverlaySVG';

interface DioramaEditorExtrasOverlaySVGProps {
  roomSize: DioramaRoomSize;
  extra: RoomCustomizationExtra | null;
  editorSelection: RoomEditorTarget | null;
  editorToolMode?: RoomEditorToolMode;
}

/**
 * Lightweight SVG overlay for carved Wall Opening quick-remove `×` buttons.
 * All 3D wall/deck/prop/stair/fence hover arrows, face highlights, and handle drags
 * are unified natively in Three.js via `evaluateUnifiedEditorHoverAtClient` + `useUnifiedObjectHandleDrag`.
 */
export const DioramaEditorExtrasOverlaySVG: React.FC<DioramaEditorExtrasOverlaySVGProps> = ({
  roomSize,
  extra,
  editorSelection,
  editorToolMode = 'MOVE',
}) => {
  const proj = useRoomProjection();
  if (!extra) return null;

  const canShowHandles = editorToolMode === 'MOVE' || editorToolMode === 'BUILD';
  if (!canShowHandles) return null;

  const selectedWallId =
    editorSelection?.kind === 'WALL_PANEL'
      ? editorSelection.wallId
      : editorSelection?.kind === 'WALL_OPENING'
      ? editorSelection.wallId
      : null;
  const selectedOpeningId =
    editorSelection?.kind === 'WALL_OPENING' ? editorSelection.openingId : null;

  if (!selectedWallId) return null;

  const b = proj.getRoomBounds(roomSize);
  const wallPanels =
    extra.wallPanels !== undefined
      ? extra.wallPanels
      : seedDefaultWallPanels({
          leftX: b.canonLeftX,
          rightX: b.canonRightX,
          topY: b.canonTopY,
          botY: b.canonBotY,
        });

  const activeWallPanel = wallPanels.find((w) => w.id === selectedWallId) ?? null;
  if (!activeWallPanel) return null;

  return (
    <DioramaWallHandlesOverlaySVG
      roomSize={roomSize}
      panel={activeWallPanel}
      isSelected={editorSelection?.kind === 'WALL_PANEL' && selectedWallId === activeWallPanel.id}
      selectedOpeningId={selectedOpeningId}
      onRemoveOpening={(wallId, openingId) =>
        getActiveWallPanelBridge()?.removeWallOpening?.(wallId, openingId)
      }
    />
  );
};
