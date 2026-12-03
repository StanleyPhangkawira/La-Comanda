import { mergeVocabPacks, VocabWorldPack } from './vocabPackBuilders';
import { W10_NOUNS } from './w10/w10Nouns';
import { W10_ADJECTIVES } from './w10/w10Adjs';
import { W10_VERBS } from './w10/w10Verbs';
import { W10_PHRASES } from './w10/w10Phrases';
import { W11_NOUNS } from './w11/w11Nouns';
import { W11_ADJECTIVES } from './w11/w11Adjs';
import { W11_VERBS } from './w11/w11Verbs';
import { W11_PHRASES } from './w11/w11Phrases';
import { W12_NOUNS } from './w12/w12Nouns';
import { W12_ADJECTIVES } from './w12/w12Adjs';
import { W12_VERBS } from './w12/w12Verbs';
import { W12_PHRASES } from './w12/w12Phrases';

export const W10_VOCAB_PACK: VocabWorldPack = {
  nouns: W10_NOUNS,
  adjectives: W10_ADJECTIVES,
  verbs: W10_VERBS,
  phrases: W10_PHRASES,
};

export const W11_VOCAB_PACK: VocabWorldPack = {
  nouns: W11_NOUNS,
  adjectives: W11_ADJECTIVES,
  verbs: W11_VERBS,
  phrases: W11_PHRASES,
};

export const W12_VOCAB_PACK: VocabWorldPack = {
  nouns: W12_NOUNS,
  adjectives: W12_ADJECTIVES,
  verbs: W12_VERBS,
  phrases: W12_PHRASES,
};

/**
 * Combined Worlds 10–12 B2 Vocabulary Pack (Lv.289–384 · Early B2 to CEFR B2 Reading Fluency).
 */
export const W10_TO_12_VOCAB_PACK: VocabWorldPack = mergeVocabPacks(
  W10_VOCAB_PACK,
  W11_VOCAB_PACK,
  W12_VOCAB_PACK
);
