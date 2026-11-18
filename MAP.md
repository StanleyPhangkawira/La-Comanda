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
- `/src/components/bistro3d`
- `/src/components/characters`
- `/src/components/decor`
- `/src/components/floor`
- `/src/data`
- `/src/data/guides`
- `/src/engine`
- `/src/engine/floor`
- `/src/engine/grammar`
- `/src/engine/scenarios`
- `/src/engine/vocab`
- `/src/hooks`
- `/src/types`
- `/src/utils`

*(Ignored/system directories such as `node_modules/`, `dist/`, `.git/`, and `.aistudio/` are excluded.)*

---

## Root (`/`)

### `/.env.example` (2 lines)
Declares the `GEMINI_API_KEY=` environment variable template placeholder.

### `/.gitignore` (9 lines)
Ignores dependency, build, coverage, OS, log, and `.env*` files while keeping `.env.example` tracked.

### `/index.html` (24 lines)
HTML entry point configuring page title, OpenGraph/Twitter metadata, Google Fonts (`Fraunces`, `Fredoka`, `JetBrains Mono`, `Plus Jakarta Sans`), and mounting `/src/main.tsx`.

### `/metadata.json` (7 lines)
Applet manifest defining app title, summary, empty frame permissions, and `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`.

### `/package.json` (39 lines)
Package manifest configuring React 19, Vite 8, Tailwind CSS v4, Howler, Lucide, Motion, `@google/genai`, Express, and `dev`, `build`, `lint`, and `verify:curriculum` scripts.

### `/tsconfig.json` (29 lines)
TypeScript compiler configuration targeting ES2022 with `react-jsx` JSX emit, `@/*` path mapping, bundler module resolution, and `noEmit: true`.

### `/vite.config.ts` (26 lines)
Vite bundler configuration enabling React and Tailwind CSS v4 plugins, `@` path aliasing, port 3000 dev/HMR settings, and `DISABLE_HMR` toggle support.

### `/bun.lock` (632 lines)
- **`"lockfileVersion"` & `"workspaces"`:** Root workspace dependency and devDependency range declarations matching `package.json`.
- **`"packages"`:** Resolved package lock table pinning exact npm package versions, transitive dependencies, and SHA-512 integrity hashes.

### `/CURRICULUM_120_LEVELS_TOPICS_RECIPES.md` (368 lines)
- **`## 1. Runtime Mechanics & Key Engine Rules` (`### 1.1` – `### 1.3`):** Runtime specification documenting shift weight decks (`Weight 1 / 3 / 5`), star difficulty pacing curves, table/chair capacities, Topics/Recipes floor overrides, and early-level verb fallback behavior.
- **`## 2. All 120 Campaign Levels` (`### World 1: Welcome to the Café` – `### World 12: Connected A2 Fluency`):** Per-world shift tables detailing level numbers, titles, primary/review steps, vocabulary pools, and party-size distributions across Worlds 1–12.
- **`## 3. Topics Tab — All 55 Conversation Topics (CURRICULUM_TOPICS)`:** Reference table listing all 55 conversation topics, world placement, vocab pools, and dialogue generators.
- **`## 4. Recipe Book Tab — All 52 Grammar Recipes (CURRICULUM_STEPS)`:** Reference table listing all 52 grammar steps, rule summaries, input modes, verb pools, and primary/review shifts.

### `/GAMEPLAY_AND_DECOR_120_LEVELS.md` (251 lines)
- **`## 1. Global Systems, Unlock Pacing & Spacing Audit` (`### 1.1` – `### 1.4`):** Non-language milestone unlock matrix (`Shifts 1–120`), intra-world `x1`/`x3`/`x5`/`x7` decoration cadence, World 1–12 visual theme & asset-reuse table, Shop upgrade/archetype/difficulty curves, and spacing audit notes.
- **`## 2. All 120 Levels — Gameplay & Decoration Breakdown` (`### World 1` – `### World 12`):** Level-by-level tables mapping exact floor layouts, seat changes, base order/spawn values, gameplay introductions, and decoration changes across all 120 shifts.

---

## Scripts (`/scripts`)

### `/scripts/verifyCurriculum.ts` (422 lines)
- **`assert`, `verifyUniqueIds`, `assertNoInvalidTokens`:** Assertion primitives checking unique IDs and rejecting corrupted template tokens (`undefined`, `NaN`, `null`, double spaces).
- **`validateGeneratedTicket`:** Structural ticket validator enforcing valid answers, choice counts, scramble tokens, and multi-blank `MESSAGE_CLOZE` payloads.
- **`main`:** Structural and generative audit verifying 12 Worlds, 120 Shifts, 52 Steps, 55 Topics, `ALMANAC_CATALOG` unlock bounds, step introduction monotonicity, ticket generation across all `120 × 3` difficulty shifts and Worlds 2–12 Mini-Notes, zero-upgrade 3★ spawn-pacing queue audit across all `120 × 3` shifts, plus `numberToSpanishWords`, `formatSpanishClockTime`, `validateSpanishAnswer`, and save JSON round-trip unit tests.

---

## Public Specs & Static Assets (`/public`)

### `/public/assets/aistudio/gemini-code-1794095173269_94031cf3.md` (154 lines)
Initial 32-step / 40-level game architecture specification for *The Pass (La Comanda)*.

### `/public/assets/aistudio/La_Comanda_Curriculum_Reorder_Specification_e8d4ca70.md` (270 lines)
Curriculum specification detailing the 120-level / 12-world CEFR A2 reorder, 30-to-110 vocabulary unlock pacing, and synchronization across curriculum and topic tables.

