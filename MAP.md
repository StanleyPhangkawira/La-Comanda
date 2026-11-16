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
- `image_21c5e0b7.png`, `image_230bd5d4.png`, `image_25580534.png`, `image_25aa2aa4.png`, `image_25d2ed27.png`, `image_3d6672a2.png`, `image_607929cb.png`, `image_950f003d.png`, `image_ada18126.png`, `image_ba03e533.png`, `image_bcc14dbe.png`, `image_cb3d027d.png`, `image_ce6c5f30.png`, `image_e6cd0b0f.png`: Fourteen static PNG visual reference images stored in `/public/assets/aistudio/`.
- `hitslab-jazz-restaurant-cafe-626446_8a4ba936.mp3`, `freesound_community-short-jazz-solo-79737_8d75e997.mp3`: Shift victory (`0:21` to end) and shift defeat jazz chimes played via `/src/utils/sound.ts`.

### `/public/audio/ost/` (Background Music Assets)
- `atlasaudio-relaxing-jazz-621593.mp3`, `atlasaudio-upbeat-swing-625742.mp3`, `bossa_town.mp3`: Three MP3 soundtrack files loaded and crossfaded during shifts by `OST_TRACKS` in `/src/utils/sound.ts`.

### `/public/audio/sfx/` (Sound Effect Assets)
- `angry_strike.ogg`, `cook_sizzle.ogg`, `dish_take_1.ogg`, `dish_take_2.ogg`, `drink_clink_1.ogg`, `drink_clink_2.ogg`, `error_buzz.ogg`, `guest_arrive.ogg`, `menu_close.ogg`, `menu_open.ogg`, `order_bell.ogg`, `plate_put_1.ogg`, `plate_put_2.ogg`, `seasoning_shake.ogg`, `seat_pop.ogg`, `shift_victory.ogg`, `stove_ignite.ogg`, `ui_back.ogg`, `ui_click.ogg`, `ui_node.ogg`: Twenty OGG sound effect files mapped to `SFX_PATHS` in `/src/utils/sound.ts`.

---

## Core Application (`/src`)

### `/src/main.tsx` (6 lines)
React entry point mounting `<App />` and importing global styles from `./index.css` into `#root`.

### `/src/index.css` (989 lines)
- **`@import "tailwindcss";`, `@theme`, `body`:** Tailwind CSS v4 import, font-family CSS variables, and base document/typography rules.
- **`@keyframes shakePenalty` – `@keyframes hoverHandWave` & animation classes:** Core UI and character keyframes (card/customer pop, error shake, customer walk/wiggle/bob, seated head idle, individual waiting hover hand wave, symmetric server step/idle breathing & arm swing, blink, angry shake, steam rise, fork eating, camera flash, table popups, floating phone) and their `.animate-*` utility classes.
- **`@keyframes chefCookBob` – `@keyframes burnerGlow` & `.animate-chef-*` / `.animate-pan-*` / `.animate-burner-*` / `.animate-bell-*`:** Kitchen chef walk/stir animations and stove flame/boil/bell pulse classes.
- **`.cozy-slab-plum`, `.cozy-slab-cream`, `.cozy-parchment`, `.cozy-wood-panel`:** Tactile 2.5D UI slab surface and beveled-shadow utility classes.
- **`@keyframes almanacBookPop`, `wordJumpToBook`, `sparkFlicker`, `electricFlow`, `electricArcA` – `electricArcC`, `phoneRingShake`, `ringWaveExpand`, `annoyedTickPop`, `@media (prefers-reduced-motion: reduce)`:** Almanac capture flight, electrical spark flicker, electric current flow/multi-arc flicker, telephone ring/annoyance effects, and reduced-motion accessibility overrides.

