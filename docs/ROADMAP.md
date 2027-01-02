# Roadmap

## The goal

The island is **Charles's interactive portfolio**. A mobile engineer's work and story, presented
as a calm, lo-fi place to explore: visitors (recruiters, clients, other developers) land on a
small island, wander through a cosy village whose villagers point them to **the Developer's
Studio**, and inside it discover who Charles is, what he has built and how to reach him. Busy
visitors and phone users get the same content quickly.

Agreed with the user (2026-11-21):

- **Main building: the Developer's Studio**: a cosy interior where every object is a portfolio
  section (see M7).
- **Phones: touch controls + a quick view**: tap to walk and interact, plus a "Résumé" button
  that shows everything as a clean page on any device.
- **Compact island, about 96×96**: short walks, but beach, lake and dock, forest, cliffs, a
  flower meadow, the village and the studio all within reach.
- **Seeds stay**: the island is still generated from a seed. We pick the best-looking seed as
  the default (baked), and **R** generates another island to look at. Every generated island
  always has the village and the studio, so the portfolio is there whatever the seed.
  R works for visitors too (decided 2026-11-21).

## Milestones

Each milestone follows the working agreement: short plan → OK → build → check → docs → commit →
report.

### M5 — Portfolio content ✅ (2026-11-21)

- One easy-to-edit content file with the CV data: profile, projects (role, description, tech,
  screenshots, store and repo links), skills, experience, achievements, education, contact.
  Filled from Charles's CV (to be provided).
- A rich in-game panel for it (title, text, images, links, paging), opened by interactions;
  keyboard and touch friendly. The plain message box stays for short lines.

### M6 — Interiors ✅ (2026-11-21, the cottage)

- Walk through a door into a room and back out (fade transition, spawn by the door, camera
  bounds per room). The world becomes "a set of maps" (island + interiors).
- Interior art: wooden floor, walls and windows, rugs, furniture; lighting follows day/night
  (warm lamps inside at night).

### M7 — The Developer's Studio ✅ (2026-11-21, placeholder texts until M5)

- A new landmark building on the island (bigger than the village houses, its own style) whose
  door leads into the studio interior. The village and studio are always generated together.
- Interactable objects, each opening a portfolio section:
  - 💻 desk with laptop: about me
  - 📱 wall of framed phones: one per app/project
  - 📚 bookshelf: skills and tech stack
  - 🗓️ timeline board: work experience
  - 🏆 trophy shelf: achievements and numbers
  - 🎓 framed certificates: education and certifications
  - 📮 post desk / phone: contact links and CV download

### M8 — Compact island and the default seed ✅ (2026-11-21, seed 46)

- Island size about 96×96; generation tuned so every seed fits beach, lake + dock, forest,
  cliffs, a meadow, the village and the studio within short walks.
- Validation guarantees the studio and village exist and are reachable on every seed.
- Pick the best seed with the user; bake it as the default island.
- R (and a dice button) opens a new island for every visitor; Home goes back; `?seed=` links.
- Done except the studio, which arrives with M7 (its validation then too).

### M9 — Guidance ✅ (2026-11-21, no guide villager)

- Villagers give hints about the studio (a few lines each, varied), instead of only "Hi!".
- A signpost at the village gate and near the start; optionally a guide villager by the spawn.
- A soft marker over the studio until it has been visited (remembered locally).

### M10 — Phones and the quick view ✅ (2026-11-21; real-phone check by Charles)

- Touch controls: tap to walk (path to the tapped tile), tap to interact; better portrait
  framing; drop the "Best played with a keyboard" notice.
- "Résumé" quick view: all portfolio content as a clean, responsive page or overlay with a CV
  download; also readable by search engines.
- Link previews when shared (title, description, image); performance check on real phones.

### M11 — Launch (partly done)

- ✅ Hosting: GitHub Pages, deployed by GitHub Actions on every push to `master` (D70); the
  address and `og:image` come from the repo name, or from `PAGES_DOMAIN` for a custom domain.
- A custom domain (ready to switch on), optional privacy-friendly analytics.
- Final content pass with Charles, accessibility pass, a launch checklist.
- ✅ Accessibility settings (2026-12-11): a button in the HUD with "reduce motion" (calmer rain and
  snow, no lightning flashes, a steady ▼; on by default when the device asks for less motion) and
  three text sizes for the message box, both remembered.