### `/public/assets/aistudio/` (Reference & Audio Assets)
- `Gemini_Generated_Image_mokrxxmokrxxmokr_d821ef47.jpg`: Full-bleed warm isometric voxel bistro illustration used as the mobile Main Menu background.
- `image_21c5e0b7.png`, `image_230bd5d4.png`, `image_25580534.png`, `image_25aa2aa4.png`, `image_25d2ed27.png`, `image_3d6672a2.png`, `image_607929cb.png`, `image_950f003d.png`, `image_ada18126.png`, `image_ba03e533.png`, `image_bcc14dbe.png`, `image_cb3d027d.png`, `image_ce6c5f30.png`, `image_e6cd0b0f.png`: Static PNG visual reference images stored in `/public/assets/aistudio/`.
- `alex-morgan-jazz-study-music-563581_69a04082.mp3`, `hitslab-jazz-restaurant-cafe-626446_8a4ba936.mp3`, `freesound_community-short-jazz-solo-79737_8d75e997.mp3`, `freesound_community-electricity-101990_45d476be.mp3`, `universfield-bell-ring-123742_9417bd15.mp3`, `u_byub5wd934-cashier-quotka-chingquot-sound-effect-129698_ae6702f6.mp3`, `vadim_makes_sound-vintage-cash-drawer-open-1-547824_d3adec6c.mp3`, `u_o8xh7gwsrj-correct_answer_toy_bi-bling-476370_0de91cf7.mp3`, `alexzavesa-clinking-coins-4-468430_1d656123.mp3`, `alexzavesa-clinking-coins-7-468427_c79564dc.mp3`, `universfield-coin-drop-229314_af8a9ec4.mp3`: Main menu/hub jazz study music, shift victory/defeat jazz chimes, looped electricity outage arc, customer arrival bell ring, randomized cashier/vintage cash drawer SFX, and color-matched seating coin + Toy Bi-Bling overlay SFX played via `/src/utils/sound.ts`.

### `/public/audio/ost/` (Background Music Assets)
- `atlasaudio-relaxing-jazz-621593.mp3`, `atlasaudio-upbeat-swing-625742.mp3`, `bossa_town.mp3`: Three MP3 soundtrack files loaded and crossfaded during shifts by `SHIFT_OST_TRACKS` in `/src/utils/sound.ts`.

### `/public/audio/sfx/` (Sound Effect Assets)
- `angry_strike.ogg`, `cook_boil_1.mp3`, `cook_boil_2.mp3`, `cook_chop_1.mp3`, `cook_chop_2.mp3`, `cook_fry_1.mp3`, `cook_fry_2.mp3`, `cook_sizzle.ogg`, `dish_take_1.ogg`, `dish_take_2.ogg`, `drink_clink_1.ogg`, `drink_clink_2.ogg`, `error_buzz.ogg`, `guest_arrive.ogg`, `menu_close.ogg`, `menu_open.ogg`, `order_bell.ogg`, `plate_put_1.ogg`, `plate_put_2.ogg`, `seasoning_shake.ogg`, `seat_pop.ogg`, `shift_victory.ogg`, `stove_ignite.ogg`, `ui_back.ogg`, `ui_click.ogg`, `ui_node.ogg`: Twenty `.ogg` SFX files plus six Public Domain `.mp3` frying/boiling/chopping cooking variations with smooth fades mapped to `SFX_PATHS` in `/src/utils/sound.ts`.

---

## Core Application (`/src`)

### `/src/main.tsx` (5 lines)
React entry point mounting `<App />` and importing global styles from `./index.css` into `#root`.

### `/src/index.css` (1088 lines)
- **`@import "tailwindcss";`, `@custom-variant mobile`, `@theme`, `html, body, #root`:** Tailwind CSS v4 import, mobile/landscape/desktop media variants, universal `100dvh` overflow-hidden viewport lock, font-family CSS variables, and `.bistro-scroll-none` / `.bistro-scroll-transient` scrollbar utilities.
- **`@keyframes shakePenalty` – `@keyframes hoverHandWave` & animation classes:** Core UI, character waving (`.animate-stylist-wave`), station ready glow (`.animate-station-ready`), and motion keyframes and utility classes.
- **`@keyframes chefCookBob` – `@keyframes burnerGlow` & `.animate-chef-*` / `.animate-pan-*` / `.animate-burner-*` / `.animate-bell-*`:** Kitchen chef walk/stir animations and stove flame/boil/bell pulse classes.
- **`.cozy-slab-plum`, `.cozy-slab-cream`, `.cozy-parchment`, `.cozy-wood-panel`:** Tactile 2.5D UI slab surface and beveled-shadow utility classes.
- **`@keyframes almanacBookPop`, `wordJumpToBook`, `sparkFlicker`, `electricFlow`, `electricArcA` – `electricArcC`, `phoneRingShake`, `ringWaveExpand`, `annoyedTickPop`, `@media (prefers-reduced-motion: reduce)`:** Almanac capture flight, electrical arcs, telephone ring effects, and reduced-motion accessibility overrides.

### `/src/App.tsx` (1309 lines)
Top-level orchestrator composing `useShiftFloorController`, `useOrderTicketController`, and `shiftInitialization` helpers:
- Manages persisted player progress, navigation (`MAIN_MENU`, `SERVICE_MAP`, `STUDY_HUB`, `PLAYING`, `WORLD_VIEWER`, `VIEWER_3D`), Playtest unlock-all override, level-only walking-server transitions vs. pure black fades for menu changes, menu/shift OST switching, and continuous cooking/outage audio loops.
- Initializes per-restart randomized shifts via `buildShiftSetup` and monitors win/loss conditions (`angryDepartures`, pass/chef/phone completion), including forced-cloze Writer tickets and pre-meal Tapas checks.
- Renders `MainMenuView`, `ServiceMapView`, `StudyShopHubView`, `WorldViewerView`, `Bistro3DViewerView`, or full-screen `IsometricCafeFloor` paired with `ShiftHudConsole`, `OrderTicketDrawer`, `ShiftOverlays`, `ServerBriefingBubble`, `TutorialRecipeModal`, `AlmanacCaptureOverlay`, `ElectricityWiringModal`, `PowerOutageOverlay`, and `ScreenTransitionOverlay`.

---

## React Hooks (`/src/hooks`)

