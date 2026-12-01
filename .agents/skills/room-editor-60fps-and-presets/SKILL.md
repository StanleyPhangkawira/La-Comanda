---
name: room-editor-60fps-and-presets
description: Use when modifying La Comanda's 3D Room Editor, floor/wall materials, decks/lofts, brush tools, visual miniature previews, or room preset JSON serialization so 60fps zero-rebake performance and store atomicity hold.
---

# Room Editor 60fps Zero-Rebake, Miniature Previews & Presets

## Performance & Store Contracts
- **Zero-rebake 60fps drags**: Never route hover ghosts, alignment guides, whisper tooltips, or live drag previews through React `useState` in `PlaytestStudioView.tsx`. Use `RoomEditorInteractionStore` (`src/state/roomEditorInteractionStore.ts`). Never add `customRoomLayout` dims or floor zone positions to `triggerStageTextureBake`.
- **Atomic Undo/Redo**: Mutate `slots`, `customRoomLayout`, and `customizationExtra` only through `RoomEditorStore` (`src/state/editor/roomEditorStore.ts`), wrapping continuous drags in `beginDragUndoGroup()` / `endDragUndoGroup()`.
- **Visual-first UI**: Use live SVG/canvas miniature previews (`EditorVisualPreviewCards.tsx`, `EditorMaterialPreviewStrip.tsx`, `EditorMiniPreviewSvgs.tsx`, `EditorRadialPetalMenu.tsx`) over text lists. Keep Booth/Barista styles removed.

## Key Modules
- **3D Zero-Rebake Geometry**: `world1RoomBuilder.ts` (`updateDimsInPlace`, `updateFloorContourInPlace`), `world1FloorZones3D.ts` (independent 3D meshes for Kitchen/Rug/Waiting), `world1WallPanelsBuilder.ts`, `world1CustomPropsAndElevations.ts`.
- **Shared Swatch Rasterizer & Caches**: `svgTextureRasterizer.ts` (`resolveDioramaThemeForSwatch`, `rasterizeReactSvgToCanvas`, `enforceCacheLimit`) shared by `floorTileTextureCache.ts`, `wallTileTextureCache.ts`, `world1RoomTextureBaker.ts`, and `EditorMaterialPreviewStrip.tsx`.
- **Brushes & Raycasting**: `threeEditorRaycaster.ts`, `surfaceRaycastSnap.ts`, `floorSlabModel.ts`, `floorSlabSculpt.ts`, `useBuildBrushDrag.ts`, `useRoomEditorSession.ts`, `ghostPreview3D.ts`, `editorTactileFx3D.ts`.
- **Topology & Presets**: `floorTopology.ts` (`verify:topology`), `roomTemplatesAndSerialization.ts`, `roomPresetV2.ts`, `roomPresetsStorage.ts`.

## Verification
Run `npm run verify:all` (see `pre-edit-hygiene-and-verification`) and manually verify 60fps drag (zero texture flash), atomic Undo/Redo, miniature previews, and JSON export/import round-trip in Playtest Studio.
