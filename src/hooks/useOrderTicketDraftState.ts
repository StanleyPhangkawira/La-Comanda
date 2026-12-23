import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { TicketQuestion } from '../types/game';

export interface UseOrderTicketDraftStateArgs {
  isMenuOpen: boolean;
  isPenaltyLocked: boolean;
  activeTicketQuestion: TicketQuestion | null;
  selectedSlotIndex: number | null;
  activeMenuSource: 'TABLE' | 'PHONE' | null;
  draftResetNonce?: number;
  clozeRefocusNonce?: number;
  isRevealed?: boolean;
}

/**
 * Local draft input state for `OrderTicketDrawer` (Cloze text, Scramble token order,
 * choice press flash, and clueless-confirm toggle). Isolating this state inside the
 * drawer prevents every keystroke or tile tap from re-rendering `App`, `PlayingShiftStage`,
 * `ShiftHudConsole`, or the 3D/SVG floor!
 */
export function useOrderTicketDraftState({
  isMenuOpen,
  isPenaltyLocked,
  activeTicketQuestion,
  selectedSlotIndex,
  activeMenuSource,
  draftResetNonce = 0,
  clozeRefocusNonce = 0,
  isRevealed = false,
}: UseOrderTicketDraftStateArgs) {
  const [clozeInput, setClozeInput] = useState<string>('');
  const [selectedScrambleIndices, setSelectedScrambleIndices] = useState<number[]>([]);
  const [pressedChoiceIdx, setPressedChoiceIdx] = useState<number | null>(null);
  const [showCluelessConfirm, setShowCluelessConfirm] = useState<boolean>(false);
  const clozeInputRef = useRef<HTMLInputElement | null>(null);
  const clozeInputValueRef = useRef<string>('');
  clozeInputValueRef.current = clozeInput;
  const pressTimerRef = useRef<number | null>(null);
  const focusTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  // Reset local draft whenever ticket, table/phone selection, or controller resetNonce changes
  const questionId = activeTicketQuestion?.id ?? null;
  const inputMode = activeTicketQuestion?.inputMode ?? null;
  useEffect(() => {
    clearTimers();
    setClozeInput('');
    setSelectedScrambleIndices([]);
    setPressedChoiceIdx(null);
    setShowCluelessConfirm(false);
    if (inputMode === 'CLOZE' && isMenuOpen) {
      focusTimerRef.current = window.setTimeout(() => {
        focusTimerRef.current = null;
        clozeInputRef.current?.focus({ preventScroll: true });
      }, 60);
    }
  }, [selectedSlotIndex, activeMenuSource, questionId, inputMode, isMenuOpen, draftResetNonce, clearTimers]);

  // Dismiss clueless confirm automatically if answer was revealed
  useEffect(() => {
    if (isRevealed) setShowCluelessConfirm(false);
  }, [isRevealed]);

  // Re-focus & select Cloze input after a wrong-answer penalty unlock
  useEffect(() => {
    if (clozeRefocusNonce <= 0 || inputMode !== 'CLOZE' || !isMenuOpen || isPenaltyLocked) return;
    if (focusTimerRef.current !== null) window.clearTimeout(focusTimerRef.current);
    focusTimerRef.current = window.setTimeout(() => {
      focusTimerRef.current = null;
      clozeInputRef.current?.focus({ preventScroll: true });
      clozeInputRef.current?.select();
    }, 20);
  }, [clozeRefocusNonce, inputMode, isMenuOpen, isPenaltyLocked]);

  // Listen for keyboard shortcut choice-press visual flash dispatched by useOrderTicketKeyboard
  const triggerChoicePressFlash = useCallback((choiceIdx: number) => {
    setPressedChoiceIdx(choiceIdx);
    if (pressTimerRef.current !== null) window.clearTimeout(pressTimerRef.current);
    pressTimerRef.current = window.setTimeout(() => {
      pressTimerRef.current = null;
      setPressedChoiceIdx(null);
    }, 150);
  }, []);

  useEffect(() => {
    const onChoiceFlash = (ev: Event) => {
      const idx = (ev as CustomEvent<number>).detail;
      if (typeof idx === 'number') triggerChoicePressFlash(idx);
    };
    window.addEventListener('la-comanda-ticket-choice-flash', onChoiceFlash);
    return () => window.removeEventListener('la-comanda-ticket-choice-flash', onChoiceFlash);
  }, [triggerChoicePressFlash]);

  const handleInsertAccent = useCallback(
    (char: string) => {
      const inputEl = clozeInputRef.current;
      if (inputMode !== 'CLOZE' || !inputEl) {
        setClozeInput((prev) => prev + char);
        inputEl?.focus({ preventScroll: true });
        return;
      }
      const cur = clozeInputValueRef.current;
      const start = inputEl.selectionStart ?? cur.length;
      const end = inputEl.selectionEnd ?? cur.length;
      const nextVal = cur.slice(0, start) + char + cur.slice(end);
      setClozeInput(nextVal);
      window.setTimeout(() => {
        inputEl.focus({ preventScroll: true });
        inputEl.setSelectionRange(start + char.length, start + char.length);
      }, 10);
    },
    [inputMode]
  );

  return {
    clozeInput,
    setClozeInput,
    clozeInputRef,
    selectedScrambleIndices,
    setSelectedScrambleIndices,
    pressedChoiceIdx,
    triggerChoicePressFlash,
    showCluelessConfirm,
    setShowCluelessConfirm,
    handleInsertAccent,
  };
}
