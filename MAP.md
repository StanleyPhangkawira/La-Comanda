# Repository Map

Complete directory and file inventory of **The Pass (La Comanda)**, derived strictly from direct code and document inspection.

---

## Directory Tree

- `/`
- `/public`
- `/public/assets`
- `/public/assets/aistudio`
- `/public/audio`
- `/public/audio/ost`
- `/public/audio/sfx`
- `/scripts`
- `/src`
- `/src/components`
- `/src/data`
- `/src/engine`
- `/src/engine/grammar`
- `/src/types`
- `/src/utils`

*(Ignored/system directories such as `node_modules/`, `dist/`, `.git/`, and `.aistudio/` are excluded.)*

---

## Root (`/`)

### `/.env.example` (2 lines)
Declares the `GEMINI_API_KEY=` environment variable template placeholder.

### `/.gitignore` (9 lines)
Ignores dependency, build, coverage, OS, log, and `.env*` files while keeping `.env.example` tracked.

### `/index.html` (22 lines)
HTML entry point configuring page title, OpenGraph/Twitter metadata, Google Fonts (`Fraunces`, `Fredoka`, `JetBrains Mono`, `Plus Jakarta Sans`), and mounting `/src/main.tsx`.

### `/metadata.json` (7 lines)
Applet manifest defining app title, summary, empty frame permissions, and `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`.

### `/package.json` (40 lines)
Package manifest configuring React 19, Vite 8, Tailwind CSS v4, Howler, Lucide, Motion, `@google/genai`, Express, and `dev`, `build`, `lint`, and `verify:curriculum` scripts.

### `/tsconfig.json` (29 lines)
TypeScript compiler configuration targeting ES2022 with `react-jsx` JSX emit, `@/*` path mapping, bundler module resolution, and `noEmit: true`.

### `/vite.config.ts` (26 lines)
Vite bundler configuration enabling React and Tailwind CSS v4 plugins, `@` path aliasing, port 3000 dev/HMR settings, and `DISABLE_HMR` toggle support.

### `/bun.lock` (632 lines)
- **`"lockfileVersion"` & `"workspaces"`:** Root workspace dependency and devDependency range declarations matching `package.json`.
- **`"packages"`:** Resolved package lock table pinning exact npm package versions, transitive dependencies, and SHA-512 integrity hashes.

### `/CURRICULUM_120_LEVELS_TOPICS_RECIPES.md` (369 lines)
- **`## 1. Runtime Mechanics & Key Engine Rules` (`### 1.1` – `### 1.3`):** Runtime specification documenting shift weight decks (`Weight 1 / 3 / 5`), star difficulty pacing curves, table/chair capacities, Topics/Recipes floor overrides, and early-level verb fallback behavior.
- **`## 2. All 120 Campaign Levels` (`### World 1: Welcome to the Café` – `### World 12: Connected A2 Fluency`):** Per-world shift tables detailing level numbers, titles, primary/review steps, vocabulary pools, and party-size distributions across Worlds 1–12.
- **`## 3. Topics Tab — All 55 Conversation Topics (CURRICULUM_TOPICS)`:** Reference table listing all 55 conversation topics, world placement, vocab pools, and dialogue generators.
- **`## 4. Recipe Book Tab — All 52 Grammar Recipes (CURRICULUM_STEPS)`:** Reference table listing all 52 grammar steps, rule summaries, input modes, verb pools, and primary/review shifts.

---

## Scripts (`/scripts`)

### `/scripts/verifyCurriculum.ts` (336 lines)
- **`assert`, `verifyUniqueIds`, `assertNoInvalidTokens`:** Assertion primitives checking unique IDs and rejecting corrupted template tokens (`undefined`, `NaN`, `null`, double spaces).
- **`validateGeneratedTicket`:** Structural ticket validator enforcing valid answers, choice counts, scramble tokens, and multi-blank `MESSAGE_CLOZE` payloads.
- **`main`:** Structural and generative audit verifying 12 Worlds, 120 Shifts, 52 Steps, 55 Topics, `ALMANAC_CATALOG` unlock bounds, step introduction monotonicity, ticket generation across all `120 × 3` difficulty shifts and Worlds 2–12 Mini-Notes, plus `numberToSpanishWords`, `formatSpanishClockTime`, `validateSpanishAnswer`, and save JSON round-trip unit tests.

---

## Public Specs & Static Assets (`/public`)

### `/public/assets/aistudio/gemini-code-1794095173269_94031cf3.md` (154 lines)
Initial 32-step / 40-level game architecture specification for *The Pass (La Comanda)*.

### `/public/assets/aistudio/La_Comanda_Curriculum_Reorder_Specification_e8d4ca70.md` (270 lines)
Curriculum specification detailing the 120-level / 12-world CEFR A2 reorder, 30-to-110 vocabulary unlock pacing, and synchronization across curriculum and topic tables.

