import React from 'react';
import {
  ActivePhoneCall,
  PackagingOrderState,
  ServerDirection,
} from '../../../types/game';
import { VINYL_COOLDOWN_SEC, VINYL_MAX_USES } from '../../../engine/floorSimHelpers';
import { WorldThemePalette } from '../../../data/worldThemes';
import { ProjectedPoint } from '../dioramaPerspective';
import { ExtrudedStationPlinthSVG } from '../DioramaExtrudedEntitiesSVG';
import {
  AcousticVinylStationSVG,
  BistroEntranceDoorSVG,
  HostLecternSVG,
  PackagingTableSVG,
  PhoneStationSVG,
  WorldPlanterArtSVG,
} from '../../WorldDecorSVGs';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { DioramaStaticGeo } from './dioramaStationCoords';

export interface DioramaPlanterItemSVGProps {
  proj: ProjectedPoint;
  worldTheme: WorldThemePalette;
  isDecorUpgraded: boolean;
  didDecorUpgrade: boolean;
}

export const DioramaPlanterItemSVG: React.FC<DioramaPlanterItemSVGProps> = React.memo(
  ({ proj, worldTheme, isDecorUpgraded, didDecorUpgrade }) => (
    <g
      transform={`translate(${proj.x.toFixed(1)}, ${proj.y.toFixed(1)}) scale(${proj.scale.toFixed(3)})`}
    >
      <ellipse cx="3" cy="24" rx="28" ry="10" fill="url(#softFloorEllipseShadow)" />
      <WorldPlanterArtSVG
        x={0}
        y={0}
        worldTheme={worldTheme}
        isDecorUpgraded={isDecorUpgraded}
        highlightUpgrade={didDecorUpgrade}
      />
    </g>
  )
);

export interface DioramaVinylStationItemSVGProps {
  vinylPt: ProjectedPoint;
  vinylX: number;
  vinylY: number;
  vinylWalkX: number;
  vinylWalkY: number;
  worldTheme: WorldThemePalette;
  hideShadows: boolean;
  hide3DProps?: boolean;
  aiScreenshotMode: boolean;
  isStartingPeriod: boolean;
  tableEditorMode: boolean;
  isSelectedInEditor: boolean;
  vinylUsesRemaining: number;
  vinylActiveSec: number;
  vinylCooldownSec: number;
  didVinylUnlock: boolean;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  onClickVinyl?: () => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
}

export const DioramaVinylStationItemSVG: React.FC<DioramaVinylStationItemSVGProps> = React.memo(
  ({
    vinylPt,
    vinylX,
    vinylY,
    vinylWalkX,
    vinylWalkY,
    worldTheme,
    hideShadows,
    hide3DProps = false,
    aiScreenshotMode,
    isStartingPeriod,
    tableEditorMode,
    isSelectedInEditor,
    vinylUsesRemaining,
    vinylActiveSec,
    vinylCooldownSec,
    didVinylUnlock,
    onEditorTargetPointerDown,
    onClickVinyl,
    onSelectWalkTarget,
  }) => (
    <g
      transform={`translate(${vinylPt.x.toFixed(1)}, ${vinylPt.y.toFixed(1)}) scale(${vinylPt.scale.toFixed(3)})`}
      data-diorama-interactive="true"
      className={
        tableEditorMode
          ? 'cursor-grab active:cursor-grabbing'
          : !aiScreenshotMode && !isStartingPeriod && (onClickVinyl || onSelectWalkTarget)
          ? 'cursor-pointer'
          : undefined
      }
      onPointerDown={(e) => {
        if (tableEditorMode && onEditorTargetPointerDown) {
          onEditorTargetPointerDown(
            e,
            { kind: 'STATION', stationId: 'vinyl' },
            vinylX,
            vinylY
          );
        }
      }}
      onClick={(e) => {
        if (tableEditorMode) {
          e.stopPropagation();
          return;
        }
        if (aiScreenshotMode) return;
        e.stopPropagation();
        if (isStartingPeriod) return;
        if (onClickVinyl) {
          onClickVinyl();
        } else if (onSelectWalkTarget) {
          onSelectWalkTarget(vinylWalkX, vinylWalkY, 'down');
        }
      }}
    >
      <rect
        x="-54"
        y="-34"
        width="108"
        height={hide3DProps ? 98 : 70}
        rx="12"
        fill="transparent"
      />
      {isSelectedInEditor && (
        <rect
          x="-50"
          y="-34"
          width="100"
          height="70"
          rx="14"
          fill="none"
          stroke="#FDE047"
          strokeWidth="3.5"
          pointerEvents="none"
        />
      )}
      {!hide3DProps && (
        <ExtrudedStationPlinthSVG
          width={68}
          height={52}
          rx={14}
          projectedX={vinylPt.x}
          sideColor={worldTheme.tableSide}
          offsetY={8}
          blackoutBg={hideShadows}
        >
          <AcousticVinylStationSVG
            x={0}
            y={0}
            worldTheme={worldTheme}
            usesRemaining={aiScreenshotMode ? VINYL_MAX_USES : vinylUsesRemaining}
            maxUses={VINYL_MAX_USES}
            activeSec={aiScreenshotMode ? 0 : vinylActiveSec}
            cooldownSec={aiScreenshotMode ? 0 : vinylCooldownSec}
            cooldownTotalSec={VINYL_COOLDOWN_SEC}
            highlightUnlock={!aiScreenshotMode && didVinylUnlock}
          />
        </ExtrudedStationPlinthSVG>
      )}
    </g>
  )
);

