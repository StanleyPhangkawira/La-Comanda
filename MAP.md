# Repository Map — The Pass (La Comanda)

Compact codebase index for rapid pre-scan before editing.

---

## ⚠️ RENDERER POLICY (READ FIRST — 3D-FIRST, LEGACY FROZEN)

- **PRIMARY & ONLY ACTIVE RENDERER**: **3D Hybrid** (`THREE_D`, default in shifts)
  - Entry & 3D scene: `/src/components/diorama3d/*` (`World1Hybrid3DFloor.tsx`, Three.js stage, builders, experimental PBR worlds).
  - Shared projected SVG actor/HUD overlay used by 3D (`hide3DProps={true}`): `/src/components/diorama2d/dioramaPerspective.ts`, `/src/components/diorama2d/diorama2dThemes.ts`, `/src/components/diorama2d/DioramaPerspectiveSceneSVG.tsx`, `/src/components/diorama2d/scene/{dioramaStationCoords,DioramaTableEntitySVG,dioramaTableLogic,DioramaTableBubblesSVG,DioramaKitchenZoneSVG,DioramaFrontStationsSVG,DioramaWaitingQueueSVG,DioramaSceneOverlaysSVG,Diorama3DStationStatusSVG,DioramaPatioWeatherOverlaySVG}.*`, `/src/components/FloorVisualEffectsSVG.tsx`, `/src/components/FloatingTipPopupSVG.tsx`.
- **RETIRED / FROZEN (LEGACY — DO NOT DELETE, DO NOT UPDATE)**:
  - **Rule for all future AI turns**: Keep retired files compiling (avoid breaking shared prop interfaces), **never delete them**, and **do NOT implement new gameplay/visual QOL features in 2D-only renderers** unless the user explicitly asks.

---

## Root, Docs, Scripts & Static Assets

- **Config & CI**: `/.env.example`, `/.gitignore`, `/.github/workflows/build-apk.yml` (Capacitor Android APK), `/eslint.config.js`, `/firebase-applet-config.json`, `/firebase-blueprint.json`, `/firestore.rules`, `/firestore.rules.test.ts`, `/security_spec.md`, `/index.html`, `/metadata.json`, `/package.json`, `/tsconfig.json`, `/vite.config.ts`.
- **Specs**: `/CURRICULUM_120_LEVELS_TOPICS_RECIPES.md` (12 Worlds, 384 shifts, 70 topics, 72 grammar recipes, 4,619 Almanac items, SRS & Weight-1 taper), `/GAMEPLAY_AND_DECOR_120_LEVELS.md` (384-level / 32-per-world / 4-Act unlock milestones, layouts, decor — update whenever modifying level gameplay/decor), `/MAP.md` (this file).
- **Scripts (`/scripts`)**: `verifyCurriculum.ts` (384×3 shift/ticket/pacing/SRS runner), `verifyCurriculumChecks.ts` (catalog, semantic-tag lint, 72-step, & v4 save migration checks), `verifyTopologyPathfinding.ts` (floor topology/pathfinding verifier).
- **Static Assets (`/public`)**:
  - `/public/audio/ost/` — 3 shift OST MP3s (`bossa_town`, `relaxing-jazz`, `upbeat-swing`).
  - `/public/audio/sfx/` — 24 `.ogg`/`.mp3` bistro, UI, cooking, and stylist SFX files.
  - `/public/assets/aistudio/` — mobile menu bistro backdrop (`menu-backdrop.webp` + JPG fallback) and 11 curated jazz/coin/cashier/electric MP3s.
  - `/public/assets/worlds/w1/` — World 1 painterly gouache framed wall art (`w1_art_hills.jpg`, `w1_art_street.jpg`, `w1_art_culinary.jpg`) and sunlit cottage garden window vista (`w1_window_garden.jpg`).
  - `/public/assets/custom/` — Sliced hand-painted 2D game asset packs (`ui/` logo, icons, bubbles, PAID stamp; `shop/` Tips upgrades & Diamond boosters; `portraits/` staff & critic portraits; `maps/` Worlds 1–2 panoramic Service Map backdrops).

---

## Core App & Hooks (`/src`, `/src/hooks`, `/src/state`)

