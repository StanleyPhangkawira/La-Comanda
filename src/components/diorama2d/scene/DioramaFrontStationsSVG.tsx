import React from 'react';
import { ServerDirection } from '../../../types/game';
import { ProjectedPoint } from '../dioramaPerspective';
import { DioramaStaticGeo } from './dioramaStationCoords';

interface SimpleStationHitboxProps {
  pt: ProjectedPoint;
  walkX: number;
  walkY: number;
  walkDir: ServerDirection;
  isStartingPeriod: boolean;
  onClick?: () => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
  rect: { x: number; y: number; width: number; height: number };
  children?: React.ReactNode;
}

const SimpleStationHitbox: React.FC<SimpleStationHitboxProps> = ({
  pt,
  walkX,
  walkY,
  walkDir,
  isStartingPeriod,
  onClick,
  onSelectWalkTarget,
  rect,
  children,
}) => (
  <g
    transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) scale(${pt.scale.toFixed(3)})`}
    data-diorama-interactive="true"
    className={!isStartingPeriod && (onClick || onSelectWalkTarget) ? 'cursor-pointer' : undefined}
    onClick={(e) => {
      e.stopPropagation();
      if (isStartingPeriod) return;
      if (onClick) onClick();
      else if (onSelectWalkTarget) onSelectWalkTarget(walkX, walkY, walkDir);
    }}
  >
    <rect x={rect.x} y={rect.y} width={rect.width} height={rect.height} rx="12" fill="transparent" />
    {children}
  </g>
);

const VINYL_HIT_RECT = { x: -48, y: -28, width: 96, height: 64 };
const PACKAGING_HIT_RECT = { x: -64, y: -26, width: 128, height: 60 };
const PHONE_HIT_RECT = { x: -52, y: -28, width: 104, height: 62 };
const PODIUM_HIT_RECT = { x: -40, y: -34, width: 80, height: 66 };

export const DioramaVinylStationItemSVG: React.FC<{
  vinylPt: ProjectedPoint;
  vinylWalkX: number;
  vinylWalkY: number;
  isStartingPeriod: boolean;
  onClickVinyl?: () => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
}> = React.memo(({ vinylPt, vinylWalkX, vinylWalkY, isStartingPeriod, onClickVinyl, onSelectWalkTarget }) => (
  <SimpleStationHitbox
    pt={vinylPt}
    walkX={vinylWalkX}
    walkY={vinylWalkY}
    walkDir="down"
    isStartingPeriod={isStartingPeriod}
    onClick={onClickVinyl}
    onSelectWalkTarget={onSelectWalkTarget}
    rect={VINYL_HIT_RECT}
  />
));

export const DioramaPackagingStationItemSVG: React.FC<{
  packagingPt: ProjectedPoint;
  packagingWalkX: number;
  packagingWalkY: number;
  isStartingPeriod: boolean;
  isValidPackagingTarget: boolean;
  isHoveredPackagingTarget: boolean;
  onClickPackaging?: () => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
}> = React.memo(({
  packagingPt,
  packagingWalkX,
  packagingWalkY,
  isStartingPeriod,
  isValidPackagingTarget,
  isHoveredPackagingTarget,
  onClickPackaging,
  onSelectWalkTarget,
}) => (
  <SimpleStationHitbox
    pt={packagingPt}
    walkX={packagingWalkX}
    walkY={packagingWalkY}
    walkDir="down"
    isStartingPeriod={isStartingPeriod}
    onClick={onClickPackaging}
    onSelectWalkTarget={onSelectWalkTarget}
    rect={PACKAGING_HIT_RECT}
  >
    {(isValidPackagingTarget || isHoveredPackagingTarget) && (
      <rect
        x="-56"
        y="-22"
        width="112"
        height="42"
        rx="14"
        fill={isHoveredPackagingTarget ? '#34D399' : '#14B8A6'}
        fillOpacity={isHoveredPackagingTarget ? 0.28 : 0.14}
        stroke={isHoveredPackagingTarget ? '#A7F3D0' : '#34D399'}
        strokeWidth={isHoveredPackagingTarget ? '4' : '3'}
        strokeDasharray={isHoveredPackagingTarget ? undefined : '7 5'}
        pointerEvents="none"
      />
    )}
  </SimpleStationHitbox>
));

export const DioramaPhoneStationItemSVG: React.FC<{
  phonePt: ProjectedPoint;
  phoneWalkX: number;
  phoneWalkY: number;
  isStartingPeriod: boolean;
  onClickPhone?: () => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
}> = React.memo(({ phonePt, phoneWalkX, phoneWalkY, isStartingPeriod, onClickPhone, onSelectWalkTarget }) => (
  <SimpleStationHitbox
    pt={phonePt}
    walkX={phoneWalkX}
    walkY={phoneWalkY}
    walkDir="down"
    isStartingPeriod={isStartingPeriod}
    onClick={onClickPhone}
    onSelectWalkTarget={onSelectWalkTarget}
    rect={PHONE_HIT_RECT}
  />
));

export const DioramaDoorAndPodiumSVG: React.FC<{
  staticGeo: DioramaStaticGeo;
  isStartingPeriod: boolean;
  showPodium: boolean;
  onClickPodium?: () => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
}> = React.memo(({ staticGeo, isStartingPeriod, showPodium, onClickPodium, onSelectWalkTarget }) =>
  showPodium ? (
    <SimpleStationHitbox
      pt={staticGeo.podiumPt}
      walkX={staticGeo.shiftWalkCoords.podiumWalkX}
      walkY={staticGeo.shiftWalkCoords.podiumWalkY}
      walkDir="left"
      isStartingPeriod={isStartingPeriod}
      onClick={onClickPodium}
      onSelectWalkTarget={onSelectWalkTarget}
      rect={PODIUM_HIT_RECT}
    />
  ) : null
);

export const DioramaBreakerPanelSVG: React.FC<{
  panelPt: ProjectedPoint;
  showPanel: boolean;
  isBaseGameInteractive: boolean;
  isStartingPeriod: boolean;
  electricityOutage: boolean;
  didPanelUnlock: boolean;
  onClickBreakerPanel?: () => void;
}> = React.memo(({
  panelPt,
  showPanel,
  isBaseGameInteractive,
  isStartingPeriod,
  electricityOutage,
  didPanelUnlock,
  onClickBreakerPanel,
}) => (
  <>
    {electricityOutage && (
      <rect
        x="-1200"
        y="-800"
        width="3840"
        height="2450"
        fill="#070A18"
        fillOpacity={isBaseGameInteractive ? '0.18' : '0.52'}
        pointerEvents="none"
      />
    )}

    {showPanel && (
      <g
        transform={`translate(${panelPt.x.toFixed(1)}, ${panelPt.y.toFixed(1)}) scale(${panelPt.scale.toFixed(3)})`}
        className={!isStartingPeriod && onClickBreakerPanel ? 'cursor-pointer' : undefined}
        onClick={(e) => {
          if (!onClickBreakerPanel || isStartingPeriod) return;
          e.stopPropagation();
          onClickBreakerPanel();
        }}
      >
        <rect x="-48" y="-92" width="90" height="130" rx="14" fill="transparent" />
        {didPanelUnlock && (
          <rect
            x="-32"
            y="-56"
            width="56"
            height="76"
            rx="14"
            fill="#FDE047"
            fillOpacity="0.28"
            stroke="#FDE047"
            strokeWidth="3.2"
            pointerEvents="none"
          />
        )}
        {electricityOutage && (
          <>
            <circle
              cx="-4"
              cy="-20"
              r="46"
              fill="#EF4444"
              fillOpacity="0.34"
              className="animate-pulse"
              pointerEvents="none"
            />
            <g pointerEvents="none">
              <path
                d="M -30 -28 L -38 -20 L -31 -16 L -40 -6"
                fill="none"
                stroke="#FACC15"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-spark-flicker"
              />
              <g transform="translate(-14, -56)" className="animate-spark-flicker">
                <rect x="-15" y="-12" width="30" height="26" rx="11" fill="#991B1B" />
                <rect x="-15" y="-15" width="30" height="26" rx="11" fill="#FACC15" />
                <path d="M 1 -10 L -5 -1 L 0 -1 L -2 7 L 6 -3 L 1 -3 Z" fill="#991B1B" />
              </g>
            </g>
          </>
        )}
      </g>
    )}
  </>
));