export interface DioramaPackagingStationItemSVGProps {
  packagingPt: ProjectedPoint;
  packagingX: number;
  packagingY: number;
  packagingWalkX: number;
  packagingWalkY: number;
  worldTheme: WorldThemePalette;
  hideShadows: boolean;
  hide3DProps?: boolean;
  aiScreenshotMode: boolean;
  isStartingPeriod: boolean;
  tableEditorMode: boolean;
  isSelectedInEditor: boolean;
  packagingSlot: PackagingOrderState | null;
  isValidPackagingTarget: boolean;
  isHoveredPackagingTarget: boolean;
  didPhoneUnlock: boolean;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  onClickPackaging?: () => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
}

export const DioramaPackagingStationItemSVG: React.FC<DioramaPackagingStationItemSVGProps> =
  React.memo(
    ({
      packagingPt,
      packagingX,
      packagingY,
      packagingWalkX,
      packagingWalkY,
      worldTheme,
      hideShadows,
      hide3DProps = false,
      aiScreenshotMode,
      isStartingPeriod,
      tableEditorMode,
      isSelectedInEditor,
      packagingSlot,
      isValidPackagingTarget,
      isHoveredPackagingTarget,
      didPhoneUnlock,
      onEditorTargetPointerDown,
      onClickPackaging,
      onSelectWalkTarget,
    }) => (
      <g
        transform={`translate(${packagingPt.x.toFixed(1)}, ${packagingPt.y.toFixed(1)}) scale(${packagingPt.scale.toFixed(3)})`}
        data-diorama-interactive="true"
        className={
          tableEditorMode
            ? 'cursor-grab active:cursor-grabbing'
            : !aiScreenshotMode && !isStartingPeriod && (onClickPackaging || onSelectWalkTarget)
            ? 'cursor-pointer'
            : undefined
        }
        onPointerDown={(e) => {
          if (tableEditorMode && onEditorTargetPointerDown) {
            onEditorTargetPointerDown(
              e,
              { kind: 'STATION', stationId: 'packaging' },
              packagingX,
              packagingY
            );
          }
        }}
        onClick={(e) => {
          if (tableEditorMode) {
            e.stopPropagation();
            return;
          }
          if (aiScreenshotMode) return;
          e.stopPropagation();
          if (isStartingPeriod) return;
          if (onClickPackaging) {
            onClickPackaging();
          } else if (onSelectWalkTarget) {
            onSelectWalkTarget(packagingWalkX, packagingWalkY, 'down');
          }
        }}
      >
        <rect
          x="-68"
          y="-34"
          width="136"
          height={hide3DProps ? 96 : 72}
          rx="12"
          fill="transparent"
        />
        {isSelectedInEditor && (
          <rect
            x="-56"
            y="-34"
            width="112"
            height="70"
            rx="14"
            fill="none"
            stroke="#FDE047"
            strokeWidth="3.5"
            pointerEvents="none"
          />
        )}
        {hide3DProps && !aiScreenshotMode && (isValidPackagingTarget || isHoveredPackagingTarget) && (
          <rect
            x="-52"
            y="-30"
            width="104"
            height="58"
            rx="16"
            fill={isHoveredPackagingTarget ? '#34D399' : '#14B8A6'}
            fillOpacity={isHoveredPackagingTarget ? 0.28 : 0.14}
            stroke={isHoveredPackagingTarget ? '#A7F3D0' : '#34D399'}
            strokeWidth={isHoveredPackagingTarget ? '4' : '3'}
            strokeDasharray={isHoveredPackagingTarget ? undefined : '7 5'}
            pointerEvents="none"
          />
        )}
        {!hide3DProps && (
          <ExtrudedStationPlinthSVG
            width={78}
            height={52}
            rx={14}
            projectedX={packagingPt.x}
            sideColor={worldTheme.tableSide}
            offsetY={8}
            blackoutBg={hideShadows}
          >
            <PackagingTableSVG
              x={0}
              y={0}
              worldTheme={worldTheme}
              packagingSlot={aiScreenshotMode ? null : packagingSlot}
              isValidTarget={isValidPackagingTarget}
              isHoveredTarget={isHoveredPackagingTarget}
              highlightUnlock={!aiScreenshotMode && didPhoneUnlock}
            />
          </ExtrudedStationPlinthSVG>
        )}
      </g>
    )
  );

