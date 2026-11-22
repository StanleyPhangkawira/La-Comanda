import React from 'react';
import { PatioWeatherState } from '../../../types/game';
import {
  WORLD11_AWNING_COOLDOWN_SEC,
  WORLD11_AWNING_CRANK_COORDS,
  WORLD11_AWNING_DURATION_SEC,
} from '../../../engine/worldMechanics';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';

export interface DioramaPatioWeatherOverlaySVGProps {
  roomSize: DioramaRoomSize;
  hasIndoorPatio: boolean;
  patioWeather: PatioWeatherState;
  awningExtendedSec: number;
  awningCooldownSec: number;
  isStartingPeriod: boolean;
  aiScreenshotMode: boolean;
  tableEditorMode: boolean;
  onClickAwning?: () => void;
}

/**
 * Icon-only projected SVG interaction & visual status layer for World 11's
 * Indoor + Exterior Sidewalk Patio (Awning Crank handle + Harbor Weather micro-badge).
 */
export const DioramaPatioWeatherOverlaySVG: React.FC<DioramaPatioWeatherOverlaySVGProps> = ({
  roomSize,
  hasIndoorPatio,
  patioWeather,
  awningExtendedSec,
  awningCooldownSec,
  isStartingPeriod,
  aiScreenshotMode,
  tableEditorMode,
  onClickAwning,
}) => {
  const proj = useRoomProjection();
  if (!hasIndoorPatio || aiScreenshotMode || tableEditorMode) return null;

  const crankPt = proj.projectFloorAtHeight(
    WORLD11_AWNING_CRANK_COORDS.x,
    WORLD11_AWNING_CRANK_COORDS.y,
    78,
    roomSize
  );
  const weatherPt = proj.projectFloorAtHeight(1196, 66, 56, roomSize);

  const isExtended = awningExtendedSec > 0;
  const isCooling = !isExtended && awningCooldownSec > 0;
  const isReady = !isExtended && !isCooling;
  const isUrgentRain = patioWeather === 'RAIN' && isReady;

  const ringRadius = 25;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringFraction = isExtended
    ? Math.max(0, Math.min(1, awningExtendedSec / WORLD11_AWNING_DURATION_SEC))
    : isCooling
    ? Math.max(0, Math.min(1, 1 - awningCooldownSec / WORLD11_AWNING_COOLDOWN_SEC))
    : 1;
  const dashOffset = ringCircumference * (1 - ringFraction);

  return (
    <g>
      {/* Interactive Awning Crank Medallion */}
      <g
        transform={`translate(${crankPt.x.toFixed(1)}, ${crankPt.y.toFixed(1)}) scale(${(crankPt.scale * 1.02).toFixed(3)})`}
        data-diorama-interactive="true"
        className={!isStartingPeriod && onClickAwning ? 'cursor-pointer' : undefined}
        onClick={(e) => {
          e.stopPropagation();
          if (isStartingPeriod) return;
          onClickAwning?.();
        }}
      >
        {/* Invisible generous click hitbox over 3D crank */}
        <circle cx="0" cy="0" r="36" fill="transparent" />

        {/* Pulsing urgency halo when rain hits uncovered patio */}
        {isUrgentRain && (
          <circle
            cx="0"
            cy="0"
            r="32"
            fill="#F59E0B"
            fillOpacity="0.24"
            stroke="#FDE047"
            strokeWidth="3.5"
            className="animate-pulse"
          />
        )}

        {/* Outer circular frame */}
        <circle
          cx="0"
          cy="2"
          r="24"
          fill="#0F172A"
          fillOpacity="0.52"
        />
        <circle
          cx="0"
          cy="0"
          r="22"
          fill={
            isExtended
              ? '#0369A1'
              : isUrgentRain
              ? '#B45309'
              : isCooling
              ? '#334155'
              : '#1E3A8A'
          }
          stroke={isUrgentRain ? '#FDE047' : isExtended ? '#7DD3FC' : '#F59E0B'}
          strokeWidth="3"
        />

        {/* Progress / Cooldown Arc Ring */}
        {(isExtended || isCooling) && (
          <circle
            cx="0"
            cy="0"
            r={ringRadius}
            fill="none"
            stroke={isExtended ? '#38BDF8' : '#CBD5E1'}
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeDasharray={ringCircumference.toFixed(1)}
            strokeDashoffset={dashOffset.toFixed(1)}
            transform="rotate(-90)"
          />
        )}

        {/* Striped Harbor Canopy Icon (zero text!) */}
        <g transform="translate(0, -1)">
          <path
            d="M -13 2 Q 0 -13 13 2 Z"
            fill="#F8FAFC"
            stroke="#1E3A8A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M -7 2 Q -3 -8 0 -10 Q 3 -8 7 2 Z" fill="#2563EB" />
          <line x1="0" y1="2" x2="0" y2="11" stroke="#FDE047" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M 0 11 Q 0 14 3.5 14"
            fill="none"
            stroke="#FDE047"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>

        {/* Subtle raindrop alert dot when rain is active & retracted */}
        {isUrgentRain && (
          <g transform="translate(17, -16)">
            <circle cx="0" cy="0" r="8.5" fill="#0284C7" stroke="#FFFDF7" strokeWidth="1.8" />
            <path d="M 0 -4.5 C 3 -0.5 3.5 2 0 4 C -3.5 2 -3 -0.5 0 -4.5 Z" fill="#E0F2FE" />
          </g>
        )}
      </g>

      {/* Harbor Patio Weather Micro-Badge (icon-only during SUNBURST or RAIN) */}
      {patioWeather !== 'CLEAR' && (
        <g
          transform={`translate(${weatherPt.x.toFixed(1)}, ${weatherPt.y.toFixed(1)}) scale(${(weatherPt.scale * 1.05).toFixed(3)})`}
          pointerEvents="none"
        >
          <rect
            x="-24"
            y="-20"
            width="48"
            height="40"
            rx="16"
            fill={patioWeather === 'SUNBURST' ? '#FEF3C7' : '#E0F2FE'}
            stroke={patioWeather === 'SUNBURST' ? '#F59E0B' : '#0284C7'}
            strokeWidth="3"
          />
          {patioWeather === 'SUNBURST' ? (
            <g>
              <circle cx="0" cy="0" r="8" fill="#F59E0B" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <line
                  key={deg}
                  x1="0"
                  y1="-11"
                  x2="0"
                  y2="-14.5"
                  stroke="#D97706"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  transform={`rotate(${deg})`}
                />
              ))}
            </g>
          ) : (
            <g opacity={isExtended ? 0.55 : 1}>
              <path
                d="M -11 2 A 6 6 0 0 1 -6 -8 A 8 8 0 0 1 8 -6 A 5.5 5.5 0 0 1 11 2 Z"
                fill="#0284C7"
              />
              <line x1="-6" y1="6" x2="-8" y2="12" stroke="#0369A1" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="0" y1="6" x2="-2" y2="12" stroke="#0369A1" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="6" y1="6" x2="4" y2="12" stroke="#0369A1" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          )}
        </g>
      )}
    </g>
  );
};
