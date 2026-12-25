# La Comanda · Complete Runtime Curriculum Reference (384 Levels, 70 Topics & 72 Recipes)

> Generated directly from live TypeScript engine modules (`src/data/curriculum.ts`, `src/data/curriculum/worldScale.ts`, `src/data/topics.ts`, `src/data/vocabCatalog.ts`, `src/engine/progression/shiftTableLayouts.ts`, `src/engine/shiftSession.ts`, `src/engine/srsSelector.ts`, `src/engine/questionGenerator.ts`, `src/engine/reviewTicketBuilder.ts`, `src/engine/grammar/**`, and `src/engine/scenarios/**`).

---

## 1. Runtime Engine Architecture & Key Rules

### 1.1 Campaign Scale, 4-Act Cadence & Difficulty Profiles
- **Scale (`worldScale.ts`):** **12 Worlds × 32 Levels = 384 Campaign Shifts** (2 Tours × 16 Shifts/World; CEFR **A1 → A2 → B1 → B2**), **72 Grammar Steps** (ES) / **48 Grammar Steps** (DE & JA), **70 Conversational Topics**, and real-life frequency-sorted Almanac catalogs (**4,626 Spanish** · **2,343 German** · **2,320 Japanese**, with gentle 10-word/shift World 1 openings).
- **4-Act World Structure:** Every world runs 4 Acts of 8 shifts (`16 Vocab · 6 Grammar · 4 Review · 3 Message · 1 Rush · 2 Boss`):
  - **Act 1 (`x1–x8`):** `V, V, G, V, V, G, V, Review`
  - **Act 2 (`x9–x16`):** `V, V, G, Message, V, V, Review, Mid-Boss` (`x16`)
  - **Act 3 (`x17–x24`):** `V, G, V, V, G, Message, V, Review`
  - **Act 4 (`x25–x32`):** `V, V, G, V, Message, Review, Rush, World Boss` (`x32`)
- **Weight Budget (`difficultyProfiles.ts`):** `getBaseShiftWeight(level)` scales smoothly `18..44` across Shifts `1..384` with modifiers (`Message`: `max(base, 22 + 18*progress)`, `Review`: `+2`, `Rush`: `+5`, Mid-Boss `x16`: `+4`, World Boss `x32`: `+8`, clamped `18..54`). Campaign `targetWeight = Math.round(baseWeight * starMultiplier)` (`1★ = 1.0×`, `2★ = 1.35×`, `3★ = 1.7×`), deterministic RNG seed `levelNumber * 1337 + difficulty * 31`.
- **Floor & Party Sizing (`shiftTableLayouts.ts` & `partyQueuePacing.ts`):** Floor layouts scale across 5 tiers per world (`L1–3`, `L4–8`, `L9–16`, `L17–24`, `L25–32`, plus W9/W11/W12 exclusives). `buildDailyPartySizeQueue` allocates `1–2p`, `3–4p`, `5–6p` party sizes matching floor `2p`/`4p`/`6p` ratios (±10% variance).

### 1.2 Weight-1 Taper Curve & Ticket Routing (`shiftSession.ts` & `questionGenerator.ts`)
- **Weight-1 Taper Curve (`getWeight1ShareForWorld`):** 1-word quick-recall tickets remain active through Shift 384 while gradually yielding budget to B1/B2 sentence tickets:
  - **W1–W3:** `33–35%` (W1) → `31–34%` (W2) → `30–32%` (W3)
  - **W4–W6:** `24–26%` (W4) → `23–25%` (W5) → `22–24%` (W6)
  - **W7–W9:** `17–18%` (W7) → `16–17%` (W8) → `15–16%` (W9)
  - **W10–W12:** `13–14%` (W10) → `11–13%` (W11) → `10–12%` (W12)
- **Weight-5 Mini-Notes (`MESSAGE_CLOZE`):** `1–4` on `Message` shifts; `0–1` on Mid-Boss (`x16`); `0–2` on World Boss (`x32`); `0` on `Review` shifts. Draws from `SCENARIO_BLUEPRINTS` (98 authored scenarios, including 4 beginner-safe World 1 scenarios and 45 B1/B2 scenarios across W8–W12) + procedural `narrativeEngine.ts` + `narrativeTemplatesB2.ts`.
- **Weight-3 Sentence/Grammar Tickets:**
  - **Vocab Shifts (`Lv.2+`):** `32%` (or `42%` when `primaryStep !== null`) runs word-seeded grammar (`resolveVocabSeededGrammarStep`); `68%`/`58%` runs `buildContextualVocabTicket` (`getSafeUnlockedVerbs` keeps ≥6-verb floor early).
  - **Message Shifts (non-W5 tickets):** `resolveMessageNonNoteStep` respects `primaryStep` (`58%` when `legacySteps` also exist) alongside `legacySteps` (excluding Step 40).
  - **Grammar / Rush / Boss Shifts:** If `vocabFocusShift` has unseen words, `25%` runs `buildContextualVocabTicket`; otherwise `70%` `primaryStep` / `30%` `legacySteps` (or `100%` `legacySteps` when `primaryStep === null`).

### 1.3 Spaced Repetition System (SRS) & `Review` Shifts (`srsSelector.ts`, `srsStorageHelpers.ts`)
- **Per-Word SRS Progression (`wordSrsById`, `v4` save schema):**
  - Correct without reveal increments `correctStreak` and schedules `nextDueShift` along **`SRS_INTERVALS = [2, 5, 12, 25, 50]`** shifts.
  - Wrong answer or **"I don't know"** reveal resets `correctStreak = 0`, increments `mistakeCount`, and schedules `nextDueShift = currentShift + 1`.
- **4-Tier SRS Priority Ladder (`getSrsPriorityTier`):**
  - **Tier 0:** Overdue (`currentShift >= nextDueShift`) AND `mistakeCount > 0` (sorted by highest `mistakeCount`, most overdue, oldest `lastSeenShift`).
  - **Tier 1:** Overdue (`currentShift >= nextDueShift`) with `0` mistakes.
  - **Tier 2:** Seen & not yet due (oldest `lastSeenShift` first).
  - **Tier 3:** Unseen unlocked word (`seenCount === 0`).
- **Dedicated `Review` Shifts (`x8`, `x15`, `x24`, `x30` per World):**
  - **`x8` & `x15` (`act_review`):** **50%** current World + **50%** prior 2 Worlds.
  - **`x24` & `x30` (`global_recall`):** **70%** ALL prior Worlds + **30%** current World.
  - **`buildReviewShiftQuestion`:** Weight-1 tickets run crisp 1-word translations anchored on `selectSrsReviewWord`; Weight-3 tickets run contextual vocab carriers (or `15%–34%` seeded grammar carrier drills). Regular Vocab/Grammar shifts also receive gentle SRS overdue priority via `spiralSelector.ts`.

### 1.4 Practice Modes (Topics, Recipe Book & Almanac Drills)
- **Topics (`70` Topics) & Recipe Book (`72` Steps):** Run as `customSession` with `getTableLayoutForCustomSession(difficulty)` (`1★`: `[2,2,4,2]` 8 parties; `2★`: `[2,4,2,4,2]` 10 parties; `3★`: `[2,4,6,4,2]` 12 parties), 100% Weight-3 tickets, `0` Phone calls, `0` Critic, `0` Outages/Desserts/Tapas.

---

## 2. World-by-World Overview & Word / Verb / Grammar Breakdown

| World | CEFR | Shifts | Unlock | Words (N / Adj / V / Phr) | W1 Taper | New Grammar Steps Introduced |
|:---:|---|---|---:|---|---|---|
| **W1** · Opening Day at the Café | A1 Start | 1–32 | 0★ | **293** (163n / 49a / 20v / 61p) | 33%–35% | S1, S2, S3, S4, S6, S44 |
| **W2** · People, Family & Neighborhood | A1 Complete | 33–64 | 44★ | **331** (187n / 46a / 56v / 42p) | 31%–34% | S7, S8, S9, S10, S33, S43 |
| **W3** · Daily Routine, Time & Market | Early A2 | 65–96 | 88★ | **304** (124n / 50a / 79v / 51p) | 30%–32% | S11, S12, S14, S16, S17, S34 |
| **W4** · Out & About in the City | Solid A2 | 97–128 | 132★ | **459** (236n / 77a / 68v / 78p) | 24%–26% | S5, S13, S22, S23, S35, S36, S37 |
| **W5** · Health, Hobbies & Past Stories | Upper A2 | 129–160 | 176★ | **440** (233n / 68a / 71v / 68p) | 23%–25% | S15, S19, S20, S21, S24, S25, S26, S38 |
| **W6** · Memories, Opinions & Descriptions | A2→B1 Bridge | 161–192 | 220★ | **388** (188n / 66a / 64v / 70p) | 22%–24% | S18, S27, S28, S29, S30, S31, S32, S39 |
| **W7** · Career, Finance & Planning | B1 Core | 193–224 | 264★ | **443** (210n / 95a / 79v / 59p) | 17%–18% | S41, S42, S45, S46, S47, S48, S49, S50, S51, S52 |
| **W8** · Relationships, Advice & Emotions | Upper B1 | 225–256 | 308★ | **377** (187n / 84a / 52v / 54p) | 16%–17% | S53, S54, S55, S56, S57 |
| **W9** · News, History & Public Life | B1→B2 Bridge | 257–288 | 352★ | **386** (217n / 69a / 55v / 45p) | 15%–16% | S58, S59, S60, S61 |
| **W10** · Hypotheticals, Science & Debate | Early B2 | 289–320 | 396★ | **398** (240n / 65a / 51v / 42p) | 13%–14% | S62, S63, S64, S65 |
| **W11** · Culture, Literature & Society | Solid B2 | 321–352 | 440★ | **400** (248n / 66a / 46v / 40p) | 11%–13% | S66, S67, S68, S69 |
| **W12** · Idioms, Essays & B2 Fluency | B2 Fluency | 353–384 | 484★ | **400** (220n / 62a / 43v / 75p) | 10%–12% | S70, S71, S72 |

### 2.1 Detailed 384-Shift Curriculum Schedule

#### World 1: Opening Day at the Café *(Shifts 1–32 · Unlock: 0★ · 293 New Words)*
- **Focus:** Everyday Basics, Food, Numbers 1–20 & Core Articles · **Weight-1 Taper:** 33%–35% · **Base Weight:** 18–28
- **Verbs Unlocked (20):** querer, tener, amar, cantar, saltar, dibujar, pintar, cortar, mezclar, pelar, asar, hornear, llenar, echar, guardar, sacar, dejar, soplar, ser, hay

| Lv (In W) | Act | Type & Title | Layout (Seats) | Weight (1★/2★/3★) | Spawn | New Words | Grammar Steps (`Primary` / `Legacy`) |
|---:|:---:|---|---|---|---:|---:|---|
| **1** (L1) | 1 | **Vocab** · First Hellos & Drinks | `[2,2,2]` (6s) | 18 / 24 / 31 | 7800ms | 35 (2v) | — · — |
| **2** (L2) | 1 | **Vocab** · Morning Bakery & Dairy | `[2,2,2]` (6s) | 18 / 24 / 31 | 7600ms | 60 | — · — |
| **3** (L3) | 1 | **Grammar** · "The" on the Menu | `[2,2,2]` (6s) | 18 / 24 / 31 | 7400ms | — | **S1** · — |
| **4** (L4) | 1 | **Vocab** · Fresh Fruit Basket | `[2,2,2,4]` (10s) | 18 / 24 / 31 | 7200ms | 12 | — · S1 |
| **5** (L5) | 1 | **Vocab** · Garden Vegetables & Pantry | `[2,2,2,4]` (10s) | 18 / 24 / 31 | 7100ms | 16 (1v) | — · S1 |
| **6** (L6) | 1 | **Grammar** · "A" & Plurals | `[2,2,2,4]` (10s) | 18 / 24 / 31 | 6900ms | — | **S2** · S1 |
| **7** (L7) | 1 | **Vocab** · Tableware & Counter Service | `[2,2,2,4]` (10s) | 18 / 24 / 31 | 6800ms | 12 | — · S1, S2 |
| **8** (L8) | 1 | **Review** · Act 1 Pantry Recall | `[2,2,2,4]` (10s) | 20 / 27 / 34 | 6800ms | — | — · S1, S2 |
| **9** (L9) | 2 | **Vocab** · Bistro Mains & Seafood | `[2,2,2,4,2]` (12s) | 19 / 26 / 32 | 6700ms | 12 | — · S1, S2 |
| **10** (L10) | 2 | **Vocab** · Flavors & Textures | `[2,2,2,4,2]` (12s) | 19 / 26 / 32 | 6600ms | 25 | — · S1, S2 |
| **11** (L11) | 2 | **Grammar** · Matching Adjectives | `[2,2,2,4,2]` (12s) | 19 / 26 / 32 | 6500ms | — | **S3** · S1, S2 |
| **12** (L12) | 2 | **Message** · Napkin Note: Breakfast Order | `[2,2,2,4,2]` (12s) | 23 / 31 / 39 | 6700ms | — | **S40** · S1, S2, S3 |
| **13** (L13) | 2 | **Vocab** · Sizes, Shapes & Quality | `[2,2,2,4,2]` (12s) | 19 / 26 / 32 | 6500ms | 12 | — · S1, S2, S3 |
| **14** (L14) | 2 | **Vocab** · Warm Welcomes & Courtesy | `[2,2,2,4,2]` (12s) | 19 / 26 / 32 | 6500ms | 12 | — · S1, S2, S3 |
| **15** (L15) | 2 | **Review** · Mid-World Prep Recall | `[2,2,2,4,2]` (12s) | 21 / 28 / 36 | 6400ms | — | — · S1, S2, S3 |
| **16** (L16) | 2 | **Boss** · Mid-World Boss: Brunch Rush | `[2,2,2,4,2]` (12s) | 23 / 31 / 39 | 6100ms | — | — · S1, S2, S3 |
| **17** (L17) | 3 | **Vocab** · Portions, Pairs & Counts | `[2,2,4,4,2]` (14s) | 19 / 26 / 32 | 6400ms | 12 | — · S1, S2, S3 |
| **18** (L18) | 3 | **Grammar** · Who Is Talking? | `[2,2,4,4,2]` (14s) | 19 / 26 / 32 | 6300ms | — | **S4** · S1, S2, S3 |
| **19** (L19) | 3 | **Vocab** · Everyday Objects & Essentials | `[2,2,4,4,2]` (14s) | 19 / 26 / 32 | 6300ms | 12 | — · S2, S3, S4 |
| **20** (L20) | 3 | **Vocab** · Core Traits & Descriptions | `[2,2,4,4,2]` (14s) | 19 / 26 / 32 | 6200ms | 12 | — · S3, S4 |
| **21** (L21) | 3 | **Grammar** · Who We Are (Ser) | `[2,2,4,4,2]` (14s) | 19 / 26 / 32 | 6200ms | 1 (1v) | **S6** · S3, S4 |
| **22** (L22) | 3 | **Message** · Bistro Greeting Card | `[2,2,4,4,2]` (14s) | 23 / 31 / 39 | 6400ms | — | **S40** · S1, S2, S3, S4, S6 |
| **23** (L23) | 3 | **Vocab** · First Kitchen & Everyday Verbs | `[2,2,4,4,2]` (14s) | 19 / 26 / 32 | 6200ms | 16 (16v) | — · S3, S4, S6 |
| **24** (L24) | 3 | **Review** · Café Counter Recall | `[2,2,4,4,2]` (14s) | 22 / 30 / 37 | 6200ms | — | — · S1, S2, S3, S4, S6 |
| **25** (L25) | 4 | **Vocab** · Herbs, Oils & Seasonings | `[2,2,4,4,2,4]` (18s) | 20 / 27 / 34 | 6100ms | 12 | — · S3, S6 |
| **26** (L26) | 4 | **Vocab** · Feelings, States & Energy | `[2,2,4,4,2,4]` (18s) | 20 / 27 / 34 | 6100ms | 20 | — · S4, S6 |
| **27** (L27) | 4 | **Grammar** · Hungry, Thirsty & Hurried | `[2,2,4,4,2,4]` (18s) | 20 / 27 / 34 | 6000ms | — | **S44** · S1, S2, S6 |
| **28** (L28) | 4 | **Vocab** · Universal Everyday Expressions | `[2,2,4,4,2,4]` (18s) | 20 / 27 / 34 | 6000ms | 12 | — · S3, S6, S44 |
| **29** (L29) | 4 | **Message** · Opening Day Guestbook | `[2,2,4,4,2,4]` (18s) | 23 / 31 / 39 | 6200ms | — | **S40** · S1, S2, S3, S4, S6, S44 |
| **30** (L30) | 4 | **Review** · World 1 SRS Gauntlet | `[2,2,4,4,2,4]` (18s) | 22 / 30 / 37 | 6000ms | — | — · S1, S2, S3, S4, S6, S44 |
| **31** (L31) | 4 | **Rush** · Opening Week Rush Hour | `[2,2,4,4,2,4]` (18s) | 25 / 34 / 43 | 5700ms | — | — · S1, S2, S3, S4, S6, S44 |
| **32** (L32) | 4 | **Boss** · Café Grand Opening Boss | `[2,2,4,4,2,4]` (18s) | 28 / 38 / 48 | 5500ms | — | — · S1, S2, S3, S4, S6, S44 |

