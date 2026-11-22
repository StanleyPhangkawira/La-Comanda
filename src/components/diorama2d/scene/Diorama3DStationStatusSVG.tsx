import React from 'react';
import { ActivePhoneCall, PackagingOrderState } from '../../../types/game';
import {
  DioramaRoomSize,
  projectFloorAtHeight,
} from '../dioramaPerspective';
import { getDioramaStationCoords } from './dioramaStationCoords';
import {
  buildFloorTopologyContext,
  getFloorElevationAt,
} from '../../../engine/floorTopology';
import {
  PODIUM_USE_SEC,
  VINYL_ACTIVE_SEC,
  VINYL_COOLDOWN_SEC,
  VINYL_MAX_USES_PER_SHIFT,
} from '../../../engine/floorSimHelpers';
import { PhoneRingPulseSVG } from '../../FloorVisualEffectsSVG';

interface Diorama3DStationStatusSVGProps {
  roomSize: DioramaRoomSize;
  hasDrinkCooler: boolean;
  coolerReady: boolean;
  coolerCooldownProgress: number;
  isDrinkArmed: boolean;
  hasPodium: boolean;
  podiumReady: boolean;
  podiumCooldownProgress: number;
  podiumActiveSec: number;
  hasVinylPlayer: boolean;
  vinylUsesRemaining: number;
  vinylActiveSec: number;
  vinylCooldownSec: number;
  hasPhoneOrders: boolean;
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  isValidPackagingTarget: boolean;
  isDraggingDrink: boolean;
}

/**
 * Clean, visual-first workstation progress bars, ready glows, active countdown badges,
 * and ringing phone sound-wave pulses projected directly onto 3D workstations in 3D mode.
 */
