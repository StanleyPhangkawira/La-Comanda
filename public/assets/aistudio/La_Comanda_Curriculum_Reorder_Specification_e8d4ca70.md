# La Comanda · 120-Level Curriculum Reorder & Pacing Specification

> **Purpose of This Document:** This specification instructs the AI engineering environment to reorder the **120-level campaign curriculum** of *La Comanda* into a more engaging, communicative, and beginner-friendly progression—while **strictly preserving** all existing runtime mechanics, TypeScript interfaces, question generators, spiral review rules, and player save-state compatibility.

---

## 1. User Goal & Pedagogical Vision

The creator of *La Comanda* is self-studying Spanish from zero through this restaurant-service game. The core design goal is **maximum fun and immediate real-world usability while preserving the game's spiral-review mastery engine**:

1. **Immediate Roleplay Payoff (Worlds 1–2):** Instead of spending Levels 1–10 exclusively on isolated nouns, articles, and adjective endings, the player unlocks core survival tools right away: `querer` & `tener` (Lv.1), `hay` ("there is/are", Lv.5), `tener hambre/sed/frío/años` idioms (Lv.8), `ser` (Lv.13), `estar` (Lv.16), and **all Question Words** (`qué, quién, dónde, cuándo, cuánto...`, Lv.17).
2. **Eliminate the Early-Game Verb Drought (Lv.1–22):** In the original build, `ALL_VERBS` had zero unlocked verbs until Level 13 (triggering a silent fallback) and only `tener` from Levels 13–22. By unlocking high-frequency verbs progressively across Worlds 1–3 (`querer, tener` at Lv.1; `trabajar, hablar, cocinar` at Lv.11; `limpiar, comprar, tomar` at Lv.15; regular `-ar` and `-er/-ir` packs in World 3), early tickets feel varied and alive.
3. **Thematic World Alignment:**
   - **Exact Clock Time & Dates (`Step 42`)** moves into *World 3: The Daily Clock* (Lv.22).
   - **Core Irregulars (`Step 13`), Contractions (`Step 5`), `ir a + inf.` (`Step 23`), Present Continuous (`Step 22`), and Polite Commands (`Step 36`)** anchor *World 4: Out & About in the City* (Lv.31–40).
   - **Big Numbers `0–9,999` & Ordinals (`Step 41`)** move into *World 5: Market, Money & Style* (Lv.42) alongside prices, clothing, stem-changers, and comparatives.
   - **Hobbies, `gustar`/`doler` (`Steps 14–15`), Reflexives (`Step 16`), and Spatial Prepositions (`Step 45`)** unite in *World 6: Likes, Routine & Health* (Lv.51–60).
4. **A True 10-Level Final Capstone Gauntlet (World 12):** All 52 grammar recipes finish introducing by **Level 103** (instead of Level 111), turning **World 12 (Lv.111–120)** into a dedicated, high-stakes multi-tense synthesis finale leading up to CEFR A2 Graduation.

---

## 2. Architecture & Safety Guardrails (DO NOT BREAK)

Before editing any files, inspect the existing codebase (`src/data/curriculum.ts`, `src/data/vocabCatalog.ts`, `src/data/topics.ts`, `src/engine/questionGenerator.ts`, `src/engine/contextualVocab.ts`, `src/engine/grammar/*.ts`, `src/engine/shiftSession.ts`, `src/engine/tableProgression.ts`, and `src/App.tsx`) and obey these **7 non-negotiable safety rules**:

### Rule 1: Keep All 52 `CURRICULUM_STEPS` IDs (`stepNumber: 1..52`) Unchanged
- **NEVER** renumber, delete, or rename the `stepNumber` IDs (`1` through `52`) in `CURRICULUM_STEPS` or in `src/engine/grammar/*.ts`.
- All grammar question generators, Recipe Book drills, and user progress records key off `stepNumber`. We are **only** changing *which campaign level (`1..120`)* introduces each `stepNumber` as its `primaryStep` and which prior steps appear in `legacySteps`.

### Rule 2: Keep `CAMPAIGN_LEVELS` (`1..120`) & 12 Worlds Structural Metadata Intact
- Preserve all 120 level indices (`1..120`), 12 Worlds (`sector: 1..12`, 10 levels each), World star unlock thresholds (`0, 18, 36, 54, 72, 90, 108, 126, 144, 162, 180, 198`), floor table progression (`tableProgression.ts`), shift weight budgets (`shiftSession.ts`), kitchen outages (Lv.5+), phone orders (Lv.7+), drink cooler (Lv.11+), Food Critic (Lv.16+), host podium (Lv.26+), and dessert stand (Lv.41+).
- Keep existing `localStorage` / player save schema backward-compatible so existing saves do not throw null/undefined errors.

