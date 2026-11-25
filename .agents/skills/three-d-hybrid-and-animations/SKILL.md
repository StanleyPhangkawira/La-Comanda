---
name: three-d-hybrid-and-animations
description: Use when building or editing 3D scene elements, projected SVG overlays, character sprites, CSS/keyframe animations, or elevation/projection logic in La Comanda's THREE_D Hybrid renderer.
---

# 3D Hybrid Renderer, Paper-Doll Animations & Legacy-2D Boundary

`THREE_D` Hybrid (`World1Hybrid3DFloor`) is the **only active renderer** (`GEMINI.md`, `MAP.md`). Retired 2D renderers (`DIORAMA` -> `DioramaCafeFloor.tsx`, `CLASSIC` -> `IsometricCafeFloor.tsx`) must remain compilable via `legacyFloorAdapter.ts` but must **never** receive new features.

## Strict Anti-Stub & Implicit Game Logic Rules

- **Never add features to frozen 2D renderers or break `legacyFloorAdapter.ts`:**
  - Never add gameplay/visual QOL features to `IsometricCafeFloor.tsx`, `DioramaCafeFloor.tsx`, `src/components/floor/{ClassicTable*,DiningTables*,KitchenZone*,WaitingAndOverlay*}.tsx`, `src/components/diorama2d/{DioramaBackWallAndBorderSVG,DioramaExtrudedEntitiesSVG,DioramaProjectedFloorAndCarpetsSVG,DioramaCustomExtrasSVG}.tsx`, `DioramaTableLegacy2DLayerSVG.tsx`, or `src/components/diorama2d/walls/*`.
  - Whenever `Hybrid3DFloorProps.ts` (`World1Hybrid3DFloorProps`) changes, inspect `src/components/floor/LegacyAwareFloorRenderer.tsx` (`LegacyFloorAdapterBridge`) and `src/components/floor/legacyFloorAdapter.ts` (`toLegacyBistroFloorProps`) so retired 2D continues compiling cleanly.
  - Do NOT resurrect retired `BARISTA_COUNTER` / `LOUNGE_BOOTH` seating styles or `world1SeatingStyleBuilder.ts` (`createWorld1SeatingStyleOverlay` no-op).
- **Never ship frozen characters or flat Y=0 projections (implicit animation/projection parity):**
  - In `THREE_D` mode (`hideSvgPeople={true}` in `World1HybridSvgOverlay.tsx`), characters are **NOT** live DOM `<svg>` elements. `world1People2DBillboards.ts` renders React SVGs via `renderToStaticMarkup` (`people2dSvgLayerSplitter.ts`) into depth-tested 3D paper-doll quads driven by `people2dKeyframeEval.ts`. Adding a CSS class to `src/index.css` or a visual state to `VoxelCustomerSVG.tsx` without updating the 3D/paper-doll pipeline produces frozen/invisible visuals in-game!
  - Multi-tier decks/lofts require `elevationY` projection (`proj.projectFloorAtHeight(x, y, elevY, roomSize)`), not flat `proj.projectFloor(x, y, roomSize)`. Note existing gap: `FloatingTipPopup` / `SmokePuffParticle` (`src/engine/floatingPopups.ts` + `DioramaHighFreqOverlaySVG.tsx`) currently lack `elevationY` — include `elevationY` on any new elevated popup/effect.

## Active `THREE_D` Hybrid Architecture & Touchpoints

1. **WebGL Stage & Frame Loop (Zero React Re-renders)**:
   - `src/components/diorama3d/World1Hybrid3DFloor.tsx` mounts WebGL canvas + `<RoomProjectionProvider><World1HybridSvgOverlay /></RoomProjectionProvider>`.
   - `src/components/diorama3d/useWorld1ThreeStage.ts` + `stage/stageSceneRebuilder.ts` manage persistent `WebGLRenderer`, `createPbrLightingRig` / `PbrLightingRigHandle` (`src/components/diorama3d/pbrLightingRig.ts`), and world managers (`mats`, `room`, `floorZones`, `archProps`, `tablesMgr`, `customExtrasMgr`, `ghostPreviewMgr`, `tactileFxMgr`, `stationsMgr`, `patioAwningMgr`, `people3DMgr`, `people2DMgr`).
   - `src/components/diorama3d/stage/stageTickLoop.ts` reads `floorSimStoreRef.current.getState()` and `editorInteractionStoreRef.current.getState()` directly on 60fps frames (with `FloorTopologyContext` cached by `topoKey`). Dispose all dynamically created Three.js geometries, materials, and textures on unmount/rebuild.
   - Note: `useShiftFloorController.ts` currently calls `buildFloorTopologyContext` per frame when `customLayout || customizationExtra` is truthy — avoid adding per-frame allocations inside `stageTickLoop.ts` or `useShiftFloorController.ts`.
