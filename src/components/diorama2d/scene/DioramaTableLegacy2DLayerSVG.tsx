/**
 * LEGACY / FROZEN (2D Diorama Only)
 * Active development targets 3D Hybrid mode (`hide3DProps=true`), where 3D tables,
 * floor drop outlines, candle decor, and eating plates are rendered in Three.js.
 * Retained solely for legacy 2D Diorama compatibility — do not add new features here.
 */
import React from 'react';
import { CustomerParty, SeatedCustomer, TableSlot } from '../../../types/game';
import { LevelFloorDiffSummary } from '../../../engine/tableProgression';
import { WorldThemePalette } from '../../../data/worldThemes';
import {
  DioramaRoomSize,
  ptsToSvgPathD,
  sampleProjectedRoundedRectPts,
} from '../dioramaPerspective';
import { ExtrudedDioramaTableSVG } from '../DioramaExtrudedEntitiesSVG';
import { ServedDishSVG } from '../../floor/FloorSharedWidgetsSVGs';
import { DessertPlateSVG, TableCandleDecorSVG, TapasPlateSVG } from '../../WorldDecorSVGs';

type LocalProjector = ((lx: number, ly: number) => [number, number]) | undefined;

export const DioramaTableAuraAndDiffSVG: React.FC<{
  tw: number;
  th: number;
  frontDepth: number;
  projectLocal: LocalProjector;
  aiScreenshotMode: boolean;
  isOldStartingPhase: boolean;
  isDiffChanged: boolean;
  diffEntry?: LevelFloorDiffSummary['entries'][number];
  didFurnitureUpgrade: boolean;
  showAura: boolean;
  isInvalidHoverDrop: boolean;
  isValidDessertTarget: boolean;
  isValidTapasTarget: boolean;
  isValidStylistDrop: boolean;
  isValidDrinkTarget: boolean;
  previewMatchCount: number;
  isValidTrayDrop: boolean;
  isSelectedTable: boolean;
  isHovered: boolean;
}> = ({
  tw,
  th,
  frontDepth,
  projectLocal,
  aiScreenshotMode,
  isOldStartingPhase,
  isDiffChanged,
  diffEntry,
  didFurnitureUpgrade,
  showAura,
  isInvalidHoverDrop,
  isValidDessertTarget,
  isValidTapasTarget,
  isValidStylistDrop,
  isValidDrinkTarget,
  previewMatchCount,
  isValidTrayDrop,
  isSelectedTable,
  isHovered,
}) => {
  const diffFill =
    diffEntry && diffEntry.status !== 'SAME'
      ? diffEntry.status === 'ADDED'
        ? '#34D399'
        : diffEntry.status === 'UPGRADED'
        ? '#F7BA55'
        : '#38BDF8'
      : '#F7BA55';
  const diffStroke =
    diffEntry && diffEntry.status !== 'SAME'
      ? diffEntry.status === 'ADDED'
        ? '#34D399'
        : diffEntry.status === 'UPGRADED'
        ? '#FDE68A'
        : '#7DD3FC'
      : '#FDE68A';

  const auraFill = isInvalidHoverDrop
    ? '#F43F5E'
    : isValidDessertTarget
    ? '#F472B6'
    : isValidTapasTarget
    ? '#FB923C'
    : isValidStylistDrop
    ? '#FBBF24'
    : isValidDrinkTarget
    ? '#38BDF8'
    : previewMatchCount > 0 || isValidTrayDrop || isSelectedTable
    ? '#F7BA55'
    : '#34D399';
  const auraStroke = isInvalidHoverDrop
    ? '#F43F5E'
    : isValidDessertTarget
    ? '#F9A8D4'
    : isValidTapasTarget
    ? '#FDBA74'
    : isValidStylistDrop
    ? '#FDE68A'
    : isValidDrinkTarget
    ? '#7AD0E3'
    : previewMatchCount > 0 || isValidTrayDrop || isSelectedTable
    ? '#FDE68A'
    : '#34D399';

  return (
    <>
      {!aiScreenshotMode && !isOldStartingPhase && ((isDiffChanged && diffEntry) || didFurnitureUpgrade) &&
        (projectLocal ? (
          <path
            d={ptsToSvgPathD(
              sampleProjectedRoundedRectPts(-tw / 2 - 62, -th / 2 - 26, tw + 124, th + 54, 34, projectLocal, 4)
            )}
            fill={diffFill}
            fillOpacity="0.28"
            stroke={diffStroke}
            strokeWidth="4.5"
            pointerEvents="none"
          />
        ) : (
          <rect
            x={-tw / 2 - 62}
            y={-th / 2 - 26}
            width={tw + 124}
            height={th + 54}
            rx="34"
            fill={diffFill}
            fillOpacity="0.28"
            stroke={diffStroke}
            strokeWidth="4.5"
            pointerEvents="none"
          />
        ))}

      {showAura &&
        (projectLocal ? (
          <path
            d={ptsToSvgPathD(
              sampleProjectedRoundedRectPts(
                -tw / 2 - 58,
                -th / 2 - 22,
                tw + 116,
                th + frontDepth + 28,
                32,
                projectLocal,
                4
              )
            )}
            fill={auraFill}
            fillOpacity={isHovered || isSelectedTable ? 0.36 : 0.21}
            stroke={auraStroke}
            strokeWidth={isHovered || previewMatchCount > 0 ? 6.4 : 4.8}
            strokeDasharray={isHovered || isSelectedTable ? 'none' : '11 6'}
            pointerEvents="none"
          />
        ) : (
          <rect
            x={-tw / 2 - 58}
            y={-th / 2 - 22}
            width={tw + 116}
            height={th + frontDepth + 28}
            rx="32"
            fill={auraFill}
            fillOpacity={isHovered || isSelectedTable ? 0.36 : 0.21}
            stroke={auraStroke}
            strokeWidth={isHovered || previewMatchCount > 0 ? 6.4 : 4.8}
            strokeDasharray={isHovered || isSelectedTable ? 'none' : '11 6'}
            pointerEvents="none"
          />
        ))}
    </>
  );
};

