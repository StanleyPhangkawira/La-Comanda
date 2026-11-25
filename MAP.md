# Repository Map — The Pass (La Comanda)

Compact codebase index for rapid pre-scan before editing.

---

## ⚠️ RENDERER POLICY (READ FIRST — 3D-FIRST, LEGACY FROZEN)

- **PRIMARY & ONLY ACTIVE RENDERER**: **3D Hybrid** (`THREE_D`, default in shifts)
  - Entry & 3D scene: `/src/components/diorama3d/*` (`World1Hybrid3DFloor.tsx`, Three.js stage, builders, experimental PBR worlds).
  - Shared projected SVG actor/HUD overlay used by 3D (`hide3DProps={true}`): `/src/components/diorama2d/dioramaPerspective.ts`, `/src/components/diorama2d/diorama2dThemes.ts`, `/src/components/diorama2d/DioramaPerspectiveSceneSVG.tsx`, `/src/components/diorama2d/scene/{dioramaStationCoords,DioramaTableEntitySVG,dioramaTableLogic,DioramaTableBubblesSVG,DioramaKitchenZoneSVG,DioramaFrontStationsSVG,DioramaWaitingQueueSVG,DioramaSceneOverlaysSVG,Diorama3DStationStatusSVG,DioramaPatioWeatherOverlaySVG}.*`, `/src/components/FloorVisualEffectsSVG.tsx`, `/src/components/FloatingTipPopupSVG.tsx`.
