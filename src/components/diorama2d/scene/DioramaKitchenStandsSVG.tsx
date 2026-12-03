import React from 'react';
import { ServerDirection } from '../../../types/game';
import {
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
  ptsToSvgPathD,
  sampleProjectedRoundedRectPts,
} from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { DioramaStaticGeo } from './dioramaStationCoords';

interface DioramaKitchenStandsSVGProps {
  staticGeo: DioramaStaticGeo;
  roomSize: DioramaRoomSize;
  isStartingPeriod: boolean;
  showCooler: boolean;
  coolerReady: boolean;
  isDrinkArmed: boolean;
  showDessert: boolean;
  isDessertArmed: boolean;
  showTapas: boolean;
  isTapasArmed: boolean;
  startDrinkPointerDown?: (e: React.PointerEvent) => void;
  startDessertPointerDown?: (e: React.PointerEvent) => void;
  startTapasPointerDown?: (e: React.PointerEvent) => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
  onClickCooler?: () => void;
  onClickDessert?: () => void;
  onClickTapas?: () => void;
}

export const DioramaKitchenStandsSVG: React.FC<DioramaKitchenStandsSVGProps> = ({
  staticGeo,
  roomSize,
  isStartingPeriod,
  showCooler,
  coolerReady,
  isDrinkArmed,
  showDessert,
  isDessertArmed,
  showTapas,
  isTapasArmed,
  startDrinkPointerDown,
  startDessertPointerDown,
  startTapasPointerDown,
  onSelectWalkTarget,
  onClickCooler,
  onClickDessert,
  onClickTapas,
}) => {
  const proj = useRoomProjection();
  const { coords, shiftWalkCoords, coolerPt, dessertPt, tapasPt } = staticGeo;

  const standCursor = (
    startDrag?: (e: React.PointerEvent) => void,
    onClick?: () => void,
    dragReady = true
  ) =>
    !isStartingPeriod && (startDrag || onClick || onSelectWalkTarget)
      ? startDrag && dragReady
        ? 'cursor-grab active:cursor-grabbing'
        : 'cursor-pointer'
      : undefined;

  const handleStandClick = (
    e: React.MouseEvent,
    startDrag: ((e: React.PointerEvent) => void) | undefined,
    onClick: (() => void) | undefined,
    walkX: number,
    walkY: number
  ) => {
    e.stopPropagation();
    if (isStartingPeriod || startDrag) return;
    if (onClick) onClick();
    else if (onSelectWalkTarget) onSelectWalkTarget(walkX, walkY, 'right');
  };

  return (
    <>
      {showCooler && (
        <g
          transform={`translate(${coolerPt.x.toFixed(1)}, ${coolerPt.y.toFixed(1)}) scale(${coolerPt.scale.toFixed(3)})`}
          data-diorama-interactive="true"
          className={standCursor(startDrinkPointerDown, onClickCooler, coolerReady)}
          onPointerDown={(e) => startDrinkPointerDown?.(e)}
          onClick={(e) =>
            handleStandClick(e, startDrinkPointerDown, onClickCooler, shiftWalkCoords.coolerWalkX, shiftWalkCoords.coolerWalkY)
          }
        >
          <rect x="-52" y="-50" width="104" height="104" rx="20" fill="transparent" />
          {isDrinkArmed && (() => {
            const invS = 1 / Math.max(0.05, coolerPt.scale);
            const pts = sampleProjectedRoundedRectPts(-53, -51, 106, 102, 20, (lx, ly) => {
              const pt = proj.projectFloorAtHeight(
                coords.coolerX + lx,
                coords.coolerY + ly,
                DIORAMA_3D_ELEVATIONS.COOLER_TOP_Y,
                roomSize
              );
              return [(pt.x - coolerPt.x) * invS, (pt.y - coolerPt.y) * invS];
            });
            return (
              <path
                d={ptsToSvgPathD(pts)}
                fill="#38BDF8"
                fillOpacity="0.16"
                stroke="#38BDF8"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
            );
          })()}
        </g>
      )}

      {showDessert && (
        <g
          transform={`translate(${dessertPt.x.toFixed(1)}, ${dessertPt.y.toFixed(1)}) scale(${dessertPt.scale.toFixed(3)})`}
          data-diorama-interactive="true"
          className={standCursor(startDessertPointerDown, onClickDessert)}
          onPointerDown={(e) => startDessertPointerDown?.(e)}
          onClick={(e) =>
            handleStandClick(e, startDessertPointerDown, onClickDessert, shiftWalkCoords.dessertWalkX, shiftWalkCoords.dessertWalkY)
          }
        >
          <rect x="-40" y="-36" width="80" height="70" rx="14" fill="transparent" />
          {isDessertArmed && (
            <ellipse cx="0" cy="-2" rx="42" ry="26" fill="#F472B6" fillOpacity="0.3" stroke="#F472B6" strokeWidth="3.5" />
          )}
        </g>
      )}

      {showTapas && (
        <g
          transform={`translate(${tapasPt.x.toFixed(1)}, ${tapasPt.y.toFixed(1)}) scale(${tapasPt.scale.toFixed(3)})`}
          data-diorama-interactive="true"
          className={standCursor(startTapasPointerDown, onClickTapas)}
          onPointerDown={(e) => startTapasPointerDown?.(e)}
          onClick={(e) =>
            handleStandClick(e, startTapasPointerDown, onClickTapas, shiftWalkCoords.tapasWalkX, shiftWalkCoords.tapasWalkY)
          }
        >
          <rect x="-40" y="-32" width="80" height="66" rx="14" fill="transparent" />
          {isTapasArmed && (
            <ellipse cx="0" cy="0" rx="42" ry="26" fill="#FB923C" fillOpacity="0.3" stroke="#FB923C" strokeWidth="3.5" />
          )}
        </g>
      )}
    </>
  );
};
