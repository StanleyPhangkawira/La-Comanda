import React from 'react';
import { CustomerParty, TableSlot } from '../../../types/game';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { DragState } from '../../floor/floorCoords';
import { VoxelCustomerSVG } from '../../VoxelCustomerSVG';
import { computeDioramaTableState } from './dioramaTableLogic';

type ComputedTableState = ReturnType<typeof computeDioramaTableState>;

interface DioramaTableSeatsAndMenusSVGProps {
  slot: TableSlot;
  roomSize: DioramaRoomSize;
  st: ComputedTableState;
  p: { x: number; y: number; scale: number };
  invScale: number;
  seatElevY: number;
  seatedCustomerOffsetY: number;
  customerScaleMult: number;
  activeDrag: DragState | null;
  projectLocal?: (lx: number, ly: number) => [number, number];
}

/**
 * Animated drag-preview ghost customers snapped over seats when dragging a waiting party over a table.
 */
export const DioramaTableSeatsAndMenusSVG: React.FC<DioramaTableSeatsAndMenusSVGProps> = ({
  slot,
  roomSize,
  st,
  p,
  invScale,
  seatElevY,
  seatedCustomerOffsetY,
  customerScaleMult,
  activeDrag,
  projectLocal,
}) => {
  const proj = useRoomProjection();
  if (st.animatedPreviewEntries.length === 0) return null;

  return (
    <>
      {st.animatedPreviewEntries.map(({ cust, seatX, seatY, facing }) => {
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
    </>
  );
};
