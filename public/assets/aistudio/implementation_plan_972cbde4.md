# Implementation Plan — 3D Diorama Alignment, Furniture & World Parity Fixes

## Summary
This plan resolves all 8 reported visual, spatial, and world-parity issues in 3D mode by removing the distorted vertical-to-Z offset hack that caused tables to shrink and drift away from the server, chairs, customers, and SVG overlays. Every 3D table, chair, and workstation will be grounded at its true floor footprint with restored full 3D proportions, paired with height-aware 3D camera projection for interactive overlays, procedural chair streak/suit markings, exact per-world SVG floor art and room shapes (`RECT`, `OCTAGON`, `TERRACE`), and authentic open-air 3D perimeters (balustrades, festoon lantern poles, and world panoramas) for Worlds 2, 5, 8, 9, and 11.

## User Review & Critical Decisions
The following design choices were confirmed during our clarifying review and will guide the implementation:
- **Chair Markings in 3D**: Display both color-streak multiplier numbers (`x2`–`x4`) on chair cushions and geometric suit emblems (heart, diamond, star, club, four-leaf clover) on chair backrests, matching the 2D SVG chairs.
- **Open-Air World Perimeters (W2, W5, W8, W9, W11)**: Replace enclosed walls with a low 3D perimeter balustrade, 3D festoon lantern poles with draped glowing string lights, and a world-matched panoramic sky/horizon backdrop.
- **Floor Decorations & Room Outlines**: Match every world's exact 2D room shape (`RECT`, `OCTAGON`, `TERRACE`) and reuse each world's real 2D SVG floor patterns, center rugs, and waiting runner carpets directly on the 3D floor.

---

## 1. Overview & Core Concept
The root cause behind 5 of the 8 bugs (shrunk tables, huge server-to-furniture gaps, shifted station/pass selection rings, off-center hearts, and guests floating above chairs) is a single broken coordinate compensation formula (`HEIGHT_TO_Z_RATIO ≈ 1.58`) that pushed 3D tables, chairs, and workstations 21–35 world units forward along the Z axis while squashing table height down to a flat legless slab.

Rather than shifting or flattening 3D furniture to approximate 2D screen positions, the architecture will follow a **True Grounding + Height-Aware Projection** model:
- **3D furniture stays physically accurate**: Full-height tables (legs, apron, tabletop, cloth), properly scaled chairs, and all kitchen/front workstations sit directly on their canonical `(X, Z)` floor coordinates.
- **SVG overlays project from true 3D elevation**: Interactive selection outlines, pass-slot badges, dishes, table bubbles, patience hearts, and 2D seated guests project directly from the exact 3D `(X, Y, Z)` surface or seat cushion coordinate through the active Three.js camera—eliminating drift in both Locked 1:1 and Orbit camera modes.
- **12-World Architectural Fidelity**: All 12 worlds gain their true 2D room geometry, floor tiles, upgraded center rugs, waiting carpets, and indoor vs. open-air perimeter architecture.

---

## 2. User Experience & Visual Design

### 2.1 Full-Height 3D Tables & Server Proximity
- **Restored Table Proportions**: Tables return to full dining height (~34–38 world units) with four visible legs, recessed apron frame, thick beveled tabletop, inset tablecloth, and upgraded gold trim/runners.
- **Natural Server Standing Distance**: Removing the artificial `+30` to `+35` Z shift from tables and workstations places every table edge, pass counter, cooler, stand, and front station snug against the server's walk anchors—closing the exaggerated gap shown when serving tables or working stations.
- **Accurate Depth Clipping**: When the server stands behind a table in 2D character mode, leg clipping aligns cleanly with the restored tabletop edge.

### 2.2 Seated Guests (2D & 3D Character Modes)
- **Seated 2D Guests**: When 2D SVG guests are rendered over 3D chairs, each guest's anchor projects directly from the 3D chair's actual cushion center and seat elevation so torsos rest squarely inside the armrests and backrests (including all seats on 6-top and 8-top tables, with zero floating top guests or empty bottom chairs).
- **Seated 3D Guests**: In 3D character mode, guests sit directly on the chair cushion surface at the chair's true `(X, Z)` with matching seat height and natural facing toward the table.

