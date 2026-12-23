export {
  SPANISH_SYNONYM_GROUPS,
  getSpanishSynonyms,
} from './spanishSynonyms';

export {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_PHRASES,
  ALL_VERBS,
  ALMANAC_CATALOG,
  DOMAIN_LABELS,
  VOCAB_BY_ID,
  getAlmanacCatalog,
  getVocabById,
  isAlmanacCatalogBuilt,
} from './vocabCatalogData';

export {
  findVocabItemForEnglishToken,
  getEnglishMeaningVariants,
  getEnglishMultiwordPhrases,
} from './vocabCatalogEnglishIndex';

export {
  areVocabItemsEquivalent,
  expandSuppressedVocabIds,
  extractVocabItemsFromText,
  findVocabItemForToken,
  getTolerantSpanishAnswersForItem,
  getUnlockedAdjectivesUpToShift,
  getUnlockedNounsUpToShift,
  getUnlockedVerbsUpToShift,
  getVocabItemsForShift,
} from './vocabCatalogQueries';
