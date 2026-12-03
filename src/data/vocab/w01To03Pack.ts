import { mergeVocabPacks, VocabWorldPack } from './vocabPackBuilders';
import { W01_NOUNS } from './w01/w01Nouns';
import { W01_ADJECTIVES, W01_PHRASES, W01_VERBS } from './w01/w01AdjsVerbsPhrases';
import { W02_NOUNS } from './w02/w02Nouns';
import { W02_ADJECTIVES, W02_PHRASES, W02_VERBS } from './w02/w02AdjsVerbsPhrases';
import { W03_NOUNS } from './w03/w03Nouns';
import { W03_ADJECTIVES, W03_PHRASES, W03_VERBS } from './w03/w03AdjsVerbsPhrases';

export const W01_VOCAB_PACK: VocabWorldPack = {
  nouns: W01_NOUNS,
  adjectives: W01_ADJECTIVES,
  verbs: W01_VERBS,
  phrases: W01_PHRASES,
};

export const W02_VOCAB_PACK: VocabWorldPack = {
  nouns: W02_NOUNS,
  adjectives: W02_ADJECTIVES,
  verbs: W02_VERBS,
  phrases: W02_PHRASES,
};

export const W03_VOCAB_PACK: VocabWorldPack = {
  nouns: W03_NOUNS,
  adjectives: W03_ADJECTIVES,
  verbs: W03_VERBS,
  phrases: W03_PHRASES,
};

/** Combined Worlds 1–3 new vocabulary expansion pack. */
export const W01_TO_03_VOCAB_PACK: VocabWorldPack = mergeVocabPacks(
  W01_VOCAB_PACK,
  W02_VOCAB_PACK,
  W03_VOCAB_PACK
);
