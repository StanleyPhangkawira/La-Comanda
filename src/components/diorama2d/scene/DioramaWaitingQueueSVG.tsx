import React from 'react';
import { CustomerParty, ServerDirection } from '../../../types/game';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import {
  DragState,
  DropHitTarget,
  getWaitingClusterOffsets,
} from '../../floor/floorCoords';
import {
  AngryParticlesGroup,
  PatienceHeartsBarSVG,
} from '../../floor/FloorSharedWidgetsSVGs';
import { CriticRosetteSVG } from '../../WorldDecorSVGs';
import { DioramaStaticGeo } from './dioramaStationCoords';

export interface DioramaWaitingQueueSVGProps {
  staticGeo: DioramaStaticGeo;
  roomSize: DioramaRoomSize;
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  isStartingPeriod: boolean;
  isBaseGameInteractive: boolean;
  showAllStations: boolean;
  isDrinkArmed: boolean;
  selectedWaitingPartyId: string | null;
  dragState: DragState | null;
  hoveredHit: DropHitTarget;
  setHoveredWaitingMember?: React.Dispatch<
    React.SetStateAction<{ partyId: string; memberIdx: number } | null>
  >;
  stylistAvailable: boolean;
  isStylistArmed: boolean;
  startPartyPointerDown?: (e: React.PointerEvent, party: CustomerParty) => void;
  startStylistPointerDown?: (e: React.PointerEvent) => void;
  onSelectWaitingParty?: (party: CustomerParty) => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
  onClickStylist?: () => void;
}