- `/src/main.tsx` — React entry mount wrapped in `FirebaseErrorBoundary` + `FirebaseAuthProvider`.
- `/src/firebase/{firebaseClient,nativeGoogleAuth,cloudSaveValidation,cloudSyncService,FirebaseAuthContext}.ts(x)` — Firebase Auth (native Capacitor Android Credential Manager via `SocialLogin` + web Google Sign-In popup/redirect fallback), Firestore (`ai-studio-lacomanda-*` DB), Blueprint-synced validation, lossless local+cloud merge, debounced auto-sync, and live cross-device course save listener.
- `/src/index.css` + `/src/styles/perf.css` — Tailwind v4, `@custom-variant mobile`, `100dvh` viewport lock, tactile `.cozy-*` styles, bistro & floor FX animations, and `.perf-low-power` GPU blur guard.
- `/src/App.tsx` — Minimal top-level router (~91L) delegating Campaign/Practice state to `useCampaignShiftController`, `AppNonShiftScreens`, `<ShiftProvider><PlayingShiftStage /></ShiftProvider>`, and `ScreenTransitionOverlay`.
- `/src/state/floorSimStore.ts` — External ref-backed `FloorSimStore` decoupling 60fps simulation ticks (`useFloorSimFrame`) from discrete UI re-renders (`useFloorSimDiscrete`), plus shared `computeStationCooldownProgress`.
- `/src/state/roomEditorInteractionStore.ts` — External ref-backed `RoomEditorInteractionStore` decoupling 60fps Room Editor ghosts, drag alignment guides, hover targets/whispers, and tactile FX from top-level React re-renders.
- `/src/state/roomLookStore.ts` — External ref-backed live store for the 3D Look Lab (`RoomLookConfig`, lab layer visibility, Apply-to-Game flag, and live WebGL FPS/draw-call perf telemetry).
- `/src/state/editor/{roomEditorStore,roomEditorSnapshotHelpers}.ts` — Unified single-source-of-truth Room Editor document (`slots`, `customRoomLayout`, `customizationExtra`) and single atomic Undo/Redo history store.
- `/src/state/shift/{ShiftContextTypes,ShiftProvider,useShiftSelectors}.ts` — Shift React Context, selection/action selectors, `buildShiftContextValueFromController`, and `resolveFloorPropsWithShiftContext`.
- `/src/state/__tests__/{floorSimStore,roomEditorInteractionStore,roomEditorPhase3,smartDeckAndWallLoft,cozyBuildingPhaseCD,cozyFloorSculptAndFx}.test.ts` — Vitest unit tests verifying 0 discrete renders on 60fps simulation/editor streams, per-ID 3D mesh pooling invariance, unified store atomic undo/redo, 3D raycast picking, smart context decks/lofts, floor sculpting, and cozy context rules.
- `/src/hooks/useCampaignShiftController.ts` + `useCampaignMetrics.ts` + `useShiftMetaController.ts` + `campaignStagePropsBuilder.ts` — Campaign/Freeplay shift state orchestration, in-level objective & quest telemetry, `wordSrsById` SRS tracking, metrics/vocab capture tracking, and stage prop assembly.
- `/src/hooks/useShiftCurriculumMeta.ts` — Derived shift curriculum, station unlock flags, tutorial guide metadata, live cooldown percentages, and inline vocab hint suppression (`useShiftCurriculumMeta`, `useShiftLiveMeta`).
- `/src/hooks/useShiftFloorController.ts` + `/src/hooks/useFloorSimLoop.ts` + `/src/hooks/useInLevelUpgradeHandler.ts` — 60fps `requestAnimationFrame` floor simulation loop backed by `FloorSimStore`, in-level upgrade purchasing, station arming, and active ticket derivation.
- `/src/hooks/useFloorStationHandlers.ts` — Station interaction callbacks (pass, cooler, podium, dessert, tapas, vinyl, stylist, breaker, phone, packaging).
- `/src/hooks/useFloorTableAndNavHandlers.ts` — Immediate seating, table click, floor walk, and drag-serve tray handlers.
- `/src/hooks/useFloorDragController.ts` + `useFloorDragHoverAndDrop.ts` + `dragFeedbackHelpers.ts` — Unified pointer drag-and-drop, elevation-filtered hover/drop helpers, hit-testing, scroll-wheel/hover seat rotation SFX, seat-match hover sparkles, and wrong-table hints.
- `/src/hooks/useOrderTicketController.ts` + `useOrderTicket{Finalize,Keyboard,Reveal}.ts` + `orderTicketPenaltyHelper.ts` + `useMobileKeyboardInset.ts` — Ticket input state (MC/Scramble/Cloze/Message Cloze), order finalization, heart/tip penalties, reveal purchases, Almanac word capture, SRS updates, mistake logging, combo burst trigger, keyboard shortcuts, and mobile `visualViewport` keyboard-inset positioning for Cloze typing.
- `/src/hooks/useShiftLifecycle.ts` + `useShiftOutcomeMonitor.ts` — Shift startup/restart (`buildShiftSetup`), objective & booster startup, victory/loss/strike/objective monitoring, progress saving, and Playtest quick actions.
- `/src/hooks/useShiftAudioLoops.ts` — Audio prefs, menu/shift OST, and cooking/outage/stylist ambient loops.
- `/src/hooks/usePlaytestShiftSettings.ts` + `usePlaytestDebugActions.ts` + `usePlaytestSandbox.ts` + `playtestResetBuilder.ts` + `playtestSandboxResetHelper.ts` — Playtest sandbox toggles, debug triggers, resets, and persisted `ShiftVisualStyle` (default `'THREE_D'`).
- `/src/hooks/useScreenTransition.ts` — Black curtain screen transitions (`runBlackTransition`, `navigateWithTransition`).

---

## Active UI & Gameplay Components (`/src/components`)