#### World 2: People, Family & Neighborhood *(Shifts 33–64 · Unlock: 44★ · 331 New Words)*
- **Focus:** People, Family, Home, Possessives & Present Tense · **Weight-1 Taper:** 31%–34% · **Base Weight:** 20–30
- **Verbs Unlocked (56):** trabajar, cocinar, limpiar, comprar, hablar, tomar, necesitar, visitar, saludar, abrazar, besar, cuidar, alquilar, decorar, arreglar, ordenar, colocar, doblar, planchar, podar … *(+36 more, 56 total)*

| Lv (In W) | Act | Type & Title | Layout (Seats) | Weight (1★/2★/3★) | Spawn | New Words | Grammar Steps (`Primary` / `Legacy`) |
|---:|:---:|---|---|---|---:|---:|---|
| **33** (L1) | 1 | **Vocab** · Extended Family Circle | `[2,2,2,4]` (10s) | 20 / 27 / 34 | 6400ms | 41 (3v) | — · S1, S3, S6 |
| **34** (L2) | 1 | **Vocab** · Friends, Neighbors & Guests | `[2,2,2,4]` (10s) | 20 / 27 / 34 | 6300ms | 30 | — · S3, S6 |
| **35** (L3) | 1 | **Grammar** · Where & How (Estar) | `[2,2,2,4]` (10s) | 20 / 27 / 34 | 6200ms | 1 (1v) | **S7** · S4, S6 |
| **36** (L4) | 1 | **Vocab** · Rooms & Corners of Home | `[2,2,4,4]` (12s) | 20 / 27 / 34 | 6200ms | 42 (4v) | — · S6, S7 |
| **37** (L5) | 1 | **Vocab** · Furniture & Cozy Spaces | `[2,2,4,4]` (12s) | 20 / 27 / 34 | 6100ms | 14 | — · S6, S7 |
| **38** (L6) | 1 | **Grammar** · What Is Inside? (Hay) | `[2,2,4,4]` (12s) | 21 / 28 / 36 | 6100ms | — | **S8** · S2, S7 |
| **39** (L7) | 1 | **Vocab** · Kitchen & Bath Appliances | `[2,2,4,4]` (12s) | 21 / 28 / 36 | 6000ms | 14 | — · S7, S8 |
| **40** (L8) | 1 | **Review** · Home & Family Recall | `[2,2,4,4]` (12s) | 23 / 31 / 39 | 6100ms | — | — · S1, S2, S3, S6, S7, S8 |
| **41** (L9) | 2 | **Vocab** · Corner Shops & Town Square | `[2,2,4,4,2]` (14s) | 21 / 28 / 36 | 6000ms | 14 | — · S7, S8 |
| **42** (L10) | 2 | **Vocab** · Streets, Buildings & Pets | `[2,2,4,4,2]` (14s) | 21 / 28 / 36 | 6000ms | 18 | — · S7, S8 |
| **43** (L11) | 2 | **Grammar** · My, Your & Our | `[2,2,4,4,2]` (14s) | 21 / 28 / 36 | 5900ms | — | **S33** · S6, S7, S8 |
| **44** (L12) | 2 | **Message** · Napkin Note: Welcome to Town | `[2,2,4,4,2]` (14s) | 24 / 32 / 41 | 6100ms | — | **S40** · S6, S7, S8, S33 |
| **45** (L13) | 2 | **Vocab** · Character & Personality | `[2,2,4,4,2]` (14s) | 21 / 28 / 36 | 5900ms | 14 | — · S3, S6, S33 |
| **46** (L14) | 2 | **Vocab** · Appearance & Home Atmosphere | `[2,2,4,4,2]` (14s) | 21 / 28 / 36 | 5900ms | 29 | — · S3, S6, S7 |
| **47** (L15) | 2 | **Review** · Mid-World Neighborhood Recall | `[2,2,4,4,2]` (14s) | 23 / 31 / 39 | 5900ms | — | — · S3, S6, S7, S8, S33 |
| **48** (L16) | 2 | **Boss** · Mid-World Boss: Block Party | `[2,2,4,4,2]` (14s) | 25 / 34 / 43 | 5700ms | — | — · S3, S6, S7, S8, S33, S44 |
| **49** (L17) | 3 | **Vocab** · Home & Social -ar Verbs I | `[2,2,4,4,2,4]` (18s) | 21 / 28 / 36 | 5900ms | 16 (16v) | — · S7, S8, S33 |
| **50** (L18) | 3 | **Grammar** · Present Tense (-ar) | `[2,2,4,4,2,4]` (18s) | 21 / 28 / 36 | 5800ms | — | **S9** · S4, S33 |
| **51** (L19) | 3 | **Vocab** · Everyday -ar Verbs II | `[2,2,4,4,2,4]` (18s) | 21 / 28 / 36 | 5800ms | 16 (16v) | — · S8, S9 |
| **52** (L20) | 3 | **Vocab** · Essential -er & -ir Verbs | `[2,2,4,4,2,4]` (18s) | 21 / 28 / 36 | 5800ms | 16 (16v) | — · S9 |
| **53** (L21) | 3 | **Grammar** · Present Tense (-er / -ir) | `[2,2,4,4,2,4]` (18s) | 22 / 30 / 37 | 5700ms | — | **S10** · S9 |
| **54** (L22) | 3 | **Message** · Family Dinner & Chores Note | `[2,2,4,4,2,4]` (18s) | 24 / 32 / 41 | 5900ms | — | **S40** · S7, S8, S9, S10, S33 |
| **55** (L23) | 3 | **Vocab** · Household Tools & Supplies | `[2,2,4,4,2,4]` (18s) | 22 / 30 / 37 | 5700ms | 14 | — · S8, S9, S10 |
| **56** (L24) | 3 | **Review** · Global Recall: W1–W2 Mix | `[2,2,4,4,2,4]` (18s) | 24 / 32 / 41 | 5800ms | — | — · S1, S2, S3, S6, S7, S8, S9, S10, S33 |
| **57** (L25) | 4 | **Vocab** · Local Professions & Helpers | `[2,2,4,4,2,4,2]` (20s) | 22 / 30 / 37 | 5700ms | 14 | — · S6, S9, S10 |
| **58** (L26) | 4 | **Vocab** · Places & Asking Around Town | `[2,2,4,4,2,4,2]` (20s) | 22 / 30 / 37 | 5600ms | 24 | — · S7, S8, S10 |
| **59** (L27) | 4 | **Grammar** · Asking Everything! | `[2,2,4,4,2,4,2]` (20s) | 22 / 30 / 37 | 5600ms | — | **S43** · S6, S7, S9, S10 |
| **60** (L28) | 4 | **Vocab** · Everyday Life & Home Glue | `[2,2,4,4,2,4,2]` (20s) | 22 / 30 / 37 | 5600ms | 14 | — · S9, S10, S43 |
| **61** (L29) | 4 | **Message** · Moving Day Neighbor Chat | `[2,2,4,4,2,4,2]` (20s) | 25 / 34 / 43 | 5800ms | — | **S40** · S7, S8, S9, S10, S33, S43 |
| **62** (L30) | 4 | **Review** · World 2 SRS Gauntlet | `[2,2,4,4,2,4,2]` (20s) | 24 / 32 / 41 | 5600ms | — | — · S4, S6, S7, S8, S9, S10, S33, S43, S44 |
| **63** (L31) | 4 | **Rush** · Neighborhood Lunch Rush | `[2,2,4,4,2,4,2]` (20s) | 27 / 36 / 46 | 5400ms | — | — · S6, S7, S8, S9, S10, S33, S43 |
| **64** (L32) | 4 | **Boss** · Neighborhood Host Boss | `[2,2,4,4,2,4,2]` (20s) | 30 / 41 / 51 | 5200ms | — | — · S1, S2, S3, S4, S6, S7, S8, S9, S10, S33, S43, S44 |

#### World 3: Daily Routine, Time & Market *(Shifts 65–96 · Unlock: 88★ · 304 New Words)*
- **Focus:** Daily Routine, Time, Shopping, Money & Gustar · **Weight-1 Taper:** 30%–32% · **Base Weight:** 22–32
- **Verbs Unlocked (79):** estudiar, caminar, escuchar, preparar, llevar, comer, beber, leer, aprender, vender, vivir, escribir, abrir, recibir, compartir, desayunar, cenar, mirar, deber, bañarse … *(+59 more, 79 total)*

| Lv (In W) | Act | Type & Title | Layout (Seats) | Weight (1★/2★/3★) | Spawn | New Words | Grammar Steps (`Primary` / `Legacy`) |
|---:|:---:|---|---|---|---:|---:|---|
| **65** (L1) | 1 | **Vocab** · Morning Self-Care Verbs | `[2,2,4,4]` (12s) | 22 / 30 / 37 | 6100ms | 28 (22v) | — · S9, S10, S43 |
| **66** (L2) | 1 | **Vocab** · Vanity, Pajamas & Alarm | `[2,2,4,4]` (12s) | 22 / 30 / 37 | 6000ms | 14 | — · S9, S10 |
| **67** (L3) | 1 | **Grammar** · Morning & Night Reflexives | `[2,2,4,4]` (12s) | 22 / 30 / 37 | 5900ms | — | **S16** · S9, S10 |
| **68** (L4) | 1 | **Vocab** · Clocks, Shifts & Time Units | `[2,2,4,4,4]` (16s) | 23 / 31 / 39 | 5900ms | 46 | — · S10, S16 |
| **69** (L5) | 1 | **Vocab** · Habits, Frequency & Rules | `[2,2,4,4,4]` (16s) | 23 / 31 / 39 | 5800ms | 26 (1v) | — · S16, S43 |
| **70** (L6) | 1 | **Grammar** · Have To & House Rules | `[2,2,4,4,4]` (16s) | 23 / 31 / 39 | 5800ms | — | **S34** · S9, S10, S16 |
| **71** (L7) | 1 | **Vocab** · Market Aisles & Deals | `[2,2,4,4,4]` (16s) | 23 / 31 / 39 | 5800ms | 30 (10v) | — · S16, S34 |
| **72** (L8) | 1 | **Review** · Routine & Schedule Recall | `[2,2,4,4,4]` (16s) | 25 / 34 / 43 | 5800ms | — | — · S7, S8, S9, S10, S16, S34 |
| **73** (L9) | 2 | **Vocab** · Money, Wallets & Budgets | `[2,2,4,4,4,2]` (18s) | 23 / 31 / 39 | 5700ms | 14 | — · S16, S34 |
| **74** (L10) | 2 | **Vocab** · Buying, Spending & Choosing | `[2,2,4,4,4,2]` (18s) | 23 / 31 / 39 | 5700ms | 14 (14v) | — · S9, S10, S34 |
| **75** (L11) | 2 | **Grammar** · Wanting & Preferring (e→ie) | `[2,2,4,4,4,2]` (18s) | 23 / 31 / 39 | 5600ms | — | **S11** · S9, S10, S34 |
| **76** (L12) | 2 | **Message** · Daily Schedule & Market List | `[2,2,4,4,4,2]` (18s) | 26 / 35 / 44 | 5800ms | — | **S40** · S11, S16, S34 |
| **77** (L13) | 2 | **Vocab** · Wardrobes & Everyday Wear | `[2,2,4,4,4,2]` (18s) | 23 / 31 / 39 | 5700ms | 14 | — · S11, S16 |
| **78** (L14) | 2 | **Vocab** · Shoes, Accessories & Fabrics | `[2,2,4,4,4,2]` (18s) | 23 / 31 / 39 | 5600ms | 16 | — · S11, S34 |
| **79** (L15) | 2 | **Review** · Mid-World Market Recall | `[2,2,4,4,4,2]` (18s) | 25 / 34 / 43 | 5700ms | — | — · S9, S10, S11, S16, S34 |
| **80** (L16) | 2 | **Boss** · Mid-World Boss: Market Day | `[2,2,4,4,4,2]` (18s) | 27 / 36 / 46 | 5500ms | — | — · S9, S10, S11, S16, S34, S43 |
| **81** (L17) | 3 | **Vocab** · Style, Fit & Price Tags | `[2,2,4,4,4,2,2]` (20s) | 23 / 31 / 39 | 5600ms | 14 | — · S3, S11 |
| **82** (L18) | 3 | **Grammar** · Can, Return & Cost (o→ue) | `[2,2,4,4,4,2,2]` (20s) | 23 / 31 / 39 | 5500ms | — | **S12** · S11, S34 |
| **83** (L19) | 3 | **Vocab** · Tastes, Reads & Free Time | `[2,2,4,4,4,2,2]` (20s) | 24 / 32 / 41 | 5600ms | 14 | — · S11, S12 |
| **84** (L20) | 3 | **Vocab** · Shades, Patterns & Materials | `[2,2,4,4,4,2,2]` (20s) | 24 / 32 / 41 | 5600ms | 14 | — · S3, S12 |
| **85** (L21) | 3 | **Grammar** · Likes & Dislikes (Gustar) | `[2,2,4,4,4,2,2]` (20s) | 24 / 32 / 41 | 5500ms | 3 (3v) | **S14** · S11, S12, S16 |
| **86** (L22) | 3 | **Message** · Boutique Fitting & Gift Note | `[2,2,4,4,4,2,2]` (20s) | 26 / 35 / 44 | 5700ms | — | **S40** · S11, S12, S14, S16 |
| **87** (L23) | 3 | **Vocab** · Planning & Everyday Action Verbs | `[2,2,4,4,4,2,2]` (20s) | 24 / 32 / 41 | 5500ms | 15 (15v) | — · S11, S12, S14 |
| **88** (L24) | 3 | **Review** · Global Recall: W1–W3 Mix | `[2,2,4,4,4,2,2]` (20s) | 26 / 35 / 44 | 5600ms | — | — · S6, S7, S8, S9, S10, S11, S12, S14, S16, S34 |
| **89** (L25) | 4 | **Vocab** · Amounts, Limits & Contrast | `[2,2,4,4,4,2,2,4]` (24s) | 24 / 32 / 41 | 5500ms | 14 | — · S12, S14 |
| **90** (L26) | 4 | **Vocab** · Booking, Signing & Feedback Verbs | `[2,2,4,4,4,2,2,4]` (24s) | 24 / 32 / 41 | 5500ms | 14 (14v) | — · S11, S12, S14 |
| **91** (L27) | 4 | **Grammar** · Pointing This & That | `[2,2,4,4,4,2,2,4]` (24s) | 24 / 32 / 41 | 5400ms | — | **S17** · S11, S12, S14 |
| **92** (L28) | 4 | **Vocab** · Market & Schedule Phrases | `[2,2,4,4,4,2,2,4]` (24s) | 24 / 32 / 41 | 5400ms | 14 | — · S14, S16, S17 |
| **93** (L29) | 4 | **Message** · Weekend Market & Routine Recap | `[2,2,4,4,4,2,2,4]` (24s) | 26 / 35 / 44 | 5600ms | — | **S40** · S11, S12, S14, S16, S17, S34 |
| **94** (L30) | 4 | **Review** · World 3 SRS Gauntlet | `[2,2,4,4,4,2,2,4]` (24s) | 26 / 35 / 44 | 5400ms | — | — · S9, S10, S11, S12, S14, S16, S17, S34 |
| **95** (L31) | 4 | **Rush** · Clockwork Market Rush | `[2,2,4,4,4,2,2,4]` (24s) | 29 / 39 / 49 | 5200ms | — | — · S11, S12, S14, S16, S17, S34 |
| **96** (L32) | 4 | **Boss** · Routine & Market Boss | `[2,2,4,4,4,2,2,4]` (24s) | 32 / 43 / 54 | 5000ms | — | — · S6, S7, S8, S9, S10, S11, S12, S14, S16, S17, S33, S34, S43 |

#### World 4: Out & About in the City *(Shifts 97–128 · Unlock: 132★ · 459 New Words)*
- **Focus:** Travel, City, Weather, Work/School & Irregulars · **Weight-1 Taper:** 24%–26% · **Base Weight:** 25–35
- **Verbs Unlocked (68):** pensar, entender, preferir, cerrar, poder, volver, dormir, probar, hacer, poner, salir, venir, ir, decir, ver, pagar, llover, nevar, costar, entrar … *(+48 more, 68 total)*

