import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CAMPAIGN_LEVELS,
  WORLDS,
  getDifficultyProfile,
} from '../data/curriculum';
import { getTableLayoutForLevel } from '../engine/tableProgression';
import { getTotalStars, getWorldStars, isWorldUnlocked } from '../utils/progressStorage';
import { LevelConfig, StarDifficulty } from '../types/game';
import { VoxelCustomerSVG } from './VoxelCustomerSVG';
import { soundFX } from '../utils/sound';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Crown,
  FileText,
  Flame,
  Lock,
  Play,
  ShieldAlert,
  Sparkles,
  Star,
  Trophy,
  UtensilsCrossed,
} from 'lucide-react';

interface ServiceMapViewProps {
  starsByShift: Record<number, StarDifficulty>;
  tips: number;
  bestScoresByShift: Record<number, number>;
  expertShifts: number[];
  currentLevelNumber: number;
  preferredDifficulty: StarDifficulty;
  unlockAllLevels?: boolean;
  onSelectLevel: (level: LevelConfig, difficulty: StarDifficulty) => void;
  onBack: () => void;
}

interface NodeCoord {
  x: number;
  y: number;
}

// Desktop serpentine 10-node tabletop board layout (1000 x 420)
const DESKTOP_MAP_COORDS: NodeCoord[] = [
  { x: 105, y: 122 },
  { x: 300, y: 84 },
  { x: 500, y: 128 },
  { x: 700, y: 84 },
  { x: 888, y: 122 },
  { x: 888, y: 300 },
  { x: 700, y: 338 },
  { x: 500, y: 294 },
  { x: 300, y: 338 },
  { x: 105, y: 300 },
];

// Mobile fullscreen scenic winding route (1320 x 560 SVG viewBox)
const MOBILE_FULLSCREEN_COORDS: NodeCoord[] = [
  { x: 110, y: 290 },
  { x: 240, y: 195 },
  { x: 375, y: 315 },
  { x: 510, y: 375 },
  { x: 645, y: 245 },
  { x: 780, y: 185 },
  { x: 915, y: 315 },
  { x: 1045, y: 375 },
  { x: 1165, y: 265 },
  { x: 1255, y: 205 },
];

function buildSmoothCurve(a: NodeCoord, b: NodeCoord, hairpinIndex?: number): string {
  if (hairpinIndex === 4) {
    return `M ${a.x} ${a.y} C ${a.x + 88} ${a.y + 16}, ${b.x + 88} ${b.y - 16}, ${b.x} ${b.y}`;
  }
  const midX = (a.x + b.x) / 2;
  return `M ${a.x} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x} ${b.y}`;
}