### `/src/hooks/useShiftFloorController.ts` (1099 lines)
Encapsulates the 60fps `requestAnimationFrame` floor simulation loop, draggable waiting-party / pass-tray / phone-packaging / Bistro Stylist drop handlers, floor pointer/tap navigation, drink / dessert / tapas / stylist arming, vinyl activation, and station click actions (`handleSeatPartyImmediate`, `handleGiveDrink`, `handleUsePodium`, `handleUseVinyl`, `handleAssignStylist`, `handleGiveDessert`, `handleGiveTapas`, `handleClickElectricityPanel`, `handleDragServeTray`, `handleDragServePackaging`, `handleClickPhone`, `handleClickPackagingTable`, `handleSelectReadyTray`, `handleClickPassSlot`, `handleClickCoolerStation`, `handleClickDessertStation`, `handleClickTapasStation`, `handleClickTable`, `handleClickFloor`).

### `/src/hooks/useOrderTicketController.ts` (712 lines)
Encapsulates order-ticket input state (`clozeInput`, `selectedScrambleIndices`, `activeBlankIdx`, `filledBlanks`, `feedbackBanner`, `isPenaltyLocked`), Almanac word discovery (`captureWordsFromQuestion`), answer submission & penalty handling (`handleAnswerSubmit`, `handleRevealWrongAnswer`, `handleInsertAccent`), order finalization (`finalizePartyOrder`, `finalizePhoneOrder`), and in-shift keyboard shortcuts (`Esc`, `A–D`/`1–4`, `Enter`).

---

## Components (`/src/components`)

### `/src/components/AlmanacCaptureOverlay.tsx` (67 lines)
Floating HUD notification overlay animating newly discovered `VocabItem` chips flying toward the Almanac word-count badge.

### `/src/components/AlmanacView.tsx` (744 lines)
Search, world, domain, sort, verb-pattern, weak-word, discovery, and part-of-speech filters plus dynamic `ES ↔ EN` Play Deck drill launcher, desktop 3-column grid, compact mobile horizontal swipeable deck, Almanac-only card TTS trigger, and `AlmanacWordModal` inspector.

### `/src/components/AlmanacWordModal.tsx` (321 lines)
Extracted Almanac Word Inspector modal displaying all forms, 5-tense verb conjugation table (Present, Preterite, Imperfect, Future, Conditional), regional Spain vs. Latin America dialect notes, café/everyday example sentences, synonyms, usage tips, and Almanac-only Spanish TTS playback buttons.

### `/src/components/AudioVolumeControl.tsx` (164 lines)
Reusable music & SFX mute toggle and volume slider control strip shared across menu, pause, and settings panels.

### `/src/components/BistroShopModal.tsx` (219 lines)
Exports reusable `BistroShopPanel` and `BistroShopModal` displaying Tips balance, 5-level upgrade pips (`Lv.1` base -> `Lv.5` max), rebalanced upgrade prices for the deflated Tips economy, and free `1..Owned` active tier toggles for custom challenge runs.

### `/src/components/Bistro3DViewerView.tsx` (685 lines)
Experimental Three.js WebGL 3D Bistro Diorama Viewer featuring a static curated isometric camera perspective (with desktop `16:9` / mobile `9:16` safe-frame preview guides and optional Orbit Inspect), automated PBR lighting + `RoomEnvironment` reflections, procedural `CanvasTexture` surfaces, and 6 selectable environments (*Classic Lounge*, *Abyssal Reef*, *Streetside*, *Moonlit Rooftop*, *Cyber Neon*, *Orbital Pod*).

### `/src/components/ElectricityWiringModal.tsx` (482 lines)
Interactive Breaker Panel wire-matching modal (`ResizeObserver`-backed terminal coordinates, drag/click cable paths) pairing 3–5 Spanish–English wires to restore power.

### `/src/components/FloatingTipPopupSVG.tsx` (250 lines)
Unified 60fps SVG renderer (`FloatingTipPopupLayerSVG` + `SmokePuffLayerSVG`) interpolating `SEAT_MATCH`, `CHECKOUT`, `BADGE`, `ALERT` floating popups and multi-lobe angry-walkout smoke clouds.

### `/src/components/HighlightableSpanishText.tsx` (390 lines)
Bilingual (`language?: 'es' | 'en'`) phrase/word matcher against `ALMANAC_CATALOG`, highlighting vocabulary tokens with clamped translation tooltips.

### `/src/components/IsometricCafeFloor.tsx` (1197 lines)
Full interactive 2.5D isometric café stage handling coordinate transforms, drag/pointer interactions (waiting parties, trays, packaging, pre-meal Tapas, Bistro Stylist), feathered radial golden ready-station gradients (`stationGoldenGlowGrad` / `stationGoldenOuterGrad`), `ResizeObserver` `lastPanelAnchorRef` epsilon guard, tabletop popups, starting-period diff banner, and orchestrating `/src/components/floor/*` layers (`KitchenZoneLayerSVG`, `DiningTablesLayerSVG`, `WaitingAndOverlayLayerSVG`, `FloorSharedWidgetsSVGs`). Re-exports `DrinkTarget`, `FLOOR_COORDS`, `getFloorPodiumAndQueueCoords`, `getSeatOffsetsForCapacity`, `getWaitingClusterOffsets`, and `BistroSuitEmblemSVG`.

### `/src/components/MainMenuView.tsx` (1195 lines)
Zero-scroll (`100dvh` `overflow-hidden`) Main Menu hub with mobile voxel diorama and desktop 2.5D bistro counter stage, quick `Continue Shift` + difficulty pace selector, dedicated `Service Map` entry, grouped `Study & Shop` card (Shop, Almanac, 55 Topics, Recipes), backup/audio Settings modal, and Playtest & Viewers modal (`Unlock All Shifts & Worlds`, `2D World Viewer`, `3D Diorama Viewer`).

### `/src/components/OrderTicketDrawer.tsx` (601 lines)
Extracted bilingual Order Ticket Drawer (`FeedbackBannerState`, `OrderTicketDrawer`) rendering guest speech bubble, Spanish/English prompt with vocabulary highlights, 2-choice / 4-choice / Scramble / Cloze / multi-blank `MESSAGE_CLOZE` inputs, accent toolbar, reveal-answer trigger, and Shift Guide shortcut.

