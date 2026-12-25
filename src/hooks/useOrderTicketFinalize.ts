import React, { useCallback } from 'react';
import {
  extractCourseVocabItemsFromText,
  getCourseVocabById,
} from '../courses/courseRegistry';
import { createBadgeFloatingPopup } from '../engine/floatingPopups';
import {
  FloorSimState,
  SERVICE_BONUS_SECONDS,
} from '../engine/floorSimHelpers';
import { getTableBadgeCoords } from '../engine/shiftTicketHelpers';
import {
  ActivePhoneCall,
  CookingTicket,
  CustomerParty,
  PlayerProgressState,
  ShiftQuestEventDelta,
  TicketQuestion,
  VocabItem,
} from '../types/game';
import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
} from '../components/floor/floorCoords';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import {
  loadProgressState,
  persistWordSrsOutcomeToStorage,
  recordWordSrsOutcome,
} from '../utils/progressStorage';
import { soundFX } from '../utils/sound';

export interface UseOrderTicketFinalizeParams {
  roomSize: FloorRoomSize;
  customLayoutRef?: React.RefObject<CustomRoomLayout | null>;
  combo: number;
  setCombo: React.Dispatch<React.SetStateAction<number>>;
  setMaxCombo: React.Dispatch<React.SetStateAction<number>>;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  cookDurationSec: number;
  floorStateRef: React.MutableRefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState) => void;
  setSelectedSlotIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setIsPhoneMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  discoveredIdsRef: React.MutableRefObject<string[]>;
  onAddDiscoveredWords: (newIds: string[], newlyFound: VocabItem[]) => void;
  onRemoveWrongQuestion: (questionId: string) => void;
  onTriggerComboBurst?: (comboCount: number) => void;
  currentShiftNumber?: number;
  setProgress?: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
  onRecordWordSrs?: (
    wordIds: string[],
    currentShift: number,
    wasCorrectWithoutReveal: boolean
  ) => void;
  onEmitQuestEvents?: (delta: ShiftQuestEventDelta) => void;
}

/**
 * Finalizes accepted table and phone orders, awards points/combo, captures vocab,
 * updates per-word SRS records, and dispatches cooking tickets to the chef queue.
 */
