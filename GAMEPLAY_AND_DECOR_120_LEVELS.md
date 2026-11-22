# La Comanda · Gameplay & Decoration Progression Guide (120 Levels)

> Strictly **gameplay and visual decoration** reference derived directly from live engine & art source files (`src/data/curriculum.ts`, `src/engine/tableProgression.ts`, `src/engine/shiftInitialization.ts`, `src/engine/floorSimHelpers.ts`, `src/utils/progressStorage.ts`, `src/components/ElectricityWiringModal.tsx`, `src/components/IsometricCafeFloor.tsx`, `src/data/worldThemes.ts`, and `src/components/decor/*.tsx`). Language/Spanish topics and grammar recipes are intentionally omitted here (see `/CURRICULUM_120_LEVELS_TOPICS_RECIPES.md` for language pacing).

---

## 1. Global Systems, Unlock Pacing & Spacing Audit

### 1.1 Major Gameplay Milestone Timeline
| Shift | World | Unlock Category | What Is Introduced | Exact Runtime Rule / Parameters |
|---:|:---:|---|---|---|
| **1** | W1 | Core Floor, Colors & Guest | **Color-Match Seating**, **Regulars (`REGULAR`)**, 3-table floor | `CORAL` (Red) & `TEAL` (Blue) outfits/chairs; `[2,2,2]` (`6` seats); balanced `1.0×` guest multipliers |
| **2** | W1 | Onboarding UX | **3-Second Floor Diff Preview** | Highlights `N-1 → N` table additions/upgrades, station unlocks & decor upgrades for `3.0s` (skipped on all World Openers `1, 11, 21, …, 111`) |
| **3** | W1 | Table Capacity | **4-Seat Tables** | First `4p` table added (`[2,2,2,4]`, `10` seats); enables 3–4p parties |
| **5** | W1 | Hazard Station | **Breaker Box Power Outages (3 Wire Pairs)** | Cuts power mid-shift; freezes cooking/eating/devices and drains hearts (`1.25×` floor / `0.55×` modal) until rewired |
| **6** | W1 | Guest & Floor | **Café Writers (`WRITER`)** + **Pre-Colored Chairs (`Shift x6+`)** | Reworked from Beanie; `1.45×` read/eat, `0.8×` drain, **forced typed Spanish answers (`CLOZE`)**; shifts `6–10` per world spawn uniform/checkered/mixed/empty pre-colored chairs |
| **7** | W1 | Counter Station | **Rotary Phone Takeout & Packaging Table** | `+1–2` solo To-Go orders/shift; unanswered ring every `10s` drops all seated guests `−1♥`; orders box at Packaging Table |
| **9** | W1 | Shift Mode | **`Rush` Mode** | High-density wave pace (`targetWeight +5`, faster `baseSpawnIntervalMs`) |
| **10** | W1 | Shift Mode | **`Boss` Mode** | World finale spike (`targetWeight +8`, fastest world spawn interval) |
| **11** | W2 | Support Station & Guest | **Chilled Drink Cooler** + **Old Men (`OLD_MAN`)** | Cooler refreshes every `24s` base (`+1♥` waiting/seated + **`10s` patience freeze**; unlocks Lv.1 if Shop Lv.4+); Old Men read/eat `1.45×` slower with `0.8×` drain |
| **13** | W2 | Guest | **Nerds (`NERD`)** | Reworked from Glasses; `1.45×` read/eat, `0.8×` drain, **hates noise** (unanswered Rotary Phone rings drop **`−2♥`** instead of `−1♥`) |
| **16** | W2 | VIP Guest | **Food Critic (`CRITIC`)** | Replaces 1 floor party slot with a `1p` VIP (`2×` Tips, wrong answer `−1♥`, prioritizes words revealed via **"I don't know"** before random weak words, clears a logged mistake if answered cleanly) |
| **18** | W2 | Shift Mode | **`Message` Mode** | Multi-blank note orders; calmer base heart timer (`23s / 21s / 19s` vs `20s / 18s / 16s`) |
| **21** | W3 | Booth Color | **Yellow (`GOLD`)** | 3rd chair/outfit color unlocked across booths and outfits |
| **26** | W3 | Support Station | **Host Podium** | `7s` use, `28s` recharge; restores `+1♥` and applies **`10s` patience freeze** (matching chilled drinks) to all waiting parties at the door |
| **31** | W4 | Table Size & Guest | **6-Seat Tables** + **Businessmen (`BUSINESSMAN`)** | Supports 5–6p parties (`[2,2,4,6]`); Businessmen pay `+25%` Tips but mistakes cost `−1♥` *(note: Service Map dock omits 6p count)* |
| **33** | W4 | Guest | **Business Women (`BUSINESS_WOMAN`)** | Read/eat at `0.58×` time with `1.1×` faster patience drain |
| **34** | W4 | Support Station | **Acoustic Vinyl Player** | Limited turntable (`2` uses/shift, `12s` active spin, `28s` cooldown); blocks phone-ring noise penalties across seated tables and slows patience drain (`×0.75`) |
| **35** | W4 | Hazard Escalation | **Breaker Box: 3 → 4 Wire Pairs** | Increases wiring puzzle pair count from 3 to 4 |
| **41** | W5 | Service Loop, Color & Guest | **Dessert Stand** + **Purple (`PLUM`)** + **Tourists (`TOURIST`)** | `20%` seated parties order dessert after eating; 4th booth color; Tourists pay `+10%` Tips & request `1s` café photos (`+1♥` + bonus) |
| **44** | W5 | Guest | **Artists (`ARTIST`)** | Reworked from Beret; earns seat-match heart/tip/streak rewards on a **different locked chair color OR an empty chair** (rather than matching colors) |
| **47** | W5 | Helper NPC | **Bistro Stylist NPC** | Idle waving helper by entrance (1 use per floor table, cooldowns spaced toward `shiftLength − 30s`); drag/click onto an **empty** plain table for a `12s` full-table smoke setup (icon-only progress ring over smoke, continuous decorating audio, `0.85s` proud finish jump & customer-like poof out), dressing the table in a **world-specific cloth & glowing centerpiece (`W1–W12`)** (`+25%` patience / `0.75×` drain) |
| **51** | W6 | Guest | **Couples (`COUPLE`, 2p)** | Paired Man & Woman (`size = 2`); `25%` less patient (`1.25×` drain) on plain tables, boosted to **`+25%` patience (`0.75×` drain)** on Stylist-decorated candle tables |
| **55** | W6 | Service Loop | **Savory Tapas Stand** | Lower-kitchen warmer (`Lv.55+`); `24%` of seated guests crave a **pre-meal Tapas appetizer** while reading or before main food is served (briefly pauses patience drain + grants `+1♥` & bonus score/tips); Dessert (`Lv.41+`) stays strictly post-meal |
| **61** | W7 | Booth Color | **Green (`GREEN`)** | 5th and final chair/outfit color unlocked |
| **75** | W8 | Hazard Escalation | **Breaker Box: 4 → 5 Wire Pairs** | Maximum wiring puzzle complexity (5 pairs) |
| **82** | W9 | World-Exclusive Seating | **Night-Market Spice Counter Bar** (`EXPANDED` room) | W9 L2–10 exclusive: unified seamless 6-stool copper-and-cedar counter (`barSeatIndex: 0..5`) allowing **any combination of parties totaling ≤ 6** simultaneously (e.g., `3+2+1`, `2+2+1+1`, `4+2`, `6`) seated strictly **left-to-right in waiting-line order** with back-facing (upward) customer sprites, independent per-party orders/bussing (`0.75×` quick bus), and per-stool color streaks |
| **102** | W11 | World-Exclusive Seating | **Scenic Edge Seats** (La Concha Harbor View) | W11 L2–10 exclusive: back-row harbor tables (`isScenic`) grant **Tourists, Couples & Critics** `+1♥` on seating & `+18%` tips (Tourists auto-skip photo requests); **Writers & Nerds** indoors (`seatZone: 'INDOOR'`) gain `0.85×` patience drain |
| **103** | W11 | World-Exclusive Layout | **Indoor Lounge + Exterior Sidewalk Patio** (`EXPANDED` room) | W11 L3–10 exclusive: glass conservatory divider at `y = 295` with 4 walkable French-door archways splits 3 scenic patio tables (`y = 146`) from 5–6 indoor tables (`y = 422, 622`); harbor weather cycles `CLEAR` / `SUNBURST` (`+25%` patio tips) / `RAIN` (`1.45×` uncovered patio drain); clickable **3D Brass Awning Crank** deploys `18s` striped canopy (`8s` cooldown) |
| **112** | W12 | World-Exclusive Seating | **Imperial Plush Lounge Booths** (`EXPANDED` room) | W12 L2–10 exclusive: `2` (`Lv.112–115`) or `3` (`Lv.116–120`) back-row tufted velvet banquettes (`colorLocked` to distinct palette hues at shift start — never recolored on mismatch); grants `+30%` patience (`0.70×` drain) & `+20%` tips with `2×` bus duration |
| **117** | W12 | Max Floor Cap | **48-Seat Imperial Floor** | All 8 slots reach `[6,6,6,6,6,6,6,6]` (including 3 back-row `6p` Plush Lounge Booths) |

