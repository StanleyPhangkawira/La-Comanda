import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Hand,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { FloorSimState } from '../engine/floorSimHelpers';
import { soundFX } from '../utils/sound';

const TUTORIAL_STORAGE_KEY = 'la_comanda_first_shift_tutorial_v1';

export function isFirstShiftTutorialCompleted(): boolean {
  try {
    return window.localStorage.getItem(TUTORIAL_STORAGE_KEY) === 'done';
  } catch {
    return false;
  }
}

export function markFirstShiftTutorialCompleted(): void {
  try {
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, 'done');
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function resetFirstShiftTutorial(): void {
  try {
    window.localStorage.removeItem(TUTORIAL_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

interface FirstShiftTutorialCoachProps {
  enabled: boolean;
  floorState: FloorSimState;
  isMenuOpen: boolean;
  replayNonce: number;
}

type TutorialStepId = 1 | 2 | 3 | 4 | 5 | 6;

export const FirstShiftTutorialCoach: React.FC<FirstShiftTutorialCoachProps> = ({
  enabled,
  floorState,
  isMenuOpen,
  replayNonce,
}) => {
  const [dismissed, setDismissed] = useState<boolean>(() => isFirstShiftTutorialCompleted());
  const [highestStep, setHighestStep] = useState<TutorialStepId>(1);
  const [sawDirtyTable, setSawDirtyTable] = useState(false);
  const [completedBanner, setCompletedBanner] = useState(false);

  // Allow replaying the interactive guide from the Pause -> How to Play menu
  useEffect(() => {
    if (replayNonce > 0) {
      resetFirstShiftTutorial();
      setDismissed(false);
      setHighestStep(1);
      setSawDirtyTable(false);
      setCompletedBanner(false);
    }
  }, [replayNonce]);

  const hasOccupied = floorState.slots.some((s) => s.state === 'OCCUPIED');
  const hasReadyToOrder = floorState.slots.some(
    (s) =>
      s.state === 'OCCUPIED' &&
      s.party?.phase === 'READY_TO_ORDER' &&
      s.party.orderStatus === 'WAITING_ORDER'
  );
  const hasChefWorking = Boolean(
    floorState.chef.activeOrder ||
      floorState.chef.carryingOrder ||
      floorState.chef.orderQueue.length > 0
  );
  const hasReadyTray = floorState.passSlots.some((t) => t !== null);
  const hasHeldTray = floorState.server.heldTrays.length > 0;
  const hasDirtyTable = floorState.slots.some((s) => s.state === 'DIRTY');

  // Advance step monotonically as the player completes each beat of the core loop
  useEffect(() => {
    if (!enabled || dismissed || completedBanner) return;

    if (hasDirtyTable) {
      setSawDirtyTable(true);
      setHighestStep((prev) => (prev < 5 ? 5 : prev));
      return;
    }

    if (sawDirtyTable && !hasDirtyTable) {
      setHighestStep(6);
      setCompletedBanner(true);
      markFirstShiftTutorialCompleted();
      return;
    }

    if (hasHeldTray) {
      setHighestStep((prev) => (prev < 4 ? 4 : prev));
    } else if (hasReadyTray || hasChefWorking) {
      setHighestStep((prev) => (prev < 3 ? 3 : prev));
    } else if (hasOccupied || hasReadyToOrder) {
      setHighestStep((prev) => (prev < 2 ? 2 : prev));
    }
  }, [
    enabled,
    dismissed,
    completedBanner,
    hasOccupied,
    hasReadyToOrder,
    hasChefWorking,
    hasReadyTray,
    hasHeldTray,
    hasDirtyTable,
    sawDirtyTable,
  ]);

  // Auto-hide the celebratory completion banner after 3.6 seconds
  useEffect(() => {
    if (!completedBanner) return;
    const timer = window.setTimeout(() => {
      setDismissed(true);
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [completedBanner]);

  if (!enabled || dismissed || isMenuOpen) return null;

  let stepNum = 1;
  let title = 'Seat Your First Guest';
  let instruction = 'Drag or tap the waiting guest to seat them — match chair color for bonus tips!';
  let icon = <Hand className="w-4 h-4 text-[#FDE68A] shrink-0" />;

  if (completedBanner || highestStep === 6) {
    stepNum = 5;
    title = '¡Perfecto! You Got It!';
    instruction = 'Keep serving, matching colors, and cleaning every table to finish the shift.';
    icon = <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />;
  } else if (hasDirtyTable || highestStep === 5) {
    stepNum = 5;
    title = 'Clean the Dirty Table';
    instruction = 'Tap the dirty table to scrub it clean — all tables must be cleaned to end the shift.';
    icon = <Sparkles className="w-4 h-4 text-[#7DD3FC] shrink-0" />;
  } else if (hasHeldTray || highestStep === 4) {
    stepNum = 4;
    title = 'Serve the Dish';
    instruction = 'Tap the matching table to deliver the hot tray before they lose patience!';
    icon = <UtensilsCrossed className="w-4 h-4 text-[#34D399] shrink-0" />;
  } else if (hasReadyTray) {
    stepNum = 3;
    title = 'Grab Food from the Pass';
    instruction = 'Tap or drag the glowing cloche on the chef’s counter on the right.';
    icon = <UtensilsCrossed className="w-4 h-4 text-[#FDE68A] shrink-0" />;
  } else if (hasChefWorking) {
    stepNum = 3;
    title = 'Chef Is Cooking!';
    instruction = 'Watch the pass counter on the right — grab the tray once it pops up.';
    icon = <UtensilsCrossed className="w-4 h-4 text-[#FDE68A] shrink-0" />;
  } else if (hasReadyToOrder || hasOccupied || highestStep === 2) {
    stepNum = 2;
    title = 'Take Their Order';
    instruction = 'Tap the waving table and answer the Spanish prompt to send it to the kitchen.';
    icon = <ClipboardList className="w-4 h-4 text-[#FDE68A] shrink-0" />;
  }

  return (
    <div
      className="fixed top-14 desktop:top-4 left-1/2 -translate-x-1/2 z-[29] w-[min(92vw,440px)] pointer-events-none"
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto cozy-slab-plum rounded-2xl px-3 py-2 desktop:px-4 desktop:py-2.5 flex items-start gap-2.5 border border-[#FDE68A]/35 animate-customer-pop">
        <div className="mt-0.5 w-7 h-7 rounded-xl bg-[#2A1824] flex items-center justify-center shrink-0 shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]">
          {icon}
        </div>
        <div className="min-w-0 flex-1 text-left">
          <div className="flex items-center gap-2">
            <span className="font-display font-extrabold text-xs desktop:text-sm text-[#FEF3C7] leading-tight">
              {title}
            </span>
            {!completedBanner && (
              <span className="font-mono text-[10px] font-bold text-[#78C8BE] bg-[#24131D] px-1.5 py-0.5 rounded-full leading-none">
                {stepNum}/5
              </span>
            )}
          </div>
          <p className="text-[11px] desktop:text-xs font-medium text-[#F3E8D4] leading-snug mt-0.5">
            {instruction}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            markFirstShiftTutorialCompleted();
            setDismissed(true);
          }}
          className="w-6 h-6 rounded-lg bg-[#2A1824]/80 hover:bg-[#2A1824] text-[#E8D8C0] hover:text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          title="Skip tutorial"
          aria-label="Skip tutorial"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
