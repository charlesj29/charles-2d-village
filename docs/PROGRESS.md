# Progress

## Current status

- **Milestone:** M4 — Polish & handover ✅ complete. **All milestones (M0–M4) delivered.**
- **What works:** opening the site (`/`, tab title "Charles Jonathan · Flutter Engineer" with a cottage icon) shows a "Cooking…" loading
  screen, then drops you in front of the cabin on the baked 96×96 island, full screen with
  no site chrome. Walk with WASD/arrows, run with Shift, zoom with +/− (starts three steps out,
  the user's preferred view). The controls hint fades after your first steps. F3 (dev
  server only) shows the FPS under the clock. R
  or the dice button visits a random generated island (`/?seed=N`, shareable); Home returns to
  the default island. On phones: a tap walks there, a drag brings up a joystick under the
  thumb, a round interact button, + / − zoom buttons, a settings gear and a closer camera.
  Every other address redirects to `/`. Production console is empty; ~240 FPS on GPU (headless, uncapped);
  renderer memory stays flat across regenerations. Smooth character animation (walk, run,
  breathing, blinking) and looping chill music composed in code (top-left mute button / M).
- **Visual overhaul complete** (user request, `pixel_art_visual_overhaul_prompt.md` + a cozy
  16-bit reference image, style only): soft shadows, calmer grass with dithered patches,
  natural paths, leaf-cluster trees + a giant forest tree, a 6×4 reference-style cottage,
  refined explorer with idle breathing, props by the house, stumps and branches, rocky coastal
  ledges, warm palette. The user approved it.
- **Portfolio roadmap (2026-11-21):** M6 Interiors ✅ (walk into the cottage; village house
  doors are locked). M8 Compact island ✅ (96×96, default seed 4178021422 since 2026-11-28, R / dice / Home and
  shareable `?seed=` links for everyone). M7 Developer's Studio ✅ (filled with the CV in M5).
  M9 Guidance ✅ (villager hints, signposts, studio marker). M5 Portfolio content ✅
  (Charles's CV in the studio's panels). M10 Phones + quick view ✅ (tap to walk, phone
  framing, Résumé page, link previews). M11 launch: hosting ✅ (GitHub Pages, deployed on every
  push to `master`); a custom domain is ready to switch on (`PAGES_DOMAIN`) when the user has one.
  Real-phone check is the user's.
- **M4 follow-ups resolved (2026-11-21):** the user measured ~240 FPS with F3 on their laptop;
  the project is pushed to GitHub `origin/master` (the only branch; `main` no longer exists). Push only
  when the user asks. **Next:** pick new work from `docs/ROADMAP.md` with the user.
- **Postman (agreed 2026-12-01):** the post office and his day ✅, letters in the cottage mailbox ✅.
  **Next:** pick new work from `docs/ROADMAP.md` with the user.
- **Lumberjack + night owl (agreed 2026-12-05, looks approved from a picture):** the night owl as a
  young angler ✅, the lumberjack with his cabin and his stump at the campfire ✅.
  **Next:** pick new work from `docs/ROADMAP.md` with the user.
- **Livelier village (agreed 2026-12-05, art approved from a picture):** market morning ✅, afternoon tea ✅, festival evenings ✅.
  **Next:** pick new work from `docs/ROADMAP.md` with the user.
- **Seasons (agreed 2026-12-06):** all five phases ✅ (season clock from the visitor's calendar, the
  look of each season blended in, snow and petals and leaves, life through the year). Seasonal
  festivals are left for later (every roof and top has its winter snow since 2026-12-10). **Next:** pick new work from `docs/ROADMAP.md`.
- **Slow living (agreed 2026-12-05):** tea at the cottage, sleeping until morning, sitting together ✅;
  the owl and frogs ✅, the boat and the cat's day ✅, tunes for the time of day and village sounds ✅,
  the kid redrawn, a cozier cottage and polish ✅ (not pushed yet: the user said hold).
  **Next:** pick new work from `docs/ROADMAP.md` with the user.
- **Village scenery (agreed 2026-12-07, pictures approved):** a brook with a footbridge ✅, a
  lighthouse on every island ✅. **Next:** pick new work from `docs/ROADMAP.md` with the user.
- **Notice board + windmill (agreed 2026-12-08, built directly: the user checks them afterwards):**
  both ✅. Small art touches after them ✅ (the day's poster on the board, the lighthouse's shadow,
  life at the windmill, beach details and crabs, reeds and lily pads). Winter on the last bare tops
  and meteor shower nights ✅ (2026-12-10). A livelier village ✅ (2026-12-10: the keeper's chore by
  season, readers at the notice board, village gossip). All pushed 2026-12-10. Lanterns after dark
  and the kid's kite ✅, a fish journal, northern lights and dragonflies ✅ (2026-12-10), pushed.
  A bigger batch ✅ (2026-12-11: the visit remembered, thunder, snow footprints, bench birds, umbrellas,
  the puppy and the postman, a visitor off the boat), not pushed. Winter lights ✅, New Year by the lake ✅
  the tea house ✅ and accessibility settings ✅ (2026-12-11), pushed. Postcards ✅, shell
  collecting ✅ and a faster first load ✅ (2026-12-11), ice skating ✅, geese flying south ✅ and ice
  fishing ✅ (2026-12-12): all pushed 2026-12-12. The journal's Moments page ✅ (2026-12-12),
  pushed. A shy fox at night ✅ (2026-12-12), pushed. Signs of the fox ✅, cocoa by the rink ✅ and the spring
  picnic ✅ (2026-12-12), not pushed. The flower arch ✅, the blossom lane ✅, the village
  square ✅, the golden hour ✅, what's coming up under the clock ✅ and lanterns on the lake ✅
  (2026-12-12), all pushed on 2026-12-30.
- **A livelier village (agreed 2026-12-30, built directly):** walk into the bakery ✅, a travelling
  merchant ✅, a second kid ✅, villagers notice you ✅, the harvest table ✅, pushed 2026-12-30.
- **A more gorgeous island (agreed 2026-12-30, built directly):** a richer sea ✅,
  flower meadows ✅, glowing paths ✅, the orchard and its beehives ✅, pushed 2026-12-30.
- **A village inn (agreed 2026-12-30, built directly):** ✅ 2026-12-31, pushed.
- **Redrawing the older art (agreed 2026-12-31; new features on hold):** trees, bushes, grass, sand and
  paths ✅ (D90), village things, rocks and stumps ✅ (D91), the lake, gates, notice board, log seats and stone lanterns ✅ (D92) 2026-12-31, pushed.
  You, the villagers and the kids ✅ (D93) 2026-12-31, pushed. The animals, chubby as the user likes
  them ✅ (D94) 2026-12-31, pushed. The inside of the
  cottage and studio ✅ (D95) 2027-01-01, pushed. The houses ✅ (D96) 2027-01-01,
  pushed. The brook ✅ (D97) 2027-01-01, pushed. The farm
  buildings ✅ (D98) 2027-01-01, pushed. The shore and
  lookout ✅ (D99) 2027-01-01, pushed. Inside the inn and
  the bakery ✅ (D100) 2027-01-01, pushed. The fish and small things
  (picnic, harvest, festival, cocoa) ✅ (D101) 2027-01-01, pushed.
  The redraw list is done.
- **Your cottage fills up (agreed 2027-01-01, preview picture approved):** the best fish, a picture for each
  moment, the beach finds and the apples on show at home ✅ (D102) 2027-01-01, pushed.
- **Friends with the animals (agreed 2027-01-01):** stroke the cat and the puppy, feed the ducks ✅ (D103)
  2027-01-01, pushed. **Next:** see the portfolio plan below.
- **Portfolio features (agreed 2027-01-01; for recruiters, "strong Flutter engineer, creative and careful",
  stories without numbers, no online service):** 1. quick tour and direct links ✅ (D104) 2027-01-01,
  pushed. The message box made more game-like ✅ (D105) 2027-01-01, pushed. First impressions for recruiters ✅ (D106: share picture, screenshots shown
  first, tab title, GitHub page) 2027-01-01, pushed. Links that open before the island, a backup page without it, no FPS on the live
  site ✅ (D107) 2027-01-01, pushed. **Next:** 2. project stories (waiting for the user's notes:
  Tokoplas and Poly first), 3. a small Flutter app, written by the user, on a studio phone.
- **A finer village (agreed 2027-01-01, built directly):** curved shores, soft paths and a path to every door ✅ (D108),
  and real lamplight at night ✅ (D109), 2027-01-01, pushed.
  Then, also built directly: a cosier village centre with stone lanes, hedges and gardens ✅ (D110), and a
  deeper forest ✅ (D111), and ducks and an owl that fly in and out ✅ (D112), 2027-01-01, pushed.
  Animals in the woods: squirrels, a shy deer and a hedgehog ✅ (D113) 2027-01-01, pushed.
  The lake as a mirror: trees, ducks, people and the sky in the water ✅ (D114) 2027-01-01, pushed.
  The views from the lookout and the lighthouse redrawn: sky, sea and railings ✅ (D115) 2027-01-02, pushed.
  No more flash of the room when you leave a house ✅ (D116) 2027-01-02, pushed.
  Better controls on phones: two thumbs, a joystick that comes along, marks, taps that forgive ✅ (D117) 2027-01-02, pushed.
- **It feels like a village (agreed 2027-01-02, built directly, in this order):** market mornings ✅ (D118), five new
  neighbours ✅ (D119), people who know each other ✅ (D120), 2027-01-02, pushed.
  No more flash on the way to another island, or before the first one ✅ (D121) 2027-01-02, pushed.
  Events for a bigger village: a seat for everybody at the campfire, the harvest table, the picnic and the cocoa stand ✅ (D122)
  2027-01-02, pushed.
- **A calmer village (agreed 2027-01-02, built directly):** a slower day, 8 minutes instead of 5 ✅ (D123)
  2027-01-02, pushed. Homes that are lived in: doors that swing open, a rest at home over
  midday, shadows behind the lit windows, smoke where somebody is in ✅ (D124) 2027-01-02, pushed.
  You belong here: small favours for the villagers, who become your friends ✅ (D125) 2027-01-02, with help finding them (face, words, tap to walk, marker at the edge), pushed.
  Inside the tea house and the post office ✅ (D126) 2027-01-02, pushed.
  Inside Old Tom's farmhouse, with dinner at midday ✅ (D127) 2027-01-02, pushed.
  Inside the family's house ✅ (D128) 2027-01-02, pushed.
  Inside the windmill ✅ (D129) 2027-01-02, pushed.
  Poppy and Nell's house ✅ (D130), Bram's cabin ✅ (D131), a room upstairs at the inn ✅ (D132) and the check of every room ✅ (D133)
  2027-01-02, pushed.
- **Life across the whole island (agreed 2027-01-02, built directly)** ✅ (D134) 2027-01-02, pushed.
- **Chill places (agreed 2026-11-28):** hot spring ✅, beach campfire ✅, stargazing lookout ✅. **Next:** pick
  new work from `docs/ROADMAP.md` with the user.

## Milestones

- [x] **M0 — Foundation:** scaffold, ESLint layer rules, Prettier, Vitest, routing, empty
      canvas, docs
- [x] **M1 — World data & generation:** seeded RNG, registries, world data, pipeline +
      validation, tests, coloured-tile render
- [x] **M1.5 — Fixed world (user request):** site opens into the world; world loaded from a
      baked, chunked map file; 192×192; trails, dock, rocks; seed tools dev-only
- [x] **M2 — Visuals:** procedural sprite atlas, chunked tilemap, autotiled shorelines,
      sprites for trees/flowers/rocks/cabin/dock, depth ordering, animated water, pixel-perfect
      ortho camera
- [x] **M2.5 — Classic art pass (user request):** handheld-RPG-inspired original art, big
      2×2 trees, mixed forests, swaying flowers, cabin fence + mailbox, handheld-like zoom
- [x] **M3 — Player:** input, 4-direction walk animation, movement + collision with sliding,
      spawn at door, camera follow with bounds
- [x] **M4 — Polish & handover:** HUD (controls hint), debug overlay (F3), dev regenerate key
      (R → new dev-preview seed), 60 FPS check, resource cleanup check, final docs + roadmap

## User decisions that override PROJECT_BRIEF.md (2026-11-20/21)

- The site opens straight into the world at `/` (brief: `/` home, `/games/island` game).
- The world is fixed: always the same layout, loaded from a baked map file (brief: random seed
  unless `?seed=` given, seed shown in the HUD). Since M8 visitors can also open generated
  islands (R, dice button, `?seed=`); the baked seed-46 island is home. No seed on screen.
- Map size 96×96 since M8 (first 192×192; brief: 128×128), compact so the portfolio is a short walk; the map format must
  allow growing the world later.
- Classic handheld-RPG-inspired pixel art (Pokémon Emerald as a style reference only, no
  copying); big 2×2 trees; the initial view is three zoom steps out from the ~20-tiles-across
  framing ("press − three times", the user's preferred camera).
- 4-way movement: only the most recently pressed direction key moves the player (no
  diagonals).
- Player character: explorer with a cap, dark brown hair, orange/yellow outfit; walk + hold
  Shift to run. Redrawn in a chunky chibi handheld-RPG style after the user shared a style
  reference (style only — no copying of the reference character).
- No site chrome: no menu on the island, no `/games` page; every address redirects to `/`.
- Debug overlay (F3) shows only FPS and the player's tile, in dev and production (the brief
  asked for collision tiles too, dev only).
- Controls hint fades after the first walk; no seed or place name on screen; tab title
  "chilling"; loading text "Cooking…" / "Doing its magic…"; touch devices get a keyboard notice.
- Bigger cabin pinned with an authoring anchor (5×3, then a 6×4 reference-style cottage in
  the visual overhaul); camera starts three zoom steps out.
- Visual overhaul (2026-11-21): art stays drawn in code; a 6×4 reference-style cottage (door on
  the same trail tile); props by the house, stumps and fallen branches, rocky coastal ledges;
  the explorer keeps its design with refined style (softer outline, soft shadow, breathing).
- Background music composed in code (no files, no licences); mute button top-left plus M.
- The village is generated per seed: an irregular fenced outline, 2–3 tiles of space before
  the fence, the gate on the side facing the nearest trail; villagers are three new characters
  (farmer, girl, baker).
- A small fenced village north-west of the cottage (gate onto the trail): 3 houses 5 tiles wide
  around a green (stone/slate, log/moss, plaster/thatch), a well, haystacks, lamp posts that
  glow at night, a vegetable patch, flower pots, crates, barrels, stumps; 3 villagers who wander
  only inside the fence, avoid each other and (since M9) hint at the studio (no reply choices).
- Day/night: a full day is 12 minutes; a top-left button (above music) cycles Auto / Always
  day / Always night; the F3 readout (top-right) also shows the time.
- Interaction with Space (first E, changed by the user); a small down-arrow marks what you can
  interact with; messages have no reply choices and show a blinking ▼. Mailbox: "It's empty.".
- Features chosen by Claude (user delegated): trails, lake dock, rocks; smooth shorelines in
  M2. A stream was first rejected because the brief requires the lake not to touch the sea; the
  brook (2026-12-07) rises from a spring inland and only runs into the lake, never near the sea.

## Session log

### 2027-01-01 — Animals in the woods (user request)

- **Done:** squirrels by day (seven homes; digging, nibbling, carrying nuts up a tree), a shy deer grazing at the edge of the woods
  at dawn and some evenings, and a hedgehog after dark that curls up when anyone is near. Natural shapes in the soft style (D113).
- **Fixed on the way:** the deer walked over a squirrel, and a squirrel dashed through the postman; the animals now wait for
  each other or go round (the fox too).
- **Checked by:** `forestLife.test.ts`, `forestAnimals.test.ts`, `nobodyOverlaps.test.ts`, overlaps on six islands at three hours; the
  browser (all seasons, dawn to night, phone size, a generated island, ~240 FPS, no console messages).

### 2027-01-01 — A hunt for hidden bugs (user request)

- **Hens stuck after rain:** they huddle by the hen house in a shower, and afterwards each one had somebody on
  every tile round it, so the whole flock could stand frozen for hours. Close together only bodies count
  now, a blocked bird sidles along one side, and one boxed into a corner nudges its way out
  (`core/systems/animals.ts`). They also stand on each other far less than before.
- **Vanishing in one frame:** butterflies, dragonflies, the little birds and the seagulls now fly up and away when
  their hour, weather or season ends, and back down again (`render/comeAndGo.ts`). Fireflies go between two
  blinks, and each bee finishes its trip and goes into the hive (`beeKeepsOut`).
- **Small animals and frogs:** rabbits, the cat and the puppy could sit on a frog; now it leaps off for them too.
- **Left as it is:** the ducks still go in one frame when the lake freezes (once each winter), and so does the
  owl at nightfall and dawn; both would need flying pictures.
- **Checked by:** running whole days in all four seasons and 28 generated islands; `hensAfterRain.test.ts`,
  `comeAndGo.test.ts`, `bees.test.ts`; the browser. Pushed.

### 2027-01-01 — Frogs and crabs leave properly (bug found by the user)

- **Was wrong:** a frog by the lake was simply hidden when you came within 1.6 tiles, so it vanished in
  front of you; the beach crabs had the same fault.
- **Done:** a frog leaps into the lake with a splash and rings, early enough that not even a runner reaches it,
  and climbs out again once everybody is gone; a crab digs itself into the sand and comes up again
  (`render/shyAway.ts`, `frogLeap.ts`, `LakeFrogs.tsx`; `NightCritters` is now `NightOwl`). They mind villagers
  and kids too, and leave the same way when the ground dries or night falls. Pushed.
- **Verified:** tests (never blinks in or out, a runner, coming back, who counts as near); browser: walked and
  ran at a frog, walked at a crab, watched the frog come back; console clean.

### 2026-12-31 — The village inn (user request)