- **Screen & Shift Stage**:
  - `AppNonShiftScreens.tsx` — Router for `MAIN_MENU`, `PLAYTEST_STUDIO`, `ROOM_LOOK_LAB`, `SERVICE_MAP`, `STUDY_HUB`.
  - `PlayingShiftStage.tsx` — Active shift layout mounting 3D floor, HUD, ticket drawer, overlays, briefing, tutorial, outage, wiring modal, and Playtest bar.
  - `ShiftHudConsole.tsx` + `ShiftTipJarHud.tsx` + `ShiftObjectiveHud.tsx` — Floating top HUD (`z-[28]`, stays bright over power outages): guest gauge, hearts, score/cash, customizable Glass Tip Jar, Calm Bell trigger, visual In-Level Objective badge, combo, Expert bar, pause.
  - `TipCoinFlightOverlay.tsx` — 60fps 3D-tumbling coin & sparkle bezier flight from table tip popups into the Tip Jar HUD.
  - `ShiftOverlays.tsx` + `QuestsModal.tsx` — Mid-shift Pause (with Quests button), Game Over (3 strikes or missed objective), Victory Bill, `MistakeReviewModal`, and 3-tab Quests/Streak modal.
  - `VictoryBillModal.tsx` — Animated guest-check receipt with rolling totals, PAID stamp, and Review Mistakes button.
  - `MistakeReviewModal.tsx` — Post-shift mistake breakdown modal (prompt, user answer/revealed, correct answer, explanation).
  - `OrderTicketDrawer.tsx` + `OrderTicketFeedbackBanner.tsx` + `OrderTicketRevealFooter.tsx` — Bilingual order ticket UI, highlightable vocab, MC/Scramble/Cloze/Multi-blank inputs, accent bar, cash/Reveal Token choice reveal banner, Shift Guide shortcut.
  - `TutorialRecipeModal.tsx` — Two-page open-book Shift Briefing with visual grammar rules and vocab cards.
  - `ServerBriefingBubble.tsx` — Tap-to-advance shift intro bubble from server.
  - `AlmanacCaptureOverlay.tsx` — Flying newly discovered word chips HUD.
  - `ElectricityWiringModal.tsx` + `wiringModalLogic.ts` & `PowerOutageOverlay.tsx` — Breaker panel wire-matching modal (3/4/5 wire pairs by world) & cursor-flashlight blackout mask (`z-[25]`).
  - `PlaytestShiftToolbar.tsx`, `PlaytestStudioView.tsx` + `/src/components/playtest/{buildPlaytestFloorProps,dispatchPlaytestEditorMove,usePlaytestStudioHandlers,PlaytestStudioStageArea,PlaytestStudioEditorAndDock,buildEditorRadialCallbacks,PlaytestStudioHudAndModals}.*`, `ScreenTransitionOverlay.tsx`, `AudioVolumeControl.tsx`.
  - `/src/components/floor/{floorCoords,floorSeatsAndTiles,FloorSharedSvgDefs,floorUpgradeVisualFlags,FloorSharedWidgetsSVGs}.*` — Shared floor coordinates, seats/tiles helpers, SVG defs, `DECOR_UPGRADE_BEATS` (`x6`/`x11`/`x17`/`x23`) visual flags, and hearts/widgets.
- **Menus, Service Map, Study Hub & Almanac**:
  - `MainMenuView.tsx` + `AccountSyncControl.tsx` + `FirebaseErrorBoundary.tsx` + `CourseSwitcherPill.tsx` + `/src/components/menu/{MainMenuDesktopView,MainMenuSceneBackdrop,MainMenuMobileView,MainMenuSettingsModal,MainMenuPlaytestModal}.tsx`.
  - `ServiceMapView.tsx` + `/src/components/map/{serviceMapBadges,serviceMapCoords,ServiceMapDock,ServiceMapRoad,ServiceMapWorldTabs,ServiceMapIllustratedBackdropSVG}.*` — 12 Worlds / 384 Shifts (4 Acts × 8 nodes/world) campaign map with illustrated panoramas (W1–W2), `SRS`/`MID`/`RUSH`/`BOSS` milestone badges, and `2p`/`4p`/`6p` table composition labels.
  - `StudyShopHubView.tsx` + `/src/components/study/{StudyHubPracticeModal,StudyHubTabsAndHeader,StudyHubTopicsAndRecipes}.tsx`, `BistroShopModal.tsx`, `DiamondShopSection.tsx`, `DiamondShopPreviews.tsx`.
  - `AlmanacView.tsx` + `/src/components/almanac/{AlmanacFilterBar,almanacFiltersAndPagination,AlmanacHeaderAndDrillBar,AlmanacWordGrid}.*`, `AlmanacWordModal.tsx` — Windowed 60-card paginated Almanac over 4,619 catalog items.
  - `HighlightableSpanishText.tsx` + `highlightTextSegmentation.ts` — O(1) first-word `Map` multiword phrase lookup & interactive word highlighting.
  - `/src/components/__tests__/almanacAndHighlightPerf.test.ts` — Vitest unit tests for O(1) multiword Map segmentation & 4,619-item Almanac pagination.
- **Characters, Decor & Floor Effects**:
  - `VoxelCustomerSVG.tsx` + `/src/components/characters/{characterPalettes.ts,CustomerBackSpriteSVG.tsx,CustomerSideArmSVG.tsx,ReadingMenuBookSVG.tsx,SpecialArchetypeSVGs.tsx,WorkerSpritesSVGs.tsx,ChefWorkerSVG.tsx}` — Front/side/back-facing customer, side arm/props, reading menu, archetype, Stylist, Chef, and Server SVGs.
  - `FloorVisualEffectsSVG.tsx` — `PhoneRingPulseSVG`, `ServerHeadComboSVG`, `HoverSeatSparklesLayerSVG`, `WrongTableHintsLayerSVG`.
  - `FloatingTipPopupSVG.tsx` — 60fps floating tip/match/clean-sparkle popups & angry smoke puffs.
  - `WorldDecorSVGs.tsx` + `/src/components/decor/CounterPropsSVGs.tsx` + `/src/components/decor/props/{TableCandleCenterpieces,TapasStationSVGs}.tsx`.

---

## 3D Hybrid Bistro Engine — PRIMARY TARGET (`/src/components/diorama3d`, `/src/worlds`)

