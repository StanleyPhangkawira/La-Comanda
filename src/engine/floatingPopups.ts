import { BistroColor } from '../types/game';

export const FLOATING_TIP_DURATION_SEC = 1.4;

export type FloatingTipPopupVariant =
  | 'SEAT_MATCH'
  | 'CHECKOUT'
  | 'BADGE'
  | 'ALERT'
  | 'CLEAN_SPARKLE';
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

export function createCleanSparklePopup(x: number, y: number): FloatingTipPopup {
  return {
    id: nextPopupId('clean'),
    x,
    y,
    label: '',
    variant: 'CLEAN_SPARKLE',
    icon: 'star',
    tone: 'gold',
    elapsedSec: 0,
    durationSec: 1.05,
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

export const SMOKE_PUFF_DURATION_SEC = 0.72;

export interface SmokePuffParticle {
  id: string;
  x: number;
  y: number;
  scale: number;
  elapsedSec: number;
  durationSec: number;
}

export function createSmokePuff(
  x: number,
  y: number,
  scale: number = 1,
  durationSec: number = SMOKE_PUFF_DURATION_SEC
): SmokePuffParticle {
  return {
    id: nextPopupId('poof'),
    x,
    y,
    scale,
    elapsedSec: 0,
    durationSec,
  };
}

export function tickSmokePuffs(
  puffs: SmokePuffParticle[],
  dt: number
): SmokePuffParticle[] {
  if (puffs.length === 0) return puffs;
  const next: SmokePuffParticle[] = [];
  for (const puff of puffs) {
    const elapsedSec = puff.elapsedSec + dt;
    if (elapsedSec < puff.durationSec) {
      next.push({ ...puff, elapsedSec });
    }
  }
  return next;
}
