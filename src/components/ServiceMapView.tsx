import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { GameArtIcon } from '../utils/customGameAssets';
import { useActiveCourse } from '../courses/activeCourse';
import {
  getCourseCampaignLevels,
  getCourseWorlds,
  useCourseBundleVersion,
} from '../courses/courseRegistry';
import { CampaignTour, LEVELS_PER_WORLD } from '../data/curriculum/worldScale';
import {
  getRequiredStarsForWorldTour,
  getTotalStars,
  isWorldTourUnlocked,
  setOpeningCapitalActive,
} from '../utils/progressStorage';
import { LevelConfig, PlayerProgressState, StarDifficulty } from '../types/game';
import { QuestsModal } from './QuestsModal';
import { soundFX } from '../utils/sound';
import {
  buildWorldActChunks,
  getNodeMilestoneKind,
  resolveWorldForCampaignLevel,
} from './map/serviceMapCoords';
import { ServiceMapActPills, ServiceMapWorldTabs } from './map/ServiceMapWorldTabs';
import { ServiceMapRoad } from './map/ServiceMapRoad';
import { getWorldMapSurfaceStyle } from './map/ServiceMapWorldBackdropSVG';
import { ServiceMapDock } from './map/ServiceMapDock';

interface ServiceMapViewProps {
  starsByShift: Record<number, StarDifficulty>;
  tips: number;
  progress: PlayerProgressState;
  onUpdateProgress: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
  bestScoresByShift: Record<number, number>;
  expertShifts: number[];
  currentLevelNumber: number;
  preferredDifficulty: StarDifficulty;
  unlockAllLevels?: boolean;
  onSelectLevel: (level: LevelConfig, difficulty: StarDifficulty) => void;
  onBack: () => void;
}

/**
 * Unified Fullscreen Horizontal-Scroll Service Map (reused across both Mobile and Desktop).
 * Each World splits into Part 1 (1–16, Tour 1) and Part 2 (17–32, Tour 2, star-unlockable).
 */