### Rule 3: Synchronize `unlockShift` in `ALMANAC_CATALOG` & `ALL_VERBS`
- Every entry in `ALMANAC_CATALOG` (`src/data/vocabCatalog.ts`)—including regular verbs (`ALL_VERBS`), special catalog verbs (`ser, estar, hay, gustar, encantar, doler, levantarse, lavarse, sentarse, saber, conocer`), nouns, adjectives, and phrases—uses `unlockShift` to control:
  1. When the word/verb enters the Weight-1 spiral review deck (`unlockShift <= levelNumber`).
  2. Which words are targeted when a level sets `vocabFocusShift`.
- Update `unlockShift` across `vocabCatalog.ts` so every verb and thematic vocabulary group unlocks on the **exact level** specified in Section 3 below, and set `vocabFocusShift` on each `CAMPAIGN_LEVELS` entry accordingly.

### Rule 4: Prevent Early-Level Pool Starvation (`Lv.1–22`)
- Check `getUnlockedVerbsUpToShift(levelNumber)` and `buildContextualVocabTicket(...)` in `src/engine/contextualVocab.ts` / `questionGenerator.ts`:
  - Previously, `buildContextualVocabTicket` clamped active verbs with `Math.max(vocabFocusShift, 23)` because no regular verbs unlocked before Lv.23. Now that verbs unlock starting at **Lv.1**, ensure `buildContextualVocabTicket` uses `getUnlockedVerbsUpToShift(Math.max(vocabFocusShift, levelNumber))` (with a safe fallback if a pool ever has fewer than 4 items for 4-choice distractors).
  - Verify that `Step 4` (`yo, tú, él...` at Lv.12), `Step 6` (`ser` at Lv.13), `Step 7` (`estar` at Lv.16), and `Step 43` (Interrogatives at Lv.17) never encounter an empty verb or noun array at runtime.

### Rule 5: Respect `Message` Shift & `Vocab` Shift Routing Behavior
- **Message Shifts (Lv.18, 28, 38, 48, 58, 68, 78, 87, 88, 97, 98, 106, 107, 108, 115, 116, 117):**
  - Weight-5 Mini-Notes draw from `SCENARIO_BLUEPRINTS` (`minWorld <= sector`) + procedural narrative scenarios (`getUnlockedVerbsUpToShift(sector * 10)`). Verify that `SCENARIO_BLUEPRINTS` in each world (`minWorld: 2..12`) do not rely on grammar or verbs that haven't unlocked yet in that reordered world!
  - Weight-3 tickets on `Message` shifts pick from `legacySteps.filter(s => s !== 40)`. Always keep `legacySteps` populated with valid, already-unlocked steps.
  - **Special Note for Lv.107 (`Step 32: Multi-Clause Mastery`):** Because `Message` shifts route Weight-3 tickets through `legacySteps` (ignoring `primaryStep` unless explicitly routed), include `32` in `legacySteps` on Lv.107 (and subsequent World 11–12 Message shifts) *or* ensure `Step 32` is actively sampled on Lv.107.
- **Vocab Shifts with a `primaryStep` (Lv.8 `Step 44`, Lv.17 `Step 43`, Lv.57 `Step 45`, Lv.86 `Step 46`):**
  - When a `Vocab` level also introduces a grammar rule (`primaryStep !== null`), the engine triggers 42% seeded grammar on Weight-3 tickets alongside 58% contextual vocabulary frames. Keep `vocabFocusShift` pointing to that level's new words so both the new vocabulary and the new grammar step are drilled together.

### Rule 6: Protect `CURRICULUM_TOPICS` (55 Topics) & Recipe Book Drills
- Do not break `src/data/topics.ts` or Recipe Book custom sessions (`getTableLayoutForCustomSession`).
- Check if any Topic in `CURRICULUM_TOPICS` filters `ALMANAC_CATALOG` using `unlockShift <= Math.max(10, sector * 10)`. Because our reordered worlds unlock core vocabulary and verbs *earlier* than before, `unlockShift <= sector * 10` will naturally find equal or richer pools—just verify that no Topic ends up with an empty `vocabIds` pool.

### Rule 7: Preserve All Question Modes & Cloze/Scramble Integrity
- Keep `FOUR_CHOICE`, `BINARY_TOGGLE`, `CLOZE`, `SCRAMBLE`, and `MESSAGE_CLOZE` intact, including accent-tolerant grading and distractor generation.

---

## 3. Master 120-Level Reorder Blueprint

