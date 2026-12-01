---
name: pre-edit-hygiene-and-verification
description: Always use before editing any file in La Comanda and before reporting completion; enforces MAP.md pre-scan, >500-line extraction, doc synchronization, anti-stub checks, and exact repo CLI verification.
---

# Pre-Edit Hygiene & Repo Verification

## 1. Pre-Edit Gate
1. **Read `MAP.md` first** before opening/editing source files.
2. **Check line count before editing**: `(Get-Content <path>).Count` (never `Measure-Object -Line`, which skips blank lines).
   - Target `150–350` lines (max `450`). Before editing any file `>500` lines, extract targeted logic into a new `<300` line module first.
3. **Sync docs in the same turn**:
   - File created, renamed, or deleted → update `MAP.md`.
   - Level mechanic, layout, customer, upgrade, or decor changed → update `GAMEPLAY_AND_DECOR_120_LEVELS.md`.

## 2. Anti-Stub Audit
Before running tests, diff your changes and reject `TODO`/`FIXME`, placeholder no-op handlers, unused exports/union members, or `playUiClick()` stand-ins for physical actions.

## 3. Verified CLI Commands (`package.json`)
No ESLint, Prettier, Playwright, or jsdom exist in this repo. Use only:
- `npm run verify:all` — chains `lint` (`tsc --noEmit`), `test` (`vitest run`), `verify:curriculum` (`tsx scripts/verifyCurriculum.ts`), and `verify:topology` (`tsx scripts/verifyTopologyPathfinding.ts`).
- `npm run build` — production `vite build` into `dist/`.
- `npm run dev` — local dev server (`vite --port=3000 --host=0.0.0.0`).

**Blind spots of `verify:all`**: `tsconfig.json` has `strict: false`, and `vitest` runs in `node` with no component/3D/audio DOM tests. Verify UI, 3D WebGL, animations, and audio manually in `npm run dev`.
