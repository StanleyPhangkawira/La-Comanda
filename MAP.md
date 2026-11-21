# Repository Map

Complete directory and file inventory of **The Pass (La Comanda)**, derived strictly from direct code and document inspection.

---

## Directory Tree

- `/`
- `/.github`
- `/.github/workflows`
- `/public`
- `/public/assets`
- `/public/assets/aistudio`
- `/public/audio`
- `/public/audio/ost`
- `/public/audio/sfx`
- `/scripts`
- `/src`
- `/src/components`
- `/src/components/characters`
- `/src/components/decor`
- `/src/components/decor/props`
- `/src/components/diorama2d`
- `/src/components/diorama2d/floors`
- `/src/components/diorama2d/scene`
- `/src/components/diorama2d/viewer`
- `/src/components/diorama2d/walls`
- `/src/components/diorama3d`
- `/src/components/diorama3d/experimental`
- `/src/components/floor`
- `/src/components/menu`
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

## Root (`/`) & CI (`/.github`)

### `/.env.example` (2 lines)
Declares the `GEMINI_API_KEY=` environment variable template placeholder.

### `/.gitignore` (9 lines)
Ignores dependency, build, coverage, OS, log, and `.env*` files while keeping `.env.example` tracked.

### `/.github/workflows/build-apk.yml` (94 lines)
GitHub Actions workflow that builds the Vite web bundle (`dist/`), initializes Capacitor Android (`com.thepass.game`), enforces sensor-landscape immersive fullscreen in `AndroidManifest.xml` / `MainActivity.java`, compiles a debug APK via Gradle, and uploads `the-pass-android-apk`.

### `/index.html` (24 lines)
HTML entry point configuring page title, OpenGraph/Twitter metadata, Google Fonts (`Fraunces`, `Fredoka`, `JetBrains Mono`, `Plus Jakarta Sans`), and mounting `/src/main.tsx`.

### `/metadata.json` (7 lines)
Applet manifest defining app title, summary, empty frame permissions, and `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`.

### `/package.json` (42 lines)
Package manifest configuring React 19, Vite 8, Tailwind CSS v4, Three.js, Howler, Lucide, Motion, `@google/genai`, Express, and `dev`, `build`, `preview`, `clean`, `lint`, and `verify:curriculum` scripts.

### `/tsconfig.json` (29 lines)
TypeScript compiler configuration targeting ES2022 with `react-jsx` JSX emit, `@/*` path mapping, bundler module resolution, and `noEmit: true`.

### `/vite.config.ts` (26 lines)
Vite bundler configuration enabling React and Tailwind CSS v4 plugins, `@` path aliasing, port 3000 dev/HMR settings, and `DISABLE_HMR` toggle support.

### `/bun.lock` (649 lines)
Resolved Bun lockfile pinning workspace dependency ranges, exact npm package versions, transitive dependencies, and SHA-512 integrity hashes.

### `/CURRICULUM_120_LEVELS_TOPICS_RECIPES.md` (368 lines)
- **`## 1. Runtime Mechanics & Key Engine Rules` (`### 1.1` – `### 1.3`):** Runtime specification documenting shift weight decks (`Weight 1 / 3 / 5`), star difficulty pacing curves, table/chair capacities, Topics/Recipes floor overrides, and early-level verb fallback behavior.
- **`## 2. All 120 Campaign Levels` (`### World 1: Welcome to the Café` – `### World 12: Connected A2 Fluency`):** Per-world shift tables detailing level numbers, titles, primary/review steps, vocabulary pools, and party-size distributions across Worlds 1–12.
- **`## 3. Topics Tab — All 55 Conversation Topics (CURRICULUM_TOPICS)`:** Reference table listing all 55 conversation topics, world placement, vocab pools, and dialogue generators.
- **`## 4. Recipe Book Tab — All 52 Grammar Recipes (CURRICULUM_STEPS)`:** Reference table listing all 52 grammar steps, rule summaries, input modes, verb pools, and primary/review shifts.

### `/GAMEPLAY_AND_DECOR_120_LEVELS.md` (252 lines)
- **`## 1. Global Systems, Unlock Pacing & Spacing Audit` (`### 1.1` – `### 1.4`):** Non-language milestone unlock matrix (`Shifts 1–120`), intra-world `x1`/`x3`/`x5`/`x7` decoration cadence, World 1–12 visual theme & asset-reuse table, Shop upgrade/archetype/difficulty curves, and spacing audit notes.
- **`## 2. All 120 Levels — Gameplay & Decoration Breakdown` (`### World 1` – `### World 12`):** Level-by-level tables mapping exact floor layouts, seat changes, base order/spawn values, gameplay introductions, and decoration changes across all 120 shifts.

### `/MAP.md`
This repository inventory document mapping every directory, file path, approximate line count, and primary responsibility across the codebase.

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
- 34 static PNG visual reference images: `image_03f2e896.png`, `image_2160237f.png`, `image_21c5e0b7.png`, `image_230bd5d4.png`, `image_25580534.png`, `image_255a5873.png`, `image_25aa2aa4.png`, `image_25d2ed27.png`, `image_266ef0fd.png`, `image_288222b5.png`, `image_2b59dcd8.png`, `image_31b0ff3e.png`, `image_3d6672a2.png`, `image_4723e417.png`, `image_4cacb699.png`, `image_4ee7b3d2.png`, `image_52639630.png`, `image_52eb6d74.png`, `image_5db9000b.png`, `image_5ee0f07b.png`, `image_607929cb.png`, `image_6c4cf619.png`, `image_715a0bd8.png`, `image_71c13ed7.png`, `image_79db0cef.png`, `image_950f003d.png`, `image_ada18126.png`, `image_ba03e533.png`, `image_bcc14dbe.png`, `image_cb3d027d.png`, `image_ce6c5f30.png`, `image_e5a6e26d.png`, `image_e6cd0b0f.png`, `image_fb94828c.png`.
- 11 MP3 music & SFX assets (`alex-morgan-jazz-study-music-563581_69a04082.mp3`, `hitslab-jazz-restaurant-cafe-626446_8a4ba936.mp3`, `freesound_community-short-jazz-solo-79737_8d75e997.mp3`, `freesound_community-electricity-101990_45d476be.mp3`, `universfield-bell-ring-123742_9417bd15.mp3`, `u_byub5wd934-cashier-quotka-chingquot-sound-effect-129698_ae6702f6.mp3`, `vadim_makes_sound-vintage-cash-drawer-open-1-547824_d3adec6c.mp3`, `u_o8xh7gwsrj-correct_answer_toy_bi-bling-476370_0de91cf7.mp3`, `alexzavesa-clinking-coins-4-468430_1d656123.mp3`, `alexzavesa-clinking-coins-7-468427_c79564dc.mp3`, `universfield-coin-drop-229314_af8a9ec4.mp3`) played via `/src/utils/sound.ts`.

### `/public/audio/ost/` (Background Music Assets)
- `atlasaudio-relaxing-jazz-621593.mp3`, `atlasaudio-upbeat-swing-625742.mp3`, `bossa_town.mp3`: Three MP3 soundtrack files loaded and crossfaded during shifts by `SHIFT_OST_TRACKS` in `/src/utils/sound.ts`.

### `/public/audio/sfx/` (Sound Effect Assets)
- `angry_strike.ogg`, `cook_boil_1.mp3`, `cook_boil_2.mp3`, `cook_chop_1.mp3`, `cook_chop_2.mp3`, `cook_fry_1.mp3`, `cook_fry_2.mp3`, `cook_sizzle.ogg`, `dish_take_1.ogg`, `dish_take_2.ogg`, `drink_clink_1.ogg`, `drink_clink_2.ogg`, `error_buzz.ogg`, `guest_arrive.ogg`, `menu_close.ogg`, `menu_open.ogg`, `order_bell.ogg`, `plate_put_1.ogg`, `plate_put_2.ogg`, `seasoning_shake.ogg`, `seat_pop.ogg`, `shift_victory.ogg`, `stove_ignite.ogg`, `ui_back.ogg`, `ui_click.ogg`, `ui_node.ogg`: Twenty `.ogg` SFX files plus six Public Domain `.mp3` cooking variations mapped to `SFX_PATHS` in `/src/utils/sound.ts`.

