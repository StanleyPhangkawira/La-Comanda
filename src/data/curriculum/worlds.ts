import { WorldConfig } from '../../types/game';

export const WORLDS: WorldConfig[] = [
  {
    worldNumber: 1,
    title: 'World 1: Opening Day at the Café',
    subtitle: 'True Zero Start · Greetings, Drinks, Numbers 1–20 & Hay',
    domainFocus: 'Greetings, Café, Numbers 1–20 & Tener Idioms',
    requiredTotalStars: 0,
  },
  {
    worldNumber: 2,
    title: 'World 2: Who, Where & Asking Questions',
    subtitle: 'Family, Staff, Neighborhood, Ser/Estar & Question Words',
    domainFocus: 'People, Home, Ser/Estar & Interrogatives',
    requiredTotalStars: 18, // 60% of World 1 (30★)
  },
  {
    worldNumber: 3,
    title: 'World 3: The Daily Clock & Action Verbs',
    subtitle: 'Days, Months, Clock Time, Regular Verbs & Obligations',
    domainFocus: 'Calendar, Clock Time & Present Verbs',
    requiredTotalStars: 36, // 60% of Worlds 1–2 (60★)
  },
  {
    worldNumber: 4,
    title: 'World 4: Out & About in the City',
    subtitle: 'Transit, Weather, Irregulars, Ir a, Continuous & Commands',
    domainFocus: 'Travel, Weather, Irregulars & Directions',
    requiredTotalStars: 54,
  },
  {
    worldNumber: 5,
    title: 'World 5: Market, Money & Style',
    subtitle: 'Numbers 0–9,999, Prices, Clothes, Stem-Changers & Contrast',
    domainFocus: 'Money, Numbers, Clothes & Comparisons',
    requiredTotalStars: 72,
  },
  {
    worldNumber: 6,
    title: 'World 6: Likes, Routine & Health',
    subtitle: 'Hobbies, Gustar/Doler, Health, Reflexives & Prepositions',
    domainFocus: 'Hobbies, Health, Routine & Prepositions',
    requiredTotalStars: 90,
  },
  {
    worldNumber: 7,
    title: 'World 7: Work, Study & Object Pronouns',
    subtitle: 'Office, Saber/Conocer, Por/Para & Object Pronouns',
    domainFocus: 'Work, School, Indefinites & Pronouns',
    requiredTotalStars: 108,
  },
  {
    worldNumber: 8,
    title: 'World 8: Yesterday’s Stories',
    subtitle: 'Regular & Irregular Preterite, Sandals & Present Perfect',
    domainFocus: 'Past Events, Milestones & Participles',
    requiredTotalStars: 126,
  },
  {
    worldNumber: 9,
    title: 'World 9: Memories & Storytelling',
    subtitle: 'Imperfect, Preterite vs. Imperfect, Connectors & e→i / u→ue',
    domainFocus: 'Memories, Storytelling & Connectors',
    requiredTotalStars: 144,
  },
  {
    worldNumber: 10,
    title: 'World 10: Future Dreams & Polite Service',
    subtitle: 'Simple Future, Polite Conditional, Muy/Mucho & Superlatives',
    domainFocus: 'Future Plans, Polite Requests & Nuance',
    requiredTotalStars: 162,
  },
  {
    worldNumber: 11,
    title: 'World 11: Pro Pronouns, Commands & Clauses',
    subtitle: 'Double Pronouns, Negative Commands, Periphrases & Cohesion',
    domainFocus: 'Double Pronouns, Commands & Clauses',
    requiredTotalStars: 180,
  },
  {
    worldNumber: 12,
    title: 'World 12: Connected A2 Mastery & Graduation',
    subtitle: 'Full Multi-Tense Capstone Gauntlet & CEFR A2 Graduation',
    domainFocus: 'Full CEFR A2 Synthesis & Graduation',
    requiredTotalStars: 198,
  },
];