export interface DioramaPhoneStationItemSVGProps {
  phonePt: ProjectedPoint;
  phoneX: number;
  phoneY: number;
  phoneWalkX: number;
  phoneWalkY: number;
  worldTheme: WorldThemePalette;
  hideShadows: boolean;
  hide3DProps?: boolean;
  aiScreenshotMode: boolean;
  isStartingPeriod: boolean;
  tableEditorMode: boolean;
  isSelectedInEditor: boolean;
  activePhoneCall: ActivePhoneCall | null;
  didPhoneUnlock: boolean;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  onClickPhone?: () => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
}

export const DioramaPhoneStationItemSVG: React.FC<DioramaPhoneStationItemSVGProps> = React.memo(
  ({
    phonePt,
    phoneX,
    phoneY,
    phoneWalkX,
    phoneWalkY,
    worldTheme,
    hideShadows,
    hide3DProps = false,
    aiScreenshotMode,
    isStartingPeriod,
    tableEditorMode,
    isSelectedInEditor,
    activePhoneCall,
    didPhoneUnlock,
    onEditorTargetPointerDown,
    onClickPhone,
    onSelectWalkTarget,
  }) => (
    <g
      transform={`translate(${phonePt.x.toFixed(1)}, ${phonePt.y.toFixed(1)}) scale(${phonePt.scale.toFixed(3)})`}
      data-diorama-interactive="true"
      className={
        tableEditorMode
          ? 'cursor-grab active:cursor-grabbing'
          : !aiScreenshotMode && !isStartingPeriod && (onClickPhone || onSelectWalkTarget)
          ? 'cursor-pointer'
          : undefined
      }
      onPointerDown={(e) => {
        if (tableEditorMode && onEditorTargetPointerDown) {
          onEditorTargetPointerDown(
            e,
            { kind: 'STATION', stationId: 'phone' },
            phoneX,
            phoneY
          );
        }
      }}
      onClick={(e) => {
        if (tableEditorMode) {
          e.stopPropagation();
          return;
        }
        if (aiScreenshotMode) return;
        e.stopPropagation();
        if (isStartingPeriod) return;
        if (onClickPhone) {
          onClickPhone();
        } else if (onSelectWalkTarget) {
          onSelectWalkTarget(phoneWalkX, phoneWalkY, 'down');
        }
      }}
    >
      <rect
        x="-56"
        y="-34"
        width="112"
        height={hide3DProps ? 96 : 70}
        rx="12"
        fill="transparent"
      />
      {isSelectedInEditor && (
        <rect
          x="-50"
          y="-34"
          width="100"
          height="70"
          rx="14"
          fill="none"
          stroke="#FDE047"
          strokeWidth="3.5"
          pointerEvents="none"
        />
      )}
      {hide3DProps && !aiScreenshotMode && activePhoneCall?.stage === 'RINGING' && (
        <circle
          cx="0"
          cy="-4"
          r="34"
          fill="#FACC15"
          fillOpacity="0.22"
          stroke="#FDE047"
          strokeWidth="3.5"
          className="animate-pulse"
          pointerEvents="none"
        />
      )}
      {!hide3DProps && (
        <ExtrudedStationPlinthSVG
          width={68}
          height={52}
          rx={14}
          projectedX={phonePt.x}
          sideColor={worldTheme.tableSide}
          offsetY={8}
          blackoutBg={hideShadows}
        >
          <PhoneStationSVG
            x={0}
            y={0}
            worldTheme={worldTheme}
            stage={aiScreenshotMode ? null : (activePhoneCall?.stage ?? null)}
            highlightUnlock={!aiScreenshotMode && didPhoneUnlock}
          />
        </ExtrudedStationPlinthSVG>
      )}
    </g>
  )
);