### 1.2 Intra-World Decoration Cadence (Repeats Inside Every World)
Every 10-shift world follows the exact same 5-beat visual progression (`displayedLevelInWorld = 1..10`):
- **Shift `x1` (World Opener):** Full World Theme swap — wall/wainscoting palette, window silhouette, sky gradient, flower boxes, corner planter plant/pot style, base dining floor pattern, host carpet silhouette, kitchen tiles, awning & pass counter colors.
- **Shift `x3`:** **Host Carpet Upgrade (`isCarpetUpgraded`)** — adds stitched/accent border trim and world-specific medallions at the 6 waiting-queue slots.
- **Shift `x4`:** **World-Specific Table & Chair Shapes (`isFurnitureUpgraded`)** — upgrades every dining table rim/apron/silhouette and `BoothChairSVG` backrest/legs into a distinct design tailored to Worlds 1–12.
- **Shift `x5`:** **Walls, Windows & Planters Upgrade (`isDecorUpgraded`)** — adds brass window canopy rail + world-specific window ornament (wrought-iron balcony rails for `café`/`arched`; crimson theater drape & gold clasp for `starry`; rope swag & hanging brass lantern for `porthole`; trailing vines & berries for all others), bronze backplates & larger warm halos on wall sconces, dashed accent rims on decorative wall plates, and glazed/gilded rims + extra blooms/fruits on corner planters.
- **Shift `x7`:** **Dining Floor Upgrade + Centerpiece Carpet (`isFloorUpgraded`)** — upgrades the base dining floor tiles/planks into an ornate floor pattern AND reveals a world-unique centerpiece rug under the central tables.
- **Shifts `x2, x6, x8, x9, x10`:** No decoration change (`—`).

### 1.3 World Visual Themes & Component Reuse Map
| World | Theme Name | Window SVG Style | Corner Plant SVG | Host Carpet Silhouette (+ `x3` Upgrade) | Dining Floor (`x1` Base → `x7` Upgraded + Center Rug) |
|:---:|---|---|---|---|---|
| **W1** | Terracotta Morning Café | `café` (shuttered rectangle) | `bush` | Pill kilim runner w/ corner tassels (+ gold diamond medallions) | Amber checkerboard → Diamond tiles + Jute/terracotta oval medallion rug |
| **W2** | Patio Andaluz Courtyard | `arched` (Moorish arch) | `olive` | Scalloped Moorish arch-lobe (+ cobalt/amber star medallions) | Sandstone pavers → Azulejo blue tilework + Recessed courtyard mosaic carpet |
| **W3** | Madrid Clockwork Brasserie | `clockwork` (twin gears) | `topiary` | Stepped Art-Deco octagon w/ brass stair rods (+ compass medallions) | Horizontal oak planks → Chevron parquet + Crimson/gold octagonal carpet |
| **W4** | Barcelona Market Velvet | `stained` (rose glass) | `citrus` | Linked petal-cloud velvet (+ cream trim & 4-petal flowers) | Pink hex tiles → Scalloped fan tiles + Orchid/gold circular velvet rug |
| **W5** | Coastal Cantina Express | `porthole` (twin brass portholes) | `palm` | Coiled hemp-rope oval mat (+ coastal wave stripes) | Vertical driftwood planks → Diagonal deck planks + Striped dhurrie compass rug |
| **W6** | Downtown Studio & Tapas | `loft` (transom grid) | `monstera` | Asymmetric chamfered bouclé, no fringe (+ gold/teal pill inlays) | Smooth concrete base → Staggered warm concrete slabs w/ brass joints & mineral flecks + Mid-century kidney rug |
| **W7** | Botanical Invernadero | `greenhouse` (glass conservatory) | `hibiscus` | Overlapping stepping-medallion ovals, no rect (+ petal medallions) | Pale limestone pavers → Organic irregular mossy flagstones w/ moss tufts & pebbles + Rose/magenta botanical tapestry rug |
| **W8** | Gran Gala Rooftop Bistro | `starry` (crescent & stars) | `bonsai` | Baroque scroll w/ brass corner orbs (+ 4-point gala stars) | Cream/gold marble diamonds → Gold-starred gala tiles + Crimson/bullion banquet rug |
| **W9** | Amber Night-Market Plaza | `clockwork` *(reuses W3 silhouette)* | `citrus` *(reuses W4 silhouette)* | Scalloped lantern-arch runner (+ circular lantern rings) | Rounded cobblestones → Amber diamond lantern plaza tiles + Amber oval rug |
| **W10** | Sierra Timber Chalet | `arched` *(reuses W2 silhouette)* | `olive` *(reuses W2 silhouette)* | Sierra pine rounded runner (+ cream diamond medallions) | Staggered timber planks → Wood square parquet + Emerald/gold chalet rectangular rug |
| **W11** | San Sebastián Harbor Terrace | `porthole` *(reuses W5 silhouette)* | `palm` *(reuses W5 silhouette)* | Stadium-pill harbor runner (+ harbor wave ripples) | Pale slate terrazzo → Diamond compass tiles + Indigo oval rug |
| **W12** | Gran Plaza Real Salón | `starry` *(reuses W8 silhouette)* | `bonsai` *(reuses W8 silhouette)* | Baroque scroll w/ brass corner orbs *(reuses W8 silhouette)* (+ gala stars) | Cream/tan plaza diamonds → Gold-bordered imperial star tiles + Plum/gold banquet rug |

### 1.4 Supporting Mechanics: Shop Upgrades, Archetypes & Star Pacing
- **5 Bistro Shop Upgrades (Lv.1 → Lv.5):**
  - `espresso_pass` (Chef Cook Time): `4.5s → 4.0s → 3.6s → 2.0s → 1.4s`
  - `velvet_cushions` (Heart Timer Offset): `-1.5s → -0.75s → ±0s → +5.0s → +7.5s`
  - `drink_cooler` (Cooler Refresh & Unlock): `24s (Lv.11+) → 22s (Lv.11+) → 20s (Lv.11+) → 11s (unlocks Lv.1+) → 8s (unlocks Lv.1+)`; always grants `+1♥` & `10s` patience freeze (`calmFreezeSec`)
  - `bus_cart` (Guest Dine Time & Bus Bonus): `7.5s → 7.1s → 6.75s → 4.2s (+10 pts) → 3.3s (+16 pts)`
  - `tip_jar` (Tip Multiplier): `0.85× → 0.92× → 1.0× → 1.3× → 1.5×`
