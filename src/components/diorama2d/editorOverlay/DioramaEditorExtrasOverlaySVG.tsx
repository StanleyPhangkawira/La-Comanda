import React from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import {
  PLACEABLE_PROP_CATALOG,
  RoomCustomizationExtra,
} from '../../../utils/roomCustomizationTypes';
import { makeEditorTargetKey } from '../viewer/editor/editorToolTypes';

interface DioramaEditorExtrasOverlaySVGProps {
  roomSize: DioramaRoomSize;
  extra: RoomCustomizationExtra | null;
  editorSelection: RoomEditorTarget | null;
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
}

/**
 * Zero-resting-outline hit layer for Elevation Decks, Multi-Floor Wings, and Custom Props.
 * Highlights reveal cleanly ONLY on hover or selection.
 */
export const DioramaEditorExtrasOverlaySVG: React.FC<DioramaEditorExtrasOverlaySVGProps> = ({
  roomSize,
  extra,
  editorSelection,
  hoveredTargetKey = null,
  cursorClass = 'cursor-grab active:cursor-grabbing',
  onEditorHoverTarget,
  onEditorTargetPointerDown,
}) => {
  const proj = useRoomProjection();
  if (!extra) return null;

  const selectedPropId =
    editorSelection?.kind === 'PROP' ? editorSelection.propId : null;
  const selectedZoneId =
    editorSelection?.kind === 'ELEVATION' ? editorSelection.zoneId : null;

  return (
    <>
      {extra.elevationZones.map((zone) => {
        const target: RoomEditorTarget = { kind: 'ELEVATION', zoneId: zone.id };
        const key = makeEditorTargetKey(target);
        const isSel = selectedZoneId === zone.id;
        const isHov = hoveredTargetKey === key;
        const pts = proj.projectQuadPoints(
          [
            [zone.x - zone.w * 0.5, zone.y - zone.d * 0.5],
            [zone.x + zone.w * 0.5, zone.y - zone.d * 0.5],
            [zone.x + zone.w * 0.5, zone.y + zone.d * 0.5],
            [zone.x - zone.w * 0.5, zone.y + zone.d * 0.5],
          ],
          roomSize
        );
        const label =
          zone.elevation >= 0
            ? `Deck +${zone.elevation}`
            : `Sunken Bay ${zone.elevation}`;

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

      {(extra.floorZones ?? [])
        .filter((fz) => fz.id !== 'ground')
        .map((fz) => {
          const target: RoomEditorTarget = { kind: 'ELEVATION', zoneId: fz.id };
          const key = makeEditorTargetKey(target);
          const isSel = selectedZoneId === fz.id;
          const isHov = hoveredTargetKey === key;
          const cx = (fz.bounds.left + fz.bounds.right) * 0.5;
          const cy = (fz.bounds.top + fz.bounds.bottom) * 0.5;
          const pts = proj.projectQuadPoints(
            [
              [fz.bounds.left, fz.bounds.top],
              [fz.bounds.right, fz.bounds.top],
              [fz.bounds.right, fz.bounds.bottom],
              [fz.bounds.left, fz.bounds.bottom],
            ],
            roomSize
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
        const pts = proj.projectQuadPoints(
          [
            [prop.x - hw, prop.y - hh],
            [prop.x + hw, prop.y - hh],
            [prop.x + hw, prop.y + hh],
            [prop.x - hw, prop.y + hh],
          ],
          roomSize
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
    </>
  );
};