### `/src/App.tsx` (5053 lines)
- **`ACCENT_CHARS`, `PASTEL_BUTTON_STYLES`, `REVEAL_ANSWER_COST`, `checkQuestionHasUncollectedWord`, `getTableBadgeCoords`:** Spanish accent toolbar characters, pastel 3D button palettes, answer-reveal coin cost, undiscovered-word checker, and tabletop floating-badge coordinate helper.
- **`App` state hooks (`progress` – `tipsEarnedRef`, `upgradeEffects`):** Persisted player progress, active screen, level/difficulty, `FloorSimState` ref mirror, floor selections, Almanac/shift counters, Menu Book input/feedback state, audio toggles, and resolved upgrade multipliers.
- **`buildEffectiveConfig`, `effectiveLevelConfig`, `shiftProfile`, `currentFloorDiff`, `hasDrinkCooler` – `hasDessertStand`:** Builders unifying Campaign levels with Custom Practice sessions (`TOPIC`, `RECIPE`, `ALMANAC`), starting floor-diff computation, and shift feature flags.
- **`pickStepForTicket`, `createWaitingParty`, `createIncomingPhoneCall`, `startNewShift`:** Party/phone question routing (Campaign, Critic wrong-question review, Custom Practice) and shift initialization (seeded layout, weight deck, balanced table-count spawn intervals, Critic injection, outage/phone milestones, tutorial modal, OST playback).
- **`isPhoneMenuOpen` – `isMenuOpen`, `enqueueServerTasks`, `handleSeatPartyImmediate`:** Active Menu Book target resolution, bounded server task queuing (overriding idle `MOVE_TO`/`WALK_STATION` floor walks), immediate guest seating with per-chair `2x–4x` color streaks, floating match popups, and `READING_MENU` setup.
- **`handleGiveDrink` – `handleClickFloor`:** Unconditional floor/station interaction callbacks (`handleGiveDrink`, `handleUsePodium`, `handleGiveDessert`, `handleClickElectricityPanel` with immediate outage preemption, `handleDragServeTray`, `handleDragServePackaging`, `handleClickPhone`, `handleClickPackagingTable`, `handleSelectReadyTray`, `handleClickPassSlot`, `handleClickCoolerStation`, `handleClickDessertStation`, unified `handleClickTable`, and free-floor click-to-move `handleClickFloor`), blocking non-emergency actions during `electricityOutage`.
- **`stepSimulation` (`useEffect` animation loop):** 60fps `requestAnimationFrame` simulation ticking starting-period previews, Lv.5+ electricity outages (draining customer/phone patience while stalling appliances/eating until resolved), queue patience/spawns (up to 6 parties), Chef cooking/pass-delivery/stove-return FSM, Lv.7+ phone call lifecycle/ring-annoyance/takeout wrapping, seated table phase transitions, cooldowns, unified `floatingPopups` / `floorTapRing` timers, and Server orthogonal waypoint navigation (including `MOVE_TO` and unconditional `WALK_STATION` arrival dispatch).
- **Strike/Victory `useEffect` & `captureWordsFromQuestion`:** Game-over strike (`>=3`) and Victory completion monitors (requiring `!floorState.electricityOutage`), progress persistence (`recordShiftClear`/`addBonusTips`), Menu Book input reset, and Almanac word capture.
- **`finalizePartyOrder`, `finalizePhoneOrder`, `handleRevealWrongAnswer`, `handleAnswerSubmit`, `handleInsertAccent`, `handleKeyDown`:** Order scoring/combo/Chef-ticket dispatch with 1.4s floating order popups, gated answer reveals, multi-blank `MESSAGE_CLOZE` and `validateSpanishAnswer` grading (with Businessman heart loss popup), accent insertion, and keyboard shortcuts.
- **`toggleMusicMute` – `renderMessageClozeNote`, `currentChoices`:** Audio/upgrade callbacks, tutorial modal data derivation (including featured grammar verbs), station cooldown percentages, anti-spoiler bilingual inline hint suppression (`suppressedHintWordIds`/`expandSuppressedVocabIds`/`disableEnglishPromptHints`/`hideNounGenderHints`), and Spanish/English sentence & mini-note blank renderers.
- **`screen === 'MAIN_MENU'` & `screen === 'CAMPAIGN' | 'STEPS' | 'ALMANAC' | 'CODEX'` return branches:** Main Menu (`MainMenuView`) and Hub/Map (`CampaignView`) screen render branches paired with `BistroShopModal`.
- **`App` primary `PLAYING` JSX tree:** Full-screen bistro stage composing `TutorialRecipeModal`, `ElectricityWiringModal`, `PowerOutageOverlay`, `AlmanacCaptureOverlay`, `IsometricCafeFloor`, bottom HUD console, slide-out `Table Order Menu Book` drawer (`BINARY_TOGGLE`, `FOUR_CHOICE`, `MESSAGE_CLOZE`, `SCRAMBLE`, `CLOZE`), and Pause/Victory/Game Over overlays.

---

## Components (`/src/components`)

### `/src/components/AlmanacCaptureOverlay.tsx` (68 lines)
Floating HUD notification overlay animating newly discovered `VocabItem` chips flying toward the Almanac word-count badge.

