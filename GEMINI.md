Whenever I ask you about a feature, adding, modify, fix a feature. Must read the MAP.md first, check which files need to be scanned and whatnot. Based on that result, move on to code.

Never copy-paste the reference images or words entirely. Always use as inspiration unless I told to copy.

Do NOT make over-wordy UI. Try to make visual speak by itself! 
Do NOT use default sound-effects. Try to find a good online free sound library

Whenever you create, rename, or delete a file, update MAP.md.

Target 150–350 lines per file (max 450). Whenever modifying any file over 500 lines, first extract the targeted logic into a new focused module under 300 lines before applying the feature change.

Whenever you add, move, or modify any level's gameplay mechanics, table layouts, customer types, upgrades, or world/shift decorations, update GAMEPLAY_AND_DECOR_120_LEVELS.md in the same turn to keep it accurate.

Never build "artificial" look-alike workarounds that diverge in behavior, visuals, or hitboxes from an existing game system — unify on the real underlying system (e.g., all long tables/bars use the single multi-stool `COUNTER_BAR` model with `barGroupId`, 4–8 seats, identical 3D geometry, bounding box, and multi-party seating).

3D Hybrid (`THREE_D`) is the only active renderer. Keep legacy 2D compiling without deleting it, and do not add new features to 2D-only renderers.

For Room Editor & customization features: prioritize live visual miniature previews over text, keep room/object dragging at 60fps with zero texture re-bakes (seamless repeating floor/wall textures + independent 3D floor-zone meshes), and keep Booth/Barista table styles removed.

For in-level upgrades & table mechanics: locked/extra tables must expand using canonical table grid layouts (`shiftTableLayouts`), show hang-tag prices rather than plus icons, dim the table surface + disable drag-hover/drop highlights while locked, and require a 2-tap waitress walk-and-unlock confirmation (walk on tap 1 even if cash is low, unlock on tap 2 once standing at the table).

For workstation upgrades & currency FX: use unified compact icon-first speech bubbles matching table bubbles (warm gold + green arrow when affordable; greyed out yet clickable to open a concise inline tier-bar + price card when not), concise `-$N` spend popups, unified gold outlined currency popups (including server action chains), and staggered thick 3D coins flying into the big Glass Tip Jar HUD.

For 3D scene FX & party pacing: use 3D geometry for scene animations (e.g., 3D rotary phone waves, camera-facing high-contrast 3D padlock unlock FX suppressed during the 3s intro), ensure worker rotations match station tasks (Chef facing stove with 3D skillet while cooking), and keep `buildDailyPartySizeQueue` bag-shuffled proportionally by table capacity with singleton anti-clump guards so rare table tiers never clump consecutively.

All in-game UI components (popovers, modals, shops, HUD cards) MUST match La Comanda's unified cozy tactile visual design system (double-framed plum `#2A1824` + warm cream `#FFF8EB` slabs, 3D bottom-bevel buttons, glowy game-shop cards, live visual previews — never generic flat web/e-commerce layouts).

Whenever adding, resizing, or expanding slots, props, or room variants on any 3D station or furniture piece (e.g., Chef's Pass Counter across STANDARD/EXPANDED/custom layouts or 4–5+ slots), always derive the parent 3D mesh dimensions and center directly from the actual live slot count and coordinates so zero child wells, trays, or tags ever float or overhang.

All in-world popovers, tooltips, and detail cards MUST smartly choose their open direction (`top`, `bottom`, `left`, `right`) based on viewport bounds and nearby HUD clusters so they never overlap HUD bars or clip off-screen on mobile or desktop.

Never draw simplified/placeholder custom SVGs when real game sprites, character components, or renderers already exist in the codebase (e.g., `ServerWorkerSVG`, `ChefWorkerSVG`, `ShiftTipJarHud`) — always reuse and parameterize the real in-game components for shop and preview UIs.