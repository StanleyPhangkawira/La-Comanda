# Repository Map — The Pass (La Comanda)

Compact codebase index for rapid pre-scan before editing.

---

## ⚠️ RENDERER POLICY (READ FIRST — 3D-FIRST, LEGACY FROZEN)

- **PRIMARY & ONLY ACTIVE RENDERER**: **3D Hybrid** (`THREE_D`, default in shifts)
  - Entry & 3D scene: `/src/components/diorama3d/*` (`World1Hybrid3DFloor.tsx`, Three.js stage, builders, experimental PBR worlds).
  - Shared projected SVG actor/HUD overlay used by 3D (`hide3DProps={true}`): `/src/components/diorama2d/dioramaPerspective.ts`, `/src/components/diorama2d/diorama2dThemes.ts`, `/src/components/diorama2d/DioramaPerspectiveSceneSVG.tsx`, `/src/components/diorama2d/scene/{dioramaStationCoords,DioramaTableEntitySVG,dioramaTableLogic,DioramaTableBubblesSVG,DioramaKitchenZoneSVG,DioramaFrontStationsSVG,DioramaWaitingQueueSVG,DioramaSceneOverlaysSVG,Diorama3DStationStatusSVG,DioramaPatioWeatherOverlaySVG}.*`, `/src/components/FloorVisualEffectsSVG.tsx`, `/src/components/FloatingTipPopupSVG.tsx`.
- **RETIRED / FROZEN (LEGACY — DO NOT DELETE, DO NOT UPDATE)**:
  - **Classic 2D (`CLASSIC`)**: `/src/components/IsometricCafeFloor.tsx`, `/src/components/floor/{ClassicTableSlotSVG,ClassicTableSurfaceSVG,DiningTablesLayerSVG,KitchenZoneLayerSVG,WaitingAndOverlayLayerSVG}.tsx`.
  - **2D Diorama-only (`DIORAMA`)**: `/src/components/DioramaCafeFloor.tsx`, `/src/components/diorama2d/{DioramaBackWallAndBorderSVG,DioramaExtrudedEntitiesSVG,DioramaProjectedFloorAndCarpetsSVG,DioramaCustomExtrasSVG}.tsx`, `/src/components/diorama2d/scene/DioramaTableLegacy2DLayerSVG.tsx`, `/src/components/diorama2d/walls/*`, `/src/components/diorama2d/viewer/DioramaInspectStage.tsx`.
  - **Rule for all future AI turns**: Keep retired files compiling (avoid breaking shared prop interfaces), **never delete them**, and **do NOT implement new gameplay/visual QOL features in Classic 2D or 2D-only Diorama** unless the user explicitly asks.

---

## Root, Docs, Scripts & Static Assets

- **Config & CI**: `/.env.example`, `/.gitignore`, `/.github/workflows/build-apk.yml` (Capacitor Android APK), `/index.html`, `/metadata.json`, `/package.json`, `/tsconfig.json`, `/vite.config.ts`.
- **Specs**: `/CURRICULUM_120_LEVELS_TOPICS_RECIPES.md` (120 shifts, 55 topics, 52 grammar recipes), `/GAMEPLAY_AND_DECOR_120_LEVELS.md` (unlock milestones, layouts, decor — update whenever modifying level gameplay/decor), `/MAP.md` (this file).
- **Scripts (`/scripts`)**: `verifyCurriculum.ts` (120×3 shift/ticket/pacing audit), `verifyTopologyPathfinding.ts` (floor topology/pathfinding verifier).
- **Static Assets (`/public`)**:
  - `/public/audio/ost/` — 3 shift OST MP3s (`bossa_town`, `relaxing-jazz`, `upbeat-swing`).
  - `/public/audio/sfx/` — 28 `.ogg`/`.mp3` bistro, UI, cooking, and stylist SFX files.
  - `/public/assets/aistudio/` — mobile menu bistro backdrop JPG, 11 curated jazz/coin/cashier/electric MP3s, reference PNGs, and legacy architecture docs.

---

## Core App & Hooks (`/src`, `/src/hooks`)

