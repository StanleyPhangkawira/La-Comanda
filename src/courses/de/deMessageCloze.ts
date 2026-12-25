import { TicketQuestion } from '../../types/game';
import { pickRandom, shuffleArray } from '../../engine/spanishHelpers';
import { TableGenerationContext } from '../../engine/shiftSession';
import { resolveCourseTableLabel } from '../courseSessionHelpers';
import {
  DE_NOUNS,
  DeNounEntry,
  deAccArt,
  deDatArt,
  deDefArt,
  deIndefArt,
} from './deVocabData';

function makeQId(prefix: string): string {
  return `de_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function unlockedNouns(maxShift: number): DeNounEntry[] {
  const pool = DE_NOUNS.filter((n) => n.unlockShift <= maxShift);
  return pool.length >= 4 ? pool : DE_NOUNS.slice(0, 8);
}

export function buildDeMessageCloze(
  shiftNumber: number,
  tableCtx?: TableGenerationContext
): TicketQuestion {
  const nouns = unlockedNouns(shiftNumber);
  const n1 = pickRandom(nouns);
  const n2 = pickRandom(nouns.filter((n) => n.id !== n1.id)) || n1;
  const art1 = deDefArt(n1.gender);
  const indef2 = deIndefArt(n2.gender);
  const acc2 = deAccArt(n2.gender, false);
  const dat1 = deDatArt(n1.gender);
  const tableLabel = resolveCourseTableLabel('TISCH', tableCtx, 4);
  const isTour2 = shiftNumber > 192;

  if (isTour2) {
    if (Math.random() < 0.5) {
      return {
        id: makeQId('msg_t2a'),
        stepId: 37,
        stepTitle: 'German Bistro Note (B1–B2)',
        inputMode: 'MESSAGE_CLOZE',
        tableLabel,
        dishName: 'Gastnotiz',
        englishPrompt: `Fill in the polite German note: "Hello! I would like a ${n2.english}, because the ${n1.english} is great."`,
        spanishPrompt: `Hallo! Ich [1] gern [2] ${n2.singular}, weil [3] ${n1.singular} toll ist.`,
        correctAnswer: `hätte | ${acc2} | ${art1}`,
        messageSegments: ['Hallo! Ich ', ' gern ', ` ${n2.singular}, weil `, ` ${n1.singular} toll ist.`],
        messageBlanks: [
          { id: 'de_b1', explanation: 'would like (Konj. II)', correctAnswer: 'hätte', choices: shuffleArray(['hätte', 'habe', 'bin', 'wäre']) },
          { id: 'de_b2', explanation: `a/an (Akk. ${n2.singular})`, correctAnswer: acc2, choices: shuffleArray(['ein', 'eine', 'einen', 'einem']) },
          { id: 'de_b3', explanation: `the (${n1.singular})`, correctAnswer: art1, choices: shuffleArray(['der', 'die', 'das', 'den']) },
        ],
        explanation: `"Ich hätte gern ${acc2} ${n2.singular}" (Konjunktiv II + Akkusativ) and "${art1} ${n1.singular}" (Nominativ).`,
        featuredWordIds: [n1.id, n2.id],
        conceptKey: `de_msg_t2a|${n1.id}|${n2.id}`,
      };
    }
    return {
      id: makeQId('msg_t2b'),
      stepId: 35,
      stepTitle: 'German Guest Request (B1–B2)',
      inputMode: 'MESSAGE_CLOZE',
      tableLabel,
      dishName: 'Tischwunsch',
      englishPrompt: `Complete the note: "Could you bring a ${n2.english} with the ${n1.english}, please?"`,
      spanishPrompt: `[1] Sie bitte [2] ${n2.singular} mit [3] ${n1.singular} bringen?`,
      correctAnswer: `Könnten | ${acc2} | ${dat1}`,
      messageSegments: ['', ' Sie bitte ', ` ${n2.singular} mit `, ` ${n1.singular} bringen?`],
      messageBlanks: [
        { id: 'de_b6', explanation: 'Could (Konj. II)', correctAnswer: 'Könnten', choices: shuffleArray(['Könnten', 'Können', 'Haben', 'Waren']) },
        { id: 'de_b7', explanation: `a/an (Akk. ${n2.singular})`, correctAnswer: acc2, choices: shuffleArray(['ein', 'eine', 'einen', 'einem']) },
        { id: 'de_b8', explanation: `the (Dat. ${n1.singular})`, correctAnswer: dat1, choices: shuffleArray(['dem', 'der', 'den', 'das']) },
      ],
      explanation: `Polite "Könnten Sie..." + Akkusativ "${acc2} ${n2.singular}" + "mit" + Dativ "${dat1} ${n1.singular}".`,
      featuredWordIds: [n1.id, n2.id],
      conceptKey: `de_msg_t2b|${n1.id}|${n2.id}`,
    };
  }

  // World 1–2 beginner-safe note (Nominative articles only; Accusative unlocks in World 3 / Shift 33+)
  if (shiftNumber < 33 || Math.random() < 0.5) {
    return {
      id: makeQId('msg_t1a'),
      stepId: 1,
      stepTitle: 'German Café Note',
      inputMode: 'MESSAGE_CLOZE',
      tableLabel,
      dishName: 'Bestellnotiz',
      englishPrompt: `Complete the guest note: "Good morning! The ${n1.english} is here, and a ${n2.english}, please."`,
      spanishPrompt: `Guten Morgen! [1] ${n1.singular} ist hier, und [2] ${n2.singular}, bitte.`,
      correctAnswer: `${art1} | ${indef2}`,
      messageSegments: ['Guten Morgen! ', ` ${n1.singular} ist hier, und `, ` ${n2.singular}, bitte.`],
      messageBlanks: [
        { id: 'de_b4', explanation: `the (${n1.english})`, correctAnswer: art1, choices: shuffleArray(['der', 'die', 'das']) },
        { id: 'de_b5', explanation: `a/an (${n2.english})`, correctAnswer: indef2, choices: shuffleArray(['ein', 'eine', 'einen']) },
      ],
      explanation: `"${art1} ${n1.singular}" and "${indef2} ${n2.singular}".`,
      featuredWordIds: [n1.id, n2.id],
      conceptKey: `de_msg_t1a|${n1.id}|${n2.id}`,
    };
  }

  return {
    id: makeQId('msg_t1b'),
    stepId: 10,
    stepTitle: 'German Table Order',
    inputMode: 'MESSAGE_CLOZE',
    tableLabel,
    dishName: 'Bestellung',
    englishPrompt: `Complete the order: "Hello! I'll take a ${n2.english} and the ${n1.english}, please."`,
    spanishPrompt: `Hallo! Ich nehme [1] ${n2.singular} und [2] ${n1.singular}, bitte.`,
    correctAnswer: `${acc2} | ${deAccArt(n1.gender, true)}`,
    messageSegments: ['Hallo! Ich nehme ', ` ${n2.singular} und `, ` ${n1.singular}, bitte.`],
    messageBlanks: [
      { id: 'de_b9', explanation: `a/an (Akk. ${n2.english})`, correctAnswer: acc2, choices: shuffleArray(['ein', 'eine', 'einen']) },
      { id: 'de_b10', explanation: `the (Akk. ${n1.english})`, correctAnswer: deAccArt(n1.gender, true), choices: shuffleArray(['den', 'die', 'das', 'der']) },
    ],
    explanation: `"Ich nehme" takes the Accusative case: "${acc2} ${n2.singular}" and "${deAccArt(n1.gender, true)} ${n1.singular}".`,
    featuredWordIds: [n1.id, n2.id],
    conceptKey: `de_msg_t1b|${n1.id}|${n2.id}`,
  };
}