export const Diorama3DStationStatusSVG: React.FC<Diorama3DStationStatusSVGProps> = ({
  roomSize,
  hasDrinkCooler,
  coolerReady,
  coolerCooldownProgress,
  isDrinkArmed,
  hasPodium,
  podiumReady,
  podiumCooldownProgress,
  podiumActiveSec,
  hasVinylPlayer,
  vinylUsesRemaining,
  vinylActiveSec,
  vinylCooldownSec,
  hasPhoneOrders,
  activePhoneCall,
  packagingSlot,
  isValidPackagingTarget,
  isDraggingDrink,
}) => {
  const coords = getDioramaStationCoords(roomSize);
  const topo = buildFloorTopologyContext(roomSize);

  const projTop = (cx: number, cy: number, liftY: number) => {
    const elev = getFloorElevationAt(cx, cy, topo);
    return projectFloorAtHeight(cx, cy, elev + liftY, roomSize);
  };

  // 1. Drink Cooler progress & ready bar
  const coolerPt = projTop(coords.coolerX, coords.coolerY, 56);
  const coolerPct = coolerReady ? 1 : Math.max(0.05, Math.min(1, coolerCooldownProgress / 100));

  // 2. Host Podium progress, ready & active countdown bar
  const podiumPt = projTop(coords.podiumX, coords.podiumY, 54);
  const podiumUsing = podiumActiveSec > 0;
  const podiumPct = podiumUsing
    ? Math.max(0.06, Math.min(1, podiumActiveSec / PODIUM_USE_SEC))
    : podiumReady
    ? 1
    : Math.max(0.05, Math.min(1, podiumCooldownProgress / 100));

  // 3. Acoustic Vinyl Player uses pips, cooldown & active spinning bar
  const vinylPt = projTop(coords.vinylX, coords.vinylY, 50);
  const vinylSpinning = vinylActiveSec > 0;
  const vinylReady = vinylUsesRemaining > 0 && vinylCooldownSec <= 0 && !vinylSpinning;
  const vinylDepleted = vinylUsesRemaining <= 0 && !vinylSpinning;
  const vinylPct = vinylSpinning
    ? Math.max(0.06, Math.min(1, vinylActiveSec / VINYL_ACTIVE_SEC))
    : vinylReady
    ? 1
    : Math.max(0.05, Math.min(1, 1 - vinylCooldownSec / Math.max(1, VINYL_COOLDOWN_SEC)));

  // 4. Packaging Table wrapping progress & drop indicator
  const packagingPt = projTop(coords.packagingX, coords.packagingY, 44);
  const packagingPct = packagingSlot
    ? Math.max(0.05, Math.min(1, 1 - packagingSlot.timerSec / Math.max(0.1, packagingSlot.totalSec)))
    : 0;

  // 5. Phone Station ringing radar circles & call status emblem
  const phonePt = projTop(coords.phoneX, coords.phoneY, 40);
  const phoneStage = activePhoneCall?.stage ?? null;
  const isPhoneRinging = phoneStage === 'RINGING';
  const isPhoneCooking = phoneStage === 'COOKING';
  const isPhoneReady = phoneStage === 'READY_ON_PASS';

  return (
    <g pointerEvents="none">
      {/* DRINK COOLER 3D STATUS BAR */}
      {hasDrinkCooler && (
        <g
          transform={`translate(${coolerPt.x.toFixed(1)}, ${coolerPt.y.toFixed(1)}) scale(${coolerPt.scale.toFixed(3)})`}
        >
          {coolerReady && !isDraggingDrink && (
            <rect
              x="-34"
              y="-10"
              width="68"
              height="20"
              rx="10"
              fill={isDrinkArmed ? '#F59E0B' : '#34D399'}
              fillOpacity="0.28"
              className="animate-station-ready"
            />
          )}
          <rect x="-30" y="-6" width="60" height="12" rx="6" fill="#1E141C" fillOpacity="0.88" />
          <rect
            x="-28"
            y="-4"
            width={Math.max(6, coolerPct * 56)}
            height="8"
            rx="4"
            fill={isDrinkArmed ? '#FACC15' : coolerReady ? '#34D399' : '#38BDF8'}
          />
          {coolerReady && !isDraggingDrink && (
            <circle cx="24" cy="0" r="3" fill="#FFFDF7" className="animate-spark-flicker" />
          )}
        </g>
      )}

      {/* HOST PODIUM 3D STATUS BAR & ACTIVE TIMER */}
      {hasPodium && (
        <g
          transform={`translate(${podiumPt.x.toFixed(1)}, ${podiumPt.y.toFixed(1)}) scale(${podiumPt.scale.toFixed(3)})`}
        >
          {(podiumReady || podiumUsing) && (
            <rect
              x="-30"
              y="-10"
              width="60"
              height="20"
              rx="10"
              fill={podiumUsing ? '#FB7185' : '#34D399'}
              fillOpacity="0.28"
              className="animate-station-ready"
            />
          )}
          <rect x="-26" y="-6" width="52" height="11" rx="5.5" fill="#1E141C" fillOpacity="0.88" />
          <rect
            x="-24"
            y="-4"
            width={Math.max(5, podiumPct * 48)}
            height="7"
            rx="3.5"
            fill={podiumUsing ? '#FB7185' : podiumReady ? '#34D399' : '#F7BA55'}
          />
          {podiumUsing && (
            <g transform="translate(0, -24)" className="animate-float-bubble">
              <rect x="-26" y="-12" width="52" height="22" rx="11" fill="#9F1239" />
              <rect x="-26" y="-14" width="52" height="22" rx="11" fill="#F43F5E" />
              <path
                transform="translate(-12, -3) scale(0.55)"
                d="M 0 8 C -1.5 6.5 -10 1 -10 -4.5 C -10 -8 -7 -10.5 -3.8 -10.5 C -1.7 -10.5 -0.4 -9.3 0 -8.2 C 0.4 -9.3 1.7 -10.5 3.8 -10.5 C 7 -10.5 10 -8 10 -4.5 C 10 1 1.5 6.5 0 8 Z"
                fill="#FFFDF7"
              />
              <text
                x="9"
                y="1"
                textAnchor="middle"
                fill="#FFFDF7"
                fontSize="12"
                fontWeight="900"
                fontFamily="JetBrains Mono, monospace"
              >
                {Math.ceil(podiumActiveSec)}s
              </text>
            </g>
          )}
        </g>
      )}

      {/* ACOUSTIC VINYL PLAYER 3D STATUS BAR, PIPS & ACTIVE TIMER */}
      {hasVinylPlayer && (
        <g
          transform={`translate(${vinylPt.x.toFixed(1)}, ${vinylPt.y.toFixed(1)}) scale(${vinylPt.scale.toFixed(3)})`}
        >
          {(vinylReady || vinylSpinning) && (
            <rect
              x="-32"
              y="-10"
              width="64"
              height="20"
              rx="10"
              fill={vinylSpinning ? '#818CF8' : '#34D399'}
              fillOpacity="0.28"
              className="animate-station-ready"
            />
          )}
          {!vinylDepleted && (
            <>
              <rect x="-28" y="-6" width="56" height="11" rx="5.5" fill="#1E1B4B" fillOpacity="0.9" />
              <rect
                x="-26"
                y="-4"
                width={Math.max(5, vinylPct * 52)}
                height="7"
                rx="3.5"
                fill={vinylSpinning ? '#818CF8' : vinylReady ? '#34D399' : '#F59E0B'}
              />
            </>
          )}
          {/* Charge pips */}
          <g transform="translate(0, 12)">
            {Array.from({ length: VINYL_MAX_USES_PER_SHIFT }).map((_, idx) => {
              const filled = idx < vinylUsesRemaining;
              const cx = (idx - (VINYL_MAX_USES_PER_SHIFT - 1) / 2) * 12;
              return (
                <circle
                  key={idx}
                  cx={cx}
                  cy="0"
                  r="4.2"
                  fill={filled ? '#34D399' : '#334155'}
                  stroke="#1E141C"
                  strokeWidth="1.5"
                />
              );
            })}
          </g>
          {vinylSpinning && (
            <g transform="translate(0, -26)" className="animate-float-bubble">
              <rect x="-27" y="-12" width="54" height="22" rx="11" fill="#312E81" />
              <rect x="-27" y="-14" width="54" height="22" rx="11" fill="#6366F1" />
              <g transform="translate(-12, -2)">
                <ellipse cx="-2" cy="3" rx="3" ry="2.1" transform="rotate(-18 -2 3)" fill="#FFFDF7" />
                <path d="M 0.5 2.5 L 0.5 -5.5 L 6 -7 L 6 -4.5 L 0.5 -3" fill="#FFFDF7" />
              </g>
              <text
                x="9"
                y="1"
                textAnchor="middle"
                fill="#FFFDF7"
                fontSize="12"
                fontWeight="900"
                fontFamily="JetBrains Mono, monospace"
              >
                {Math.ceil(vinylActiveSec)}s
              </text>
            </g>
          )}
        </g>
      )}

      {/* PACKAGING TABLE 3D PROGRESS BAR & TO-GO DROP ARROW */}
      {hasPhoneOrders && packagingSlot && (
        <g
          transform={`translate(${packagingPt.x.toFixed(1)}, ${packagingPt.y.toFixed(1)}) scale(${packagingPt.scale.toFixed(3)})`}
        >
          <rect x="-30" y="-6" width="60" height="11" rx="5.5" fill="#1E141C" fillOpacity="0.9" />
          <rect
            x="-28"
            y="-4"
            width={Math.max(5, packagingPct * 56)}
            height="7"
            rx="3.5"
            fill="#34D399"
          />
        </g>
      )}
      {hasPhoneOrders && isValidPackagingTarget && !packagingSlot && (
        <g
          transform={`translate(${packagingPt.x.toFixed(1)}, ${(packagingPt.y - 12 * packagingPt.scale).toFixed(1)}) scale(${packagingPt.scale.toFixed(3)})`}
        >
          <g className="animate-float-bubble">
            <ellipse cx="0" cy="4" rx="16" ry="7" fill="#0F766E" />
            <ellipse cx="0" cy="1" rx="16" ry="7" fill="#5EEAD4" />
            <path d="M -8 1 L 0 9 L 8 1 Z" fill="#14B8A6" />
          </g>
        </g>
      )}

      {/* PHONE STATION 3D RINGING PULSES & STATUS BADGE */}
      {hasPhoneOrders && isPhoneRinging && (
        <g
          transform={`translate(${phonePt.x.toFixed(1)}, ${phonePt.y.toFixed(1)}) scale(${phonePt.scale.toFixed(3)})`}
        >
          <PhoneRingPulseSVG x={0} y={0} scale={1.15} />
          <g transform="translate(0, -34)" className="animate-float-bubble">
            <rect x="-25" y="-14" width="50" height="30" rx="14" fill="#9F1239" />
            <path d="M -6 14 L 0 21 L 6 14 Z" fill="#9F1239" />
            <rect x="-25" y="-17" width="50" height="30" rx="14" fill="#FFFDF7" />
            <path d="M -6 11 L 0 18 L 6 11 Z" fill="#FFFDF7" />
            <path
              d="M -7 -7 C -9 -5 -8 1 -3 5 C 1 9 7 10 9 8 L 6 4 L 3 5 C 1 4 -2 1 -3 -1 L -2 -4 Z"
              fill="#E11D48"
              transform="translate(-1, -2)"
            />
            <circle cx="9" cy="-6" r="2.6" fill="#F59E0B" />
          </g>
        </g>
      )}
      {hasPhoneOrders && (isPhoneCooking || isPhoneReady) && (
        <g
          transform={`translate(${phonePt.x.toFixed(1)}, ${(phonePt.y - 24 * phonePt.scale).toFixed(1)}) scale(${phonePt.scale.toFixed(3)})`}
        >
          <g className={isPhoneReady ? 'animate-float-bubble' : undefined}>
            <rect
              x="-24"
              y="-12"
              width="48"
              height="24"
              rx="12"
              fill={isPhoneReady ? '#166534' : '#26141F'}
            />
            <rect
              x="-24"
              y="-15"
              width="48"
              height="24"
              rx="12"
              fill={isPhoneReady ? '#34D399' : '#4B303D'}
            />
            <text
              x="0"
              y="1"
              textAnchor="middle"
              fill={isPhoneReady ? '#064E3B' : '#FDE68A'}
              fontSize="11.5"
              fontWeight="900"
              fontFamily="JetBrains Mono, monospace"
            >
              TO
            </text>
          </g>
        </g>
      )}
    </g>
  );
};