| Lv (In W) | Act | Type & Title | Layout (Seats) | Weight (1★/2★/3★) | Spawn | New Words | Grammar Steps (`Primary` / `Legacy`) |
|---:|:---:|---|---|---|---:|---:|---|
| **97** (L1) | 1 | **Vocab** · City Streets & Transit | `[2,2,4,6]` (14s) | 25 / 34 / 43 | 5900ms | 44 (8v) | — · S7, S8, S9, S10 |
| **98** (L2) | 1 | **Vocab** · Airports & Boarding Gates | `[2,2,4,6]` (14s) | 25 / 34 / 43 | 5850ms | 20 (5v) | — · S8, S9, S10, S34 |
| **99** (L3) | 1 | **Grammar** · Going to & From (al / del) | `[2,2,4,6]` (14s) | 25 / 34 / 43 | 5800ms | — | **S5** · S1, S2, S7, S8 |
| **100** (L4) | 1 | **Vocab** · Hotels & Reservations | `[2,2,4,6,4]` (18s) | 25 / 34 / 43 | 5800ms | 19 (3v) | — · S5, S7, S8, S34 |
| **101** (L5) | 1 | **Vocab** · Maps & Urban Landmarks | `[2,2,4,6,4]` (18s) | 25 / 34 / 43 | 5750ms | 28 (10v) | — · S5, S7, S17 |
| **102** (L6) | 1 | **Grammar** · Go, Do & Come (Irregulars) | `[2,2,4,6,4]` (18s) | 25 / 34 / 43 | 5700ms | — | **S13** · S5, S9, S10 |
| **103** (L7) | 1 | **Vocab** · Commuting & City Motion | `[2,2,4,6,4]` (18s) | 25 / 34 / 43 | 5700ms | 22 (7v) | — · S5, S13, S34 |
| **104** (L8) | 1 | **Review** · Act 1 Transit SRS Review | `[2,2,4,6,4]` (18s) | 27 / 36 / 46 | 5700ms | — | — · S5, S7, S11, S12, S13, S17 |
| **105** (L9) | 2 | **Vocab** · Weather & Daily Forecasts | `[2,2,4,6,4,4]` (22s) | 25 / 34 / 43 | 5700ms | 55 (3v) | — · S5, S13 |
| **106** (L10) | 2 | **Vocab** · Storms & Nature Escapes | `[2,2,4,6,4,4]` (22s) | 25 / 34 / 43 | 5650ms | 20 (3v) | — · S5, S13, S14 |
| **107** (L11) | 2 | **Grammar** · Por vs. Para in Town | `[2,2,4,6,4,4]` (22s) | 25 / 34 / 43 | 5600ms | — | **S35** · S5, S13 |
| **108** (L12) | 2 | **Message** · Airport & Weather Meetup Note | `[2,2,4,6,4,4]` (22s) | 27 / 36 / 46 | 5800ms | — | **S40** · S5, S13, S35 |
| **109** (L13) | 2 | **Vocab** · Office & Workplace Essentials | `[2,2,4,6,4,4]` (22s) | 25 / 34 / 43 | 5600ms | 37 (4v) | — · S13, S34, S35 |
| **110** (L14) | 2 | **Vocab** · Professions & Colleagues | `[2,2,4,6,4,4]` (22s) | 25 / 34 / 43 | 5600ms | 18 (3v) | — · S6, S13, S35 |
| **111** (L15) | 2 | **Review** · Mid-World SRS Check | `[2,2,4,6,4,4]` (22s) | 27 / 36 / 46 | 5550ms | — | — · S5, S13, S14, S16, S34, S35 |
| **112** (L16) | 2 | **Boss** · Central Station Mid-Boss | `[2,2,4,6,4,4]` (22s) | 30 / 41 / 51 | 5300ms | — | — · S5, S11, S12, S13, S34, S35 |
| **113** (L17) | 3 | **Vocab** · University & Study Hall | `[2,2,4,6,4,4,6]` (28s) | 26 / 35 / 44 | 5600ms | 25 (9v) | — · S13, S34, S35 |
| **114** (L18) | 3 | **Grammar** · Street Directions & Commands | `[2,2,4,6,4,4,6]` (28s) | 26 / 35 / 44 | 5550ms | — | **S36** · S5, S13, S35 |
| **115** (L19) | 3 | **Vocab** · Deadlines & Daily Agendas | `[2,2,4,6,4,4,6]` (28s) | 26 / 35 / 44 | 5550ms | 27 (3v) | — · S34, S35, S36 |
| **116** (L20) | 3 | **Vocab** · Everyday Action Glue | `[2,2,4,6,4,4,6]` (28s) | 26 / 35 / 44 | 5500ms | 55 (5v) | — · S13, S35, S36 |
| **117** (L21) | 3 | **Grammar** · Happening Right Now | `[2,2,4,6,4,4,6]` (28s) | 26 / 35 / 44 | 5500ms | — | **S22** · S7, S13, S36 |
| **118** (L22) | 3 | **Message** · Downtown Directions & Work Text | `[2,2,4,6,4,4,6]` (28s) | 27 / 36 / 46 | 5700ms | — | **S40** · S5, S13, S22, S35, S36 |
| **119** (L23) | 3 | **Vocab** · Vivid City & Trip Adjectives | `[2,2,4,6,4,4,6]` (28s) | 26 / 35 / 44 | 5500ms | 19 | — · S3, S22, S36 |
| **120** (L24) | 3 | **Review** · Global City SRS Recall | `[2,2,4,6,4,4,6]` (28s) | 28 / 38 / 48 | 5500ms | — | — · S5, S13, S16, S17, S22, S35, S36 |
| **121** (L25) | 4 | **Vocab** · City Services & Errands | `[2,2,4,6,4,4,6,2]` (30s) | 26 / 35 / 44 | 5500ms | 26 (3v) | — · S22, S35, S36 |
| **122** (L26) | 4 | **Vocab** · Practical Glue & Adverbs | `[2,2,4,6,4,4,6,2]` (30s) | 26 / 35 / 44 | 5450ms | 23 | — · S5, S22, S35 |
| **123** (L27) | 4 | **Grammar** · Weekend & Trip Plans (ir a) | `[2,2,4,6,4,4,6,2]` (30s) | 26 / 35 / 44 | 5450ms | — | **S23** · S5, S13, S22 |
| **124** (L28) | 4 | **Vocab** · Knowing Facts & Places | `[2,2,4,6,4,4,6,2]` (30s) | 26 / 35 / 44 | 5400ms | 21 (2v) | **S37** · S13, S23, S35 |
| **125** (L29) | 4 | **Message** · Weekend Itinerary & Work Email | `[2,2,4,6,4,4,6,2]` (30s) | 28 / 38 / 48 | 5600ms | — | **S40** · S5, S13, S22, S23, S35, S36, S37 |
| **126** (L30) | 4 | **Review** · World 4 SRS Gauntlet | `[2,2,4,6,4,4,6,2]` (30s) | 28 / 38 / 48 | 5400ms | — | — · S5, S13, S22, S23, S35, S36, S37 |
| **127** (L31) | 4 | **Rush** · Rush-Hour Metro Sprint | `[2,2,4,6,4,4,6,2]` (30s) | 32 / 43 / 54 | 5100ms | — | — · S5, S13, S22, S23, S35, S36, S37 |
| **128** (L32) | 4 | **Boss** · Metropolis Explorer Boss | `[2,2,4,6,4,4,6,2]` (30s) | 35 / 47 / 60 | 5000ms | — | — · S5, S13, S22, S23, S35, S36, S37 |

#### World 5: Health, Hobbies & Past Stories *(Shifts 129–160 · Unlock: 176★ · 440 New Words)*
- **Focus:** Health, Hobbies, Events & Preterite Stories · **Weight-1 Taper:** 23%–25% · **Base Weight:** 27–37
- **Verbs Unlocked (71):** viajar, bailar, descansar, ducharse, acostarse, vestirse, explicar, preguntar, responder, terminar, levantarse, lavarse, sentarse, saber, conocer, sentir, despertarse, quedarse, sonar, enviar … *(+51 more, 71 total)*

| Lv (In W) | Act | Type & Title | Layout (Seats) | Weight (1★/2★/3★) | Spawn | New Words | Grammar Steps (`Primary` / `Legacy`) |
|---:|:---:|---|---|---|---:|---:|---|
| **129** (L1) | 1 | **Vocab** · Anatomy & the Human Body | `[2,2,4,6,4]` (18s) | 27 / 36 / 46 | 5700ms | 18 (2v) | — · S5, S14, S22 |
| **130** (L2) | 1 | **Vocab** · Symptoms, Aches & Cures | `[2,2,4,6,4]` (18s) | 27 / 36 / 46 | 5650ms | 55 (5v) | — · S7, S14, S35 |
| **131** (L3) | 1 | **Grammar** · Aches & Passions (doler) | `[2,2,4,6,4]` (18s) | 27 / 36 / 46 | 5600ms | 1 (1v) | **S15** · S14, S16, S35 |
| **132** (L4) | 1 | **Vocab** · Clinic & Pharmacy Visits | `[2,4,4,6,4,4]` (24s) | 27 / 36 / 46 | 5600ms | 42 (11v) | — · S15, S23, S36 |
| **133** (L5) | 1 | **Vocab** · Wellness & Healthy Habits | `[2,4,4,6,4,4]` (24s) | 27 / 36 / 46 | 5550ms | 45 (12v) | — · S15, S16, S34 |
| **134** (L6) | 1 | **Grammar** · "It" & "Them" (DOP) | `[2,4,4,6,4,4]` (24s) | 27 / 36 / 46 | 5500ms | — | **S19** · S13, S15, S35 |
| **135** (L7) | 1 | **Vocab** · Team Sports & Stadiums | `[2,4,4,6,4,4]` (24s) | 27 / 36 / 46 | 5500ms | 20 (4v) | — · S15, S19, S23 |
| **136** (L8) | 1 | **Review** · Act 1 Health & Sports SRS | `[2,4,4,6,4,4]` (24s) | 29 / 39 / 49 | 5500ms | — | — · S15, S19, S22, S23, S35, S37 |
| **137** (L9) | 2 | **Vocab** · Outdoor Sports & Training | `[2,4,4,6,4,4,6]` (30s) | 27 / 36 / 46 | 5500ms | 20 (4v) | — · S15, S19, S22 |
| **138** (L10) | 2 | **Vocab** · Music, Theater & Film | `[2,4,4,6,4,4,6]` (30s) | 27 / 36 / 46 | 5450ms | 31 (5v) | — · S14, S15, S19 |
| **139** (L11) | 2 | **Grammar** · "To Him / To Us" (IOP) | `[2,4,4,6,4,4,6]` (30s) | 27 / 36 / 46 | 5450ms | — | **S20** · S15, S19 |
| **140** (L12) | 2 | **Message** · Clinic Check-In & Match Plan | `[2,4,4,6,4,4,6]` (30s) | 29 / 39 / 49 | 5650ms | — | **S40** · S15, S19, S20, S35 |
| **141** (L13) | 2 | **Vocab** · Crafts, Books & Leisure | `[2,4,4,6,4,4,6]` (30s) | 28 / 38 / 48 | 5450ms | 33 (4v) | — · S15, S19, S20 |
| **142** (L14) | 2 | **Vocab** · Something, Nothing & Glue | `[2,4,4,6,4,4,6]` (30s) | 28 / 38 / 48 | 5400ms | 29 | **S38** · S19, S20, S37 |
| **143** (L15) | 2 | **Review** · Mid-World SRS Check | `[2,4,4,6,4,4,6]` (30s) | 30 / 41 / 51 | 5400ms | — | — · S15, S19, S20, S36, S37, S38 |
| **144** (L16) | 2 | **Boss** · Wellness & Club Mid-Boss | `[2,4,4,6,4,4,6]` (30s) | 32 / 43 / 54 | 5150ms | — | — · S15, S19, S20, S35, S37, S38 |
| **145** (L17) | 3 | **Vocab** · Parties & Celebrations | `[2,4,4,6,4,4,6,2]` (32s) | 28 / 38 / 48 | 5450ms | 25 (6v) | — · S19, S20, S38 |
| **146** (L18) | 3 | **Grammar** · Attaching Pronouns | `[2,4,4,6,4,4,6,2]` (32s) | 28 / 38 / 48 | 5400ms | — | **S21** · S19, S20, S22, S23 |
| **147** (L19) | 3 | **Vocab** · Festivals & Local Traditions | `[2,4,4,6,4,4,6,2]` (32s) | 28 / 38 / 48 | 5400ms | 18 (2v) | — · S20, S21, S38 |
| **148** (L20) | 3 | **Vocab** · Moods, States & Reactions | `[2,4,4,6,4,4,6,2]` (32s) | 28 / 38 / 48 | 5400ms | 23 (3v) | — · S7, S15, S21 |
| **149** (L21) | 3 | **Grammar** · Yesterday’s -ar Preterite | `[2,4,4,6,4,4,6,2]` (32s) | 28 / 38 / 48 | 5350ms | — | **S24** · S19, S20, S21 |
| **150** (L22) | 3 | **Message** · Saturday Party Recap Text | `[2,4,4,6,4,4,6,2]` (32s) | 29 / 39 / 49 | 5550ms | — | **S40** · S19, S20, S21, S24, S38 |
| **151** (L23) | 3 | **Vocab** · Past Time Markers & Clues | `[2,4,4,6,4,4,6,2]` (32s) | 28 / 38 / 48 | 5350ms | 20 | — · S21, S24, S38 |
| **152** (L24) | 3 | **Review** · Global Stories SRS Recall | `[2,4,4,6,4,4,6,2]` (32s) | 30 / 41 / 51 | 5350ms | — | — · S15, S19, S20, S21, S24, S38 |
| **153** (L25) | 4 | **Vocab** · Everyday Story Verbs | `[4,4,4,6,4,4,6,2]` (34s) | 28 / 38 / 48 | 5350ms | 18 (5v) | — · S21, S24 |
| **154** (L26) | 4 | **Vocab** · Mishaps & Turning Points | `[4,4,4,6,4,4,6,2]` (34s) | 28 / 38 / 48 | 5300ms | 21 (4v) | — · S15, S24, S38 |
| **155** (L27) | 4 | **Grammar** · Yesterday’s -er/-ir Preterite | `[4,4,4,6,4,4,6,2]` (34s) | 28 / 38 / 48 | 5300ms | — | **S25** · S21, S24 |
| **156** (L28) | 4 | **Vocab** · Big Past Irregulars & Milestones | `[4,4,4,6,4,4,6,2]` (34s) | 29 / 39 / 49 | 5250ms | 21 (3v) | **S26** · S24, S25, S38 |
| **157** (L29) | 4 | **Message** · Weekend Adventures & Clinic Recap | `[4,4,4,6,4,4,6,2]` (34s) | 29 / 39 / 49 | 5450ms | — | **S40** · S19, S20, S21, S24, S25, S26 |
| **158** (L30) | 4 | **Review** · World 5 SRS Gauntlet | `[4,4,4,6,4,4,6,2]` (34s) | 31 / 42 / 53 | 5250ms | — | — · S15, S19, S20, S21, S24, S25, S26, S38 |
| **159** (L31) | 4 | **Rush** · Monday Catch-Up Rush | `[4,4,4,6,4,4,6,2]` (34s) | 34 / 46 / 58 | 4950ms | — | — · S15, S19, S20, S21, S24, S25, S26, S38 |
| **160** (L32) | 4 | **Boss** · Chronicle & Wellness Boss | `[4,4,4,6,4,4,6,2]` (34s) | 37 / 50 / 63 | 4850ms | — | — · S15, S19, S20, S21, S24, S25, S26, S38 |

#### World 6: Memories, Opinions & Descriptions *(Shifts 161–192 · Unlock: 220★ · 388 New Words)*
- **Focus:** Memories, Opinions, Dates & Storytelling Contrast · **Weight-1 Taper:** 22%–24% · **Base Weight:** 29–39
- **Verbs Unlocked (64):** celebrar, pedir, servir, repetir, seguir, elegir, jugar, buscar, llegar, empezar, almorzar, tocar, oír, creer, llamarse, romper, parecer, crecer, evocar, preservar … *(+44 more, 64 total)*