export const ServiceMapView: React.FC<ServiceMapViewProps> = ({
  starsByShift,
  tips,
  bestScoresByShift,
  expertShifts,
  currentLevelNumber,
  preferredDifficulty,
  unlockAllLevels = false,
  onSelectLevel,
  onBack,
}) => {
  const initialWorld = Math.min(WORLDS.length, Math.max(1, Math.ceil(currentLevelNumber / 10)));
  const [selectedSector, setSelectedSector] = useState<number>(initialWorld);
  const [selectedNodeShift, setSelectedNodeShift] = useState<number>(currentLevelNumber);
  const [chosenDifficulty, setChosenDifficulty] = useState<StarDifficulty>(preferredDifficulty);

  const totalStars = getTotalStars(starsByShift);
  const maxStars = CAMPAIGN_LEVELS.length * 3;

  const worldLevels = useMemo(
    () => CAMPAIGN_LEVELS.filter((l) => l.sector === selectedSector),
    [selectedSector]
  );

  const mobileNodeRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    const inWorld = worldLevels.find((l) => l.levelNumber === selectedNodeShift);
    if (!inWorld && worldLevels.length > 0) {
      const firstUncleared = worldLevels.find((l) => !(starsByShift[l.levelNumber] > 0));
      const fallback =
        worldLevels.find((l) => l.levelNumber === currentLevelNumber) ||
        firstUncleared ||
        worldLevels[0];
      setSelectedNodeShift(fallback.levelNumber);
    }
  }, [selectedSector, worldLevels, selectedNodeShift, currentLevelNumber, starsByShift]);

  useEffect(() => {
    const el = mobileNodeRefs.current[selectedNodeShift];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedNodeShift, selectedSector]);

  const activeWorldMeta = WORLDS.find((w) => w.worldNumber === selectedSector) || WORLDS[0];
  const activeWorldUnlocked =
    unlockAllLevels || isWorldUnlocked(activeWorldMeta.worldNumber, starsByShift);
  const activeWorldStars = getWorldStars(activeWorldMeta.worldNumber, starsByShift);

  const inspectedLevel =
    worldLevels.find((l) => l.levelNumber === selectedNodeShift) || worldLevels[0];
  const inspectedLayout = getTableLayoutForLevel(inspectedLevel, null);
  const inspectedBigTables = inspectedLayout.filter((c) => c === 4).length;
  const inspectedSmallTables = inspectedLayout.filter((c) => c === 2).length;
  const inspectedProfile = getDifficultyProfile(inspectedLevel, chosenDifficulty);

  const renderShiftTypeLabel = (type: LevelConfig['type']) => {
    switch (type) {
      case 'Vocab':
        return (
          <span className="inline-flex items-center gap-1 text-[#B45309] font-display font-bold text-xs whitespace-nowrap">
            <Sparkles className="w-3.5 h-3.5 shrink-0" /> Word Shift
          </span>
        );
      case 'Message':
        return (
          <span className="inline-flex items-center gap-1 text-[#2E856E] font-display font-bold text-xs whitespace-nowrap">
            <FileText className="w-3.5 h-3.5 shrink-0" /> Mini-Note
          </span>
        );
      case 'Rush':
        return (
          <span className="inline-flex items-center gap-1 text-amber-700 font-display font-bold text-xs whitespace-nowrap">
            <Flame className="w-3.5 h-3.5 shrink-0" /> Rush Wave
          </span>
        );
      case 'Boss':
        return (
          <span className="inline-flex items-center gap-1 text-rose-700 font-display font-bold text-xs whitespace-nowrap">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" /> Boss Shift
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[#5E3E4D] font-display font-bold text-xs whitespace-nowrap">
            <UtensilsCrossed className="w-3.5 h-3.5 shrink-0" /> Grammar Shift
          </span>
        );
    }
  };

  const renderNodeIcon = (type: LevelConfig['type'], isLocked: boolean) => {
    if (isLocked) return <Lock className="w-4 h-4 opacity-70" />;
    switch (type) {
      case 'Vocab':
        return <Sparkles className="w-4 h-4" />;
      case 'Message':
        return <FileText className="w-4 h-4" />;
      case 'Rush':
        return <Flame className="w-4 h-4" />;
      case 'Boss':
        return <Crown className="w-5 h-5" />;
      default:
        return <UtensilsCrossed className="w-4 h-4" />;
    }
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#2A1824] text-[#FFFDF7] relative select-none">
      {/* ========================================================================
          MOBILE FULLSCREEN SERVICE MAP (100dvh scenic board + floating HUDs)
          ======================================================================== */}
      <div className="desktop:hidden relative w-full h-[100dvh] overflow-hidden bg-[#FBF4E6]">
        {/* Fullscreen Scrollable / Pannable Tabletop Map Surface */}
        <div className="absolute inset-0 overflow-x-auto overflow-y-hidden bistro-scroll-none touch-pan-x">
          <div className="relative w-[1320px] h-full">
            {/* Warm Checkered Floor Pattern Background */}
            <div
              className="absolute inset-0 opacity-25 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(#D8A656 1.5px, transparent 1.5px)',
                backgroundSize: '28px 28px',
              }}
            />
            <div
              className="absolute inset-x-0 top-0 h-2.5 opacity-35 pointer-events-none"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, #D94E5D 0 22px, transparent 22px 44px)',
              }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-2.5 opacity-35 pointer-events-none"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, #2E856E 0 22px, transparent 22px 44px)',
              }}
            />

            {/* Scenic 2.5D Bistro Tabletop Props & Curved Route SVG */}
            <svg
              viewBox="0 0 1320 560"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {/* Decorative Placemat Banner */}
              <g transform="translate(660, 112)" opacity="0.92">
                <rect x="-150" y="-22" width="300" height="44" rx="22" fill="#E4D2B4" />
                <rect x="-150" y="-26" width="300" height="42" rx="21" fill="#F5EAD4" />
                <text
                  x="0"
                  y="-1"
                  textAnchor="middle"
                  fill="#8D4B28"
                  fontSize="13"
                  fontWeight="800"
                  fontFamily="Fredoka, sans-serif"
                >
                  WORLD {activeWorldMeta.worldNumber} · {activeWorldMeta.title.toUpperCase()}
                </text>
              </g>

              {/* Detailed Bistro Props on Tabletop */}
              <g transform="translate(175, 425)" opacity="0.92">
                <ellipse cx="4" cy="7" rx="26" ry="16" fill="#2A1824" opacity="0.16" />
                <ellipse cx="0" cy="3" rx="24" ry="15" fill="#3B2331" />
                <ellipse cx="0" cy="0" rx="19" ry="11" fill="#64748B" />
                <rect x="17" y="-2.5" width="20" height="5" rx="2.5" fill="#9A5B32" />
                <circle cx="-6" cy="-1" r="4.5" fill="#F7BA55" />
                <circle cx="5" cy="2" r="3.4" fill="#D94E5D" />
              </g>

              <g transform="translate(610, 418)" opacity="0.92">
                <ellipse cx="-12" cy="7" rx="18" ry="12" fill="#2A1824" opacity="0.14" />
                <ellipse cx="-14" cy="3" rx="16" ry="11" fill="#DFCEB2" />
                <ellipse cx="-14" cy="1" rx="15" ry="10" fill="#FFFDF7" />
                <circle cx="-14" cy="1" r="7.5" fill="#6F4E37" />
                <path d="M 10 -4 Q 24 -12 32 0 Q 20 11 10 -4 Z" fill="#B86B29" />
                <path d="M 10 -6 Q 24 -14 32 -2 Q 20 9 10 -6 Z" fill="#E9973E" />
              </g>

              <g transform="translate(1030, 145)" opacity="0.92">
                <ellipse cx="0" cy="6" rx="24" ry="14" fill="#2A1824" opacity="0.14" />
                <ellipse cx="0" cy="2" rx="22" ry="13" fill="#E8D8BE" />
                <ellipse cx="0" cy="0" rx="18" ry="10" fill="#FFFDF7" />
                <circle cx="-4" cy="-1" r="4.2" fill="#2E856E" />
                <circle cx="5" cy="1" r="3.6" fill="#F59E0B" />
                <circle cx="0" cy="-4" r="2.8" fill="#E11D48" />
              </g>

              {/* Outer Road Shadow */}
              {MOBILE_FULLSCREEN_COORDS.slice(0, -1).map((coord, idx) => {
                const next = MOBILE_FULLSCREEN_COORDS[idx + 1];
                return (
                  <path
                    key={`m-fs-bg-${idx}`}
                    d={buildSmoothCurve(coord, next)}
                    fill="none"
                    stroke="#E7D5B8"
                    strokeWidth="24"
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Road Center Track */}
              {MOBILE_FULLSCREEN_COORDS.slice(0, -1).map((coord, idx) => {
                const next = MOBILE_FULLSCREEN_COORDS[idx + 1];
                const d = buildSmoothCurve(coord, next);
                const lvl = worldLevels[idx];
                const cleared = lvl ? (starsByShift[lvl.levelNumber] || 0) > 0 : false;
                return (
                  <g key={`m-fs-seg-${idx}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke={cleared && activeWorldUnlocked ? '#2E856E' : '#C8B28E'}
                      strokeWidth="7"
                      strokeDasharray={cleared && activeWorldUnlocked ? 'none' : '11 10'}
                      strokeLinecap="round"
                    />
                    {cleared && activeWorldUnlocked && (
                      <path
                        d={d}
                        fill="none"
                        stroke="#F7BA55"
                        strokeWidth="2.8"
                        strokeDasharray="6 14"
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            {/* 10 Interactive Shift Coaster Nodes */}
            {worldLevels.map((lvl, idx) => {
              const coord = MOBILE_FULLSCREEN_COORDS[idx];
              if (!coord) return null;
              const earnedStars = starsByShift[lvl.levelNumber] || 0;
              const isSelected = inspectedLevel?.levelNumber === lvl.levelNumber;
              const isCurrentFrontier = lvl.levelNumber === currentLevelNumber;
              const isBoss = lvl.type === 'Boss';
              const shortTitle = lvl.title
                .replace(/^Shift \d+ · /, '')
                .replace(/^(Boss|Rush|Mini-Note|Word Shift):?\s*/i, '');

              return (
                <div
                  key={lvl.levelNumber}
                  ref={(el) => {
                    mobileNodeRefs.current[lvl.levelNumber] = el;
                  }}
                  style={{
                    left: `${(coord.x / 1320) * 100}%`,
                    top: `${(coord.y / 560) * 100}%`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10"
                >
                  {isCurrentFrontier && activeWorldUnlocked && (
                    <div className="absolute -top-9 pointer-events-none animate-voxel-bob">
                      <svg viewBox="-20 -30 40 42" className="w-9 h-9 drop-shadow">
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
                      setSelectedNodeShift(lvl.levelNumber);
                    }}
                    className={`relative flex flex-col items-center justify-center transition-all cursor-pointer active:translate-y-[3px] ${
                      isBoss ? 'w-[64px] h-[64px] rounded-[20px]' : 'w-[56px] h-[56px] rounded-full'
                    } ${
                      !activeWorldUnlocked
                        ? 'bg-gradient-to-b from-[#EDE4D3] to-[#D9CCB5] text-[#7C6A52] shadow-[0_5px_0_#A69478]'
                        : isSelected
                        ? 'bg-gradient-to-b from-[#3EA68C] to-[#246E5A] text-white scale-110 shadow-[0_5px_0_#134035,0_0_0_4px_rgba(247,186,85,0.8)]'
                        : earnedStars > 0
                        ? 'bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#E59835] text-[#2A1824] shadow-[0_5px_0_#9A571A]'
                        : 'bg-gradient-to-b from-[#FFFFFF] to-[#F3E8D4] text-[#2A1824] shadow-[0_5px_0_#B79F79]'
                    }`}
                    aria-label={`Shift ${lvl.levelNumber}`}
                  >
                    <div className="opacity-90">
                      {renderNodeIcon(lvl.type, !activeWorldUnlocked)}
                    </div>
                    <span className="font-mono font-extrabold text-xs leading-none mt-0.5 tabular-nums">
                      {lvl.levelNumber}
                    </span>
                  </button>

                  <div className="mt-1.5 flex items-center gap-0.5 bg-[#FFFDF7] px-2 py-0.5 rounded-full shadow-[0_2px_0_#DFD1B8]">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-2.5 h-2.5 ${
                          earnedStars >= s
                            ? 'fill-[#F7BA55] text-[#D97706]'
                            : 'text-[#D5C3A6]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="mt-0.5 text-[10px] font-display font-bold text-[#3D2432] bg-[#FFFDF7]/92 px-2 py-0.5 rounded-md shadow-[0_1.5px_0_#E7D8BE] max-w-[105px] truncate whitespace-nowrap">
                    {shortTitle}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Floating Top HUD Overlay */}
        <header className="absolute top-2 inset-x-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiBack();
              onBack();
            }}
            className="pointer-events-auto px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] text-[#2A1824] font-display font-bold text-xs shadow-[0_3px_0_#24131D] active:translate-y-[2px] flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Menu</span>
          </button>

          {/* Compact Floating World Switcher */}
          <div className="pointer-events-auto flex items-center gap-1 bg-[#2A1824]/92 backdrop-blur-xs px-1.5 py-1 rounded-xl shadow-[0_3px_0_#1A0D14] min-w-0">
            <button
              type="button"
              disabled={selectedSector <= 1}
              onClick={() => {
                soundFX.playUiClick();
                setSelectedSector((s) => Math.max(1, s - 1));
              }}
              aria-label="Previous World"
              className="w-6 h-6 rounded-lg bg-[#492C3C] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-display font-bold text-xs text-[#FDE68A] px-1.5 truncate">
              W{activeWorldMeta.worldNumber}: {activeWorldMeta.title}
            </span>
            <button
              type="button"
              disabled={selectedSector >= WORLDS.length}
              onClick={() => {
                soundFX.playUiClick();
                setSelectedSector((s) => Math.min(WORLDS.length, s + 1));
              }}
              aria-label="Next World"
              className="w-6 h-6 rounded-lg bg-[#492C3C] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="pointer-events-auto px-2.5 py-1.5 rounded-xl bg-[#2A1824]/92 backdrop-blur-xs text-[#FDE68A] font-mono font-bold text-[11px] shadow-[0_3px_0_#1A0D14] flex items-center gap-1 shrink-0 tabular-nums">
            <Star className="w-3 h-3 fill-[#F7BA55] text-[#F7BA55]" />
            <span>{totalStars}/{maxStars}</span>
          </div>
        </header>

        {/* Floating Bottom Inspector & Launch Overlay */}
        <footer className="absolute bottom-2 inset-x-2.5 z-20 pointer-events-none flex justify-center">
          <div className="pointer-events-auto w-full max-w-[540px] cozy-slab-plum rounded-[20px] p-1.5 shadow-xl">
            <div className="cozy-slab-cream rounded-[14px] px-3 py-2 text-[#2A1824] flex items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#694656]">
                  <span>Shift {inspectedLevel.levelNumber}</span>
                  <span>·</span>
                  {renderShiftTypeLabel(inspectedLevel.type)}
                </div>
                <div className="font-display font-bold text-sm text-[#2A1824] leading-tight truncate">
                  {inspectedLevel.title.replace(/^Shift \d+ · /, '')}
                </div>
                <div className="text-[10px] font-mono font-bold text-[#694656] truncate tabular-nums">
                  Goal {inspectedProfile.goalScore.toLocaleString()} · {activeWorldStars}/30★
                </div>
              </div>

              {activeWorldUnlocked ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="flex items-center gap-0.5 bg-[#E8DBC5] p-0.5 rounded-xl">
                    {([1, 2, 3] as StarDifficulty[]).map((diff) => {
                      const isSel = chosenDifficulty === diff;
                      return (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setChosenDifficulty(diff);
                          }}
                          className={`px-2 py-1 rounded-lg font-display font-bold text-[11px] transition-all cursor-pointer ${
                            isSel
                              ? 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_2px_0_#24131D]'
                              : 'text-[#3D2432]'
                          }`}
                        >
                          {diff}★
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiNode();
                      onSelectLevel(inspectedLevel, chosenDifficulty);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-xs shadow-[0_3px_0_#17473B] active:translate-y-[2px] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                    <span>Play</span>
                  </button>
                </div>
              ) : (
                <div className="px-2.5 py-1.5 rounded-xl bg-[#FCE8EC] text-rose-900 font-display font-bold text-[11px] flex items-center gap-1 shrink-0">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Need {activeWorldMeta.requiredTotalStars - totalStars}★</span>
                </div>
              )}
            </div>
          </div>
        </footer>
      </div>

      {/* ========================================================================
          DESKTOP SERVICE MAP SCREEN
          ======================================================================== */}
      <div className="hidden desktop:block h-[100dvh] overflow-y-auto px-8 py-5">
        <div className="max-w-[1220px] mx-auto w-full space-y-5">
          {/* Desktop Header */}
          <header className="cozy-slab-plum rounded-3xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiBack();
                  onBack();
                }}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] hover:from-[#FDE68A] hover:to-[#F7BA55] text-[#2A1824] font-display font-bold text-sm shadow-[0_4px_0_#24131D,inset_0_2px_0_rgba(255,255,255,0.9)] active:shadow-[0_1px_0_#24131D] active:translate-y-[3px] transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
                <span>Main Menu</span>
              </button>
              <div className="min-w-0">
                <h1 className="text-2xl font-display font-bold text-[#FDE68A] leading-tight">
                  Bistro Service Map
                </h1>
                <div className="text-xs font-mono font-semibold text-[#E8D8C0] mt-0.5 tabular-nums">
                  {totalStars} / {maxStars} ★ Earned · {tips.toLocaleString()} Tips
                </div>
              </div>
            </div>

            <div className="px-4 py-2 rounded-2xl bg-[#2A1824] text-[#FDE68A] font-display font-bold text-xs font-mono tabular-nums">
              {WORLDS.length} Worlds · {CAMPAIGN_LEVELS.length} Shifts
            </div>
          </header>

          {/* World Chapter Strip */}
          <div className="flex items-center gap-2.5 overflow-x-auto bistro-scroll-none pb-1.5">
            {WORLDS.map((w) => {
              const worldStars = getWorldStars(w.worldNumber, starsByShift);
              const unlocked = unlockAllLevels || isWorldUnlocked(w.worldNumber, starsByShift);
              const isActive = selectedSector === w.worldNumber;
              return (
                <button
                  key={w.worldNumber}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setSelectedSector(w.worldNumber);
                  }}
                  className={`px-3.5 py-2.5 rounded-2xl font-display font-bold text-sm whitespace-nowrap shrink-0 transition-all flex items-center gap-2 cursor-pointer active:translate-y-[2px] ${
                    isActive
                      ? 'bg-gradient-to-b from-[#FFFDF7] to-[#F7EEDB] text-[#2A1824] shadow-[0_5px_0_#C9832B,inset_0_2px_0_rgba(255,255,255,0.95)]'
                      : unlocked
                      ? 'bg-gradient-to-b from-[#563747] to-[#412735] text-[#FDE68A] hover:brightness-110 shadow-[0_5px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.14)]'
                      : 'bg-gradient-to-b from-[#3E2533] to-[#2F1A26] text-[#C8B28E]/80 shadow-[0_3px_0_#1A0D14]'
                  }`}
                >
                  {!unlocked && <Lock className="w-3.5 h-3.5 shrink-0" />}
                  <span>W{w.worldNumber}</span>
                  <span className="font-mono text-xs opacity-85 tabular-nums">
                    {worldStars}/30★
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop Tabletop Service Path Board */}
          <section className="cozy-slab-plum rounded-[34px] p-3.5">
            <div className="cozy-slab-cream rounded-[26px] text-[#2A1824] overflow-hidden">
              {/* World Banner Plaque */}
              <div className="px-7 py-4 bg-[#F5ECDB] border-b-2 border-[#E5D6BC] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={selectedSector <= 1}
                    onClick={() => {
                      soundFX.playUiClick();
                      setSelectedSector((s) => Math.max(1, s - 1));
                    }}
                    className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EAE0CC] hover:from-[#FDE68A] hover:to-[#F7BA55] disabled:opacity-35 text-[#2A1824] shadow-[0_3px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.9)] active:translate-y-[2px] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed shrink-0 transition-all"
                    aria-label="Previous World"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <div className="text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                      {activeWorldMeta.domainFocus}
                    </div>
                    <h2 className="text-2xl font-display font-bold text-[#2A1824] leading-tight">
                      {activeWorldMeta.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    disabled={selectedSector >= WORLDS.length}
                    onClick={() => {
                      soundFX.playUiClick();
                      setSelectedSector((s) => Math.min(WORLDS.length, s + 1));
                    }}
                    className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EAE0CC] hover:from-[#FDE68A] hover:to-[#F7BA55] disabled:opacity-35 text-[#2A1824] shadow-[0_3px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.9)] active:translate-y-[2px] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed shrink-0 transition-all"
                    aria-label="Next World"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {activeWorldUnlocked ? (
                  <div className="px-4 py-2 rounded-2xl bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] shadow-[0_3px_0_#78C8BE,inset_0_1.5px_0_rgba(255,255,255,0.85)] text-[#143D33] font-display font-bold text-sm font-mono tabular-nums">
                    {activeWorldStars} / 30 ★ Earned
                  </div>
                ) : (
                  <div className="px-4 py-2 rounded-2xl bg-gradient-to-b from-[#FCE8EC] to-[#F7CCD5] shadow-[0_3px_0_#CF8A97] text-rose-950 font-display font-bold text-sm flex items-center gap-2">
                    <Lock className="w-4 h-4 text-rose-700 shrink-0" />
                    <span>
                      Locked · Need {activeWorldMeta.requiredTotalStars}★ ({totalStars}/
                      {activeWorldMeta.requiredTotalStars}★)
                    </span>
                  </div>
                )}
              </div>

              {/* Serpentine Winding Board */}
              <div className="relative w-full aspect-[1000/420] bg-[#FBF4E6] overflow-hidden">
                <div
                  className="absolute inset-x-0 top-0 h-3 opacity-35"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg, #D94E5D 0 24px, transparent 24px 48px)',
                  }}
                />
                <div
                  className="absolute inset-x-0 bottom-0 h-3 opacity-35"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg, #2E856E 0 24px, transparent 24px 48px)',
                  }}
                />

                <svg
                  viewBox="0 0 1000 420"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <g transform="translate(500, 210)" opacity="0.95">
                    <rect x="-125" y="-23" width="250" height="56" rx="28" fill="#DFCEB2" />
                    <rect x="-125" y="-28" width="250" height="54" rx="27" fill="#F4E8D2" />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill="#8D4B28"
                      fontSize="13"
                      fontWeight="700"
                      fontFamily="Fredoka, sans-serif"
                    >
                      WORLD {activeWorldMeta.worldNumber} SERVICE ROUTE
                    </text>
                  </g>

                  <g transform="translate(202, 212)" opacity="0.92">
                    <ellipse cx="4" cy="7" rx="22" ry="15" fill="#2A1824" opacity="0.18" />
                    <ellipse cx="0" cy="3" rx="22" ry="15" fill="#3B2331" />
                    <ellipse cx="0" cy="0" rx="17" ry="11" fill="#64748B" />
                    <rect x="16" y="-2.5" width="18" height="5" rx="2.5" fill="#9A5B32" />
                    <circle cx="-5" cy="-1" r="4" fill="#F7BA55" />
                    <circle cx="5" cy="2" r="3" fill="#D94E5D" />
                  </g>

                  <g transform="translate(795, 210)" opacity="0.92">
                    <ellipse cx="-11" cy="6" rx="15" ry="11" fill="#2A1824" opacity="0.14" />
                    <ellipse cx="-14" cy="3" rx="15" ry="11" fill="#DFCEB2" />
                    <ellipse cx="-14" cy="1" rx="14" ry="10" fill="#FFFDF7" />
                    <circle cx="-14" cy="1" r="7" fill="#6F4E37" />
                    <path d="M 10 -4 Q 22 -12 30 0 Q 20 10 10 -4 Z" fill="#B86B29" />
                    <path d="M 10 -6 Q 22 -14 30 -2 Q 20 8 10 -6 Z" fill="#E9973E" />
                  </g>

                  {DESKTOP_MAP_COORDS.slice(0, -1).map((coord, idx) => {
                    const next = DESKTOP_MAP_COORDS[idx + 1];
                    return (
                      <path
                        key={`road-bg-${idx}`}
                        d={buildSmoothCurve(coord, next, idx)}
                        fill="none"
                        stroke="#E7D5B8"
                        strokeWidth="22"
                        strokeLinecap="round"
                      />
                    );
                  })}

                  {DESKTOP_MAP_COORDS.slice(0, -1).map((coord, idx) => {
                    const next = DESKTOP_MAP_COORDS[idx + 1];
                    const d = buildSmoothCurve(coord, next, idx);
                    const lvl = worldLevels[idx];
                    const cleared = lvl ? (starsByShift[lvl.levelNumber] || 0) > 0 : false;
                    return (
                      <g key={`road-seg-${idx}`}>
                        <path
                          d={d}
                          fill="none"
                          stroke={cleared && activeWorldUnlocked ? '#2E856E' : '#C8B28E'}
                          strokeWidth="7"
                          strokeDasharray={cleared && activeWorldUnlocked ? 'none' : '11 10'}
                          strokeLinecap="round"
                        />
                        {cleared && activeWorldUnlocked && (
                          <path
                            d={d}
                            fill="none"
                            stroke="#F7BA55"
                            strokeWidth="2.5"
                            strokeDasharray="6 14"
                            strokeLinecap="round"
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>

                {worldLevels.map((lvl, idx) => {
                  const coord = DESKTOP_MAP_COORDS[idx];
                  if (!coord) return null;
                  const earnedStars = starsByShift[lvl.levelNumber] || 0;
                  const isSelected = inspectedLevel?.levelNumber === lvl.levelNumber;
                  const isCurrentFrontier = lvl.levelNumber === currentLevelNumber;
                  const isBoss = lvl.type === 'Boss';
                  const shortTitle = lvl.title
                    .replace(/^Shift \d+ · /, '')
                    .replace(/^(Boss|Rush|Mini-Note|Word Shift):?\s*/i, '');

                  return (
                    <div
                      key={lvl.levelNumber}
                      style={{
                        left: `${(coord.x / 1000) * 100}%`,
                        top: `${(coord.y / 420) * 100}%`,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10"
                    >
                      {isCurrentFrontier && activeWorldUnlocked && (
                        <div className="absolute -top-11 pointer-events-none animate-voxel-bob">
                          <svg viewBox="-20 -30 40 42" className="w-10 h-10 drop-shadow">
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
                          setSelectedNodeShift(lvl.levelNumber);
                        }}
                        className={`relative flex flex-col items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F7BA55] active:translate-y-[4px] ${
                          isBoss ? 'w-[74px] h-[74px] rounded-[24px]' : 'w-[62px] h-[62px] rounded-full'
                        } ${
                          !activeWorldUnlocked
                            ? 'bg-gradient-to-b from-[#EDE4D3] to-[#D9CCB5] text-[#7C6A52] shadow-[0_6px_0_#A69478,0_10px_14px_rgba(42,24,36,0.16)] active:shadow-[0_2px_0_#A69478]'
                            : isSelected
                            ? 'bg-gradient-to-b from-[#3EA68C] to-[#246E5A] text-white scale-110 shadow-[0_6px_0_#134035,0_0_0_5px_rgba(247,186,85,0.65),0_12px_18px_rgba(23,71,59,0.35)] active:shadow-[0_2px_0_#134035]'
                            : earnedStars > 0
                            ? 'bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#E59835] text-[#2A1824] hover:scale-105 shadow-[0_6px_0_#9A571A,0_10px_14px_rgba(42,24,36,0.2)] active:shadow-[0_2px_0_#9A571A]'
                            : 'bg-gradient-to-b from-[#FFFFFF] to-[#F3E8D4] text-[#2A1824] hover:scale-105 shadow-[0_6px_0_#B79F79,0_10px_14px_rgba(42,24,36,0.18)] active:shadow-[0_2px_0_#B79F79]'
                        }`}
                        aria-label={`Shift ${lvl.levelNumber}: ${shortTitle}`}
                      >
                        <div className="opacity-90">
                          {renderNodeIcon(lvl.type, !activeWorldUnlocked)}
                        </div>
                        <span className="font-mono font-extrabold text-sm leading-none mt-0.5 tabular-nums">
                          {lvl.levelNumber}
                        </span>
                      </button>

                      <div className="mt-2 flex items-center gap-0.5 bg-[#FFFDF7] px-2 py-0.5 rounded-full shadow-[0_3px_0_#DFD1B8]">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${
                              earnedStars >= s
                                ? 'fill-[#F7BA55] text-[#D97706]'
                                : 'text-[#D5C3A6]'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="mt-1 text-[11px] font-display font-bold text-[#3D2432] bg-[#FFFDF7]/95 px-2 py-0.5 rounded-md shadow-[0_2px_0_#E7D8BE] max-w-[120px] truncate whitespace-nowrap">
                        {shortTitle}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Selected Shift Inspector Dock */}
              <div className="px-7 py-5 bg-[#F5ECDB] border-t-2 border-dashed border-[#DFCEB2] flex flex-wrap items-center justify-between gap-5">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono font-bold text-[#694656]">
                    <span>
                      World {inspectedLevel.sector} · Shift {inspectedLevel.levelNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    {renderShiftTypeLabel(inspectedLevel.type)}
                    <span aria-hidden="true">·</span>
                    <span>
                      ~{inspectedProfile.estimatedMinGuests}–{inspectedProfile.estimatedMaxGuests} Tables ·{' '}
                      {inspectedSmallTables > 0 ? `${inspectedSmallTables}×2p` : ''}
                      {inspectedSmallTables > 0 && inspectedBigTables > 0 ? ' + ' : ''}
                      {inspectedBigTables > 0 ? `${inspectedBigTables}×4p` : ''}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-2xl font-display font-bold text-[#2A1824]">
                      {inspectedLevel.title.replace(/^Shift \d+ · /, '')}
                    </h3>
                    {expertShifts.includes(inspectedLevel.levelNumber) && (
                      <span className="inline-flex items-center gap-1 text-xs font-display font-bold text-[#B45309]">
                        <Trophy className="w-4 h-4 text-[#D97706]" /> Expert Cleared
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[#5E3E4D]">{inspectedLevel.subtitle}</p>
                  <div className="text-xs font-mono font-bold text-[#694656] flex flex-wrap items-center gap-2 tabular-nums">
                    <span>Goal: {inspectedProfile.goalScore.toLocaleString()}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#B45309]">
                      Expert: {inspectedProfile.expertScore.toLocaleString()}
                    </span>
                    {(bestScoresByShift[inspectedLevel.levelNumber] || 0) > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#2E856E]">
                          Best: {bestScoresByShift[inspectedLevel.levelNumber].toLocaleString()}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {activeWorldUnlocked ? (
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="flex items-center gap-1.5 bg-[#E8DBC5] p-1.5 rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.14)]">
                      {([1, 2, 3] as StarDifficulty[]).map((diff) => {
                        const earned = (starsByShift[inspectedLevel.levelNumber] || 0) >= diff;
                        const isSel = chosenDifficulty === diff;
                        return (
                          <button
                            key={diff}
                            type="button"
                            onClick={() => {
                              soundFX.playUiClick();
                              setChosenDifficulty(diff);
                            }}
                            className={`px-3 py-2 rounded-xl font-display font-bold text-sm whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 ${
                              isSel
                                ? 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_3px_0_#24131D,inset_0_1px_0_rgba(255,255,255,0.16)]'
                                : 'text-[#3D2432] hover:bg-[#DFCEB2]'
                            }`}
                          >
                            <span>{diff}★</span>
                            {earned && (
                              <Star className="w-3.5 h-3.5 fill-[#F7BA55] text-[#B45309]" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiNode();
                        onSelectLevel(inspectedLevel, chosenDifficulty);
                      }}
                      className="px-6 py-3 rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-base shadow-[0_5px_0_#17473B,inset_0_2px_0_rgba(255,255,255,0.35)] active:shadow-[0_2px_0_#17473B] active:translate-y-[3px] transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <Play className="w-5 h-5 fill-current" />
                      <span>Start Shift {inspectedLevel.levelNumber}</span>
                    </button>
                  </div>
                ) : (
                  <div className="px-5 py-3 rounded-2xl bg-gradient-to-b from-[#FCE8EC] to-[#F7CCD5] shadow-[0_4px_0_#CF8A97] text-rose-950 font-display font-bold text-sm flex items-center gap-2 shrink-0">
                    <Lock className="w-4 h-4 text-rose-700 shrink-0" />
                    <span>
                      Earn {activeWorldMeta.requiredTotalStars - totalStars} more ★ in earlier Worlds
                    </span>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