---

## Core Application (`/src`)

### `/src/main.tsx` (5 lines)
React entry point mounting `<App />` and importing global styles from `./index.css` into `#root`.

### `/src/index.css` (1117 lines)
- **`@import "tailwindcss";`, `@custom-variant mobile`, `@theme`, `html, body, #root`:** Tailwind CSS v4 import, mobile/landscape/desktop media variants, universal `100dvh` overflow-hidden viewport lock, font-family CSS variables, and `.bistro-scroll-none` / `.bistro-scroll-transient` scrollbar utilities.
- **Motion & diorama keyframes:** UI shakes, waving stylist, golden station ready pulse, chef walk/stir, stove flame/boil/bell, Almanac capture flight, electrical arcs, telephone ring waves, `.diorama-motion-paused` freeze class for static AI captures/editor mode, tactile `.cozy-*` slab utilities, and `prefers-reduced-motion` accessibility overrides.

### `/src/App.tsx` (984 lines)
Top-level application shell composing `useShiftFloorController`, `useOrderTicketController`, `useShiftLifecycle`, `useShiftAudioLoops`, `usePlaytestShiftSettings`, and `useScreenTransition`:
- Manages persisted player progress, campaign/custom session state, screen routing (`MAIN_MENU`, `SERVICE_MAP`, `STUDY_HUB`, `PLAYING`, `PLAYTEST_STUDIO`), `compactTableFront` sync for 3D campaign shifts, and vocabulary hint suppression.
- Delegates shift audio loops, Playtest flags, screen curtain transitions, shift start/win/loss lifecycle, and active shift rendering (`PlayingShiftStage`) to dedicated hooks and stage components.

---

## React Hooks (`/src/hooks`)

### `/src/hooks/useFloorDragController.ts` (604 lines)
Shared pointer drag-and-drop & hit-testing controller unified across both `IsometricCafeFloor` and `DioramaCafeFloor`, supporting waiting-party drag with scroll-wheel seat rotation, ready pass-tray serving, drink/dessert/tapas delivery, packaging drop, and Bistro Stylist assignment.

### `/src/hooks/useFloorStationHandlers.ts` (568 lines)
Extracted station interaction and arming callbacks (`handleSelectReadyTray`, `handleClickPassSlot`, `handleClickCoolerStation`, `handleGiveDrink`, `handleUsePodium`, `handleClickDessertStation`, `handleGiveDessert`, `handleClickTapasStation`, `handleGiveTapas`, `handleUseVinyl`, `handleAssignStylist`, `handleClickElectricityPanel`, `handleClickPhone`, `handleClickPackagingTable`, `handleDragServePackaging`) consumed by `useShiftFloorController`.

### `/src/hooks/useFloorTableAndNavHandlers.ts` (359 lines)
Extracted dining table, drag-serve, and floor walk navigation handlers (`handleSeatPartyImmediate`, `handleClickTable`, `handleClickFloor`, `handleDragServeTray`) consumed by `useShiftFloorController`.

### `/src/hooks/useOrderTicketController.ts` (719 lines)
Encapsulates order-ticket input state (`clozeInput`, `selectedScrambleIndices`, `activeBlankIdx`, `filledBlanks`, `feedbackBanner`, `isPenaltyLocked`), Almanac word discovery (`captureWordsFromQuestion`), answer submission & penalty handling (`handleAnswerSubmit`, `handleRevealWrongAnswer`, `handleInsertAccent`), order finalization (`finalizePartyOrder`, `finalizePhoneOrder`), and in-shift keyboard shortcuts (`Esc`, `A–D`/`1–4`, `Enter`).

### `/src/hooks/usePlaytestShiftSettings.ts` (140 lines)
Manages Playtest sandbox toggles (`unlockAllLevels`, `playtestMode`, `playtestBarOpen`, `playtestInfPatience`, `playtestAutoFill`, `playtestSpeed`, `playtestBlackoutBg`, custom background upload/clear) and persisted `ShiftVisualStyle` (`CLASSIC` | `DIORAMA` | `THREE_D`) preference (`la_comanda_visual_style`).

### `/src/hooks/useScreenTransition.ts` (97 lines)
Encapsulates black curtain screen transition timing (`runBlackTransition`, `navigateWithTransition`) and walking-server loader vs. fast-fade transition state.

### `/src/hooks/useShiftAudioLoops.ts` (104 lines)
Coordinates audio preferences (`musicVolume`, `sfxVolume`, mute toggles), menu vs. shift OST playback, and continuous cooking / electrical outage / Stylist decorating sound loops.

### `/src/hooks/useShiftFloorController.ts` (461 lines)
Core floor simulation hook running the 60fps `requestAnimationFrame` `stepFloorTick` loop (including dynamic `getRoomExtraObstacles`, configurable `simSpeedMultiplier`, `infinitePatience`, and `autoFillOrders` playtest hooks), managing station arming & active ticket derivation, and composing `useFloorStationHandlers` and `useFloorTableAndNavHandlers`.

### `/src/hooks/useShiftLifecycle.ts` (482 lines)
Encapsulates shift startup/restart (`startNewShift` via `buildShiftSetup`), victory/game-over/angry-strike/stale-menu monitoring `useEffect`, progress persistence (`recordShiftClear` / `addBonusTips`), and Playtest instant-action callbacks (`handlePlaytestSpawnGuest`, `handlePlaytestFastCook`, `handlePlaytestBusAll`, `handlePlaytestToggleOutage`, `handlePlaytestWinShift`).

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

### `/src/components/DioramaCafeFloor.tsx` (955 lines)
Production-ready 2.5D one-point perspective Diorama gameplay stage with 100% mechanical parity to `IsometricCafeFloor`:
- Imperative 60fps spring-damped camera (`svgRef.setAttribute('viewBox', ...)` with zero React re-renders per frame), responsive to custom room outer bounds and `roomLayoutRev`.
- Delegates drag-and-drop to `useFloorDragController`, shared gradients/filters to `FloorSharedSvgDefs`, upgrade flags to `floorUpgradeVisualFlags`, custom room elevations/props/lighting washes to `DioramaCustomExtrasSVG`, and scene layers to `DioramaPerspectiveSceneSVG`; manages outage breaker-panel anchor tracking, AI-Assist framing, and Whole Room Editor direct-drag capture.

### `/src/components/ElectricityWiringModal.tsx` (482 lines)
Interactive Breaker Panel wire-matching modal (`ResizeObserver`-backed terminal coordinates, drag/click cable paths) pairing 3–5 Spanish–English wires to restore power.

### `/src/components/FloatingTipPopupSVG.tsx` (250 lines)
Unified 60fps SVG renderer (`FloatingTipPopupLayerSVG` + `SmokePuffLayerSVG`) interpolating `SEAT_MATCH`, `CHECKOUT`, `BADGE`, `ALERT` floating popups and multi-lobe angry-walkout smoke clouds.

### `/src/components/HighlightableSpanishText.tsx` (390 lines)
Bilingual (`language?: 'es' | 'en'`) phrase/word matcher against `ALMANAC_CATALOG`, highlighting vocabulary tokens with clamped translation tooltips.

### `/src/components/IsometricCafeFloor.tsx` (692 lines)
Classic 2.5D isometric café stage delegating drag/pointer interactions to `useFloorDragController`, shared SVG gradients to `FloorSharedSvgDefs`, upgrade flags to `floorUpgradeVisualFlags`, and floor layers to `/src/components/floor/*`, while managing `ResizeObserver` breaker-panel tracking, tabletop popups, and starting-period diff banner.

### `/src/components/MainMenuView.tsx` (669 lines)
Zero-scroll (`100dvh` `overflow-hidden`) desktop Main Menu hub coordinating `BistroCounterDioramaSVG`, `MainMenuMobileView` (mobile layout), `MainMenuSettingsModal` (backup/audio), and `MainMenuPlaytestModal` (`Unlock All`, `2D Diorama Playtest Sandbox`, `Classic 2D World Viewer`).

### `/src/components/OrderTicketDrawer.tsx` (601 lines)
Extracted bilingual Order Ticket Drawer (`FeedbackBannerState`, `OrderTicketDrawer`) rendering guest speech bubble, Spanish/English prompt with vocabulary highlights, 2-choice / 4-choice / Scramble / Cloze / multi-blank `MESSAGE_CLOZE` inputs, accent toolbar, reveal-answer trigger, and Shift Guide shortcut.