- `/src/main.tsx` — React entry mount.
- `/src/index.css` — Tailwind v4, `@custom-variant mobile`, `100dvh` viewport lock, tactile `.cozy-*` styles, bistro & floor FX animations.
- `/src/App.tsx` — Lean top-level shell wiring progress, shift state, floor/ticket/lifecycle/audio hooks, `AppNonShiftScreens`, `PlayingShiftStage`, and `ScreenTransitionOverlay`.
- `/src/hooks/useShiftCurriculumMeta.ts` — Derived shift curriculum, station unlock flags, tutorial guide metadata, live cooldown percentages, and inline vocab hint suppression (`useShiftCurriculumMeta`, `useShiftLiveMeta`).
- `/src/hooks/useShiftFloorController.ts` — 60fps `requestAnimationFrame` floor simulation loop, station arming, and active ticket derivation.
- `/src/hooks/useFloorStationHandlers.ts` — Station interaction callbacks (pass, cooler, podium, dessert, tapas, vinyl, stylist, breaker, phone, packaging).
- `/src/hooks/useFloorTableAndNavHandlers.ts` — Immediate seating, table click, floor walk, and drag-serve tray handlers.
- `/src/hooks/useFloorDragController.ts` — Unified pointer drag-and-drop, hit-testing, scroll-wheel/hover seat rotation SFX, seat-match hover sparkles, and wrong-table hints.
- `/src/hooks/dragFeedbackHelpers.ts` — Pure helpers/types for hover seat sparkles & wrong-table drop hints.
- `/src/hooks/useOrderTicketController.ts` — Ticket input state (MC/Scramble/Cloze/Message Cloze), Almanac word capture, mistake logging, combo burst trigger, penalties, keyboard shortcuts.
- `/src/hooks/useShiftLifecycle.ts` — Shift startup/restart (`buildShiftSetup`), victory/loss/strike monitoring, progress saving, Playtest quick actions.
- `/src/hooks/useShiftAudioLoops.ts` — Audio prefs, menu/shift OST, and cooking/outage/stylist ambient loops.
- `/src/hooks/usePlaytestShiftSettings.ts` — Playtest sandbox toggles & persisted `ShiftVisualStyle` (default `'THREE_D'`).
- `/src/hooks/useScreenTransition.ts` — Black curtain screen transitions (`runBlackTransition`, `navigateWithTransition`).

---

## Active UI & Gameplay Components (`/src/components`)

- **Screen & Shift Stage**:
  - `AppNonShiftScreens.tsx` — Router for `MAIN_MENU`, `PLAYTEST_STUDIO`, `SERVICE_MAP`, `STUDY_HUB`.
  - `PlayingShiftStage.tsx` — Active shift layout mounting 3D floor (or legacy fallback), HUD, ticket drawer, overlays, briefing, tutorial, outage, wiring modal, and Playtest bar.
  - `ShiftHudConsole.tsx` — Floating top HUD (`z-[28]`, stays bright over power outages): guest gauge, hearts, score/tips, combo, Expert bar, renderer toggle, pause.
  - `ShiftOverlays.tsx` — Mid-shift Pause, Game Over, Victory Bill, and `MistakeReviewModal` trigger.
  - `VictoryBillModal.tsx` — Animated guest-check receipt with rolling totals, PAID stamp, and Review Mistakes button.
  - `MistakeReviewModal.tsx` — Post-shift mistake breakdown modal (prompt, user answer/revealed, correct answer, explanation).
  - `OrderTicketDrawer.tsx` — Bilingual order ticket UI, highlightable vocab, MC/Scramble/Cloze/Multi-blank inputs, accent bar, reveal, Shift Guide shortcut.
  - `TutorialRecipeModal.tsx` — Two-page open-book Shift Briefing with visual grammar rules and vocab cards.
  - `ServerBriefingBubble.tsx` — Tap-to-advance shift intro bubble from server.
  - `AlmanacCaptureOverlay.tsx` — Flying newly discovered word chips HUD.
  - `ElectricityWiringModal.tsx` & `PowerOutageOverlay.tsx` — Breaker panel wire-matching modal & cursor-flashlight blackout mask (`z-[25]`).
  - `PlaytestShiftToolbar.tsx`, `PlaytestStudioView.tsx`, `ScreenTransitionOverlay.tsx`, `AudioVolumeControl.tsx`.
- **Menus & Study Hub**:
  - `MainMenuView.tsx` + `/src/components/menu/{BistroCounterDioramaSVG,MainMenuMobileView,MainMenuSettingsModal,MainMenuPlaytestModal}.tsx`.
  - `ServiceMapView.tsx` — 12 Worlds / 120 Shifts campaign map.
  - `StudyShopHubView.tsx`, `BistroShopModal.tsx`, `AlmanacView.tsx`, `AlmanacWordModal.tsx`, `HighlightableSpanishText.tsx`.
