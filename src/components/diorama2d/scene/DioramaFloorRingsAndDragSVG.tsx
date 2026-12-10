import React from 'react';
import { FloorTapRing, TableSlot } from '../../../types/game';
import { STYLIST_SETUP_SEC } from '../../../engine/floorSimHelpers';
import { resolveTableSurfaceElevationY } from '../../../engine/floorTopology';
import { BISTRO_COLOR_THEMES } from '../../../engine/tableProgression';
import { DIORAMA_3D_ELEVATIONS, DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { DragState } from '../../floor/floorCoords';
import { getDragStateElevationY } from '../../../hooks/dragFeedbackHelpers';
import { WaitingPartyFrontClusterSVG } from '../../floor/FloorSharedWidgetsSVGs';
import { BistroStylistSVG } from '../../VoxelCustomerSVG';
import { ChilledDrinkSVG, DessertPlateSVG, TapasPlateSVG } from '../../WorldDecorSVGs';
import { DioramaServerActorState } from './dioramaStationCoords';

export interface DioramaFloorRingsSVGProps {
  roomSize: DioramaRoomSize;
  aiScreenshotMode: boolean;
  isBaseGameInteractive: boolean;
  server: DioramaServerActorState;
  floorTapRing: FloorTapRing | null;
}

export const DioramaFloorRingsSVG: React.FC<DioramaFloorRingsSVGProps> = ({
  roomSize,
  aiScreenshotMode,
  isBaseGameInteractive,
  server,
  floorTapRing,
}) => {
  const proj = useRoomProjection();
  const targetElevY = server.targetElevationY ?? 0;
  const serverWalkTargetPt =
    !aiScreenshotMode &&
    !isBaseGameInteractive &&
    server.isMoving &&
    server.targetX !== null &&
    server.targetY !== null
      ? targetElevY !== 0
        ? proj.projectFloorAtHeight(server.targetX, server.targetY, targetElevY, roomSize)
        : proj.projectFloor(server.targetX, server.targetY, roomSize)
      : null;

  return (
    <>
      {serverWalkTargetPt && (
        <g
          transform={`translate(${serverWalkTargetPt.x.toFixed(1)}, ${serverWalkTargetPt.y.toFixed(1)}) scale(${serverWalkTargetPt.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          <ellipse
            cx="0"
            cy="8"
            rx="24"
            ry="11"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="3"
            strokeDasharray="6 4"
          />
          <circle cx="0" cy="8" r="5" fill="#38BDF8" fillOpacity="0.65" />
        </g>
      )}

      {!aiScreenshotMode &&
        floorTapRing &&
        floorTapRing.elapsedSec < floorTapRing.durationSec &&
        (() => {
          const prog = Math.min(
            1,
            Math.max(0, floorTapRing.elapsedSec / Math.max(0.05, floorTapRing.durationSec))
          );
          const ease = 1 - Math.pow(1 - prog, 2);
          const outerRx = 12 + ease * 26;
          const outerRy = 7 + ease * 14;
          const outerOpacity = Math.max(0, (1 - prog) * 0.72);
          const innerOpacity = Math.max(0, (1 - prog) * 0.45);
          const ringElevY = floorTapRing.elevationY ?? 0;
          const ringPt =
            ringElevY !== 0
              ? proj.projectFloorAtHeight(floorTapRing.x, floorTapRing.y + 24, ringElevY, roomSize)
              : proj.projectFloor(floorTapRing.x, floorTapRing.y + 24, roomSize);
          return (
            <g
              transform={`translate(${ringPt.x.toFixed(1)}, ${ringPt.y.toFixed(1)}) scale(${ringPt.scale.toFixed(3)})`}
              pointerEvents="none"
            >
              <ellipse
                cx="0"
                cy="0"
                rx={10 + ease * 8}
                ry={5.5 + ease * 4}
                fill="#78C8BE"
                fillOpacity={innerOpacity}
              />
              <ellipse
                cx="0"
                cy="0"
                rx={outerRx}
                ry={outerRy}
                fill="none"
                stroke="#FFFDF7"
                strokeWidth={Math.max(1.2, 3 * (1 - prog))}
                strokeOpacity={outerOpacity}
              />
            </g>
          );
        })()}
    </>
  );
};

export const DioramaDragGhostSVG: React.FC<{
  roomSize: DioramaRoomSize;
  aiScreenshotMode: boolean;
  dragState: DragState | null;
  elevationY?: number;
  hide2DCharacterDragGhosts?: boolean;
}> = ({
  roomSize,
  aiScreenshotMode,
  dragState,
  elevationY = 0,
  hide2DCharacterDragGhosts = false,
}) => {
  const proj = useRoomProjection();
  if (aiScreenshotMode || !dragState) return null;
  if (
    hide2DCharacterDragGhosts &&
    (dragState.type === 'PARTY' || dragState.type === 'STYLIST')
  ) {
    return null;
  }
  const ghostElevY = getDragStateElevationY(dragState) || elevationY;
  const dragGhostPt =
    ghostElevY !== 0
      ? proj.projectFloorAtHeight(dragState.svgX, dragState.svgY, ghostElevY, roomSize)
      : proj.projectFloor(dragState.svgX, dragState.svgY, roomSize);

  return (
    <g
      transform={`translate(${dragGhostPt.x.toFixed(1)}, ${dragGhostPt.y.toFixed(1)}) scale(${dragGhostPt.scale.toFixed(3)})`}
      pointerEvents="none"
    >
      {dragState.type === 'PARTY' && dragState.hoveredTableIdx === null && (
        <WaitingPartyFrontClusterSVG
          party={dragState.party}
          isAngry={dragState.party.hearts <= 1}
        />
      )}
      {dragState.type === 'DRINK' && <ChilledDrinkSVG x={0} y={0} scale={1.35} />}
      {dragState.type === 'DESSERT' && <DessertPlateSVG x={0} y={0} scale={1.45} />}
      {dragState.type === 'TAPAS' && <TapasPlateSVG x={0} y={0} scale={1.45} />}
      {dragState.type === 'STYLIST' && (
        <BistroStylistSVG x={0} y={0} scale={1.26} facing="down" isDragging />
      )}
      {dragState.type === 'TRAY' && (
        <g>
          <ellipse
            cx="0"
            cy="2.5"
            rx="22"
            ry="14"
            fill={
              dragState.ticket.targetType === 'PACKAGING'
                ? '#0F766E'
                : BISTRO_COLOR_THEMES[dragState.ticket.colorId].trimHex
            }
          />
          <ellipse cx="0" cy="0" rx="22" ry="14" fill="#FFFDF7" />
          <text
            x="0"
            y="4.5"
            textAnchor="middle"
            fill="#2A1824"
            fontSize="13"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
          >
            {dragState.ticket.targetType === 'PACKAGING' || dragState.ticket.tableNumber === 0
              ? 'TO'
              : dragState.ticket.tableNumber}
          </text>
        </g>
      )}
    </g>
  );
};

/** Projected 12-second candle-decorating ring countdown badges rendered above tables being styled. */
export const DioramaStylistTimerBadgesSVG: React.FC<{
  slots: TableSlot[];
  roomSize: DioramaRoomSize;
  aiScreenshotMode: boolean;
  showingPrevLayout: boolean;
}> = ({ slots, roomSize, aiScreenshotMode, showingPrevLayout }) => {
  const proj = useRoomProjection();
  if (aiScreenshotMode || showingPrevLayout) return null;

  return (
    <>
      {slots.map((slot) => {
        const setupTimerSec = slot.decorSetupTimerSec ?? 0;
        if (setupTimerSec <= 0) return null;
        const progress = Math.max(0, Math.min(1, 1 - setupTimerSec / STYLIST_SETUP_SEC));
        const ringR = 17;
        const ringCirc = 2 * Math.PI * ringR;
        const tableElevY = resolveTableSurfaceElevationY(
          slot,
          proj.buildTopologyContext(roomSize)
        );
        const tp = proj.projectFloorAtHeight(
          slot.x,
          slot.y - 16,
          tableElevY + DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y,
          roomSize
        );
        return (
          <g
            key={`stylist-timer-${slot.slotIndex}`}
            transform={`translate(${tp.x.toFixed(1)}, ${tp.y.toFixed(1)}) scale(${tp.scale.toFixed(3)})`}
            pointerEvents="none"
          >
            <circle cx="0" cy="2" r="21" fill="#0F0914" fillOpacity="0.45" />
            <circle
              cx="0"
              cy="0"
              r="20"
              fill="#2A1824"
              fillOpacity="0.94"
              stroke="#78350F"
              strokeWidth="1.6"
            />
            <circle cx="0" cy="0" r={ringR} fill="none" stroke="#451A03" strokeWidth="4" />
            <circle
              cx="0"
              cy="0"
              r={ringR}
              fill="none"
              stroke="#FACC15"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringCirc * (1 - progress)}
              transform="rotate(-90)"
            />
            <g transform="translate(0, 1)">
              <path
                d="M -8 5 L 8 5 L 6 8.2 Q 0 10 -6 8.2 Z"
                fill="#F43F5E"
                stroke="#FDE68A"
                strokeWidth="0.9"
              />
              <rect x="-2.4" y="-3.8" width="4.8" height="8.6" rx="1.4" fill="#FFFBEB" />
              <rect x="-2.4" y="-3.8" width="4.8" height="2.4" rx="1" fill="#FEF3C7" />
              <g className="animate-spark-flicker">
                <path
                  d="M 0 -5.2 C -2.1 -5.2 -2.1 -9.2 0 -11.2 C 2.1 -9.2 2.1 -5.2 0 -5.2 Z"
                  fill="#F97316"
                />
                <circle cx="0" cy="-7.3" r="1.2" fill="#FEF9C3" />
              </g>
              <polygon
                points="8.5,-9.5 9.3,-7.6 11.2,-7.3 9.7,-6 10.2,-4.1 8.5,-5.2 6.8,-4.1 7.3,-6 5.8,-7.3 7.7,-7.6"
                fill="#FDE047"
              />
            </g>
          </g>
        );
      })}
    </>
  );
};