| Lv (In W) | Act | Type & Title | Layout (Seats) | Weight (1★/2★/3★) | Spawn | New Words | Grammar Steps (`Primary` / `Legacy`) |
|---:|:---:|---|---|---|---:|---:|---|
| **161** (L1) | 1 | **Vocab** · Childhood & Family Roots | `[2,4,4,6,4]` (20s) | 29 / 39 / 49 | 5550ms | 38 (12v) | — · S24, S25, S26 |
| **162** (L2) | 1 | **Vocab** · School Days & Old Friends | `[2,4,4,6,4]` (20s) | 29 / 39 / 49 | 5500ms | 32 (3v) | — · S24, S25, S26, S33 |
| **163** (L3) | 1 | **Grammar** · Better, Worse & Comparisons | `[2,4,4,6,4]` (20s) | 29 / 39 / 49 | 5450ms | — | **S18** · S3, S24, S26 |
| **164** (L4) | 1 | **Vocab** · Value, Quality & Contrast | `[2,4,4,6,4,6]` (26s) | 29 / 39 / 49 | 5450ms | 22 (2v) | — · S18, S25, S26 |
| **165** (L5) | 1 | **Vocab** · Opinions, Reasons & Views | `[2,4,4,6,4,6]` (26s) | 29 / 39 / 49 | 5400ms | 23 (4v) | — · S18, S26, S37 |
| **166** (L6) | 1 | **Grammar** · "Have Done" (Present Perfect) | `[2,4,4,6,4,6]` (26s) | 29 / 39 / 49 | 5400ms | — | **S27** · S18, S24, S25, S26 |
| **167** (L7) | 1 | **Vocab** · Recent Changes & Progress | `[2,4,4,6,4,6]` (26s) | 29 / 39 / 49 | 5350ms | 24 (5v) | — · S18, S26, S27 |
| **168** (L8) | 1 | **Review** · Act 1 Opinions & Perfect SRS | `[2,4,4,6,4,6]` (26s) | 31 / 42 / 53 | 5350ms | — | — · S18, S24, S25, S26, S27, S38 |
| **169** (L9) | 2 | **Vocab** · Calendar, Eras & Life Stages | `[2,4,4,6,4,6,2]` (28s) | 29 / 39 / 49 | 5350ms | 21 (2v) | — · S18, S27 |
| **170** (L10) | 2 | **Vocab** · Character & Vivid Traits | `[2,4,4,6,4,6,2]` (28s) | 29 / 39 / 49 | 5350ms | 23 (3v) | — · S3, S18, S27 |
| **171** (L11) | 2 | **Grammar** · Irregular Participles | `[2,4,4,6,4,6,2]` (28s) | 30 / 41 / 51 | 5300ms | — | **S28** · S26, S27 |
| **172** (L12) | 2 | **Message** · Catching Up & Recent News | `[2,4,4,6,4,6,2]` (28s) | 30 / 41 / 51 | 5500ms | — | **S40** · S18, S26, S27, S28 |
| **173** (L13) | 2 | **Vocab** · Old Neighborhoods & Scenery | `[2,4,4,6,4,6,2]` (28s) | 30 / 41 / 51 | 5300ms | 21 (3v) | — · S18, S27, S28 |
| **174** (L14) | 2 | **Vocab** · Past Habits & Nostalgia | `[2,4,4,6,4,6,2]` (28s) | 30 / 41 / 51 | 5300ms | 21 (3v) | — · S26, S27, S28 |
| **175** (L15) | 2 | **Review** · Mid-World SRS Check | `[2,4,4,6,4,6,2]` (28s) | 32 / 43 / 54 | 5250ms | — | — · S18, S20, S21, S26, S27, S28 |
| **176** (L16) | 2 | **Boss** · Memoir Archive Mid-Boss | `[2,4,4,6,4,6,2]` (28s) | 34 / 46 / 58 | 5050ms | — | — · S18, S24, S25, S26, S27, S28 |
| **177** (L17) | 3 | **Vocab** · Storytelling & Vivid Details | `[2,4,4,6,4,6,2,4]` (32s) | 30 / 41 / 51 | 5300ms | 20 (3v) | — · S18, S27, S28 |
| **178** (L18) | 3 | **Grammar** · Used To & Background (Imperfect) | `[2,4,4,6,4,6,2,4]` (32s) | 30 / 41 / 51 | 5250ms | — | **S29** · S18, S27, S28 |
| **179** (L19) | 3 | **Vocab** · Thoughts, Choices & Mental Verbs | `[2,4,4,6,4,6,2,4]` (32s) | 30 / 41 / 51 | 5250ms | 28 (6v) | — · S27, S28, S29 |
| **180** (L20) | 3 | **Vocab** · Abstract Themes & B1 Glue | `[2,4,4,6,4,6,2,4]` (32s) | 30 / 41 / 51 | 5250ms | 21 (2v) | — · S18, S28, S29 |
| **181** (L21) | 3 | **Grammar** · Scene vs. Sudden Event | `[2,4,4,6,4,6,2,4]` (32s) | 30 / 41 / 51 | 5200ms | — | **S30** · S24, S25, S26, S29 |
| **182** (L22) | 3 | **Message** · Childhood Memory Postcard | `[2,4,4,6,4,6,2,4]` (32s) | 31 / 42 / 53 | 5400ms | — | **S40** · S26, S28, S29, S30 |
| **183** (L23) | 3 | **Vocab** · Connectors & Linking Ideas | `[2,4,4,6,4,6,2,4]` (32s) | 30 / 41 / 51 | 5200ms | 22 (1v) | **S31** · S29, S30 |
| **184** (L24) | 3 | **Review** · Global A2→B1 SRS Recall | `[2,4,4,6,4,6,2,4]` (32s) | 32 / 43 / 54 | 5200ms | — | — · S18, S27, S28, S29, S30, S31 |
| **185** (L25) | 4 | **Vocab** · Social Favors & Communication | `[6,4,4,6,4,6,2,4]` (36s) | 30 / 41 / 51 | 5200ms | 27 (11v) | — · S19, S20, S30, S31 |
| **186** (L26) | 4 | **Vocab** · Nuanced Descriptions & Degree | `[6,4,4,6,4,6,2,4]` (36s) | 31 / 42 / 53 | 5200ms | 22 (1v) | — · S18, S29, S30, S31 |
| **187** (L27) | 4 | **Grammar** · Connected Clauses & Pronouns | `[6,4,4,6,4,6,2,4]` (36s) | 31 / 42 / 53 | 5150ms | — | **S32** · S19, S20, S30, S31 |
| **188** (L28) | 4 | **Vocab** · Double Pronouns & Cohesion Glue | `[6,4,4,6,4,6,2,4]` (36s) | 31 / 42 / 53 | 5150ms | 23 (3v) | **S39** · S19, S20, S31, S32 |
| **189** (L29) | 4 | **Message** · Letter From an Old Friend | `[6,4,4,6,4,6,2,4]` (36s) | 31 / 42 / 53 | 5350ms | — | **S40** · S18, S27, S29, S30, S31, S32, S39 |
| **190** (L30) | 4 | **Review** · World 6 SRS Gauntlet | `[6,4,4,6,4,6,2,4]` (36s) | 33 / 45 / 56 | 5150ms | — | — · S18, S27, S28, S29, S30, S31, S32, S39 |
| **191** (L31) | 4 | **Rush** · Storyteller’s Bridge Rush | `[6,4,4,6,4,6,2,4]` (36s) | 36 / 49 / 61 | 4850ms | — | — · S18, S27, S28, S29, S30, S31, S32, S39 |
| **192** (L32) | 4 | **Boss** · A2→B1 Bridge Grand Boss | `[6,4,4,6,4,6,2,4]` (36s) | 39 / 53 / 66 | 4750ms | — | — · S18, S24, S25, S26, S27, S28, S29, S30, S31, S32, S39 |

#### World 7: Career, Finance & Planning *(Shifts 193–224 · Unlock: 264★ · 443 New Words)*
- **Focus:** Career, Finance, Tech, Future & Polite Planning · **Weight-1 Taper:** 17%–18% · **Base Weight:** 31–41
- **Verbs Unlocked (79):** encontrar, dar, esperar, ayudar, olvidar, recordar, perder, ganar, cambiar, usar, conducir, solicitar, postular, capacitar, desempeñar, aspirar, convocar, gestionar, fotocopiar, reprogramar … *(+59 more, 79 total)*

| Lv (In W) | Act | Type & Title | Layout (Seats) | Weight (1★/2★/3★) | Spawn | New Words | Grammar Steps (`Primary` / `Legacy`) |
|---:|:---:|---|---|---|---:|---:|---|
| **193** (L1) | 1 | **Vocab** · Career Foundations & Ambition | `[2,2,4,6,4,6]` (24s) | 31 / 42 / 53 | 5600ms | 35 (16v) | — · S35, S37, S38 |
| **194** (L2) | 1 | **Vocab** · The Modern Office & Meetings | `[2,2,4,6,4,6]` (24s) | 31 / 42 / 53 | 5550ms | 53 (4v) | — · S19, S20, S35 |
| **195** (L3) | 1 | **Grammar** · Big Numbers (0–9,999) & Ordinals | `[2,2,4,6,4,6]` (24s) | 31 / 42 / 53 | 5500ms | — | **S41** · S2, S3, S18 |
| **196** (L4) | 1 | **Vocab** · Personal Finance & Banking | `[2,4,4,6,4,6,4]` (30s) | 31 / 42 / 53 | 5500ms | 25 (4v) | — · S41, S35 |
| **197** (L5) | 1 | **Vocab** · Budgets, Costs & Investing | `[2,4,4,6,4,6,4]` (30s) | 31 / 42 / 53 | 5450ms | 24 (5v) | — · S41, S18 |
| **198** (L6) | 1 | **Grammar** · Exact Clock & Calendar Dates | `[2,4,4,6,4,6,4]` (30s) | 31 / 42 / 53 | 5400ms | — | **S42** · S41, S43 |
| **199** (L7) | 1 | **Vocab** · Workspace & Spatial Prepositions | `[2,4,4,6,4,6,4]` (30s) | 31 / 42 / 53 | 5400ms | 25 (4v) | **S45** · S5, S42 |
| **200** (L8) | 1 | **Review** · Act 1 Finance & Schedule Recall | `[2,4,4,6,4,6,4]` (30s) | 34 / 46 / 58 | 5300ms | — | — · S41, S42, S45, S35, S37 |
| **201** (L9) | 2 | **Vocab** · Digital Tools & Hardware | `[2,4,6,6,4,6,4]` (32s) | 32 / 43 / 54 | 5400ms | 25 (5v) | — · S41, S45 |
| **202** (L10) | 2 | **Vocab** · Software, Data & Security | `[2,4,6,6,4,6,4]` (32s) | 32 / 43 / 54 | 5350ms | 25 (5v) | — · S35, S45 |
| **203** (L11) | 2 | **Grammar** · Boot Verbs (e→i & u→ue) | `[2,4,6,6,4,6,4]` (32s) | 32 / 43 / 54 | 5300ms | — | **S46** · S11, S12, S42 |
| **204** (L12) | 2 | **Message** · Office Budget & Tech Note | `[2,4,6,6,4,6,4]` (32s) | 32 / 43 / 54 | 5500ms | — | **S40** · S41, S42, S45, S46 |
| **205** (L13) | 2 | **Vocab** · Projects, Milestones & Workflow | `[2,4,6,6,4,6,4]` (32s) | 32 / 43 / 54 | 5350ms | 24 (4v) | — · S42, S46 |
| **206** (L14) | 2 | **Vocab** · Risks, Warnings & Neg. Commands | `[2,4,6,6,4,6,4]` (32s) | 32 / 43 / 54 | 5300ms | 25 (4v) | **S50** · S36, S46 |
| **207** (L15) | 2 | **Review** · Mid-World Tech & Ops Recall | `[2,4,6,6,4,6,4]` (32s) | 34 / 46 / 58 | 5250ms | — | — · S41, S42, S45, S46, S50 |
| **208** (L16) | 2 | **Boss** · Mid-World Operations Chief | `[2,4,6,6,4,6,4]` (32s) | 36 / 49 / 61 | 4950ms | — | — · S41, S42, S45, S46, S50, S35 |
| **209** (L17) | 3 | **Vocab** · Negotiation & Agreements | `[2,4,6,6,4,6,4,2]` (34s) | 32 / 43 / 54 | 5300ms | 24 (4v) | — · S46, S50 |
| **210** (L18) | 3 | **Grammar** · Sandal & Spelling Preterites | `[2,4,6,6,4,6,4,2]` (34s) | 32 / 43 / 54 | 5250ms | — | **S47** · S24, S25, S26, S46 |
| **211** (L19) | 3 | **Vocab** · Leadership & Teamwork | `[2,4,6,6,4,6,4,2]` (34s) | 32 / 43 / 54 | 5250ms | 25 (3v) | — · S47, S50 |
| **212** (L20) | 3 | **Vocab** · Productivity & Time Mastery | `[2,4,6,6,4,6,4,2]` (34s) | 32 / 43 / 54 | 5200ms | 24 (4v) | — · S42, S47 |
| **213** (L21) | 3 | **Grammar** · Simple Future ("Will Do") | `[2,4,6,6,4,6,4,2]` (34s) | 32 / 43 / 54 | 5200ms | — | **S48** · S23, S42, S47 |
| **214** (L22) | 3 | **Message** · Quarterly Strategy Memo | `[2,4,6,6,4,6,4,2]` (34s) | 32 / 43 / 54 | 5400ms | — | **S40** · S46, S47, S48, S50 |
| **215** (L23) | 3 | **Vocab** · Quality, Scale & Muy vs. Mucho | `[2,4,6,6,4,6,4,2]` (34s) | 33 / 45 / 56 | 5200ms | 30 (5v) | **S51** · S18, S48 |
| **216** (L24) | 3 | **Review** · Global SRS Career Recall | `[2,4,6,6,4,6,4,2]` (34s) | 35 / 47 / 60 | 5200ms | — | — · S30, S39, S46, S47, S48, S51 |
| **217** (L25) | 4 | **Vocab** · Innovation & Strategy | `[4,4,6,6,4,6,4,2]` (36s) | 33 / 45 / 56 | 5200ms | 24 (4v) | — · S48, S51 |
| **218** (L26) | 4 | **Vocab** · Communication & Presentations | `[4,4,6,6,4,6,4,2]` (36s) | 33 / 45 / 56 | 5150ms | 24 (4v) | — · S48, S51 |
| **219** (L27) | 4 | **Grammar** · Polite Conditional ("Would") | `[4,4,6,6,4,6,4,2]` (36s) | 33 / 45 / 56 | 5150ms | — | **S49** · S48, S50, S51 |
| **220** (L28) | 4 | **Vocab** · Periphrases & Career Glue | `[4,4,6,6,4,6,4,2]` (36s) | 33 / 45 / 56 | 5150ms | 31 (4v) | **S52** · S31, S48, S49 |
| **221** (L29) | 4 | **Message** · Client Pitch & Follow-Up Email | `[4,4,6,6,4,6,4,2]` (36s) | 33 / 45 / 56 | 5350ms | — | **S40** · S47, S48, S49, S51, S52 |
| **222** (L30) | 4 | **Review** · World 7 SRS Gauntlet | `[4,4,6,6,4,6,4,2]` (36s) | 35 / 47 / 60 | 5100ms | — | — · S41, S42, S45, S46, S47, S48, S49, S50, S51, S52 |
| **223** (L31) | 4 | **Rush** · Quarter-End Executive Rush | `[4,4,6,6,4,6,4,2]` (36s) | 38 / 51 / 65 | 4850ms | — | — · S41, S42, S46, S47, S48, S49, S50, S52 |
| **224** (L32) | 4 | **Boss** · Executive Planner Boss | `[4,4,6,6,4,6,4,2]` (36s) | 41 / 55 / 70 | 4750ms | — | — · S41, S42, S45, S46, S47, S48, S49, S50, S51, S52 |

#### World 8: Relationships, Advice & Emotions *(Shifts 225–256 · Unlock: 308★ · 377 New Words)*
- **Focus:** Relationships, Advice, Emotions & Present Subjunctive · **Weight-1 Taper:** 16%–17% · **Base Weight:** 33–43
- **Verbs Unlocked (52):** acompañar, congeniar, estrechar, enamorarse, casarse, cortejar, adorar, convivir, educar, heredar, alegrarse, ilusionar, entusiasmar, desear, suplicar, exhortar, inquietar, vacilar, lamentar, extrañar … *(+32 more, 52 total)*

