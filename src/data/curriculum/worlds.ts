import { WorldConfig } from '../../types/game';

/**
 * 12-World 2-Loop Campaign Progression (Tour 1: 1-1..12-16 = A1–A2 | Tour 2: 1-17..12-32 = B1–B2).
 * - Tour 1 worlds unlock every ~22★ (~45% of each 48★ 16-level visit).
 * - Tour 2 (`1-17`) unlocks at 260★ so high-star players can revisit World 1 early or after 12-16.
 * - W04 (Market), W05 (Coastal/Travel), W06 (Studio/Work), and W07 (Botanical/Health) are aligned
 *   to their visual venues; W10 keeps Science/Law/Hypotheticals unchanged.
 */
export const WORLDS: WorldConfig[] = [
  {
    worldNumber: 1,
    title: 'World 1: Terracotta Morning Café',
    subtitle: 'Tour 1 (1–16): Café Basics & Food · Tour 2 (17–32): Gourmet Nuance & B1 Bridge',
    domainFocus: 'Café Basics, Food, Drinks & Dining Fluency',
    requiredTotalStars: 0,
    requiredTour2Stars: 260,
  },
  {
    worldNumber: 2,
    title: 'World 2: Patio Andaluz Courtyard',
    subtitle: 'Tour 1 (1–16): Family, People & Home · Tour 2 (17–32): Heritage, Roots & Community',
    domainFocus: 'People, Family, Home & Neighborhood Life',
    requiredTotalStars: 20,
    requiredTour2Stars: 282,
  },
  {
    worldNumber: 3,
    title: 'World 3: Madrid Clockwork Brasserie',
    subtitle: 'Tour 1 (1–16): Daily Routine & Time · Tour 2 (17–32): Productivity, Eras & Deadlines',
    domainFocus: 'Daily Routine, Clocks, Habits & Time Mastery',
    requiredTotalStars: 42,
    requiredTour2Stars: 304,
  },
  {
    worldNumber: 4,
    title: 'World 4: Barcelona Market Velvet',
    subtitle: 'Tour 1 (1–16): Market, Money & Clothes · Tour 2 (17–32): Finance, Budgets & Trade',
    domainFocus: 'Shopping, Markets, Personal Finance & Commerce',
    requiredTotalStars: 64,
    requiredTour2Stars: 326,
  },
  {
    worldNumber: 5,
    title: 'World 5: Coastal Cantina Express',
    subtitle: 'Tour 1 (1–16): Transit, Travel & Weather · Tour 2 (17–32): Climate, Nature & Borders',
    domainFocus: 'City Transit, Travel, Weather & Nature Escapes',
    requiredTotalStars: 86,
    requiredTour2Stars: 348,
  },
  {
    worldNumber: 6,
    title: 'World 6: Downtown Studio & Tapas',
    subtitle: 'Tour 1 (1–16): Office, Study & Digital Tools · Tour 2 (17–32): Career, Tech & Strategy',
    domainFocus: 'Work, School, Technology & Career Strategy',
    requiredTotalStars: 108,
    requiredTour2Stars: 370,
  },
  {
    worldNumber: 7,
    title: 'World 7: Botanical Invernadero',
    subtitle: 'Tour 1 (1–16): Health, Wellness & Hobbies · Tour 2 (17–32): Psychology & Inner Life',
    domainFocus: 'Health, Body, Wellness, Hobbies & Inner Balance',
    requiredTotalStars: 130,
    requiredTour2Stars: 392,
  },
  {
    worldNumber: 8,
    title: 'World 8: Gran Gala Rooftop Bistro',
    subtitle: 'Tour 1 (1–16): Celebrations & Feelings · Tour 2 (17–32): Relationships & Subjunctive',
    domainFocus: 'Relationships, Advice, Emotions & Present Subjunctive',
    requiredTotalStars: 152,
    requiredTour2Stars: 414,
  },
  {
    worldNumber: 9,
    title: 'World 9: Amber Night-Market Plaza',
    subtitle: 'Tour 1 (1–16): Local Stories & Civic Life · Tour 2 (17–32): News, History & Passive Voice',
    domainFocus: 'News, History, Public Life & Reported Speech',
    requiredTotalStars: 174,
    requiredTour2Stars: 436,
  },
  {
    worldNumber: 10,
    title: 'World 10: Sierra Timber Chalet',
    subtitle: 'Tour 1 (1–16): Logic & Inquiry · Tour 2 (17–32): Hypotheticals, Science, Law & Debate',
    domainFocus: 'Hypotheticals, Law, Science, Debate & Si Clauses',
    requiredTotalStars: 196,
    requiredTour2Stars: 458,
  },
  {
    worldNumber: 11,
    title: 'World 11: San Sebastián Harbor Terrace',
    subtitle: 'Tour 1 (1–16): Music, Film & Arts · Tour 2 (17–32): Culture, Literature & Society',
    domainFocus: 'Culture, Literature, Arts & Complex Clauses',
    requiredTotalStars: 218,
    requiredTour2Stars: 480,
  },
  {
    worldNumber: 12,
    title: 'World 12: Gran Plaza Real Salón',
    subtitle: 'Tour 1 (1–16): Opinions & Tour 1 Finale · Tour 2 (17–32): Idioms, World Affairs & B2 Gala',
    domainFocus: 'Idioms, Nuance, World Affairs & CEFR B2 Fluency',
    requiredTotalStars: 240,
    requiredTour2Stars: 502,
  },
];