- ✅ Faster first load (2026-12-11): the loading screen is in index.html (shows with the first paint),
  React and Three.js have files of their own (cached across deploys), the game's files preload (D89).
- ✅ Shell collecting (2026-12-11): a few shells, starfish and sea glass wash up on the beach each
  day to pick up, kept on a new Shore page of the journal.
- ✅ Postcards (2026-12-11): P or the camera button frames the view as a postcard (greeting, season
  and time, the site's address, a stamp) to save or share.
- ✅ Ice skating (2026-12-12): deep in winter the whole lake freezes; glide on it (push, coast,
  skate marks), and on dry winter afternoons two villagers skate a loop on the rink.
- ✅ Cocoa by the rink (2026-12-12): a steaming stand on the bank while the lake is frozen; the skaters
  stop for a cup when they come off the ice, and you can have one too.
- ✅ Golden hour (2026-12-12): warm light late in the afternoon, the shadows stretching slowly across
  the grass until the sun sets.
- ✅ A prettier village square (2026-12-12): rings of cobbles round the well, with stone flower beds and
  big pots that flower afresh each season.
- ✅ A blossom lane (2026-12-12): cherry trees along the walk up to the village, pink, green, gold and
  snowy with the seasons, petals drifting down in spring.
- ✅ A flower arch (2026-12-12): over the path into the village, in flower for each season, with a
  lantern that glows at night.
- ✅ Spring picnic (2026-12-12): on dry spring afternoons four villagers spread a blanket under the
  trees; sit down with them. The journal's 14th moment.
- ✅ Geese flying south (2026-12-12): now and then on an autumn day a V of geese crosses the sky
  over you, calling.
- ✅ Ice fishing (2026-12-12): on the frozen lake, stop and face deep ice to fish through a hole;
  two new fish only come up there (arctic char by day, burbot at night).
- ✅ A shy fox (2026-12-12): on some dry nights a fox slips through the sleeping village, leaping the
  garden fences; it bolts if you come close, and puts up with you if you stand still. Missed it? Its paw prints
  cross the winter snow till new snow fills them in, and the villagers talk about it next day.
- ✅ What's coming up (2026-12-12): a note under the clock says what's on now or next and when, with an
  arrow the way it lies.
- ✅ Lanterns on the lake (2026-12-12): on summer's last evening the villagers set paper lanterns on the
  water by the dock, and they drift out and glow till they burn down.
- ✅ Walk into the bakery (2026-12-30): a warm oven, shelves of bread, the baker going from job to job, a
  warm bun from the counter and a table for tea; open from before dawn until late.
- ✅ The village inn (2026-12-31): a fireplace, soup brought to your chair, villagers in out of the rain or for a
  late bowl, and the night owl's guitar on music night.
- ✅ A travelling merchant (2026-12-30): one boat day a season (not winter) a merchant walks up with a tall
  pack, and a striped stall unfolds from it, with the season's goods; villagers come to look and chat.
- ✅ A second kid (2026-12-30): a friend from another house joins in with everything; the two play tag and
  hide-and-seek, build the snowman together and run down to the dock to wave the boat in and out.
- ✅ The harvest table (2026-12-30): one autumn afternoon the village carries a long table out onto the grass,
  everyone brings a dish, and there is a seat for you.
- ✅ Orchard and beehives (2026-12-30): apple trees and hives by the farm, with blossom in spring, bees in
  summer, apples to pick in autumn and snow in winter.
- ✅ Glowing paths (2026-12-30): little stone lanterns along the village paths light one by one at dusk.
- ✅ Flower meadows (2026-12-30): drifts of wildflowers and tall grass on the open lawns, different each season.
- ✅ A richer sea (2026-12-30): from clear turquoise at the beach to deep blue far out, with waves rolling in,
  sun glints, and a soft blue glow on two summer nights.
- ✅ Villagers notice you (2026-12-30): after hello they bring up your latest fish, find or journal moment, the
  bun in your hand, a long lie-in, or that you've been away.
- ✅ You belong here (2027-01-02): two small favours a day, and villagers who become your friends, on a fourth page
  of the journal.
- ✅ Moments (2026-12-12): a third page in the journal ticks off the special things you've been
  there to see (a storm, snowfall, geese, fireflies, the kite, skaters, the visitor, the campfire and
  festival evenings, a meteor shower, the northern lights, New Year by the lake), with a note on
  screen the first time.

### Chill places (agreed 2026-11-28)

- ✅ Hot spring: soak in the water, steam, a stone lantern, the night owl's afternoon soak.
- ✅ Beach campfire: lit at dusk; some evenings the village gathers round it with the guitar.
- Stargazing lookout ✅ (2026-11-29).

### Village life (agreed 2026-12-01; more 2026-12-05)

- ✅ A post office and a postman, on his round every day.
- ✅ Letters for you in the cottage mailbox.
- ✅ The night owl as a young angler (a tackle box on the dock, a lantern on the bench at night).
- ✅ The lumberjack and his cabin by the forest, with his own stump at the campfire.
- ✅ Market morning: villagers queue at the stall and take bread home.
- ✅ Afternoon tea between neighbours (indoors in the rain).
- ✅ Festival evenings: lanterns, flags, dancing, a sparkler, fireworks, a festive tune (campfire, festival, well in turn).

### Slow living (agreed 2026-12-05)

- ✅ Tea at the cottage table, sleeping until morning in the cottage bed, villagers who talk when you
  sit beside them.
- ✅ The owl at night, frogs after rain.
- ✅ The boat at the dock (the keeper meets it), the cat's day.
- ✅ A tune for each time of day (piano at dawn, guitar at night); the kettle, the axe, the owl, frogs.
- ✅ Art: the kid in the villagers' style, a cozier cottage (kitchen corner, shelf, sunbeams, a round
  rug), a broader lumberjack, moss on his roof, sun glints on the sea, sparkling firework trails.