### `/public/assets/aistudio/` (Reference & Audio Assets)
- `Gemini_Generated_Image_mokrxxmokrxxmokr_d821ef47.jpg`: Full-bleed warm isometric voxel bistro illustration used as the mobile Main Menu background.
- `image_21c5e0b7.png`, `image_230bd5d4.png`, `image_25580534.png`, `image_25aa2aa4.png`, `image_25d2ed27.png`, `image_3d6672a2.png`, `image_607929cb.png`, `image_950f003d.png`, `image_ada18126.png`, `image_ba03e533.png`, `image_bcc14dbe.png`, `image_cb3d027d.png`, `image_ce6c5f30.png`, `image_e6cd0b0f.png`: Fourteen static PNG visual reference images stored in `/public/assets/aistudio/`.
- `alex-morgan-jazz-study-music-563581_69a04082.mp3`, `hitslab-jazz-restaurant-cafe-626446_8a4ba936.mp3`, `freesound_community-short-jazz-solo-79737_8d75e997.mp3`, `freesound_community-electricity-101990_45d476be.mp3`, `universfield-bell-ring-123742_9417bd15.mp3`, `u_byub5wd934-cashier-quotka-chingquot-sound-effect-129698_ae6702f6.mp3`, `vadim_makes_sound-vintage-cash-drawer-open-1-547824_d3adec6c.mp3`, `u_o8xh7gwsrj-correct_answer_toy_bi-bling-476370_0de91cf7.mp3`, `alexzavesa-clinking-coins-4-468430_1d656123.mp3`, `alexzavesa-clinking-coins-7-468427_c79564dc.mp3`, `universfield-coin-drop-229314_af8a9ec4.mp3`: Main menu/hub jazz study music, shift victory/defeat jazz chimes, looped electricity outage arc, customer arrival bell ring, randomized cashier/vintage cash drawer SFX, and color-matched seating coin + Toy Bi-Bling overlay SFX played via `/src/utils/sound.ts`.

### `/public/audio/ost/` (Background Music Assets)
- `atlasaudio-relaxing-jazz-621593.mp3`, `atlasaudio-upbeat-swing-625742.mp3`, `bossa_town.mp3`: Three MP3 soundtrack files loaded and crossfaded during shifts by `SHIFT_OST_TRACKS` in `/src/utils/sound.ts`.

### `/public/audio/sfx/` (Sound Effect Assets)
- `angry_strike.ogg`, `cook_boil_1.mp3`, `cook_boil_2.mp3`, `cook_chop_1.mp3`, `cook_chop_2.mp3`, `cook_fry_1.mp3`, `cook_fry_2.mp3`, `cook_sizzle.ogg`, `dish_take_1.ogg`, `dish_take_2.ogg`, `drink_clink_1.ogg`, `drink_clink_2.ogg`, `error_buzz.ogg`, `guest_arrive.ogg`, `menu_close.ogg`, `menu_open.ogg`, `order_bell.ogg`, `plate_put_1.ogg`, `plate_put_2.ogg`, `seasoning_shake.ogg`, `seat_pop.ogg`, `shift_victory.ogg`, `stove_ignite.ogg`, `ui_back.ogg`, `ui_click.ogg`, `ui_node.ogg`: Twenty `.ogg` SFX files plus six Public Domain `.mp3` frying/boiling/chopping cooking variations with smooth fades mapped to `SFX_PATHS` in `/src/utils/sound.ts`.

---

## Core Application (`/src`)

### `/src/main.tsx` (6 lines)
React entry point mounting `<App />` and importing global styles from `./index.css` into `#root`.

### `/src/index.css`
- **`@import "tailwindcss";`, `@custom-variant mobile`, `@theme`, `html, body, #root`:** Tailwind CSS v4 import, mobile/landscape/desktop media variants, universal `100dvh` overflow-hidden viewport lock, font-family CSS variables, and `.bistro-scroll-none` / `.bistro-scroll-transient` scrollbar utilities.
- **`@keyframes shakePenalty` – `@keyframes hoverHandWave` & animation classes:** Core UI and character keyframes and their `.animate-*` utility classes.
- **`@keyframes chefCookBob` – `@keyframes burnerGlow` & `.animate-chef-*` / `.animate-pan-*` / `.animate-burner-*` / `.animate-bell-*`:** Kitchen chef walk/stir animations and stove flame/boil/bell pulse classes.
- **`.cozy-slab-plum`, `.cozy-slab-cream`, `.cozy-parchment`, `.cozy-wood-panel`:** Tactile 2.5D UI slab surface and beveled-shadow utility classes.
- **`@keyframes almanacBookPop`, `wordJumpToBook`, `sparkFlicker`, `electricFlow`, `electricArcA` – `electricArcC`, `phoneRingShake`, `ringWaveExpand`, `annoyedTickPop`, `@media (prefers-reduced-motion: reduce)`:** Almanac capture flight, electrical arcs, telephone ring effects, and reduced-motion accessibility overrides.

