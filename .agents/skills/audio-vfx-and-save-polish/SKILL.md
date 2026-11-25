---
name: audio-vfx-and-save-polish
description: Use when adding gameplay feedback, audio SFX/OST, particles/shaders, HUD/modal UI, or persistent player progression in La Comanda so audio caches, VFX, visual-first UI, and v3 save migration stay complete.
---

# Audio, VFX, Visual-First UI & Save-State Polish

When prompts omit audio, visual juice, UI edge cases, or persistence ("add X"), implement the full sensory + save loop automatically using *La Comanda*'s centralized audio, VFX, non-wordy UI, and `version: 3` storage architecture.

## Strict Anti-Stub & Implicit Game Logic Rules

- **Never use default/placeholder audio or duplicate caches:**
  - `GEMINI.md`: *"Do NOT use default sound-effects. Try to find a good online free sound library"* — never leave `soundFX.playUiClick()` as a placeholder for physical/gameplay actions (existing anti-pattern: `triggerAwningUse` in `src/engine/floor/server/serverStationActions.ts` calls `playUiClick()`).
  - Never add dead/uninvoked keys to `SFX_PATHS` (like unused `shiftVictory` and `cookSizzle` in `src/utils/soundCatalog.ts`) or duplicate `Howl` caches outside `soundCatalog.ts` / `sound.ts` (existing anti-pattern: `src/utils/dragFeedbackSfx.ts` duplicates `Howl` clips bypassing `preloadCoreSfx()`).
  - Never compute event flags in the engine and drop them unconsumed (existing anti-pattern: `weatherStep.rainJustStarted` in `stylistAndUpgradesTick.ts` is currently ignored).
- **Never write over-wordy UI or half-wired save fields:**
  - `GEMINI.md`: *"Do NOT make over-wordy UI. Try to make visual speak by itself!"* Prefer icons, progress rings, color badges, and visual states (`Diorama3DStationStatusSVG.tsx`, `DioramaPatioWeatherOverlaySVG.tsx`) over multi-sentence labels/tooltips.
  - Never add a `PlayerProgressState` field (`src/types/game.ts`) without wiring **all 5 persistence paths**: `DEFAULT_PROGRESS_STATE`, `resetProgressState()` (independent literal `PlayerProgressState`), `sanitizeProgressState`, `exportProgressJson`/`importProgressJson` (`src/utils/progressStorage.ts`), and the calling hook/UI (`App.tsx`, `MainMenuSettingsModal`, `useShiftLifecycle.ts`, `useOrderTicketFinalize.ts`, `useCampaignShiftController.ts` / `BistroShopModal.tsx`).
  - When adding/changing a `BistroUpgradeId`, also update `handlePurchaseUpgrade` / `handleSetActiveUpgradeLevel` in `src/hooks/useCampaignShiftController.ts`, `BistroShopPanel` (`src/components/BistroShopModal.tsx`), `scripts/verifyCurriculum.ts` (`getUpgradeEffects` & `sanitizeProgressState` key checks), and note `usePlaytestSandbox.ts` reads `loadProgressState()` once on mount via `useMemo`.

## Audio, VFX, UI & Persistence Architecture

1. **Centralized Audio Pipeline (`src/utils/sound*.ts`)**:
   - **Catalog**: Register every new clip in `SfxKey`, `SFX_PATHS`, and `PRELOAD_CORE_SFX_KEYS` in `src/utils/soundCatalog.ts` (audio files live under `public/audio/sfx/`, `public/audio/ost/`, or `public/assets/aistudio/`).
   - **Facade & Loops**: Expose cue methods on `SoundEngine` (`soundFX`) in `src/utils/sound.ts` (`488L` — keep under `450L`/extract if growing) and register continuous states in `AmbientLoopsController` (`src/utils/soundLoops.ts`) driven by `useShiftAudioLoops.ts`.
   - **Where to fire SFX**:
     - Simulation ticks (`stepFloorTick` in `floorTickEngine.ts`): push pure closures into `soundEvents: Array<() => void>` (flushed in `useShiftFloorController.ts` after `commitFloorState`). Never play `Howl` directly inside pure engine functions so `vitest` (`environment: 'node'`) stays side-effect-free!
     - Shift end / purchases / tickets: fire in `useShiftLifecycle.ts`, `useOrderTicketFinalize.ts`, `BistroShopModal.tsx`, or drag handlers (`dragFeedbackHelpers.ts`).