### `/src/components/PowerOutageOverlay.tsx` (438 lines)
Full-screen pitch-black blackout mask with `requestAnimationFrame`-synced cursor flashlight beam cutout and glowing SVG electrical arcs anchored at the Breaker Panel.

### `/src/components/ScreenTransitionOverlay.tsx` (66 lines)
Full-screen black screen transition curtain that docks the animated walking `ServerWorkerSVG` sprite and loading label when entering/exiting gameplay shifts (`showLoader=true`) and performs a pure black fade (`showLoader=false`) for menu-to-menu navigation.

### `/src/components/ServerBriefingBubble.tsx` (116 lines)
Tap-to-advance opening speech bubble presented by `ServerWorkerSVG` upon entering a shift, summarizing newly unlocked features, characters, floor additions, and lessons before opening the Shift Guide.

### `/src/components/ServiceMapView.tsx` (932 lines)
Dedicated Campaign Service Map screen (`100dvh` fullscreen scenic winding route with compact floating world/shift HUD overlays on mobile; serpentine tabletop board on desktop) across all 12 Worlds and 120 Shifts, supporting `unlockAllLevels` playtest override.

### `/src/components/ShiftHudConsole.tsx` (256 lines)
Top-center floating shift HUD bar rendering guest progress gauge, 3 angry-strike hearts, animated score/tip pills, combo badge, Expert threshold bar, shift label, and Pause button.

### `/src/components/ShiftOverlays.tsx` (294 lines)
Orchestrates mid-shift `PAUSED` settings & navigation overlay, `GAME_OVER` retry modal, and end-of-shift `VictoryBillModal`.

### `/src/components/StudyShopHubView.tsx` (662 lines)
Grouped 4-tab Study & Shop Hub (`SHOP`, `ALMANAC`, `STEPS`, `CODEX`) hosting `BistroShopPanel`, `AlmanacView`, the 55 Conversation Topics, and 52 Grammar Recipes with exclusive Practice Setup modal.

### `/src/components/TutorialRecipeModal.tsx` (765 lines)
True two-page open physical book Shift Briefing (`~78–86%` viewport height, hardcover binding, locked `minmax(0,1fr)` columns preventing tap-to-expand width shifts, warm `ServerWorkerSVG` greeting, plain-English color+underline transformation rules, 4 visual Menu Examples, compact `ES → EN` expandable cards, and spread navigation).

### `/src/components/VictoryBillModal.tsx` (327 lines)
Animated itemized guest-check Victory Bill displaying `requestAnimationFrame` rolling number count-ups, correct/wrong question tally & accuracy, receipt ticks, `PAID · ¡LISTO!` rubber stamp slam, and post-shift navigation buttons.

### `/src/components/VoxelCustomerSVG.tsx` (925 lines)
Detailed inline SVG customer sprite renderer (`VoxelCustomerSVG` front & seated profiles, 5 regular variants + 8 archetypes including `WRITER`, `NERD`, `ARTIST`, `COUPLE`, moods, accessories, heart meters) delegating complex archetype/stylist SVG sub-trees to `/src/components/characters/SpecialArchetypeSVGs.tsx`, importing palettes from `/src/components/characters/characterPalettes.ts`, and re-exporting `ServerWorkerSVG` & `ChefWorkerSVG` from `/src/components/characters/WorkerSpritesSVGs.tsx`.

### `/src/components/WorldDecorSVGs.tsx` (16 lines)
Re-export barrel unifying all `/src/components/decor/*` props, artwork, and station SVG components (`ChilledDrinkSVG`, `DessertPlateSVG`, `CriticRosetteSVG`, `DiningFloorArtSVG`, `HostCarpetArtSVG`, `WorldWindowArtSVG`, `WorldPlanterArtSVG`, `HostLecternSVG`, `BistroEntranceDoorSVG`, `PhoneStationSVG`, `PackagingTableSVG`, `AcousticVinylStationSVG`, `TapasStandSVG`, `TableCandleDecorSVG`).

### `/src/components/WorldViewerView.tsx` (297 lines)
Playtest 2D World Viewer rendering `IsometricCafeFloor` across Worlds 1–12 and shift upgrade stages (`x1`, `x3`, `x4`, `x5`, `x6`, `x7`, `x10`), with toggles for Stylist makeovers, demo guests, and counter stations.

---

## Character, Decor, 3D & Floor Sub-Components (`/src/components/{bistro3d,characters,decor,floor}`)

### `/src/components/bistro3d/bistro3dThemes.ts` (267 lines)
Defines `Bistro3DThemeId`, `Bistro3DThemeSpec`, and `BISTRO_3D_THEMES` presets for the 6 experimental 3D diorama environments (*Classic Lounge*, *Abyssal Reef*, *Streetside*, *Moonlit Rooftop*, *Cyber Neon*, *Orbital Pod*).

### `/src/components/characters/characterPalettes.ts` (141 lines)
Stores `EYE_INK`, `SHADOW_INK`, `CharacterStyle` palette specs, `REGULAR_SPRITE_VARIANT_INDICES` (`5` regular sprites), and `CHARACTER_STYLES` variant lookup shared across customer, stylist, and worker sprites.

### `/src/components/characters/SpecialArchetypeSVGs.tsx` (616 lines)
Exports rich multi-layered inline SVG character head/torso components for reworked & new special characters (`WriterCharacterSVG`, `NerdCharacterSVG`, `ArtistCharacterSVG`, `CouplePartnerSVG`, 4-directional waving `BistroStylistSVG`) with soft radial golden ready glow, knit beanies, spectacles, bowties, crimson berets, paint smocks, striped couple attire, and stylist apron/candles.

### `/src/components/characters/WorkerSpritesSVGs.tsx` (608 lines)
Extracted `ChefWorkerSVG` and `ServerWorkerSVG` sprites with multi-directional facing, ladle/pan/tray/drink/dessert/tapas holding poses, and action animations.

### `/src/components/decor/CounterPropsSVGs.tsx` (163 lines)
Exports `ChilledDrinkSVG`, `DessertPlateSVG`, and `CriticRosetteSVG` tabletop prop graphics.

