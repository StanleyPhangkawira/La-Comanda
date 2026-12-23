import React, { useEffect } from 'react';
import { GameScreen, TicketQuestion } from '../types/game';
import { soundFX } from '../utils/sound';

export interface UseOrderTicketKeyboardParams {
  screen: GameScreen;
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  setShiftStatus: React.Dispatch<
    React.SetStateAction<'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER'>
  >;
  showServerIntro: boolean;
  setShowServerIntro: React.Dispatch<React.SetStateAction<boolean>>;
  isTutorialOpen: boolean;
  setIsTutorialOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isPreShiftTutorial: boolean;
  setIsPreShiftTutorial: React.Dispatch<React.SetStateAction<boolean>>;
  shiftHasNewMaterial: boolean;
  isMenuOpen: boolean;
  activeTicketQuestion: TicketQuestion | null;
  activeBlankIdx: number;
  isPenaltyLocked: boolean;
  setSelectedSlotIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setIsPhoneMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  handleAnswerSubmit: (submittedAnswer: string, choiceIdx?: number) => void;
}

/**
 * Provides global keyboard shortcuts (1-4 / A-D / Esc / Enter) for order tickets and shift modals.
 */
export function useOrderTicketKeyboard({
  screen,
  shiftStatus,
  setShiftStatus,
  showServerIntro,
  setShowServerIntro,
  isTutorialOpen,
  setIsTutorialOpen,
  isPreShiftTutorial,
  setIsPreShiftTutorial,
  shiftHasNewMaterial,
  isMenuOpen,
  activeTicketQuestion,
  activeBlankIdx,
  isPenaltyLocked,
  setSelectedSlotIndex,
  setIsPhoneMenuOpen,
  handleAnswerSubmit,
}: UseOrderTicketKeyboardParams): void {

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'PLAYING') return;

      if (showServerIntro) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          soundFX.playUiClick();
          setShowServerIntro(false);
          if (shiftHasNewMaterial) {
            setIsPreShiftTutorial(true);
            setIsTutorialOpen(true);
          }
        }
        return;
      }

      if (isTutorialOpen) {
        if (e.key === 'Escape' || (e.key === 'Enter' && isPreShiftTutorial)) {
          e.preventDefault();
          setIsTutorialOpen(false);
        }
        return;
      }

      if (e.key === 'Escape') {
        if (isMenuOpen) {
          e.preventDefault();
          soundFX.playMenuClose();
          setSelectedSlotIndex(null);
          setIsPhoneMenuOpen(false);
          return;
        }
        if (shiftStatus === 'PLAYING' || shiftStatus === 'PAUSED') {
          e.preventDefault();
          setShiftStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
          return;
        }
      }

      if (shiftStatus !== 'PLAYING' || !activeTicketQuestion || isPenaltyLocked || !isMenuOpen) {
        return;
      }

      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      const keyUpper = e.key.toUpperCase();
      const choiceIdx =
        ['A', 'B', 'C', 'D'].indexOf(keyUpper) !== -1
          ? ['A', 'B', 'C', 'D'].indexOf(keyUpper)
          : ['1', '2', '3', '4'].indexOf(e.key);

      if (
        activeTicketQuestion.inputMode === 'BINARY_TOGGLE' ||
        activeTicketQuestion.inputMode === 'FOUR_CHOICE'
      ) {
        if (
          choiceIdx !== -1 &&
          activeTicketQuestion.choices &&
          activeTicketQuestion.choices[choiceIdx]
        ) {
          e.preventDefault();
          handleAnswerSubmit(activeTicketQuestion.choices[choiceIdx], choiceIdx);
        }
      } else if (
        activeTicketQuestion.inputMode === 'MESSAGE_CLOZE' &&
        activeTicketQuestion.messageBlanks?.[activeBlankIdx]
      ) {
        const blankChoices = activeTicketQuestion.messageBlanks[activeBlankIdx].choices;
        if (choiceIdx !== -1 && blankChoices[choiceIdx]) {
          e.preventDefault();
          handleAnswerSubmit(blankChoices[choiceIdx], choiceIdx);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    screen,
    shiftStatus,
    setShiftStatus,
    showServerIntro,
    setShowServerIntro,
    shiftHasNewMaterial,
    isTutorialOpen,
    setIsTutorialOpen,
    isPreShiftTutorial,
    setIsPreShiftTutorial,
    isMenuOpen,
    activeTicketQuestion,
    activeBlankIdx,
    isPenaltyLocked,
    handleAnswerSubmit,
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
  ]);
}