export function useOrderTicketFinalize({
  roomSize,
  customLayoutRef,
  combo,
  setCombo,
  setMaxCombo,
  setScore,
  cookDurationSec,
  floorStateRef,
  commitFloorState,
  setSelectedSlotIndex,
  setIsPhoneMenuOpen,
  discoveredIdsRef,
  onAddDiscoveredWords,
  onRemoveWrongQuestion,
  onTriggerComboBurst,
  currentShiftNumber,
  setProgress,
  onRecordWordSrs,
  onEmitQuestEvents,
}: UseOrderTicketFinalizeParams) {
  const captureWordsFromQuestion = useCallback(
    (question: TicketQuestion) => {
      const courseVocabById = getCourseVocabById();
      const candidateMap = new Map<string, VocabItem>();
      for (const id of question.featuredWordIds || []) {
        const item = courseVocabById[id];
        if (item) candidateMap.set(item.id, item);
      }
      const maxCaptureShift =
        typeof currentShiftNumber === 'number' &&
        Number.isFinite(currentShiftNumber) &&
        currentShiftNumber >= 1
          ? Math.floor(currentShiftNumber)
          : Infinity;
      const textSources = [
        question.spanishPrompt,
        question.correctAnswer,
        ...(question.messageSegments || []),
      ];
      for (const src of textSources) {
        if (!src) continue;
        for (const item of extractCourseVocabItemsFromText(src)) {
          if (item.unlockShift <= maxCaptureShift) {
            candidateMap.set(item.id, item);
          }
        }
      }

      const currentSet = new Set(discoveredIdsRef.current);
      const newlyFound = Array.from(candidateMap.values()).filter(
        (item) => !currentSet.has(item.id)
      );
      if (newlyFound.length === 0) return;

      const newIds = newlyFound.map((i) => i.id);
      soundFX.playWordCapture();
      onAddDiscoveredWords(newIds, newlyFound);
    },
    [discoveredIdsRef, onAddDiscoveredWords]
  );

  const recordQuestionSrsOutcome = useCallback(
    (question: TicketQuestion, wasCorrectWithoutReveal: boolean) => {
      const featuredIds = (question.featuredWordIds || []).filter(
        (id): id is string => typeof id === 'string' && id.trim().length > 0
      );
      if (featuredIds.length === 0) return;

      const shiftNum =
        typeof currentShiftNumber === 'number' &&
        Number.isFinite(currentShiftNumber) &&
        currentShiftNumber >= 1
          ? Math.floor(currentShiftNumber)
          : loadProgressState().lastShiftNumber;

      if (onRecordWordSrs) {
        onRecordWordSrs(featuredIds, shiftNum, wasCorrectWithoutReveal);
      } else if (setProgress) {
        setProgress((prev) =>
          recordWordSrsOutcome(prev, featuredIds, shiftNum, wasCorrectWithoutReveal)
        );
      } else {
        persistWordSrsOutcomeToStorage(featuredIds, shiftNum, wasCorrectWithoutReveal);
      }
    },
    [currentShiftNumber, onRecordWordSrs, setProgress]
  );

  const finalizePartyOrder = useCallback(
    (question: TicketQuestion, targetSlotIdx: number, party: CustomerParty) => {
      soundFX.playOrderBell(combo);

      const prev = floorStateRef.current;
      const nextChainCount =
        prev.actionChain.type === 'ORDER' ? prev.actionChain.count + 1 : 1;
      const weightBonus = party.weightTier === 5 ? 1.65 : party.weightTier === 1 ? 0.85 : 1.0;
      const orderPoints = Math.floor(
        (110 * combo * weightBonus + (nextChainCount >= 2 ? 25 * nextChainCount : 0)) / 6
      );
      const dishPoints = Math.floor((130 * weightBonus) / 6);
      const baseDishTips = party.weightTier === 5 ? 36 : party.weightTier === 1 ? 18 : 26;

      if (nextChainCount >= 2) {
        soundFX.playActionChain(nextChainCount);
        onEmitQuestEvents?.({ chainsTriggered: 1 });
      }

      const nextCombo = Math.min(4, combo + 1);
      setScore((s) => s + orderPoints);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      if (nextCombo >= 2) {
        onTriggerComboBurst?.(nextCombo);
      }
      captureWordsFromQuestion(question);
      recordQuestionSrsOutcome(question, !party.hadWrongAnswer);

      if (party.isCritic && party.criticSourceWrongId && !party.hadWrongAnswer) {
        onRemoveWrongQuestion(party.criticSourceWrongId);
      }

      const ticket: CookingTicket = {
        id: `tkt_${party.id}_${Date.now().toString(36)}`,
        slotIndex: targetSlotIdx,
        tableNumber: targetSlotIdx + 1,
        partyId: party.id,
        partyNumber: party.partyNumber,
        dishName: question.dishName,
        colorId: party.colorId,
        archetype: party.archetype,
        dishSeed: party.partyNumber,
        remainingCookSec: cookDurationSec,
        totalCookSec: cookDurationSec,
        ready: false,
        pointsValue: dishPoints,
        tipsValue: baseDishTips,
      };

      const nextSlots = prev.slots.map((s) => {
        if (s.slotIndex !== targetSlotIdx || !s.party) return s;
        return {
          ...s,
          party: {
            ...s.party,
            orderStatus: 'COOKING' as const,
            secondsUntilHeartLoss: s.party.secondsUntilHeartLoss + SERVICE_BONUS_SECONDS,
          },
        };
      });

      const targetSlot = prev.slots.find((s) => s.slotIndex === targetSlotIdx);
      const badgePt = targetSlot ? getTableBadgeCoords(targetSlot) : { x: 720, y: 360 };
      const orderPopup = createBadgeFloatingPopup(
        badgePt.x,
        badgePt.y,
        'none',
        `+$${orderPoints}`,
        'green'
      );

      commitFloorState({
        ...prev,
        slots: nextSlots,
        floatingPopups: [...prev.floatingPopups, orderPopup],
        shiftCash: (prev.shiftCash ?? 0) + orderPoints,
        chef: {
          ...prev.chef,
          orderQueue: [...prev.chef.orderQueue, ticket],
        },
        actionChain: {
          type: 'ORDER',
          count: nextChainCount,
          visibleSec: nextChainCount >= 2 ? 1.85 : 0,
        },
      });

      setSelectedSlotIndex(null);
    },
    [
      combo,
      cookDurationSec,
      captureWordsFromQuestion,
      recordQuestionSrsOutcome,
      floorStateRef,
      commitFloorState,
      setSelectedSlotIndex,
      setScore,
      setCombo,
      setMaxCombo,
      onRemoveWrongQuestion,
      onTriggerComboBurst,
      onEmitQuestEvents,
    ]
  );

  const finalizePhoneOrder = useCallback(
    (question: TicketQuestion, call: ActivePhoneCall) => {
      soundFX.playOrderBell(combo);

      const prev = floorStateRef.current;
      const nextChainCount =
        prev.actionChain.type === 'ORDER' ? prev.actionChain.count + 1 : 1;
      const weightBonus = call.weightTier === 5 ? 1.65 : 1.0;
      const orderPoints = Math.floor(
        (120 * combo * weightBonus + (nextChainCount >= 2 ? 25 * nextChainCount : 0)) / 6
      );
      const dishPoints = Math.floor((150 * weightBonus) / 6);
      const baseDishTips = call.weightTier === 5 ? 40 : 28;

      if (nextChainCount >= 2) {
        soundFX.playActionChain(nextChainCount);
        onEmitQuestEvents?.({ chainsTriggered: 1 });
      }

      const nextCombo = Math.min(4, combo + 1);
      setScore((s) => s + orderPoints);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      if (nextCombo >= 2) {
        onTriggerComboBurst?.(nextCombo);
      }
      captureWordsFromQuestion(question);
      recordQuestionSrsOutcome(question, !call.hadWrongAnswer);

      const ticket: CookingTicket = {
        id: `tkt_phone_${call.id}_${Date.now().toString(36)}`,
        slotIndex: -1,
        tableNumber: 0,
        targetType: 'PACKAGING',
        phoneOrderId: call.id,
        partyId: call.id,
        partyNumber: 0,
        dishName: question.dishName,
        colorId: call.colorId,
        archetype: 'REGULAR',
        dishSeed: 7,
        remainingCookSec: cookDurationSec,
        totalCookSec: cookDurationSec,
        ready: false,
        pointsValue: dishPoints,
        tipsValue: baseDishTips,
      };

      const roomCoords = getFloorRoomLayoutCoords(
        roomSize,
        false,
        customLayoutRef?.current ?? null
      );
      commitFloorState({
        ...prev,
        shiftCash: (prev.shiftCash ?? 0) + orderPoints,
        floatingPopups: [
          ...prev.floatingPopups,
          createBadgeFloatingPopup(
            roomCoords.phoneX,
            roomCoords.phoneY - 50,
            'none',
            `+$${orderPoints}`,
            'green'
          ),
        ],
        activePhoneCall:
          prev.activePhoneCall && prev.activePhoneCall.id === call.id
            ? {
                ...prev.activePhoneCall,
                stage: 'COOKING',
                secondsUntilHeartLoss:
                  prev.activePhoneCall.secondsUntilHeartLoss + SERVICE_BONUS_SECONDS,
              }
            : prev.activePhoneCall,
        chef: {
          ...prev.chef,
          orderQueue: [...prev.chef.orderQueue, ticket],
        },
        actionChain: {
          type: 'ORDER',
          count: nextChainCount,
          visibleSec: nextChainCount >= 2 ? 1.85 : 0,
        },
      });

      setIsPhoneMenuOpen(false);
    },
    [
      roomSize,
      customLayoutRef,
      combo,
      cookDurationSec,
      captureWordsFromQuestion,
      recordQuestionSrsOutcome,
      floorStateRef,
      commitFloorState,
      setIsPhoneMenuOpen,
      setScore,
      setCombo,
      setMaxCombo,
      onTriggerComboBurst,
      onEmitQuestEvents,
    ]
  );

  return {
    finalizePartyOrder,
    finalizePhoneOrder,
    captureWordsFromQuestion,
    recordQuestionSrsOutcome,
  };
}
