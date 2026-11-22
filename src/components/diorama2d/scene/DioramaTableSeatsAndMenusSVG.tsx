import React from 'react';
import { CustomerParty, TableSlot } from '../../../types/game';
import { WorldThemePalette } from '../../../data/worldThemes';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { ExtrudedCharacterWrapperSVG } from '../DioramaExtrudedEntitiesSVG';
import { DragState } from '../../floor/floorCoords';
import { BoothChairSVG } from '../../floor/FloorSharedWidgetsSVGs';
import { CustomerReadingMenuBookSVG, VoxelCustomerSVG } from '../../VoxelCustomerSVG';
import { computeDioramaTableState } from './dioramaTableLogic';

type ComputedTableState = ReturnType<typeof computeDioramaTableState>;

interface DioramaTableSeatsAndMenusSVGProps {
  slot: TableSlot;
  idx: number;
  roomSize: DioramaRoomSize;
  worldTheme: WorldThemePalette;
  st: ComputedTableState;
  p: { x: number; y: number; scale: number };
  invScale: number;
  seatElevY: number;
  seatedCustomerOffsetY: number;
  customerScaleMult: number;
  isCounterBar: boolean;
  isBarCompanion: boolean;
  isFurnitureUpgraded: boolean;
  isSelectedTable: boolean;
  hasHeldTrayForThisTable: boolean;
  selectedWaitingPartyColor: string | null;
  isHovered: boolean;
  activeDrag: DragState | null;
  hideActors: boolean;
  hideShadows: boolean;
  hide3DProps: boolean;
  hideSvgPeople: boolean;
  aiScreenshotMode: boolean;
  projectLocal?: (lx: number, ly: number) => [number, number];
}

/**
 * Projected seat chairs, seated customers, animated drag preview ghosts,
 * and open menu books for a single dining table or counter bar section.
 */
