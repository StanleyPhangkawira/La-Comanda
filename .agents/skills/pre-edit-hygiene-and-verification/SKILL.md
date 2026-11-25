---
name: pre-edit-hygiene-and-verification
description: Always use before editing any file in La Comanda and before reporting completion; enforces MAP.md pre-scan, >500-line extraction, doc synchronization, anti-stub checks, and exact repo CLI verification.
---

# Pre-Edit Hygiene, File-Size Guard & Repo Verification

Mandatory pre-flight and pre-handoff discipline for *La Comanda*, embedding `GEMINI.md` rules and exact verification coverage/blind spots from `package.json`.

## Step 1: Mandatory Pre-Edit Gate (`GEMINI.md`)

1. **Read `MAP.md` FIRST** (`GEMINI.md:1`): Scan `d:\.La Comanda\MAP.md` before opening/editing source files to identify exact active files vs. frozen 2D files.
   - Note known `MAP.md` drift to watch for: `DioramaInspectStage.tsx` (listed in `MAP.md` but absent on disk) and `src/components/diorama2d/scene/DioramaSceneProps.ts` (`168L` on disk, unlisted in `MAP.md`).
2. **Check Line Count BEFORE Editing (`GEMINI.md:10`)**:
   - **Target:** `150–350` lines per file (**Max:** `450` lines).
   - **Hard Extraction Rule:** *"Whenever modifying any file over 500 lines, first extract the targeted logic into a new focused module under 300 lines before applying the feature change."*
   - Measure lines first with `(Get-Content <path>).Count` (**NEVER** use `Measure-Object -Line` — it skips blank lines in PowerShell `Get-Content` arrays and under-reports `503–526L` files below `500`, e.g., reporting `474–496`). **42 total `src/` files currently exceed 500 lines (`36` active + `6` retired 2D)**, including these 36 active targets:
     - `VoxelCustomerSVG.tsx` (`1024L`), `ServiceMapView.tsx` (`931L`), `worlds3To12Scenarios.ts` (`882L`), `DiningFloorArtSVG.tsx` (`810L`), `topicAndAlmanacDrills.ts` (`791L`), `vocabExpansion.ts` (`784L`), `vocabFrameBuilders.ts` (`783L`), `TakeoutAndHostStationsSVGs.tsx` (`765L`), `TutorialRecipeModal.tsx` (`765L`), `questionGenerator.ts` (`763L`), `DioramaFrontStationsSVG.tsx` (`751L`), `AlmanacView.tsx` (`746L`), `FloorSharedWidgetsSVGs.tsx` (`744L`), `vocabCatalog.ts` (`724L`), `WallBotanicalDecorSVGs.tsx` (`719L`), `spanishHelpers.ts` (`713L`), `OrderTicketDrawer.tsx` (`680L`), `people2dSvgLayerSplitter.ts` (`670L`), `StudyShopHubView.tsx` (`664L`), `lexicon.ts` (`628L`), `SpecialArchetypeSVGs.tsx` (`615L`), `progressStorage.ts` (`608L`), `WorkerSpritesSVGs.tsx` (`608L`), `people2dKeyframeEval.ts` (`586L`), `numbersTimeQuestionsSteps.ts` (`567L`), `diorama2dThemes.ts` (`563L`), `CustomerBackSpriteSVG.tsx` (`542L`), `HostCarpetArtSVG.tsx` (`534L`), `shiftInitialization.ts` (`526L`), `almanacDetails.ts` (`517L`), `narrativeEngine.ts` (`510L`), `ElectricityWiringModal.tsx` (`507L`), `useShiftFloorController.ts` (`507L`), `useDioramaRoomEditor.ts` (`507L`), `TableCandleCenterpieces.tsx` (`505L`), `usePlaytestSandbox.ts` (`503L`).
   - Near-limit `451–500L` files (avoid pushing over `500L`; split if adding substantial logic): `useShiftLifecycle.ts` (`496L`), `sound.ts` (`488L`), `world1TableDishes3D.ts` (`488L`), `floorPathfinding.ts` (`484L`), `useWorld1EditorDrag.ts` (`483L`), `useFloorStationHandlers.ts` (`474L`), `world11PatioAndAwning3D.ts` (`463L`), `world1StationsBuilder.ts` (`460L`), `floorTickEngine.ts` (`455L`), `world1FloorZones3D.ts` (`456L`).
3. **Never copy-paste references verbatim (`GEMINI.md:3`)**: Use reference images/copy as inspiration only unless explicitly instructed to copy.

## Step 2: Same-Turn Documentation Sync (`GEMINI.md`)