- **Characters, Decor & Floor Effects**:
  - `VoxelCustomerSVG.tsx` + `/src/components/characters/{characterPalettes.ts,CustomerBackSpriteSVG.tsx,SpecialArchetypeSVGs.tsx,WorkerSpritesSVGs.tsx}` — Front/side/back-facing customer, archetype, Stylist, Chef, and Server SVGs.
  - `FloorVisualEffectsSVG.tsx` — `ChefCookingSmokeSVG`, `PhoneRingPulseSVG`, `ServerHeadComboSVG`, `HoverSeatSparklesLayerSVG`, `WrongTableHintsLayerSVG`.
  - `FloatingTipPopupSVG.tsx` — 60fps floating tip/match/clean-sparkle popups & angry smoke puffs.
  - `WorldDecorSVGs.tsx` + `/src/components/decor/{CounterPropsSVGs,DiningFloorArtSVG,HostCarpetArtSVG,NewFloorPropsSVGs,TakeoutAndHostStationsSVGs,WallBotanicalDecorSVGs}.tsx` + `/src/components/decor/props/{AcousticVinylStationSVG,TableCandleCenterpieces,TableCandleDecorSVG,TapasStationSVGs}.tsx`.
  - `/src/components/floor/{floorCoords.ts,FloorSharedSvgDefs.tsx,floorUpgradeVisualFlags.ts,FloorSharedWidgetsSVGs.tsx}` — Shared floor coordinates, SVG defs, upgrade flags, hearts/widgets (used by 3D & legacy).

---

## 3D Hybrid Bistro Engine — PRIMARY TARGET (`/src/components/diorama3d`)

- **Stage, Camera & Lighting**:
  - `World1Hybrid3DFloor.tsx` — Main 3D gameplay stage pairing persistent Three.js canvas with projected SVG actor/HUD overlay.
  - `useWorld1ThreeStage.ts` — Persistent WebGLRenderer coordinating Worlds 1–12, experimental PBR worlds, room sizes, custom props/elevations, PBR rig, and Orbit controls.
  - `useWorld1LockedPanLoop.ts` — Room-clamped cursor-follow spring pan syncing Three.js `setViewOffset` and SVG `viewBox`.
  - `useWorld1EditorDrag.ts` — 3D Room Editor pointer drag unprojection.
  - `world1CameraMath.ts` — Calibrated `PerspectiveCamera`, `DIORAMA_3D_ELEVATIONS`, and `createThreeFloorProjector`.
  - `world1LightingAndMats.ts` — Exact-palette unlit material pool, extruded block/rim geometries, soft shadow & glow textures.
  - `pbrLightingRig.ts` — `RoomEnvironment` IBL, ACES tone mapping, soft shadows, directional/hemisphere/fixture lights.
- **Tables, Stations, Architecture & People**:
  - `world1TablesBuilder.ts` — 3D dining table manager orchestrating bundles, chair color/decal sync, drop outlines, and disposal.
  - `world1TableMeshes3D.ts` — Table legs/apron/tabletop/tablecloth/trim/centerpiece, dirty clutter, and drop-highlight resolver.
  - `world1TableDishes3D.ts` — GLSL eating progress ring shader, Main/Coffee/Dessert/Tapas 3D dishes, rising steam wisps, and stage sync.
  - `world1FloorOutline.ts` — Thick animated GLSL floor highlight outline for tables & stations.
  - `world1FurnitureStyles.ts`, `world1ChairDecals.ts`, `world1SeatingStyleBuilder.ts`, `world9CounterBar3D.ts`, `worldSpecialSeating3D.ts` — Per-world table/chair/Stylist styles, seat streak/suit decals, Barista/Booth overlays, unified 6-stool World 9 Counter Bar + per-stool dirty clutter, World 11 Scenic Rim, and World 12 Plush Lounge Booth 3D composites.
  - `world1StationsBuilder.ts`, `world1FrontStationsBuilder.ts`, `world11PatioAndAwning3D.ts` — 3D Pass, Stove, Cooler, Dessert, Tapas, Breaker, Podium, Vinyl, Packaging, Phone stations, plus World 11 Indoor/Patio glass conservatory divider, retractable striped 3D awning crank, and 3D rain/sunburst FX.
  - `world1RoomBuilder.ts`, `world1ArchPropsBuilder.ts`, `world1DecorZoneSync.ts`, `world1OpenAirBuilder.ts`, `world1AquaticBuilder.ts`, `world1CustomPropsAndElevations.ts`, `World1FloorAssetSvg.tsx`, `World1WallAssetSvgs.tsx`.
  - `world1People3DSync.ts`, `world1People2DBillboards.ts`, `people2dPaperDollRig.ts`, `people2dSvgLayerSplitter.ts`, `people2dKeyframeEval.ts` — 3D chibi people & multi-layer GPU depth-tested animated 2D paper-doll character billboards (SVG layer splitter, 60fps CSS keyframe evaluator, hierarchical Three.js billboard rigs).