Use the exact table below to update `CAMPAIGN_LEVELS` (`src/data/curriculum.ts`) and `unlockShift` mappings (`src/data/vocabCatalog.ts`).

### World 1: Opening Day at the Café *(Unlock: 0★ · Sector 1)*

| Lv | Type | Title | `primaryStep` | `legacySteps` | Verbs & Vocab Unlocked (`unlockShift = Lv`) |
|---:|---|---|---:|---|---|
| 1 | `Vocab` | First Hellos & Drinks | `null` | `[]` | **Verbs:** `querer, tener`<br>**Words:** Greetings, polite basics, coffee, tea, water, bread |
| 2 | `Grammar` | "The" on the Menu | `1` *(el / la)* | `[]` | — *(uses Lv.1 nouns)* |
| 3 | `Vocab` | Morning Bakery & Counts | `null` | `[1]` | **Words:** Soup, cheese, apple, table, numbers 1–20, tableware |
| 4 | `Grammar` | "A" & Plurals | `2` *(un/una/-s/-es)* | `[1]` | — |
| 5 | `Grammar` | What’s Available? (Hay) | `8` *(hay + noun)* | `[1, 2]` | **Verb:** `hay` |
| 6 | `Vocab` | Hot, Cold & Sweet | `null` | `[1, 2, 8]` | **Words:** Good, hot, cold, sweet, large |
| 7 | `Grammar` | Matching Adjectives | `3` *(Noun + Adj.)* | `[1, 2]` | — |
| 8 | `Vocab` | Hungry, Thirsty & Hurried | `44` *(tener idioms/age)* | `[2, 8]` | **Words:** Hunger, thirst, heat, cold, sleepiness, fear, hurry, luck, age nouns |
| 9 | `Rush` | Week 1 Service Rush | `null` | `[1, 2, 3, 8, 44]` | — *(Timed speed drill)* |
| 10 | `Boss` | Café Grand Opening | `null` | `[1, 2, 3, 8, 44]` | — *(World 1 Finale)* |

### World 2: Who, Where & Asking Questions *(Unlock: 18★ · Sector 2)*

| Lv | Type | Title | `primaryStep` | `legacySteps` | Verbs & Vocab Unlocked (`unlockShift = Lv`) |
|---:|---|---|---:|---|---|
| 11 | `Vocab` | Staff, Family & Guests | `null` | `[1, 3, 44]` | **Verbs:** `trabajar, hablar, cocinar`<br>**Words:** Mother, brother, partner, pets, waiter, chef, guest |
| 12 | `Grammar` | Who’s Talking? | `4` *(yo, tú, él...)* | `[1, 2]` | — |
| 13 | `Grammar` | Who We Are (Ser) | `6` *(soy, eres, es...)* | `[4]` | **Verb:** `ser` + identity/origin/profession words |
| 14 | `Grammar` | My, Your & Our | `33` *(mi, tu, su, nuestro)* | `[4, 6]` | + possessive practice nouns |
| 15 | `Vocab` | Rooms & Neighborhood | `null` | `[6, 8, 33]` | **Verbs:** `limpiar, comprar, tomar`<br>**Words:** House, apartment, rooms, keys, park, shop, street |
| 16 | `Grammar` | Where & How (Estar) | `7` *(estoy, está...)* | `[6, 8]` | **Verb:** `estar` + location/temporary state words |
| 17 | `Vocab` | Asking Everything! | `43` *(qué, quién, dónde...)* | `[6, 7]` | **Words:** Interrogatives (`qué, quién, dónde, adónde, de dónde, cuándo, cuánto, cuál, cómo, por qué`) |
| 18 | `Message` | Napkin Note: Welcome to Town | `40` *(Mini-Notes)* | `[6, 7, 8, 43]` | — *(W5 Mini-Notes + W3 steps)* |
| 19 | `Rush` | Lunch Counter Rush | `null` | `[4, 6, 7, 33, 43]` | — *(Timed speed drill)* |
| 20 | `Boss` | Neighborhood Host | `null` | `[1, 2, 3, 4, 6, 7, 8, 33, 43, 44]` | — *(World 2 Finale + W5 Mini-Notes)* |

### World 3: The Daily Clock & Action Verbs *(Unlock: 36★ · Sector 3)*

