# La Comanda · Gameplay & Decoration Progression Guide (384 Levels)

> Strictly **gameplay and visual decoration** reference derived directly from live engine & art source files (`src/data/curriculum/worldScale.ts`, `src/data/curriculum/worlds.ts`, `src/data/curriculum/difficultyProfiles.ts`, `src/engine/worldMechanics.ts`, `src/engine/worldExclusiveLayouts.ts`, `src/engine/progression/shiftTableLayouts.ts`, `src/engine/progression/colorAndArchetypeRules.ts`, `src/components/floor/floorUpgradeVisualFlags.ts`, `src/components/wiringModalLogic.ts`, `src/utils/bistroUpgrades.ts`, and `src/components/map/*`). Language/Spanish topics and grammar recipes live in [/CURRICULUM_120_LEVELS_TOPICS_RECIPES.md](file:///d:/.La%20Comanda/CURRICULUM_120_LEVELS_TOPICS_RECIPES.md).

---

## 1. Global Systems, 4-Act Cadence & Unlock Pacing

### 1.1 32-Level Per-World 4-Act Blueprint
- **Campaign Scale (`worldScale.ts`):** **12 Worlds × 32 Levels = 384 Shifts** (`LEVELS_PER_WORLD = 32`, `TOTAL_WORLDS = 12`, `TOTAL_CAMPAIGN_LEVELS = 384`, max **1,152★** at 96★/world).
- **Star Unlocks (`worlds.ts`):** `0★` (W1) → `44★` (W2) → `88★` (W3) → `132★` (W4) → `176★` (W5) → `220★` (W6) → `264★` (W7) → `308★` (W8) → `352★` (W9) → `396★` (W10) → `440★` (W11) → `484★` (W12) (~46% per world).
- **Per-World Shift Mix (32 Shifts):** `16 Vocab · 6 Grammar · 4 Review (SRS) · 3 Message · 1 Rush · 2 Boss` split cleanly into **4 Acts of 8 Shifts**:
  - **Act 1 (`x1–x8`):** `Vocab, Vocab, Grammar, Vocab, Vocab, Grammar, Vocab, Review` (50/50 Act 1 SRS)
  - **Act 2 (`x9–x16`):** `Vocab, Vocab, Grammar, Message, Vocab, Vocab, Review, Boss` (Mid-World Boss at `x16`)
  - **Act 3 (`x17–x24`):** `Vocab, Grammar, Vocab, Vocab, Grammar, Message, Vocab, Review` (70/30 Global Recall SRS at `x24`)
  - **Act 4 (`x25–x32`):** `Vocab, Vocab, Grammar, Vocab, Message, Review, Rush, Boss` (SRS Gauntlet `x30`, Rush `x31`, World Boss `x32`)
- **Service Map 4-Act UI & `6p` Fix (`src/components/map/*`):** `ServiceMapView.tsx` splits each world into 4 Act tabs (`ServiceMapActPills`) with `SRS`, `MID`, `RUSH`, and `BOSS` badges, and `formatTableComposition` in `serviceMapBadges.tsx` accurately renders `2p`, `4p`, **and `6p`** table counts in the shift preview dock.

### 1.2 Major Gameplay Milestone Timeline
| Shift | World | Unlock Category | What Is Introduced | Exact Runtime Rule / Parameters |
|---:|:---:|---|---|---|
| **1** | W1 L1 | Core Floor, Colors & Guest | **Color-Match Seating**, **Regulars (`REGULAR`)**, 3-table floor | `CORAL` (Red) & `TEAL` (Blue) outfits/chairs; `[2,2,2]` (`6` seats); balanced `1.0×` multipliers |
| **2** | W1 L2 | Onboarding & Upgrades | **3-Second Floor Diff Preview** + **In-Level Table Upgrades** | Pulses `N-1 → N` table diff (`3.0s`); unlocks in-shift Table Unlocks & Size Upgrades (`2★`: 1 locked, `3★`: 2 locked +1 extra or size fallback; least-chairs & kitchen-farthest locked first) |
| **4** | W1 L4 | Table Capacity & Upgrades | **First 4-Seat Table** + **In-Level Chef Upgrades** | `[2,2,2,4]` (`10` seats); unlocks stove floating bubble for Chef Cooking Speed (`+25%` / `+75%`) |
| **6** | W1 L6 | Guest & Decor | **Café Writers (`WRITER`)** + **Host Carpet Beat** | `1.45×` read/eat, `0.8×` drain, `1.05×` tips, **forced typed Spanish (`CLOZE`)** |
| **12** | W1 L12 | Shift Mode | **`Message` Mode** | 3-blank `MESSAGE_CLOZE` notes; calmer base heart timer (`23s / 21s / 19s` vs `20s / 18s / 16s`) |
| **14** | W1 L14 | Guest | **Old Men (`OLD_MAN`)** | `1.45×` read/eat, `0.8×` drain |
| **16** | W1 L16 | Shift Mode | **First Mid-World `Boss`** | Act 2 capstone (`x16`, `+4` base weight) |
| **17** | W1 L17 | Floor & Decor | **Pre-Colored Chairs (`x17+`)** + **Walls/Windows/Planters** | `levelInWorld >= 17` spawns uniform/checkered/mixed/empty pre-colored chairs |
| **31** | W1 L31 | Shift Mode | **First `Rush` Mode** | High-density wave pace (`x31`, `+5` base weight) |
| **32** | W1 L32 | Shift Mode | **First World Finale `Boss`** | World capstone (`x32`, `+8` base weight, `0–2` W5 notes W2+) |
| **33** | W2 L1 | Support Station & Upgrades | **Chilled Drink Cooler** + **In-Level Pass Slot Unlocks** | `STATION_UNLOCK_SHIFTS.drinkCooler = 33` (`24s` base, `+1♥` & `10.0s` freeze); `2★` starts `3/4` pass slots & `3★` starts `2/4` pass slots (remaining unlockable with shift cash) |
| **35** | W2 L3 | Guest | **Nerds (`NERD`)** | `1.45×` read/eat, `0.8×` drain, **hates noise** (`−2♥` on unanswered Rotary Phone ring once Phone unlocks) |
| **37** | W2 L5 | Hazard Station | **Breaker Box Power Outages (3 Wire Pairs)** | `STATION_UNLOCK_SHIFTS.electricityPanel = 37`; cuts power mid-shift, freezes cooking/eating/devices & drains hearts (`1.25×` floor / `0.55×` modal) |
| **38** | W2 L6 | VIP Guest | **Food Critic (`CRITIC`)** | `CRITIC_UNLOCK_SHIFT = 38`; `1p` VIP slot (`2.0×` Tips, wrong answer `−1♥`, `0.9×` read/eat, prioritizes **"I don't know"** reveals, clears logged mistake if clean) |
| **41** | W2 L9 | Counter Station | **Rotary Phone Takeout & Packaging Table** | `STATION_UNLOCK_SHIFTS.phoneOrders = 41`; `+1–2` solo To-Go orders/shift (`35%` W5 / `65%` W3); `10.0s` ring drains seated guests `−1♥`; `1.6s` wrap |
| **65** | W3 L1 | Booth Color & Upgrades | **Yellow (`GOLD`)** + **Drink Cooler CD Upgrade** | 3rd chair/outfit color unlocked; unlocks Drink Cooler in-level cooldown tiers (`-25%` / `-45%` CD) |
| **70** | W3 L6 | Support Station | **Host Podium** | `STATION_UNLOCK_SHIFTS.podium = 70`; `7.0s` use, `28.0s` recharge; `+1♥` & **`10.0s` patience freeze** for waiting parties |
| **97** | W4 L1 | Table, Guest, Hazard & Upgrades | **6-Seat Tables** + **Businessmen** + **4-Wire Breakers** + **Podium CD Upgrade** | `[2,2,4,6]` (`14` seats, 5–6p parties); Businessmen `+25%` Tips; 4 wire pairs (`W4–W7`); unlocks Host Podium in-level cooldown tiers (`-25%` / `-45%` CD) |
| **103** | W4 L7 | Guest | **Business Women (`BUSINESS_WOMAN`)** | Fast read/eat (`0.58×`) with `1.1×` faster patience drain |
| **105** | W4 L9 | Support Station | **Acoustic Vinyl Player** | `STATION_UNLOCK_SHIFTS.vinylPlayer = 105`; `2` uses/shift, `12.0s` active, `28.0s` cooldown; blocks phone noise & slows drain (`0.75×`) |
| **129** | W5 L1 | Service Loop, Color, Guest & Upgrades | **Dessert Stand** + **Purple (`PLUM`)** + **Tourists** + **Vinyl CD Upgrade** | `STATION_UNLOCK_SHIFTS.dessertStand = 129`; 4th color; Tourists (`+10%` Tips); unlocks Vinyl Player in-level cooldown tiers (`-25%` / `-45%` CD) |
| **137** | W5 L9 | Guest | **Artists (`ARTIST`)** | `+5%` Tips; earns seat-match rewards on a **different locked chair color OR an empty chair** |
| **145** | W5 L17 | Helper NPC | **Bistro Stylist NPC** | `STYLIST_UNLOCK_SHIFT = 145`; up to `tableCount` uses/shift (`12.0s` setup, `12.0s` respawn, spaced toward `shiftLength − 30s`); dresses empty plain tables in **W1–W12 cloth & centerpiece** (`0.75×` drain) |
| **161** | W6 L1 | Guest & Upgrades | **Couples (`COUPLE`, 2p)** + **Full In-Level Upgrade Suite** | `+10%` Tips (`1.25×` plain vs `0.75×` candle tables); all 6 in-level upgrade families active (`W6+`) |
| **173** | W6 L13 | Service Loop | **Savory Tapas Stand** | `STATION_UNLOCK_SHIFTS.tapasStand = 173`; `24%` of seated guests crave pre-meal Tapas (`2.2s`; pauses drain, `+1♥` & bonus tips) |
| **193** | W7 L1 | Booth Color | **Green (`GREEN`)** | 5th and final chair/outfit color unlocked |
| **225** | W8 L1 | Hazard Escalation | **Breaker Box: 4 → 5 Wire Pairs** | `getWirePairCountForLevel` scales to maximum 5 wire pairs (`W8–W12`) |
| **258–288** | W9 L2–32 | World-Exclusive Seating | **Night-Market Spice Counter Bar** (`EXPANDED` room) | Unified 6-stool copper-and-cedar counter (`barSeatIndex: 0..5`) seating **any combination totaling `≤ 6`** left-to-right, back-facing sprites, `0.75×` quick bus (`1.125s`), per-stool streaks |
| **322–352** | W11 L2–32 | World-Exclusive Seating | **Scenic Edge Seats** (La Concha Harbor View) | Back-row harbor tables (`isScenic`) grant **Tourists, Couples & Critics** `+1♥` on seating & `+18%` tips (Tourists auto-skip photos); **Writers & Nerds** indoors (`seatZone: 'INDOOR'`) gain `0.85×` drain |
| **323–352** | W11 L3–32 | World-Exclusive Layout | **Indoor Lounge + Exterior Sidewalk Patio** (`EXPANDED` room) | Glass conservatory (`y = 295`, 4 archways) splits 3 Scenic Patio tables (`y = 146`) from 5–6 Indoor tables (`y = 422, 622`); weather cycles `CLEAR` / `SUNBURST` (`+25%` patio tips) / `RAIN` (`1.45×` uncovered drain); **3D Brass Awning Crank** (`18.0s` cover, `8.0s` CD) |
| **354–384** | W12 L2–32 | World-Exclusive Seating | **Imperial Plush Lounge Booths** (`EXPANDED` room) | `2` (`L2–16`) or `3` (`L17–32`) back-row `colorLocked` velvet banquettes (`0.70×` drain, `+20%` tips, `2.0×` bus duration) |
| **377–384** | W12 L25–32 | Max Floor Cap | **48-Seat Imperial Floor** | All 8 slots reach `[6,6,6,6,6,6,6,6]` (3 back-row `6p` Plush Booths + 5×`6p` tables) |

### 1.3 Intra-World Decoration Cadence (`DECOR_UPGRADE_BEATS`)
Every 32-shift world repeats the exact same 5-beat visual progression (`levelInWorld = 1..32` in `floorUpgradeVisualFlags.ts` & `shiftTableLayouts.ts`):
- **Shift `x1` (World Opener):** Full World Theme swap — wall/wainscoting palette, window silhouette, sky gradient, flower boxes, corner planter plant/pot style, base dining floor pattern, host carpet silhouette, kitchen tiles, awning & pass counter colors.
- **Shift `x6` (`isCarpetUpgraded`):** **Host Carpet Upgrade** — adds stitched/accent border trim and world-specific medallions at the 6 waiting-queue slots.
- **Shift `x11` (`isFurnitureUpgraded`):** **World-Specific Table & Chair Shapes** — upgrades every dining table rim/apron/silhouette and chair backrest/legs into a distinct design tailored to Worlds 1–12.
- **Shift `x17` (`isDecorUpgraded` + `shouldPreColorSeats`):** **Walls, Windows & Planters Upgrade + Pre-Colored Chairs** — adds brass window canopy rail + world-specific window ornament, bronze sconce backplates & wider halos, accented wall plates, ornate pot trims, and activates pre-colored chairs (`x17–x32`).
- **Shift `x23` (`isFloorUpgraded`):** **Dining Floor Upgrade + Centerpiece Carpet** — upgrades the base dining floor tiles/planks into an ornate floor pattern AND reveals a world-unique centerpiece rug under the central tables.

### 1.4 World Visual Themes & Component Reuse Map
| World | Theme Name | Window SVG Style | Corner Plant SVG | Host Carpet Silhouette (+ `x6` Upgrade) | Dining Floor (`x1` Base → `x23` Upgraded + Center Rug) |
|:---:|---|---|---|---|---|
| **W1** | Terracotta Morning Café | `café` (shuttered rectangle) | `bush` | Pill kilim runner w/ corner tassels (+ gold diamond medallions) | Amber checkerboard → Diamond tiles + Jute/terracotta oval medallion rug |
| **W2** | Patio Andaluz Courtyard | `arched` (Moorish arch + whitewashed stucco & azulejo dado, terracotta barrel-tile eaves, `x17` azulejo fountain, bougainvillea, hanging blue pots & Seville orange trees, `2-18+` whitewashed iron-railed courtyard loft) | `olive` + `naranjos` (`x17`) | Scalloped Moorish arch-lobe (+ cobalt/gold azulejo trim & medallions at `x6`) | Terracotta courtyard pavers → Azulejo cabochon terracotta + Central cobalt-and-saffron azulejo mosaic frame (`x23`) |
| **W3** | Madrid Clockwork Brasserie | `clockwork` (animated brass astronomical clock w/ counter-rotating gears, emerald velvet drapes, mahogany beams, amber Edison pendants & brass sconces) | `topiary` | Stepped Art-Deco octagon w/ brass stair rods (+ compass medallions) | PBR herringbone oak parquet w/ brass inlay → Chevron parquet + Crimson/gold octagonal carpet |
| **W4** | Barcelona Market Velvet | `stained` (Catalan wrought-iron arches, backlit jewel-toned stained-glass fan transoms, overhead Valencia orange & herb garlands w/ market lanterns, velvet valances & ceramic wall platters) | `citrus` | Linked petal-cloud velvet (+ cream trim & 4-petal flowers) | PBR Catalan rose/cream hydraulic mosaic tiles → Scalloped fan tiles + Orchid/gold circular velvet rug |
| **W5** | Coastal Cantina Express | `porthole` (whitewashed coastal arches w/ cobalt-and-white striped awnings, driftwood pergola beams, brass ship portholes, draped hemp rope swags w/ glass buoys & lanterns) | `palm` + bougainvillea | Coiled hemp-rope oval mat (+ coastal wave stripes) | PBR sun-bleached weathered driftwood planks → Diagonal deck planks + Striped dhurrie compass rug |
| **W6** | Downtown Studio & Tapas | `loft` (matte-black steel factory-atelier grid windows, overhead black-steel mezzanine trusses w/ spun-copper dome pendants, exposed warm red-brick walls w/ framed mid-century Spanish art gallery) | `monstera` | Asymmetric chamfered bouclé, no fringe (+ gold/teal pill inlays) | PBR warm polished terrazzo/concrete slabs w/ brass expansion strips → Staggered warm concrete slabs w/ brass joints & mineral flecks + Mid-century kidney rug |
| **W7** | Botanical Invernadero | `greenhouse` (expansive Victorian glass conservatory w/ deep forest-emerald wainscoting, angled skylight eaves, 3 transparent Blender-crafted arched windows looking onto a single panoramic garden backdrop, wall-floor contact AO, antique brass lantern sconces, copper-pot COCINA rack, framed botanical plates, & outer-bay fountain/bench) | `hibiscus` + hanging fern baskets | Cream & sage hand-painted botanical ceramic tile runner (+ gold floral rosettes at `x6`) | PBR pale limestone pavers + cream/sage botanical ceramic kitchen tiles → Painterly mossy terracotta courtyard pavers + alpha-masked circular woven botanical tapestry rug + fairy-light garlands |
| **W8** | Gran Gala Rooftop Bistro | `starry` (crescent & stars) | `bonsai` | Baroque scroll w/ brass corner orbs (+ 4-point gala stars) | Cream/gold marble diamonds → Gold-starred gala tiles + Crimson/bullion banquet rug |
| **W9** | Amber Night-Market Plaza | `clockwork` *(reuses W3 silhouette)* | `citrus` *(reuses W4 silhouette)* | Scalloped lantern-arch runner (+ circular lantern rings) | Rounded cobblestones → Amber diamond lantern plaza tiles + Amber oval rug |
| **W10** | Sierra Timber Chalet | `arched` *(reuses W2 silhouette)* | `olive` *(reuses W2 silhouette)* | Sierra pine rounded runner (+ cream diamond medallions) | Staggered timber planks → Wood square parquet + Emerald/gold chalet rectangular rug |
| **W11** | San Sebastián Harbor Terrace | `porthole` *(reuses W5 silhouette)* | `palm` *(reuses W5 silhouette)* | Stadium-pill harbor runner (+ harbor wave ripples) | Pale slate terrazzo → Diamond compass tiles + Indigo oval rug |
| **W12** | Gran Plaza Real Salón | `starry` *(reuses W8 silhouette)* | `bonsai` *(reuses W8 silhouette)* | Baroque scroll w/ brass corner orbs *(reuses W8 silhouette)* (+ gala stars) | Cream/tan plaza diamonds → Gold-bordered imperial star tiles + Plum/gold banquet rug |

### 1.5 Supporting Mechanics: Shop Upgrades & Difficulty Profiles
- **5 Bistro Shop Upgrades (`bistroUpgrades.ts`, Lv.1 → Lv.5):**
  - `espresso_pass` (Chef Cook Time): `4.5s → 4.0s → 3.6s → 2.0s → 1.4s` (Costs: `0 / 120 / 260 / 520 / 920`)
  - `velvet_cushions` (Heart Timer Offset): `-1.5s → -0.75s → ±0s → +5.0s → +7.5s` (Costs: `0 / 140 / 300 / 580 / 980`)
  - `drink_cooler` (Cooler Refresh & Unlock): `24s (W2+) → 22s (W2+) → 20s (W2+) → 11s (Shift 1+) → 8s (Shift 1+)` (Costs: `0 / 110 / 240 / 480 / 840`); always grants `+1♥` & `10.0s` patience freeze
  - `bus_cart` (Guest Dine Time & Bus Bonus): `7.5s → 7.1s → 6.75s → 4.2s (+10 pts) → 3.3s (+16 pts)` (Costs: `0 / 130 / 280 / 540 / 900`)
  - `tip_jar` (Tip Multiplier): `0.85× → 0.92× → 1.0× → 1.3× → 1.5×` (Costs: `0 / 150 / 320 / 620 / 1080`)
- **Difficulty Multipliers (`difficultyProfiles.ts`, `1★` / `2★` / `3★`):**
  - Shift Weight Budget: `1.0× / 1.35× / 1.7×` of `getBaseShiftWeight(level)` (`18..54` across Shifts `1..384`).
  - Heart Loss Base Interval: `20s / 18s / 16s` (`23s / 21s / 19s` on `Message` shifts; `21s / 19s / 17s` on `Review` shifts), floored at `5s` after Cushion offsets.
  - Spawn Cadence Scaling (`spawnPacing.ts`): `1★ = 1.18×`, `2★ = max(5400, 1.06×)`, `3★ = max(4900, 0.96×)` of `baseSpawnIntervalMs` blended with Lv.1 throughput floor (`estimatedPeakQueue <= 5` across all `1,152` shift configs).
  - Score Thresholds (`difficultyProfiles.ts`): `goalScore = floor(round(approxTables * 260) / 6)`, `expertScore = floor(round(approxTables * 260) / 6) * 3` (balanced around tripled in-level upgrade costs & locked tables).

---

## 2. All 384 Levels (12 Worlds × 32 Shifts) — Gameplay & Decoration Breakdown

> **Columns:** `Base Wt / Spawn` shows `getBaseShiftWeight(level)` (1★ weight budget; scales `1.35×` at 2★ and `1.7×` at 3★) and `baseSpawnIntervalMs`.

### World 1: Opening Day at the Café *(Unlock: 0★ · Shifts 1–32 · Scale: 3→6 tbl · Spawn: 7800→5500ms)*
| Lv (In W) | Act | Type & Title | Floor Layout & Seats | Base Wt / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|:---:|---|---|---:|---|---|
| **1** (L1) | 1 | **Vocab** · First Hellos & Drinks | `[2,2,2]` (3 tbl, 6 seats) | 18 · 7800ms | **Color-Match Seating** (`CORAL` Red, `TEAL` Blue); **Regulars (`REGULAR`)**; 3-table starter floor (no 3s diff preview) | **W1 Base Theme:** Terracotta café walls, shuttered `café` windows w/ flower boxes, `bush` planters, amber checkerboard floor, kilim host runner w/ tassels |
| **2** (L2) | 1 | **Vocab** · Morning Bakery & Dairy | `[2,2,2]` (3 tbl, 6 seats) | 18 · 7600ms | **3s Floor Diff Preview** debuts (`Lv > 1`, skipped on World Openers `x1`) | — |
| **3** (L3) | 1 | **Grammar** · "The" on the Menu | `[2,2,2]` (3 tbl, 6 seats) | 18 · 7400ms | — | — |
| **4** (L4) | 1 | **Vocab** · Fresh Fruit Basket | `[2,2,2,4]` (4 tbl, 10 seats) | 18 · 7200ms | **First 4-Seat Table** (`[2,2,2,4]`, 10 seats; enables 3–4p parties) | — |
| **5** (L5) | 1 | **Vocab** · Garden Vegetables & Pantry | `[2,2,2,4]` (4 tbl, 10 seats) | 18 · 7100ms | — | — |
| **6** (L6) | 1 | **Grammar** · "A" & Plurals | `[2,2,2,4]` (4 tbl, 10 seats) | 18 · 6900ms | **Café Writers (`WRITER`)** (`1.45×` read/eat, `0.8×` drain, forced typed `CLOZE`) | **Host Carpet Upgrade (`x6`):** Gold dashed inner border & diamond medallions along queue slots |
| **7** (L7) | 1 | **Vocab** · Tableware & Counter Service | `[2,2,2,4]` (4 tbl, 10 seats) | 18 · 6800ms | — | — |
| **8** (L8) | 1 | **Review** · Act 1 Pantry Recall | `[2,2,2,4]` (4 tbl, 10 seats) | 20 · 6800ms | **First SRS `Review` Shift** (`x8`: 50/50 Act 1 recall) | — |
| **9** (L9) | 2 | **Vocab** · Bistro Mains & Seafood | `[2,2,2,4,2]` (5 tbl, 12 seats) | 19 · 6700ms | — | — |
| **10** (L10) | 2 | **Vocab** · Flavors & Textures | `[2,2,2,4,2]` (5 tbl, 12 seats) | 19 · 6600ms | — | — |
| **11** (L11) | 2 | **Grammar** · Matching Adjectives | `[2,2,2,4,2]` (5 tbl, 12 seats) | 19 · 6500ms | — | **Furniture Upgrade (`x11`):** Turned-stud bistro tables + spindle-arch chairs |
| **12** (L12) | 2 | **Message** · Napkin Note: Breakfast Order | `[2,2,2,4,2]` (5 tbl, 12 seats) | 23 · 6700ms | **First `Message` Shift Mode** (3-blank notes, calmer `23/21/19s` heart timer) | — |
| **13** (L13) | 2 | **Vocab** · Sizes, Shapes & Quality | `[2,2,2,4,2]` (5 tbl, 12 seats) | 19 · 6500ms | — | — |
| **14** (L14) | 2 | **Vocab** · Warm Welcomes & Courtesy | `[2,2,2,4,2]` (5 tbl, 12 seats) | 19 · 6500ms | **Old Men (`OLD_MAN`)** (`1.45×` read/eat, `0.8×` drain) | — |
| **15** (L15) | 2 | **Review** · Mid-World Prep Recall | `[2,2,2,4,2]` (5 tbl, 12 seats) | 21 · 6400ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **16** (L16) | 2 | **Boss** · Mid-World Boss: Brunch Rush | `[2,2,2,4,2]` (5 tbl, 12 seats) | 23 · 6100ms | **First Mid-World `Boss`** (`x16`, `+4` base weight) | — |
| **17** (L17) | 3 | **Vocab** · Portions, Pairs & Counts | `[2,2,4,4,2]` (5 tbl, 14 seats) | 19 · 6400ms | **Pre-Colored Chairs (`levelInWorld >= 17`)** | **Walls, Windows & Planters (`x17`):** Brass canopy + window balcony rails; sconce backplates & wider halos; accented wall plates; ornate pot collar + **Pre-Colored Chairs (`x17+`)** |
| **18** (L18) | 3 | **Grammar** · Who Is Talking? | `[2,2,4,4,2]` (5 tbl, 14 seats) | 19 · 6300ms | — | — |
| **19** (L19) | 3 | **Vocab** · Everyday Objects & Essentials | `[2,2,4,4,2]` (5 tbl, 14 seats) | 19 · 6300ms | — | — |
| **20** (L20) | 3 | **Vocab** · Core Traits & Descriptions | `[2,2,4,4,2]` (5 tbl, 14 seats) | 19 · 6200ms | — | — |
| **21** (L21) | 3 | **Grammar** · Who We Are (Ser) | `[2,2,4,4,2]` (5 tbl, 14 seats) | 19 · 6200ms | — | — |
| **22** (L22) | 3 | **Message** · Bistro Greeting Card | `[2,2,4,4,2]` (5 tbl, 14 seats) | 23 · 6400ms | `Message` mode (3-blank notes) | — |
| **23** (L23) | 3 | **Vocab** · First Kitchen & Everyday Verbs | `[2,2,4,4,2]` (5 tbl, 14 seats) | 19 · 6200ms | — | **Dining Floor + Center Rug (`x23`):** Amber checkerboard → warm diamond tiles + central jute & terracotta medallion oval rug |
| **24** (L24) | 3 | **Review** · Café Counter Recall | `[2,2,4,4,2]` (5 tbl, 14 seats) | 22 · 6200ms | **First Global Recall (`x24`)**: SRS Global Recall (`70/30` all prior / current) | — |
| **25** (L25) | 4 | **Vocab** · Herbs, Oils & Seasonings | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 20 · 6100ms | — | — |
| **26** (L26) | 4 | **Vocab** · Feelings, States & Energy | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 20 · 6100ms | — | — |
| **27** (L27) | 4 | **Grammar** · Hungry, Thirsty & Hurried | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 20 · 6000ms | — | — |
| **28** (L28) | 4 | **Vocab** · Universal Everyday Expressions | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 20 · 6000ms | — | — |
| **29** (L29) | 4 | **Message** · Opening Day Guestbook | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 23 · 6200ms | `Message` mode (3-blank notes) | — |
| **30** (L30) | 4 | **Review** · World 1 SRS Gauntlet | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 22 · 6000ms | **First World SRS Gauntlet (`x30`)**: SRS Global Recall (`70/30` all prior / current) | — |
| **31** (L31) | 4 | **Rush** · Opening Week Rush Hour | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 25 · 5700ms | **First `Rush` Shift Mode** (`x31`, `+5` base weight) | — |
| **32** (L32) | 4 | **Boss** · Café Grand Opening Boss | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 28 · 5500ms | **First World Finale `Boss`** (`x32`, `+8` base weight) | — |

### World 2: People, Family & Neighborhood *(Unlock: 44★ · Shifts 33–64 · Scale: 4→7 tbl · Spawn: 6400→5200ms)*
| Lv (In W) | Act | Type & Title | Floor Layout & Seats | Base Wt / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|:---:|---|---|---:|---|---|
| **33** (L1) | 1 | **Vocab** · Extended Family Circle | `[2,2,2,4]` (4 tbl, 10 seats) | 20 · 6400ms | **Chilled Drink Cooler** (`24s` base refresh, `+1♥` & **`10.0s` patience freeze**); floor reset to 4 tbl | **W2 Base Theme:** Andaluz courtyard palette, `arched` shuttered windows, `olive` tree planters, sandstone pavers, scalloped Moorish arch-lobe runner |
| **34** (L2) | 1 | **Vocab** · Friends, Neighbors & Guests | `[2,2,2,4]` (4 tbl, 10 seats) | 20 · 6300ms | — | — |
| **35** (L3) | 1 | **Grammar** · Where & How (Estar) | `[2,2,2,4]` (4 tbl, 10 seats) | 20 · 6200ms | **Nerds (`NERD`)** (`1.45×` read/eat, `0.8×` drain, **`−2♥` unanswered phone noise**) | — |
| **36** (L4) | 1 | **Vocab** · Rooms & Corners of Home | `[2,2,4,4]` (4 tbl, 12 seats) | 20 · 6200ms | — | — |
| **37** (L5) | 1 | **Vocab** · Furniture & Cozy Spaces | `[2,2,4,4]` (4 tbl, 12 seats) | 20 · 6100ms | **Breaker Box Power Outages (3 wire pairs)** (`STATION_UNLOCK_SHIFTS.electricityPanel`) | — |
| **38** (L6) | 1 | **Grammar** · What Is Inside? (Hay) | `[2,2,4,4]` (4 tbl, 12 seats) | 21 · 6100ms | **Food Critic (`CRITIC`)** (1p VIP, `2.0×` Tips, wrong `−1♥`, prioritizes **"I don't know"** reveals) | **Host Carpet Upgrade (`x6`):** Cream arch-lobe border & cobalt/amber star medallions |
| **39** (L7) | 1 | **Vocab** · Kitchen & Bath Appliances | `[2,2,4,4]` (4 tbl, 12 seats) | 21 · 6000ms | — | — |
| **40** (L8) | 1 | **Review** · Home & Family Recall | `[2,2,4,4]` (4 tbl, 12 seats) | 23 · 6100ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **41** (L9) | 2 | **Vocab** · Corner Shops & Town Square | `[2,2,4,4,2]` (5 tbl, 14 seats) | 21 · 6000ms | **Rotary Phone Takeout & Packaging Table** (`+1–2` solo To-Go/shift; `10.0s` ring `−1♥`) | — |
| **42** (L10) | 2 | **Vocab** · Streets, Buildings & Pets | `[2,2,4,4,2]` (5 tbl, 14 seats) | 21 · 6000ms | — | — |
| **43** (L11) | 2 | **Grammar** · My, Your & Our | `[2,2,4,4,2]` (5 tbl, 14 seats) | 21 · 5900ms | — | **Furniture Upgrade (`x11`):** Chamfered Moorish tables w/ azulejo inlays + keyhole-arch iron chairs |
| **44** (L12) | 2 | **Message** · Napkin Note: Welcome to Town | `[2,2,4,4,2]` (5 tbl, 14 seats) | 24 · 6100ms | `Message` mode (3-blank notes) | — |
| **45** (L13) | 2 | **Vocab** · Character & Personality | `[2,2,4,4,2]` (5 tbl, 14 seats) | 21 · 5900ms | — | — |
| **46** (L14) | 2 | **Vocab** · Appearance & Home Atmosphere | `[2,2,4,4,2]` (5 tbl, 14 seats) | 21 · 5900ms | — | — |
| **47** (L15) | 2 | **Review** · Mid-World Neighborhood Recall | `[2,2,4,4,2]` (5 tbl, 14 seats) | 23 · 5900ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **48** (L16) | 2 | **Boss** · Mid-World Boss: Block Party | `[2,2,4,4,2]` (5 tbl, 14 seats) | 25 · 5700ms | Mid-World `Boss` (`+4` base weight) | — |
| **49** (L17) | 3 | **Vocab** · Home & Social -ar Verbs I | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 21 · 5900ms | — | **Walls, Windows & Planters (`x17`):** Brass canopy + arched balcony rails; sconce backplates/halos; accented plates; glazed cobalt pot rim + **Pre-Colored Chairs (`x17+`)** |
| **50** (L18) | 3 | **Grammar** · Present Tense (-ar) | `[2,2,4,4,2,4]` (6 tbl, 18 seats; 3 upper gallery + 3 courtyard) | 21 · 5800ms | **Multi-Level Courtyard Gallery (`2-18..2-32`)** with dual Andalusian staircases | **Patio Andaluz Courtyard Loft (`2-18..2-32`):** Whitewashed 2-story courtyard walls w/ arched shuttered windows, wrap-around corner mezzanine gallery (`elevationY=108`) w/ timber railings & corner planters, plus dual accessible staircases |
| **51** (L19) | 3 | **Vocab** · Everyday -ar Verbs II | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 21 · 5800ms | — | — |
| **52** (L20) | 3 | **Vocab** · Essential -er & -ir Verbs | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 21 · 5800ms | — | — |
| **53** (L21) | 3 | **Grammar** · Present Tense (-er / -ir) | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 22 · 5700ms | — | — |
| **54** (L22) | 3 | **Message** · Family Dinner & Chores Note | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 24 · 5900ms | `Message` mode (3-blank notes) | — |
| **55** (L23) | 3 | **Vocab** · Household Tools & Supplies | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 22 · 5700ms | — | **Dining Floor + Center Rug (`x23`):** Sandstone pavers → blue Azulejo courtyard tilework + recessed cobalt/sandstone mosaic center carpet |
| **56** (L24) | 3 | **Review** · Global Recall: W1–W2 Mix | `[2,2,4,4,2,4]` (6 tbl, 18 seats) | 24 · 5800ms | SRS Global Recall (`70/30` all prior / current) | — |
| **57** (L25) | 4 | **Vocab** · Local Professions & Helpers | `[2,2,4,4,2,4,2]` (7 tbl, 20 seats) | 22 · 5700ms | — | — |
| **58** (L26) | 4 | **Vocab** · Places & Asking Around Town | `[2,2,4,4,2,4,2]` (7 tbl, 20 seats) | 22 · 5600ms | — | — |
| **59** (L27) | 4 | **Grammar** · Asking Everything! | `[2,2,4,4,2,4,2]` (7 tbl, 20 seats) | 22 · 5600ms | — | — |
| **60** (L28) | 4 | **Vocab** · Everyday Life & Home Glue | `[2,2,4,4,2,4,2]` (7 tbl, 20 seats) | 22 · 5600ms | — | — |
| **61** (L29) | 4 | **Message** · Moving Day Neighbor Chat | `[2,2,4,4,2,4,2]` (7 tbl, 20 seats) | 25 · 5800ms | `Message` mode (3-blank notes) | — |
| **62** (L30) | 4 | **Review** · World 2 SRS Gauntlet | `[2,2,4,4,2,4,2]` (7 tbl, 20 seats) | 24 · 5600ms | SRS Global Recall (`70/30` all prior / current) | — |
| **63** (L31) | 4 | **Rush** · Neighborhood Lunch Rush | `[2,2,4,4,2,4,2]` (7 tbl, 20 seats) | 27 · 5400ms | `Rush` mode (`+5` base weight) | — |
| **64** (L32) | 4 | **Boss** · Neighborhood Host Boss | `[2,2,4,4,2,4,2]` (7 tbl, 20 seats) | 30 · 5200ms | World Finale `Boss` (`+8` base weight) | — |

### World 3: Daily Routine, Time & Market *(Unlock: 88★ · Shifts 65–96 · Scale: 4→8 tbl · Spawn: 6100→5000ms)*
| Lv (In W) | Act | Type & Title | Floor Layout & Seats | Base Wt / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|:---:|---|---|---:|---|---|
| **65** (L1) | 1 | **Vocab** · Morning Self-Care Verbs | `[2,2,4,4]` (4 tbl, 12 seats) | 22 · 6100ms | **3rd Booth Color: Yellow (`GOLD`)**; floor reset to 4 tbl (12 seats) | **W3 Base Theme (PBR):** Emerald damask & mahogany paneling, animated brass astronomical clock & counter-rotating gears, emerald velvet drapes, amber Edison pendants, herringbone oak parquet w/ brass inlay, Art-Deco octagonal runner |
| **66** (L2) | 1 | **Vocab** · Vanity, Pajamas & Alarm | `[2,2,4,4]` (4 tbl, 12 seats) | 22 · 6000ms | — | — |
| **67** (L3) | 1 | **Grammar** · Morning & Night Reflexives | `[2,2,4,4]` (4 tbl, 12 seats) | 22 · 5900ms | — | — |
| **68** (L4) | 1 | **Vocab** · Clocks, Shifts & Time Units | `[2,2,4,4,4]` (5 tbl, 16 seats) | 23 · 5900ms | — | — |
| **69** (L5) | 1 | **Vocab** · Habits, Frequency & Rules | `[2,2,4,4,4]` (5 tbl, 16 seats) | 23 · 5800ms | — | — |
| **70** (L6) | 1 | **Grammar** · Have To & House Rules | `[2,2,4,4,4]` (5 tbl, 16 seats) | 23 · 5800ms | **Host Podium** (`7.0s` use, `28.0s` recharge; `+1♥` & **`10.0s` freeze** for waiting line) | **Host Carpet Upgrade (`x6`):** Gold inner rectangle & clockwork compass-wheel medallions |
| **71** (L7) | 1 | **Vocab** · Market Aisles & Deals | `[2,2,4,4,4]` (5 tbl, 16 seats) | 23 · 5800ms | — | — |
| **72** (L8) | 1 | **Review** · Routine & Schedule Recall | `[2,2,4,4,4]` (5 tbl, 16 seats) | 25 · 5800ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **73** (L9) | 2 | **Vocab** · Money, Wallets & Budgets | `[2,2,4,4,4,2]` (6 tbl, 18 seats) | 23 · 5700ms | — | — |
| **74** (L10) | 2 | **Vocab** · Buying, Spending & Choosing | `[2,2,4,4,4,2]` (6 tbl, 18 seats) | 23 · 5700ms | — | — |
| **75** (L11) | 2 | **Grammar** · Wanting & Preferring (e→ie) | `[2,2,4,4,4,2]` (6 tbl, 18 seats) | 23 · 5600ms | — | **Furniture Upgrade (`x11`):** Chamfered brass-riveted tables + clockwork medallion chairs |
| **76** (L12) | 2 | **Message** · Daily Schedule & Market List | `[2,2,4,4,4,2]` (6 tbl, 18 seats) | 26 · 5800ms | `Message` mode (3-blank notes) | — |
| **77** (L13) | 2 | **Vocab** · Wardrobes & Everyday Wear | `[2,2,4,4,4,2]` (6 tbl, 18 seats) | 23 · 5700ms | — | — |
| **78** (L14) | 2 | **Vocab** · Shoes, Accessories & Fabrics | `[2,2,4,4,4,2]` (6 tbl, 18 seats) | 23 · 5600ms | — | — |
| **79** (L15) | 2 | **Review** · Mid-World Market Recall | `[2,2,4,4,4,2]` (6 tbl, 18 seats) | 25 · 5700ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **80** (L16) | 2 | **Boss** · Mid-World Boss: Market Day | `[2,2,4,4,4,2]` (6 tbl, 18 seats) | 27 · 5500ms | Mid-World `Boss` (`+4` base weight) | — |
| **81** (L17) | 3 | **Vocab** · Style, Fit & Price Tags | `[2,2,4,4,4,2,2]` (7 tbl, 20 seats) | 23 · 5600ms | — | **Walls, Windows & Planters (`x17`):** Brass canopy + trailing vines/berries; sconce backplates/halos; accented plates; ornate topiary pot + **Pre-Colored Chairs (`x17+`)** |
| **82** (L18) | 3 | **Grammar** · Can, Return & Cost (o→ue) | `[2,2,4,4,4,2,2]` (7 tbl, 20 seats) | 23 · 5500ms | — | — |
| **83** (L19) | 3 | **Vocab** · Tastes, Reads & Free Time | `[2,2,4,4,4,2,2]` (7 tbl, 20 seats) | 24 · 5600ms | — | — |
| **84** (L20) | 3 | **Vocab** · Shades, Patterns & Materials | `[2,2,4,4,4,2,2]` (7 tbl, 20 seats) | 24 · 5600ms | — | — |
| **85** (L21) | 3 | **Grammar** · Likes & Dislikes (Gustar) | `[2,2,4,4,4,2,2]` (7 tbl, 20 seats) | 24 · 5500ms | — | — |
| **86** (L22) | 3 | **Message** · Boutique Fitting & Gift Note | `[2,2,4,4,4,2,2]` (7 tbl, 20 seats) | 26 · 5700ms | `Message` mode (3-blank notes) | — |
| **87** (L23) | 3 | **Vocab** · Planning & Everyday Action Verbs | `[2,2,4,4,4,2,2]` (7 tbl, 20 seats) | 24 · 5500ms | — | **Dining Floor + Center Rug (`x23`):** Oak planks → chevron parquet w/ brass rivets + crimson/gold octagonal centerpiece carpet |
| **88** (L24) | 3 | **Review** · Global Recall: W1–W3 Mix | `[2,2,4,4,4,2,2]` (7 tbl, 20 seats) | 26 · 5600ms | SRS Global Recall (`70/30` all prior / current) | — |
| **89** (L25) | 4 | **Vocab** · Amounts, Limits & Contrast | `[2,2,4,4,4,2,2,4]` (8 tbl, 24 seats) | 24 · 5500ms | — | — |
| **90** (L26) | 4 | **Vocab** · Booking, Signing & Feedback Verbs | `[2,2,4,4,4,2,2,4]` (8 tbl, 24 seats) | 24 · 5500ms | — | — |
| **91** (L27) | 4 | **Grammar** · Pointing This & That | `[2,2,4,4,4,2,2,4]` (8 tbl, 24 seats) | 24 · 5400ms | — | — |
| **92** (L28) | 4 | **Vocab** · Market & Schedule Phrases | `[2,2,4,4,4,2,2,4]` (8 tbl, 24 seats) | 24 · 5400ms | — | — |
| **93** (L29) | 4 | **Message** · Weekend Market & Routine Recap | `[2,2,4,4,4,2,2,4]` (8 tbl, 24 seats) | 26 · 5600ms | `Message` mode (3-blank notes) | — |
| **94** (L30) | 4 | **Review** · World 3 SRS Gauntlet | `[2,2,4,4,4,2,2,4]` (8 tbl, 24 seats) | 26 · 5400ms | SRS Global Recall (`70/30` all prior / current) | — |
| **95** (L31) | 4 | **Rush** · Clockwork Market Rush | `[2,2,4,4,4,2,2,4]` (8 tbl, 24 seats) | 29 · 5200ms | `Rush` mode (`+5` base weight) | — |
| **96** (L32) | 4 | **Boss** · Routine & Market Boss | `[2,2,4,4,4,2,2,4]` (8 tbl, 24 seats) | 32 · 5000ms | World Finale `Boss` (`+8` base weight) | — |

### World 4: Out & About in the City *(Unlock: 132★ · Shifts 97–128 · Scale: 4→8 tbl · Spawn: 5900→5000ms)*
| Lv (In W) | Act | Type & Title | Floor Layout & Seats | Base Wt / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|:---:|---|---|---:|---|---|
| **97** (L1) | 1 | **Vocab** · City Streets & Transit | `[2,2,4,6]` (4 tbl, 14 seats) | 25 · 5900ms | **First 6-Seat Table** (`[2,2,4,6]`, 5–6p parties); **Businessmen (`BUSINESSMAN`)** (`+25%` Tips, wrong `−1♥`); **Breaker Box: 3 → 4 Wire Pairs** | **W4 Base Theme (PBR):** Plum plaster & Modernisme wrought-iron arches, backlit stained-glass fan transoms, overhead citrus/herb garlands & market lanterns, Catalan ceramic platters, rose/cream hydraulic tiles, petal-cloud velvet runner |
| **98** (L2) | 1 | **Vocab** · Airports & Boarding Gates | `[2,2,4,6]` (4 tbl, 14 seats) | 25 · 5850ms | — | — |
| **99** (L3) | 1 | **Grammar** · Going to & From (al / del) | `[2,2,4,6]` (4 tbl, 14 seats) | 25 · 5800ms | — | — |
| **100** (L4) | 1 | **Vocab** · Hotels & Reservations | `[2,2,4,6,4]` (5 tbl, 18 seats) | 25 · 5800ms | — | — |
| **101** (L5) | 1 | **Vocab** · Maps & Urban Landmarks | `[2,2,4,6,4]` (5 tbl, 18 seats) | 25 · 5750ms | — | — |
| **102** (L6) | 1 | **Grammar** · Go, Do & Come (Irregulars) | `[2,2,4,6,4]` (5 tbl, 18 seats) | 25 · 5700ms | — | **Host Carpet Upgrade (`x6`):** Cream dashed contour & 4-petal flower medallions |
| **103** (L7) | 1 | **Vocab** · Commuting & City Motion | `[2,2,4,6,4]` (5 tbl, 18 seats) | 25 · 5700ms | **Business Women (`BUSINESS_WOMAN`)** (`0.58×` read/eat, `1.1×` drain) | — |
| **104** (L8) | 1 | **Review** · Act 1 Transit SRS Review | `[2,2,4,6,4]` (5 tbl, 18 seats) | 27 · 5700ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **105** (L9) | 2 | **Vocab** · Weather & Daily Forecasts | `[2,2,4,6,4,4]` (6 tbl, 22 seats) | 25 · 5700ms | **Acoustic Vinyl Player** (`2` uses/shift, `12.0s` active, `28.0s` cooldown; blocks phone noise & `0.75×` drain) | — |
| **106** (L10) | 2 | **Vocab** · Storms & Nature Escapes | `[2,2,4,6,4,4]` (6 tbl, 22 seats) | 25 · 5650ms | — | — |
| **107** (L11) | 2 | **Grammar** · Por vs. Para in Town | `[2,2,4,6,4,4]` (6 tbl, 22 seats) | 25 · 5600ms | — | **Furniture Upgrade (`x11`):** Serpentine-trim Modernisme tables + scalloped petal chairs |
| **108** (L12) | 2 | **Message** · Airport & Weather Meetup Note | `[2,2,4,6,4,4]` (6 tbl, 22 seats) | 27 · 5800ms | `Message` mode (3-blank notes) | — |
| **109** (L13) | 2 | **Vocab** · Office & Workplace Essentials | `[2,2,4,6,4,4]` (6 tbl, 22 seats) | 25 · 5600ms | — | — |
| **110** (L14) | 2 | **Vocab** · Professions & Colleagues | `[2,2,4,6,4,4]` (6 tbl, 22 seats) | 25 · 5600ms | — | — |
| **111** (L15) | 2 | **Review** · Mid-World SRS Check | `[2,2,4,6,4,4]` (6 tbl, 22 seats) | 27 · 5550ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **112** (L16) | 2 | **Boss** · Central Station Mid-Boss | `[2,2,4,6,4,4]` (6 tbl, 22 seats) | 30 · 5300ms | Mid-World `Boss` (`+4` base weight) | — |
| **113** (L17) | 3 | **Vocab** · University & Study Hall | `[2,2,4,6,4,4,6]` (7 tbl, 28 seats) | 26 · 5600ms | — | **Walls, Windows & Planters (`x17`):** Brass canopy + trailing vines; sconce backplates/halos; accented plates; ornate pot & extra citrus fruit + **Pre-Colored Chairs (`x17+`)** |
| **114** (L18) | 3 | **Grammar** · Street Directions & Commands | `[2,2,4,6,4,4,6]` (7 tbl, 28 seats) | 26 · 5550ms | — | — |
| **115** (L19) | 3 | **Vocab** · Deadlines & Daily Agendas | `[2,2,4,6,4,4,6]` (7 tbl, 28 seats) | 26 · 5550ms | — | — |
| **116** (L20) | 3 | **Vocab** · Everyday Action Glue | `[2,2,4,6,4,4,6]` (7 tbl, 28 seats) | 26 · 5500ms | — | — |
| **117** (L21) | 3 | **Grammar** · Happening Right Now | `[2,2,4,6,4,4,6]` (7 tbl, 28 seats) | 26 · 5500ms | — | — |
| **118** (L22) | 3 | **Message** · Downtown Directions & Work Text | `[2,2,4,6,4,4,6]` (7 tbl, 28 seats) | 27 · 5700ms | `Message` mode (3-blank notes) | — |
| **119** (L23) | 3 | **Vocab** · Vivid City & Trip Adjectives | `[2,2,4,6,4,4,6]` (7 tbl, 28 seats) | 26 · 5500ms | — | **Dining Floor + Center Rug (`x23`):** Pink hex → scalloped fan tile w/ gold dots + circular orchid/gold velvet centerpiece rug |
| **120** (L24) | 3 | **Review** · Global City SRS Recall | `[2,2,4,6,4,4,6]` (7 tbl, 28 seats) | 28 · 5500ms | SRS Global Recall (`70/30` all prior / current) | — |
| **121** (L25) | 4 | **Vocab** · City Services & Errands | `[2,2,4,6,4,4,6,2]` (8 tbl, 30 seats) | 26 · 5500ms | — | — |
| **122** (L26) | 4 | **Vocab** · Practical Glue & Adverbs | `[2,2,4,6,4,4,6,2]` (8 tbl, 30 seats) | 26 · 5450ms | — | — |
| **123** (L27) | 4 | **Grammar** · Weekend & Trip Plans (ir a) | `[2,2,4,6,4,4,6,2]` (8 tbl, 30 seats) | 26 · 5450ms | — | — |
| **124** (L28) | 4 | **Vocab** · Knowing Facts & Places | `[2,2,4,6,4,4,6,2]` (8 tbl, 30 seats) | 26 · 5400ms | — | — |
| **125** (L29) | 4 | **Message** · Weekend Itinerary & Work Email | `[2,2,4,6,4,4,6,2]` (8 tbl, 30 seats) | 28 · 5600ms | `Message` mode (3-blank notes) | — |
| **126** (L30) | 4 | **Review** · World 4 SRS Gauntlet | `[2,2,4,6,4,4,6,2]` (8 tbl, 30 seats) | 28 · 5400ms | SRS Global Recall (`70/30` all prior / current) | — |
| **127** (L31) | 4 | **Rush** · Rush-Hour Metro Sprint | `[2,2,4,6,4,4,6,2]` (8 tbl, 30 seats) | 32 · 5100ms | `Rush` mode (`+5` base weight) | — |
| **128** (L32) | 4 | **Boss** · Metropolis Explorer Boss | `[2,2,4,6,4,4,6,2]` (8 tbl, 30 seats) | 35 · 5000ms | World Finale `Boss` (`+8` base weight) | — |

### World 5: Health, Hobbies & Past Stories *(Unlock: 176★ · Shifts 129–160 · Scale: 5→8 tbl · Spawn: 5700→4850ms)*
| Lv (In W) | Act | Type & Title | Floor Layout & Seats | Base Wt / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|:---:|---|---|---:|---|---|
| **129** (L1) | 1 | **Vocab** · Anatomy & the Human Body | `[2,2,4,6,4]` (5 tbl, 18 seats) | 27 · 5700ms | **Dessert Stand** (`22%` post-meal order); **4th Booth Color: Purple (`PLUM`)**; **Tourists (`TOURIST`)** (`+10%` Tips, `1.0s` café photos) | **W5 Base Theme (PBR):** Whitewashed coastal stucco & azure tiles, cobalt-striped awnings over sea arches, driftwood pergola beams, brass ship portholes, hemp rope swags w/ glass buoys & lanterns, weathered driftwood deck planks, rope oval mat |
| **130** (L2) | 1 | **Vocab** · Symptoms, Aches & Cures | `[2,2,4,6,4]` (5 tbl, 18 seats) | 27 · 5650ms | — | — |
| **131** (L3) | 1 | **Grammar** · Aches & Passions (doler) | `[2,2,4,6,4]` (5 tbl, 18 seats) | 27 · 5600ms | — | — |
| **132** (L4) | 1 | **Vocab** · Clinic & Pharmacy Visits | `[2,4,4,6,4,4]` (6 tbl, 24 seats) | 27 · 5600ms | — | — |
| **133** (L5) | 1 | **Vocab** · Wellness & Healthy Habits | `[2,4,4,6,4,4]` (6 tbl, 24 seats) | 27 · 5550ms | — | — |
| **134** (L6) | 1 | **Grammar** · "It" & "Them" (DOP) | `[2,4,4,6,4,4]` (6 tbl, 24 seats) | 27 · 5500ms | — | **Host Carpet Upgrade (`x6`):** White horizontal bands & coastal wave stitch lines |
| **135** (L7) | 1 | **Vocab** · Team Sports & Stadiums | `[2,4,4,6,4,4]` (6 tbl, 24 seats) | 27 · 5500ms | — | — |
| **136** (L8) | 1 | **Review** · Act 1 Health & Sports SRS | `[2,4,4,6,4,4]` (6 tbl, 24 seats) | 29 · 5500ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **137** (L9) | 2 | **Vocab** · Outdoor Sports & Training | `[2,4,4,6,4,4,6]` (7 tbl, 30 seats) | 27 · 5500ms | **Artists (`ARTIST`)** (bonus/streak on contrasting locked chair color OR empty chair) | — |
| **138** (L10) | 2 | **Vocab** · Music, Theater & Film | `[2,4,4,6,4,4,6]` (7 tbl, 30 seats) | 27 · 5450ms | — | — |
| **139** (L11) | 2 | **Grammar** · "To Him / To Us" (IOP) | `[2,4,4,6,4,4,6]` (7 tbl, 30 seats) | 27 · 5450ms | — | **Furniture Upgrade (`x11`):** Planked driftwood tables + slatted coastal chairs |
| **140** (L12) | 2 | **Message** · Clinic Check-In & Match Plan | `[2,4,4,6,4,4,6]` (7 tbl, 30 seats) | 29 · 5650ms | `Message` mode (3-blank notes) | — |
| **141** (L13) | 2 | **Vocab** · Crafts, Books & Leisure | `[2,4,4,6,4,4,6]` (7 tbl, 30 seats) | 28 · 5450ms | — | — |
| **142** (L14) | 2 | **Vocab** · Something, Nothing & Glue | `[2,4,4,6,4,4,6]` (7 tbl, 30 seats) | 28 · 5400ms | — | — |
| **143** (L15) | 2 | **Review** · Mid-World SRS Check | `[2,4,4,6,4,4,6]` (7 tbl, 30 seats) | 30 · 5400ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **144** (L16) | 2 | **Boss** · Wellness & Club Mid-Boss | `[2,4,4,6,4,4,6]` (7 tbl, 30 seats) | 32 · 5150ms | Mid-World `Boss` (`+4` base weight) | — |
| **145** (L17) | 3 | **Vocab** · Parties & Celebrations | `[2,4,4,6,4,4,6,2]` (8 tbl, 32 seats) | 28 · 5450ms | **Bistro Stylist NPC** (up to `tableCount` uses/shift; `12.0s` smoke setup dresses plain tables in **W1–W12 cloth & centerpiece** for `0.75×` drain) | **Walls, Windows & Planters (`x17`):** Rope swag + hanging brass lantern between portholes; sconce backplates/halos; accented plates; ornate palm pot + **Pre-Colored Chairs (`x17+`)** |
| **146** (L18) | 3 | **Grammar** · Attaching Pronouns | `[2,4,4,6,4,4,6,2]` (8 tbl, 32 seats) | 28 · 5400ms | — | — |
| **147** (L19) | 3 | **Vocab** · Festivals & Local Traditions | `[2,4,4,6,4,4,6,2]` (8 tbl, 32 seats) | 28 · 5400ms | — | — |
| **148** (L20) | 3 | **Vocab** · Moods, States & Reactions | `[2,4,4,6,4,4,6,2]` (8 tbl, 32 seats) | 28 · 5400ms | — | — |
| **149** (L21) | 3 | **Grammar** · Yesterday’s -ar Preterite | `[2,4,4,6,4,4,6,2]` (8 tbl, 32 seats) | 28 · 5350ms | — | — |
| **150** (L22) | 3 | **Message** · Saturday Party Recap Text | `[2,4,4,6,4,4,6,2]` (8 tbl, 32 seats) | 29 · 5550ms | `Message` mode (3-blank notes) | — |
| **151** (L23) | 3 | **Vocab** · Past Time Markers & Clues | `[2,4,4,6,4,4,6,2]` (8 tbl, 32 seats) | 28 · 5350ms | — | **Dining Floor + Center Rug (`x23`):** Vertical driftwood → diagonal ship-deck planks + striped coastal dhurrie rug w/ compass rose |
| **152** (L24) | 3 | **Review** · Global Stories SRS Recall | `[2,4,4,6,4,4,6,2]` (8 tbl, 32 seats) | 30 · 5350ms | SRS Global Recall (`70/30` all prior / current) | — |
| **153** (L25) | 4 | **Vocab** · Everyday Story Verbs | `[4,4,4,6,4,4,6,2]` (8 tbl, 34 seats) | 28 · 5350ms | — | — |
| **154** (L26) | 4 | **Vocab** · Mishaps & Turning Points | `[4,4,4,6,4,4,6,2]` (8 tbl, 34 seats) | 28 · 5300ms | — | — |
| **155** (L27) | 4 | **Grammar** · Yesterday’s -er/-ir Preterite | `[4,4,4,6,4,4,6,2]` (8 tbl, 34 seats) | 28 · 5300ms | — | — |
| **156** (L28) | 4 | **Vocab** · Big Past Irregulars & Milestones | `[4,4,4,6,4,4,6,2]` (8 tbl, 34 seats) | 29 · 5250ms | — | — |
| **157** (L29) | 4 | **Message** · Weekend Adventures & Clinic Recap | `[4,4,4,6,4,4,6,2]` (8 tbl, 34 seats) | 29 · 5450ms | `Message` mode (3-blank notes) | — |
| **158** (L30) | 4 | **Review** · World 5 SRS Gauntlet | `[4,4,4,6,4,4,6,2]` (8 tbl, 34 seats) | 31 · 5250ms | SRS Global Recall (`70/30` all prior / current) | — |
| **159** (L31) | 4 | **Rush** · Monday Catch-Up Rush | `[4,4,4,6,4,4,6,2]` (8 tbl, 34 seats) | 34 · 4950ms | `Rush` mode (`+5` base weight) | — |
| **160** (L32) | 4 | **Boss** · Chronicle & Wellness Boss | `[4,4,4,6,4,4,6,2]` (8 tbl, 34 seats) | 37 · 4850ms | World Finale `Boss` (`+8` base weight) | — |

### World 6: Memories, Opinions & Descriptions *(Unlock: 220★ · Shifts 161–192 · Scale: 5→8 tbl · Spawn: 5550→4750ms)*
| Lv (In W) | Act | Type & Title | Floor Layout & Seats | Base Wt / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|:---:|---|---|---:|---|---|
| **161** (L1) | 1 | **Vocab** · Childhood & Family Roots | `[2,4,4,6,4]` (5 tbl, 20 seats) | 29 · 5550ms | **Couples (`COUPLE`, 2p)** (`1.25×` drain plain / `0.75×` drain decorated candle table) | **W6 Base Theme (PBR):** Exposed warm brick loft & matte-black steel factory grid windows, overhead black-steel mezzanine trusses w/ spun-copper dome pendants, framed mid-century art gallery, monstera planters, polished terrazzo/concrete w/ brass joints, bouclé runner |
| **162** (L2) | 1 | **Vocab** · School Days & Old Friends | `[2,4,4,6,4]` (5 tbl, 20 seats) | 29 · 5500ms | — | — |
| **163** (L3) | 1 | **Grammar** · Better, Worse & Comparisons | `[2,4,4,6,4]` (5 tbl, 20 seats) | 29 · 5450ms | — | — |
| **164** (L4) | 1 | **Vocab** · Value, Quality & Contrast | `[2,4,4,6,4,6]` (6 tbl, 26 seats) | 29 · 5450ms | — | — |
| **165** (L5) | 1 | **Vocab** · Opinions, Reasons & Views | `[2,4,4,6,4,6]` (6 tbl, 26 seats) | 29 · 5400ms | — | — |
| **166** (L6) | 1 | **Grammar** · "Have Done" (Present Perfect) | `[2,4,4,6,4,6]` (6 tbl, 26 seats) | 29 · 5400ms | — | **Host Carpet Upgrade (`x6`):** Gold discs & deep-teal rounded pill inlays |
| **167** (L7) | 1 | **Vocab** · Recent Changes & Progress | `[2,4,4,6,4,6]` (6 tbl, 26 seats) | 29 · 5350ms | — | — |
| **168** (L8) | 1 | **Review** · Act 1 Opinions & Perfect SRS | `[2,4,4,6,4,6]` (6 tbl, 26 seats) | 31 · 5350ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **169** (L9) | 2 | **Vocab** · Calendar, Eras & Life Stages | `[2,4,4,6,4,6,2]` (7 tbl, 28 seats) | 29 · 5350ms | — | — |
| **170** (L10) | 2 | **Vocab** · Character & Vivid Traits | `[2,4,4,6,4,6,2]` (7 tbl, 28 seats) | 29 · 5350ms | — | — |
| **171** (L11) | 2 | **Grammar** · Irregular Participles | `[2,4,4,6,4,6,2]` (7 tbl, 28 seats) | 30 · 5300ms | — | **Furniture Upgrade (`x11`):** Rounded surfboard-pill walnut & brass tables + curved Eames-style shell chairs |
| **172** (L12) | 2 | **Message** · Catching Up & Recent News | `[2,4,4,6,4,6,2]` (7 tbl, 28 seats) | 30 · 5500ms | `Message` mode (3-blank notes) | — |
| **173** (L13) | 2 | **Vocab** · Old Neighborhoods & Scenery | `[2,4,4,6,4,6,2]` (7 tbl, 28 seats) | 30 · 5300ms | **Savory Tapas Stand** (`24%` pre-meal appetizer; pauses drain, `+1♥` & bonus tips) | — |
| **174** (L14) | 2 | **Vocab** · Past Habits & Nostalgia | `[2,4,4,6,4,6,2]` (7 tbl, 28 seats) | 30 · 5300ms | — | — |
| **175** (L15) | 2 | **Review** · Mid-World SRS Check | `[2,4,4,6,4,6,2]` (7 tbl, 28 seats) | 32 · 5250ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **176** (L16) | 2 | **Boss** · Memoir Archive Mid-Boss | `[2,4,4,6,4,6,2]` (7 tbl, 28 seats) | 34 · 5050ms | Mid-World `Boss` (`+4` base weight) | — |
| **177** (L17) | 3 | **Vocab** · Storytelling & Vivid Details | `[2,4,4,6,4,6,2,4]` (8 tbl, 32 seats) | 30 · 5300ms | — | **Walls, Windows & Planters (`x17`):** Brass canopy + trailing vines; sconce backplates/halos; accented plates; ornate studio planter + **Pre-Colored Chairs (`x17+`)** |
| **178** (L18) | 3 | **Grammar** · Used To & Background (Imperfect) | `[2,4,4,6,4,6,2,4]` (8 tbl, 32 seats) | 30 · 5250ms | — | — |
| **179** (L19) | 3 | **Vocab** · Thoughts, Choices & Mental Verbs | `[2,4,4,6,4,6,2,4]` (8 tbl, 32 seats) | 30 · 5250ms | — | — |
| **180** (L20) | 3 | **Vocab** · Abstract Themes & B1 Glue | `[2,4,4,6,4,6,2,4]` (8 tbl, 32 seats) | 30 · 5250ms | — | — |
| **181** (L21) | 3 | **Grammar** · Scene vs. Sudden Event | `[2,4,4,6,4,6,2,4]` (8 tbl, 32 seats) | 30 · 5200ms | — | — |
| **182** (L22) | 3 | **Message** · Childhood Memory Postcard | `[2,4,4,6,4,6,2,4]` (8 tbl, 32 seats) | 31 · 5400ms | `Message` mode (3-blank notes) | — |
| **183** (L23) | 3 | **Vocab** · Connectors & Linking Ideas | `[2,4,4,6,4,6,2,4]` (8 tbl, 32 seats) | 30 · 5200ms | — | **Dining Floor + Center Rug (`x23`):** Smooth concrete → staggered warm concrete slabs w/ brass joints + organic mid-century kidney studio rug |
| **184** (L24) | 3 | **Review** · Global A2→B1 SRS Recall | `[2,4,4,6,4,6,2,4]` (8 tbl, 32 seats) | 32 · 5200ms | SRS Global Recall (`70/30` all prior / current) | — |
| **185** (L25) | 4 | **Vocab** · Social Favors & Communication | `[6,4,4,6,4,6,2,4]` (8 tbl, 36 seats) | 30 · 5200ms | — | — |
| **186** (L26) | 4 | **Vocab** · Nuanced Descriptions & Degree | `[6,4,4,6,4,6,2,4]` (8 tbl, 36 seats) | 31 · 5200ms | — | — |
| **187** (L27) | 4 | **Grammar** · Connected Clauses & Pronouns | `[6,4,4,6,4,6,2,4]` (8 tbl, 36 seats) | 31 · 5150ms | — | — |
| **188** (L28) | 4 | **Vocab** · Double Pronouns & Cohesion Glue | `[6,4,4,6,4,6,2,4]` (8 tbl, 36 seats) | 31 · 5150ms | — | — |
| **189** (L29) | 4 | **Message** · Letter From an Old Friend | `[6,4,4,6,4,6,2,4]` (8 tbl, 36 seats) | 31 · 5350ms | `Message` mode (3-blank notes) | — |
| **190** (L30) | 4 | **Review** · World 6 SRS Gauntlet | `[6,4,4,6,4,6,2,4]` (8 tbl, 36 seats) | 33 · 5150ms | SRS Global Recall (`70/30` all prior / current) | — |
| **191** (L31) | 4 | **Rush** · Storyteller’s Bridge Rush | `[6,4,4,6,4,6,2,4]` (8 tbl, 36 seats) | 36 · 4850ms | `Rush` mode (`+5` base weight) | — |
| **192** (L32) | 4 | **Boss** · A2→B1 Bridge Grand Boss | `[6,4,4,6,4,6,2,4]` (8 tbl, 36 seats) | 39 · 4750ms | World Finale `Boss` (`+8` base weight) | — |

### World 7: Career, Finance & Planning *(Unlock: 264★ · Shifts 193–224 · Scale: 6→8 tbl · Spawn: 5600→4750ms)*
| Lv (In W) | Act | Type & Title | Floor Layout & Seats | Base Wt / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|:---:|---|---|---:|---|---|
| **193** (L1) | 1 | **Vocab** · Career Foundations & Ambition | `[2,2,4,6,4,6]` (6 tbl, 24 seats) | 31 · 5600ms | **5th & Final Booth Color: Green (`GREEN`)**; floor reset to 6 tbl (24 seats) | **W7 Base Theme:** Sage greenhouse & magenta accents, `greenhouse` conservatory windows, `hibiscus` planters, pale limestone pavers, stepping-medallion host carpet |
| **194** (L2) | 1 | **Vocab** · The Modern Office & Meetings | `[2,2,4,6,4,6]` (6 tbl, 24 seats) | 31 · 5550ms | — | — |
| **195** (L3) | 1 | **Grammar** · Big Numbers (0–9,999) & Ordinals | `[2,2,4,6,4,6]` (6 tbl, 24 seats) | 31 · 5500ms | — | — |
| **196** (L4) | 1 | **Vocab** · Personal Finance & Banking | `[2,4,4,6,4,6,4]` (7 tbl, 30 seats) | 31 · 5500ms | — | — |
| **197** (L5) | 1 | **Vocab** · Budgets, Costs & Investing | `[2,4,4,6,4,6,4]` (7 tbl, 30 seats) | 31 · 5450ms | — | — |
| **198** (L6) | 1 | **Grammar** · Exact Clock & Calendar Dates | `[2,4,4,6,4,6,4]` (7 tbl, 30 seats) | 31 · 5400ms | — | **Host Carpet Upgrade (`x6`):** Cream-and-sage hand-painted botanical ceramic tile walkway w/ gold floral rosettes + outward conservatory shell expansion (Stage 1) |
| **199** (L7) | 1 | **Vocab** · Workspace & Spatial Prepositions | `[2,4,4,6,4,6,4]` (7 tbl, 30 seats) | 31 · 5400ms | — | — |
| **200** (L8) | 1 | **Review** · Act 1 Finance & Schedule Recall | `[2,4,4,6,4,6,4]` (7 tbl, 30 seats) | 34 · 5300ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **201** (L9) | 2 | **Vocab** · Digital Tools & Hardware | `[2,4,6,6,4,6,4]` (7 tbl, 32 seats) | 32 · 5400ms | — | — |
| **202** (L10) | 2 | **Vocab** · Software, Data & Security | `[2,4,6,6,4,6,4]` (7 tbl, 32 seats) | 32 · 5350ms | — | — |
| **203** (L11) | 2 | **Grammar** · Boot Verbs (e→i & u→ue) | `[2,4,6,6,4,6,4]` (7 tbl, 32 seats) | 32 · 5300ms | — | **Furniture Upgrade (`x11`):** Leaf-trellis conservatory tables + botanical iron-scroll chairs |
| **204** (L12) | 2 | **Message** · Office Budget & Tech Note | `[2,4,6,6,4,6,4]` (7 tbl, 32 seats) | 32 · 5500ms | `Message` mode (3-blank notes) | — |
| **205** (L13) | 2 | **Vocab** · Projects, Milestones & Workflow | `[2,4,6,6,4,6,4]` (7 tbl, 32 seats) | 32 · 5350ms | — | — |
| **206** (L14) | 2 | **Vocab** · Risks, Warnings & Neg. Commands | `[2,4,6,6,4,6,4]` (7 tbl, 32 seats) | 32 · 5300ms | — | — |
| **207** (L15) | 2 | **Review** · Mid-World Tech & Ops Recall | `[2,4,6,6,4,6,4]` (7 tbl, 32 seats) | 34 · 5250ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **208** (L16) | 2 | **Boss** · Mid-World Operations Chief | `[2,4,6,6,4,6,4]` (7 tbl, 32 seats) | 36 · 4950ms | Mid-World `Boss` (`+4` base weight) | — |
| **209** (L17) | 3 | **Vocab** · Negotiation & Agreements | `[2,4,6,6,4,6,4,2]` (8 tbl, 34 seats) | 32 · 5300ms | — | **Walls, Windows & Planters (`x17`):** Full outer conservatory shell expansion (Stage 3) with tiered limestone fountain & wrought-iron bench in the clear outer left bay + upper ivy garlands & **Pre-Colored Chairs (`x17+`)** |
| **210** (L18) | 3 | **Grammar** · Sandal & Spelling Preterites | `[2,4,6,6,4,6,4,2]` (8 tbl, 34 seats) | 32 · 5250ms | — | — |
| **211** (L19) | 3 | **Vocab** · Leadership & Teamwork | `[2,4,6,6,4,6,4,2]` (8 tbl, 34 seats) | 32 · 5250ms | — | — |
| **212** (L20) | 3 | **Vocab** · Productivity & Time Mastery | `[2,4,6,6,4,6,4,2]` (8 tbl, 34 seats) | 32 · 5200ms | — | — |
| **213** (L21) | 3 | **Grammar** · Simple Future ("Will Do") | `[2,4,6,6,4,6,4,2]` (8 tbl, 34 seats) | 32 · 5200ms | — | — |
| **214** (L22) | 3 | **Message** · Quarterly Strategy Memo | `[2,4,6,6,4,6,4,2]` (8 tbl, 34 seats) | 32 · 5400ms | `Message` mode (3-blank notes) | — |
| **215** (L23) | 3 | **Vocab** · Quality, Scale & Muy vs. Mucho | `[2,4,6,6,4,6,4,2]` (8 tbl, 34 seats) | 33 · 5200ms | — | **Dining Floor + Center Rug (`x23`):** Pale limestone → painterly mossy terracotta pavers + circular woven botanical tapestry medallion rug + 4 hanging terracotta fern baskets & twinkling golden fairy-light garlands |
| **216** (L24) | 3 | **Review** · Global SRS Career Recall | `[2,4,6,6,4,6,4,2]` (8 tbl, 34 seats) | 35 · 5200ms | SRS Global Recall (`70/30` all prior / current) | — |
| **217** (L25) | 4 | **Vocab** · Innovation & Strategy | `[4,4,6,6,4,6,4,2]` (8 tbl, 36 seats) | 33 · 5200ms | — | — |
| **218** (L26) | 4 | **Vocab** · Communication & Presentations | `[4,4,6,6,4,6,4,2]` (8 tbl, 36 seats) | 33 · 5150ms | — | — |
| **219** (L27) | 4 | **Grammar** · Polite Conditional ("Would") | `[4,4,6,6,4,6,4,2]` (8 tbl, 36 seats) | 33 · 5150ms | — | — |
| **220** (L28) | 4 | **Vocab** · Periphrases & Career Glue | `[4,4,6,6,4,6,4,2]` (8 tbl, 36 seats) | 33 · 5150ms | — | — |
| **221** (L29) | 4 | **Message** · Client Pitch & Follow-Up Email | `[4,4,6,6,4,6,4,2]` (8 tbl, 36 seats) | 33 · 5350ms | `Message` mode (3-blank notes) | — |
| **222** (L30) | 4 | **Review** · World 7 SRS Gauntlet | `[4,4,6,6,4,6,4,2]` (8 tbl, 36 seats) | 35 · 5100ms | SRS Global Recall (`70/30` all prior / current) | — |
| **223** (L31) | 4 | **Rush** · Quarter-End Executive Rush | `[4,4,6,6,4,6,4,2]` (8 tbl, 36 seats) | 38 · 4850ms | `Rush` mode (`+5` base weight) | — |
| **224** (L32) | 4 | **Boss** · Executive Planner Boss | `[4,4,6,6,4,6,4,2]` (8 tbl, 36 seats) | 41 · 4750ms | World Finale `Boss` (`+8` base weight) | — |

### World 8: Relationships, Advice & Emotions *(Unlock: 308★ · Shifts 225–256 · Scale: 6→8 tbl · Spawn: 5450→4700ms)*
| Lv (In W) | Act | Type & Title | Floor Layout & Seats | Base Wt / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|:---:|---|---|---:|---|---|
| **225** (L1) | 1 | **Vocab** · Friendship & Social Bonds | `[2,4,4,6,4,6]` (6 tbl, 26 seats) | 33 · 5450ms | **Breaker Box: 4 → 5 Wire Pairs (Max)**; floor reset to 6 tbl (26 seats) | **W8 Base Theme:** Royal plum & gold rooftop gala, `starry` night-sky windows, tray `bonsai` planters, marble diamonds, Baroque scroll runner w/ brass corner orbs |
| **226** (L2) | 1 | **Vocab** · Love, Dating & Partnership | `[2,4,4,6,4,6]` (6 tbl, 26 seats) | 33 · 5400ms | — | — |
| **227** (L3) | 1 | **Grammar** · Present Subjunctive Formation | `[2,4,4,6,4,6]` (6 tbl, 26 seats) | 33 · 5350ms | — | — |
| **228** (L4) | 1 | **Vocab** · Family Dynamics & Generations | `[2,4,4,6,4,6,6]` (7 tbl, 32 seats) | 33 · 5350ms | — | — |
| **229** (L5) | 1 | **Vocab** · Joy, Gratitude & Hope | `[2,4,4,6,4,6,6]` (7 tbl, 32 seats) | 33 · 5300ms | — | — |
| **230** (L6) | 1 | **Grammar** · Wishes & Advice (WEIRDO) | `[2,4,4,6,4,6,6]` (7 tbl, 32 seats) | 34 · 5300ms | — | **Host Carpet Upgrade (`x6`):** Gold double border & 4-point gala star medallions |
| **231** (L7) | 1 | **Vocab** · Wishes, Advice & Encouragement | `[2,4,4,6,4,6,6]` (7 tbl, 32 seats) | 34 · 5300ms | — | — |
| **232** (L8) | 1 | **Review** · Act 1 Bonds & Wishes Recall | `[2,4,4,6,4,6,6]` (7 tbl, 32 seats) | 36 · 5250ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **233** (L9) | 2 | **Vocab** · Worry, Fear & Uncertainty | `[2,4,4,6,4,6,6,4]` (8 tbl, 36 seats) | 34 · 5300ms | — | — |
| **234** (L10) | 2 | **Vocab** · Sadness, Loss & Nostalgia | `[2,4,4,6,4,6,6,4]` (8 tbl, 36 seats) | 34 · 5250ms | — | — |
| **235** (L11) | 2 | **Grammar** · Emotions & Doubt vs. Certainty | `[2,4,4,6,4,6,6,4]` (8 tbl, 36 seats) | 34 · 5250ms | — | **Furniture Upgrade (`x11`):** Gilded Baroque gala tables + high-crown tufted chairs |
| **236** (L12) | 2 | **Message** · Advice to a Close Friend | `[2,4,4,6,4,6,6,4]` (8 tbl, 36 seats) | 34 · 5400ms | `Message` mode (3-blank notes) | — |
| **237** (L13) | 2 | **Vocab** · Anger, Frustration & Tension | `[2,4,4,6,4,6,6,4]` (8 tbl, 36 seats) | 34 · 5250ms | — | — |
| **238** (L14) | 2 | **Vocab** · Empathy, Listening & Kindness | `[2,4,4,6,4,6,6,4]` (8 tbl, 36 seats) | 34 · 5200ms | — | — |
| **239** (L15) | 2 | **Review** · Mid-World Emotions Recall | `[2,4,4,6,4,6,6,4]` (8 tbl, 36 seats) | 36 · 5200ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **240** (L16) | 2 | **Boss** · Mid-World Confidant Boss | `[2,4,4,6,4,6,6,4]` (8 tbl, 36 seats) | 38 · 4900ms | Mid-World `Boss` (`+4` base weight) | — |
| **241** (L17) | 3 | **Vocab** · Personality & Character Traits | `[4,4,4,6,4,6,6,4]` (8 tbl, 38 seats) | 34 · 5200ms | — | **Walls, Windows & Planters (`x17`):** Brass canopy + crimson theater drape & gold orb; sconce backplates/halos; accented plates; gold bonsai tray trim + **Pre-Colored Chairs (`x17+`)** |
| **242** (L18) | 3 | **Grammar** · Impersonal Expressions | `[4,4,4,6,4,6,6,4]` (8 tbl, 38 seats) | 34 · 5200ms | — | — |
| **243** (L19) | 3 | **Vocab** · Arguments & Misunderstandings | `[4,4,4,6,4,6,6,4]` (8 tbl, 38 seats) | 34 · 5200ms | — | — |
| **244** (L20) | 3 | **Vocab** · Apologies, Forgiveness & Repair | `[4,4,4,6,4,6,6,4]` (8 tbl, 38 seats) | 34 · 5150ms | — | — |
| **245** (L21) | 3 | **Grammar** · Adverbial Subjunctive Triggers | `[4,4,4,6,4,6,6,4]` (8 tbl, 38 seats) | 35 · 5150ms | — | — |
| **246** (L22) | 3 | **Message** · Making Amends Letter | `[4,4,4,6,4,6,6,4]` (8 tbl, 38 seats) | 35 · 5350ms | `Message` mode (3-blank notes) | — |
| **247** (L23) | 3 | **Vocab** · Community, Belonging & Etiquette | `[4,4,4,6,4,6,6,4]` (8 tbl, 38 seats) | 35 · 5150ms | — | **Dining Floor + Center Rug (`x23`):** Marble diamonds → gold-starred gala tiles + crimson & bullion banquet centerpiece rug |
| **248** (L24) | 3 | **Review** · Global SRS Empathy Recall | `[4,4,4,6,4,6,6,4]` (8 tbl, 38 seats) | 37 · 5150ms | SRS Global Recall (`70/30` all prior / current) | — |
| **249** (L25) | 4 | **Vocab** · Personal Growth & Well-Being | `[4,6,4,6,6,6,6,4]` (8 tbl, 42 seats) | 35 · 5150ms | — | — |
| **250** (L26) | 4 | **Vocab** · Life Choices & Dilemmas | `[4,6,4,6,6,6,6,4]` (8 tbl, 42 seats) | 35 · 5100ms | — | — |
| **251** (L27) | 4 | **Grammar** · Subjunctive vs. Indicative Contrast | `[4,6,4,6,6,6,6,4]` (8 tbl, 42 seats) | 35 · 5100ms | — | — |
| **252** (L28) | 4 | **Vocab** · Subjunctive Nuance & Glue | `[4,6,4,6,6,6,6,4]` (8 tbl, 42 seats) | 35 · 5100ms | — | — |
| **253** (L29) | 4 | **Message** · Family Crossroads Discussion | `[4,6,4,6,6,6,6,4]` (8 tbl, 42 seats) | 35 · 5300ms | `Message` mode (3-blank notes) | — |
| **254** (L30) | 4 | **Review** · World 8 SRS Gauntlet | `[4,6,4,6,6,6,6,4]` (8 tbl, 42 seats) | 37 · 5050ms | SRS Global Recall (`70/30` all prior / current) | — |
| **255** (L31) | 4 | **Rush** · Heart-to-Heart Evening Rush | `[4,6,4,6,6,6,6,4]` (8 tbl, 42 seats) | 40 · 4800ms | `Rush` mode (`+5` base weight) | — |
| **256** (L32) | 4 | **Boss** · Master Mediator Boss | `[4,6,4,6,6,6,6,4]` (8 tbl, 42 seats) | 43 · 4700ms | World Finale `Boss` (`+8` base weight) | — |

### World 9: News, History & Public Life *(Unlock: 352★ · Shifts 257–288 · Scale: 5→7 tbl · Spawn: 5350→4650ms · W9 L2–32 `EXPANDED` (Counter Bar))*
| Lv (In W) | Act | Type & Title | Floor Layout & Seats | Base Wt / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|:---:|---|---|---:|---|---|
| **257** (L1) | 1 | **Vocab** · Headlines & Breaking News | `[2,4,6,4,4,6]` (6 tbl, 26 seats) | 35 · 5350ms | Floor reset to 6 tbl (26 seats, `STANDARD` room) | **W9 Base Theme:** Amber night-market palette *(reuses W3 `clockwork` windows & W4 `citrus` planters)*; rounded cobblestones & scalloped lantern-arch runner |
| **258** (L2) | 1 | **Vocab** · Journalism & Investigation | `[6-bar, 4,6,4,6]` (6-bar + 4 plaza, 26 seats) | 35 · 5300ms | **Unified 6-Seat Counter Bar (`W9 L2–32`, `EXPANDED`)**: free-combine parties `≤ 6` left-to-right, back-facing sprites, `0.75×` quick bus, per-stool streaks | **3D Seamless Spice Counter Bar:** Single continuous hammered-copper & cedar counter across 6 swivel stools |
| **259** (L3) | 1 | **Grammar** · Pluperfect ("Had Done") | `[6-bar, 4,6,4,6]` (6-bar + 4 plaza, 26 seats) | 36 · 5250ms | — | — |
| **260** (L4) | 1 | **Vocab** · Media, Radio & Television | `[6-bar, 4,6,4,6]` (6-bar + 4 plaza, 26 seats) | 36 · 5250ms | — | — |
| **261** (L5) | 1 | **Vocab** · Digital Media & Public Opinion | `[6-bar, 4,6,4,4,6]` (6-bar + 5 plaza, 30 seats) | 36 · 5200ms | — | — |
| **262** (L6) | 1 | **Grammar** · Impersonal & Passive "Se" | `[6-bar, 4,6,4,4,6]` (6-bar + 5 plaza, 30 seats) | 36 · 5200ms | — | **Host Carpet Upgrade (`x6`):** Gold circular lantern rings along queue slots |
| **263** (L7) | 1 | **Vocab** · Ancient & Medieval History | `[6-bar, 4,6,4,4,6]` (6-bar + 5 plaza, 30 seats) | 36 · 5200ms | — | — |
| **264** (L8) | 1 | **Review** · Act 1 Press & History Recall | `[6-bar, 4,6,4,4,6]` (6-bar + 5 plaza, 30 seats) | 38 · 5150ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **265** (L9) | 2 | **Vocab** · Modern History & Revolutions | `[6-bar, 4,6,6,4,6]` (6-bar + 5 plaza, 32 seats) | 36 · 5200ms | — | — |
| **266** (L10) | 2 | **Vocab** · Archives, Museums & Memory | `[6-bar, 4,6,6,4,6]` (6-bar + 5 plaza, 32 seats) | 36 · 5150ms | — | — |
| **267** (L11) | 2 | **Grammar** · True Passive Voice (ser + por) | `[6-bar, 4,6,6,4,6]` (6-bar + 5 plaza, 32 seats) | 36 · 5150ms | — | **Furniture Upgrade (`x11`):** Hammered-copper bazaar tray tables + carved mashrabiya chairs |
| **268** (L12) | 2 | **Message** · Local Gazette Dispatch | `[6-bar, 4,6,6,4,6]` (6-bar + 5 plaza, 32 seats) | 36 · 5300ms | `Message` mode (3-blank notes) | — |
| **269** (L13) | 2 | **Vocab** · Government & Civic Institutions | `[6-bar, 4,6,6,4,6]` (6-bar + 5 plaza, 32 seats) | 36 · 5150ms | — | — |
| **270** (L14) | 2 | **Vocab** · Elections, Parties & Campaigns | `[6-bar, 4,6,6,4,6]` (6-bar + 5 plaza, 32 seats) | 36 · 5100ms | — | — |
| **271** (L15) | 2 | **Review** · Mid-World Civic & History Recall | `[6-bar, 4,6,6,4,6]` (6-bar + 5 plaza, 32 seats) | 38 · 5100ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **272** (L16) | 2 | **Boss** · Mid-World Newsroom Editor | `[6-bar, 4,6,6,4,6]` (6-bar + 5 plaza, 32 seats) | 40 · 4850ms | Mid-World `Boss` (`+4` base weight) | — |
| **273** (L17) | 3 | **Vocab** · Public Policy & Services | `[6-bar, 4,6,4,4,6,6]` (6-bar + 6 plaza, 36 seats) | 36 · 5100ms | — | **Walls, Windows & Planters (`x17`):** Brass canopy + trailing vines; sconce backplates/halos; accented plates; ornate pot & extra citrus fruit + **Pre-Colored Chairs (`x17+`)** |
| **274** (L18) | 3 | **Grammar** · Reported Speech Tense Shifts | `[6-bar, 4,6,4,4,6,6]` (6-bar + 6 plaza, 36 seats) | 37 · 5100ms | — | — |
| **275** (L19) | 3 | **Vocab** · Rights, Duties & Citizenship | `[6-bar, 4,6,4,4,6,6]` (6-bar + 6 plaza, 36 seats) | 37 · 5100ms | — | — |
| **276** (L20) | 3 | **Vocab** · Crises, Emergencies & Recovery | `[6-bar, 4,6,4,4,6,6]` (6-bar + 6 plaza, 36 seats) | 37 · 5050ms | — | — |
| **277** (L21) | 3 | **Grammar** · Pluperfect Narrative Depth | `[6-bar, 4,6,4,4,6,6]` (6-bar + 6 plaza, 36 seats) | 37 · 5050ms | — | — |
| **278** (L22) | 3 | **Message** · Press Briefing & Eyewitness Report | `[6-bar, 4,6,4,4,6,6]` (6-bar + 6 plaza, 36 seats) | 37 · 5250ms | `Message` mode (3-blank notes) | — |
| **279** (L23) | 3 | **Vocab** · International News & Diplomacy | `[6-bar, 4,6,4,4,6,6]` (6-bar + 6 plaza, 36 seats) | 37 · 5050ms | — | **Dining Floor + Center Rug (`x23`):** Cobblestones → amber diamond lantern tiles + orange/gold oval centerpiece rug |
| **280** (L24) | 3 | **Review** · Global SRS Chronicle Recall | `[6-bar, 4,6,4,4,6,6]` (6-bar + 6 plaza, 36 seats) | 39 · 5050ms | SRS Global Recall (`70/30` all prior / current) | — |
| **281** (L25) | 4 | **Vocab** · Economy & Society in the Press | `[6-bar, 6,6,4,4,6,6]` (6-bar + 6 plaza, 38 seats) | 37 · 5050ms | — | — |
| **282** (L26) | 4 | **Vocab** · Public Debate & Editorial Voice | `[6-bar, 6,6,4,4,6,6]` (6-bar + 6 plaza, 38 seats) | 37 · 5000ms | — | — |
| **283** (L27) | 4 | **Grammar** · Reported Speech & Passive Synthesis | `[6-bar, 6,6,4,4,6,6]` (6-bar + 6 plaza, 38 seats) | 37 · 5000ms | — | — |
| **284** (L28) | 4 | **Vocab** · Reporting & Narrative Glue | `[6-bar, 6,6,4,4,6,6]` (6-bar + 6 plaza, 38 seats) | 37 · 5000ms | — | — |
| **285** (L29) | 4 | **Message** · Special Sunday Editorial | `[6-bar, 6,6,4,4,6,6]` (6-bar + 6 plaza, 38 seats) | 37 · 5200ms | `Message` mode (3-blank notes) | — |
| **286** (L30) | 4 | **Review** · World 9 SRS Gauntlet | `[6-bar, 6,6,4,4,6,6]` (6-bar + 6 plaza, 38 seats) | 39 · 5000ms | SRS Global Recall (`70/30` all prior / current) | — |
| **287** (L31) | 4 | **Rush** · Front-Page Press Rush | `[6-bar, 6,6,4,4,6,6]` (6-bar + 6 plaza, 38 seats) | 42 · 4750ms | `Rush` mode (`+5` base weight) | — |
| **288** (L32) | 4 | **Boss** · Chief Historian & Editor Boss | `[6-bar, 6,6,4,4,6,6]` (6-bar + 6 plaza, 38 seats) | 45 · 4650ms | World Finale `Boss` (`+8` base weight) | — |

### World 10: Hypotheticals, Science & Debate *(Unlock: 396★ · Shifts 289–320 · Scale: 6→8 tbl · Spawn: 5300→4700ms)*
| Lv (In W) | Act | Type & Title | Floor Layout & Seats | Base Wt / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|:---:|---|---|---:|---|---|
| **289** (L1) | 1 | **Vocab** · Law, Courts & Legal Framework | `[2,4,6,6,4,6]` (6 tbl, 28 seats) | 38 · 5300ms | — | **W10 Base Theme:** Sierra pine & cedar chalet *(reuses W2 `arched` windows & `olive` planters)*; staggered timber planks & pine rounded runner |
| **290** (L2) | 1 | **Vocab** · Evidence, Trials & Justice | `[2,4,6,6,4,6]` (6 tbl, 28 seats) | 38 · 5300ms | — | — |
| **291** (L3) | 1 | **Grammar** · Imperfect Subjunctive (-ra) | `[2,4,6,6,4,6]` (6 tbl, 28 seats) | 38 · 5200ms | — | — |
| **292** (L4) | 1 | **Vocab** · Core B2 Reasoning Verbs | `[4,4,6,6,4,6,4]` (7 tbl, 34 seats) | 38 · 5200ms | — | — |
| **293** (L5) | 1 | **Vocab** · Scientific Method & Labs | `[4,4,6,6,4,6,4]` (7 tbl, 34 seats) | 38 · 5200ms | — | — |
| **294** (L6) | 1 | **Grammar** · 2nd Conditional "Si" Clauses | `[4,4,6,6,4,6,4]` (7 tbl, 34 seats) | 38 · 5200ms | — | **Host Carpet Upgrade (`x6`):** Cream diamond medallions down queue slots |
| **295** (L7) | 1 | **Vocab** · Discovery, Data & Innovation | `[4,4,6,6,4,6,4]` (7 tbl, 34 seats) | 38 · 5200ms | — | — |
| **296** (L8) | 1 | **Review** · Act 1 SRS Recall | `[4,4,6,6,4,6,4]` (7 tbl, 34 seats) | 40 · 5200ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **297** (L9) | 2 | **Vocab** · Climate & Ecosystems | `[4,6,6,6,4,6,4]` (7 tbl, 36 seats) | 38 · 5200ms | — | — |
| **298** (L10) | 2 | **Vocab** · Energy & Sustainability | `[4,6,6,6,4,6,4]` (7 tbl, 36 seats) | 38 · 5200ms | — | — |
| **299** (L11) | 2 | **Grammar** · "Ojalá" Wishes (Real vs. Unreal) | `[4,6,6,6,4,6,4]` (7 tbl, 36 seats) | 38 · 5100ms | — | **Furniture Upgrade (`x11`):** Iron-strapped alpine trestle tables + carved heart-cutout chalet chairs |
| **300** (L12) | 2 | **Message** · Legal & Research Brief Note | `[4,6,6,6,4,6,4]` (7 tbl, 36 seats) | 38 · 5300ms | `Message` mode (3-blank notes) | — |
| **301** (L13) | 2 | **Vocab** · Debate, Claims & Rebuttals | `[4,6,6,6,4,6,4]` (7 tbl, 36 seats) | 38 · 5200ms | — | — |
| **302** (L14) | 2 | **Vocab** · Cause, Effect & Logic | `[4,6,6,6,4,6,4]` (7 tbl, 36 seats) | 38 · 5200ms | — | — |
| **303** (L15) | 2 | **Review** · Mid-World SRS Check | `[4,6,6,6,4,6,4]` (7 tbl, 36 seats) | 41 · 5200ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **304** (L16) | 2 | **Boss** · Mid-Boss: Tribunal & Lab | `[4,6,6,6,4,6,4]` (7 tbl, 36 seats) | 43 · 4900ms | Mid-World `Boss` (`+4` base weight) | — |
| **305** (L17) | 3 | **Vocab** · Precision & Scientific Adjectives | `[4,6,6,6,4,6,4,4]` (8 tbl, 40 seats) | 39 · 5200ms | — | **Walls, Windows & Planters (`x17`):** Brass canopy + arched balcony rails; sconce backplates/halos; accented plates; ornate olive pot & blooms + **Pre-Colored Chairs (`x17+`)** |
| **306** (L18) | 3 | **Grammar** · Concession ("Aunque") | `[4,6,6,6,4,6,4,4]` (8 tbl, 40 seats) | 39 · 5100ms | — | — |
| **307** (L19) | 3 | **Vocab** · Processes, Trends & Change | `[4,6,6,6,4,6,4,4]` (8 tbl, 40 seats) | 39 · 5200ms | — | — |
| **308** (L20) | 3 | **Vocab** · Ethics, Policy & Governance | `[4,6,6,6,4,6,4,4]` (8 tbl, 40 seats) | 39 · 5200ms | — | — |
| **309** (L21) | 3 | **Grammar** · Hypothetical Policy Debate | `[4,6,6,6,4,6,4,4]` (8 tbl, 40 seats) | 39 · 5100ms | — | — |
| **310** (L22) | 3 | **Message** · Climate & Lab Grant Dispatch | `[4,6,6,6,4,6,4,4]` (8 tbl, 40 seats) | 39 · 5300ms | `Message` mode (3-blank notes) | — |
| **311** (L23) | 3 | **Vocab** · Evaluation & Inquiry Verbs | `[4,6,6,6,4,6,4,4]` (8 tbl, 40 seats) | 39 · 5100ms | — | **Dining Floor + Center Rug (`x23`):** Timber planks → checkerboard wood parquet + emerald & cream chalet rectangular rug |
| **312** (L24) | 3 | **Review** · Global SRS Recall | `[4,6,6,6,4,6,4,4]` (8 tbl, 40 seats) | 41 · 5200ms | SRS Global Recall (`70/30` all prior / current) | — |
| **313** (L25) | 4 | **Vocab** · Debate & Concession Connectors | `[6,6,6,6,4,6,4,4]` (8 tbl, 42 seats) | 39 · 5100ms | — | — |
| **314** (L26) | 4 | **Vocab** · Risk, Certainty & Probability | `[6,6,6,6,4,6,4,4]` (8 tbl, 42 seats) | 39 · 5100ms | — | — |
| **315** (L27) | 4 | **Grammar** · Concession & Nuance Mastery | `[6,6,6,6,4,6,4,4]` (8 tbl, 42 seats) | 39 · 5100ms | — | — |
| **316** (L28) | 4 | **Vocab** · Civic & Scientific Synthesis | `[6,6,6,6,4,6,4,4]` (8 tbl, 42 seats) | 39 · 5100ms | — | — |
| **317** (L29) | 4 | **Message** · Town Hall Debate Memo | `[6,6,6,6,4,6,4,4]` (8 tbl, 42 seats) | 39 · 5300ms | `Message` mode (3-blank notes) | — |
| **318** (L30) | 4 | **Review** · World 10 SRS Gauntlet | `[6,6,6,6,4,6,4,4]` (8 tbl, 42 seats) | 42 · 5100ms | SRS Global Recall (`70/30` all prior / current) | — |
| **319** (L31) | 4 | **Rush** · Symposium & Court Rush | `[6,6,6,6,4,6,4,4]` (8 tbl, 42 seats) | 45 · 4800ms | `Rush` mode (`+5` base weight) | — |
| **320** (L32) | 4 | **Boss** · Early B2 Debate Boss | `[6,6,6,6,4,6,4,4]` (8 tbl, 42 seats) | 48 · 4700ms | World Finale `Boss` (`+8` base weight) | — |

### World 11: Culture, Literature & Society *(Unlock: 440★ · Shifts 321–352 · Scale: 6→9 tbl · Spawn: 5300→4700ms · W11 L3–32 `EXPANDED` (Patio + Lounge))*
| Lv (In W) | Act | Type & Title | Floor Layout & Seats | Base Wt / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|:---:|---|---|---:|---|---|
| **321** (L1) | 1 | **Vocab** · Literature & Narrative Craft | `[4,4,6,6,4,6]` (6 tbl, 30 seats) | 40 · 5200ms | Floor reset to 6 tbl (30 seats, `STANDARD`; minimum `4p` tables W11+) | **W11 Base Theme:** Harbor indigo & mist palette *(reuses W5 `porthole` windows & `palm` planters)*; pale slate terrazzo & stadium-pill indigo wave runner |
| **322** (L2) | 1 | **Vocab** · Authors, Editions & Critique | `[4,4,6,4,6,6,4]` (3 Scenic + 4 inner, 34 seats) | 40 · 5200ms | **Scenic Edge Seats (`W11 L2–32`)**: Back-row harbor tables grant Tourists/Couples/Critics `+1♥` & `+18%` tips (Tourists auto-skip photos) | **Gilded Scenic Rim:** Brass perimeter inlay & sun-crest emblem on back-row harbor tables |
| **323** (L3) | 1 | **Grammar** · Future & Conditional Perfect | `[4,6,4,4,6,4,4,6]` (3 Patio + 5 Indoor, 38 seats) | 40 · 5100ms | **Indoor Lounge + Exterior Sidewalk Patio (`W11 L3–32`, `EXPANDED`)**: Glass conservatory (`y=295`), `CLEAR`/`SUNBURST` (`+25%` patio tips)/`RAIN` (`1.45×` uncovered drain), **3D Awning Crank** (`18s` / `8s` CD); Writers/Nerds `0.85×` indoors | **3D Glass Conservatory Divider, Honey-Oak Indoor Parquet, Striped Retractable Awning & Weather FX** |
| **324** (L4) | 1 | **Vocab** · Fine Arts & Visual Craft | `[4,6,4,4,6,4,4,6]` (3 Patio + 5 Indoor, 38 seats) | 40 · 5200ms | — | — |
| **325** (L5) | 1 | **Vocab** · Theater, Cinema & Stage | `[4,6,4,4,6,4,4,6]` (3 Patio + 5 Indoor, 38 seats) | 40 · 5200ms | — | — |
| **326** (L6) | 1 | **Grammar** · Pluperfect Subj. & 3rd Cond. | `[4,6,4,4,6,4,4,6]` (3 Patio + 5 Indoor, 38 seats) | 40 · 5100ms | — | **Host Carpet Upgrade (`x6`):** Harbor wave ripples along queue slots |
| **327** (L7) | 1 | **Vocab** · Heritage, Myths & Traditions | `[4,6,4,4,6,4,4,6]` (3 Patio + 5 Indoor, 38 seats) | 40 · 5100ms | — | — |
| **328** (L8) | 1 | **Review** · Act 1 SRS Recall | `[4,6,4,4,6,4,4,6]` (3 Patio + 5 Indoor, 38 seats) | 42 · 5200ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **329** (L9) | 2 | **Vocab** · Philosophy & Critical Thought | `[4,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 42 seats) | 40 · 5100ms | — | — |
| **330** (L10) | 2 | **Vocab** · Mind, Cognition & Perception | `[4,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 42 seats) | 40 · 5100ms | — | — |
| **331** (L11) | 2 | **Grammar** · Advanced Relatives | `[4,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 42 seats) | 40 · 5100ms | — | **Furniture Upgrade (`x11`):** Yacht-teak steel-rimmed stadium tables + harbor shell chairs |
| **332** (L12) | 2 | **Message** · Gallery & Book Club Review | `[4,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 42 seats) | 40 · 5300ms | `Message` mode (3-blank notes) | — |
| **333** (L13) | 2 | **Vocab** · Psychology & Inner Life | `[4,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 42 seats) | 41 · 5100ms | — | — |
| **334** (L14) | 2 | **Vocab** · Identity & Human Behavior | `[4,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 42 seats) | 41 · 5100ms | — | — |
| **335** (L15) | 2 | **Review** · Mid-World SRS Check | `[4,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 42 seats) | 43 · 5100ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **336** (L16) | 2 | **Boss** · Mid-Boss: Salon & Archive | `[4,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 42 seats) | 45 · 4900ms | Mid-World `Boss` (`+4` base weight) | — |
| **337** (L17) | 3 | **Vocab** · Society & Community Fabric | `[6,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 44 seats) | 41 · 5100ms | — | **Walls, Windows & Planters (`x17`):** Rope swag + brass lantern between portholes; sconce backplates/halos; accented plates; ornate palm pot + **Pre-Colored Chairs (`x17+`)** |
| **338** (L18) | 3 | **Grammar** · Nominalization & Clauses | `[6,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 44 seats) | 41 · 5100ms | — | — |
| **339** (L19) | 3 | **Vocab** · Abstract Perspectives & Glue | `[6,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 44 seats) | 41 · 5100ms | — | — |
| **340** (L20) | 3 | **Vocab** · Movements, Values & Culture | `[6,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 44 seats) | 41 · 5100ms | — | — |
| **341** (L21) | 3 | **Grammar** · Past Counterfactuals | `[6,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 44 seats) | 41 · 5000ms | — | — |
| **342** (L22) | 3 | **Message** · Film & Psychology Column | `[6,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 44 seats) | 41 · 5200ms | `Message` mode (3-blank notes) | — |
| **343** (L23) | 3 | **Vocab** · Aesthetic & Tone Adjectives | `[6,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 44 seats) | 41 · 5100ms | — | **Dining Floor + Center Rug (`x23`):** Slate terrazzo → diamond compass tiles + indigo oval centerpiece rug |
| **344** (L24) | 3 | **Review** · Global SRS Recall | `[6,6,6,6,6,4,4,6]` (3 Patio + 5 Indoor, 44 seats) | 43 · 5100ms | SRS Global Recall (`70/30` all prior / current) | — |
| **345** (L25) | 4 | **Vocab** · Analytical & Reflective Verbs | `[6,6,6,6,6,6,4,4,6]` (3 Patio + 6 Indoor, 50 seats) | 41 · 5100ms | — | — |
| **346** (L26) | 4 | **Vocab** · Cultural Critique & Idioms | `[6,6,6,6,6,6,4,4,6]` (3 Patio + 6 Indoor, 50 seats) | 41 · 5100ms | — | — |
| **347** (L27) | 4 | **Grammar** · Academic & Literary Clauses | `[6,6,6,6,6,6,4,4,6]` (3 Patio + 6 Indoor, 50 seats) | 41 · 5000ms | — | — |
| **348** (L28) | 4 | **Vocab** · Intellectual Discourse Finale | `[6,6,6,6,6,6,4,4,6]` (3 Patio + 6 Indoor, 50 seats) | 42 · 5100ms | — | — |
| **349** (L29) | 4 | **Message** · Literary Symposium Dispatch | `[6,6,6,6,6,6,4,4,6]` (3 Patio + 6 Indoor, 50 seats) | 42 · 5200ms | `Message` mode (3-blank notes) | — |
| **350** (L30) | 4 | **Review** · World 11 SRS Gauntlet | `[6,6,6,6,6,6,4,4,6]` (3 Patio + 6 Indoor, 50 seats) | 44 · 5100ms | SRS Global Recall (`70/30` all prior / current) | — |
| **351** (L31) | 4 | **Rush** · Cultural Festival Rush | `[6,6,6,6,6,6,4,4,6]` (3 Patio + 6 Indoor, 50 seats) | 47 · 4800ms | `Rush` mode (`+5` base weight) | — |
| **352** (L32) | 4 | **Boss** · Solid B2 Culture Boss | `[6,6,6,6,6,6,4,4,6]` (3 Patio + 6 Indoor, 50 seats) | 50 · 4700ms | World Finale `Boss` (`+8` base weight) | — |

### World 12: Idioms, Essays & B2 Fluency *(Unlock: 484★ · Shifts 353–384 · Scale: 7→8 tbl · Spawn: 5200→4600ms · W12 L2–32 `EXPANDED` (Plush Booths))*
| Lv (In W) | Act | Type & Title | Floor Layout & Seats | Base Wt / Spawn | Introduces (Gameplay) | Introduces (Decoration) |
|---:|:---:|---|---|---:|---|---|
| **353** (L1) | 1 | **Vocab** · Global Markets & Trade | `[4,6,6,6,4,6,4]` (7 tbl, 36 seats) | 42 · 5100ms | Floor reset to 7 tbl (36 seats, `STANDARD` room) | **W12 Base Theme:** Imperial magenta-plum & gold *(reuses W8 `starry` windows, `bonsai` trays & Baroque scroll runner)*; cream/tan plaza diamonds |
| **354** (L2) | 1 | **Vocab** · Fiscal Policy & Growth | `[4,6,6,6,4,6,4]` (2 Booths + 5 tbl, 36 seats) | 42 · 5100ms | **Imperial Plush Lounge Booths (`W12 L2–32`, `EXPANDED`)**: 2 back-row `colorLocked` velvet booths (`0.70×` drain, `+20%` tips, `2.0×` bus) | **3D Velvet Banquettes:** Deep tufted velvet booths with gilded brass rails, finials, pillows & lock-crest |
| **355** (L3) | 1 | **Grammar** · Verbs of Becoming | `[4,6,6,6,4,6,4]` (2 Booths + 5 tbl, 36 seats) | 42 · 5000ms | — | — |
| **356** (L4) | 1 | **Vocab** · Diplomacy & World Affairs | `[4,6,6,6,4,6,4]` (2 Booths + 5 tbl, 36 seats) | 42 · 5100ms | — | — |
| **357** (L5) | 1 | **Vocab** · Crises & Global Cooperation | `[6,6,6,6,4,6,6,4]` (2 Booths + 6 tbl, 44 seats) | 42 · 5100ms | — | — |
| **358** (L6) | 1 | **Grammar** · Aspectual Periphrases | `[6,6,6,6,4,6,6,4]` (2 Booths + 6 tbl, 44 seats) | 42 · 5000ms | — | **Host Carpet Upgrade (`x6`):** Gold double border & 4-point gala star medallions |
| **359** (L7) | 1 | **Vocab** · Rhetoric & Essay Craft | `[6,6,6,6,4,6,6,4]` (2 Booths + 6 tbl, 44 seats) | 42 · 5100ms | — | — |
| **360** (L8) | 1 | **Review** · Act 1 SRS Recall | `[6,6,6,6,4,6,6,4]` (2 Booths + 6 tbl, 44 seats) | 44 · 5100ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **361** (L9) | 2 | **Vocab** · High-Frequency Idioms I | `[6,6,6,6,4,6,6,4]` (2 Booths + 6 tbl, 44 seats) | 42 · 5100ms | — | — |
| **362** (L10) | 2 | **Vocab** · High-Frequency Idioms II | `[6,6,6,6,4,6,6,4]` (2 Booths + 6 tbl, 44 seats) | 43 · 5100ms | — | — |
| **363** (L11) | 2 | **Grammar** · B2 Discourse Cohesion | `[6,6,6,6,4,6,6,4]` (2 Booths + 6 tbl, 44 seats) | 43 · 5000ms | — | **Furniture Upgrade (`x11`):** Crown-beveled gilded Plaza Real banquet tables + imperial throne chairs |
| **364** (L12) | 2 | **Message** · Economic Summit Dispatch | `[6,6,6,6,4,6,6,4]` (2 Booths + 6 tbl, 44 seats) | 43 · 5200ms | `Message` mode (3-blank notes) | — |
| **365** (L13) | 2 | **Vocab** · Nuance, Irony & Register | `[6,6,6,6,6,6,6,4]` (2 Booths + 6 tbl, 46 seats) | 43 · 5100ms | — | — |
| **366** (L14) | 2 | **Vocab** · Precision B2 Verbs I | `[6,6,6,6,6,6,6,4]` (2 Booths + 6 tbl, 46 seats) | 43 · 5100ms | — | — |
| **367** (L15) | 2 | **Review** · Mid-World SRS Check | `[6,6,6,6,6,6,6,4]` (2 Booths + 6 tbl, 46 seats) | 45 · 5100ms | SRS Review (`50/50` current / prior 2 worlds) | — |
| **368** (L16) | 2 | **Boss** · Mid-Boss: World Summit | `[6,6,6,6,6,6,6,4]` (2 Booths + 6 tbl, 46 seats) | 47 · 4800ms | Mid-World `Boss` (`+4` base weight) | — |
| **369** (L17) | 3 | **Vocab** · Editorial & Commentary | `[6,6,6,6,6,6,6,4]` (3 Booths + 5 tbl, 46 seats) | 43 · 5100ms | **3rd Back-Row Plush Lounge Booth** activates (`W12 L17–32`) | **Walls, Windows & Planters (`x17`):** Brass canopy + crimson theater drape & gold orb; sconce backplates/halos; accented plates; gold bonsai tray trim + **Pre-Colored Chairs (`x17+`)** · Full 3-booth back-row Imperial Plush gallery |
| **370** (L18) | 3 | **Grammar** · Subtle Change-of-State | `[6,6,6,6,6,6,6,4]` (3 Booths + 5 tbl, 46 seats) | 43 · 5000ms | — | — |
| **371** (L19) | 3 | **Vocab** · Precision B2 Verbs II | `[6,6,6,6,6,6,6,4]` (3 Booths + 5 tbl, 46 seats) | 43 · 5100ms | — | — |
| **372** (L20) | 3 | **Vocab** · Formal Transitions & Connectors | `[6,6,6,6,6,6,6,4]` (3 Booths + 5 tbl, 46 seats) | 43 · 5100ms | — | — |
| **373** (L21) | 3 | **Grammar** · Aspectual Mastery | `[6,6,6,6,6,6,6,4]` (3 Booths + 5 tbl, 46 seats) | 43 · 5000ms | — | — |
| **374** (L22) | 3 | **Message** · Editorial & Counterpoint Note | `[6,6,6,6,6,6,6,4]` (3 Booths + 5 tbl, 46 seats) | 43 · 5200ms | `Message` mode (3-blank notes) | — |
| **375** (L23) | 3 | **Vocab** · High-Impact B2 Adjectives | `[6,6,6,6,6,6,6,4]` (3 Booths + 5 tbl, 46 seats) | 43 · 5100ms | — | **Dining Floor + Center Rug (`x23`):** Plaza diamonds → gold-bordered imperial star diamonds + plum/gold royal banquet centerpiece rug |
| **376** (L24) | 3 | **Review** · Global Archive SRS Recall | `[6,6,6,6,6,6,6,4]` (3 Booths + 5 tbl, 46 seats) | 45 · 5100ms | SRS Global Recall (`70/30` all prior / current) | — |
| **377** (L25) | 4 | **Vocab** · Figurative Phrases & Fluency | `[6,6,6,6,6,6,6,6]` (3 Booths + 5 tbl, 48 seats) | 44 · 5100ms | **Max 48-Seat Imperial Floor** (`[6,6,6,6,6,6,6,6]`: 3 Plush Booths + 5×6p tables) | — |
| **378** (L26) | 4 | **Vocab** · Strategy, Leadership & Vision | `[6,6,6,6,6,6,6,6]` (3 Booths + 5 tbl, 48 seats) | 44 · 5100ms | — | — |
| **379** (L27) | 4 | **Grammar** · B2 Essay & Reading Synthesis | `[6,6,6,6,6,6,6,6]` (3 Booths + 5 tbl, 48 seats) | 44 · 5000ms | — | — |
| **380** (L28) | 4 | **Vocab** · Capstone B2 Fluency Lexicon | `[6,6,6,6,6,6,6,6]` (3 Booths + 5 tbl, 48 seats) | 44 · 5100ms | — | — |
| **381** (L29) | 4 | **Message** · Diplomatic & Essay Capstone | `[6,6,6,6,6,6,6,6]` (3 Booths + 5 tbl, 48 seats) | 44 · 5200ms | `Message` mode (3-blank notes) | — |
| **382** (L30) | 4 | **Review** · Grand 4,000-Word SRS Gauntlet | `[6,6,6,6,6,6,6,6]` (3 Booths + 5 tbl, 48 seats) | 46 · 5000ms | SRS Global Recall (`70/30` all prior / current) | — |
| **383** (L31) | 4 | **Rush** · B2 Fluency Speed Gauntlet | `[6,6,6,6,6,6,6,6]` (3 Booths + 5 tbl, 48 seats) | 49 · 4700ms | `Rush` mode (`+5` base weight) | — |
| **384** (L32) | 4 | **Boss** · CEFR B2 Graduation Gala | `[6,6,6,6,6,6,6,6]` (3 Booths + 5 tbl, 48 seats) | 52 · 4600ms | **Grand Finale `Boss`** (campaign-peak `4600ms` spawn, 48-seat Imperial floor) | — |

---

## 3. In-Level Objectives, Diamonds, Global Quests & Cosmetics (`shiftObjectives.ts`, `questsEngine.ts`, `diamondShopCatalog.ts`)

- **In-Level Shift Objectives (`shiftObjectives.ts`):**
  - Assigned across all star difficulties (`1★–3★`) on selected quiet `Vocab` / `Grammar` campaign shifts (`levelInWorld` in `7, 10, 13, 19, 26`) starting in World 1.
  - **Skill-Only Pool:** `COLOR_MATCH`, `HYDRATED` *(W2+ Drink Cooler)*, `SATISFIED` (5♥ checkouts), `FANCY` *(W7+ Bistro Stylist, excludes Counter Bar)*, `SMARTY` (consecutive right answers), `CHAIN_MASTER` (continuous `×3`–`×5` same-action streak; resets to `0` if broken before completion), `FLAWLESS_HOST` (`0` angry departures), and `BIG_SPENDER` (`4`–`5` in-level upgrades bought, `W3+ 2★/3★`).
  - **Runtime & UI Rules:** Plays the SRS / Review OST (`relaxing_jazz`), displays an icon-first `ShiftObjectiveHud` stamp during the 3s shift intro that glides to top-left HUD, awards instant bonus shift cash + tips on mid-shift completion, and fails the shift (`OBJECTIVE_FAILED`) if incomplete when the floor clears. Tables enforce strict single-bubble priority (`DioramaTableBubblesSVG`) so one request finishes before the next bubble appears.
- **Diamonds & Global Quests (`questsEngine.ts`, `questBuilder.ts`, `QuestsModal.tsx`):**
  - Diamonds (`💎`) are earned exclusively via Quests (accessible inline next to `Service Map` on Main Menu, Pause Menu, Service Map, and Study Hub).
  - **3 Cycling Slots (`4` with QoL):** Multi-shift cumulative targets (4–5× paced across cycling/daily/weekly tiers) plus campaign-targeted quests (*Complete N shifts in unlocked World W*, *Clear unlocked Shift X on 3★*, *Clear unlocked Shift X with 0 mistakes*); claiming immediately cycles in a fresh quest. Includes a **20-minute free refresh cooldown** (`10m` with QoL; no instant diamond reroll).
  - **Daily Quests + Daily Streak 🔥:** 3 daily quests reset per calendar day; clearing all 3 awards `+10 💎` bonus and advances the Streak 🔥 (with milestone chests at Days 3 `+10 💎`, 7 `+25 💎`, 14 `+40 💎`).
  - **Weekly Quest:** Giant cumulative objective resetting Mondays (`35–50 💎`).
- **Diamond Shop (`diamondShopCatalog.ts`, `DiamondShopSection.tsx`):**
  - **Reveal Tokens (`2 💎` single / `8 💎` 5-pack):** Alternative payment choice alongside shift cash inside `OrderTicketDrawer`.
  - **One-Shift Boosters:** **Calm Bell (`3 💎`)** restores `+1♥` once per shift to all waiting & seated guests; **Opening Capital (`4 💎`)** toggles `+$250` starting shift cash from Service Map; **Streak Shield (`5 💎`)** automatically saves Daily Streak on a single missed day.
  - **Permanent QoL (`100 💎` each):** **4th Cycling Quest Slot** (`extra_quest_slot`) & **Fast Refresh `20m → 10m`** (`fast_quest_refresh`).
  - **Cosmetic Skins:** Equippable **Tip Jar Skins** (`Classic Glass`, `Crystal Prism 18💎`, `Rosy Ceramic 22💎`, `Golden Amphora 30💎`) and **3D Server/Chef Outfits** (`Classic Bistro`, `Matcha Café 20💎`, `Royal Gold 25💎`, `Midnight Tux 30💎`).