- **Difficulty Multipliers (`1★` / `2★` / `3★`):**
  - Shift Weight Budget: `1.0× / 1.35× / 1.7×` of `getBaseShiftWeight(level)` (`18..54`).
  - Heart Loss Base Interval: `20s / 18s / 16s` (`23s / 21s / 19s` on `Message` shifts), floored at `5s` after Cushion offsets. Patience hearts remain visible during eating/side-dish phases, and shift restarts draw fresh random seeds while keeping outfit color-pattern variety (`5` regular sprites + `8` special archetypes).
- **Spacing & Pacing Audit Notes (For Future Balancing):**
  1. **Expanded Mid-Game Arc (W1–W6):** Gameplay milestones now spread across Shifts `1–55`, pairing support tools (`Cooler` `Lv.11`, `Podium` `Lv.26`, `Acoustic Vinyl` `Lv.34`, `Bistro Stylist` `Lv.47`) and later archetypes (`Business Woman` `Lv.33`, `Artist` `Lv.44`, `Couple` `Lv.51`) with `Tapas` (`Lv.55`), `Green` booths (`Lv.61`), and 5-wire Breakers (`Lv.75`).
  2. **Repeating `x6–x10` Seat Patterns & Back-Loaded `Message` Shifts:** Every world activates pre-colored chairs starting at Shift `x6`, while W9–W10 run 2 `Message` shifts (`x7, x8`), W11–W12 run 3 (`x6–x8` / `x5–x7`), and W12 ends with back-to-back `Rush` (`118, 119`) into `Boss` (`120`).
  3. **Visual Asset Reuse in W9–W12:** Worlds 9–12 have original floors and palettes (plus new W9/W10/W11 host carpets), but reuse earlier `windowStyle` (`clockwork`, `arched`, `porthole`, `starry`), `plantStyle` (`citrus`, `olive`, `palm`, `bonsai`), and W8's Baroque host carpet on W12.
  4. **Late-Game World Identity (W9, W11, W12):** Worlds 9, 11, and 12 now introduce dedicated spatial & seating mechanics (`EXPANDED` rooms on W9 L2+, W11 L3+, and W12 L2+), eliminating the old Lv.112 plateau by debuting Imperial Plush Lounge Booths on Shift 112.

---

## 2. All 120 Levels — Gameplay & Decoration Breakdown

> **Columns:** `Base Orders / Spawn` lists `LevelConfig.targetOrders` and `baseSpawnIntervalMs` (runtime campaign parties scale from `getBaseShiftWeight` × star tier, while `baseSpawnIntervalMs` drives spawn cadence). `Introduces (Gameplay)` marks *new* stations, mechanics, colors, customer types, shift modes, and table layout changes (`—` = pace/weight tuning only).