| Lv | Type | Title | `primaryStep` | `legacySteps` | Verbs & Vocab Unlocked (`unlockShift = Lv`) |
|---:|---|---|---:|---|---|
| 21 | `Vocab` | Days, Months & Time Words | `null` | `[6, 7, 43]` | **Words:** Monday–Sunday, today, tomorrow, yesterday, all 12 months, parts of day |
| 22 | `Grammar` | Exact Clock & Dates | `42` *(Son las... / el 15 de...)* | `[6, 43]` | **Words:** Clock time markers (`y cuarto, y media, menos cuarto, en punto`) |
| 23 | `Vocab` | Everyday Actions (-ar) | `null` | `[8, 42]` | **Verbs:** `caminar, escuchar, preparar, llevar, estudiar` + daily routine nouns |
| 24 | `Grammar` | Present Tense (-ar) | `9` *(-o, -as, -a...)* | `[4, 33]` | — |
| 25 | `Vocab` | Eating & Living (-er/-ir) | `null` | `[9]` | **Verbs:** `comer, beber, leer, aprender, vender, vivir, escribir, abrir, recibir, compartir` + meal/home nouns |
| 26 | `Grammar` | Present Tense (-er / -ir) | `10` *(-o, -es, -e...)* | `[9]` | — |
| 27 | `Grammar` | Have To & House Rules | `34` *(tener que / hay que)* | `[9, 10]` | + obligation/rule phrases |
| 28 | `Message` | Weekly Shift Schedule | `40` *(Mini-Notes)* | `[9, 10, 34, 42]` | — *(W5 Mini-Notes + W3 steps)* |
| 29 | `Rush` | Clockwork Kitchen Rush | `null` | `[9, 10, 34, 42]` | — *(Timed speed drill)* |
| 30 | `Boss` | Master Scheduler Boss | `null` | `[6, 7, 9, 10, 34, 42]` | — *(World 3 Finale + W5 Mini-Notes)* |

### World 4: Out & About in the City *(Unlock: 54★ · Sector 4)*

| Lv | Type | Title | `primaryStep` | `legacySteps` | Verbs & Vocab Unlocked (`unlockShift = Lv`) |
|---:|---|---|---:|---|---|
| 31 | `Vocab` | Transit & Landmarks | `null` | `[7, 8, 43]` | **Words:** Train, bus, subway, plane, ticket, suitcase, hotel, museum, map, left/right |
| 32 | `Grammar` | Go, Do & Come (Irregulars) | `13` *(tengo, hago, voy)* | `[9, 10]` | **Verbs:** `ir, hacer, poner, salir, venir, decir, ver` + city errand nouns |
| 33 | `Grammar` | Contractions (al / del) | `5` *(al / del / con)* | `[13, 43]` | — |
| 34 | `Grammar` | Weekend & Trip Plans | `23` *(ir a + infinitive)* | `[5, 13]` | — |
| 35 | `Grammar` | Happening Right Now | `22` *(estar + -ando/-iendo)* | `[7, 13]` | — |
| 36 | `Vocab` | Weather, Seasons & Nature | `null` | `[8, 22, 23]` | **Verbs:** `llover, nevar`<br>**Words:** Sun, rain, wind, snow, four seasons, beach, mountain, river, passport |
| 37 | `Grammar` | Polite Directions & Commands | `36` *(gira, sigue, pase)* | `[5, 13]` | — |
| 38 | `Message` | City Guide & Meetup Text | `40` *(Mini-Notes)* | `[5, 13, 22, 23, 36]` | — *(W5 Mini-Notes + W3 steps)* |
| 39 | `Rush` | Metro & Patio Rush | `null` | `[5, 13, 22, 23, 36]` | — *(Timed speed drill)* |
| 40 | `Boss` | City Explorer Boss | `null` | `[5, 13, 22, 23, 36]` | — *(World 4 Finale + W5 Mini-Notes)* |

### World 5: Market, Money & Style *(Unlock: 72★ · Sector 5)*

| Lv | Type | Title | `primaryStep` | `legacySteps` | Verbs & Vocab Unlocked (`unlockShift = Lv`) |
|---:|---|---|---:|---|---|
| 41 | `Vocab` | Money, Prices & Big Numbers | `null` | `[9, 10]` | **Verb:** `pagar`<br>**Words:** Euros, card, cash, numbers 30–1,000+ |
| 42 | `Grammar` | Counting to 9,999 & Ordinals | `41` *(0–9,999 / 1º–10º)* | `[2, 3]` | — |
| 43 | `Vocab` | Clothes, Colors & Fabrics | `null` | `[3]` | **Words:** Shirt, jacket, shoes, coat, skirt, glasses, wool, cotton, leather, colors |
| 44 | `Grammar` | Wanting & Preferring (e→ie) | `11` *(querer, preferir)* | `[9, 10]` | **Verbs:** `pensar, entender, preferir, cerrar` + shopping nouns |
| 45 | `Grammar` | Can, Return & Try (o→ue) | `12` *(poder, volver)* | `[11]` | **Verbs:** `poder, volver, dormir, probar, costar` + store/receipt words |
| 46 | `Grammar` | Pointing This & That | `17` *(este, ese, aquel)* | `[5, 11]` | + quantifier words (`mucho, poco`) |
| 47 | `Grammar` | Better, Worse & More | `18` *(más... que / mejor)* | `[3, 12]` | + comparison adjectives |
| 48 | `Message` | Receipt & Gift Exchange Note | `40` *(Mini-Notes)* | `[11, 12, 17, 18, 41]` | — *(W5 Mini-Notes + W3 steps)* |
| 49 | `Rush` | Market Square Rush | `null` | `[11, 12, 17, 18, 41]` | — *(Timed speed drill)* |
| 50 | `Boss` | Boutique & Market Boss | `null` | `[11, 12, 17, 18, 41]` | — *(World 5 Finale + W5 Mini-Notes)* |

