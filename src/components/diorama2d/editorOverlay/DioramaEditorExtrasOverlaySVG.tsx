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
import type { DeckEdgeSide } from '../../../utils/editor/cozyContextRules';
import { seedDefaultWallPanels } from '../../../utils/editor/wallFixtureAttachment';
import { useWallHandleDrag } from '../../diorama3d/editor/useWallHandleDrag';
import { DioramaDeckHandlesOverlaySVG } from './DioramaDeckHandlesOverlaySVG';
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
  onDeckEdgeStart?: (e: React.PointerEvent, zoneId: string, edge: DeckEdgeSide) => void;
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
  const { draggingWallId, handleWallHandleStart } = useWallHandleDrag({
    roomSize,
    extra,
    proj,
  });
  if (!extra) return null;

  const selectedPropId =
    editorSelection?.kind === 'PROP' ? editorSelection.propId : null;
  const selectedZoneId =
    editorSelection?.kind === 'ELEVATION' ? editorSelection.zoneId : null;
  const selectedWallId =
    editorSelection?.kind === 'WALL_PANEL' ? editorSelection.wallId : null;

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
  const activeHandleZone = canShowDeckHandles
    ? extra.elevationZones.find(
        (z) =>
          z.id === selectedZoneId ||
          hoveredTargetKey === makeEditorTargetKey({ kind: 'ELEVATION', zoneId: z.id })
      ) ?? null
    : null;
  const activeWallPanel = canShowDeckHandles
    ? wallPanels.find(
        (w) =>
          w.id === draggingWallId ||
          w.id === selectedWallId ||
          hoveredTargetKey === makeEditorTargetKey({ kind: 'WALL_PANEL', wallId: w.id })
      ) ?? null
    : null;

  return (
    <>
      {extra.elevationZones.map((zone) => {
        const target: RoomEditorTarget = { kind: 'ELEVATION', zoneId: zone.id };
        const key = makeEditorTargetKey(target);
        const isSel = selectedZoneId === zone.id;
        const isHov = hoveredTargetKey === key;
        const pts = projectElevatedQuad(
          [
            [zone.x - zone.w * 0.5, zone.y - zone.d * 0.5],
            [zone.x + zone.w * 0.5, zone.y - zone.d * 0.5],
            [zone.x + zone.w * 0.5, zone.y + zone.d * 0.5],
            [zone.x - zone.w * 0.5, zone.y + zone.d * 0.5],
          ],
          Math.max(0, zone.elevation)
        );
        const label =
          zone.elevation < 0
            ? `Sunken Bay ${zone.elevation}`
            : zone.elevation > 112
            ? `Loft +${zone.elevation}`
            : `Deck +${zone.elevation}`;

        return (
          <g
            key={`ez-ed-${zone.id}`}
            data-diorama-interactive="true"
            className={cursorClass}
            onPointerEnter={(e) => onEditorHoverTarget?.(target, label, e.clientX, e.clientY)}
            onPointerLeave={() => onEditorHoverTarget?.(null, null)}
            onPointerDown={(e) => onEditorTargetPointerDown?.(e, target, zone.x, zone.y)}
            onClick={(e) => e.stopPropagation()}
          >
            <polygon
              points={pts}
              fill="#A855F7"
              fillOpacity={isSel ? 0.2 : isHov ? 0.11 : 0.001}
              stroke={isSel || isHov ? '#E9D5FF' : 'transparent'}
              strokeOpacity={isSel ? 0.95 : 0.72}
              strokeWidth={isSel ? 2.6 : 1.7}
            />
          </g>
        );
      })}

      {activeHandleZone && (
        <DioramaDeckHandlesOverlaySVG
          roomSize={roomSize}
          zone={activeHandleZone}
          onDeckEdgeStart={onDeckEdgeStart}
          onDeckHeightStart={onDeckHeightStart}
        />
      )}

      {(extra.floorZones ?? [])
        .filter((fz) => fz.id !== 'ground')
        .map((fz) => {
          const target: RoomEditorTarget = { kind: 'ELEVATION', zoneId: fz.id };
          const key = makeEditorTargetKey(target);
          const isSel = selectedZoneId === fz.id;
          const isHov = hoveredTargetKey === key;
          const cx = (fz.bounds.left + fz.bounds.right) * 0.5;
          const cy = (fz.bounds.top + fz.bounds.bottom) * 0.5;
          const pts = projectElevatedQuad(
            [
              [fz.bounds.left, fz.bounds.top],
              [fz.bounds.right, fz.bounds.top],
              [fz.bounds.right, fz.bounds.bottom],
              [fz.bounds.left, fz.bounds.bottom],
            ],
            Math.max(0, fz.elevationY)
          );
          return (
            <g
              key={`fz-ed-${fz.id}`}
              data-diorama-interactive="true"
              className={cursorClass}
              onPointerEnter={(e) =>
                onEditorHoverTarget?.(
                  target,
                  `${fz.label} (${fz.elevationY >= 0 ? '+' : ''}${fz.elevationY})`,
                  e.clientX,
                  e.clientY
                )
              }
              onPointerLeave={() => onEditorHoverTarget?.(null, null)}
              onPointerDown={(e) => onEditorTargetPointerDown?.(e, target, cx, cy)}
              onClick={(e) => e.stopPropagation()}
            >
              <polygon
                points={pts}
                fill="#10B981"
                fillOpacity={isSel ? 0.2 : isHov ? 0.11 : 0.001}
                stroke={isSel || isHov ? '#A7F3D0' : 'transparent'}
                strokeOpacity={isSel ? 0.95 : 0.72}
                strokeWidth={isSel ? 2.6 : 1.7}
              />
            </g>
          );
        })}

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
              fill="#22D3EE"
              fillOpacity={isSel ? 0.2 : isHov ? 0.12 : 0.001}
              stroke={isSel || isHov ? '#A5F3FC' : 'transparent'}
              strokeOpacity={isSel ? 0.95 : 0.75}
              strokeWidth={isSel ? 2.6 : 1.7}
            />
          </g>
        );
      })}
      {activeWallPanel && (
        <DioramaWallHandlesOverlaySVG
          roomSize={roomSize}
          panel={activeWallPanel}
          isSelected={selectedWallId === activeWallPanel.id}
          onWallHandleStart={handleWallHandleStart}
        />
      )}
    </>
  );
};
