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