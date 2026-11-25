import React from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import {
  PLACEABLE_PROP_CATALOG,
  RoomCustomizationExtra,
} from '../../../utils/roomCustomizationTypes';
import {
  makeEditorTargetKey,
  RoomEditorToolMode,
} from '../viewer/editor/editorToolTypes';
import type { DeckResizeHandle } from '../../diorama3d/editor/useDeckHandleDrag';
import { seedDefaultWallPanels } from '../../../utils/editor/wallFixtureAttachment';
import { useWallHandleDrag } from '../../diorama3d/editor/useWallHandleDrag';
import { usePropHandleDrag } from '../../diorama3d/editor/usePropHandleDrag';
import { DioramaDeckHandlesOverlaySVG } from './DioramaDeckHandlesOverlaySVG';
import { DioramaPropHandlesOverlaySVG } from './DioramaPropHandlesOverlaySVG';
import { DioramaWallHandlesOverlaySVG } from './DioramaWallHandlesOverlaySVG';

interface DioramaEditorExtrasOverlaySVGProps {
  roomSize: DioramaRoomSize;
  extra: RoomCustomizationExtra | null;
  editorSelection: RoomEditorTarget | null;
  editorToolMode?: RoomEditorToolMode;
  hoveredTargetKey?: string | null;
  cursorClass?: string;
  onEditorHoverTarget?: (
    target: RoomEditorTarget | null,
    label: string | null,
    clientX?: number,
    clientY?: number
  ) => void;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  onDeckEdgeStart?: (e: React.PointerEvent, zoneId: string, edge: DeckResizeHandle) => void;
  onDeckHeightStart?: (e: React.PointerEvent, zoneId: string) => void;
}

/**
 * Zero-resting-outline hit layer for Elevation Decks, Multi-Floor Wings, and Custom Props.
 * Highlights reveal cleanly ONLY on hover or selection.
 */
export const DioramaEditorExtrasOverlaySVG: React.FC<DioramaEditorExtrasOverlaySVGProps> = ({
  roomSize,
  extra,
  editorSelection,
  editorToolMode = 'MOVE',
  hoveredTargetKey = null,
  cursorClass = 'cursor-grab active:cursor-grabbing',
  onEditorHoverTarget,
  onEditorTargetPointerDown,
  onDeckEdgeStart,
  onDeckHeightStart,
}) => {
  const proj = useRoomProjection();
  const {
    draggingWallId,
    handleWallHandleStart,
    handleOpeningEdgeStart,
    handleRemoveOpening,
  } = useWallHandleDrag({
    roomSize,
    extra,
    proj,
  });
  const { draggingPropId, handlePropHandleStart } = usePropHandleDrag({
    roomSize,
    proj,
  });
  if (!extra) return null;

  const selectedPropId =
    editorSelection?.kind === 'PROP' ? editorSelection.propId : null;
  const selectedZoneId =
    editorSelection?.kind === 'ELEVATION' ? editorSelection.zoneId : null;
  const selectedWallId =
    editorSelection?.kind === 'WALL_PANEL'
      ? editorSelection.wallId
      : editorSelection?.kind === 'WALL_OPENING'
      ? editorSelection.wallId
      : null;
  const selectedOpeningId =
    editorSelection?.kind === 'WALL_OPENING' ? editorSelection.openingId : null;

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

  const projectElevatedQuad = (
    corners: ReadonlyArray<readonly [number, number]>,
    elevY: number
  ): string => {
    if (elevY === 0) {
      return proj.projectQuadPoints(corners as Array<[number, number]>, roomSize);
    }
    return corners
      .map(([cx, cy]) => {
        const pt = proj.projectFloorAtHeight(cx, cy, elevY, roomSize);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');
  };

  const canShowDeckHandles = editorToolMode === 'MOVE' || editorToolMode === 'BUILD';
  const activeHandleZone = canShowDeckHandles && selectedZoneId
    ? extra.elevationZones.find((z) => z.id === selectedZoneId) ?? null
    : null;
  const activeWallPanel = canShowDeckHandles
    ? wallPanels.find((w) => w.id === draggingWallId || w.id === selectedWallId) ?? null
    : null;
  const activeHandleProp =
    editorToolMode === 'MOVE' && (draggingPropId || selectedPropId)
      ? extra.customProps.find((p) => p.id === draggingPropId || p.id === selectedPropId) ?? null
      : null;

  return (
    <>
      {/* Floor/deck picking uses true 3D Three.js raycasting so objects above OR underneath are always clickable */}
      {activeHandleZone && (
        <DioramaDeckHandlesOverlaySVG
          roomSize={roomSize}
          zone={activeHandleZone}
          onDeckEdgeStart={onDeckEdgeStart}
          onDeckHeightStart={onDeckHeightStart}
        />
      )}

      {extra.customProps.map((prop) => {
        const target: RoomEditorTarget = { kind: 'PROP', propId: prop.id };
        const key = makeEditorTargetKey(target);
        const isSel = selectedPropId === prop.id;
        const isHov = hoveredTargetKey === key;
        const meta = PLACEABLE_PROP_CATALOG.find((c) => c.kind === prop.kind);
        const hw = (meta?.halfW ?? 38) * prop.scale;
        const hh = (meta?.halfH ?? 30) * prop.scale;
        const pts = projectElevatedQuad(
          [
            [prop.x - hw, prop.y - hh],
            [prop.x + hw, prop.y - hh],
            [prop.x + hw, prop.y + hh],
            [prop.x - hw, prop.y + hh],
          ],
          prop.surfaceElevationY ?? 0
        );
        return (
          <g
            key={`prop-ed-${prop.id}`}
            data-diorama-interactive="true"
            className={cursorClass}
            onPointerEnter={(e) =>
              onEditorHoverTarget?.(target, meta?.label ?? prop.kind, e.clientX, e.clientY)
            }
            onPointerLeave={() => onEditorHoverTarget?.(null, null)}
            onPointerDown={(e) => onEditorTargetPointerDown?.(e, target, prop.x, prop.y)}
            onClick={(e) => e.stopPropagation()}
          >
            <polygon
              points={pts}
              fill="#FFFFFF"
              fillOpacity={0.001}
              stroke="transparent"
            />
          </g>
        );
      })}
      {activeHandleProp && (
        <DioramaPropHandlesOverlaySVG
          roomSize={roomSize}
          prop={activeHandleProp}
          onPropHandleStart={handlePropHandleStart}
        />
      )}
      {activeWallPanel && (
        <DioramaWallHandlesOverlaySVG
          roomSize={roomSize}
          panel={activeWallPanel}
          isSelected={editorSelection?.kind === 'WALL_PANEL' && selectedWallId === activeWallPanel.id}
          selectedOpeningId={selectedOpeningId}
          onWallHandleStart={handleWallHandleStart}
          onOpeningEdgeStart={handleOpeningEdgeStart}
          onRemoveOpening={handleRemoveOpening}
        />
      )}
    </>
  );
};