### World 1: Opening Day at the Café *(Unlock: 0★ · Scale: 3→6 tbl · Spawn: 7800→5600ms)*
| Lv | Type & Title | Floor Layout & Seats | Base Orders / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|---|---|---:|---|---|
| **1** | **Vocab** · First Hellos & Drinks | `[2,2,2]` (3 tbl, 6 seats) | 6 · 7800ms | **Color-Match Seating** (`CORAL` Red, `TEAL` Blue); **Regulars (`REGULAR`)**; 3-table starter floor (no 3s diff preview) | **W1 Base Theme:** Terracotta café walls, shuttered `café` windows w/ flower boxes, `bush` planters, amber checkerboard floor, kilim host runner w/ tassels |
| **2** | **Grammar** · "The" on the Menu | `[2,2,2]` (3 tbl, 6 seats) | 7 · 7400ms | **3s Floor Diff Preview** system debuts (`Lv > 1`); slightly faster spawn cadence | — |
| **3** | **Vocab** · Morning Bakery & Counts | `[2,2,2,4]` (+1×4p → 4 tbl, 10 seats) | 8 · 7100ms | **First 4-Seat Table** (+4 seats) | **Host Carpet Upgrade:** Gold dashed inner border & diamond medallions along queue slots |
| **4** | **Grammar** · "A" & Plurals | `[2,2,2,4]` (4 tbl, 10 seats) | 8 · 6900ms | Faster spawn cadence (`6900ms`) | **Furniture Shape Upgrade (`W1 x4+`):** Turned-stud bistro tables + spindle-arch chairs |
| **5** | **Grammar** · What's Available? | `[2,2,2,4,2]` (+1×2p → 5 tbl, 12 seats) | 8 · 6700ms | **Breaker Box Outages (3 wire pairs)**; +1×2p table | **Walls, Windows & Planters Upgrade:** Brass canopy rail + window balcony rails; sconce backplates & wider halos; accented wall plates; ornate pot collar & extra berries |
| **6** | **Vocab** · Hot, Cold & Sweet | `[2,2,2,4,2]` (5 tbl, 12 seats) | 8 · 6500ms | **Café Writers (`WRITER`)** (`1.45×` read/eat, `0.8×` drain, forced typed answers); **Pre-Colored Chairs (`W1 x6+`)**; faster spawn (`6500ms`) | — |
| **7** | **Grammar** · Matching Adjectives | `[2,2,4,4,2]` (tbl #3 `2p→4p` → 5 tbl, 14 seats) | 9 · 6400ms | **Rotary Phone Takeout & Packaging Table** (1–2 solo calls/shift; `10s` ring drains `−1♥`); tbl #3 `2p→4p` | **Dining Floor Upgrade + Center Rug:** Amber checkerboard → warm diamond tiles + central jute & terracotta medallion oval rug |
| **8** | **Vocab** · Hungry, Thirsty & Hurried | `[2,2,4,4,2]` (5 tbl, 14 seats) | 9 · 6300ms | Faster spawn cadence (`6300ms`) | — |
| **9** | **Rush** · Week 1 Service Rush | `[2,2,4,4,2,4]` (+1×4p → 6 tbl, 18 seats) | 10 · 5800ms | **First `Rush` Shift Mode** (`+5` weight rush); +1×4p table (6 tbl) | — |
| **10** | **Boss** · Café Grand Opening | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 12 · 5600ms | **First `Boss` Shift Mode** (`+8` weight finale, `5600ms`) | — |

### World 2: Who, Where & Asking Questions *(Unlock: 18★ · Scale: 4→7 tbl · Spawn: 6400→5200ms)*
| Lv | Type & Title | Floor Layout & Seats | Base Orders / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|---|---|---:|---|---|
| **11** | **Vocab** · Staff, Family & Guests | `[2,2,2,4]` (reset 6→4 tbl, 10 seats) | 8 · 6400ms | **Chilled Drink Cooler** (`24s` base refresh, `+1♥` & **`10s` patience freeze**); **Old Men (`OLD_MAN`)** (`1.45×` read/eat, `0.8×` drain); floor reset to 4 tbl | **W2 Base Theme:** Andaluz courtyard palette, `arched` shuttered windows, `olive` tree planters, sandstone pavers, scalloped Moorish arch-lobe runner |
| **12** | **Grammar** · Who's Talking? | `[2,2,2,4]` (4 tbl, 10 seats) | 9 · 6200ms | Faster spawn cadence (`6200ms`) | — |
| **13** | **Grammar** · Who We Are (Ser) | `[2,2,4,4]` (tbl #3 `2p→4p` → 4 tbl, 12 seats) | 9 · 6100ms | **Nerds (`NERD`)** (`1.45×` read/eat, `0.8×` drain, **`−2♥` unanswered phone noise**); Tbl #3 upgraded `2p→4p` (+2 seats) | **Host Carpet Upgrade:** Cream arch-lobe border & cobalt/amber star medallions |
| **14** | **Grammar** · My, Your & Our | `[2,2,4,4]` (4 tbl, 12 seats) | 10 · 6000ms | Higher base order count & faster cadence | **Furniture Shape Upgrade (`W2 x4+`):** Chamfered Moorish tables w/ azulejo inlays + keyhole-arch iron chairs |
| **15** | **Vocab** · Rooms & Neighborhood | `[2,2,4,4,2]` (+1×2p → 5 tbl, 14 seats) | 9 · 6000ms | +1×2p table added (5 tbl) | **Walls, Windows & Planters Upgrade:** Brass canopy + arched balcony rails; sconce backplates/halos; accented wall plates; glazed cobalt pot rim & extra olives/blooms |
| **16** | **Grammar** · Where & How (Estar) | `[2,2,4,4,2]` (5 tbl, 14 seats) | 10 · 5900ms | **Food Critic (`CRITIC`)** (1 solo VIP/shift; `2×` Tips, wrong answer `−1♥`, prioritizes **"I don't know"** reveals, clears past mistake if clean) + **Pre-Colored Chairs (`W2 x6+`)** | — |
| **17** | **Vocab** · Asking Everything! | `[2,2,4,4,2,4]` (+1×4p → 6 tbl, 18 seats) | 10 · 5800ms | +1×4p table added (6 tbl) | **Dining Floor Upgrade + Center Rug:** Sandstone pavers → blue Azulejo courtyard tilework + recessed cobalt/sandstone mosaic center carpet |
| **18** | **Message** · Napkin Note: Welcome to Town | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 8 · 6200ms | **First `Message` Shift Mode** (multi-blank tickets, calmer `23/21/19s` heart timer) | — |
| **19** | **Rush** · Lunch Counter Rush | `[2,2,4,4,2,4,2]` (+1×2p → 7 tbl, 20 seats) | 11 · 5400ms | **First 7-Table Floor** (+1×2p table) + W2 `Rush` | — |
| **20** | **Boss** · Neighborhood Host | `[2,2,4,4,2,4,2]` (7 tbl, 20 seats) | 12 · 5200ms | W2 `Boss` (`5200ms`) | — |

### World 3: The Daily Clock & Action Verbs *(Unlock: 36★ · Scale: 4→8 tbl · Spawn: 6200→5200ms)*
| Lv | Type & Title | Floor Layout & Seats | Base Orders / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|---|---|---:|---|---|
| **21** | **Vocab** · Days, Months & Time Words | `[2,2,4,4]` (reset 7→4 tbl, 12 seats) | 9 · 6200ms | **3rd Booth Color: Yellow (`GOLD`)**; floor reset | **W3 Base Theme:** Emerald & brass brasserie, `clockwork` gear windows, spiral `topiary` planters, oak planks, Art-Deco octagonal runner w/ brass stair rods |
| **22** | **Grammar** · Exact Clock & Dates | `[2,2,4,4]` (4 tbl, 12 seats) | 9 · 6100ms | Faster spawn cadence (`6100ms`) | — |
| **23** | **Vocab** · Everyday Actions (-ar) | `[2,2,4,4,4]` (+1×4p → 5 tbl, 16 seats) | 10 · 6000ms | +1×4p table added (5 tbl) | **Host Carpet Upgrade:** Gold inner rectangle & clockwork compass-wheel medallions |
| **24** | **Grammar** · Present Tense (-ar) | `[2,2,4,4,4]` (5 tbl, 16 seats) | 10 · 5900ms | Faster spawn cadence (`5900ms`) | **Furniture Shape Upgrade (`W3 x4+`):** Chamfered brass-riveted tables + clockwork medallion chairs |
| **25** | **Vocab** · Eating & Living (-er/-ir) | `[2,2,4,4,4,2]` (+1×2p → 6 tbl, 18 seats) | 10 · 5900ms | +1×2p table added (6 tbl) | **Walls, Windows & Planters Upgrade:** Brass canopy + trailing window vines/berries; sconce backplates/halos; accented plates; ornate topiary pot & extra blooms |
| **26** | **Grammar** · Present Tense (-er / -ir) | `[2,2,4,4,4,2]` (6 tbl, 18 seats) | 11 · 5800ms | **Host Podium** (`7s` activation, `28s` recharge; `+1♥` & **`10s` patience freeze** for waiting parties) + **Pre-Colored Chairs (`W3 x6+`)** | — |
| **27** | **Grammar** · Have To & House Rules | `[2,2,4,4,4,2,2]` (+1×2p → 7 tbl, 20 seats) | 10 · 5800ms | +1×2p table added (7 tbl) | **Dining Floor Upgrade + Center Rug:** Oak planks → chevron parquet w/ brass rivets + crimson/gold octagonal centerpiece carpet |
| **28** | **Message** · Weekly Shift Schedule | `[2,2,4,4,4,2,2]` (7 tbl, 20 seats) | 9 · 6000ms | W3 `Message` mode | — |
| **29** | **Rush** · Clockwork Kitchen Rush | `[2,2,4,4,4,2,2,4]` (+1×4p → 8 tbl, 24 seats) | 11 · 5500ms | **First 8-Table Max Floor** (+1×4p table, 24 seats) + W3 `Rush` | — |
| **30** | **Boss** · Master Scheduler Boss | `[2,2,4,4,4,2,2,4]` (8 tbl, 24 seats) | 13 · 5200ms | W3 `Boss` (13 base orders, `5200ms`) | — |

### World 4: Out & About in the City *(Unlock: 54★ · Scale: 4→8 tbl · Spawn: 6000→5100ms)*
| Lv | Type & Title | Floor Layout & Seats | Base Orders / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|---|---|---:|---|---|
| **31** | **Vocab** · Transit & Landmarks | `[2,2,4,6]` (reset 8→4 tbl, 14 seats) | 10 · 6000ms | **First 6-Seat Table** (5–6p parties); **Businessmen (`BUSINESSMAN`)** (`+25%` Tips, mistake `−1♥`); floor reset | **W4 Base Theme:** Plum & orchid velvet, `stained`-glass rose windows, `citrus` planters, pink hex tiles, linked petal-cloud velvet runner |
| **32** | **Grammar** · Go, Do & Come | `[2,2,4,6]` (4 tbl, 14 seats) | 11 · 5800ms | Higher order target & faster cadence (`5800ms`) | — |
| **33** | **Grammar** · Contractions (al / del) | `[2,2,4,6,4]` (+1×4p → 5 tbl, 18 seats) | 10 · 5800ms | **Business Women (`BUSINESS_WOMAN`)** (`0.58×` read/eat, `1.1×` drain); +1×4p table added (5 tbl) | **Host Carpet Upgrade:** Cream dashed contour & 4-petal flower medallions |
| **34** | **Grammar** · Weekend & Trip Plans | `[2,2,4,6,4]` (5 tbl, 18 seats) | 11 · 5700ms | **Acoustic Vinyl Player** (`2` uses/shift, `12s` active, `28s` cooldown; blocks phone noise & `0.75×` drain); faster spawn (`5700ms`) | **Furniture Shape Upgrade (`W4 x4+`):** Serpentine-trim Modernisme tables + scalloped petal chairs |
| **35** | **Grammar** · Happening Right Now | `[2,2,4,6,4,4]` (+1×4p → 6 tbl, 22 seats) | 11 · 5700ms | **Breaker Box: 3 → 4 Wire Pairs**; +1×4p table added | **Walls, Windows & Planters Upgrade:** Brass canopy + trailing vines; sconce backplates/halos; accented plates; ornate pot & extra citrus fruit |
| **36** | **Vocab** · Weather, Seasons & Nature | `[2,2,4,6,4,4]` (6 tbl, 22 seats) | 10 · 5700ms | **Pre-Colored Chairs (`W4 x6+`)** *(same table count/spawn as Lv.35)* | — |
| **37** | **Grammar** · Polite Directions & Commands | `[2,2,4,6,4,4,6]` (+1×6p → 7 tbl, 28 seats) | 11 · 5600ms | 2nd `6p` table added (7 tbl, 28 seats) | **Dining Floor Upgrade + Center Rug:** Pink hex → scalloped fan tile w/ gold dots + circular orchid/gold velvet centerpiece rug |
| **38** | **Message** · City Guide & Meetup Text | `[2,2,4,6,4,4,6]` (7 tbl, 28 seats) | 9 · 5900ms | W4 `Message` mode | — |
| **39** | **Rush** · Metro & Patio Rush | `[2,2,4,6,4,4,6,2]` (+1×2p → 8 tbl, 30 seats) | 12 · 5200ms | +1×2p table (8 tbl, 30 seats) + W4 `Rush` | — |
| **40** | **Boss** · City Explorer Boss | `[2,2,4,6,4,4,6,2]` (8 tbl, 30 seats) | 14 · 5100ms | W4 `Boss` (14 base orders, `5100ms`) | — |

### World 5: Market, Money & Style *(Unlock: 72★ · Scale: 5→8 tbl · Spawn: 5900→5000ms)*
| Lv | Type & Title | Floor Layout & Seats | Base Orders / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|---|---|---:|---|---|
| **41** | **Vocab** · Money, Prices & Big Numbers | `[2,2,4,6,4]` (reset 8→5 tbl, 20 seats) | 10 · 5900ms | **Dessert Stand** (20% post-meal order); **4th Booth Color: Purple (`PLUM`)**; **Tourists (`TOURIST`)** (`+10%` Tips, `1s` café photos); floor reset | **W5 Base Theme:** Coastal navy & seafoam, twin brass `porthole` windows, `palm` planters, vertical driftwood planks, coiled hemp-rope oval mat |
| **42** | **Grammar** · Counting to 9,999 & Ordinals | `[2,2,4,6,4]` (5 tbl, 20 seats) | 10 · 5800ms | Slightly faster cadence (`5800ms`) | — |
| **43** | **Vocab** · Clothes, Colors & Fabrics | `[2,4,4,6,4,4]` (tbl #2 `2p→4p`, +1×4p → 6 tbl, 24 seats) | 10 · 5800ms | Tbl #2 `2p→4p` + 1×4p table added (6 tbl, 24 seats) | **Host Carpet Upgrade:** White horizontal bands & coastal wave stitch lines |
| **44** | **Grammar** · Wanting & Preferring | `[2,4,4,6,4,4]` (6 tbl, 24 seats) | 12 · 5600ms | **Artists (`ARTIST`)** (bonus/streak on contrasting locked chair color OR empty chair); higher target (+2) & `5600ms` spawn | **Furniture Shape Upgrade (`W5 x4+`):** Planked driftwood tables + slatted coastal chairs |
| **45** | **Grammar** · Can, Return & Try | `[2,4,4,6,4,4,6]` (+1×6p → 7 tbl, 30 seats) | 11 · 5600ms | +1×6p table added (7 tbl, 30 seats) | **Walls, Windows & Planters Upgrade:** Rope swag + hanging brass lantern between portholes; sconce backplates/halos; accented plates; ornate palm pot |
| **46** | **Grammar** · Pointing This & That | `[2,4,4,6,4,4,6]` (7 tbl, 30 seats) | 12 · 5500ms | **Pre-Colored Chairs (`W5 x6+`)**; faster spawn cadence (`5500ms`) | — |
| **47** | **Grammar** · Better, Worse & More | `[2,4,4,6,4,4,6,2]` (+1×2p → 8 tbl, 32 seats) | 12 · 5500ms | **Bistro Stylist NPC** (max `tableCount` uses/shift spaced toward `shiftLength − 30s`; `12s` full-table smoke setup w/ icon timer, continuous decorating audio, `0.85s` proud jump & poof-out dresses tables in **world-specific cloths & glowing centerpieces** for `+25%` patience); +1×2p table added (8 tbl, 32 seats) | **Dining Floor Upgrade + Center Rug:** Vertical driftwood → diagonal ship-deck planks + striped coastal dhurrie rug w/ compass rose |
| **48** | **Message** · Receipt & Gift Exchange Note | `[2,4,4,6,4,4,6,2]` (8 tbl, 32 seats) | 10 · 5800ms | W5 `Message` mode | — |
| **49** | **Rush** · Market Square Rush | `[4,4,4,6,4,4,6,2]` (tbl #1 `2p→4p` → 8 tbl, 34 seats) | 13 · 5100ms | Tbl #1 `2p→4p` (34 seats) + W5 `Rush` | — |
| **50** | **Boss** · Boutique & Market Boss | `[4,4,4,6,4,4,6,2]` (8 tbl, 34 seats) | 15 · 5000ms | W5 `Boss` (15 base orders, `5000ms`) | — |

### World 6: Likes, Routine & Health *(Unlock: 90★ · Scale: 5→8 tbl · Spawn: 5800→4900ms)*
| Lv | Type & Title | Floor Layout & Seats | Base Orders / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|---|---|---:|---|---|
| **51** | **Vocab** · Hobbies, Music & Sports | `[2,4,4,6,4]` (reset 8→5 tbl, 20 seats) | 10 · 5800ms | **Couples (`COUPLE`, 2p)** (`−25%` patience plain table / `+25%` on decorated candle table); floor reset to 5 tbl (20 seats) | **W6 Base Theme:** Charcoal loft & teal/indigo accents, `loft` transom grid windows, `monstera` planters, smooth poured concrete base, asymmetric bouclé runner (no fringe) |
| **52** | **Grammar** · Likes & Loves (Gustar) | `[2,4,4,6,4]` (5 tbl, 20 seats) | 11 · 5700ms | Higher target & faster cadence (`5700ms`) | — |
| **53** | **Vocab** · Body, Clinic & Feelings | `[2,4,4,6,4,6]` (+1×6p → 6 tbl, 26 seats) | 10 · 5700ms | +1×6p table added (6 tbl, 26 seats) | **Host Carpet Upgrade:** Gold discs & deep-teal rounded pill inlays |
| **54** | **Grammar** · Aches & Passions | `[2,4,4,6,4,6]` (6 tbl, 26 seats) | 11 · 5600ms | Higher target & faster cadence (`5600ms`) | **Furniture Shape Upgrade (`W6 x4+`):** Rounded surfboard-pill walnut & brass tables + curved Eames-style shell chairs |
| **55** | **Vocab** · Home Furnishings & Habits | `[2,4,4,6,4,6,2]` (+1×2p → 7 tbl, 28 seats) | 11 · 5600ms | **Savory Tapas Stand** (pre-meal appetizer orders while waiting for food); +1×2p table added (7 tbl, 28 seats) | **Walls, Windows & Planters Upgrade:** Brass canopy + trailing vines; sconce backplates/halos; accented plates; ornate studio planter |
| **56** | **Grammar** · Morning & Night Reflexives | `[2,4,4,6,4,6,2]` (7 tbl, 28 seats) | 12 · 5500ms | **Pre-Colored Chairs (`W6 x6+`)**; higher target & faster cadence (`5500ms`) | — |
| **57** | **Vocab** · Where Things Are & Time Bounds | `[2,4,4,6,4,6,2,4]` (+1×4p → 8 tbl, 32 seats) | 11 · 5500ms | +1×4p table added (8 tbl, 32 seats) | **Dining Floor Upgrade + Center Rug:** Smooth concrete → architectural staggered warm concrete slabs w/ brass joints & mineral flecks + organic mid-century kidney studio rug |
| **58** | **Message** · Clinic & Self-Care Note | `[2,4,4,6,4,6,2,4]` (8 tbl, 32 seats) | 10 · 5700ms | W6 `Message` mode | — |
| **59** | **Rush** · Wellness & Bistro Rush | `[6,4,4,6,4,6,2,4]` (tbl #1 `2p→6p` → 8 tbl, 36 seats) | 14 · 5000ms | Tbl #1 `2p→6p` (36 seats) + W6 `Rush` | — |
| **60** | **Boss** · House & Health Boss | `[6,4,4,6,4,6,2,4]` (8 tbl, 36 seats) | 15 · 4900ms | W6 `Boss` (`4900ms`) | — |

### World 7: Work, Study & Object Pronouns *(Unlock: 108★ · Scale: 6→8 tbl · Spawn: 5700→4800ms)*
| Lv | Type & Title | Floor Layout & Seats | Base Orders / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|---|---|---:|---|---|
| **61** | **Vocab** · Office, School & Career | `[2,2,4,6,4,6]` (reset 8→6 tbl, 24 seats) | 10 · 5700ms | **5th & Final Booth Color: Green (`GREEN`)**; floor reset to 6 tbl (24 seats) | **W7 Base Theme:** Sage greenhouse & magenta accents, `greenhouse` conservatory windows, `hibiscus` planters, pale limestone pavers, overlapping stepping-medallion host carpet |
| **62** | **Grammar** · Saber vs. Conocer | `[2,2,4,6,4,6]` (6 tbl, 24 seats) | 11 · 5600ms | Higher target & faster cadence (`5600ms`) | — |
| **63** | **Grammar** · Something, Nothing & Nobody | `[2,4,4,6,4,6,4]` (tbl #2 `2p→4p`, +1×4p → 7 tbl, 30 seats) | 11 · 5600ms | Tbl #2 `2p→4p` + 1×4p table added (7 tbl, 30 seats) | **Host Carpet Upgrade:** Cream dashed rims & 4-petal botanical medallions |
| **64** | **Grammar** · Por vs. Para | `[2,4,4,6,4,6,4]` (7 tbl, 30 seats) | 12 · 5500ms | Higher target & faster cadence (`5500ms`) | **Furniture Shape Upgrade (`W7 x4+`):** Leaf-trellis conservatory tables + botanical iron-scroll chairs |
| **65** | **Grammar** · "It" & "Them" (DOP) | `[2,4,6,6,4,6,4]` (tbl #3 `4p→6p` → 7 tbl, 32 seats) | 12 · 5500ms | Tbl #3 upgraded `4p→6p` (32 seats) | **Walls, Windows & Planters Upgrade:** Brass canopy + trailing vines; sconce backplates/halos; accented plates; ornate terracotta pot & extra hibiscus blooms |
| **66** | **Grammar** · "To Him / To Us" (IOP) | `[2,4,6,6,4,6,4]` (7 tbl, 32 seats) | 12 · 5400ms | **Pre-Colored Chairs (`W7 x6+`)**; faster spawn cadence (`5400ms`) | — |
| **67** | **Grammar** · Attaching Pronouns | `[2,4,6,6,4,6,4,2]` (+1×2p → 8 tbl, 34 seats) | 12 · 5400ms | +1×2p table added (8 tbl, 34 seats) | **Dining Floor Upgrade + Center Rug:** Pale limestone → organic irregular mossy flagstones w/ moss tufts & pebbles + rose/magenta botanical tapestry oval rug |
| **68** | **Message** · Coworker & Party Invite | `[2,4,6,6,4,6,4,2]` (8 tbl, 34 seats) | 10 · 5600ms | W7 `Message` mode | — |
| **69** | **Rush** · Friday Office Rush | `[4,4,6,6,4,6,4,2]` (tbl #1 `2p→4p` → 8 tbl, 36 seats) | 14 · 4900ms | Tbl #1 `2p→4p` (36 seats) + W7 `Rush` | — |
| **70** | **Boss** · Social & Career Boss | `[4,4,6,6,4,6,4,2]` (8 tbl, 36 seats) | 16 · 4800ms | W7 `Boss` (16 base orders, `4800ms`) | — |

### World 8: Yesterday's Stories *(Unlock: 126★ · Scale: 6→8 tbl · Spawn: 5600→4700ms)*
| Lv | Type & Title | Floor Layout & Seats | Base Orders / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|---|---|---:|---|---|
| **71** | **Vocab** · Past Markers & Milestones | `[2,4,4,6,4,6]` (reset 8→6 tbl, 26 seats) | 11 · 5600ms | Floor reset to 6 tbl (26 seats) | **W8 Base Theme:** Royal plum & gold rooftop gala, `starry` night-sky windows, tray `bonsai` planters, marble diamonds, Baroque scroll runner w/ brass corner orbs |
| **72** | **Grammar** · Yesterday's -ar Actions | `[2,4,4,6,4,6]` (6 tbl, 26 seats) | 12 · 5500ms | Higher target & faster cadence (`5500ms`) | — |
| **73** | **Grammar** · Yesterday's -er / -ir Actions | `[2,4,4,6,4,6,6]` (+1×6p → 7 tbl, 32 seats) | 12 · 5400ms | +1×6p table added (7 tbl, 32 seats) | **Host Carpet Upgrade:** Gold double border & 4-point gala star medallions |
| **74** | **Grammar** · Big Past Irregulars | `[2,4,4,6,4,6,6]` (7 tbl, 32 seats) | 13 · 5300ms | Higher target & faster cadence (`5300ms`) | **Furniture Shape Upgrade (`W8 x4+`):** Gilded Baroque gala tables + high-crown tufted chairs |
| **75** | **Grammar** · Preterite Spelling & Sandals | `[2,4,4,6,4,6,6,4]` (+1×4p → 8 tbl, 36 seats) | 12 · 5300ms | **Breaker Box: 4 → 5 Wire Pairs (Max)**; +1×4p table added (8 tbl) | **Walls, Windows & Planters Upgrade:** Brass canopy + crimson theater drape & gold orb; sconce backplates/halos; accented plates; gold bonsai tray trim & blossoms |
| **76** | **Grammar** · "Have Done" (Present Perfect) | `[2,4,4,6,4,6,6,4]` (8 tbl, 36 seats) | 12 · 5300ms | **Pre-Colored Chairs (`W8 x6+`)** *(same table count/spawn as Lv.75)* | — |
| **77** | **Grammar** · Broken & Written (Participles) | `[4,4,4,6,4,6,6,4]` (tbl #1 `2p→4p` → 8 tbl, 38 seats) | 12 · 5200ms | Tbl #1 `2p→4p` (zero `2p` tables left in W8; 38 seats) | **Dining Floor Upgrade + Center Rug:** Marble diamonds → gold-starred gala tiles + crimson & bullion banquet centerpiece rug |
| **78** | **Message** · Weekend Recap Text | `[4,4,4,6,4,6,6,4]` (8 tbl, 38 seats) | 10 · 5500ms | W8 `Message` mode | — |
| **79** | **Rush** · Monday Catch-Up Rush | `[4,6,4,6,6,6,6,4]` (tbl #2 & #5 `4p→6p` → 8 tbl, 42 seats) | 14 · 4800ms | Double upgrade (tbl #2 & #5 `4p→6p`, 42 seats) + W8 `Rush` | — |
| **80** | **Boss** · Past Master Chef Boss | `[4,6,4,6,6,6,6,4]` (8 tbl, 42 seats) | 18 · 4700ms | **Mid-Game Finale `Boss`** (18 base orders, `4700ms`) | — |

### World 9: Memories & Storytelling *(Unlock: 144★ · Scale: 6-stool Counter Bar + 4→6 plaza tbl · Spawn: 5500→4800ms · W9 L2+ `EXPANDED`)*
| Lv | Type & Title | Floor Layout & Seats | Base Orders / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|---|---|---:|---|---|
| **81** | **Vocab** · Childhood & Extended Family | `[2,4,6,4,4,6]` (reset 8→6 tbl, 26 seats) | 11 · 5500ms | Floor reset to 6 tbl (26 seats, `STANDARD` room) | **W9 Base Theme:** Amber night-market palette *(reuses W3 `clockwork` windows & W4 `citrus` planters)*; new rounded cobblestones & scalloped lantern-arch runner |
| **82** | **Grammar** · Used To & Background | `[6-bar, 4,6,4,6]` (Unified 6-stool Counter Bar + 4 plaza tbl, 26 seats) | 12 · 5400ms | **Unified 6-Seat Counter Bar (`W9 L2–10`, `EXPANDED`):** free-combine any parties totaling `≤ 6` (`3+2+1`, `2+2+1+1`, `4+2`, `6`, etc.) left-to-right in waiting-line order, upward back-facing guest sprites, `0.75×` quick bus, per-stool color streaks; faster cadence (`5400ms`) | **3D Seamless Spice Counter Bar:** Single continuous hammered-copper & cedar counter across 6 swivel stools with brass footrail, corner pillars & asymmetrical lanterns/spice mortar |
| **83** | **Grammar** · Scene vs. Sudden Event | `[6-bar, 4,6,4,4,6]` (6-stool bar + 5 plaza → 30 seats) | 12 · 5300ms | +1×4p plaza table added (30 seats) | **Host Carpet Upgrade:** Gold circular lantern rings along queue slots |
| **84** | **Vocab** · Linking Ideas & Reasons | `[6-bar, 4,6,4,4,6]` (6-stool bar + 5 plaza → 30 seats) | 11 · 5400ms | — *(slightly calmer Vocab spawn `5400ms`)* | **Furniture Shape Upgrade (`W9 x4+`):** Hammered-copper bazaar tray tables + carved mashrabiya chairs |
| **85** | **Grammar** · Complex Sentences | `[6-bar, 4,6,6,4,6]` (row-1 right `4p→6p` → 32 seats) | 12 · 5300ms | Plaza table upgraded `4p→6p` (32 seats) | **Walls, Windows & Planters Upgrade:** Brass canopy + trailing vines; sconce backplates/halos; accented plates; ornate pot & extra citrus fruit |
| **86** | **Grammar** · Ordering & Playing | `[6-bar, 4,6,6,4,6]` (6-stool bar + 5 plaza → 32 seats) | 12 · 5300ms | **Pre-Colored Chairs (`W9 x6+`)** *(applies to bar stools & plaza chairs)* | — |
| **87** | **Message** · Childhood & Travel Story Note | `[6-bar, 4,6,4,4,6,6]` (6-stool bar + 6 plaza → 36 seats) | 10 · 5500ms | +1×6p plaza table (6-stool Counter Bar + 6 plaza tables, 36 seats) + W9 `Message` #1 | **Dining Floor Upgrade + Center Rug:** Cobblestones → amber diamond lantern tiles + orange/gold oval centerpiece rug |
| **88** | **Message** · Postcard from Abroad | `[6-bar, 4,6,4,4,6,6]` (6-stool bar + 6 plaza → 36 seats) | 11 · 5400ms | W9 `Message` #2 *(first world with 2 Message shifts)* | — |
| **89** | **Rush** · Storyteller's Rush Hour | `[6-bar, 6,6,4,4,6,6]` (6-stool bar + 6 plaza → 38 seats) | 14 · 4900ms | Plaza row-1 left `4p→6p` (38 seats) + W9 `Rush` | — |
| **90** | **Boss** · Grand Storyteller Boss | `[6-bar, 6,6,4,4,6,6]` (6-stool bar + 6 plaza → 38 seats) | 15 · 4800ms | W9 `Boss` (`4800ms`) | — |

### World 10: Future Dreams & Polite Service *(Unlock: 162★ · Scale: 6→8 tbl · Spawn: 5400→4700ms)*
| Lv | Type & Title | Floor Layout & Seats | Base Orders / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|---|---|---:|---|---|
| **91** | **Vocab** · Everyday Action & Service Verbs | `[2,4,6,6,4,6]` (reset 8→6 tbl, 28 seats) | 11 · 5400ms | Floor reset to 6 tbl (28 seats) | **W10 Base Theme:** Sierra pine & cedar chalet *(reuses W2 `arched` windows & `olive` planters)*; new timber planks & pine rounded rectangle runner |
| **92** | **Grammar** · Tomorrow & Next Year | `[2,4,6,6,4,6]` (6 tbl, 28 seats) | 12 · 5300ms | Higher target & faster cadence (`5300ms`) | — |
| **93** | **Grammar** · Polite Requests (Conditional) | `[4,4,6,6,4,6,4]` (tbl #1 `2p→4p`, +1×4p → 7 tbl, 34 seats) | 12 · 5300ms | Tbl #1 `2p→4p` + 1×4p table added (7 tbl, 34 seats) | **Host Carpet Upgrade:** Cream diamond medallions down queue slots |
| **94** | **Vocab** · Qualities, Comfort & Projects | `[4,4,6,6,4,6,4]` (7 tbl, 34 seats) | 11 · 5300ms | — *(slightly lower target orders `11`)* | **Furniture Shape Upgrade (`W10 x4+`):** Iron-strapped alpine trestle tables + carved heart-cutout chalet chairs |
| **95** | **Grammar** · Muy vs. Mucho & Mine/With Me | `[4,6,6,6,4,6,4]` (tbl #2 `4p→6p` → 7 tbl, 36 seats) | 12 · 5200ms | Tbl #2 upgraded `4p→6p` + faster cadence (`5200ms`) | **Walls, Windows & Planters Upgrade:** Brass canopy + arched balcony rails; sconce backplates/halos; accented plates; ornate olive pot & extra blooms |
| **96** | **Grammar** · Superlatives & Nuanced Contrast | `[4,6,6,6,4,6,4]` (7 tbl, 36 seats) | 12 · 5200ms | **Pre-Colored Chairs (`W10 x6+`)** *(same table count/spawn as Lv.95)* | — |
| **97** | **Message** · Polite Hotel & Booking Email | `[4,6,6,6,4,6,4,4]` (+1×4p → 8 tbl, 40 seats) | 11 · 5400ms | +1×4p table (8 tbl, 40 seats) + W10 `Message` #1 | **Dining Floor Upgrade + Center Rug:** Timber planks → checkerboard wood parquet + emerald & cream chalet rectangular rug |
| **98** | **Message** · Future Plans & Advice Note | `[4,6,6,6,4,6,4,4]` (8 tbl, 40 seats) | 11 · 5400ms | W10 `Message` #2 | — |
| **99** | **Rush** · Diplomat's Patio Rush | `[6,6,6,6,4,6,4,4]` (tbl #1 `4p→6p` → 8 tbl, 42 seats) | 14 · 4800ms | Tbl #1 `4p→6p` (42 seats) + W10 `Rush` | — |
| **100** | **Boss** · Centennial Bistro Boss | `[6,6,6,6,4,6,4,4]` (8 tbl, 42 seats) | 16 · 4700ms | W10 `Boss` (16 base orders, `4700ms`) | — |

### World 11: Pro Pronouns, Commands & Clauses *(Unlock: 180★ · Scale: 6→9 tbl · Spawn: 5300→4700ms · W11 L3+ `EXPANDED`)*
| Lv | Type & Title | Floor Layout & Seats | Base Orders / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|---|---|---:|---|---|
| **101** | **Grammar** · Double Pronouns (se lo/la) | `[4,4,6,6,4,6]` (reset 8→6 tbl, 30 seats) | 12 · 5300ms | Floor reset to 6 tbl (30 seats, `STANDARD`; **minimum 4p tables from W11 onward**) | **W11 Base Theme:** Harbor indigo & mist palette *(reuses W5 `porthole` windows & `palm` planters)*; new pale slate terrazzo & pill indigo wave runner |
| **102** | **Grammar** · Don't Do It! | `[4,4,6,4,6,6,4]` (3 Scenic back-row + 4 inner → 7 tbl, 34 seats) | 12 · 5200ms | **Scenic Edge Seats (`W11 L2–10`):** Back-row harbor tables grant **Tourists, Couples & Critics** `+1♥` & `+18%` tips (Tourists auto-skip photos); faster spawn (`5200ms`) | **Gilded Scenic Rim:** Brass perimeter inlay & subtle sun-crest emblem on back-row harbor tables |
| **103** | **Grammar** · Just Did & Relative Clauses | `[4,6,4,4,6,4,4,6]` (3 Scenic Patio + 5 Indoor → 8 tbl, 38 seats) | 12 · 5200ms | **Indoor Lounge + Exterior Sidewalk Patio (`W11 L3–10`, `EXPANDED`):** Conservatory glass wall w/ 4 archways, cycling `CLEAR`/`SUNBURST` (`+25%` patio tips)/`RAIN` (`1.45×` uncovered drain), clickable **3D Awning Crank** (`18s` cover, `8s` cooldown); Writers/Nerds calm indoors (`0.85×` drain) | **Host Carpet Upgrade** (harbor wave ripples) + **3D Glass Conservatory Divider, Honey-Oak Indoor Parquet, Striped Retractable Awning & Weather FX** |
| **104** | **Grammar** · Pronouns & Commands Combo | `[4,6,4,4,6,4,4,6]` (8 tbl, 38 seats) | 13 · 5100ms | Higher target & faster cadence (`5100ms`) | **Furniture Shape Upgrade (`W11 x4+`):** Yacht-teak steel-rimmed stadium tables + harbor shell chairs |
| **105** | **Grammar** · Clauses & Connectors Combo | `[4,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor → 8 tbl, 42 seats) | 13 · 5100ms | Patio right & indoor left `4p→6p` (42 seats) | **Walls, Windows & Planters Upgrade:** Rope swag + brass lantern between portholes; sconce backplates/halos; accented plates; ornate palm pot |
| **106** | **Message** · Kitchen Crisis & Quick Fix Note | `[4,6,6,6,6,4,4,6]` (8 tbl, 42 seats) | 11 · 5300ms | **Pre-Colored Chairs (`W11 x6+`)** + W11 `Message` #1 *(3 Message shifts in W11)* | — |
| **107** | **Message** · Multi-Clause Story & Opinion | `[6,6,6,6,6,4,4,6]` (3×`6p` Patio + 5 Indoor → 8 tbl, 44 seats) | 11 · 5300ms | All 3 Scenic Patio tables reach `6p` (44 seats) + W11 `Message` #2 | **Dining Floor Upgrade + Center Rug:** Slate terrazzo → diamond compass tiles + indigo oval centerpiece rug |
| **108** | **Message** · Problem, Advice & Follow-Up | `[6,6,6,6,6,4,4,6]` (8 tbl, 44 seats) | 11 · 5300ms | W11 `Message` #3 | — |
| **109** | **Rush** · Master Chef Command Rush | `[6,6,6,6,6,6,4,4,6]` (3 Patio + 6 Indoor → 9 tbl, 50 seats) | 14 · 4800ms | Full 3×3 Indoor+Patio expansion (9 tbl, 50 seats) + W11 `Rush` | — |
| **110** | **Boss** · Harbor Terrace Boss | `[6,6,6,6,6,6,4,4,6]` (9 tbl, 50 seats) | 16 · 4700ms | W11 `Boss` (`4700ms`) | — |

### World 12: Connected A2 Mastery & Graduation *(Unlock: 198★ · Scale: 7→8 tbl · Spawn: 5100→4600ms · W12 L2+ `EXPANDED`)*
| Lv | Type & Title | Floor Layout & Seats | Base Orders / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|---|---|---:|---|---|
| **111** | **Grammar** · Present & Future Synthesis | `[4,6,6,6,4,6,4]` (reset 9→7 tbl, 36 seats) | 13 · 5100ms | Floor resets to 7 tbl (36 seats, `STANDARD` room) | **W12 Base Theme:** Imperial magenta-plum & gold *(reuses W8 `starry` windows, `bonsai` trays & Baroque scroll runner silhouette)*; new cream/tan plaza diamonds |
| **112** | **Grammar** · Complete Past Tense Gauntlet | `[4,6,6,6,4,6,4]` (2 back-row Plush Booths + 5 tbl → 7 tbl, 36 seats) | 13 · 5100ms | **Imperial Plush Lounge Booths (`W12 L2–10`, `EXPANDED`):** 2 back-row `colorLocked` velvet booths (`0.70×` patience drain, `+20%` tips, `2×` bus duration; fixed color never changes on mismatch) | **3D Velvet Banquettes:** Deep tufted velvet booths with gilded brass rails, finials, throw pillows & lock-crest micro-emblem |
| **113** | **Grammar** · Pronouns, Gustar & Commands | `[6,6,6,6,4,6,6,4]` (2×`6p` Plush Booths + 6 tbl → 8 tbl, 44 seats) | 13 · 5100ms | Expands to 8 tbl (44 seats; both booths reach `6p`) | **Host Carpet Upgrade:** Gold double border & 4-point gala star medallions |
| **114** | **Grammar** · Prepositions, Idioms & Clauses | `[6,6,6,6,4,6,6,4]` (8 tbl, 44 seats) | 13 · 5100ms | — *(same layout/pace as Lv.113)* | **Furniture Shape Upgrade (`W12 x4+`):** Crown-beveled gilded Plaza Real banquet tables + imperial throne chairs |
| **115** | **Message** · All Timeframes I: Past → Present | `[6,6,6,6,6,6,6,4]` (2 Plush Booths + 6 tbl → 8 tbl, 46 seats) | 11 · 5300ms | Center table `4p→6p` (46 seats) + W12 `Message` #1 | **Walls, Windows & Planters Upgrade:** Brass canopy + crimson theater drape & gold orb; sconce backplates/halos; accented plates; gold bonsai tray trim & blossoms |
| **116** | **Message** · All Timeframes II: Present → Future | `[6,6,6,6,6,6,6,4]` (3×`6p` Plush Booths + 5 tbl → 8 tbl, 46 seats) | 11 · 5300ms | **3rd Back-Row Plush Lounge Booth** + **Pre-Colored Chairs (`W12 x6+`)** + W12 `Message` #2 | Full back-row Imperial Plush Booth gallery (3 distinct locked velvet hues) |
| **117** | **Message** · Full Bistro Evening Dialogue | `[6,6,6,6,6,6,6,6]` (3 Plush Booths + 5×`6p` tbl → 8 tbl, **48 seats**) | 12 · 5200ms | **Max Floor Capacity: 8×6p (48 seats!)** + W12 `Message` #3 | **Dining Floor Upgrade + Center Rug:** Plaza diamonds → gold-bordered imperial star diamonds + plum/gold royal banquet centerpiece rug |
| **118** | **Rush** · All-City Speed Gauntlet | `[6,6,6,6,6,6,6,6]` (8 tbl, 48 seats) | 15 · 4800ms | W12 `Rush` #1 (`4800ms`, 48-seat floor) | — |
| **119** | **Rush** · Grand A2 Final Rush Hour | `[6,6,6,6,6,6,6,6]` (8 tbl, 48 seats) | 16 · 4700ms | W12 `Rush` #2 (`4700ms`, back-to-back Rush) | — |
| **120** | **Boss** · CEFR A2 Graduation Gala | `[6,6,6,6,6,6,6,6]` (8 tbl, 48 seats) | 18 · 4600ms | **Grand Finale `Boss`** (campaign-peak `4600ms` spawn, 18 base orders, 48 seats) | — |
