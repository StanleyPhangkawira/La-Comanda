---
name: room-editor-60fps-and-presets
description: Use when modifying La Comanda's 3D Room Editor, floor/wall materials, decks/lofts, brush tools, visual miniature previews, or room preset JSON serialization so 60fps zero-rebake performance and store atomicity hold.
---

# Room Editor 60fps Zero-Rebake, Miniature Previews & Presets

The Room Editor decouples high-frequency pointer/ghost/guide streams from React renders and updates 3D floor/wall/zone geometry in-place at 60fps without re-baking textures (`GEMINI.md`).

## Strict Anti-Stub & Implicit Game Logic Rules

- **Never trigger texture re-bakes or top-level React re-renders during 60fps drags:**
  - Never route hover ghosts, alignment guides, whisper tooltips, or live room/deck/wall drag previews through React `useState` in `PlaytestStudioView.tsx` or `PlaytestStudioEditorAndDock.tsx`. Use `RoomEditorInteractionStore` (`src/state/roomEditorInteractionStore.ts`) + leaf subscribers like `EditorRadialMenuBridge.tsx`.
  - Never add `customRoomLayout` dims or floor zone positions as dependencies to `triggerStageTextureBake` (`useWorld1ThreeStage.ts` -> `stageSceneRebuilder.ts`).
- **Keep Booth/Barista removed & prioritize live visual miniatures over text (`GEMINI.md`):**
  - `SEATING_STYLE_OPTIONS` (`src/utils/roomCustomizationTypes.ts`) only allows `'STANDARD'`; `TABLE_BRUSH_CATALOG` (`editorToolTypes.ts`) uses `'STANDARD'` + `isCounterBar: true` for 8-Bar. Never expose `'BARISTA_COUNTER'` or `'LOUNGE_BOOTH'` in UI/brushes or write new branches for them (legacy union members remain only until cleaned up).
  - Build toolbars, swatch strips, and radial menus with **live SVG/canvas miniature previews** (`EditorVisualPreviewCards.tsx`, `EditorMaterialPreviewStrip.tsx`, `EditorMiniPreviewSvgs.tsx`, `EditorRadialPetalMenu.tsx`) rather than wordy text lists.
- **Keep Undo/Redo atomic & preset JSON unified:**
  - Never mutate `slots`, `customRoomLayout`, or `customizationExtra` outside `RoomEditorStore` (`src/state/editor/roomEditorStore.ts`), and wrap continuous drags in `beginDragUndoGroup()` / `endDragUndoGroup()` (or `coalesceUndo`).
  - Beware existing serialization split: `DioramaRoomJsonModal.tsx` and `useEditorPresetJsonActions.ts` currently call v1 `serializeCustomLevelJson` / `parseCustomLevelJson` (`src/utils/roomLayout/roomTemplatesAndSerialization.ts`), while `src/utils/editor/roomPresetV2.ts` (`serializeRoomPresetV2`, `parseAndMigrateRoomPreset`) is tested in `editorCommandStack.test.ts` but unhooked from UI, and `setActiveRoomCustomizationExtra` (`roomPresetsStorage.ts`) has `0` callers. When touching preset import/export or multi-zone saves, wire cleanly without leaving orphaned v1/v2 drift.

## Architecture & Performance Contracts

1. **Dual-Store Split**:
   - **Document + History**: `src/state/editor/roomEditorStore.ts` (`RoomEditorDocument { slots, customRoomLayout, customizationExtra }`, max 50 undo/redo stack, `layoutRev` / `customizationRev`, `remapTableStyles`).
   - **60fps Interaction**: `src/state/roomEditorInteractionStore.ts` (`liveGhost`, `dragGuides`, `hoveredTargetKey`, `hoverWhisper`, `tactileFx`).
