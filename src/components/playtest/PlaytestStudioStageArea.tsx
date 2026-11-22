import React from 'react';
import { soundFX } from '../../utils/sound';
import { ShiftProvider, buildShiftContextValueFromController } from '../../state/shift/ShiftProvider';
import { usePlaytestSandbox } from '../../hooks/usePlaytestSandbox';
import { LegacyAwareFloorRenderer } from '../floor/LegacyAwareFloorRenderer';
import {
  buildPlaytestFloorProps,
  buildPlaytestLegacyExtras,
  PlaytestFloorBuildArgs,
  toLegacyRendererMode,
} from './buildPlaytestFloorProps';
import type { StudioRenderer } from '../diorama2d/viewer/dioramaViewerFixtures';
import type { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import { PowerOutageOverlay } from '../PowerOutageOverlay';
import { ElectricityWiringModal } from '../ElectricityWiringModal';
import { OrderTicketDrawer } from '../OrderTicketDrawer';

const NOOP = () => {};

export interface PlaytestStudioStageAreaProps {
  renderer: StudioRenderer;
  floorBuildArgs: PlaytestFloorBuildArgs;
  currentTheme: Diorama2DThemeSpec;
  stageInWorld: number;
  isExperimental: boolean;
  blackoutBg: boolean;
  customBgUrl: string | null;
  isAiCaptureActive: boolean;
  isTableEditorActive: boolean;
  aiShowLabels: boolean;
  ptShiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  ptScore: number;
  ptTips: number;
  setPtScore: React.Dispatch<React.SetStateAction<number>>;
  setPtTips: React.Dispatch<React.SetStateAction<number>>;
  sandbox: ReturnType<typeof usePlaytestSandbox>;
  onSvgElementRef: (el: SVGSVGElement | null) => void;
}

/**
 * Renders the Playtest Studio floor canvas wrapped in `<ShiftProvider>` plus interactive
 * power-outage, wiring, and order-ticket overlays without bloating `PlaytestStudioView.tsx`.
 */
export const PlaytestStudioStageArea: React.FC<PlaytestStudioStageAreaProps> = ({
  renderer,
  floorBuildArgs,
  currentTheme,
  stageInWorld,
  isExperimental,
  blackoutBg,
  customBgUrl,
  isAiCaptureActive,
  isTableEditorActive,
  aiShowLabels,
  ptShiftStatus,
  ptScore,
  ptTips,
  setPtScore,
  setPtTips,
  sandbox,
  onSvgElementRef,
}) => {
  const commonPlaytestFloorProps = buildPlaytestFloorProps(floorBuildArgs);
  const { floorController, ticketController, upgradeEffects, progressSnapshot, playtestLevelConfig } =
    sandbox;
  const {
    floorState,
    floorStateRef,
    commitFloorState,
    selectedSlotIndex,
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
    isWiringModalOpen,
    setIsWiringModalOpen,
    panelAnchor,
    activeParty,
    activeMenuSource,
    activeTicketQuestion,
    isMenuOpen,
  } = floorController;

  const shiftContextValue = buildShiftContextValueFromController(
    floorController,
    upgradeEffects.drinkCooldownSec
  );

  return (
    <ShiftProvider value={shiftContextValue}>
      <main className="fixed inset-0 w-full h-[100dvh] overflow-hidden touch-none flex items-center justify-center">
        <LegacyAwareFloorRenderer
          mode={toLegacyRendererMode(renderer)}
          floorProps={commonPlaytestFloorProps}
          legacyExtras={buildPlaytestLegacyExtras({
            currentTheme,
            stageInWorld,
            isExperimental,
            blackoutBg,
            customBgUrl,
            isAiCaptureActive,
            aiShowLabels,
            onSvgElementRef,
          })}
        />

        {!isAiCaptureActive && !isTableEditorActive && (
          <PowerOutageOverlay
            active={floorState.electricityOutage && ptShiftStatus === 'PLAYING'}
            wiringModalOpen={isWiringModalOpen}
            panelAnchor={panelAnchor}
          />
        )}

        {!isAiCaptureActive &&
          !isTableEditorActive &&
          isWiringModalOpen &&
          floorState.electricityOutage &&
          ptShiftStatus === 'PLAYING' && (
            <ElectricityWiringModal
              levelNumber={playtestLevelConfig.levelNumber}
              discoveredWordIds={progressSnapshot.discoveredWordIds}
              onSolved={() => {
                soundFX.playPowerRestore();
                const prev = floorStateRef.current;
                commitFloorState({ ...prev, electricityOutage: false });
                setPtScore((s) => s + Math.floor(75 / 6));
                setPtTips((t) => t + Math.floor((12 * upgradeEffects.tipMultiplier) / 6));
                setIsWiringModalOpen(false);
              }}
              onClose={() => setIsWiringModalOpen(false)}
            />
          )}

        {!isAiCaptureActive && !isTableEditorActive && (
          <OrderTicketDrawer
            isMenuOpen={isMenuOpen}
            isPenaltyLocked={ticketController.isPenaltyLocked}
            activeTicketQuestion={activeTicketQuestion}
            activeMenuSource={activeMenuSource}
            activeParty={activeParty}
            selectedSlotIndex={selectedSlotIndex}
            activePhoneCall={floorState.activePhoneCall}
            feedbackBanner={ticketController.feedbackBanner}
            score={ptScore}
            tipsBalance={ptTips}
            showCluelessConfirm={ticketController.showCluelessConfirm}
            setShowCluelessConfirm={ticketController.setShowCluelessConfirm}
            discoveredWordIds={progressSnapshot.discoveredWordIds}
            currentShiftNewWordIds={[]}
            suppressedHintWordIds={[]}
            disableInlineHints={false}
            disableEnglishPromptHints={false}
            isAlmanacDrill={false}
            hideNounGenderHints={false}
            shiftHasNewMaterial={false}
            clozeInput={ticketController.clozeInput}
            setClozeInput={ticketController.setClozeInput}
            clozeInputRef={ticketController.clozeInputRef}
            selectedScrambleIndices={ticketController.selectedScrambleIndices}
            setSelectedScrambleIndices={ticketController.setSelectedScrambleIndices}
            activeBlankIdx={ticketController.activeBlankIdx}
            filledBlanks={ticketController.filledBlanks}
            pressedChoiceIdx={ticketController.pressedChoiceIdx}
            onCloseMenu={() => {
              soundFX.playMenuClose();
              setSelectedSlotIndex(null);
              setIsPhoneMenuOpen(false);
            }}
            onOpenShiftGuide={NOOP}
            onRevealWrongAnswer={ticketController.handleRevealWrongAnswer}
            onConfirmCluelessReveal={ticketController.handleCluelessReveal}
            onAnswerSubmit={ticketController.handleAnswerSubmit}
            onInsertAccent={ticketController.handleInsertAccent}
            onPlayTileTap={() => soundFX.playUiClick()}
          />
        )}
      </main>
    </ShiftProvider>
  );
};