### World 6: Likes, Routine & Health *(Unlock: 90★ · Sector 6)*

| Lv | Type | Title | `primaryStep` | `legacySteps` | Verbs & Vocab Unlocked (`unlockShift = Lv`) |
|---:|---|---|---:|---|---|
| 51 | `Vocab` | Hobbies, Music & Sports | `null` | `[11, 23]` | **Verbs:** `gustar, encantar, viajar, bailar`<br>**Words:** Cinema, music, guitar, sports, soccer, party, concert |
| 52 | `Grammar` | Likes & Loves (Gustar) | `14` *(me gusta / gustan)* | `[17]` | + leisure nouns |
| 53 | `Vocab` | Body, Clinic & Feelings | `null` | `[7, 14]` | **Verbs:** `doler, descansar`<br>**Words:** Head, stomach, throat, eyes, ears, cough, cold, fever, medicine, happy, sad, tired, worried |
| 54 | `Grammar` | Aches & Passions | `15` *(encantar, doler)* | `[14, 44]` | *(Step 15 also uses `interesar`)* |
| 55 | `Vocab` | Home Furnishings & Habits | `null` | `[8, 15]` | **Verbs:** `levantarse, lavarse, sentarse, ducharse, acostarse, vestirse`<br>**Words:** Sofa, fridge, mirror, lamp, always, never, sometimes, early |
| 56 | `Grammar` | Morning & Night Reflexives | `16` *(me levanto, se lava)* | `[9, 10, 34]` | *(Step 16 also uses `despertarse, quedarse`)* |
| 57 | `Vocab` | Where Things Are & Time Bounds | `45` *(debajo de, desde, hasta)* | `[5, 7, 8]` | **Words:** `sobre, debajo de, delante de, detrás de, entre, al lado de, enfrente de, desde, hasta, durante, antes de, después de` |
| 58 | `Message` | Clinic & Self-Care Note | `40` *(Mini-Notes)* | `[14, 15, 16, 45]` | — *(W5 Mini-Notes + W3 steps)* |
| 59 | `Rush` | Wellness & Bistro Rush | `null` | `[14, 15, 16, 45]` | — *(Timed speed drill)* |
| 60 | `Boss` | House & Health Boss | `null` | `[14, 15, 16, 45]` | — *(World 6 Finale + W5 Mini-Notes)* |

### World 7: Work, Study & Object Pronouns *(Unlock: 108★ · Sector 7)*

| Lv | Type | Title | `primaryStep` | `legacySteps` | Verbs & Vocab Unlocked (`unlockShift = Lv`) |
|---:|---|---|---:|---|---|
| 61 | `Vocab` | Office, School & Career | `null` | `[9, 10, 34]` | **Verbs:** `saber, conocer, explicar, preguntar, responder, terminar`<br>**Words:** Meeting, email, computer, coworker, company, exam, homework, schedule |
| 62 | `Grammar` | Saber vs. Conocer | `37` *(sé / conozco)* | `[13]` | + skill/place words |
| 63 | `Grammar` | Something, Nothing & Nobody | `38` *(algo/nada, alguien/nadie)* | `[11, 37]` | **Words:** `algo, nada, alguien, nadie, también, tampoco` |
| 64 | `Grammar` | Por vs. Para | `35` *(por / para)* | `[5, 18]` | + deadline/purpose words |
| 65 | `Grammar` | "It" & "Them" (DOP) | `19` *(lo, la, los, las)* | `[9, 10, 13]` | — |
| 66 | `Grammar` | "To Him / To Us" (IOP) | `20` *(me, te, le, nos, les)* | `[14, 19]` | — |
| 67 | `Grammar` | Attaching Pronouns | `21` *(comprarlo, llamarte)* | `[19, 20, 23]` | — |
| 68 | `Message` | Coworker & Party Invite | `40` *(Mini-Notes)* | `[19, 20, 21, 35, 37]` | — *(W5 Mini-Notes + W3 steps)* |
| 69 | `Rush` | Friday Office Rush | `null` | `[19, 20, 21, 35, 37, 38]` | — *(Timed speed drill)* |
| 70 | `Boss` | Social & Career Boss | `null` | `[19, 20, 21, 35, 37, 38]` | — *(World 7 Finale + W5 Mini-Notes)* |