### `/src/components/AlmanacView.tsx` (416 lines)
- **`AlmanacViewProps`, `WordTypeTab`, `AlmanacView` filters & `drillDeck`:** Search, world, discovery, and part-of-speech filters (`filteredItems`) plus dynamic 1-to-1 translation `drillDeck` generation.
- **`AlmanacView` header, filter pills & word card grid JSX:** Discovery progress meter, search/locked toggles, `ES ↔ EN` Play Deck launcher, `ALL`/`W1–W12` and word-type tabs, and locked/unlocked word cards.

### `/src/components/BistroShopModal.tsx` (136 lines)
Modal shop displaying current Tips balance and rendering level 1–3 upgrade purchase cards across all five `BISTRO_UPGRADES`.

### `/src/components/CampaignModal.tsx` (1130 lines)
- **`CampaignSelectorProps`, `NodeCoord`, `MAP_NODE_COORDS`, `buildSegmentPath`:** SVG campaign road node coordinates and cubic curve segment builder.
- **`CampaignView` state, derived data & `renderShiftTypeLabel` / `renderNodeIcon`:** World/search filters, selected shift inspection metrics (`inspectedLevel`, `inspectedProfile`), `filteredTopics`/`filteredSteps`, and `pendingPracticeTarget` modal state.
- **`CampaignView` practice setup overlay, header & Campaign Map / Hub JSX:** Pending Practice Setup modal (`MIXED`, `CHOICE_ONLY`, `WRITING_CLOZE`), top tab bar (`CAMPAIGN`, `STEPS`, `CODEX`, `ALMANAC`), interactive Campaign Map + inspector dock, and filterable 55 Conversation Topics / 52 Grammar Recipes / Almanac panels.

### `/src/components/ElectricityWiringModal.tsx` (483 lines)
- **`ElectricityWiringModalProps`, `WirePair`, `WIRE_COLORS`, `formatEnglishShort`, `shuffleArray`:** Wire palette, gloss formatter, and shift-scaled builder (`pairCount`, `leftPairs`, `rightItems`) picking 3–5 Spanish–English pairs.
- **`boardRef`, `leftNodeRefs`, `rightNodeRefs`, `measureCenters`, `attemptConnect`, `buildCablePath`:** `ResizeObserver`-backed terminal coordinates, click/drag match validation (`dragWire`, `matchedIds`, `errorPair`), and cubic Bezier cable path math.
- **`ElectricityWiringModal` Breaker Panel JSX:** Interactive modal rendering the SVG wire canvas alongside clickable/draggable Spanish left terminals and English right terminals.

### `/src/components/FloatingTipPopupSVG.tsx` (168 lines)
Unified 60fps SVG renderer (`FloatingTipPopupLayerSVG`) interpolating `SEAT_MATCH`, `CHECKOUT`, `BADGE`, and `ALERT` floating popups with cubic ease-out rise and readability-tuned opacity across 1.4s.

### `/src/components/HighlightableSpanishText.tsx` (389 lines)
Bilingual (`language?: 'es' | 'en'`) phrase/word matcher against `ALMANAC_CATALOG`, prominently highlighting shift-new and undiscovered tokens (and allowing their tooltips even when they match the tested answer if `allowNewWordSpoilers` is enabled, since they appear in the Shift Guide) while keeping already-learned non-spoiler vocabulary subtly dotted-underlined and hoverable/tappable (`shiftNewWordIds`, anti-spoiler `suppressWordIds`, optional `hideGenderHint`), clamping translation tooltip bubbles strictly inside the Menu Book with a top-edge flip fallback, and exporting `findUndiscoveredItemsInChoice` and `HighlightableBilingualText`.

