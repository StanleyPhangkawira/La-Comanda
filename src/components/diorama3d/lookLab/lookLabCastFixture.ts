import {
  BistroColor,
  CustomerArchetype,
  CustomerParty,
  PartyPhase,
  SeatedCustomer,
  TableSlot,
  TicketQuestion,
} from '../../../types/game';

const DUMMY_QUESTION: TicketQuestion = {
  id: 'look_lab_demo_q',
  stepId: 1,
  stepTitle: 'Demo',
  inputMode: 'FOUR_CHOICE',
  tableLabel: 'Table 1',
  dishName: 'Paella',
  englishPrompt: 'Hello!',
  spanishPrompt: '¡Hola!',
  correctAnswer: 'Hola',
  explanation: 'Showcase fixture',
};

function makeCustomer(
  id: string,
  name: string,
  avatarVariant: number,
  archetype: CustomerArchetype,
  colorId: BistroColor,
  genderHint?: 'man' | 'woman'
): SeatedCustomer {
  return { id, name, avatarVariant, archetype, colorId, genderHint };
}

function makeParty(
  id: string,
  partyNumber: number,
  colorId: BistroColor,
  phase: PartyPhase,
  customers: SeatedCustomer[]
): CustomerParty {
  return {
    id,
    partyNumber,
    size: customers.length,
    archetype: customers[0]?.archetype ?? 'REGULAR',
    colorId,
    weightTier: 1,
    question: DUMMY_QUESTION,
    orderStatus: phase === 'EATING' ? 'SERVED' : 'IDLE',
    photoPending: false,
    photoCompleted: false,
    photoCooldownSec: 0,
    hadWrongAnswer: false,
    phase,
    phaseTimerSec: 12,
    hearts: 4,
    maxHearts: 4,
    secondsUntilHeartLoss: 99,
    customers,
    seatedSlots: customers,
  };
}

/**
 * Populates the 3D Look Lab room with ALL 5 Regular variants AND ALL 9 Special Archetypes
 * (`WRITER`, `NERD`, `OLD_MAN`, `BUSINESS_WOMAN`, `BUSINESSMAN`, `TOURIST`, `ARTIST`,
 * `COUPLE` Man & Woman, `CRITIC`) so every redesigned 3D character can be inspected in 360°.
 */
export function buildLookLabShowcaseCast(baseSlots: TableSlot[]): {
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
} {
  // Waiting Carpet (front-facing lineup of Regulars + Tourist + Writer)
  const waitingQueue: CustomerParty[] = [
    makeParty('lab_w1', 1, 'CORAL', 'WAITING_IN_LINE', [
      makeCustomer('w_reg0', 'Spiky', 0, 'REGULAR', 'CORAL'),
      makeCustomer('w_reg1', 'Buns', 1, 'REGULAR', 'TEAL'),
    ]),
    makeParty('lab_w2', 2, 'GOLD', 'WAITING_IN_LINE', [
      makeCustomer('w_reg2', 'Afro', 2, 'REGULAR', 'GOLD'),
      makeCustomer('w_reg6', 'Cap', 6, 'REGULAR', 'PLUM'),
    ]),
    makeParty('lab_w3', 3, 'TEAL', 'WAITING_IN_LINE', [
      makeCustomer('w_tour', 'Tourist', 5, 'TOURIST', 'TEAL'),
      makeCustomer('w_writ', 'Writer', 7, 'WRITER', 'GREEN'),
    ]),
  ];

  // Seated dining tables showcasing the remaining Special Archetypes in live poses
  const tableAssignments: Array<{
    phase: PartyPhase;
    colorId: BistroColor;
    customers: SeatedCustomer[];
  }> = [
    {
      phase: 'EATING',
      colorId: 'GREEN',
      customers: [
        makeCustomer('s_art', 'Artist', 3, 'ARTIST', 'GREEN'),
        makeCustomer('s_crit', 'Critic', 4, 'CRITIC', 'PLUM'),
      ],
    },
    {
      phase: 'READING_MENU',
      colorId: 'CORAL',
      customers: [
        makeCustomer('s_bman', 'Businessman', 0, 'BUSINESSMAN', 'TEAL'),
        makeCustomer('s_bwom', 'Businesswoman', 1, 'BUSINESS_WOMAN', 'CORAL'),
      ],
    },
    {
      phase: 'CELEBRATING_PAYMENT',
      colorId: 'PLUM',
      customers: [
        makeCustomer('s_cm', 'Couple Man', 0, 'COUPLE', 'TEAL', 'man'),
        makeCustomer('s_cw', 'Couple Woman', 5, 'COUPLE', 'CORAL', 'woman'),
      ],
    },
    {
      phase: 'EATING',
      colorId: 'GOLD',
      customers: [
        makeCustomer('s_old', 'Old Man', 2, 'OLD_MAN', 'GOLD'),
        makeCustomer('s_nerd', 'Nerd', 4, 'NERD', 'PLUM'),
        makeCustomer('s_bob', 'Bob Regular', 5, 'REGULAR', 'CORAL'),
        makeCustomer('s_wri2', 'Writer', 7, 'WRITER', 'GREEN'),
      ],
    },
    {
      phase: 'READY_TO_ORDER',
      colorId: 'TEAL',
      customers: [
        makeCustomer('s_tou2', 'Tourist', 6, 'TOURIST', 'TEAL'),
        makeCustomer('s_cri2', 'Critic', 3, 'CRITIC', 'PLUM'),
      ],
    },
  ];

  const slots = baseSlots.map((slot, idx) => {
    const spec = tableAssignments[idx];
    if (!spec) return slot;
    const fitted = spec.customers.slice(0, slot.capacity);
    return {
      ...slot,
      state: 'OCCUPIED' as const,
      party: makeParty(`lab_t_${idx}`, 10 + idx, spec.colorId, spec.phase, fitted),
    };
  });

  return { slots, waitingQueue };
}