- **RETIRED / FROZEN (LEGACY — DO NOT DELETE, DO NOT UPDATE)**:
  - **Classic 2D (`CLASSIC`)**: `/src/components/IsometricCafeFloor.tsx`, `/src/components/floor/{ClassicTableSlotSVG,ClassicTableSurfaceSVG,DiningTablesLayerSVG,KitchenZoneLayerSVG,WaitingAndOverlayLayerSVG}.tsx`.
  - **2D Diorama-only (`DIORAMA`)**: Removed (3D Hybrid is the sole Diorama renderer). Shared SVG overlay helpers remain in `/src/components/diorama2d/{DioramaExtrudedEntitiesSVG,DioramaProjectedFloorAndCarpetsSVG}.tsx` and `scene/DioramaTableLegacy2DLayerSVG.tsx`.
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
- `/src/App.tsx` — Minimal top-level router (~91L) delegating Campaign/Practice state to `useCampaignShiftController`, `AppNonShiftScreens`, `<ShiftProvider><PlayingShiftStage /></ShiftProvider>`, and `ScreenTransitionOverlay`.
- `/src/state/floorSimStore.ts` — External ref-backed `FloorSimStore` decoupling 60fps simulation ticks (`useFloorSimFrame`) from discrete UI re-renders (`useFloorSimDiscrete`), plus shared `computeStationCooldownProgress`.
- `/src/state/roomEditorInteractionStore.ts` — External ref-backed `RoomEditorInteractionStore` decoupling 60fps Room Editor ghosts, drag alignment guides, hover targets/whispers, and tactile FX from top-level React re-renders.
- `/src/state/editor/roomEditorStore.ts` — Unified single-source-of-truth Room Editor document (`slots`, `customRoomLayout`, `customizationExtra`) and single atomic Undo/Redo history store.
- `/src/state/shift/{ShiftContextTypes,ShiftProvider,useShiftSelectors}.ts` — Shift React Context, selection/action selectors, `buildShiftContextValueFromController`, and `resolveFloorPropsWithShiftContext`.
- `/src/state/__tests__/{floorSimStore,roomEditorInteractionStore,roomEditorPhase3,smartDeckAndWallLoft,cozyBuildingPhaseCD,cozyFloorSculptAndFx}.test.ts` — Vitest unit tests verifying 0 discrete renders on 60fps simulation/editor streams, per-ID 3D mesh pooling invariance, unified store atomic undo/redo, 3D raycast picking, smart context decks/lofts, wall-click loft spawning, loft table placement & walking, Phase C deck handles/petals, Phase D freeform room grid sculpting, zero-reload in-place floor sculpting, and cozy context rules.
- `/src/hooks/useCampaignShiftController.ts` + `useCampaignMetrics.ts` + `campaignStagePropsBuilder.ts` — Campaign/Freeplay shift state orchestration, metrics/vocab capture tracking, and stage prop assembly.
- `/src/hooks/useShiftCurriculumMeta.ts` — Derived shift curriculum, station unlock flags, tutorial guide metadata, live cooldown percentages, and inline vocab hint suppression (`useShiftCurriculumMeta`, `useShiftLiveMeta`).
- `/src/hooks/useShiftFloorController.ts` — 60fps `requestAnimationFrame` floor simulation loop backed by `FloorSimStore`, station arming, and active ticket derivation.
- `/src/hooks/useFloorStationHandlers.ts` — Station interaction callbacks (pass, cooler, podium, dessert, tapas, vinyl, stylist, breaker, phone, packaging).
- `/src/hooks/useFloorTableAndNavHandlers.ts` — Immediate seating, table click, floor walk, and drag-serve tray handlers.
- `/src/hooks/useFloorDragController.ts` + `useFloorDragHoverAndDrop.ts` + `dragFeedbackHelpers.ts` — Unified pointer drag-and-drop, elevation-filtered hover/drop helpers, hit-testing, scroll-wheel/hover seat rotation SFX, seat-match hover sparkles, and wrong-table hints.
- `/src/hooks/useOrderTicketController.ts` + `useOrderTicket{Finalize,Keyboard,Reveal}.ts` — Ticket input state (MC/Scramble/Cloze/Message Cloze), order finalization, reveal purchases, Almanac word capture, mistake logging, combo burst trigger, keyboard shortcuts.
- `/src/hooks/useShiftLifecycle.ts` — Shift startup/restart (`buildShiftSetup`), victory/loss/strike monitoring, progress saving, Playtest quick actions.
- `/src/hooks/useShiftAudioLoops.ts` — Audio prefs, menu/shift OST, and cooking/outage/stylist ambient loops.
- `/src/hooks/usePlaytestShiftSettings.ts` — Playtest sandbox toggles & persisted `ShiftVisualStyle` (default `'THREE_D'`).
- `/src/hooks/usePlaytestSandbox.ts` + `playtestResetBuilder.ts` + `usePlaytestDebugActions.ts` + `usePlaytestCaptureAndBg.ts` — Playtest sandbox simulation state, reset state builder, quick debug actions, custom backdrop & PNG capture hooks.
- `/src/hooks/useScreenTransition.ts` — Black curtain screen transitions (`runBlackTransition`, `navigateWithTransition`).

---

## Active UI & Gameplay Components (`/src/components`)