- **World Visual Registry (`/src/worlds`)**:
  - `worldVisualTypes.ts`, `world1BistroVisual.ts`, `world2AndaluzVisual.ts`, `worldVisualRegistry.ts`, `__tests__/worldVisualRegistry.test.ts` — Per-world `WorldVisualDefinition` registry (per-world PMREM `WorldLightingEnvProfile`, PBR palette overrides, perimeter wall height, floor/wall/rug PBR map builders, and custom architectural plugins).

- **Stage, Camera & Lighting**:
  - `World1Hybrid3DFloor.tsx` + `Hybrid3DFloorProps.ts` + `World1HybridSvgOverlay.tsx` + `World1HybridSvgOverlayProps.ts` + `DioramaHighFreqOverlaySVG.tsx` + `world1SnapshotBuilder.ts` + `useWorld1StageProjection.ts` + `useWorld1EditorAnchorSync.ts` — Main 3D gameplay stage, standalone props contract, `ShiftContext` integration, SVG overlay wrapper with `RoomProjectionProvider`, dedicated 60fps `useFloorSimFrame` leaf overlay (`DioramaHighFreqOverlaySVG`), camera projection/panel anchor, radial anchor sync, and scene snapshot builder.
  - `useWorld1ThreeStage.ts` + `stage/{adaptiveGpuGovernor,staticBackdropCache,stageTypes,stageRendererSetup,stagePostProcessing,stageSceneRebuilder,stageSceneSyncFrame,stageStoryXRayHelper,stageEditorSyncHelper,stageTickHelpers,stageTickLoop,useStageEditorRaycasters}.ts` — Persistent WebGLRenderer coordinating Worlds 1–12, experimental PBR worlds, automatic 60–120 FPS adaptive DPR/shadow governor, WebGL2 static room color+depth backdrop cache, warm golden-hour studio PMREM IBL & tier-gated selective `UnrealBloomPass` post-processing, room sizes, custom sculpted room contours/holes, Story Focus X-Ray fade, custom props/elevations, 3D editor raycasting, PBR rig, and Orbit controls.
  - `useWorld1LockedPanLoop.ts` — Room-clamped cursor-follow spring pan syncing Three.js `setViewOffset` and SVG `viewBox`.
  - `useWorld1EditorDrag.ts` + `editor/{editorTargetDragStep,wallItemDragProjection}.ts` — 3D Room Editor pointer drag unprojection, target move step, & wall-item drag projection helpers.
  - `world1CameraMath.ts` — Calibrated `PerspectiveCamera`, `DIORAMA_3D_ELEVATIONS`, and `createThreeFloorProjector`.
  - `world1LightingAndMats.ts` + `world1StylizedPbr.ts` + `world1StylizedTextures.ts` + `world1StylizedPbrMaps.ts` + `world1StylizedUpgradeMaps.ts` + `world2AndaluzPbrMaps.ts` + `world2AndaluzArchBuilder.ts` + `world2AndaluzDecorBuilder.ts` + `world2ExperimentalFloor.ts` + `world1StylizedWallPbrMaps.ts` + `world1StylizedWallTrim3D.ts` + `world1StylizedWallArt3D.ts` + `world1StylizedLightingOverlay.ts` + `roomLookLiveApplier.ts` + `gltfAssetRegistry.ts` — Exact-palette unlit material pool, 60fps Stylized PBR material helpers, cached multi-map PBR (albedo + tangent-space normal + roughness) dining/kitchen ceramic tiles, velvet carpet, progression-tier `x6`/`x23` PBR carpet/floor/center-rug painters, World 2 Patio Andaluz open-sky whitewashed stucco + compact azulejo dado + terracotta barrel-tile eaves/arched doorway/rejas/faroles/Cocina arch/2-tier fountain/twin-arch loggia/bougainvillea/orange-tree builders, world-height-calibrated wood wainscoting, subway backsplash, real 3D wall moldings/trim, mitered painterly art frames & chalkboard, sunlit floor pools/AO overlay, zero-rebake live Look Lab material/lighting applier, optional drop-in `.glb` GLTFLoader registry, extruded block/rim geometries, soft shadow & glow textures.
  - `lookLab/{RoomLookLabView,LookLabPanels,LookLabControlWidgets,lookLabCastFixture}.tsx` — Dedicated 3D Look Lab room with real-time lighting/tone/material/color/glow sliders, live FPS/draw-call/triangle monitor, Full Cast 3D Showcase, Reference Image Split/Ghost/Side-by-Side compare overlay, curated & custom presets, Apply-to-Game toggle, and JSON export/import.
  - `pbrLightingRig.ts` + `world1ShadowCatcher3D.ts` + `geometryBatchHelper.ts` — Color-faithful warm-plum `ShadowMaterial` soft shadow catcher (`NoToneMapping`), lazy `RoomEnvironment` IBL & ACES mood rig for experimental worlds, and static material-grouped draw-call merger.
