import { WORLDS } from '../../../data/curriculum';
import { buildInitialTableSlots } from '../../../engine/tableProgression';
import {
  BistroColor,
  CustomerParty,
  SeatedCustomer,
  TableCapacity,
  TableSlot,
  TicketQuestion,
} from '../../../types/game';
import {
  Diorama2DThemeSpec,
  EXPERIMENTAL_2D_THEMES,
  getDioramaThemeForWorld,
} from '../diorama2dThemes';
import { DioramaRoomSize } from '../dioramaPerspective';

export type FrameGuideMode = 'OFF' | 'DESKTOP' | 'MOBILE';
export type CameraMode = 'FOLLOW' | 'OVERVIEW';
export type ViewerMode = 'PLAYTEST' | 'INSPECT';
export type StudioRenderer = 'THREE_D' | 'DIORAMA_2D' | 'CLASSIC_2D';

export const ALL_DIORAMA_THEMES: Diorama2DThemeSpec[] = [
  ...WORLDS.map((w) => getDioramaThemeForWorld(w.worldNumber, w.title)),
  ...EXPERIMENTAL_2D_THEMES,
];

export const UPGRADE_STAGES = [
  { id: 1, label: 'x1 Base', desc: 'Starting world furniture & floor' },
  { id: 3, label: 'x3 Rugs', desc: 'Waiting carpet upgraded' },
  { id: 4, label: 'x4 Chairs', desc: 'World tables & unique chair silhouettes' },
  { id: 5, label: 'x5 Walls', desc: 'Framed windows & botanical plants' },
  { id: 6, label: 'x6 Seats', desc: 'Pre-colored seating booths' },
  { id: 7, label: 'x7 Floor', desc: 'Custom flooring & centerpiece rug' },
  { id: 10, label: 'x10 Full', desc: 'Full world + all counter stations' },
] as const;

export function makeInspectDemoQuestion(id: string): TicketQuestion {
  return {
    id,
    stepId: 1,
    stepTitle: 'Inspect Preview',
    inputMode: 'FOUR_CHOICE',
    tableLabel: 'Table',
    dishName: 'Paella Valenciana',
    englishPrompt: 'Two coffees with milk',
    spanishPrompt: 'Dos cafés con leche',
    choices: ['Dos cafés con leche'],
    correctAnswer: 'Dos cafés con leche',
    explanation: 'Preview order',
  };
}

export function makeInspectSeatedCustomers(
  partyId: string,
  count: number,
  colorId: BistroColor,
  seedOffset: number
): SeatedCustomer[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `${partyId}-c-${idx}`,
    name: `Guest ${idx + 1}`,
    avatarVariant: (seedOffset + idx) % 5,
    archetype: 'REGULAR',
    colorId,
  }));
}

export function getPlaytestCapacities(
  roomSize: DioramaRoomSize,
  stageInWorld: number,
  worldNumber: number,
  isExperimental: boolean
): TableCapacity[] {
  if (roomSize === 'EXPANDED') {
    if (stageInWorld >= 7) return [2, 4, 2, 4, 6, 4, 4, 6, 6];
    if (stageInWorld >= 4) return [2, 4, 2, 4, 4, 4, 2, 4, 4];
    return [2, 2, 4, 4, 4, 4, 2, 4, 4];
  }
  if (stageInWorld >= 7 || worldNumber >= 6 || isExperimental) {
    return [2, 4, 2, 6, 4, 6];
  }
  if (stageInWorld >= 4) {
    return [2, 4, 2, 4, 2, 4];
  }
  return [2, 2, 4, 4];
}

export function computeInspectCameraFrame(
  stageSize: { width: number; height: number },
  cameraMode: CameraMode,
  roomSize: DioramaRoomSize,
  frameGuide: FrameGuideMode
) {
  const aspect = stageSize.width / Math.max(1, stageSize.height);
  const isPortrait = aspect < 0.92 || frameGuide === 'MOBILE';
  let vbH: number;
  if (cameraMode === 'FOLLOW') {
    vbH = isPortrait ? 880 : 980;
  } else {
    const fullW = roomSize === 'EXPANDED' ? 1960 : 1720;
    const fullH = roomSize === 'EXPANDED' ? 1140 : 1060;
    vbH = Math.max(fullH, fullW / Math.max(0.45, aspect));
  }
  const vbW = vbH * aspect;
  return {
    vbW,
    vbH,
    baseCenterX: 720,
    baseCenterY: roomSize === 'EXPANDED' ? 402 : 395,
  };
}

export function getInspectPatrolWaypoints(roomSize: DioramaRoomSize) {
  if (roomSize === 'EXPANDED') {
    return [
      { x: 445, y: 260 },
      { x: 835, y: 260 },
      { x: 1220, y: 390 },
      { x: 835, y: 500 },
      { x: 445, y: 500 },
      { x: 112, y: 350 },
    ];
  }
  return [
    { x: 504, y: 352 },
    { x: 812, y: 352 },
    { x: 1124, y: 390 },
    { x: 812, y: 618 },
    { x: 504, y: 618 },
    { x: 204, y: 376 },
  ];
}