- **Screen & Shift Stage**:
  - `AppNonShiftScreens.tsx` — Router for `MAIN_MENU`, `PLAYTEST_STUDIO`, `SERVICE_MAP`, `STUDY_HUB`.
  - `PlayingShiftStage.tsx` — Active shift layout mounting 3D floor (or legacy adapter bridge), HUD, ticket drawer, overlays, briefing, tutorial, outage, wiring modal, and Playtest bar.
  - `ShiftHudConsole.tsx` — Floating top HUD (`z-[28]`, stays bright over power outages): guest gauge, hearts, score/tips, combo, Expert bar, renderer toggle, pause.
  - `ShiftOverlays.tsx` — Mid-shift Pause, Game Over, Victory Bill, and `MistakeReviewModal` trigger.
  - `VictoryBillModal.tsx` — Animated guest-check receipt with rolling totals, PAID stamp, and Review Mistakes button.
  - `MistakeReviewModal.tsx` — Post-shift mistake breakdown modal (prompt, user answer/revealed, correct answer, explanation).
  - `OrderTicketDrawer.tsx` — Bilingual order ticket UI, highlightable vocab, MC/Scramble/Cloze/Multi-blank inputs, accent bar, reveal, Shift Guide shortcut.
  - `TutorialRecipeModal.tsx` — Two-page open-book Shift Briefing with visual grammar rules and vocab cards.
  - `ServerBriefingBubble.tsx` — Tap-to-advance shift intro bubble from server.
  - `AlmanacCaptureOverlay.tsx` — Flying newly discovered word chips HUD.
  - `ElectricityWiringModal.tsx` & `PowerOutageOverlay.tsx` — Breaker panel wire-matching modal & cursor-flashlight blackout mask (`z-[25]`).
  - `PlaytestShiftToolbar.tsx`, `PlaytestStudioView.tsx` + `/src/components/playtest/{buildPlaytestFloorProps,dispatchPlaytestEditorMove,usePlaytestStudioHandlers,PlaytestStudioStageArea,PlaytestStudioEditorAndDock,buildEditorRadialCallbacks,PlaytestStudioHudAndModals}.*`, `ScreenTransitionOverlay.tsx`, `AudioVolumeControl.tsx`.
  - `/src/components/floor/{floorCoords,floorSeatsAndTiles,FloorSharedSvgDefs,floorUpgradeVisualFlags,FloorSharedWidgetsSVGs,LegacyAwareFloorRenderer,legacyFloorAdapter}.*` — Shared floor coordinates, seats/tiles helpers, SVG defs, upgrade flags, widgets, and legacy renderer adapter isolating `BistroFloorProps` (`LegacyFloorAdapterBridge` hydrates 60fps legacy frames).
- **Menus & Study Hub**:
  - `MainMenuView.tsx` + `/src/components/menu/{MainMenuDesktopView,MainMenuSceneBackdrop,MainMenuMobileView,MainMenuSettingsModal,MainMenuPlaytestModal,BistroCounterDioramaSVG}.tsx`.
  - `ServiceMapView.tsx` — 12 Worlds / 120 Shifts campaign map.
  - `StudyShopHubView.tsx`, `BistroShopModal.tsx`, `AlmanacView.tsx`, `AlmanacWordModal.tsx`, `HighlightableSpanishText.tsx`.
- **Characters, Decor & Floor Effects**:
  - `VoxelCustomerSVG.tsx` + `/src/components/characters/{characterPalettes.ts,CustomerBackSpriteSVG.tsx,SpecialArchetypeSVGs.tsx,WorkerSpritesSVGs.tsx}` — Front/side/back-facing customer, archetype, Stylist, Chef, and Server SVGs.
  - `FloorVisualEffectsSVG.tsx` — `ChefCookingSmokeSVG`, `PhoneRingPulseSVG`, `ServerHeadComboSVG`, `HoverSeatSparklesLayerSVG`, `WrongTableHintsLayerSVG`.
  - `FloatingTipPopupSVG.tsx` — 60fps floating tip/match/clean-sparkle popups & angry smoke puffs.
  - `WorldDecorSVGs.tsx` + `/src/components/decor/{CounterPropsSVGs,DiningFloorArtSVG,HostCarpetArtSVG,NewFloorPropsSVGs,TakeoutAndHostStationsSVGs,WallBotanicalDecorSVGs}.tsx` + `/src/components/decor/props/{AcousticVinylStationSVG,TableCandleCenterpieces,TableCandleDecorSVG,TapasStationSVGs}.tsx`.
  - `/src/components/floor/{floorCoords.ts,floorSeatsAndTiles.ts,FloorSharedSvgDefs.tsx,floorUpgradeVisualFlags.ts,FloorSharedWidgetsSVGs.tsx}` — Shared floor coordinates, seat/tile helpers, SVG defs, upgrade flags, hearts/widgets (used by 3D & legacy).

---