- **Tables, Stations, Architecture, People & Open-Air**:
  - `world1TablesBuilder.ts`, `world1TableBundleBuilder.ts`, `world1TableMeshes3D.ts`, `world1TableUnlockFx.ts`, `world1TableDropHighlight.ts`, `world1TableDishes3D.ts`, `world1FloorOutline.ts`, `world1ChairDecals.ts`, `world9CounterBar3D.ts`, `worldSpecialSeating3D.ts` — 3D dining tables, unlock padlock-and-sparkle burst FX, Counter Bar, Plush Booths, Scenic tables, chair decals, eating progress ring shader, dishes, and drop outlines.
  - `furniture/{worldChairStylesPart1,worldChairStylesPart2,worldStylistCenterpieces,worldStylistMakeovers,worldTableShapeSpecs}.ts` — Worlds 1–12 table/chair styles and Bistro Stylist cloth/centerpiece makeovers.
  - `world1StationsBuilder.ts` + `world1PassCounterBuilder.ts` + `world1StoveCookingFx.ts` + `world1StationsExtrasBuilder.ts`, `world1FrontStationsBuilder.ts` + `world1TakeoutStationsBuilder.ts`, `world11PatioAndAwning3D.ts` — 3D Pass (dynamic live-slot-bounds counter), animated Stove/Skillet cooking FX, Cooler, Dessert, Tapas, Breaker, Podium, Vinyl, Packaging, Phone stations, plus World 11 glass conservatory divider, retractable striped 3D awning crank, and 3D rain/sunburst FX.
  - `world1RoomBuilder.ts`, `world1RoomShellWalls.ts`, `world1RoomTextureBaker.ts`, `world1FloorGeometry.ts`, `world1FloorZones3D.ts`, `world1FreeFloorSlabBuilder.ts`, `world1SlabPoolHelper.ts`, `world1DeckMeshBuilder.ts`, `world1DeckAttachments3D.ts`, `world1FencesBuilder.ts`, `world1StairsMeshBuilder.ts`, `zoneStairsAndRailings3D.ts`, `world1ArchPlantersAndDoor.ts`, `world1ArchKitchenHood.ts`, `world1ArchPropsBuilder.ts`, `world1ArchWindowsAndSconces.ts`, `world1ScenicWindowMesh.ts`, `world1WallCornerAndCutaway.ts`, `world1WallOpeningMeshBuilder.ts`, `world1WallPanelsBuilder.ts`, `world1CustomPropMeshes.ts`, `world1CustomPropsAndElevations.ts`, `world1DecorZoneSync.ts`, `world1OpenAirBuilder.ts`, `floorTileTextureCache.ts`, `floorZoneTextureUtils.ts`, `wallTileTextureCache.ts`, `svgTextureRasterizer.ts`, `World1FloorAssetSvg.tsx`, `World1WallAssetSvgs.tsx`.
  - `openAir/{openAirBasePerimeter,openAirCoastalBuilder,openAirCourtyardStreetside,openAirPanoramaTex,openAirRooftopPlaza}.ts` — Exterior perimeter & vista builders for open-air worlds.
  - `world1People3DSync.ts` + `world1People3DRigs.ts` + `people3d/{people3dMaterialFactory,people3dGeometryPool,people3dFaceBuilder,people3dCustomerOutfits,people3dCustomerBuilder,people3dCustomerHairBuilder,people3dWorkersBuilder,people3dChefStylistBuilder,people3dDragAndStylistSync,people3dAnimations,people3dMotionTracker}.ts`, `world1People2DBillboards.ts` + `people2dBillboardMeshHelpers.ts`, `people2dPaperDollRig.ts`, `people2dSvgLayerSplitter.ts`, `people2dSpriteCache.ts`, `people2dKeyframeEval.ts` — Cozy chamfered-voxel 3D people (`RoundedBoxGeometry` + room-matched warm Stylized PBR) with expressive blinking/chewing pixel faces, grounded living idle animations (no vertical float), 2-phase fork-to-mouth eating, smooth pickup/drag hands-up float, return-to-queue slide, floating-to-seat gravity drop, hop-and-swivel chair rotation, hover waving, upright stance with camera-tilted heads, and 90° cardinal worker turns (all regulars, 9 special archetypes, Server, Chef, Bistro Stylist — active automatically in `3D PBR` mode) & upright cylindrical depth-tested 2D paper-doll billboards with tiered VRAM LRU cache.
  - `/src/components/diorama3d/editor/{surfaceRaycastSnap,wallSurfaceRaycast,threeEditorRaycaster,editorDragSessionTypes,editorPointerDownDispatch,useBuildBrushDrag,useFenceBrushDrag,useDeckAndRoomSculptActions,ghostPreview3D,editorCursorGeometries3D,editorCursor3D,editorHoverArrows3D,editorObjectBoxResolver,editorWallAndZoneBoxes,editorManipulatorHoverSolver,editorAxisDragMath,editorUnifiedHoverEvaluator,editorUnifiedHandleStep,editorWallAndDeckHandleSteps,useUnifiedObjectHandleDrag,editorHoverGhostResolver,editorShapeOutline3D,editorOutlineHullHelpers,roomPaintDrag3D,editorParticlePool3D,editorTactileFx3D,editorDragSnapMath,useRoomEditorSession,useFixtureBreakFx,useEditorShortcutsAndKeys,useEditorWallPanelBridge,useRoomEditorBrushActions,useWallBrushActions,editorFloorAndPropPetals,editorRadialPetalsBuilder,editorStairFencePetals,usePaintArcController}.ts` + `{EditorCursorDragBadge,EditorTopCornerPills,EditorBottomToolDock,EditorMiniPreviewSvgs,EditorStairAndFenceMiniSvgs,EditorBuildPreviewFan,EditorPropsPreviewFan,EditorVisualPreviewCards,EditorMaterialPreviewStrip,EditorRadialMenuBridge,EditorRadialPetalMenu,EditorPaintSwatchArc,EditorPresetsSlideDrawer}.tsx` — Unified 3D Room Editor.