### `/src/App.tsx`
- **`ACCENT_CHARS`, `PASTEL_BUTTON_STYLES`, `REVEAL_ANSWER_COST`, `checkQuestionHasUncollectedWord`, `getTableBadgeCoords`:** Spanish accent toolbar characters, pastel 3D button palettes, answer-reveal coin cost, undiscovered-word checker, and tabletop floating-badge coordinate helper.
- **`App` state hooks, `runBlackTransition`, `navigateWithTransition`, `upgradeEffects`:** Persisted player progress, active screen (`MAIN_MENU`, `SERVICE_MAP`, `STUDY_HUB`, `PLAYING`), black walking-server screen transition controller, menu vs shift OST switching, continuous cooking/outage audio loop syncing, `FloorSimState` ref mirror, active upgrade tier resolution (`progress.activeUpgrades`), accuracy counters, Menu Book state, and Server opening brief trigger.
- **`buildEffectiveConfig`, `pickStepForTicket`, `createWaitingParty`, `createIncomingPhoneCall`, `startNewShift`:** Curriculum + Custom Practice builders, seeded layout/deck/Critic/outage/phone initialization, restaurant opening bell, and entry intro gating (`showEntryIntro`).
- **Floor interaction & `stepSimulation` loop:** Immediate color-matched seating (`playColorSeatMatch`), station tasks (`playTableWipe`, `playMenuDoneReading`), 60fps orthogonal worker simulation, strike/victory triggers (`playShiftVictory`/`playShiftDefeat` with clean OST fade-out), answer validation/tracking, and Almanac word capture.
- **Unified screen & overlay JSX:** Renders `MainMenuView`, dedicated `ServiceMapView`, 4-tab `StudyShopHubView`, or full-screen `IsometricCafeFloor` with `ServerBriefingBubble`, paginated `TutorialRecipeModal`, `VictoryBillModal`, Pause/Game Over overlays, and persistent `ScreenTransitionOverlay`.

---

## Components (`/src/components`)

### `/src/components/AlmanacCaptureOverlay.tsx` (68 lines)
Floating HUD notification overlay animating newly discovered `VocabItem` chips flying toward the Almanac word-count badge.

### `/src/components/AlmanacView.tsx`
Search, world, discovery, and part-of-speech filters plus dynamic `ES ↔ EN` Play Deck drill launcher, desktop 3-column grid, and compact mobile horizontal swipeable deck.

### `/src/components/BistroShopModal.tsx`
Exports reusable `BistroShopPanel` and `BistroShopModal` displaying Tips balance, 5-level upgrade pips (`Lv.1` base -> `Lv.5` max), rebalanced upgrade prices for the deflated Tips economy, and free `1..Owned` active tier toggles for custom challenge runs.

### `/src/components/ElectricityWiringModal.tsx`
Interactive Breaker Panel wire-matching modal (`ResizeObserver`-backed terminal coordinates, drag/click cable paths) pairing 3–5 Spanish–English wires to restore power.

### `/src/components/FloatingTipPopupSVG.tsx`
Unified 60fps SVG renderer (`FloatingTipPopupLayerSVG`) interpolating `SEAT_MATCH`, `CHECKOUT`, `BADGE`, and `ALERT` floating popups.

### `/src/components/HighlightableSpanishText.tsx`
Bilingual (`language?: 'es' | 'en'`) phrase/word matcher against `ALMANAC_CATALOG`, highlighting vocabulary tokens with clamped translation tooltips.

### `/src/components/IsometricCafeFloor.tsx`
Full interactive 2.5D isometric café stage (`FLOOR_COORDS`, `getFloorPodiumAndQueueCoords`, `getSeatOffsetsForCapacity`, `ResizeObserver` `lastPanelAnchorRef` epsilon guard against viewport jitter, orthogonal pathing/drag interactions, station & table sprites, and `FloatingTipPopupLayerSVG`).

### `/src/components/MainMenuView.tsx`
Zero-scroll (`100dvh` `overflow-hidden`) Main Menu hub with mobile voxel diorama and desktop 2.5D bistro counter stage, quick `Continue Shift` + difficulty pace selector, dedicated `Service Map` entry, grouped `Study & Shop` card (Shop, Almanac, 55 Topics, Recipes), and backup/audio Settings modal.

### `/src/components/PowerOutageOverlay.tsx`
Full-screen pitch-black blackout mask with `requestAnimationFrame`-synced cursor flashlight beam cutout and glowing SVG electrical arcs anchored at the Breaker Panel.

### `/src/components/ScreenTransitionOverlay.tsx`
Full-screen black screen transition curtain featuring the animated walking `ServerWorkerSVG` sprite between menus and level entries.

### `/src/components/ServerBriefingBubble.tsx`
Tap-to-advance opening speech bubble presented by `ServerWorkerSVG` upon entering a shift, summarizing newly unlocked features, characters, floor additions, and lessons before opening the Shift Guide.

### `/src/components/ServiceMapView.tsx`
Dedicated Campaign Service Map screen (`100dvh` fullscreen scenic winding route with compact floating world/shift HUD overlays on mobile; serpentine tabletop board on desktop) across all 12 Worlds and 120 Shifts.

### `/src/components/StudyShopHubView.tsx`
Grouped 4-tab Study & Shop Hub (`SHOP`, `ALMANAC`, `STEPS`, `CODEX`) hosting `BistroShopPanel`, `AlmanacView`, the 55 Conversation Topics, and 52 Grammar Recipes with exclusive Practice Setup modal.

### `/src/components/TutorialRecipeModal.tsx`
True two-page open physical book Shift Briefing (`~78–86%` viewport height, hardcover binding, stacked page edges, silk spine ribbon, left/right running headers, page numbers, instant spread navigation, and compact `ES → EN` cards that expand on tap).

### `/src/components/VictoryBillModal.tsx`
Animated itemized guest-check Victory Bill displaying `requestAnimationFrame` rolling number count-ups, correct/wrong question tally & accuracy, receipt ticks, `PAID · ¡LISTO!` rubber stamp slam, and post-shift navigation buttons.

