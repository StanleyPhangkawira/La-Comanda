import { WorldConfig } from '../../types/game';

/**
 * 12-World CEFR A1 -> B2 campaign progression (32 shifts / 96★ max per world).
 * requiredTotalStars paces at ~46% (44★ per world) so casual 1★–2★ players advance smoothly.
 */
export const WORLDS: WorldConfig[] = [
  {
    worldNumber: 1,
    title: 'World 1: Opening Day at the Café',
    subtitle: 'A1 Start · Everyday Basics, Food, Numbers 1–20 & Ser',
    domainFocus: 'Everyday Basics, Food, Numbers 1–20 & Core Articles',
    requiredTotalStars: 0,
  },
  {
    worldNumber: 2,
    title: 'World 2: People, Family & Neighborhood',
    subtitle: 'A1 Complete · Family, Home, Estar, Hay & Regular Verbs',
    domainFocus: 'People, Family, Home, Possessives & Present Tense',
    requiredTotalStars: 44, // ~46% of World 1 (96★)
  },
  {
    worldNumber: 3,
    title: 'World 3: Daily Routine, Time & Market',
    subtitle: 'Early A2 · Routine, Shopping, Money, Reflexives & Stem-Changers',
    domainFocus: 'Daily Routine, Time, Shopping, Money & Gustar',
    requiredTotalStars: 88,
  },
  {
    worldNumber: 4,
    title: 'World 4: Out & About in the City',
    subtitle: 'Solid A2 · Travel, Weather, Work, Por/Para & Commands',
    domainFocus: 'Travel, City, Weather, Work/School & Irregulars',
    requiredTotalStars: 132,
  },
  {
    worldNumber: 5,
    title: 'World 5: Health, Hobbies & Past Stories',
    subtitle: 'Upper A2 · Health, Events, Object Pronouns & Preterite',
    domainFocus: 'Health, Hobbies, Events & Preterite Stories',
    requiredTotalStars: 176,
  },
  {
    worldNumber: 6,
    title: 'World 6: Memories, Opinions & Descriptions',
    subtitle: 'A2→B1 Bridge · Imperfect, Present Perfect, Comparisons & Connectors',
    domainFocus: 'Memories, Opinions, Dates & Storytelling Contrast',
    requiredTotalStars: 220,
  },
  {
    worldNumber: 7,
    title: 'World 7: Career, Finance & Planning',
    subtitle: 'B1 Core · Tech, Future, Conditional, Big Numbers & Periphrases',
    domainFocus: 'Career, Finance, Tech, Future & Polite Planning',
    requiredTotalStars: 264,
  },
  {
    worldNumber: 8,
    title: 'World 8: Relationships, Advice & Emotions',
    subtitle: 'Upper B1 · Present Subjunctive, Wishes, Doubt & Advice',
    domainFocus: 'Relationships, Advice, Emotions & Present Subjunctive',
    requiredTotalStars: 308,
  },
  {
    worldNumber: 9,
    title: 'World 9: News, History & Public Life',
    subtitle: 'B1→B2 Bridge · Media, Pluperfect, Passive Se & Reported Speech',
    domainFocus: 'News, History, Media, Passive Voice & Reporting',
    requiredTotalStars: 352,
  },
  {
    worldNumber: 10,
    title: 'World 10: Hypotheticals, Science & Debate',
    subtitle: 'Early B2 · Law, Imperfect Subjunctive, Si Clauses & Concession',
    domainFocus: 'Hypotheticals, Law, Science, Debate & Si Clauses',
    requiredTotalStars: 396,
  },
  {
    worldNumber: 11,
    title: 'World 11: Culture, Literature & Society',
    subtitle: 'Solid B2 · Psychology, 3rd Conditional, Advanced Relatives & Nominalization',
    domainFocus: 'Culture, Literature, Psychology & Complex Clauses',
    requiredTotalStars: 440,
  },
  {
    worldNumber: 12,
    title: 'World 12: Idioms, Essays & B2 Fluency',
    subtitle: 'B2 Fluency · World Affairs, Verbs of Becoming & Reading Synthesis',
    domainFocus: 'Idioms, Nuance, World Affairs & CEFR B2 Fluency',
    requiredTotalStars: 484,
  },
];