export function buildInspectDemoSceneData(
  roomSize: DioramaRoomSize,
  stageInWorld: number,
  worldNumber: number,
  isExperimental: boolean,
  levelNumber: number,
  showDemoGuests: boolean,
  stylistDecorated: boolean
): { slots: TableSlot[]; waitingQueue: CustomerParty[] } {
  const capacities = getPlaytestCapacities(
    roomSize,
    stageInWorld,
    worldNumber,
    isExperimental
  );
  const finalBaseSlots = buildInitialTableSlots(capacities, {
    levelNumber,
    roomSize,
  });

  const demoParties: Array<{ colorId: BistroColor; size: number; eating: boolean }> = [
    { colorId: 'CORAL', size: 2, eating: false },
    { colorId: 'TEAL', size: 4, eating: true },
    { colorId: 'GOLD', size: 2, eating: false },
    { colorId: 'GREEN', size: 4, eating: true },
    { colorId: 'PLUM', size: 4, eating: false },
    { colorId: 'TEAL', size: 6, eating: true },
    { colorId: 'CORAL', size: 4, eating: true },
    { colorId: 'GOLD', size: 6, eating: false },
    { colorId: 'GREEN', size: 6, eating: true },
  ];

  const populatedSlots: TableSlot[] = finalBaseSlots.map((slot, idx) => {
    const cap = slot.capacity;
    if (!showDemoGuests) {
      return { ...slot, isDecorated: stylistDecorated };
    }
    const demo = demoParties[idx % demoParties.length];
    const count = Math.min(cap, demo.size);
    const partyId = `diorama-party-${idx}`;
    const customers = makeInspectSeatedCustomers(partyId, count, demo.colorId, idx * 2);
    const seatedSlots: Array<SeatedCustomer | null> = Array.from(
      { length: cap },
      (_, sIdx) => (sIdx < customers.length ? customers[sIdx] : null)
    );

    const party: CustomerParty = {
      id: partyId,
      partyNumber: idx + 1,
      size: count,
      archetype: 'REGULAR',
      colorId: demo.colorId,
      weightTier: 1,
      question: makeInspectDemoQuestion(`d-q-${idx}`),
      orderStatus: demo.eating ? 'SERVED' : 'WAITING_ORDER',
      photoPending: false,
      photoCompleted: false,
      photoCooldownSec: 0,
      hadWrongAnswer: false,
      wantsDessert: idx === 1 || idx === 7,
      dessertServed: false,
      wantsTapas: idx === 3 || idx === 8,
      tapasServed: false,
      phase: demo.eating ? 'EATING' : 'READY_TO_ORDER',
      phaseTimerSec: demo.eating ? 4.2 : 0,
      phaseTotalSec: 7,
      hearts: 4,
      maxHearts: 4,
      secondsUntilHeartLoss: 99,
      customers,
      seatedSlots,
    };
    return {
      ...slot,
      state: 'OCCUPIED',
      party,
      isDecorated: stylistDecorated,
    };
  });

  const demoQueue: CustomerParty[] = showDemoGuests
    ? [
        {
          id: 'diorama-q-1',
          partyNumber: 91,
          size: 2,
          archetype: 'REGULAR',
          colorId: 'GOLD',
          weightTier: 1,
          question: makeInspectDemoQuestion('d-q-wait-1'),
          orderStatus: 'WAITING_ORDER',
          photoPending: false,
          photoCompleted: false,
          photoCooldownSec: 0,
          hadWrongAnswer: false,
          phase: 'WAITING_IN_LINE',
          phaseTimerSec: 0,
          hearts: 4,
          maxHearts: 4,
          secondsUntilHeartLoss: 99,
          customers: makeInspectSeatedCustomers('diorama-q-1', 2, 'GOLD', 1),
        },
        {
          id: 'diorama-q-2',
          partyNumber: 92,
          size: 4,
          archetype: 'REGULAR',
          colorId: 'GREEN',
          weightTier: 3,
          question: makeInspectDemoQuestion('d-q-wait-2'),
          orderStatus: 'WAITING_ORDER',
          photoPending: false,
          photoCompleted: false,
          photoCooldownSec: 0,
          hadWrongAnswer: false,
          phase: 'WAITING_IN_LINE',
          phaseTimerSec: 0,
          hearts: 3,
          maxHearts: 4,
          secondsUntilHeartLoss: 99,
          customers: makeInspectSeatedCustomers('diorama-q-2', 4, 'GREEN', 3),
        },
      ]
    : [];

  return { slots: populatedSlots, waitingQueue: demoQueue };
}