2. **Paper-Doll & 3D Rig Animation Sync (4-File Requirement)**:
   Whenever adding/modifying a character state, costume, prop, or animation class:
   - **SVG source**: `src/components/VoxelCustomerSVG.tsx` (`1024L` — extract `<300L` module before editing!) or `src/components/characters/CustomerBackSpriteSVG.tsx` (`542L` — `>500L`, extract `<300L` before editing!), `SpecialArchetypeSVGs.tsx` (`615L`), `WorkerSpritesSVGs.tsx` (`608L`).
   - **Sprite cache key (dual loops)**: Update **both** `spriteKey` + `VoxelCustomerSVG` loops (waiting guests vs. seated customers) in `src/components/diorama3d/world1People2DBillboards.ts` / `people2dBillboardMeshHelpers.ts` so state changes invalidate/select the right `createPaperDollSpriteCache` bundle (and update `floorSimStore.ts` `slotChangedDiscrete`/`waitingChangedDiscrete` if timer-driven UI must re-render).
   - **Layer splitter & keyframe evaluator**: Ensure animated `<g class="animate-...">` groups are supported in `src/components/diorama3d/people2dSvgLayerSplitter.ts` (`670L` — note `findMatchedAnimClass` returns `{ body, part: null }` or `{ body: null, part }` mutually exclusively, so one `<g>` cannot combine body + part animations, and unknown classes not in `BODY_ANIM_CLASSES`/`ANIM_TRACKS` are ignored) and port every CSS `@keyframes` rule 1:1 into `BODY_ANIM_CLASSES` / `ANIM_TRACKS` in `src/components/diorama3d/people2dKeyframeEval.ts` (`586L`).
   - **3D rig parity**: Update `src/components/diorama3d/world1People3DSync.ts` / `world1People3DRigs.ts` for `peopleMode === '3D'` (note `PersonRig` currently only animates `angryBrows.visible` for reactions — add explicit transform/bob/shake rigging for new `peopleMode === '3D'` reactions).
3. **Dual SVG Overlay Sync**:
   - `World1HybridSvgOverlay.tsx` passes `hideFloorAndCarpets={true}`, `hide3DProps={true}`, `hideSvgPeople={true}`, `hideHighFreqInScene={Boolean(floorSimStore)}` to `DioramaPerspectiveSceneSVG.tsx`.
   - High-frequency overlays (`Diorama3DStationStatusSVG`, `DioramaPatioWeatherOverlaySVG`, `ServerHeadComboSVG`, `DioramaStylistTimerBadgesSVG`, `SmokePuffLayerSVG`, `FloatingTipPopupLayerSVG`) mount in `DioramaHighFreqOverlaySVG.tsx` (subscribed via `useFloorSimFrame(floorSimStore)`), while `Diorama3DStationStatusSVG` and `DioramaPatioWeatherOverlaySVG` also mount in `src/components/diorama2d/scene/DioramaStationHitboxesSVG.tsx` when `!hideHighFreqInScene`. Keep props and status widgets synchronized across both mount paths.
   - `DioramaTableEntitySVG.tsx` (`hide3DProps`) owns projected seated actors/bubbles/hitboxes — skip duplicate bubbles/clutter on `isCounterBarCompanion(slot)` and keep `elevationY` consistent with `resolveTableSurfaceElevationY`.
4. **Experimental PBR Worlds**:
   - `src/components/diorama3d/experimental/buildExperimentalWorld3D.ts` switches between `'underwater'`, `'streetside'`, `'rooftop'`, `'neon'`, `'futuristic'`. Keep `pbrLightingRig.ts` / `experimentalPbrMaterials.ts` clean and verify `verify:topology` passes for all 5 experimental topologies.

## Verified CLI Verification Commands (`package.json`)

- `npm run lint` (`tsc --noEmit`) — verifies `Hybrid3DFloorProps`, `World1HybridSvgOverlayProps`, `RoomProjectionProvider`, and `legacyFloorAdapter.ts` contracts compile (blind spot: no `strict: true`, no unused-var checks).
- `npm run test` (`vitest run`) — runs `floorSimStore.test.ts` and `worldMechanics.test.ts` (blind spot: `environment: 'node'`, **0 tests** in `src/components/diorama3d/` or `src/components/`; does NOT execute Three.js WebGL, SVG `renderToStaticMarkup` splitting, or React DOM).
- `npm run verify:topology` (`tsx scripts/verifyTopologyPathfinding.ts`) — validates multi-tier elevation & experimental world routing.
- `npm run verify:all` (`npm run lint && npm run test && npm run verify:curriculum && npm run verify:topology`).
- `npm run build` (`vite build`) — verifies Three.js + GLSL + TSX bundling into `dist/`.

**Mandatory Manual Runtime Checks (covering `verify:all` blind spots):**
- Run `npm run dev` and visually inspect in `THREE_D` mode:
  1. New/modified character animations animate smoothly at 60fps in `peopleMode === '2D'` (paper-doll billboards) AND `peopleMode === '3D'` (chibi rigs), with proper depth occlusion behind 3D tables/bars/partitions.
  2. Elevated deck/loft actors, tables, and overlays project at the correct `elevationY` when orbiting camera.
  3. Toggle renderer to `DIORAMA` / `CLASSIC` briefly only to confirm zero runtime crashes, keeping new features strictly in `THREE_D`.

## Pre-Handoff Done Criteria

- [ ] Zero new features added to frozen 2D files (`IsometricCafeFloor.tsx`, `DioramaCafeFloor.tsx`, etc.); `legacyFloorAdapter.ts` compiles cleanly.
- [ ] All 4 character animation touchpoints (`VoxelCustomerSVG`/character SVG, `world1People2DBillboards` `spriteKey`, `people2dSvgLayerSplitter` + `people2dKeyframeEval`, `world1People3DSync`) updated for any new animation/visual state.
- [ ] Dual SVG overlay mounts (`DioramaHighFreqOverlaySVG.tsx` + `DioramaStationHitboxesSVG.tsx`) and `elevationY` projections match.
- [ ] New Three.js geometries/materials/textures have explicit `.dispose()` paths.
- [ ] `npm run verify:all` exits `0` and live `THREE_D` WebGL visual inspection shows zero frozen sprites, clipping, or console warnings.