### `/src/components/PlayingShiftStage.tsx` (492 lines)
Active gameplay shift stage extracted from `App.tsx`, mounting `World1Hybrid3DFloor`, `DioramaCafeFloor`, or `IsometricCafeFloor` alongside `ShiftHudConsole`, `PlaytestShiftToolbar`, `OrderTicketDrawer`, `ShiftOverlays`, `ServerBriefingBubble`, `TutorialRecipeModal`, `AlmanacCaptureOverlay`, `ElectricityWiringModal`, and `PowerOutageOverlay`.

### `/src/components/PlaytestShiftToolbar.tsx` (189 lines)
Collapsible in-shift Playtest debug toolbar (`∞ Patience`, `Auto-Fill`, `1x/2x`, `+Guest`, `Fast Cook`, `Bus All`, `Outage`, `Win`, blackout/custom background upload) rendered over `PlayingShiftStage` when Playtest mode is active.

### `/src/components/PlaytestStudioView.tsx` (1560 lines)
Unified **Playtest Studio** merging 3D Diorama, 2D Diorama, and Classic 2D across both **Playtest** and **Inspect** modes:
- Opens in 3D Diorama Playtest by default with live renderer switching (`THREE_D` / `DIORAMA_2D` / `CLASSIC_2D`), optional live in-game `ShiftHudConsole`, collapsible studio dock (`PlaytestStudioTopBars`, `PlaytestStudioBottomDock`), 3D-only gating for the 5 bespoke experimental PBR worlds, Expanded 9-table room toggle across both 3D & 2D Diorama, and the upgraded Whole Room Editor (`useDioramaRoomEditor` + `useRoomCustomizationState`).

### `/src/components/PowerOutageOverlay.tsx` (438 lines)
Full-screen pitch-black blackout mask with `requestAnimationFrame`-synced cursor flashlight beam cutout and glowing SVG electrical arcs anchored at the Breaker Panel.

### `/src/components/ScreenTransitionOverlay.tsx` (65 lines)
Full-screen black screen transition curtain that docks the animated walking `ServerWorkerSVG` sprite and loading label when entering/exiting gameplay shifts (`showLoader=true`) and performs a pure black fade (`showLoader=false`) for menu-to-menu navigation.

### `/src/components/ServerBriefingBubble.tsx` (116 lines)
Tap-to-advance opening speech bubble presented by `ServerWorkerSVG` upon entering a shift, summarizing newly unlocked features, characters, floor additions, and lessons before opening the Shift Guide.

### `/src/components/ServiceMapView.tsx` (931 lines)
Dedicated Campaign Service Map screen (`100dvh` fullscreen scenic winding route with compact floating world/shift HUD overlays on mobile; serpentine tabletop board on desktop) across all 12 Worlds and 120 Shifts, supporting `unlockAllLevels` playtest override.

### `/src/components/ShiftHudConsole.tsx` (295 lines)
Top-center floating shift HUD bar rendering guest progress gauge, 3 angry-strike hearts, animated score/tip pills, combo badge, Expert threshold bar, shift label, Classic/Diorama toggle, and Pause button.

### `/src/components/ShiftOverlays.tsx` (294 lines)
Orchestrates mid-shift `PAUSED` settings & navigation overlay, `GAME_OVER` retry modal, and end-of-shift `VictoryBillModal`.

### `/src/components/StudyShopHubView.tsx` (662 lines)
Grouped 4-tab Study & Shop Hub (`SHOP`, `ALMANAC`, `STEPS`, `CODEX`) hosting `BistroShopPanel`, `AlmanacView`, the 55 Conversation Topics, and 52 Grammar Recipes with exclusive Practice Setup modal.

### `/src/components/TutorialRecipeModal.tsx` (765 lines)
True two-page open physical book Shift Briefing (`~78–86%` viewport height, hardcover binding, locked `minmax(0,1fr)` columns preventing tap-to-expand width shifts, warm `ServerWorkerSVG` greeting, plain-English color+underline transformation rules, 4 visual Menu Examples, compact `ES → EN` expandable cards, and spread navigation).

### `/src/components/VictoryBillModal.tsx` (327 lines)
Animated itemized guest-check Victory Bill displaying `requestAnimationFrame` rolling number count-ups, correct/wrong question tally & accuracy, receipt ticks, `PAID · ¡LISTO!` rubber stamp slam, and post-shift navigation buttons.

### `/src/components/VoxelCustomerSVG.tsx` (982 lines)
Detailed inline SVG customer sprite renderer (`VoxelCustomerSVG` front & seated profiles, 5 regular variants + 8 archetypes including `WRITER`, `NERD`, `ARTIST`, `COUPLE`, moods, accessories, heart meters, plus `hideMenuBook` prop for layered tabletop menu-book rendering in Diorama mode) delegating archetype/stylist SVG sub-trees to `/src/components/characters/SpecialArchetypeSVGs.tsx`, importing palettes from `characterPalettes.ts`, and re-exporting `ServerWorkerSVG` & `ChefWorkerSVG`.

### `/src/components/WorldDecorSVGs.tsx` (16 lines)
Re-export barrel unifying all `/src/components/decor/*` props, artwork, and station SVG components.

---

## 2D Diorama Perspective System (`/src/components/diorama2d`)

### `/src/components/diorama2d/diorama2dThemes.ts` (556 lines)
Defines `Diorama2DThemeId`, `Diorama2DExteriorPalette`, `Diorama2DThemeSpec`, `EXPERIMENTAL_2D_THEMES` (`underwater`, `streetside`, `rooftop`, `neon`, `futuristic`), and `getDioramaThemeForWorld` mapping Worlds 1–12 to `INDOOR` / `OPEN_AIR` layouts and `RECT` / `OCTAGON` / `TERRACE` room shapes.

### `/src/components/diorama2d/dioramaPerspective.ts` (953 lines)
Core one-point perspective math engine:
- `getRoomBounds(roomSize)` (honoring active Playtest `CustomRoomLayout` dimensions & relocated kitchen pad), `DIORAMA_3D_ELEVATIONS`, `projectFloor`, `projectFloorAtHeight` (height-aware 3D camera projection with transparent 2D fallback), `unprojectFloor`, `getActiveFloorProjector`, `getUnifiedFloorCanonicalContour`, `getDioramaRoomOuterBounds`, `buildUnifiedFloorPaths`, `buildDioramaWallGeometry`, and `createTableLocalProjector` / `buildPerspectiveExtrusionFaces` for 3D-extruded tabletops and aprons.

### `/src/components/diorama2d/DioramaBackWallAndBorderSVG.tsx` (475 lines)
Memoized architectural backdrop & border shell (`DioramaExteriorAndBackWallSVG`, re-exporting `DioramaForegroundBorderSVG`) delegating full-bleed panoramas, back-wall features, and foreground railings to `/src/components/diorama2d/walls/*`.

### `/src/components/diorama2d/DioramaProjectedFloorAndCarpetsSVG.tsx` (278 lines)
Memoized floor compositor (`DioramaProjectedFloorAndCarpetsSVG`) keyed on `roomLayoutRev`, delegating world tile patterns, waiting carpets, and centerpiece rugs to `/src/components/diorama2d/floors/*` (also reused via flat-identity projection for 3D floor texture baking).

### `/src/components/diorama2d/DioramaExtrudedEntitiesSVG.tsx` (576 lines)
Memoized 2.5D perspective-extruded furniture primitives (`ExtrudedDioramaTableSVG` and extruded chair/counter helpers) projecting tabletops, aprons, legs, tablecloths, and world-upgraded borders into the exact 1-point room vanishing geometry.

### `/src/components/diorama2d/DioramaPerspectiveSceneSVG.tsx` (900 lines)
Main depth-sorted 2.5D Diorama scene compositor (`DioramaPerspectiveSceneSVG`, re-exporting `getDioramaStationCoords`) orchestrating projected floors/carpets, depth-sorted entities, server (with height-aware behind-table leg clipping in 3D mode), chef, and delegating tables, kitchen, front stations, waiting queue, and overlays to `/src/components/diorama2d/scene/*`.