## 3D Hybrid Bistro Engine — PRIMARY TARGET (`/src/components/diorama3d`)

- **Stage, Camera & Lighting**:
  - `World1Hybrid3DFloor.tsx` + `Hybrid3DFloorProps.ts` + `World1HybridSvgOverlay.tsx` + `World1HybridSvgOverlayProps.ts` + `DioramaHighFreqOverlaySVG.tsx` + `world1SnapshotBuilder.ts` + `useWorld1StageProjection.ts` + `useWorld1EditorAnchorSync.ts` — Main 3D gameplay stage, standalone props contract, `ShiftContext` integration, SVG overlay wrapper with `RoomProjectionProvider`, dedicated 60fps `useFloorSimFrame` leaf overlay (`DioramaHighFreqOverlaySVG`), camera projection/panel anchor, radial anchor sync, and scene snapshot builder.
  - `useWorld1ThreeStage.ts` + `stage/{stageTypes,stageRendererSetup,stageSceneRebuilder,stageTickLoop,useStageEditorRaycasters}.ts` — Persistent WebGLRenderer coordinating Worlds 1–12, experimental PBR worlds, room sizes, custom sculpted room contours, custom props/elevations, 3D editor raycasting, PBR rig, and Orbit controls.
  - `useWorld1LockedPanLoop.ts` — Room-clamped cursor-follow spring pan syncing Three.js `setViewOffset` and SVG `viewBox`.
  - `useWorld1EditorDrag.ts` + `editor/{editorTargetDragStep,wallItemDragProjection}.ts` — 3D Room Editor pointer drag unprojection, target move step, & wall-item drag projection helpers.
  - `world1CameraMath.ts` — Calibrated `PerspectiveCamera`, `DIORAMA_3D_ELEVATIONS`, and `createThreeFloorProjector`.
  - `world1LightingAndMats.ts` — Exact-palette unlit material pool, extruded block/rim geometries, soft shadow & glow textures.
  - `pbrLightingRig.ts` + `world1ShadowCatcher3D.ts` — Color-faithful warm-plum `ShadowMaterial` soft shadow catcher (ON by default with `NoToneMapping` keeping all original colors untouched) plus `RoomEnvironment` IBL & ACES mood rig for experimental worlds.