export interface DioramaDoorAndPodiumSVGProps {
  staticGeo: DioramaStaticGeo;
  worldTheme: WorldThemePalette;
  hideRoomShell: boolean;
  hideShadows: boolean;
  hide3DProps?: boolean;
  aiScreenshotMode: boolean;
  isStartingPeriod: boolean;
  tableEditorMode: boolean;
  doorOpenFlag: boolean;
  showPodium: boolean;
  podiumReady: boolean;
  podiumCooldownProgress: number;
  podiumActiveSec: number;
  didPodiumUnlock: boolean;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  onClickPodium?: () => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
}

export const DioramaDoorAndPodiumSVG: React.FC<DioramaDoorAndPodiumSVGProps> = React.memo(
  ({
    staticGeo,
    worldTheme,
    hideRoomShell,
    hideShadows,
    hide3DProps = false,
    aiScreenshotMode,
    isStartingPeriod,
    tableEditorMode,
    doorOpenFlag,
    showPodium,
    podiumReady,
    podiumCooldownProgress,
    podiumActiveSec,
    didPodiumUnlock,
    onEditorTargetPointerDown,
    onClickPodium,
    onSelectWalkTarget,
  }) => {
    const { coords, shiftWalkCoords, doorPt, podiumPt } = staticGeo;
    return (
      <>
        {(!hideRoomShell || aiScreenshotMode) && !hide3DProps && (
          <g
            transform={`translate(${doorPt.x.toFixed(1)}, ${doorPt.y.toFixed(1)}) scale(${doorPt.scale.toFixed(3)}) translate(-106, -774)`}
            data-diorama-interactive={tableEditorMode ? 'true' : undefined}
            className={tableEditorMode ? 'cursor-grab active:cursor-grabbing' : undefined}
            onPointerDown={(e) => {
              if (tableEditorMode && onEditorTargetPointerDown) {
                onEditorTargetPointerDown(
                  e,
                  { kind: 'STATION', stationId: 'door' },
                  coords.doorX,
                  coords.doorY
                );
              }
            }}
            onClick={(e) => {
              if (tableEditorMode) e.stopPropagation();
            }}
          >
            <BistroEntranceDoorSVG worldTheme={worldTheme} hasMoreCustomers={doorOpenFlag} />
          </g>
        )}

        {showPodium && (
          <g
            transform={`translate(${podiumPt.x.toFixed(1)}, ${podiumPt.y.toFixed(1)}) scale(${podiumPt.scale.toFixed(3)})`}
            data-diorama-interactive="true"
            className={
              tableEditorMode
                ? 'cursor-grab active:cursor-grabbing'
                : !aiScreenshotMode && !isStartingPeriod && (onClickPodium || onSelectWalkTarget)
                ? 'cursor-pointer'
                : undefined
            }
            onPointerDown={(e) => {
              if (tableEditorMode && onEditorTargetPointerDown) {
                onEditorTargetPointerDown(
                  e,
                  { kind: 'STATION', stationId: 'podium' },
                  coords.podiumX,
                  coords.podiumY
                );
              }
            }}
            onClick={(e) => {
              if (tableEditorMode) {
                e.stopPropagation();
                return;
              }
              if (aiScreenshotMode) return;
              e.stopPropagation();
              if (isStartingPeriod) return;
              if (onClickPodium) {
                onClickPodium();
              } else if (onSelectWalkTarget) {
                onSelectWalkTarget(shiftWalkCoords.podiumWalkX, shiftWalkCoords.podiumWalkY, 'left');
              }
            }}
          >
            <rect x="-40" y="-34" width="80" height="66" rx="12" fill="transparent" />
            {!hide3DProps && (
              <ExtrudedStationPlinthSVG
                width={58}
                height={44}
                rx={12}
                projectedX={podiumPt.x}
                sideColor={worldTheme.chairLeg}
                offsetY={7}
                blackoutBg={hideShadows}
              >
                <HostLecternSVG
                  x={0}
                  y={0}
                  worldTheme={worldTheme}
                  hasPodium={true}
                  podiumReady={aiScreenshotMode ? false : podiumReady}
                  podiumCooldownProgress={aiScreenshotMode ? 100 : podiumCooldownProgress}
                  podiumActiveSec={aiScreenshotMode ? 0 : podiumActiveSec}
                  highlightUnlock={!aiScreenshotMode && didPodiumUnlock}
                />
              </ExtrudedStationPlinthSVG>
            )}
          </g>
        )}
      </>
    );
  }
);