### `/src/components/diorama2d/DioramaAiGuidesSVG.tsx` (335 lines)
Perspective-projected color-coded wireframe overlay (`DioramaAiGuidesSVG`) rendered during AI-Assist Screenshot mode, outlining **Floor** (cyan), **Customer Line** (yellow), and **Chef Area** (magenta) with toggleable zone labels synchronized to standard, expanded, or custom room layouts.

### `/src/components/diorama2d/DioramaCustomExtrasSVG.tsx` (150 lines)
2D Diorama visual synchronization layer rendering Room Editor elevation decks/sunken bays, placeable decorative props, Barista/Booth seating badges, and lighting mood ambient tint washes.

### `/src/components/diorama2d/DioramaTableEditorOverlaySVG.tsx` (590 lines)
Interactive Whole Room Editor SVG overlay (`DioramaTableEditorOverlaySVG`) shared by both 2D Diorama and 3D Diorama, rendering the alignment snap grid, draggable **Waiting Line** zone & slot markers, draggable **Kitchen / Chef Area** footprint, all 10 draggable **Station** footprints, draggable **Elevation Zones**, draggable **Custom Props**, and color-coded walkable/blocked **Table** footprints + service anchor dots.

### `/src/components/diorama2d/DioramaTableEditorBar.tsx` (468 lines)
Floating Whole Room Editor top toolbar (`W×H` dimensions, `Layouts`, `Shape`, `Props`, `Light`, `Presets`, `+2p`/`+4p`/`+6p`, `Arrange`, `Snap`/`Free`, `JSON`, `Done`) delegating drawers, bottom selection inspection, and JSON import/export to `RoomEditorCustomizationDrawers`, `DioramaEditorInspectorBar`, and `DioramaRoomJsonModal`.

### `/src/components/diorama2d/scene/` (Depth-Sorted Scene Sub-Modules)
- **`dioramaStationCoords.ts` (285 lines):** Computes canonical & custom-room-aware Diorama station coordinates (`getDioramaStationCoords`) and height-aware `buildDioramaStaticGeo(roomSize, isOpenAir)` projecting station/pass anchors at true 3D top surfaces while keeping 2D SVG mode identical.
- **`DioramaTableEntitySVG.tsx` (1175 lines):** Memoized per-table perspective renderer (`DioramaTableEntitySVG`) drawing extruded tables, seats, height-aligned seated customers & drag preview ghosts, foreground reading menu books (`READING_MENU`), main/Tapas/Dessert dishes, Stylist candle decor, dirty dishes, elevated 3D tabletop overlays, perspective-centered patience hearts (`frontCenterX`), and table drop targets.
- **`DioramaKitchenZoneSVG.tsx` (786 lines):** Renders the kitchen alcove, stove, `ChefWorkerSVG`, pass counter, bell, 4 drag-to-serve pass slots, Drink Cooler, Dessert Stand, and Tapas Stand with aligned 3D mode outlines & hitboxes.
- **`DioramaFrontStationsSVG.tsx` (744 lines):** Renders the Entrance Door, Host Podium, Acoustic Vinyl station, Phone Station (with 3D ringing halo), Packaging Table (with 3D valid-target outline), Breaker Panel, and planters.
- **`DioramaWaitingQueueSVG.tsx` (298 lines):** Renders the perspective-projected waiting customer queue with patience bars and drag-to-seat pointer hitboxes.
- **`DioramaSceneOverlaysSVG.tsx` (515 lines):** Renders drag ghosts (party/tray/drink/dessert/tapas/stylist), floor tap rings, height-aware queued task checkmarks & Stylist timer rings, floating tip popups, and smoke puffs.

### `/src/components/diorama2d/floors/` (Projected Floor & Rug Sub-Modules)
- **`floorTileUtils.ts` (54 lines):** Perspective quad polygon builder & tile math helpers shared across world floor modules.
- **`floorPatternsWorlds1to6.tsx` (449 lines):** Perspective dining floor tile patterns for Campaign Worlds 1–6.
- **`floorPatternsWorlds7to12.tsx` (290 lines):** Perspective dining floor tile patterns for Campaign Worlds 7–12.
- **`floorPatternsExperimental.tsx` (276 lines):** Perspective dining floor tile patterns for the 5 experimental themes (`underwater`, `streetside`, `rooftop`, `neon`, `futuristic`).
- **`waitingCarpetsByWorld.tsx` (576 lines):** World-specific perspective-projected waiting queue runner carpets.
- **`centerRugsByWorld.tsx` (409 lines):** World-specific perspective-projected dining room centerpiece rugs.

### `/src/components/diorama2d/walls/` (Backdrop Panorama & Wall Sub-Modules)
- **`dioramaPanoramasOpenAir.tsx` (514 lines):** Open-air sky, shoreline, underwater, rooftop, street, neon, and cosmic exterior panoramas.
- **`dioramaPanoramasWorldAndIndoor.tsx` (275 lines):** Indoor window views and world-themed interior horizon backdrops.
- **`DioramaBackWallContentSVG.tsx` (439 lines):** Perspective back-wall moldings, windows, artwork, sconces, entrance door wall framing, and decorative trim.
- **`DioramaForegroundBorderSVG.tsx` (248 lines):** Memoized foreground room plinth, railing, sill, and framing border rendered over floor entities.

### `/src/components/diorama2d/viewer/` (Playtest Studio & Room Editor Sub-Modules)
- **`dioramaViewerFixtures.ts` (260 lines):** Theme catalogs, `StudioRenderer` / `ViewerMode` types, demo table/party fixtures, and preset definitions for Playtest Studio.
- **`useDioramaRoomEditor.ts` (734 lines):** Whole Room Editor state hook managing room resize, table/station/waiting/kitchen drag & keyboard nudge, walkability validation, templates (`Island Chef`, `Split Wing`), and JSON import/export.
- **`useRoomCustomizationState.ts` (332 lines):** Upgraded Room Editor state hook managing custom room shapes, lighting mood/shadow sliders, elevation zones, placeable decorative props, per-table seating styles (`STANDARD` / `BARISTA_COUNTER` / `LOUNGE_BOOTH`), and named local preset CRUD.
- **`DioramaInspectStage.tsx` (610 lines):** Isolated 2D Diorama Inspect Mode viewport with its own 60fps `requestAnimationFrame` patrol server loop, drag-pan, wheel zoom, and `16:9`/`9:16` safe-frame guides.
- **`PlaytestStudioTopBars.tsx` (407 lines):** Floating top navigation bar with Playtest/Inspect switcher, 3D/2D/Classic renderer switcher, context strip, Shift HUD toggle, Room Editor/AI Capture shortcuts, and dock collapse control.
- **`PlaytestStudioBottomDock.tsx` (665 lines):** Collapsible Playtest Studio dock with stage selector (`x1–x10`), shared `Stations: All / Shift` and `Std 6 / Expanded 9` toggles, renderer-specific controls, and Playtest vs. Inspect action strips.
- **`PlaytestWorldPickerRow.tsx` (110 lines):** World picker row (`W1–W12`) that conditionally reveals the 5 experimental PBR worlds strictly when `renderer === 'THREE_D'`.
- **`RoomEditorCustomizationDrawers.tsx` (285 lines):** Tabbed Room Editor customization drawers (`Shape` & Elevation Zones, `Props` catalog, `Light` mood & shadow/intensity sliders, and `Presets` save/load/duplicate/delete manager).
- **`DioramaEditorInspectorBar.tsx` (445 lines):** Bottom contextual inspector switching controls for selected Table (capacity, Barista/Booth seating style, chair color, Stylist), Elevation Zone (raise/lower, steps, rail, finish), Custom Prop (rotate, scale, delete), Chef/Pass Counter, Waiting Line, or Station.
- **`DioramaRoomJsonModal.tsx` (153 lines):** Copy, download `.json`, and paste-to-load custom room layout modal.

---

## Worlds 1–12 & Experimental PBR 3D Bistro (`/src/components/diorama3d`)

