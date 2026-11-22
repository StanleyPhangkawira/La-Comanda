import React from 'react';
import { CustomerParty, ServerDirection } from '../../../types/game';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { ExtrudedCharacterWrapperSVG } from '../DioramaExtrudedEntitiesSVG';
import {
  DragState,
  DropHitTarget,
  getWaitingClusterOffsets,
} from '../../floor/floorCoords';
import {
  PatienceHeartsBarSVG,
  WaitingPartyFrontClusterSVG,
} from '../../floor/FloorSharedWidgetsSVGs';
import { BistroStylistSVG } from '../../VoxelCustomerSVG';
import { CriticRosetteSVG } from '../../WorldDecorSVGs';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { DioramaStaticGeo } from './dioramaStationCoords';

export interface DioramaWaitingQueueSVGProps {
  staticGeo: DioramaStaticGeo;
  roomSize: DioramaRoomSize;
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  hideActors: boolean;
  hideShadows: boolean;
  hideSvgPeople?: boolean;
  tableEditorMode: boolean;
  isStartingPeriod: boolean;
  isBaseGameInteractive: boolean;
  showAllStations: boolean;
  isDrinkArmed: boolean;
  selectedWaitingPartyId: string | null;
  dragState: DragState | null;
  hoveredHit: DropHitTarget;
  hoveredWaitingMember: { partyId: string; memberIdx: number } | null;
  setHoveredWaitingMember?: React.Dispatch<
    React.SetStateAction<{ partyId: string; memberIdx: number } | null>
  >;
  stylistAvailable: boolean;
  isStylistArmed: boolean;
  didStylistUnlock: boolean;
  startPartyPointerDown?: (e: React.PointerEvent, party: CustomerParty) => void;
  startStylistPointerDown?: (e: React.PointerEvent) => void;
  onSelectWaitingParty?: (party: CustomerParty) => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
  onClickStylist?: () => void;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
}

