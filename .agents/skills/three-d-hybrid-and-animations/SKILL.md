---
name: three-d-hybrid-and-animations
description: Use when building or editing 3D scene elements, projected SVG overlays, character sprites, CSS/keyframe animations, or elevation/projection logic in La Comanda's THREE_D Hybrid renderer.
---

# 3D Hybrid Renderer & Paper-Doll Animations

`World1Hybrid3DFloor` (`THREE_D` Hybrid) is the sole renderer.

## Core Architecture
1. **WebGL Stage & 60fps Loop**:
   - `World1Hybrid3DFloor.tsx` mounts WebGL canvas + `<RoomProjectionProvider><World1HybridSvgOverlay /></RoomProjectionProvider>`.
   - `useWorld1ThreeStage.ts` + `stage/stageSceneRebuilder.ts` manage persistent `WebGLRenderer`, `pbrLightingRig.ts`, and world managers. Dispose all dynamic geometries, materials, and textures on rebuild/unmount.
   - `stage/stageTickLoop.ts` reads `floorSimStoreRef` and `editorInteractionStoreRef` directly at 60fps — avoid per-frame allocations or scene `.traverse()` loops.
2. **Character Animation Sync (4 Touchpoints)**:
   - Characters in `THREE_D` (`hideSvgPeople={true}`) are depth-tested 3D paper-doll quads rendered via `renderToStaticMarkup`, NOT live DOM SVGs. Adding CSS classes alone produces frozen sprites.
   - Update all 4 touchpoints for new character states/animations:
     1. SVG source (`VoxelCustomerSVG.tsx`, `CustomerBackSpriteSVG.tsx`, `SpecialArchetypeSVGs.tsx`, `WorkerSpritesSVGs.tsx`).
     2. Sprite cache keys in `world1People2DBillboards.ts` / `people2dBillboardMeshHelpers.ts` (both waiting & seated loops) + `floorSimStore.ts` discrete checks.
     3. `people2dSvgLayerSplitter.ts` + `people2dKeyframeEval.ts` (`BODY_ANIM_CLASSES` / `ANIM_TRACKS`).
     4. `world1People3DSync.ts` / `world1People3DRigs.ts` for `peopleMode === '3D'`.
3. **Dual SVG Overlays & Elevation**:
   - Keep `DioramaHighFreqOverlaySVG.tsx` (`hideHighFreqInScene={true}`) and `DioramaStationHitboxesSVG.tsx` (`!hideHighFreqInScene`) in sync.
   - Project multi-tier decks/lofts with `proj.projectFloorAtHeight(x, y, elevY, roomSize)`.
4. **Experimental PBR Worlds**: `src/components/diorama3d/experimental/buildExperimentalWorld3D.ts` (`underwater`, `streetside`, `rooftop`, `neon`, `futuristic`).

## Verification
Run `npm run verify:all` (see `pre-edit-hygiene-and-verification`) and inspect `npm run dev` for 60fps paper-doll + 3D rig animation, depth occlusion, and elevated deck projection.