- **File Created / Renamed / Deleted (`GEMINI.md:8`)**: Update `d:\.La Comanda\MAP.md` in the **same turn** (including newly extracted `<300L` modules!).
- **Level / Mechanic / Layout / Customer / Upgrade / Decor Changed (`GEMINI.md:12`)**: Update `d:\.La Comanda\GAMEPLAY_AND_DECOR_120_LEVELS.md` in the **same turn**. *(Also note `index.html` and `metadata.json` still mention legacy "40-step / 80-shift" copy — do not introduce new 80-shift references; live repo is 12 Worlds / 120 Shifts / 52 Steps / 55 Topics.)*

## Step 3: Anti-Stub & Implicit Game Logic Audit

Before running tests, diff your changes and reject:
- `TODO` / `FIXME` / placeholder no-op functions (`() => {}`), unused type variants, unhooked exports, or `playUiClick()` stand-ins for physical game actions.
- Missing implicit wiring from brief prompts: UI controls & `hasDiscreteFloorUiChange` (`src/state/floorSimStore.ts`), Playtest + Campaign parity, `THREE_D` + `legacyFloorAdapter.ts` compilation, paper-doll/3D animation tracks (`people2dKeyframeEval.ts` + `world1People2DBillboards.ts` + `world1People3DSync.ts`), SFX/VFX (`soundCatalog.ts`/`sound.ts`/`soundEvents` + popups/puffs/shaders), and v3 save persistence (`progressStorage.ts`).

## Step 4: Exact Verified CLI Commands (`d:\.La Comanda\package.json`)

Only these scripts exist in `package.json` — **never invent or claim unconfigured tools** (there is no ESLint, no Prettier, no Playwright, no jsdom/Testing Library):

1. **Full Non-Destructive Verification Gate (Run Before Every Handoff)**:
   ```powershell
   npm run verify:all
   ```
   Chains:
   - `npm run lint` -> `tsc --noEmit`
   - `npm run test` -> `vitest run` (`18` test files, `79` tests across `src/engine/__tests__/`, `src/state/__tests__/`, `src/utils/__tests__/`)
   - `npm run verify:curriculum` -> `tsx scripts/verifyCurriculum.ts` (12 worlds, 120 shifts × 3 difficulties, 52 steps, 55 topics, 643 Almanac items, save export/import & v2->v3 migration, pacing)
   - `npm run verify:topology` -> `tsx scripts/verifyTopologyPathfinding.ts` (4 suites: `L_LOUNGE`, multi-tier stair portals, `RUG` vs `PARTITION`, 5 experimental worlds)
2. **Individual / Targeted Commands**:
   - `npm run lint` (`tsc --noEmit`)
   - `npm run test` (`vitest run`) or targeted e.g. `npx vitest run src/engine/__tests__/floorTickEngine.test.ts`
   - `npm run verify:curriculum`
   - `npm run verify:topology`
   - `npm run build` (`vite build` — emits to `dist/`; run when validating final production bundle)
   - `npm run dev` (`vite --port=3000 --host=0.0.0.0` — local runtime verification)

### Explicit Blind Spots of `verify:all`
- `tsconfig.json` lacks `"strict": true` (`noImplicitAny`, `strictNullChecks`, `noUnusedLocals` are OFF).
- Zero ESLint/Prettier formatting or dead-code checks.
- `vitest.config.ts` uses `environment: 'node'` with **0 tests** in `src/components/`, `src/hooks/`, `src/components/diorama3d/`, or `src/utils/sound*.ts`.
- Therefore **`npm run verify:all` passing (`exit 0`) does NOT prove** React UI, 3D WebGL meshes, paper-doll animations, SVG hitboxes, pointer drag-and-drop, or Howler audio actually work! Always perform targeted browser verification via `npm run dev` for UI/3D/audio/editor changes, and add pure Vitest unit tests under `src/{engine,state,utils}/__tests__/` for new engine/store/utility logic.

## Pre-Handoff Done Criteria

- [ ] `MAP.md` read first and updated for every created, renamed, extracted, or deleted file.
- [ ] Every edited `>500L` file had targeted logic extracted into a `<300L` module first; new modules stay within `150–350L` (`450L` max).
- [ ] `GAMEPLAY_AND_DECOR_120_LEVELS.md` updated in the same turn if any level mechanic, table layout, customer, upgrade, or decor changed.
- [ ] Zero stubs, unhooked modules, or omitted implicit game logic (UI, animations, SFX/VFX, save data, edge cases).
- [ ] `npm run verify:all` executed and exits `0` + manual `npm run dev` checks completed for UI/3D/audio/editor blind spots.
