---
name: end-to-end-feature-wiring
description: Use when adding, modifying, or fixing any gameplay mechanic, station, table variant, customer archetype, upgrade, or shift mode in La Comanda so all runtime layers, edge cases, Playtest Studio, and docs stay complete with zero stubs.
---

# End-to-End Gameplay Feature Wiring

A single gameplay feature spans up to 9 coupled layers without compile-time exhaustiveness across stores, overlays, and Playtest vs. Campaign. Treat brief prompts as a full vertical slice.

## Critical Invariants
- **No stubs or look-alike workarounds**: Unify all multi-seat bars on `COUNTER_BAR` + `barGroupId` (`src/engine/counterBarLogic.ts`, `seatPartyLogic.ts`, `world9CounterBar3D.ts`).
- **Edge cases**: Power outage locks (`electricityOutage`), `startingPeriodSec` preview guards, `STANDARD` + `EXPANDED` room coords (`floorCoords.ts`, `dioramaStationCoords.ts`), multi-tier `elevationY` (`floorTopology.ts`), and `COUNTER_BAR` lead-slot normalization (`resolveBarLeadSlotIndex`).
- **Score/tip `/ 6` scaling**: Match existing `Math.floor(... / 6)` scaling across `useOrderTicketFinalize.ts`, `serverStationActions.ts`, `floorTickEngine.ts`, and `progressStorage.ts`.
- **Station unlock gates**: Centralize in `getStationUnlocksForLevel` (`src/engine/worldMechanics.ts`) and keep `useShiftCurriculumMeta.ts`, `floorTickEngine.ts`, `shiftInitialization.ts`, `floorUpgradeVisualFlags.ts`, and `usePlaytestSandbox.ts` in sync.
- **Custom Room stations**: Register new stations in `EditableStationId` (`customRoomCore.ts`), `STATION_META` (`stationMeta.ts`), `roomTemplatesAndSerialization.ts`, `roomBoundsAndCoords.ts`, `roomResizeAndClamps.ts`, and `buildEditorOverlayGeom.ts`.

## Vertical Slice Checklist
1. **Types**: `src/types/floorEntities.ts`, `src/types/game.ts`.
2. **Data & Save**: `src/data/curriculum/*`, `src/utils/progressStorage.ts` (v3).
3. **Simulation**: `worldMechanics.ts`, `shiftInitialization.ts`, `floorTickEngine.ts`, `src/engine/floor/*`.
4. **Discrete Store (Critical)**: `hasDiscreteFloorUiChange` in `src/state/floorSimStore.ts`.
5. **Shift Context**: `ShiftContextTypes.ts`, `ShiftProvider.tsx`, `useShiftSelectors.ts`.
6. **Hooks**: Campaign (`useShiftFloorController.ts`, `useFloor*Handlers.ts`, `campaignStagePropsBuilder.ts`) AND Playtest (`usePlaytestSandbox.ts`, `playtestResetBuilder.ts`).
7. **Stage & 3D/SVG Overlays**: `PlayingShiftStage.tsx`, `buildPlaytestFloorProps.ts`, `Hybrid3DFloorProps.ts`, `World1Hybrid3DFloor.tsx`, `stage/stageSceneRebuilder.ts`, `stage/stageTickLoop.ts`, `DioramaHighFreqOverlaySVG.tsx`, `DioramaStationHitboxesSVG.tsx`.
8. **Audio & VFX**: `soundCatalog.ts`, `sound.ts`, `floatingPopups.ts`, `FloorVisualEffectsSVG.tsx`.
9. **Docs & Verify**: Sync `MAP.md` / `GAMEPLAY_AND_DECOR_120_LEVELS.md` and run `npm run verify:all` (see `pre-edit-hygiene-and-verification`).