### `/src/components/IsometricCafeFloor.tsx` (3059 lines)
- **`DrinkTarget`, `BistroFloorProps`, `DragState`, `FLOOR_COORDS`, `PASS_SLOT_Y`:** Floor component contracts, drag payload union, canonical 6-slot waiting queue / 4-slot pass counter coordinates, `onPanelAnchorChange` screen-anchor sync, and unconditional station click callbacks (`onClickPassSlot`, `onClickCoolerStation`, `onClickDessertStation`).
- **`PerspectiveTileQuad`, `lerp`, `buildPerspectiveFloorTiles`, `DINING_FLOOR_TILES`, `KITCHEN_FLOOR_TILES`, `getSeatOffsetsForCapacity`, `BistroSuitEmblemSVG`:** Perspective checkerboard floor tile geometry, exported table chair offset calculator, and bistro suit emblems.
- **`PatienceHeartsBarSVG`, `AngryParticlesGroup`, `BoothChairSVG`, `ServedDishSVG`, `DirtyTableClutterSVG`, `getWaitingClusterOffsets`, `WaitingPartyFrontClusterSVG`:** Reusable inline SVG table, chair, dish, clutter, patience, and waiting-cluster subcomponents supporting per-member hover animation.
- **`IsometricCafeFloor` drag/input handlers & diff state (`clientToSvgCoords`, `getDropTargetAt`, `startPartyPointerDown` – `startDessertPointerDown`, `getTaskTickCoord`, `didCarpetUpgrade` – `didPhoneUnlock`):** Drag-only waiting party hit-testing (blocked during outages), full-slot pass counter hitboxes, open-floor tap routing (`onClickFloor`) with drag-click suppression, wheel chair rotation, queued task coordinates (excluding idle `MOVE_TO`/`WALK_STATION`), and starting-period upgrade/unlock flags (`displayedHasPhoneOrders`/`didPhoneUnlock` scoped so the phone & packaging stations only blink on Shift 7).
- **`IsometricCafeFloor` static floor & kitchen station JSX (`DiningFloorArtSVG`, `WorldWindowArtSVG`, `HostCarpetArtSVG`, `BistroEntranceDoorSVG`, `HostLecternSVG`):** SVG `<defs>`, back walls, themed dining/kitchen tiles, ground `floorTapRing` indicator, sizzling stove (dimmed during outage), tightened 4-slot pass counter (`PASS_SLOT_Y`) with unconditional click-to-walk, `ChefWorkerSVG`, drink cooler, and dessert stand.
- **`IsometricCafeFloor` Y-depth-sorted scene & foreground overlays (`WorldPlanterArtSVG`, `ServerWorkerSVG`, `PackagingTableSVG`, `PhoneStationSVG`, `FloatingTipPopupLayerSVG`):** Depth-sorted planters, unconditional click-to-walk tables/chairs/customers/dishes, worker sprites, takeout stations, 6-slot waiting queue clusters with non-overlapping per-customer hover hit zones, `actionChain` banner, drag ghost layer, unified floating popups, and Lv.5+ breaker panel hitbox.

### `/src/components/MainMenuView.tsx` (684 lines)
- **`MainMenuViewProps`, `MainMenuView` backup handlers & `paceOptions` (`handleExportBackup`, `handleImportFileChange`):** Progress metrics, JSON backup export/import handlers, and difficulty pace definitions.
- **`MainMenuView` HUD, centerpiece diorama & navigation JSX:** Top Tips/audio controls bar, left 2.5D bistro counter diorama SVG (embedding `VoxelCustomerSVG`) + pace/play controls, right Hub navigation (`CAMPAIGN`, `SHOP`, `STEPS`, `ALMANAC`, `CODEX`), and footer with two-step `confirmingReset` controls.

### `/src/components/PowerOutageOverlay.tsx` (325 lines)
- **`PanelScreenAnchor`, `PowerOutageOverlayProps`, `PowerOutageOverlay`:** Full-screen (`z-[25]`, `pointer-events-none`) pitch-black blackout mask covering the floor and HUD, zero-lag `requestAnimationFrame`-synced cursor flashlight beam cutout + warm tungsten halo, and multi-layered glowing SVG electric current & branching short-circuit arcs anchored at the Breaker Panel.

### `/src/components/TutorialRecipeModal.tsx` (219 lines)
Pre-shift and in-shift reference modal rendering `StepDefinition` grammar rules/examples, `TopicDefinition` situational dialogues, compact Situational Verb Cards (`buildSituationalVerbCard` showing infinitive/meaning, 2–3 speaker/situation pills, and brief usage cue), and non-verb `VocabItem` word packs.

### `/src/components/VoxelCustomerSVG.tsx` (1562 lines)
- **`VoxelCustomerSVGProps`, `CharacterStyle`, `CHARACTER_STYLES`, `SHADOW_INK`, `EYE_INK`:** Character/worker prop contracts and 8 avatar skin/hair/palette definitions.
- **`VoxelCustomerSVG` (`facing === 'front'` branch):** Front-facing waiting-line character renderer with archetype outfits, hairstyles, blinking eyes, individual hover hand-wave (`isHovered`), and happy/annoyed expressions.
- **`VoxelCustomerSVG` (`facing !== 'front'` branch):** Seated side-profile renderer keeping torso/legs grounded on booth seats while animating subtle idle head movement (`animate-seated-head-idle`), menu reading, fork eating, waving, and angry/annoyed indicators.
- **`ServerWorkerSVG`:** 4-directional bistro server sprite with symmetrical empty-handed sleeve-capped arms, smooth step/idle-breath animations, cleaning scrub motion, carried dish trays, drinks, desserts, table badges, and Tourist camera flashes.
- **`ChefWorkerSVG`:** 4-directional kitchen chef sprite rendering spoon-stirring/cooking bob animations and carried plates.

