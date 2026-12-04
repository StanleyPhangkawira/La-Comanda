import { LevelConfig, StepDefinition, WorldConfig } from '../../types/game';
import { WORLDS } from '../../data/curriculum/worlds';

export const DE_WORLDS: WorldConfig[] = WORLDS.map((w) => ({ ...w }));

export const DE_STEPS: StepDefinition[] = [
  { stepNumber: 1, sector: 1, sectorName: "World 1: Terracotta Morning Café", title: "Definite Articles (der / die / das)", shortTag: "der / die / das", summary: "Match masculine (der), feminine (die), and neuter (das) nouns.", grammarRule: "Every German noun has one of three genders: der (m.), die (f.), das (n.).", examples: [{"es": "der Kaffee", "en": "the coffee"}, {"es": "die Milch", "en": "the milk"}, {"es": "das Wasser", "en": "the water"}] },
  { stepNumber: 2, sector: 1, sectorName: "World 1: Terracotta Morning Café", title: "Indefinite Articles & Plurals (ein / eine)", shortTag: "ein / eine / Pl.", summary: "Use ein (m./n.) and eine (f.), and form noun plurals with die.", grammarRule: "ein for masculine & neuter, eine for feminine; all plurals take die.", examples: [{"es": "ein Kaffee", "en": "a coffee"}, {"es": "eine Tasse", "en": "a cup"}, {"es": "die Tassen", "en": "the cups"}] },
  { stepNumber: 3, sector: 1, sectorName: "World 1: Terracotta Morning Café", title: "sein & haben (To Be / To Have)", shortTag: "sein / haben", summary: "Conjugate the two most essential German verbs in present tense.", grammarRule: "ich bin / du bist / er ist; ich habe / du hast / er hat.", examples: [{"es": "Ich bin hier.", "en": "I am here."}, {"es": "Wir haben Kaffee.", "en": "We have coffee."}] },
  { stepNumber: 4, sector: 1, sectorName: "World 1: Terracotta Morning Café", title: "Present Tense Regular Verbs", shortTag: "-e, -st, -t, -en", summary: "Conjugate regular German verbs across all persons.", grammarRule: "Stem + -e (ich), -st (du), -t (er/sie/es/ihr), -en (wir/sie/Sie).", examples: [{"es": "Ich trinke Tee.", "en": "I drink tea."}, {"es": "Sie wohnt hier.", "en": "She lives here."}] },
  { stepNumber: 5, sector: 2, sectorName: "World 2: Patio Andaluz Courtyard", title: "Possessive Articles (mein / dein / sein)", shortTag: "mein / dein / ihr", summary: "Show ownership matching noun gender.", grammarRule: "Add -e for feminine and plural nouns: mein Tisch, meine Tasse.", examples: [{"es": "mein Bruder", "en": "my brother"}, {"es": "meine Familie", "en": "my family"}] },
  { stepNumber: 6, sector: 2, sectorName: "World 2: Patio Andaluz Courtyard", title: "Negation with nicht & kein", shortTag: "nicht / kein", summary: "Negate nouns with kein/keine and verbs/adjectives with nicht.", grammarRule: "Use kein before nouns without definite articles; nicht for verbs and adjectives.", examples: [{"es": "Ich habe keinen Zucker.", "en": "I have no sugar."}, {"es": "Das ist nicht kalt.", "en": "That is not cold."}] },
  { stepNumber: 7, sector: 2, sectorName: "World 2: Patio Andaluz Courtyard", title: "W-Questions & Yes/No Inversion", shortTag: "wer / was / wo", summary: "Ask questions with W-words or verb-first inversion.", grammarRule: "In W-questions, the verb stays in position 2; in yes/no questions, verb is first.", examples: [{"es": "Wo ist der Tisch?", "en": "Where is the table?"}, {"es": "Hast du Zeit?", "en": "Do you have time?"}] },
  { stepNumber: 8, sector: 2, sectorName: "World 2: Patio Andaluz Courtyard", title: "Separable Prefix Verbs (an-, auf-, ein-)", shortTag: "aufstehen / einkaufen", summary: "Split separable prefixes to the end of main clauses.", grammarRule: "In main clauses, the conjugated stem sits in position 2 and the prefix goes to the end.", examples: [{"es": "Ich stehe früh auf.", "en": "I get up early."}, {"es": "Wir kaufen Brot ein.", "en": "We buy bread."}] },
  { stepNumber: 9, sector: 3, sectorName: "World 3: Madrid Clockwork Brasserie", title: "Telling Time & Frequency", shortTag: "um / am / jeden", summary: "Express clock times, days, and daily habits.", grammarRule: "Use um for clock times, am for days/parts of day, im for months.", examples: [{"es": "Um acht Uhr.", "en": "At eight o'clock."}, {"es": "Am Montag arbeite ich.", "en": "On Monday I work."}] },
  { stepNumber: 10, sector: 3, sectorName: "World 3: Madrid Clockwork Brasserie", title: "Accusative Case (den / einen)", shortTag: "Akkusativ: den / einen", summary: "Mark direct objects — masculine der -> den, ein -> einen.", grammarRule: "Only masculine singular changes in Accusative: der->den, ein->einen, kein->keinen.", examples: [{"es": "Ich nehme den Kaffee.", "en": "I'll take the coffee."}, {"es": "Er kauft einen Mantel.", "en": "He buys a coat."}] },
  { stepNumber: 11, sector: 3, sectorName: "World 3: Madrid Clockwork Brasserie", title: "Modal Verbs (können / müssen / wollen)", shortTag: "können / müssen", summary: "Pair a modal verb in position 2 with an infinitive at the end.", grammarRule: "Modal in pos. 2 (ich kann/muss/will), main verb infinitive at the very end.", examples: [{"es": "Ich möchte einen Tee.", "en": "I would like a tea."}, {"es": "Wir müssen zahlen.", "en": "We must pay."}] },
  { stepNumber: 12, sector: 3, sectorName: "World 3: Madrid Clockwork Brasserie", title: "Stem-Changing Present Verbs (e->i, a->ä)", shortTag: "sprechen / fahren", summary: "Apply vowel shifts in du and er/sie/es present forms.", grammarRule: "e->i/ie (sprechen->spricht, essen->isst) and a->ä (fahren->fährt) in 2nd/3rd sg.", examples: [{"es": "Er spricht Deutsch.", "en": "He speaks German."}, {"es": "Sie fährt nach Berlin.", "en": "She drives to Berlin."}] },
  { stepNumber: 13, sector: 4, sectorName: "World 4: Barcelona Market Velvet", title: "Dative Case (dem / der / den +n)", shortTag: "Dativ: dem / der", summary: "Mark indirect objects and static locations.", grammarRule: "m./n. -> dem/einem, f. -> der/einer, pl. -> den (+ -n on noun).", examples: [{"es": "Ich gebe dem Gast das Menü.", "en": "I give the guest the menu."}, {"es": "Mit der Bahn.", "en": "By train."}] },
  { stepNumber: 14, sector: 4, sectorName: "World 4: Barcelona Market Velvet", title: "Two-Way Prepositions (in / auf / an)", shortTag: "wo (Dat) vs. wohin (Akk)", summary: "Choose Dative for static location and Accusative for motion.", grammarRule: "Wo? (where) -> Dative (auf dem Tisch); Wohin? (where to) -> Accusative (auf den Tisch).", examples: [{"es": "Das Buch liegt auf dem Tisch.", "en": "The book lies on the table."}, {"es": "Ich stelle es auf den Tisch.", "en": "I put it on the table."}] },
  { stepNumber: 15, sector: 4, sectorName: "World 4: Barcelona Market Velvet", title: "Imperative Commands (Komm! / Nehmen Sie!)", shortTag: "Imperativ", summary: "Give polite Sie, informal du, and plural ihr commands.", grammarRule: "Sie-form: Verb + Sie; du-form: stem (often drop -st); ihr-form: same as ihr present.", examples: [{"es": "Nehmen Sie bitte Platz!", "en": "Please take a seat!"}, {"es": "Komm schnell!", "en": "Come quickly!"}] },
  { stepNumber: 16, sector: 4, sectorName: "World 4: Barcelona Market Velvet", title: "Perfekt with haben (ge- + -t / -en)", shortTag: "Perfekt (haben)", summary: "Talk about completed past actions using haben + Partizip II.", grammarRule: "haben in pos. 2 + Partizip II at the end (gemacht, getrunken, gegessen).", examples: [{"es": "Ich habe Kaffee gekocht.", "en": "I made coffee."}, {"es": "Wir haben viel gearbeitet.", "en": "We worked a lot."}] },
  { stepNumber: 17, sector: 5, sectorName: "World 5: Coastal Cantina Express", title: "Perfekt with sein (Movement & Change)", shortTag: "Perfekt (sein)", summary: "Use sein + Partizip II for motion or state-change verbs.", grammarRule: "Verbs of movement/change (gehen->gegangen, fahren->gefahren, bleiben->geblieben) take sein.", examples: [{"es": "Sie ist nach Hause gegangen.", "en": "She went home."}, {"es": "Wir sind früh aufgestanden.", "en": "We got up early."}] },
  { stepNumber: 18, sector: 5, sectorName: "World 5: Coastal Cantina Express", title: "Simple Past of sein, haben & Modals", shortTag: "war / hatte / konnte", summary: "Use Präteritum for sein, haben, and modal verbs in speech.", grammarRule: "In spoken German, war/hatte/konnte/musste/wollte are preferred over Perfekt.", examples: [{"es": "Das Essen war lecker.", "en": "The food was delicious."}, {"es": "Ich hatte keine Zeit.", "en": "I had no time."}] },
  { stepNumber: 19, sector: 5, sectorName: "World 5: Coastal Cantina Express", title: "Reflexive Verbs (sich freuen / sich fühlen)", shortTag: "mich / dich / sich", summary: "Use reflexive pronouns for self-care, feelings, and routines.", grammarRule: "ich->mich, du->dich, er/sie/es->sich, wir->uns, ihr->euch, sie->sich.", examples: [{"es": "Ich fühle mich gut.", "en": "I feel good."}, {"es": "Er beeilt sich.", "en": "He hurries up."}] },
  { stepNumber: 20, sector: 5, sectorName: "World 5: Coastal Cantina Express", title: "Dative Verbs (helfen / gefallen / schmecken)", shortTag: "gefällt mir / schmeckt", summary: "Use Dative pronouns with verbs like gefallen, schmecken, helfen.", grammarRule: "mir, dir, ihm, ihr, uns, euch, ihnen — e.g. Der Kaffee schmeckt mir.", examples: [{"es": "Die Suppe schmeckt mir.", "en": "I like the soup."}, {"es": "Kann ich Ihnen helfen?", "en": "Can I help you?"}] },
  { stepNumber: 21, sector: 6, sectorName: "World 6: Downtown Studio & Tapas", title: "Comparatives & Superlatives (-er / am -sten)", shortTag: "besser / am besten", summary: "Compare people, dishes, and habits with als and so...wie.", grammarRule: "Add -er for comparative (schneller als) and am ...-sten for superlative.", examples: [{"es": "Tee ist leichter als Kaffee.", "en": "Tea is lighter than coffee."}, {"es": "Das ist am besten.", "en": "That is the best."}] },
  { stepNumber: 22, sector: 6, sectorName: "World 6: Downtown Studio & Tapas", title: "Subordinate Clauses with weil & dass", shortTag: "weil / dass (Verb-End)", summary: "Send the conjugated verb to the end after weil and dass.", grammarRule: "Subordinating conjunctions kick the finite verb to the final position.", examples: [{"es": "Ich bleibe, weil es regnet.", "en": "I stay because it rains."}, {"es": "Ich glaube, dass er kommt.", "en": "I think that he is coming."}] },
  { stepNumber: 23, sector: 6, sectorName: "World 6: Downtown Studio & Tapas", title: "Conditionals with wenn (When / If)", shortTag: "wenn (Verb-End)", summary: "Express repeated conditions and 'if' clauses cleanly.", grammarRule: "wenn sends the verb to the end; if the wenn-clause comes first, main verb follows right after the comma.", examples: [{"es": "Wenn du Zeit hast, komm vorbei.", "en": "If you have time, drop by."}] },
  { stepNumber: 24, sector: 6, sectorName: "World 6: Downtown Studio & Tapas", title: "Adjective Endings (Nominative & Accusative)", shortTag: "ein guter / einen guten", summary: "Match adjective endings to article, gender, and case.", grammarRule: "After der/die/das: -e or -en; after ein/eine: carry the gender marker (-er/-e/-es).", examples: [{"es": "ein heißer Kaffee", "en": "a hot coffee"}, {"es": "Ich nehme einen heißen Kaffee.", "en": "I'll take a hot coffee."}] },
  { stepNumber: 25, sector: 7, sectorName: "World 7: Botanical Invernadero", title: "Past Time Clauses with als vs. wenn", shortTag: "als (1x Past) vs. wenn", summary: "Use als for a single past event and wenn for repeated events.", grammarRule: "als = one-time past event; wenn = present, future, or repeated past.", examples: [{"es": "Als ich klein war, wohnte ich dort.", "en": "When I was little, I lived there."}] },
  { stepNumber: 26, sector: 7, sectorName: "World 7: Botanical Invernadero", title: "Präteritum Narrative Past", shortTag: "machte / ging / kam", summary: "Read and form written past-tense stories.", grammarRule: "Regular: stem + -te; Irregular: vowel change (gehen->ging, kommen->kam).", examples: [{"es": "Der Gast bestellte eine Suppe.", "en": "The guest ordered a soup."}] },
  { stepNumber: 27, sector: 7, sectorName: "World 7: Botanical Invernadero", title: "Coordinating Connectors (denn / aber / sondern)", shortTag: "aber / sondern / denn", summary: "Link clauses without changing position-2 word order.", grammarRule: "aber, oder, und, denn, sondern sit in position 0 — verb stays in position 2.", examples: [{"es": "Nicht Tee, sondern Kaffee.", "en": "Not tea, but rather coffee."}] },
  { stepNumber: 28, sector: 7, sectorName: "World 7: Botanical Invernadero", title: "Infinitive Clauses with zu (um...zu / ohne...zu)", shortTag: "zu + Infinitiv", summary: "Attach purpose and infinitive complements cleanly.", grammarRule: "Place zu directly before the infinitive at the end (or inside separable verbs: anzufangen).", examples: [{"es": "Ich habe Lust, Deutsch zu lernen.", "en": "I feel like learning German."}] },
  { stepNumber: 29, sector: 8, sectorName: "World 8: Gran Gala Rooftop Bistro", title: "Indefinite Pronouns (etwas / nichts / jemand / niemand)", shortTag: "jemand / niemand", summary: "Talk about unspecified people and things.", grammarRule: "etwas (something), nichts (nothing), jemand (someone), niemand (no one).", examples: [{"es": "Ist jemand da?", "en": "Is someone there?"}, {"es": "Nichts ist unmöglich.", "en": "Nothing is impossible."}] },
  { stepNumber: 30, sector: 8, sectorName: "World 8: Gran Gala Rooftop Bistro", title: "Future Tense with werden (Futur I)", shortTag: "werden + Infinitiv", summary: "Express plans, predictions, and promises.", grammarRule: "Conjugated werden in pos. 2 + infinitive at the end.", examples: [{"es": "Wir werden morgen eröffnen.", "en": "We will open tomorrow."}] },
  { stepNumber: 31, sector: 8, sectorName: "World 8: Gran Gala Rooftop Bistro", title: "Relative Clauses (der / die / das)", shortTag: "Relativsatz", summary: "Describe nouns with relative pronouns matching gender and case.", grammarRule: "Relative pronoun matches the noun's gender/number and takes the case of its role in the clause.", examples: [{"es": "Das ist der Koch, der das Brot backt.", "en": "That is the chef who bakes the bread."}] },
  { stepNumber: 32, sector: 8, sectorName: "World 8: Gran Gala Rooftop Bistro", title: "Indirect Questions (ob / wann / wo)", shortTag: "ob / wissen, wo...", summary: "Embed polite questions with verb-final word order.", grammarRule: "Use ob for embedded yes/no questions; keep the verb at the end.", examples: [{"es": "Wissen Sie, ob der Tisch frei ist?", "en": "Do you know whether the table is free?"}] },
  { stepNumber: 33, sector: 9, sectorName: "World 9: Amber Night-Market Plaza", title: "Dative Adjective Endings (-en)", shortTag: "mit frischem Brot", summary: "Decline adjectives after articles in Dative (-en).", grammarRule: "After any definite/indefinite article in Dative, adjectives always take -en.", examples: [{"es": "In dem kleinen Café.", "en": "In the small café."}] },
  { stepNumber: 34, sector: 9, sectorName: "World 9: Amber Night-Market Plaza", title: "Prepositional Adverbs (darüber / dafür / damit)", shortTag: "dafür / damit / worüber", summary: "Refer back to things with da(r)- + preposition.", grammarRule: "Use da(r)+prep for things (dafür, damit) and wo(r)+prep for questions (wofür).", examples: [{"es": "Ich danke Ihnen dafür.", "en": "I thank you for that."}] },
  { stepNumber: 35, sector: 9, sectorName: "World 9: Amber Night-Market Plaza", title: "Concessive Clauses (obwohl vs. trotzdem)", shortTag: "obwohl / trotzdem", summary: "Contrast expectations using subordinate obwohl or adverbial trotzdem.", grammarRule: "obwohl sends verb to end; trotzdem sits in pos. 1 followed immediately by the verb.", examples: [{"es": "Obwohl es kalt ist, sitzen wir draußen.", "en": "Although it is cold, we sit outside."}] },
  { stepNumber: 36, sector: 9, sectorName: "World 9: Amber Night-Market Plaza", title: "Double Connectors (sowohl...als auch / weder...noch)", shortTag: "entweder...oder", summary: "Balance parallel ideas with paired connectors.", grammarRule: "entweder...oder (either...or), weder...noch (neither...nor), nicht nur...sondern auch.", examples: [{"es": "Entweder Kaffee oder Tee.", "en": "Either coffee or tea."}] },
  { stepNumber: 37, sector: 10, sectorName: "World 10: Sierra Timber Chalet", title: "Konjunktiv II: Polite Requests (hätte / wäre / würde)", shortTag: "hätte / wäre / würde", summary: "Make polite bistro requests and express wishes.", grammarRule: "Ich hätte gern..., Könnten Sie..., Ich würde gern...", examples: [{"es": "Ich hätte gern einen Espresso.", "en": "I would like an espresso."}, {"es": "Wäre das möglich?", "en": "Would that be possible?"}] },
  { stepNumber: 38, sector: 10, sectorName: "World 10: Sierra Timber Chalet", title: "Passive Voice Present (wird gemacht)", shortTag: "Passiv: werden + P.II", summary: "Focus on the action or dish rather than who did it.", grammarRule: "Conjugated werden + Partizip II at the end; agent with von + Dat.", examples: [{"es": "Das Brot wird frisch gebacken.", "en": "The bread is baked fresh."}] },
  { stepNumber: 39, sector: 10, sectorName: "World 10: Sierra Timber Chalet", title: "Genitive Case (des / der + -(e)s)", shortTag: "Genitiv: des / wegen", summary: "Express formal possession and Genitive prepositions (wegen, trotz, während).", grammarRule: "m./n. -> des + -(e)s; f./pl. -> der. Used with wegen, trotz, während.", examples: [{"es": "Trotz des Regens ist das Café voll.", "en": "Despite the rain, the café is full."}] },
  { stepNumber: 40, sector: 10, sectorName: "World 10: Sierra Timber Chalet", title: "Plusquamperfekt (hatte / war + P.II)", shortTag: "Plusquamperfekt", summary: "Describe an earlier past event before another past event.", grammarRule: "hatte/war + Partizip II, often paired with nachdem.", examples: [{"es": "Nachdem wir gegessen hatten, gingen wir los.", "en": "After we had eaten, we headed out."}] },
  { stepNumber: 41, sector: 11, sectorName: "World 11: San Sebastián Harbor Terrace", title: "Passive Past & Modal Passive", shortTag: "wurde / kann...werden", summary: "Form past passive (wurde + P.II) and modal passive (muss + P.II + werden).", grammarRule: "Das Menü wurde geändert; Der Tisch muss reserviert werden.", examples: [{"es": "Die Rechnung wurde schon bezahlt.", "en": "The bill was already paid."}] },
  { stepNumber: 42, sector: 11, sectorName: "World 11: San Sebastián Harbor Terrace", title: "Konjunktiv II Hypotheticals (Wenn ich ... hätte)", shortTag: "Wenn...hätte, würde...", summary: "Express unreal present and past hypotheticals.", grammarRule: "Wenn ich mehr Zeit hätte, würde ich reisen.", examples: [{"es": "Wenn ich mehr Zeit hätte, würde ich kochen.", "en": "If I had more time, I would cook."}] },
  { stepNumber: 43, sector: 11, sectorName: "World 11: San Sebastián Harbor Terrace", title: "Temporal Clauses (während / bevor / sobald / seitdem)", shortTag: "während / bevor / sobald", summary: "Sequence complex timelines precisely.", grammarRule: "während (while), bevor (before), sobald (as soon as), seitdem (since).", examples: [{"es": "Sobald der Gast ankommt, servieren wir.", "en": "As soon as the guest arrives, we serve."}] },
  { stepNumber: 44, sector: 11, sectorName: "World 11: San Sebastián Harbor Terrace", title: "Zustandspassiv (State Passive: ist geöffnet)", shortTag: "sein + Partizip II", summary: "Describe resulting states rather than active processes.", grammarRule: "Die Tür ist geöffnet (state) vs. Die Tür wird geöffnet (process).", examples: [{"es": "Der Tisch ist schon reserviert.", "en": "The table is already reserved."}] },
  { stepNumber: 45, sector: 12, sectorName: "World 12: Gran Plaza Real Salón", title: "Extended Participles (Partizip I & II as Adjectives)", shortTag: "der lächelnde Gast", summary: "Use present (-end) and past participles as concise modifiers.", grammarRule: "der frisch gebackene Kuchen; die wartenden Gäste.", examples: [{"es": "der frisch gebackene Kuchen", "en": "the freshly baked cake"}] },
  { stepNumber: 46, sector: 12, sectorName: "World 12: Gran Plaza Real Salón", title: "Konjunktiv I Reported Speech", shortTag: "er sagte, er sei/habe", summary: "Report news, quotes, and reviews in formal B2 German.", grammarRule: "Use sei, habe, könne, werde for journalistic indirect speech.", examples: [{"es": "Die Zeitung schreibt, das Lokal sei voll.", "en": "The paper writes that the venue is full."}] },
  { stepNumber: 47, sector: 12, sectorName: "World 12: Gran Plaza Real Salón", title: "Advanced Relative Pronouns (dessen / deren / womit)", shortTag: "dessen / deren / was", summary: "Build nuanced B2 clauses with Genitive and neuter relatives.", grammarRule: "dessen (m./n. whose), deren (f./pl. whose), was (after alles/etwas/nichts).", examples: [{"es": "Der Gast, dessen Tasche hier liegt...", "en": "The guest whose bag is lying here..."}] },
  { stepNumber: 48, sector: 12, sectorName: "World 12: Gran Plaza Real Salón", title: "B2 Discourse Cohesion & Nominalization", shortTag: "hingegen / folglich / zum", summary: "Link arguments formally and turn verbs into nouns.", grammarRule: "infinitive -> das + capitalized verb; formal links: allerdings, hingegen, folglich.", examples: [{"es": "Das Kochen macht Freude; allerdings braucht es Geduld.", "en": "Cooking brings joy; however, it takes patience."}] },
];