- **Experimental PBR 3D Worlds (`/src/components/diorama3d/experimental`)**:
  - `buildExperimentalWorld3D.ts`, `experimentalPbrMaterials.ts`, `expTierBuilder.ts`, `expAquaticWorld3D.ts`, `expStreetsideWorld3D.ts`, `expRooftopWorld3D.ts`, `expNeonAlleyWorld3D.ts`, `expFuturisticWorld3D.ts`.

---

## Shared 3D SVG Overlay & Room Editor (`/src/components/diorama2d`)

- **Active in 3D Mode (`hide3DProps=true`)**:
  - `dioramaPerspective.ts` + `perspective/{perspectiveTypes,perspectiveMath,perspectiveSvgPathProjector,perspectiveRoomGeometry,perspectiveExtrusion,RoomProjectionContext}.*`, `diorama2dThemes.ts` — 1-point perspective / 3D projection context bridge & Worlds 1–12 + experimental theme specs.
  - `DioramaPerspectiveSceneSVG.tsx`, `DioramaDecorZonesOverlaySVG.tsx`, `DioramaProjectedFloorAndCarpetsSVG.tsx`, `DioramaTableEditorOverlaySVG.tsx`, `DioramaTableFootprintsOverlaySVG.tsx`, `scene/buildDioramaDepthItems.tsx`, `scene/DioramaSceneProps.ts`.
  - `scene/dioramaStationCoords.ts` + `scene/DioramaStationHitboxesSVG.tsx`, `scene/DioramaTableEntitySVG.tsx`, `scene/DioramaTableSeatsAndMenusSVG.tsx`, `scene/dioramaTableLogic.ts`, `scene/DioramaTableBubblesSVG.tsx`, `scene/DioramaKitchenZoneSVG.tsx` + `scene/DioramaKitchenStandsSVG.tsx`, `scene/DioramaFrontStationsSVG.tsx`, `scene/DioramaWaitingQueueSVG.tsx`, `scene/Diorama3DStationStatusSVG.tsx`, `scene/DioramaUpgradeOverlaysSVG.tsx` + `scene/WorkstationUpgradeBubbleSVG.tsx`, `scene/DioramaPatioWeatherOverlaySVG.tsx`, `scene/DioramaSceneOverlaysSVG.tsx`, `scene/DioramaFloorRingsAndDragSVG.tsx`.
  - `editorOverlay/{buildEditorOverlayGeom,DioramaEditorExtrasOverlaySVG,DioramaWallFixturesOverlaySVG,DioramaWallHandlesOverlaySVG}.*`.
  - `viewer/{DioramaRoomJsonModal,dioramaViewerFixtures,PlaytestStudioBottomDock,PlaytestStudioTopBars,StudioWorldStageModal,useDioramaRoomEditor,useRoomCustomizationState}.*` + `viewer/editor/{editorToolTypes,floorSlabActionHelpers,useEditorLayoutActions,useEditorPresetJsonActions,useEditorSlotCommit,useEditorTableActions,useFloorSculptActions,usePropCustomizationActions,useRoomNamedPresets,useStairAndFenceActions,useWallItemEditorActions,useWallPanelActions,useZoneCustomizationActions}.ts`.
- **Shared Floor Texture Patterns (`floors/`)**: `floorTileUtils.ts`, `floorPatternsWorlds1to6.tsx`, `floorPatternsWorlds4to6.tsx`, `floorPatternsWorlds7to12.tsx`, `floorPatternsExperimental.tsx`, `waitingCarpetsByWorld.tsx`, `waitingCarpetsWorlds7to12.tsx`, `centerRugsByWorld.tsx`.

---

## Data, Simulation & Language Engine (`/src/data`, `/src/engine`, `/src/courses`)

- **Multi-Language Courses (`/src/courses`)**:
  - `activeCourse.ts`, `courseBundles.ts`, `courseRegistry.ts`, `sharedCourseLevels.ts`, `courseSessionHelpers.ts`, `courseAlmanacDetails.ts` — Active course state (`es` | `de` | `ja`), lazy dynamic-import course bundle loader (`ensureCourseLoaded`) keeping inactive DE/JA chunks off initial boot, course-scoped curriculum/vocab/token lookup, compact 384-shift shared level generator for DE/JA, shared SRS/mistake-recycling/deduplication helpers, Japanese particle segmentation, and DE/JA Almanac inspector details (including German verb conjugation tables).
  - `/src/courses/de/{deCurriculum,deQuestionEngine,deVisualGuide,deVocabData}.ts` + `/src/courses/de/vocab/{types,w01_04,w05_08,w09_12}.ts` — German (CEFR A1–B2) 384-shift curriculum, 48 steps, 2,000+ word catalog, question engine, and shift visual guides.
  - `/src/courses/ja/{jaCurriculum,jaQuestionEngine,jaVisualGuide,jaRomaji,jaVocabData}.ts` + `/src/courses/ja/vocab/{helpers,w01_04,w05_08,w09_12}.ts` — Japanese (JLPT N5–N2) 384-shift curriculum, 48 steps, 2,000+ word catalog, Romaji/Kana/Kanji normalizer, question engine, and shift visual guides.
  - `/src/courses/__tests__/multiLanguageCourses.test.ts` — Vitest unit suite verifying DE/JA curricula, zero Spanish leaks, filter modes, SRS/deduplication, answer validation, and per-course save isolation.