- **Tables, Stations, Architecture & People**:
  - `world1TablesBuilder.ts`, `world1TableBundleBuilder.ts` — 3D dining table manager & per-slot bundle builder orchestrating multi-bar bundles, chair color/decal sync, drop outlines, and disposal.
  - `world1TableMeshes3D.ts`, `world1TableDropHighlight.ts` — Table legs/apron/tabletop/tablecloth/trim/centerpiece, dirty clutter, and multi-bar drop-highlight resolver.
  - `world1TableDishes3D.ts` — GLSL eating progress ring shader, Main/Coffee/Dessert/Tapas 3D dishes, rising steam wisps, and stage sync.
  - `world1FloorOutline.ts` — Thick animated GLSL floor highlight outline for tables & stations.
  - `world1FurnitureStyles.ts` + `furniture/{worldTableShapeSpecs,worldChairStylesPart1,worldChairStylesPart2,worldStylistMakeovers,worldStylistCenterpieces}.ts`, `world1ChairDecals.ts`, `world1SeatingStyleBuilder.ts`, `world9CounterBar3D.ts`, `worldSpecialSeating3D.ts` — Per-world table/chair/Stylist styles, seat streak/suit decals, Barista/Booth overlays, unified 6-stool World 9 Counter Bar + per-stool dirty clutter, World 11 Scenic Rim, and World 12 Plush Lounge Booth 3D composites.
  - `world1StationsBuilder.ts` + `world1StationsExtrasBuilder.ts`, `world1FrontStationsBuilder.ts` + `world1TakeoutStationsBuilder.ts`, `world11PatioAndAwning3D.ts` — 3D Pass, Stove, Cooler, Dessert, Tapas, Breaker, Podium, Vinyl, Packaging, Phone stations, plus World 11 Indoor/Patio glass conservatory divider, retractable striped 3D awning crank, and 3D rain/sunburst FX.
  - `world1RoomBuilder.ts` + `world1RoomTextureBaker.ts` + `world1FloorGeometry.ts` + `world1RoomShellWalls.ts`, `world1WallPanelsBuilder.ts` + `world1WallOpeningMeshBuilder.ts` + `world1WallCornerAndCutaway.ts` + `wallTileTextureCache.ts` (detached thick 3D wall panels with solved L/T/`+` corner pilasters, directly selectable pierced Wall Windows with all 8 World Window Styles & Archways, unbroken collinear UVs, trim end-caps, top cornice rim, smooth orbit cutaway ducking, and `RepeatWrapping` 280px architectural strip cache), `world1FloorZones3D.ts` (independent 3D Kitchen Floor slab, Center Rug & Waiting Carpet meshes), `floorTileTextureCache.ts` (shared repeating Base & Upgraded world floor tile texture cache for floors/decks/lofts), `world1ArchPropsBuilder.ts` + `world1ArchWindowsAndSconces.ts` + `world1ScenicWindowMesh.ts` + `world1ArchPlantersAndDoor.ts`, `world1DecorZoneSync.ts`, `world1OpenAirBuilder.ts` + `openAir/{openAirPanoramaTex,openAirBasePerimeter,openAirCoastalBuilder,openAirCourtyardStreetside,openAirRooftopPlaza}.ts`, `world1AquaticBuilder.ts` + `aquatic/{aquaticHelpers,aquaticBackdropAndHull,aquaticLeftWingTanks,aquaticRightWingBalconies}.ts`, `world1CustomPropsAndElevations.ts` + `world1CustomPropMeshes.ts` + `world1DeckMeshBuilder.ts` + `world1FreeFloorSlabBuilder.ts` + `world1StairsMeshBuilder.ts` + `world1FencesBuilder.ts` (per-ID pooled 3D props, smart decks, custom-contour architectural upper floor slabs, all 12 World-themed standalone staircases & 12 repeating restaurant fences with per-part sprout pop-in), `zoneStairsAndRailings3D.ts`, `World1FloorAssetSvg.tsx`, `World1WallAssetSvgs.tsx`.
  - `world1People3DSync.ts` + `world1People3DRigs.ts`, `world1People2DBillboards.ts` + `people2dBillboardMeshHelpers.ts`, `people2dPaperDollRig.ts`, `people2dSvgLayerSplitter.ts`, `people2dKeyframeEval.ts` — 3D chibi people & upright cylindrical depth-tested 2D paper-doll billboards (`alphaTest: 0.45`, smooth stair `elevationY`, 3D open menu books, overhang peek halos).
  - `/src/components/diorama3d/editor/{surfaceRaycastSnap.ts,threeEditorRaycaster.ts,editorDragSessionTypes.ts,useDeckHandleDrag.ts,usePropHandleDrag.ts,useWallHandleDrag.ts,useBuildBrushDrag.ts,useFenceBrushDrag.ts,useDeckAndRoomSculptActions.ts,ghostPreview3D.ts,editorHoverGhostResolver.ts,editorShapeOutline3D.ts,roomPaintDrag3D.ts,editorParticlePool3D.ts,editorTactileFx3D.ts,editorDragSnapMath.ts,useRoomEditorSession.ts,useEditorShortcutsAndKeys.ts,useEditorWallPanelBridge.ts,useRoomEditorBrushActions.ts,useWallBrushActions.ts,EditorTopCornerPills.tsx,EditorBottomToolDock.tsx,EditorMiniPreviewSvgs.tsx,EditorStairAndFenceMiniSvgs.tsx,EditorPropsPreviewFan.tsx,EditorVisualPreviewCards.tsx,EditorMaterialPreviewStrip.tsx,EditorRadialMenuBridge.tsx,EditorRadialPetalMenu.tsx,editorRadialPetalsBuilder.tsx,editorStairFencePetals.tsx,EditorPaintSwatchArc.tsx,usePaintArcController.ts,EditorPresetsSlideDrawer.tsx}` — Tiny Glade-inspired 3D Room Editor: true 3D cursor-driven surface snapping & picking (including directly clickable Wall Windows & Archways), chunky rounded cartoon white outer silhouette outlines (zero wireframe lines), calm structural animations with per-post fence sprouting, unified multi-level custom-shape floor sculpting (`1F`/`2F`/`3F`), all 24+ Base & Upgraded floor swatches with live miniature tile previews, unified 8-style Scenic & Wall Window painting, Delete/Backspace/R/WASD camera glide & quick right-click cancel, and compact presets slide-over drawer.