### 2.3 Chair Streak Multipliers & Suit Emblems
- **Streak Numbers (`x2`, `x3`, `x4`)**: Crisp procedural decals rendered onto the chair seat cushion whenever a chair has a color streak of 2 or higher, styled in each seat color's dark ink tone.
- **Suit Emblems**: Matching geometric emblems (coral heart, teal diamond, gold star, plum club, green four-leaf clover inside a soft cream badge) rendered onto chair backrests so players can read color-matching cues at a glance even without relying solely on hue.
- **Live Sync**: Chair markings update dynamically whenever seat colors or streak counts change during a shift.

### 2.4 Aligned Workstation Selections & Centered Patience Hearts
- **Workstation & Pass Selection Outlines**: Yellow pass-slot selection boxes, `T#` pills, checkmarks, cyan Drink Station highlights, Dessert/Tapas stand highlights, and front-station selection indicators (Host Podium, Vinyl Player, Packaging, Phone, Breaker) project from their exact 3D counter/station top surface so every highlight hugs its 3D mesh tightly.
- **Centered Patience Hearts**: Patience heart bars horizontally track the perspective-projected center of each table's front-bottom edge (`frontCenterX`) rather than assuming `x = 0`, keeping hearts dead-center beneath left, middle, and right tables alike.

### 2.5 Per-World Floor Decorations & Shaped 3D Rooms
- **True Room Shapes**: The 3D floor slab, extruded plinth fascia, and outer perimeter rim conform to each world's exact contour:
  - `RECT`: Worlds 1, 3, 5, 10
  - `OCTAGON` (chamfered corners): Worlds 2, 4, 8, 9, 12
  - `TERRACE` (chamfered rear with sweeping front balcony): Worlds 6, 7, 11
- **1:1 SVG Floor Art Parity**: Every world's authentic dining floor pattern (terracotta tiles, Azulejo mosaics, parquet, checkerboard, harbor stone, marble inlays), upgraded center rug, and world-specific waiting runner carpet render directly onto the 3D floor texture with zero generic fallbacks.
- **Shaped Indoor Walls**: Indoor worlds with `OCTAGON` or `TERRACE` contours (W4, W6, W7, W12) include angled chamfered corner wall segments that meet the shaped floor seamlessly.

### 2.6 Open-Air Worlds Without Enclosed Walls (W2, W5, W8, W9, W11)
- **No Enclosed Room Walls**: Worlds 2 (Patio Andaluz), 5 (Coastal Cantina), 8 (Gran Gala Rooftop), 9 (Amber Night-Market), and 11 (San Sebastián Harbor) omit tall enclosed back/side walls, indoor windows, indoor wall sconces, indoor floor sunbeams, and floating side plaques.
- **3D Low Perimeter Balustrade**: A continuous low architectural railing (base curb, vertical balusters, molded coping rail) traces the back, chamfered, and side floor edges in each world's palette.
- **3D Festoon Lantern Poles & String Lights**: Three timber poles along the rear perimeter support catenary curves of glowing 3D warm lantern bulbs with subtle light halos.
- **3D Panoramic World Backdrop**: A wide curved/recessed backdrop behind the balustrade displays each open-air world's sky gradient and scenery (Andalusian courtyard arches for W2, ocean and sailboats for W5/W11, dusk/night skylines for W8/W9), grounded cleanly so both Locked and Orbit camera views look cohesive.
- **Grounded Utility Props**: The circuit breaker panel mounts cleanly on a compact low utility pedestal rather than floating in midair where an indoor wall used to be.

---

## 3. Key Product Decisions & Trade-Offs