### `/src/components/decor/DiningFloorArtSVG.tsx` (752 lines)
Exports `DiningFloorArtSVG` custom-rendered isometric parquet/tile dining room flooring across Worlds 1–12.

### `/src/components/decor/HostCarpetArtSVG.tsx` (533 lines)
Exports `HostCarpetArtSVG` woven host-stand runner and waiting-zone carpet designs per world.

### `/src/components/decor/NewFloorPropsSVGs.tsx` (1067 lines)
Exports detailed inline SVG floor stations and luxury table makeover props (`AcousticVinylStationSVG` with golden radial glow, `TapasStandSVG`, `TapasPlateSVG`, and full draped velvet tablecloth + gold trim + world centerpieces `TableCandleDecorSVG`).

### `/src/components/decor/WallBotanicalDecorSVGs.tsx` (466 lines)
Exports `WorldWindowArtSVG` and `WorldPlanterArtSVG` world-themed bistro windows and potted botanicals.

### `/src/components/decor/TakeoutAndHostStationsSVGs.tsx` (747 lines)
Exports `HostLecternSVG` (with golden radial ready glow), `BistroEntranceDoorSVG`, `PhoneStationSVG`, and `PackagingTableSVG` interactive floor station SVG sprites.

### `/src/components/floor/floorCoords.ts` (265 lines)
Defines `DrinkTarget`, `FLOOR_COORDS` (including `VINYL`, `TAPAS`, `STYLIST` anchor coordinates), `getFloorPodiumAndQueueCoords`, `getSeatOffsetsForCapacity`, `getWaitingClusterOffsets`, and shared floor geometry bounds.

### `/src/components/floor/FloorSharedWidgetsSVGs.tsx` (515 lines)
Exports `BistroSuitEmblemSVG`, post-meal `PatienceHeartsBarSVG` with icy `10s` chill freeze badge, floor tap rings, station cooldown rings, action chain banner, and shared floor SVG gradients/icons.

### `/src/components/floor/KitchenZoneLayerSVG.tsx` (559 lines)
Renders the right-hand kitchen stage (`ChefWorkerSVG`, stove/pans, electrical breaker box, cyan ready-glow drink cooler, dessert stand, `Lv.55+` Tapas warmer stand, and 4 pass slots with drag-to-serve trays).

### `/src/components/floor/DiningTablesLayerSVG.tsx` (1044 lines)
Renders 2/4/6-seat isometric tables, pre-colored & dynamic chairs, contrasting-seat Artist highlights, main/pre-meal Tapas/post-meal Dessert dishes, full draped Stylist candle decor + orbiting 4-directional Stylist setup, dirty dishes, photo badges, patience hearts, seat-match popups, depth-sorted `AcousticVinylStationSVG`, and table drag-drop hitboxes.

### `/src/components/floor/WaitingAndOverlayLayerSVG.tsx` (393 lines)
Renders the host entrance door, podium, idle waving `BistroStylistSVG` helper beside the entrance planter, waiting line parties, telephone takeout station, packaging station, and dragged party/tray/drink/stylist ghost previews.

---

## Data & Curriculum (`/src/data`)

### `/src/data/almanacDetails.ts` (517 lines)
Generates detailed Word Inspector payloads (`getAlmanacWordDetails`) delegating special irregular verb tables and regional dialect notes to `almanacVerbData.ts`, handling gender/mass-noun forms, consonant-ending feminine adjective tips, composite verb pattern cues, sentences, synonyms, and plain-English usage tips.

### `/src/data/almanacVerbData.ts` (207 lines)
Stores `AlmanacVerbRow`, `AlmanacVerbTable`, `AlmanacSentenceExample`, Spain vs. Latin America `DIALECT_NOTES`, and 5-tense `SPECIAL_VERB_SPECS` (`v_ser`, `v_estar`, `v_hay`, `v_gustar`, `v_encantar`, `v_doler`, `v_interesar`).

### `/src/data/curriculum.ts` (1120 lines)
- **`WORLDS`:** Metadata array defining all 12 bistro worlds, star unlock thresholds, and gameplay mechanics unlocked per world.
- **`CURRICULUM_STEPS`:** Array defining all 52 grammar recipes with plain-English parenthetical summaries, conversational rule guides, and 4 examples per step.
- **`CAMPAIGN_LEVELS`:** Array mapping all 120 campaign shifts to worlds, primary/legacy steps, vocabulary focus shifts, and order targets.
- **`DifficultyProfile`, `getBaseShiftWeight`, `getDifficultyProfile`:** Pacing calculator computing 1★/2★/3★ guest weight targets, zero-upgrade-balanced heart intervals, spawn intervals, and goal/expert scores.

### `/src/data/lexicon.ts` (628 lines)
- **`SUBJECT_PRONOUNS`, `NOUN_LEXICON`, `ADJECTIVE_LEXICON`, `VERB_LEXICON`, `SER_CONJUGATION`, `ESTAR_CONJUGATION`, `HABER_PRESENT`, `REFLEXIVE_PRONOUNS`, `DINER_DISH_LABELS`:** Core early-world Spanish nouns, adjectives, verbs, pronouns, auxiliary conjugations, and customer dish labels.

### `/src/data/shiftGuides.ts` (345 lines)
Exports `STEP_VISUAL_GUIDES` assembled from `/src/data/guides/world01.ts`–`world12.ts` across all 52 grammar steps plus `getVisualGuideForShift(...)` dynamically composing server greetings, plain-English rule blocks, `HighlightToken` transformation pairs, and 4 menu examples for Vocab, Grammar, Rush, Boss, Topic, and Almanac shifts.

### `/src/data/guides/` (`types.ts` + `world01.ts` – `world12.ts`, 42 + 32..209 lines each)
- **`types.ts` (42 lines):** Defines `HighlightTokenRole`, `HighlightToken`, `VisualExamplePair`, `ShiftVisualGuideSpec`, and `StepGuideRecord`.
- **`world01.ts`–`world12.ts` (12 per-world modules):** Self-contained visual grammar guides (`WORLD01_GUIDES` – `WORLD12_GUIDES`) covering every primary step across Worlds 1–12 (`world01.ts`: 209 lines, `world02.ts`: 201 lines, `world03.ts`: 151 lines, `world04.ts`: 184 lines, `world05.ts`: 196 lines, `world06.ts`: 139 lines, `world07.ts`: 209 lines, `world08.ts`: 195 lines, `world09.ts`: 156 lines, `world10.ts`: 108 lines, `world11.ts`: 128 lines, `world12.ts`: 32 lines).