- **Experimental PBR 3D Worlds (`/src/components/diorama3d/experimental`)**:
  - `buildExperimentalWorld3D.ts`, `experimentalPbrMaterials.ts`, `expTierBuilder.ts`, `expAquaticWorld3D.ts`, `expStreetsideWorld3D.ts`, `expRooftopWorld3D.ts`, `expNeonAlleyWorld3D.ts`, `expFuturisticWorld3D.ts`.

---

## Shared 3D SVG Overlay & Room Editor (`/src/components/diorama2d`)

- **Active in 3D Mode (`hide3DProps=true`)**:
  - `dioramaPerspective.ts` + `perspective/{perspectiveTypes,perspectiveMath,perspectiveSvgPathProjector,perspectiveRoomGeometry,perspectiveExtrusion,RoomProjectionContext}.*`, `diorama2dThemes.ts` — 1-point perspective / 3D projection context bridge & Worlds 1–12 + experimental theme specs.
  - `DioramaPerspectiveSceneSVG.tsx` + `scene/buildDioramaDepthItems.tsx` — Depth-sorted SVG overlay compositor (actors, bubbles, drag ghosts, popups, station HUDs).
  - `scene/dioramaStationCoords.ts` + `scene/{DioramaServerOverlaySVG,DioramaStationHitboxesSVG}.tsx` — Canonical & custom-room station anchors and 3D height projections.
  - `scene/DioramaTableEntitySVG.tsx` + `scene/DioramaTableSeatsAndMenusSVG.tsx` — Memoized table overlay (seated characters, drag preview ghosts, Stylist orbit, reading menus, hearts).
  - `scene/dioramaTableLogic.ts` — Pure table state, drop-target, seat-match, and preview computation.
  - `scene/DioramaTableBubblesSVG.tsx` — Elevated tabletop status bubbles, cravings, critic seal, held tray indicator, angry particles.
  - `scene/DioramaKitchenZoneSVG.tsx` + `scene/{DioramaKitchenStandsSVG,DioramaKitchenAlcoveAndStoveSVG}.tsx`, `scene/DioramaFrontStationsSVG.tsx`, `scene/DioramaWaitingQueueSVG.tsx` — 3D hitboxes, chef smoke, phone pulses, waiting queue.
  - `scene/Diorama3DStationStatusSVG.tsx`, `scene/DioramaPatioWeatherOverlaySVG.tsx` — 3D projected workstation progress bars, ready glows, active countdown badges, uses pips, ringing phone sound waves, plus World 11 clickable awning crank medallion & harbor weather badge.
  - `scene/DioramaSceneOverlaysSVG.tsx` + `scene/DioramaFloorRingsAndDragSVG.tsx` — Drag ghosts, tap rings, queued checkmarks, stylist timer ring badges (`DioramaStylistTimerBadgesSVG`), server-head combos, hover sparkles, wrong-table hints, popups, smoke puffs (`hideHighFreqInScene` delegates high-freq items in 3D mode).
  - `DioramaAiGuidesSVG.tsx`, `DioramaTableEditorOverlaySVG.tsx`, `DioramaTableFootprintsOverlaySVG.tsx`, `DioramaDecorZonesOverlaySVG.tsx`, `editorOverlay/{buildEditorOverlayGeom,DioramaEditorExtrasOverlaySVG,DioramaDeckHandlesOverlaySVG,DioramaPropHandlesOverlaySVG,DioramaWallHandlesOverlaySVG,DioramaWallFixturesOverlaySVG}.*`, `viewer/{dioramaViewerFixtures,useDioramaRoomEditor,useRoomCustomizationState,PlaytestStudioTopBars,PlaytestStudioBottomDock,PlaytestWorldPickerRow,DioramaRoomJsonModal,StudioWorldStageModal}.*` + `viewer/editor/{editorToolTypes,useEditorSlotCommit,usePropCustomizationActions,useZoneCustomizationActions,useFloorSculptActions,useStairAndFenceActions,useWallPanelActions,useWallItemEditorActions,useRoomNamedPresets,useEditorLayoutActions,useEditorPresetJsonActions,useEditorTableActions}.ts` — Playtest Studio & Whole Room Editor.