| Area | Chosen Approach | Trade-Off & Rationale |
| :--- | :--- | :--- |
| **3D Furniture Grounding vs. Alignment** | Ground all 3D furniture at true `(X, 0, Z)` with full heights; project SVG overlays from `(X, elevY, Z)` via the live Three.js camera. | Requires adding an optional elevation parameter to the camera projector delegate, but permanently fixes tables, server proximity, selections, bubbles, and seated guests in both Locked and Orbit views. |
| **Floor Art Reuse Across 12 Worlds** | Rasterize the existing 2D SVG floor, rug, and waiting carpet renderers into the 3D floor texture using a temporary flat identity projector during texture baking. | Guarantees 100% visual parity across all 12 worlds and future decor changes without duplicating 12 sets of procedural canvas drawing code. Care will be taken to always restore the active camera projector safely inside a `finally` block. |
| **Chair Streak & Suit Markings** | Procedural cached canvas decal textures applied to 3D cushion tops and backrest faces, keyed by `(color, streak)`. | Keeps draw-call overhead minimal, stays crisp under perspective and orbit rotation, and cleanly occludes beneath seated 3D/2D guests without floating SVG z-order glitches. |
| **Open-Air Architecture** | Dedicated open-air perimeter builder (shaped balustrade + 3D lantern poles/bulbs + world panorama backdrop) branched by `layoutMode === 'OPEN_AIR'`. | Cleanly separates indoor vs. outdoor geometry, prevents stray indoor props or floating breaker panels, and preserves solid silhouettes during Orbit inspection. |

---

## 4. Technical Architecture & Data Strategy

```
+-------------------------------------------------------------------+
|                   WORLD THEME & LAYOUT CONFIG                     |
|   (roomShape: RECT|OCTAGON|TERRACE, layoutMode: INDOOR|OPEN_AIR,  |
|    world palette, floor pattern, center rug, waiting carpet)      |
+---------------------------------+---------------------------------+
                                  |
         +------------------------+------------------------+
         v                                                 v
+-----------------------------------+   +-----------------------------------+
|      3D DIORAMA SCENE LAYER       |   |    HEIGHT-AWARE CAMERA BRIDGE     |
|                                   |   |                                   |
|  1. Shaped Floor & Plinth Mesh    |   |  • True (canonX, canonY, elevY)   |
|     - Exact canonical polygon UVs |   |    projection via Three.js camera |
|     - Baked via flat-projector    |   |  • Live sync on Locked & Orbit    |
|       SVG floor + rug + carpet    |   |  • Exposes surface/seat/front-    |
|                                   |   |    edge projection helpers        |
|  2. Perimeter Architecture        |   +-----------------+-----------------+
|     - INDOOR: Shaped 3 walls +    |                     |
|       chamfers + windows/sconces  |                     v
|     - OPEN_AIR (W2/5/8/9/11):     |   +-----------------------------------+
|       Low balustrade + 3D lantern |   |     INTERACTIVE 2D SVG OVERLAY    |
|       poles + world panorama      |   |                                   |
|                                   |   |  • Seated 2D Guests projected at  |
|  3. Grounded Furniture & Props    |   |    exact 3D chair cushion (X,Y,Z) |
|     - Full-height tables at true  |   |  • Station & Pass Selection Rings |
|       (X, 0, Z) with 4 legs       |   |    projected at counter top elevY |
|     - Chairs with cached streak   |   |  • Patience Hearts centered at    |
|       (x2-x4) & suit decals       |   |    projected front edge (X, Y)    |
|     - Stations & pedestals at     |   |  • Bubbles, Dishes, Checkmarks &  |
|       true (X, 0, Z)              |   |    Server behind-table clipping   |
|                                   |   +-----------------------------------+
|  4. 3D Characters (when 3D mode)  |
|     - Seated directly on cushion  |
|       top at exact chair (X, Z)   |
+-----------------------------------+
```

### Key Runtime & Performance Guarantees
- **Zero Per-Frame Allocations**: All 3D-to-screen projections and 3D character seating updates reuse pre-allocated vector/matrix buffers.
- **Deterministic Texture & Resource Lifecycle**: Procedural chair decals are cached by `(seatColor, streak)` and disposed cleanly alongside shaped room meshes and baked textures whenever the world, upgrade state, or scene unmounts.
- **Safe Projector Isolation**: Flat-space SVG floor baking saves and restores the live Three.js projector delegate synchronously inside a `try / finally` block so active camera projection is never disrupted.
- **Dual-Mode Parity**: Both 2D SVG mode and 3D mode remain unaffected in gameplay physics, pathfinding, hitboxes, and drag-to-seat interactions.