| Lv (In W) | Act | Type & Title | Layout (Seats) | Weight (1★/2★/3★) | Spawn | New Words | Grammar Steps (`Primary` / `Legacy`) |
|---:|:---:|---|---|---|---:|---:|---|
| **225** (L1) | 1 | **Vocab** · Friendship & Social Bonds | `[2,4,4,6,4,6]` (26s) | 33 / 45 / 56 | 5450ms | 24 (4v) | — · S48, S49, S52 |
| **226** (L2) | 1 | **Vocab** · Love, Dating & Partnership | `[2,4,4,6,4,6]` (26s) | 33 / 45 / 56 | 5400ms | 24 (4v) | — · S49, S51, S52 |
| **227** (L3) | 1 | **Grammar** · Present Subjunctive Formation | `[2,4,4,6,4,6]` (26s) | 33 / 45 / 56 | 5350ms | — | **S53** · S46, S50 |
| **228** (L4) | 1 | **Vocab** · Family Dynamics & Generations | `[2,4,4,6,4,6,6]` (32s) | 33 / 45 / 56 | 5350ms | 24 (4v) | — · S53, S52 |
| **229** (L5) | 1 | **Vocab** · Joy, Gratitude & Hope | `[2,4,4,6,4,6,6]` (32s) | 33 / 45 / 56 | 5300ms | 23 (3v) | — · S53, S49 |
| **230** (L6) | 1 | **Grammar** · Wishes & Advice (WEIRDO) | `[2,4,4,6,4,6,6]` (32s) | 34 / 46 / 58 | 5300ms | — | **S54** · S53, S49 |
| **231** (L7) | 1 | **Vocab** · Wishes, Advice & Encouragement | `[2,4,4,6,4,6,6]` (32s) | 34 / 46 / 58 | 5300ms | 23 (5v) | — · S53, S54 |
| **232** (L8) | 1 | **Review** · Act 1 Bonds & Wishes Recall | `[2,4,4,6,4,6,6]` (32s) | 36 / 49 / 61 | 5250ms | — | — · S53, S54, S48, S49, S52 |
| **233** (L9) | 2 | **Vocab** · Worry, Fear & Uncertainty | `[2,4,4,6,4,6,6,4]` (36s) | 34 / 46 / 58 | 5300ms | 24 (3v) | — · S53, S54 |
| **234** (L10) | 2 | **Vocab** · Sadness, Loss & Nostalgia | `[2,4,4,6,4,6,6,4]` (36s) | 34 / 46 / 58 | 5250ms | 24 (3v) | — · S53, S54 |
| **235** (L11) | 2 | **Grammar** · Emotions & Doubt vs. Certainty | `[2,4,4,6,4,6,6,4]` (36s) | 34 / 46 / 58 | 5250ms | — | **S55** · S53, S54 |
| **236** (L12) | 2 | **Message** · Advice to a Close Friend | `[2,4,4,6,4,6,6,4]` (36s) | 34 / 46 / 58 | 5400ms | — | **S40** · S53, S54, S55, S49 |
| **237** (L13) | 2 | **Vocab** · Anger, Frustration & Tension | `[2,4,4,6,4,6,6,4]` (36s) | 34 / 46 / 58 | 5250ms | 24 (3v) | — · S54, S55 |
| **238** (L14) | 2 | **Vocab** · Empathy, Listening & Kindness | `[2,4,4,6,4,6,6,4]` (36s) | 34 / 46 / 58 | 5200ms | 25 (3v) | — · S54, S55 |
| **239** (L15) | 2 | **Review** · Mid-World Emotions Recall | `[2,4,4,6,4,6,6,4]` (36s) | 36 / 49 / 61 | 5200ms | — | — · S53, S54, S55, S48, S49 |
| **240** (L16) | 2 | **Boss** · Mid-World Confidant Boss | `[2,4,4,6,4,6,6,4]` (36s) | 38 / 51 / 65 | 4900ms | — | — · S53, S54, S55, S49, S50 |
| **241** (L17) | 3 | **Vocab** · Personality & Character Traits | `[4,4,4,6,4,6,6,4]` (38s) | 34 / 46 / 58 | 5200ms | 24 (2v) | — · S54, S55 |
| **242** (L18) | 3 | **Grammar** · Impersonal Expressions | `[4,4,4,6,4,6,6,4]` (38s) | 34 / 46 / 58 | 5200ms | — | **S56** · S53, S54, S55 |
| **243** (L19) | 3 | **Vocab** · Arguments & Misunderstandings | `[4,4,4,6,4,6,6,4]` (38s) | 34 / 46 / 58 | 5200ms | 25 (3v) | — · S55, S56 |
| **244** (L20) | 3 | **Vocab** · Apologies, Forgiveness & Repair | `[4,4,4,6,4,6,6,4]` (38s) | 34 / 46 / 58 | 5150ms | 24 (4v) | — · S55, S56 |
| **245** (L21) | 3 | **Grammar** · Adverbial Subjunctive Triggers | `[4,4,4,6,4,6,6,4]` (38s) | 35 / 47 / 60 | 5150ms | — | **S57** · S53, S54, S56 |
| **246** (L22) | 3 | **Message** · Making Amends Letter | `[4,4,4,6,4,6,6,4]` (38s) | 35 / 47 / 60 | 5350ms | — | **S40** · S54, S55, S56, S57 |
| **247** (L23) | 3 | **Vocab** · Community, Belonging & Etiquette | `[4,4,4,6,4,6,6,4]` (38s) | 35 / 47 / 60 | 5150ms | 22 (2v) | — · S56, S57 |
| **248** (L24) | 3 | **Review** · Global SRS Empathy Recall | `[4,4,4,6,4,6,6,4]` (38s) | 37 / 50 / 63 | 5150ms | — | — · S30, S48, S53, S54, S55, S56, S57 |
| **249** (L25) | 4 | **Vocab** · Personal Growth & Well-Being | `[4,6,4,6,6,6,6,4]` (42s) | 35 / 47 / 60 | 5150ms | 22 (2v) | — · S55, S57 |
| **250** (L26) | 4 | **Vocab** · Life Choices & Dilemmas | `[4,6,4,6,6,6,6,4]` (42s) | 35 / 47 / 60 | 5100ms | 22 (4v) | — · S56, S57 |
| **251** (L27) | 4 | **Grammar** · Subjunctive vs. Indicative Contrast | `[4,6,4,6,6,6,6,4]` (42s) | 35 / 47 / 60 | 5100ms | — | **S55** · S53, S54, S56, S57 |
| **252** (L28) | 4 | **Vocab** · Subjunctive Nuance & Glue | `[4,6,4,6,6,6,6,4]` (42s) | 35 / 47 / 60 | 5100ms | 23 (3v) | — · S54, S55, S56, S57 |
| **253** (L29) | 4 | **Message** · Family Crossroads Discussion | `[4,6,4,6,6,6,6,4]` (42s) | 35 / 47 / 60 | 5300ms | — | **S40** · S53, S54, S55, S56, S57 |
| **254** (L30) | 4 | **Review** · World 8 SRS Gauntlet | `[4,6,4,6,6,6,6,4]` (42s) | 37 / 50 / 63 | 5050ms | — | — · S47, S48, S49, S53, S54, S55, S56, S57 |
| **255** (L31) | 4 | **Rush** · Heart-to-Heart Evening Rush | `[4,6,4,6,6,6,6,4]` (42s) | 40 / 54 / 68 | 4800ms | — | — · S53, S54, S55, S56, S57, S49 |
| **256** (L32) | 4 | **Boss** · Master Mediator Boss | `[4,6,4,6,6,6,6,4]` (42s) | 43 / 58 / 73 | 4700ms | — | — · S53, S54, S55, S56, S57, S48, S49, S52 |

#### World 9: News, History & Public Life *(Shifts 257–288 · Unlock: 352★ · 386 New Words)*
- **Focus:** News, History, Media, Passive Voice & Reporting · **Weight-1 Taper:** 15%–16% · **Base Weight:** 35–45
- **Verbs Unlocked (55):** publicar, informar, anunciar, divulgar, investigar, entrevistar, indagar, corroborar, transmitir, grabar, emitir, difundir, comentar, fundar, conquistar, construir, luchar, vencer, restaurar, registrar … *(+35 more, 55 total)*

| Lv (In W) | Act | Type & Title | Layout (Seats) | Weight (1★/2★/3★) | Spawn | New Words | Grammar Steps (`Primary` / `Legacy`) |
|---:|:---:|---|---|---|---:|---:|---|
| **257** (L1) | 1 | **Vocab** · Headlines & Breaking News | `[2,4,6,4,4,6]` (26s) | 35 / 47 / 60 | 5350ms | 24 (4v) | — · S53, S55, S56 |
| **258** (L2) | 1 | **Vocab** · Journalism & Investigation | `[6,4,6,4,6]` (26s) | 35 / 47 / 60 | 5300ms | 24 (5v) | — · S30, S55, S57 |
| **259** (L3) | 1 | **Grammar** · Pluperfect ("Had Done") | `[6,4,6,4,6]` (26s) | 36 / 49 / 61 | 5250ms | — | **S58** · S27, S28, S29, S30 |
| **260** (L4) | 1 | **Vocab** · Media, Radio & Television | `[6,4,6,4,6]` (26s) | 36 / 49 / 61 | 5250ms | 25 (3v) | — · S58, S56 |
| **261** (L5) | 1 | **Vocab** · Digital Media & Public Opinion | `[6,4,6,4,4,6]` (30s) | 36 / 49 / 61 | 5200ms | 24 (3v) | — · S58, S55 |
| **262** (L6) | 1 | **Grammar** · Impersonal & Passive "Se" | `[6,4,6,4,4,6]` (30s) | 36 / 49 / 61 | 5200ms | — | **S59** · S58, S56 |
| **263** (L7) | 1 | **Vocab** · Ancient & Medieval History | `[6,4,6,4,4,6]` (30s) | 36 / 49 / 61 | 5200ms | 24 (3v) | — · S58, S59 |
| **264** (L8) | 1 | **Review** · Act 1 Press & History Recall | `[6,4,6,4,4,6]` (30s) | 38 / 51 / 65 | 5150ms | — | — · S58, S59, S55, S56, S57 |
| **265** (L9) | 2 | **Vocab** · Modern History & Revolutions | `[6,4,6,6,4,6]` (32s) | 36 / 49 / 61 | 5200ms | 24 (2v) | — · S58, S59 |
| **266** (L10) | 2 | **Vocab** · Archives, Museums & Memory | `[6,4,6,6,4,6]` (32s) | 36 / 49 / 61 | 5150ms | 24 (5v) | — · S58, S59 |
| **267** (L11) | 2 | **Grammar** · True Passive Voice (ser + por) | `[6,4,6,6,4,6]` (32s) | 36 / 49 / 61 | 5150ms | — | **S60** · S28, S58, S59 |
| **268** (L12) | 2 | **Message** · Local Gazette Dispatch | `[6,4,6,6,4,6]` (32s) | 36 / 49 / 61 | 5300ms | — | **S40** · S58, S59, S60 |
| **269** (L13) | 2 | **Vocab** · Government & Civic Institutions | `[6,4,6,6,4,6]` (32s) | 36 / 49 / 61 | 5150ms | 24 (3v) | — · S59, S60 |
| **270** (L14) | 2 | **Vocab** · Elections, Parties & Campaigns | `[6,4,6,6,4,6]` (32s) | 36 / 49 / 61 | 5100ms | 24 (3v) | — · S59, S60 |
| **271** (L15) | 2 | **Review** · Mid-World Civic & History Recall | `[6,4,6,6,4,6]` (32s) | 38 / 51 / 65 | 5100ms | — | — · S58, S59, S60, S54, S56 |
| **272** (L16) | 2 | **Boss** · Mid-World Newsroom Editor | `[6,4,6,6,4,6]` (32s) | 40 / 54 / 68 | 4850ms | — | — · S58, S59, S60, S55, S57 |
| **273** (L17) | 3 | **Vocab** · Public Policy & Services | `[6,4,6,4,4,6,6]` (36s) | 36 / 49 / 61 | 5100ms | 24 (3v) | — · S59, S60 |
| **274** (L18) | 3 | **Grammar** · Reported Speech Tense Shifts | `[6,4,6,4,4,6,6]` (36s) | 37 / 50 / 63 | 5100ms | — | **S61** · S48, S49, S58, S60 |
| **275** (L19) | 3 | **Vocab** · Rights, Duties & Citizenship | `[6,4,6,4,4,6,6]` (36s) | 37 / 50 / 63 | 5100ms | 24 (4v) | — · S60, S61 |
| **276** (L20) | 3 | **Vocab** · Crises, Emergencies & Recovery | `[6,4,6,4,4,6,6]` (36s) | 37 / 50 / 63 | 5050ms | 24 (4v) | — · S58, S61 |
| **277** (L21) | 3 | **Grammar** · Pluperfect Narrative Depth | `[6,4,6,4,4,6,6]` (36s) | 37 / 50 / 63 | 5050ms | — | **S58** · S30, S59, S60, S61 |
| **278** (L22) | 3 | **Message** · Press Briefing & Eyewitness Report | `[6,4,6,4,4,6,6]` (36s) | 37 / 50 / 63 | 5250ms | — | **S40** · S58, S59, S60, S61 |
| **279** (L23) | 3 | **Vocab** · International News & Diplomacy | `[6,4,6,4,4,6,6]` (36s) | 37 / 50 / 63 | 5050ms | 24 (3v) | — · S59, S60, S61 |
| **280** (L24) | 3 | **Review** · Global SRS Chronicle Recall | `[6,4,6,4,4,6,6]` (36s) | 39 / 53 / 66 | 5050ms | — | — · S30, S48, S53, S55, S58, S59, S60, S61 |
| **281** (L25) | 4 | **Vocab** · Economy & Society in the Press | `[6,6,6,4,4,6,6]` (38s) | 37 / 50 / 63 | 5050ms | 24 (2v) | — · S59, S60, S61 |
| **282** (L26) | 4 | **Vocab** · Public Debate & Editorial Voice | `[6,6,6,4,4,6,6]` (38s) | 37 / 50 / 63 | 5000ms | 24 (4v) | — · S55, S60, S61 |
| **283** (L27) | 4 | **Grammar** · Reported Speech & Passive Synthesis | `[6,6,6,4,4,6,6]` (38s) | 37 / 50 / 63 | 5000ms | — | **S61** · S58, S59, S60, S55 |
| **284** (L28) | 4 | **Vocab** · Reporting & Narrative Glue | `[6,6,6,4,4,6,6]` (38s) | 37 / 50 / 63 | 5000ms | 25 (4v) | — · S58, S59, S60, S61 |
| **285** (L29) | 4 | **Message** · Special Sunday Editorial | `[6,6,6,4,4,6,6]` (38s) | 37 / 50 / 63 | 5200ms | — | **S40** · S55, S58, S59, S60, S61 |
| **286** (L30) | 4 | **Review** · World 9 SRS Gauntlet | `[6,6,6,4,4,6,6]` (38s) | 39 / 53 / 66 | 5000ms | — | — · S48, S49, S53, S54, S55, S56, S57, S58, S59, S60, S61 |
| **287** (L31) | 4 | **Rush** · Front-Page Press Rush | `[6,6,6,4,4,6,6]` (38s) | 42 / 57 / 71 | 4750ms | — | — · S58, S59, S60, S61, S55, S57 |
| **288** (L32) | 4 | **Boss** · Chief Historian & Editor Boss | `[6,6,6,4,4,6,6]` (38s) | 45 / 61 / 77 | 4650ms | — | — · S48, S49, S52, S53, S54, S55, S56, S57, S58, S59, S60, S61 |

#### World 10: Hypotheticals, Science & Debate *(Shifts 289–320 · Unlock: 396★ · 398 New Words)*
- **Focus:** Hypotheticals, Law, Science, Debate & Si Clauses · **Weight-1 Taper:** 13%–14% · **Base Weight:** 38–48
- **Verbs Unlocked (51):** juzgar, legislar, apelar, condenar, cosechar, eludir, emerger, abordar, abarcar, plantear, analizar, demandar, asumir, salvaguardar, pesquisar, formular, dilucidar, detectar, contaminar, amparar … *(+31 more, 51 total)*