### `/src/components/VoxelCustomerSVG.tsx` (1562 lines)
Detailed inline SVG character renderers (`VoxelCustomerSVG` front & seated profiles, `ServerWorkerSVG`, `ChefWorkerSVG`) supporting archetypes, moods, held trays, drinks, desserts, and photo flashes.

### `/src/components/WorldDecorSVGs.tsx` (2694 lines)
Per-world inline SVG decor sprites (`ChilledDrinkSVG`, `DessertPlateSVG`, `CriticRosetteSVG`, `DiningFloorArtSVG`, `HostCarpetArtSVG`, `WorldWindowArtSVG`, `WorldPlanterArtSVG`, `HostLecternSVG`, `BistroEntranceDoorSVG`, `PhoneStationSVG`, `PackagingTableSVG`).

---

## Data & Curriculum (`/src/data`)

### `/src/data/curriculum.ts` (1014 lines)
- **`WORLDS`:** Metadata array defining all 12 bistro worlds, star unlock thresholds, and gameplay mechanics unlocked per world.
- **`CURRICULUM_STEPS`:** Array defining all 52 grammar recipes with world sectors, titles, rules, and English/Spanish examples.
- **`CAMPAIGN_LEVELS`:** Array mapping all 120 campaign shifts to worlds, primary/legacy steps, vocabulary focus shifts, and order targets.
- **`DifficultyProfile`, `getBaseShiftWeight`, `getDifficultyProfile`:** Pacing calculator computing 1★/2★/3★ guest weight targets, heart intervals, spawn intervals, and goal/expert scores.

### `/src/data/lexicon.ts` (629 lines)
- **`SUBJECT_PRONOUNS`:** Conjugation/pronoun descriptor table mapping Spanish pronouns to English labels and `VerbPerson` keys.
- **`NOUN_LEXICON`:** Core early-world nouns covering food, drinks, kitchenware, people, places, and everyday objects.
- **`ADJECTIVE_LEXICON`:** Core adjectives tagged with `ser`/`estar` copula compatibility and semantic categories.
- **`VERB_LEXICON`:** Regular, stem-changing, and irregular verbs with present/preterite/imperfect/participle/gerund forms and sample object templates.
- **`SER_CONJUGATION`, `ESTAR_CONJUGATION`, `HABER_PRESENT`, `REFLEXIVE_PRONOUNS`, `DINER_DISH_LABELS`:** Auxiliary/reflexive conjugation lookup tables and customer dish name strings.

### `/src/data/topics.ts` (1194 lines)
- **`CURRICULUM_TOPICS`:** Array defining all 55 situational conversation topics (`topicNumber`, `sector`, `domains`, `vocabIds`, optional `matchSemanticTags`, and scripted `sampleDialogues`).

### `/src/data/vocabCatalog.ts` (818 lines)
- **`ALL_NOUNS`, `ALL_ADJECTIVES`, `ALL_VERBS`, `ALL_PHRASES`, `DOMAIN_LABELS`:** Merged lexicon arrays combining core and expansion entries plus domain display labels.
- **`cleanToken`, `buildCatalog`, `ALMANAC_CATALOG`, `VOCAB_BY_ID`:** Catalog builder assembling all Almanac entries (including catalog-only irregular verbs) and ID lookup dictionary.
- **`FORM_TO_VOCAB_MAP`, `MULTIWORD_PHRASES`, `findVocabItemForToken`, `extractVocabItemsFromText`, `ENGLISH_FORM_TO_VOCAB_MAP`, `ENGLISH_MULTIWORD_PHRASES`, `findVocabItemForEnglishToken`, `getEnglishMultiwordPhrases`, `getVocabItemsForShift` – `getUnlockedVerbsUpToShift`:** Bidirectional Spanish/English surface-form and multiword-phrase matchers plus shift-progression vocabulary filters.
- **`SPANISH_SYNONYM_GROUPS`, `SYNONYM_LOOKUP`, `getSpanishSynonyms`, `getEnglishMeaningVariants`, `areVocabItemsEquivalent`, `expandSuppressedVocabIds`, `getTolerantSpanishAnswersForItem`:** Regional Spanish synonym groups, answer equivalence/suppression expansion, and tolerance utilities.

### `/src/data/vocabExpansion.ts` (787 lines)
- **`EXPANSION_NOUNS`:** Mid- and late-world nouns covering time, money, shopping, weather, body, health, work, hobbies, family, home, and nature.
- **`EXPANSION_ADJECTIVES`:** Expanded adjectives adding colors, materials, moods, qualities, and antonym pairs.
- **`EXPANSION_VERBS`:** Expanded verbs covering `stem_e_i`, `stem_u_ue`, `-car/-gar/-zar`, `i_to_y`, sandal preterites, irregular future stems, and everyday actions.
- **`PHRASE_LEXICON`:** Functional phrases covering greetings, days/months/time expressions, directions, weather, `saber`/`conocer`, indefinites, connectors, ordinals, interrogatives, prepositions, stressed possessives, and periphrases/relatives.

### `/src/data/worldThemes.ts` (804 lines)
- **`WorldWindowStyle`, `WorldPlantStyle`, `WorldThemePalette`:** TypeScript definitions describing per-world decor styles and hex color palettes.
- **`WORLD_THEMES`:** Palette dictionary customizing walls, trim, counters, carpets, furniture, windows, and plants across Worlds 1–12.
- **`getWorldTheme`:** Safe world theme accessor clamping inputs to `1–12`.