- ✅ Feeding the ducks, petting the cat and the puppy.
- More on the list (not planned yet): a rainbow after rain, a golden hour, window silhouettes, falling leaves, an owl at night, frogs
  after rain, a boat at the dock, a community garden, the cat's day, a tune for each time of day,
  little village sounds.

### Seasons (agreed 2026-12-06)

Spring, summer, autumn, winter, 3 island days each, starting from the visitor's calendar month; the
next blends in over a day. Summer is the island as painted. Real snow in winter; the same tree shapes,
recoloured; festivals unchanged for now.

- ✅ Phase 1: the season clock (config `seasons`, calendar start, the clock's season mark, F4 on the dev server).
- ✅ Phase 2: a picture of the island in each season, approved (frosty pale beaches in winter; roofs
  stay as they are for now).
- ✅ Phase 3: the recolouring (only listed sprites; summer and characters untouched), blended in.
- ✅ Phase 4: seasonal weather: petals, falling leaves, snow instead of rain (no puddles or frogs).
- ✅ Phase 5: life touches: winter coats, the hot spring in winter, insects and birds by season, pumpkins.
- ✅ Bug sweep in every season (audit on 25 islands × 4 seasons, 40-island soak): clean.
- ✅ Snow on the roofs in winter (with icicles).
- ✅ Winter: the kid builds a snowman (it melts after winter); the lake freezes along its edge.
- ✅ A festival for each season: spring blossom fair, summer as it was, autumn harvest, winter lantern
  night.
- ✅ Snow on the village's things in winter (fences, benches, posts, rocks, the dock); the market's
  crates follow the seasons.
- ✅ Winter's world: slushy paths, still ice on the lake's edge, a colder sea and a cooler light.
- ✅ Proper winter clothes: knitted scarves for everyone, bobble hats for the player, the kid, the
  keeper and the night owl.
- ✅ Cracks in the frozen lake; fallen petals in spring and leaves in autumn under the trees.
- ✅ A seasonal loading screen and tab icon; Old Tom blinks, a broad lumberjack from the side,
  bigger festival decorations and fireworks, a clearer kettle.
- ✅ The village houses get character: light and depth, a door of each house's own, curtains,
  lived-in doorsteps (lanterns that glow at night).
- ✅ Houses with shapes of their own (a dormer, a stovepipe and carved gable, an eyebrow thatch, a
  hayloft, a brick chimney); wreaths on the doors in winter, pumpkins on the steps in autumn.
  Next maybe: little front gardens.
- ✅ Fishing off the dock: cast, wait for a bite, reel in. What bites follows the season and day or
  night (a rare golden carp, an old boot); a tally of kinds for each visit; the angler hears about your
  best catch.
- ✅ A brook with a footbridge: from a spring by the pines to the lake, under a plank bridge on the
  trail; ice along its sides in winter; it trickles as you come near.
- ✅ A lighthouse on every island: on the shore, the lamp glowing at night; by night you go in and
  up and look out over the sea (the moon's path on the water, a ship far out).
- ✅ A notice board by the plaza: what's on tonight and tomorrow (the festival, the campfire or the
  well), the next festival, the market stall's hours, the boat, what's biting at the dock, the
  lighthouse and the season, worked out as you read it.
- ✅ Old Tom's windmill by the farm: its sails turn with the wind the trees sway to (racing in a
  shower, slow on a calm night); his grain, the bakery's flour.