const DioramaWaitingQueueSVGInner: React.FC<DioramaWaitingQueueSVGProps> = ({
  staticGeo,
  roomSize,
  waitingQueue,
  waitingSlotY,
  isStartingPeriod,
  isBaseGameInteractive,
  showAllStations,
  isDrinkArmed,
  selectedWaitingPartyId,
  dragState,
  hoveredHit,
  setHoveredWaitingMember,
  stylistAvailable,
  isStylistArmed,
  startPartyPointerDown,
  startStylistPointerDown,
  onSelectWaitingParty,
  onSelectWalkTarget,
  onClickStylist,
}) => {
  const { coords, shiftWalkCoords, stylistPt } = staticGeo;
  const proj = useRoomProjection();

  return (
    <>
      {waitingQueue.map((party, wIdx) => {
        const wy = waitingSlotY[wIdx] ?? waitingSlotY[waitingSlotY.length - 1] ?? 656;
        const wp = proj.projectFloor(coords.waitingX, wy, roomSize);
        const headPt = proj.projectFloorAtHeight(coords.waitingX, wy, 108, roomSize);
        const isBeingDragged = dragState?.type === 'PARTY' && dragState.party.id === party.id;
        const isHoveredDrinkTarget =
          dragState?.type === 'DRINK' &&
          hoveredHit?.kind === 'WAITING' &&
          hoveredHit.party.id === party.id;
        const isSelected = selectedWaitingPartyId === party.id;
        const isAngry = party.hearts <= 1 || (party.annoyedTimerSec ?? 0) > 0;
        const offsets = getWaitingClusterOffsets(party.customers.length);

        return (
          <React.Fragment key={party.id}>
          <g
            transform={`translate(${wp.x.toFixed(1)}, ${wp.y.toFixed(1)}) scale(${wp.scale.toFixed(3)})`}
            data-diorama-interactive="true"
            opacity={isBeingDragged ? 0 : 1}
            pointerEvents={isBeingDragged ? 'none' : undefined}
            className={
              startPartyPointerDown
                ? 'cursor-grab active:cursor-grabbing'
                : onSelectWaitingParty || onSelectWalkTarget
                ? 'cursor-pointer'
                : undefined
            }
            onPointerLeave={(e) => {
              if (setHoveredWaitingMember && e.pointerType !== 'touch') {
                setHoveredWaitingMember((prev) => (prev?.partyId === party.id ? null : prev));
              }
            }}
            onPointerDown={(e) => startPartyPointerDown?.(e, party)}
            onClick={(e) => {
              e.stopPropagation();
              if (startPartyPointerDown) return;
              if (onSelectWaitingParty) onSelectWaitingParty(party);
              else if (onSelectWalkTarget) onSelectWalkTarget(shiftWalkCoords.waitingWalkX, wy, 'left');
            }}
          >
            {(isSelected || isDrinkArmed || isHoveredDrinkTarget) && (
              <ellipse
                cx="0"
                cy="16"
                rx={isHoveredDrinkTarget ? 74 : 52}
                ry={isHoveredDrinkTarget ? 22 : 24}
                fill={isDrinkArmed || isHoveredDrinkTarget ? '#38BDF8' : '#FDE047'}
                fillOpacity={isHoveredDrinkTarget ? 0.34 : 0.24}
                stroke={isDrinkArmed || isHoveredDrinkTarget ? '#38BDF8' : '#FACC15'}
                strokeWidth="3.5"
              />
            )}

            {startPartyPointerDown &&
              party.customers.map((cust, cIdx) => {
                const count = party.customers.length;
                const xStart = cIdx === 0 ? -92 : (offsets[cIdx - 1].dx + offsets[cIdx].dx) / 2;
                const xEnd = cIdx === count - 1 ? 92 : (offsets[cIdx].dx + offsets[cIdx + 1].dx) / 2;
                return (
                  <rect
                    key={`hit-${cust.id}`}
                    x={xStart}
                    y={-56}
                    width={Math.max(12, xEnd - xStart)}
                    height={102}
                    fill="transparent"
                    onPointerEnter={(e) => {
                      if (setHoveredWaitingMember && e.pointerType !== 'touch' && !dragState && !isStartingPeriod) {
                        setHoveredWaitingMember({ partyId: party.id, memberIdx: cIdx });
                      }
                    }}
                    onPointerMove={(e) => {
                      if (setHoveredWaitingMember && e.pointerType !== 'touch' && !dragState && !isStartingPeriod) {
                        setHoveredWaitingMember((prev) =>
                          prev?.partyId === party.id && prev.memberIdx === cIdx
                            ? prev
                            : { partyId: party.id, memberIdx: cIdx }
                        );
                      }
                    }}
                  />
                );
              })}
          </g>
          <g
            transform={`translate(${headPt.x.toFixed(1)}, ${headPt.y.toFixed(1)}) scale(${headPt.scale.toFixed(3)})`}
            pointerEvents="none"
          >
            {party.isCritic && <CriticRosetteSVG x={0} y={-24} scale={0.92} />}
            {isAngry && <AngryParticlesGroup x={0} y={-22} />}
            <PatienceHeartsBarSVG
              x={0}
              y={0}
              hearts={party.hearts}
              compact
              calmFreezeSec={party.calmFreezeSec ?? 0}
            />
          </g>
          </React.Fragment>
        );
      })}

      {stylistAvailable &&
        !(dragState?.type === 'STYLIST') &&
        (isBaseGameInteractive || showAllStations) && (
          <g
            transform={`translate(${stylistPt.x.toFixed(1)}, ${stylistPt.y.toFixed(1)}) scale(${stylistPt.scale.toFixed(3)})`}
            data-diorama-interactive="true"
            className={
              !isStartingPeriod && (startStylistPointerDown || onClickStylist)
                ? startStylistPointerDown
                  ? 'cursor-grab active:cursor-grabbing'
                  : 'cursor-pointer'
                : undefined
            }
            onPointerDown={(e) => startStylistPointerDown?.(e)}
            onClick={(e) => {
              e.stopPropagation();
              if (isStartingPeriod || startStylistPointerDown || !onClickStylist) return;
              onClickStylist();
            }}
          >
            {isStylistArmed && (
              <ellipse cx="0" cy="12" rx="38" ry="18" fill="#E879F9" fillOpacity="0.32" stroke="#F0ABFC" strokeWidth="3.5" />
            )}
            <rect x="-32" y="-44" width="64" height="84" rx="18" fill="transparent" />
          </g>
        )}
    </>
  );
};

export const DioramaWaitingQueueSVG = React.memo(DioramaWaitingQueueSVGInner);