### World 8: Yesterday’s Stories *(Unlock: 126★ · Sector 8)*

| Lv | Type | Title | `primaryStep` | `legacySteps` | Verbs & Vocab Unlocked (`unlockShift = Lv`) |
|---:|---|---|---:|---|---|
| 71 | `Vocab` | Past Markers & Milestones | `null` | `[13, 42]` | **Verbs:** `celebrar, buscar, llegar, empezar, almorzar, tocar, oír, creer`<br>**Words:** Last night, last week, birthday, gift, milestone nouns |
| 72 | `Grammar` | Yesterday’s `-ar` Actions | `24` *(-é, -aste, -ó...)* | `[9, 19]` | — |
| 73 | `Grammar` | Yesterday’s `-er / -ir` Actions | `25` *(-í, -iste, -ió...)* | `[10, 24]` | — |
| 74 | `Grammar` | Big Past Irregulars | `26` *(fui, tuve, hice...)* | `[24, 25]` | — |
| 75 | `Grammar` | Preterite Spelling & Sandal Shifts | `47` *(-qué/-gué/-cé & i→y)* | `[24, 25, 26]` | — |
| 76 | `Grammar` | "Have Done" (Present Perfect) | `27` *(he, has, ha + -ado/-ido)* | `[24, 25, 26]` | **Words:** `ya, todavía no` |
| 77 | `Grammar` | Broken & Written (Participles) | `28` *(hecho, visto, puesto)* | `[26, 27]` | — |
| 78 | `Message` | Weekend Recap Text | `40` *(Mini-Notes)* | `[24, 25, 26, 27, 47]` | — *(W5 Mini-Notes + W3 steps)* |
| 79 | `Rush` | Monday Catch-Up Rush | `null` | `[24, 25, 26, 27, 28, 47]` | — *(Timed speed drill)* |
| 80 | `Boss` | Past Master Chef Boss | `null` | `[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 33, 34, 35, 36, 37, 38, 41, 42, 43, 44, 45, 47]` | — *(Mid-Game Finale + W5 Mini-Notes)* |

### World 9: Memories & Storytelling *(Unlock: 144★ · Sector 9)*

| Lv | Type | Title | `primaryStep` | `legacySteps` | Verbs & Vocab Unlocked (`unlockShift = Lv`) |
|---:|---|---|---:|---|---|
| 81 | `Vocab` | Childhood & Extended Family | `null` | `[24, 26, 33]` | **Verb:** `llamarse`<br>**Words:** Uncle, aunt, cousin, neighbor, childhood, proud, exciting |
| 82 | `Grammar` | Used To & Background | `29` *(-aba / -ía / era / iba)* | `[6, 7]` | — |
| 83 | `Grammar` | Scene vs. Sudden Event | `30` *(Ongoing vs. Event)* | `[24, 25, 26, 29]` | — |
| 84 | `Vocab` | Linking Ideas & Reasons | `null` | `[29, 30]` | **Words:** `porque, por eso, sin embargo, además, aunque, mientras` |
| 85 | `Grammar` | Complex Sentences | `31` *(porque, por eso, aunque)* | `[29, 30]` | — |
| 86 | `Grammar` | Ordering & Playing (e→i / u→ue) | `46` *(pedir, servir, jugar)* | `[11, 12, 47]` | **Verbs:** `pedir, servir, repetir, seguir, elegir, jugar` |
| 87 | `Message` | Childhood & Travel Story Note | `40` *(Mini-Notes)* | `[29, 30, 31, 46]` | — *(W5 Mini-Notes + W3 steps)* |
| 88 | `Message` | Postcard from Abroad | `40` *(Mini-Notes)* | `[26, 29, 30, 31]` | — *(W5 Mini-Notes + W3 steps)* |
| 89 | `Rush` | Storyteller’s Rush Hour | `null` | `[29, 30, 31, 46]` | — *(Timed speed drill)* |
| 90 | `Boss` | Grand Storyteller Boss | `null` | `[26, 29, 30, 31, 46]` | — *(World 9 Finale + W5 Mini-Notes)* |