- **Curriculum, Topics & Guides (`/src/data`)**:
  - `curriculum.ts` + `curriculum/{worldScale,worlds,stepsPart1,stepsPart2,stepsPart3,stepsPart4B1,stepsPart5B2,campaignLevels,difficultyProfiles}.ts` + `curriculum/levels/{w01Levels,w02Levels,w03Levels,w01To03Levels,w04To06Levels,w07To09Levels,w10To12Levels}.ts` — **12 Worlds, 384 Shifts (32/world, 4 Acts), 72 Grammar Steps**, difficulty profiles.
  - `topics.ts` + `topics/{topics01To14,topics15To28,topics29To42,topics43To55,topics56To70B2}.ts` — **70 Conversational Topics** (A1–B2).
  - `worldThemes.ts` + `themes/{types,themesWorlds1to4,themesWorlds5to8,themesWorlds9to12}.ts` — Worlds 1–12 palettes.
  - `lexicon.ts`, `vocabExpansion.ts`, `vocabExtrasA2.ts`, `spanishSynonyms.ts` — Legacy A1–A2 lexicons and synonym tables.
  - `vocab/{vocabPackBuilders,w01To03Pack,w04To06Pack,w07To09Pack,w10To12Pack}.ts` + `vocab/w01..w12/*` (`w01Nouns`, `w01AdjsVerbsPhrases`, ..., `w12Nouns`, `w12Adjs`, `w12Verbs`, `w12Phrases`) — Sharded A1–B2 vocabulary packs across all 12 Worlds.
  - `vocabCatalog.ts` + `{vocabCatalogCoreVerbs,vocabCatalogLegacyRemap,vocabCatalogData,vocabCatalogEnglishIndex,vocabCatalogQueries}.ts` — **4,619-item** Almanac catalog (`2,453` nouns, `797` adjectives, `677` verbs + `7` core special verbs, `685` phrases), legacy shift remapping, English index, and query helpers.
  - `almanacDetails.ts`, `almanacVerbData.ts` — Word Inspector payloads, 5-tense verb tables, dialect notes.
  - `shiftGuides.ts` + `guides/{types,dynamicShiftGuides,dynamicShiftModeGuides,world01..world12}.ts` — Visual & dynamic grammar/mode shift guides for all 72 steps and shift modes.
- **Floor Simulation (`/src/engine`)**:
  - `floorTickEngine.ts` + `floor/{tickContext,chefAndPhoneTick,seatedTablesTick,stylistAndUpgradesTick,serverWorkerTick}.ts` + `floor/server/{serverMovement,serverStationActions,serverTableActions,serverTaskDispatch}.ts` — 60fps floor simulation.
  - `floorSimHelpers.ts`, `inLevelUpgrades.ts`, `shiftObjectives.ts`, `questsEngine.ts` + `questBuilder.ts`, `floorPathfinding.ts`, `floorTopology.ts` + `topology/{topologyTypesAndMeta,experimentalWorldTopologies,topologyElevationAndBuild,topologySlabSync,floorZoneGraphTypes,floorZoneGraphBuilder,multiLevelPathfinder,stairPortalRouting}.ts`, `tableProgression.ts` + `progression/{colorAndArchetypeRules,levelFloorDiff,partyQueuePacing,seatingRotation,shiftTableLayouts}.ts`, `worldMechanics.ts`, `worldExclusiveLayouts.ts`, `world2CourtyardLoft.ts`, `counterBarLogic.ts`, `seatPartyLogic.ts`, `floatingPopups.ts`, `spawnPacing.ts`, `shiftInitialization.ts`, `shiftInitHelpers.ts`.
  - `/src/engine/__tests__/{floorTickEngine,floorTopology,floorZoneGraph,inLevelUpgrades,multiLevelServerWalk,questionGenerator,questsEngine,shiftObjectives,srsAndSteps72,tableProgression,worldMechanics}.test.ts` — Vitest unit suites.
- **Spanish Question Engine, SRS & Scenarios (`/src/engine`)**:
  - `questionGenerator.ts`, `nonEsQuestionDispatch.ts`, `questionGeneratorHelpers.ts`, `stepQuestionGenerator.ts`, `reviewTicketBuilder.ts`, `answerValidation.ts`, `srsSelector.ts`, `spiralSelector.ts`, `shiftSession.ts`, `shiftTicketHelpers.ts`, `shiftGuideHelpers.ts`, `levelIntroBriefs.ts`, `verbShiftCards.ts`, `practiceModeTransforms.ts`.
  - `spanishHelpers.ts`, `spanishTextNormalization.ts`, `spanishVerbComplements.ts`, `spanishCommands.ts`, `numbersTimeEngine.ts`, `narrativeEngine.ts`, `narrativeContext.ts`, `narrativeTemplatesB2.ts`.
  - `messageScenarios.ts` + `scenarios/{types,world2Scenarios,worlds3To12Scenarios,worlds8To10B2Scenarios,worlds11To12B2Scenarios,worlds8To12B2Scenarios}.ts` + `scenarios/world2/{world2ScenariosA,world2ScenariosB,world2ScenariosC}.ts` + `scenarios/b2/{b2ScenarioHelper,w08Scenarios,w09Scenarios,w10Scenarios,w11Scenarios,w12Scenarios}.ts` — 94 authored 3-blank `MESSAGE_CLOZE` blueprints (including 45 B1/B2 scenarios for W8–W12).
  - `contextualVocab.ts` + `vocab/{abstractNounFrames,almanacDrillHelpers,frameUnlockHelpers,specialNounFrames,topicAndAlmanacDrills,verbAndPhraseFrames,vocabFrameBuilders,wordTranslationBuilder}.ts` + `vocab/frames/{nounFramesDiningFood,nounFramesObjectsAbstract,nounFramesPeoplePlaces}.ts`.
  - `grammar/{types,articlesNounsSteps,articlesCoreSteps,determinersPrepositionsSteps,clausesNumbersSteps,clausesCohesionSteps,interrogativesStep43,numbersTimeQuestionsSteps,pronounsCommandsSteps,verbsTenseSteps,verbsPresentSteps,verbsPastFutureSteps}.ts` + `grammar/{clauses,determinersPrepositions,pronounsCommands,verbsPastFuture,verbsPresent}/*` + `grammar/b1/{b1Dispatcher,b1TemplateBuilder,pluperfectData,pluperfectPassiveSteps,subjunctiveCoreData,subjunctivePresentSteps}.ts` + `grammar/b2/{b2CompoundRelativesSteps,b2Dispatcher,b2RelativesNuanceSteps,imperfectSubjunctiveSteps}.ts`.