---

## Simulation & Language Engine (`/src/engine`)

### `/src/engine/contextualVocab.ts` (2086 lines)
- **`pick`, `shuffle`, `cap`, `withEnArt`, `makeTableLabel`, `ContextualFrame`:** Text/array utilities and contextual cloze frame contract.
- **`SPECIAL_NOUN_FRAMES`:** Custom cloze sentence builders for 48 abstract, time, weather, body, and career nouns.
- **`buildNounFrames`, `buildAdjectiveFrames`, `buildVerbFrames`, `buildPhraseFrames`, `buildSpecialVerbFrames`:** Part-of-speech frame builders pairing vocabulary items with natural sentences and distractors.
- **`ContextualVocabBuildResult`, `buildContextualVocabTicket`:** Shift-level contextual `CLOZE` / `FOUR_CHOICE` vocabulary ticket generator.
- **`buildWordTranslationTicket`:** Fast Weight-1 `ES ↔ EN` single-word translation ticket generator.
- **`escapeRegExp`, `formatPrimaryEnglishForTyping`, `buildTopicTicket`:** Topic Drill ticket generator blending vocabulary frames and topic `sampleDialogues`.
- **`buildAlmanacTranslationTicket`:** 1-to-1 `ES ↔ EN` Almanac Play Deck drill ticket generator.

### `/src/engine/floatingPopups.ts` (115 lines)
Defines `FLOATING_TIP_DURATION_SEC` (1.4s), `FloatingTipPopup` contract, builders (`createSeatMatchFloatingPopup`, `createCheckoutFloatingPopup`, `createBadgeFloatingPopup`, `createAlertFloatingPopup`), and `tickFloatingPopups` simulation stepper.

### `/src/engine/floorSimHelpers.ts` (248 lines)
Defines `PendingPartySpec`, `FloorSimState` (including `floatingPopups` and `floorTapRing`), floor/station timing constants (`READ_MENU_SECONDS`–`ANNOYED_FACE_DURATION_SEC`, `MAX_WAITING_QUEUE = 6`, tightened `PASS_DROP_Y`), initializers (`createInitialPassSlots`, `createInitialChef`, `createInitialServer`), `isSameServerTask`, `computeServerWaypoints`, `resolveStationWalkDestination`, and `resolveStationArrivalFacing`.

### `/src/engine/levelIntroBriefs.ts`
Dynamic generator (`buildLevelIntroBrief`) producing concise opening briefing speech, highlight chips, and proceed cues from `LevelConfig`, `CURRICULUM_STEPS`, table diff summaries, and mechanic/customer archetype unlock thresholds (`Lv.5` Breaker Box, `Lv.7` Phone Takeout, `Lv.11` Drink Cooler & Senior Regular, `Lv.16` Food Critic, `Lv.21` Yellow booths & Businesswoman, `Lv.26` Podium, `Lv.31` Businessman & 6-seat tables, `Lv.41` Dessert Stand & Tourist, `Lv.61` Green booths).

### `/src/engine/messageScenarios.ts` (1922 lines)
- **`ModularMessageResult`, `ScenarioBlueprint`, `pick`, `shuffle`:** Modular 3-blank Mini-Note contracts and RNG selection utilities.
- **`SCENARIO_BLUEPRINTS` (`w2_apt_intro` – `w2_weekend_visitors`):** Twenty-eight parameterized World 2+ multi-sentence Mini-Note blueprints covering bistro, home, family, errands, and present-tense exchanges.
- **`SCENARIO_BLUEPRINTS` (`w3_weekly_routine` – `w8_rainy_opening`):** Worlds 3–8 modular Mini-Note blueprints covering daily routines, shopping, travel/weather, office tasks, health/preterite, imperfect, and double pronouns.
- **`SCENARIO_BLUEPRINTS` (`w9_reservation_call` – `w12_new_habit`):** Worlds 9–12 modular Mini-Note blueprints covering dates/clock time/`tener` idioms, preterite spelling shifts, polite conditional/future, and periphrases/relatives.
- **`getEligibleScenarioIdsForWorld`, `buildModularMessageCloze`:** World-filtered blueprint index and Mini-Note generator blending static blueprints with procedural `narrativeEngine` scenarios.

### `/src/engine/narrativeEngine.ts` (502 lines)
- **`NarrativeContext`, `ProceduralNarrativeResult`, `makeUniqueChoices`:** Narrative context schema and four-choice deduplication helper.
- **`buildNarrativeContext`:** Context builder selecting spiral places, physical nouns, gender/number-matched adjectives, speaker profiles, and tense timeframes.
- **`buildProceduralNarrativeScenario`:** Procedural generator producing six state-tracked multi-sentence `MESSAGE_CLOZE` templates across Worlds 2–12.

### `/src/engine/numbersTimeEngine.ts` (331 lines)
- **`UNITS`, `TEENS`, `TWENTIES`, `TENS`, `HUNDREDS_M`, `HUNDREDS_F`:** Spanish cardinal number word tables supporting masculine and feminine forms.
- **`SPANISH_MONTHS`, `SPANISH_DAYS`, `SPANISH_ORDINALS`:** Calendar month, weekday, and ordinal (`1º–10º`) lookup structures.
- **`numberToSpanishWords`, `numberToEnglishWords`:** Cardinal number spellers for integers `0–9,999` with gender/apocopation handling.
- **`SpanishClockTimeSpec`, `hourWord`, `formatSpanishClockTime`, `buildNumberAcceptedAlternatives`:** Clock-time formatter (`Es la una` / `Son las...`, `y cuarto/media`, `menos cuarto`) and digit/word alternative generator.