- **Done:** the Sleepy Fox, a timbered inn with a purple roof by the flower arch, open 10:05 AM to 2:25 AM.
  Inside: a stone hearth with the soup pot over the fire, two armchairs, two tables, a counter with
  stools, stairs up to the rooms. The innkeeper stirs, fills bowls and brings them to whoever sits
  down, you too (the season's soup). Its windows stay lit until closing time.
- **Who comes:** in the rain, everyone whose plans it spoils. On the 3rd evening of a season (nothing on out of
  doors) it is music night: three villagers come straight after work, and the night owl plays by the
  fire. After a campfire or a festival a few come for a late bowl. They come in by the door, take a
  chair, eat, talk, and go home at their own time.
- **Also:** the 19th moment, the notice board, the note under the clock, gossip and what villagers say afterwards.
- **The map:** re-baked; only the inn was added (and the wild growth under it went). 25 of 30 generated islands
  tried have one; the others have no room near the village.
- **Also fixed:** at the market stall, someone still on the way could be shut out by the next in line for good. Now
  whoever stands in the line already steps up first.
- **Changed with it:** the 3rd evening used to be round the well; villagers whose turn it isn't still gather there.
- **Checked in the browser:** outside by day, night and winter; inside by day, in the rain, on music night, desktop
  and phone size; about 240 FPS, no console messages. Not on a real phone.

### 2026-12-30 — Orchard and beehives (user request)

- **Done:** Old Tom's orchard, just below the farmhouse: five apple trees in two rows and three straw beehives.
  White blossom in spring, small green apples in summer, ripe red ones in autumn (Space or "Pick" gives you
  one to eat as you walk; a basket stands by a tree), snow in winter. Bees fly between the hives, the
  trees and the flowers on dry spring and summer days. The trees and hives say something different each
  season, villagers notice the apple in your hand, and the ripe apples are in the autumn gossip.
- **The map:** re-baked; only the orchard was added (and the wild growth under it went). Most generated islands have
  one too (36 of 41 tried); a farm without room near it has none.
- **Also fixed:** two skaters on the bank could step onto the ice almost on top of each other, or hold each
  other back. Now the next one waits until the last has got going. Someone coming
  the other way down a lane could send a villager right round the village (late for the festival or the
  boat); now they wait a moment and squeeze past instead.
- **Checked in the browser:** all four seasons, night, desktop and phone size, a generated island; about
  240 FPS, no console messages. Not on a real phone.

### 2026-12-30 — Glowing paths (user request)

- **Done:** little stone lanterns beside the village paths and along the way to the cottage. At dusk they light one
  by one with the lamp posts, from the well outwards, each with a small pool of light; snow lies on them in winter.
- **Where:** worked out per island (13 on the default one, just a couple where the village is small), at the
  paths' edges. You bump into them; villagers and animals pass them without changing their way. The map
  file is unchanged.
- **Checked in the browser:** day, dusk, night and winter at desktop size, dusk at phone size; about 240 FPS, no
  console messages. Not on a real phone.

### 2026-12-30 — Flower meadows (user request)

- **Done:** drifts of wildflowers and tall grass on the open lawns: poppies and daisies in spring, lavender and
  buttercups in summer, golden grass and asters in autumn, frosted stems and seed heads in winter. Between
  seasons they turn plant by plant. The wind rolls over them, and they part where you walk.
- **Where:** off the paths, doorsteps, the kids' field and every event's ground (`core/game/eventGround.ts`). You,
  villagers and animals walk right through them. Every island has them; the map file is unchanged.
- **Checked in the browser:** all four seasons, night, a season change and a generated island at desktop size, and
  spring at phone size; about 240 FPS, no console messages. Not on a real phone.

### 2026-12-30 — A richer sea (user request)

- **Done:** the sea goes from clear turquoise at the beach through blue to deep blue, in dithered bands that
  follow the coast. Waves roll in and break white on the beach, longer swells roll further out, and the sun
  glints on them (gold when it's low). Rain makes it choppier, winter colder. With reduce motion on it rolls slower.
- **Glowing waves:** on the first two nights of summer, 8:10 PM to 2:50 AM, rain or shine. Also on the notice board,
  in the note under the clock and the gossip, and the journal's 18th moment.
- **How:** all in the tilemap shader (`render/seaShader.ts`, `seaDepth.ts`, `seaMood.ts`); no new meshes. Config
  `render.sea` and `glowingSea`. The lake is as it was.
- **Checked in the browser:** midday, sunset, glowing night, rain, winter and a generated island, at desktop size, and
  day and glowing night at phone size; about 240 FPS, no console messages. Not on a real phone.

### 2026-12-30 — The harvest table (user request)

- **Done:** one dry autumn afternoon two villagers carry boards out to the grass near the well and put up a long table:
  trestles, boards, a cloth with a garland of leaves, two benches. The six villagers each bring a dish (you see
  it in their arms, then on the table) and sit down; there is a place for you in the middle, and they talk to you.
  At the end (or in the rain) the dishes go and the table is folded up. It stays as long as you sit at it.
- **Which day:** the 2nd day of autumn, or the 1st when the merchant is in the village on the 2nd.
- **Also:** on the notice board (two days ahead), in the note under the clock, in the gossip, and the journal's
  17th moment. No washing and no tea house that day, so everyone is free.
- **Tests:** `systems/harvest.test.ts` (the day, the hours, the place on seven islands) and `game/harvest.test.ts` (the
  whole afternoon on three islands, rain, sitting down, tapping, walking round it, the words).
- **Checked in the browser:** going up, laid, with you at it, in the rain, at desktop and phone size; about 240 FPS,
  no console messages. Not on a real phone.

### 2026-12-30 — Villagers notice you (user request)

- **Done:** right after hello, a villager may bring up what you've been doing: your latest fish, beach find or new
  journal moment, the bun in your hand, that you slept in, or that you've been away for days. Each thing
  comes from the first two or three villagers you talk to, each in their own words, and is old news after a day.
- **Also:** to bed after 1 AM, you now sleep in until about 8 AM (the boat's visitor and the merchant still
  come on such a morning: checked over eight days on two islands).
- **Tests:** `systems/noticing.test.ts` (who says what, when, and the words) and `game/noticing.test.ts` (talking to
  villagers, days away, the late night).
- **Checked in the browser:** the line for coming back after days away, at desktop and phone size; no console
  messages.

### 2026-12-30 — A second kid (user request)

- **Done:** the kid has a friend from another house: short dark hair, a striped shirt and shorts, and in winter a
  green coat and an orange hat. They rest, chase, splash and fly the kite together, build the snowman from
  both sides (a bit faster), and each hold a sparkler at the festival. New games: tag (they swap when
  caught) and hide-and-seek (one counts with their back turned; the puppy gives the hider away). On boat
  mornings all three run down to the dock and wave.
- **Fixed on the way:** in the rain the kid could stand outside for the whole shower, because the cat
  sheltered on their doorstep, the only way in. They now step past it.
- **Tests:** `playFriend.test.ts` (home and out again, near the kid, nobody walks through anybody, puddles and
  the snowman, tag, hide-and-seek, the boat, home past the cat); a soak over four days on eight islands.
- **Checked in the browser:** summer, spring and winter, dry and rain, desktop and phone size; about 240 FPS, no
  console messages.

### 2026-12-30 — A travelling merchant (user request)

- **Done:** one boat day a season (never in winter) a merchant in a plum hat steps off the morning boat with a
  tall pack, walks up to the village and unfolds a striped stall from it: boxes, boards, cloth, awning, goods.
  Open from about 10 AM to 3 PM just southeast of the well, with different goods in spring, summer and autumn.
  Villagers who are free come to look, two at a time, and chat across the counter; you can look over the
  goods and talk to the merchant. Then it is all packed away and the evening boat takes the merchant home.
- **Also:** on the notice board (two days ahead), in the note under the clock, in the village gossip, and the
  journal's 16th moment. In the rain the stall stays open, but nobody comes to look.
- **Tests:** `merchant.test.ts` (the days; the stall's place on many islands; the whole day from boat to boat;
  the customers; the pack; rain; the words), and the coming-up note agrees with the notice board.
- **Checked in the browser:** spring, summer and autumn, dry and in rain, setting up, open and packing, at
  desktop and phone size; about 240 FPS, no console messages. Not on a real phone.

### 2026-12-30 — Walk into the bakery (user request)

- **Done:** the baker's shop has an inside: a brick oven with live flames and a glow on the floor, a kneading
  table, shelves of bread, a counter with cakes behind glass, a chalkboard with the season's special, and a
  table for tea. The baker kneads, carries the dough to the oven and the bread to the shelves, and stands a
  while at the counter; you can talk to them at each job. A warm bun from the counter goes with you, also
  outdoors, smaller bite by bite. The door is open from 4:20 AM to 10:20 PM, with the windows lit; at
  night it is locked and says so.
- **Changed with it:** the baker is in the bakery before dawn and again mid-afternoon, and at the market
  stall from 8:40 AM to 2:50 PM (it was 6:30 AM); the stall opens at 8:25 AM.
- **Tests:** `bakeryRoom.test.ts` (the hours, by keys and by tap; the round of jobs, smooth and never into
  furniture or you; coming and going by the door; talking; the bun; the chalkboard; tea).
- **Checked in the browser:** before dawn, by day, in rain and late in the evening, at desktop size, and
  early in the morning at phone size; about 240 FPS, no console messages.

### 2026-12-12 — Lanterns on the lake (user request)

- **Done:** on the last evening of summer the village gathers on the lakeshore by the dock, each with a paper
  lantern in their hands. From 6:45 to about 9 PM they set them on the water one after another; the lanterns
  drift out over the lake, glow with a light on the ripples, and burn out one by one between 10:30 PM and 1 AM. Rain
  puts them out. It's on the notice board and its poster, in the gossip, in the note under the clock, and the
  journal's 15th moment. New Year by the lake comes first if it falls on that evening.
- **Changed with it:** no round-the-well evening and no tea on that day. With two things on at once, the note
  under the clock shows the one over soonest (so the lanterns before the meteor shower).
- **Tests:** `lakeLanterns.test.ts` (only that evening; room on every island with a shore; smooth drifting, always
  on the lake; gone by morning; the rain; New Year; the words), and the tea, sprite and note tests follow.
- **Checked in the browser:** dusk to 10:46 PM, at desktop and phone size; about 240 FPS, no console messages.

### 2026-12-12 — What's coming up (user request)

- **Done:** a small note under the clock: "Now Festival on the plaza", "4:15 PM Campfire on the beach" or,
  in the rain, "When it clears Festival on the plaza", with an arrow the way it lies. It covers the boat,
  the picnic, the skaters, the evening's gathering, the meteor shower and the northern lights; with two at
  once, the one over soonest. On phones the journal's "New in your journal" note moved down under it.
- **Tests:** `comingUp.test.ts` (each season's days, the rain, what an island lacks, and a whole year in
  step with the notice board).

### 2026-12-12 — A guide to the events (user request)

- **Done:** `docs/EVENTS.md`: every event and feature with its season, time and place (the 14 moments,
  the evenings' plan, the days for the boat, the visitor and the night sky by starting season, each
  season, an ordinary day, the fish). Times taken from `config.ts`; the day tables worked out with the
  game's own functions. Linked from the README; CLAUDE.md says to keep it in step.

### 2026-12-12 — The golden hour (user request)

- **Done:** item 3 of the same list (the last of the four). From the middle of the afternoon the light turns
  slowly golden, and the shadows of trees, houses, people and animals stretch to the east, longest as the sun
  sets. With the last light they fade away, and come back short by moonlight. Under rain clouds they
  stay short; clouds and birds in flight keep their shadows as they were.
- **In winter** a low sun turns the snow a soft pink (yellow light on blue snow only looked dirty).
- **Verified:** `npm run check`; in the browser from noon to night, in summer, spring and winter and in the
  rain; no drop in the frame rate (one shader does it for every shadow).

### 2026-12-12 — The village square (user request)

- **Done:** item 5 of the same list. The bare patch round the well is a proper little square now: rings of
  honey-coloured cobbles with rings of brick red, running under the benches and the market stall, a
  kerb where each path comes in. Round its edge stand stone flower beds and big flower pots: tulips in
  spring, mixed flowers in summer, chrysanthemums in autumn, berries in the snow in winter, when
  snow also lies between the stones.
- **Re-baked:** the home island (the same seed). Every island with a full-size plaza has a square, as
  wide as the gardens round it allow; beds and pots only stand where they leave the market queue, the dance
  floor, the doors and the paths free.
- **Tidied:** the seasons' exact-colour tables moved to their own file (`assets/seasonTurns.ts`).
- **Verified:** `npm run check`; a soak over 12 islands, two days each, against the same islands without it
  (the same errands get done, nobody newly stuck, the same festival places); in the browser in each
  season, at night and on a festival evening.

### 2026-12-12 — The blossom lane (user request)

- **Done:** item 2 of the same list. Cherry trees along the walk from the cottage up to the village, and on
  towards the well: all pink in spring, green with a few cherries in summer, gold in autumn, white with
  snow in winter. In spring a petal or two is always falling from each, in autumn a gold leaf.
- **Better season change:** blossoming trees (the wild ones too) now turn leaf by leaf; pink fading into
  green used to pass through grey.
- **Fixed on the way:** a fox's paw print could land a pixel or two onto the bare path.
- **Re-baked:** the home island (the same seed): eight cherry trees; only wild growth right by the path
  made way. Over half of the islands have a lane (it needs room for at least four trees).
- **Verified:** `npm run check`; 25 islands (nothing cut off, nothing built moved); in the browser in
  each season and halfway from one to the next.

### 2026-12-12 — The flower arch (user request)

- **Done:** item 1 of a list for a more beautiful village (the user picked 1, 2, 3 and 5, one commit
  each, built directly, the art in the island's own style). A wooden arch over the path up to the
  village, grown over with flowers: hanging wisteria in spring, roses in summer, red ivy in autumn,
  snow and berries in winter with twinkling lights after dark. You walk under it; its little lantern
  glows at night and lights the path.
- **Re-baked:** the home island (the same seed): only the arch came, and one pine by the
  path made way. About four islands in five have a path that suits it; the others have none.
- **Verified:** `npm run check`; 30 islands; in the browser in each season, by day and at night.

### 2026-12-12 — Spring picnic (user request)

- **Done:** item 5 of the new list. On dry afternoons early and midway through spring the keeper, the night owl, the
  baker and the lumberjack have a picnic on the grass near the village: the first to come brings the
  basket, then there is a gingham blanket with cake and sandwiches, and the others join as they finish
  work. Walk up (or tap the blanket) to sit down in the place they keep for you; they talk to you now
  and then. They stay till dusk, or leave a little sooner when there is a campfire to walk to; rain
  (or wet grass) calls it off. Villagers tell you about it. It is the journal's 14th moment.
- **Verified:** `npm run check`; a soak over 11 islands, three spring days each (a place on every one,
  all four sat down and were gone by dusk, and they still got to the evening's gathering on nearly every
  one); tests for the place, the
  seasons, the rain, sitting down and getting up, a tap; in the browser, clean console.

### 2026-12-12 — Cocoa by the rink (user request)

- **Done:** item 3 of the new list. While the lake is frozen a little stand with a big copper pot of
  cocoa waits on the bank near where the skaters come off; it steams from late morning into the
  evening and its embers glow on the snow after dark. The day's skaters stop there for a cup, and
  when only one is skating the postman comes by and watches over his. Help yourself: your cup steams
  in your hand for a while (walk, skate or sit with it). Villagers mention it. The skating now ends
  a little sooner (6:15 pm), so there is time for a cup before the evening.
- **Verified:** `npm run check`; a soak over 11 islands, four winter days each (a stand on every one,
  every guest had a cup, nobody ever on its tile); tests for your cup, a tap on it, night, summer,
  the skaters and the postman; in the browser by day and at dusk, clean console.

### 2026-12-12 — Signs the fox was here (user request)

- **Done:** item 1 of the new list. In deep winter the fox leaves a single line of small paw prints on
  the snowy grass, from the tree it came out from, round the village and away. They last through the
  next day unless new snow fills them in. By day villagers talk about it: that something crept about,
  or what it was sniffing round (the bakery, the stall, the well, the post office, the notice board;
  only where it really stopped), and the prints while they last. The fox now usually stops at one of
  those things first.
- **Verified:** `npm run check`; tests for the trail lasting till morning, new snow filling it, no
  prints without snow, and the gossip only naming a real stop; in the browser the trail led to
  the well the villagers named; clean console.

### 2026-12-12 — A shy fox at night (user request)

- **Done:** item 7 of the new list, a fox (clearer than a hedgehog at this size). About once a dry
  night it slips out from behind a big tree near the village, trots in (leaping a garden fence in its
  way), stops one to three times to sniff, sit or look about, and slips away behind another tree.
  It stops and looks at you when it notices you and bolts for cover if you walk up to it; stand or
  sit still for two seconds and it puts up with you much nearer. Villagers scare it too. It goes home
  at daybreak or when it rains. Painted from the side, front and back, its eyes shining like the
  owl's. Seeing it is the journal's 13th moment, A Fox at Night. It uses dice of its own.
- **Verified:** `npm run check`; a soak over 12 islands and four nights each (never on anything solid, never
  within a tile of anyone; 30 islands all have dens it can reach); tests for the visit, bolting, keeping
  still, rain, and that nothing else on the island changes. In the browser: all three views, the
  leap, the dens (hidden whole), the note in the journal; clean console.

### 2026-12-12 — Moments in the journal (user request)

- **Done:** item 4 of the list. The journal has a third page, Moments: twelve special things you can
  be there to see, each counted when it's in sight (a storm's lightning or a real snowfall out of
  doors; geese, the kid's kite, skaters, the visitor, the campfire or festival evening once a couple
  have gathered, New Year fireworks within 10 tiles; fireflies on a spring or summer night near the
  lake; a meteor shower or the northern lights from up the lookout or the lighthouse). Seen again
  after two minutes of game time away counts again. Unseen ones show a silhouette and a hint (only
  what the game really does: the notice board does tell the boat, campfire, festival and meteor
  nights). The first sighting shows a small note at the top for a few seconds (no slide with reduce
  motion). Kept between visits (`island.moments`), on every island. ←/→ now turn through the three
  pages. Also: PROGRESS now says the six commits up to ice fishing are pushed (they were, 2026-12-12).
- **Verified:** `npm run check` (1,328 tests: detection of each moment, counting and the wait,
  the page, the save round trip; on the authoring island the campfire and festival evenings are
  seen among the real gathered villagers, fireflies by the lake at night only). In the browser the
  note showed and faded, and the page showed all twelve pictures; clean console.

### 2026-12-12 — Ice fishing (user request)

- **Done:** item 3 of the list (2 and 3, one commit each). While the lake is frozen, standing on the
  ice (or the dock), stopped, facing deep ice with more ice beyond it, Space ("Fish") cuts a hole
  and the line goes down through it: the float sits in a dark hole with a rim of broken ice. What
  bites is winter's fish plus two new ones that only come up through the ice: the arctic char by
  day and the burbot at night (painted like the others; the journal now has 11 kinds and says
  "Winter, by day, through the ice"). The angler says "through the ice", and in winter the notice
  board says "Biting through the ice" (before, it still said "at the dock" while the lake was frozen).
- **Verified:** `npm run check` (1,313 tests); in the browser the player fished from the middle of the
  frozen lake (facing right and up) with the float in its hole; clean console.

### 2026-12-12 — Geese flying south (user request)

- **Done:** item 2 of the list (2 and 3, one commit each). On autumn days, by day and when it's dry,
  a V of 5 to 9 geese now and then flies over the island heading south (leaning a little east or
  west), passing over where you are: it comes in from out of sight, wings beating out of step, its
  shadows far below, and is gone again ~15 s later. They call as they go (a few nasal honks, softer
  far off), on the birds' sound layer, so not indoors. About 1–3 flocks an autumn day, depending on
  the island; which stretches of the day bring one comes from a hash of the island and the time, so
  no other dice change and the rest of the island's day is as before.
- **Verified:** `npm run check` (1,308 tests); in the browser a flock crossed over the cottage with a
  clean console.

### 2026-12-12 — Ice skating (user request)

- **Done:** item 8 of the new list, built directly ("make sure that animation is smooth").
  - **The lake freezes** once winter is far enough in (`skating.fromWinter`), the middle as deep blue
    ice (`assets/seasonColours.ts`), and thaws only once nobody is on it. While frozen: no fishing
    on the lake, no fish leaps, the ducks are away (still simulated, so the island's day keeps its dice).
  - **You glide** out on the ice: push and coast, slowing to a stop, banks stop you on that axis;
    skating poses for every character in all four views (push strokes and a glide, blades on the
    boots), a scrape for each push, and fading skate marks on the ice. A tap out on the ice glides
    there and slows to stop on the spot.
  - **Villagers skate** on dry winter afternoons (`skating.from`–`to`): two of the keeper, the
    baker, the lumberjack and the owl by turns (not those at tea) walk to the rink's bank, skate out
    along a curve onto an oval loop, go round, and when it's time come back off along another curve.
    They ease up to speed, brake for anyone ahead (the player too), wait for a gap before joining,
    and glide in to the bank. A line for the owl's chat about the ice.
- **Smoothness:** the ways on and off meet the loop along its direction; paths are sampled every 1 px;
  a test checks that a skater's step never changes by more than a tenth of its length from one step
  to the next, all the way out, round and back (worst seen: under 0.05 px).
- **Verified:** `npm run check` (1,303 tests); 40 generated islands all have a rink (worst 7 ms to
  find); game tests on three islands (villagers on and off the ice by evening, never closer than 10 px);
  in the browser the player glides and leaves marks, two villagers skate the loop in the late
  afternoon and walk off to the evening gathering at dusk; clean console.
- **Limits:** skating needs a dry afternoon on a frozen day; a reload while out on the ice puts you
  back at your last spot on land.

### 2026-12-11 — A faster first load (user request)

- **Done:** item 8 of the list (6, 1 and 8). Build-only changes in `vite.config.ts` (D89):
  - The loading screen is written into index.html (`pages/loadingScreenHtml.ts`, a small inline script
    picks the season), so it shows with the first paint instead of after the first script; React swaps
    in its identical copy (a test keeps them the same).
  - React and Three.js (with React Three Fiber) get files of their own, which don't change when the
    game does: after a deploy a returning visitor downloads the game (~238 kB gzip) and the small
    first script (~34 kB), not Three.js (~237 kB) and React (~68 kB) again.
  - The game's files are preloaded from index.html (low priority), alongside the first script.
  - The old "chunk larger than 1200 kB" build warning is gone.
- **Measured** (headless Chrome, slow 4G, 4× slower CPU, production build, 3 runs each): loading screen
  ~0.8 s → ~0.4 s, game ~3.9 s → ~3.55 s.
- **Verified:** `npm run check`; the built page under the Pages prefix (`/slow-living/`) has the right
  addresses; the production build and the dev server load with a clean console; a screenshot at the
  first paint shows the winter cottage before any script ran; a one-line game change renames only the
  game's file and the first script.

### 2026-12-11 — Shell collecting (user request)

- **Done:** item 1 of the list (6, 1 and 8, one commit each). Each day 5 finds wash up on the open sand
  near the sea (spread out, clear of the dock), the same for everyone that day and new the next:
  - Eight kinds, common to rare: cockle shell, pink scallop, whelk, starfish and green sea glass (those
    two only right at the water's edge), sand dollar, blue sea glass, spotted cowrie. Each is a small
    sprite on the sand, a little bigger and brighter than the painted scenery shells, with a glint now
    and then (none with reduce motion).
  - Face one or stand on it: Space picks it up ("Pick up" on the phone button; a tap on one walks there
    and picks it up). The message names it, and a new kind says so with the count.
  - The journal (J) now has two tabs, Fish and Shore (← → turn between them): the Shore page lists
    every kind, with ??? and where to look for the ones not found yet (the rarest keep their secret).
    Kept between visits like the fish (`island.shoreFinds`). The button and the hint now say "Journal".
  - Code: `core/content/shore.ts`, `core/systems/shoreFinds.ts`, `core/systems/shoreJournal.ts`,
    `assets/paintShoreFinds.ts`, `render/ShoreFinds.tsx`, `render/shorePictures.ts`; config `shore`.
- **Verified:** tests (spots only on open sand by the sea and clear of the dock on the home island;
  5 a day, spaced, by-the-sea kinds only by the sea; the same per day and island; rarity; every
  generated island has some; Space and a tap pick one up; the journal page; remembering); browser: a
  starfish with its glint by the shore, the pickup message, the Shore page; `npm run check` green.

### 2026-12-11 — Postcards (user request)

- **Done:** item 6 of a new list (the user picked 6, 1 and 8, one commit each, built directly). P, or a
  new camera button in the HUD (in the gear menu on phones), takes a postcard of what's on screen:
  - The picture (only the island: the buttons and the clock aren't on it) in a cream card with a dark
    edge, "Greetings from the island" (or "from island N" on a generated one), the season and the time
    as the clock shows them, the site's address small underneath, and a perforated stamp with the
    season's mark under a faded postmark.
  - Save downloads it as a PNG (`island-postcard-<date>-<time>.png`); Share appears where the device can
    share files (phones). Esc or × closes it; the game waits meanwhile. The controls hint lists P.
  - Code: `render/PhotoCapture.tsx`, `ui/Postcard.tsx`, `ui/postcardPainter.ts`, `ui/postcard.css`,
    `core/content/postcard.ts`; the clock's time and season marks moved into `ui/clockFace.ts` (shared
    with the clock). Store `photoRequest`, `postcardShot`.
- **Verified:** tests (the card's layout for laptop, phone and small pictures; the store); browser: the
  postcard on a laptop and a phone (with Share), the full-size PNG checked up close, P opens it and Esc
  closes it; `npm run check` green.

### 2026-12-11 — Accessibility settings (user request)

- **Done:** item 9 of the list, the last of the four. A new button in the HUD (a figure with open arms;
  inside the gear menu on phones) opens a small panel:
  - **Reduce motion:** rain and snow fall at half speed with 40% of the drops and flakes (and fewer
    rings on the lake), lightning no longer flashes the scene (the thunder still rolls), and the
    message box's ▼ stops blinking. On a first visit it starts on if the device asks for less motion
    (`prefers-reduced-motion`).
  - **Text size:** Normal, Large or Larger (1.2× and 1.4×) for the message box's text.
  - Both are remembered for the next visit (`island.accessibility` in localStorage). Keys pressed while
    the panel is open stay in it (Space ticks the box, Tab moves, Escape closes) instead of walking or
    talking in the game.
  - Code: `ui/AccessibilityMenu.tsx`, `ui/accessibilityStorage.ts`, `render/weatherMotion.ts`; store
    `reduceMotion`, `textSize`. Config `accessibility`.
- **Verified:** tests (the stored choices read back, defaults from the device, broken values filled in;
  the weather's motion with and without; the store); browser: the panel on a laptop and a phone, ticked by
  default with reduced motion emulated, Larger text in a message, the choice saved, rain thinner with
  reduce motion on; `npm run check` green.

### 2026-12-11 — The tea house (user request)

- **Done:** item 7 of the list. The user chose a tea house with a terrace (villagers can't be shown
  inside rooms):
  - A tea house at the edge of the village: cream walls under a jade tiled roof, striped awnings over
    two curtained windows, a teacup sign over a glazed door, potted plants. Out front, its terrace: two
    laid tables (the doorstep tea's, with the teapot) with a cushioned stool either side. Its windows glow
    at night; in winter it gets roof snow, a wreath and the string lights.
  - Afternoon tea moves there: the day's two at one table, and the third of the regulars (the keeper, the
    baker, the lumberjack) drops in at the other, facing an empty stool: sit on it and they talk now and
    then (new lines for the terrace). They walk there briskly (it's further than a doorstep), so they're
    all seated by about 4 PM. In the rain they have tea inside, and come out of its door one at a time
    afterwards.
  - It stands within 5 tiles of the village. A generated island with no room that near has no tea house
    (5 of the first 40 seeds), and tea stays on a neighbour's doorstep there as before. The home island
    was re-baked: the only changes are the tea house, its terrace and the few trees cleared for it.
  - Code: `generation/steps/placeTeaHouse.ts` (`placeBuilding` gained `withinReach`),
    `assets/paintTeaHouse.ts`, `teaHouseTables` and `Tea.others` in `core/systems/tea.ts`,
    `GameState.teaHouse`, objects `tea_house`, `tea_table`, `tea_stool_left/right`. Config
    `tea.housePace`, `village.teaHouseHomesGapTiles`/`teaHouseReachTiles`.
- **Tests adjusted:** the re-bake moved the rabbits' starting spots, so the rabbit test now picks a rabbit
  with room to run (its first one started boxed in), and the "nobody walks through anybody" test lets the
  existing squeeze past someone met head-on in a one-tile gap through (it showed up once on the moved island).
- **Verified:** tests (the tea house by the village with its terrace and walkway on six islands, nothing
  built moved, left out where there's no room, on the home island; the pair and the drop-in seated
  facing the tables on four islands over four days; everyone inside in the rain; sitting across from the
  drop-in brings a terrace line; doorstep tea as before on islands without one); a soak of 20 islands in
  summer and winter with random showers: nobody stuck; browser: the tea house by day, villagers at tea on
  the terrace, a winter night (snow, lights, glowing windows); `npm run check` green.

### 2026-12-11 — New Year by the lake (user request)

- **Done:** item 2 of the list. Fireworks already end every festival evening, so the user chose a
  lakeside New Year instead:
  - On 31 December and 1 January (the visitor's own calendar), the island's evenings round the well
    become New Year by the lake: the village gathers on the lakeshore beside the dock, facing the water
    (no afternoon tea those days: the lake is a long walk), and from about 7 PM fireworks go up from the
    lake one after another, more at once than at the festival, each mirrored dimly in the water. The
    festive tune plays by the shore. Campfire and festival evenings stay as they are; rain calls the
    fireworks off.
  - The notice board says "New Year by the lake! Fireworks over the water after sunset" (and the day
    before, "Tomorrow night: New Year by the lake"), with the festival poster; villagers wish you a happy
    New Year.
  - Code: `isNewYear` (`shared/engine/calendar.ts`), `core/systems/newYear.ts`,
    `render/NewYearFireworks.tsx`, `render/newYearSky.ts`; `GameState.newYear`/`newYearPlaces`,
    `newYearTonight`; the `'newYear'` evening on the board. Config `newYear`.
- **Found and fixed on the way:** the first shore spots could shut one another in on a narrow strip of
  shore (seed 1: one spot reached only past another), so the keeper waited there; spots are now kept
  only if each can still be walked up to with everyone else standing at theirs.
- **Verified:** tests (the dates; only the well's evenings; a shore spot for every gatherer on six
  islands, facing the water, none shut in; open lake under each firework; the village on the shore on
  two islands; the well as usual otherwise; the board's and the gossip's lines; reflections never past
  the open water); every one of 40 islands has its New Year places; a soak of 20 islands with New Year
  on, in three seasons: nobody stuck; browser: the village on the shore and fireworks with their
  reflections over the lake; `npm run check` green.

### 2026-12-11 — Winter lights (user request)

- **Done:** the user picked 1, 2, 7 and 9 from a new list, one commit each, built directly. Item 1 was a
  winter lights festival, but the festival already dresses for winter (the lantern night with its fir
  tree), so the user chose lights all winter instead:
  - The plaza's little fir tree now stands all winter (not only on festival evenings), its lights
    twinkling after dark. Its spot keeps off everyone's places by day too (errands, the visitor's sights,
    the notice board's readers).
  - Every home (the cottage, the village houses, the bakery, the farmhouse, the post office, the studio,
    the lumberjack's cabin) hangs a string of coloured lights along its eaves, following the roof's
    edge down a gable or round the thatch, twinkling once it's dark.
  - Code: `assets/paintEaveLights.ts`, `render/EaveLights.tsx`; `winterTreeUp` (was `festivalTreeUp`).
    Config `winterLights`.
- **Verified:** tests (lights under every home's roof, never over it or in the air, twinkling; only on
  homes; the tree's spot on six islands); a soak of 20 islands in every season with the tree up all
  winter: nobody stuck; browser: a winter night (lights and the lit tree), a winter day (the tree, no
  lights), a summer night (neither), a festival night; `npm run check` green.

### 2026-12-11 — Fix: the visitor stuck on the bench (soak)

- **Found** by a soak (20 islands, a day and a half, every season): when the time to go back to the
  boat came while the visitor sat on the plaza bench (one of their sights), they kept sitting with a
  route home and never set off. Going on to an assigned errand now stands a sitter up first (as
  changing activity always did). Also, a sight's viewing spot could be a villager's own (the spot by
  the well), so the visitor waited there for the villager to leave; viewing spots now keep off
  everyone's places by day and the notice board's reading spots.
- **Verified:** tests (the visitor gets up off the bench and heads for the boat; viewing spots off the
  villagers' spots on three seeds); the soak again in all four seasons: nobody stuck.

### 2026-12-11 — The visit remembered, thunder, footprints, bench birds, umbrellas, the puppy and the postman, a visitor (user request)

- **Done:** the user picked items 1, 2, 3, 5, 6, 7 and 8 from the list, built directly.
  - **The visit remembered:** on the home island, where you were (out of doors: back out of the door you
    went in by; sitting: where you'd stand up), the island's clock (only while the calendar season is the
    same) and the fish journal (on every island) are kept in the browser every few seconds and as the page
    closes. Coming back: "Welcome back! Everything is just where you left it."
  - **Thunder:** some summer showers are storms: while it rains hard, the sky flashes now and then and
    thunder rolls in a moment later (louder or softer), under the rain sound.
  - **Footprints:** deep in winter you leave prints on the snowy grass, left and right foot, which fill in
    again (faster while it snows).
  - **Bench birds:** sit on a bench a while and two or three sparrows fly down to hop and peck in front of
    it; one may hop up onto the seat beside you. They fly off when you get up.
  - **Umbrellas:** in rain or snow the keeper (red), the owl (blue), the baker (yellow) and the visitor
    (plum) walk under an umbrella (front, back and side), not while their hands are busy.
  - **The puppy and the postman:** when the postman stops at a letterbox near the puppy, it runs over to
    greet him and he smiles.
  - **A visitor off the boat:** every few boat days a visitor in a sun hat with a backpack steps off the
    morning boat, looks round the island's sights (the notice board, the studio, the windmill, the
    lighthouse, the well, the plaza bench), chats like the villagers, and boards an evening boat home. The
    villagers mention them in their news.
  - Code: see ARCHITECTURE (Umbrellas, The puppy greets the postman, A visitor off the boat, Bench birds,
    Footprints and Thunder under the seasons and Calm, Remembering the visit). Config `thunder`,
    `footprints`, `benchBirds`, `visitor`, `memory`, `playmates.postman*`, `villagerDay.visitor`.
- **Verified:** tests (thunder only in summer storms; prints' place and fading; bench birds arrive, perch
  and fly off; who carries an umbrella; the puppy reaches the postman; the visitor lands, sees two or more
  sights and boards the evening boat on three seeds, stays away on other days; saving and restoring the
  visit, broken saves ignored); browser: umbrellas in the village rain, a thunder flash, sparrows at a
  bench, a trail in the snow, the visitor by the dock, a reload putting you back where you were with the
  welcome; `npm run check` green.

### 2026-12-10 — Bug check after the new features (user request)

- **Soak:** six islands (the baked one and seeds 1, 7, 46, 123, 999) × four seasons × two island days,
  with a shower mid-day: no errors, no NaN positions, nobody stuck on a route, nobody standing on a
  solid tile. Villagers all get home at night; the baker's walk home from the well round the paths
  takes until about 11:35 PM (slow, not stuck).
- **Browser:** the home island, two generated islands, a redirect, phone mode, the studio, the cottage
  at night, the lighthouse and its sea view in winter, the lookout, the fish journal: console clean.
- **Fixed:** what villagers carry (baskets, bread, eggs, hay, the new lantern) was placed at their
  last logic step while the villager is drawn between steps, so it could sit a pixel off the hand
  while walking; both now use the drawn position. From the lighthouse the northern lights were
  painted over the moon (tinting it green); they now go behind it.

### 2026-12-10 — A fish journal, northern lights, dragonflies (user request)

- **Done:** the user picked items 1–3 from a refreshed list, built directly.
  - **Fish journal:** J or the new fish button (top left; in the gear on phones) opens a page over the
    game: every kind that bites at the dock with its picture, how many you've caught this visit, its line,
    and when it bites. Uncaught kinds show as a silhouette with "???" and when to try; the golden carp
    and the boot say only "Any time, with a lot of luck." The game waits while it is open.
  - **Northern lights:** every other night in winter (from about 8 PM to 4:48 AM, fading in and out),
    green curtains with a violet fringe ripple across the sky from the lookout and the lighthouse; rain
    hides them. The notice board and the villagers' gossip say so.
  - **Dragonflies:** on summer days, blue and red dragonflies hover over the lake's margins and dart from
    spot to spot (not in the rain, not by the dock).
  - Code: `core/systems/fishJournal.ts`, `JOURNAL`/`biteLabel`/titles in `content/fish.ts`,
    `ui/FishJournal.tsx` (+ css), `render/fishPictures.ts`, `isJournalOpen` in the store;
    `core/systems/aurora.ts`, `ui/auroraPainter.ts`, `Notices.aurora`; `dragonflySpots`,
    `render/dragonflyMotion.ts`, `render/Dragonflies.tsx`, dragonfly art in `paintInsects`. Config
    `aurora`, `dragonflies`.
- **Verified:** tests (the journal's entries, counts, secrets and wording; the lights' nights, hours and
  fades, never outside winter; the board's page and the gossip; dragonfly spots on four seeds and their
  hover-and-dart motion); browser: the lights from the lookout, dragonflies at the lake, the journal on
  desktop and phone; `npm run check` green.

### 2026-12-10 — Lanterns after dark; the kid flies a kite (user request)

- **Done:** the user picked items 4 and 5 from the list, built directly.
  - **Lanterns:** once the lights come on, villagers out walking or standing about carry a small lantern
    at the hand on the side they face (it swings as they walk), with a warm pool of light round their feet.
    Put down at their work, sitting, indoors, or with the washing basket.
  - **The kite:** on dry afternoons (noon to about 5:45 PM) the kid sometimes flies a kite instead of
    fetch or chase: holding the string up and facing it, strolling the field now and then, the puppy
    following. The kite drifts with the breeze, its tail of bows waving; the string sags a little. It
    comes down when the flight is over, or if it starts to rain (then they head home).
  - Code: `core/systems/lantern.ts`, `render/VillagerLanterns.tsx`, `assets/paintHandLantern.ts`;
    `core/systems/kite.ts`, the `'kite'` mode in `playmates.ts`, `render/KiteFlying.tsx`,
    `assets/paintKite.ts`. Config `playmates.kite`.
- **Verified:** tests (lantern rule; kite weather; the kite climbs and comes down; a kite flight on a dry
  afternoon, held facing it and strolling, never without kite weather, reeled in when the rain comes);
  browser: the kite over the field, a villager walking home with a lantern at 10 PM; `npm run check`
  green (137 files, 1,133 tests); ~240 FPS on the GPU, console clean.

### 2026-12-10 — A livelier village: seasonal chores, readers at the board, gossip (user request)

- **Done:** the user picked three items from a list of medium-effort ideas, built directly.
  - **Seasonal chores:** the keeper's doorstep chore changes with the season: the broom in summer, a
    watering can over the flowers by her door in spring (the broom when it rains), a rake in autumn and
    a snow shovel in winter. Raking and shovelling leave a heap of leaves or snow beside the door until
    the day is out. Her hello follows the chore (and the rain or snow).
  - **Readers at the notice board:** a villager out for a stroll sometimes (1 in 4) walks to the board
    instead, stands facing it with a "..." bubble for 4–7 s, then walks on (not Old Tom on his farm).
  - **Village gossip:** after hello, villagers pass on the day's news: the festival or campfire tonight
    (by day), rain coming, shooting stars tonight, the boat coming or in, the festival tomorrow, the
    first day of a season, and your golden carp if you've caught one. Each villager picks a different
    piece, and it moves on as you keep talking; none when there's no news.
  - Code: `assets/paintSeasonTools.ts` (new: rake, shovel, can, the two heaps),
    `core/systems/doorstepChore.ts` (new), `doorstepToolNow` in `gameState`, `render/ChoreProps`;
    `ReadingSpot` in `core/systems/wander.ts` (`readingSpot` in `gameState`); `core/systems/gossip.ts` and
    `core/content/gossip.ts` (new), `villagerTalk`'s news page. Config `noticeBoard.readChance`,
    `readSeconds`, `readBubbleSeconds`.
- **Verified:** tests (the tool and heap for each season and the rain; the keeper's greetings; strollers
  reach the board and face it with the bubble; the news by day phase and order, a different piece per
  villager, none without news; the news page right after hello); browser at the keeper's door in spring,
  autumn and winter, and a festival-day talk that opens with the news; `npm run check` green
  (135 files, 1,127 tests).

### 2026-12-10 — Snow on the last bare tops; meteor shower nights (user request)

- **Done:** the user picked two items from the refreshed list, built directly.
  - **Snow:** every roof already had its winter snow (the PROGRESS note saying otherwise was out of
    date), so this covers what was still bare: the stargazing lookout (its deck snowed over along the
    boards, seams and nail heads a soft blue; the rails, the bench, the lantern), the pasture gate (its
    snow swings open with it) and the rocks round the hot spring. The steps stay swept.
  - **Meteor shower nights:** shooting stars were already in the sky (from the lookout and the
    lighthouse, about every 7 s) and on the water (about every 50 s); the user chose this instead.
    Every 4th night (from day 2), from 8:24 PM to 4:48 AM, they come about every 1.5 s in the sky
    views and every 6 s on the water. The notice board says "Shooting stars tonight!" with the time and
    where to watch from (the lookout, else the lighthouse; "if the sky clears" in the rain).
  - Code: `assets/paintObjectSnow.ts` (`OPEN_FLOORS`, `floorSnow`), `LOOKOUT_FLOOR_ROWS` in
    `paintStargazing`, gate snow in `render/Pasture.tsx`; `core/systems/meteorShower.ts` (new),
    `ui/skyPainter.ts`, `render/NightWater.tsx`, `Notices.meteors` + `meteorPage`. Config `meteorShower`.
- **Verified:** tests (the lookout's floor mostly covered and its steps clear on all three views; the
  gate, swung gate and hot spring get snow; the shower's nights and hours through midnight; the
  board's page on its nights, short, with the rain and no-lookout wording); browser in winter at the
  lookout, the hot spring and the pasture; a shooting star from the lookout on a shower night; console
  clean (~240 FPS on the GPU).

### 2026-12-08 — Small art touches (user request)

- **Done:** the user asked for the small, low-risk ideas from the art list, built directly.
  - **The day's poster on the notice board:** over the boat sheet's corner, a lantern on a festival
    day, a campfire on a campfire evening, the boat sheet while the boat is due or in, a snowflake in
    winter, otherwise a plain sheet (`noticeHeadline`, `render/NoticePoster`).
  - **The lighthouse casts a soft shadow** like the windmill's.
  - **Life at the windmill:** now and then a sparrow flies in to sit on the cap (behind the sails),
    looks about and flies off; puffs of flour drift out at the door. By day and when dry only. (Old Tom
    doesn't carry grain to the mill, so the flour isn't tied to him: it puffs while the mill works.)
  - **The beach:** shells and bleached driftwood on the sand, a starfish on the wet sand by the sea,
    and up to three crabs that scuttle sideways along the water by day (they duck away when you come
    near; none at night or in winter).
  - **Reeds and lily pads:** reed clumps on the banks of the lake and the brook (fresh in spring, gold
    in autumn, dry straw in winter); lily pads on the lake's open water, with pink-tipped flowers in
    summer only, yellowing in autumn, faded in winter. Both keep clear of the dock.
  - Code: `assets/paintShore.ts` (new), `render/groundDetails.ts` (sand, reeds, pads; the Tilemap hands
    in the brook's tiles), `seasonColours` (reeds, pads); `render/NoticePoster.tsx`,
    `render/WindmillLife.tsx` + `windmillVisits.ts`, `render/BeachCrabs.tsx` + `crabWalk.ts`,
    `crabSpots` in `core/systems/critterSpots.ts`; crab art in `paintCritters`, flour in `paintSmoke`,
    posters in `paintNoticeBoard`; `SHADOW_SPECS.lighthouse`. No new settings; the map is unchanged.
- **Verified:** tests (details by the water: starfish only by the sea, reeds facing the water, pads on
  open water only, none by the dock, reeds along the brook; crab spots on several seeds; the poster
  chosen over 40 days in summer and winter; the bird's and the flour's timing; the crab's scuttle);
  browser by day in summer, autumn, spring and winter, on a phone; the poster for a festival, a campfire
  and a winter day; console clean (~240 FPS on the GPU).

### 2026-12-08 — A notice board by the plaza; Old Tom's windmill (user request)

- **Done:** the user asked for both built directly (no picture first), to look at afterwards.
  - **Notice board:** a cork board under a little shingled roof, notices pinned on (a fish, a boat, a
    star). Space reads out what's on, worked out right then: tonight (the festival, a campfire, or an
    evening round the well, "if the rain clears" when it's raining), tomorrow night and the next
    festival, the season's days, the market stall's hours, the boat (this morning, in at the dock, or
    when it's next due; none while it snows), what's biting at the dock now and after dark (a golden carp
    rumoured), and when the lighthouse opens. On every island with a village: near the well (beside it, not
    before or behind it), off the market queue, with room round it so it never makes a squeeze for the
    villagers.
  - **Windmill:** a whitewashed tower with a thatched cap and turning lattice sails, an arched door and
    flour sacks, two windows that glow at night. The sails turn with the breeze the trees sway to:
    gently on a calm night, racing in a shower. At the door: Old Tom's grain, the bakery's flour (and
    "Blustery today!" in a shower); the baker and Old Tom mention it too. Snow on its cap in winter. On
    every island with a farm, beside the farmyard (high ground preferred).
  - **A bug it showed up:** Old Tom could walk straight through the cow (or the llama) on his way to
    milk (or brush) it: the animal was called to its spot, which is on his way in, before he got there.
    It now comes once he's in place, and an animal standing on his way steps aside.
  - Code: `core/world/noticeBoard.ts`, `windmill.ts`; `steps/placeNoticeBoard.ts`, `placeWindmill.ts`
    (`buildingSite` can now spare the brook); `core/systems/noticeBoard.ts`, `core/content/notices.ts`;
    `assets/paintNoticeBoard.ts`, `paintWindmill.ts`; `render/WindmillSails.tsx`. Config `noticeBoard`,
    `windmill`. Validation: `notice-board-missing`, `windmill-missing`. Re-baked: the board stands on the
    green above the plaza, the windmill just below the chicken run.
- **Verified:** tests (both placements on many seeds, room round the board, nothing solid in the
  windmill's walkway, the brook left alone, every notice page short on every day, time and season, the
  schedules, the boat in winter, the windmill's lines and the tap on its tower); 100 seeds all generate
  (at most 9 attempts; the new steps never fail one); browser by day, by night, in winter and summer, on
  a phone; the board read page by page in the game; console clean (~240 FPS on the GPU).

### 2026-12-08 — Whole-project check (user request)

- **Done:** generated 300 more islands and soaked six islands for about three game days each with
  random play (walking, taps, the joystick, day/night, season skips, trips through every door: the
  cottage, the studio, the lookout, the lighthouse, the dock). Fixed what turned up:
  - About 1 in 150 random seeds (the dice, R, a shared link) showed "no valid island after 10
    attempts": `generation.maxAttempts` is now 30 (300 seeds needed at most 12).
  - A tap on the lighthouse's tower or the lookout's deck (drawn over the tiles behind them) walked
    to the shore: tall things now say how far they rise (`risesTiles`), and a tap there counts.
  - The lamp posts' light geometry was never freed (`LanternLights`).
  - The layer-rules test timed out under the full suite: ESLint now warms up once beforehand.
- **Checked and fine:** no crash, stray position or stuck player in the soak; graphics memory steady
  across new islands; the creeping geometry count is things drawn for the first time as the day goes
  on (it stays under the scene's own count, which holds steady), not a leak; odd `?seed=` values; a
  stalled tab catching up; phone mode; console clean.
- **Roadmap:** the community garden is on hold (the user doesn't like it).

### 2026-12-07 — A lighthouse on every island (user request, picture approved)

- **Done:** a white and red lighthouse stands on the north point of the baked island, a short trail
  to its door. By day the door is locked ("The keeper opens it at dusk"); from dusk to dawn its lamp
  room glows with a soft halo (no beam: the user's choice), and Space at the door takes you in and up:
  the view fades to the sea from the gallery: the night sky over half of it, the moon's path
  glittering on the water, a little ship crossing the horizon with a light at its masthead, the iron
  railing warm from the lamp behind. Any step (or a tap) brings you back out at the door. In winter
  its dome gathers snow. The user asked for it on every island: the search loosens (sand, then grass,
  then closer in) until a spot fits, and validation rejects an island without one (every seed
  checked had one on its first try; about half get a trail to the door). Code:
  `core/world/lighthouse.ts`, `core/generation/lighthouseSpots.ts`, `steps/placeLighthouse.ts`;
  `assets/paintLighthouse.ts`; `render/LighthouseGlow.tsx`; `ui/seaViewParts.ts`, `ui/pixelPaint.ts`
  (and a sea mode in `ui/skyPainter.ts`). Config `lighthouse`. The island was re-baked (only the
  lighthouse and its trail differ).
- **Verified:** tests (placement on many seeds, nothing hidden behind the tower, the baked spot and
  trail, the missing-lighthouse check, locked by day, in and up at night, the sea view, coming back
  down); browser by day, by night and in winter on the baked island, the sea view on a clear and a
  rainy night, a generated island; console clean; `npm run check` green (the brook test, thirty
  whole islands, now has a 60 s limit: it neared 30 s under full load).

### 2026-12-07 — A brook with a footbridge (user request, picture approved)

- **Done:** on the baked island a brook rises from a spring at the edge of the pines east of the
  lookout (a round pool welling up in rings, big mossy boulders, ferns), runs west under a plank
  footbridge where the north trail crosses, turns south past the lumberjack's cabin and runs into the
  lake. Ripples flicker downstream; pebbles and grass along the banks. In winter its sides freeze
  while the middle runs on, snow on the banks and stones. Footsteps on the bridge sound wooden; a soft
  rush with trickles near the water (`ambience.brook`). Facing the water or the spring, Space says a
  line about it. Generated islands get one when a route fits (25 of the first 30 seeds); the
  generator keeps it a tile from anything built, never beside the sea or across a trail but at the
  bridge, and fells a tree where one would hide the spring or the bridge or close off a nook. Code:
  `core/generation/steps/carveStream.ts`, `streamRoute.ts`, `validateStream.ts`;
  `assets/paintStream.ts`, `paintStreamParts.ts`; `render/brookSpriteKeys.ts`;
  `shared/audio/brookSounds.ts`. Config `stream`, `ambience.brook`, `render.brookFrameSeconds`.
  The island was re-baked (a fresh bake was checked to equal the old map first; now only the brook,
  and what it cleared, differ).
- **Verified:** tests (the baked brook, brooks on generated islands, each invariant failing when
  broken, sprite pieces meeting seamlessly, winter ice, sprite keys, placement and depth, wooden
  steps and the trickle's distance); browser on the baked island in summer and winter and on a
  generated island; console clean; `npm run check` green (the layer-rules test timed out once under
  full load; it passes alone).

### 2026-12-07 — Fishing: a cross-check (user request)

- **Done:** the float keeps clear of the boat (no cast within a tile and a half of it on its days;
  if it sails in over the float, the line comes in with a word why: `BOAT_COMING`). Fish bite
  sooner in the rain (config `fishing.rainWaitFactor`), as the angler always said. The angler,
  while fishing, now invites you to have a go off the dock (fishing was hard to discover).
- **Checked, fine as it is:** every generated island can fish off its dock in summer (the dock
  always reaches lake water); all 50 sampled seeds also have open water there for winter. The
  phone button reads "Reel in" / "Reel in!"; the idle tour waits while a line is in; the arrow
  shows over the water before a cast; the sounds' noise buffer is long enough.
- **Verified:** tests (the moored boat, the boat sailing in over the float, the rain); browser
  (the arrow over the water); `npm run check` green.

### 2026-12-06 — Fishing off the dock (user request)

- **Done:** standing on the dock facing open water, Space (or the interact button: "Fish") casts. The
  float bobs; after 4–10 s a fish bites (the float is pulled under, a red "!" over the head, a plop).
  Space within 1.1 s lands it (a splash, the catch held up over the head, a message; a new kind adds
  "N of 9 kinds" for this visit); too late and it gets away and the wait starts again. Space before
  a bite, a tap, or a step away winds the line in (a key held towards the water doesn't). What bites
  follows the season and day or night: perch, roach, carp, trout, pike, eel, catfish, a rare golden
  carp and an old boot (`core/content/fish.ts`). In winter only open water takes a line (the shallows
  are ice). The angler (the night owl) mentions your best catch, once for each better one. A line in
  the water keeps the idle tour away. Rules: `core/systems/fishing.ts`; game glue:
  `core/game/dockFishing.ts`; drawing: `render/PlayerFishing` (rod poses shared with the angler in
  `render/rodPose.ts`); catch sprites `assets/paintFish.ts` (drawn in `assets/catchPictures.ts`); sounds `shared/audio/waterSounds.ts`.
  Config `fishing`.
- **Verified:** tests (where a line can go in, the bite and the miss, what bites by season and time,
  landing, winding in, taps, winter ice, the angler's news, the button's words); a sprite sheet of
  the catches; browser on the baked island in winter (waiting, a bite facing left and up, a pike
  landed); console clean; `npm run check` green.

### 2026-12-06 — Houses with shapes of their own; the seasons at the doors (user request)

- **Done:** a dormer window in the stone house's slate (its own little gabled cap); a tin stovepipe
  and a carved front gable with a heart on the log cabin; the thatched house's straw arches up
  over its door and swells over an eyebrow window; a brick chimney (the oven's) on the bakery;
  a hayloft with hay and a hoist in Old Tom's roof, now charcoal shingles (no longer the stone
  house's slate blue; `PALETTE.charcoal`). In winter a fir wreath with berries and a bow hangs on
  every front door (the player's cottage too); in autumn a pumpkin and a gourd sit on every step
  (`assets/paintDoorstepSeasons.ts`, overlays sized like each house, drawn by
  `render/DoorstepSeasons`; each painter now reports its door). Shapes: `assets/paintHouseShapes.ts`.
- **Verified:** tests (each door on its building's door tile, wreaths on the doors and pumpkins at
  the steps for every house, the dormer's glass, the wall showing under the thatch's arch; roof
  snow and night lights still green); sprite sheets in winter and autumn; browser in winter and
  autumn; console clean; `npm run check` green.

### 2026-12-06 — The village houses get character (user request)

- **Done:** a light-and-character pass over the six village houses and the lumberjack's cabin.
  Light and depth: roofs lit near the ridge and shaded (dithered) towards the eave, the roof's
  shadow on the wall under the eave, walls darker low down and on their shaded side. Each house
  its own door: a sage arched door with a brass knocker (stone house), barn red (log cabin), a
  cornflower stable door (thatched house), a teal shop door with a pane (bakery), a mustard stable
  door (Old Tom's), navy (post office). Curtains in every window, each house its own colour. At
  the doorsteps: a mat at every door, pots and a rain barrel (stone house), a lantern and muddy
  boots (log cabin), climbing roses, a pot and a lantern (thatched house), a chalkboard (bakery),
  a lantern and a milk churn (Old Tom's), a lantern (post office). Lantern glass is window glass,
  so the lanterns glow at night with the windows. Helpers in `assets/paintHouseTouches.ts`;
  `shingleRows` takes `shaded`, `windowAt` takes `curtains`.
- **Verified:** tests (each house's door its own colour, the wall shading, lantern glass glows, the
  door shapes); sprite sheets by day and at night; browser by day, at night and in winter (the
  roof snow still finds every roof); console clean; `npm run check` green.

### 2026-12-06 — A seasonal loading screen and tab icon; small art fixes (user request)

- **Done:** the loading screen and the tab icon dress the cottage for the season the island opens
  in (the visitor's calendar): snow on the roof and the ground in winter, a window box in bloom in
  spring, fallen leaves and a pumpkin in autumn; summer is the icon as before. The loading sky
  takes the season's colour (the first paint too), snowflakes, petals or leaves drift past, and
  one line changes with the season ("Clearing the snow off the step…"). The art lives in
  `pages/cottageArt.ts`; `app/seasonalIcon.ts` swaps the icon links (SVG plus a 32 px PNG);
  `calendarSeason` moved to `shared/engine/calendar.ts` so the site can use it without loading
  the game. Small fixes: Old Tom blinks (his low cap puts his eyes a row higher: an optional
  `eyeRow` on `CharacterParts`); the lumberjack is broad from the side too; the festival's
  flower baskets and pumpkins (13 px, the pumpkin's face dark by day) and the winter fir tree (in
  a tub, 17×26) are bigger and sit on whole pixels; the kettle on the stove is a clear copper
  kettle (handle, lid, spout); fireworks are bigger, with streaks, in five two-tone colours.
- **Verified:** tests (every season's cottage, the summer icon is `public/favicon.svg`, every
  villager blinks front and side); sprite sheets of the new art; browser: winter icon and sky
  swapped in, island renders; console clean; `npm run check` green.

### 2026-12-06 — Cracks in the ice; petals and leaves under the trees (user request)

- **Done:** in winter, once the lake has frozen well, short cracks (a dark line, a light edge, a
  branch) show in its frozen shallows, never cutting into the beach's edge. In spring fallen
  blossom lies round the foot of the pink trees, and in autumn fallen leaves under every leafy
  tree in its own colour (orange, red or gold); a few at first, more as the season deepens, fewer
  as it goes. Only under trees on dry land.
- **Verified:** tests (cracks only in frozen shallows and clear of the shore by the edge's reach,
  petals only under blossom trees, leaves in each tree's colour, all on dry land, every amount in
  the same places, the same every time, how far a season is in); browser pictures in winter,
  spring and autumn; console clean.

### 2026-12-06 — Proper winter clothes (user request)

- **Done:** in winter everyone wraps up properly: the player wears an orange knitted bobble hat (the
  cap's colours) and a red scarf with its end hanging down; the kid a blue bobble hat and a yellow
  scarf over the red coat; the keeper an oatmeal bobble hat and a green scarf; the night owl a mustard
  bobble hat and a red scarf; the baker a mustard scarf (chef's hat on), Old Tom a rust scarf (flat
  cap on), the postman a cream scarf (cap on). Front, back and side views. The lumberjack stays as he
  is (beanie, and his beard over his collar).
- **Checked for bugs after today's art:** sitters on snowy benches and stumps draw in front of the
  snow cap (their feet are a pixel in front of the seat); no indoor floor uses the path tile (no
  slush indoors); nothing else reads the light's tint (the snowfall's own brighter tint follows it);
  the kid's extra headroom row leaves their feet where they were; the snow overlays are only on
  objects that never move or swap (the stall's own, swapping open and closed); a winter night and
  the blend from autumn into winter look right; console clean.
- **Verified:** tests (every outfit has every frame and view at the everyday size, blinking as
  ever; the scarf only a pixel past the collar; the kid the same size all year); browser pictures.

### 2026-12-06 — Winter's world: slushy paths, still ice, a colder sea and light (user request)

- **Done:** in winter the paths turn a trodden grey slush with a muddy line down the middle (the
  plaza too), the lake's frozen edge is still ice (no more ripples; a shine and small cracks, white
  glints), the sea and the open lake go a little darker and colder, and the daylight outdoors is a
  touch cooler (`seasons.winterLight`); all of it blends in and out with the season.
- **Verified:** tests (the ice's frames all alike in winter and moving in summer, the sea darker, the
  paths pale slush, summer exactly as painted, the winter light); browser pictures; console clean.

### 2026-12-06 — Snow on the village's things; market crates by season (user request)

- **Done:** in winter snow settles on everything outdoors that has a top: fences and gates,
  benches, lamp posts, signs, the mailbox, crates and barrels, the troughs, rocks, stumps and the
  haystack (a cap where open sky is above, deeper on the rounded things), the well's roof and the
  stall's awning (not what stands under them), and a dusting on the dock's planks; it fades in and
  out with the roof snow. The market's crates now show what the stall says it has: strawberries and
  greens in spring, tomatoes, sweet corn and greens in summer (the middle crate was orange),
  pumpkins and gourds in autumn, squash, potatoes and cabbages in winter.
- **Verified:** tests (snow only on top surfaces, never under the roofs; each season's crates,
  summer as painted); browser pictures approved by the user; console clean.

### 2026-12-06 — Two small edge cases from the cross-check (user request)

- **Done:** the market stall says what it has by the season (strawberries in spring, tomatoes and
  corn in summer, pumpkins in autumn, winter squash and warm bread in winter; `MARKET_STALL_TODAY`),
  no longer "pumpkins" all year. In winter the kid wears a red coat and a blue woolly hat, and the
  player a red scarf (the orange cap and jacket stay).
- **Verified:** tests (the stall's line by season, with the eggs); browser picture; console clean.

### 2026-12-06 — Cross-check of the new features for edge cases (user request)

- **Checked:** placements across 60 islands (the snowman against every villager place, the cat's
  naps, the festival poles and tree; lakes small enough for the ducks to use the frozen shallows:
  none), tap-to-walk into the snowman (gives up after a few seconds), season changes in the middle
  of things (the boat, the snowman, the kid's games), villagers stepping off a thing that appears.
- **Fixed:** the winter festival tree could stand right beside the snowman (island 37), and
  villagers walked through the tree on 8 of 25 islands: it is now chosen once, clear of the snowman
  (`GameState.festivalTree`), and solid while it is up (`festivalTreeUp`, `standingThings`).
- **Verified:** tests; the village audit on 26 islands in all four seasons (nobody on the snowman
  or the tree) and the 40-island soak: clean.

### 2026-12-06 — A snowman and a frozen lake edge (user request)

- **Done:** in winter the kid builds a snowman in the play field between games, a session at a time
  (the base, the body, the head, then a top hat, coal eyes, a carrot nose, a red scarf and stick
  arms), patting it into shape while the puppy wags; it stands all winter and melts once winter is
  over. Nobody walks through it (villagers, animals, the player); its spot keeps clear of every
  errand spot (the postman's stops too). The lake freezes along its shallow edge in winter (the
  ducks keep to the open water), and the boat stays home while it is frozen. Config
  `playmates.snowman*`.
- **Verified:** tests (the snowman's place, built in winter only, never walked through, melting,
  clear of errand spots); the village audit on 25 islands in all four seasons with a "nobody on the
  snowman" check and the 40-island soak (found and fixed: the postman squeezing past it, and a spot
  on one of his stops); browser pictures; console clean.

### 2026-12-06 — A festival for each season (user request)

- **Done:** the festival evening dresses for the season: a spring blossom fair (pastel lanterns and
  flags, baskets of flowers at the poles), summer as it was, an autumn harvest (orange and gold
  lanterns, carved pumpkins at the poles whose faces glow after dark), and a winter lantern night
  (red, gold, white and green lanterns, a little fir tree on the plaza with twinkling lights)
  (`seasonColours` festival colours, `render/FestivalDecor`, `render/festivalTreeSpot.ts`,
  `assets/paintFestivalSeasons.ts`).
- **Verified:** tests (each season's lantern colours, summer as painted; the tree on open grass near
  the well, on no one's place, on five islands); browser at dusk and night in every season; console
  clean.

### 2026-12-06 — Snow on the roofs (user request)

- **Done:** in winter every roof wears snow (houses, the cottage, the barn, the post office, the
  studio, the lumberjack's cabin, the hen house, the pasture shelter), with icicles here and there
  under the eaves; chimneys and the roofs' outlines still show, and it fades in and out with winter
  (`assets/paintRoofSnow.ts`, `winterAmount`, `render/WorldObjects`, `render/Pasture`).
- **Verified:** tests (every building's snow is over its roof only, never its walls or door; how
  wintry it is through the year); browser pictures round the island; console clean.

### 2026-12-06 — Seasons, phase 5: life through the year

- **Done:** in winter the villagers wrap up warm: the keeper in a cranberry wool coat, the night owl
  in a navy pea coat, the baker in a brick cardigan, Old Tom in a tweed jacket (the postman keeps his
  orange uniform, the lumberjack his plaid; no coats in the hot spring). Butterflies and fireflies in
  spring and summer only; crickets on summer and autumn nights; half the little birds (and their
  song) away in winter; the hot spring steams thicker in autumn and more in winter; pumpkins in the
  market stall's crate in autumn (`seasonLife`, `VILLAGER_WINTER_COATS`, `wearsWinterCoat`).
- **Verified:** tests (who is out in which season, the coat rule, the pumpkins change only the
  crate); browser: coats in winter, pumpkins in autumn; console clean.
- **Next:** pick new work from `docs/ROADMAP.md` with the user.

### 2026-12-06 — Seasons: bug sweep in every season

- **Verified:** the village audit on 25 islands starting in each of the four seasons (100 runs, 3.2
  showery days each: stuck, overlaps, dancing, baskets, animals on solid ground, a stranded cat; a
  batch with the player at the dock) and the 40-island rain soak with the seasons taking turns: all
  clean, nothing to fix.

### 2026-12-06 — Seasons, phase 4: seasonal weather

- **Done:** in winter snow falls instead of rain: soft flakes in two sizes, swaying and drifting
  slowly, a little brighter than the snow on the ground (by night too), no rings on the lake, a hush
  instead of the patter, a snow cloud on the clock; the ground stays dry, so no puddles, no frogs and
  no puddle jumping. On the breeze: pink petals in spring, more gold and orange leaves in autumn,
  nothing in winter (summer as before). Config `seasons.snow*`, `petalsFactor`, `autumnLeavesFactor`.
- **Verified:** tests (snow once winter is more than half in, the drift by season, dry ground in
  winter); browser: snow by day and night, spring and autumn; console clean.
- **Next:** phase 5: life touches (winter coats, the hot spring in winter, insects and birds by
  season, pumpkins).

### 2026-12-06 — Seasons, phases 2 and 3: the look of each season

- **Done:** pictures of each season approved (user: "approved, go with your recommendations": frosty
  pale beaches in winter, roofs later, autumn gold as shown). The island now wears its season: spring
  fresh greens with some oaks in pink blossom; summer as painted; autumn golden grass, oaks orange,
  red or gold, bushes rust, pines green; winter snow with blue shadows, frosted trees, snow-capped
  pines, flowers under snow, frosty beaches. The next season blends in over the last day
  (`assets/seasonColours.ts`, `render/seasonAtlas.ts`, `render/SeasonColours`, `SpriteAtlas.keys`).
  People, animals, buildings, water, paths and props never change.
- **Verified:** tests (summer restores the atlas byte for byte; untouched sprites stay so in every
  season; the blend is in between; shadows indoors); setup 10 ms, a repaint 1 ms; browser in every
  season and half way through a blend, console clean.
- **Next:** phase 4: seasonal weather (petals, falling leaves, snow instead of rain).

### 2026-12-06 — Seasons, phase 1: the season clock

- **Done:** the island keeps seasons (spring, summer, autumn, winter; 3 island days each), starting
  from the visitor's calendar month, the next blending in over the last day
  (`core/systems/seasons.ts`, config `seasons`, `GameState.seasonStart` set in `IslandGame`). The clock
  plaque shows a small mark for the season (blossom, leaf, maple leaf, snowflake); F4 on the dev
  server moves on a season. Nothing looks different yet: that comes in phase 3, after the pictures.
- **Verified:** tests (calendar, order, length, blend); browser, console clean.
- **Next:** phase 2: a still picture of the island in each season, for the user's approval.

### 2026-12-05 — Second sweep, and a festival evening in the studio (user request)

- **Fixed:** windows showed bright daylight at night (now a night pane, `WINDOW_NIGHT_KEY`, fades in
  after dark); sunbeams fell from windows hidden behind the studio's cork board (a window counts only
  where nothing hung below is painted over its glass); frogs could sit in the boat's crates (they keep
  2 tiles off the dock); on festival evenings the tea pair sat at tea while the festival began and
  arrived late (no tea on festival evenings; the postman walks briskly to the gathering); on an
  island with no plaza bench, Old Tom and the night owl stood on dancers' spots (they get free
  spots; a dancer with no room on the floor too).
- **Studio picture:** `public/portfolio/island.webp` is now a festival evening at dusk (800×525,
  pixel scale 2, uncropped pixels): lanterns over the plaza, everyone round the well, the kid's
  sparkler, a firework over the rooftops.
- **Verified:** tests (festival places of their own, everyone there before the fireworks, frogs off
  the dock, windows); 25-island audit and 40-island soak clean; browser pictures.

### 2026-12-05 — Bug sweep after the slow-living batch

- **Done:** a long audit (25 islands, 3.2 showery days each; stuck, overlaps, dancing, baskets,
  animals on solid ground, a stranded cat, one batch with the player standing at the dock) and a
  40-island rain soak. Fixed: the keeper waited for ever when the player stood on her spot by the
  dock (a second spot now: `BoatPlaces.meetElse`); a tea table could stand on one of the well's
  gathering spots, so a villager waited beside the tea (tea tables now keep off them); the cat no
  longer naps on any villager's errand spot.
- **Verified:** audit and soak clean; tests.

### 2026-12-05 — Art: the kid, a cozier cottage, polish

- **Done:** the kid redrawn in the villagers' chunky outlined style (front, back, side; stand, walk,
  throw, cheer: `assets/paintKid.ts`). The cottage gets a kitchen corner beside the fire (a counter
  with a loaf, a little iron stove with a copper kettle), a shelf of cups and jars above it, a round
  braided rug, and soft sunbeams through the windows by day (`render/Sunbeams`). Polish: a broader
  lumberjack, moss on his cabin roof, the sun glinting off the sea near the shore by day, and
  fireworks that go up on a sparkling rocket trail and fall in glittering streaks.
- **Verified:** tests (sprites, the windows, the sea's glints; the cottage still lets you sit, have
  tea and sleep); browser pictures of each, console clean.

### 2026-12-05 — A tune for each time of day, little village sounds

- **Done:** the music follows the day: the island tune on a soft piano at dawn (slow, broken chords),
  the usual tune by day and in the evening, and on a slow nylon guitar through the night, each fading
  into the next; the festive tune still wins on festival evenings, M still mutes all (`dawnTune.ts`,
  `nightTune.ts`, new `piano` and `guitar` voices, `core/systems/tuneOfDay.ts`, config `tunes`). New
  sounds (`shared/audio/homeSounds.ts`): the kettle boils and whistles when you sit down to tea at the
  cottage, the lumberjack's axe from his block and the forest's edge, the owl's hoot from its tree at
  night, frogs croaking by the lake after rain (config `ambience.axe`, `owl`, `frogs`).
- **Verified:** tests (the tunes' shape, which tune when, the new layers by distance, the kettle
  indoors only); browser with sound on, console clean.

### 2026-12-05 — The boat at the dock, the cat's day

- **Done:** every other morning a little sailboat crosses the lake, moors beside the end of the dock,
  and its sailor lifts two crates ashore one at a time before sailing off again; the keeper walks down
  to meet it (the washing waits for it), not in the rain (`core/systems/boat.ts`, `render/BoatAtDock`,
  `assets/paintBoat.ts`, config `boat`). The cat has a day now (`core/systems/catDay.ts`): it naps in a
  sunny spot in the village at midday, sits on the shore by the dock watching while the night owl
  fishes, sleeps by the campfire on campfire nights, and walks home afterwards.
- **Verified:** tests (the boat's places on six islands, its timetable, the keeper meeting it; the
  cat's naps, the dock, the fire and home again on four islands; the washing on a boat morning);
  browser, console clean.

### 2026-12-05 — The owl at night, frogs after rain

- **Done:** at night an owl sits in the tree nearest the village well, blinking and now and then
  turning its head, its eyes lit by themselves (`render/NightCritters`, `assets/paintCritters.ts`). After
  rain, frogs come out on the lake shore (spread-out spots, `render/critterSpots.ts`): they sit,
  croak with the throat puffed out, hop now and then with a ring on the water beside them, and duck
  away when you come close.
- **Verified:** tests (the owl's tree, the frogs' spots); browser, console clean.

### 2026-12-05 — Sitting from the side looks like sitting

- **Done:** the side-view sitting frame of every character (you and all the villagers, rain outfits
  too) now has the thighs reaching forward to the knee and the shins down to the feet, the body a row
  lower (`assets/playerFrames.ts` `sideSitting`); before, it was the standing legs cut short. Seen on
  the cottage chairs, the campfire's stools and the tea stools.
- **Verified:** sprite tests; browser (tea at the cottage table, the campfire), console clean.

### 2026-12-05 — Light pools at night, worn paths, livelier grass

- **Done:** warm pools of light on the ground at night round every lamp post (each lit when its lamp
  comes on) and in front of every building with lit windows (the village houses' going out with their
  windows) (`render/LightPools`, `glow_*_pool` sprites in `assets/paintGround.ts`). Paths get a trodden
  line down the middle, joined towards every neighbouring path tile (`path_wear_*`); the grass gets
  clover patches, wildflower specks and the odd dry spot, clustered by map cells
  (`render/groundDetails.ts`, layered after the tile and its edges).
- **Verified:** tests; browser by day and at night, console clean.

### 2026-12-05 — Slow living: tea, sleep, sitting together

- **Done:** at the cottage table, "Make tea" sits you on the chair nearest you (the two chairs now face
  the table) with a cup and the teapot, steam curling up from the cup, until you stand
  (`core/game/cottageLife.ts`, `render/CottageTea`). The bed: from the evening on you sleep, the screen
  darkens, the night passes and you wake at dawn (the next day's, before midnight) to "Good morning";
  by day it says you are not sleepy yet (`config.sleep`). Sitting beside a villager who sits too (a bench,
  the campfire, the hot spring), they say something quiet after a little while, then now and then
  (`core/systems/company.ts`, lines in `content/cottage.ts`, `config.company`).
- **Verified:** tests (the night passes, the morning is the right day, tea starts and ends, the lines
  come and repeat); browser (tea, the dark, waking up, a line on the bench), console clean.

### 2026-12-05 — Bug sweep of the village

- **Checked:** 25 islands × 3 days (campfire, festival, well) with random showers, every rule that should
  always hold (nobody stuck, nobody on anybody, nobody in a wall, home at night, baskets put away,
  dancing only at festivals); kept as `core/game/villageDays.test.ts` (one island, three days).
- **Fixed:** two coming out of one door at once after indoor tea (the guest waits until the step is
  clear; each villager now sees who is out at their own turn); the lumberjack carrying his bread basket
  to the gathering (put away once shopping is over, unless off to tea); villagers walking back to a
  gathering that was nearly over when a shower stopped (only those rained in, and only with
  `rainyDay.comeBackFor` of it left).
- **Left as is:** after a far-off campfire some walk home until about 11:30 PM (a long walk, not stuck).

### 2026-12-05 — Festival evenings

- **Done:** the evenings take turns: the campfire (the first, as you arrive), the festival, the well
  (`campfire.everyDays` 3; `festival.everyDays`/`offsetDays`). On a festival evening
  (`core/systems/festival.ts`) the night owl plays the guitar on the plaza bench with Old Tom beside him,
  and the rest dance in pairs on the plaza (`routinePlaces.festival.floor`, `Villager.festivalSpot`):
  facing each other, stepping and turning on the beat, resting between dances. `render/Festival`: strings
  of paper lanterns (lit) and flags across the plaza between two festival poles put up for the evening
  and the lamp posts nearby (`render/festivalStrings.ts`), fireworks at the end of the evening, the
  kid's sparkler. A festive version of the island tune (`assets/festiveTune.ts`: quicker, brighter, a
  kick on every beat) plays by the plaza instead of the usual one (`ui/MusicToggle`, checked every
  second; M mutes both). Rain calls it off.
- **Verified:** 41 islands: pairs dance, the musician plays, Old Tom watches; strings on 150 of 151
  islands (one has no posts to tie them to: it still dances); 40 islands of random rain, nobody stuck;
  browser (the dance, the strings, fireworks, the sparkler, the tune switching), console clean.

### 2026-12-05 — Afternoon tea

- **Done:** every afternoon two neighbours have tea at the host's doorstep (`core/systems/tea.ts`; in
  turn: the keeper and the baker host the baker, the keeper or the lumberjack). A little laid table between
  two stools (`render/TeaTable`, only while they sit), on three tiles near the door that nothing solid
  touches (no fence, wall or tree, in the row or round it), off the paths and the door steps. They sit
  facing each other (`Errand.sitFacing`) and chat, with a cup bubble now and then. In the rain both go
  into the host's house, and the guest comes back out of that door (`Villager.indoorsAt`). The keeper
  takes the washing in at noon now (it ran into tea time).
- **Fixed on the way:** walking past someone seated is for benches only (a tea guest bumped into the
  host on her stool).
- **Verified:** 41 islands × 4 days: both seated every time; 40 islands of random rain, nobody stuck;
  browser, console clean.

### 2026-12-05 — Market morning

- **Done:** while the baker minds the stall (now until about 3 PM), the keeper, the angler and the
  lumberjack come shopping (`core/systems/market.ts`): a line before the counter (its front, else an end
  of the stall, wherever the ground is open longest; Old Tom's egg spot keeps clear of it), served one
  at a time (a bread bubble, a smile), then home to their door with a basket of bread (`groceries`).
  Shopping holds them until served and home (`updateRoutine`'s `hold`), but never past the evening; if
  the stall shuts, the line breaks up. The routine's handed-in errand is general now (`assigned`).
- **Verified:** 47 islands with a stall: the keeper and the angler served on all, the lumberjack on 40
  (the stall shuts before he gets there from the forest on the rest), a line on 16, never two at the
  counter; 40 islands of random rain, nobody stuck; browser, console clean.

### 2026-12-05 — The lumberjack

- **Done:** a big bearded uncle in a red beanie and a plaid shirt with braces (`assets/lumberjackParts.ts`;
  a mustard rain jacket in the rain) and his log cabin with a woodshed at the edge of a forest
  (`assets/paintWoodcutter.ts`), with a chopping block and a stump in front. His day: splits logs at the
  block (the axe swings, chips fly), works on a fallen log at the forest's edge, stacks the woodpile,
  lunch on his stump, firewood to the bakery (left beside its door), the village, the gathering (his own
  stump by the campfire: a seventh place, so there is still one for you), home. Rain: he works on, lunch at
  home. Where the site is found is shared with the post office now (`generation/buildingSite.ts`; the
  default island bakes the same as before it).
- **Fixed on the way:** props held over the body (the book on the bench, the sandwich) were drawn just
  behind their holder; they now take the holder's foot depth.
- **Verified:** 151 islands: a cabin by a forest (median 28 trees round it, 10 tiles from the village) and
  the stump, none re-rolled; his whole day on 40 of 41 islands (one skips stacking); 40 islands of random
  rain, nobody stuck; browser (chopping, the forest, lunch, firewood, rain, the campfire), console clean.
- **Not done:** the postman does not deliver to the cabin: with it his round ran past the gathering on
  14 of 121 islands. His round moved from 10 AM to the afternoon to fit lunch at home.

### 2026-12-05 — The night owl becomes a young angler

- **Done:** the night owl's outfit was the first villager's ("the girl") and said nothing about
  fishing. Now a young man in an olive bucket hat, a khaki fishing vest over a striped shirt and green
  rubber boots (`assets/anglerParts.ts`; a dark-green rain jacket in the rain). A tackle box behind
  him on the dock; a lit lantern at his feet on the plaza bench after dark (`render/OwlLantern`, its own
  light and glow; not by the campfire). `withoutBackpack` moved to `assets/characterTorsos.ts`.
- **Verified:** browser (the dock, the bench at night, the rain), console clean.

### 2026-12-01 — Letters in the cottage mailbox

- **Done:** the postman leaves a letter in the cottage mailbox every day: its flag goes up, "A letter for
  you!", reading it lowers the flag ("It's empty." until the next day). Four letters in turn; a letter not
  read yet waits. He tells you about it if you talk to him.
- **Verified:** tests (a whole delivery, reading, the next day's letter); browser (flag up, flag down, a
  page open), console clean.

### 2026-12-01 — The postman

- **Done:** a post office just outside the village on every island (look approved from a picture: red
  roof, navy trim, orange letterbox) and a postman in an orange coat with a navy cap. Sorts letters at
  5 AM, delivers to the cottage mailbox and every door, has a sandwich on the plaza bench, finishes the
  round and empties the letterbox, joins the gathering, goes home. In the rain: an orange hood, the
  sandwich at home.
- **Verified:** 151 islands get a post office, none re-rolled; 121 simulated days: every letter
  delivered on 117 (one left behind on three, its doorway blocked; one ran out of day); 40 islands of random rain, nobody
  stuck; browser (dawn, mailbox, farm, bench, rain, campfire), console clean.
- **Gotchas:** villagers could deadlock in a doorway (D87). Island seeds without a plaza bench: he
  eats standing by the well.

### 2026-11-29 — Fresh island screenshot in the studio (user request)

- New `public/portfolio/island.webp` (800×525) from the current default island (seed 4178021422): the
  village, the cottage, the farm and pasture, the hot spring, the dock and the workspace.
- **Verified:** typecheck, lint, tests, build; the picture itself, and its page in the studio panel (not opened there).

### 2026-11-29 — The village works in the rain (user request; part 4 of 4)

- What everyone does depends on the island clock and on whether it rains. The keeper fetches water,
  sweeps and walks about in a new slate-blue raincoat (front, back and side), after taking the washing
  in; the baker sells, or minds the stall, under the awning; the night owl fishes, soaks and sits out in
  her raincoat, but reads at home; Old Tom does all his chores, milking and brushing at the shelter,
  where the animals stand. The evening gathering goes home, and comes back if the rain stops before
  bedtime. They change only once the weather has lasted `rainyDay.reactSeconds` (5 s). Rainy greetings.
- Found on the way and fixed: someone with an animal across the only way in sets off all the same; the
  baker and Old Tom no longer share a place at the stall; a hurrying villager no longer steps back and
  forth past the middle of a tile.
- **Verified:** typecheck, lint, tests (everyone's work in rain at five times of day on three islands,
  back to the gathering, a moment of rain changes nothing, milking and brushing at the shelter), build;
  a day and a half of random rain on 14 islands at the real time step (40 showers) and on 20 at a coarser
  one (55): nobody waits more than 12 s on the way; browser: sweeping, selling, milking, brushing in rain.

### 2026-11-29 — A seat for everyone at the campfire (user request; part 3 of 4)

- Two log seats end to end and two stools: six places, for the three villagers, Old Tom and you, with
  one to spare (the patch is the same size; the default island is re-baked, only the logs change).
- If you sit in someone's place they notice on the way and take another free one.
- **Verified:** typecheck, lint, tests (everyone seated on five islands with room for you; a taken seat),
  build; 121 seeds (all have it, none changed attempt); browser: a campfire evening.

### 2026-11-29 — Rain that stays in the world (user request; part 2 of 4)

- The streaks have their place on the island (as the drifting leaves do), so walking leaves them behind
  instead of carrying them along. The breeze blows them: slanting in a shower by day, straighter in the
  calm of the night (three streak sprites). `render/rainPattern.ts`.
- **Verified:** typecheck, lint, tests (a moving camera leaves every drop where it was, or a whole
  screenful on), build; browser: day, night, walking; 240 FPS on the GPU.

### 2026-11-29 — Random rain (user request; part 1 of 4)

- The weather rolls its dice every 10 seconds for as long as the page is open: dry, a 4 % chance that
  rain starts; raining, a 10 % chance that it stops; 25 % of visits arrive in the rain. New dice every
  visit (before, an island always had the same showers). The fixed first shower is gone (D78).
- Random rain brought out old jams, now fixed: hens no longer slide into each other, the cat keeps off
  the keeper's feet, nobody settles on a spot somebody stands on, and anyone blocked for a few seconds on
  the way somewhere squeezes past for a moment (never past the player). Before, Old Tom, the cow and the
  sheep could block each other for good, and the cat could be kept from its doorstep by the puppy.
- **Verified:** typecheck, lint, tests (the chances over 60 hours, arrival, different visits, kept dry or
  wet; nobody stuck on the islands that used to jam), build; 25 islands through a shower and a night.

### 2026-11-29 — The stargazing lookout (user request; third of three chill places)

- A wooden deck on posts in a corner of the island by the sea, on every island: railings, a bench, a
  lantern that glows at night, steps straight up the front, and a brass telescope pointing to where
  the sea is. At the steps you climb: the player walks straight up, stands facing the sea, and the view
  fades to the sky: stars, the moon, constellations of the island's own (the Cat, the Fishing Rod, the
  Cottage, the Llama, the Rooster) and shooting stars at night; clouds by day; warm colours at dawn and
  dusk; grey with rain falling towards you when it rains; the sea along the horizon and the deck's
  railing in front. Moving, Space, a tap or the joystick brings the player down.
- Changed from the agreed plan while building (user): no blanket (a bed in the open didn't look
  natural), standing instead of lying, by the sea in a corner of the map; a grassy hill was tried and
  dropped (the art didn't hold up); front steps on every island, only straight up (no slanting paths).
- **Verified:** typecheck, lint, tests, build; a sweep of 121 seeds (every one has its lookout, none
  changed attempt; 47 look left, 23 up, 51 right); browser: the lookout by day and night, the night and
  dusk skies (day, dawn and rain skies were seen before the sea and the railing were added). Not
  checked on a phone.

### 2026-11-29 — Fix: Old Tom brushing empty air in the rain; a deeper shelter (user report)

- In the rain the llama went to the shelter but he carried on brushing (and would have milked no cow).
  Now milking and brushing wait for the rain to stop: he stands beside the shelter in his oilskin
  (`rainWait`) and goes back to it if there is time; hay still goes ahead. The brush, stool and pail
  show, and he sits, only once the animal stands in its place (`PastureState.tending`). The brush has
  a handle that starts at his hand.
- The shelter is two tiles deep: a straw floor and a roof on front posts, so the animals are really
  under cover (the map is unchanged).
- **Verified:** typecheck, lint, tests (rain stops the milking at once, he waits, the animals are under
  cover, and it goes on afterwards; brushing only with the llama there), build; browser: brushing dry
  and in the rain, milking, hay, rain, night.

### 2026-11-29 — A chubbier, cuter cow, sheep and llama (user request)

- Repainted in chibi proportions: big round heads, plump bodies, stubby legs, two-pixel eyes, rosy
  cheeks, a soft shade under the chin. The cow has a wide pink muzzle and caramel patches, the sheep
  round wool and a peachy face, the llama a caramel fringe and a woolly neck. Cow 24×22, sheep 20×18,
  llama 20×24 (side, front and back, all six poses); a wider shadow for all three.
- **Verified:** typecheck, lint, tests, build; browser: by day, hay, milking, brushing, rain, night.

### 2026-11-29 — Old Tom's chores in the pasture (user request; part 2 of 2)

- Late morning he lets himself in through the pasture gate with an armful of hay (the rack fills, and
  the cow, the sheep and the llama come to it), milks the cow on a little stool, then brushes the
  llama; before the evening he looks in from the gate. The gate only opens for him, so you can never
  be shut in. Times: 0.40 hay, 0.46 milking, 0.51 brushing, 0.56 eggs to the stall, 0.63 the look
  (milking starts a little earlier than planned, so it lasts long enough to see; this replaces his
  leaning on the fence to watch the hens). `farm.haySeconds`, `animals.grazerCalledFactor`.
- **Verified:** typecheck, lint, tests (hay, milking, brushing, the look, the gate, the animals stay
  in; also run over 60 seeds), build; browser: the open gate, hay, milking, brushing.

### 2026-11-29 — Old Tom's pasture: a cow, a sheep and a llama (user request; part 1 of 2)

- A fenced field beside the farm (gate, an open shelter with a hay rack, a water trough) with a cow,
  a sheep and a llama: they wander and graze, lie down after a long rest, go for a drink, stand
  together by the shelter in the rain and sleep there at night (in view). They never run from you;
  looking at one over the fence says "Moo.", "Baa!" or "The llama looks at you, unimpressed. Then
  hums." Side, front and back views. Placed right after the farm (`placePasture`), clearing trees if
  it must; nothing built moves; required wherever there is a farmhouse. Default island re-baked.
- **Verified:** typecheck, lint, tests (placement, only nature cleared, required; the animals stay in
  the field, drink, gather in the rain, sleep at night, never flee, their lines), build; a sweep of
  122 seeds (none failed or lost its pasture; on 7 of the 120 numbered ones there is no room near
  the farm, so it lies further out); browser: day, rain and night.

### 2026-11-29 — The chickens follow Old Tom's day (user request; part 2 of 2)

- In the morning the birds wait in the hen house until Old Tom opens it (the hens have laid:
  eggs in the nesting box); in the evening he shuts it once every bird is in. When he feeds them,
  grain lies by the trough for a while and the hens and the rooster go to it. He collects the eggs
  (the hen house then says so), and once he has taken them to the market stall, the stall has
  "fresh eggs from Old Tom's hens" too. New `farm` settings. `core/systems/farm.ts`,
  `render/FarmGrain`.
- **Verified:** typecheck, lint, tests (shut at night once all are in; the birds wait for him in
  the morning and the eggs are there; grain while he feeds; the eggs collected and at the stall;
  the hen house's words), build; browser: the grain by the trough with Old Tom at the fence and the
  birds coming out.

### 2026-11-29 — Old Tom and his farmhouse (user request; part 1 of 2)

- A new villager, Old Tom, who keeps the animals: a brown flat cap, a grey-brown beard, blue
  overalls over a red shirt (front, back and side views, a dark green oilskin for the rain). He
  lives in a red farmhouse with a white-braced barn door, built beside the chicken run as one farm
  (to the run's right, or its left where only that fits, a one-tile path between). The run and the
  farmhouse are placed together, just outside the village and away from the cottage and the
  workspace (checked on 122 seeds: every island has its farm, none changes because of it). The
  default island is re-baked.
- His day: opens the hen house at dawn (0.22), feeds the hens at the trough (with a scoop), refills
  the water (bucket), collects eggs at the nesting box (egg basket), leans on the fence watching
  them, takes the eggs to the market stall, joins the evening gathering, closes the hen house
  (0.85) and goes home (0.88). He works from outside the fence. In the rain he carries on in his
  oilskin (only the gathering is called off). He has his own conversations (and points to the
  workspace like everyone). Settings: `villagerDay.rancher`.
- **Verified:** typecheck, lint, tests (the farmhouse beside the run with its door open; Old Tom
  at the trough feeding, home at night), build; 122 seeds; browser: the farm by the village with
  Old Tom at the fence.

### 2026-11-29 — The keeper sees to the washing (user request)

- The washing is out by day (from 0.30 to 0.64) and in at night. When it rains, the keeper
  hurries out in the rain to take it in, a piece at a time (full, half, empty), and carries the
  basket home; once everything has dried, if it is still day, he hangs it out again (else next
  morning). Every morning he hangs it out and late in the afternoon he takes it in. (The keeper is
  the old farmer with the straw hat.) The line
  says what is happening when you look at it. New `laundry` settings.
- Fixed on the way: a chick already in the hen house popped out again when a shower started
  during its early bedtime (it now stays in, whatever the weather).
- **Verified:** typecheck, lint, tests (out by day and dry, piece by piece, taken in when it rains
  then home with the basket, hung out in the morning, taken in late in the afternoon; nobody
  walks through anybody), build; browser: in the rain, one line already empty and the keeper at
  the other taking it down.

### 2026-11-29 — Fix: no more skipped-looking frames when walking diagonally (user report)

- The camera glides at device-pixel steps while the player snapped to whole art pixels (about
  three device pixels on a phone). Walking straight (about 1 art pixel a frame) that looked even,
  but on a diagonal each axis moves about 0.75 a frame, so the player jumped on three frames in
  four against the gliding camera: it looked like skipped frames. The player (the followed
  character) now snaps to device pixels like the camera (`CharacterSprite` `followed`), so the
  two move together; villagers keep whole art pixels.
- The joystick also keeps its way while a thumb wobbles near the line between two ways (about
  10° past it to switch), so the direction and the sprite never flip back and forth.
- **Verified:** typecheck, lint, tests (the wobble kept, then switching once clearly past),
  build; phone emulation: a diagonal drag draws the player crisp in its side view; console clean.

### 2026-11-29 — The side view on diagonals (user request)

- Walking diagonally with the joystick now shows the player from the side (facing left or right),
  like most top-down pixel games; straight up or down still shows the back or the front. (Tried
  first instead of painting diagonal views.)

### 2026-11-29 — A bigger joystick (user request)

- The floating joystick is about 30% bigger: the ring 44×44 (was 34), the knob 18×18 (was 14),
  and the knob reaches a little further (14 px).

### 2026-11-29 — Phones: a floating joystick (user request)

- Drag anywhere and a joystick comes up under the thumb (a ring where it came down, a knob that
  follows): the player walks the way it is dragged, eight ways (diagonals too), and runs when the
  drag goes further. Let go and the joystick goes away. A tap still walks there (or up to a
  person or thing to use it); a press that doesn't move is a tap however long it lasts (before,
  holding a little long turned into steering, so taps sometimes didn't walk). Dragging while
  sitting stands up. `core/systems/stick.ts`, `setStick`, `render/TapToWalk`; removed
  `steer.ts` and the steering ring; `touch.deadZonePx` / `touch.runPx`.
- Also: no pull-to-refresh or page bounce; a bigger interact button; the phone hint reads
  "Tap: walk there · Drag: walk (far: run) · Tap people & things: interact".
- **Verified:** typecheck, lint, tests (dead zone, eight ways, run, facing on diagonals, the
  player moving diagonally, standing up), build; phone emulation: the joystick under a drag, a
  long drag running down to the beach, a 600 ms still press walking to the spot; console clean.

### 2026-11-29 — Fix: no more rocking on the spot when walking to a tap (user report)

- On phones the player sometimes zig-zagged on the spot instead of walking to a tapped place:
  to line up with the next tile it had to come within 0.375 px of its middle, but a step is about
  1 px (2 px running), so some starting points overshot back and forth for ever (and, still
  moving, it never counted as stuck). Now within 2.5 px (more than a running step) it snaps onto
  the line or the tile's middle. Test: six off-centre starts, walking and running, all arrive.
- (Taps that sometimes didn't walk: a press held a little long turned into steering; the
  floating joystick, next, replaces that.)

### 2026-11-29 — Docs brought up to date (user request)

- PROGRESS status (F3 dev-only, phone controls, hosting done), README controls (Space, M, R for
  everyone, phones), ARCHITECTURE (the run's birds), DECISIONS (D69 superseded by D76 follow your
  finger; D75 updated by D77 the L-shaped run; D78 the first shower of a visit), ROADMAP (hosting
  done, the chill places, later ideas that are already in).

### 2026-11-28 — Everything happens in one visit (user request)

- A visitor who stays about five minutes now sees it all: the first shower comes 25 s after
  arriving and lasts 60 s (new `weather.firstClearSeconds` / `firstRainSeconds`), so the rain,
  the puddles, the kid splashing and the birds singing come early and the first evening stays dry;
  later dry spells are 150–210 s and showers 60–90 s (they fall at night or the next morning).
- Schedules: the owl's soak starts at 0.55 (she gets about half a minute in the spring), the
  evening gathering at 0.68 and home at 0.9, the campfire is lit from 0.68 (on the default island
  all three sit round it for about 30 s).
- A simulated visit on the default island: rain 25–85 s, the owl soaking from 87 s, the campfire
  gathering 142–171 s, night with fireflies and shooting stars, the rooster crowing from 274 s, a
  second shower at dawn, the well gathering on the second evening (about 7 minutes in).
- **Verified:** typecheck, lint, tests (the first shower's timing, then the usual spells), build.

### 2026-11-28 — Chicken run: L-shaped, away from the cottage, no sunflowers (user request)

- The run is an L now (or its mirror, whichever fits), not a box. The sunflowers are gone (the
  user didn't like them). Two hens, a rooster and two chicks.
- It sits just outside the village (touching its edge on every seed checked), at least
  `village.chickenCoopHomesGapTiles` (7) from the cottage and the workspace. Where trees, bushes
  or rocks stand in the way it clears a little glade (spots that clear less win); anything built
  never moves. Checked on 122 seeds: every island has its run near the village and away from the
  houses, and none changes because of it. On the default island it is on the east side of the
  village, by the market. Re-baked.
- Fixed on the way: two rabbits could hop into the same tile at once.
- **Verified:** typecheck, lint, tests (layout, near the village, away from the cottage and the
  workspace, only nature cleared, required; birds; nobody walks through anybody), build;
  browser: the run by the market.

### 2026-11-28 — A livelier chicken run, on every island (user request)

- Every island now has the chicken run: if no spot fits just outside the village, it tries closer
  in, then on sand, then (last) without the clear walkway all round, as long as the gate can be
  reached and the run cuts nobody off. Validation requires it. Checked on 122 seeds: none of them
  changes because of it (the default island 4178021422 keeps its layout and gains its run).
- The run: a gate in the front fence, a feed trough and a water dish, a straw patch, sunflowers
  along the outside of the fence; the hen house has a nesting box with eggs and a rooster
  weathervane on the ridge. The hen house says what the hens are up to by the time of day.
- The birds: three hens, a russet rooster and two chicks (all with side, front and back views).
  The chicks trot after their mother; the hens and the rooster go to the trough and the dish and
  peck there; the rooster stops to crow at dawn (notes float up, and you hear a soft crow near
  the hen house). The chicks go to bed a little earlier.
- Fixed on the way: birds started on the same tile; a bird walking home in the rain could walk
  into one already huddled on its spot (now it picks another free spot, and settled birds are
  always gone round).
- **Verified:** typecheck, lint, tests (run layout and gate, required by validation; six birds
  in the run; chicks near their mother; hens at the trough facing it; the rooster still while
  crowing; the hen house's words by time of day; the crow's sound by distance; nobody walks
  through anybody), build; browser: the run at dawn with the rooster crowing.

### 2026-11-28 — Default seed 4178021422 (user request)

- The default island is now seed 4178021422 (`generation.authoringSeed`), re-baked. It has no
  chicken run yet (no room for one near the bakery on this island); the coop update below adds it.
  The portfolio screenshot still shows the previous island.

### 2026-11-28 — The beach campfire (user request; second of three chill places)

- A ring of stones with a log seat and two log stools round it, on a sandy patch at the shore,
  as near the village as there is room (a new step, `placeCampfire`, after the hot spring; its
  patch turns to sand and joins the beach, with a short sandy strip if there's a gap; every seed
  has one; validation requires it and a way up to every seat). The default island is re-baked:
  only the campfire's patch changed.
- It burns from dusk until dawn: flames dancing, sparks flying up, a soft warm glow on the sand
  (strongest in the dark), and a crackle you hear nearby. By day, a thin curl of smoke.
- Every other evening (the first one too) the village gathers round the fire instead of the
  well: they sit on the log and the stools, the guitar comes along (held on the lap, notes
  floating up), and the night owl stays by the fire after the others go home. The baker mentions
  it. You can sit on any free seat (Space or a tap); the stools face the fire. A full seat says
  "Every seat is taken just now." (two people never share a seat any more, benches included).
- Settings: `campfire` (placement, burning times, every how many evenings, glow, sparks),
  `ambience.campfire`.
- **Verified:** typecheck, lint, tests (layout on six seeds, sandy and by the sea, only its patch
  and strip change, required by validation; burning times; campfire evenings; days counted at
  midnight; seats facing the fire, never shared; the village sitting round it on a campfire
  evening and at the well otherwise; the crackle), build; every seed 1–80 and the default get one;
  browser: by day (embers and smoke), the evening gathering with the guitar, at night sitting on a
  stool with the owl; console clean.

### 2026-11-28 — CV download name (user request)

- The CV now downloads as "Charles Jonathan - Software Engineer.pdf" (the link's `download`
  attribute names it; the file on the site keeps its URL-safe name). `PortfolioLink.download` is
  now the file name to save as.

### 2026-11-28 — The hot spring (user request; first of three chill places)

- A new place to relax: a warm, milky-turquoise pool ringed with rocks, with a little stone
  lantern beside it, on quiet open grass away from the village and the houses, among trees and
  near a trail. Every island gets one (a new last-but-one generation step, `placeHotSpring`, so
  nothing else moves; validation requires it and a way up to it). The default island is re-baked:
  only the spring, its lantern and a few cleared tufts changed.
- Space (or a tap) steps into the water and sits down, in up to the chest with a ring of ripples;
  Space again climbs out. The button reads "Soak" / "Get out". Two seats; never two on one.
- Steam rises from the water all day, thickest on a cool morning and in the rain. The lantern
  glows after dark. A soft lapping and bubbling you hear as you come near (`spring` sound layer).
- The night owl goes for a soak late in the afternoon (new `soak` activity, no raincoat in the
  pool) and tells you about the spring.
- Settings: `hotSpring` (placement, steam), `ambience.spring`, `layerVolumes.spring`.
- **Verified:** typecheck, lint, tests (placement on six seeds, nothing else moves, required by
  validation; soaking and seats; steam; the owl's soak; the spring's sound), build; every seed
  1–80 and the default get a spring; browser: standing by, soaking (morning steam), night (lantern
  glow), the owl soaking, a phone tap walking over and stepping in; console clean.

### 2026-11-28 — Studio phones smaller again (user request)

- The shelf phones are 7×10 now (were 7×12), screen 5×6: the app screens keep the header with a
  title, a list and the tab bar; the island screen keeps sea, shore, grass, roof and tree.
- **Verified:** typecheck, lint, tests, build; the shelf sprite preview checked.

### 2026-11-28 — New CV, smaller phones, fresh screenshot (user request)

- The CV PDF (`public/portfolio/charles-jonathan-cv.pdf`) is replaced with the new one, and the
  Experience bullets in `portfolio.ts` follow its wording (Poly, Flutter apps, RESTful APIs,
  klikUMKM, SCBD).
- The phones on the studio's top shelf are a bit smaller (7×12 instead of the larger frame),
  same design: dark body, island screen, home bar.
- New `public/portfolio/island.webp` (800×525) from the current island (seed 3068120830:
  the coop, the dock, the cottage, the studio).
- Puddles after rain use the user's values: `afterRain` 4 village / 2 field puddles, dry in 40 s.
- **Verified:** typecheck, lint, tests, build; the shelf sprite preview and the screenshot checked.

### 2026-11-28 — Follow your finger on phones (user request)

- The fixed slide-stick is gone (feedback: a fixed spot is awkward). Now there are two kinds of
  touch, anywhere on the screen: a quick tap walks there (or up to the villager, sign or door you
  tapped, to use it), as before; a finger held down (`touch.holdMs`, 180 ms) or slid steers: the
  player walks towards the point under it, following as it slides, and stops when it lets go (or
  `touch.stopTiles` short of it). Four ways, keeping the current direction until lined up, so a
  diagonal is a clean L, not a zig-zag. A soft ring on the ground shows where you are heading.
  The small interact button stays. `core/systems/steer.ts`, `render/TapToWalk.tsx`; removed
  `ui/SlideStick`, `ui/stickDirection` and `touch.tapToWalk` / `touch.deadZone`.
- Found on the way: music and nature sounds started on the first `pointerdown`, which a phone
  does not count as a gesture (only the finger's lift does), so sound could not start from a touch.
  They now start on the first `pointerup`.
- **Verified:** typecheck, lint, tests (steering: towards the finger, stops close, clean L), build;
  phone emulation: a held finger walks the player along the path with the ring showing, a quick
  tap walks there (into the studio when tapped by it); console clean.

### 2026-11-28 — No rainbow (user request)

- The rainbow after a shower is gone (the user found it silly): its sprite, `afterRain.rainbowSeconds`
  and its drawing. What stays after rain: puddles drying, the kid splashing, birds singing.
  `render/AfterRain.tsx` became `render/Puddles.tsx`.
- **Verified:** typecheck, lint, tests, build.

### 2026-11-28 — Fix: chickens stuck when rain starts (user report)

- Two ways the chickens could freeze heading for shelter: two of them standing on each other's
  sheltered spot, each waiting for the other to move; or one waiting behind another already
  huddled on its way. Now a chicken may huddle on any free sheltered spot by the hen house; and if
  someone is in its way for a second, in the rain it simply huddles where it is (and stays put
  until the shower ends), while at night it finds a way round them to the hen house.
- **Verified:** typecheck, lint, tests (new `chickensInRain.test.ts`: on four islands every chicken
  huddles down when a shower starts; it failed on the old code), build.

### 2026-11-28 — Music at the evening gathering (user request)

- The first villager settled in round the well in the evening (the old man, on the default island)
  plays a little guitar: held across the body, with notes in three soft colours floating up and
  swaying as they rise. A soft guitar plays in the ambience (plucked chords round C, A minor, F,
  G, made in code like the chimes): full within 3 tiles, fading to silence by 14 (`ambience.guitar`),
  gone indoors and when the gathering ends.
- `core/systems/eveningMusic.ts` (who plays), a `guitar` sound layer (`shared/audio`), `render/EveningMusic.tsx`,
  `assets/paintMusic.ts`.
- **Verified:** typecheck, lint, tests (the first settled-in villager plays; the guitar fades with
  distance), build; browser at the gathering: the old man playing, notes floating up; console clean.

### 2026-11-28 — A proper heart in the balloon (user report)

- The heart looked like a diamond (its round lobes blended into a point). It is now drawn pixel by
  pixel from the classic heart shape: two lobes with a dip between, a pointed bottom, shading on
  the lower right and a shine. The smiley's eyes moved up a row so they no longer join the smile
  into bars.
- **Verified:** typecheck, lint, tests, build; the balloons previewed as a sprite sheet.

### 2026-11-28 — After the rain (user request)

- Puddles: a few fixed spots on the village paths and in the kid's field fill while it rains and
  shrink as they dry over `afterRain.drySeconds` (three sizes, a darker rim and a sky glint).
  The weather now counts the seconds since the last shower (`weather.sinceRain`).
- The kid goes splashing: after a shower, from a rest, the kid heads for the nearest field puddle
  and hops about in it with little splashes while the puppy wags nearby (`splash` mode).
- A soft rainbow fades in over the sky for `afterRain.rainbowSeconds` after a daytime shower
  (drawn faint and fading as a whole; it keeps its place in the view, like a far-off sky).
- The birds sing as they come out from under the trees (a note balloon over each).
- Fix found on the way: while the kid walked back to the field, the puppy kept trotting into the
  kid's next step; now it waits while the kid walks, then comes to sit beside them.
- `core/systems/puddles.ts`, `render/AfterRain.tsx`, puddle and rainbow sprites in
  `assets/paintWeather.ts`.
- **Verified:** typecheck, lint, tests (puddles fill and dry, the kid reaches a puddle and splashes,
  birds sing leaving shelter, the weather counts since the rain), build; browser started just after
  a shower: puddles on the paths, the rainbow, the kid by a field puddle; console clean.

### 2026-11-28 — Rounded emote balloons (user follow-up)

- The square cards became small rounded balloons (user: best shape, game-like, cute, not
  overwhelming): 13×12 with well-rounded corners, a soft shade and a tiny tail (13×14 in all,
  narrower than a character). Icons are 9×9 with outlines: chat dots, a flat yellow smiley with
  rosy cheeks and a curved smile, a musical note, a three-finger waving hand, a fish, a heart.
- **Verified:** typecheck, lint, tests, build; every balloon previewed as a sprite sheet.

### 2026-11-28 — Square, game-style emote bubbles (user request)

- Bubbles are now square cards in a classic game style: 15×15 (odd, so icons have a true middle;
  about a character's width, so they sit over a head without crowding it), cream with a dark
  outline, rounded corners, a soft shade along the bottom and right, and a small tail. The icons
  (11×11) are drawn from soft shapes with their own outline and a shine: three square chat dots,
  a yellow smiley with rosy cheeks, a bold musical note, a waving hand with spread fingers, an
  orange fish and a red heart. `assets/paintBubbles.ts`.
- **Verified:** typecheck, lint, tests, build; every bubble previewed as a sprite sheet.

### 2026-11-28 — Fishing pose fixed; ducks clear of the dock, fish clear of the ducks (user report)

- The fisher facing left (the new island's dock points west) held a squashed rod with no line.
  Cause: the rod swapped shape by re-pointing one plane at another frame, which only works for
  frames of the same size; the side rod (16×12) was squeezed into the down rod's 8×16 plane. Now
  each way of holding it has its own plane. Also: the rod and bobber are drawn at the angler's
  own depth (in their hands, not behind them), the line is dark enough to see on the water, and
  each bobber hangs right at the end of its line.
- Ducks swim a tile clear of the dock (`duckWater`), so they never paddle over the planks. A
  leaping fish picks its spot as the leap starts, at least two tiles from every duck, and keeps it
  (`leapSpotAwayFrom`).
- **Verified:** typecheck, lint, tests (no duck water touches the dock on four islands; leaps keep
  clear of a duck), build; browser: the fisher on the west-facing dock with rod, line and bobber.

### 2026-11-28 — A breeze you notice, leaves that stay put (user request)

- The drifting leaves moved with the player: they wrapped round the camera. Now each leaf drifts
  through the world (the pattern repeats every screenful, anchored to the island), so walking
  leaves them behind. Then (user follow-up) back to 4×4, made easier to see instead: sunny
  yellow-green, gold and orange with a dark edge and a tiny stem, flat or turning; 10 of them, a
  little faster, and the trees and
  grass sway a bit more (`breeze`: swayPx 3, base 0.7, leaves 10, leafSpeedPx 20).
- **Verified:** typecheck, lint, tests, build; the leaves previewed as a sprite sheet.

### 2026-11-28 — Bigger, clearer speech bubbles (user request)

- The bubbles over villagers, the kid and the puppy are bigger (18×15, were 14×12) with icons
  redrawn on a 12×9 grid: the wave is now a clear open hand (peach palm, four fingers, a thumb, a
  motion mark); chatting dots, a smile with rosy cheeks, two beamed notes, the caught fish and the
  heart are larger too. `assets/paintBubbles.ts`.
- **Verified:** typecheck, lint, tests, build; the bubbles previewed as a sprite sheet.

### 2026-11-28 — A new default island: seed 3068120830 (user request)

- The default island is now seed 3068120830 (`generation.authoringSeed` in `config.ts`; change it
  and run `npm run bake:island` to pick another). Re-baked: the lake and dock in the north-west,
  the studio at the top, the cottage in the middle, the village below, the chicken run to the west.
- **Verified:** typecheck, lint, tests (the baked map passes every validation rule), build;
  browser: the new island loads, console clean.

### 2026-11-28 — Chickens in a coop and a village cat (user request)

- The chickens and the cat are back, redrawn in the rabbits' soft round style, with side, front and
  back views (user rule from now on: every walking sprite gets vertical views too): a plump white
  chicken with a red comb, a grey tabby cat with a white chest.
- A chicken run (user request): a new last generation step, `buildChickenCoop`, puts a 7×5 fenced
  pen with a little red-roofed hen house on open grass just outside the village, near the bakery,
  never on a path, with a clear walkway round it (meadow flowers inside it make way). The baked
  map was re-baked (it was identical to generation before, so no hand edits were lost).
- The chickens peck about their run and scurry when someone comes to the fence; in the rain they
  huddle by the hen house, and at night they go inside (out of sight) and come out in the morning.
  The cat wanders the village, naps, flicks its tail, waits out rain as a loaf on a doorstep and
  sleeps there at night (never on a doorway). Trips home follow a proper path; everyone keeps a
  body-width apart (the no-overlap test now counts the animals). The first chicken fix (shelter
  by the bakery door) had boxed the baker in: that is why the run exists.
- **Verified:** typecheck, lint, tests (the run is fenced, outside the village, on grass, added last;
  chickens keep to the run, the cat to the village, at night the chickens are inside and the cat
  asleep; nobody overlaps), build; browser: the run with its hen house and three chickens.

### 2026-11-28 — Fix: the kid stuck on the doorstep, blocking the sweeper (user report)

- On the live site the kid stood by the house instead of playing, in the old man's way. Cause:
  the kid started beside the door in a dead-end pocket; the puppy came to sit beside them on the
  door tile, the only way out, and the kid would not walk through the puppy, so neither moved;
  the keeper could not reach the doorstep to sweep. Fix: the kid and the puppy start out in their
  field; the puppy never sits on a village door tile (passes through only: `Ground.keepClear`);
  and if the puppy is the only thing in the way, the kid squeezes past instead of waiting.
- **Verified:** typecheck, lint, tests (new `kidPlays.test.ts`: over four minutes on two islands
  the kid is never stuck by the house and the puppy never sits in a doorway; it fails on the old
  code), build; a 10-minute run on four islands: the kid never stuck, the sweeper at work.

### 2026-11-28 — Birds scattered over the studio, cottage and village (user request)

- Both flocks often landed in the same place (they picked at random). Now there is one flock in
  each of three places, before the studio, before the cottage and round the village well, with
  the birds shared between them; the forest-edge spot is gone. `core/systems/birdAreas.ts`.
- **Verified:** typecheck, lint, tests (three places, a flock in each, each keeps to its own),
  build; browser: birds by the well, before the cottage and by the studio.

### 2026-11-28 — Nobody walks through anybody (user request)

- Everyone on foot keeps out of each other's way: the villagers now also go round the rabbits,
  the kid and the puppy (they already went round each other); the rabbits never hop onto anybody
  (the player, a villager, the kid, the puppy, another rabbit); the kid and the puppy plan their
  paths round everyone and each other, wait a moment for someone stepping in front, then go round.
  The player bumps into the kid and the puppy too, like the rabbits and villagers. Birds are
  startled by anyone walking up (others from a little nearer than the player). The kid now starts
  beside the door instead of on it.
- `core/systems/bodies.ts` (who stands where, the small-body bump), `Crowd.others` in
  `wander.ts`, `Ground.occupied` and each playmate's `avoid` in `playmateMotion.ts`.
- **Verified:** typecheck, lint, tests (a new test steps the whole island 90 s in the morning and
  at the evening gathering and finds no two characters' feet overlapping; before the fix a long
  run found a few overlaps per island), build; browser: console clean.

### 2026-11-28 — Animals in the rain and at night (user request)

- Rain (once `rainyDay.shelterAt` heavy): each rabbit hops to its own spot by a tree or a bush
  and huddles there (low, ears laid back); the little birds fly to a spot under a tree in their
  place and sit fluffed up; butterflies, fireflies and gulls go; the kid goes indoors and the
  puppy waits by the door; the ducks paddle on (ducks like rain).
- Night (`wildlife.night`): the rabbits sleep at their spot (eyes closed), the duck family paddles
  to a quiet spot by the shore and sleeps, heads tucked; the birds roost out of sight and the
  puppy sleeps by the door, as before. Startled animals still hop or paddle off, then settle again.
- New frames: rabbit huddle and asleep (all views), duck and duckling asleep, a fluffed-up bird.
  `wildlifeRest` in `core/game/gameState.ts` says what the animals do; `duringTimes` (in
  `core/systems/dayNight.ts`) checks stretches of the day.
- **Verified:** typecheck, lint, tests (rabbits huddle or sleep at their spot, ducks sleep by the
  shore and wake by day, birds shelter fluffed up under trees, the puppy waits by the door in the
  rain), build; browser at night: the ducks asleep by the shore, a rabbit curled up.

### 2026-11-28 — A raincoat instead of the umbrella (user request)

- The umbrella is gone. Out in the rain, the night owl now changes into a rainy-day outfit: a
  yellow raincoat with the hood up (her hair becomes the hood, framing her face), no apron, red
  boots; she changes back when it clears. A second outfit strip for her look
  (`villager_1_raincoat_*`, `VILLAGER_RAINCOATS` in `assets/villagerParts.ts`), chosen in
  `render/VillagerSprites.tsx` by `wearsRaincoat` (`core/systems/rainyDay.ts`).
- **Verified:** typecheck, lint, tests, build; browser with rain forced on: the night owl on the
  bench in her raincoat.

### 2026-11-28 — Birds at the forest edge, the studio and the cottage (user request)

- The two bird flocks no longer live in the village: each picks, at random, one of three places
  and keeps to it: open ground at the forest's edge, before the studio, or before the cottage.
  `core/systems/birdAreas.ts`; each bird keeps its flock's place (`home`). Setting
  `birds.areaRadiusTiles`.
- **Verified:** typecheck, lint, tests (three places, birds start in and keep to theirs, still
  flutter off from the player), build.

### 2026-11-28 — A better umbrella (user request)

- The umbrella is drawn in two matching layers: the canopy just behind the villager (so it rises
  over the head) and the handle just in front (so the hand visibly holds it), at the villager's
  own depth. Standing or walking it is held upright at the side; sitting on the bench it rests on
  the shoulder like a parasol, leaning back and out, so the face stays clear. The canopy is a
  little bigger. Tilted layers are turned about the hand (`rotateAbout`, now shared in
  `assets/softShapes.ts`), so the grip never moves.
- **Verified:** typecheck, lint, tests, build; browser with rain forced on: the night owl on the
  bench and fishing on the dock.

### 2026-11-28 — A prettier, better-timed fish splash (user request)

- The splash is now a crown of foam and droplets that bursts up, spreads and falls back, then
  soft double rings spreading over the water (the last one breaking up as it fades), instead of
  the rain's small rings. Timing: the fish shows only once clear of the water, a small splash
  bursts as it leaves, and the big splash starts the instant it dives back in, where it went in.
  `render/fishLeap.ts` (pure: what shows at each moment of a leap), sprites in
  `assets/paintLakeLife.ts`.
- **Verified:** typecheck, lint, tests (burst before the fish shows, dive splash at the moment and
  place it goes under, room for the whole splash before the next leap), build; browser with leaps
  made frequent: the fish mid-leap, the rings on the water.

### 2026-11-28 — The puppy faces every way (user request)

- The puppy had only a side view; it now has a front view (coming towards you: round face, both
  eyes, muzzle, paws) and a back view (going away: ears, curly tail over the back), each with the
  same six frames (sit, wag, trot, sniff; asleep stays the curled-up side pose). The ball sits in
  front of its face (or behind its head) when seen from the front or back. Art in
  `assets/paintPuppy.ts` (moved out of `paintPlaymates.ts`).
- **Verified:** typecheck, lint, tests, build; the three views previewed as a sprite sheet.

### 2026-11-28 — The kid plays outside the village (user request)

- The kid and the puppy now play in a field of open land just outside the village (2–6 tiles past
  its edge, on the side nearest the kid's house), so the village stays calm; they still live in
  the house nearest the well. `core/systems/playField.ts`; settings `playmates.fieldTiles` and
  `playRadiusTiles`. The ball is held at hand height (it floated by the kid's face).
- **Verified:** typecheck, lint, tests (the field has no village tiles), build; browser: the kid
  and the puppy (ball in its mouth) in the meadow north of the village.

### 2026-11-28 — Studio: smaller phones, a tidier CV (user request)

- The project phones on the studio shelf are smaller and more phone-like (8×14 instead of 11×21),
  each standing in the middle of the tile that opens its project.
- Experience: the Laboratory Assistant role is gone (the panel and the Résumé page both read
  `portfolio.ts`). Wording: "4+ years of experience building Flutter apps…" in About and
  Highlights. The downloadable CV PDF (`public/portfolio/charles-jonathan-cv.pdf`) is the user's
  file and still has the old content until replaced.
- **Verified:** typecheck, lint, tests, build; the phone shelf previewed as a sprite sheet.

### 2026-11-28 — A village kid and a puppy (user request)

- A chibi kid (brown bob, yellow dress, red shoes) and a chubby tan puppy, both in the rabbits'
  soft round style, play by the well by day: fetch (the kid throws a red ball, the puppy dashes
  after it and brings it back, the kid cheers with a heart), chase (the kid runs about with the
  puppy at their heels) and a rest (the puppy sits wagging). When you come near, the puppy trots
  over, sniffs, wags and shows a heart, then goes back to play (then not again for a while). At
  dusk the kid goes indoors at the house nearest the well and the puppy curls up asleep by the
  door; they come out again in the morning. Not solid, so they never block a path.
  `core/systems/playmates.ts` (own rng), `core/systems/playmateMotion.ts` (paths and steps),
  `render/PlaymateSprites.tsx`, `assets/paintPlaymates.ts`, a `heart` bubble. Settings in
  `playmates`.
- **Verified:** typecheck, lint, tests (they go out and play fetch, the puppy greets the player
  with a heart, home at night with the puppy asleep by the door and out again by day), build;
  browser by day (the kid with the ball by the well, the puppy trotting) and at night (the puppy
  asleep by the door); console clean.

### 2026-11-28 — Life on the lake (user request)

- About every eight seconds a chubby orange fish (soft round style) leaps out of open lake water,
  nose up, level, nose down, and dives back in; splash rings spread where it left and where it
  landed (the rain's ring sprites). Paddling ducks leave a little V-shaped wake. The fisher on the
  dock now and then shows a "caught one!" fish bubble instead of a hum. `render/LakeLife.tsx`,
  `render/fishJumps.ts` (pure timing, two tiles clear of the shore), `assets/paintLakeLife.ts`
  (the tilted fish are rotated letter grids, so they keep hard pixels), a `fish` bubble.
  Settings in `lakeLife` and `social.catchShare`.
- **Verified:** typecheck, lint, tests (leap spots on open water, one leap per stretch then a
  splash, the fisher's catch bubble), build; browser with leaps made frequent: the fish mid-leap
  with its rings, the ducklings' wake; console clean.

### 2026-11-28 — Villagers in the rain (user request)

- When a shower gets going the keeper drops the chores and hurries home, the baker hurries under
  the market stall's awning, and the night owl carries on (fishing, reading, strolling) under a
  coral striped umbrella. When it clears, everyone goes back to their day. Bedtime stays bedtime.
  `core/systems/rainyDay.ts` (the routine asks it instead of the schedule while it rains), a new
  `shelter` activity, villagers' `speedFactor` for hurrying, `render/Umbrellas.tsx` and
  `assets/paintUmbrella.ts` (soft shapes). Settings in `rainyDay`.
- **Verified:** typecheck, lint, tests (who goes where in the rain, who carries an umbrella),
  build; browser with rain forced on: the owl fishing on the dock under her umbrella, the baker
  under the awning; console clean.

### 2026-11-28 — Little birds and seagulls (user request)

- Six little birds (four brown sparrows, two blue tits) peck, blink and hop about the village in
  two small flocks, and now and then flit a short way. Walk close and they flutter off to land a
  few tiles away from you. Three seagulls glide in lazy loops off the coast, flapping now and
  then, their shadows on the water. Out by day only. `core/systems/birds.ts` (own rng, so the
  rest of the island keeps its rhythm), `render/BirdSprites.tsx`, `render/gullFlight.ts`, settings
  in `birds`.
- Art in the rabbits' soft, round style (user request: cute and chill), drawn with a new shared
  `assets/softShapes.ts` (ellipses, rounded strokes, automatic outline) that the dog and fish
  will use too (D74).
- **Verified:** typecheck, lint, tests (birds start and stay on village ground, flee the player
  and land further away; gulls circle over the sea and flap now and then), build; browser: the
  flock by the thatched house, a gull off the coast; console clean.

### 2026-11-28 — Night sky and light on the water (user request)

- At night the stars and the moon are reflected on the water: a few dozen twinkling stars on the
  sea and, closer together, on the lake, with the moon's ripple-broken reflection in the lake's
  middle; about once a minute a shooting star streaks across the lake. At sunrise and sunset gold
  sparkles twinkle on the lake. Nothing shines under rain clouds. `render/NightWater` (untinted,
  flat on the water), spots and timing in `render/waterLights.ts`, sprites in
  `assets/paintWaterLights.ts`, settings in `waterLights`.
- Warm window light on the water was planned too, but the village sits inland (the nearest lit
  building is about 9 tiles from water), so it was left out (D73).
- **Verified:** typecheck, lint, tests (spots on water, night/dawn/dusk windows, twinkling, one
  shooting star at a time), build; browser at 11:30 PM (stars, moon, a shooting star) and 6 PM
  (gold sparkles); console clean.

### 2026-11-28 — The village goes to sleep (user request)

- Village house windows go dark one house after another (left to right) between about 9:35 PM
  and 11:15 PM and stay dark until dawn (`render/VillageNightObjects` `HouseLights`); the cottage
  and the workspace stay lit. The market stall closes in the evening and opens in the morning: a
  closed sprite with the awning rolled up and the crates under a cloth (`market_stall_closed`).
  Chimneys send three puffs at breakfast and dinner, two by day, one after bedtime. Timings in
  `villageNight` (pure helpers in `render/villageNight.ts`), following the held day/night too.
- **Verified:** typecheck, lint, tests (bedtimes in turn, stall hours, smoke by mealtime), build;
  browser at 10:20 PM: two houses dark, one lit, the stall closed; console clean.

### 2026-11-28 — Villagers being social (user request)

- `core/systems/villagerSocial.ts`: two strolling villagers who meet (2 tiles; 5 when gathered
  round the well in the evening or the night owl on its bench) stop, face each other and chat for
  6 s, taking turns with a speech bubble (… ☺ ♪), then wait 15 s. They wave (a hand bubble) when you
  come within 2.5 tiles, at most every 40 s, and hum (♪) now and then at their chores. Chatting
  villagers stand still and keep their activity until the chat ends.
- Bubbles: `assets/paintBubbles.ts` (cream paper, dark-wood outline, a tail at the speaker),
  drawn above everything by `render/VillagerBubbles`, untinted at night so they stay readable.
- **Verified:** typecheck, lint, tests (chats start and end, not during chores or far apart, the
  wider evening circle, waves, hums); a simulated evening on the island: chats for 18 s of 90;
  browser: villagers gathering by the well; console clean.

### 2026-11-28 — A breeze through the island (user request)

- Trees, bushes and grass tufts sway: `render/swayMaterial.ts` shears each sprite (its top edge
  leans with the wind, its base stays rooted), each plant in its own rhythm from where it stands,
  with slow gusts. The wind (`render/breeze.ts`) is a light breeze by day, stronger as a shower
  comes on, calmer at night. A few leaves (green and yellowed) tumble across the view by day,
  more when it's windy (`render/DriftingLeaves`). Settings: `breeze` in the config.
- **Verified:** typecheck, lint, tests (wind strength), build; browser: the crown's top rows
  shift between two moments while the trunk stays put; console clean.

### 2026-11-23 — A gently game-like font for the short text (user request)

- **M PLUS Rounded 1c** (SIL OFL, self-hosted Latin subset: 500 and 700, 22 KB each) for the short
  game text through one CSS variable, `--game-font`: the message box, the clock, the F3 readout,
  the phone interact button, the controls list, the portfolio panel's titles, buttons, tags and
  notices, the Résumé headings. Long paragraphs keep the system font. The pixel font (Pixelify
  Sans) stays on the loading line only: on dialog it was too much. The user compared Nunito,
  Fredoka, Quicksand, M PLUS Rounded 1c and Pixelify in a mock of the UI before choosing.
- **Verified:** typecheck, lint, tests, build; browser: the message box and clock in the new font;
  console clean.

### 2026-11-23 — Fix: a tap on "Look" opened and closed the workspace panel (user report)

- The phone interact button acted on touch-down, so the panel opened under the finger and the
  tap's own click then landed on the panel's backdrop and closed it (a long press worked: no
  click). The button now acts on the click (finger lifted), so nothing is left to close it.
- Belt and braces: the panel also ignores backdrop taps for 0.4 s after it opens (`OPEN_GRACE_MS`).
- **Verified:** phone emulation: a quick tap opens the mailbox message and it stays open.

### 2026-11-23 — Ready for a custom domain (user request)

- The deploy workflow builds for the repo variable `PAGES_DOMAIN` (e.g. `charlesj.town`) when it is
  set: address prefix `/` and full address `https://<domain>/`; unset, it keeps `/<repo>/`.
- `charlesj.town` did not exist in DNS yet ("name does not exist" from the .town registry), which is
  why GitHub reported InvalidDNSError: the domain must be registered and point at GitHub Pages
  (README: four A records + `www` CNAME) before GitHub can verify it.

### 2026-11-23 — New island screenshot, a pixel font on the loading screen (user request)

- `public/portfolio/island.webp` (the workspace's "This island" project) is a fresh 800×525 shot of
  today's island: village with washing lines, villagers at work, cottage, workspace, lake and ducks.
- The loading line uses **Pixelify Sans** (SIL Open Font License), self-hosted in `public/fonts/`
  (8 KB, licence alongside) and preloaded, so no request goes to Google.

### 2026-11-23 — A cosy loading screen (user request)

- While the island downloads: the pixel cottage from the tab icon on a cream-to-peach morning sky,
  three smoke puffs rising one after another from the chimney, the window glowing softly, and a
  line that changes every 2.2 s ("Putting the kettle on…", "Lighting the lanterns…", "Waking the
  ducks…", "Sweeping the doorstep…"). Plain HTML/SVG/CSS (`pages/LoadingCottage`), so it shows at
  once; no motion with reduced-motion settings. The very first paint is cream too (`index.html`).
- **Verified:** typecheck, lint, tests, build; production build on a throttled connection: the
  cottage, smoke, glowing window and message; console clean.

### 2026-11-23 — Deploying to GitHub Pages (user request)

- `.github/workflows/deploy.yml`: on every push to `master` (or by hand): `npm ci`,
  `npm run check`, then publish `dist` to GitHub Pages. Nothing deploys if a check fails.
- The site lives under the repo's name (the user chose **slow-living**:
  `https://charlesj29.github.io/slow-living/`). The workflow sets `BASE_PATH` and `SITE_URL`
  from the repo name; Vite uses them for the address prefix (`base`), the router for its
  `basename`, and the link-preview image becomes a full address (plus `og:url`). Locally both
  default to `/`, so dev and builds are unchanged. `404.html` is a copy of the page, so wrong
  addresses still open the island.
- Tests get a 30 s time limit (ESLint-driven layer tests were close to the 5 s default).
- **Verified:** typecheck, lint, tests, build; a `/slow-living/` build served locally: page,
  icons, screenshots, CV and preview image all load under the prefix, a wrong address opens the
  island, console clean.
- **Next (user, on GitHub):** make the repo public, rename it to `slow-living`, set Pages source
  to GitHub Actions, push `master`.

### 2026-11-23 — Calmer phone controls (user request)

- The slide-stick and the interact button are quieter: see-through, thin soft borders, light
  shadows. The stick rests faded (65%) and brightens only while touched; its knob is a bit smaller
  (2.5rem; the stick stays 7rem). The interact button is smaller (3.1rem) with softer text.
- The "Slide the stick to walk" hint is gone.

### 2026-11-23 — Phone controls: slide-stick, a small interact button, a settings gear (user request)

- **Slide-stick** (`ui/SlideStick`, bottom left): a round base whose knob follows the thumb;
  walking goes the way it leans most (four ways, no diagonals, no running on phones), and it
  springs back when let go. A D-pad was built first and replaced at the user's request.
- **Interact** (`ui/ActionButton`): a small round button with just the word inside (Talk, Read,
  Look, Sit, Stand), shown only when something is in reach or you're sitting. Messages continue
  with a tap on the screen. Both press virtual keys (`TOUCH_KEYS` in `controls.ts`), so walking,
  collisions and interacting are exactly the keyboard's.
- On phones taps no longer walk (`touch.tapToWalk`, off); without the stick (`touch.controls`
  off) taps walk as before.
- **Settings gear** (`ui/HudMenu`, phones only): the top-left buttons fold into one gear; every
  button in it is the gear's size (44 px). They stay mounted while folded (the music keeps
  playing). The zoom buttons moved in there too.
- A smaller clock on phones. **FPS:** `debug.alwaysShowFps` shows it always (live site too); F3
  now works on the dev server only.
- Also: the controls list hid "Zoom" by its old lowercase name; fixed for the capitalised list.
  The rabbit test now follows the configured counts.
- **Verified:** typecheck, lint, tests (stick direction, button labels), build; phone emulation
  (390×844, touch): the stick turns the player towards the mailbox and **Read** pops up, the gear
  opens with all buttons 44×44, the clock is smaller; console clean.

### 2026-11-22 — Tab title and icon (user request)

- The tab reads **Slow Living · Charles** (user choice from four suggestions) and shows a 16×16
  pixel-art cottage with chimney smoke: `public/favicon.svg` (crisp vector pixels), a 32 px PNG
  fallback and a 180 px `apple-touch-icon.png` (on a soft sky) for phone home screens. Link
  previews keep their professional title.

### 2026-11-22 — CONFIG.md (user request)

- `CONFIG.md` in the project root: a short, plain guide to what can be changed in
  `core/config.ts` (quick switches, time and weather, sound, island life, layout and re-baking) and
  where the texts, music and CV live.

### 2026-11-22 — Chairs to sit on, a switch for the ambient tour (user request)

- **Chairs** in the cottage and the workspace work like benches: Space (or a tap) sits down facing
  out, Space stands up where you were. The workspace chair is behind the desk, so you sit at the
  laptop facing the room; it is reached from beside it (the interiors test now lets seats be used
  from a side).
- **`tour.enabled`** in `core/config.ts`: false = no ambient tour (the camera stays with the player).
- **Verified:** typecheck, lint, tests (sitting on and standing up from a chair; no tour when
  switched off), build; browser: sitting on the cottage chair at the table, buttons faded; console
  clean.

### 2026-11-22 — A switch for clicking to walk (user request)

- `pointer.clickToWalk` in `core/config.ts`: false = mouse and pen clicks no longer walk the player
  or walk up to things (walk with the keys); clicks still turn message pages and wake the camera
  from the tour. Touch taps always walk (phones have no keys). `tapAt(..., canWalk)`.
- **Verified:** typecheck, lint, tests (switched off: no walking or using things, pages still
  turn), build.

### 2026-11-22 — Sharing the dock, a proper sweeping broom (user request)

- **The dock stays one plank wide** (a two-plank dock was tried and dropped: it looked silly). The
  fisher no longer walks onto the dock while the player is on it, so the player can never be shut
  in at the end: they wait beside the way onto the dock (`routinePlaces.dockWait`: off the path and
  off the line leading to the dock, in an open spot) and go out once it's clear.
- Villagers now plan their routes round the player too (the player's tile counts as taken).
- **Sweeping:** the keeper stands side-on and the broom (a new side-view, 4-frame sprite) sweeps the
  ground in front, with a puff of dust at the end of each stroke; they turn round every quarter of
  an hour of island time. The handle starts at the villager's hand (7 px above the feet) and slants down to the
  bristles in front of them.
- **Verified:** typecheck, lint, tests (the waiting spot never cuts off the dock on 3 seeds; the
  fisher waits while the player is on the dock, then fishes), build; browser: the keeper sweeping
  side-on with the broom on the ground; console clean.

### 2026-11-22 — Washing lines and fresh-bread steam (user request)

- **Washing lines** (`laundry_line`, 3×1, walk-under): a shirt, a striped sheet and a towel pegged
  between two posts, swaying in the breeze (still in the rain). Hung beside the village houses by a
  new last generation step, `hangLaundry` (`village.laundryLines`: 2), so nothing else moves;
  seed 46 re-baked (the map diff only adds the two lines). Space: "Fresh laundry, drying in the
  breeze."
- **Bread steam** (`render/BreadSteam`): two loaves now sit on the market stall's counter, and thin
  curls of steam rise from them while the baker is at the stall.
- **Verified:** typecheck, lint, tests (lines inside the village on open grass, never at a door, on
  6 seeds; everything else identical with and without the step; 50-seed validity), build; browser:
  both lines by the houses, the keeper sweeping, steam over the loaves; console clean.

### 2026-11-22 — Morning mist, lanterns lit one by one (user request)

- **Morning mist** (`render/MorningMist`, `mist_*` sprites, `createMistMaterial`): soft banks over
  the lake and the meadows round it, thickening at dawn, drifting gently, lifting by mid-morning
  (`config.mist`). Translucent like the shadows (`mist_` keys may have soft alpha).
- **Lanterns one by one** (`render/LanternLights`): each lamp post comes on at its own point of the
  evening light, nearest the village well first, then outwards (`config.lanterns`); they go out
  the same way at dawn. Windows still light together.
- Pure helpers with tests: `render/dawnAndDusk.ts` (`mistThickness`, `mistSpots`, `lanternThresholds`).
- **Verified:** typecheck, lint, tests (mist curve smooth, banks over lake and meadow on 3 seeds,
  lantern order), build; browser: mist banks at 6 AM; at dusk the lamp by the well first, then the
  next one out while the far ones are still dark; console clean.

### 2026-11-22 — Village sounds: footsteps, wind chimes, voices, the bell (user request)

- **Footsteps** on every step the player takes (`Player.footfalls`, two per walk cycle), by the
  ground underfoot (`groundAt`): a gravel crunch on paths, a swish on grass, a hush on sand, a
  hollow knock on the dock and wooden floors.
- **Near the village** (`villageDistances`): soft wind chimes at any hour, and by day a faint
  murmur of voices (shaped noise, `shared/audio/villageSounds.ts`); both fade with distance.
- **The village bell**, distant, three strikes at noon and at 6 PM (`ambience.bellTimes`), not while
  the day/night button holds day or night.
- New volumes in `ambience.layerVolumes` (`chimes`, `chatter`, `steps`, `bell`) and the village
  range in `ambience.village`. All under the one mute button.
- **Verified:** typecheck, lint, tests (footfalls per cycle and when running; chimes and voices by
  day, chimes only at night, quieter away; ground types), build; browser: walking with sound
  started, console clean. The sounds themselves are for the user to judge by ear.

### 2026-11-22 — Slow village life: daily routines and greetings (user request)

- The villagers follow the clock (`core/systems/routine.ts`, schedules in `config.villagerDay`):
  - **baker** (lives in the bakery if there is one): minds the market stall in the morning;
  - **keeper**: fetches water at the well, then sweeps the doorstep;
  - **night owl**: fishes off the dock end, reads on the plaza bench in the afternoon, and stays
    on that bench through the evening and night (so there's always someone to ask the way);
  - evenings: everyone gathers round the well; at night the baker and keeper walk home and go
    indoors (not drawn, not solid). In the morning they step out of their front door.
- Chore props (`assets/paintChoreProps.ts`, `render/ChoreProps`): a sweeping broom, a bucket, a
  fishing rod with a bobbing float, a book on the lap.
- Villagers can now sit on benches (`core/systems/seat.ts`, shared with the player) and walk
  anywhere open on errands (`roamTiles`); wandering still keeps to the village.
- Greetings come first and fit the moment: "Morning! The bread's still warm.", "Shh... I think
  something's biting.", "Good afternoon!", "Can't sleep either? The stars are lovely tonight."
  The conversations no longer open with a second "Hi".
- The day/night button holding day or night also holds the village's time (`heldTime`).
- **Verified:** typecheck, lint, tests (schedule, places on 3 seeds, morning chores reached on 3
  seeds, night: home + owl on the bench, held night, out of the door at dawn, the baker in the
  bakery, greetings), build; browser: the baker behind the stall, the keeper sweeping, the owl
  heading from the dock to the bench; at night an empty village with the owl reading under the
  string lights; console clean.

### 2026-11-22 — A game-style clock (user request)

- Top right: a parchment plaque like the message box, with a pixel-art sun, sunrise, sunset, moon
  or rain cloud and a 12-hour time ("8:15 AM"; no part-of-day word, user request). It
  turns night-blue at night, shows the held noon or midnight when the day/night button holds one,
  and fades or hides with the other buttons (resting, tour). `debug.showClock` switches it off.
- F3 now adds the FPS in a small readout under the clock (`debug.fpsOnly`).
- The weather test now works out the expected showers from the config, so any rain timing passes.
- **Verified:** typecheck, lint, tests, build; browser: the plaque by day with F3, and at night;
  console clean.

### 2026-11-22 — Softer rain sound, an FPS-only F3 box (user request)

- Rain sounds softer: a gentle hush (highs rolled off) over a quieter patter, and a lower level.
  Every nature sound's strength is now in the config (`ambience.layerVolumes`).
- `debug.fpsOnly` (on): F3 shows just the FPS, top right; off brings back tile, time and camera.
- **Verified:** typecheck, lint, tests, build; browser: F3 shows only "FPS"; console clean. The
  rain's sound is for the user to judge by ear.

### 2026-11-22 — A slower, calmer island: sounds, rain, a resting cat, the ambient tour (user request)

- **Nature sounds** (`shared/audio/ambiencePlayer.ts`, `ambienceSounds.ts`; made in code like the
  music): surf loudest by the sea, birds by day, crickets at night, rain in a shower, the fire
  indoors (outside sounds muffled in rooms). `core/systems/soundscape.ts` works out the mix;
  `ui/AmbientSound` samples it 4× a second from where the camera looks. The one mute button (M)
  silences music and nature together (its label now says "sound").
- **Resting on a bench:** the buttons and controls fade (hover brings them back), the music turns
  softer and warmer (a lowpass glide, `MusicPlayer.setMellow`), and the camera eases a little
  forward to the view.
- **Sleeping cat** (`cat_sleeping`, `assets/paintCat.ts`) curled up by the cottage fire: a slow
  breathing loop with a tail twitch; Space: "Fast asleep by the fire, purring softly."
- **Ambient tour** (`core/systems/tour.ts`, `core/game/idleTour.ts`): after 60 s with no input on
  the island, the buttons hide and the camera glides between the lake, the village, the cottage,
  the workspace and a beach, pausing at each. Any key or tap glides it back (that input does
  nothing else). Not indoors, not while a message or panel is open.
- **Weather** (`core/systems/weather.ts`): clear spells of 10–15 minutes, then a gentle shower of
  70–110 s that eases in and out: slanting streaks (as dense on any screen size), rings on the
  lake, a soft grey light, rain sounds. Soft **cloud shadows** drift over the island by day.
- Settings: `weather`, `clouds`, `tour`, `ambience` and `music.mellow*` in `core/config.ts`.
- **Verified:** typecheck, lint, tests (weather spells and smooth fades over an hour, tour stops
  on 3 seeds, smooth slow tour path, idle start / key ends it without acting, sound mix by the
  sea / inland / day / night / indoors by the fire), build; sprite sheets; browser: the tour with
  the buttons hidden, rain with lake rings, the cat by the fire, sitting with the buttons faded;
  console clean. Sound itself can't be heard in the headless check: the user should listen.

### 2026-11-22 — Ducks on the lake, butterflies, fireflies at night (user request)

- **Ducks** (`core/systems/ducks.ts`, `waterPaths.ts`, `assets/paintDucks.ts`,
  `render/DuckSprites`): a white mother and two yellow ducklings on the lake's open water. She
  floats (sometimes dabbling: head under, tail up), then glides to another spot within 6 tiles
  along a smoothed water route; the ducklings follow in a line. If the player comes within 2.5
  tiles they paddle away (faster). Only what floats is drawn, with a ripple at the waterline.
- **Butterflies** (`render/Butterflies`): 4 (orange and white), each resting on a flower near
  the start, fluttering along a wavy path to a nearby flower, resting, and flying back. Out by
  day only (hidden once the lamps are on).
- **Fireflies** (`render/Fireflies`): 3 small swarms of 4 on open land by the lake, drifting and
  blinking; they glow untinted, and only at night (the window-light material).
- Butterflies and fireflies are decoration: drawn from time alone (`render/insectMotion.ts`),
  spots picked from the world (`render/ambientSpots.ts`). All counts and timings are in
  `core/config.ts` (`ducks`, `butterflies`, `fireflies`; ducks have `enabled`).
- **Verified:** typecheck, lint, tests (ducks stay on the water for 2 minutes on 5 seeds, keep
  together, shy away; insect motion smooth; spots on flowers / by the lake), build; sprite
  sheet; browser by day (ducks, two butterflies) and at night (fireflies, no butterflies);
  console clean.

### 2026-11-22 — Message text at the top; day length easy to find (user request)

- The message box keeps its steady size, but the text now starts at the top (a one-line message
  sits where a two-line one starts) and the blinking ▼ stays bottom-right.
- `dayNight.dayLengthSeconds` in `core/config.ts` is spelled out with a note (real seconds for
  one full day); the user sets the value.

### 2026-11-22 — "Workspace" everywhere, a bigger message box on desktop (user request)

- Visitor-facing text says "workspace": villager hints (now describing the log lodge with the
  cedar roof and carved sign), the building's name ("Charles's Workspace"), the small
  fireplace's line, image alt texts. Code names (`studio`) stay.
- The message box is larger on desktop (`min-width: 900px` with hover): bigger text, wider,
  more padding, a bigger "more" arrow; phones keep the compact box.
- **Verified:** typecheck, lint, tests, build; browser: the sign's message on desktop and in
  phone emulation.

### 2026-11-22 — Sign names (user request)

- Signposts read "Charles's Cottage", "Charles's Workspace" (the studio) and "The Village"
  (`SIGN_LABELS` in `core/content/guidance.ts`).

### 2026-11-22 — Rounder rabbits with three views, solid; Space-only standing (user request)

- Rabbits are drawn from soft shapes (plump body, round head level with it, ears, cotton tail)
  with an automatic outline, in three views: side (left/right), front (hopping towards the
  viewer) and back (hopping away), each with sit, twitch, two nibble and four squash-and-stretch
  hop frames. They face the way they hop (`RabbitFacing`).
- One white and one brown; their meadow keeps `buildingClearanceTiles` (4) from every building.
  Rabbits are solid (`bumpsIntoRabbit`), never hop onto the player's tile, flee to the free
  neighbouring tile furthest from the player, and after a blocked hop wait a moment
  (`waitTime`) instead of re-rolling their pose every step (the stutter).
- Benches: only Space stands up (a tap too, so phones aren't stuck).
- **Verified:** typecheck, lint, tests, build; sprite sheet of all frames; browser: both rabbits
  away from buildings (side and front views); console clean.

### 2026-11-22 — Wild rabbits, sitting on benches (user request)

- **Rabbits:** two white and two brown (`core/systems/rabbits.ts`, `assets/paintRabbits.ts`,
  `render/RabbitSprites`) live in a meadow 3–9 tiles outside the village (`rabbitMeadow`). They
  idle (sit with an ear twitch, nibble, sit alert), hop a few tiles one tile at a time, and hop
  away from the player. Hand-drawn 16×16 frames: sit, twitch, two nibble frames and a four-frame
  hop (crouch, push off, airborne, land) with a 3 px arc while the shadow stays down. Config:
  `rabbits` (counts, meadow distance, hop timing, flee radius; `enabled`).
- **Benches:** Space (or a tap) on a bench sits down on it (`interaction: { sit: true }`): the
  player moves onto the seat facing out, in a new sitting frame (`PLAYER_FRAMES.sit`: the thigh
  rows dropped), drawn lifted onto the seat with no shadow. Any direction, Space or a tap stands
  up where the player was.
- **Verified:** typecheck, lint, tests (bench and rabbit tests), build; browser: sitting on the
  cottage bench, rabbits round the village (nibbling); console clean.

### 2026-11-22 — No vegetable patch, a studio fireplace, arrows on signs (user request)

- The cottage's vegetable patch is left out for now (the `crops` kind and art stay).
- The studio has a small fireplace (`fireplace_small`, 1×1) between the phone shelf and the
  timeline; it flickers on the fire clock and glows at night.
- Signposts show drawn arrow icons instead of compass words: the text carries
  `[[arrow:<heading>]]` markers (`arrowToken` in `core/systems/compass.ts`) and `ui/DialogBox`
  draws a pixel arrow rotated to the heading (arrow characters render badly in system fonts).
  Villager hints keep words. The controls list hides while a message is open.
- **Verified:** typecheck, lint, tests, build; browser: the cottage sign with arrows, the
  studio fireplace; console clean.

### 2026-11-22 — Single-storey cottage and log-lodge studio (user request)

- The studio is now a compact, single-storey log lodge (112×80): cedar shingle roof, stone
  chimney, a porch with posts, railings, a bench and two lanterns, a carved "</>" sign on the
  wall; no glass wall or modern parts. The cottage is single-storey too (96×80): a flatter
  gable without the attic window, lower roofs, the same canopy, windows and steps. Smoke and the
  sprite-size test follow the new chimney and size.
- **Verified:** typecheck, lint, tests, build; browser screenshots of both.

### 2026-11-22 — Diverse village houses, a modern studio, a cosier cottage (user request)

- **User choices:** four village house styles in a pool (stone farmhouse, log cabin with porch,
  round thatched cottage, baker's shopfront), three picked at random per island; a modern-cosy
  studio; a cosier cottage.
- **Done (D65):** `assets/paintHouses.ts` paints each style with its own shape (hipped slate
  roof and porch posts with ivy; side-gabled mossy roof with porch railing, rocking chair and
  firewood; rounded thatch dome with a round window and leaning chimney; tiled roof over a yellow
  shop with an awning, bread in the window and a hanging sign), from shared parts in
  `assets/paintHouseParts.ts`. New kind `house_bakery` ("Closed for today. Fresh bread
  tomorrow!"); `village.houses` (3) picks from `VILLAGE_HOUSE_KINDS`. The studio
  (`assets/paintStudio.ts`): slanted shed roof with a solar panel, flue and antenna, board
  cladding, a big glass window wall with a lamp and a desk inside, a glass-panelled door, a
  "</>" sign that glows like neon at night. The cottage gets a tiled canopy over the door with a
  hanging basket; `decorateCabin` adds a bench by the steps and a vegetable patch at the side.
  `assets/cottageStyle.ts` (the shared cottage look) is gone. Seed 46 re-baked (village: the
  baker's, the thatched cottage and the log cabin).
- **Verified:** typecheck, lint, tests, build; a sprite sheet of all buildings and browser
  screenshots of the cottage, studio and village; console clean.

### 2026-11-22 — Zoom switch, animals off (user request)

- `render.zoomEnabled` in `core/config.ts`: false keeps the camera at the default framing and
  hides the zoom controls (keys ignored, no phone buttons, no zoom line in the hint). On (true)
  for now; the user tweaks it.
- `animals.enabled: false`: no chickens or cat in the village; the code, art and tests stay
  (the tests switch them on).

### 2026-11-22 — Neutral portfolio wording (user request)

- The studio's texts use neutral, product-style sentences (no "I", no "Charles"), Title Case
  subtitles and short feature bullets, following the user's own Tokoplas text. A test enforces
  it; CLAUDE.md records the preference.

### 2026-11-22 — An open, livelier village (user request)

- **User choices:** an open village (no ring fence) around a plaza, with little garden fences per
  house; animals, chimney smoke (plus string lights) and a market stall with benches.
- **Done (D64):** `placeVillage` rewritten: the village area is recorded but unfenced; each
  house has a picket-fenced front garden with flowers; a 3×3 paved plaza (with a free ring when
  possible) has string lights, the well, a market stall to one side and benches; paths run from
  every door to the plaza and on to the nearest trail; the entrance (stored as `village.gate`)
  is where that path leaves the village. House lots now include two roof rows; villagers and
  animals keep off the strips behind houses (`wanderTiles`). New objects `bench`,
  `market_stall`, `string_lights` (`assets/paintPlaza.ts`); three chickens and a cat
  (`core/systems/animals.ts`, `assets/paintAnimals.ts`, `render/AnimalSprites`); chimney
  smoke (`assets/paintSmoke.ts`, `render/ChimneySmoke`). Validation: paving under an object
  (the well) no longer counts as an unreachable trail. Seed 46 re-baked; seeds 1–30 all get a
  village with a 3×3 plaza (25 with a market stall).
- **Verified:** typecheck, lint, tests, build; browser: the open village, plaza, gardens, cat
  and chickens, smoke from the chimneys; console clean.

### 2026-11-21 — Cottage-style houses and studio (user request)

- `assets/cottageStyle.ts`: the cottage look as a spec-driven painter (tiled or thatched back
  roof, timber-framed front gable over the door, shuttered windows with flower boxes, stone base
  and steps, chimney, lantern). The three village houses (80×80, stone/slate, log/moss,
  plaster/thatch) and the studio (112×96, teal roof, skylight, "</>" sign over the door) use it;
  footprints unchanged. Chimney tops are exported for smoke.
- **Verified:** typecheck, lint, sprite tests, build; browser screenshot of the village and studio.

### 2026-11-21 — Fireplace flames (user request)

- The cottage fireplace flickers: a 4-frame flame strip (`FIRE_FRAME_COUNT`) on its own clock
  (`render.fireFrameSeconds`, 0.14 s) through a second sprite/lights material pair in
  `WorldObjects`; night-light overlays now keep every frame, so the glow flickers too.
- **Verified:** typecheck, lint, tests, build; two screenshots in the cottage show different frames.

### 2026-11-21 — F3 camera readout, controls list (user request)

- F3 also shows the camera: zoom level (pixel scale), zoom step and tiles on screen (`CameraInfo`
  in the store, set by `FollowCamera` when it changes), ready for min/max camera limits later.
- The controls hint is a list (key, action) in the bottom right that dims to 45% after the
  first steps instead of disappearing; on phones the zoom buttons sit above it.
- **Verified:** typecheck, lint, tests, build; browser (desktop with F3, phone emulation).

### 2026-11-21 — M10 Phones and the quick view (portfolio roadmap)

- **User choices:** tap to walk; a Résumé button with an overlay (the site stays one page); link
  previews titled "Charles Jonathan · Software Engineer (Flutter)" (tab title stays "chilling").
  Camera: on phones, the framing the user found perfect (three zoom steps in).
- **Done (D63):** `core/systems/tapToWalk.ts`: a tap (or click) on a tile plans an A* route
  and what to do on arrival (stop, interact, or step into a door); taps just above a small
  interactive thing (villager, sign, mailbox) count for it; keys cancel a walk; a tap turns the
  page of an open message. `render/TapToWalk` turns pointer taps into map points. Phones: the
  camera aims for ~18 tiles across (any pixel density), + / − buttons (zoom offset moved to the
  store), bigger buttons, a touch controls hint; the keyboard notice is gone. The top-left
  buttons are one column. `ui/ResumeView`: the whole portfolio on one scrollable page (game
  paused). `index.html`: description, Open Graph / Twitter preview with `public/og-image.jpg`,
  and (from `core/content/portfolioHtml.ts` via a Vite plugin) schema.org Person data and a
  `<noscript>` copy of the portfolio.
- **Verified:** typecheck, lint, tests, build pass; phone emulation (390×844, touch): framing,
  tap the mailbox (reads it), tap to close, tap the studio (walks in), tap a phone (opens the
  project), Résumé scrolls with all sections; ~240 FPS on the GPU (uncapped); desktop unchanged
  (keyboard hint, no zoom buttons); console clean. Not tested: a real phone, landscape.

### 2026-11-21 — Collapsible project screenshots (user request)

- Each project's screenshot sits behind a "Show screenshots" toggle (collapsed at first, a
  native `<details>`; the image downloads only when opened; the label turns to "Hide
  screenshots").
- **Verified:** typecheck, lint, tests, build pass; in the browser: collapsed with the image not
  loaded, opens and loads on click, label switches; console clean.

### 2026-11-21 — Portfolio wording and contact (user request)

- About me in the third person, short and relaxed; simpler project texts; Poly's page says
  Charles mainly built its brain (the LLM side). LinkedIn removed. Contact: an Email button that
  copies the address (with an "Email copied" notice) and a WhatsApp button (wa.me link with his
  number, his choice). The GEOMATE paper links to its download. A sixth project, "This island"
  (AI-generated / vibe coded), with a screenshot; the wall now has six phones on a display
  shelf, drawn as real phones with tiny app screens (the last shows the island).
- **Verified:** typecheck, lint, tests, build pass; in the browser: the six phones, the island
  project with its screenshot, Email copies and shows the notice, WhatsApp links to the number;
  console clean.

### 2026-11-21 — M5 Portfolio content (portfolio roadmap)

- **Input:** Charles's CV (PDF) and four screenshot sets (Tokoplas, Poly, Seller, Driver apps).
  User choices: blur other people's details in the screenshots; show email + LinkedIn (no
  phone number on the site); offer this CV PDF for download; store links for the Tokoplas app.
  Only the studio changes.
- **Done (D61):** `core/content/portfolio.ts` holds the portfolio (about, five projects, skills,
  experience, highlights, education + publication, contact), all from the CV. Studio pieces
  now open a panel (`ui/PortfolioPanel`: title, details, bullets, tags, screenshot, links;
  ←/→, Space/Enter, Esc, buttons). Each framed phone opens its own project (frames recoloured
  per app). Screenshots blurred (names, phone number, email, addresses), scaled and encoded as
  WebP in `public/portfolio/` with the CV PDF.
- **Verified:** typecheck, lint, tests, build pass; in the browser: phone frame 3 → Tokoplas
  Seller with its screenshot, paging with the arrows, Space through to close, Esc, the contact
  panel with email, LinkedIn and the CV download (served as application/pdf); console clean.

### 2026-11-21 — M9 Guidance (portfolio roadmap)

- **Done (D60):** villagers have three conversations each that take turns, the first one
  pointing to the studio with a compass direction worked out for the island
  (`core/content/guidance.ts`, `core/systems/guidance.ts`). Signposts answer: the cottage's
  sign and a new one outside the village gate (`placeSignposts`) list the landmarks and their
  directions ("The Developer's Studio: east"). A gold star floats over the studio until the
  first visit, remembered in the browser. No guide villager (user choice). Seed 46 re-baked.
- **Verified:** typecheck, lint, tests, build pass; in the browser: the star over the studio,
  the cottage sign's text, the star gone after a visit (remembered); console clean. Villager
  hints are covered by unit tests (walking up to a wandering villager isn't scriptable).

### 2026-11-21 — M7 The Developer's Studio (portfolio roadmap)

- **User choices:** short placeholder texts until the CV arrives; a cosy workshop look (bigger
  than the village houses, sign over the door); no guide villager (M9).
- **Done (D59):** a `studio` building (7×4: plank walls on stone, teal shingle roof with a
  skylight and chimney, workshop windows, a "</>" sign and a lantern; glass glows at night)
  placed by a new `placeStudio` step near the cottage, with a path to the trails; validation
  `studio-missing`. The studio interior (17×12) holds the seven portfolio pieces: framed
  certificates, a wall of framed phones and a timeline board on the back wall (new
  `wallMounted` flag), a tech bookshelf, a trophy shelf, a desk with a laptop and a post desk.
  Messages now have pages (Space turns them); the pieces' texts live in `core/content/studio.ts`.
  Seed 46 re-baked: the studio stands in the meadow east of the cottage.
- **Verified:** typecheck, lint, tests, build pass; seeds 1–48 all get a studio; in the
  browser: walk to the studio, enter, read the laptop (two pages, then closed), night view;
  console clean.

### 2026-11-21 — M8 Compact island and the default seed (portfolio roadmap)

- **Done (D58):** the island is 96×96 (generation retuned: more land, island-scale noise
  doubled, smaller lake and village, wider village search). New validation rule
  `village-missing`, so every seed has the village (retries with derived seeds). New authoring
  tool `npm run overview:island` (contact sheet PNG). Default island: seed 46 (chosen by me,
  as the user asked: village west of the cottage, lake and dock just south, forests round the
  edge, an open meadow east for the studio). R, a dice button and a Home button (top-left,
  with a fade) work for every visitor; generated islands are `/?seed=N` links.
- **Verified:** typecheck, lint, tests, build pass; seeds 1–48 all valid with a village; in the
  browser: home island, dice → new seed + Home button, Home → `/`, R from inside the cottage;
  console clean.

### 2026-11-21 — M6 Interiors (portfolio roadmap)

- **Done (D57):** the game holds a set of maps (`GameState.maps`: the island plus every room in
  `core/world/interiors.ts`). Walking up into a door whose building has `interior` fades out,
  swaps the map and fades in just inside (`core/systems/doors.ts`, `core/game/mapTravel.ts`);
  stepping on the doormat goes back out in front of the door. First room: the cottage (14×10:
  bookshelf, fireplace, bed, floor lamp, rug, table and chairs, plants). New tiles floor, wall,
  doormat; walls pick upper/lower/top art from their neighbours. Indoors the night is warm
  lamplight, not blue; the fire and lamp glow. The camera zooms in until the room fills the
  screen and snaps on door jumps. Village house doors say "It's locked. Someone lives here."
  (buildings answer only at their door). Villagers only exist on the island map.
- **Verified:** typecheck, lint, tests, build pass; in the browser: into the cottage, night
  inside, back out; console clean.
- **Next:** M8, after the user's OK.

### 2026-11-21 — New direction: the island becomes Charles's portfolio (discussion)

- **Goal:** the site is an interactive portfolio for Charles, a mobile engineer. Agreed: a
  Developer's Studio as the main building (interior with interactable portfolio sections),
  touch controls + a quick "Résumé" view for phones and busy visitors, a compact ~96×96 island,
  seeds kept (best seed baked as default, R to generate another; every seed has village +
  studio). Open: whether R is for visitors too. Charles will provide his CV.
- **Roadmap rewritten** (docs/ROADMAP.md): M5 content, M6 interiors, M7 studio, M8 compact
  island + default seed, M9 guidance, M10 phones + quick view, M11 launch.
- **Decided later:** R (a new island) is for visitors too; M6 first, then M8.

### 2026-11-21 — Small update (user request)

- F3 readout moved back to the top-right; the village no longer has a vegetable patch (the crops
  kind and art remain, unused). Map re-baked: only village decorations moved.
- **Verified:** typecheck, lint, 321 tests, build pass; F3 sits top-right in the browser.

### 2026-11-21 — Random village outline and new villagers (user request)

- **Done (D56):** `generation/villagePlan.ts` (random size, notched corners, fence, spread-out
  houses with a 2–3 tile gap); `placeVillage` rewritten (best site, gate towards the nearest
  trail, A* door paths, rule-based decorations with a reachability check); `World.village`
  (interior spans + gate) in the map file; villagers walk the recorded interior; three new
  villager characters in `assets/villagerParts.ts` via a generalised `buildCharacterMaps`.
- **Verified:** typecheck, lint, 321 tests (new: fence encloses the inside with one gate on a
  path, houses keep 2+ tiles from the fence, no decoration on a path, outline and gate side vary
  across seeds, deterministic per seed), build pass; browser: seed 1 plus dev previews of seeds
  7 and 13 (different outlines and gate sides); villager sprite sheets checked; console clean.

### 2026-11-21 — Village improvements (user request)

- **Done (D55):** fenced village (one gate to the trail) with houses around a green; houses
  5×3 (80×64, symmetric); decorations: well, haystacks, lamp posts (glow at night), crops,
  flower pots, crates, barrels, stumps (`assets/paintVillageProps.ts`); `litAtNight` registry
  flag; villagers avoid each other's tiles and destinations and detour instead of waiting.
- **Verified:** typecheck, lint, 314 tests (new: two villagers meeting head-on both get past),
  build pass; browser screenshots of the new village; console clean.

### 2026-11-21 — Part 3 of 3: the village and villagers (user request)

- **Done (D54):** house kinds + `assets/paintHouses.ts`; `core/world/village.ts` (layout, wander
  area, spawns); `steps/placeVillage.ts` (clear site, houses, lane, link to nearest trail) +
  `objectLayerWithout`; validation checks every house door; map re-baked from seed 1 (23 tiles,
  4 rocks + 2 bushes cleared; trees, trails, dock, spawn unchanged); `entities/villager.ts`,
  `systems/wander.ts` (rest, A* inside the village, mutual blocking, talking); interaction
  targets villagers ("Hi!"); villager outfits as palette swaps; `render/CharacterSprite` shared
  by player and villagers, `render/VillagerSprites`.
- **Verified:** typecheck, lint, 313 tests (incl. villagers never leaving their area or walking
  into the player, baked village present), build pass; browser: village at day and night (lit
  windows), villagers wandering, Space next to a villager shows "Hi!" and they turn to face you;
  console clean.
- **Next:** wait for the user to try it; nothing pushed since the user asked last.

### 2026-11-21 — Part 2 of 3: day/night cycle (user request)

- **Done (D53):** `core/systems/dayNight.ts` (time, keyframed lighting, modes, clock label);
  `GameState.timeOfDay`; shared lighting uniforms in every material; `render/DayNightLighting`
  (eased, tints the background); window-light overlays for buildings (`assets/paintLights.ts`,
  `createLightsMaterial`); `ui/DayNightToggle` (top-left, above music; remembered); F3 moved
  bottom-left with a time line.
- **Verified:** typecheck, lint, 308 tests, build pass; browser screenshots of always-day,
  always-night (blue tint, lit windows) and dusk in Auto (warm tint, lights on); console clean.
- **Next:** part 3, the village and villagers.

### 2026-11-21 — Part 1 of 3: interaction with E (user request)

- **Plan agreed with the user (three parts, committed separately):** 1) E interaction and the
  mailbox; 2) day/night cycle with a mode button above the music button (Auto / Always day /
  Always night), F3 readout moved bottom-left; 3) a small village of 3 houses near the cottage
  with 3 villagers who wander inside it and say "Hi!". Messages have no reply choices.
- **Done (D52):** one-shot presses in `shared/engine/input`; `core/systems/interaction.ts`
  (reach in the facing direction); `GameState.interactTarget` / `dialog`; mailbox message;
  `render/InteractPrompt` (floating "E" keycap from `assets/paintUi.ts`); `ui/DialogBox`;
  controls hint now lists E.
- **Verified:** typecheck, lint, 302 tests, build pass; browser: turning to the mailbox shows
  the E bubble, E opens "It's empty.", E again closes it; console clean.
- **Follow-up (user):** interact moved to Space; the "E" bubble became a small down-arrow; the
  dialog shows a blinking ▼ instead of the key; the mute button drops focus after a click.
- **Next:** part 2, the day/night cycle.

### 2026-11-21 — Side-view animation and a lo-fi music rebuild (user request)

- **Why:** walking/running sideways looked sloppy (the running legs seemed not to move), and
  the music sounded broken/stuttering; the user asked for full lo-fi with a seamless loop.
  Choices: a 32-bar loop; a soft tape hiss as texture.
- **Done:**
  - Animation (D50): `assets/sideLegs.ts` draws side legs from foot positions; new 8-frame
    side walk and run where the legs swap each step; arms swing against the near leg. After
    feedback that the feet kicked too high, feet lift at most one pixel.
  - Music (D51): new tune in `assets/chillTune.ts`; `shared/audio` gains `musicGraph.ts`
    (mix shared by the player and offline tests) and `ticker.ts` (Web Worker timer);
    click-free envelopes, gentle compression, hiss instead of crackle, 3 s fade-in.
- **Verified:** typecheck, lint, 296 tests, build pass; side frames checked as text and as
  enlarged sprites; the full loop rendered offline in Chrome (steady levels, seamless seam,
  no clicks); live in the browser: music starts on a key press, M toggles, console clean.

### 2026-11-21 — Smooth character animation and chill music (user request)

- **Why:** the idle and walk/run animation felt sloppy; the user also wanted royalty-free
  looping music with a mute button (chose: composed in code, button top-left).
- **Done:**
  - Animation (D48): `assets/playerFrames.ts` composes 19 frames per direction from the
    existing parts (`playerPixels.ts`, plus new leg poses and pumping arms); 1 px body bob,
    lifted knee, airborne run frame, side-view lean; cycles advance by distance walked (no foot
    sliding; walking in place against obstacles); a slow breath and a blink when idle.
  - Music (D49): `src/shared/audio` (song timing, synth voices, music player) and
    `assets/chillTune.ts` (an original 16-bar lo-fi loop); `ui/MusicToggle` (top-left button,
    M, remembered); "M: music" added to the controls hint.
- **Verified:** typecheck, lint, tests, build pass; sprite sheets checked frame by frame;
  browser: the button and M toggle mute and the choice is stored, console clean; the tune
  rendered offline in Chrome has steady levels (RMS 0.08–0.12), peak 0.46, no gaps.

### 2026-11-21 — Visual overhaul, Phase 5: test and refine (user request)

- **Compared with the reference** at the default gameplay zoom and close up. Fixes: rocks moved
  from cool blue-grey to warm greys (they read as clutter against the warm palette); grass
  patches a touch softer (`render.grassPatches.shade` 0.9 → 0.92).
- **Gameplay re-tested in the browser** (F3 tile readout): the flower pot blocks the way left
  of the door; the trail leads down onto the dock and stops at its end (115, 119); the
  stepping stones are walkable and the yard fence stops the player. Ledges block, their beaches
  are reachable (validation). Controls, zoom, F3 and the hint unchanged.
- **Verified:** typecheck, lint, 281 tests, build pass; console clean; ~240 FPS on GPU.
- **Remaining limitations:** ledges are one tile high (no raised plateaus or stairs); the
  lake's deep/shallow boundary still steps per tile; the dense forest canopy repeats a few
  crown variants; stepping stones pick their layout by position hash, so neighbours can match.

### 2026-11-21 — Visual overhaul, Phase 4 (user request)

- **Done:**
  - Props by the cottage (`assets/paintProps.ts`): bush and flower pot beside the door,
    barrel, wooden sign by the trail, two stepping-stone tiles, wood pile beside the wing.
    Placed by `decorateCabin` on free grass in the reserved area only.
  - Woodland litter (`assets/paintDeadwood.ts`, `steps/scatterDeadwood.ts`): 35 stumps and
    74 fallen branches among trees.
  - Rocky ledges: new `Cliff` tile, `steps/placeLedges.ts`, `assets/paintCliff.ts` (boulder
    face, grass lip, shaded beach foot, ends rounded against grass or sand), validation
    `beach-cut-off`. A first brick-like face read as a wall and was redrawn as boulders.
  - Map re-baked from seed 1: terrain differs only by 43 ledge tiles; trees, rocks, fence,
    trails, dock and spawn unchanged.
- **Decisions:** D46–D47.
- **Verified:** typecheck, lint, 281 tests, build pass; screenshots of a ledge (close and
  default zoom) and the cottage yard; console clean; ~240 FPS on GPU.

### 2026-11-21 — Visual overhaul, Phase 3 (user request)

- **Done:**
  - Trees: crowns of many small leaf clusters (`leafClusters`, `paintLeafCrown`), softer
    outlines; oak ×3, pine ×2, small ×2, bush ×3 variants; new 3-tile-wide `tree_giant`
    (48×48, ×2 variants, `trees.giantShare` 0.3) with crown extents kept off reserved tiles.
  - Cottage: 6×4 footprint, 96×96 sprite in the reference style (red tiled gable,
    timber-framed plaster, side wing + chimney, shutters and flower boxes, stone foundation
    and steps); door on the same trail tile (`cabin.anchor` (113, 105)); dedicated shadow.
  - Explorer: same design, dark-brown outline, soft shadow, idle breathing (4th frame).
  - Map re-baked from the same seed: terrain, trails, dock and spawn (115, 109) unchanged.
- **Decisions:** D43–D45.
- **Verified:** typecheck, lint, 267 tests, build pass; screenshots at the default view and
  close-ups (cottage, forest edge); console clean; ~240 FPS on GPU.

### 2026-11-21 — Visual overhaul, Phase 1–2 (user request)

- **Brief:** `pixel_art_visual_overhaul_prompt.md` with a cozy 16-bit farming-RPG reference
  image (style only). User answers: art drawn in code; bigger reference-style cottage (~6×4,
  door on the same trail tile); extras: props by the house, stumps & fallen branches, rocky
  ledges; keep the explorer and refine its style.
- **Phase 1 audit (baseline screenshots):** biggest gaps were no soft shadows, visibly
  repeating grass, flat trees, a basic cabin, blocky paths, few props, heavy outlines, flat
  terrain.
- **Phase 2 done:**
  - Palette retuned (warmer greens, sandier dirt, softer water ramps).
  - Grass tiles: calm base, soft 2-px mottling, sparse tufts; 4 variants.
  - Dirt: lighter, soft mottling, occasional pebble.
  - Grass edges: 2-px wobble, blades poking into paths/sand, softer rim, a dirt shadow
    line; two variants of every edge/corner piece (`edge_<m>_<d>.<v>`), picked per tile.
  - Soft cast shadows: `assets/paintShadows.ts` (semi-transparent ellipses + cabin block),
    `render/objectShadows.ts` (per-kind placement, light from the top-left),
    `createShadowMaterial` (blended, strict depth test = no double darkening),
    `SHADOW_Z`; object shadows in `WorldObjects`, player shadow in `PlayerSprite`; the old
    opaque ground patches inside tree/bush/rock sprites were removed.
  - Dithered grass patches: `render/grassPatches.ts` (per-tile noise texture, bilinear) +
    `render/tilemapMaterial.ts` (4×4 Bayer dither per art pixel, grass quads only via a
    `patchable` vertex flag). A first per-tile version showed hard square patches and was
    replaced.
- **Verified:** typecheck, lint, 265 tests, build pass; screenshots at the default and a
  close zoom; console clean; ~240 FPS.

### 2026-11-21 — 4-way movement (user request)

- **Why:** pressing two keys (e.g. A+W) moved the player diagonally; the user wants only one
  active direction — the last pressed key.
- **Done:** `readMovementIntent` now returns a single unit step for the most recently pressed
  held direction (`latestHeld`); releasing it falls back to the previous held key; opposite
  keys no longer cancel. Movement system unchanged (it still supports diagonals, it just
  isn't asked to); corner nudging still helps slip past obstacles.
- **Verified:** 252 tests (new: latest key wins, fallback on release, opposite keys, no
  diagonal while two keys are held); in the browser D+S held together moved straight down
  from tile (115, 109) to (115, 112).

### 2026-11-21 — M4 Polish & handover

- **User choices (Q&A before M4):** controls hint fades after the first walk; no place-name
  label; tab title "chilling"; loading text "Cooking…" / "Doing its magic…"; F3 shows FPS +
  tile only, in dev _and_ production (no collision-tile view); R = dev-only random preview;
  remove the `/games` page; keyboard notice on touch devices; performance check on the user's
  machine and GitHub push to be discussed after M4.
- **Done:**
  - `state.ts` (zustand): `isDebugOverlayVisible`, `hasStartedWalking` (first real use).
  - `core/game/gameState.ts`: smoothed `framesPerSecond` in `advanceGame`, `playerTile()`;
    `IslandConfig.debug` (FPS smoothing, overlay refresh).
  - `IslandGame` creates the `GameState` and shares it with `GameCanvas` and the overlays;
    `GameLoop` reports the first walk to the store once.
  - UI: `ControlsHint` fades (CSS transition), `DebugOverlay` (F3, samples every 250 ms while
    visible, prevents the browser's F3 find), `KeyboardNotice` (CSS `hover: none` +
    `pointer: coarse`).
  - Site: removed `/games`, `GamesIndexPage`, `Layout`, `NotFoundPage`, `games/catalog.ts`
    and their CSS; catch-all `RedirectToIslandPage` keeps the query string; `RouteLoadingPage`
    cycles the two messages; `index.html` title "chilling"; dev-only R in `WorldPage`.
  - Dev-only `window.__islandRenderer` for checks; `browser-check.mjs` gained `CHECK_EXPR`,
    `PHONE=1`, `MEDIA`, `CHROME_WINDOW`.
  - Docs final pass: README (controls table, run instructions), ARCHITECTURE, DECISIONS
    D38–D39, ROADMAP reorganised, CLAUDE.md.
- **Verified (dev + production preview, headless Chrome on GPU):**
  - Title "chilling"; hint opacity 1 before walking, 0 after; F3 shows "FPS ~239 · Tile 115,
    109"; `/games?seed=5` → `/?seed=5`; unknown paths → `/`; production ignores R and has no
    dev hook; phone emulation shows the keyboard notice, desktop hides it.
  - Performance: ~237–240 FPS (uncapped) at the default view, which on small windows is
    already the widest zoom; 31–34 draw calls, ~26k triangles, 1 texture, 2 shader programs.
  - Cleanup: renderer memory flat across 1 and 5 island regenerations (31–34 geometries,
    1 texture, 2 programs) — no leaks.
  - typecheck, lint, 249 tests, build, format:check pass; production console empty.
- **Known issues / notes:** on portrait phones the view zooms far out (no touch play anyway;
  ROADMAP). Walking _behind_ a crown is unit-tested rather than screenshot-verified.

### 2026-11-20 — Bigger cabin (user request)

- **Why:** the user wanted the cabin a bit bigger: wider body (not a taller roof), only two
  windows, door still opening onto the same trail tile.
- **Done:** cabin footprint 3×3 → 5×3, sprite 48×64 → 80×64, symmetric (door in the middle
  tile, one window each side). New authoring hint `cabin.anchor` (nearest suitable site to a
  tile instead of a random one) keeps the cabin in place: anchor (113, 106), so the door front
  stays at (115, 109). Re-baked seed 1: terrain, trails and dock unchanged; some rocks, trees
  and flowers reshuffled because the wider yard frees/blocks different tiles.
- **Verified:** checks pass; door aligned with the trail in screenshots.

### 2026-11-20 — No site menu on the island (user request)

- **Why:** the user wants visitors to land straight in the game with nothing else on screen.
- **Done:** removed the floating "Games" button (`app/SiteMenu.tsx` and its CSS). The island
  page now shows only the game and the controls hint. `/games` still exists (reachable by
  URL, ready for future games) but nothing links to it from the island.
- **Verified:** checks pass; the page text is only the controls hint; console clean.

### 2026-11-20 — Wider initial camera (user request)

- **Why:** the user found the start view too close; their ideal view is the old default after
  pressing "−" three times.
- **Done:** `render.defaultZoomSteps = -3` in `IslandConfig`; `FollowCamera` starts with that
  offset on top of the automatic `autoPixelScale` framing, so it reproduces exactly that view
  on any window (e.g. 2 device px per art px on a 1080p browser window, ~60 tiles across).
  Zoom offsets now stop at the min/max scale (extra presses no longer pile up).
  `scripts/browser-check.mjs`: `CHROME_WINDOW=1920,1040` sets the window size.
- **Verified:** at 1920×1040 the new default is pixel-identical in framing to the old default
  plus three "−" presses; four "−" then one "+" returns to the default; checks pass.

### 2026-11-20 — Character redesign (user request, before M4)

- **Why:** the user didn't like the first character and shared a classic handheld-RPG hero
  sprite sheet as a style reference. Not copied: kept the user's own colours (orange cap and
  jacket, dark brown hair, brown backpack) and drew a new design; adopted only the style —
  chibi proportions (head + cap ≈ half the height), wide visor overhanging the face, hair
  tufts at the sides, vertical 2-px eyes, thick outline, 3–4-tone shading, swinging arms,
  big backpack in the back view, visor jutting forward in the side view.
- **Done:** `assets/playerPixels.ts` rewritten as head + torso-with-arms + legs parts per
  direction; front/back step frames mirror each other; side has stand / stride / passing with
  the arm swinging forward and back. Reviewed via a 10× preview sheet and in-game screenshots.
- **Verified:** typecheck, lint, all tests, build pass; console clean.
- **Next:** wait for the user to review the character before starting M4.

### 2026-11-20 — M3 Player

- **User choices:** explorer with a cap; dark brown hair; orange/yellow outfit; walk + hold
  Shift to run.
- **Done:**
  - `shared/engine`: `fixedStep.ts` (accumulator clock, capped steps, rounding tolerance),
    `input.ts` (key bindings → actions, press order, multi-key actions, clear on blur),
    `math.approach` (frame-rate independent smoothing).
  - `core`: `entities/player.ts` (plain mutable player, feet hitbox, `playerFootY`),
    `systems/controls.ts` (bindings, `readMovementIntent`), `systems/movement.ts`
    (axis-separated collision, flush contact, corner nudging, map bounds),
    `systems/animation.ts` (walk cycle 1-0-2-0, faster when running),
    `game/gameState.ts` (`createGameState`, `stepGame`, `advanceGame`, interpolation).
  - `assets`: `playerPixels.ts` (16×24 pixel maps: front/back/side, 3 leg frames, mirrored
    left), `paintPlayer.ts` (pixel-map painter + atlas strips `player_<dir>`).
  - `render`: `GameLoop` (fixed steps in `useFrame`), `PlayerSprite` (interpolated,
    pixel-snapped, facing strip + frame, depth from feet), `FollowCamera` (smoothed,
    automatic zoom + offset), `useKeyboardInput`, `spriteGeometry` (shared with objects);
    `FreeLookCamera` and `LookAroundHint` removed; `ui/ControlsHint` added.
  - `scripts/browser-check.mjs`: key combos (`ShiftLeft+ArrowRight:600`).
- **Decisions:** D29–D33 in `docs/DECISIONS.md`.
- **Verified:** typecheck, lint, 244 tests, build, format:check pass. Browser (simulated keys,
  GPU): spawn at the door; walking down the trail with the camera following; walking onto the
  dock and stopping at its end; running blocked by the yard fence; back view through the gate;
  standing in front of an oak trunk; production preview console empty; ~240 FPS.
- **Known issues / notes:** walking _behind_ a crown wasn't captured in a screenshot (depth
  order is unit-tested with the same `standingSpriteZ` function the player uses).
  `state.ts` (zustand) is still unused — M4's debug flag is its first real use.

### 2026-11-20 — M2.5 Classic art pass (user request)

- **Why:** the user liked M2 but wanted more classic pixel art (Pokémon Emerald as a style
  reference only — no copying), with trees up to 4 tiles. Answers: mix of 2×2 big trees and
  1×2 small trees/bushes; forests sometimes dense, sometimes loose; extras: swaying flowers,
  fence + mailbox at the cabin; handheld-like zoom.
- **Done:**
  - Objects: `tree_oak`/`tree_pine` are now big (footprint 2×1 trunk row, 32×32 sprite);
    new `tree_small`, `bush`, `fence`, `mailbox`; categories `bush`, `structure`.
  - Generation: `scatterTrees` rewritten (dense canopy on a staggered 2-tile grid where forest
    cores meet a "dense" character noise; loose big/small mix elsewhere; meadow trees and
    bushes; crowns never overhang reserved tiles so trails and the yard stay visible); new
    `decorateCabin` step (fence around the front yard, trail tiles left open; mailbox by the
    door). Re-baked seed 1: terrain, spawn, cabin and rocks verified identical to M2.
  - Art (`assets/`): new ramp palette, `foliage.ts` clump shader (lit top-left, creases,
    outline), redrawn tiles/water/dock/shorelines (two-tone foam, dark grass rims), big
    oak/pine, small tree, bush, rock, 4-frame swaying flowers, tufts, fence (16 connection
    pieces), mailbox (16×24), outlined cabin with chimney, window boxes and stone step.
  - Render: `spriteMaterial.ts` (one shader for tiles and instanced objects, `uFrame`
    animation), `objectSpriteKeys.ts` (fence connections, stable variants), objects animated;
    `autoPixelScale` in `shared/render/pixelPerfect.ts` (~20 tiles across, ≥11 tall).
- **Decisions:** D24–D28 in `docs/DECISIONS.md`.
- **Verified:** typecheck, lint, 199 tests, build, format:check pass. Browser (dev + production
  preview, GPU): cabin yard, lake/dock, dense and loose forests, meadows inspected via
  screenshots; flowers animate; production console has no messages; ~240 FPS.
- **Known issues / notes:** side fences read as a row of posts (fine for now); trails still
  staircase on diagonals (ROADMAP).

### 2026-11-20 — M2 Visuals

- **Done:**
  - `shared/render`: `pixelCanvas` (pure RGBA painting, rotate, blit), `atlasLayout` (shelf
    packing into a power-of-two image, 1 px border extrusion, animation strips, UVs),
    `spriteAtlas` (DataTexture with nearest filtering, lookup by key, `base.N` variants),
    `pixelPerfect` (pixel scale, zoom, snapping with odd-buffer half-pixel fix, clamping),
    `PixelPerfectCamera` (drei orthographic camera driven by a focus callback).
  - `games/island/assets`: palette, paint helpers, tiles (3 ground variants, 2 water variants ×
    3 frames, dock h/v), shoreline overlays (edge + corner × 4 directions for sand, grass,
    shallow sea, lake shallows), trees 16×32 (2 variants each), flowers, tuft, rocks, cabin
    48×64.
  - Tile registry: `edgePriority` and `underlay` (dock over lake shallows).
  - `games/island/render`: `worldSpace` (map↔world coords, depth), `tileLayers` (base +
    shoreline overlays + dock planks per tile), `tilemapGeometry` (chunk vertex data),
    `tilemapMaterial` (ShaderMaterial; water animated by one `uFrame` uniform), `Tilemap`,
    `objectSprites` + `WorldObjects` (one InstancedMesh per sprite), `spriteCatalog`,
    temporary `FreeLookCamera` + `ui/LookAroundHint`. M1 preview renderer removed.
  - `scripts/browser-check.mjs`: key presses (`ArrowDown:900,Minus`), FPS sample,
    `CHROME_ANGLE=d3d11` for GPU rendering.
- **Decisions:** D18–D23 in `docs/DECISIONS.md`.
- **Verified:** typecheck, lint, 185 tests, build, format:check pass. Browser: dev and
  production preview render the island; production console has no messages at all;
  production ignores `?seed=`; `/games/island` redirects; free-look panning/zoom works via
  simulated keys; GPU render ~240 FPS at default zoom and fully zoomed out (software render
  ~35–40 FPS).
- **Known issues / notes:**
  - Trails are 4-connected, so diagonal stretches look like staircases (ROADMAP: smoothing).
  - A rock directly behind a tree shows only its top outline above the crown — correct depth
    behaviour, but it can read as a grey arc.
  - World chunk is ~1.03 MB (266 kB gzip), under the 1200 kB warning limit.

### 2026-11-20 — M1.5 Fixed world

- **Why:** after M1 the user asked for a consistent world that loads straight in from the
  site URL (no "pick a game → generate"), designed to be beautiful to stroll and ready to be
  expanded later. Answers: open straight into the world; bake into a map file; 192×192;
  features left to Claude.
- **Done:**
  - Registries: tiles `path` (`=`) and `dock` (`#`), a `mapChar` per tile; object `rock`.
  - `shared/engine/pathfinding.ts`: 4-connected A* with a binary heap (+ tests).
  - Generation: `placeDock`, `layPaths`, `scatterRocks` steps; `placeCabin` prefers sites
    near the lake; config retuned for 192×192 (bigger, more irregular lake).
    `validate.ts` → `validateMap(snapshot, rules)` usable on loaded maps; new checks
    `dock-missing`, `trail-unreachable`.
  - Map file: `core/world/mapFile.ts` (format v1, writer, line-per-row formatter),
    `parseMapFile.ts` (strict parser, `MapFileError`), `bakedIsland.ts` (loader),
    `generation/bakeIslandMap.ts` + `scripts/bake-island-map.mjs` (`npm run bake:island`,
    uses Vite's `runnerImport`). Baked seed 1 (picked from ~24 candidates by contact sheets).
  - App: `/` = `WorldPage` (full screen, `SiteMenu`), full-screen `RouteLoadingPage`,
    `IslandRedirectPage` for `/games/island`, `HomePage` removed, catalog points to `/`.
    `IslandGame` takes an optional `devSeed`; `loadWorld.ts` returns a displayable result;
    `WorldErrorPanel`, `DevSeedBadge` replace the old error panel / seed label.
- **Decisions:** D14–D17 in `docs/DECISIONS.md`.
- **Tuning (40 seeds at 192×192):** 0 failures, ~1.03 attempts, ≤80 ms per world.
- **Verified:** typecheck, lint, 142 tests, build, format:check pass. Browser
  (`scripts/browser-check.mjs`, dev server): `/` renders the baked island in ~0.5 s with
  pixel-identical screenshots across loads; `/games/island` redirects and shows the same
  island; `/?seed=11` shows the dev preview badge; `/games` renders the list; console clean
  (no warnings/errors).
- **Known issues / notes:**
  - The map JSON is bundled into the world chunk (~1.0 MB / 260 kB gzip total, under the
    1200 kB warning limit). The generator is bundled too (needed for dev previews; ~20 kB).
  - Re-baking overwrites hand edits to the map file.
  - `/games` → Island card navigates to `/` client-side; the world page has no "back" UI
    besides the Games menu (fine for now).

### 2026-11-20 — M1 World data & generation

- **Done:**
  - `shared/engine`: `random.ts` (mulberry32 with uint32 state, `createRng`, `deriveSeed`,
    `hashString`, `parseSeed`, `createRandomSeed`), `noise.ts` (seeded fractal simplex noise
    normalised to 0..1), `grid.ts` (index helpers, flood fill, region labelling, multi-source
    distance field with 4- or 8-way neighbourhoods).
  - `games/island/core`: full `IslandConfig`; tile registry (`tiles.ts`, 6 tiles, lake water
    distinct from sea); object registry (`objects.ts`, 2 trees, 4 flowers, grass tuft, cabin
    with door); `World` type; `computeBlockedMask` / `isTileBlocked` collision helpers.
  - Generation: `context.ts` (immutable context, per-step RNG streams), one file per step in
    `generation/steps/`, `validate.ts` (6 checks with issue codes), `pipeline.ts`,
    `generateWorld.ts` (retries with `deriveSeed(seed, 'retry-N')`, typed result).
  - Render/UI: `WorldColorMap` + `worldColorTexture` (DataTexture, nearest filtering,
    disposed on change/unmount), `FitMapCamera` (drei `OrthographicCamera`), `SeedLabel`,
    `GenerationErrorPanel`. Page reads `?seed=` and passes `seed` to `<IslandGame>`.
  - Router: `HydrateFallback` (`RouteLoadingPage`) on the root route.
  - `scripts/browser-check.mjs`: dependency-free headless-Chrome (DevTools protocol) check
    that waits for the canvas in real time, saves a screenshot and prints all console output.
- **Decisions:** D8–D13 in `docs/DECISIONS.md` (simplex-noise, three pinned to 0.182, per-step
  RNG streams, world as flat typed arrays, validation design, M1 preview rendering).
- **Tuning (100 seeds):** 0 failures, ~1.0 attempts on average, ≤30 ms per world, land share
  27–35 %.
- **Verified:** typecheck, lint, 119 tests, build, format:check all pass. Browser (via
  `scripts/browser-check.mjs` against the dev server): `?seed=1234` renders the island in
  ~0.5 s and two loads give pixel-identical screenshots; `?seed=palm` and no-seed render
  different islands with the seed shown; console has only Vite debug + React DevTools info —
  no warnings or errors.
- **Known issues / notes:**
  - M0's browser check missed a react-router "No `HydrateFallback`" warning (output was
    truncated); fixed in M1.
  - three 0.183+ logs a `THREE.Clock` deprecation warning because R3F 9.8 still uses Clock;
    three is pinned to `^0.182.0` until R3F ships a fix (D9).
  - `state.ts` (zustand) is still unused: the seed currently flows as a prop. M4 (regenerate
    key, debug overlay) is the natural point to move seed/debug state into the store.
  - `tree_oak`/`tree_pine` footprints are 1 tile (the trunk). Taller tree sprites in M2 must
    keep collision on the trunk tile and draw the crown above it.

### 2026-11-20 — M0 Foundation

- **Done:** npm project with Vite 8, React 19.3, react-router 8 (data router, game route
  lazy-loaded), three + R3F 9 + drei 10, zustand 5, Vitest 5, ESLint 10 (flat config,
  typescript-eslint strict + stylistic, react-hooks, react-refresh, prettier compat),
  Prettier. Layer rules via `no-restricted-imports` regex patterns, covered by
  `tests/layer-rules.test.ts`. `GAME_CATALOG` (`src/games/catalog.ts`) lists games as plain
  data. Zustand UI store stub. `clamp` util + test in `shared/engine`.
- **Decisions:** npm instead of pnpm; TypeScript pinned to `~6.0` (typescript-eslint
  supports `<6.1`); commit milestones straight to `master`; game metadata in a separate
  catalog; chunk-size warning limit raised to 1200 kB. See `docs/DECISIONS.md`.
- **Verified:** typecheck, lint, test, build pass; all routes rendered in headless Chrome.
- **Gotchas:** keep all text files UTF-8 (the original `README.md` was UTF-16 and Prettier
  mangled it). For browser checks use `scripts/browser-check.mjs`: Chrome's
  `--virtual-time-budget` freezes R3F's debounced resize, and `--timeout` screenshots can
  fire before a lazy route has loaded.