| Lv (In W) | Act | Type & Title | Layout (Seats) | Weight (1★/2★/3★) | Spawn | New Words | Grammar Steps (`Primary` / `Legacy`) |
|---:|:---:|---|---|---|---:|---:|---|
| **289** (L1) | 1 | **Vocab** · Law, Courts & Legal Framework | `[2,4,6,6,4,6]` (28s) | 38 / 51 / 65 | 5300ms | 25 (2v) | — · S58, S59, S61 |
| **290** (L2) | 1 | **Vocab** · Evidence, Trials & Justice | `[2,4,6,6,4,6]` (28s) | 38 / 51 / 65 | 5300ms | 25 (2v) | — · S59, S60, S61 |
| **291** (L3) | 1 | **Grammar** · Imperfect Subjunctive (-ra) | `[2,4,6,6,4,6]` (28s) | 38 / 51 / 65 | 5200ms | — | **S62** · S53, S54, S55 |
| **292** (L4) | 1 | **Vocab** · Core B2 Reasoning Verbs | `[4,4,6,6,4,6,4]` (34s) | 38 / 51 / 65 | 5200ms | 24 (10v) | — · S61, S62 |
| **293** (L5) | 1 | **Vocab** · Scientific Method & Labs | `[4,4,6,6,4,6,4]` (34s) | 38 / 51 / 65 | 5200ms | 25 (2v) | — · S60, S62 |
| **294** (L6) | 1 | **Grammar** · 2nd Conditional "Si" Clauses | `[4,4,6,6,4,6,4]` (34s) | 38 / 51 / 65 | 5200ms | — | **S63** · S49, S62 |
| **295** (L7) | 1 | **Vocab** · Discovery, Data & Innovation | `[4,4,6,6,4,6,4]` (34s) | 38 / 51 / 65 | 5200ms | 25 (2v) | — · S62, S63 |
| **296** (L8) | 1 | **Review** · Act 1 SRS Recall | `[4,4,6,6,4,6,4]` (34s) | 40 / 54 / 68 | 5200ms | — | — · S58, S60, S61, S62, S63 |
| **297** (L9) | 2 | **Vocab** · Climate & Ecosystems | `[4,6,6,6,4,6,4]` (36s) | 38 / 51 / 65 | 5200ms | 25 (2v) | — · S62, S63 |
| **298** (L10) | 2 | **Vocab** · Energy & Sustainability | `[4,6,6,6,4,6,4]` (36s) | 38 / 51 / 65 | 5200ms | 25 (2v) | — · S62, S63 |
| **299** (L11) | 2 | **Grammar** · "Ojalá" Wishes (Real vs. Unreal) | `[4,6,6,6,4,6,4]` (36s) | 38 / 51 / 65 | 5100ms | — | **S64** · S54, S62, S63 |
| **300** (L12) | 2 | **Message** · Legal & Research Brief Note | `[4,6,6,6,4,6,4]` (36s) | 38 / 51 / 65 | 5300ms | — | **S40** · S62, S63, S64 |
| **301** (L13) | 2 | **Vocab** · Debate, Claims & Rebuttals | `[4,6,6,6,4,6,4]` (36s) | 38 / 51 / 65 | 5200ms | 25 (3v) | — · S63, S64 |
| **302** (L14) | 2 | **Vocab** · Cause, Effect & Logic | `[4,6,6,6,4,6,4]` (36s) | 38 / 51 / 65 | 5200ms | 25 (3v) | — · S62, S63, S64 |
| **303** (L15) | 2 | **Review** · Mid-World SRS Check | `[4,6,6,6,4,6,4]` (36s) | 41 / 55 / 70 | 5200ms | — | — · S59, S61, S62, S63, S64 |
| **304** (L16) | 2 | **Boss** · Mid-Boss: Tribunal & Lab | `[4,6,6,6,4,6,4]` (36s) | 43 / 58 / 73 | 4900ms | — | — · S58, S60, S61, S62, S63, S64 |
| **305** (L17) | 3 | **Vocab** · Precision & Scientific Adjectives | `[4,6,6,6,4,6,4,4]` (40s) | 39 / 53 / 66 | 5200ms | 25 (2v) | — · S62, S63 |
| **306** (L18) | 3 | **Grammar** · Concession ("Aunque") | `[4,6,6,6,4,6,4,4]` (40s) | 39 / 53 / 66 | 5100ms | — | **S65** · S62, S63, S64 |
| **307** (L19) | 3 | **Vocab** · Processes, Trends & Change | `[4,6,6,6,4,6,4,4]` (40s) | 39 / 53 / 66 | 5200ms | 25 (2v) | — · S63, S65 |
| **308** (L20) | 3 | **Vocab** · Ethics, Policy & Governance | `[4,6,6,6,4,6,4,4]` (40s) | 39 / 53 / 66 | 5200ms | 25 (2v) | — · S64, S65 |
| **309** (L21) | 3 | **Grammar** · Hypothetical Policy Debate | `[4,6,6,6,4,6,4,4]` (40s) | 39 / 53 / 66 | 5100ms | — | **S63** · S62, S64, S65 |
| **310** (L22) | 3 | **Message** · Climate & Lab Grant Dispatch | `[4,6,6,6,4,6,4,4]` (40s) | 39 / 53 / 66 | 5300ms | — | **S40** · S62, S63, S64, S65 |
| **311** (L23) | 3 | **Vocab** · Evaluation & Inquiry Verbs | `[4,6,6,6,4,6,4,4]` (40s) | 39 / 53 / 66 | 5100ms | 24 (10v) | — · S62, S65 |
| **312** (L24) | 3 | **Review** · Global SRS Recall | `[4,6,6,6,4,6,4,4]` (40s) | 41 / 55 / 70 | 5200ms | — | — · S53, S57, S59, S61, S62, S63, S65 |
| **313** (L25) | 4 | **Vocab** · Debate & Concession Connectors | `[6,6,6,6,4,6,4,4]` (42s) | 39 / 53 / 66 | 5100ms | 25 (2v) | — · S63, S65 |
| **314** (L26) | 4 | **Vocab** · Risk, Certainty & Probability | `[6,6,6,6,4,6,4,4]` (42s) | 39 / 53 / 66 | 5100ms | 25 (2v) | — · S62, S64, S65 |
| **315** (L27) | 4 | **Grammar** · Concession & Nuance Mastery | `[6,6,6,6,4,6,4,4]` (42s) | 39 / 53 / 66 | 5100ms | — | **S65** · S62, S63, S64 |
| **316** (L28) | 4 | **Vocab** · Civic & Scientific Synthesis | `[6,6,6,6,4,6,4,4]` (42s) | 39 / 53 / 66 | 5100ms | 25 (3v) | — · S62, S63, S64, S65 |
| **317** (L29) | 4 | **Message** · Town Hall Debate Memo | `[6,6,6,6,4,6,4,4]` (42s) | 39 / 53 / 66 | 5300ms | — | **S40** · S62, S63, S64, S65 |
| **318** (L30) | 4 | **Review** · World 10 SRS Gauntlet | `[6,6,6,6,4,6,4,4]` (42s) | 42 / 57 / 71 | 5100ms | — | — · S54, S58, S60, S62, S63, S64, S65 |
| **319** (L31) | 4 | **Rush** · Symposium & Court Rush | `[6,6,6,6,4,6,4,4]` (42s) | 45 / 61 / 77 | 4800ms | — | — · S62, S63, S64, S65 |
| **320** (L32) | 4 | **Boss** · Early B2 Debate Boss | `[6,6,6,6,4,6,4,4]` (42s) | 48 / 65 / 82 | 4700ms | — | — · S53, S57, S58, S61, S62, S63, S64, S65 |

#### World 11: Culture, Literature & Society *(Shifts 321–352 · Unlock: 440★ · 400 New Words)*
- **Focus:** Culture, Literature, Psychology & Complex Clauses · **Weight-1 Taper:** 11%–13% · **Base Weight:** 40–50
- **Verbs Unlocked (46):** glosar, trazar, editar, recopilar, plasmar, cincelar, estrenar, escenificar, velar, legar, meditar, razonar, vislumbrar, interiorizar, intuir, sobrepasar, apaciguar, forjar, moldear, congregar … *(+26 more, 46 total)*

| Lv (In W) | Act | Type & Title | Layout (Seats) | Weight (1★/2★/3★) | Spawn | New Words | Grammar Steps (`Primary` / `Legacy`) |
|---:|:---:|---|---|---|---:|---:|---|
| **321** (L1) | 1 | **Vocab** · Literature & Narrative Craft | `[4,4,6,6,4,6]` (30s) | 40 / 54 / 68 | 5200ms | 25 (2v) | — · S62, S65 |
| **322** (L2) | 1 | **Vocab** · Authors, Editions & Critique | `[4,4,6,4,6,6,4]` (34s) | 40 / 54 / 68 | 5200ms | 25 (2v) | — · S63, S65 |
| **323** (L3) | 1 | **Grammar** · Future & Conditional Perfect | `[4,6,4,4,6,4,4,6]` (38s) | 40 / 54 / 68 | 5100ms | — | **S66** · S28, S48, S49, S58 |
| **324** (L4) | 1 | **Vocab** · Fine Arts & Visual Craft | `[4,6,4,4,6,4,4,6]` (38s) | 40 / 54 / 68 | 5200ms | 25 (2v) | — · S65, S66 |
| **325** (L5) | 1 | **Vocab** · Theater, Cinema & Stage | `[4,6,4,4,6,4,4,6]` (38s) | 40 / 54 / 68 | 5200ms | 25 (2v) | — · S65, S66 |
| **326** (L6) | 1 | **Grammar** · Pluperfect Subj. & 3rd Cond. | `[4,6,4,4,6,4,4,6]` (38s) | 40 / 54 / 68 | 5100ms | — | **S67** · S62, S63, S66 |
| **327** (L7) | 1 | **Vocab** · Heritage, Myths & Traditions | `[4,6,4,4,6,4,4,6]` (38s) | 40 / 54 / 68 | 5100ms | 25 (2v) | — · S66, S67 |
| **328** (L8) | 1 | **Review** · Act 1 SRS Recall | `[4,6,4,4,6,4,4,6]` (38s) | 42 / 57 / 71 | 5200ms | — | — · S62, S63, S65, S66, S67 |
| **329** (L9) | 2 | **Vocab** · Philosophy & Critical Thought | `[4,6,6,6,6,4,4,6]` (42s) | 40 / 54 / 68 | 5100ms | 25 (2v) | — · S66, S67 |
| **330** (L10) | 2 | **Vocab** · Mind, Cognition & Perception | `[4,6,6,6,6,4,4,6]` (42s) | 40 / 54 / 68 | 5100ms | 25 (3v) | — · S66, S67 |
| **331** (L11) | 2 | **Grammar** · Advanced Relatives | `[4,6,6,6,6,4,4,6]` (42s) | 40 / 54 / 68 | 5100ms | — | **S68** · S52, S66, S67 |
| **332** (L12) | 2 | **Message** · Gallery & Book Club Review | `[4,6,6,6,6,4,4,6]` (42s) | 40 / 54 / 68 | 5300ms | — | **S40** · S66, S67, S68 |
| **333** (L13) | 2 | **Vocab** · Psychology & Inner Life | `[4,6,6,6,6,4,4,6]` (42s) | 41 / 55 / 70 | 5100ms | 25 (2v) | — · S67, S68 |
| **334** (L14) | 2 | **Vocab** · Identity & Human Behavior | `[4,6,6,6,6,4,4,6]` (42s) | 41 / 55 / 70 | 5100ms | 25 (2v) | — · S66, S68 |
| **335** (L15) | 2 | **Review** · Mid-World SRS Check | `[4,6,6,6,6,4,4,6]` (42s) | 43 / 58 / 73 | 5100ms | — | — · S63, S65, S66, S67, S68 |
| **336** (L16) | 2 | **Boss** · Mid-Boss: Salon & Archive | `[4,6,6,6,6,4,4,6]` (42s) | 45 / 61 / 77 | 4900ms | — | — · S62, S63, S66, S67, S68 |
| **337** (L17) | 3 | **Vocab** · Society & Community Fabric | `[6,6,6,6,6,4,4,6]` (44s) | 41 / 55 / 70 | 5100ms | 25 (2v) | — · S67, S68 |
| **338** (L18) | 3 | **Grammar** · Nominalization & Clauses | `[6,6,6,6,6,4,4,6]` (44s) | 41 / 55 / 70 | 5100ms | — | **S69** · S66, S67, S68 |
| **339** (L19) | 3 | **Vocab** · Abstract Perspectives & Glue | `[6,6,6,6,6,4,4,6]` (44s) | 41 / 55 / 70 | 5100ms | 25 (2v) | — · S68, S69 |
| **340** (L20) | 3 | **Vocab** · Movements, Values & Culture | `[6,6,6,6,6,4,4,6]` (44s) | 41 / 55 / 70 | 5100ms | 25 (2v) | — · S67, S69 |
| **341** (L21) | 3 | **Grammar** · Past Counterfactuals | `[6,6,6,6,6,4,4,6]` (44s) | 41 / 55 / 70 | 5000ms | — | **S67** · S66, S68, S69 |
| **342** (L22) | 3 | **Message** · Film & Psychology Column | `[6,6,6,6,6,4,4,6]` (44s) | 41 / 55 / 70 | 5200ms | — | **S40** · S66, S67, S68, S69 |
| **343** (L23) | 3 | **Vocab** · Aesthetic & Tone Adjectives | `[6,6,6,6,6,4,4,6]` (44s) | 41 / 55 / 70 | 5100ms | 25 (2v) | — · S68, S69 |
| **344** (L24) | 3 | **Review** · Global SRS Recall | `[6,6,6,6,6,4,4,6]` (44s) | 43 / 58 / 73 | 5100ms | — | — · S61, S63, S65, S66, S67, S68, S69 |
| **345** (L25) | 4 | **Vocab** · Analytical & Reflective Verbs | `[6,6,6,6,6,6,4,4,6]` (50s) | 41 / 55 / 70 | 5100ms | 25 (13v) | — · S67, S69 |
| **346** (L26) | 4 | **Vocab** · Cultural Critique & Idioms | `[6,6,6,6,6,6,4,4,6]` (50s) | 41 / 55 / 70 | 5100ms | 25 (2v) | — · S68, S69 |
| **347** (L27) | 4 | **Grammar** · Academic & Literary Clauses | `[6,6,6,6,6,6,4,4,6]` (50s) | 41 / 55 / 70 | 5000ms | — | **S69** · S66, S67, S68 |
| **348** (L28) | 4 | **Vocab** · Intellectual Discourse Finale | `[6,6,6,6,6,6,4,4,6]` (50s) | 42 / 57 / 71 | 5100ms | 25 (4v) | — · S66, S67, S68, S69 |
| **349** (L29) | 4 | **Message** · Literary Symposium Dispatch | `[6,6,6,6,6,6,4,4,6]` (50s) | 42 / 57 / 71 | 5200ms | — | **S40** · S66, S67, S68, S69 |
| **350** (L30) | 4 | **Review** · World 11 SRS Gauntlet | `[6,6,6,6,6,6,4,4,6]` (50s) | 44 / 59 / 75 | 5100ms | — | — · S62, S65, S66, S67, S68, S69 |
| **351** (L31) | 4 | **Rush** · Cultural Festival Rush | `[6,6,6,6,6,6,4,4,6]` (50s) | 47 / 63 / 80 | 4800ms | — | — · S66, S67, S68, S69 |
| **352** (L32) | 4 | **Boss** · Solid B2 Culture Boss | `[6,6,6,6,6,6,4,4,6]` (50s) | 50 / 68 / 85 | 4700ms | — | — · S62, S63, S64, S65, S66, S67, S68, S69 |

#### World 12: Idioms, Essays & B2 Fluency *(Shifts 353–384 · Unlock: 484★ · 400 New Words)*
- **Focus:** Idioms, Nuance, World Affairs & CEFR B2 Fluency · **Weight-1 Taper:** 10%–12% · **Base Weight:** 42–52
- **Verbs Unlocked (43):** exportar, importar, tasar, equilibrar, interceder, rubricar, cooperar, reedificar, compendiar, condensar, persuadir, bromear, captar, aludir, sobrellevar, suavizar, disimular, afianzar, estancar, desplomar … *(+23 more, 43 total)*