### `/src/components/WorldDecorSVGs.tsx` (2694 lines)
- **`ChilledDrinkSVG`, `DessertPlateSVG`, `CriticRosetteSVG`:** Detailed SVG prop sprites for chilled drinks, dessert plates, and Food Critic rosettes.
- **`DiningFloorArtSVG`:** World-themed dining floor patterns, Lv.7+ upgraded tile inlays, and central rugs across Worlds 1–12.
- **`HostCarpetArtSVG`:** World-specific waiting-line carpet shapes and Lv.3+ woven decorative motifs.
- **`WorldWindowArtSVG`:** Back-wall windows/portholes with Lv.5+ architectural upgrades per world.
- **`WorldPlanterArtSVG`:** Corner botanical plants with Lv.5+ decorative pot upgrades per world.
- **`HostLecternSVG`, `BistroEntranceDoorSVG`:** Maître d' podium (with active bell aura) and themed entrance doors with OPEN/CLOSED signage.
- **`PhoneStationSVG`, `PackagingTableSVG`:** Rotary takeout phone station (with call state indicators & unlock highlight) and multi-stage kraft takeout wrapping counter.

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
- **`StepDefinition`, `LevelType`, `StarDifficulty`, `WorldConfig`, `LevelConfig`, `GameScreen`, `PracticeFilterMode`, `AlmanacDrillInputMode`, `TopicDefinition`, `CustomPracticeSession`, `PlayerProgressState`:** Curriculum, navigation, custom practice session, and persisted save-data interfaces.

### `/src/utils/progressStorage.ts` (446 lines)
- **`STORAGE_KEY`, `MAX_CAMPAIGN_SHIFT`, `DEFAULT_UPGRADES`, `BistroUpgradeSpec`, `BISTRO_UPGRADES`, `ResolvedUpgradeEffects`, `getUpgradeEffects`:** Shop upgrade catalog definitions and gameplay multiplier resolver.
- **`DEFAULT_PROGRESS_STATE`, `sanitizeProgressState`:** Version-2 save schema defaults and strict import/storage sanitization.
- **`loadProgressState`, `exportProgressJson`, `importProgressJson`, `saveProgressState`, `resetProgressState`:** `localStorage` persistence and JSON backup export/import utilities.
- **`getTotalStars`, `getWorldStars`, `isWorldUnlocked`, `recordShiftClear`, `addBonusTips`, `purchaseUpgrade`, `addDiscoveredWords`, `recordWrongQuestion`, `removeWrongQuestion`:** Progression, star-gating, upgrade purchasing, and wrong-question / Almanac state mutators.

### `/src/utils/sound.ts` (719 lines)
- **`OstTrackInfo`, `OST_TRACKS`, `SfxKey`, `SFX_PATHS`, `AUDIO_PREFS_KEY`, `AudioPrefs`:** OST soundtrack descriptors, 20 `.ogg` SFX entries + win/lose jazz MP3 sprites (`victoryJazz` `[21000, 8180]`, `defeatJazz`), and audio preferences persistence key.
- **`SoundEngine` cache & core SFX (`sfxCache`, `ostCache`, `preloadCoreSfx`, `getSfx`, `playSfx`, `jitterRate`):** Howler bank caching, sprite support, preloading, and pitch-jittered SFX playback.
- **`SoundEngine` mute & OST control (`setMuted`, `setMusicMuted`, `setSfxMuted`, `getCurrentOst`, `playRandomShiftOst`, `playOstTrack`, `setMusicPaused`, `stopMusic`, `stopEndChimes`):** Global mute toggles, end-chime tracking/cleanup, and crossfading background music playback controls.
- **`SoundEngine` `.ogg` gameplay SFX (`playGuestArrive` – `playDessertServe`, `playShiftVictory`, `playShiftDefeat`):** Named event methods triggering Howler sound cues across floor, kitchen, menu, UI, and shift win/loss actions.
- **`SoundEngine` Web Audio synthesizer (`audioCtx`, `getAudioContext`, `playTone`, `playFilteredNoise`, `playPhoneRing` – `playRevealAnswer`) & `soundFX`:** Procedural Web Audio tone/noise effects (phone ring/pickup/hangup, takeout wrapping, reveal chimes) and exported singleton `soundFX`.
