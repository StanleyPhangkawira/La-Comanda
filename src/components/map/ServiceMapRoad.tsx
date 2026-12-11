import React from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { LevelConfig, StarDifficulty, WorldConfig } from '../../types/game';
import { soundFX } from '../../utils/sound';
import { VoxelCustomerSVG } from '../VoxelCustomerSVG';
import { MilestoneCornerBadge, renderNodeIcon } from './serviceMapBadges';
import { getWorldMapSurfaceStyle } from './ServiceMapWorldBackdropSVG';
import { ServiceMapIllustratedBackdropSVG } from './ServiceMapIllustratedBackdropSVG';
import {
  NodeMilestoneKind,
  WorldActChunk,
  buildSmoothRoadCurve,
  getDesktopRoadLayout,
  getDisplayLevelInWorld,
  getMobileRoadLayout,
  getNodeMilestoneKind,
  getShortShiftTitle,
} from './serviceMapCoords';

interface ServiceMapRoadProps {
  variant: 'desktop' | 'mobile';
  activeWorldMeta: WorldConfig;
  activeWorldUnlocked: boolean;
  activeAct: WorldActChunk;
  totalWorldLevels: number;
  totalActs: number;
  selectedActIndex: number;
  selectedShiftNumber: number;
  currentLevelNumber: number;
  starsByShift: Record<number, StarDifficulty>;
  onSelectShift: (levelNumber: number) => void;
  onSelectAct: (actIndex: number) => void;
  nodeRefs?: React.MutableRefObject<Record<number, HTMLDivElement | null>>;
}

function getCoasterShapeClass(milestone: NodeMilestoneKind, isMobile: boolean): string {
  if (milestone === 'WORLD_BOSS') {
    return isMobile ? 'w-[66px] h-[66px] rounded-[20px]' : 'w-[76px] h-[76px] rounded-[24px]';
  }
  if (milestone === 'MID_BOSS') {
    return isMobile ? 'w-[62px] h-[62px] rounded-[18px]' : 'w-[70px] h-[70px] rounded-[20px]';
  }
  return isMobile ? 'w-[56px] h-[56px] rounded-full' : 'w-[62px] h-[62px] rounded-full';
}

function getCoasterColorClass(
  unlocked: boolean,
  isSelected: boolean,
  earnedStars: number,
  milestone: NodeMilestoneKind
): string {
  if (!unlocked) {
    return 'bg-gradient-to-b from-[#EDE4D3] to-[#D9CCB5] text-[#7C6A52] shadow-[0_5px_0_#A69478]';
  }
  if (isSelected) {
    return 'bg-gradient-to-b from-[#3EA68C] to-[#246E5A] text-white scale-110 shadow-[0_6px_0_#134035,0_0_0_4px_rgba(247,186,85,0.8)]';
  }
  if (earnedStars > 0) {
    return 'bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#E59835] text-[#2A1824] hover:scale-105 shadow-[0_6px_0_#9A571A]';
  }
  if (milestone === 'SRS_REVIEW') {
    return 'bg-gradient-to-b from-[#F5F3FF] to-[#DDD6FE] text-[#4C1D95] hover:scale-105 shadow-[0_6px_0_#7C3AED]';
  }
  if (milestone === 'WORLD_BOSS' || milestone === 'MID_BOSS') {
    return 'bg-gradient-to-b from-[#FFF1F2] to-[#FECDD3] text-[#881337] hover:scale-105 shadow-[0_6px_0_#BE123C]';
  }
  if (milestone === 'RUSH') {
    return 'bg-gradient-to-b from-[#FFFBEB] to-[#FDE68A] text-[#92400E] hover:scale-105 shadow-[0_6px_0_#D97706]';
  }
  return 'bg-gradient-to-b from-[#FFFFFF] to-[#F3E8D4] text-[#2A1824] hover:scale-105 shadow-[0_6px_0_#B79F79]';
}

