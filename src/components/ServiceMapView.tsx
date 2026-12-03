import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Lock, Star } from 'lucide-react';
import { CAMPAIGN_LEVELS, WORLDS } from '../data/curriculum';
import { LEVELS_PER_WORLD } from '../data/curriculum/worldScale';
import { getTotalStars, isWorldUnlocked } from '../utils/progressStorage';
import { LevelConfig, StarDifficulty } from '../types/game';
import { soundFX } from '../utils/sound';
import {
  buildWorldActChunks,
  getNodeMilestoneKind,
  resolveWorldForCampaignLevel,
} from './map/serviceMapCoords';
import { ServiceMapActPills, ServiceMapWorldTabs } from './map/ServiceMapWorldTabs';
import { ServiceMapRoad } from './map/ServiceMapRoad';
import { ServiceMapDock } from './map/ServiceMapDock';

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
  const initialWorld = resolveWorldForCampaignLevel(currentLevelNumber, CAMPAIGN_LEVELS);
  const [selectedSector, setSelectedSector] = useState<number>(initialWorld);
  const [selectedNodeShift, setSelectedNodeShift] = useState<number>(currentLevelNumber);
  const [selectedActIndex, setSelectedActIndex] = useState<number>(0);
  const [chosenDifficulty, setChosenDifficulty] = useState<StarDifficulty>(preferredDifficulty);

  const totalStars = getTotalStars(starsByShift);
  const maxStars = CAMPAIGN_LEVELS.length * 3;

  const levelsByWorld = useMemo(() => {
    const grouped: Record<number, LevelConfig[]> = {};
    for (const lvl of CAMPAIGN_LEVELS) {
      if (!grouped[lvl.sector]) grouped[lvl.sector] = [];
      grouped[lvl.sector].push(lvl);
    }
    return grouped;
  }, []);

  const worldLevels = useMemo(
    () => levelsByWorld[selectedSector] || [],
    [levelsByWorld, selectedSector]
  );

  const worldActs = useMemo(() => buildWorldActChunks(worldLevels), [worldLevels]);

  const starsByWorld = useMemo(() => {
    const map: Record<number, { earned: number; max: number }> = {};
    for (const w of WORLDS) {
      const lvls = levelsByWorld[w.worldNumber] || [];
      const earned = lvls.reduce((acc, l) => acc + (starsByShift[l.levelNumber] || 0), 0);
      const max = (lvls.length > 0 ? lvls.length : LEVELS_PER_WORLD) * 3;
      map[w.worldNumber] = { earned, max };
    }
    return map;
  }, [levelsByWorld, starsByShift]);

  const unlockedByWorld = useMemo(() => {
    const map: Record<number, boolean> = {};
    for (const w of WORLDS) {
      map[w.worldNumber] = unlockAllLevels || isWorldUnlocked(w.worldNumber, starsByShift);
    }
    return map;
  }, [unlockAllLevels, starsByShift]);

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
    if (worldActs.length === 0) return;
    const foundActIdx = worldActs.findIndex((act) =>
      act.levels.some((l) => l.levelNumber === selectedNodeShift)
    );
    if (foundActIdx >= 0 && foundActIdx !== selectedActIndex) {
      setSelectedActIndex(foundActIdx);
    } else if (selectedActIndex >= worldActs.length) {
      setSelectedActIndex(0);
    }
  }, [worldActs, selectedNodeShift, selectedActIndex]);

  useEffect(() => {
    const el = mobileNodeRefs.current[selectedNodeShift];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedNodeShift, selectedSector, selectedActIndex]);

  const handleSelectAct = useCallback(
    (actIdx: number) => {
      const targetAct = worldActs[actIdx];
      if (!targetAct || targetAct.levels.length === 0) return;
      setSelectedActIndex(actIdx);
      const frontierInAct = targetAct.levels.find((l) => l.levelNumber === currentLevelNumber);
      const firstUnclearedInAct = targetAct.levels.find((l) => !(starsByShift[l.levelNumber] > 0));
      const targetLevel = frontierInAct || firstUnclearedInAct || targetAct.levels[0];
      setSelectedNodeShift(targetLevel.levelNumber);
    },
    [worldActs, currentLevelNumber, starsByShift]
  );

  const activeWorldMeta = WORLDS.find((w) => w.worldNumber === selectedSector) || WORLDS[0];
  const activeWorldUnlocked = Boolean(unlockedByWorld[activeWorldMeta.worldNumber]);
  const activeWorldStats = starsByWorld[activeWorldMeta.worldNumber] || {
    earned: 0,
    max: Math.max(1, worldLevels.length) * 3,
  };

  const safeActIndex = Math.min(Math.max(0, selectedActIndex), Math.max(0, worldActs.length - 1));
  const activeAct = worldActs[safeActIndex];

  const inspectedLevel =
    worldLevels.find((l) => l.levelNumber === selectedNodeShift) ||
    worldLevels[0] ||
    CAMPAIGN_LEVELS[0];
  const inspectedIndexInWorld = Math.max(
    0,
    worldLevels.findIndex((l) => l.levelNumber === inspectedLevel.levelNumber)
  );
  const inspectedMilestone = getNodeMilestoneKind(
    inspectedLevel,
    inspectedIndexInWorld,
    worldLevels.length
  );
  const inspectedActNumber = worldActs.length > 1 && activeAct ? activeAct.actNumber : null;

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#2A1824] text-[#FFFDF7] relative select-none">
      {/* ========================================================================
          MOBILE FULLSCREEN SERVICE MAP (100dvh scenic board + floating HUDs)
          ======================================================================== */}
      <div className="desktop:hidden relative w-full h-[100dvh] overflow-hidden bg-[#FBF4E6]">
        {activeAct && (
          <ServiceMapRoad
            variant="mobile"
            activeWorldMeta={activeWorldMeta}
            activeWorldUnlocked={activeWorldUnlocked}
            activeAct={activeAct}
            totalWorldLevels={worldLevels.length}
            totalActs={worldActs.length}
            selectedActIndex={safeActIndex}
            selectedShiftNumber={inspectedLevel.levelNumber}
            currentLevelNumber={currentLevelNumber}
            starsByShift={starsByShift}
            onSelectShift={setSelectedNodeShift}
            onSelectAct={handleSelectAct}
            nodeRefs={mobileNodeRefs}
          />
        )}

        {/* Floating Top HUD Overlay */}
        <header className="absolute top-2 inset-x-2.5 z-20 flex flex-col gap-1.5 pointer-events-none">
          <div className="flex items-center justify-between gap-2">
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
              <span>
                {totalStars}/{maxStars}
              </span>
            </div>
          </div>

          <ServiceMapActPills
            acts={worldActs}
            selectedActIndex={safeActIndex}
            starsByShift={starsByShift}
            currentLevelNumber={currentLevelNumber}
            variant="mobile"
            onSelectAct={handleSelectAct}
          />
        </header>

        <ServiceMapDock
          variant="mobile"
          inspectedLevel={inspectedLevel}
          milestone={inspectedMilestone}
          actNumber={inspectedActNumber}
          activeWorldMeta={activeWorldMeta}
          activeWorldUnlocked={activeWorldUnlocked}
          activeWorldStars={activeWorldStats.earned}
          activeWorldMaxStars={activeWorldStats.max}
          totalStars={totalStars}
          starsByShift={starsByShift}
          bestScoresByShift={bestScoresByShift}
          expertShifts={expertShifts}
          chosenDifficulty={chosenDifficulty}
          onChangeDifficulty={setChosenDifficulty}
          onPlayLevel={onSelectLevel}
        />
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

          <ServiceMapWorldTabs
            worlds={WORLDS}
            selectedSector={selectedSector}
            starsByWorld={starsByWorld}
            unlockedByWorld={unlockedByWorld}
            onSelectSector={setSelectedSector}
          />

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
                    {activeWorldStats.earned} / {activeWorldStats.max} ★ Earned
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

              <ServiceMapActPills
                acts={worldActs}
                selectedActIndex={safeActIndex}
                starsByShift={starsByShift}
                currentLevelNumber={currentLevelNumber}
                variant="desktop"
                onSelectAct={handleSelectAct}
              />

              {activeAct && (
                <ServiceMapRoad
                  variant="desktop"
                  activeWorldMeta={activeWorldMeta}
                  activeWorldUnlocked={activeWorldUnlocked}
                  activeAct={activeAct}
                  totalWorldLevels={worldLevels.length}
                  totalActs={worldActs.length}
                  selectedActIndex={safeActIndex}
                  selectedShiftNumber={inspectedLevel.levelNumber}
                  currentLevelNumber={currentLevelNumber}
                  starsByShift={starsByShift}
                  onSelectShift={setSelectedNodeShift}
                  onSelectAct={handleSelectAct}
                />
              )}

              <ServiceMapDock
                variant="desktop"
                inspectedLevel={inspectedLevel}
                milestone={inspectedMilestone}
                actNumber={inspectedActNumber}
                activeWorldMeta={activeWorldMeta}
                activeWorldUnlocked={activeWorldUnlocked}
                activeWorldStars={activeWorldStats.earned}
                activeWorldMaxStars={activeWorldStats.max}
                totalStars={totalStars}
                starsByShift={starsByShift}
                bestScoresByShift={bestScoresByShift}
                expertShifts={expertShifts}
                chosenDifficulty={chosenDifficulty}
                onChangeDifficulty={setChosenDifficulty}
                onPlayLevel={onSelectLevel}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