2. **Zero-Rebake 3D Geometry & Caching (`src/components/diorama3d/`)**:
   - **Room size drag (`liveRoomDimsKey`)**: `world1RoomBuilder.ts` -> `room.updateDimsInPlace(nextDims, roomSize, customLayout)` scales `floorTransformGroup` and updates `RepeatWrapping` UV `.repeat` in-place.
   - **Freeform contour sculpt (`customContourKey`)**: `room.updateFloorContourInPlace(customContour)` replaces floor/fascia/plinth geometries in-place while reusing cached `floorMat.map`.
   - **Independent 3D Floor Zones**: `world1FloorZones3D.ts` (`456L` — keep under `450L`/extract before major edits) manages Kitchen Floor (`128x128` checker), Center Rug, and Waiting Carpet as independent 3D meshes moved via `.position.set(...)` — zero floor SVG re-bake.
   - **Repeating Swatch Caches & Duplicated Theme Resolvers**: `floorTileTextureCache.ts` (`512x512`) and `wallTileTextureCache.ts` (`512x1024` 280-unit strips) cache `CanvasTexture`s per swatch/theme. `world1WallPanelsBuilder.ts` manages detached wall panels with smooth orbit cutaway ducking and `wallFixtureAttachment.ts` snaps wall fixtures.
     - **CRITICAL Swatch-to-Theme Chain (`3+1` duplicated lookups + tile spec):** Adding a floor/wall material swatch requires updating ALL duplicated ID/world lookups — `resolveThemeFromMaterialSwatchId` (`src/components/diorama3d/stage/stageSceneRebuilder.ts`), `resolveFloorThemeForSwatch` (`src/components/diorama3d/floorTileTextureCache.ts`), `resolveThemeForSwatch` (`src/components/diorama3d/editor/EditorMaterialPreviewStrip.tsx`), and `resolveWallThemeForSwatch` (`src/components/diorama3d/wallTileTextureCache.ts` for walls) — plus `getSeamlessFloorTileSpec` (`src/components/diorama3d/World1FloorAssetSvg.tsx`) for repeat dimensions.
   - **Per-ID Prop & Deck Pooling**: `world1CustomPropsAndElevations.ts` + `world1DeckMeshBuilder.ts` pool meshes by prop/zone ID (`SOLID` / `SUPPORTS`).
3. **3D Raycasting, Snapping, Build Brushes & Tactile FX (`src/components/diorama3d/editor/`)**:
   - `threeEditorRaycaster.ts` & `surfaceRaycastSnap.ts` handle 3D deck/floor picking and elevation snapping (`elevationY`, `floorLevel`).
   - `useDeckHandleDrag.ts`, `useWallHandleDrag.ts`, `useBuildBrushDrag.ts`, `useDeckAndRoomSculptActions.ts`, `useRoomEditorSession.ts`, `useRoomEditorBrushActions.ts`, `useWallBrushActions.ts`.
   - **New Build Brush (`BuildBrushKind`) Pipeline:** Update `BuildBrushKind` (`src/components/diorama2d/viewer/editor/editorToolTypes.ts`), hardcoded `BUILD` brush fan (`src/components/diorama3d/editor/EditorVisualPreviewCards.tsx`), `BuildMiniSvg` (`src/components/diorama3d/editor/EditorMiniPreviewSvgs.tsx`), `useBuildBrushDrag.ts`, `useRoomEditorBrushActions.ts`, `useDeckAndRoomSculptActions.ts`, and `ghostPreview3D.ts`. *(Note: `EditorBottomToolDock.tsx` actually renders **7** tools — `MOVE`, `BUILD`, `TABLES`, `PROPS`, `PAINT`, `CLONE`, `ERASE` — though its docstring and `MAP.md` say 6.)*
   - `ghostPreview3D.ts`, `roomPaintDrag3D.ts`, `editorTactileFx3D.ts` (paired with `soundFX.playEditorPop` / `playEditorPaint` / `playEditorToss` in `src/utils/sound.ts`), `editorDragSnapMath.ts` (toss-off-floor & alignment guides).
   - Note: `useDioramaRoomEditor.ts` is `507L` (`>500L` — extract `<300L` before editing!).