### `/src/data/spanishSynonyms.ts` (125 lines)
Extracted `SPANISH_SYNONYM_GROUPS`, lookup table, and `getSpanishSynonyms` helper separating distinct pairs (`saber`/`conocer`, `llevar`/`traer`, `tomar`/`coger`).

### `/src/data/topics.ts` (1193 lines)
- **`CURRICULUM_TOPICS`:** Array defining all 55 situational conversation topics (`topicNumber`, `sector`, `domains`, `vocabIds`, optional `matchSemanticTags`, and scripted `sampleDialogues`).

### `/src/data/vocabCatalog.ts` (724 lines)
Merges `lexicon.ts`, `vocabExpansion.ts`, and `vocabExtrasA2.ts` into `ALL_NOUNS`, `ALL_ADJECTIVES`, `ALL_VERBS`, `ALL_PHRASES`, builds `ALMANAC_CATALOG` & `VOCAB_BY_ID` (including `v_ser`, `v_estar`, `v_hay`, `v_gustar`, `v_encantar`, `v_doler`, `v_interesar`), re-exports `spanishSynonyms.ts`, and provides bidirectional lookup, contrast-guarded `areVocabItemsEquivalent`, and tolerance helpers.

### `/src/data/vocabExpansion.ts` (784 lines)
Mid- and late-world nouns (`EXPANSION_NOUNS`), adjectives (`EXPANSION_ADJECTIVES`), verbs (`EXPANSION_VERBS`), and functional phrases (`PHRASE_LEXICON`).

### `/src/data/vocabExtrasA2.ts` (290 lines)
Core high-frequency CEFR A2 additions (`EXTRA_A2_NOUNS`, `EXTRA_A2_ADJECTIVES`, `EXTRA_A2_VERBS` including upgraded `saber`/`conocer` & reflexives, `EXTRA_A2_PHRASES`).

### `/src/data/worldThemes.ts` (803 lines)
- **`WorldWindowStyle`, `WorldPlantStyle`, `WorldThemePalette`, `WORLD_THEMES`, `getWorldTheme`:** Palette dictionary customizing walls, trim, counters, carpets, furniture, windows, and plants across Worlds 1–12.

---

## Simulation & Language Engine (`/src/engine`)

### `/src/engine/contextualVocab.ts` (7 lines)
Modular re-export barrel preserving public exports from `/src/engine/vocab/topicAndAlmanacDrills.ts`.

### `/src/engine/vocab/specialNounFrames.ts` (900 lines)
Custom contextual cloze sentence builders (`SPECIAL_NOUN_FRAMES`) for abstract, time, weather, body, clothing, and everyday A2 nouns.

### `/src/engine/vocab/vocabFrameBuilders.ts` (783 lines)
Part-of-speech contextual frame builders (`buildNounFrames`, `buildAdjectiveFrames`, `buildVerbFrames`, `buildPhraseFrames`, `buildSpecialVerbFrames`, `escapeRegExp`) with mass-noun, reflexive, impersonal, and Unicode word-boundary phrase handling.

### `/src/engine/vocab/topicAndAlmanacDrills.ts` (678 lines)
Exports `ContextualVocabBuildResult`, `buildContextualVocabTicket`, `buildWordTranslationTicket`, `buildTopicTicket`, and `buildAlmanacTranslationTicket`.

### `/src/engine/floatingPopups.ts` (156 lines)
Defines `FLOATING_TIP_DURATION_SEC` (1.4s), `SMOKE_PUFF_DURATION_SEC`, `FloatingTipPopup` and `SmokePuffParticle` contracts, builders (`createSeatMatchFloatingPopup`, `createCheckoutFloatingPopup`, `createBadgeFloatingPopup`, `createAlertFloatingPopup`, `createSmokePuff`), and simulation steppers (`tickFloatingPopups`, `tickSmokePuffs`).

### `/src/engine/floorPathfinding.ts` (367 lines)
Exports `ObstacleRect`, `TAKEOUT_STATIONS_OBSTACLE`, `getTableServiceAnchor`, `resolveWalkableFloorPoint`, and turn-penalized orthogonal Dijkstra grid pathfinding (`computeOrthogonalPath`) extracted from `tableProgression.ts`.

### `/src/engine/floorSimHelpers.ts` (280 lines)
Defines `PendingPartySpec`, `FloorSimState` (including `floatingPopups`, `smokePuffs`, `floorTapRing`, vinyl & stylist timers/uses/`stylistTargetFinishSec`/`elapsedShiftSec`), floor/station timing constants (`DRINK_CALM_FREEZE_SEC`, `VINYL_*`, `STYLIST_*`, `TAPAS_EATING_SECONDS`), initializers (`createInitialPassSlots`, `createInitialChef`, `createInitialServer`), `isSameServerTask`, `computeServerWaypoints`, `resolveStationWalkDestination`, and `resolveStationArrivalFacing`.

### `/src/engine/floorTickEngine.ts` (532 lines)
Pure 60fps simulation coordinator (`stepFloorTick`, `FloorTickInput`, `FloorTickOutput`) handling starting period, outage triggers, waiting queue patience, spawning, device/vinyl timers, continuous Stylist setup smoke puffs & dynamic `(shiftLength - 30s)` cooldown pacing, and delegating to `/src/engine/floor/{chefAndPhoneTick,seatedTablesTick,serverWorkerTick}.ts`.