- **Shared Floor Texture Patterns (`floors/`)**: `floorTileUtils.ts`, `floorPatternsWorlds1to6.tsx`, `floorPatternsWorlds4to6.tsx`, `floorPatternsWorlds7to12.tsx`, `floorPatternsExperimental.tsx`, `waitingCarpetsByWorld.tsx`, `waitingCarpetsWorlds7to12.tsx`, `centerRugsByWorld.tsx` (also baked onto 3D floors via `World1FloorAssetSvg`).

---

## Legacy / Frozen Renderers (DO NOT UPDATE)

- **Classic 2D**: `/src/components/IsometricCafeFloor.tsx`, `/src/components/floor/{ClassicTableSlotSVG,ClassicTableSurfaceSVG,DiningTablesLayerSVG,KitchenZoneLayerSVG,WaitingAndOverlayLayerSVG}.tsx`.
- **2D-Only Diorama**: Removed (3D Hybrid is the sole Diorama renderer).

---

## Data, Simulation & Language Engine (`/src/data`, `/src/engine`)

- **Curriculum & Lexicon (`/src/data`)**:
  - `curriculum.ts` + `curriculum/{worlds,stepsPart1,stepsPart2,stepsPart3,campaignLevels,difficultyProfiles}.ts` (12 Worlds, 52 Steps, 120 Shifts, difficulty profiles), `topics.ts` + `topics/{topics01To14,topics15To28,topics29To42,topics43To55}.ts` (55 Topics), `worldThemes.ts` + `themes/{types,themesWorlds1to4,themesWorlds5to8,themesWorlds9to12}.ts` (Worlds 1–12 palettes).
  - `lexicon.ts`, `vocabExpansion.ts`, `vocabExtrasA2.ts`, `vocabCatalog.ts`, `spanishSynonyms.ts` — Full Spanish A2 vocabulary & Almanac catalog.
  - `almanacDetails.ts`, `almanacVerbData.ts` — Word Inspector payloads, 5-tense verb tables, dialect notes.
  - `shiftGuides.ts` + `guides/{types.ts, world01.ts..world12.ts}` — Visual grammar shift guides.
