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
import { ExtrudedStationPlinthSVG } from '../DioramaExtrudedEntitiesSVG';
import { ChilledDrinkSVG, DessertPlateSVG, TapasStandSVG } from '../../WorldDecorSVGs';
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
          {hide3DProps ? (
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
          ) : (
            <ExtrudedStationPlinthSVG
              width={96}
              height={94}
              rx={18}
              projectedX={coolerPt.x}
              sideColor={worldTheme.passShadow}
              shadowColor="url(#tealCastShadowGrad)"
              offsetY={7}
              blackoutBg={hideShadows}
            >
              {!aiScreenshotMode && (coolerReady || isDrinkArmed) && (
                <g pointerEvents="none" className="animate-station-ready">
                  <ellipse cx="0" cy="4" rx="64" ry="56" fill="url(#stationGoldenOuterGrad)" />
                  <ellipse cx="0" cy="2" rx="52" ry="44" fill="url(#stationGoldenGlowGrad)" />
                </g>
              )}
              {!aiScreenshotMode && isDrinkArmed && (
                <rect x="-54" y="-53" width="108" height="108" rx="22" fill="none" stroke="#38BDF8" strokeWidth="4.5" />
              )}
              <rect x="-48" y="-42" width="96" height="96" rx="18" fill={worldTheme.passShadow} />
              <rect x="-48" y="-47" width="96" height="94" rx="18" fill={worldTheme.passOuter} />
              <rect x="-40" y="-44" width="80" height="5" rx="2.5" fill="#FFFDF7" fillOpacity="0.3" />
              <rect x="-40" y="-42" width="80" height="12" rx="6" fill="#FFFDF7" />
              <rect x="-32" y="-39" width="64" height="6" rx="3" fill={worldTheme.passAccent} fillOpacity="0.55" />
              <rect x="-40" y="-26" width="80" height="44" rx="10" fill={worldTheme.alcoveOuter} />
              <rect x="-36" y="-22" width="72" height="36" rx="7" fill="#173842" />
              {[
                { bx: -24, color: '#FB7185', neck: '#FFE4E6' },
                { bx: -8, color: '#F59E0B', neck: '#FEF3C7' },
                { bx: 8, color: '#34D399', neck: '#D1FAE5' },
                { bx: 24, color: '#38BDF8', neck: '#E0F2FE' },
              ].map((b, bi) => (
                <g key={bi} transform={`translate(${b.bx}, -11)`}>
                  <rect x="-5.2" y="-5" width="10.4" height="15" rx="3.4" fill={b.color} />
                  <rect x="-2.4" y="-9.5" width="4.8" height="5" rx="1.5" fill={b.neck} />
                  <rect x="-3" y="-11" width="6" height="2" rx="1" fill="#F7BA55" />
                </g>
              ))}
              <rect x="37" y="-14" width="4" height="18" rx="2" fill="#FDE68A" />
              <rect x="-36" y="23" width="72" height="7" rx="3.5" fill="#8C6248" fillOpacity="0.65" />
              <rect
                x="-34.5"
                y="24.4"
                width={aiScreenshotMode ? 69 : Math.max(4, (Math.min(100, Math.max(0, coolerCooldownProgress)) / 100) * 69)}
                height="4.2"
                rx="2.1"
                fill={coolerReady || aiScreenshotMode ? '#34D399' : '#38BDF8'}
              />
              {!aiScreenshotMode && coolerReady && (
                <g className="animate-drink-pulse">
                  <ChilledDrinkSVG x={0} y={42} scale={1.06} />
                </g>
              )}
            </ExtrudedStationPlinthSVG>
          )}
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
          {hide3DProps ? (
            <>
              <rect x="-40" y="-36" width="80" height="70" rx="14" fill="transparent" />
              {!aiScreenshotMode && isDessertArmed && (
                <ellipse cx="0" cy="-2" rx="42" ry="26" fill="#F472B6" fillOpacity="0.3" stroke="#F472B6" strokeWidth="3.5" />
              )}
            </>
          ) : (
            <ExtrudedStationPlinthSVG
              width={64}
              height={26}
              rx={10}
              projectedX={dessertPt.x}
              sideColor={worldTheme.chairLeg}
              shadowColor="url(#tealCastShadowGrad)"
              offsetY={14}
              blackoutBg={hideShadows}
            >
              {!aiScreenshotMode && isDessertArmed && (
                <ellipse cx="0" cy="-2" rx="42" ry="26" fill="#F472B6" fillOpacity="0.3" stroke="#F472B6" strokeWidth="3.5" />
              )}
              <rect x="-32" y="2" width="64" height="24" rx="10" fill={worldTheme.tableSide} />
              <rect x="-32" y="-3" width="64" height="22" rx="10" fill={worldTheme.tableTop} />
              <ellipse cx="0" cy="-4" rx="25" ry="10.5" fill="#D5C3A6" />
              <ellipse cx="0" cy="-7" rx="25" ry="10.5" fill="#FFFDF7" />
              <rect x="-4" y="-12" width="8" height="6" rx="2" fill="#D97706" />
              <ellipse cx="0" cy="-12" rx="18" ry="7.2" fill="#F7BA55" />
              <g className={aiScreenshotMode ? undefined : 'animate-drink-pulse'}>
                <DessertPlateSVG x={0} y={-16} scale={1.12} />
              </g>
              <path d="M -18 -11 A 18 20 0 0 1 18 -11" fill="#E0F2FE" fillOpacity="0.32" />
              <circle cx="0" cy="-32" r="3.4" fill="#FACC15" />
            </ExtrudedStationPlinthSVG>
          )}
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
          {hide3DProps ? (
            <>
              <rect x="-40" y="-32" width="80" height="66" rx="14" fill="transparent" />
              {!aiScreenshotMode && isTapasArmed && (
                <ellipse cx="0" cy="0" rx="42" ry="26" fill="#FB923C" fillOpacity="0.3" stroke="#FB923C" strokeWidth="3.5" />
              )}
            </>
          ) : (
            <ExtrudedStationPlinthSVG
              width={66}
              height={30}
              rx={10}
              projectedX={tapasPt.x}
              sideColor={worldTheme.chairLeg}
              shadowColor="url(#tealCastShadowGrad)"
              offsetY={12}
              blackoutBg={hideShadows}
            >
              <TapasStandSVG
                x={0}
                y={0}
                worldTheme={worldTheme}
                hasTapas={true}
                isArmed={!aiScreenshotMode && isTapasArmed}
                highlightUnlock={!aiScreenshotMode && didTapasUnlock}
              />
            </ExtrudedStationPlinthSVG>
          )}
        </g>
      )}
    </>
  );
};