- **`world1CameraMath.ts` (305 lines):** Analytically calibrated Three.js `PerspectiveCamera` pose parameterized by `roomSize` (`STANDARD` / `EXPANDED`), shared 3D furniture/station elevation constants synced from `DIORAMA_3D_ELEVATIONS`, and single-source-of-truth `createThreeFloorProjector` with height-aware `projectPoint3D` and `unprojectFloor`.
- **`world1LightingAndMats.ts` (412 lines):** Parameterized exact-palette unlit `MeshBasicMaterial` pool (`createWorld1MaterialPool(theme)`), chunky rounded/octagonal/border-rim `ExtrudeGeometry` helpers, world-themed sky-glass canvas texture, soft floor shadow texture, and targeted additive glow/sunbeam/spark textures.
- **`pbrLightingRig.ts` (175 lines):** Full PBR lighting & shadow rig (`createPbrLightingRig`) with `RoomEnvironment` IBL (`PMREMGenerator`), `ACESFilmicToneMapping`, `PCFSoftShadowMap` (auto-disabled on software WebGL), directional key, hemisphere fill, rim light, and 4 glowing fixture `PointLight`s driven by `RoomLightingConfig`.
- **`world1ChairDecals.ts` (165 lines):** Procedural `SRGBColorSpace` `CanvasTexture` decal pool (`createChairDecalPool`) generating cached seat color-streak multiplier badges (`x2`–`x9`) and geometric suit emblems for 3D chair cushions and backrests.
- **`world1FurnitureStyles.ts` (545 lines):** Per-world 3D furniture parity module (`getWorldTableShapeSpec`, `buildWorldChair3D`, `buildWorldStylistMakeover3D`) providing unique upgraded table silhouettes, chairs, and full Stylist makeovers across Worlds 1–12 + experimental themes.
- **`world1SeatingStyleBuilder.ts` (125 lines):** Builds optional Room Editor 3D `BARISTA_COUNTER` (high counter slab, footrail, brass espresso bar, round barstools) and `LOUNGE_BOOTH` (tufted velvet booth banquette & throw pillows) overlays per table slot.
- **`world1CustomPropsAndElevations.ts` (195 lines):** Builds Room Editor 3D raised decks & sunken bays (with steps, perimeter railings, and selectable Wood/Stone/Brass/Glass finishes) plus 6 placeable decorative 3D props (`AQUARIUM_TANK`, `PLANTER`, `RUG`, `PARTITION`, `LAMP_POST`, `LOUNGE_SOFA`).
- **`world1OpenAirBuilder.ts` (645 lines):** Builds authentic 3D open-air perimeters and close-up surrounding exteriors & pathways (`buildWorld1OpenAirPerimeter`) for `OPEN_AIR` campaign worlds (W2, W5, W8, W9, W11).
- **`world1AquaticBuilder.ts` (575 lines):** Legacy/base submarine aquatic architectural helpers retained for reference alongside the bespoke PBR experimental aquatic world.
- **`World1FloorAssetSvg.tsx` (80 lines):** Un-warped flat floor SVG wrapper (`World1FlatFloorSvg`) parameterized by `roomSize` for 1:1 Three.js floor texture baking.
- **`World1WallAssetSvgs.tsx` (320 lines):** Parameterized un-warped flat back & side wall SVG asset wrappers (`World1FlatBackWallSvg`, `World1FlatSideWallSvg`).
- **`world1RoomBuilder.ts` (530 lines):** Builds shaped (`RECT`/`OCTAGON`/`TERRACE`/`L_LOUNGE`/`COURTYARD`) 3D floor slabs supporting `STANDARD` and `EXPANDED` dimensions, PBR shadow reception, indoor/open-air shells, and delegates the 5 experimental 3D worlds to `buildExperimentalWorld3D`.
- **`world1ArchPropsBuilder.ts` (675 lines):** Builds color-faithful 3D architectural props (`buildWorld1ArchProps(mats, theme)`) adapting per `windowStyle` & `plantStyle`.
- **`world1TablesBuilder.ts` (1015 lines):** Manages 2x-tall grounded 3D dining tables (`TABLE_3D_TOP_Y = 80`) and cushioned armchairs (`CHAIR_3D_SEAT_Y = 34`) with live decals, dirty clutter, and eating plates.
- **`world1FrontStationsBuilder.ts` (430 lines):** Grounded slimline 3D front workstations (Host Podium, Acoustic Vinyl Player, Packaging Station, Vintage Rotary Phone).
- **`world1StationsBuilder.ts` (679 lines):** Grounded 4-bay 3D pass counter, stove alcove, Drink Cooler, Dessert Stand, Tapas Warmer, and Breaker Panel.
- **`world1People3DSync.ts` (455 lines):** Chibi voxel-rounded 3D people manager (`buildWorld1People3D`) for `People: 3D` mode.
- **`useWorld1ThreeStage.ts` (490 lines):** Persistent Three.js `WebGLRenderer` coordinating campaign worlds, all 5 PBR experimental worlds, `roomSize`, `roomLayoutRev`, `customizationExtra`, PBR lighting rig, custom props/elevations/seating styles, and Orbit controls.
- **`useWorld1LockedPanLoop.ts` (215 lines):** Expanded (+18%), strictly room-clamped, low-pass smoothed Locked 1-to-1 cursor-follow spring pan loop (`deadzone = 0.08`, `omega = 4.2`, velocity cap `92 u/s`) updating Three.js `setViewOffset` and SVG `viewBox` in lockstep.
- **`useWorld1EditorDrag.ts` (95 lines):** Pointer drag controller converting screen coordinates via `unprojectFloor` into canonical floor drags for 3D Room Editor targets.
- **`World1Hybrid3DFloor.tsx` (660 lines):** Hybrid 3D stage feeding live shift state, `roomSize`, `customizationExtra`, and Room Editor overlays (`DioramaTableEditorOverlaySVG`) over the persistent Three.js scene.

### `/src/components/diorama3d/experimental/` (5 Bespoke Multi-Zone PBR Experimental 3D Worlds — 3D-Only)
- **`experimentalPbrMaterials.ts` (155 lines):** Shared PBR `MeshStandardMaterial` / `MeshPhysicalMaterial` pool and shadow-enabled mesh factory for experimental 3D worlds.
- **`expAquaticWorld3D.ts` (185 lines):** **Aquatic Observatory Lounge** (`underwater`) — vaulted brass-ribbed curved glass underwater dome, sunken ruins, animated manta/whale shark/fish, freestanding sea-turtle aquarium tank, side booth lounges, circular observatory viewport, and sunken coral galleries.
- **`expStreetsideWorld3D.ts` (145 lines):** **Streetside Corner Café** (`streetside`) — sunlit cobblestone sidewalk terrace, striped fabric awning, raised espresso barista bar deck, glowing Victorian streetlamps, wrought-iron rails, and wrought sidewalk bistro nook.
- **`expRooftopWorld3D.ts` (150 lines):** **Skyline Rooftop Lounge** (`rooftop`) — sunset multi-tier timber deck, infinity glass terrace edge, glowing sunken firepit lounge, pergola string lights, raised skyline cocktail bar, and lit Art-Deco city towers.
- **`expNeonAlleyWorld3D.ts` (135 lines):** **Neon Night-Market Alley** (`neon`) — rain-slicked reflective alley floor, split-level ramen/izakaya barista counter deck, overhead lanterns, glowing neon signage bars, wet-puddle reflections, and steam vents.
- **`expFuturisticWorld3D.ts` (140 lines):** **Futuristic Orbital Atrium** (`futuristic`) — floating glass sky-catwalk mezzanine, glowing holo-barista island, brushed titanium curved bulkhead, panoramic nebula starfield viewport, and levitating light rings.
- **`buildExperimentalWorld3D.ts` (55 lines):** Dispatcher mapping all 5 experimental `Diorama2DThemeId`s to their bespoke 3D PBR builders and default lighting moods.

---

## Character, Decor, Classic Floor & Menu Sub-Components (`/src/components/{characters,decor,floor,menu}`)

### `/src/components/characters/characterPalettes.ts` (141 lines)
Stores `EYE_INK`, `SHADOW_INK`, `CharacterStyle` palette specs, `REGULAR_SPRITE_VARIANT_INDICES` (`5` regular sprites), and `CHARACTER_STYLES` variant lookup shared across customer, stylist, and worker sprites.