export const ServiceMapRoad: React.FC<ServiceMapRoadProps> = ({
  variant,
  activeWorldMeta,
  activeWorldUnlocked,
  activeAct,
  totalWorldLevels,
  totalActs,
  selectedActIndex,
  selectedShiftNumber,
  currentLevelNumber,
  starsByShift,
  onSelectShift,
  onSelectAct,
  nodeRefs,
}) => {
  const isMobile = variant === 'mobile';
  const worldStyle = getWorldMapSurfaceStyle(activeWorldMeta.worldNumber);
  const actLevels = activeAct.levels;
  const desktopLayout = getDesktopRoadLayout(actLevels.length);
  const mobileLayout = getMobileRoadLayout(actLevels.length);
  const coords = isMobile ? mobileLayout.coords : desktopLayout.coords;
  const svgWidth = isMobile ? mobileLayout.svgWidth : 1000;
  const svgHeight = isMobile ? 560 : 420;

  const partRangeLabel = activeAct.actNumber === 1 ? '1–16' : '17–32';
  const plaqueLabel =
    totalActs > 1
      ? `WORLD ${activeWorldMeta.worldNumber} · PART ${activeAct.actNumber} (${partRangeLabel})`
      : `WORLD ${activeWorldMeta.worldNumber} · ${activeWorldMeta.title.toUpperCase()}`;

  const renderNodes = () =>
    actLevels.map((lvl: LevelConfig, idx: number) => {
      const coord = coords[idx];
      if (!coord) return null;
      const indexInWorld = activeAct.startIndexInWorld + idx;
      const levelInWorld = getDisplayLevelInWorld(lvl, indexInWorld, totalWorldLevels);
      const milestone = getNodeMilestoneKind(lvl, indexInWorld, totalWorldLevels);
      const earnedStars = starsByShift[lvl.levelNumber] || 0;
      const isSelected = selectedShiftNumber === lvl.levelNumber;
      const isCurrentFrontier = lvl.levelNumber === currentLevelNumber;
      const shortTitle = getShortShiftTitle(lvl.title);

      return (
        <div
          key={lvl.levelNumber}
          ref={
            nodeRefs
              ? (el) => {
                  nodeRefs.current[lvl.levelNumber] = el;
                }
              : undefined
          }
          style={{
            left: `${(coord.x / svgWidth) * 100}%`,
            top: `${(coord.y / svgHeight) * 100}%`,
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10"
        >
          {isCurrentFrontier && activeWorldUnlocked && (
            <div
              className={`absolute pointer-events-none animate-voxel-bob ${
                isMobile ? '-top-9' : '-top-11'
              }`}
            >
              <svg
                viewBox="-20 -30 40 42"
                className={isMobile ? 'w-9 h-9 drop-shadow' : 'w-10 h-10 drop-shadow'}
              >
                <VoxelCustomerSVG
                  x={0}
                  y={4}
                  variant={3}
                  served={false}
                  isCurrentTarget={true}
                  seatIndex={0}
                  size="mini"
                />
              </svg>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              soundFX.playUiNode();
              onSelectShift(lvl.levelNumber);
            }}
            className={`relative flex flex-col items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F7BA55] active:translate-y-[3px] ${getCoasterShapeClass(
              milestone,
              isMobile
            )} ${getCoasterColorClass(activeWorldUnlocked, isSelected, earnedStars, milestone)}`}
            aria-label={`Shift ${lvl.levelNumber}: ${shortTitle}`}
            title={`W${lvl.sector} L${levelInWorld} · ${shortTitle}`}
          >
            <MilestoneCornerBadge milestone={milestone} locked={!activeWorldUnlocked} />
            <div className="opacity-90">
              {renderNodeIcon(lvl.type, !activeWorldUnlocked, milestone)}
            </div>
            <span
              className={`font-mono font-extrabold leading-none mt-0.5 tabular-nums ${
                isMobile ? 'text-xs' : 'text-sm'
              }`}
            >
              {activeWorldMeta.worldNumber}-{levelInWorld}
            </span>
          </button>

          <div
            className={`flex items-center gap-0.5 px-2 py-0.5 rounded-full ${
              worldStyle.isNight
                ? 'bg-[#2A1824]/95 ring-1 ring-[#FDE68A]/30'
                : 'bg-[#FFFDF7]'
            } ${
              isMobile
                ? worldStyle.isNight
                  ? 'mt-1.5 shadow-[0_2px_0_rgba(0,0,0,0.45)]'
                  : 'mt-1.5 shadow-[0_2px_0_#DFD1B8]'
                : worldStyle.isNight
                ? 'mt-2 shadow-[0_3px_0_rgba(0,0,0,0.45)]'
                : 'mt-2 shadow-[0_3px_0_#DFD1B8]'
            }`}
          >
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`${isMobile ? 'w-2.5 h-2.5' : 'w-3 h-3'} ${
                  earnedStars >= s
                    ? 'fill-[#F7BA55] text-[#D97706]'
                    : worldStyle.isNight
                    ? 'text-[#6B4E61]'
                    : 'text-[#D5C3A6]'
                }`}
              />
            ))}
          </div>
          <span
            className={`font-display font-bold px-2 py-0.5 rounded-md truncate whitespace-nowrap ${
              worldStyle.isNight
                ? 'text-[#FEF3C7] bg-[#2A1824]/92 ring-1 ring-[#FDE68A]/25'
                : 'text-[#3D2432] bg-[#FFFDF7]/95'
            } ${
              isMobile
                ? worldStyle.isNight
                  ? 'mt-0.5 text-[10px] shadow-[0_1.5px_0_rgba(0,0,0,0.45)] max-w-[105px]'
                  : 'mt-0.5 text-[10px] shadow-[0_1.5px_0_#E7D8BE] max-w-[105px]'
                : worldStyle.isNight
                ? 'mt-1 text-[11px] shadow-[0_2px_0_rgba(0,0,0,0.45)] max-w-[126px]'
                : 'mt-1 text-[11px] shadow-[0_2px_0_#E7D8BE] max-w-[126px]'
            }`}
          >
            {shortTitle}
          </span>
        </div>
      );
    });

  const roadSvg = (
    <svg
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      {/* Bespoke Illustrated World Panorama Backdrop */}
      <ServiceMapIllustratedBackdropSVG
        worldNumber={activeWorldMeta.worldNumber}
        svgWidth={svgWidth}
        svgHeight={svgHeight}
        style={worldStyle}
      />

      {/* World-Themed Center Plaque */}
      <g
        transform={`translate(${svgWidth / 2}, ${isMobile ? 96 : 210})`}
        opacity="0.96"
      >
        <rect x="-156" y="-21" width="312" height="44" rx="22" fill={worldStyle.plaqueShadow} opacity="0.88" />
        <rect
          x="-156"
          y="-25"
          width="312"
          height="44"
          rx="22"
          fill={worldStyle.plaqueBg}
          stroke={worldStyle.plaqueBorder}
          strokeWidth="2.5"
        />
        <circle cx="-136" cy="-3" r="4.5" fill={worldStyle.plaqueBorder} opacity="0.85" />
        <circle cx="136" cy="-3" r="4.5" fill={worldStyle.plaqueBorder} opacity="0.85" />
        <text
          x="0"
          y="2"
          textAnchor="middle"
          fill={worldStyle.plaqueText}
          fontSize="13"
          fontWeight="800"
          fontFamily="Fredoka, sans-serif"
          letterSpacing="0.5"
        >
          {plaqueLabel}
        </text>
      </g>

      {/* Road Outer Curb / 3D Shadow */}
      {coords.slice(0, -1).map((coord, idx) => {
        const next = coords[idx + 1];
        const isHairpin = !isMobile && idx === desktopLayout.hairpinIndex;
        return (
          <path
            key={`road-curb-${idx}`}
            d={buildSmoothRoadCurve(coord, next, isHairpin)}
            fill="none"
            stroke={worldStyle.roadOuter}
            strokeOpacity={worldStyle.isNight ? '0.68' : '0.42'}
            strokeWidth={isMobile ? '30' : '28'}
            strokeLinecap="round"
          />
        );
      })}

      {/* Road Terrace Surface */}
      {coords.slice(0, -1).map((coord, idx) => {
        const next = coords[idx + 1];
        const isHairpin = !isMobile && idx === desktopLayout.hairpinIndex;
        return (
          <path
            key={`road-bg-${idx}`}
            d={buildSmoothRoadCurve(coord, next, isHairpin)}
            fill="none"
            stroke={worldStyle.roadBase}
            strokeWidth={isMobile ? '22' : '20'}
            strokeLinecap="round"
          />
        );
      })}

      {/* Road Center Track */}
      {coords.slice(0, -1).map((coord, idx) => {
        const next = coords[idx + 1];
        const isHairpin = !isMobile && idx === desktopLayout.hairpinIndex;
        const d = buildSmoothRoadCurve(coord, next, isHairpin);
        const lvl = actLevels[idx];
        const cleared = lvl ? (starsByShift[lvl.levelNumber] || 0) > 0 : false;
        return (
          <g key={`road-seg-${idx}`}>
            <path
              d={d}
              fill="none"
              stroke={cleared && activeWorldUnlocked ? worldStyle.roadCleared : worldStyle.roadPending}
              strokeWidth="7.5"
              strokeDasharray={cleared && activeWorldUnlocked ? 'none' : '11 10'}
              strokeLinecap="round"
            />
            {cleared && activeWorldUnlocked && (
              <path
                d={d}
                fill="none"
                stroke={worldStyle.roadSpark}
                strokeWidth="2.8"
                strokeDasharray="6 14"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
    </svg>
  );

  if (isMobile) {
    return (
      <div
        className="absolute inset-0 overflow-x-auto overflow-y-hidden bistro-scroll-none touch-pan-x flex items-center pt-[86px] desktop:pt-[138px] pb-[88px] desktop:pb-[102px]"
        onWheel={(e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.currentTarget.scrollLeft += e.deltaY;
          }
        }}
      >
        <div
          className="relative shrink-0 mx-auto"
          style={{ width: `${svgWidth}px`, height: `${svgHeight}px` }}
        >
          <div
            className="absolute inset-x-0 top-0 h-2.5 opacity-60 pointer-events-none z-[1]"
            style={{
              backgroundImage: `repeating-linear-gradient(90deg, ${worldStyle.awningA} 0 22px, ${worldStyle.awningB} 22px 44px)`,
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-2.5 opacity-60 pointer-events-none z-[1]"
            style={{
              backgroundImage: `repeating-linear-gradient(90deg, ${worldStyle.awningA} 0 22px, ${worldStyle.awningB} 22px 44px)`,
            }}
          />
          {roadSvg}
          {renderNodes()}
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full aspect-[1000/420] overflow-hidden"
      style={{ background: worldStyle.viewportBg }}
    >
      <div
        className="absolute inset-x-0 top-0 h-3 opacity-60 z-[1]"
        style={{
          backgroundImage: `repeating-linear-gradient(90deg, ${worldStyle.awningA} 0 24px, ${worldStyle.awningB} 24px 48px)`,
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-3 opacity-60 z-[1]"
        style={{
          backgroundImage: `repeating-linear-gradient(90deg, ${worldStyle.awningA} 0 24px, ${worldStyle.awningB} 24px 48px)`,
        }}
      />
      {roadSvg}
      {renderNodes()}

      {totalActs > 1 && selectedActIndex > 0 && (
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onSelectAct(selectedActIndex - 1);
          }}
          aria-label="Previous Act"
          className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#2A1824]/85 hover:bg-[#2A1824] text-[#FDE68A] shadow-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}
      {totalActs > 1 && selectedActIndex < totalActs - 1 && (
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onSelectAct(selectedActIndex + 1);
          }}
          aria-label="Next Act"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#2A1824]/85 hover:bg-[#2A1824] text-[#FDE68A] shadow-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      )}
    </div>
  );
};