- **Floor Simulation (`/src/engine`)**:
  - `floorTickEngine.ts` + `floor/{tickContext,chefAndPhoneTick,seatedTablesTick,stylistAndUpgradesTick,serverWorkerTick}.ts` + `floor/server/{serverMovement,serverStationActions,serverTableActions,serverTaskDispatch}.ts` — 60fps floor simulation.
  - `floorSimHelpers.ts`, `floorPathfinding.ts`, `floorTopology.ts` + `topology/{topologyTypesAndMeta,experimentalWorldTopologies,topologyElevationAndBuild,floorZoneGraphTypes,floorZoneGraphBuilder,multiLevelPathfinder,stairPortalRouting}.ts`, `tableProgression.ts` + `progression/{colorAndArchetypeRules,levelFloorDiff,partyQueuePacing,seatingRotation,shiftTableLayouts}.ts`, `worldMechanics.ts`, `worldExclusiveLayouts.ts`, `counterBarLogic.ts`, `seatPartyLogic.ts`, `floatingPopups.ts`, `spawnPacing.ts`, `shiftInitialization.ts`.
  - `/src/engine/__tests__/{floorTickEngine,floorTopology,floorZoneGraph,multiLevelServerWalk,questionGenerator,tableProgression,worldMechanics}.test.ts` — Vitest unit suites.
- **Spanish Question Engine (`/src/engine`)**:
  - `questionGenerator.ts`, `shiftSession.ts`, `shiftTicketHelpers.ts`, `shiftGuideHelpers.ts`, `levelIntroBriefs.ts`, `verbShiftCards.ts`, `spiralSelector.ts`, `practiceModeTransforms.ts`.
  - `spanishHelpers.ts`, `spanishCommands.ts`, `numbersTimeEngine.ts`, `narrativeEngine.ts`, `messageScenarios.ts` + `scenarios/{types,world2Scenarios,worlds3To12Scenarios}.ts` + `scenarios/world2/{world2ScenariosA,world2ScenariosB,world2ScenariosC}.ts`.
  - `contextualVocab.ts` + `vocab/{specialNounFrames,vocabFrameBuilders,topicAndAlmanacDrills}.ts` + `vocab/frames/{nounFramesDiningFood,nounFramesObjectsAbstract,nounFramesPeoplePlaces}.ts`.
  - `grammar/{types,articlesNounsSteps,articlesCoreSteps,determinersPrepositionsSteps,clausesNumbersSteps,clausesCohesionSteps,numbersTimeQuestionsSteps,pronounsCommandsSteps,verbsTenseSteps,verbsPresentSteps,verbsPastFutureSteps}.ts` + `grammar/{clauses,determinersPrepositions,pronounsCommands,verbsPastFuture,verbsPresent}/*`.

---

## Types & Utilities (`/src/types`, `/src/utils`)

- `/src/types/game.ts` + `/src/types/floorEntities.ts` — All domain, curriculum, floor entity, ticket, mistake/combo, and save-state TypeScript contracts.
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
  - `customRoomCore.ts`, `customRoomLayout.ts` + `roomLayout/{kitchenDerivedGeometry,roomBoundsAndCoords,roomResizeAndClamps,roomTemplatesAndSerialization,stationMeta}.ts`, `tableEditorLayout.ts` + `{tableEditorBounds,tableEditorPresetsAndArrange,tableEditorValidation}.ts`, `roomCustomizationTypes.ts`, `roomCustomizationCatalogs.ts`, `roomPresetsStorage.ts`, `/src/utils/editor/{counterBarEditorOps,cozyContextRules,crossWorldMaterials,crossWorldPropRegistry,deckFusionSolver,deckRiderSync,editorCommandStack,editorOverlapGuard,editorSmartSnap,editorSoundFx,fencePathSolver,freeformRoomGrid,paintContextSwatches,roomPresetV2,stairPlacementSolver,upperFloorSculpt,wallFixtureAttachment,wallGraphSolver,wallOpeningSolver,windowStyleCatalog}.ts`, `/src/utils/__tests__/{editorCommandStack,editorSmartSnap,wallResizeAttachment,wallPanelsAndFixtures,wallGraphAndDeckFusion,wallOpeningsAndArchways,roomEditorJuiceAndFx,roomEditorMilestone1,roomEditorPhase1Fixes,roomEditorFlawsFixes,roomEditorV2Milestone1,roomEditorV2StairsAndFloors,roomEditorV2Fences,roomEditorV2PaintArc,roomEditorV2PolishUnification}.test.ts`.