### `/src/engine/floor/` (`tickContext.ts`, `chefAndPhoneTick.ts`, `seatedTablesTick.ts`, `serverWorkerTick.ts`)
- **`tickContext.ts` (86 lines):** Shared mutable tick state contract (`FloorTickContext`) including vinyl, stylist finish target, elapsed shift seconds, and tapas availability.
- **`chefAndPhoneTick.ts` (347 lines):** Chef stove/pass walk, incoming telephone takeout milestones, vinyl-suppressed ring annoyance & expiration, and packaging completion (`tickChefAndPhoneOrders`).
- **`seatedTablesTick.ts` (385 lines):** Seated party phase transitions, tourist photo readiness, Nerd `-2♥` phone noise drain, Couple & candle-decor patience scaling, `10s` chilled drink freeze, pre-meal Tapas nibble freeze timer, post-meal Dessert loop, and checkout popups (`tickSeatedTables`).
- **`serverWorkerTick.ts` (827 lines):** Autonomous Server task validity, destination lookup, orthogonal waypoint stepping, arrival facing, and station/table execution (`tickServerWorker`) including drink chill freeze, pre-meal Tapas appetizer delivery, post-meal Dessert, and Vinyl activation.

### `/src/engine/levelIntroBriefs.ts` (202 lines)
Dynamic generator (`buildLevelIntroBrief`) producing concise opening briefing speech, highlight chips, and proceed cues from `LevelConfig`, `CURRICULUM_STEPS`, table diff summaries, and mechanic/customer archetype unlock thresholds (including Writer, Nerd, Business Woman, Vinyl, Artist, Stylist, Couple, pre-meal Tapas, and Shift `x6` pre-colored chairs).

### `/src/engine/messageScenarios.ts` (118 lines)
Assembles `SCENARIO_BLUEPRINTS` from `/src/engine/scenarios/{world2Scenarios,worlds3To12Scenarios}.ts` and exports `ModularMessageResult`, `ScenarioBlueprint`, `getEligibleScenarioIdsForWorld`, and `buildModularMessageCloze`.

### `/src/engine/scenarios/` (`types.ts`, `world2Scenarios.ts`, `worlds3To12Scenarios.ts`)
- **`types.ts` (29 lines):** Defines `ModularMessageResult`, `ScenarioBlueprint`, `pick`, and `shuffle`.
- **`world2Scenarios.ts` (993 lines):** Exports `WORLD2_SCENARIO_BLUEPRINTS` (World 2+ multi-sentence Mini-Note blueprints).
- **`worlds3To12Scenarios.ts` (882 lines):** Exports `WORLDS3_TO_12_SCENARIO_BLUEPRINTS` (Worlds 3–12 Mini-Note blueprints).

### `/src/engine/narrativeEngine.ts` (510 lines)
- **`NarrativeContext`, `ProceduralNarrativeResult`, `makeUniqueChoices`, `buildNarrativeContext`, `buildProceduralNarrativeScenario`:** Procedural generator producing state-tracked multi-sentence `MESSAGE_CLOZE` templates across Worlds 2–12.

### `/src/engine/numbersTimeEngine.ts` (330 lines)
- **`UNITS` – `HUNDREDS_F`, `SPANISH_MONTHS`, `SPANISH_DAYS`, `SPANISH_ORDINALS`, `numberToSpanishWords`, `numberToEnglishWords`, `formatSpanishClockTime`, `buildNumberAcceptedAlternatives`:** Cardinal number spellers (`0–9,999`), calendar/ordinal tables, clock-time formatter, and answer alternatives.

### `/src/engine/questionGenerator.ts` (758 lines)
- **`pickNonRepeatingQuestion`, `generateVocabQuestion`, `generateWordTranslationQuestion`, `generateQuestionForTopic`, `generateAlmanacTranslationQuestion`, `generateMessageClozeQuestion`, `getWorldAppliedGrammarSteps`, `generateQuestionForLevel`, `generateQuestionForStep`, `validateSpanishAnswer`:** Question orchestration, recent-prompt deduplication, step routing, and strict accent/synonym validation.

### `/src/engine/shiftInitialization.ts` (492 lines)
Exports `PartyFactoryContext`, `ShiftSetupResult`, `buildWaitingPartyEntity`, `buildIncomingPhoneCallEntity`, `computeShiftSeed`, and `buildShiftSetup` using per-restart entropy for varied shift RNG alongside layout/critic/outage/phone/stylist table-count cap & shift-duration finish target/vinyl initialization.

### `/src/engine/shiftSession.ts` (382 lines)
- **`ShiftSessionTracker`, `TableGenerationContext`, `buildShiftWeightDeck`, `buildPracticeWeightDeck`, `createShiftSessionTracker`, `drawNextShiftVocabId`, `drawNextScenarioId`, `shouldServeMessageNote`, `chooseWeightedInputMode`, `recordGeneratedTicket`:** Shift deduplication and Weight `1/3/5` pacing tracker.

### `/src/engine/shiftTicketHelpers.ts` (180 lines)
Exports `ACCENT_CHARS`, `PASTEL_BUTTON_STYLES`, `REVEAL_ANSWER_COST`, `buildEffectiveLevelConfig`, `pickStepForTicket`, `checkQuestionHasUncollectedWord`, and `getTableBadgeCoords`.

### `/src/engine/spanishCommands.ts` (122 lines)
Exports Spanish imperative & subjunctive helpers (`getSubjunctiveBase3sg`, `getAffirmativeTuCommand`, `getNegativeTuCommand`, `getUstedCommand`).

### `/src/engine/spanishHelpers.ts` (713 lines)
General bilingual string/array helpers, determiners, noun semantics (`isMassNoun`, `isCountableConcreteNoun`, `isPhysicalNoun`), `getDynamicComplementsForVerb`, English/Spanish verb conjugators, and scramble trap injectors.

### `/src/engine/spawnPacing.ts` (258 lines)
Modular customer-spawn pacing and queue-overflow simulator exporting `estimateAverageTableCycleSec`, `getDifficultySpawnIntervalMs`, `computeBalancedSpawnIntervalMs`, `estimateShiftDurationSec`, and `auditShiftPacing`.

### `/src/engine/spiralSelector.ts` (96 lines)
Implements `buildWeakConceptIdSet` and `selectSpiralItem` to prioritize unseen Almanac words, failed questions, and current-shift items during content selection.