export const DE_LEVELS: LevelConfig[] = [
  {
    "levelNumber": 1,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 01 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [],
    "vocabFocusShift": 1,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7593
  },
  {
    "levelNumber": 2,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 02 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [],
    "vocabFocusShift": 2,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7586
  },
  {
    "levelNumber": 3,
    "sector": 1,
    "type": "Grammar",
    "title": "Shift 03 · Definite Articles (der / die / das)",
    "subtitle": "Step 1: der / die / das",
    "primaryStep": 1,
    "legacySteps": [],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7579
  },
  {
    "levelNumber": 4,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 04 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1
    ],
    "vocabFocusShift": 4,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7572
  },
  {
    "levelNumber": 5,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 05 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1
    ],
    "vocabFocusShift": 5,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7565
  },
  {
    "levelNumber": 6,
    "sector": 1,
    "type": "Grammar",
    "title": "Shift 06 · Indefinite Articles & Plurals (ein / eine)",
    "subtitle": "Step 2: ein / eine / Pl.",
    "primaryStep": 2,
    "legacySteps": [
      1
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7558
  },
  {
    "levelNumber": 7,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 07 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2
    ],
    "vocabFocusShift": 7,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7551
  },
  {
    "levelNumber": 8,
    "sector": 1,
    "type": "Review",
    "title": "Shift 08 · Morning Café SRS Review",
    "subtitle": "Spaced Repetition: Café Drinks, Bakery & Basics & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      1,
      2
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7544
  },
  {
    "levelNumber": 9,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 09 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2
    ],
    "vocabFocusShift": 9,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7537
  },
  {
    "levelNumber": 10,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 10 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2
    ],
    "vocabFocusShift": 10,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7530
  },
  {
    "levelNumber": 11,
    "sector": 1,
    "type": "Grammar",
    "title": "Shift 11 · sein & haben (To Be / To Have)",
    "subtitle": "Step 3: sein / haben",
    "primaryStep": 3,
    "legacySteps": [
      1,
      2
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7523
  },
  {
    "levelNumber": 12,
    "sector": 1,
    "type": "Message",
    "title": "Shift 12 · Morning Café Mini-Note",
    "subtitle": "Multi-Blank Note: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7516
  },
  {
    "levelNumber": 13,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 13 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": 13,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7509
  },
  {
    "levelNumber": 14,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 14 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": 14,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7502
  },
  {
    "levelNumber": 15,
    "sector": 1,
    "type": "Review",
    "title": "Shift 15 · Morning Café SRS Review",
    "subtitle": "Spaced Repetition: Café Drinks, Bakery & Basics & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7495
  },
  {
    "levelNumber": 16,
    "sector": 1,
    "type": "Boss",
    "title": "Shift 16 · Morning Café Mid-Boss",
    "subtitle": "Tour 1 Finale: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 7488
  },
  {
    "levelNumber": 17,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 17 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": 17,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7481
  },
  {
    "levelNumber": 18,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 18 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": 18,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7474
  },
  {
    "levelNumber": 19,
    "sector": 2,
    "type": "Grammar",
    "title": "Shift 19 · Present Tense Regular Verbs",
    "subtitle": "Step 4: -e, -st, -t, -en",
    "primaryStep": 4,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7467
  },
  {
    "levelNumber": 20,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 20 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3,
      4
    ],
    "vocabFocusShift": 20,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7460
  },
  {
    "levelNumber": 21,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 21 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3,
      4
    ],
    "vocabFocusShift": 21,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7453
  },
  {
    "levelNumber": 22,
    "sector": 2,
    "type": "Grammar",
    "title": "Shift 22 · Possessive Articles (mein / dein / sein)",
    "subtitle": "Step 5: mein / dein / ihr",
    "primaryStep": 5,
    "legacySteps": [
      1,
      2,
      3,
      4
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7446
  },
  {
    "levelNumber": 23,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 23 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      2,
      3,
      4,
      5
    ],
    "vocabFocusShift": 23,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7439
  },
  {
    "levelNumber": 24,
    "sector": 2,
    "type": "Review",
    "title": "Shift 24 · Courtyard Home SRS Review",
    "subtitle": "Spaced Repetition: Family, People & Home & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      2,
      3,
      4,
      5
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7432
  },
  {
    "levelNumber": 25,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 25 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      2,
      3,
      4,
      5
    ],
    "vocabFocusShift": 25,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7425
  },
  {
    "levelNumber": 26,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 26 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      2,
      3,
      4,
      5
    ],
    "vocabFocusShift": 26,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7418
  },
  {
    "levelNumber": 27,
    "sector": 2,
    "type": "Grammar",
    "title": "Shift 27 · Negation with nicht & kein",
    "subtitle": "Step 6: nicht / kein",
    "primaryStep": 6,
    "legacySteps": [
      2,
      3,
      4,
      5
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7411
  },
  {
    "levelNumber": 28,
    "sector": 2,
    "type": "Message",
    "title": "Shift 28 · Courtyard Home Mini-Note",
    "subtitle": "Multi-Blank Note: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7404
  },
  {
    "levelNumber": 29,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 29 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": 29,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7397
  },
  {
    "levelNumber": 30,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 30 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": 30,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7390
  },
  {
    "levelNumber": 31,
    "sector": 2,
    "type": "Review",
    "title": "Shift 31 · Courtyard Home SRS Review",
    "subtitle": "Spaced Repetition: Family, People & Home & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7383
  },
  {
    "levelNumber": 32,
    "sector": 2,
    "type": "Boss",
    "title": "Shift 32 · Courtyard Home Mid-Boss",
    "subtitle": "Tour 1 Finale: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 7376
  },
  {
    "levelNumber": 33,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 33 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": 33,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7369
  },
  {
    "levelNumber": 34,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 34 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": 34,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7362
  },
  {
    "levelNumber": 35,
    "sector": 3,
    "type": "Grammar",
    "title": "Shift 35 · W-Questions & Yes/No Inversion",
    "subtitle": "Step 7: wer / was / wo",
    "primaryStep": 7,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7355
  },
  {
    "levelNumber": 36,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 36 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      4,
      5,
      6,
      7
    ],
    "vocabFocusShift": 36,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7348
  },
  {
    "levelNumber": 37,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 37 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      4,
      5,
      6,
      7
    ],
    "vocabFocusShift": 37,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7341
  },
  {
    "levelNumber": 38,
    "sector": 3,
    "type": "Grammar",
    "title": "Shift 38 · Separable Prefix Verbs (an-, auf-, ein-)",
    "subtitle": "Step 8: aufstehen / einkaufen",
    "primaryStep": 8,
    "legacySteps": [
      4,
      5,
      6,
      7
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7334
  },
  {
    "levelNumber": 39,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 39 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      5,
      6,
      7,
      8
    ],
    "vocabFocusShift": 39,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7327
  },
  {
    "levelNumber": 40,
    "sector": 3,
    "type": "Review",
    "title": "Shift 40 · Clockwork Brasserie SRS Review",
    "subtitle": "Spaced Repetition: Daily Routine, Clocks & Habits & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      5,
      6,
      7,
      8
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7320
  },
  {
    "levelNumber": 41,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 41 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      5,
      6,
      7,
      8
    ],
    "vocabFocusShift": 41,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7313
  },
  {
    "levelNumber": 42,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 42 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      5,
      6,
      7,
      8
    ],
    "vocabFocusShift": 42,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7306
  },
  {
    "levelNumber": 43,
    "sector": 3,
    "type": "Grammar",
    "title": "Shift 43 · Telling Time & Frequency",
    "subtitle": "Step 9: um / am / jeden",
    "primaryStep": 9,
    "legacySteps": [
      5,
      6,
      7,
      8
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7299
  },
  {
    "levelNumber": 44,
    "sector": 3,
    "type": "Message",
    "title": "Shift 44 · Clockwork Brasserie Mini-Note",
    "subtitle": "Multi-Blank Note: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7292
  },
  {
    "levelNumber": 45,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 45 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": 45,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7285
  },
  {
    "levelNumber": 46,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 46 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": 46,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7278
  },
  {
    "levelNumber": 47,
    "sector": 3,
    "type": "Review",
    "title": "Shift 47 · Clockwork Brasserie SRS Review",
    "subtitle": "Spaced Repetition: Daily Routine, Clocks & Habits & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7271
  },
  {
    "levelNumber": 48,
    "sector": 3,
    "type": "Boss",
    "title": "Shift 48 · Clockwork Brasserie Mid-Boss",
    "subtitle": "Tour 1 Finale: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 7264
  },
  {
    "levelNumber": 49,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 49 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": 49,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7257
  },
  {
    "levelNumber": 50,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 50 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": 50,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7250
  },
  {
    "levelNumber": 51,
    "sector": 4,
    "type": "Grammar",
    "title": "Shift 51 · Accusative Case (den / einen)",
    "subtitle": "Step 10: Akkusativ: den / einen",
    "primaryStep": 10,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7243
  },
  {
    "levelNumber": 52,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 52 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      7,
      8,
      9,
      10
    ],
    "vocabFocusShift": 52,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7236
  },
  {
    "levelNumber": 53,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 53 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      7,
      8,
      9,
      10
    ],
    "vocabFocusShift": 53,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7229
  },
  {
    "levelNumber": 54,
    "sector": 4,
    "type": "Grammar",
    "title": "Shift 54 · Modal Verbs (können / müssen / wollen)",
    "subtitle": "Step 11: können / müssen",
    "primaryStep": 11,
    "legacySteps": [
      7,
      8,
      9,
      10
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7222
  },
  {
    "levelNumber": 55,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 55 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      8,
      9,
      10,
      11
    ],
    "vocabFocusShift": 55,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7215
  },
  {
    "levelNumber": 56,
    "sector": 4,
    "type": "Review",
    "title": "Shift 56 · Market Velvet SRS Review",
    "subtitle": "Spaced Repetition: Market, Money & Clothes & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      8,
      9,
      10,
      11
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7208
  },
  {
    "levelNumber": 57,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 57 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      8,
      9,
      10,
      11
    ],
    "vocabFocusShift": 57,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7201
  },
  {
    "levelNumber": 58,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 58 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      8,
      9,
      10,
      11
    ],
    "vocabFocusShift": 58,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7194
  },
  {
    "levelNumber": 59,
    "sector": 4,
    "type": "Grammar",
    "title": "Shift 59 · Stem-Changing Present Verbs (e->i, a->ä)",
    "subtitle": "Step 12: sprechen / fahren",
    "primaryStep": 12,
    "legacySteps": [
      8,
      9,
      10,
      11
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7187
  },
  {
    "levelNumber": 60,
    "sector": 4,
    "type": "Message",
    "title": "Shift 60 · Market Velvet Mini-Note",
    "subtitle": "Multi-Blank Note: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7180
  },
  {
    "levelNumber": 61,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 61 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": 61,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7173
  },
  {
    "levelNumber": 62,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 62 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": 62,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7166
  },
  {
    "levelNumber": 63,
    "sector": 4,
    "type": "Review",
    "title": "Shift 63 · Market Velvet SRS Review",
    "subtitle": "Spaced Repetition: Market, Money & Clothes & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7159
  },
  {
    "levelNumber": 64,
    "sector": 4,
    "type": "Boss",
    "title": "Shift 64 · Market Velvet Mid-Boss",
    "subtitle": "Tour 1 Finale: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 7152
  },
  {
    "levelNumber": 65,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 65 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": 65,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7145
  },
  {
    "levelNumber": 66,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 66 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": 66,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7138
  },
  {
    "levelNumber": 67,
    "sector": 5,
    "type": "Grammar",
    "title": "Shift 67 · Dative Case (dem / der / den +n)",
    "subtitle": "Step 13: Dativ: dem / der",
    "primaryStep": 13,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7131
  },
  {
    "levelNumber": 68,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 68 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      10,
      11,
      12,
      13
    ],
    "vocabFocusShift": 68,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7124
  },
  {
    "levelNumber": 69,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 69 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      10,
      11,
      12,
      13
    ],
    "vocabFocusShift": 69,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7117
  },
  {
    "levelNumber": 70,
    "sector": 5,
    "type": "Grammar",
    "title": "Shift 70 · Two-Way Prepositions (in / auf / an)",
    "subtitle": "Step 14: wo (Dat) vs. wohin (Akk)",
    "primaryStep": 14,
    "legacySteps": [
      10,
      11,
      12,
      13
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7110
  },
  {
    "levelNumber": 71,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 71 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      11,
      12,
      13,
      14
    ],
    "vocabFocusShift": 71,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7103
  },
  {
    "levelNumber": 72,
    "sector": 5,
    "type": "Review",
    "title": "Shift 72 · Coastal Cantina SRS Review",
    "subtitle": "Spaced Repetition: Transit, Travel & Weather & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      11,
      12,
      13,
      14
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7096
  },
  {
    "levelNumber": 73,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 73 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      11,
      12,
      13,
      14
    ],
    "vocabFocusShift": 73,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7089
  },
  {
    "levelNumber": 74,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 74 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      11,
      12,
      13,
      14
    ],
    "vocabFocusShift": 74,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7082
  },
  {
    "levelNumber": 75,
    "sector": 5,
    "type": "Grammar",
    "title": "Shift 75 · Imperative Commands (Komm! / Nehmen Sie!)",
    "subtitle": "Step 15: Imperativ",
    "primaryStep": 15,
    "legacySteps": [
      11,
      12,
      13,
      14
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7075
  },
  {
    "levelNumber": 76,
    "sector": 5,
    "type": "Message",
    "title": "Shift 76 · Coastal Cantina Mini-Note",
    "subtitle": "Multi-Blank Note: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7068
  },
  {
    "levelNumber": 77,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 77 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": 77,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7061
  },
  {
    "levelNumber": 78,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 78 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": 78,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7054
  },
  {
    "levelNumber": 79,
    "sector": 5,
    "type": "Review",
    "title": "Shift 79 · Coastal Cantina SRS Review",
    "subtitle": "Spaced Repetition: Transit, Travel & Weather & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7047
  },
  {
    "levelNumber": 80,
    "sector": 5,
    "type": "Boss",
    "title": "Shift 80 · Coastal Cantina Mid-Boss",
    "subtitle": "Tour 1 Finale: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 7040
  },
  {
    "levelNumber": 81,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 81 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": 81,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7033
  },
  {
    "levelNumber": 82,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 82 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": 82,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7026
  },
  {
    "levelNumber": 83,
    "sector": 6,
    "type": "Grammar",
    "title": "Shift 83 · Perfekt with haben (ge- + -t / -en)",
    "subtitle": "Step 16: Perfekt (haben)",
    "primaryStep": 16,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7019
  },
  {
    "levelNumber": 84,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 84 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      13,
      14,
      15,
      16
    ],
    "vocabFocusShift": 84,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7012
  },
  {
    "levelNumber": 85,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 85 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      13,
      14,
      15,
      16
    ],
    "vocabFocusShift": 85,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7005
  },
  {
    "levelNumber": 86,
    "sector": 6,
    "type": "Grammar",
    "title": "Shift 86 · Perfekt with sein (Movement & Change)",
    "subtitle": "Step 17: Perfekt (sein)",
    "primaryStep": 17,
    "legacySteps": [
      13,
      14,
      15,
      16
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6998
  },
  {
    "levelNumber": 87,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 87 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      14,
      15,
      16,
      17
    ],
    "vocabFocusShift": 87,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6991
  },
  {
    "levelNumber": 88,
    "sector": 6,
    "type": "Review",
    "title": "Shift 88 · Downtown Studio SRS Review",
    "subtitle": "Spaced Repetition: Office, Study & Digital Tools & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      14,
      15,
      16,
      17
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6984
  },
  {
    "levelNumber": 89,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 89 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      14,
      15,
      16,
      17
    ],
    "vocabFocusShift": 89,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6977
  },
  {
    "levelNumber": 90,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 90 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      14,
      15,
      16,
      17
    ],
    "vocabFocusShift": 90,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6970
  },
  {
    "levelNumber": 91,
    "sector": 6,
    "type": "Grammar",
    "title": "Shift 91 · Simple Past of sein, haben & Modals",
    "subtitle": "Step 18: war / hatte / konnte",
    "primaryStep": 18,
    "legacySteps": [
      14,
      15,
      16,
      17
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6963
  },
  {
    "levelNumber": 92,
    "sector": 6,
    "type": "Message",
    "title": "Shift 92 · Downtown Studio Mini-Note",
    "subtitle": "Multi-Blank Note: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6956
  },
  {
    "levelNumber": 93,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 93 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": 93,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6949
  },
  {
    "levelNumber": 94,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 94 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": 94,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6942
  },
  {
    "levelNumber": 95,
    "sector": 6,
    "type": "Review",
    "title": "Shift 95 · Downtown Studio SRS Review",
    "subtitle": "Spaced Repetition: Office, Study & Digital Tools & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6935
  },
  {
    "levelNumber": 96,
    "sector": 6,
    "type": "Boss",
    "title": "Shift 96 · Downtown Studio Mid-Boss",
    "subtitle": "Tour 1 Finale: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6928
  },
  {
    "levelNumber": 97,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 97 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": 97,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6921
  },
  {
    "levelNumber": 98,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 98 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": 98,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6914
  },
  {
    "levelNumber": 99,
    "sector": 7,
    "type": "Grammar",
    "title": "Shift 99 · Reflexive Verbs (sich freuen / sich fühlen)",
    "subtitle": "Step 19: mich / dich / sich",
    "primaryStep": 19,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6907
  },
  {
    "levelNumber": 100,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 100 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      16,
      17,
      18,
      19
    ],
    "vocabFocusShift": 100,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6900
  },
  {
    "levelNumber": 101,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 101 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      16,
      17,
      18,
      19
    ],
    "vocabFocusShift": 101,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6893
  },
  {
    "levelNumber": 102,
    "sector": 7,
    "type": "Grammar",
    "title": "Shift 102 · Dative Verbs (helfen / gefallen / schmecken)",
    "subtitle": "Step 20: gefällt mir / schmeckt",
    "primaryStep": 20,
    "legacySteps": [
      16,
      17,
      18,
      19
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6886
  },
  {
    "levelNumber": 103,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 103 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      17,
      18,
      19,
      20
    ],
    "vocabFocusShift": 103,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6879
  },
  {
    "levelNumber": 104,
    "sector": 7,
    "type": "Review",
    "title": "Shift 104 · Invernadero SRS Review",
    "subtitle": "Spaced Repetition: Health, Wellness & Hobbies & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      17,
      18,
      19,
      20
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6872
  },
  {
    "levelNumber": 105,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 105 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      17,
      18,
      19,
      20
    ],
    "vocabFocusShift": 105,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6865
  },
  {
    "levelNumber": 106,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 106 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      17,
      18,
      19,
      20
    ],
    "vocabFocusShift": 106,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6858
  },
  {
    "levelNumber": 107,
    "sector": 7,
    "type": "Grammar",
    "title": "Shift 107 · Comparatives & Superlatives (-er / am -sten)",
    "subtitle": "Step 21: besser / am besten",
    "primaryStep": 21,
    "legacySteps": [
      17,
      18,
      19,
      20
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6851
  },
  {
    "levelNumber": 108,
    "sector": 7,
    "type": "Message",
    "title": "Shift 108 · Invernadero Mini-Note",
    "subtitle": "Multi-Blank Note: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6844
  },
  {
    "levelNumber": 109,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 109 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": 109,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6837
  },
  {
    "levelNumber": 110,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 110 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": 110,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6830
  },
  {
    "levelNumber": 111,
    "sector": 7,
    "type": "Review",
    "title": "Shift 111 · Invernadero SRS Review",
    "subtitle": "Spaced Repetition: Health, Wellness & Hobbies & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6823
  },
  {
    "levelNumber": 112,
    "sector": 7,
    "type": "Boss",
    "title": "Shift 112 · Invernadero Mid-Boss",
    "subtitle": "Tour 1 Finale: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6816
  },
  {
    "levelNumber": 113,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 113 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": 113,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6809
  },
  {
    "levelNumber": 114,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 114 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": 114,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6802
  },
  {
    "levelNumber": 115,
    "sector": 8,
    "type": "Grammar",
    "title": "Shift 115 · Subordinate Clauses with weil & dass",
    "subtitle": "Step 22: weil / dass (Verb-End)",
    "primaryStep": 22,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6795
  },
  {
    "levelNumber": 116,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 116 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      19,
      20,
      21,
      22
    ],
    "vocabFocusShift": 116,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6788
  },
  {
    "levelNumber": 117,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 117 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      19,
      20,
      21,
      22
    ],
    "vocabFocusShift": 117,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6781
  },
  {
    "levelNumber": 118,
    "sector": 8,
    "type": "Grammar",
    "title": "Shift 118 · Conditionals with wenn (When / If)",
    "subtitle": "Step 23: wenn (Verb-End)",
    "primaryStep": 23,
    "legacySteps": [
      19,
      20,
      21,
      22
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6774
  },
  {
    "levelNumber": 119,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 119 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      20,
      21,
      22,
      23
    ],
    "vocabFocusShift": 119,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6767
  },
  {
    "levelNumber": 120,
    "sector": 8,
    "type": "Review",
    "title": "Shift 120 · Rooftop Gala SRS Review",
    "subtitle": "Spaced Repetition: Celebrations & Feelings & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      20,
      21,
      22,
      23
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6760
  },
  {
    "levelNumber": 121,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 121 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      20,
      21,
      22,
      23
    ],
    "vocabFocusShift": 121,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6753
  },
  {
    "levelNumber": 122,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 122 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      20,
      21,
      22,
      23
    ],
    "vocabFocusShift": 122,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6746
  },
  {
    "levelNumber": 123,
    "sector": 8,
    "type": "Grammar",
    "title": "Shift 123 · Adjective Endings (Nominative & Accusative)",
    "subtitle": "Step 24: ein guter / einen guten",
    "primaryStep": 24,
    "legacySteps": [
      20,
      21,
      22,
      23
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6739
  },
  {
    "levelNumber": 124,
    "sector": 8,
    "type": "Message",
    "title": "Shift 124 · Rooftop Gala Mini-Note",
    "subtitle": "Multi-Blank Note: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6732
  },
  {
    "levelNumber": 125,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 125 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": 125,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6725
  },
  {
    "levelNumber": 126,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 126 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": 126,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6718
  },
  {
    "levelNumber": 127,
    "sector": 8,
    "type": "Review",
    "title": "Shift 127 · Rooftop Gala SRS Review",
    "subtitle": "Spaced Repetition: Celebrations & Feelings & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6711
  },
  {
    "levelNumber": 128,
    "sector": 8,
    "type": "Boss",
    "title": "Shift 128 · Rooftop Gala Mid-Boss",
    "subtitle": "Tour 1 Finale: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6704
  },
  {
    "levelNumber": 129,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 129 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": 129,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6697
  },
  {
    "levelNumber": 130,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 130 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": 130,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6690
  },
  {
    "levelNumber": 131,
    "sector": 9,
    "type": "Grammar",
    "title": "Shift 131 · Past Time Clauses with als vs. wenn",
    "subtitle": "Step 25: als (1x Past) vs. wenn",
    "primaryStep": 25,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6683
  },
  {
    "levelNumber": 132,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 132 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      22,
      23,
      24,
      25
    ],
    "vocabFocusShift": 132,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6676
  },
  {
    "levelNumber": 133,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 133 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      22,
      23,
      24,
      25
    ],
    "vocabFocusShift": 133,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6669
  },
  {
    "levelNumber": 134,
    "sector": 9,
    "type": "Grammar",
    "title": "Shift 134 · Präteritum Narrative Past",
    "subtitle": "Step 26: machte / ging / kam",
    "primaryStep": 26,
    "legacySteps": [
      22,
      23,
      24,
      25
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6662
  },
  {
    "levelNumber": 135,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 135 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      23,
      24,
      25,
      26
    ],
    "vocabFocusShift": 135,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6655
  },
  {
    "levelNumber": 136,
    "sector": 9,
    "type": "Review",
    "title": "Shift 136 · Night-Market Plaza SRS Review",
    "subtitle": "Spaced Repetition: Local Stories & Civic Life & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      23,
      24,
      25,
      26
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6648
  },
  {
    "levelNumber": 137,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 137 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      23,
      24,
      25,
      26
    ],
    "vocabFocusShift": 137,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6641
  },
  {
    "levelNumber": 138,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 138 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      23,
      24,
      25,
      26
    ],
    "vocabFocusShift": 138,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6634
  },
  {
    "levelNumber": 139,
    "sector": 9,
    "type": "Grammar",
    "title": "Shift 139 · Coordinating Connectors (denn / aber / sondern)",
    "subtitle": "Step 27: aber / sondern / denn",
    "primaryStep": 27,
    "legacySteps": [
      23,
      24,
      25,
      26
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6627
  },
  {
    "levelNumber": 140,
    "sector": 9,
    "type": "Message",
    "title": "Shift 140 · Night-Market Plaza Mini-Note",
    "subtitle": "Multi-Blank Note: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6620
  },
  {
    "levelNumber": 141,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 141 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": 141,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6613
  },
  {
    "levelNumber": 142,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 142 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": 142,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6606
  },
  {
    "levelNumber": 143,
    "sector": 9,
    "type": "Review",
    "title": "Shift 143 · Night-Market Plaza SRS Review",
    "subtitle": "Spaced Repetition: Local Stories & Civic Life & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6599
  },
  {
    "levelNumber": 144,
    "sector": 9,
    "type": "Boss",
    "title": "Shift 144 · Night-Market Plaza Mid-Boss",
    "subtitle": "Tour 1 Finale: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6592
  },
  {
    "levelNumber": 145,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 145 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": 145,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6585
  },
  {
    "levelNumber": 146,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 146 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": 146,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6578
  },
  {
    "levelNumber": 147,
    "sector": 10,
    "type": "Grammar",
    "title": "Shift 147 · Infinitive Clauses with zu (um...zu / ohne...zu)",
    "subtitle": "Step 28: zu + Infinitiv",
    "primaryStep": 28,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6571
  },
  {
    "levelNumber": 148,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 148 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      25,
      26,
      27,
      28
    ],
    "vocabFocusShift": 148,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6564
  },
  {
    "levelNumber": 149,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 149 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      25,
      26,
      27,
      28
    ],
    "vocabFocusShift": 149,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6557
  },
  {
    "levelNumber": 150,
    "sector": 10,
    "type": "Grammar",
    "title": "Shift 150 · Indefinite Pronouns (etwas / nichts / jemand / niemand)",
    "subtitle": "Step 29: jemand / niemand",
    "primaryStep": 29,
    "legacySteps": [
      25,
      26,
      27,
      28
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6550
  },
  {
    "levelNumber": 151,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 151 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      26,
      27,
      28,
      29
    ],
    "vocabFocusShift": 151,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6543
  },
  {
    "levelNumber": 152,
    "sector": 10,
    "type": "Review",
    "title": "Shift 152 · Sierra Chalet SRS Review",
    "subtitle": "Spaced Repetition: Logic, Inquiry & Science & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      26,
      27,
      28,
      29
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6536
  },
  {
    "levelNumber": 153,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 153 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      26,
      27,
      28,
      29
    ],
    "vocabFocusShift": 153,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6529
  },
  {
    "levelNumber": 154,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 154 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      26,
      27,
      28,
      29
    ],
    "vocabFocusShift": 154,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6522
  },
  {
    "levelNumber": 155,
    "sector": 10,
    "type": "Grammar",
    "title": "Shift 155 · Future Tense with werden (Futur I)",
    "subtitle": "Step 30: werden + Infinitiv",
    "primaryStep": 30,
    "legacySteps": [
      26,
      27,
      28,
      29
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6515
  },
  {
    "levelNumber": 156,
    "sector": 10,
    "type": "Message",
    "title": "Shift 156 · Sierra Chalet Mini-Note",
    "subtitle": "Multi-Blank Note: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6508
  },
  {
    "levelNumber": 157,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 157 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": 157,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6501
  },
  {
    "levelNumber": 158,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 158 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": 158,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6494
  },
  {
    "levelNumber": 159,
    "sector": 10,
    "type": "Review",
    "title": "Shift 159 · Sierra Chalet SRS Review",
    "subtitle": "Spaced Repetition: Logic, Inquiry & Science & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6487
  },
  {
    "levelNumber": 160,
    "sector": 10,
    "type": "Boss",
    "title": "Shift 160 · Sierra Chalet Mid-Boss",
    "subtitle": "Tour 1 Finale: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 6480
  },
  {
    "levelNumber": 161,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 161 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": 161,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6473
  },
  {
    "levelNumber": 162,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 162 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": 162,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6466
  },
  {
    "levelNumber": 163,
    "sector": 11,
    "type": "Grammar",
    "title": "Shift 163 · Relative Clauses (der / die / das)",
    "subtitle": "Step 31: Relativsatz",
    "primaryStep": 31,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6459
  },
  {
    "levelNumber": 164,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 164 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      28,
      29,
      30,
      31
    ],
    "vocabFocusShift": 164,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6452
  },
  {
    "levelNumber": 165,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 165 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      28,
      29,
      30,
      31
    ],
    "vocabFocusShift": 165,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6445
  },
  {
    "levelNumber": 166,
    "sector": 11,
    "type": "Grammar",
    "title": "Shift 166 · Indirect Questions (ob / wann / wo)",
    "subtitle": "Step 32: ob / wissen, wo...",
    "primaryStep": 32,
    "legacySteps": [
      28,
      29,
      30,
      31
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6438
  },
  {
    "levelNumber": 167,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 167 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      29,
      30,
      31,
      32
    ],
    "vocabFocusShift": 167,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6431
  },
  {
    "levelNumber": 168,
    "sector": 11,
    "type": "Review",
    "title": "Shift 168 · Harbor Terrace SRS Review",
    "subtitle": "Spaced Repetition: Music, Film & Arts & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      29,
      30,
      31,
      32
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6424
  },
  {
    "levelNumber": 169,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 169 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      29,
      30,
      31,
      32
    ],
    "vocabFocusShift": 169,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6417
  },
  {
    "levelNumber": 170,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 170 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      29,
      30,
      31,
      32
    ],
    "vocabFocusShift": 170,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6410
  },
  {
    "levelNumber": 171,
    "sector": 11,
    "type": "Grammar",
    "title": "Shift 171 · Dative Adjective Endings (-en)",
    "subtitle": "Step 33: mit frischem Brot",
    "primaryStep": 33,
    "legacySteps": [
      29,
      30,
      31,
      32
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6403
  },
  {
    "levelNumber": 172,
    "sector": 11,
    "type": "Message",
    "title": "Shift 172 · Harbor Terrace Mini-Note",
    "subtitle": "Multi-Blank Note: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6396
  },
  {
    "levelNumber": 173,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 173 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": 173,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6389
  },
  {
    "levelNumber": 174,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 174 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": 174,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6382
  },
  {
    "levelNumber": 175,
    "sector": 11,
    "type": "Review",
    "title": "Shift 175 · Harbor Terrace SRS Review",
    "subtitle": "Spaced Repetition: Music, Film & Arts & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6375
  },
  {
    "levelNumber": 176,
    "sector": 11,
    "type": "Boss",
    "title": "Shift 176 · Harbor Terrace Mid-Boss",
    "subtitle": "Tour 1 Finale: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 6368
  },
  {
    "levelNumber": 177,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 177 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": 177,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6361
  },
  {
    "levelNumber": 178,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 178 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": 178,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6354
  },
  {
    "levelNumber": 179,
    "sector": 12,
    "type": "Grammar",
    "title": "Shift 179 · Prepositional Adverbs (darüber / dafür / damit)",
    "subtitle": "Step 34: dafür / damit / worüber",
    "primaryStep": 34,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6347
  },
  {
    "levelNumber": 180,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 180 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      31,
      32,
      33,
      34
    ],
    "vocabFocusShift": 180,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6340
  },
  {
    "levelNumber": 181,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 181 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      31,
      32,
      33,
      34
    ],
    "vocabFocusShift": 181,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6333
  },
  {
    "levelNumber": 182,
    "sector": 12,
    "type": "Grammar",
    "title": "Shift 182 · Concessive Clauses (obwohl vs. trotzdem)",
    "subtitle": "Step 35: obwohl / trotzdem",
    "primaryStep": 35,
    "legacySteps": [
      31,
      32,
      33,
      34
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6326
  },
  {
    "levelNumber": 183,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 183 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      32,
      33,
      34,
      35
    ],
    "vocabFocusShift": 183,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6319
  },
  {
    "levelNumber": 184,
    "sector": 12,
    "type": "Review",
    "title": "Shift 184 · Plaza Real Salón SRS Review",
    "subtitle": "Spaced Repetition: Opinions & Tour 1 Finale & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      32,
      33,
      34,
      35
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6312
  },
  {
    "levelNumber": 185,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 185 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      32,
      33,
      34,
      35
    ],
    "vocabFocusShift": 185,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6305
  },
  {
    "levelNumber": 186,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 186 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      32,
      33,
      34,
      35
    ],
    "vocabFocusShift": 186,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6298
  },
  {
    "levelNumber": 187,
    "sector": 12,
    "type": "Grammar",
    "title": "Shift 187 · Double Connectors (sowohl...als auch / weder...noch)",
    "subtitle": "Step 36: entweder...oder",
    "primaryStep": 36,
    "legacySteps": [
      32,
      33,
      34,
      35
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6291
  },
  {
    "levelNumber": 188,
    "sector": 12,
    "type": "Message",
    "title": "Shift 188 · Plaza Real Salón Mini-Note",
    "subtitle": "Multi-Blank Note: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6284
  },
  {
    "levelNumber": 189,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 189 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": 189,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6277
  },
  {
    "levelNumber": 190,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 190 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": 190,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6270
  },
  {
    "levelNumber": 191,
    "sector": 12,
    "type": "Review",
    "title": "Shift 191 · Plaza Real Salón SRS Review",
    "subtitle": "Spaced Repetition: Opinions & Tour 1 Finale & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6263
  },
  {
    "levelNumber": 192,
    "sector": 12,
    "type": "Boss",
    "title": "Shift 192 · Plaza Real Salón Mid-Boss",
    "subtitle": "Tour 1 Finale: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 6256
  },
  {
    "levelNumber": 193,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 193 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": 193,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6249
  },
  {
    "levelNumber": 194,
    "sector": 1,
    "type": "Grammar",
    "title": "Shift 194 · Konjunktiv II: Polite Requests (hätte / wäre / würde)",
    "subtitle": "Step 37: hätte / wäre / würde",
    "primaryStep": 37,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6242
  },
  {
    "levelNumber": 195,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 195 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 195,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6235
  },
  {
    "levelNumber": 196,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 196 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 196,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6228
  },
  {
    "levelNumber": 197,
    "sector": 1,
    "type": "Grammar",
    "title": "Shift 197 · Konjunktiv II: Polite Requests (hätte / wäre / würde)",
    "subtitle": "Step 37: hätte / wäre / würde",
    "primaryStep": 37,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6221
  },
  {
    "levelNumber": 198,
    "sector": 1,
    "type": "Message",
    "title": "Shift 198 · Morning Café Mini-Note",
    "subtitle": "Multi-Blank Note: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6214
  },
  {
    "levelNumber": 199,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 199 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 199,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6207
  },
  {
    "levelNumber": 200,
    "sector": 1,
    "type": "Review",
    "title": "Shift 200 · Morning Café SRS Review",
    "subtitle": "Spaced Repetition: Gourmet Nuance & Dining Fluency & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6200
  },
  {
    "levelNumber": 201,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 201 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 201,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6193
  },
  {
    "levelNumber": 202,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 202 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 202,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6186
  },
  {
    "levelNumber": 203,
    "sector": 1,
    "type": "Grammar",
    "title": "Shift 203 · Konjunktiv II: Polite Requests (hätte / wäre / würde)",
    "subtitle": "Step 37: hätte / wäre / würde",
    "primaryStep": 37,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6179
  },
  {
    "levelNumber": 204,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 204 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 204,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6172
  },
  {
    "levelNumber": 205,
    "sector": 1,
    "type": "Message",
    "title": "Shift 205 · Morning Café Mini-Note",
    "subtitle": "Multi-Blank Note: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6165
  },
  {
    "levelNumber": 206,
    "sector": 1,
    "type": "Review",
    "title": "Shift 206 · Morning Café SRS Review",
    "subtitle": "Spaced Repetition: Gourmet Nuance & Dining Fluency & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6158
  },
  {
    "levelNumber": 207,
    "sector": 1,
    "type": "Rush",
    "title": "Shift 207 · Morning Café Rush Hour",
    "subtitle": "Speed Review: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 6151
  },
  {
    "levelNumber": 208,
    "sector": 1,
    "type": "Boss",
    "title": "Shift 208 · Morning Café Grand Boss",
    "subtitle": "Tour 2 Finale: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 6144
  },
  {
    "levelNumber": 209,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 209 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 209,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6137
  },
  {
    "levelNumber": 210,
    "sector": 2,
    "type": "Grammar",
    "title": "Shift 210 · Passive Voice Present (wird gemacht)",
    "subtitle": "Step 38: Passiv: werden + P.II",
    "primaryStep": 38,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6130
  },
  {
    "levelNumber": 211,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 211 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 211,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6123
  },
  {
    "levelNumber": 212,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 212 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 212,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6116
  },
  {
    "levelNumber": 213,
    "sector": 2,
    "type": "Grammar",
    "title": "Shift 213 · Konjunktiv II: Polite Requests (hätte / wäre / würde)",
    "subtitle": "Step 37: hätte / wäre / würde",
    "primaryStep": 37,
    "legacySteps": [
      34,
      35,
      36,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6109
  },
  {
    "levelNumber": 214,
    "sector": 2,
    "type": "Message",
    "title": "Shift 214 · Courtyard Home Mini-Note",
    "subtitle": "Multi-Blank Note: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6102
  },
  {
    "levelNumber": 215,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 215 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 215,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6095
  },
  {
    "levelNumber": 216,
    "sector": 2,
    "type": "Review",
    "title": "Shift 216 · Courtyard Home SRS Review",
    "subtitle": "Spaced Repetition: Heritage, Roots & Community & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6088
  },
  {
    "levelNumber": 217,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 217 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 217,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6081
  },
  {
    "levelNumber": 218,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 218 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 218,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6074
  },
  {
    "levelNumber": 219,
    "sector": 2,
    "type": "Grammar",
    "title": "Shift 219 · Passive Voice Present (wird gemacht)",
    "subtitle": "Step 38: Passiv: werden + P.II",
    "primaryStep": 38,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6067
  },
  {
    "levelNumber": 220,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 220 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 220,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6060
  },
  {
    "levelNumber": 221,
    "sector": 2,
    "type": "Message",
    "title": "Shift 221 · Courtyard Home Mini-Note",
    "subtitle": "Multi-Blank Note: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6053
  },
  {
    "levelNumber": 222,
    "sector": 2,
    "type": "Review",
    "title": "Shift 222 · Courtyard Home SRS Review",
    "subtitle": "Spaced Repetition: Heritage, Roots & Community & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6046
  },
  {
    "levelNumber": 223,
    "sector": 2,
    "type": "Rush",
    "title": "Shift 223 · Courtyard Home Rush Hour",
    "subtitle": "Speed Review: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 6039
  },
  {
    "levelNumber": 224,
    "sector": 2,
    "type": "Boss",
    "title": "Shift 224 · Courtyard Home Grand Boss",
    "subtitle": "Tour 2 Finale: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 6032
  },
  {
    "levelNumber": 225,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 225 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 225,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6025
  },
  {
    "levelNumber": 226,
    "sector": 3,
    "type": "Grammar",
    "title": "Shift 226 · Genitive Case (des / der + -(e)s)",
    "subtitle": "Step 39: Genitiv: des / wegen",
    "primaryStep": 39,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6018
  },
  {
    "levelNumber": 227,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 227 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 227,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6011
  },
  {
    "levelNumber": 228,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 228 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 228,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6004
  },
  {
    "levelNumber": 229,
    "sector": 3,
    "type": "Grammar",
    "title": "Shift 229 · Passive Voice Present (wird gemacht)",
    "subtitle": "Step 38: Passiv: werden + P.II",
    "primaryStep": 38,
    "legacySteps": [
      35,
      36,
      37,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5997
  },
  {
    "levelNumber": 230,
    "sector": 3,
    "type": "Message",
    "title": "Shift 230 · Clockwork Brasserie Mini-Note",
    "subtitle": "Multi-Blank Note: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5990
  },
  {
    "levelNumber": 231,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 231 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 231,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5983
  },
  {
    "levelNumber": 232,
    "sector": 3,
    "type": "Review",
    "title": "Shift 232 · Clockwork Brasserie SRS Review",
    "subtitle": "Spaced Repetition: Productivity, Deadlines & Eras & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5976
  },
  {
    "levelNumber": 233,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 233 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 233,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5969
  },
  {
    "levelNumber": 234,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 234 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 234,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5962
  },
  {
    "levelNumber": 235,
    "sector": 3,
    "type": "Grammar",
    "title": "Shift 235 · Genitive Case (des / der + -(e)s)",
    "subtitle": "Step 39: Genitiv: des / wegen",
    "primaryStep": 39,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5955
  },
  {
    "levelNumber": 236,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 236 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 236,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5948
  },
  {
    "levelNumber": 237,
    "sector": 3,
    "type": "Message",
    "title": "Shift 237 · Clockwork Brasserie Mini-Note",
    "subtitle": "Multi-Blank Note: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5941
  },
  {
    "levelNumber": 238,
    "sector": 3,
    "type": "Review",
    "title": "Shift 238 · Clockwork Brasserie SRS Review",
    "subtitle": "Spaced Repetition: Productivity, Deadlines & Eras & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5934
  },
  {
    "levelNumber": 239,
    "sector": 3,
    "type": "Rush",
    "title": "Shift 239 · Clockwork Brasserie Rush Hour",
    "subtitle": "Speed Review: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5927
  },
  {
    "levelNumber": 240,
    "sector": 3,
    "type": "Boss",
    "title": "Shift 240 · Clockwork Brasserie Grand Boss",
    "subtitle": "Tour 2 Finale: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5920
  },
  {
    "levelNumber": 241,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 241 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 241,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5913
  },
  {
    "levelNumber": 242,
    "sector": 4,
    "type": "Grammar",
    "title": "Shift 242 · Plusquamperfekt (hatte / war + P.II)",
    "subtitle": "Step 40: Plusquamperfekt",
    "primaryStep": 40,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5906
  },
  {
    "levelNumber": 243,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 243 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 243,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5899
  },
  {
    "levelNumber": 244,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 244 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 244,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5892
  },
  {
    "levelNumber": 245,
    "sector": 4,
    "type": "Grammar",
    "title": "Shift 245 · Genitive Case (des / der + -(e)s)",
    "subtitle": "Step 39: Genitiv: des / wegen",
    "primaryStep": 39,
    "legacySteps": [
      36,
      37,
      38,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5885
  },
  {
    "levelNumber": 246,
    "sector": 4,
    "type": "Message",
    "title": "Shift 246 · Market Velvet Mini-Note",
    "subtitle": "Multi-Blank Note: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5878
  },
  {
    "levelNumber": 247,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 247 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 247,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5871
  },
  {
    "levelNumber": 248,
    "sector": 4,
    "type": "Review",
    "title": "Shift 248 · Market Velvet SRS Review",
    "subtitle": "Spaced Repetition: Personal Finance, Budgets & Trade & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5864
  },
  {
    "levelNumber": 249,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 249 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 249,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5857
  },
  {
    "levelNumber": 250,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 250 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 250,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5850
  },
  {
    "levelNumber": 251,
    "sector": 4,
    "type": "Grammar",
    "title": "Shift 251 · Plusquamperfekt (hatte / war + P.II)",
    "subtitle": "Step 40: Plusquamperfekt",
    "primaryStep": 40,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5843
  },
  {
    "levelNumber": 252,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 252 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 252,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5836
  },
  {
    "levelNumber": 253,
    "sector": 4,
    "type": "Message",
    "title": "Shift 253 · Market Velvet Mini-Note",
    "subtitle": "Multi-Blank Note: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5829
  },
  {
    "levelNumber": 254,
    "sector": 4,
    "type": "Review",
    "title": "Shift 254 · Market Velvet SRS Review",
    "subtitle": "Spaced Repetition: Personal Finance, Budgets & Trade & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5822
  },
  {
    "levelNumber": 255,
    "sector": 4,
    "type": "Rush",
    "title": "Shift 255 · Market Velvet Rush Hour",
    "subtitle": "Speed Review: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 13,
    "baseSpawnIntervalMs": 5815
  },
  {
    "levelNumber": 256,
    "sector": 4,
    "type": "Boss",
    "title": "Shift 256 · Market Velvet Grand Boss",
    "subtitle": "Tour 2 Finale: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 13,
    "baseSpawnIntervalMs": 5808
  },
  {
    "levelNumber": 257,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 257 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 257,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5801
  },
  {
    "levelNumber": 258,
    "sector": 5,
    "type": "Grammar",
    "title": "Shift 258 · Passive Past & Modal Passive",
    "subtitle": "Step 41: wurde / kann...werden",
    "primaryStep": 41,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5794
  },
  {
    "levelNumber": 259,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 259 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 259,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5787
  },
  {
    "levelNumber": 260,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 260 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 260,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5780
  },
  {
    "levelNumber": 261,
    "sector": 5,
    "type": "Grammar",
    "title": "Shift 261 · Plusquamperfekt (hatte / war + P.II)",
    "subtitle": "Step 40: Plusquamperfekt",
    "primaryStep": 40,
    "legacySteps": [
      37,
      38,
      39,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5773
  },
  {
    "levelNumber": 262,
    "sector": 5,
    "type": "Message",
    "title": "Shift 262 · Coastal Cantina Mini-Note",
    "subtitle": "Multi-Blank Note: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5766
  },
  {
    "levelNumber": 263,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 263 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 263,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5759
  },
  {
    "levelNumber": 264,
    "sector": 5,
    "type": "Review",
    "title": "Shift 264 · Coastal Cantina SRS Review",
    "subtitle": "Spaced Repetition: Climate, Nature & Borders & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5752
  },
  {
    "levelNumber": 265,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 265 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 265,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5745
  },
  {
    "levelNumber": 266,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 266 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 266,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5738
  },
  {
    "levelNumber": 267,
    "sector": 5,
    "type": "Grammar",
    "title": "Shift 267 · Passive Past & Modal Passive",
    "subtitle": "Step 41: wurde / kann...werden",
    "primaryStep": 41,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5731
  },
  {
    "levelNumber": 268,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 268 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 268,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5724
  },
  {
    "levelNumber": 269,
    "sector": 5,
    "type": "Message",
    "title": "Shift 269 · Coastal Cantina Mini-Note",
    "subtitle": "Multi-Blank Note: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5717
  },
  {
    "levelNumber": 270,
    "sector": 5,
    "type": "Review",
    "title": "Shift 270 · Coastal Cantina SRS Review",
    "subtitle": "Spaced Repetition: Climate, Nature & Borders & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5710
  },
  {
    "levelNumber": 271,
    "sector": 5,
    "type": "Rush",
    "title": "Shift 271 · Coastal Cantina Rush Hour",
    "subtitle": "Speed Review: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 13,
    "baseSpawnIntervalMs": 5703
  },
  {
    "levelNumber": 272,
    "sector": 5,
    "type": "Boss",
    "title": "Shift 272 · Coastal Cantina Grand Boss",
    "subtitle": "Tour 2 Finale: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 13,
    "baseSpawnIntervalMs": 5696
  },
  {
    "levelNumber": 273,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 273 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 273,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5689
  },
  {
    "levelNumber": 274,
    "sector": 6,
    "type": "Grammar",
    "title": "Shift 274 · Konjunktiv II Hypotheticals (Wenn ich ... hätte)",
    "subtitle": "Step 42: Wenn...hätte, würde...",
    "primaryStep": 42,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5682
  },
  {
    "levelNumber": 275,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 275 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 275,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5675
  },
  {
    "levelNumber": 276,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 276 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 276,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5668
  },
  {
    "levelNumber": 277,
    "sector": 6,
    "type": "Grammar",
    "title": "Shift 277 · Passive Past & Modal Passive",
    "subtitle": "Step 41: wurde / kann...werden",
    "primaryStep": 41,
    "legacySteps": [
      38,
      39,
      40,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5661
  },
  {
    "levelNumber": 278,
    "sector": 6,
    "type": "Message",
    "title": "Shift 278 · Downtown Studio Mini-Note",
    "subtitle": "Multi-Blank Note: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5654
  },
  {
    "levelNumber": 279,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 279 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 279,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5647
  },
  {
    "levelNumber": 280,
    "sector": 6,
    "type": "Review",
    "title": "Shift 280 · Downtown Studio SRS Review",
    "subtitle": "Spaced Repetition: Career, Tech & Strategy & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5640
  },
  {
    "levelNumber": 281,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 281 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 281,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5633
  },
  {
    "levelNumber": 282,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 282 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 282,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5626
  },
  {
    "levelNumber": 283,
    "sector": 6,
    "type": "Grammar",
    "title": "Shift 283 · Konjunktiv II Hypotheticals (Wenn ich ... hätte)",
    "subtitle": "Step 42: Wenn...hätte, würde...",
    "primaryStep": 42,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5619
  },
  {
    "levelNumber": 284,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 284 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 284,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5612
  },
  {
    "levelNumber": 285,
    "sector": 6,
    "type": "Message",
    "title": "Shift 285 · Downtown Studio Mini-Note",
    "subtitle": "Multi-Blank Note: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5605
  },
  {
    "levelNumber": 286,
    "sector": 6,
    "type": "Review",
    "title": "Shift 286 · Downtown Studio SRS Review",
    "subtitle": "Spaced Repetition: Career, Tech & Strategy & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5598
  },
  {
    "levelNumber": 287,
    "sector": 6,
    "type": "Rush",
    "title": "Shift 287 · Downtown Studio Rush Hour",
    "subtitle": "Speed Review: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 13,
    "baseSpawnIntervalMs": 5591
  },
  {
    "levelNumber": 288,
    "sector": 6,
    "type": "Boss",
    "title": "Shift 288 · Downtown Studio Grand Boss",
    "subtitle": "Tour 2 Finale: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 13,
    "baseSpawnIntervalMs": 5584
  },
  {
    "levelNumber": 289,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 289 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 289,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5577
  },
  {
    "levelNumber": 290,
    "sector": 7,
    "type": "Grammar",
    "title": "Shift 290 · Temporal Clauses (während / bevor / sobald / seitdem)",
    "subtitle": "Step 43: während / bevor / sobald",
    "primaryStep": 43,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5570
  },
  {
    "levelNumber": 291,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 291 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 291,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5563
  },
  {
    "levelNumber": 292,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 292 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 292,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5556
  },
  {
    "levelNumber": 293,
    "sector": 7,
    "type": "Grammar",
    "title": "Shift 293 · Konjunktiv II Hypotheticals (Wenn ich ... hätte)",
    "subtitle": "Step 42: Wenn...hätte, würde...",
    "primaryStep": 42,
    "legacySteps": [
      39,
      40,
      41,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5549
  },
  {
    "levelNumber": 294,
    "sector": 7,
    "type": "Message",
    "title": "Shift 294 · Invernadero Mini-Note",
    "subtitle": "Multi-Blank Note: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5542
  },
  {
    "levelNumber": 295,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 295 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 295,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5535
  },
  {
    "levelNumber": 296,
    "sector": 7,
    "type": "Review",
    "title": "Shift 296 · Invernadero SRS Review",
    "subtitle": "Spaced Repetition: Psychology & Inner Balance & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5528
  },
  {
    "levelNumber": 297,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 297 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 297,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5521
  },
  {
    "levelNumber": 298,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 298 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 298,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5514
  },
  {
    "levelNumber": 299,
    "sector": 7,
    "type": "Grammar",
    "title": "Shift 299 · Temporal Clauses (während / bevor / sobald / seitdem)",
    "subtitle": "Step 43: während / bevor / sobald",
    "primaryStep": 43,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5507
  },
  {
    "levelNumber": 300,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 300 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 300,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5500
  },
  {
    "levelNumber": 301,
    "sector": 7,
    "type": "Message",
    "title": "Shift 301 · Invernadero Mini-Note",
    "subtitle": "Multi-Blank Note: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5493
  },
  {
    "levelNumber": 302,
    "sector": 7,
    "type": "Review",
    "title": "Shift 302 · Invernadero SRS Review",
    "subtitle": "Spaced Repetition: Psychology & Inner Balance & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5486
  },
  {
    "levelNumber": 303,
    "sector": 7,
    "type": "Rush",
    "title": "Shift 303 · Invernadero Rush Hour",
    "subtitle": "Speed Review: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5479
  },
  {
    "levelNumber": 304,
    "sector": 7,
    "type": "Boss",
    "title": "Shift 304 · Invernadero Grand Boss",
    "subtitle": "Tour 2 Finale: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5472
  },
  {
    "levelNumber": 305,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 305 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 305,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5465
  },
  {
    "levelNumber": 306,
    "sector": 8,
    "type": "Grammar",
    "title": "Shift 306 · Zustandspassiv (State Passive: ist geöffnet)",
    "subtitle": "Step 44: sein + Partizip II",
    "primaryStep": 44,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5458
  },
  {
    "levelNumber": 307,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 307 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 307,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5451
  },
  {
    "levelNumber": 308,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 308 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 308,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5444
  },
  {
    "levelNumber": 309,
    "sector": 8,
    "type": "Grammar",
    "title": "Shift 309 · Temporal Clauses (während / bevor / sobald / seitdem)",
    "subtitle": "Step 43: während / bevor / sobald",
    "primaryStep": 43,
    "legacySteps": [
      40,
      41,
      42,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5437
  },
  {
    "levelNumber": 310,
    "sector": 8,
    "type": "Message",
    "title": "Shift 310 · Rooftop Gala Mini-Note",
    "subtitle": "Multi-Blank Note: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5430
  },
  {
    "levelNumber": 311,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 311 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 311,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5423
  },
  {
    "levelNumber": 312,
    "sector": 8,
    "type": "Review",
    "title": "Shift 312 · Rooftop Gala SRS Review",
    "subtitle": "Spaced Repetition: Relationships, Advice & Emotion & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5416
  },
  {
    "levelNumber": 313,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 313 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 313,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5409
  },
  {
    "levelNumber": 314,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 314 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 314,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5402
  },
  {
    "levelNumber": 315,
    "sector": 8,
    "type": "Grammar",
    "title": "Shift 315 · Zustandspassiv (State Passive: ist geöffnet)",
    "subtitle": "Step 44: sein + Partizip II",
    "primaryStep": 44,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5395
  },
  {
    "levelNumber": 316,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 316 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 316,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5388
  },
  {
    "levelNumber": 317,
    "sector": 8,
    "type": "Message",
    "title": "Shift 317 · Rooftop Gala Mini-Note",
    "subtitle": "Multi-Blank Note: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5381
  },
  {
    "levelNumber": 318,
    "sector": 8,
    "type": "Review",
    "title": "Shift 318 · Rooftop Gala SRS Review",
    "subtitle": "Spaced Repetition: Relationships, Advice & Emotion & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5374
  },
  {
    "levelNumber": 319,
    "sector": 8,
    "type": "Rush",
    "title": "Shift 319 · Rooftop Gala Rush Hour",
    "subtitle": "Speed Review: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5367
  },
  {
    "levelNumber": 320,
    "sector": 8,
    "type": "Boss",
    "title": "Shift 320 · Rooftop Gala Grand Boss",
    "subtitle": "Tour 2 Finale: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5360
  },
  {
    "levelNumber": 321,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 321 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 321,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5353
  },
  {
    "levelNumber": 322,
    "sector": 9,
    "type": "Grammar",
    "title": "Shift 322 · Extended Participles (Partizip I & II as Adjectives)",
    "subtitle": "Step 45: der lächelnde Gast",
    "primaryStep": 45,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5346
  },
  {
    "levelNumber": 323,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 323 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 323,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5339
  },
  {
    "levelNumber": 324,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 324 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 324,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5332
  },
  {
    "levelNumber": 325,
    "sector": 9,
    "type": "Grammar",
    "title": "Shift 325 · Zustandspassiv (State Passive: ist geöffnet)",
    "subtitle": "Step 44: sein + Partizip II",
    "primaryStep": 44,
    "legacySteps": [
      41,
      42,
      43,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5325
  },
  {
    "levelNumber": 326,
    "sector": 9,
    "type": "Message",
    "title": "Shift 326 · Night-Market Plaza Mini-Note",
    "subtitle": "Multi-Blank Note: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5318
  },
  {
    "levelNumber": 327,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 327 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 327,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5311
  },
  {
    "levelNumber": 328,
    "sector": 9,
    "type": "Review",
    "title": "Shift 328 · Night-Market Plaza SRS Review",
    "subtitle": "Spaced Repetition: News, History & Public Debate & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5304
  },
  {
    "levelNumber": 329,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 329 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 329,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5297
  },
  {
    "levelNumber": 330,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 330 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 330,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5290
  },
  {
    "levelNumber": 331,
    "sector": 9,
    "type": "Grammar",
    "title": "Shift 331 · Extended Participles (Partizip I & II as Adjectives)",
    "subtitle": "Step 45: der lächelnde Gast",
    "primaryStep": 45,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5283
  },
  {
    "levelNumber": 332,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 332 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 332,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5276
  },
  {
    "levelNumber": 333,
    "sector": 9,
    "type": "Message",
    "title": "Shift 333 · Night-Market Plaza Mini-Note",
    "subtitle": "Multi-Blank Note: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5269
  },
  {
    "levelNumber": 334,
    "sector": 9,
    "type": "Review",
    "title": "Shift 334 · Night-Market Plaza SRS Review",
    "subtitle": "Spaced Repetition: News, History & Public Debate & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5262
  },
  {
    "levelNumber": 335,
    "sector": 9,
    "type": "Rush",
    "title": "Shift 335 · Night-Market Plaza Rush Hour",
    "subtitle": "Speed Review: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5255
  },
  {
    "levelNumber": 336,
    "sector": 9,
    "type": "Boss",
    "title": "Shift 336 · Night-Market Plaza Grand Boss",
    "subtitle": "Tour 2 Finale: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5248
  },
  {
    "levelNumber": 337,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 337 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 337,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5241
  },
  {
    "levelNumber": 338,
    "sector": 10,
    "type": "Grammar",
    "title": "Shift 338 · Konjunktiv I Reported Speech",
    "subtitle": "Step 46: er sagte, er sei/habe",
    "primaryStep": 46,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5234
  },
  {
    "levelNumber": 339,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 339 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 339,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5227
  },
  {
    "levelNumber": 340,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 340 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 340,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5220
  },
  {
    "levelNumber": 341,
    "sector": 10,
    "type": "Grammar",
    "title": "Shift 341 · Extended Participles (Partizip I & II as Adjectives)",
    "subtitle": "Step 45: der lächelnde Gast",
    "primaryStep": 45,
    "legacySteps": [
      42,
      43,
      44,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5213
  },
  {
    "levelNumber": 342,
    "sector": 10,
    "type": "Message",
    "title": "Shift 342 · Sierra Chalet Mini-Note",
    "subtitle": "Multi-Blank Note: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5206
  },
  {
    "levelNumber": 343,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 343 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 343,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5199
  },
  {
    "levelNumber": 344,
    "sector": 10,
    "type": "Review",
    "title": "Shift 344 · Sierra Chalet SRS Review",
    "subtitle": "Spaced Repetition: Hypotheticals, Law & Research & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5192
  },
  {
    "levelNumber": 345,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 345 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 345,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5185
  },
  {
    "levelNumber": 346,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 346 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 346,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5178
  },
  {
    "levelNumber": 347,
    "sector": 10,
    "type": "Grammar",
    "title": "Shift 347 · Konjunktiv I Reported Speech",
    "subtitle": "Step 46: er sagte, er sei/habe",
    "primaryStep": 46,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5171
  },
  {
    "levelNumber": 348,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 348 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 348,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5164
  },
  {
    "levelNumber": 349,
    "sector": 10,
    "type": "Message",
    "title": "Shift 349 · Sierra Chalet Mini-Note",
    "subtitle": "Multi-Blank Note: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5157
  },
  {
    "levelNumber": 350,
    "sector": 10,
    "type": "Review",
    "title": "Shift 350 · Sierra Chalet SRS Review",
    "subtitle": "Spaced Repetition: Hypotheticals, Law & Research & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5150
  },
  {
    "levelNumber": 351,
    "sector": 10,
    "type": "Rush",
    "title": "Shift 351 · Sierra Chalet Rush Hour",
    "subtitle": "Speed Review: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5143
  },
  {
    "levelNumber": 352,
    "sector": 10,
    "type": "Boss",
    "title": "Shift 352 · Sierra Chalet Grand Boss",
    "subtitle": "Tour 2 Finale: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5136
  },
  {
    "levelNumber": 353,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 353 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 353,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5129
  },
  {
    "levelNumber": 354,
    "sector": 11,
    "type": "Grammar",
    "title": "Shift 354 · Advanced Relative Pronouns (dessen / deren / womit)",
    "subtitle": "Step 47: dessen / deren / was",
    "primaryStep": 47,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5122
  },
  {
    "levelNumber": 355,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 355 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 355,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5115
  },
  {
    "levelNumber": 356,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 356 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 356,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5108
  },
  {
    "levelNumber": 357,
    "sector": 11,
    "type": "Grammar",
    "title": "Shift 357 · Konjunktiv I Reported Speech",
    "subtitle": "Step 46: er sagte, er sei/habe",
    "primaryStep": 46,
    "legacySteps": [
      43,
      44,
      45,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5101
  },
  {
    "levelNumber": 358,
    "sector": 11,
    "type": "Message",
    "title": "Shift 358 · Harbor Terrace Mini-Note",
    "subtitle": "Multi-Blank Note: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5094
  },
  {
    "levelNumber": 359,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 359 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 359,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5087
  },
  {
    "levelNumber": 360,
    "sector": 11,
    "type": "Review",
    "title": "Shift 360 · Harbor Terrace SRS Review",
    "subtitle": "Spaced Repetition: Culture, Literature & Society & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5080
  },
  {
    "levelNumber": 361,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 361 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 361,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5073
  },
  {
    "levelNumber": 362,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 362 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 362,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5066
  },
  {
    "levelNumber": 363,
    "sector": 11,
    "type": "Grammar",
    "title": "Shift 363 · Advanced Relative Pronouns (dessen / deren / womit)",
    "subtitle": "Step 47: dessen / deren / was",
    "primaryStep": 47,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5059
  },
  {
    "levelNumber": 364,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 364 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 364,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5052
  },
  {
    "levelNumber": 365,
    "sector": 11,
    "type": "Message",
    "title": "Shift 365 · Harbor Terrace Mini-Note",
    "subtitle": "Multi-Blank Note: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5045
  },
  {
    "levelNumber": 366,
    "sector": 11,
    "type": "Review",
    "title": "Shift 366 · Harbor Terrace SRS Review",
    "subtitle": "Spaced Repetition: Culture, Literature & Society & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5038
  },
  {
    "levelNumber": 367,
    "sector": 11,
    "type": "Rush",
    "title": "Shift 367 · Harbor Terrace Rush Hour",
    "subtitle": "Speed Review: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5031
  },
  {
    "levelNumber": 368,
    "sector": 11,
    "type": "Boss",
    "title": "Shift 368 · Harbor Terrace Grand Boss",
    "subtitle": "Tour 2 Finale: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5024
  },
  {
    "levelNumber": 369,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 369 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 369,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5017
  },
  {
    "levelNumber": 370,
    "sector": 12,
    "type": "Grammar",
    "title": "Shift 370 · B2 Discourse Cohesion & Nominalization",
    "subtitle": "Step 48: hingegen / folglich / zum",
    "primaryStep": 48,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5010
  },
  {
    "levelNumber": 371,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 371 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": 371,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5003
  },
  {
    "levelNumber": 372,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 372 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": 372,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4996
  },
  {
    "levelNumber": 373,
    "sector": 12,
    "type": "Grammar",
    "title": "Shift 373 · Advanced Relative Pronouns (dessen / deren / womit)",
    "subtitle": "Step 47: dessen / deren / was",
    "primaryStep": 47,
    "legacySteps": [
      44,
      45,
      46,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4989
  },
  {
    "levelNumber": 374,
    "sector": 12,
    "type": "Message",
    "title": "Shift 374 · Plaza Real Salón Mini-Note",
    "subtitle": "Multi-Blank Note: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4982
  },
  {
    "levelNumber": 375,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 375 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": 375,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4975
  },
  {
    "levelNumber": 376,
    "sector": 12,
    "type": "Review",
    "title": "Shift 376 · Plaza Real Salón SRS Review",
    "subtitle": "Spaced Repetition: Idioms, World Affairs & Mastery & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4968
  },
  {
    "levelNumber": 377,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 377 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": 377,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4961
  },
  {
    "levelNumber": 378,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 378 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": 378,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4954
  },
  {
    "levelNumber": 379,
    "sector": 12,
    "type": "Grammar",
    "title": "Shift 379 · B2 Discourse Cohesion & Nominalization",
    "subtitle": "Step 48: hingegen / folglich / zum",
    "primaryStep": 48,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4947
  },
  {
    "levelNumber": 380,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 380 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": 380,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4940
  },
  {
    "levelNumber": 381,
    "sector": 12,
    "type": "Message",
    "title": "Shift 381 · Plaza Real Salón Mini-Note",
    "subtitle": "Multi-Blank Note: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4933
  },
  {
    "levelNumber": 382,
    "sector": 12,
    "type": "Review",
    "title": "Shift 382 · Plaza Real Salón SRS Review",
    "subtitle": "Spaced Repetition: Idioms, World Affairs & Mastery & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4926
  },
  {
    "levelNumber": 383,
    "sector": 12,
    "type": "Rush",
    "title": "Shift 383 · Plaza Real Salón Rush Hour",
    "subtitle": "Speed Review: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 4919
  },
  {
    "levelNumber": 384,
    "sector": 12,
    "type": "Boss",
    "title": "Shift 384 · Plaza Real Salón Grand Boss",
    "subtitle": "Tour 2 Finale: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 4912
  }
];