### `/src/engine/questionGenerator.ts` (759 lines)
- **`RECENT_PROMPT_KEYS`, `MAX_RECENT_KEYS`, `pickNonRepeatingQuestion`, `makeTableLabel`, `getStepTitle`, `attachWordMetadata`:** Recent-prompt ring buffer deduplicator and ticket Almanac metadata annotator.
- **`generateVocabQuestion`, `generateWordTranslationQuestion`, `generateQuestionForTopic`, `generateAlmanacTranslationQuestion`, `generateMessageClozeQuestion`, `getWorldAppliedGrammarSteps`:** Mode-specific question entry points and per-world applied step pools.
- **`generateQuestionForLevel`:** Shift-level orchestrator balancing spiral vocabulary, Mini-Notes, Weight-1 fast translations, and primary/legacy grammar tickets.
- **`generateQuestionForStep`:** Unified dispatcher routing Steps 1–52 across the four modular grammar step builders.
- **`stripAccents`, `stripLeadingPronoun`, `CONTRAST_GUARDED_WORDS`, `getRegionalSynonymsSafe`, `AnswerValidationResult`, `validateSpanishAnswer`:** Answer normalization, synonym/variant matching, and strict accent-error validator.

### `/src/engine/shiftSession.ts` (383 lines)
- **`ShiftSessionTracker`, `TableGenerationContext`, `shuffleCopy`:** Shift deduplication/pacing tracker contract and array shuffle helper.
- **`buildShiftWeightDeck`, `buildPracticeWeightDeck`:** Customer weight-tier (`1 / 3 / 5`) deck builders pacing Mini-Notes cleanly across each shift.
- **`createShiftSessionTracker`, `buildPromptFingerprint`:** Tracker factory and normalized prompt fingerprint builder.
- **`pickFreshId`, `drawNextShiftVocabId`, `drawNextScenarioId`, `shouldServeMessageNote`:** Non-repeating deck draws and Mini-Note scheduling predicate.
- **`chooseWeightedInputMode`, `recordGeneratedTicket`:** Table-aware `InputMode` selector and post-generation tracker recorder.

### `/src/engine/spawnPacing.ts` (217 lines)
Modular customer-spawn pacing and queue-overflow simulator exporting `estimateAverageTableCycleSec`, `getDifficultySpawnIntervalMs`, `computeBalancedSpawnIntervalMs` (scaling arrivals to active table count and turnaround cycle), and `auditShiftPacing`.

### `/src/engine/spanishHelpers.ts` (654 lines)
- **`pickRandom`, `shuffleArray`, `capitalize`, `withIndefiniteArticle`, `cleanAdjEnglish`, `getEnglishComparative`, `getEnglishSuperlative`:** General array/string helpers and English comparative/superlative inflection.
- **`defArt`, `indefArt`, `getDop`, `hasNounTag`, `NON_PHYSICAL_DEFAULT_TAGS`, `isPhysicalNoun`, `isBodyPartNoun`, `getAdjectiveForm`, `getMatchingAdjectives`:** Spanish determiner, DOP, semantic tag, and adjective agreement helpers.
- **`NaturalEnglishSubject`, `getNaturalEnglishSubject`, `getEnglishVerbBase`, `conjugateEnglishPresent`, `getEnglishGoingToInf`, `getEnglishPastParticiple`:** English subject/verb conjugation helpers for clear bilingual prompts.
- **`IRREGULAR_FUTURE_STEMS`, `getFutureStem`, `FUTURE_ENDINGS`, `CONDITIONAL_ENDINGS`, `getFutureConjugation`, `getConditionalConjugation`:** Spanish simple future and conditional stem/ending conjugation builders.
- **`getDynamicComplementsForVerb`:** Verb-to-noun object and prepositional complement matcher constrained by unlocked vocabulary.
- **`getTrapWordCountForLevel`, `GENERIC_TRAP_POOL`, `addTrapTokens`:** Difficulty-scaled distractor token injector for `SCRAMBLE` questions.

### `/src/engine/spiralSelector.ts` (97 lines)
Implements `buildWeakConceptIdSet` and `selectSpiralItem` to prioritize unseen Almanac words, failed questions, and current-shift items during content selection.

