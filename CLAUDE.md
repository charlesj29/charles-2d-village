# CLAUDE.md

**At session start, read `docs/PROGRESS.md`** (status + exact next step), then report where the
project stands and wait for the user's go. The full spec is `PROJECT_BRIEF.md`.

## Project

A games website (React + TypeScript + Three.js via React Three Fiber). The site opens straight
into **Island** at `/`: a fixed 96×96 2D top-down world (pixel art, 16×16 tiles, orthographic
camera) loaded from a baked map file. The site has one page: every other address redirects to
`/`, and there is no site menu (user decision).
User decisions that override `PROJECT_BRIEF.md` are listed in `docs/PROGRESS.md`.

## Working agreement

- All planned milestones (M0–M4) are delivered. New work is agreed with the user first (ideas
  in `docs/ROADMAP.md`): show a short plan and wait for OK before coding.
- Finishing a milestone: `npm run check` passes → docs updated → one conventional commit on
  `master` (docs in the same commit) → short report → stop and wait. Don't push unless asked.
- Ask when a requirement is unclear or a trade-off is real; give a recommendation.
- Package manager: **npm**. New dependencies only if clearly worth it, each recorded in
  `docs/DECISIONS.md`.

## Commands

`npm run dev` · `npm run check` (typecheck + lint + test + build) · `npm run typecheck` ·
`npm run lint` · `npm test` · `npm run build` · `npm run format` · `npm run bake:island`

Deploy: pushing `master` runs `.github/workflows/deploy.yml` (check, then GitHub Pages under
`/<repo>/`). Keep asset paths relative (or use `import.meta.env.BASE_URL`), never root `/...`.

## Architecture rules (enforced by ESLint `no-restricted-imports`, see `eslint.config.js`)

- Layers: **app/pages → ui / render → core**. ui and render don't import each other.
- `src/games/*/core/**` and `src/shared/engine/**`: pure TS. No React, Three.js, R3F,
  react-router; no imports from render/assets/ui/app/pages or the zustand `state` file.
- `src/shared/**` never imports from `src/games/**`.
- app/pages import a game only via its public API (`@/games/<name>`), plus `@/games/catalog` and
  the island's light second entry `@/games/island/portfolio` (the portfolio without the game: loaded with the first
  script, so it may never import the game, Three.js or `core/config`).
- Game state lives in plain mutable objects updated by a fixed-timestep loop; zustand
  (`state.ts`) holds UI-facing state only. React must not re-render per frame.
- Tiles/objects are data-driven registries. Rendering asks the sprite atlas for sprites by key.
- Dispose Three.js geometries/materials/textures on unmount and on regenerate.
- `tests/layer-rules.test.ts` proves the layer rules fire; update it when rules change.

## Generation & world conventions