### `/src/components/characters/SpecialArchetypeSVGs.tsx` (615 lines)
Exports rich multi-layered inline SVG character head/torso components for special characters (`WriterCharacterSVG`, `NerdCharacterSVG`, `ArtistCharacterSVG`, `CouplePartnerSVG`, 4-directional waving `BistroStylistSVG`).

### `/src/components/characters/WorkerSpritesSVGs.tsx` (608 lines)
Extracted `ChefWorkerSVG` and `ServerWorkerSVG` sprites with multi-directional facing, ladle/pan/tray/drink/dessert/tapas holding poses, and action animations.

### `/src/components/decor/CounterPropsSVGs.tsx` (163 lines)
Exports `ChilledDrinkSVG`, `DessertPlateSVG`, and `CriticRosetteSVG` tabletop prop graphics.

### `/src/components/decor/DiningFloorArtSVG.tsx` (803 lines)
Exports `DiningFloorArtSVG` custom-rendered isometric parquet/tile dining room flooring across Worlds 1–12 and bonus themes.

### `/src/components/decor/HostCarpetArtSVG.tsx` (533 lines)
Exports `HostCarpetArtSVG` woven host-stand runner and waiting-zone carpet designs per world.

### `/src/components/decor/NewFloorPropsSVGs.tsx` (3 lines)
Re-export barrel preserving public imports from `/src/components/decor/props/*`.

### `/src/components/decor/props/` (Floor Station & Table Decor Prop Sub-Modules)
- **`TapasStationSVGs.tsx` (153 lines):** Exports `TapasStandSVG` warmer station and `TapasPlateSVG` tabletop dish graphic.
- **`AcousticVinylStationSVG.tsx` (211 lines):** Exports `AcousticVinylStationSVG` turntable cabinet with animated spinning vinyl & sound notes.
- **`TableCandleCenterpieces.tsx` (505 lines):** Per-world candle, lantern, floral, and centerpiece tabletop SVG illustrations for Worlds 1–12 and bonus themes.
- **`TableCandleDecorSVG.tsx` (410 lines):** Exports `TableCandleDecorSVG` tabletop makeover runner, trim, and world centerpiece wrapper.

### `/src/components/decor/WallBotanicalDecorSVGs.tsx` (466 lines)
Exports `WorldWindowArtSVG` and `WorldPlanterArtSVG` world-themed bistro windows and potted botanicals.

### `/src/components/decor/TakeoutAndHostStationsSVGs.tsx` (761 lines)
Exports `HostLecternSVG`, `BistroEntranceDoorSVG`, `PhoneStationSVG`, and `PackagingTableSVG` interactive floor station SVG sprites.

### `/src/components/floor/floorCoords.ts` (500 lines)
Defines `DrinkTarget`, `DragState`, `DropHitTarget`, `FloorRoomSize`, `FloorRoomLayoutCoords` (with optional `customObstacles`), `FLOOR_COORDS`, `getFloorRoomLayoutCoords` (checking active Playtest custom room layouts), `getRoomExtraObstacles`, `getFloorPodiumAndQueueCoords`, `getSeatOffsetsForCapacity`, and `getWaitingClusterOffsets`.

### `/src/components/floor/FloorSharedSvgDefs.tsx` (143 lines)
Shared SVG `<defs>` gradients, glow filters, drop shadows, and ready-station highlight patterns reused by both `IsometricCafeFloor` and `DioramaCafeFloor`.

### `/src/components/floor/floorUpgradeVisualFlags.ts` (184 lines)
Pure helper (`computeFloorUpgradeVisualFlags`) deriving world/stage visual decor flags (tablecloths, chandeliers, runners, trim tiers) shared across Classic and Diorama floors.

### `/src/components/floor/FloorSharedWidgetsSVGs.tsx` (755 lines)
Exports `BistroSuitEmblemSVG`, `PatienceHeartsBarSVG` (with icy `10s` chill freeze badge), `AngryParticlesGroup`, floor tap rings, station cooldown rings, action chain banner, and shared floor SVG widgets.

### `/src/components/floor/KitchenZoneLayerSVG.tsx` (550 lines)
Renders the right-hand kitchen stage (`ChefWorkerSVG`, stove/pans, electrical breaker box, drink cooler, dessert stand, `Lv.55+` Tapas warmer stand, and 4 pass slots with drag-to-serve trays) for Classic isometric mode.

### `/src/components/floor/ClassicTableSurfaceSVG.tsx` (232 lines)
Memoized isometric tabletop, legs, apron, tablecloth, and upgraded world trim renderer for Classic mode.

### `/src/components/floor/ClassicTableSlotSVG.tsx` (649 lines)
Memoized per-table slot renderer (`ClassicTableSlotSVG`) with table-scoped props so untouched tables skip re-renders during server movement; draws chairs, seated customers, dishes, Stylist candle decor, dirty dishes, badges, hearts, and drop hitboxes.

### `/src/components/floor/DiningTablesLayerSVG.tsx` (456 lines)
Depth-sorted Classic dining tables layer orchestrating `ClassicTableSlotSVG` instances, orbiting Stylist setup, seat-match popups, and depth-sorted `AcousticVinylStationSVG`.

### `/src/components/floor/WaitingAndOverlayLayerSVG.tsx` (450 lines)
Renders the host entrance door, podium, idle waving `BistroStylistSVG`, waiting line parties, telephone takeout station, packaging station, and dragged party/tray/drink/stylist ghost previews for Classic isometric mode.

### `/src/components/menu/` (Main Menu Sub-Components)
- **`BistroCounterDioramaSVG.tsx` (210 lines):** Memoized 2.5D café counter diorama illustration with chef and server silhouettes for the desktop Main Menu.
- **`MainMenuMobileView.tsx` (277 lines):** Compact zero-scroll mobile Main Menu layout over the voxel bistro artwork with difficulty selector and Study & Shop / Service Map actions.
- **`MainMenuSettingsModal.tsx` (186 lines):** Audio mixer (`AudioVolumeControl`), save JSON export/import, and progress reset confirmation modal.
- **`MainMenuPlaytestModal.tsx` (217 lines):** Developer Playtest & Viewers modal toggling `Unlock All Shifts & Worlds`, Playtest mode, `2D Diorama Playtest Sandbox`, and `Classic 2D World Viewer`.

---

## Data & Curriculum (`/src/data`)

### `/src/data/almanacDetails.ts` (517 lines)
Generates detailed Word Inspector payloads (`getAlmanacWordDetails`) delegating special irregular verb tables and regional dialect notes to `almanacVerbData.ts`, handling gender/mass-noun forms, consonant-ending feminine adjective tips, composite verb pattern cues, sentences, synonyms, and plain-English usage tips.

### `/src/data/almanacVerbData.ts` (207 lines)
Stores `AlmanacVerbRow`, `AlmanacVerbTable`, `AlmanacSentenceExample`, Spain vs. Latin America `DIALECT_NOTES`, and 5-tense `SPECIAL_VERB_SPECS` (`v_ser`, `v_estar`, `v_hay`, `v_gustar`, `v_encantar`, `v_doler`, `v_interesar`).

### `/src/data/curriculum.ts` (1120 lines)
Defines `WORLDS` (12 worlds), `CURRICULUM_STEPS` (52 grammar recipes), `CAMPAIGN_LEVELS` (120 shifts), and `DifficultyProfile` / `getBaseShiftWeight` / `getDifficultyProfile` pacing calculators.

### `/src/data/lexicon.ts` (628 lines)
Core early-world Spanish nouns, adjectives, verbs, pronouns, auxiliary conjugations (`SER_CONJUGATION`, `ESTAR_CONJUGATION`, `HABER_PRESENT`), reflexive pronouns, and `DINER_DISH_LABELS`.

### `/src/data/shiftGuides.ts` (345 lines)
Exports `STEP_VISUAL_GUIDES` assembled from `/src/data/guides/world01.ts`–`world12.ts` across all 52 grammar steps plus `getVisualGuideForShift(...)` dynamically composing server greetings, rule blocks, `HighlightToken` pairs, and 4 menu examples.

