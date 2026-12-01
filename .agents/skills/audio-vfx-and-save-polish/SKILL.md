---
name: audio-vfx-and-save-polish
description: Use when adding gameplay feedback, audio SFX/OST, particles/shaders, HUD/modal UI, or persistent player progression in La Comanda so audio caches, VFX, visual-first UI, and v3 save migration stay complete.
---

# Audio, VFX, Visual-First UI & Save-State Polish

## 1. Centralized Audio (`src/utils/sound*.ts`)
- Register all clips in `SfxKey`, `SFX_PATHS`, and `PRELOAD_CORE_SFX_KEYS` (`soundCatalog.ts`; files in `public/audio/` or `public/assets/aistudio/`).
- Play clips through `soundFX` (`sound.ts` — including `playCatalogClip`) or `AmbientLoopsController` (`soundLoops.ts`). Never create duplicate `Howl` caches, dead keys, or `playUiClick()` stand-ins for physical actions.
- Inside pure simulation ticks (`floorTickEngine.ts`), push closures to `soundEvents` instead of calling `Howl` directly so `vitest` (`node`) stays side-effect-free.

## 2. VFX & Visual-First UI
- Enqueue `FloatingTipPopup` / `SmokePuffParticle` via `src/engine/floatingPopups.ts` (include `elevationY` on elevated decks).
- 3D native VFX live in `world1TableDishes3D.ts`, `world1FloorOutline.ts`, `world1StationsBuilder.ts`, `world11PatioAndAwning3D.ts`, and `editorTactileFx3D.ts`.
- Keep UI visual-first (icons, rings, badges over multi-sentence copy), preserve `100dvh` viewport lock, and keep `ShiftHudConsole` (`z-[28]`) above `PowerOutageOverlay` (`z-[25]`).

## 3. Save Persistence (`src/utils/progressStorage.ts`, schema `version: 3`)
- Storage key: `'la_comanda_progress_v1'`. Extract `<300L` helper before editing `progressStorage.ts` (`>500L`).
- Wire every new `PlayerProgressState` field through: `DEFAULT_PROGRESS_STATE`, `resetProgressState()`, `sanitizeProgressState`, `exportProgressJson`/`importProgressJson`, and UI callers. Preserve `isPreV3Save` (`/ 6` scaling + upgrade migration) and `.slice(-50)` `wrongQuestions` cap.

## Verification
Run `npm run verify:all` (see `pre-edit-hygiene-and-verification`) and verify in `npm run dev`: zero audio 404s, mute/volume sliders, VFX timing, and save export → reset → import → reload.
