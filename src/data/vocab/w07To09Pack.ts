import { mergeVocabPacks, VocabWorldPack } from './vocabPackBuilders';
import { W07_ADJECTIVES } from './w07/w07Adjs';
import { W07_NOUNS } from './w07/w07Nouns';
import { W07_PHRASES } from './w07/w07Phrases';
import { W07_VERBS } from './w07/w07Verbs';
import { W08_ADJECTIVES } from './w08/w08Adjs';
import { W08_NOUNS } from './w08/w08Nouns';
import { W08_PHRASES } from './w08/w08Phrases';
import { W08_VERBS } from './w08/w08Verbs';
import { W09_ADJECTIVES } from './w09/w09Adjs';
import { W09_NOUNS } from './w09/w09Nouns';
import { W09_PHRASES } from './w09/w09Phrases';
import { W09_VERBS } from './w09/w09Verbs';

export const W07_VOCAB_PACK: VocabWorldPack = {
  nouns: W07_NOUNS,
  adjectives: W07_ADJECTIVES,
  verbs: W07_VERBS,
  phrases: W07_PHRASES,
};

export const W08_VOCAB_PACK: VocabWorldPack = {
  nouns: W08_NOUNS,
  adjectives: W08_ADJECTIVES,
  verbs: W08_VERBS,
  phrases: W08_PHRASES,
};

export const W09_VOCAB_PACK: VocabWorldPack = {
  nouns: W09_NOUNS,
  adjectives: W09_ADJECTIVES,
  verbs: W09_VERBS,
  phrases: W09_PHRASES,
};

/** Combined Worlds 7–9 Vocabulary Pack (B1 Core to B1→B2 Bridge, Lv.193–288). */
export const W07_TO_09_VOCAB_PACK: VocabWorldPack = mergeVocabPacks(
  W07_VOCAB_PACK,
  W08_VOCAB_PACK,
  W09_VOCAB_PACK
);