export const DioramaTable2DSurfaceAndDishesSVG: React.FC<{
  slot: TableSlot;
  worldTheme: WorldThemePalette;
  tw: number;
  th: number;
  frontDepth: number;
  projectedX: number;
  isFurnitureUpgraded: boolean;
  hideShadows: boolean;
  hideActors: boolean;
  isEmpty: boolean;
  isDirty: boolean;
  roomSize: DioramaRoomSize;
  tablePerspective: boolean;
  projectLocal: LocalProjector;
  party: CustomerParty | null;
  seats: Array<{ dishX: number; dishY: number }>;
  seatedList: Array<SeatedCustomer | null>;
  eatProgress: number;
  tapasEatProgress: number;
}> = ({
  slot,
  worldTheme,
  tw,
  th,
  frontDepth,
  projectedX,
  isFurnitureUpgraded,
  hideShadows,
  hideActors,
  isEmpty,
  isDirty,
  roomSize,
  tablePerspective,
  projectLocal,
  party,
  seats,
  seatedList,
  eatProgress,
  tapasEatProgress,
}) => (
  <>
    <ExtrudedDioramaTableSVG
      worldTheme={worldTheme}
      tw={tw}
      th={th}
      frontDepth={frontDepth}
      projectedX={projectedX}
      isFurnitureUpgraded={isFurnitureUpgraded}
      blackoutBg={hideShadows}
      slotX={slot.x}
      slotY={slot.y}
      roomSize={roomSize}
      tablePerspective={tablePerspective}
    />

    {!hideActors &&
      isDirty &&
      (projectLocal ? (
        <path
          d={ptsToSvgPathD(
            sampleProjectedRoundedRectPts(-tw / 2 + 2, -th / 2 + 2, tw - 4, th - 4, 16, projectLocal, 3)
          )}
          fill="#F43F5E"
          fillOpacity="0.22"
          pointerEvents="none"
        />
      ) : (
        <rect
          x={-tw / 2 + 2}
          y={-th / 2 + 2}
          width={tw - 4}
          height={th - 4}
          rx={16}
          fill="#F43F5E"
          fillOpacity="0.22"
          pointerEvents="none"
        />
      ))}

    {(isEmpty || hideActors) && !slot.isDecorated && (
      <g opacity="0.95">
        {projectLocal ? (
          <path
            d={ptsToSvgPathD(
              sampleProjectedRoundedRectPts(-11, -th / 2 + 14, 22, th - 28, 4, projectLocal, 2)
            )}
            fill={worldTheme.runnerColor}
            opacity="0.72"
          />
        ) : (
          <rect
            x="-11"
            y={-th / 2 + 14}
            width="22"
            height={th - 28}
            rx="4"
            fill={worldTheme.runnerColor}
            opacity="0.72"
          />
        )}
        <circle cx="0" cy="2" r="7.5" fill={worldTheme.potDark} />
        <circle cx="0" cy="0" r="7.5" fill={worldTheme.potRim} />
        <circle cx="-3" cy="-3" r="3.4" fill={worldTheme.berryA} />
        <circle cx="3" cy="0.5" r="2.8" fill={worldTheme.berryB} />
        <circle cx="-1" cy="2.5" r="2.2" fill="#FFFDF7" />
      </g>
    )}

    <TableCandleDecorSVG
      x={0}
      y={0}
      tw={tw}
      th={th}
      frontDepth={frontDepth}
      isDirty={hideActors ? false : isDirty}
      isDecorated={Boolean(slot.isDecorated)}
      setupTimerSec={hideActors ? 0 : (slot.decorSetupTimerSec ?? 0)}
      worldNumber={worldTheme.worldNumber}
      isFurnitureUpgraded={isFurnitureUpgraded}
      projectLocal={projectLocal}
    />

    {!hideActors &&
      party?.phase === 'EATING' &&
      seatedList.map((cust, sIdx) => {
        const seat = seats[sIdx];
        if (!cust || !seat) return null;
        const [dx, dy] = projectLocal ? projectLocal(seat.dishX, seat.dishY) : [seat.dishX, seat.dishY];
        return <ServedDishSVG key={cust.id} x={dx} y={dy} dishSeed={cust.avatarVariant + sIdx} eatProgress={eatProgress} />;
      })}

    {!hideActors &&
      party?.phase === 'EATING_DESSERT' &&
      seatedList.map((cust, sIdx) => {
        const seat = seats[sIdx];
        if (!cust || !seat) return null;
        const [dx, dy] = projectLocal ? projectLocal(seat.dishX, seat.dishY) : [seat.dishX, seat.dishY];
        return <DessertPlateSVG key={`des-${cust.id}`} x={dx} y={dy} scale={1.08} eatProgress={eatProgress} />;
      })}

    {!hideActors &&
      party?.tapasEatTimerSec &&
      party.tapasEatTimerSec > 0 &&
      seatedList.map((cust, sIdx) => {
        const seat = seats[sIdx];
        if (!cust || !seat) return null;
        const [dx, dy] = projectLocal ? projectLocal(seat.dishX, seat.dishY) : [seat.dishX, seat.dishY];
        return <TapasPlateSVG key={`tapas-${cust.id}`} x={dx} y={dy} scale={1.06} eatProgress={tapasEatProgress} />;
      })}
  </>
);
