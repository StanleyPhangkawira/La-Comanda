---
name: end-to-end-feature-wiring
description: Use when adding, modifying, or fixing any gameplay mechanic, station, table variant, customer archetype, upgrade, or shift mode in La Comanda so all 10 runtime layers, edge cases, Playtest Studio, and docs stay complete with zero stubs.
---

# End-to-End Gameplay Feature Wiring

In *La Comanda*, a single gameplay feature spans up to **10 coupled layers** without compile-time exhaustiveness across stores, overlays, and Playtest vs. Campaign. Treat brief prompts (e.g., *"add a station"*, *"add a customer perk"*) as a request for the complete vertical slice.

## Strict Anti-Stub & Implicit Game Logic Rules

- **Never leave partial logic or unhooked stubs:**
  - Do NOT ship `TODO` comments, empty/no-op handlers (`() => {}`), unused type variants, or orphaned builders like `createWorld1SeatingStyleOverlay` (`src/components/diorama3d/world1SeatingStyleBuilder.ts` — retired no-op stub created in `src/components/diorama3d/stage/stageRendererSetup.ts`, with `.sync()` still called every frame in `src/components/diorama3d/stage/stageTickLoop.ts`).
  - Do NOT wire `NOOP` callbacks in Playtest Studio without documenting/handling parity; inspect `usePlaytestSandbox.ts` (`NOOP` on vocab/wrong-question callbacks, hardcoded `selectedDifficulty = 2`, once-on-mount `loadProgressState()`) and `PlaytestStudioStageArea.tsx` whenever adding shift callbacks.
  - Never build look-alike table/bar workarounds that diverge in geometry, seating, or hitboxes (`GEMINI.md`). Unify all multi-seat bars on `COUNTER_BAR` + `barGroupId` via `src/engine/counterBarLogic.ts` (`resolveBarLeadSlotIndex`, `getBarGroupSlotIndices`, `transitionBarGroupState`), `resolveSeatPartyAtCounterBar` (`src/engine/seatPartyLogic.ts`), `isCounterBarCompanion(slot)` (`seatedTablesTick.ts`, `DioramaTableEntitySVG.tsx`), and `world9CounterBar3D.ts`.
- **Always implement implicit game logic omitted from brief prompts:**
  - **Edge cases & hazards:** Power outage freezes/locks (`electricityOutage`), `startingPeriodSec` preview guards, `STANDARD` + `EXPANDED` room coordinate parity (`src/components/floor/floorCoords.ts`, `dioramaStationCoords.ts`), multi-tile `elevationY` & deck walkability (`floorTopology.ts`), and `COUNTER_BAR` lead-slot normalization (`resolveBarLeadSlotIndex`) across click AND drag handlers.
  - **Score/tip `/ 6` scaling:** Score and tip math applies `Math.floor(... / 6)` across `useOrderTicketFinalize.ts`, `campaignStagePropsBuilder.ts`, `PlaytestStudioStageArea.tsx`, `useShiftCurriculumMeta.ts`, `serverStationActions.ts`, `floorTickEngine.ts`, and `progressStorage.ts`. Match existing scale; never introduce unscaled `6×` rewards.
  - **Synced station unlock gates (5 sites + pacing):** Station availability is checked in **5 places** — update all applicable sites together: `src/hooks/useShiftCurriculumMeta.ts`, `src/engine/floorTickEngine.ts`, `src/engine/shiftInitialization.ts`, `src/components/floor/floorUpgradeVisualFlags.ts`, and Playtest's independent gate in `src/hooks/usePlaytestSandbox.ts:97–104` (plus pacing context in `src/engine/progression/partyQueuePacing.ts` & `src/engine/spawnPacing.ts`, `src/engine/worldMechanics.ts` for world-exclusive mechanics, and `src/engine/progression/levelFloorDiff.ts` for starting-period layout diffs — note `levelFloorDiff.ts` only special-cases World 9 `82..90`, and `floorUpgradeVisualFlags.ts` omits `levelNumber` when calling `buildInitialTableSlots`, missing World 11/12 starting-period floor diffs).
  - **Custom Room / Room Editor station pipeline:** Any new station also requires registration in `EditableStationId` / `CustomRoomLayout.stations` (`src/utils/customRoomCore.ts`), `STATION_META` / `ALL_EDITABLE_STATIONS` / `createDefaultCustomRoomLayout` (`src/utils/roomLayout/stationMeta.ts`), `src/utils/roomLayout/roomTemplatesAndSerialization.ts`, `src/utils/roomLayout/roomBoundsAndCoords.ts`, `src/utils/roomLayout/roomResizeAndClamps.ts`, and `src/components/diorama2d/editorOverlay/buildEditorOverlayGeom.ts`.
  - **UI, Animations, SFX/VFX, Save Data:** Every new mechanic requires discrete store diffing (`hasDiscreteFloorUiChange`), HUD/drawer/station status UI, 3D + projected SVG overlay visuals, paper-doll/3D animation hooks (`people2dKeyframeEval.ts` + `world1People2DBillboards.ts` + `world1People3DSync.ts`), bespoke SFX (`soundCatalog.ts`/`sound.ts`/`soundEvents`) + VFX (`floatingPopups.ts`/shaders), and `progressStorage.ts` v3 persistence if progressed.