### World 10: Future Dreams & Polite Service *(Unlock: 162★ · Sector 10)*

| Lv | Type | Title | `primaryStep` | `legacySteps` | Verbs & Vocab Unlocked (`unlockShift = Lv`) |
|---:|---|---|---:|---|---|
| 91 | `Vocab` | Everyday Action & Service Verbs | `null` | `[19, 23]` | **Verbs:** `encontrar, dar, esperar, ayudar, olvidar, recordar, perder, ganar, cambiar, usar` |
| 92 | `Grammar` | Tomorrow & Next Year (Future) | `48` *(-é, -ás, -á, -emos...)* | `[23, 42]` | — |
| 93 | `Grammar` | Polite Requests (Conditional) | `49` *(-ía, me gustaría, podría)* | `[36, 48]` | — |
| 94 | `Vocab` | Qualities, Comfort & Projects | `null` | `[6, 18]` | **Words:** Project, salary, interview, comfortable, narrow, heavy, light, easy, difficult, useful |
| 95 | `Grammar` | Muy vs. Mucho & Mine/With Me | `51` *(muy/mucho, mío, contigo)* | `[17, 33]` | **Words:** `muy, mucho, mío, tuyo, suyo, conmigo, contigo` |
| 96 | `Grammar` | Superlatives & Nuanced Contrast | `18` *(más... que / mejor — Deepening)* | `[3, 51]` | — |
| 97 | `Message` | Polite Hotel & Booking Email | `40` *(Mini-Notes)* | `[18, 48, 49, 51]` | — *(W5 Mini-Notes + W3 steps)* |
| 98 | `Message` | Future Plans & Advice Note | `40` *(Mini-Notes)* | `[48, 49, 51]` | — *(W5 Mini-Notes + W3 steps)* |
| 99 | `Rush` | Diplomat’s Patio Rush | `null` | `[18, 48, 49, 51]` | — *(Timed speed drill)* |
| 100 | `Boss` | Centennial Bistro Boss | `null` | `[18, 35, 36, 48, 49, 51]` | — *(World 10 Finale + W5 Mini-Notes)* |

### World 11: Pro Pronouns, Commands & Clauses *(Unlock: 180★ · Sector 11)*

| Lv | Type | Title | `primaryStep` | `legacySteps` | Verbs & Vocab Unlocked (`unlockShift = Lv`) |
|---:|---|---|---:|---|---|
| 101 | `Grammar` | Double Pronouns (`se lo/la`) | `39` *(se lo, se la)* | `[19, 20, 26]` | — |
| 102 | `Grammar` | Don’t Do It! (Neg. Commands) | `50` *(No hables / No lo hagas)* | `[19, 20, 36]` | — |
| 103 | `Grammar` | Just Did & Relative Clauses | `52` *(acabar de, volver a, que)* | `[31, 43]` | *(Step 52 introduces `acabar de, dejar de` + relative `que, donde, quien`)* |
| 104 | `Grammar` | Pronouns & Commands Combo | `null` | `[16, 19, 20, 21, 39, 50]` | — *(Mixed synthesis shift)* |
| 105 | `Grammar` | Clauses & Connectors Combo | `null` | `[31, 35, 45, 52]` | — *(Mixed synthesis shift)* |
| 106 | `Message` | Kitchen Crisis & Quick Fix Note | `40` *(Mini-Notes)* | `[39, 50, 52]` | — *(W5 Mini-Notes + W3 steps)* |
| 107 | `Message` | Multi-Clause Story & Opinion | `40` *(Mini-Notes)* | `[30, 31, 32, 52]` | — *(Introduces **Step 32: Multi-Clause Mastery** in W3 + W5 Mini-Notes)* |
| 108 | `Message` | Problem, Advice & Follow-Up | `40` *(Mini-Notes)* | `[32, 39, 50, 52]` | — *(W5 Mini-Notes + W3 steps)* |
| 109 | `Rush` | Master Chef Command Rush | `null` | `[32, 39, 50, 52]` | — *(Timed speed drill)* |
| 110 | `Boss` | Harbor Terrace Boss | `null` | `[32, 39, 50, 52]` | — *(World 11 Finale + W5 Mini-Notes)* |

### World 12: Connected A2 Mastery & Graduation *(Unlock: 198★ · Sector 12)*

