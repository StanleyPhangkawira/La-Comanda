import { WORLDS } from '../data/curriculum';
import { TicketQuestion } from '../types/game';
import { drawNextScenarioId, ShiftSessionTracker } from './shiftSession';
import { buildProceduralNarrativeScenario } from './narrativeEngine';
import { ModularMessageResult, ScenarioBlueprint, pick } from './scenarios/types';
import { WORLD_1_SCENARIOS } from './scenarios/world1Scenarios';
import { WORLD_2_SCENARIOS } from './scenarios/world2Scenarios';
import { WORLDS_3_TO_12_SCENARIOS } from './scenarios/worlds3To12Scenarios';
import { WORLDS_8_TO_12_B2_SCENARIOS } from './scenarios/worlds8To12B2Scenarios';

export type { ModularMessageResult, ScenarioBlueprint };

export const SCENARIO_BLUEPRINTS: ScenarioBlueprint[] = [
  ...WORLD_1_SCENARIOS,
  ...WORLD_2_SCENARIOS,
  ...WORLDS_3_TO_12_SCENARIOS,
  ...WORLDS_8_TO_12_B2_SCENARIOS,
];

export function getEligibleScenarioIdsForWorld(worldNumber: number): string[] {
  const targetWorld = Math.max(1, Math.min(WORLDS.length, worldNumber));
  return SCENARIO_BLUEPRINTS.filter(
    (s) => s.minWorld <= targetWorld && (s.maxWorld === undefined || s.maxWorld >= targetWorld)
  ).map((s) => s.id);
}

export function buildModularMessageCloze(
  shiftNumber: number,
  worldNumber: number,
  tracker?: ShiftSessionTracker,
  evenAcrossWorlds: boolean = false,
  discoveredWordIds: string[] = [],
  wrongQuestions: TicketQuestion[] = []
): {
  frameId: string;
  question: Omit<TicketQuestion, 'featuredWordIds'>;
} {
  const targetWorld = Math.max(1, Math.min(WORLDS.length, worldNumber));
  const eligible = SCENARIO_BLUEPRINTS.filter(
    (s) => s.minWorld <= targetWorld && (s.maxWorld === undefined || s.maxWorld >= targetWorld)
  );

  const unusedEligible = tracker
    ? eligible.filter((s) => !tracker.usedFrameIds.has(s.id))
    : eligible;

  // Blend procedural NarrativeContext scenarios on World 2+ (~38% of draws or when static blueprints are exhausted).
  // World 1 (Tour 1, Shifts 1..16) strictly stays on beginner-safe WORLD_1_SCENARIOS so untaught estar/hay never leak!
  const canUseProcedural = targetWorld >= 2 || shiftNumber > 16;
  const useProcedural =
    canUseProcedural &&
    (unusedEligible.length === 0 || (!evenAcrossWorlds && Math.random() < 0.38));

  if (useProcedural) {
    const proc = buildProceduralNarrativeScenario(
      targetWorld,
      tracker,
      discoveredWordIds,
      wrongQuestions
    );
    const zones = ['MESA', 'MESA', 'BARRA', 'TERRAZA'];
    const tableLabel = `${pick(zones)} ${String(Math.floor(Math.random() * 14) + 1).padStart(2, '0')}`;
    return {
      frameId: proc.frameId,
      question: {
        id: `qm_${shiftNumber}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        stepId: 40,
        stepTitle: `Mini-Note · ${proc.title}`,
        inputMode: 'MESSAGE_CLOZE',
        tableLabel,
        dishName: proc.title,
        englishPrompt: proc.englishPrompt,
        spanishPrompt: proc.messageSegments.join(' ___ '),
        messageSegments: proc.messageSegments,
        messageBlanks: proc.messageBlanks,
        correctAnswer: proc.messageBlanks.map((b) => b.correctAnswer).join(' / '),
        explanation:
          proc.messageBlanks[0]?.explanation ||
          'Read all sentences together to match tense and agreement.',
      },
    };
  }

  // In Worlds 3+, give preference to unused scenarios created specifically for the active world,
  // unless evenAcrossWorlds is set (e.g. Recipe #40 practice) where all scenarios rotate evenly.
  const unusedWorldSpecific = !evenAcrossWorlds
    ? eligible
        .filter((s) => s.minWorld === targetWorld && (!tracker || !tracker.usedFrameIds.has(s.id)))
        .map((s) => s.id)
    : [];

  const chosenId =
    unusedWorldSpecific.length > 0 && Math.random() < 0.55
      ? pick(unusedWorldSpecific)
      : drawNextScenarioId(
          eligible.map((s) => s.id),
          tracker
        );

  const blueprint = eligible.find((s) => s.id === chosenId) || eligible[0];
  const built = blueprint.build();

  const zones = ['MESA', 'MESA', 'BARRA', 'TERRAZA'];
  const tableLabel = `${pick(zones)} ${String(Math.floor(Math.random() * 14) + 1).padStart(2, '0')}`;

  return {
    frameId: blueprint.id,
    question: {
      id: `qm_${shiftNumber}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      stepId: 40,
      stepTitle: `Mini-Note · ${built.title}`,
      inputMode: 'MESSAGE_CLOZE',
      tableLabel,
      dishName: built.title,
      englishPrompt: built.englishPrompt,
      spanishPrompt: built.messageSegments.join(' ___ '),
      messageSegments: built.messageSegments,
      messageBlanks: built.messageBlanks,
      correctAnswer: built.messageBlanks.map((b) => b.correctAnswer).join(' / '),
      explanation:
        built.messageBlanks[0]?.explanation ||
        'Read all sentences together to match tense and agreement.',
    },
  };
}
