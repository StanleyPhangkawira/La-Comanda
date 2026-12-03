import { BistroUpgradeId } from '../types/game';

export interface BistroUpgradeSpec {
  id: BistroUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  costs: [number, number, number, number, number];
  effectLabels: [string, string, string, string, string];
}

export const BISTRO_UPGRADES: BistroUpgradeSpec[] = [
  {
    id: 'espresso_pass',
    name: 'Turbo Espresso Pass',
    description: 'Chef preps and plates incoming orders faster behind the counter.',
    maxLevel: 5,
    costs: [0, 120, 260, 520, 920],
    effectLabels: [
      '4.5s cook time',
      '4.0s cook time',
      '3.6s cook time',
      '2.0s cook time',
      '1.4s cook time',
    ],
  },
  {
    id: 'velvet_cushions',
    name: 'Velvet Booth Cushions',
    description: 'More comfortable seating slows guest heart loss across every table.',
    maxLevel: 5,
    costs: [0, 140, 300, 580, 980],
    effectLabels: [
      'Standard cushions',
      '+0.8s heart pace',
      '+1.5s heart pace',
      '+6.5s heart pace',
      '+9.0s heart pace',
    ],
  },
  {
    id: 'drink_cooler',
    name: 'Chilled Drink Cooler',
    description: 'Refreshes chilled drinks faster and unlocks early service at Lv.4+.',
    maxLevel: 5,
    costs: [0, 110, 240, 480, 840],
    effectLabels: [
      '24s refresh (World 2+)',
      '22s refresh (World 2+)',
      '20s refresh (World 2+)',
      '11s refresh (Shift 1+)',
      '8s refresh (Shift 1+)',
    ],
  },
  {
    id: 'bus_cart',
    name: 'Rolling Bus Cart',
    description: 'Guests dine more briskly and bussing tables awards bonus points.',
    maxLevel: 5,
    costs: [0, 130, 280, 540, 900],
    effectLabels: [
      '7.5s dine',
      '7.1s dine',
      '6.75s dine',
      '4.2s dine · +10 bus',
      '3.3s dine · +16 bus',
    ],
  },
  {
    id: 'tip_jar',
    name: 'Golden Tip Jar',
    description: 'Increases all Tips earned from tables, color matches, and chains.',
    maxLevel: 5,
    costs: [0, 150, 320, 620, 1080],
    effectLabels: [
      'Base Tips',
      '+8% Tips',
      '+18% Tips',
      '+53% Tips',
      '+76% Tips',
    ],
  },
];

export interface ResolvedUpgradeEffects {
  cookDurationSec: number;
  extraHeartIntervalSec: number;
  drinkCooldownSec: number;
  coolerUnlockedFromStart: boolean;
  eatDurationSec: number;
  busBonusPoints: number;
  tipMultiplier: number;
}

export function getUpgradeEffects(upgrades: Record<BistroUpgradeId, number>): ResolvedUpgradeEffects {
  const passLv = Math.min(5, Math.max(1, upgrades.espresso_pass || 1));
  const cushLv = Math.min(5, Math.max(1, upgrades.velvet_cushions || 1));
  const drinkLv = Math.min(5, Math.max(1, upgrades.drink_cooler || 1));
  const busLv = Math.min(5, Math.max(1, upgrades.bus_cart || 1));
  const tipLv = Math.min(5, Math.max(1, upgrades.tip_jar || 1));

  return {
    cookDurationSec: [4.5, 4.0, 3.6, 2.0, 1.4][passLv - 1],
    extraHeartIntervalSec: [-1.5, -0.75, 0, 5.0, 7.5][cushLv - 1],
    drinkCooldownSec: [24, 22, 20, 11, 8][drinkLv - 1],
    coolerUnlockedFromStart: drinkLv >= 4,
    eatDurationSec: [7.5, 7.1, 6.75, 4.2, 3.3][busLv - 1],
    busBonusPoints: [0, 0, 0, 10, 16][busLv - 1],
    tipMultiplier: [0.85, 0.92, 1.0, 1.3, 1.5][tipLv - 1],
  };
}