- ✅ Small touches (2026-12-08): a poster of the day's news on the notice board (festival, campfire,
  boat, winter); the lighthouse's shadow; a sparrow on the windmill's cap and flour at its door;
  shells, starfish, driftwood and the odd crab on the beach; reeds by the lake and the brook, lily
  pads that flower in summer.
- ✅ Winter on the last bare tops (2026-12-10): the stargazing lookout's deck and rails, the pasture
  gate, the hot spring's rocks.
- ✅ Meteor shower nights (2026-12-10): every few nights shooting stars come thick and fast (from the
  lookout, the lighthouse and on the water); the notice board says so.
- ✅ A livelier village (2026-12-10): the keeper's doorstep chore by season (watering can, broom, rake
  with a leaf heap, snow shovel with a snow heap); villagers stop to read the notice board on their
  strolls; villagers pass on the day's news after hello.
- ✅ Lanterns after dark and the kid's kite (2026-12-10): villagers out at night carry a small lantern with
  a warm glow; on dry afternoons the kid flies a kite over the field.
- ✅ A fish journal, northern lights and dragonflies (2026-12-10): J opens what you've caught at the
  dock; green curtains in the winter night sky from the lookout and the lighthouse; dragonflies over the
  lake in summer.
- ✅ A bigger batch (2026-12-11): the home island remembers where you were, its clock and your fish
  journal (with a welcome back); thunder in summer storms; footprints in the winter snow; sparrows that
  come to your bench; umbrellas in the rain; the puppy greets the postman; a visitor off the boat who
  looks round the island and leaves on the evening boat.
- ✅ Winter lights (2026-12-11): the plaza's fir tree stays up all winter and lights up after dark, and
  the homes hang twinkling string lights along their eaves.
- ✅ New Year by the lake (2026-12-11): on 31 December and 1 January the evenings round the well move
  to the lakeshore by the dock, with fireworks over the water and their reflections in it.
- ✅ The tea house (2026-12-11): a tea house at the edge of the village with a terrace of two laid
  tables; afternoon tea is there (inside in the rain), and you can sit down with whoever dropped in.
- ✅ Inside the tea house and the post office (2027-01-02, D126): two rooms to walk into, Hana at her
  counter and Pip at the sorting table.
- ✅ Inside Old Tom's farmhouse (2027-01-02, D127): dinner at midday round one long table, and a hen in a
  basket.
- ✅ Inside the family's house (2027-01-02, D128): a toy to finish on Bruno's bench, Rosa's flowers, the kid
  at the crayons and a guitar to strum.
- ✅ Inside the windmill (2027-01-02, D129): gears that turn with the wind, and flour to grind for the bakery.
- ✅ Poppy and Nell's house (2027-01-02, D130): half jungle, half tidy, and a pot of your own to water.
- ✅ Bram's cabin (2027-01-02, D131): another carved animal every day, and a stove to feed.
- ✅ A room upstairs at the inn (2027-01-02, D132): a bed, a guest book and a window over the lake.
- ✅ Life across the whole island (2027-01-02, D134): painting by the lookout, a day at the beach, picking in the
  woods and a flock of sheep in the far meadow.

## Later ideas

Not planned yet; kept for after launch.

- On hold (the user doesn't like it, 2026-12-08): a community garden
- Saving visited places (where you were, the clock and the fish journal are kept since 2026-12-11)
- Gamepad support
- Minimap from the registries' `mapColor`
- Per-tile hashed randomness in scatter steps, so local edits don't reshuffle rocks, trees and
  flowers elsewhere on re-bake
- Visual map editing (e.g. Tiled JSON import/export)
- More games on the site (the island page has no site menu by design)
- Move to three r183+ once a stable `@react-three/fiber` stops using `THREE.Clock` (D9)
- TypeScript 7 once typescript-eslint supports it; typed linting (`strictTypeChecked`)