### `/src/engine/tableProgression.ts` (1110 lines)
- **`CUSTOMER_NAMES`, `BISTRO_COLORS`, `BISTRO_COLOR_THEMES`, `getUnlockedColorsForLevel`:** Guest name pool, bistro color themes, and progression-gated color unlocks.
- **`ArchetypeRuleSpec`, `ARCHETYPE_RULES`, `getUnlockedArchetypesForLevel`, `pickArchetypeForParty`, `pickPartyCustomerColors`:** Guest archetype rules (`REGULAR`, `BUSINESSMAN`, `TOURIST`, `CRITIC`) and party color assignment.
- **`createInitialSeatedSlots`, `getClockwiseRing`, `snapPartyToClosestChair`, `rotateSeatedSlotsClockwise`, `rotateSeatedSlotsCounterClockwise`, `rotatePartyCustomers`, `rotatePartyCustomersCounterClockwise`:** Seat-assignment drag-snap and wheel rotation helpers.
- **`createSeededRng`, `getLayoutForShiftNumber`, `getTableLayoutForCustomSession`, `getTableLayoutForLevel`, `TableDiffEntry`, `LevelFloorDiffSummary`, `countCapacities`, `computeLevelFloorDiff`:** Seeded RNG, deterministic table layouts for Shifts 1–120 and practice modes, and N-1 vs N diff calculator.
- **`buildInitialTableSlots`:** Dining slot initializer placing 4- and 5-table layouts with pre-colored chairs.
- **`ObstacleRect`, `TAKEOUT_STATIONS_OBSTACLE`, `getTableObstacleRect`, `isPointBlocked`, `isOrthogonalSegmentClear`, `resolveWalkableFloorPoint`, `getTableServiceAnchor`, `simplifyOrthogonalWaypoints`, `computeOrthogonalPath`:** Floor collision geometry, open-floor walkable destination resolver, and turn-penalized grid Dijkstra orthogonal server pathfinder.
- **`buildDailyPartySizeQueue`, `getBalancedPartyIntervalMs`:** Party-size sequence generator fitted to table capacities and modular spawn interval delegator (`computeBalancedSpawnIntervalMs`).

### `/src/engine/verbShiftCards.ts` (512 lines)
Builds Shift Guide Situational Verb Cards (`buildSituationalVerbCard`, `getGrammarShiftFeaturedVerbs`) pairing infinitives and English meanings with 2–3 contextual speaker/tense pills and a concise beginner usage cue.

---

## Grammar Step Generators (`/src/engine/grammar`)

### `/src/engine/grammar/types.ts` (35 lines)
Defines `StepBuildOutput` and `StepBuildContext` TypeScript interfaces shared across the four grammar step builder modules.

### `/src/engine/grammar/articlesNounsSteps.ts` (1397 lines)
- **`uniqueFourChoices` & `buildArticlesNounsStep`:** Four-option deduplication helper and switch dispatcher for article, noun, adjective, and preposition steps.
- **`case 1` – `case 51` inside `buildArticlesNounsStep`:** Dedicated branches for Step 1 (`el/la`), Step 2 (`un/una` & plurals), Step 3 (adjective agreement), Step 5 (`con/sin`, `al/del`), Step 17 (demonstratives/quantifiers), Step 18 (comparatives/superlatives), Step 33 (possessive adjectives), Step 45 (spatial/time prepositions), and Step 51 (`muy/mucho`, stressed possessives, `conmigo/contigo`).

### `/src/engine/grammar/clausesNumbersSteps.ts` (1740 lines)
- **`uniqueFourChoices` & `buildClausesNumbersStep`:** Four-option deduplication helper and switch dispatcher for clause, connector, number, time, and interrogative steps.
- **`case 31` – `case 52` inside `buildClausesNumbersStep`:** Dedicated branches for Step 31 (discourse connectors), Step 32 (A2 multi-clause cohesion), Step 34 (`tener que`/`hay que`), Step 35 (`por` vs `para`), Step 37 (`saber` vs `conocer`), Step 38 (indefinites/negatives), Step 40 (delegating Mini-Notes to `buildModularMessageCloze`), Step 41 (numbers `0–9,999` & ordinals), Step 42 (clock time & dates), Step 43 (interrogatives & tildes), and Step 52 (periphrases & relative pronouns).

### `/src/engine/grammar/pronounsCommandsSteps.ts` (969 lines)
- **`uniqueFourChoices` & `buildPronounsCommandsStep`:** Four-option deduplication helper and switch dispatcher for pronoun, `gustar`-type, and command steps.
- **`case 14`/`15` – `case 50` inside `buildPronounsCommandsStep`:** Dedicated branches for Steps 14–15 (`gustar`/`encantar`/`interesar`/`doler`), Step 16 (reflexives), Step 19 (direct object pronouns), Step 20 (indirect object pronouns), Step 21 (infinitive pronoun attachment), Step 36 (`usted`/affirmative `tú` commands), Step 39 (double object pronouns `se lo/la/los/las`), and Step 50 (negative `tú` commands).

### `/src/engine/grammar/verbsTenseSteps.ts` (2039 lines)
- **`uniqueFourChoices` & `buildVerbsTenseStep`:** Four-option deduplication helper and switch dispatcher for verb conjugation and tense/aspect steps.
- **`case 4` – `case 49` inside `buildVerbsTenseStep`:** Dedicated branches for Step 4 (subject pronouns), Step 6 (`ser`), Step 7 (`estar`), Step 8 (`hay` vs `estar`), Steps 9–13 (present regular/stem-change/irregular), Step 22 (present continuous), Step 23 (`ir a + inf.`), Steps 24–26 (regular & irregular preterite), Steps 27–28 (present perfect & irregular participles), Step 29 (imperfect), Step 30 (preterite vs imperfect), Step 44 (`tener` idioms/age), Step 46 (`e->i`/`u->ue` present), Step 47 (`-car/-gar/-zar`, `i->y`, sandal preterites), Step 48 (simple future), and Step 49 (conditional & polite requests).

---

## Types & Utilities (`/src/types`, `/src/utils`)