- **The live world is `src/games/island/data/island.map.json`**, never generated at runtime.
  `npm run bake:island` re-bakes the default seed (`generation.authoringSeed`, 4178021422; overwrites
  hand edits); `npm run overview:island -- <out.png>` draws a contact sheet to compare seeds.
  Visitors can also play generated islands: R or the dice button opens `/?seed=N` (shareable),
  Home goes back to `/`. Every seed must pass validation (village included). The brook
  (`carveStream`) and the tea house (`placeTeaHouse`) (and the flower arch, `placeFlowerArch`, and the blossom lane, `plantBlossomLane`, and the orchard, `plantOrchard`, and the inn, `placeInn`) are the optional places: a seed without room
  for one has none (tea is then on a neighbour's doorstep), and a brook meets `validateStream.ts`. The lighthouse (`placeLighthouse`) is on every island: its search
  loosens until a shore spot fits, and validation rejects an island without one.
  Every door has a path to it (`layDoorPaths`). The gardens (`dressGardens`: hedges, flowers along the walls, a bicycle…) come after that, then the campfire's extra seats (`addCampfireSeats`), last before
  `chooseSpawn`, and only where they change nobody's places; the flagstones on the lanes are drawn, not on the map (`render/stoneLanes.ts`).
  A village has its notice board and a farm its windmill (both checked by validation).
  `bakedIsland.test.ts` must stay green.
- World grids are flat typed arrays, row-major (`y * width + x`), **y grows downwards**;
  render code flips y for Three.js.
- New generation steps that only add decorations go at the end (before `chooseSpawn`) with their
  own step rng, so existing islands keep their layout (see `hangLaundry`).
- Generation steps are pure `(context) => context` (copy arrays you change) and take
  randomness only from `createStepRng(context, '<stepName>')`. Never `Math.random()` in core.
- New invariants go into `generation/validate.ts` plus a test; generation must stay
  deterministic per seed (tests check this across 50 seeds).
- `three` is pinned to `^0.182.0` (see `docs/DECISIONS.md` D9) — don't bump it casually.

## Game loop conventions

- Simulation state lives in `GameState` (`core/game/gameState.ts`), created once per world and
  mutated by fixed 1/60 s steps (`advanceGame` from `render/GameLoop`). Systems in
  `core/systems/` are pure functions taking `stepSeconds`; never read wall-clock time in core.
- Input: key codes → actions in `core/systems/controls.ts`; DOM listeners only in
  `render/useKeyboardInput.ts`. Taps/clicks: `render/TapToWalk` → `tapAt` → `core/systems/tapToWalk.ts`. Mouse clicks walk only with
  `pointer.clickToWalk`; touch always does.
  Phones (`device.ts`, `isTouchFirst`) get their own camera framing; walking is a tap (walk
  there) or a drag anywhere, which brings up a floating joystick under the thumb
  (`render/TapToWalk` → `core/systems/stick.ts` → `setStick`: an eight-way intent the step
  reads instead of the keys; the ring's edge runs, and pulled further the ring comes along; `render/presses.ts` keeps the fingers apart); an interact button (`ui/ActionButton`, acts as the finger comes down; taps continue messages) and a settings gear (`ui/HudMenu`). What a tap is for, its mark and following a tapped villager: `core/game/tapping.ts`
  (new tappable things that aren't map objects go into `aimTap`). Render reads interpolated positions and draws at whole pixels (the player, whom the camera
  follows, at device pixels like the camera: `CharacterSprite` `followed`).

## Content

- The portfolio lives in `src/games/island/core/content/portfolio.ts` (facts from Charles's CV
  only; neutral product-style sentences: no "I" and no "Charles"; Title Case subtitles;
  contact = Email copy button + WhatsApp; no LinkedIn). Screenshots and the CV PDF are in
  `public/portfolio/` (WebP, other people's details blurred). `guidance.ts`: villager
  conversations and sign labels. `letters.ts`: the mailbox's letters (portfolio voice). `cottage.ts`: the bed's lines and what
  villagers say when you sit beside them. `keepsakes.ts`: what the cottage's keepsakes say (bare or filled). `favours.ts`: the small favours villagers ask (who, for whom, what, the words; one entry each). `neighbourly.ts`: what friends say, and the journal's Friends page. `whereabouts.ts`: who everyone is and what they are by, for the favour's note. `quickTour.ts`: the quick tour's question, buttons and last word. `speakers.ts`: everyone's names (the message box's tags). `chatter.ts`: what villagers say to each other, overheard when you stand near. `openLinks.ts`: what `/?open=` links open. `petting.ts`: what you read when you stroke the cat or the puppy, or feed the ducks. `fish.ts`: what bites at the dock or through the winter ice (season, day or night,
  how often), the catch messages and the fish journal's words (`JOURNAL`). `gossip.ts`: the day's news villagers pass on after hello. `noticing.ts`: what they say about what you've been doing. `notices.ts`: the notice board's wording (the facts come from
  `core/systems/noticeBoard.ts`). `welcome.ts`: the welcome back when the visit is remembered
  (`ui/visitStorage.ts` keeps it in localStorage). `postcard.ts`: the postcard's words. `cocoa.ts`: the cocoa stand's words. `bakery.ts`: the words inside the bakery (counter, chalkboard, the baker at work). `inn.ts`: the inn's words (soups by season, the innkeeper, the guests). `teaHouse.ts`: the tea house's words (the teas by season, Hana, her guests). `postOffice.ts`: the post office's words (Pip at each job, the pigeonholes). `farmhouse.ts`: the farmhouse's words (the stews by season, Old Tom, his guests). `familyHouse.ts`: the family's house's words (Rosa and Bruno at home, the toys, the drawings). `mill.ts`: the words inside the windmill. `gardenerHouse.ts`: Poppy and Nell's house's words (the pot, the lanterns, the map). `bramsCabin.ts`: Bram's cabin's words (the carvings, the stove). `innRoom.ts`: the words upstairs at the inn. `merchant.ts`: the travelling merchant's goods by season and hellos. `daysOut.ts`: what you pick in the woods, the sheep, the painting. `orchard.ts`: the apple trees' and beehives' words by season. `gardens.ts`: the words by the hedges and the things beside the houses. `shore.ts`: the beach's finds (the journal's Shore page). `moments.ts`: the journal's Moments
  page (what counts is in `core/systems/moments.ts`).

## UI conventions

- UI overlays live in `games/island/ui/` and read the shared `GameState` (sampled on a timer,
  never per frame) or the zustand store (`state.ts`, UI flags only). Top right: the clock plaque (`ui/GameClock`, `debug.showClock`), under it what's on or coming up
  (`ui/ComingUpNote`, config `comingUp`; a new event goes into `core/systems/comingUp.ts` too); F3 (dev server only) adds the FPS
  under it (`debug.fpsOnly` off: also tile and camera); `debug.alwaysShowFps` shows it always.
- Accessibility (`ui/AccessibilityMenu`): the store's `reduceMotion` and `textSize`. New flashing or
  fast-moving effects should calm down with `reduceMotion` (render reads it with
  `useIslandUiStore.getState()`, see `render/weatherMotion.ts`).
- Postcards (P): `render/PhotoCapture` answers the store's `photoRequest`; `ui/Postcard` frames and
  saves it. The words are in `core/content/postcard.ts`.
- The loading screen and the tab icon share one cottage (`pages/cottageArt.ts`), dressed for the
  calendar's season (`shared/engine/calendar.ts`, so the site needn't load the game); summer's
  must stay identical to `public/favicon.svg` (a test checks). The build also writes the loading
  screen into index.html (`pages/loadingScreenHtml.ts`, kept identical to `LoadingCottage` by a
  test): change both together. Build chunks and preloads: `vite.config.ts` (D89).
- Messages: set `state.dialog` with `from` (a villager, a catch, a find, a sign) and the box shows the face or
  picture and the name; `*words*` in a message are coloured (`ui/dialogBox.css`, `render/dialogView.ts`).
- Short game text uses `var(--game-font)` (M PLUS Rounded 1c, `app/global.css`); paragraphs keep
  the system font; the pixel font is for the loading line only.
- Dev-only features check `import.meta.env.DEV` (the "Dev preview · seed" badge,
  `window.__islandRenderer`).

## Audio conventions

- Music is code, not files: `src/shared/audio` (Web Audio, no React) plays a `Song` (plain
  data, e.g. `assets/chillTune.ts`). Sound starts only after a user gesture; keep it muteable.
- Nature sounds are code too (`shared/audio/ambiencePlayer.ts`); the mix comes from
  `core/systems/soundscape.ts`. One mute button (M) covers music and nature.

## Rendering conventions

- 1 world unit = 1 source pixel (tile = 16). World y = −(map y px). Use `worldSpace.ts`.
- Sprites come only from the atlas by key (`atlas.frame(key)`); paint new art in
  `games/island/assets/` and keep `islandSprites.test.ts` green.
- Houses: night glow is wherever the sprite has exact window-glass colour (lanterns too), and roof
  snow finds roofs by their ramp colours. So shade walls (`paintHouseTouches.shadeWall`) before
  painting windows, and lay roofs only in their own tones (`roofing.layRoof`, whose `roofTones` the snow looks for).
  A new house somebody lives in needs its front door in `assets/paintOpenDoors.ts` (`FRONT_DOORS`), or it never opens.
- Standing things use `standingSpriteZ(footYPx)` for depth; flat decorations use
  `GROUND_DECAL_Z`; what the seasons leave on the ground (ice cracks, fallen petals and leaves) uses
  `SEASON_GROUND_Z`, under the shadows; the brook `BROOK_Z`, just over those (still under the shadows). The sea's colours, waves and glow are the
  tilemap shader's (`render/seaShader.ts`; its tiles hold only ripples), and so are the lake's depths, shoreline and ice (`render/lakeShader.ts`). Sea, sand, paths and grass meet along smooth outlines, not at the tiles' edges: `render/groundFields.ts` works them out
  (the middle of each tile keeps its own ground), `render/groundShader.ts` cuts and shades them. The brook is one picture per island (`assets/paintBrook.ts`, drawn by `render/Brook`), its water and ice moving over it in `render/brookShader.ts`. Hard alpha only (`discard`) — no transparency sorting. One exception:
  soft cast shadows (`shadow_*` sprites, `createShadowMaterial`, `SHADOW_Z`) blend, with a
  strict depth test so overlapping shadows never darken twice. Cloud shadows reuse that; morning
  mist (`mist_*`, `createMistMaterial`) blends too, faded as a whole by `uOpacity`; so do soft
  glows (`glow_*`, e.g. the lighthouse's, drawn with the mist material untinted (`DAYLIGHT`)), and the
  winter snow on the roofs and the village things (`*_snow`, `paintRoofSnow`, `paintObjectSnow`,
  faded in with `winterAmount`). Trees, bushes
  and grass use `createSwayMaterial` (the top edge leans with the wind; the base stays rooted). Flower meadows
  and the forest floor (`core/systems/woodland.ts`: mossy shade, sun spots, ferns, mushrooms) are worked out at run time, not on the map; a new event's place goes into `core/game/eventGround.ts`
  so they keep off it.
- Wild animals never vanish in view (the user noticed): they leave behind a tree, up a trunk, into the water or on the wing.
  Shy ones share `core/systems/shyVisitor.ts`; whoever stands on the ground goes into the others' bodies (`forestBodies`).
- Lamplight: world materials tint with `LAMP_SHADER`'s `lampTint(vWorld)` (`render/nightLight.ts`), never plain `uTint`, so lamps
  light them; whatever gives light adds a source with `useLightSources` and `shine`s it each frame (no painted glow on the ground).
- The lake's mirror (`render/LakeMirror`): a material for standing sprites includes `MIRROR_VERTEX_SHADER` and `MIRROR_UNIFORMS`
  (`render/mirrorShader.ts`), or it has no reflection. Only what stands within `mirror.reachTiles` of the water shows: no houses (user decision).
- Keep the camera pixel-perfect (`shared/render/PixelPerfectCamera`): whole-number pixel
  scales, snapped positions. The canvas is `flat` + `linear` (exact palette colours).
- Dispose what you create by hand (textures, geometries, materials) in effect cleanups.
- Going through a door or to another island rebuilds the scene: the screen stays dark until `render/SceneShown` says it is drawn
  (the rule is `render/screenDark.ts`; before the first island the loading screen stays up, `ui/LoadingCover`). Keep what is slow to work out
  from a world with `render/perWorld.ts` (shared results: never change them).

## Verifying in the browser

Run `npm run dev`, then `node scripts/browser-check.mjs <url> <out.png> [settleMs] [keys]`:
headless Chrome, real-time wait for the canvas, optional key presses (e.g. `ArrowDown:900,Minus`),
screenshot, FPS sample and full console log. `CHROME_ANGLE=d3d11` renders on the GPU (real
FPS). Definition of done requires no console warnings or errors (Vite debug and React
DevTools info lines are fine).

## Conventions

- TypeScript strict + `noUncheckedIndexedAccess`; no `any`. Named exports only (no default
  exports in `src/`). Explicit return types on exported functions (`JSX.Element` for components).
- Files small (~200 lines), one responsibility. Intent-revealing names. Comments explain _why_.
- No magic numbers: game tunables go in `src/games/<game>/core/config.ts`. `CONFIG.md` (root) lists the
  settings in plain words: keep it in step when adding or renaming one. `docs/EVENTS.md` tells when
  each event and feature can be seen: keep it in step when adding one or changing its times.
- Import alias `@/` → `src/`. Tests: `*.test.ts` next to the code (Vitest, node environment).
- Prettier: single quotes, semicolons, trailing commas, width 100, LF line endings.
