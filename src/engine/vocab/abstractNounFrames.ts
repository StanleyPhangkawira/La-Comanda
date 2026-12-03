import { NounEntry } from '../../types/game';
import { capitalize, defArt, shuffleArray } from '../spanishHelpers';
import { hasHarderDistractors, hasSerFrameUnlocked } from './frameUnlockHelpers';
import { ContextualFrame } from './specialNounFrames';

/**
 * Dedicated contextual frame builder for nouns tagged `'abstract'` (e.g., B1/B2 concepts
 * like `la libertad`, `la economía`, `el acuerdo`, `el motivo`, `el esfuerzo`).
 * Guarantees abstract nouns NEVER enter edible, drinkable, or physical-location frames.
 */
export function buildAbstractNounFrames(
  noun: NounEntry,
  shiftNumber: number,
  distractors: string[]
): ContextualFrame[] {
  const artDef = defArt(noun);
  const cleanEnSg = noun.englishSg.split('/')[0].trim();
  const wrongArt = noun.gender === 'm' ? 'la' : 'el';
  const useHarderDistractors = hasHarderDistractors(shiftNumber);

  const frames: ContextualFrame[] = [
    {
      frameId: `na_talk_${noun.id}`,
      mode: 'CLOZE',
      englishPrompt: `Today we talk about the ${cleanEnSg}. (${cleanEnSg})`,
      spanishPrompt: `Hoy hablamos sobre ${artDef} ___.`,
      correctAnswer: noun.singular,
      acceptedAlternatives: [`${artDef} ${noun.singular}`],
      explanation: `"${artDef} ${noun.singular}" means "the ${cleanEnSg}".`,
    },
    {
      frameId: `na_understand_${noun.id}`,
      mode: 'FOUR_CHOICE',
      englishPrompt: `It is important to understand the ${cleanEnSg}.`,
      spanishPrompt: `Es importante entender ${artDef} ___.`,
      choices: shuffleArray([noun.singular, ...distractors]),
      correctAnswer: noun.singular,
      explanation: `"${capitalize(noun.singular)}" means "${cleanEnSg}" (${artDef} ${noun.singular}).`,
    },
    {
      frameId: `na_think_${noun.id}`,
      mode: 'CLOZE',
      englishPrompt: `Many people think about the ${cleanEnSg}. (${cleanEnSg})`,
      spanishPrompt: `Mucha gente piensa en ${artDef} ___.`,
      correctAnswer: noun.singular,
      acceptedAlternatives: [`${artDef} ${noun.singular}`],
      explanation: `"${noun.singular}" (${artDef} ${noun.singular}) means "${cleanEnSg}".`,
    },
  ];

  const scrambleTokens = hasSerFrameUnlocked(shiftNumber)
    ? [capitalize(artDef), noun.singular, 'es', 'muy', 'importante']
    : ['Hablamos', 'sobre', artDef, noun.singular];
  const scramblePrompt = hasSerFrameUnlocked(shiftNumber)
    ? `The ${cleanEnSg} is very important.`
    : `We talk about the ${cleanEnSg}.`;

  frames.push({
    frameId: `na_scram_${noun.id}`,
    mode: 'SCRAMBLE',
    englishPrompt: 'Build the Spanish sentence:',
    spanishPrompt: scramblePrompt,
    scrambleTokens: shuffleArray([
      ...scrambleTokens,
      ...(useHarderDistractors ? [wrongArt] : []),
    ]),
    correctAnswer: scrambleTokens.join(' '),
    explanation: `"${scrambleTokens.join(' ')}" uses "${artDef} ${noun.singular}" (${cleanEnSg}).`,
  });

  return frames;
}