### `/src/data/guides/` (`types.ts` + `world01.ts` – `world12.ts`)
- **`types.ts` (42 lines):** Defines `HighlightTokenRole`, `HighlightToken`, `VisualExamplePair`, `ShiftVisualGuideSpec`, and `StepGuideRecord`.
- **`world01.ts`–`world12.ts` (12 per-world modules):** Self-contained visual grammar guides covering every primary step across Worlds 1–12 (`world01.ts`: 209, `world02.ts`: 201, `world03.ts`: 151, `world04.ts`: 184, `world05.ts`: 196, `world06.ts`: 139, `world07.ts`: 209, `world08.ts`: 195, `world09.ts`: 156, `world10.ts`: 108, `world11.ts`: 128, `world12.ts`: 32 lines).

### `/src/data/spanishSynonyms.ts` (125 lines)
Extracted `SPANISH_SYNONYM_GROUPS`, lookup table, and `getSpanishSynonyms` helper separating distinct pairs (`saber`/`conocer`, `llevar`/`traer`, `tomar`/`coger`).

### `/src/data/topics.ts` (1193 lines)
Defines `CURRICULUM_TOPICS` covering all 55 situational conversation topics (`topicNumber`, `sector`, `domains`, `vocabIds`, optional `matchSemanticTags`, and scripted `sampleDialogues`).

### `/src/data/vocabCatalog.ts` (724 lines)
Merges `lexicon.ts`, `vocabExpansion.ts`, and `vocabExtrasA2.ts` into `ALL_NOUNS`, `ALL_ADJECTIVES`, `ALL_VERBS`, `ALL_PHRASES`, builds `ALMANAC_CATALOG` & `VOCAB_BY_ID`, re-exports `spanishSynonyms.ts`, and provides bidirectional lookup, contrast-guarded `areVocabItemsEquivalent`, and tolerance helpers.

### `/src/data/vocabExpansion.ts` (784 lines)
Mid- and late-world nouns (`EXPANSION_NOUNS`), adjectives (`EXPANSION_ADJECTIVES`), verbs (`EXPANSION_VERBS`), and functional phrases (`PHRASE_LEXICON`).

### `/src/data/vocabExtrasA2.ts` (290 lines)
Core high-frequency CEFR A2 additions (`EXTRA_A2_NOUNS`, `EXTRA_A2_ADJECTIVES`, `EXTRA_A2_VERBS`, `EXTRA_A2_PHRASES`).

### `/src/data/worldThemes.ts` (803 lines)
Palette dictionary (`WorldWindowStyle`, `WorldPlantStyle`, `WorldThemePalette`, `WORLD_THEMES`, `getWorldTheme`) customizing walls, trim, counters, carpets, furniture, windows, and plants across Worlds 1–12.

---

## Simulation & Language Engine (`/src/engine`)

### `/src/engine/contextualVocab.ts` (7 lines)
Modular re-export barrel preserving public exports from `/src/engine/vocab/topicAndAlmanacDrills.ts`.

### `/src/engine/vocab/specialNounFrames.ts` (900 lines)
Custom contextual cloze sentence builders (`SPECIAL_NOUN_FRAMES`) for abstract, time, weather, body, clothing, and everyday A2 nouns.

### `/src/engine/vocab/vocabFrameBuilders.ts` (783 lines)
Part-of-speech contextual frame builders (`buildNounFrames`, `buildAdjectiveFrames`, `buildVerbFrames`, `buildPhraseFrames`, `buildSpecialVerbFrames`, `escapeRegExp`).

### `/src/engine/vocab/topicAndAlmanacDrills.ts` (678 lines)
Exports `ContextualVocabBuildResult`, `buildContextualVocabTicket`, `buildWordTranslationTicket`, `buildTopicTicket`, and `buildAlmanacTranslationTicket`.

### `/src/engine/floatingPopups.ts` (157 lines)
Defines `FLOATING_TIP_DURATION_SEC`, `SMOKE_PUFF_DURATION_SEC`, `FloatingTipPopup` and `SmokePuffParticle` contracts, builders, and simulation steppers (`tickFloatingPopups`, `tickSmokePuffs`).

### `/src/engine/floorPathfinding.ts` (441 lines)
Exports `ObstacleRect`, `TAKEOUT_STATIONS_OBSTACLE`, `getTableObstacleRect`, `getTableServiceAnchor`, `resolveWalkableFloorPoint`, and turn-penalized orthogonal Dijkstra grid pathfinding (`computeOrthogonalPath`) supporting standard, expanded, and custom room bounds/obstacles.

### `/src/engine/floorSimHelpers.ts` (300 lines)
Defines `PendingPartySpec`, `FloorSimState`, floor/station timing constants (`SERVER_SPEED_PX_PER_SEC`, `DRINK_CALM_FREEZE_SEC`, `VINYL_*`, `STYLIST_*`, `TAPAS_EATING_SECONDS`), room-aware initializers (`createInitialPassSlots`, `createInitialChef`, `createInitialServer`), `isSameServerTask`, `computeServerWaypoints`, `resolveStationWalkDestination`, and `resolveStationArrivalFacing`.

### `/src/engine/floorTickEngine.ts` (579 lines)
Pure 60fps simulation coordinator (`stepFloorTick`, `FloorTickInput`, `FloorTickOutput`) handling starting period, outage triggers, waiting queue patience (with `infinitePatience` playtest override), spawning, device/vinyl timers, Stylist setup & cooldown pacing, custom-room obstacle forwarding via `getRoomExtraObstacles`, and delegating to `/src/engine/floor/{chefAndPhoneTick,seatedTablesTick,serverWorkerTick}.ts`.

### `/src/engine/floor/` (`tickContext.ts`, `chefAndPhoneTick.ts`, `seatedTablesTick.ts`, `serverWorkerTick.ts`)
- **`tickContext.ts` (93 lines):** Shared mutable tick state contract (`FloorTickContext`) including room coordinates, custom obstacle lists, vinyl/stylist/tapas flags, and playtest overrides.
- **`chefAndPhoneTick.ts` (355 lines):** Chef stove/pass walk (dynamically following `roomCoords.chefStoveX/Y`, `chefAisleX`, `chefPlaceX`, and `passDropY`), incoming telephone takeout milestones, vinyl-suppressed ring annoyance, and packaging completion (`tickChefAndPhoneOrders`).
- **`seatedTablesTick.ts` (388 lines):** Seated party phase transitions, tourist photo readiness, Nerd `-2♥` phone noise drain, Couple & candle-decor patience scaling, `10s` chilled drink freeze, pre-meal Tapas nibble freeze timer, post-meal Dessert loop, and checkout popups (`tickSeatedTables`).
- **`serverWorkerTick.ts` (835 lines):** Autonomous Server task validity, destination lookup, orthogonal waypoint stepping, arrival facing, and station/table execution (`tickServerWorker`) including drink chill freeze, pre-meal Tapas delivery, post-meal Dessert, and Vinyl activation.

### `/src/engine/levelIntroBriefs.ts` (202 lines)
Dynamic generator (`buildLevelIntroBrief`) producing concise opening briefing speech, highlight chips, and proceed cues from `LevelConfig`, `CURRICULUM_STEPS`, table diff summaries, and mechanic/customer archetype unlock thresholds.

### `/src/engine/messageScenarios.ts` (118 lines)
Assembles `SCENARIO_BLUEPRINTS` from `/src/engine/scenarios/{world2Scenarios,worlds3To12Scenarios}.ts` and exports `ModularMessageResult`, `ScenarioBlueprint`, `getEligibleScenarioIdsForWorld`, and `buildModularMessageCloze`.

### `/src/engine/scenarios/` (`types.ts`, `world2Scenarios.ts`, `worlds3To12Scenarios.ts`)
- **`types.ts` (29 lines):** Defines `ModularMessageResult`, `ScenarioBlueprint`, `pick`, and `shuffle`.
- **`world2Scenarios.ts` (993 lines):** Exports `WORLD2_SCENARIO_BLUEPRINTS` (World 2+ multi-sentence Mini-Note blueprints).
- **`worlds3To12Scenarios.ts` (882 lines):** Exports `WORLDS3_TO_12_SCENARIO_BLUEPRINTS` (Worlds 3–12 Mini-Note blueprints).