## 10-Layer Vertical Slice Checklist

Touch every applicable layer before declaring a feature done:

1. **Domain Types**: `src/types/floorEntities.ts` (`TableSlot`, `TableVariant`, `CustomerParty`, `ServerTask`, `StationWalkKind`, `ServerWorkerState`) and `src/types/game.ts` (`TicketQuestion`, `BistroUpgradeId`, `PlayerProgressState`).
2. **Data, Curriculum & Persistence**: `src/data/curriculum/*`, `src/utils/progressStorage.ts` (`BISTRO_UPGRADES`, `getUpgradeEffects`, `sanitizeProgressState`, `exportProgressJson`/`importProgressJson`).
3. **Simulation Engine**: `src/engine/worldMechanics.ts`, `src/engine/shiftInitialization.ts` (`buildShiftSetup`), `src/engine/floorSimHelpers.ts`, `src/engine/floorTickEngine.ts` (`stepFloorTick` + `soundEvents`), `src/engine/floor/{chefAndPhoneTick,seatedTablesTick,stylistAndUpgradesTick,serverWorkerTick}.ts`, `src/engine/floor/server/serverStationActions.ts`, `serverTableActions.ts`.
4. **Discrete UI Store Comparator (CRITICAL)**: `src/state/floorSimStore.ts` -> update `hasDiscreteFloorUiChange(prev, next)`. Omitting a new discrete field prevents `useFloorSimDiscrete` / `World1Hybrid3DFloor` from re-rendering when that state flips.
5. **Shift Context & Selectors**: `src/state/shift/ShiftContextTypes.ts` (`ShiftSelectionState`, `ShiftFloorActions`), `src/state/shift/ShiftProvider.tsx` (`actionsRef` + presence flags + `buildShiftContextValueFromController`), `src/state/shift/useShiftSelectors.ts` (`resolveFloorPropsWithShiftContext`).
6. **Hooks (Campaign AND Playtest)**: `src/hooks/useShiftCurriculumMeta.ts`, `useShiftFloorController.ts`, `useFloorStationHandlers.ts`, `useFloorTableAndNavHandlers.ts`, `useFloorDragController.ts` / `useFloorDragHoverAndDrop.ts`, `useOrderTicket*.ts`, `campaignStagePropsBuilder.ts`, AND `src/hooks/usePlaytestSandbox.ts` + `playtestResetBuilder.ts`.
7. **Stage & Legacy 2D Compilation Bridge**: `src/components/PlayingShiftStage.tsx`, `src/components/playtest/buildPlaytestFloorProps.ts`, `src/components/floor/LegacyAwareFloorRenderer.tsx` (`LegacyFloorAdapterBridge`), `src/components/floor/legacyFloorAdapter.ts` (`toLegacyBistroFloorProps`).
8. **3D Stage & Dual SVG Overlay Mounts**: `src/components/diorama3d/Hybrid3DFloorProps.ts`, `World1Hybrid3DFloor.tsx`, `world1SnapshotBuilder.ts`, `stage/stageSceneRebuilder.ts`, `stage/stageTickLoop.ts`, `world1StationsBuilder.ts`, `World1HybridSvgOverlay.tsx`, `DioramaHighFreqOverlaySVG.tsx`, `diorama2d/scene/DioramaSceneProps.ts` (`168L`), `Diorama3DStationStatusSVG.tsx`, `DioramaStationHitboxesSVG.tsx`, `DioramaKitchenStandsSVG.tsx`, `DioramaFrontStationsSVG.tsx` (`751L`) (note dual mount of `Diorama3DStationStatusSVG` + `DioramaPatioWeatherOverlaySVG` when `hideHighFreqInScene` toggles).
9. **Audio & VFX**: `src/utils/soundCatalog.ts`, `src/utils/sound.ts`, `src/engine/floatingPopups.ts`, `src/components/FloorVisualEffectsSVG.tsx`, `src/components/FloatingTipPopupSVG.tsx`, `src/components/diorama3d/world1TableDishes3D.ts`.
10. **Documentation**: `MAP.md` (if files added/renamed/deleted) and `GAMEPLAY_AND_DECOR_120_LEVELS.md` (same turn for any shift mechanic, table layout, guest, upgrade, or decor change).