const DioramaWaitingQueueSVGInner: React.FC<DioramaWaitingQueueSVGProps> = ({
  staticGeo,
  roomSize,
  waitingQueue,
  waitingSlotY,
  hideActors,
  hideShadows,
  hideSvgPeople = false,
  tableEditorMode,
  isStartingPeriod,
  isBaseGameInteractive,
  showAllStations,
  isDrinkArmed,
  selectedWaitingPartyId,
  dragState,
  hoveredHit,
  hoveredWaitingMember,
  setHoveredWaitingMember,
  stylistAvailable,
  isStylistArmed,
  didStylistUnlock,
  startPartyPointerDown,
  startStylistPointerDown,
  onSelectWaitingParty,
  onSelectWalkTarget,
  onClickStylist,
  onEditorTargetPointerDown,
}) => {
  const { coords, shiftWalkCoords, stylistPt } = staticGeo;
  const proj = useRoomProjection();

  return (
    <>
      {/* 5. PROJECTED WAITING LINE PARTIES (Drag-to-seat + Hover Wave + Drink Drop Target) */}
      {!hideActors &&
        waitingQueue.map((party, wIdx) => {
          const wy = waitingSlotY[wIdx] ?? waitingSlotY[waitingSlotY.length - 1] ?? 656;
          const wp = proj.projectFloor(coords.waitingX, wy, roomSize);
          const isBeingDragged =
            dragState?.type === 'PARTY' && dragState.party.id === party.id;
          const isHoveredDrinkTarget =
            dragState?.type === 'DRINK' &&
            hoveredHit?.kind === 'WAITING' &&
            hoveredHit.party.id === party.id;
          const isSelected = selectedWaitingPartyId === party.id;
          const isAngry = party.hearts <= 1;
          const offsets = getWaitingClusterOffsets(party.customers.length);
          const hoveredIdxForParty =
            !dragState &&
            !isStartingPeriod &&
            hoveredWaitingMember?.partyId === party.id
              ? hoveredWaitingMember.memberIdx
              : null;

          return (
            <g
              key={party.id}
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
              onPointerDown={(e) => {
                if (startPartyPointerDown) {
                  startPartyPointerDown(e, party);
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (startPartyPointerDown) return;
                if (onSelectWaitingParty) {
                  onSelectWaitingParty(party);
                } else if (onSelectWalkTarget) {
                  onSelectWalkTarget(shiftWalkCoords.waitingWalkX, wy, 'left');
                }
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

              {party.isCritic && <CriticRosetteSVG x={0} y={-56} scale={0.92} />}

              {!hideSvgPeople && (
                <ExtrudedCharacterWrapperSVG
                  projectedX={wp.x}
                  shadowRadiusX={36}
                  shadowY={26}
                  blackoutBg={hideShadows}
                >
                  <WaitingPartyFrontClusterSVG
                    party={party}
                    isAngry={isAngry}
                    hoveredMemberIdx={hoveredIdxForParty}
                  />
                </ExtrudedCharacterWrapperSVG>
              )}

              <PatienceHeartsBarSVG
                x={-8}
                y={26}
                hearts={party.hearts}
                compact
                calmFreezeSec={party.calmFreezeSec ?? 0}
              />

              {/* Expanded per-customer hit zones for smooth dragging & hover wave */}
              {startPartyPointerDown &&
                party.customers.map((cust, cIdx) => {
                  const count = party.customers.length;
                  const xStart =
                    cIdx === 0 ? -92 : (offsets[cIdx - 1].dx + offsets[cIdx].dx) / 2;
                  const xEnd =
                    cIdx === count - 1 ? 92 : (offsets[cIdx].dx + offsets[cIdx + 1].dx) / 2;
                  return (
                    <rect
                      key={`hit-${cust.id}`}
                      x={xStart}
                      y={-56}
                      width={Math.max(12, xEnd - xStart)}
                      height={102}
                      fill="transparent"
                      onPointerEnter={(e) => {
                        if (
                          setHoveredWaitingMember &&
                          e.pointerType !== 'touch' &&
                          !dragState &&
                          !isStartingPeriod
                        ) {
                          setHoveredWaitingMember({ partyId: party.id, memberIdx: cIdx });
                        }
                      }}
                      onPointerMove={(e) => {
                        if (
                          setHoveredWaitingMember &&
                          e.pointerType !== 'touch' &&
                          !dragState &&
                          !isStartingPeriod
                        ) {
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
          );
        })}

      {/* 6. PROJECTED EXTRUDED STYLIST NPC (also shown in Room Editor so its spawn spot can be dragged!) */}
      {(!hideActors || tableEditorMode) &&
        (stylistAvailable || tableEditorMode) &&
        !(dragState?.type === 'STYLIST') &&
        (isBaseGameInteractive || showAllStations) && (
          <g
            transform={`translate(${stylistPt.x.toFixed(1)}, ${stylistPt.y.toFixed(1)}) scale(${stylistPt.scale.toFixed(3)})`}
            data-diorama-interactive="true"
            className={
              tableEditorMode
                ? 'cursor-grab active:cursor-grabbing'
                : !isStartingPeriod && (startStylistPointerDown || onClickStylist)
                ? startStylistPointerDown
                  ? 'cursor-grab active:cursor-grabbing'
                  : 'cursor-pointer'
                : undefined
            }
            onPointerDown={(e) => {
              if (tableEditorMode && onEditorTargetPointerDown) {
                onEditorTargetPointerDown(
                  e,
                  { kind: 'STATION', stationId: 'stylist' },
                  coords.stylistX,
                  coords.stylistY
                );
                return;
              }
              if (startStylistPointerDown) {
                startStylistPointerDown(e);
              }
            }}
            onClick={(e) => {
              if (tableEditorMode) {
                e.stopPropagation();
                return;
              }
              e.stopPropagation();
              if (isStartingPeriod || startStylistPointerDown || !onClickStylist) return;
              onClickStylist();
            }}
          >
            {isStylistArmed && (
              <ellipse
                cx="0"
                cy="12"
                rx="38"
                ry="18"
                fill="#E879F9"
                fillOpacity="0.32"
                stroke="#F0ABFC"
                strokeWidth="3.5"
              />
            )}
            {hideSvgPeople ? (
              <rect x="-32" y="-44" width="64" height="84" rx="18" fill="transparent" />
            ) : (
              <ExtrudedCharacterWrapperSVG
                projectedX={stylistPt.x}
                shadowRadiusX={24}
                shadowY={28}
                blackoutBg={hideShadows}
              >
                <BistroStylistSVG
                  x={0}
                  y={0}
                  scale={1.24}
                  facing="down"
                  isWaving={!isStartingPeriod}
                  isHovered={isStylistArmed}
                  highlightUnlock={didStylistUnlock}
                />
              </ExtrudedCharacterWrapperSVG>
            )}
          </g>
        )}
    </>
  );
};

export const DioramaWaitingQueueSVG = React.memo(DioramaWaitingQueueSVGInner);