| Lv (In W) | Act | Type & Title | Layout (Seats) | Weight (1★/2★/3★) | Spawn | New Words | Grammar Steps (`Primary` / `Legacy`) |
|---:|:---:|---|---|---|---:|---:|---|
| **353** (L1) | 1 | **Vocab** · Global Markets & Trade | `[4,6,6,6,4,6,4]` (36s) | 42 / 57 / 71 | 5100ms | 25 (2v) | — · S68, S69 |
| **354** (L2) | 1 | **Vocab** · Fiscal Policy & Growth | `[4,6,6,6,4,6,4]` (36s) | 42 / 57 / 71 | 5100ms | 25 (2v) | — · S67, S69 |
| **355** (L3) | 1 | **Grammar** · Verbs of Becoming | `[4,6,6,6,4,6,4]` (36s) | 42 / 57 / 71 | 5000ms | — | **S70** · S16, S68, S69 |
| **356** (L4) | 1 | **Vocab** · Diplomacy & World Affairs | `[4,6,6,6,4,6,4]` (36s) | 42 / 57 / 71 | 5100ms | 25 (2v) | — · S69, S70 |
| **357** (L5) | 1 | **Vocab** · Crises & Global Cooperation | `[6,6,6,6,4,6,6,4]` (44s) | 42 / 57 / 71 | 5100ms | 25 (2v) | — · S69, S70 |
| **358** (L6) | 1 | **Grammar** · Aspectual Periphrases | `[6,6,6,6,4,6,6,4]` (44s) | 42 / 57 / 71 | 5000ms | — | **S71** · S52, S70 |
| **359** (L7) | 1 | **Vocab** · Rhetoric & Essay Craft | `[6,6,6,6,4,6,6,4]` (44s) | 42 / 57 / 71 | 5100ms | 25 (3v) | — · S70, S71 |
| **360** (L8) | 1 | **Review** · Act 1 SRS Recall | `[6,6,6,6,4,6,6,4]` (44s) | 44 / 59 / 75 | 5100ms | — | — · S66, S68, S69, S70, S71 |
| **361** (L9) | 2 | **Vocab** · High-Frequency Idioms I | `[6,6,6,6,4,6,6,4]` (44s) | 42 / 57 / 71 | 5100ms | 25 (2v) | — · S70, S71 |
| **362** (L10) | 2 | **Vocab** · High-Frequency Idioms II | `[6,6,6,6,4,6,6,4]` (44s) | 43 / 58 / 73 | 5100ms | 25 (2v) | — · S70, S71 |
| **363** (L11) | 2 | **Grammar** · B2 Discourse Cohesion | `[6,6,6,6,4,6,6,4]` (44s) | 43 / 58 / 73 | 5000ms | — | **S72** · S31, S65, S70, S71 |
| **364** (L12) | 2 | **Message** · Economic Summit Dispatch | `[6,6,6,6,4,6,6,4]` (44s) | 43 / 58 / 73 | 5200ms | — | **S40** · S70, S71, S72 |
| **365** (L13) | 2 | **Vocab** · Nuance, Irony & Register | `[6,6,6,6,6,6,6,4]` (46s) | 43 / 58 / 73 | 5100ms | 25 (2v) | — · S71, S72 |
| **366** (L14) | 2 | **Vocab** · Precision B2 Verbs I | `[6,6,6,6,6,6,6,4]` (46s) | 43 / 58 / 73 | 5100ms | 25 (8v) | — · S70, S72 |
| **367** (L15) | 2 | **Review** · Mid-World SRS Check | `[6,6,6,6,6,6,6,4]` (46s) | 45 / 61 / 77 | 5100ms | — | — · S65, S67, S69, S70, S71, S72 |
| **368** (L16) | 2 | **Boss** · Mid-Boss: World Summit | `[6,6,6,6,6,6,6,4]` (46s) | 47 / 63 / 80 | 4800ms | — | — · S66, S67, S68, S69, S70, S71, S72 |
| **369** (L17) | 3 | **Vocab** · Editorial & Commentary | `[6,6,6,6,6,6,6,4]` (46s) | 43 / 58 / 73 | 5100ms | 25 (2v) | — · S70, S72 |
| **370** (L18) | 3 | **Grammar** · Subtle Change-of-State | `[6,6,6,6,6,6,6,4]` (46s) | 43 / 58 / 73 | 5000ms | — | **S70** · S69, S71, S72 |
| **371** (L19) | 3 | **Vocab** · Precision B2 Verbs II | `[6,6,6,6,6,6,6,4]` (46s) | 43 / 58 / 73 | 5100ms | 25 (8v) | — · S70, S71 |
| **372** (L20) | 3 | **Vocab** · Formal Transitions & Connectors | `[6,6,6,6,6,6,6,4]` (46s) | 43 / 58 / 73 | 5100ms | 25 (1v) | — · S71, S72 |
| **373** (L21) | 3 | **Grammar** · Aspectual Mastery | `[6,6,6,6,6,6,6,4]` (46s) | 43 / 58 / 73 | 5000ms | — | **S71** · S66, S70, S72 |
| **374** (L22) | 3 | **Message** · Editorial & Counterpoint Note | `[6,6,6,6,6,6,6,4]` (46s) | 43 / 58 / 73 | 5200ms | — | **S40** · S69, S70, S71, S72 |
| **375** (L23) | 3 | **Vocab** · High-Impact B2 Adjectives | `[6,6,6,6,6,6,6,4]` (46s) | 43 / 58 / 73 | 5100ms | 25 (2v) | — · S70, S72 |
| **376** (L24) | 3 | **Review** · Global Archive SRS Recall | `[6,6,6,6,6,6,6,4]` (46s) | 45 / 61 / 77 | 5100ms | — | — · S58, S62, S65, S67, S69, S70, S71, S72 |
| **377** (L25) | 4 | **Vocab** · Figurative Phrases & Fluency | `[6,6,6,6,6,6,6,6]` (48s) | 44 / 59 / 75 | 5100ms | 25 (1v) | — · S70, S71, S72 |
| **378** (L26) | 4 | **Vocab** · Strategy, Leadership & Vision | `[6,6,6,6,6,6,6,6]` (48s) | 44 / 59 / 75 | 5100ms | 25 (2v) | — · S70, S71, S72 |
| **379** (L27) | 4 | **Grammar** · B2 Essay & Reading Synthesis | `[6,6,6,6,6,6,6,6]` (48s) | 44 / 59 / 75 | 5000ms | — | **S72** · S63, S65, S67, S68, S69, S70, S71 |
| **380** (L28) | 4 | **Vocab** · Capstone B2 Fluency Lexicon | `[6,6,6,6,6,6,6,6]` (48s) | 44 / 59 / 75 | 5100ms | 25 (2v) | — · S68, S69, S70, S71, S72 |
| **381** (L29) | 4 | **Message** · Diplomatic & Essay Capstone | `[6,6,6,6,6,6,6,6]` (48s) | 44 / 59 / 75 | 5200ms | — | **S40** · S65, S67, S69, S70, S71, S72 |
| **382** (L30) | 4 | **Review** · Grand 4,000-Word SRS Gauntlet | `[6,6,6,6,6,6,6,6]` (48s) | 46 / 62 / 78 | 5000ms | — | — · S13, S26, S30, S31, S35, S39, S48, S49, S50, S52, S53, S54, S55, S56, S57, S58, S59, S60, S61, S62, S63, S64, S65, S66, S67, S68, S69, S70, S71, S72 |
| **383** (L31) | 4 | **Rush** · B2 Fluency Speed Gauntlet | `[6,6,6,6,6,6,6,6]` (48s) | 49 / 66 / 83 | 4700ms | — | — · S13, S26, S30, S31, S35, S39, S48, S49, S50, S52, S53, S54, S55, S56, S57, S58, S59, S60, S61, S62, S63, S64, S65, S66, S67, S68, S69, S70, S71, S72 |
| **384** (L32) | 4 | **Boss** · CEFR B2 Graduation Gala | `[6,6,6,6,6,6,6,6]` (48s) | 52 / 70 / 88 | 4600ms | — | — · S13, S26, S30, S31, S35, S39, S48, S49, S50, S52, S53, S54, S55, S56, S57, S58, S59, S60, S61, S62, S63, S64, S65, S66, S67, S68, S69, S70, S71, S72 |

---

## 3. Complete 72-Step Grammar Recipe Index (`CURRICULUM_STEPS`)

| Step | World | Intro Shift | Short Tag | Recipe Title | Summary |
|---:|:---:|---:|---|---|---|
| **1** | W1 | 3 | `el / la` | **Matching "The" (el / la)** | Pick "el" or "la" for "the" (definite article) to match whether a single naming word (noun) is masculine or feminine. |
| **2** | W1 | 6 | `un / una / -s / -es` | **"A", "Some" & More Than One (Plurals)** | Turn one item into more than one (plural) by adding -s after a vowel or -es after a consonant, and match un, una, unos, unas ("a" / "some"). |
| **3** | W1 | 11 | `Noun + Adj.` | **Describing Words & Matching (Adjectives)** | Put describing words (adjectives) AFTER the item and match their endings for gender and count (one or more than one). |
| **4** | W2 | 18 | `yo, tú, él...` | **Who Is Talking? (Subject Pronouns)** | Pick the right person word (subject pronoun) for I, you, he, she, we, or they. |
| **5** | W4 | 99 | `al / del / con` | **Joining Words & Shortcuts (al / del)** | Use everyday linking words (a, de, con, sin) and blend "a + el" into "al" and "de + el" into "del". |
| **6** | W2 | 21 | `soy, eres, es...` | **Who & What Things Are (Ser)** | Use "ser" (to be) for identity, jobs, where someone is from, and lasting traits. |
| **7** | W2 | 35 | `estoy, está...` | **Where & How Things Feel (Estar)** | Use "estar" (to be) for locations, moods, and temporary conditions like hot/cold food. |
| **8** | W1 | 38 | `hay + noun` | **"There Is / There Are" (Hay)** | Use one steady word—"hay"—for both "there is" (one) and "there are" (more than one). |
| **9** | W3 | 50 | `-o, -as, -a...` | **Regular -ar Actions (Present)** | Talk about everyday habits with action words (verbs) ending in -ar. |
| **10** | W3 | 53 | `-o, -es, -e...` | **Regular -er & -ir Actions (Present)** | Talk about everyday actions using verbs that end in -er and -ir. |
| **11** | W5 | 75 | `querer, preferir` | **Boot Verbs (e → ie)** | Change the middle "e" to "ie" inside the "boot" for querer, pensar, entender, preferir, cerrar. |
| **12** | W5 | 82 | `poder, volver` | **Boot Verbs (o → ue)** | Change the middle "o" to "ue" inside the "boot" for poder, volver, dormir, probar, costar. |
| **13** | W4 | 102 | `tengo, hago, voy` | **VIP Irregular Actions (Present)** | Master common rule-breaker verbs: tener, hacer, ir, poner, salir, venir, decir, ver. |
| **14** | W6 | 85 | `me gusta / gustan` | **Saying What You Like (Gustar)** | Say who likes something (me, te, le, nos, les) + gusta (one thing / action) or gustan (more than one thing). |
| **15** | W6 | 131 | `encantar, doler` | **Love, Interest & Aches (Like Gustar)** | Use the same "it pleases me" pattern for encantar (love), interesar (interest), and doler (hurt). |
| **16** | W6 | 67 | `me levanto, se lava` | **Daily Routine Actions (Reflexives)** | Put a self-word (me, te, se, nos, os, se) right before daily-routine verbs like getting up or washing. |
| **17** | W5 | 91 | `este, ese, aquel` | **"This", "That" & Amounts (Demonstratives)** | Point out items by distance—este/esta (this), ese/esa (that), aquel/aquella (that over there)—and amounts like mucho/poco. |
| **18** | W5 | 163 | `más... que / mejor` | **Comparing Things (Comparatives)** | Compare two things using más/menos... que (more/less than), tan... como (as... as), and mejor/peor. |
| **19** | W7 | 134 | `lo, la, los, las` | **Replacing "It" & "Them" (lo, la, los, las)** | Replace a thing you already named with lo, la, los, or las BEFORE the action verb. |
| **20** | W7 | 139 | `me, te, le, nos, les` | **"To Me / For Him / To Them" (IOP)** | Show who receives something using me, te, le, nos, os, or les before the verb. |
| **21** | W7 | 146 | `comprarlo, llamarte` | **Gluing Pronouns to Infinitives** | Attach small pronouns (lo, la, me, te, se) right onto the tail of an -ar/-er/-ir base verb. |
| **22** | W4 | 117 | `estar + -ando/-iendo` | **Happening Right Now (-ando / -iendo)** | Say what is happening right this second using estar + -ando (for -ar) or -iendo (for -er/-ir). |
| **23** | W4 | 123 | `ir a + infinitive` | **Plans Soon (ir a + verb)** | Talk about what you are "going to do" using voy/vas/va... + a + base verb. |
| **24** | W8 | 149 | `-é, -aste, -ó...` | **Finished Past for -ar Verbs (Preterite)** | Talk about finished one-time past actions for -ar verbs (like "I worked" or "she bought"). |
| **25** | W8 | 155 | `-í, -iste, -ió...` | **Finished Past for -er & -ir Verbs (Preterite)** | Talk about finished past actions for -er and -ir verbs (like "we ate" or "he wrote"). |
| **26** | W8 | 156 | `fui, tuve, hice...` | **Past Rule-Breakers (fui, tuve, hice...)** | Use key irregular past verbs: ir/ser (fui), tener (tuve), hacer (hice/hizo), poder (pude), poner (puse), venir (vine), decir (dije). |
| **27** | W8 | 166 | `he, has, ha + -ado/-ido` | **"Have Done" Today (Present Perfect)** | Say what someone "has done" recently using he/has/ha/hemos/han + -ado or -ido. |
| **28** | W8 | 171 | `hecho, visto, puesto` | **Irregular "-ado / -ido" Forms** | Learn the 7 common irregular "have done" forms: hecho, visto, dicho, escrito, puesto, abierto, vuelto. |
| **29** | W9 | 178 | `-aba / -ía / era / iba` | **Past Habits & Memories (Imperfect)** | Describe what you "used to do" or how things looked in the past. |
| **30** | W9 | 181 | `Ongoing vs. Event` | **Background vs. Sudden Event** | Tell a story smoothly: use Imperfect (-aba/-ía) for the background scene and Preterite for what suddenly happened. |
| **31** | W9 | 183 | `porque, por eso, aunque` | **Story Linking Words (Connectors)** | Link your ideas cleanly with porque (because), por eso (so), pero (but), sin embargo (however), además (besides), aunque (even though). |
| **32** | W11 | 187 | `Multi-Clause Mastery` | **Putting Everything Together** | Blend past, present, future, and pronouns smoothly across full 2–3 sentence notes. |
| **33** | W2 | 43 | `mi, tu, su, nuestro` | **Showing Who Owns It (Possessives)** | Match mi/mis (my), tu/tus (your), su/sus (his/her/their), and nuestro/a/os/as (our) to the item owned. |
| **34** | W3 | 70 | `tener que + inf.` | **"Have To" & "Must" (Tener que / Hay que)** | Say what someone has to do with "tener que + base verb" and general rules with "hay que + base verb". |
| **35** | W7 | 107 | `por / para` | **Por vs. Para ("For" Two Ways)** | Use "para" for who gets something, goals, and deadlines; use "por" for prices, reasons, and passing through. |
| **36** | W4 | 114 | `gira, sigue, pase` | **Directions & Polite Requests (Commands)** | Give friendly directions (tú) and polite guest instructions (usted). |
| **37** | W7 | 124 | `sé / conozco` | **Two Ways to Say "Know" (Saber vs. Conocer)** | Use "saber" for facts and how-to skills, and "conocer" for knowing people, places, or cafés. |
| **38** | W7 | 142 | `algo/nada, alguien/nadie` | **Something, Nothing & Double Negatives** | Pair algo/nada (something/nothing), alguien/nadie (someone/nobody), and también/tampoco (too/neither). |
| **39** | W11 | 188 | `se lo, se la` | **Two Pronouns Together (se lo / se la)** | Combine "to him/her/them" + "it/them" and change le/les to "se" before lo, la, los, las. |
| **40** | W2 | 12 | `A2 Short Messages` | **Reading & Writing Short Notes** | Fill in 2–3 sentence notes, invitations, directions, and weekend updates cleanly. |
| **41** | W5 | 195 | `0–9,999 / 1º–10º` | **Big Numbers (0–9,999) & 1st–10th** | Count up to 9,999 and match order words 1st–10th (primero, segundo...) to masculine or feminine nouns. |
| **42** | W3 | 198 | `Son las... / el 15 de...` | **Telling Clock Time & Dates** | Say exact times with y cuarto (:15), y media (:30), menos cuarto (:45), en punto (:00), and full calendar dates. |
| **43** | W2 | 59 | `qué, quién, dónde...` | **Question Words & Accent Clues** | Ask who, what, where, where to, when, how much, which, how, and why. |
| **44** | W1 | 27 | `tener hambre/sed/años` | **"Tengo Hambre" & Age (Tener Idioms)** | Use "tener" (to have)—not "to be"—for hunger, thirst, heat, cold, sleepiness, hurry, fear, and age. |
| **45** | W6 | 199 | `debajo de, desde, hasta` | **Where & When Words (Prepositions)** | Describe exact spots (on, under, in front of, behind, next to, between) and time spans (from, until, before, after). |
| **46** | W9 | 203 | `pedir, servir, jugar` | **Boot Verbs (e → i & u → ue)** | Shift e → i in pedir, servir, repetir, seguir, elegir, vestirse, and u → ue in jugar (to play). |
| **47** | W8 | 210 | `-qué/-gué/-cé & i→y` | **Past Spelling Tweaks & "Sandal" Verbs** | Handle -car/-gar/-zar spelling tweaks in "yo", i → y (leyó, oyó), and 3rd-person "sandal" shifts (pidió, durmió). |
| **48** | W10 | 213 | `-é, -ás, -á, -emos...` | **"Will Do" (Simple Future)** | Say what "will" happen by adding -é, -ás, -á, -emos, -éis, -án straight onto the whole base verb! |
| **49** | W10 | 219 | `-ía, me gustaría, podría` | **Polite "Would" & Wishes (Conditional)** | Sound warm and polite with "would" (-ía, -ías, -ía, -íamos, -ían), like "Me gustaría..." and "¿Podría...?". |
| **50** | W11 | 206 | `No hables / No lo hagas` | **"Don’t Do It!" (Negative Commands)** | Tell someone "don’t..." (tú) by flipping the vowel (-ar -> -es, -er/-ir -> -as) and keeping pronouns BEFORE the verb. |
| **51** | W10 | 215 | `muy/mucho, mío, conmigo` | **Muy vs. Mucho, Mine & With Me** | Keep "muy" (very) vs "mucho/a/os/as" (a lot/many) straight, and use mío/tuyo/suyo plus conmigo/contigo. |
| **52** | W11 | 220 | `acabar de, volver a, que` | **Action Bridges & "That / Where / Who"** | Use handy action combos (acabar de = just did, volver a = do again, empezar a, dejar de) and connectors (que, donde, quien). |
| **53** | W8 | 227 | `hables, coma, sea, vaya` | **Present Subjunctive Formation** | Flip vowel endings (-ar → -e, -er/-ir → -a) and recognize high-frequency irregular subjunctives (sea, vaya, tenga, haga, pueda). |
| **54** | W8 | 230 | `querer/esperar/pedir que` | **Wishes & Recommendations (WEIRDO)** | Trigger the Present Subjunctive after wishes, requests, and advice when the subject changes across "que". |
| **55** | W8 | 235 | `me alegra / dudo / no creo que` | **Emotions & Doubt vs. Certainty** | Use Present Subjunctive for emotional reactions and doubt/denial, while keeping Indicative for affirmative belief and certainty. |
| **56** | W8 | 242 | `es necesario / es verdad que` | **Impersonal Expressions (Need vs. Fact)** | Contrast impersonal opinions and possibilities (+ Subjunctive) against factual certainty (+ Indicative). |
| **57** | W8 | 245 | `para que, antes de que, sin que` | **Adverbial Subjunctive Triggers** | Spot connectors that always trigger Present Subjunctive: para que, antes de que, sin que, en caso de que, a menos que, and con tal de que. |
| **58** | W9 | 259 | `había + -ado/-ido/hecho` | **Pluperfect ("Had Done")** | Place one past event clearly before another using imperfect "haber" (había, habías, habíamos, habían) + past participle. |
| **59** | W9 | 262 | `se dice, se vende / se venden` | **Impersonal & Passive "Se"** | Read public signs, ads, and general statements with "se" while matching singular vs. plural nouns cleanly. |
| **60** | W9 | 267 | `fue diseñado / fueron publicadas por` | **True Passive Voice (Ser + Participle + Por)** | Recognize formal news and history passive sentences where the participle agrees in gender and number with the subject. |
| **61** | W9 | 274 | `dijo que era / había / haría` | **Reported Speech Tense Shifts** | Track how Spanish tenses shift back one step when reporting past quotes with "dijo que", "explicó que", and "preguntó si". |
| **62** | W10 | 291 | `tuviera, pudiera, fuera` | **Imperfect Subjunctive (-ra Forms)** | Recognize and form the -ra imperfect subjunctive for polite requests, past wishes, and hypothetical situations. |
| **63** | W10 | 294 | `si tuviera..., viajaría...` | **2nd Conditional "Si" Clauses** | Pair "si" + imperfect subjunctive with the conditional (-ía) to describe unlikely or hypothetical present and future outcomes. |
| **64** | W10 | 299 | `ojalá venga / ojalá fuera` | **"Ojalá" Wishes (Possible vs. Unreal)** | Contrast "ojalá" + present subjunctive for realistic hopes with "ojalá" + imperfect subjunctive for contrary-to-fact wishes. |
| **65** | W10 | 306 | `aunque es vs. aunque sea` | **Concession Contrast ("Aunque")** | Distinguish "aunque" + indicative (known facts: "even though") from "aunque" + subjunctive (hypothetical or uncertain: "even if"). |
| **66** | W11 | 323 | `habrá / habría + -ado/-ido` | **Future & Conditional Perfect** | Use future perfect (habrá + participle) for "will have / must have" and conditional perfect (habría + participle) for "would have". |
| **67** | W11 | 326 | `si hubiera..., habría...` | **Pluperfect Subjunctive & 3rd Conditional** | Express past regrets and alternate history by pairing "si + hubiera + participle" with "habría + participle". |
| **68** | W11 | 331 | `lo que, el que, cuyo/a` | **Advanced Relatives (lo que, el que, cuyo)** | Connect layered clauses with "lo que" (what/which), "el que / la que / los que" (the one(s) that), and "cuyo / cuya" (whose). |
| **69** | W11 | 338 | `lo difícil, el hecho de que` | **Nominalization ("lo bueno" & "el hecho de que")** | Turn adjectives into abstract nouns with "lo + masc. sg. adjective" and package whole clauses as formal subjects with "el hecho de que". |
| **70** | W12 | 355 | `ponerse / hacerse / volverse / quedarse` | **Verbs of Becoming** | Choose the precise Spanish verb for "become": sudden moods (ponerse), voluntary/career shifts (hacerse), deep/lasting changes (volverse), and resulting states (quedarse). |
| **71** | W12 | 358 | `llevar / seguir + -ndo, llegar a` | **Aspectual Periphrases (Duration & Progress)** | Express ongoing duration (llevar + gerund), continuation (seguir + gerund), culmination (llegar a + inf), and stopping (dejar de + inf). |
| **72** | W12 | 363 | `no obstante, en cambio, por lo tanto` | **B2 Discourse & Reading Cohesion** | Navigate essays, journalism, and formal debate with high-frequency B2 connectors for contrast, concession, cause-effect, and clarification. |