## Verified CLI Verification Commands (`package.json`)

| Command | Underlying Script | What It Catches | Blind Spots |
|---|---|---|---|
| `npm run lint` | `tsc --noEmit` | Type mismatches across `FloorSimState`, `ShiftContext`, `Hybrid3DFloorProps`, `legacyFloorAdapter.ts` | `tsconfig.json` has **no `strict: true`**, no `noUnusedLocals`; **no ESLint/Prettier** |
| `npm run test` | `vitest run` | 18 suites / 79 tests in `src/{engine,state,utils}/__tests__/` (e.g., `npx vitest run src/engine/__tests__/floorTickEngine.test.ts src/state/__tests__/floorSimStore.test.ts src/engine/__tests__/worldMechanics.test.ts`) | `environment: 'node'` only; **0 tests** in `src/components/`, `src/hooks/`, `src/components/diorama3d/`, `src/utils/sound*.ts` |
| `npm run verify:curriculum` | `tsx scripts/verifyCurriculum.ts` | 12 worlds, 120 shifts, 52 steps, 55 topics, 643 Almanac items, ticket gen, peakQueue pacing | Does not run browser gameplay or UI interactions |
| `npm run verify:topology` | `tsx scripts/verifyTopologyPathfinding.ts` | 4 suites: `L_LOUNGE`, multi-tier deck stair portals, `RUG` vs `PARTITION`, 5 experimental worlds | Does not test WebGL raycasting or SVG hitboxes |
| `npm run verify:all` | `lint && test && verify:curriculum && verify:topology` | Full automated non-destructive gate | Passes even if React hooks, 3D meshes, SVG overlays, SFX, or Playtest wiring are stubbed |
| `npm run build` | `vite build` | Production bundle build into `dist/` | Emits to `dist/`; run only when build verification is desired |

**Mandatory Manual Runtime Checks (covering `verify:all` blind spots):**
- Launch `npm run dev` and test both **Campaign** AND **Playtest Studio** (`STANDARD` and `EXPANDED` room sizes): click AND drag interactions, power outage lock behavior, `COUNTER_BAR` multi-party seating if table-related, and confirm discrete HUD + 60fps overlay updates with zero console errors.

## Pre-Handoff Done Criteria

- [ ] Zero `TODO`s, zero no-op handlers, zero unused union/enum members or dead keys introduced.
- [ ] `hasDiscreteFloorUiChange` (`src/state/floorSimStore.ts`) updated for every new discrete UI field.
- [ ] All 5 duplicated station gates (`useShiftCurriculumMeta`, `floorTickEngine`, `shiftInitialization`, `floorUpgradeVisualFlags`, `usePlaytestSandbox`), pacing (`partyQueuePacing`, `spawnPacing`), Room Editor `STATION_META`/`EditableStationId`, and both Campaign + Playtest stage builders are in sync.
- [ ] `legacyFloorAdapter.ts` updated so retired 2D compiles without adding 2D-only features.
- [ ] `npm run verify:all` exits `0`, manual Campaign + Playtest checks pass, and `GAMEPLAY_AND_DECOR_120_LEVELS.md` / `MAP.md` are synced.