---

## Types & Utilities (`/src/types`, `/src/utils`)

- `/src/types/game.ts` + `/src/types/metaProgression.ts` + `/src/types/floorEntities.ts` — All domain, curriculum, floor entity, ticket, SRS (`WordSrsRecord`), meta-progression (`ShiftObjectiveState`, `QuestsProgressState`, `CosmeticsProgressState`), mistake/combo, and v4 save-state TypeScript contracts.
- **Progression, Upgrades & Audio (`/src/utils`)**:
  - `bistroUpgrades.ts` — 5-level Bistro Shop upgrade definitions (`espresso_pass`, `velvet_cushions`, `drink_cooler`, `bus_cart`, `tip_jar`) and `getUpgradeEffects`.
  - `diamondShopCatalog.ts` — Diamond shop specifications for Reveal Tokens, consumables (`calm_bell`, `opening_capital`, `streak_shield`), `100 💎` QoL unlocks, Tip Jar skins, and 3D Worker Outfits.
  - `customGameAssets.tsx` — Typed registry (`CUSTOM_UI_ART`, `CUSTOM_SHOP_UPGRADE_ART`, `CUSTOM_BOOSTER_ART`, `CUSTOM_PORTRAIT_ART`, `CUSTOM_WORLD_MAP_PANORAMAS`) and `<GameArtIcon />` component for sliced 2D game art under `/public/assets/custom/`.
  - `progressStorage.ts`, `progressMigration.ts`, `metaProgressActions.ts`, `srsStorageHelpers.ts`, `mobileBackupTransfer.ts` — v4 save schema (`CURRENT_PROGRESS_VERSION = 4`, 384-shift migration from v1–v3, `wordSrsById`, `diamonds`, `quests`, & `cosmetics`), mobile Share/Clipboard backup export/import, and localStorage persistence.
  - `mobileViewport.ts` (+ `__tests__/mobileViewport.test.ts`), `devicePerfTier.ts`, `masterFrameLoop.ts` — Viewport metrics, mobile layout helpers, soft-keyboard resize immunity guards (preventing mid-level WebGL stage resize/reloads), adaptive GPU performance tiering (`HIGH` / `BALANCED` / `LOW_POWER`), and single priority-ordered master `requestAnimationFrame` loop (`SIM` → `CAMERA` → `RENDER` → `OVERLAY`).
  - `sound.ts`, `soundCatalog.ts`, `soundOstManager.ts`, `soundLoops.ts`, `soundSynth.ts`, `dragFeedbackSfx.ts`, `spanishTts.ts` — `SoundEngine` (`soundFX`) facade, OST/SFX preload & crossfades, continuous loops, Web Audio synth, drag SFX, and Almanac Web Speech TTS.
- **Room Editor & Storage (`/src/utils`)**:
  - `customRoomCore.ts`, `customRoomLayout.ts` + `roomLayout/{kitchenDerivedGeometry,roomBoundsAndCoords,roomResizeAndClamps,roomTemplatesAndSerialization,stationMeta}.ts`, `tableEditorLayout.ts` + `{tableEditorBounds,tableEditorPresetsAndArrange,tableEditorValidation,tableValidationObstacles}.ts`, `roomCustomizationTypes.ts`, `roomCustomizationCatalogs.ts`, `roomPresetsStorage.ts`, `roomLookConfig.ts`, `/src/utils/editor/{counterBarEditorOps,cozyContextRules,crossWorldMaterials,crossWorldPropRegistry,deckFusionSolver,deckRiderSync,editorCommandStack,editorOverlapGuard,editorSmartSnap,editorSoundFx,fencePathSolver,floorSlabModel,floorSlabSculpt,paintArchSwatches,paintContextSwatches,polygonBoolean2d,polygonGeometryHelpers,roomPresetV2,staircaseCatalog,stairPlacementSolver,wallFixtureAttachment,wallGraphSolver,wallOpeningSolver,windowStyleCatalog}.ts`.
- **Utility Tests (`/src/utils/__tests__`)**:
  - `{editorCommandStack,editorSmartSnap,floorSlabSystem,progressStorage,wallResizeAttachment,wallPanelsAndFixtures,wallGraphAndDeckFusion,wallOpeningsAndArchways,roomEditorJuiceAndFx,roomEditorMilestone1,roomEditorPhase1Fixes,roomEditorFlawsFixes,roomEditorV2Milestone1,roomEditorV2StairsAndFloors,roomEditorV2Fences,roomEditorV2PaintArc,roomEditorV2PolishUnification,roomEditorUnifiedManipulator}.test.ts`.