---

## 4. Complete 70-Topic Conversational Index (`CURRICULUM_TOPICS`)

| Topic | World | Words | Short Tag | Topic Title | Domains | Situation |
|---:|:---:|---:|---|---|---|---|
| **1** | W1 | 8 | `Greetings` | **Greeting Guests & Politeness** | `greetings` | Welcoming people at the door, saying please, thank you, and polite goodbyes. |
| **2** | W1 | 9 | `Drinks` | **Coffee, Tea & Bistro Drinks** | `food_drink` | Ordering espresso, tea, milk, juice, wine, beer, or cold water at the counter. |
| **3** | W1 | 9 | `Bakery` | **Breakfast & Morning Bakery** | `food_drink` | Asking for bread, eggs, apples, cake, and sweet pastries at breakfast. |
| **4** | W1 | 10 | `Lunch` | **Lunch Plates & Dining Table** | `food_drink` | Ordering soup, salad, chicken, or fish, and asking for tables, chairs, and the bill. |
| **5** | W1 | 13 | `Tableware` | **Cutlery, Flavors & Extras** | `food_drink`, `connectors` | Requesting spoons, forks, knives, napkins, and asking for dishes with or without extras. |
| **6** | W2 | 10 | `People` | **Café Staff, Friends & Guests** | `family`, `work_school`, `food_drink` | Talking about waiters, chefs, bakers, guests, and introducing friends. |
| **7** | W2 | 12 | `Family` | **Immediate Family & Pets** | `family` | Introducing parents, siblings, grandparents, children, partners, dogs, and cats. |
| **8** | W2 | 9 | `Rooms` | **Rooms Inside the House** | `home` | Describing a house or apartment: kitchen, living room, bedroom, bathroom, and garden. |
| **9** | W2 | 10 | `Objects` | **Doors, Keys & Where Things Are** | `home` | Asking where keys are, opening windows and doors, and saying near, far, here, or there. |
| **10** | W2 | 10 | `Town` | **Around the Neighborhood** | `home` | Talking about parks, shops, banks, schools, hospitals, town squares, and city streets. |
| **11** | W3 | 12 | `Days` | **Days of the Week & Daily Markers** | `numbers_time` | Planning Monday through Sunday and talking about today, tomorrow, and yesterday. |
| **12** | W3 | 24 | `Time` | **Clock Time, Hours & Months** | `numbers_time` | Telling hours, minutes, afternoon, night, half past, quarter past, and all 12 months. |
| **13** | W3 | 9 | `Work/Study` | **Work & Study Habits** | `work_school` | Talking with students and teachers about working, studying, speaking, reading, and learning. |
| **14** | W3 | 11 | `Chores` | **Cooking, Cleaning & Hosting** | `food_drink`, `home` | Preparing meals, cooking dinner, cleaning tables, receiving guests, and sharing food. |
| **15** | W3 | 9 | `Routine` | **Morning Routine & Frequency** | `hobbies`, `numbers_time` | Getting up early, washing up, sitting down, and expressing always, never, or sometimes. |
| **16** | W4 | 16 | `Money` | **Counting, Prices & Paying** | `shopping`, `numbers_time` | Counting euros, asking prices, and paying by card or cash at checkout. |
| **17** | W4 | 10 | `Clothing` | **Clothing & Trying On Outfits** | `shopping` | Shopping for shirts, pants, shoes, jackets, dresses, and bags in the right size. |
| **18** | W4 | 10 | `Colors` | **Colors & Bargain Hunting** | `shopping` | Describing items by color and comparing big, small, expensive, or cheap finds. |
| **19** | W4 | 15 | `Street Food` | **Street Snacks, Tacos & Desserts** | `food_drink` | Picking tacos, empanadas, sandwiches, olives, fries, fruit, cookies, and ice cream. |
| **20** | W4 | 10 | `Gifts` | **Shopping Tastes & Picking Gifts** | `shopping`, `grammar_words` | Saying what you like or love, choosing this or that item, and buying gifts for others. |
| **21** | W5 | 12 | `Transit` | **Train, Subway & Airport** | `travel` | Catching trains, buses, subways, planes, buying tickets, and packing suitcases. |
| **22** | W5 | 8 | `Directions` | **Street Directions & Landmarks** | `travel` | Using maps to reach hotels and museums: turn left, turn right, or go straight ahead. |
| **23** | W5 | 8 | `Weather` | **Forecast & Weather Talk** | `weather` | Commenting on sun, rain, wind, snow, and clouds when stepping outside. |
| **24** | W5 | 8 | `Seasons` | **Four Seasons & Outdoor Trips** | `weather` | Comparing spring, summer, autumn, and winter across the year. |
| **25** | W5 | 8 | `Departures` | **Departures, Arrivals & Getting Around** | `travel` | Leaving home, coming back, going out with friends, and catching rides on time. |
| **26** | W6 | 8 | `Office` | **At the Office & Schedules** | `work_school` | Discussing emails, computers, meetings, coworkers, companies, and busy hours. |
| **27** | W6 | 8 | `Classroom` | **Classroom, Questions & Exams** | `work_school` | Preparing homework, asking questions, checking answers, and knowing facts. |
| **28** | W6 | 9 | `Leisure` | **Movies, Music & Weekend Sports** | `hobbies` | Going to the cinema, listening to guitar music, playing soccer, and taking photos. |
| **29** | W6 | 7 | `Social` | **Parties, Concerts & Dancing** | `hobbies`, `family` | Inviting friends to a party or concert, dancing, and celebrating together. |
| **30** | W6 | 8 | `Plans` | **Plans, Opinions & Someone/Nothing** | `work_school`, `connectors`, `grammar_words` | Knowing places, making plans, and saying something, nothing, someone, no one, too, or either. |
| **31** | W7 | 6 | `Body` | **Parts of the Body** | `health` | Naming head, stomach, throat, back, foot, and hand when describing aches. |
| **32** | W7 | 8 | `Clinic` | **Symptoms, Doctor & Pharmacy** | `health` | Explaining a fever or ache to the doctor and buying medicine at the pharmacy. |
| **33** | W7 | 9 | `Feelings` | **Moods, Emotions & Energy** | `health` | Expressing being happy, sad, tired, worried, surprised, bored, nervous, or calm. |
| **34** | W7 | 8 | `Recovery` | **Rest, Sleep & Recovery** | `health`, `home` | Resting in bed at home, sleeping eight hours, drinking warm tea, and getting ready again. |
| **35** | W7 | 6 | `Recent Past` | **Yesterday & Recent Events** | `numbers_time` | Catching up about last night, last week, and whether something has happened already or not yet. |
| **36** | W8 | 8 | `Childhood` | **Childhood & Old Neighborhood** | `family`, `home` | Sharing memories of growing up with grandparents, old habits, school, and your childhood street. |
| **37** | W8 | 7 | `Milestones` | **Birthdays, Celebrations & Trips** | `family`, `travel`, `shopping` | Celebrating birthdays, opening gifts, dancing at family reunions, and taking vacations. |
| **38** | W8 | 7 | `Connectors` | **Explaining Reasons & Contrasts** | `connectors` | Linking ideas naturally with because, therefore, but, however, besides, although, and while. |
| **39** | W8 | 11 | `Culinary` | **Recipes, Flavors & Kitchen Stories** | `food_drink`, `hobbies` | Sharing family recipes, homemade sauces, fresh flavors, and cooking tips in the kitchen. |
| **40** | W8 | 12 | `Mastery` | **Full Bistro & Everyday Chat** | `greetings`, `food_drink`, `shopping`, `connectors` | Handling an entire real-life bistro evening from greeting to ordering, chatting, and settling the bill. |
| **41** | W9 | 18 | `Numbers` | **Large Numbers, Sums & Ordinals** | `numbers_time` | Counting from 0 to 1,000+ and ordering floors, streets, and steps from 1st to 5th. |
| **42** | W9 | 16 | `Calendar` | **All 12 Months, Seasons & Exact Clock** | `numbers_time` | Setting appointments across all twelve months and telling exact time including quarter to. |
| **43** | W9 | 10 | `Questions` | **Asking Everything (Interrogatives)** | `grammar_words`, `greetings` | Asking what, who, where, where to, from where, when, how much, which, how, and why. |
| **44** | W9 | 8 | `Tener Idioms` | **Hunger, Thirst, Hurry & Age (Tener)** | `health`, `greetings` | Saying you are hungry, thirsty, sleepy, scared, in a hurry, lucky, or right with tener. |
| **45** | W10 | 13 | `Prepositions` | **Where Things Are & Time Bounds** | `home`, `numbers_time` | Using under, in front of, behind, between, next to, from, until, during, before, and after. |
| **46** | W10 | 17 | `Wardrobe` | **Wardrobe, Colors & Fabrics** | `shopping` | Describing coats, skirts, sweaters, hats, glasses, boots, gloves, wool, cotton, leather, and wood. |
| **47** | W10 | 13 | `Furnishings` | **Furnishings & Daily Routine** | `home` | Naming sofas, fridges, mirrors, lamps, and talking about showering, getting dressed, and going to bed. |
| **48** | W10 | 12 | `Doctor Visit` | **Full Body & Medical Appointments** | `health` | Talking about eyes, mouth, nose, ears, arms, legs, flu, pills, and booking an appointment. |
| **49** | W11 | 13 | `Nature` | **Coast, Mountains, Sky & Travel Docs** | `travel`, `weather` | Visiting beaches, mountains, rivers, forests, bridges, and carrying your passport under clear skies. |
| **50** | W11 | 15 | `Actions` | **Everyday Action & Communication Verbs** | `work_school`, `greetings`, `shopping` | Finding, giving, helping, explaining, asking, answering, remembering, forgetting, and changing items. |
| **51** | W11 | 12 | `Career` | **Projects, Interviews & Study Gear** | `work_school` | Preparing interviews, salaries, projects, notebooks, pens, and judging easy vs. difficult tasks. |
| **52** | W11 | 14 | `Nuance` | **Polite Nuance, Mine/Yours & Qualities** | `grammar_words`, `home`, `travel` | Comparing comfortable vs. narrow spaces, heavy vs. light bags, muy vs. mucho, and conmigo/contigo. |
| **53** | W12 | 12 | `Community` | **Extended Family, Neighbors & Introductions** | `family`, `greetings` | Introducing aunts, uncles, cousins, spouses, and neighbors with llamarse and personality traits. |
| **54** | W12 | 9 | `Periphrases` | **Verbal Periphrases & Relative Clauses** | `grammar_words`, `connectors` | Saying you just did, did again, started, or stopped doing something, linked by que, donde, and quien. |
| **55** | W12 | 9 | `Storytelling` | **Past Storytelling & Spelling Shifts** | `travel`, `hobbies`, `food_drink` | Narrating sequences using irregular preterite shifts (busqué, llegué, empecé, oyó, creyó, pidió). |
| **56** | W8 | 11 | `Bonds` | **Friendship, Trust & Social Bonds** | `family`, `greetings` | Describing deep trust, frankness, loyalty, and getting along well with close friends. |
| **57** | W8 | 11 | `Romance` | **Love, Marriage & Family Life** | `family` | Talking about couples, falling in love, getting married, and living together harmoniously. |
| **58** | W8 | 12 | `Wishes` | **Hopes, Wishes & Subjunctive Advice** | `family`, `greetings` | Expressing joy, hope, gratitude, recommendations, and heartfelt wishes with subjunctive cues. |
| **59** | W9 | 12 | `Journalism` | **Press, Reporting & Headlines** | `work_school` | Reading front-page headlines, investigative articles, and trustworthy press coverage. |
| **60** | W9 | 12 | `Media` | **Broadcast Media & Public Opinion** | `work_school`, `hobbies` | Following evening broadcasts, documentaries, polls, and viral discussions in social media. |
| **61** | W9 | 11 | `History` | **History, Heritage & Milestones** | `work_school` | Discussing historical eras, world heritage sites, discoveries, and defining moments. |
| **62** | W10 | 13 | `Law` | **Law, Courts & Justice** | `work_school` | Understanding courts, judges, juries, sentences, appeals, and laws currently in force. |
| **63** | W10 | 13 | `Science` | **Science, Labs & Ecology** | `work_school`, `weather` | Formulating verifiable hypotheses in the lab and analyzing climate and ecological data. |
| **64** | W10 | 11 | `Debate` | **Logic, Debate & Hypotheticals** | `work_school`, `connectors` | Weighing arguments, addressing core questions, and contrasting concessions cleanly. |
| **65** | W11 | 13 | `Literature` | **Literature, Poetry & Storytelling** | `hobbies` | Discussing prose, verse, metaphors, literary reviews, and reading between the lines. |
| **66** | W11 | 12 | `Fine Arts` | **Visual Arts, Theater & Heritage** | `hobbies` | Exploring watercolors, canvases, sculptures, premieres, and cultural masterpieces. |
| **67** | W11 | 12 | `Philosophy` | **Philosophy, Empathy & Inner Life** | `hobbies`, `work_school` | Reflecting on free will, common sense, intuition, and putting yourself in someone else’s shoes. |
| **68** | W12 | 12 | `Economy` | **Macroeconomics & Global Trade** | `shopping`, `work_school` | Following exports, imports, consumers, recession risks, and economic stability. |
| **69** | W12 | 12 | `Diplomacy` | **Diplomacy & World Affairs** | `work_school` | Navigating multilateral treaties, sovereignty, mediation, and reaching common ground. |
| **70** | W12 | 11 | `B2 Idioms` | **B2 Idioms & Essay Nuance** | `work_school`, `greetings` | Mastering natural idioms, concise persuasion, and hitting the nail on the head in Spanish. |