2. **VFX & Shaders**:
   - **Floating Popups & Smoke Puffs**: Enqueue `FloatingTipPopup` / `SmokePuffParticle` via `src/engine/floatingPopups.ts`, rendered at 60fps in `DioramaHighFreqOverlaySVG.tsx` -> `FloatingTipPopupSVG.tsx`. Include `elevationY` + `projectFloorAtHeight` when spawned on elevated decks/lofts.
   - **Scene SVG FX**: `src/components/FloorVisualEffectsSVG.tsx` (`ChefCookingSmokeSVG`, `PhoneRingPulseSVG`, `ServerHeadComboSVG`, `HoverSeatSparklesLayerSVG`, `WrongTableHintsLayerSVG`).
   - **3D Native VFX**: GLSL progress rings, steam wisps, and outlines in `world1TableDishes3D.ts` (`488L`), `world1FloorOutline.ts`, `world1StationsBuilder.ts` (outage sparks), `world11PatioAndAwning3D.ts` (`463L`), and `editorTactileFx3D.ts`.
3. **Visual-First UI & Viewport Discipline**:
   - Keep `100dvh` mobile/desktop viewport lock intact (`src/index.css`, `ServiceMapView.tsx`, `StudyShopHubView.tsx`), respect outage `z`-layers (`ShiftHudConsole` `z-[28]` stays above `PowerOutageOverlay` `z-[25]`), and clamp floating tooltips to viewport bounds (pattern: `HighlightableSpanishText.tsx`).
   - Do not copy reference images/text verbatim (`GEMINI.md`).
4. **Save-State Persistence (`src/utils/progressStorage.ts`, `608L` — extract `<300L` before editing!)**:
   - `localStorage` key: `'la_comanda_progress_v1'`, schema `version: 3` (`PlayerProgressState` in `src/types/game.ts`).
   - Any new saved counter/unlock/preference must be validated inside `sanitizeProgressState` (`progressStorage.ts`), initialized in both `DEFAULT_PROGRESS_STATE` and `resetProgressState()`, preserve `isPreV3Save` (`/ 6` score/tips and `0->1, 1->3, 2->4, >=3->5` upgrade level migration) and the `.slice(-50)` `wrongQuestions` cap (enforced in `recordWrongQuestion` / `recordInspectorPriorityWrongQuestion`, preserved across `sanitizeProgressState`), and round-trip through `exportProgressJson` / `importProgressJson` (`MainMenuView.tsx` / `MainMenuSettingsModal`).
   - Remember `/ 6` tip & score scale across `progressStorage.ts` (`BISTRO_UPGRADES` costs/bonuses) and `useOrderTicketFinalize.ts`.

## Verified CLI Verification Commands (`package.json`)

- `npm run lint` (`tsc --noEmit`) — verifies `SfxKey`, `PlayerProgressState`, and VFX prop types.
- `npm run test` (`vitest run`) — runs `floorTickEngine.test.ts` (pure `soundEvents` execution), etc. (Blind spot: **0 tests** in `src/utils/sound*.ts`, `src/components/`, or `progressStorage.ts` directly — though `verify:curriculum` tests save export/import & v2->v3 migration!).
- `npm run verify:curriculum` (`tsx scripts/verifyCurriculum.ts`) — exercises save export/import, v2->v3 migration, 5-level upgrade curves, and Almanac formatting.
- `npm run verify:all` (`npm run lint && npm run test && npm run verify:curriculum && npm run verify:topology`).
- `npm run build` (`vite build`) — verifies bundled static asset references.

**Mandatory Manual Runtime Checks (covering `verify:all` blind spots):**
- Play in browser (`npm run dev`): verify new SFX files resolve cleanly (`200 OK` in Network tab, zero missing `./audio/...` 404s), respect Music/SFX mute & volume sliders (`AudioVolumeControl.tsx`), trigger VFX at the exact action frame, show concise visual-only HUD feedback on mobile + desktop viewports, and survive save export -> reset -> JSON import -> page reload.

## Pre-Handoff Done Criteria

- [ ] New SFX clips use non-default assets registered in `soundCatalog.ts` (`SFX_PATHS` + `PRELOAD_CORE_SFX_KEYS`) and invoked via `soundFX` / `soundEvents` / `soundLoops.ts` (zero dead keys, zero `playUiClick` stand-ins).
- [ ] Every gameplay state change has crisp visual feedback (popup/puff/shader/status icon) without over-wordy UI copy.
- [ ] Any `progressStorage.ts` edit performed **after** extracting `<300L` module (`progressStorage.ts` is `608L` > `500L`), with `DEFAULT_PROGRESS_STATE`, `resetProgressState()`, `sanitizeProgressState`, and JSON import/export all updated.
- [ ] `npm run verify:all` exits `0` and browser audio/VFX/save round-trip verified.