| Lv | Type | Title | `primaryStep` | `legacySteps` | Verbs & Vocab Unlocked (`unlockShift = Lv`) |
|---:|---|---|---:|---|---|
| 111 | `Grammar` | Present & Future Synthesis | `null` | `[6, 7, 9, 10, 11, 12, 13, 22, 23, 48, 49]` | — *(Mixed synthesis shift)* |
| 112 | `Grammar` | Complete Past Tense Gauntlet | `null` | `[24, 25, 26, 27, 28, 29, 30, 47]` | — *(Mixed synthesis shift)* |
| 113 | `Grammar` | Pronouns, Gustar & Commands | `null` | `[14, 15, 16, 19, 20, 21, 36, 39, 50]` | — *(Mixed synthesis shift)* |
| 114 | `Grammar` | Prepositions, Idioms & Clauses | `null` | `[5, 18, 31, 34, 35, 43, 44, 45, 51, 52]` | — *(Mixed synthesis shift)* |
| 115 | `Message` | All Timeframes I: Past → Present | `40` *(Mini-Notes)* | `[26, 29, 30, 32]` | — *(W5 Mini-Notes + W3 steps)* |
| 116 | `Message` | All Timeframes II: Present → Future | `40` *(Mini-Notes)* | `[32, 48, 49, 52]` | — *(W5 Mini-Notes + W3 steps)* |
| 117 | `Message` | Full Bistro Evening Dialogue | `40` *(Mini-Notes)* | `[32, 39, 49, 50, 52]` | — *(W5 Mini-Notes + W3 steps)* |
| 118 | `Rush` | All-City Speed Gauntlet | `null` | `[13, 26, 30, 39, 48, 49, 50, 51, 52]` | — *(Timed speed drill)* |
| 119 | `Rush` | Grand A2 Final Rush Hour | `null` | `[1..52]` *(all 52 steps)* | — *(Timed speed drill)* |
| 120 | `Boss` | CEFR A2 Graduation Gala | `null` | `[1..52]` *(all 52 steps)* | — *(Final Graduation Boss + W5 Mini-Notes)* |

---

## 4. Implementation Order & Self-Audit Checklist

Follow this exact sequence when updating the repository in Google AI Studio:

1. **Inspect Existing Data Structures First:**
   - Read `src/data/curriculum.ts`, `src/data/vocabCatalog.ts`, `src/data/topics.ts`, `src/engine/contextualVocab.ts`, `src/engine/questionGenerator.ts`, and `src/engine/grammar/*.ts` to confirm exact property names (`levelNumber`, `sector`, `type`, `title`, `primaryStep`, `legacySteps`, `vocabFocusShift`, `unlockShift`, etc.).
2. **Update `unlockShift` in `src/data/vocabCatalog.ts`:**
   - Reassign `unlockShift` for all verbs (`ALL_VERBS` + special catalog verbs) and thematic vocabulary entries to match Section 3.
   - Verify that **every** entry in `ALMANAC_CATALOG` has a valid `unlockShift` between `1` and `110` (so all catalog items unlock before World 12's capstone).
3. **Update `CAMPAIGN_LEVELS` in `src/data/curriculum.ts`:**
   - Update titles, level types (`Vocab`, `Grammar`, `Message`, `Rush`, `Boss`), `primaryStep`, `legacySteps`, and `vocabFocusShift` for Levels `1` through `120` per Section 3.
4. **Verify Verb & Scenario Pool Safety in `src/engine/`:**
   - In `contextualVocab.ts` / `questionGenerator.ts`, ensure early levels (`Lv.1–22`) pull from newly unlocked verbs (`getUnlockedVerbsUpToShift`) without crashing on small distractor pools (add a safe fallback pool if `candidates.length < 4`).
   - Check `SCENARIO_BLUEPRINTS` (`Step 40`) in each world (`minWorld: 2..12`) so no blueprint requires grammar steps that haven't been taught yet in that world.
   - Ensure `Step 32` is reachable on Level `107` (via `legacySteps` on `Message` shift `107` or explicit routing).
5. **Check `CURRICULUM_TOPICS` (`src/data/topics.ts`):**
   - Verify that all 55 topics still resolve valid `vocabIds` and auto-enrolled items cleanly without runtime errors.
6. **Run TypeScript & Automated Curriculum Integrity Audit:**
   - Run TypeScript type-checking (`npm run build` or `tsc --noEmit`) and verify zero errors.
   - Run a quick programmatic check over all 120 levels (across `1★`, `2★`, and `3★`) confirming:
     - Every `stepNumber` `1..52` is introduced at least once.
     - No level references a `primaryStep` or `legacyStep` whose introduction level is greater than that level's `levelNumber`.
     - Generating 20 tickets per level for Levels `1..120` succeeds with zero `undefined` prompts, empty choice arrays, or runtime exceptions.