4. **Topology, Pathfinding & Campaign/Playtest Bridge**:
   - Decks, stairs (`zoneStairsAndRailings3D.ts`), partitions, and rugs feed `FloorTopologyContext` (`src/engine/floorTopology.ts`, `src/engine/topology/*`). Any deck/portal/partition rule change must pass `verify:topology` and multi-level pathfinding tests.
   - Note existing gap: `buildCampaignFloorProps` (`buildPlaytestFloorProps.ts`) omits `customRoomLayout` and `customizationExtra` — check whether a feature is Studio-only or also Campaign-active.

## Verified CLI Verification Commands (`package.json`)

- `npm run lint` (`tsc --noEmit`) — checks editor store, raycaster, and prop contracts.
- `npm run test` (`vitest run`) — runs all 18 suites, including all 12 editor/topology suites:
  - `npx vitest run src/state/__tests__/roomEditorInteractionStore.test.ts src/state/__tests__/roomEditorPhase3.test.ts src/state/__tests__/smartDeckAndWallLoft.test.ts src/state/__tests__/cozyBuildingPhaseCD.test.ts src/state/__tests__/cozyFloorSculptAndFx.test.ts src/utils/__tests__/editorCommandStack.test.ts src/utils/__tests__/wallResizeAttachment.test.ts src/utils/__tests__/wallPanelsAndFixtures.test.ts src/utils/__tests__/roomEditorPhase1Fixes.test.ts src/utils/__tests__/roomEditorFlawsFixes.test.ts src/engine/__tests__/floorZoneGraph.test.ts src/engine/__tests__/multiLevelServerWalk.test.ts`
  - Blind spot: `environment: 'node'`; **0 tests** execute `useWorld1ThreeStage`, `ghostPreview3D`, `editorTactileFx3D`, `EditorBottomToolDock`, or `EditorVisualPreviewCards`.
- `npm run verify:topology` (`tsx scripts/verifyTopologyPathfinding.ts`) — verifies `L_LOUNGE` contour, multi-tier deck stair-portal routing, `RUG` vs `PARTITION` walkability, and all 5 experimental worlds.
- `npm run verify:all` (`npm run lint && npm run test && npm run verify:curriculum && npm run verify:topology`).
- `npm run build` (`vite build`).

**Mandatory Manual Runtime Checks (covering `verify:all` blind spots):**
- Open Playtest Studio -> Room Editor (`npm run dev`):
  1. Drag room wall handles, carve/add floor tiles, move Rug/Kitchen/Waiting zones, and drag tables/decks/props: verify smooth 60fps motion with **no visible texture flash/re-bake stutter**.
  2. Verify Undo/Redo (`Ctrl+Z`/`Ctrl+Y` or HUD buttons) reverts each drag/sculpt/paint action atomically.
  3. Confirm miniature preview cards/strips render accurately with minimal text and zero Booth/Barista options.
  4. Export preset JSON, reload/reset, and re-import to verify tables, zones, materials, props, and stair connectivity survive intact.

## Pre-Handoff Done Criteria

- [ ] `RoomEditorStore` owns all document edits with atomic undo/redo; `RoomEditorInteractionStore` owns 60fps hover/ghost/guide state.
- [ ] Zero new `triggerStageTextureBake` triggers on room-dim drag, contour sculpt, or zone movement.
- [ ] UI uses miniature SVG/canvas previews over text; Booth/Barista styles remain excluded.
- [ ] Any edit to `useDioramaRoomEditor.ts` (`507L`) or other `>500L` files preceded by `<300L` extraction + `MAP.md` update.
- [ ] `npm run verify:all` (including `verify:topology` and editor Vitest suites) exits `0`, plus live 60fps Studio drag & JSON round-trip check.