### `/src/engine/narrativeEngine.ts` (510 lines)
Procedural generator (`NarrativeContext`, `ProceduralNarrativeResult`, `makeUniqueChoices`, `buildNarrativeContext`, `buildProceduralNarrativeScenario`) producing state-tracked multi-sentence `MESSAGE_CLOZE` templates across Worlds 2–12.

### `/src/engine/numbersTimeEngine.ts` (330 lines)
Cardinal number spellers (`0–9,999`), calendar/ordinal tables, clock-time formatter (`formatSpanishClockTime`), and answer alternatives (`buildNumberAcceptedAlternatives`).

### `/src/engine/practiceModeTransforms.ts` (242 lines)
Pure practice-mode question transformers (`reconstructFullSpanishSentence`, `convertQuestionToFullTyping`, `convertQuestionToWordBankScramble`, `convertQuestionToTypedBlank`, `applyPracticeFilterTransform`) enforcing full-sentence/word typing (`WRITING_CLOZE`), sentence unscramble (`WORD_BANK`), and typed blanks (`FILL_BLANKS`) across Almanac, Topics, and Recipes.

### `/src/engine/questionGenerator.ts` (764 lines)
Question orchestration (`pickNonRepeatingQuestion`, `generateVocabQuestion`, `generateWordTranslationQuestion`, `generateQuestionForTopic`, `generateAlmanacTranslationQuestion`, `generateMessageClozeQuestion`, `getWorldAppliedGrammarSteps`, `generateQuestionForLevel`, `generateQuestionForStep`) and strict accent/synonym validation (`validateSpanishAnswer`).

### `/src/engine/shiftInitialization.ts` (492 lines)
Exports `PartyFactoryContext`, `ShiftSetupResult`, `buildWaitingPartyEntity`, `buildIncomingPhoneCallEntity`, `computeShiftSeed`, and `buildShiftSetup` using per-restart entropy for varied shift RNG alongside layout/critic/outage/phone/stylist/vinyl initialization.

### `/src/engine/shiftSession.ts` (382 lines)
Shift deduplication and Weight `1/3/5` pacing tracker (`ShiftSessionTracker`, `TableGenerationContext`, `buildShiftWeightDeck`, `buildPracticeWeightDeck`, `createShiftSessionTracker`, `drawNextShiftVocabId`, `drawNextScenarioId`, `shouldServeMessageNote`, `chooseWeightedInputMode`, `recordGeneratedTicket`).

### `/src/engine/shiftTicketHelpers.ts` (179 lines)
Exports `ACCENT_CHARS`, `PASTEL_BUTTON_STYLES`, `REVEAL_ANSWER_COST`, `buildEffectiveLevelConfig`, `pickStepForTicket`, `checkQuestionHasUncollectedWord`, and `getTableBadgeCoords`.

### `/src/engine/spanishCommands.ts` (122 lines)
Exports Spanish imperative & subjunctive helpers (`getSubjunctiveBase3sg`, `getAffirmativeTuCommand`, `getNegativeTuCommand`, `getUstedCommand`).

### `/src/engine/spanishHelpers.ts` (713 lines)
General bilingual string/array helpers, determiners, noun semantics (`isMassNoun`, `isCountableConcreteNoun`, `isPhysicalNoun`), `getDynamicComplementsForVerb`, English/Spanish verb conjugators, and scramble trap injectors.

### `/src/engine/spawnPacing.ts` (258 lines)
Modular customer-spawn pacing and queue-overflow simulator exporting `estimateAverageTableCycleSec`, `getDifficultySpawnIntervalMs`, `computeBalancedSpawnIntervalMs`, `estimateShiftDurationSec`, and `auditShiftPacing`.

### `/src/engine/spiralSelector.ts` (96 lines)
Implements `buildWeakConceptIdSet` and `selectSpiralItem` to prioritize unseen Almanac words, failed questions, and current-shift items during content selection.

### `/src/engine/tableProgression.ts` (922 lines)
Defines guest name/color/archetype pools, seat-rotation helpers, `Shift x6+` pre-colored chair generators (`buildInitialSeatColorsForTable`), deterministic shift layouts (`getLayoutForShiftNumber`, `getTableLayoutForCustomSession`, `computeLevelFloorDiff`, `buildInitialTableSlots` supporting `STANDARD` and `EXPANDED` rooms), party-size/interval generators, and re-exports pathfinding primitives from `./floorPathfinding`.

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

### `/src/types/game.ts` (548 lines)
Core domain, lexicon, question payload, dining floor entity, server/chef worker, curriculum, `GameScreen` (including `WORLD_VIEWER` and `DIORAMA_VIEWER`), custom practice session, and persisted save-data TypeScript contracts.

### `/src/utils/customRoomLayout.ts` (1002 lines)
Whole Room Editor data model & geometry engine:
- Defines `CustomRoomLayout`, `KitchenPassSide`, `EditableStationId`, `RoomEditorTarget`, `SerializedCustomLevel`, room width/height bounds (`1040–2320` × `600–1120`), 5 `ROOM_SIZE_PRESETS`, `STATION_META`, and the Playtest-only active override registry (`setActiveCustomRoomLayout` / `getActiveCustomRoomLayout`).
- Derives dynamic room bounds, kitchen alcove/stove/pass/chef coordinates, waiting-line slot coordinates, station obstacles, floor coords, and diorama station coords; provides clamping/resizing helpers, whole-room templates (`DEFAULT`, `ISLAND_CHEF`, `SPLIT_WING`), and JSON serialization/validation (`serializeCustomLevelJson`, `parseCustomLevelJson`).

### `/src/utils/dioramaScreenshotExport.ts` (98 lines)
Exports `exportDioramaSvgToPng`, cloning the live Diorama SVG into a 1920px-wide pure `#000000`-backdrop PNG cropped strictly to `getDioramaRoomOuterBounds` with frozen animations for 1:1 AI background generation.

### `/src/utils/mobileViewport.ts` (65 lines)
Defines `MOBILE_MEDIA_QUERY`, `getIsMobileViewport()`, `useIsMobileViewport()` (reactive `@custom-variant mobile` JS hook), and `useTransientScrollListener()` for `.bistro-scroll-transient` scrollbars.

### `/src/utils/progressStorage.ts` (527 lines)
Manages 5-level shop upgrades (`BISTRO_UPGRADES`, `getUpgradeEffects`), `v2 -> v3` save migration, `localStorage` persistence, JSON export/import, star-gating, purchase/active-tier mutators, and Almanac/wrong-question tracking.

### `/src/utils/roomCustomizationTypes.ts` (245 lines)
Defines Room Editor customization types & catalogs (`CustomRoomShape`, `LightingMoodPreset`, `RoomLightingConfig`, `LIGHTING_MOOD_SPECS`, `RoomElevationZone`, `PlaceablePropKind`, `PLACEABLE_PROP_CATALOG`, `TableSeatingStyle`, `SEATING_STYLE_OPTIONS`, `RoomCustomizationExtra`, `NamedRoomPreset`, `getElevationAtCanonPoint`, `getCustomRoomContour`).

### `/src/utils/roomPresetsStorage.ts` (150 lines)
LocalStorage CRUD persistence (`la_comanda_room_presets_v1`) for saving, loading, overwriting, renaming, duplicating, and deleting named room presets plus the Playtest-only active `RoomCustomizationExtra` registry.

### `/src/utils/sound.ts` (1104 lines)
Audio engine (`OstTrackInfo`, `AudioPrefs`, `SoundEngine`) managing Howler bank caching, menu/shift OST looping & crossfading, gesture unlock, gameplay SFX cues, and mute/volume-synced cooking & electric outage loops.

### `/src/utils/spanishTts.ts` (82 lines)
Web Speech API Spanish Text-to-Speech helper (`isSpanishTtsSupported`, `speakSpanish`, `stopSpanishSpeech`) used strictly inside the Almanac UI.

### `/src/utils/tableEditorLayout.ts` (651 lines)
Table placement, clamping, validation, auto-arrangement, and density preset engine (`getEditorStationObstacles`, `getTablePlacementBounds`, `clampTablePosition`, `validateTableLayout` with 12px-grid BFS reachability, `findOpenSpotForNewTable`, `autoArrangeTables`, `buildTableEditorPreset`, `reindexTableSlots`, `resizeTableSlot`) supporting standard, expanded, and whole-room custom obstacle layouts.