- **Experimental PBR 3D Worlds (`/src/components/diorama3d/experimental`)**:
  - `buildExperimentalWorld3D.ts`, `experimentalPbrMaterials.ts`, `expAquaticWorld3D.ts`, `expStreetsideWorld3D.ts`, `expRooftopWorld3D.ts`, `expNeonAlleyWorld3D.ts`, `expFuturisticWorld3D.ts`.

---

## Shared 3D SVG Overlay & Room Editor (`/src/components/diorama2d`)

- **Active in 3D Mode (`hide3DProps=true`)**:
  - `dioramaPerspective.ts`, `diorama2dThemes.ts` — 1-point perspective / 3D projection bridge & Worlds 1–12 + experimental theme specs.
  - `DioramaPerspectiveSceneSVG.tsx` — Depth-sorted SVG overlay compositor (actors, bubbles, drag ghosts, popups, station HUDs).
  - `scene/dioramaStationCoords.ts` — Canonical & custom-room station anchors and 3D height projections.
  - `scene/DioramaTableEntitySVG.tsx` — Memoized table overlay (seated characters, drag preview ghosts, Stylist orbit, reading menus, hearts).
  - `scene/dioramaTableLogic.ts` — Pure table state, drop-target, seat-match, and preview computation.
  - `scene/DioramaTableBubblesSVG.tsx` — Elevated tabletop status bubbles, cravings, critic seal, held tray indicator, angry particles.
  - `scene/DioramaKitchenZoneSVG.tsx`, `scene/DioramaFrontStationsSVG.tsx`, `scene/DioramaWaitingQueueSVG.tsx` — 3D hitboxes, chef smoke, phone pulses, waiting queue.
  - `scene/Diorama3DStationStatusSVG.tsx`, `scene/DioramaPatioWeatherOverlaySVG.tsx` — 3D projected workstation progress bars, ready glows, active countdown badges, uses pips, ringing phone sound waves, plus World 11 clickable awning crank medallion & harbor weather badge.
  - `scene/DioramaSceneOverlaysSVG.tsx` — Drag ghosts, tap rings, queued checkmarks, server-head combos, hover sparkles, wrong-table hints, popups, smoke puffs.
  - `DioramaAiGuidesSVG.tsx`, `DioramaTableEditorOverlaySVG.tsx`, `DioramaDecorZonesOverlaySVG.tsx`, `DioramaTableEditorBar.tsx` + `viewer/{dioramaViewerFixtures,useDioramaRoomEditor,useRoomCustomizationState,PlaytestStudioTopBars,PlaytestStudioBottomDock,PlaytestWorldPickerRow,RoomEditorCustomizationDrawers,DioramaEditorInspectorBar,DioramaRoomJsonModal,StudioWorldStageModal}.*` — Playtest Studio & Whole Room Editor.
- **Shared Floor Texture Patterns (`floors/`)**: `floorTileUtils.ts`, `floorPatternsWorlds1to6.tsx`, `floorPatternsWorlds7to12.tsx`, `floorPatternsExperimental.tsx`, `waitingCarpetsByWorld.tsx`, `centerRugsByWorld.tsx` (also baked onto 3D floors via `World1FloorAssetSvg`).

---

## Legacy / Frozen Renderers (DO NOT UPDATE)