export const DioramaTableSeatsAndMenusSVG: React.FC<DioramaTableSeatsAndMenusSVGProps> = ({
  slot,
  idx,
  roomSize,
  worldTheme,
  st,
  p,
  invScale,
  seatElevY,
  seatedCustomerOffsetY,
  customerScaleMult,
  isBarCompanion,
  isFurnitureUpgraded,
  isSelectedTable,
  hasHeldTrayForThisTable,
  selectedWaitingPartyColor,
  isHovered,
  activeDrag,
  hideActors,
  hideShadows,
  hide3DProps,
  hideSvgPeople,
  aiScreenshotMode,
  projectLocal,
}) => {
  const proj = useRoomProjection();
  const { party, seats } = st;

  return (
    <>
      {seats.map((seat, sIdx) => {
        const customer = st.seatedList[sIdx];
        const seatColor = slot.seatColors[sIdx] ?? null;
        const matchPopup = party?.seatMatchPopups?.[sIdx] ?? null;
        const isHappy =
          Boolean(matchPopup && matchPopup.timerSec > 0) ||
          st.isCelebratingPayment ||
          Boolean(party && (party.happyTimerSec ?? 0) > 0);
        const previewMatch =
          (isHovered && st.seatPreviewMatches[sIdx]) ||
          (st.isLegacySeatTarget &&
            selectedWaitingPartyColor !== null &&
            seatColor === selectedWaitingPartyColor);
        const isLeadSnap =
          (st.isPreviewingDragHere && st.leadSnapSeatIdx === sIdx) ||
          (st.isLegacySeatTarget && !previewMatch);

        const seatProj = projectLocal
          ? proj.projectFloorAtHeight(slot.x + seat.x, slot.y + seat.y, seatElevY, roomSize)
          : null;
        const [seatLocalX, seatLocalY] = seatProj
          ? [(seatProj.x - p.x) * invScale, (seatProj.y - p.y) * invScale]
          : [seat.x, seat.y];
        const seatDepthScale = seatProj ? seatProj.scale * invScale : 1;

        return (
          <g
            key={`seat-${sIdx}`}
            transform={
              projectLocal
                ? `translate(${seatLocalX.toFixed(1)}, ${seatLocalY.toFixed(1)}) scale(${seatDepthScale.toFixed(3)}) translate(${(-seat.x).toFixed(1)}, ${(-seat.y).toFixed(1)})`
                : undefined
            }
          >
            {!hideShadows && !hide3DProps && (
              <ellipse
                cx={seat.x + (seat.side === 'left' ? -2 : 2)}
                cy={seat.y + 16}
                rx="24"
                ry="9"
                fill="url(#softFloorEllipseShadow)"
              />
            )}
            {!hide3DProps && (
              <BoothChairSVG
                x={seat.x}
                y={seat.y}
                side={seat.side}
                seatColor={seatColor}
                seatStreak={hideActors ? 0 : (slot.seatStreaks?.[sIdx] ?? 0)}
                previewMatch={!hideActors && previewMatch}
                isLeadSnap={!hideActors && isLeadSnap}
                worldTheme={worldTheme}
                isFurnitureUpgraded={isFurnitureUpgraded}
              />
            )}
            {!hideActors && !hideSvgPeople && customer && party && (
              <ExtrudedCharacterWrapperSVG
                projectedX={p.x + seatLocalX * p.scale}
                shadowRadiusX={18}
                shadowY={seat.y + 12}
                blackoutBg={hideShadows || hide3DProps}
              >
                <VoxelCustomerSVG
                  x={seat.x + (seat.facing === 'back' ? 0 : seat.side === 'left' ? 2 : -2)}
                  y={seat.y + seatedCustomerOffsetY}
                  variant={customer.avatarVariant}
                  archetype={party.archetype}
                  genderHint={customer.genderHint}
                  facing={seat.facing}
                  served={
                    party.orderStatus === 'SERVED' ||
                    party.phase === 'EATING' ||
                    party.phase === 'EATING_DESSERT' ||
                    Boolean(party.tapasEatTimerSec && party.tapasEatTimerSec > 0)
                  }
                  isCurrentTarget={isSelectedTable || hasHeldTrayForThisTable}
                  seatIndex={sIdx + idx * 6}
                  scaleMult={customerScaleMult}
                  isAngry={st.isAngry}
                  isAnnoyed={Boolean(party.annoyedTimerSec && party.annoyedTimerSec > 0)}
                  isHappy={isHappy}
                  colorId={customer.colorId}
                  phase={party.phase}
                  hideReadingMenu={true}
                />
              </ExtrudedCharacterWrapperSVG>
            )}
          </g>
        );
      })}

      {!aiScreenshotMode &&
        st.animatedPreviewEntries.map(({ cust, seatX, seatY, facing }) => {
          const ghostProj = projectLocal
            ? proj.projectFloorAtHeight(slot.x + seatX, slot.y + seatY + 8, seatElevY, roomSize)
            : null;
          const [ghostX, ghostY] = ghostProj
            ? [(ghostProj.x - p.x) * invScale, (ghostProj.y - p.y) * invScale]
            : [seatX, seatY + 8];
          return (
            <g
              key={cust.id}
              style={{
                transform: `translate(${ghostX.toFixed(1)}px, ${(ghostY + seatedCustomerOffsetY).toFixed(1)}px)`,
                transition: 'transform 135ms cubic-bezier(0.16, 1, 0.3, 1)',
                opacity: 0.95,
              }}
              pointerEvents="none"
            >
              <VoxelCustomerSVG
                x={0}
                y={0}
                variant={cust.avatarVariant}
                archetype={(activeDrag?.type === 'PARTY' ? activeDrag.party.archetype : 'REGULAR') as CustomerParty['archetype']}
                genderHint={cust.genderHint}
                facing={facing}
                served={false}
                isCurrentTarget={false}
                seatIndex={0}
                scaleMult={customerScaleMult}
                isAngry={false}
                colorId={cust.colorId}
              />
            </g>
          );
        })}

      {!isBarCompanion &&
        !hideActors &&
        party?.phase === 'READING_MENU' &&
        seats.map((seat, sIdx) => {
          const customer = st.seatedList[sIdx];
          if (!customer) return null;
          const matchPopup = party.seatMatchPopups?.[sIdx] ?? null;
          const isSeatHappy =
            Boolean(matchPopup && matchPopup.timerSec > 0) ||
            st.isCelebratingPayment ||
            Boolean(party.happyTimerSec && party.happyTimerSec > 0);
          if (isSeatHappy) return null;

          const isSeatServed =
            party.orderStatus === 'SERVED' ||
            Boolean(party.tapasEatTimerSec && party.tapasEatTimerSec > 0);
          const showSeatAngry = st.isAngry && !isSeatServed;
          const showSeatAnnoyed =
            Boolean(party.annoyedTimerSec && party.annoyedTimerSec > 0) && !showSeatAngry;

          const seatProj = projectLocal
            ? proj.projectFloorAtHeight(slot.x + seat.x, slot.y + seat.y, seatElevY, roomSize)
            : null;
          const [seatLocalX, seatLocalY] = seatProj
            ? [(seatProj.x - p.x) * invScale, (seatProj.y - p.y) * invScale]
            : [seat.x, seat.y];
          const seatDepthScale = seatProj ? seatProj.scale * invScale : 1;

          return (
            <g
              key={`menu-book-${sIdx}`}
              transform={
                projectLocal
                  ? `translate(${seatLocalX.toFixed(1)}, ${seatLocalY.toFixed(1)}) scale(${seatDepthScale.toFixed(3)}) translate(${(-seat.x).toFixed(1)}, ${(-seat.y).toFixed(1)})`
                  : undefined
              }
              pointerEvents="none"
            >
              <ExtrudedCharacterWrapperSVG projectedX={p.x + seatLocalX * p.scale} blackoutBg={true}>
                <CustomerReadingMenuBookSVG
                  x={seat.x + (seat.facing === 'back' ? 0 : seat.side === 'left' ? 2 : -2)}
                  y={seat.y + seatedCustomerOffsetY}
                  facing={seat.facing}
                  seatIndex={sIdx + idx * 6}
                  scaleMult={customerScaleMult}
                  hasTenseFace={showSeatAngry || showSeatAnnoyed}
                />
              </ExtrudedCharacterWrapperSVG>
            </g>
          );
        })}
    </>
  );
};
