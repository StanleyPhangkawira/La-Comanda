import { BistroColor } from '../types/game';

export const FLOATING_TIP_DURATION_SEC = 1.4;

export type FloatingTipPopupVariant = 'SEAT_MATCH' | 'CHECKOUT' | 'BADGE' | 'ALERT';
export type FloatingTipPopupIcon = 'coin' | 'heart' | 'star' | 'none';
export type FloatingTipPopupTone = 'green' | 'heart' | 'gold' | 'rose';

export interface FloatingTipPopup {
  id: string;
  x: number;
  y: number;
  label: string;
  variant: FloatingTipPopupVariant;
  colorId?: BistroColor;
  icon?: FloatingTipPopupIcon;
  tone?: FloatingTipPopupTone;
  elapsedSec: number;
  durationSec: number;
}

let floatingPopupSeq = 1;

function nextPopupId(prefix: string): string {
  floatingPopupSeq += 1;
  return `${prefix}_${floatingPopupSeq}_${Date.now().toString(36)}`;
}

export function createSeatMatchFloatingPopup(
  x: number,
  y: number,
  amount: number,
  streak: number,
  colorId: BistroColor
): FloatingTipPopup {
  return {
    id: nextPopupId('seat'),
    x,
    y,
    label: `$${amount} × ${streak}`,
    variant: 'SEAT_MATCH',
    colorId,
    elapsedSec: 0,
    durationSec: FLOATING_TIP_DURATION_SEC,
  };
}

export function createCheckoutFloatingPopup(
  x: number,
  y: number,
  amount: number
): FloatingTipPopup {
  return {
    id: nextPopupId('pay'),
    x,
    y,
    label: `+$${amount}`,
    variant: 'CHECKOUT',
    elapsedSec: 0,
    durationSec: FLOATING_TIP_DURATION_SEC,
  };
}

export function createBadgeFloatingPopup(
  x: number,
  y: number,
  icon: FloatingTipPopupIcon,
  value: string,
  tone: FloatingTipPopupTone = 'green'
): FloatingTipPopup {
  return {
    id: nextPopupId('badge'),
    x,
    y,
    label: value,
    variant: tone === 'rose' ? 'ALERT' : 'BADGE',
    icon,
    tone,
    elapsedSec: 0,
    durationSec: FLOATING_TIP_DURATION_SEC,
  };
}

export function createAlertFloatingPopup(
  x: number,
  y: number,
  label: string
): FloatingTipPopup {
  return {
    id: nextPopupId('alert'),
    x,
    y,
    label,
    variant: 'ALERT',
    icon: 'none',
    tone: 'rose',
    elapsedSec: 0,
    durationSec: FLOATING_TIP_DURATION_SEC,
  };
}

export function tickFloatingPopups(
  popups: FloatingTipPopup[],
  dt: number
): FloatingTipPopup[] {
  if (popups.length === 0) return popups;
  const next: FloatingTipPopup[] = [];
  for (const popup of popups) {
    const elapsedSec = popup.elapsedSec + dt;
    if (elapsedSec < popup.durationSec) {
      next.push({ ...popup, elapsedSec });
    }
  }
  return next;
}
