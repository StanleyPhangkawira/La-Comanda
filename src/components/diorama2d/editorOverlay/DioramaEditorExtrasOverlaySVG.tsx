import React from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import {
  PLACEABLE_PROP_CATALOG,
  RoomCustomizationExtra,
} from '../../../utils/roomCustomizationTypes';

interface DioramaEditorExtrasOverlaySVGProps {
  roomSize: DioramaRoomSize;
  extra: RoomCustomizationExtra | null;
  editorSelection: RoomEditorTarget | null;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
}

/**
 * Draggable Elevation Zones (raised decks / sunken pits) and Custom Prop
 * footprint handles inside the 3D/2D Room Editor overlay.
 */
export const DioramaEditorExtrasOverlaySVG: React.FC<DioramaEditorExtrasOverlaySVGProps> = ({
  roomSize,
  extra,
  editorSelection,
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
        const isSel = selectedZoneId === zone.id;
        const pts = proj.projectQuadPoints(
          [
            [zone.x - zone.w * 0.5, zone.y - zone.d * 0.5],
            [zone.x + zone.w * 0.5, zone.y - zone.d * 0.5],
            [zone.x + zone.w * 0.5, zone.y + zone.d * 0.5],
            [zone.x - zone.w * 0.5, zone.y + zone.d * 0.5],
          ],
          roomSize
        );
        const centerPt = proj.projectFloor(zone.x, zone.y, roomSize);
        return (
          <g
            key={`ez-ed-${zone.id}`}
            data-diorama-interactive="true"
            className="cursor-grab active:cursor-grabbing"
            onPointerDown={(e) =>
              onEditorTargetPointerDown?.(
                e,
                { kind: 'ELEVATION', zoneId: zone.id },
                zone.x,
                zone.y
              )
            }
            onClick={(e) => e.stopPropagation()}
          >
            <polygon
              points={pts}
              fill="#A855F7"
              fillOpacity={isSel ? 0.24 : 0.1}
              stroke={isSel ? '#E9D5FF' : '#C084FC'}
              strokeWidth={isSel ? 3.2 : 2}
              strokeDasharray={isSel ? 'none' : '7 4'}
            />
            <g
              transform={`translate(${centerPt.x.toFixed(1)}, ${centerPt.y.toFixed(1)})`}
              pointerEvents="none"
            >
              <rect
                x="-46"
                y="-10"
                width="92"
                height="19"
                rx="5"
                fill="#120D14"
                fillOpacity="0.88"
                stroke="#C084FC"
                strokeWidth="1.3"
              />
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fill="#E9D5FF"
                fontSize="9.5"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                {zone.elevation >= 0 ? `DECK +${zone.elevation}` : `PIT ${zone.elevation}`}
              </text>
            </g>
          </g>
        );
      })}

      {(extra.floorZones ?? [])
        .filter((fz) => fz.id !== 'ground')
        .map((fz) => {
          const isSel = selectedZoneId === fz.id;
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
          const centerPt = proj.projectFloor(cx, cy, roomSize);
          return (
            <g
              key={`fz-ed-${fz.id}`}
              data-diorama-interactive="true"
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) =>
                onEditorTargetPointerDown?.(
                  e,
                  { kind: 'ELEVATION', zoneId: fz.id },
                  cx,
                  cy
                )
              }
              onClick={(e) => e.stopPropagation()}
            >
              <polygon
                points={pts}
                fill="#10B981"
                fillOpacity={isSel ? 0.28 : 0.12}
                stroke={isSel ? '#A7F3D0' : '#34D399'}
                strokeWidth={isSel ? 3.2 : 2}
                strokeDasharray={isSel ? 'none' : '7 4'}
              />
              <g
                transform={`translate(${centerPt.x.toFixed(1)}, ${centerPt.y.toFixed(1)})`}
                pointerEvents="none"
              >
                <rect
                  x="-46"
                  y="-10"
                  width="92"
                  height="19"
                  rx="5"
                  fill="#0F172A"
                  fillOpacity="0.88"
                  stroke="#34D399"
                  strokeWidth="1.3"
                />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fill="#D1FAE5"
                  fontSize="9.5"
                  fontWeight="800"
                >
                  {fz.label} ({fz.elevationY}y)
                </text>
              </g>
            </g>
          );
        })}

      {extra.customProps.map((prop) => {
        const isSel = selectedPropId === prop.id;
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
        const labelPt = proj.projectFloor(prop.x, prop.y, roomSize);
        return (
          <g
            key={`prop-ed-${prop.id}`}
            data-diorama-interactive="true"
            className="cursor-grab active:cursor-grabbing"
            onPointerDown={(e) =>
              onEditorTargetPointerDown?.(
                e,
                { kind: 'PROP', propId: prop.id },
                prop.x,
                prop.y
              )
            }
            onClick={(e) => e.stopPropagation()}
          >
            <polygon
              points={pts}
              fill="#22D3EE"
              fillOpacity={isSel ? 0.28 : 0.14}
              stroke={isSel ? '#A5F3FC' : '#22D3EE'}
              strokeWidth={isSel ? 3.2 : 1.8}
              strokeDasharray={isSel ? 'none' : '5 3'}
            />
            <g
              transform={`translate(${labelPt.x.toFixed(1)}, ${labelPt.y.toFixed(1)})`}
              pointerEvents="none"
            >
              <rect
                x="-34"
                y="-9"
                width="68"
                height="17"
                rx="5"
                fill="#120D14"
                fillOpacity="0.88"
                stroke="#22D3EE"
                strokeWidth="1.2"
              />
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fill="#A5F3FC"
                fontSize="9.5"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                {(meta?.label ?? prop.kind).toUpperCase()}
              </text>
            </g>
          </g>
        );
      })}

      {(extra.floorZones ?? [])
        .filter((fz) => fz.id !== 'ground')
        .map((fz) => {
          const isSel = selectedZoneId === fz.id;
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
          const centerPt = proj.projectFloor(cx, cy, roomSize);
          return (
            <g
              key={`fz-ed-${fz.id}`}
              data-diorama-interactive="true"
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) =>
                onEditorTargetPointerDown?.(
                  e,
                  { kind: 'ELEVATION', zoneId: fz.id },
                  cx,
                  cy
                )
              }
              onClick={(e) => e.stopPropagation()}
            >
              <polygon
                points={pts}
                fill="#10B981"
                fillOpacity={isSel ? 0.28 : 0.12}
                stroke={isSel ? '#A7F3D0' : '#34D399'}
                strokeWidth={isSel ? 3.2 : 2}
                strokeDasharray={isSel ? 'none' : '7 4'}
              />
              <g
                transform={`translate(${centerPt.x.toFixed(1)}, ${centerPt.y.toFixed(1)})`}
                pointerEvents="none"
              >
                <rect
                  x="-46"
                  y="-10"
                  width="92"
                  height="19"
                  rx="5"
                  fill="#0F172A"
                  fillOpacity="0.88"
                  stroke="#34D399"
                  strokeWidth="1.3"
                />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fill="#D1FAE5"
                  fontSize="9.5"
                  fontWeight="800"
                >
                  {fz.label} ({fz.elevationY}y)
                </text>
              </g>
            </g>
          );
        })}
    </>
  );
};