### `/src/engine/tableProgression.ts` (907 lines)
Defines guest name/color/archetype pools (`WRITER`, `NERD`, `BUSINESS_WOMAN`, `ARTIST`, `COUPLE`, `REGULAR`), seat-rotation helpers, `Shift x6+` pre-colored chair generators (`buildInitialSeatColorsForTable`), deterministic shift layouts (`getLayoutForShiftNumber`, `getTableLayoutForCustomSession`, `computeLevelFloorDiff`, `buildInitialTableSlots`), party-size/interval generators, and re-exports pathfinding primitives from `./floorPathfinding`.

### `/src/engine/verbShiftCards.ts` (488 lines)
Builds Shift Guide Situational Verb Cards (`buildSituationalVerbCard`, `getGrammarShiftFeaturedVerbs`) pairing infinitives and English meanings with contextual speaker/tense pills and beginner usage cues.

---

## Grammar Step Generators (`/src/engine/grammar`)

### `/src/engine/grammar/types.ts` (34 lines)
Defines `StepBuildOutput` and `StepBuildContext` TypeScript interfaces shared across the grammar step builder modules.

### `/src/engine/grammar/articlesNounsSteps.ts` (7 lines)
Re-export barrel routing `buildArticlesNounsStep` and `uniqueFourChoices` from `./determinersPrepositionsSteps`.

### `/src/engine/grammar/articlesCoreSteps.ts` (490 lines)
Exports `uniqueFourChoices` and `buildCoreArticleAdjectiveStep` covering Step 1 (`el/la`), Step 2 (`un/una` & plurals), Step 3 (adjective agreement), and Step 5 (`con/sin`, `al/del`).

### `/src/engine/grammar/determinersPrepositionsSteps.ts` (929 lines)
Exports `buildArticlesNounsStep` delegating Steps 1/2/3/5 to `articlesCoreSteps.ts` and implementing Steps 17, 18, 33, 45, and 51.

### `/src/engine/grammar/clausesNumbersSteps.ts` (7 lines)
Re-export barrel routing `buildClausesNumbersStep` and `uniqueFourChoices` from `./clausesCohesionSteps`.

### `/src/engine/grammar/clausesCohesionSteps.ts` (1215 lines)
Exports `buildClausesNumbersStep` handling Steps 31–32, 34–35, 37–38, 40, and 52 while delegating Steps 41–43 to `numbersTimeQuestionsSteps.ts`.

### `/src/engine/grammar/numbersTimeQuestionsSteps.ts` (567 lines)
Exports `buildNumbersTimeQuestionsStep` implementing Step 41 (numbers `0–9,999` & ordinals), Step 42 (clock time & dates), and Step 43 (interrogatives & tildes).

### `/src/engine/grammar/pronounsCommandsSteps.ts` (990 lines)
Dedicated builders for Steps 14–16 (`gustar`-type verbs & reflexives), Steps 19–21 (direct, indirect & attached pronouns), Step 36 (`usted`/affirmative `tú` commands), Step 39 (double object pronouns), and Step 50 (negative `tú` commands).

### `/src/engine/grammar/verbsTenseSteps.ts` (7 lines)
Lightweight dispatcher routing verb & tense steps to `verbsPresentSteps.ts` and `verbsPastFutureSteps.ts`.

### `/src/engine/grammar/verbsPresentSteps.ts` (984 lines)
Step builders for present-tense and core verb steps (Steps 4, 6, 7, 8, 9–13, 44, 46).

### `/src/engine/grammar/verbsPastFutureSteps.ts` (1117 lines)
Step builders for progressive, future, preterite, present perfect, imperfect, preterite-vs-imperfect, conditional, and spelling-shift preterite steps (Steps 22–30, 47–49).

---

## Types & Utilities (`/src/types`, `/src/utils`)

### `/src/types/game.ts` (541 lines)
- **`Gender` – `PhraseEntry`:** Core vocabulary domain, semantic tag, conjugation, and lexicon entry contracts.
- **`InputMode` – `TicketQuestion`:** Question payload, answer mode, and bistro visual styling types.
- **`TableCapacity` – `FloorTapRing`:** Dining floor (decorated candle state, tapas & calm freeze fields), pass ticket, tap ring, and phone-takeout runtime entity state contracts.
- **`StationWalkKind` – `ChefWorkerState`:** Autonomous Server and Chef state (`GIVE_TAPAS`, `USE_VINYL`, `ASSIGN_STYLIST`), direction, and task queue interfaces.
- **`StepDefinition` – `PlayerProgressState`:** Curriculum, navigation, custom practice session, and persisted save-data interfaces.

### `/src/utils/mobileViewport.ts` (65 lines)
Defines `MOBILE_MEDIA_QUERY`, `getIsMobileViewport()`, `useIsMobileViewport()` (reactive `@custom-variant mobile` JS hook), and `useTransientScrollListener()` for `.bistro-scroll-transient` scrollbars.

### `/src/utils/progressStorage.ts` (527 lines)
Manages 5-level shop upgrades (`BISTRO_UPGRADES`, `getUpgradeEffects`), `v2 -> v3` save migration, `localStorage` persistence, JSON export/import, star-gating, purchase/active-tier mutators, and Almanac/wrong-question tracking.

### `/src/utils/spanishTts.ts` (82 lines)
Web Speech API Spanish Text-to-Speech helper (`isSpanishTtsSupported`, `speakSpanish`, `stopSpanishSpeech`) used strictly inside the Almanac UI.

### `/src/utils/sound.ts` (1038 lines)
- **`OstTrackInfo` – `AudioPrefs`:** Menu jazz track, 3 shift OST tracks, `.ogg` SFX entries, rebalanced attached MP3s, 6 Public Domain cooking variations, and audio preferences key.
- **`SoundEngine`:** Howler bank caching, menu/shift OST looping & crossfading, gesture unlock, balanced gameplay SFX cues (`playTapasServe`, `playVinylStart`, `playStylistDecoratePoof`, `playPutPlate`), and mute/volume-synced cooking & electric outage loops.