- **Classic 2D**: `/src/components/IsometricCafeFloor.tsx`, `/src/components/floor/{ClassicTableSlotSVG,ClassicTableSurfaceSVG,DiningTablesLayerSVG,KitchenZoneLayerSVG,WaitingAndOverlayLayerSVG}.tsx`.
- **2D-Only Diorama**: `/src/components/DioramaCafeFloor.tsx`, `/src/components/diorama2d/{DioramaBackWallAndBorderSVG,DioramaExtrudedEntitiesSVG,DioramaProjectedFloorAndCarpetsSVG,DioramaCustomExtrasSVG}.tsx`, `/src/components/diorama2d/scene/DioramaTableLegacy2DLayerSVG.tsx`, `/src/components/diorama2d/walls/{DioramaBackWallContentSVG,DioramaForegroundBorderSVG,dioramaPanoramasOpenAir,dioramaPanoramasWorldAndIndoor}.tsx`, `/src/components/diorama2d/viewer/DioramaInspectStage.tsx`.

---

## Data, Simulation & Language Engine (`/src/data`, `/src/engine`)

- **Curriculum & Lexicon (`/src/data`)**:
  - `curriculum.ts` (12 Worlds, 52 Steps, 120 Shifts, difficulty profiles), `topics.ts` (55 Topics), `worldThemes.ts` (Worlds 1–12 palettes).
  - `lexicon.ts`, `vocabExpansion.ts`, `vocabExtrasA2.ts`, `vocabCatalog.ts`, `spanishSynonyms.ts` — Full Spanish A2 vocabulary & Almanac catalog.
  - `almanacDetails.ts`, `almanacVerbData.ts` — Word Inspector payloads, 5-tense verb tables, dialect notes.
  - `shiftGuides.ts` + `guides/{types.ts, world01.ts..world12.ts}` — Visual grammar shift guides.
- **Floor Simulation (`/src/engine`)**:
  - `floorTickEngine.ts` + `floor/{tickContext,chefAndPhoneTick,seatedTablesTick,serverWorkerTick}.ts` — 60fps floor simulation.
  - `floorSimHelpers.ts`, `floorPathfinding.ts`, `floorTopology.ts`, `tableProgression.ts`, `worldMechanics.ts`, `counterBarLogic.ts`, `seatPartyLogic.ts`, `floatingPopups.ts`, `spawnPacing.ts`, `shiftInitialization.ts`.
- **Spanish Question Engine (`/src/engine`)**:
  - `questionGenerator.ts`, `shiftSession.ts`, `shiftTicketHelpers.ts`, `shiftGuideHelpers.ts`, `levelIntroBriefs.ts`, `verbShiftCards.ts`, `spiralSelector.ts`, `practiceModeTransforms.ts`.
  - `spanishHelpers.ts`, `spanishCommands.ts`, `numbersTimeEngine.ts`, `narrativeEngine.ts`, `messageScenarios.ts` + `scenarios/{types,world2Scenarios,worlds3To12Scenarios}.ts`.
  - `contextualVocab.ts` + `vocab/{specialNounFrames,vocabFrameBuilders,topicAndAlmanacDrills}.ts`.
  - `grammar/{types,articlesNounsSteps,articlesCoreSteps,determinersPrepositionsSteps,clausesNumbersSteps,clausesCohesionSteps,numbersTimeQuestionsSteps,pronounsCommandsSteps,verbsTenseSteps,verbsPresentSteps,verbsPastFutureSteps}.ts`.

---

## Types & Utilities (`/src/types`, `/src/utils`)

- `/src/types/game.ts` — All domain, curriculum, floor entity, ticket, mistake/combo, and save-state TypeScript contracts.
- **Audio (`/src/utils/sound*.ts`, `dragFeedbackSfx.ts`)**:
  - `sound.ts` — `SoundEngine` (`soundFX`) facade & one-shot gameplay cues.
  - `soundCatalog.ts` — OST/SFX asset paths, preload keys, volume prefs helpers.
  - `soundOstManager.ts` — Menu/shift OST caching, crossfades, autoplay unlock, pause ducking.
  - `soundLoops.ts` — Continuous cooking, electric outage, and Stylist decorating loops.
  - `soundSynth.ts` — Lightweight Web Audio tone & filtered noise synthesizer.
  - `dragFeedbackSfx.ts` — Party grab, seat rotate, hover seat-match, wrong-table drop, and clean-table sparkle cues.
  - `spanishTts.ts` — Almanac-only Web Speech API Spanish TTS.
- **Storage, Viewport & Room Editor (`/src/utils`)**:
  - `progressStorage.ts`, `mobileViewport.ts`, `dioramaScreenshotExport.ts`.
  - `customRoomCore.ts`, `customRoomLayout.ts`, `tableEditorLayout.ts`, `roomCustomizationTypes.ts`, `roomPresetsStorage.ts`.