export const ServiceMapView: React.FC<ServiceMapViewProps> = ({
  starsByShift,
  tips,
  progress,
  onUpdateProgress,
  bestScoresByShift,
  expertShifts,
  currentLevelNumber,
  preferredDifficulty,
  unlockAllLevels = false,
  onSelectLevel,
  onBack,
}) => {
  const [activeCourse] = useActiveCourse();
  const bundleVersion = useCourseBundleVersion();
  const courseLevels = useMemo(
    () => getCourseCampaignLevels(activeCourse),
    [activeCourse, bundleVersion]
  );
  const courseWorlds = useMemo(
    () => getCourseWorlds(activeCourse),
    [activeCourse, bundleVersion]
  );
  const initialWorld = resolveWorldForCampaignLevel(currentLevelNumber, courseLevels);
  const [selectedSector, setSelectedSector] = useState<number>(initialWorld);
  const [selectedNodeShift, setSelectedNodeShift] = useState<number>(currentLevelNumber);
  const [selectedActIndex, setSelectedActIndex] = useState<number>(0);
  const [chosenDifficulty, setChosenDifficulty] = useState<StarDifficulty>(preferredDifficulty);
  const [isQuestsOpen, setIsQuestsOpen] = useState(false);

  const readyQuestCount =
    progress.quests.cycling.filter((q) => !q.claimed && q.progress >= q.target).length +
    progress.quests.daily.filter((q) => !q.claimed && q.progress >= q.target).length +
    (progress.quests.weekly && !progress.quests.weekly.claimed && progress.quests.weekly.progress >= progress.quests.weekly.target ? 1 : 0);
  const openingCapOwned = progress.boosters.opening_capital || 0;

  const totalStars = getTotalStars(starsByShift);
  const maxStars = courseLevels.length * 3;

  const levelsByWorld = useMemo(() => {
    const grouped: Record<number, LevelConfig[]> = {};
    for (const lvl of courseLevels) {
      if (!grouped[lvl.sector]) grouped[lvl.sector] = [];
      grouped[lvl.sector].push(lvl);
    }
    return grouped;
  }, [courseLevels]);

  const worldLevels = useMemo(
    () => levelsByWorld[selectedSector] || [],
    [levelsByWorld, selectedSector]
  );

  const worldActs = useMemo(() => buildWorldActChunks(worldLevels), [worldLevels]);

  const starsByWorld = useMemo(() => {
    const map: Record<number, { earned: number; max: number }> = {};
    for (const w of courseWorlds) {
      const lvls = levelsByWorld[w.worldNumber] || [];
      const earned = lvls.reduce((acc, l) => acc + (starsByShift[l.levelNumber] || 0), 0);
      const max = (lvls.length > 0 ? lvls.length : LEVELS_PER_WORLD) * 3;
      map[w.worldNumber] = { earned, max };
    }
    return map;
  }, [courseWorlds, levelsByWorld, starsByShift]);

  const unlockedByWorld = useMemo(() => {
    const map: Record<number, boolean> = {};
    for (const w of courseWorlds) {
      map[w.worldNumber] = unlockAllLevels || isWorldTourUnlocked(w.worldNumber, 1, starsByShift);
    }
    return map;
  }, [courseWorlds, unlockAllLevels, starsByShift]);

  const nodeRefs = useRef<Record<number, HTMLDivElement | null>>({});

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
    const el = nodeRefs.current[selectedNodeShift];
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

  const activeWorldMeta = courseWorlds.find((w) => w.worldNumber === selectedSector) || courseWorlds[0];
  const worldSurfaceStyle = getWorldMapSurfaceStyle(activeWorldMeta.worldNumber);
  const activeWorldStats = starsByWorld[activeWorldMeta.worldNumber] || {
    earned: 0,
    max: Math.max(1, worldLevels.length) * 3,
  };

  const safeActIndex = Math.min(Math.max(0, selectedActIndex), Math.max(0, worldActs.length - 1));
  const activeAct = worldActs[safeActIndex];
  const activeTour: CampaignTour = safeActIndex === 0 ? 1 : 2;

  const partUnlocked = useMemo(
    () =>
      worldActs.map((_, idx) => {
        const tour: CampaignTour = idx === 0 ? 1 : 2;
        return unlockAllLevels || isWorldTourUnlocked(activeWorldMeta.worldNumber, tour, starsByShift);
      }),
    [worldActs, unlockAllLevels, activeWorldMeta.worldNumber, starsByShift]
  );

  const activePartUnlocked = partUnlocked[safeActIndex] ?? Boolean(unlockedByWorld[activeWorldMeta.worldNumber]);
  const requiredStarsForActivePart = getRequiredStarsForWorldTour(activeWorldMeta.worldNumber, activeTour);

  const inspectedLevel =
    worldLevels.find((l) => l.levelNumber === selectedNodeShift) ||
    worldLevels[0] ||
    courseLevels[0];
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
      {/* UNIFIED FULLSCREEN HORIZONTAL-SCROLL SERVICE MAP (Mobile + Desktop) */}
      <div
        className="relative w-full h-[100dvh] overflow-hidden transition-colors duration-500"
        style={{ background: worldSurfaceStyle.viewportBg }}
      >
        {activeAct && (
          <ServiceMapRoad
            variant="mobile"
            activeWorldMeta={activeWorldMeta}
            activeWorldUnlocked={activePartUnlocked}
            activeAct={activeAct}
            totalWorldLevels={worldLevels.length}
            totalActs={worldActs.length}
            selectedActIndex={safeActIndex}
            selectedShiftNumber={inspectedLevel.levelNumber}
            currentLevelNumber={currentLevelNumber}
            starsByShift={starsByShift}
            onSelectShift={setSelectedNodeShift}
            onSelectAct={handleSelectAct}
            nodeRefs={nodeRefs}
          />
        )}

        {/* Floating Top HUD Overlay */}
        <header className="absolute top-2 desktop:top-3 inset-x-2.5 desktop:inset-x-5 z-20 flex flex-col gap-1.5 desktop:gap-2 pointer-events-none">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiBack();
                onBack();
              }}
              className="pointer-events-auto px-3 desktop:px-4 py-1.5 desktop:py-2 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] hover:from-[#FDE68A] hover:to-[#F7BA55] text-[#2A1824] font-display font-bold text-xs desktop:text-sm shadow-[0_3px_0_#24131D] active:translate-y-[2px] flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 stroke-[2.5]" />
              <span>Menu</span>
            </button>

            <div className="pointer-events-auto flex items-center gap-1 bg-[#2A1824]/92 backdrop-blur-xs px-1.5 desktop:px-2.5 py-1 desktop:py-1.5 rounded-xl shadow-[0_3px_0_#1A0D14] min-w-0">
              <button
                type="button"
                disabled={selectedSector <= 1}
                onClick={() => {
                  soundFX.playUiClick();
                  setSelectedSector((s) => Math.max(1, s - 1));
                }}
                aria-label="Previous World"
                className="w-6 h-6 desktop:w-7 desktop:h-7 rounded-lg bg-[#492C3C] hover:bg-[#5E3A4E] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 desktop:w-4 desktop:h-4" />
              </button>
              <span className="font-display font-bold text-xs desktop:text-sm text-[#FDE68A] px-1.5 desktop:px-2 truncate">
                {activeWorldMeta.title}
              </span>
              <button
                type="button"
                disabled={selectedSector >= courseWorlds.length}
                onClick={() => {
                  soundFX.playUiClick();
                  setSelectedSector((s) => Math.min(courseWorlds.length, s + 1));
                }}
                aria-label="Next World"
                className="w-6 h-6 desktop:w-7 desktop:h-7 rounded-lg bg-[#492C3C] hover:bg-[#5E3A4E] disabled:opacity-35 text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5 desktop:w-4 desktop:h-4" />
              </button>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
              {openingCapOwned > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onUpdateProgress((p) => setOpeningCapitalActive(p, !p.activeOpeningCapital));
                  }}
                  className={`px-2 py-1.5 rounded-xl font-display font-bold text-[10px] desktop:text-xs shadow-[0_3px_0_#1A0D14] flex items-center gap-1 cursor-pointer transition-all ${
                    progress.activeOpeningCapital
                      ? 'bg-[#10B981] text-white'
                      : 'bg-[#2A1824]/92 text-[#A7F3D0]'
                  }`}
                  title={`Opening Capital (+$250 start cash · ${openingCapOwned} owned)`}
                >
                  <GameArtIcon name="coin" className="w-3.5 h-3.5" />
                  <span>+$250</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setIsQuestsOpen(true);
                }}
                className="relative px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white font-mono font-bold text-[11px] desktop:text-xs shadow-[0_3px_0_#075985] flex items-center gap-1 cursor-pointer"
                title="Quests & Diamonds"
              >
                <GameArtIcon name="diamond" className="w-4 h-4" />
                <span>{progress.diamonds}</span>
                {readyQuestCount > 0 && (
                  <span className="w-2 h-2 rounded-full bg-[#34D399] ring-1 ring-white" />
                )}
              </button>

              <div className="px-2.5 desktop:px-3.5 py-1.5 desktop:py-2 rounded-xl bg-[#2A1824]/92 backdrop-blur-xs text-[#FDE68A] font-mono font-bold text-[11px] desktop:text-xs shadow-[0_3px_0_#1A0D14] flex items-center gap-1.5 shrink-0 tabular-nums">
                <GameArtIcon name="star" className="w-3.5 h-3.5 desktop:w-4 desktop:h-4" />
                <span>
                  {totalStars}/{maxStars}
                </span>
                <span className="hidden desktop:inline text-[#E8D8C0]/80">
                  · {tips.toLocaleString()} Tips
                </span>
              </div>
            </div>
          </div>

          {/* Desktop Quick World Strip (W1..W12) */}
          <div className="hidden desktop:block pointer-events-auto">
            <ServiceMapWorldTabs
              worlds={courseWorlds}
              selectedSector={selectedSector}
              starsByWorld={starsByWorld}
              unlockedByWorld={unlockedByWorld}
              onSelectSector={setSelectedSector}
            />
          </div>

          {/* Part 1 (1–16) & Part 2 (17–32) Tour Switcher */}
          <ServiceMapActPills
            acts={worldActs}
            selectedActIndex={safeActIndex}
            starsByShift={starsByShift}
            currentLevelNumber={currentLevelNumber}
            variant="mobile"
            partUnlocked={partUnlocked}
            onSelectAct={handleSelectAct}
          />
        </header>

        <ServiceMapDock
          variant="mobile"
          inspectedLevel={inspectedLevel}
          milestone={inspectedMilestone}
          actNumber={inspectedActNumber}
          activeWorldMeta={activeWorldMeta}
          activeWorldUnlocked={activePartUnlocked}
          requiredStarsForPart={requiredStarsForActivePart}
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

      <QuestsModal
        isOpen={isQuestsOpen}
        progress={progress}
        onUpdateProgress={onUpdateProgress}
        onClose={() => setIsQuestsOpen(false)}
      />
    </div>
  );
};
