import { mergeVocabPacks, VocabWorldPack } from './vocabPackBuilders';
import { W04_NOUNS } from './w04/w04Nouns';
import { W04_ADJECTIVES, W04_PHRASES } from './w04/w04AdjsPhrases';
import { W04_VERBS } from './w04/w04Verbs';
import { W05_NOUNS } from './w05/w05Nouns';
import { W05_ADJECTIVES, W05_PHRASES } from './w05/w05AdjsPhrases';
import { W05_VERBS } from './w05/w05Verbs';
import { W06_NOUNS } from './w06/w06Nouns';
import { W06_ADJECTIVES, W06_PHRASES } from './w06/w06AdjsPhrases';
import { W06_VERBS } from './w06/w06Verbs';

export const W04_VOCAB_PACK: VocabWorldPack = {
  nouns: W04_NOUNS,
  adjectives: W04_ADJECTIVES,
  verbs: W04_VERBS,
  phrases: W04_PHRASES,
};

export const W05_VOCAB_PACK: VocabWorldPack = {
  nouns: W05_NOUNS,
  adjectives: W05_ADJECTIVES,
  verbs: W05_VERBS,
  phrases: W05_PHRASES,
};

export const W06_VOCAB_PACK: VocabWorldPack = {
  nouns: W06_NOUNS,
  adjectives: W06_ADJECTIVES,
  verbs: W06_VERBS,
  phrases: W06_PHRASES,
};

/** Combined sharded vocabulary pack for Worlds 4–6 (Lv.97–192). */
export const W04_TO_06_VOCAB_PACK: VocabWorldPack = mergeVocabPacks(
  W04_VOCAB_PACK,
  W05_VOCAB_PACK,
  W06_VOCAB_PACK
);
