import React from 'react';
import { ServerDirection } from '../../../types/game';
import { WorldThemePalette } from '../../../data/worldThemes';
import {
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
  ptsToSvgPathD,
  sampleProjectedRoundedRectPts,
} from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { DioramaStaticGeo } from './dioramaStationCoords';

interface DioramaKitchenStandsSVGProps {
  staticGeo: DioramaStaticGeo;
  roomSize: DioramaRoomSize;
  worldTheme: WorldThemePalette;
  hideShadows: boolean;
  hide3DProps: boolean;
  tableEditorMode: boolean;
  isStartingPeriod: boolean;
  aiScreenshotMode: boolean;
  showCooler: boolean;
  coolerReady: boolean;
  coolerCooldownProgress: number;
  isDrinkArmed: boolean;
  showDessert: boolean;
  isDessertArmed: boolean;
  showTapas: boolean;
  isTapasArmed: boolean;
  didTapasUnlock: boolean;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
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
  worldTheme,
  hideShadows,
  hide3DProps,
  tableEditorMode,
  isStartingPeriod,
  aiScreenshotMode,
  showCooler,
  coolerReady,
  coolerCooldownProgress,
  isDrinkArmed,
  showDessert,
  isDessertArmed,
  showTapas,
  isTapasArmed,
  didTapasUnlock,
  onEditorTargetPointerDown,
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

  return (
    <>
      {showCooler && (
        <g
          transform={`translate(${coolerPt.x.toFixed(1)}, ${coolerPt.y.toFixed(1)}) scale(${coolerPt.scale.toFixed(3)})`}
          data-diorama-interactive="true"
          className={
            tableEditorMode
              ? 'cursor-grab active:cursor-grabbing'
              : !aiScreenshotMode &&
                !isStartingPeriod &&
                (startDrinkPointerDown || onClickCooler || onSelectWalkTarget)
              ? startDrinkPointerDown && coolerReady
                ? 'cursor-grab active:cursor-grabbing'
                : 'cursor-pointer'
              : undefined
          }
          onPointerDown={(e) => {
            if (tableEditorMode && onEditorTargetPointerDown) {
              onEditorTargetPointerDown(e, { kind: 'STATION', stationId: 'cooler' }, coords.coolerX, coords.coolerY);
              return;
            }
            if (!aiScreenshotMode && startDrinkPointerDown) startDrinkPointerDown(e);
          }}
          onClick={(e) => {
            if (tableEditorMode) {
              e.stopPropagation();
              return;
            }
            if (aiScreenshotMode) return;
            e.stopPropagation();
            if (isStartingPeriod || startDrinkPointerDown) return;
            if (onClickCooler) onClickCooler();
            else if (onSelectWalkTarget) onSelectWalkTarget(shiftWalkCoords.coolerWalkX, shiftWalkCoords.coolerWalkY, 'right');
          }}
        >
          <>
            <rect x="-52" y="-50" width="104" height="104" rx="20" fill="transparent" />
              {!aiScreenshotMode && isDrinkArmed && (() => {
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
            </>
        </g>
      )}

      {showDessert && (
        <g
          transform={`translate(${dessertPt.x.toFixed(1)}, ${dessertPt.y.toFixed(1)}) scale(${dessertPt.scale.toFixed(3)})`}
          data-diorama-interactive="true"
          className={
            tableEditorMode
              ? 'cursor-grab active:cursor-grabbing'
              : !aiScreenshotMode && !isStartingPeriod && (startDessertPointerDown || onClickDessert || onSelectWalkTarget)
              ? startDessertPointerDown
                ? 'cursor-grab active:cursor-grabbing'
                : 'cursor-pointer'
              : undefined
          }
          onPointerDown={(e) => {
            if (tableEditorMode && onEditorTargetPointerDown) {
              onEditorTargetPointerDown(e, { kind: 'STATION', stationId: 'dessert' }, coords.dessertX, coords.dessertY);
              return;
            }
            if (!aiScreenshotMode && startDessertPointerDown) startDessertPointerDown(e);
          }}
          onClick={(e) => {
            if (tableEditorMode) {
              e.stopPropagation();
              return;
            }
            if (aiScreenshotMode) return;
            e.stopPropagation();
            if (isStartingPeriod || startDessertPointerDown) return;
            if (onClickDessert) onClickDessert();
            else if (onSelectWalkTarget) onSelectWalkTarget(shiftWalkCoords.dessertWalkX, shiftWalkCoords.dessertWalkY, 'right');
          }}
        >
          <>
            <rect x="-40" y="-36" width="80" height="70" rx="14" fill="transparent" />
            {!aiScreenshotMode && isDessertArmed && (
              <ellipse cx="0" cy="-2" rx="42" ry="26" fill="#F472B6" fillOpacity="0.3" stroke="#F472B6" strokeWidth="3.5" />
            )}
          </>
        </g>
      )}

      {showTapas && (
        <g
          transform={`translate(${tapasPt.x.toFixed(1)}, ${tapasPt.y.toFixed(1)}) scale(${tapasPt.scale.toFixed(3)})`}
          data-diorama-interactive="true"
          className={
            tableEditorMode
              ? 'cursor-grab active:cursor-grabbing'
              : !aiScreenshotMode && !isStartingPeriod && (startTapasPointerDown || onClickTapas || onSelectWalkTarget)
              ? startTapasPointerDown
                ? 'cursor-grab active:cursor-grabbing'
                : 'cursor-pointer'
              : undefined
          }
          onPointerDown={(e) => {
            if (tableEditorMode && onEditorTargetPointerDown) {
              onEditorTargetPointerDown(e, { kind: 'STATION', stationId: 'tapas' }, coords.tapasX, coords.tapasY);
              return;
            }
            if (!aiScreenshotMode && startTapasPointerDown) startTapasPointerDown(e);
          }}
          onClick={(e) => {
            if (tableEditorMode) {
              e.stopPropagation();
              return;
            }
            if (aiScreenshotMode) return;
            e.stopPropagation();
            if (isStartingPeriod || startTapasPointerDown) return;
            if (onClickTapas) onClickTapas();
            else if (onSelectWalkTarget) onSelectWalkTarget(shiftWalkCoords.tapasWalkX, shiftWalkCoords.tapasWalkY, 'right');
          }}
        >
          <>
            <rect x="-40" y="-32" width="80" height="66" rx="14" fill="transparent" />
            {!aiScreenshotMode && isTapasArmed && (
              <ellipse cx="0" cy="0" rx="42" ry="26" fill="#FB923C" fillOpacity="0.3" stroke="#FB923C" strokeWidth="3.5" />
            )}
          </>
        </g>
      )}
    </>
  );
};