export interface DioramaBreakerPanelSVGProps {
  panelPt: ProjectedPoint;
  panelX: number;
  panelY: number;
  showPanel: boolean;
  hideShadows: boolean;
  hide3DProps?: boolean;
  aiScreenshotMode: boolean;
  isBaseGameInteractive: boolean;
  isStartingPeriod: boolean;
  tableEditorMode: boolean;
  electricityOutage: boolean;
  didPanelUnlock: boolean;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  onClickBreakerPanel?: () => void;
}

export const DioramaBreakerPanelSVG: React.FC<DioramaBreakerPanelSVGProps> = React.memo(
  ({
    panelPt,
    panelX,
    panelY,
    showPanel,
    hideShadows,
    hide3DProps = false,
    aiScreenshotMode,
    isBaseGameInteractive,
    isStartingPeriod,
    tableEditorMode,
    electricityOutage,
    didPanelUnlock,
    onEditorTargetPointerDown,
    onClickBreakerPanel,
  }) => (
    <>
      {!aiScreenshotMode && electricityOutage && (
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

      {showPanel && (!hideShadows || aiScreenshotMode) && (
        <g
          transform={`translate(${panelPt.x.toFixed(1)}, ${panelPt.y.toFixed(1)}) scale(${panelPt.scale.toFixed(3)})`}
          data-diorama-interactive={tableEditorMode ? 'true' : undefined}
          className={
            tableEditorMode
              ? 'cursor-grab active:cursor-grabbing'
              : !aiScreenshotMode && !isStartingPeriod && onClickBreakerPanel
              ? 'cursor-pointer'
              : undefined
          }
          onPointerDown={(e) => {
            if (tableEditorMode && onEditorTargetPointerDown) {
              onEditorTargetPointerDown(
                e,
                { kind: 'STATION', stationId: 'panel' },
                panelX,
                panelY
              );
            }
          }}
          onClick={(e) => {
            if (tableEditorMode) {
              e.stopPropagation();
              return;
            }
            if (aiScreenshotMode || !onClickBreakerPanel || isStartingPeriod) return;
            e.stopPropagation();
            onClickBreakerPanel();
          }}
        >
          <rect x="-48" y="-92" width="90" height="130" rx="14" fill="transparent" />
          {!aiScreenshotMode && didPanelUnlock && (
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
          {!aiScreenshotMode && electricityOutage && (
            <circle
              cx="-4"
              cy="-20"
              r="46"
              fill="#EF4444"
              fillOpacity="0.34"
              className="animate-pulse"
              pointerEvents="none"
            />
          )}
          {!hide3DProps && (
            <>
              <rect x="-6" y="-82" width="6" height="40" rx="3" fill="#B45309" />
              <rect x="-5" y="-82" width="2.2" height="40" rx="1.1" fill="#FDE68A" fillOpacity="0.45" />
              <rect x="-6" y="6" width="6" height="28" rx="3" fill="#B45309" />
              <rect x="-25" y="-44" width="42" height="58" rx="8" fill="#1E293B" />
              <rect
                x="-25"
                y="-48"
                width="42"
                height="56"
                rx="8"
                fill={!aiScreenshotMode && electricityOutage ? '#7F1D1D' : '#475569'}
              />
              <rect x="-19" y="-41" width="30" height="42" rx="5" fill="#334155" />
              <rect x="14" y="-36" width="4" height="10" rx="1.5" fill="#F7BA55" />
              <rect x="14" y="-16" width="4" height="10" rx="1.5" fill="#F7BA55" />
              <rect x="-23" y="-23" width="3.5" height="12" rx="1.5" fill="#FDE68A" />
              <circle cx="-4" cy="-31" r="5.4" fill="#1E141C" />
              <circle
                cx="-4"
                cy="-31.4"
                r="4"
                fill={!aiScreenshotMode && electricityOutage ? '#F43F5E' : '#34D399'}
              />
              <circle cx="-5.2" cy="-32.6" r="1.4" fill="#FFFDF7" fillOpacity="0.7" />
              <path
                d="M -2 -22 L -10 -10 L -3 -10 L -6 1 L 4 -12 L -3 -12 Z"
                fill={!aiScreenshotMode && electricityOutage ? '#FACC15' : '#94A3B8'}
              />
            </>
          )}
          {!aiScreenshotMode && electricityOutage && (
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
                <path
                  d="M 1 -10 L -5 -1 L 0 -1 L -2 7 L 6 -3 L 1 -3 Z"
                  fill="#991B1B"
                />
              </g>
            </g>
          )}
        </g>
      )}
    </>
  )
);