### `/src/types/game.ts` (506 lines)
- **`Gender`, `GrammaticalNumber`, `VocabDomain`, `VocabWordType`, `NounSemanticTag`, `VocabItem`, `NounEntry`, `AdjectiveEntry`, `VerbPerson`, `SubjectPronounSpec`, `VerbEntry`, `PhraseEntry`:** Core vocabulary domain, semantic tag, conjugation, and lexicon entry contracts.
- **`InputMode`, `CustomerWeightTier`, `CustomerArchetype`, `BistroColor`, `ChainActionType`, `BistroUpgradeId`, `PartyOrderStatus`, `MessageBlankSpec`, `TicketQuestion`:** Question payload, answer mode, and bistro visual styling types.
- **`TableCapacity`, `PartyPhase`, `TableState`, `SeatedCustomer`, `SeatMatchPopup`, `CustomerParty`, `TableSlot`, `CookingTicket`, `PhoneCallStage`, `ActivePhoneCall`, `PackagingOrderState`, `PhonePayoutPopup`, `FloorTapRing`:** Dining floor, pass ticket, tap ring, and phone-takeout runtime entity state contracts.
- **`StationWalkKind`, `ServerTask`, `ServerWaypoint`, `ServerDirection`, `ServerWorkerState`, `ChefWorkerState`:** Autonomous Server and Chef state, direction, and task queue interfaces (including `MOVE_TO` and `WALK_STATION`).
- **`StepDefinition`, `LevelType`, `StarDifficulty`, `WorldConfig`, `LevelConfig`, `StudyHubTab`, `GameScreen`, `PracticeFilterMode`, `AlmanacDrillInputMode`, `TopicDefinition`, `CustomPracticeSession`, `PlayerProgressState`:** Curriculum, navigation (`MAIN_MENU`, `SERVICE_MAP`, `STUDY_HUB`, `PLAYING`), custom practice session, and persisted save-data interfaces (`upgrades` + `activeUpgrades`).

### `/src/utils/mobileViewport.ts`
Defines `MOBILE_MEDIA_QUERY`, `getIsMobileViewport()`, `useIsMobileViewport()` (reactive `@custom-variant mobile` JS hook), and `useTransientScrollListener()` (passive capture-phase scroll listener toggling `data-scrolling="true"` for brief stylized scrollbars on `.bistro-scroll-transient` elements).

### `/src/utils/progressStorage.ts`
- **`STORAGE_KEY`, `MAX_CAMPAIGN_SHIFT`, `DEFAULT_UPGRADES`, `BistroUpgradeSpec`, `BISTRO_UPGRADES`, `ResolvedUpgradeEffects`, `getUpgradeEffects`:** 5-level shop upgrade catalog (`Lv.1` starter baseline -> `Lv.5` max with positively framed progression labels), deflated-economy pricing, and gameplay multiplier resolver.
- **`DEFAULT_PROGRESS_STATE`, `sanitizeProgressState`:** Version-3 save schema defaults with strict import/storage sanitization and `v2 -> v3` migration (`tips ÷ 6`, `bestScoresByShift ÷ 6`, upgrade tiers `0..3 -> 1/3/4/5`).
- **`loadProgressState`, `exportProgressJson`, `importProgressJson`, `saveProgressState`, `resetProgressState`:** `localStorage` persistence and JSON backup export/import utilities.
- **`getTotalStars`, `getWorldStars`, `isWorldUnlocked`, `recordShiftClear`, `addBonusTips`, `purchaseUpgrade`, `setUpgradeActiveLevel`, `addDiscoveredWords`, `recordWrongQuestion`, `removeWrongQuestion`:** Progression, star-gating, upgrade purchasing/free `1..Owned` tier toggling, and wrong-question / Almanac state mutators.

### `/src/utils/sound.ts`
- **`OstTrackInfo`, `MENU_OST_TRACK`, `SHIFT_OST_TRACKS`, `OST_TRACKS`, `SfxKey`, `SFX_PATHS`, `COOKING_VARIATION_KEYS`, `AUDIO_PREFS_KEY`, `AudioPrefs`:** Menu jazz track, 3 shift OST tracks, `.ogg` SFX entries, rebalanced attached MP3s (`guestArrive`, `electricLoop`, `cashierKaChing`, `vintageCashDrawer`, `seatMatchBling`, `coinClink4`, `coinClink7`, `coinDrop`), 6 Public Domain frying/boiling/chopping `.mp3` cooking variations, and audio preferences persistence key.
- **`SoundEngine` cache, menu/shift OST & autoplay unlock (`playMenuOst`, `playRandomShiftOst`, `playOstTrack`, `setMusicPaused`, `stopMusic`, `ensureAutoplayUnlockListener`):** Howler bank caching, menu OST looping with gesture unlock, crossfading shift background music, and smooth music fade-out on level end.
- **`SoundEngine` gameplay & looped SFX (`playRestaurantOpenBell`, `playGuestArrive`, `playMenuDoneReading`, `playChaChing`, `playColorSeatMatch`, `playTableWipe`, `playPageTurn`, `playReceiptTick`, `playStampSlam`, `playCookingBurst`, `setCookingLoopActive`, `setElectricOutageLoopActive`):** Rebalanced event cues, coin-drop + Toy Bi-Bling seat-match combo, and mute/volume-synced frying/boiling/chopping cooking (with fade-out stop) & real electric outage loops.
