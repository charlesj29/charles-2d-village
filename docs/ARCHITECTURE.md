# Architecture

> Status: M4 (polish & handover) — all milestones delivered. Sections marked _(planned)_
> describe the design future work will implement; update them as the code lands.

## Layers

| Layer      | Folders                                                         | May import                            | Tech                |
| ---------- | --------------------------------------------------------------- | ------------------------------------- | ------------------- |
| App / site | `src/app`, `src/pages`                                          | all below (games only via `index.ts`) | React, react-router |
| UI         | `src/games/*/ui`, `src/shared/ui`                               | core, state                           | React DOM           |
| Render     | `src/games/*/render`, `src/games/*/assets`, `src/shared/render` | core, state                           | R3F, three, drei    |
| Core       | `src/games/*/core`, `src/shared/engine`                         | core only                             | Pure TypeScript     |

Dependency direction: **app → ui / render → core**. UI and render are siblings and don't import
each other; the game's root component (`IslandGame.tsx`) composes them. Shared code never
imports a game. All of this is enforced by `no-restricted-imports` blocks in
`eslint.config.js` and verified by `tests/layer-rules.test.ts`.

## Routes

| Route         | What                                                                                                                                                                                                                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`           | **The island**, full screen, no site chrome (lazy; a cosy loading screen on first load: the pixel cottage, dressed for the calendar's season, with chimney smoke and gentle village lines). `?seed=N`: a generated island (R / dice button; Home goes back to `/`) |
| anything else | Redirects to `/`, keeping the query string                                                                                                                                                                                                                         |

The browser tab title is "Charles Jonathan · Flutter Engineer" (D106), with a pixel-art cottage icon (`index.html`;
`public/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`). Outside summer `app/seasonalIcon.ts`
swaps in the season's cottage (`pages/cottageArt.ts`, shared with the loading screen, which the build
also writes into index.html so it shows before any script: `pages/loadingScreenHtml.ts`, D89; the season from
`shared/engine/calendar.ts`).

## Folder map

```
src/
  main.tsx                  # Entry: mounts <App/>
  app/                      # App shell: router (HydrateFallback, catch-all redirect), global.css
  pages/                    # WorldPage (/, ?seed= → IslandGame, navigation), RedirectToIslandPage,
                            #   RouteLoadingPage, BackupPage (no island: the whole portfolio as a page, D107)
  shared/
    engine/                 # Pure TS: math, random, noise, grid, pathfinding (A*)
    render/                 # pixelCanvas, atlasLayout, spriteAtlas, pixelPerfect, PixelPerfectCamera
    audio/                  # Web Audio, no React: song (data + timing, pure), voices (synths),
                            #   musicGraph (mix, lo-fi filter, echo, hiss; live or offline),
                            #   ticker (worker timer), musicPlayer (scheduler, mute, pause)
    ui/                     # (planned) shared UI components
  games/
    island/
      index.ts              # Public API: IslandGame
      portfolio.ts          # Second, light public entry (first script): the portfolio without the game
      linkStart.ts          # Direct links: open before the island is there, then hand over to it
      IslandGame.tsx        # Loads the world, creates GameState; composes render + UI overlays
      loadWorld.ts          # Baked home island, or a generated one for ?seed=; never throws
      state.ts              # zustand store, UI-facing only: debug overlay, has-walked, music muted
      data/island.map.json  # THE world: baked, committed map file (chunked, readable)
      core/
        config.ts           # IslandConfig: every tunable number
        content/            # portfolio.ts (the portfolio: panels of pages), studio.ts (piece → panel),
                            #   portfolioHtml.ts (static HTML + JSON-LD for index.html, at build),
                            #   guidance.ts (villager talks, sign labels)
        world/              # tiles, objects (registries), world (type), collision,
                            #   mapFile (format + writer), parseMapFile, bakedIsland (loader)
        generation/         # authoring tool: context, steps/*, validate, pipeline,
                            #   generateWorld, bakeIslandMap, siteSearch (rect sums, route to trail)
        entities/           # player.ts (plain mutable player, feet hitbox)
        systems/            # controls (bindings, intent), movement (collision), animation
        game/               # gameState.ts: createGameState, stepGame, advanceGame;
                            #   mapTravel.ts: doors between maps
      render/               # GameCanvas, Tilemap (+ tileLayers, tilemapGeometry), spriteMaterial,
                            #   WorldObjects (+ objectSprites, objectSpriteKeys), worldSpace,
                            #   spriteCatalog, spriteGeometry, GameLoop, PlayerSprite,
                            #   FollowCamera, useKeyboardInput
      assets/               # palette (ramps), paint helpers, foliage (clump shading),
                            #   paintTiles/Objects/Trees/Structures/Cabin/Cliff/Props/
                            #   Deadwood, explorerParts/farmerParts/... (one file per character) +
                            #   characterBodies (builds) + sideLegs + playerFrames (strips),
                            #   paintLetters + characterColours, paintPlayer, islandSprites, chillTune (the music, as data)
      # render also: CharacterSprite (player + villagers), VillagerSprites, InteractPrompt,
      #   DayNightLighting, StudioMarker; assets also: paintHouses (+ paintHouseParts, and
      #   paintHouseTouches: wall shading, doors, curtains, doorstep things; paintHouseShapes:
      #   dormer, stovepipe, gable, hayloft, awning; roofing: tiles, slates, shakes; masonry: stone
      #   walls, brick, chimneys; paintThatch; paintOpenDoors: the front doors ajar and open; paintDoorstepSeasons: wreaths and
      #   pumpkins, drawn by render/DoorstepSeasons), paintLights, paintUi,
      #   paintInterior (floor, walls, doormat), paintFurniture, paintHearths,
      #   paintBookcases, paintStudio, paintStudioFurniture, roomTones (their shared colours); core/world/interiors.ts (rooms: cottage, studio, bakery, inn, tea house, post office, farmhouse, the family's house, the windmill, Poppy and Nell's, Bram's cabin, upstairs at the inn)
      ui/                   # ControlsHint (fades after first walk), DebugOverlay (F3, top-right),
                            #   DayNightToggle, MusicToggle, AccessibilityMenu (reduce
                            #   motion, text size; accessibilityStorage remembers them),
                            #   DialogBox (messages), ScreenFade (door transitions),
                            #   ZoomButtons (phones), ResumeView (+ ResumeButton), DevSeedBadge,
                            #   FishJournalView (+ FishJournalButton, J; pages Fish, Shore,
                            #   Moments, Friends; ←/→ turn), MomentNote (a new moment),
                            #   FriendNote (a new friend), FavourNote (what you carry, to whom),
                            #   PostcardView (+ PostcardButton, P; postcardPainter frames it,
                            #   clockFace: the clock's time and season marks, shared),
                            #   WorldErrorPanel,
                            #   IslandSwitcher (dice / R / Home, fades then asks the page),
                            #   StudioVisitMemory (remembers the first studio visit),
                            #   PortfolioPanel + PortfolioPageView + PortfolioShot (the portfolio card)
tests/                      # Cross-cutting tests (architecture rules)
scripts/
  bake-island-map.mjs       # npm run bake:island [-- seed]: generator -> data/island.map.json
  island-overview.mjs       # npm run overview:island -- out.png [first] [count]: seed contact sheet
  browser-check.mjs         # Dev-only headless Chrome check (keys, screenshot, FPS, console)
```

## Data flow

```mermaid
flowchart LR
  subgraph Authoring["Authoring (dev time)"]
    Seed["seed"] --> Gen["core/generation<br/>generateWorld"]
    Gen --> Bake["bakeIslandMap<br/>(npm run bake:island)"]
    Bake --> File["data/island.map.json<br/>(committed, hand-editable)"]
  end
  File --> Parse["core/world<br/>parseMapFile"]
  Parse -- "World (plain data)" --> Game["IslandGame"]
  SeedUrl["?seed= (R, dice)"] -.-> Gen2["generateWorld (live)"] -.-> Game
  Game --> Render["render/*<br/>GameCanvas"]
  Game --> UI["ui/*<br/>controls hint, F3 overlay, notices"]
  Input["keyboard input"] --> Loop["fixed-timestep loop<br/>core/game + core/systems"]
  Game --> Loop
  Loop --> Entities["player<br/>plain mutable object"]
  Entities --> Render
  Loop -- "first walk (once)" --> Store["state.ts (zustand)"]
  Store --> UI
  Entities -- "sampled 4×/s while F3 is open" --> UI
```

## The world is a baked map file

- The live island is **not generated at runtime**. `data/island.map.json` is produced once by
  the generator (`npm run bake:island`), committed, and loaded by `loadBakedIsland()`.
  Changing generation code never moves anything in the live world; only re-baking or editing
  the file does. `bakedIsland.test.ts` guarantees the committed file passes every invariant.
- **Format (version 1):** header (`chunkSize`, `widthChunks`, `heightChunks`, `spawn`,
  `source` seed info) + `chunks[]`. Each chunk has chunk coordinates `x`/`y`, `rows` (one
  string per tile row, one character per tile — `mapChar` in the tile registry) and
  `objects` as `[kind, localX, localY]`. Written one row/object per line for readable diffs.
- **Tile characters:** `~` deep sea, `-` shallow sea, `.` sand, `,` grass, `L` lake water,
  `l` lake shallows, `=` path, `#` dock.
- `parseMapFile` checks everything (version, sizes, known tiles/objects, overlaps, exactly
  one cabin, spawn in bounds) and throws `MapFileError` with a precise message, which the UI
  shows in `WorldErrorPanel`.

## World data

- `World` is plain data: `terrain: Uint8Array` (TileId per tile), `objects: WorldObject[]`
  (kind + top-left tile), `occupancy: Int32Array` (object id per tile or `NO_OBJECT`),
  `blocked: Uint8Array` (collision mask), `cabin`, `spawn`, `seed`, `generationSeed`.
- Grids are row-major (`index = y * width + x`) with **y growing downwards**. Render code
  flips y when converting to Three.js coordinates (y up).
- Rules about tiles and objects come from the registries (`isWalkableTile`, `waterBody`,
  `blocksMovement`, `footprint`, `door`), never from comparing ids in logic.

## Generation pipeline (authoring tool)

`shapeIsland → assignTerrain → carveLake → placeCabin → placeDock → layPaths → decorateCabin →
scatterRocks → scatterTrees → placeLedges → placeVillage → placeStudio → placeSignposts → scatterDeadwood → scatterFlowers →
(… the later places, see below …) → carveStream → … → placeInn → layDoorPaths → dressGardens → chooseSpawn →
validate`

| Step               | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `shapeIsland`      | Elevation = fractal noise blended with a radial gradient (`radialWeight`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `assignTerrain`    | Thresholds → deep/shallow sea, sand, grass; deep-sea edge band; keep the largest landmass; fill water not connected to the edge                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `carveLake`        | Noise-bent blob where the coast distance leaves room for lake + shore + gap; 8-way shallows rim and sand shore                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `placeCabin`       | Site where footprint + margin + front clearance are grass, away from water, preferably near the lake (or nearest the `cabin.anchor` authoring hint); reserves the area                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `placeDock`        | Straight dock from a lake-shore sand tile into open water, on the side closest to the cabin door                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `layPaths`         | A* trails from the door to the dock and to beaches (closest, then farthest), noise-perturbed costs so they wind, existing trail is cheap so trails merge; trail tiles reserved                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `decorateCabin`    | Fence around the cabin's front yard (trail tiles left open = gate), a mailbox beside the door, and props (bush, flower pot, barrel, sign, stepping stones, wood pile) on free grass inside the reserved area                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `scatterRocks`     | Rock outcrops from cluster noise plus lone rocks, on free grass/sand                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `scatterTrees`     | Dense canopy (big trees on a staggered 2-tile grid) where forest cores meet a "dense" character noise; loose big/small mix elsewhere in forests; rare meadow trees and bushes; crowns never overhang reserved tiles                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `placeLedges`      | Rocky ledges (`Cliff` terrain) in noise-picked runs on south-facing sea coasts: grass above, sea-connected beach below, grass/sand beside, away from trails; runs that would cut a beach off from the door are dropped                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `placeVillage`     | An open village (`generation/villagePlan.ts`: random size and notched outline, recorded as the area villagers and animals keep to; 3 houses spread out, each lot holding its roof rows, garden and path row) at the best clear spot near the cottage; a 3×3 paved plaza (with a free ring if possible) nearest the doors; picket-fenced front gardens with a gap at the door; door paths to the plaza and a path on to the nearest trail; plaza furnishings (string lights, well, market stall, benches) and lamps, barrels, a haystack and stumps, never blocking a door; records `village` (interior spans + entrance, stored as `gate`)                                                                       |
| `placeStudio`      | The Developer's Studio (7×4) at the spot nearest `studio.preferredDistanceTiles` from the cottage door: building on free grass, margin and two rows in front free grass or trail, fewest objects cleared; a path from its door to the nearest trail (`generation/siteSearch.ts`, shared with the village; trails keep off tiles next to a ledge)                                                                                                                                                                                                                                                                                                                                                                 |
| `placeSignposts`   | A signpost beside the trail where it leaves the village (around the tile just outside the entrance, never on the trail); its text is worked out at runtime from the landmarks                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `scatterDeadwood`  | Sparse stumps (block) and fallen branches (flat) on free grass with enough trees nearby, outside reserved areas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `scatterFlowers`   | Patch noise → flower patches (colour from a colour noise), scattered flowers, grass tufts                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `carveStream`      | A brook (`generation/streamRoute.ts`): from a lake tile straight inland, turning at most once, to a spring (2×1) across the last stretch's end; grass or beach, a tile clear of anything built, away from the sea, the dock, the cabin yard and the village; crossing exactly one straight trail square on (the footbridge). Best by trees round the spring, fewest things felled, short, out in the open; trees hiding the spring or the bridge are felled, and a nook only reachable across the water gets a tree felled to open it. The first route that keeps every check passing wins; none fits, no brook. Laid last, so nothing else moves                                                                |
| `placeLighthouse`  | The lighthouse (3×2, `generation/lighthouseSpots.ts`) on the shore: sand (then grass), the door onto ground already reachable, nothing built under it or in the 4 rows its tower rises over; best by sea all round and right behind, sand, few things cleared, near a trail. On every island: the search loosens (grass, then closer to the busy places) until a spot keeps every check passing. A trail is laid from its door to the nearest one (`lighthouse.trailTiles`, keeping off tiles beside a ledge). Placed last, so nothing else moves                                                                                                                                                                |
| `placeNoticeBoard` | The village notice board (2×1) on grass villagers walk on, near the well but not before or behind it, off the market queue, its front on a path if it can be and read from where people walk; two clear tiles all round preferred (one if need be: nothing standing right round it, not even a washing line). Then anywhere in the village, then outside the gate. Kept only if no validation check gets worse                                                                                                                                                                                                                                                                                                   |
| `placeWindmill`    | Old Tom's windmill (3×2, a door) beside the farmyard (farmhouse, hen house, run gate: `windmill.farmCost` per tile), high ground preferred, through `buildingSite.placeBuilding` with the brook spared (`isBrookPart`). Kept only if no validation check gets worse                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `placeTeaHouse`    | The village tea house (5×3, a door) with its terrace out front (`TEA_HOUSE_TERRACE`: two `tea_table`s, a `tea_stool_right`/`_left` either side of each), within `village.teaHouseReachTiles` of the village (`placeBuilding` with `withinReach`: no site that near, no tea house), the brook spared. Kept only if no validation check gets worse                                                                                                                                                                                                                                                                                                                                                                 |
| `placeFlowerArch`  | The flower arch (`arch_left`, `arch_top`, `arch_right`: solid sides, a top you walk under) over the path from the cottage, as near the village's entrance as it fits, where the path runs straight up the screen (`villageWay.ts`: `wayFromCottage`, `pathsNearGate`, at most `village.archReachTiles` steps). Nature makes way, nothing built stands behind it; no such spot, no arch. Art `assets/paintFlowerArch.ts`, its seasons by exact colours in `seasonTurns.ts`                                                                                                                                                                                                                                        |
| `layVillageSquare` | The village square: path tiles grown round the well into a rounded 9×5 patch (`core/world/square.ts`: its place follows from the well and the string lights, so the map format is unchanged), round houses' lots and only inside the village; then flower beds (`flower_bed`, 2×1) in pairs and `big_pot`s round its edge (`village.squareBeds`, `squarePots`), each kept only if `routinePlaces` stays as good (market queue, dance floor, poles), off the paths coming in, nobody cut off. No randomness. Drawn by `Tilemap`: `squarePavingOf` gives each tile its piece of the rings (`assets/paintSquare.ts`), a kerb towards sandy paths; beds `assets/paintFlowerBeds.ts`; seasons `assets/seasonTurns.ts` |
| `plantBlossomLane` | The blossom lane: cherry trees (`tree_blossom`) two tiles either side of the way from the cottage to the village's entrance and on to the well (`villageWay.ts`: `wayFromCottage`, `wayToWell`), in pairs every three tiles where the path runs straight, so a crown never hides the path; wild growth makes way, nothing built does. At most `village.laneMostTrees`; with room for fewer than `laneLeastTrees` there is none. No randomness. Art `assets/paintBlossomTree.ts`, its seasons by exact colours in `seasonTurns.ts`; `render/BlossomFall` + `petalFall.ts` drop the petals                                                                                                                         |
| `plantOrchard`     | Old Tom's orchard: five apple trees (`tree_apple`) in two rows and three beehives (`beehive`) in a 9×8 plot (or three and two in a 6×8 one), either way round, on grass off the paths, the village and the doorsteps. The site nearest the farmyard that fells the fewest wild trees (`orchard.farmCost`), at most `orchard.farmReachTiles` away, nobody cut off; none if no plot fits. No randomness. Art `assets/paintOrchard.ts`, its seasons in `seasonTurns.ts`.                                                                                                                                                                                                                                            |
| `layDoorPaths`     | A path to every door that has none: the easiest way (A*) from the tile before it to the nearest path, wandering a little (`paths.doorMeanderStrength`), round crowns of planted trees, not behind wild ones if it can help it, never beside a ledge; only flowers and tufts make way, nothing else moves. Last of all, so it never changes where anything stands.                                                                                                                                                                                                                                                                                                                                                |
| `dressGardens`     | Flowers along the front walls, hedges down the sides of the houses (round the front corner where there is no fence), and a thing beside each (`OUTSIDE`). No randomness; each is kept only if nobody's places, the kids' field, the ways or validation change (`villagePlaces.ts`) (D110)                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `chooseSpawn`      | Tile in front of the cabin door if walkable                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `validate`         | `validateMap` (works on generation contexts and loaded maps): deep-sea borders, land share, one lake not touching the sea, a dock, cabin on land, door + every trail/dock tile reachable from spawn, enough reachable land, every house door reachable, every beach below a ledge reachable                                                                                                                                                                                                                                                                                                                                                                                                                      |

- Each step is a pure `(context) => context` function; it copies the arrays it changes.
- Each step draws from its own RNG stream, `createRng(deriveSeed(seed, stepName))`.
- `generateWorld` retries with `deriveSeed(seed, 'retry-N')` up to `generation.maxAttempts` (30: about
  half of all attempts pass, and a sweep of 300 seeds needed at most 12, so a shared link never fails).

## Game loop

```mermaid
flowchart LR
  Keys["window keydown/keyup<br/>render/useKeyboardInput"] --> Input["InputState<br/>(shared/engine/input)"]
  Frame["useFrame (GameLoop, priority −2)"] --> Clock["advanceClock<br/>fixed 1/60 s steps"]
  Clock --> Step["stepGame"]
  Input --> Step
  Step --> Intent["readMovementIntent"] --> Move["movePlayer<br/>collision + sliding"] --> Anim["updatePlayerAnimation"]
  Move --> Player["Player (mutable)"]
  Player --> Sprite["PlayerSprite<br/>interpolated, depth by feet"]
  Player --> Cam["FollowCamera (priority −1)"]
```

- `GameCanvas` creates one `GameState` per world (`createGameState`): world, player, input,
  fixed-step clock, interpolation factor. It is a plain mutable object, never React state.
- Each rendered frame, `GameLoop` calls `advanceGame(state, delta)`, which runs the owed
  fixed steps (`stepGame`: read intent → face → `movePlayer` → `updatePlayerAnimation`) and
  stores the interpolation factor. Then `FollowCamera` eases towards the interpolated player
  position, and `PlayerSprite` draws it (pixel-snapped, facing strip, walk frame,
  `standingSpriteZ(feet)`).
- **Controls:** WASD/arrows walk in 4 directions: only the most recently pressed key that is
  still held moves (and faces) the player; releasing it falls back to the previous held key,
  and opposite keys don't cancel (D40). Shift runs, Space interacts, +/− zoom, F3 debug overlay, M mutes the music.
  Losing window focus releases all keys.
- **Collision:** a 10×6 px feet hitbox against `world.blocked`; X and Y move separately
  (wall sliding), stop flush at tile edges, and nudge around corners clipped by ≤ 5 px.
- Only UI-relevant values go into zustand: `isDebugOverlayVisible` (F3),
  `hasStartedWalking` (set once by `GameLoop`; the controls hint fades), `isMusicMuted` and
  `dialog` (the open page as the box shows it, mirrored from `GameState.dialog` by `GameLoop` through
  `render/dialogView.ts`, only when it changes).
- **Day/night:** `GameState.timeOfDay` (0 = midnight, 0.5 = noon) advances every step
  (`dayNight.dayLengthSeconds`, 8 min; starts 0.33). `core/systems/dayNight.ts` turns time and
  mode (`auto` / `day` / `night`, a zustand UI flag set by `ui/DayNightToggle`) into a `Lighting`
  (tint + lights). `render/DayNightLighting` eases towards it each frame and writes shared
  uniforms (`render/lighting.ts`: `uTint`, `uLightsOn`) that every world material multiplies by,
  and tints the background. Buildings get a `<key>_lights` overlay (warm glass pixels, made by
  `assets/paintLights.ts`) drawn with `createLightsMaterial`: hard alpha, untinted, only while
  lights are on. The UI-layer arrow and dialog are not tinted.
- **Lamplight (D109):** `render/nightLight.ts`. Every lamp, window and fire is a `LightSource` (place, reach, strength) in
  `LightingUniforms.sources`, added with `useLightSources` and moved or dimmed each frame with `shine` / `putOut`. Once a
  frame `render/LightMap.tsx` draws them all, added up, into one small picture of the island (a dot per 4 px; nothing by
  day), and every world material looks up the light where it draws: `LAMP_SHADER`'s `lampTint(vWorld)` instead of the plain
  `uTint` (`lampTintOnGround`, in dithered steps, for the ground). So lamps light walls, trees and people too.
  The map's own lights are in `render/stillLights.ts` (pure: where, how far, and whether lit now: lamps one by one at dusk,
  houses till bedtime, the inn and bakery while open), lit by `render/VillageLights`; the rest shine from whoever draws them
  (campfire, villagers' and lake lanterns, the owl's, the cocoa stand, the festival's strings, pumpkins, sparklers and tree).
  Rooms and `DAYLIGHT` materials read `NO_LIGHT`.
- **Villagers:** `GameState.villagers` (one per village house, spawned at its door, `look` =
  one of the characters in `assets/villagerParts.ts`) are `Player`-shaped, so they reuse `movePlayer`, the animation and
  `CharacterSprite`. `core/systems/wander.ts` rests, picks a random free tile in
  `wanderTiles(world)` (the recorded village area minus the strips behind houses) and follows an A* route restricted to that area (so villagers never
  leave the village), one axis at a time; a seeded `wanderRng` keeps sessions reproducible.
  Villagers keep out of each other's way: routes avoid tiles other villagers stand on or step
  onto next, no two head for the same tile, and a villager that still bumps into another plans
  a detour (or pauses briefly, keeping its goal). Only the player makes them wait.
  Villagers and the player block each other (`bumpsInto`, feet hitboxes). Talking (Space) makes
  the villager stop and face the player until the message closes. What they say comes from
  `core/content/guidance.ts` (a few conversations per character, taking turns via
  `timesTalked`), with `{studio}` filled in by `core/systems/guidance.ts` as the compass
  direction from the villager to the studio (`core/systems/compass.ts`).
- **Village life (D64):** `core/systems/animals.ts` moves the chicken run's birds (two hens, a
  rooster, two chicks; see "Chicken run") and a cat in the village (pick a near open tile, walk
  straight, rest; never solid); `render/AnimalSprites` draws them (side, front and back strips,
  the side view mirrored when facing right). `render/ChimneySmoke` floats puffs
  from every chimney (positions from the cottage-style specs). The fireplace flickers
  (`FIRE_FRAME_COUNT`, its own material pair in `WorldObjects`).
- **Old Tom (the rancher):** the farmhouse (`farmhouse`, a building outside the village, so not
  one of `VILLAGE_HOUSE_KINDS`) is placed with the chicken run as one farm (`FARM_LAYOUTS` in
  `buildChickenCoop.ts`: each run shape with the house to its right or left). `createVillagers`
  adds him when there is a farmhouse (`RANCHER_LOOK`, role `rancher`, his door the farmhouse's).
  `routinePlaces.farm` (`FarmSpots`: the gate, beside the trough, the dish and the hen house,
  the fence, the stall front) and his activities (`coopOpen`, `feed`, `refill`, `eggs`, `watch`,
  `eggRun`, `coopClose`) in `villagerDay.rancher`; rain only calls off his gathering.
  `ChoreProps`: scoop, bucket, egg basket. `core/systems/farm.ts` (`FarmState` in `GameState.farm`)
  follows his chores: the hen house opens when he comes in the morning (the birds stay in until
  then: `updateAnimal`'s `shut`) and shuts once every bird is in; feeding leaves grain
  (`grainSeconds`, `render/FarmGrain`) that sends the birds to the trough (`feeding`); the eggs wait
  until he collects them, then the stall has them (`livePages`: the hen house, the stall).
- **Village day (D68):** `core/systems/routine.ts` (roles, `activityAt`, `routinePlaces`:
  stall, well, dock end, plaza bench, gathering spots; `updateRoutine` before `updateVillager`),
  errand routes via `planErrandRoute` in `wander.ts`, benches via `seat.ts`; greetings in
  `content/guidance.ts` + `villagerGreeting`; props drawn by `render/ChoreProps`; steam over the stall's loaves by
  `render/BreadSteam`. The keeper's doorstep tool follows the season (`core/systems/doorstepChore.ts`,
  `doorstepToolNow`; art `assets/paintSeasonTools.ts`): `ChoreProps` swaps the broom for the can, rake or
  shovel and leaves the day's heap by her door; `villagerGreeting` takes the tool. After hello,
  `core/systems/gossip.ts` (`villageNews`, `gossipFor`, pure; words in `content/gossip.ts`) adds a page
  of the day's news from the notice board's facts. What you've been doing comes first:
  `core/systems/noticing.ts` keeps your latest `Deed` of each kind (`GameState.deeds`: fish, find, moment,
  bun, slept in, away; each noted where it happens) and `noticedDeed` picks the one a villager brings up, once
  each and only from the first few (`mentionedBy`; words in `content/noticing.ts`, config `noticing`).
  `PlaceMemory.savedAt` and `recallAbsence` tell how long you were away. Strollers sometimes read the board
  (`ReadingSpot` in `wander.ts`, from `readingSpot` in `gameState`; config `noticeBoard.read*`).
  Washing lines come from the last generation step, `hangLaundry` (after the
  flowers, so earlier placements never change).
- **Washing lines:** `core/systems/laundry.ts`: `laundryOut` (by day, not raining, dry again after
  a shower), `laundryLines` (each line's stage 0/1/2 and where to stand), `laundryJob`,
  `workOnLaundry` (a piece every `laundry.pieceSeconds`). `gameState` hands the keeper the next
  line as an errand (`updateRoutine(..., laundry)`: activity `laundry`, hurrying in the rain), works
  on it once he is there, and sets `carrying` (the basket) after taking washing in; while he is
  home for the night the lines just match. `render/Laundry` draws the washing over each line (full
  or half, swaying unless it rains; the line itself is the posts and rope); `ChoreProps` the basket.
- **Hot spring:** `generation/steps/placeHotSpring.ts` (after the coop, before the spawn: quiet
  open grass away from the village and houses, among trees, near a trail; a clear walkable ring;
  validation requires it and a reachable side). The pool (`hot_spring`, 4×3, `ground` so it lies
  flat, but solid) is a `sit` seat with `soak`: `seat.ts` puts the sitter on one of two seats in
  the water (`sitting.soaking`, never two on one seat). `render/HotSpring` draws the pool's near
  half (`hot_spring_front`, everything below the water line) at the pool's bottom depth, so it
  hides a soaker from the chest down (`CharacterSprite` lifts soakers by `SOAK_LIFT_PX`), plus
  ripple rings and blended steam (`mist_steam_*`, one mist material per puff; thickness from
  `render/springSteam.ts`). The night owl soaks there late in the afternoon (`soak` activity).
  Sound: the `spring` layer (lapping bed + bubbles) by distance.
- **Chicken run:** `generation/steps/buildChickenCoop.ts` places an L-shaped pen (`RUN_LAYOUTS`:
  the L and its mirror; the hen house always top-left inside) with a `fence_gate`, the hen house,
  a `feed_trough`, a `water_dish` and a `straw_patch`. It scores every spot by the walk from the
  bakery plus what it would clear (nature under the run and its walkway makes way: a glade; built
  things never), prefers spots touching the village, keeps `chickenCoopHomesGapTiles` from the
  cottage and the workspace, checks the gate is reachable and nobody is cut off
  (`quietSpots.staysConnected`); `validateGeneration` requires it. `chickenRun` (animals) walks the
  inside of the fence from the hen house door, so any shape works.
  `core/systems/animals.ts`: hens, a rooster and chicks (`isPoultry`); chicks keep
  `followOffset` from their mother (`follows`) and go to bed a little earlier; hens and the rooster
  take `chores` (beside the trough and dish, `choreChance`) and face them; a bird whose rain spot
  is taken picks another free one, and settled birds are always gone round. Birds standing in a clump go by
  bodies, not tiles, and sidle round each other, so a flock that huddled in the rain can part again.
  `core/systems/rooster.ts`: `crowTimes`; `render/RoosterCrow` floats notes, `ui/AmbientSound`
  plays `crow` (layer `rooster`, by distance to the hen house). The hen house says what the hens
  are up to (`livePages`, `HEN_HOUSE_LINES`). Rabbits never hop into the tile another is landing on.
- **Pasture:** `generation/steps/placePasture.ts` (right after the farm) fences an 8×6 field
  (`PASTURE_ROWS`) with a `fence_gate`, a `field_shelter` and a `pasture_trough`, beside the run or
  farmhouse if there is room (`NEAR_FARM_TILES`), keeping `pastureHomesGapTiles` from the cottage and
  the workspace; nature makes way (`quietSpots.clearsForGlade`), built things never.
  `validateGeneration` requires it where there is a farmhouse. The cow, sheep and llama are
  `isGrazer` animals in `core/systems/animals.ts`: `pastureField` finds their ground, the spots before
  the shelter (rain, night: they step right into the middle and go round each other) and the trough;
  `den` is null, so they sleep in view. `assets/paintGrazers.ts` draws them (one canvas size per
  animal for all views). Looking at one is an `animal` interact target (`interaction.animalReachPx`,
  `ANIMAL_LINES`).
- **Pasture chores:** `core/systems/pastureChores.ts`: `pastureSpots` (worked out from the shelter),
  `PastureState` (`GameState.pasture`: hay left, gate open), `callFor` (the cow to milking, the llama to
  brushing, all to the hay, and anyone in the way makes way) → `updateAnimal`'s `called`. The
  `pasture_gate` is solid for everyone; Old Tom alone walks `GameState.ranchersIsland` (the same world
  with the gate open) and has the gate in his `roam`. `render/Pasture` draws the gate, the fresh hay, and the shelter's floor and roof (`shelter_front`, at the
  front posts' depth, so whoever stands before the back wall is under it);
  `ChoreProps` the armful of hay, stool, pail and brush (shown, and he sits with
  `seat.sitHere`, only while `pasture.tending`: the animal is in its place). In the rain
  `choreErrand` moves milking and brushing to the shelter, in front of where the animal stands.
- **The night owl:** a young angler (`assets/anglerParts.ts`, look 1). `ChoreProps` puts a tackle box
  behind him while he fishes; `render/OwlLantern` lights a lantern at his feet on the plaza bench
  after dark (sprite in the untinted `DAYLIGHT` material, and a light source).
- **Lanterns after dark:** `core/systems/lantern.ts` (`carriesLantern`, pure): out walking or standing
  about once the lights are on (not at an errand, sitting, or with the washing). `render/VillagerLanterns`
  hangs `chore_hand_lantern` (`assets/paintHandLantern.ts`) at the hand on the side they face, swinging
  as they walk, each a light source of its own.
- **The kite:** the kid's `'kite'` play mode (`core/systems/playmates.ts`; `core/systems/kite.ts`:
  `kiteWeather`, `riseKite`; config `playmates.kite`): on dry afternoons a break may go to it; the kid
  stands holding the string up (the throw pose), facing the kite's side, and strolls the field now and
  then; the kite comes down when the time is up or the weather turns. `render/KiteFlying` draws the kite
  (`assets/paintKite.ts`, its tail waving) drifting with the breeze and the string a pixel at a time
  along a sagging curve.
- **Umbrellas:** `core/systems/umbrella.ts` (`carriesUmbrella`, pure): the keeper, the owl, the baker and
  the visitor open one out in the rain or snow (not indoors, sitting, carrying, sheltering, or at a chore
  that needs both hands). `render/VillagerUmbrellas` holds `umbrella_<colour>_<view>`
  (`assets/paintUmbrella.ts`: four colours, front, back and side) over the head, the shaft at the hand.
- **The puppy greets the postman:** `updatePlaymates` takes the postman's spot while he stands at a
  letterbox or the cottage mailbox (`postmanStopped` in `gameState.ts`); a calm puppy in range runs over
  (`greeting: 'postman'`), follows him a little, and he smiles (`greetedPostman`). Config
  `playmates.postman*`.
- **A visitor off the boat:** the `visitor` role (look `VISITOR_LOOK`, `assets/visitorParts.ts`).
  `core/systems/visitor.ts`: `visitorDay` (every few boat days), `boatToday` (the morning boat plus an
  evening one that takes them home), `visitorPlan` (the landing beyond the dock, `boatPlaces.landing`, and
  the sights: the notice board, the studio, the windmill, the lighthouse, the well, the plaza bench,
  nearest first) and `visitorErrand` (the `assigned` errand: go to a sight, look a while, on to the next;
  back to the landing at `leave`). `GameState.visitorPlan`/`visitorTour`; `boardTheBoat` hides them once
  the evening boat is moored. Away days get a schedule of only `leave` (hidden at the landing).
  `boatNow` (also for `render/BoatAtDock`) is the boat with the evening run on visitor days.
- **The kid's friend:** `Playmates.friend` (null without a second house, or config `playmates.friend` off).
  `core/systems/playTeam.ts` has what the games share, `playFriend.ts` joins in with the kid's modes,
  `playGames.ts` moves both children in `'tag'` and `'hide'` (hiding places: walkable ground right behind
  the trees near the field), `playShore.ts` in `'boat'` (the run to the dock; its spots keep off
  everybody's places there). `settlePlay` finds the places once the errand spots are known. Playmates keep
  off each other's tiles (`Mate.avoid`); one who just stands in another's way steps aside (`makeWay`), and
  on the way home they step past whoever sits in the only way in (`stepHome`: the cat likes the kid's
  doorstep in the rain). Drawn by `render/KidSprite` (both children); art `assets/kidFriendParts.ts`
  (a `KidLook` for `paintKid`).
- **The travelling merchant:** the `merchant` role (look `MERCHANT_LOOK`, `assets/merchantParts.ts`).
  `core/systems/merchant.ts`: `merchantDay` (one boat day a season, not winter, rather one without the
  visitor; the boat then sails in the evening too), `merchantStall` (open ground near the well, off
  everyone's errands, planned after the picnic so it never moves it) and `browseErrand` (whoever of
  the `guests` is free goes to look, two at most; activity `'browse'`, the merchant's own is
  `'trade'`). `core/game/merchantStall.ts` (`GameState.merchant`): the stall goes up in stages once the
  merchant is behind the counter, and only then blocks its tiles and can be looked at (`InteractTarget`
  `'wares'`). `render/MerchantStall` draws it and the pack on the merchant's back; art
  `assets/paintMerchant.ts`, words `content/merchant.ts`. Config `merchant`, `villagerDay.merchant`.
- **Bench birds:** `core/systems/benchPlace.ts` (`benchPlace`: the bench you sit on, the ground in
  front, the free seat spots) and `core/systems/benchBirds.ts` (`updateBenchBirds`: sparrows fly in
  after a while, hop, peck, sometimes hop up onto the seat, and fly off when you stand up).
  `render/BenchBirds` draws them with the little birds' frames. Config `benchBirds`.
- **A lively square in the morning (D118):** the schedules meet at the well from about 7 to 10 AM: `mingle` stands them round it
  (`routinePlaces.mingle`: the evening's places that are in nobody's way by day, nor under the merchant's stall) and they chat;
  whoever waits at the stall, the well or with the eggs has a word too (`TALKATIVE_ERRANDS`). `core/systems/settleIn.ts` puts
  everyone at that errand when a visit begins on a dry morning, so the market is under way at once. The postman has the stall on
  his round (`stallSpots`). Two walkers who keep going round each other pass straight by after three tries (`detours`, `wander.ts`), and nobody goes a
  long way round for somebody who will soon move on: they wait (`soonGone`).
- **The neighbours (D119):** the kid's parents, the grandmother, the gardener and the tea house's host. `core/game/neighbours.ts`:
  who lives where (`neighbourHomes`), who they are (`createNeighbours`, after everyone else) and their place of an evening
  (`placeForTheEvening`). `core/systems/neighbourPlaces.ts`: where each works (`tend`, `mend`, `posy`, `serve`: rounds; `mind`,
  `knit`, `ducks`: a place each), by distance on foot (`walkingSteps`); `neighbourRounds.ts` (`GameState.rounds`) takes them from stop
  to stop. `elbowRoom.ts` (`leavesAWay`) and `eveningSpots.ts` keep them out of everybody's way. Art: `assets/motherParts.ts`,
  `fatherParts.ts`, `grandmotherParts.ts`, `gardenerParts.ts`, `teaHostParts.ts`; the hammer, knitting and posy
  (`paintNeighbourProps.ts`) are drawn by `render/NeighbourProps`.
- **People who know each other (D120):** `core/systems/villagerSocial.ts`: a hello in passing (`greetInPassing`), a word on the way
  (`stopForAWord`: only where `roomToStop` says so, `gameState.ts`; `wander.ts` `takeLastSteps` walks them to the middle of a tile
  first), over the fence (`CHATTY_CHORES`) or the stall's counter. `core/systems/friends.ts` (`GameState.calls`): the `call` activity,
  dropping in on somebody who will be at work long enough. `core/systems/overhearing.ts` (`GameState.overhearing`): which conversation
  (`core/content/chatter.ts`) the chat nearest you turns into, line by line; `render/OverheardWords` shows it as a DOM bubble over the
  speaker (`overheardPlace.ts`, `overheardWords.css`).
- **Homes that are lived in (D124):** `core/systems/doorways.ts` (`GameState.doorways`, stepped by `core/game/homeDoors.ts`) watches who goes
  out of sight and comes back (`hidden`, `indoorsAt`), so no routine has to say so: which doors stand open, who is stepping through, how many
  are at home behind each (`atHome`). A door is known by the tile before it. Nobody comes out while you stand on the doorstep. Art:
  `assets/paintOpenDoors.ts` (`FRONT_DOORS`: one entry per house; the door ajar and open, and its glow after dark). `render/HomeDoors` draws the
  open door over the house and whoever steps through, cut to the doorway (`doorFigure.ts`); meanwhile their own sprite is hidden.
  `render/WindowShadows` (`windowShadow.ts`) has as many shadows behind a house's lit windows as people at home, `ChimneySmoke` smokes by
  who is in, and `homeLit` (`villageNight.ts`) is the one place that says whether a home's windows are lit.
- **You belong here (D125):** `core/content/favours.ts` (who asks, for whom, what, the words) and `core/systems/favours.ts`
  (`GameState.favours`, pure): the day's favours, the one you've taken on, and the friendships, which are counted from `done`
  rather than kept. `core/game/favourRound.ts` is the round itself (asking, fetching, handing over, knocking), `favourNote.ts` the
  marks and where somebody is right now. `findInteractTarget` runs every step, so the talk functions are pure and
  `afterFavourTalk` acts once the dialog opens. Words of friends: `content/neighbourly.ts`; the journal's page:
  `core/systems/friendsJournal.ts`. Drawn by `render/FavourInHands` and `VillagerBubbles` (kinds `'ask'`, `'parcel'`), art
  `assets/paintFavourItems.ts`. Saved by `rememberFavours`/`recallFavours`. **Finding them:** `core/game/favourWay.ts` says
  where to go now (a person, a door or tree, the dock, out of the room), `favourWalk.ts` walks there (`favours.walk`, set by
  `walkForFavour` from the note, which is a button), `content/whereabouts.ts` has the words. `render/FavourPointer` is the
  marker, a DOM element moved each frame; `edgePlace.ts` keeps it clear of the clock and the buttons.
- **Market morning:** `core/systems/market.ts`: `marketSpots` (`routinePlaces.market`: the counter and the
  line behind it), `MarketState` (`GameState.market`: the queue, who is served today, their way home),
  `updateMarket` (before the routine: the line, serving) and `marketErrand` (handed to `updateRoutine` as
  its `assigned` errand). `Villager.groceries` draws the bread basket (`ChoreProps`).
- **The boat:** `core/systems/boat.ts`: `boatPlaces` (from the dock: where it sails in from, where it
  moors beside the end, the keeper's spot on the shore, the crates' spots, a spot for the cat; never
  the fisher's `dockWait`), `boatDay`, `boatAt` (where it is at a time), `cratesAt`, `boatVisit`
  (handed to `updateRoutine` as its `meet` errand: the keeper's `'boat'` activity, before the washing;
  `meetElse` while the player stands on her spot).
  `render/BoatAtDock` draws the boat (side view mirrored, or end on) and the crates.
- **The cat's day:** `core/systems/catDay.ts`: `catPlaces` (sunny naps in the village, the dock spot,
  beside the campfire) and `catCall`, a `Call` like Old Tom's (with an optional `pose`: napping) that
  `stepAnimals` hands the cat: a nap at midday, watching while the night owl fishes, asleep by the fire
  on campfire nights (it answers then instead of sleeping at home), and home again when it has
  wandered off. Called animals may leave their ground on the way.
- **Art notes:** the kid is drawn like the villagers (`assets/paintKid.ts`: letter rows, outlined
  by `outlined`), same size, keys and frames as before. The lumberjack is stout (`STOUT` in
  `characterBodies.ts`); his cabin roof has moss. `render/NightWater` also glints the sun off the
  sea by day (`seaGlintSpots`). Fireworks go up as a rocket with a sparkling tail
  (`FESTIVAL_KEYS.rocket`) before bursting, and the last burst frame drops glittering trails.
- **Night and after-rain visitors:** render-only: `render/NightOwl`, the owl
  (`owlTree`, there once the lamps' evening light passes 0.6; it glides in and off again, `render/owlFlight.ts`) and `render/LakeFrogs`, the frogs (`frogSpots`, out while
  `wetness` is up). By day `render/BeachCrabs` puts up to three crabs on the beach (`crabSpots`: open sand
  beside the sea, spread out), scuttling sideways along the water (`render/crabWalk.ts`, pure timing),
  none at night or in winter. Frogs and crabs never blink in or out: `render/shyAway.ts` (pure) lets them
  leave when you, a villager, a kid or a small animal comes near (`nearestScareTiles`) and come back once all have gone, the frog by a leap into the
  lake with a splash (`render/frogLeap.ts`), the crab by digging into the sand. One top-down view (a crab only
  walks sideways), turned a quarter round where the shore runs north–south.
- **Ground details:** `render/groundDetails.ts` adds overlays after `tileLayersAt`'s
  layers (clover, flowers and dry spots in grass, by
  coarse cells so they cluster). By the water (`assets/paintShore.ts`): shells and driftwood on sand, a
  starfish only beside the sea (`tile_sand_*`, so the beach's winter frost reaches them); reeds on grass or
  sand beside the lake or the brook, a clump against the side the water lies on (`reeds_<side>`; the
  Tilemap hands in the brook's tiles, which are objects); lily pads on open lake water (`lily_pad`, not on
  the shallows, which freeze). Reed beds and pads keep two tiles off the dock. `seasonColours` turns reeds
  fresh, gold and pale straw; the pads' flowers show in summer only (outside it every non-green pixel
  takes the pad's green), the pads yellowing in autumn and fading to drab olive in winter.
- **Fishing off the dock:** `core/systems/fishing.ts` (pure): `fishableWater` (from a Dock tile into
  lake water; the shallows only when not frozen), `castLine` / `stepFishing` (waiting, then a bite for
  `fishing.biteWindowSeconds`, a miss back to waiting), `chooseCatch` (weighted among what bites in this
  season by day or night, from `content/fish.ts`), `bestCatch`. `core/game/dockFishing.ts` holds
  `GameState.fishing` (the line, its own rng seeded per visit, this visit's catches, `landed` while
  the message shows, what the angler was told) and plays it: a `{ kind: 'water' }` interact target
  (`InteractionSettings.canFish`) casts; `stepGame` runs `stepLine` while a line is in (after the
  panel branch); `tapAt` strikes. The float keeps clear of the boat (`boatNear`: no cast near it; it winds the line
  in if it sails in over the float). In the rain the wait is shorter (`fishing.rainWaitFactor`).
  `render/PlayerFishing` draws the rod and float (`render/rodPose.ts`,
  shared with `ChoreProps`), the 'bite' bubble and the catch held up; `ui/AmbientSound` plays the
  plop and splash (`shared/audio/waterSounds.ts`).
- **Fishing through the ice:** while the lake is frozen, `canFish` asks `core/game/iceFishing.ts`
  (`canFishThroughIce`: standing on the ice or the dock, stopped, facing deep ice with ice beyond);
  casting stops any glide. `CatchTime.throughIce` lets `bitingNow` / `chooseCatch` include the fish
  marked `throughIce` in `content/fish.ts` (the arctic char by day, the burbot at night); the journal
  says "through the ice", and so do the angler and the notice board (`NoticeFacts.throughIce`).
  `render/PlayerFishing` draws the float in a hole in the ice (`assets/paintIceHole.ts`,
  `SEASON_GROUND_Z`).
- **The brook:** laid by `carveStream` (see the pipeline) as objects over the ground, so the map
  format is unchanged and the grass under it still turns with the seasons: `brook` (a solid tile of
  water, Space: a line about it), `brook_inlet` (over the lake's first tile), `brook_spring` (2×1, a
  pool ringed with boulders, standing) and `footbridge` (walkable, on the trail tile;
  `centredOnTile`, so its sprite reaches over the banks). The water and banks are one picture
  painted per island: `assets/brookCourse.ts` runs a winding line through the tiles (rounded corners, swelling
  and narrowing) and measures how far along and across every pixel is; `assets/paintBrook.ts` paints the bed
  and banks on it (`brookPainter.ts`; stones, ferns and steps: `brookDetails.ts`); `render/Brook` draws it at
  `BROOK_Z` (under the shadows) from a little atlas of its own, so the seasons recolour it too, with the moving
  water from `render/brookShader.ts` (`render.brook`; `PALETTE.brookDepths`, turning to the lake's tones at the
  mouth). `assets/paintStream.ts` and `paintStreamParts.ts` paint the spring's stones and the bridge, turned by
  `render/brookSpriteKeys.ts`. Winter: ice creeps in from both sides (the shader),
  the middle keeps running, the banks and moss go under snow, the bridge's planks gather it like the
  dock's. `validateStream.ts` (in `validateMap`): one unbroken line spring → lake, never on a trail
  but under the bridge (which carries one straight across), never beside the sea, never closing off
  a place you could only reach across the water. Sound: `groundAt` gives wood on the bridge;
  `brookDistances` and `ambience.brook` set the `brook` layer (`shared/audio/brookSounds.ts`: a
  rushing bed and trickles).
- **Slow moments:** `core/game/cottageLife.ts`: `goToBed` / `stepSleep` (`GameState.sleep`: fade out, the
  clock jumps to `sleep.wakeAt`, or `sleepInUntil` after a very late night, fade in; `render/GameLoop` darkens the screen meanwhile) and `makeTea` /
  `finishTea` (`GameState.cottageTea`, drawn by `render/CottageTea`). Interactions `{ sleep: true }` (the
  bed) and `{ tea: true }` (the table). `core/systems/company.ts` (`GameState.company`): sitting beside a
  sitting villager, `updateCompany` says when they speak and `companyLine` what.
- **Festival evenings:** `core/systems/festival.ts`: `festivalEvening`, `festivalPlaces` (the dance floor
  pairs, the watching seat, the poles), `festivalPartners` (set once on `Villager.festivalSpot`),
  `danceMoves` (facing and stepping by the beat; `updateRoutine` takes the festival settings),
  `festiveMusicPlays`. No afternoon tea on a festival evening (it would run into it). Dancers with
  no room on the floor, and Old Tom and the night owl where there is no bench, get free gathering spots. `eveningMusician(villagers, festival)` makes the night owl the musician.
  `render/Festival` + `render/festivalStrings.ts` draw the evening; `ui/MusicToggle` swaps in the
  festive tune.
- **Seasons:** `core/systems/seasons.ts`: `calendarSeason` (month → season, winter round
  New Year), `seasonNow` (day and time → season, the next, and its blend over the last `blendDays`).
  `GameState.seasonStart` is set by `IslandGame` from the visitor's calendar (core never reads the
  clock); `seasonOf(state)`; `skipSeason` (F4 on the dev server). `ui/GameClock` shows the season's mark.
  The look: `assets/seasonColours.ts` (per sprite key, a rule from a painted colour to the season's;
  `isSeasonal`: only grass, its edges and details, trees, bushes, tufts, flowers, and in winter the
  beach sand and shadows). `render/seasonAtlas.ts` (`createSeasonPainter`) keeps the painted colours
  of those pixels and rewrites them in the atlas in place (`SpriteAtlas.keys`), blended to the next
  season in 8 steps (blossoming trees turn leaf by leaf, never mixing colours); summer restores the painted atlas exactly. `render/SeasonColours` checks twice a
  second; indoors the shadows keep their painted colour.
  Weather: `seasonShown`, `snowsInstead` and `driftOf` (seasons.ts); `snowingSeason` and `wetGround`
  (gameState: dry in winter, so no puddles, frogs or puddle jumping). `render/Rain` draws soft swaying
  flakes in two sizes when it snows (a tint of their own, nearer white; no lake rings);
  `render/DriftingLeaves` sends petals, leaves, more autumn leaves or nothing; `ui/AmbientSound`
  hushes the rain sound; `ui/GameClock` shows a snow cloud. Footprints: deep in winter your steps
  (`Player.footfalls`) leave prints on the snowy grass (`render/footprints.ts`: `stepPrint`, `printFrame`,
  `takesPrints` in `core/world/snowGround.ts`; art `assets/paintFootprints.ts`) that fill in again, faster while it snows;
  `render/SnowFootprints` keeps a pool (always mounted, shown only on the island). Config `footprints`.
  Ice skating: `core/game/lakeSkating.ts` (`LakeIce` on `GameState.lakeIce`): the lake freezes at
  `skating.fromWinter` and thaws only with nobody on it (`updateLakeIce`); `groundUnderfoot` is the
  island with its ice to walk on (`core/systems/iceRink.ts` `iceSheet`), used by movement and `tapAt`;
  `movePlayerOver` glides out on the ice (`core/systems/skating.ts`: `glide`, `stepRhythm` for the
  push and glide frames, `Player.skate`; on a walk to a tap it slows to arrive, `walkLeftPx`). The
  rink (`iceRink`): the biggest oval well out on the ice (`core/systems/rinkOval.ts`), a bank tile, and curves on and off it
  (`core/systems/rinkPaths.ts`: evenly spaced `Line`s). Villagers: activity `'skate'` (an errand to
  the bank, `skateErrand`, `skatersToday`), then `stepRinkSkater` → `core/systems/skaters.ts`
  (`stepSkater`: in, round, out; easing, braking, waiting for a gap). Frames `skateStart`/`skateGlide`
  (`assets/skateLegs.ts`: blades). `render/SkateMarks` (`render/skateMarkWays.ts`, art
  `assets/paintSkateMarks.ts`) leaves fading marks at `SEASON_GROUND_Z`; the ducks are away and no fish leap while
  frozen; the footstep sound is a scrape (`'ice'`). Config `skating`.
  Cocoa: `core/systems/cocoaStand.ts` finds the stand's tile near `rink.entry` (open ground all round,
  off everyone's errand spots and the play field) and says who has a cup when (`cocoaGuests`,
  `cocoaErrand`, activity `'cocoa'`); `core/game/cocoaCup.ts` (`GameState.cocoa`) is the stand while the
  lake is frozen (one of `standingThings`, so solid; not a world object) and your own cup
  (`InteractTarget` `'cocoa'`; `planTap` takes such `stands`). `render/CocoaStand`, `render/CocoaCups`
  (steam: `render/steamWisps.ts`), art `assets/paintCocoa.ts`, words `content/cocoa.ts`. Config `cocoa`.
  `updateRoutine` takes skating, cocoa and the picnic as one `Outing` (activity and errand).
  Picnic: `core/systems/picnic.ts` finds the blanket's 3×3 tiles near the well (open grass, a tree close
  by, off everyone's places) and says who sits where when (`picnicErrand`, activity `'picnic'`);
  `core/game/picnicDay.ts` (`GameState.picnic`) decides the days (`picnicToday`), whether the blanket is
  out (`picnicNow`: while anyone sits on it, you too) and your joining (`InteractTarget` `'picnic'`).
  Sitting on the ground is `Sitting.onGround` (frame `PLAYER_FRAMES.sitGround`, no seat lift).
  `render/PicnicBlanket`, art `assets/paintPicnic.ts`, words in `cottage.ts` (`SITTING_TOGETHER`),
  `guidance.ts` and `gossip.ts`. Config `picnic`.
  Harvest table: `core/systems/harvest.ts` says which day (`harvestDay`: never the merchant's) and till when
  (`harvestHours`), and finds the 5×3 tiles (`harvestPlace`: bench, table, bench; seats, yours, and a stool at either end
  where people can still get round it).
  `core/game/harvestDay.ts` (`GameState.harvest`) puts it up while helpers stand at its ends (`stepHarvest`,
  `setUp` 0..1), sends everyone (`harvestErrand`, activity `'harvest'`, an `Outing`), and keeps whose dishes are
  on it. It is one of `standingThings` (the benches solid for all but the villagers) and `planTap`'s `table`;
  you join with `InteractTarget` `'harvest'`. `render/HarvestTable` draws it, the boards and the dishes (in
  arms or on it), art `assets/paintHarvest.ts` (the dishes: `harvestDishes.ts`). Config `harvest`.
  Geese: `core/systems/geese.ts` (`GameState.geese`, `updateGeese`): in autumn, by day and dry, each
  stretch of the day (`geese.slotsPerDay`) may bring a flock, chosen by a hash of the island and the
  stretch (no shared rng); it sets off out of sight to the north and flies south over the player,
  counting its calls (`calls`, `callLoudness`). `geesePlaces` lays out the V; `render/Geese` draws it
  (art `GOOSE_KEYS` in `assets/paintBirds.ts`) with shadows far below; `ui/AmbientSound` plays a call
  (`shared/audio/geeseSounds.ts`) on the birds' layer each time `calls` goes up. Config `geese`.
  Life: `seasonLife` (butterflies and fireflies in spring and summer, dragonflies in summer, crickets in
  summer and autumn, half the little birds in winter, thicker hot-spring steam in the cold), read by
  `render/Butterflies`, `Dragonflies`, `Fireflies`, `BirdSprites`, `HotSpring` and `ui/AmbientSound`. Winter clothes:
  `assets/winterWear.ts` (`wrappedUp`: a knitted scarf on any character's collar row with its end
  down the front, and optionally a knitted bobble hat over the top of the head, `wide` or `narrow`;
  its letters f/F e/E m/M u/U are free in every palette, `winterColours` sets them). The villagers'
  outfits are `assets/villagerWinter.ts` (`VILLAGER_WINTER_COATS`, `villagerCoatKey`: coat colours,
  each their own scarf; bobble hats for the keeper and the night owl; the baker, Old Tom and the
  postman keep their own hats; the lumberjack, beanie and beard, stays as he is), worn when
  `wearsWinterCoat` (rainyDay.ts), chosen before the raincoat in `render/VillagerSprites`; the kid
  (`kidWinterKey`: a red coat, a blue bobble hat, a yellow scarf; every kid frame has a row of
  headroom for the bobble) and the player (`playerWinterKey`: an orange bobble hat in the cap's
  colours, a red scarf) wrap up too. The
  market stall's "Today:" line follows the season (`MARKET_STALL_TODAY`, in the game's live pages). The market's crates follow it too
  (`MARKET_CRATES` in `seasonColours`: exact colour maps for the painted tomatoes, corn and greens). Snow on the roofs: `assets/paintRoofSnow.ts` paints a `<key>_snow`
  overlay per building (`ROOF_RAMPS`: its roof colours; the connected patches reaching the top half
  of the sprite; outlines left bare; icicles under the eaves), drawn blended by `render/WorldObjects`
  (and `Pasture` for the shelter) and faded in with `winterAmount`. Snow on the village's things: `assets/paintObjectSnow.ts` paints
  the same `<key>_snow` overlay for fences, benches, lamp posts, crates, rocks, stumps and the like
  (`SNOW_DEPTHS`): a cap wherever a pixel has open sky above it, never under a roof (`UNDER_ROOF`:
  the well, the market stall, which draws its own open/closed snow in `MarketStall`); the dock's
  planks get a dusting in `seasonColours`. Floors open to the sky (`OPEN_FLOORS`: the stargazing
  lookout's deck, `LOOKOUT_FLOOR_ROWS`) snow over along their boards, seams and nail heads a soft blue.
  The pasture gate's snow is drawn by `Pasture`, swapped with the gate as it swings open (so
  `WorldObjects` leaves it out); the hot spring's rocks get a cap too. What the seasons leave on the ground:
  `render/SeasonGround` (`assets/paintSeasonGround.ts`, placed by `render/seasonGroundSpots.ts`):
  short cracks in the lake's frozen shallows (lake either side, moved clear of a shore above or
  below) once `winterAmount` passes `CRACKS_FROM`; fallen petals round the foot of each blossom tree
  (`isBlossomTree`) and leaves in each tree's own colour (`autumnLeafTone`), on dry land only, in
  three amounts that follow `seasonAmount` (`fallenLevel`). Opaque, at `SEASON_GROUND_Z` under the
  soft shadows. (`render/SpriteBatch`: the instanced batch, shared with `WorldObjects`.) Festivals by season: the lanterns'
  and flags' colours (`FESTIVAL_PAIRS`) map to each season's in `seasonColours`; `render/FestivalDecor`
  sets out flower baskets (spring) or carved pumpkins with glowing faces (autumn) beside the poles
  (`assets/paintFestivalSeasons.ts`). Winter lights: the fir tree stands on the plaza all winter, its
  lights twinkling after dark, at `GameState.festivalTree` (`core/systems/festivalTreeSpot.ts`, chosen
  once, clear of everyone's places by day and evening, the visitor's sights, the board's readers and the
  snowman; solid while it is up: `winterTreeUp`, `standingThings`). The homes hang string lights along
  their eaves (`assets/paintEaveLights.ts`: `<key>_eave_lights`, a bulb every few pixels just under the
  roof found by `roofPixels`, two frames as the colours step along; `render/EaveLights`, mounted by
  `WorldObjects`, untinted, shown once winter and the dark are far enough in). Config `winterLights`.
  Winter touches: the kid's snowman (`core/systems/snowman.ts`: `snowmanSpot`, placed by `placeSnowman`
  clear of every errand spot; the kid's `'snowman'` play mode builds it a session at a time; it melts
  after winter; `render/Snowman` draws its four stages). It is solid: playmates keep its spot clear,
  villagers get it as `Crowd.solid` (always gone round, never squeezed past), the player and the
  animals bump into it (`standingThings`). The lake's shallow edge freezes in winter (`seasonColours`,
  `LAKE_EDGE`: still ice, `ICE`; `stillInSeason` makes `render/seasonAtlas` give every frame the first
  frame's colours, so the ripples stop); the boat stays home then (`snowingSeason` in gameState and
  `BoatAtDock`). The rest of winter's world: slush on the paths (`SLUSH`), the open water a little
  darker and colder (`OPEN_WATER`), and a cooler daylight outdoors (`winterTint` with
  `seasons.winterLight`, applied in `render/DayNightLighting` after the rain's grey).
- **A tune for each time of day:** `assets/dawnTune.ts` (the island tune as slow piano arpeggios)
  and `assets/nightTune.ts` (strummed nylon guitar), derived from `CHILL_TUNE` with the `piano` and
  `guitar` voices (`shared/audio/voices.ts`). `core/systems/tuneOfDay.ts` says which (config
  `tunes`); `ui/MusicToggle` keeps one player per tune and plays the one for now (the festive one
  wins), the others muted, crossfading over `tunes.crossfadeSeconds` (`setMuted(muted, seconds)`).
- **Afternoon tea:** `core/systems/tea.ts`: `teaSpots` (once: per possible host, a table between two
  stools by their door, with clear ground round it), `teaHouseTables` (once: the tea house terrace's two
  tables, each `TeaSpot` `furnished`, its stools sat on like campfire seats), `teaToday` (the day's pair,
  in turn: at the tea house's first table if there is one, the third regular at the second table in
  `others`; else at the host's doorstep), `teaErrand` (handed to `updateRoutine` as `tea`, like laundry:
  it sets the activity; in the rain, indoors at the tea house or the host's). They walk to the tea house at
  `tea.housePace`. `render/TeaTable` lays the doorstep table only. The tea house is painted by
  `assets/paintTeaHouse.ts` (with its `tea_stool`; the tables reuse `chore_tea_table`); `company.ts` has a
  `'tea'` seat place (`SITTING_TOGETHER.tea`).
- **The lumberjack:** `generation/steps/placeWoodcutter.ts` (after the post office) puts the 6×3
  `woodcutter_cabin` with a `chopping_block` and a `stump_seat` in its yard where the most trees stand round
  it (a summed-area count), through `generation/buildingSite.ts` (`placeBuilding`: the site search the
  post office uses too). `placeCampfireStump.ts` adds a `stump_seat_up/left/right` in the walkway round
  the campfire; `errandFor` gives it to him. `core/systems/woodcutterSpots.ts` (`routinePlaces.woodcutter`):
  beside the block, before the woodshed, the stump, the forest's edge (a tile among trees with open ground
  to one side, for the fallen log), beside the bakery's door. `render/WoodcutterProps`: the axe (stuck in the
  block, raised, coming down), the log on the block, chips, the fallen log (the `log_bench` sprite), the
  firewood bundle. `config.woodcutter.paceFactor`: his long walks.
- **The postman:** `generation/steps/placePostOffice.ts` (last, before the spawn) puts the
  `post_office` just outside the village (near it, near a trail, with room round it; only nature
  outside the village makes way). He lives there (`POSTMAN_LOOK`, role `postman`, no house in the
  village). `core/systems/post.ts`: `createPost` works out the round once (the mailbox first, then
  every door in the order that makes the shortest walk back to the post office; at each, places to
  post from, best first), and `updatePost` moves it on (`GameState.post`): it only says where he goes
  next (`postErrand`, handed to `updateRoutine`), so walking is the routine's. Someone at (or coming
  to) the door: he hands the letter over from the path. Kept waiting too long: he leaves it. A new
  round every day. `deliver` and `mail` (what is left of the round, then the letterbox) share it.
  Art: `postmanParts.ts` (`frontOverlay` / `backOverlay`: his strap and bag, painted after mirroring so
  they never change sides), `paintPostOffice.ts`.
- **Letters:** `core/content/letters.ts` (four, in turn: the projects, the skills, the Résumé, how to get
  in touch; `{studio}` is the way from the mailbox). Posting at the mailbox sets
  `PostState.letterWaiting`; `livePages` then shows `waitingLetter`, and opening it is `takeLetter`. An
  unread letter stays until it is read. `render/MailboxFlag` draws the mailbox with its flag up over
  the usual one meanwhile; the postman mentions it when you talk to him.
- **Stargazing lookout:** `generation/steps/placeStargazing.ts` (after the campfire, before the spawn)
  scores spots by how much sea is round them and how near a corner of the map they are; the kind
  (`lookout_left` / `_up` / `_right`) is where the sea is (the telescope points there).
  `core/world/lookout.ts` holds its measures, shared by the art (`paintStargazing.ts`, with the
  telescope, lantern and bench in `paintLookoutFittings.ts`) and the walk up.
  It is solid with a `door`, so only its steps answer and taps walk there. `seat.ts`: `startClimb` /
  `stepClimb` (`Sitting.climb`); `CharacterSprite` draws a climber in front of it. `core/systems/sky.ts`:
  `updateSky` (`GameState.sky`) and, pure, what is up there (`skyLook`, stars, constellations, shooting
  stars, clouds); `ui/SkyView` + `ui/skyPainter.ts` paint it on a small canvas under the buttons
  (timer-driven, no React renders; backdrop, clouds and railing are cached). The painter puts its parts one over
  another (D115): `skyBackdrop` (bands of colour, the sun's glow, wisps, the Milky Way), `nightSkyPainter` (sun, moon,
  stars), `cloudPainter` (heaps of puffs, lit from `core/systems/skyBodies.ts`' sun or moon), `seaPainter` (waves and
  glitter, per pixel, each frame), `seaViewParts` (far islands, boat, gulls), `lookoutRailing` / `galleryRailing`. On
  the way up `warmUp` prepares it a piece at a time. Meteor shower nights
  (`core/systems/meteorShower.ts`, pure; config `meteorShower`): every few nights, through its
  hours, `shootingStarEvery` shortens the wait between shooting stars in the sky views and on the
  water (`render/NightWater`); the notice board says so (`Notices.meteors`, where to watch from).
  The northern lights (`core/systems/aurora.ts`: `auroraNight`, `auroraAmount`, pure; config
  `aurora`): every few winter nights, fading in and out over their hours; `ui/auroraPainter.ts`
  paints rippling curtains of rays (stepped alphas) in both sky views, hidden by rain; the board and
  the gossip say so (`Notices.aurora`, `GOSSIP.auroraTonight`). Glowing seas (`core/systems/glowingSea.ts`,
  config `glowingSea`) share its fading in and out (`nightHours.ts`).
- **The lighthouse:** placed by `placeLighthouse` (see the pipeline); `core/world/lighthouse.ts`
  holds its measures (shared by `assets/paintLighthouse.ts`, the placement and the way in). Solid with a
  `door`, `litAtNight` (its lamp is lamp-shade colour, so the night overlay lights it with the glass),
  interaction `{ sit, climb, view: 'sea' }`. By day `livePages` gives `LIGHTHOUSE_LOCKED`; at night
  (`lighthouse.openTimes`) `startClimb` walks into the doorway (`lighthouseClimb`); on top the
  `CharacterSprite` is hidden, and `updateSky` records the climb's `view` in `GameState.sky`, so
  `ui/SkyView` paints the sea instead (`SkyPainter` in `'sea'` mode: half sky, half sea, a boat
  far out and `ui/galleryRailing.ts`; no constellations). `render/LighthouseGlow`
  draws the soft halo round the lamp (mist material, faded in with the lights). Its dome gathers roof
  snow (`ROOF_RAMPS`); the tower's red bands are a shade apart, so they stay bare. It casts the
  windmill's soft shadow (`SHADOW_SPECS.lighthouse`, `xlarge`).
- **The notice board:** placed by `placeNoticeBoard`; `core/world/noticeBoard.ts` holds its measures.
  Solid, no door; `livePages` reads it out: `core/systems/noticeBoard.ts` (`noticesNow`, pure) works out
  tonight's and tomorrow's evening (festival, campfire or the well, from the same schedules the routine
  uses), the next festival, the season's days, the stall's hours, the boat (coming, in, or due later; none
  in winter), what bites now and later (`bitingNow`, never the boot) and whether the lighthouse is open;
  `core/content/notices.ts` words it, one page each (under `NOTICE_PAGE_MAX`, times to the quarter hour).
  Art `assets/paintNoticeBoard.ts`; object snow on its roof. Over the boat sheet's corner
  `render/NoticePoster` pins the day's news (`noticeHeadline`, checked once a second): a lantern on a
  festival day, a campfire on a campfire day, the board's own boat sheet while the boat is due or in, a
  snowflake in winter, else a plain sheet (`notice_board_poster`, one frame each).
- **The windmill:** placed by `placeWindmill`; `core/world/windmill.ts` holds its measures (hub, sail
  reach and frames, `risesTiles`). A `building` with a `door` (it leads inside, D129), `litAtNight` (two windows; a light pool at the door).
  `assets/paintWindmill.ts` paints the tower (thatched cap in `ROOF_RAMPS`, so it gathers snow) and
  `assets/paintWindmillSails.ts` the
  sails, one frame per step of a quarter turn (four sails repeat every quarter). `render/WindmillSails`
  turns them: `windmill.sailTurnsPerSecond × windStrength()` (`render/breeze.ts`, the wind the trees sway
  to), a frame per step, just in front of the tower. `render/WindmillLife` adds, by day and when
  dry: a sparrow that flies in to sit on the cap now and then (behind the sails; whether it comes is
  decided as each visit starts, so it never vanishes mid-visit) and puffs of flour at the door
  (`render/windmillVisits.ts`, pure timing; `FLOUR_KEYS` in `paintSmoke`).
- **Beach campfire:** `generation/steps/placeCampfire.ts` (after the hot spring: a 4×4 patch
  with two `log_bench`, two `log_stool_*` seats facing the fire and the 2×2 `campfire`, by the sea and
  touching the beach, nearest the village; the patch turns to sand, with a sandy strip to the beach
  if needed). Shared placement helpers: `generation/quietSpots.ts`. Seats are `sit` seats with
  `faces`; `seat.ts` picks the nearest free spot (`sitOn` returns false when all are taken:
  "Every seat is taken"). `core/systems/campfire.ts`: `campfireLit` (dusk to dawn) and
  `campfireEvening` (`GameState.day`, counted at midnight, every `everyDays`): the routine sends
  the gathering and the night owl to `routinePlaces.campfireSeats` instead of the well and the
  plaza bench. `render/Campfire` draws flames, sparks (untinted), its light (a flickering light source) and day smoke; `render/seatLift.ts` lifts
  sitters (and the guitar in `EveningMusic`). Sound: the `fire` layer outdoors, near the lit fire.
- **A seat for everybody (D122):** `generation/steps/addCampfireSeats.ts` (last but the spawn) puts stumps and logs round
  the fire till there are `campfire.seats`, the best places first, with room to walk left between. `core/systems/campfireSeating.ts`:
  who sits where (`Villager.campfireSeat`, set once per island) and `campfireDays`, everybody's day when it ends at the fire
  (out in good time, nobody home early). `catDay.ts` keeps the cat's place by the fire off the way to the seats. Tea, skating, cocoa,
  the picnic and the harvest table all end sooner on such a day.
- **Calm (D67):** `core/systems/weather.ts` (clear spells, showers with an eased intensity,
  `rainyTint` used by `DayNightLighting`); `render/Rain` (instanced streaks sized to the view,
  lake rings) and `render/CloudShadows`. `core/systems/tour.ts` (stops, `tourPoint`) and
  `core/game/idleTour.ts` (idle timer, `noteActivity` from keys and taps, `cameraFocus` read by
  `GameCanvas`). `GameLoop` mirrors `calmMode` (resting / touring) into the store: the HUD
  fades or hides and `MusicToggle` makes the music mellow. Accessibility: `ui/AccessibilityMenu` sets
  the store's `reduceMotion` (first visit: `prefers-reduced-motion`) and `textSize`;
  `render/weatherMotion.ts` turns `reduceMotion` into slower, sparser rain and snow (`render/Rain`)
  and no lightning flash (`DayNightLighting`); `ui/DialogBox` scales its text
  (`--island-text-scale`) and stops the ▼ blinking. Postcards: `ui/Postcard` (P or the camera button)
  bumps the store's `photoRequest`; `render/PhotoCapture` draws the scene once more and reads the canvas
  into `postcardShot` (the HUD isn't in the canvas); `ui/postcardPainter.ts` frames it on a 2D canvas
  (greeting, season and time from `ui/clockFace.ts`, the site's address, a stamp with the season's
  mark and a postmark) as a PNG to save or share. The game waits while it's open (`GameLoop`). Nature sounds:
  `shared/audio/ambiencePlayer.ts` + `ambienceSounds.ts`, mixed by `core/systems/soundscape.ts`,
  driven by `ui/AmbientSound`. Village sounds (chimes, voices, footsteps by ground, the bell) are
  in `shared/audio/villageSounds.ts`; footsteps follow `Player.footfalls`. `shared/audio/homeSounds.ts`:
  the kettle (a one-shot, `boilKettle`, when you sit down to tea at the cottage), the axe (while the
  lumberjack chops), the owl (at night, from its tree) and frogs (after rain, from their spots):
  `ui/AmbientSound` hands `soundscapeLevels` their `SoundSources`. The owl's tree and the frogs'
  spots (`core/systems/critterSpots.ts`) are shared with `render/NightOwl` and `render/LakeFrogs`.
  Thunder: `core/systems/thunder.ts` (`updateThunder`, `flashLight`, pure; `GameState.thunder`) makes
  some summer showers storms: while it rains hard, flashes now and then (`DayNightLighting` adds the
  flash outdoors) and a rumble a moment later (`thunder.rumbles` counts them; `ui/AmbientSound` plays
  `thunder` from `shared/audio/weatherSounds.ts` on the rain layer). Config `thunder`.
- **What's coming up:** the note under the clock. `core/systems/comingUp.ts` (pure, from the notice board's
  facts and the schedules in config) picks what's on now, what the rain is holding up, or what starts next;
  `core/game/comingUpNow.ts` adds which way it lies from the player (none indoors, or within `nearTiles`);
  words in `core/content/comingUp.ts`; `ui/ComingUpNote` samples it. Nothing while the day/night button holds
  the time.
- **New Year by the lake:** `isNewYear` (`shared/engine/calendar.ts`: 31 December or 1 January) sets
  `GameState.newYear` in `IslandGame` (core never reads the clock). `core/systems/newYear.ts`:
  `newYearPlaces` (`GameState.newYearPlaces`: shore spots by the dock's foot facing the lake, kept only
  if none shuts another in once everyone stands at theirs; open-lake spots for the fireworks with water
  below and beside them for the reflections), `newYearEvening` (the evenings that would be round the
  well; campfire and festival evenings stay), `newYearFireworks`, `newYearMusicPlays`. On such an
  evening `stepVillagers` hands the routine `routinePlaces` with `gather` swapped for the shore spots
  (`newYearTonight`), and there is no tea (the lake is a long walk). `render/NewYearFireworks` sends the
  festival's rockets and bursts up over the lake, each mirrored on the water at half height and tinted
  dark (`render/newYearSky.ts`: `burstPlace`, `reflectionReachPx`, pure). The notice board's evening
  `'newYear'` (with the festival poster), a gossip line, and the festive tune by the shore
  (`ui/MusicToggle`). Config `newYear`.
- **Lanterns on the lake:** summer's last evening (`lanternEvening`; New Year comes first), gathered at New
  Year's shore spots (`stepVillagers`' `lakeside`, so no tea that day either). `core/systems/lakeLanterns.ts`
  (pure): `lanternWater` finds the lanterns' places once per island (`GameState.lakeLanterns`, null without a
  shore), `updateLakeLanterns` has whoever has set the fewest set the next, and `lanternPose` says where one is
  for its age: out of the hands, along `waterPaths` and slowing to its place, then burning down. Rain puts them
  out. `core/game/lakeLanternNight.ts` ties it to the game (`lanternsTonight`, `holdingLanterns`);
  `render/LakeLanterns` draws those in the hands and those afloat, each with its own glow material so it fades
  by itself (art `assets/paintLakeLantern.ts`; a steady flame with `reduceMotion`). Also the board's evening
  `'lanterns'`, a gossip line, the note under the clock and a journal moment. Config `lakeLanterns`.
- **Remembering the visit:** `core/game/visitMemory.ts` (pure: `rememberPlace`/`recallPlace`, where you
  were on the home island and its clock, the clock only within the same calendar season and the place
  only if still open ground; `rememberFish`/`recallFish`, `rememberShore`/`recallShore` and
  `rememberMoments`/`recallMoments`, the journal on every island; `rememberOrchard`/`recallOrchard`, the apples
  you've picked (for the cottage's bowl); `rememberFriends`/`recallFriends`, how often you've stroked or fed
  the animals; `welcomeBack`,
  words in `content/welcome.ts`). The browser side is `ui/visitStorage.ts` (localStorage keys
  `island.visit.home`, `island.fishJournal`, `island.shoreFinds`, `island.moments`, `island.orchard` and `island.animalFriends`; `restoreVisit`, called once by `IslandGame` as the
  state is made) and `ui/VisitMemory.tsx` (saves every `memory.saveEverySeconds`, and as the page is
  hidden or closed).
- **Wildlife (D66):** rabbits (`core/systems/rabbits.ts`) and a duck family
  (`core/systems/ducks.ts`: the mother follows smoothed routes over open lake water from
  `waterPaths.ts`, the ducklings follow her) are simulated in `GameState` on the island. The family flies away
  before the lake freezes and back after the thaw: `core/systems/duckTrip.ts` keeps the trip (`DuckFamily.trip`),
  `render/duckFlight.ts` works out where each duck is in the air.
  Butterflies (day) and fireflies (night, window-light material) are render-only:
  `render/insectMotion.ts` gives a pose for a time, `render/ambientSpots.ts` picks their
  flowers and swarm spots. Dragonflies too: `dragonflySpots` (`core/systems/critterSpots.ts`: lake
  shallows by the shore, away from the dock), `render/dragonflyMotion.ts` (hover, then dart to the next
  hashed point), `render/Dragonflies` (summer days, not in the rain). Small flyers are never switched off in
  view: `render/comeAndGo.ts` (pure) flies butterflies, dragonflies, the little birds and the seagulls up out
  of the picture and back; fireflies change only between blinks, bees only inside the hive (`beeKeepsOut`).
- **Guidance (D60):** `GameState.landmarks` (studio door, village gate, cottage door) feed the
  villager hints and signposts: a `sign` (registry `signpost`) answers with one line per
  landmark that isn't right next to it ("The Developer's Studio: east"). Signs stand by the
  cottage gate (`decorateCabin`) and just outside the village gate (`placeSignposts`).
  `render/StudioMarker` floats a gold star over the studio until `hasVisitedStudio` (set by
  `GameLoop` on first entering the studio; remembered by `ui/StudioVisitMemory`).
- **Interaction:** an object kind with `interaction: { pages }` in the registry can be
  checked with Space. Each step, `findInteractTarget` looks one reach (`interaction.reachPx`) past
  the feet hitbox in the facing direction; `render/InteractPrompt` bobs a small down-arrow over that
  target. A fresh Space press (`consumePress`, one-shot presses in `shared/engine/input`) opens
  `GameState.dialog` (`{ pages, page }`); while it is open the player stands still and Space
  turns the page, closing after the last. `ui/DialogBox` shows the current page (no reply
  choices). Wall-mounted pieces (`wallMounted`) hang on an interior's back wall and answer when
  faced from the floor below.
- **The message box (D105):** `Dialog.from` says whose words they are (a villager, a catch, a find, a
  signpost); `render/dialogView.ts` turns that into a tag (`content/speakers.ts`) and a picture cut from the
  atlas (a villager's face in what they wear just now, `render/villagerOutfit.ts`). The game counts the letters
  out (`core/systems/dialogReveal.ts`, `GameState.reveal`), so a press or tap first finishes the page and the next
  one turns it; `ui/DialogWords` writes them straight into the page, not through React. `*Words*` in a message are
  shown in colour (`core/systems/dialogText.ts`; `tellTheWay` fills in `{studio}`).
- **Tap to walk (D63):** `render/TapToWalk` unprojects a tap through the camera and calls
  `tapAt`; `core/systems/tapToWalk.ts` plans the route (`planTap`) and `followWalk` turns it
  into movement intents each step (keys cancel it). A tap on the tiles a tall sprite rises over (registry
  `risesTiles`: the lighthouse's tower, the lookout's deck) counts as a tap on it. A press that hardly moves is a tap, however long. On phones
  a drag brings up the floating joystick (D79, D117): its ring where the finger came down, the knob
  towards the finger (sprites drawn untinted at `STICK_Z`); `core/systems/stick.ts` turns the drag
  into an eight-way intent (dead zone, run at the ring's edge, the side view on diagonals) handed to the
  game with `setStick` and read by the step instead of the keys (it also stands a sitter up). `render/presses.ts`
  keeps every finger apart: one steers, the others still tap; pulled past its edge the ring comes along (`ringMiddle`).
- **What a tap is for (D117):** `core/game/tapping.ts`: `aimTap` picks who or what it means (somebody under the
  finger, the thing it is exactly on, the nearest within `touch.tapSlackPx`, else the ground; the boxes are in
  `core/systems/tapAim.ts`), `markFor` the mark it leaves (`GameState.tapMark`, drawn by `render/TapMarks`), and
  `keepAfter` plans the way again each time a tapped villager or pet walks on; a villager stands still
  (`Villager.awaited`) once you are near. `goRound` plans a tapped walk again round whoever stands in its way. `ui/ActionButton` acts as a finger comes down and swallows a press that is a moment late. Sound starts on the first `pointerup` (a touch only counts as a gesture then). `GameState.overlayOpen` (the Résumé or the fish journal, via
  `setOverlayOpen` from `GameLoop`) pauses the player. `device.ts` (`isTouchFirst`) picks the
  phone camera framing (`render.touchTargetTilesAcross`) and phone-only UI.
- **Fish journal:** `core/systems/fishJournal.ts` (`fishJournal`, pure) lists every kind with this
  visit's count (`GameState.fishing.caught`), the caught ones' names and lines (`FISH[id].title`,
  `line`), when the rest bite (`biteLabel`; the rare ones say only "with a lot of luck"); words in
  `content/fish.ts` (`JOURNAL`). `ui/FishJournal.tsx` shows it over the game (`isJournalOpen` in the
  store; J or the fish button opens it, Esc or × closes it; the game waits). The UI can't reach the
  art, so `IslandGame` paints the catches' pictures once (`render/fishPictures.ts`, data URLs) and
  passes them in; uncaught ones show as silhouettes.
- **Shore finds:** `core/systems/shoreFinds.ts` (pure). `shoreSpots` lists the island's open sand
  within `shore.seaReachTiles` of the sea and clear of the dock (`bySea`: the sea right beside it);
  `updateShore` lays the day's finds when `GameState.day` changes (`shore.findsPerDay`, at least
  `shore.spacingTiles` apart, kinds by weight from `content/shore.ts`, the starfish and sea glass only
  by the sea), seeded by the island's seed and the day. `findInteractTarget` offers a `'find'` target
  (the tile faced, then the one stood on; `InteractionSettings.findAt`), Space picks it up
  (`pickUp`, `pickUpPages`) into `GameState.shore.found`; a tap on one walks there and picks it up
  (`tapAt`). `render/ShoreFinds.tsx` draws them at `GROUND_DECAL_Z` with a glint (not with reduce
  motion); `assets/paintShoreFinds.ts` paints them. The journal's Shore page:
  `core/systems/shoreJournal.ts`, pictures from `render/shorePictures.ts`.
- **The shy fox:** `core/systems/shyVisitor.ts` (pure; shared with the deer and the hedgehog; `core/systems/fox.ts` holds only its own
  habits; `GameState.fox`, `updateVisitor`, called by `stepFox` after everybody has moved). On dry nights (`fox.hours`) each stretch of the day (`fox.slotsPerDay`) may
  bring it, chosen by a hash of the island and the stretch (its own dice, so nothing else changes).
  `core/systems/foxWays.ts`: `foxPlaces` finds its dens (right behind an oak's or a great tree's
  trunk near the village, where the crown hides it whole, so it never pops in or out) and the
  village tiles it may stop on; `foxWays`/`wayTo` are the cheapest ways in eight directions, leaping
  a fence (`leap`) and keeping clear of people (`Scare`) and of taken tiles. It stops to look within
  `fox.noticeTiles`, bolts for the nearest den within `fox.shyTiles` (`stillShyTiles` once the player
  has kept still for `stillSeconds`) and heads home at daybreak or in rain. `render/FoxSprite` (art
  `assets/paintFox.ts`: side, front and back) keeps its legs in time with the ground, lifts it in a
  leap, lightens its coat against the night's blue, and draws its eyes undarkened, like the owl's.
  `core/systems/foxTracks.ts` (`GameState.foxTracks`) keeps the signs it was here: paw prints on deep
  winter's grass (config `fox.tracks`; one shared `filling` clock ages them all, faster while it
  snows; `render/FoxTrail` redraws its three batches only when one is made or fades a stage), and
  `news` for the next day's gossip (`GOSSIP.foxAbout`, `FOX_SNIFFED`, `GOSSIP.foxPrints`).
  `FoxPlaces.sniffs` are the stops beside something villagers can name.
- **The animals of the woods (D113):** `core/game/forestLife.ts` (`GameState.forestLife`, stepped by `stepWoods` after the fox).
  The deer and the hedgehog are `shyVisitor.ts` visitors with places and hours of their own
  (`core/systems/forestVisitors.ts`): they come only near you (`nearYouTiles`), and the hedgehog curls up (`curlSeconds`)
  instead of bolting. A deer's den is behind a great tree, whose crown hides it whole (`render/forestAnimals.test.ts` holds the
  pictures to it). Visitors wait for an animal in their way, then go round. The squirrels have their own system
  (`core/systems/squirrels.ts`): `squirrelTrees.ts` picks their homes and only those stops that have a straight clear dash to some
  trunk, so fleeing is always one dash and a climb. On the trunk the strip `squirrel_climb` is cut off row by row where the
  leaves begin. `forestBodies` gives everyone else the ones on the ground to keep off. `render/ForestAnimals.tsx` draws them,
  `render/forestAnimalFrames.ts` picks the frames (art: `assets/paintDeer.ts`, `paintHedgehog.ts`, `paintSquirrel.ts`).
- **Moments:** `core/systems/moments.ts` (pure): every `moments.checkEverySeconds` `watchMoments` asks
  for `MomentFacts` (built by `core/game/momentFacts.ts` from `GameState`, with the season, the shown
  time and whether you're outdoors handed in by `stepGame`, so no import cycle) and `momentsInSight`
  says what you can see: the weather out of doors (a storm's flash, a real snowfall), things within
  `moments.seeTiles` (the geese, the fox, the kid's kite, skaters, the visitor, the gathered campfire or
  festival evening, the New Year fireworks), fireflies on a spring or summer night near the lake, and
  from up the lookout or the lighthouse a meteor shower or the northern lights. Seen again after
  `moments.apartSeconds` away counts again; a first sighting sets `latest`/`notes`, which
  `ui/MomentNote` shows for `moments.noteSeconds`. Words in `content/moments.ts`; the journal's
  Moments page from `core/systems/momentsJournal.ts`, pictures `assets/paintMomentIcons.ts` (only for
  the page, not the atlas) via `render/momentPictures.ts`.
- **Portfolio panel (D61):** an interaction can be `{ panel, pagePerTile? }` instead of pages.
  Opening sets `GameState.panel` (the player stands still); `GameLoop` mirrors it to the store's
  `panel`; `ui/PortfolioPanel` shows `PORTFOLIO[id]` page by page and closes it in the store;
  `GameLoop` then calls `closePortfolioPanel` (clears pending presses). Images and the CV are in
  `public/portfolio/`. The F3 overlay reads
  `game.framesPerSecond` (smoothed in `advanceGame`) and `playerTile` on a 250 ms timer while
  visible, so React never re-renders per frame.
- **Maps and doors (D57):** `GameState.maps` holds the island and every room from
  `core/world/interiors.ts`; `state.world`/`state.mapId` is the current one. `checkDoors`
  (`core/game/mapTravel.ts`) starts a `transition` when the player walks up into the door of a
  kind with `interior`, or stands on a doormat indoors; `stepTransition` fades out, swaps the
  map and places the player (`core/systems/doors.ts`), then fades in. `GameLoop` mirrors
  `mapId` and the dark phase to zustand; `GameCanvas` rebuilds the map-keyed layers and
  `ui/ScreenFade` fades the screen. It stays dark until the new place has really been drawn (D116, D121: `render/SceneShown`
  says so, `render/screenDark.ts` holds the rule, `waitInTheDark` the fade); another island fades the same way (`useShownIsland`), and what is slow to work out about an island is kept per world
  (`render/perWorld.ts`), so going back out is quick. Indoors, lighting turns warm at night and the camera
  zooms to fit the room. By day `render/Sunbeams` lays a soft beam (mist material) under each
  window (`render/windowTiles.ts`: the upper wall's window variant; not one whose glass a hung piece
  paints over, or tall furniture covers), dimmed by rain; after dark a night pane (`WINDOW_NIGHT_KEY`) covers the glass. The cottage
  has a kitchen corner (`kitchen_stove`, a `wall_shelf` on the wall above) and a `rug_round`
  (`assets/paintKitchen.ts`).
- **The cottage's keepsakes (D102):** four pieces that show what you've found: `fish_plaque` (the best catch,
  `bestCatch`), `photo_board` (a picture per moment), `shell_case` (a square per shore find) and `side_table`
  (the apple bowl). `render/Keepsakes` draws the finds on them straight from `GameState` (one mesh per possible
  find, shown or hidden); `core/game/keepsakes.ts` has what they say (words `content/keepsakes.ts`; bare ones
  say the object registry's line). Art `assets/paintKeepsakes.ts` and `assets/momentPhotos.ts`: a new moment
  needs a photo there, and a new find a free square in the case (`paintKeepsakes.test.ts` checks both).
- **The quick tour (D104):** `core/game/quickTour.ts` (`GameState.quickTour`: asking → walking → projects →
  contact). `offerQuickTour` puts the keeper beside you; `stepGuide` (`tourGuide.ts`) walks them in place of their routine
  (`isGuiding`), and you follow by `walkTo` (`core/systems/tapToWalk.ts`), round anybody in the way; the pages
  are the studio's own panels. `GameLoop` mirrors the stage to the store for `ui/QuickTour` (the question and
  the bar on the walk). Words `content/quickTour.ts`, config `quickTour`. First visit: `isFirstVisit` in
  `ui/visitStorage.ts` (`island.quickTourOffered`).
- **Direct links (D104):** `content/openLinks.ts` (`parseOpenLink`): `/?open=` any `PanelId`, `resume` or
  `tour`; `main.tsx` opens its page before the first render (`linkStart.ts`; the cards are in
  `ui/PortfolioLayer`, outside the game, so they stay put as the island arrives behind them, D107); `IslandGame` takes
  over from there, and starts the tour.
- **Friends with the animals (D103):** `core/game/petting.ts` (`GameState.petting`: the counts, the hearts, how
  long the cat stays). `findInteractTarget` offers `'pet'` (the village cat, the puppy) and `'crumbs'`
  (`crumbWater`: lake water ahead that the ducks can reach). `callDucks` in `core/systems/ducks.ts` brings the
  family over to eat; `patPuppy` in `core/systems/playmates.ts` has the puppy wag, only between games. Words
  `content/petting.ts`; hearts and crumbs `render/AnimalLove` (`loveHeartMotion.ts`, `crumbFlight.ts`; one still
  heart with `reduceMotion`), art `assets/paintPetting.ts`.
- **The bakery:** the room and the baker's four stations are in `core/world/bakery.ts`. On the island
  the baker is just indoors (activity `'oven'`, or home); in the room a second body (`GameState.bakery`,
  `core/game/bakeryRoom.ts`) does the round while the island one is hidden at their own door:
  `core/systems/bakerShift.ts` walks it with `updateVillager` while you watch, and only keeps time
  while you don't. `peopleHere` (in `gameState.ts`) gives whoever is where the player is, for bumping,
  talking and taps. The door keeps hours (config `bakery.open`; `doorLocked` for keys and taps; its
  windows are lit then too). The counter's `{ bun: true }` gives a bun (`bunSeconds`), which you can carry
  outdoors. Drawn by `render/BakeryLife` and `render/SnackInHand`; art `assets/paintBakery.ts`,
  `paintOven.ts`, `paintBakeryShop.ts`, `paintBakeryWall.ts`, `bakeryBreads.ts`; words `content/bakery.ts`.
- **The inn:** `placeInn` (last before the spawn; optional) stands it by the village. The room, its seats and the
  innkeeper's stations are in `core/world/inn.ts`. `core/systems/innEvening.ts` says who belongs there
  (rain, music night, a late bowl): on the island that is an outing (activity `'inn'`) that ends hidden
  at its door. In the room each has a double (`GameState.inn.doubles`, `core/game/innRoom.ts`): `innGuests.ts`
  brings them in, seats them and sees them out, `innkeeper.ts` does the round (`waitingSeats` says
  whose bowl is next, yours first), both walking with `roomWalk.ts`. While you are elsewhere, everyone
  who is in simply sits at their place. What is said to a double counts for the villager (they share an id).
  `eveningOf` returns `'inn'` for an evening with nothing on out of doors. Drawn by `render/InnLife` (with
  `EveningMusic`'s `musician`); art `paintInn.ts`, `paintInnRoom.ts`, `paintInnHearth.ts`, `paintInnSeating.ts`, `paintInnFittings.ts`, `paintInnStairs.ts`,
  `innkeeperParts.ts`; words `content/inn.ts`.
- **The tea house (D126):** a room with tables, like the inn: `core/game/tableService.ts` has what the two share (guests in and out, serving,
  bowls; the layout as a `TableRoom`), `core/game/teaHouseRoom.ts` what is its own: Hana is the host when the
  island's Hana is at home (activity `'brew'`), `teaCall` sends the dry-day callers, and the afternoon's tea (`systems/tea.ts`) comes in when it rains
  or snows. Layout `core/world/teaHouse.ts`, words `content/teaHouse.ts`, drawn by `render/TeaHouseLife` (with `render/TableLife`, also the inn's), art
  `paintTeaRoom.ts`, `paintTeaCorner.ts`.
- **The post office (D126):** `core/game/postOfficeRoom.ts` has Pip go round the stations of `core/world/postOffice.ts` with
  `core/systems/roomShift.ts` (shared with the baker). On the island the round ends by emptying the letterbox, then indoors (`post.ts`, `inside`). Drawn by
  `render/PostOfficeLife` (with `render/RoomWorker`, also the baker's); words `content/postOffice.ts`, art `paintPostRoom.ts`, `paintPostCorner.ts`.
- **The farmhouse (D127):** the third room with tables (`core/game/farmhouseRoom.ts`, layout `core/world/farmhouse.ts`): Old Tom cooks when he is at
  home (activity `'cook'` at midday), `farmCall` sends the day's tableful (activity `'dinner'`). Drawn by `render/FarmhouseLife`
  (`render/PotSteam` is shared with the tea house's kettle); words `content/farmhouse.ts`, art `paintFarmKitchen.ts`, `paintFarmTable.ts`,
  colours `farmTones.ts`. `world/tableRoom.test.ts` checks that a full table leaves the way to the door open.
- **The family's house (D128):** `core/game/roomBehind.ts` says which room is behind a building's door (the registry's `interior`, or the kid's
  family's, whose house differs by island; ask it or `mapTravel.canWalkIn`, not the registry). `core/game/familyHouse.ts`: everybody hidden at
  that door is in the room, each going round a `Workplace` of `core/world/familyHouse.ts` (`roomShift.ts`, which now also minds the others in
  the room); the day's toy, the guitar. Drawn by `render/FamilyHouseLife` (`render/pieceCorner.ts` finds a piece of furniture on
  screen, also for the bakery); words `content/familyHouse.ts`, art `paintFamilyHouse.ts`, `paintFamilyCorners.ts`.
- **Inside the windmill (D129):** `core/game/mill.ts` (the stones' time, the day's sacks), layout `core/world/millRoom.ts`, words
  `content/mill.ts`. `render/MillLife` turns the gears with `windStrength()` and moves the rest (timing in `render/millMotion.ts`, pure); art
  `paintMillWorks.ts` (gears, stones), `paintMillRoom.ts`.
- **Poppy and Nell's house (D130), Bram's cabin (D131):** `core/game/gardenerHouse.ts` (your pot, the lanterns, the map's pins) and
  `core/game/bramsCabin.ts` (the stove), layouts and words in `world/` and `content/` under the same names. Who is in and what they are at:
  `core/game/housemates.ts`, shared with the family's house ("indoors behind that door" = in the room). Drawn by `render/GardenerHouseLife`
  and `render/BramsCabinLife`; art `paintNellsHalf.ts`, `paintJungle.ts`, `paintGrowing.ts`, `paintCabinRoom.ts`, `paintCarvings.ts`.
  Guests' spots must leave everybody a way through (`world/homeSpots.test.ts`).
- **Upstairs at the inn (D132):** `core/world/innRoom.ts`. An interaction `{ leadsTo }` takes you to another room (`mapTravel.takeStairs`), and
  `InteriorDefinition.leadsTo` is where a room's door leads if not out on to the island. `render/GuestRoomLife` lays the sunset, the night, the rain
  and the ice over the window's view (`render/lakeView.ts`, pure); art `paintGuestRoom.ts` and `paintLakeView.ts`. The pot and the guest book are remembered by
  `visitMemory.rememberRooms`.
- **Days out (D134):** `core/systems/dayOutPlaces.ts` finds the four places when the game starts (rug and easel, patches, towels and swim, meadow);
  `core/game/daysOut.ts` says who is out (`dayOutFor`, handed to the routine as an `Outing`), sets things up unseen and lets you sit, pick and look;
  `systems/swim.ts` takes one swimmer in and out, `systems/flock.ts` makes the sheep (they are `Animal`s, so petting and night rest come with them).
  Words `content/daysOut.ts`, art `paintDaysOut.ts`, drawn by `render/DaysOut` and `render/DayOutProps`.
- **Back walls:** `InteriorDefinition.walls` (`core/world/wallStyle.ts`) picks the wall's sprites (`assets/paintRoomWalls.ts`, `wallPieces`); the
  window is in the same place in each, so sunbeams and the night sky fit all of them.
- `GameState` is created by `IslandGame` (one per world) and passed to both `GameCanvas`
  (which drives it) and the UI overlays (which read it).
- Dev only: `window.__islandRenderer` exposes the WebGL renderer for performance and cleanup
  checks (`renderer.info`).

## Rendering

```mermaid
flowchart LR
  Paint["assets/*<br/>paint sprites (PixelCanvas)"] --> Atlas["shared/render<br/>layoutAtlas → SpriteAtlas (DataTexture)"]
  World["World"] --> Layers["tileLayers<br/>sea, sand, path, grass, top pieces"]
  World --> Fields["groundFields<br/>smooth outlines"]
  Fields --> Layers
  Fields --> Tilemap
  Layers --> Geo["tilemapGeometry<br/>quads per 32×32 chunk"]
  Atlas --> Geo
  Geo --> Tilemap["Tilemap<br/>36 meshes, spriteMaterial (water uFrame)"]
  World --> Objs["objectSprites<br/>positions + depth"]
  Atlas --> Objs
  Objs --> Inst["WorldObjects<br/>1 InstancedMesh per sprite, spriteMaterial (flower uFrame)"]
  Cam["PixelPerfectCamera<br/>(driven by FollowCamera)"] --> Canvas["GameCanvas (flat, linear)"]
  Tilemap --> Canvas
  Inst --> Canvas
```

- **Units:** 1 world unit = 1 source pixel; a tile is 16 units. World y = −(map y in px).
- **Atlas:** sprites are painted in code into `PixelCanvas` buffers (`assets/`), packed by
  `layoutAtlas` (power-of-two, 1 px extruded borders) and uploaded as one nearest-filtered
  `DataTexture`. Keys: `tile_<tile key>.N` (variants),
  `tile_dock_h|v` (`paintDock.ts`), `tile_cliff[_<w><e>].N` (a ledge's rocks, by what is beside them: c ledge,
  o open ground), `<object spriteKey>[.N]`, `cabin`.
  Variants are picked per position with `hashCoords`, so the same spot always looks the same.
- **The ground's outlines:** the map is tiles, but sea, sand, paths and grass meet along smooth curves
  (D108). `render/groundFields.ts` (pure) works out, 4 samples to a tile, how far each spot is inside the land, the
  paths and the meadows: smoothed from the tiles and wandering a little by noise, but held so the middle of
  every tile stays on its own ground (you can walk exactly where it looks like you can) and a path is never pinched
  off or cut short of a door (`contourDistance.ts` turns that into exact pixel distances). It goes to the GPU as one
  small texture, `uGround`.
- **Stone lanes (D110):** `render/stoneLanes.ts` (pure) gives each tile how thickly its path is laid with stone (the fourth channel of
  the ground texture); `groundShader` lays whole flagstones by it, so a lane thins out stone by stone instead of fading.
- **Forest floor (D111):** `core/systems/woodland.ts` (pure): `forestDepth` adds up the shade of the trees round each tile (0..1),
  `forestFloor` picks the open tiles its plants grow on. The depth goes to the tilemap shader in the patch texture's green channel
  (`render/forestShader.ts`: moss, dark ground, drifting sun spots by `SeaMood.sun`); the plants are drawn like the meadows'
  (`woodlandPlants.ts`, `SeasonPlants.tsx`), which keep out of the forest.
- **Terrain:** `tileLayersAt` returns the sprites for a tile, bottom to top: sea, sand, lake, path (or the square's
  cobbles) and grass, each where its outline comes into the tile (`groundReach`), then a ledge's rocks or the dock's planks.
  Each quad says what it is (`part`: `GROUND_PART`, `SEA_PART`, `LAKE_PART`), and the tilemap shader cuts it along the outline
  (`render/groundShader.ts`): the turf's ragged edge and the shadow under it, sand damp and wet towards the water, the
  path's worn middle. Those are multiples of the painted colours, so the seasons need nothing extra. `buildChunkGeometryData` turns a chunk into quads; animated water quads carry a
  u stride and the shader adds `stride × uFrame`.
- **Objects:** `objectSpriteKey` picks each object's sprite (fence pieces by neighbouring
  fences, otherwise a stable variant); `placeObjectSprites` stands sprites on the bottom edge
  of their footprint (big trees: 32×32 over a 2×1 trunk row; giant trees: 48×48 over 2×1,
  crown spilling one tile sideways; cottage: 96×96 over 6×4). One
  `InstancedMesh` per sprite key with the shared `spriteMaterial` (instancing-aware); flowers
  are 4-frame strips animated by the objects material's own `uFrame`.
- **Style:** classic handheld-RPG-inspired, original, painted in code: colour ramps
  (outline → dark → base → light → highlight), soft dark-green/brown outlines, trees
  and bushes (`assets/paintTrees.ts`, a clearly different shape per variant) painted by
  `assets/leafage.ts`: a few big rounded boughs lit from the top-left, each shading the one behind,
  with many small leaf clumps laid over them; pines in drooping tiers; bark with roots. Give a tree only
  palette-ramp colours (`PALETTE.oak`/`pine`/`leafy`): the seasons recolour those. The flower arch and
  beds use the older leaf clusters (`paintLeafCrown` in `assets/foliage.ts`).
- **Wood, iron and stone:** the village's things are built from `assets/timber.ts` (boards and uprights
  with grain; `rimAround` draws an outline that takes its colour from what it goes round, softer on
  the lit side) and rocks from `assets/stonework.ts` (lumps cut into flat faces, moss). Lamp glass and the
  stall's produce must keep the exact palette colours: night glow and the seasons look for them.
- **Characters:** letter maps, one file per character (`assets/farmerParts.ts` and so on: heads, clothes,
  palette), registered by look in `villagerParts.ts`. `characterBodies.ts` holds the builds (`SLIM`,
  `MEDIUM`, `STOUT`); `dressed` turns one into somebody's clothes by changing letters, in every arm
  pose at once. `legs` and `skirt` in `CharacterParts` give narrower legs, a long dress or coat tails.
  `paintLetters.ts` paints them: `characterColours.ts` works out lights and deep shades a palette leaves
  out, and draws each bit of outline (`o`) as a darker shade of the parts beside it. Eyes are `X` over `i`
  on the `eyeRow`, which is what blinking looks for; `x` is taken by the skate blades.
- **Animals:** soft shapes on a letter grid (`assets/softShapes.ts`: ellipses, rounded strokes, an
  automatic outline), painted by `assets/paintCreature.ts`: each part is lit along its top-left edge and
  shaded along its lower right, and the outline is a darker shade of the fur, wool or feathers it goes
  round. They are drawn chubby (round bellies, short legs, big heads); `paintCreature.test.ts` checks that,
  and that nothing is cut off at the edge of its picture. Eyes, noses and beaks are `details` (unlit).
- **Farm:** the shelter, hen house and windmill (`paintPasture`, `paintCoop`, `paintWindmill`) use the houses'
  roofing and stones. The windmill's four sails must look alike: the frames cover one quarter turn and repeat.
- **Shore:** the lighthouse and the windmill share their round walls, tower windows and stone doorways
  (`assets/paintTowerParts.ts`). The lookout's floor keeps exactly the `PALETTE.dock` tones and the lighthouse's
  dome the `PALETTE.roof` ones, because the winter snow finds them by those; the tower's red bands use other
  reds. Lamps are `lampShade` (night glow). `paintShore.test.ts` checks these.
- **Houses:** roofs are laid tile by tile with `assets/roofing.ts` (`layRoof`, only in the roof's own
  `roofTones`, so the winter snow finds them), stone and brick with `assets/masonry.ts` (`chimney` has three
  builds), straw with `assets/paintThatch.ts`. Window and lantern glass keeps the exact palette colours
  (night glow). `roofing.test.ts` checks sizes, glass, roofs and that smoke leaves from a chimney.
- **Rooms:** furniture takes its colours from `assets/roomTones.ts` (`ROOM`: oak, walnut, stone, linen, clay)
  and its soft outline from `timber.ts`. The floor, walls, chairs, lamp and plants are shared with the inn and
  the bakery. Lamp shades, flames and window glass must keep the exact palette colours (night glow), and
  nothing else may use them; the panes must stay under `WINDOW_NIGHT_KEY`; the table's ends stay clear for
  the tea (`render/CottageTea`). `paintRooms.test.ts` checks the colours and the panes. The inn's hearth and
  the baker's oven share their flames (`assets/paintFlames.ts`), and the hearth its stones and beam with the
  cottage's (`paintHearths.ts`). Bowls of soup must land on a table or the counter, and the loaves that steam
  on the baker's counter stand at `COUNTER_LOAVES` (`paintInnAndBakery.test.ts` checks both).
- **Player frames:** 19 per direction in `PLAYER_FRAMES` order: stand, breath, blink, an
  8-frame walk and an 8-frame run cycle (`assets/playerFrames.ts` composes them from head,
  torso and leg parts with a 1 px body bob; run frames add pumping arms and an airborne frame).
  Side-view legs are drawn by `assets/sideLegs.ts` from foot positions (near leg light, far leg
  dark, outlines added), so the legs really scissor and swap each step; runs reach further,
  kick up, drive the knee and set the hips a pixel back (lean). The cycles advance with `player.strideDistance` (pixels walked; walking
  speed when pushing against an obstacle), one cycle per `walkCyclePx` / `runCyclePx`, so
  feet don't slide. Standing: a slow breath (`breathCycleSeconds`) with an occasional blink.
- **Music:** `ui/MusicToggle` (top-left button, M key) owns a `createMusicPlayer` built
  from `assets/chillTune.ts` (passed in by `IslandGame`, since UI can't import assets). It
  starts on the first key press or click (browser autoplay rules), fades on mute, suspends
  the audio clock while muted or while the tab is hidden, and remembers mute in
  `localStorage` (`island.musicMuted`). A Web Worker timer (`ticker.ts`) tops up a 0.6 s queue
  of notes on the audio clock, so a busy main thread never makes the music stutter; the loop is
  unrolled on that clock, so the last bar flows straight into bar 1. Every note fades to zero
  before its source stops (no clicks).
- **Depth:** terrain z = 0 (layers draw in index order), flat decorations z = 0.5, standing
  sprites `standingSpriteZ(footYPx) = 1 + footYPx × 0.01` — the depth buffer puts things lower
  on the map in front, so crowns and the cabin roof cover whatever stands behind them. All
  materials use hard alpha (`alphaTest` / `discard`), so nothing needs sorting.
- **Camera:** `PixelPerfectCamera` (shared) keeps whole device pixels per source pixel, snaps
  to the device-pixel grid (half-pixel fix for odd buffers) and clamps to the map. The scale is
  `autoPixelScale` (~20 tiles across, ≥11 tall) plus a zoom offset that starts at
  `render.defaultZoomSteps` (−3, the user's preferred wider view) and changes with +/− within
  the min/max scale; driven by `FollowCamera`.
- **Soft shadows:** `shadow_*` sprites are the only translucent art. `placeObjectShadows`
  puts one under each standing kind (offset down-right; light from the top-left) at
  `SHADOW_Z` (between terrain and decorations); `createShadowMaterial` blends them with a
  strict depth test, so overlapping shadows never get darker and anything standing hides
  the shadow beneath it. The player has its own shadow mesh. Late in the afternoon they stretch to
  the east (`core/systems/longShadows.ts` `shadowsAt`: length and strength; `goldenHour` in config):
  `DayNightLighting` eases both into the shared `LightingUniforms`, and the shadow shader moves each
  quad's right edge out by whole pixels, the left staying at the foot. `afloat` shadows (clouds, birds
  in flight) don't stretch. The light itself: `GOLD` in `dayNight.ts`; `winterTint` keeps a low sun
  warm and rosy over snow.
- **Grass patches:** `createTilemapMaterial` shades grass quads (vertex flag `patchable`,
  set for `tile_grass*`) where a bilinear-sampled per-tile
  noise texture plus a 4×4 Bayer dither per art pixel passes a threshold, and warms them where it is
  low (sunny patches; never on snow, which would turn cream): organic, pixel-dithered patches with no
  tile seams.
- **The sea:** `tile_deep_sea` and `tile_shallow_sea` hold only ripples on one flat blue; the tilemap
  shader (`render/seaShader.ts`) colours them. `seaDepth.ts` works out how far each half-tile is from the
  shore (an exact distance transform, softened) and uploads it as a small float texture; quads are flagged
  `SEA_PART.water`. Per art pixel the shader picks one of `PALETTE.seaDepths` (dithered
  between), then adds waves (bands of equal depth moving inshore, broken up by noise, a foam line that runs up and
  down the curved beach, calmer in narrow coves), longer swells further out, sun glints, winter's cold and the summer glow. `seaMood.ts` (pure) says how
  much of each, once a frame. The seasons don't recolour the sea's tiles in the atlas.
- **The lake** is coloured the same way (`render/lakeShader.ts`; its depth is the green channel of the same
  texture, `lakeDepth`: under the dock and on up the brook too). Its waterline is a line of equal depth
  (`render.lake.shoreTiles`), so it curves round the tiles' steps: outside it the shader leaves the outer few pixels of the lake's tiles out, and the sand
  underneath shows (still lake to walk on), then a thin lapping line of foam, then
  `PALETTE.lakeDepths`. `lakeDepth` is never more than the true distance to land, or the line would break
  off at corners. What lies on the water (rain rings, stars, glints, skate marks)
  asks `render/openLake.ts`, so none of it lands on that beach. In winter the same depths are ice (`lakeIce`), and the atlas's still ripples its cracks.
- **The lake's mirror (D114):** `render/LakeMirror.tsx` draws the scene once more, without the flat and the flying things, into a
  small picture of the lake (a dot per map pixel; at most every `mirror.everySeconds`, and only while the lake is on screen). While
  `uMirroring` is 1, `MIRROR_VERTEX_SHADER` (`render/mirrorShader.ts`, in every standing sprite's material) turns a sprite over at its
  feet, which it knows from its depth. `render/mirrorShore.ts` (pure) says how far below each spot the water begins, and how far up the
  bank is. `lakeShader.ts` lays clouds, sunset colours and that picture under the ripples; rain and ice fade them.
- **Flower meadows:** worked out from the world when it's drawn, so the map file knows nothing of them.
  `core/systems/meadows.ts` picks the tiles (open grass you can walk to, by noise, in drifts), keeping off
  `core/game/eventGround.ts`: the ground the days need (**add a new event's place there**). `render/meadowPlants.ts`
  places the plants; each keeps its spot all year and turns to the next season at its own moment
  (`turnsAt`, `plantsOut`). One instanced mesh per sprite; `meadowMaterial.ts` rolls the wind over them and
  parts them round your feet. Art: `assets/paintMeadow.ts` (a set per season, not recoloured).
- **The orchard:** the trees and hives are map objects (`plantOrchard`). `core/game/orchardLife.ts` has their
  words by season and the apple you pick (`{ apple: true }`, `GameState.orchard.appleSeconds`; one thing in
  your hands at a time). `core/systems/bees.ts` (pure functions of time) gives each hive's bees their flowers and
  where they are; `render/OrchardLife` draws them and the autumn basket. `render/SnackInHand` draws the apple,
  and the bakery's bun.
- **Path lanterns:** `core/systems/pathLanterns.ts` picks their places when the game state is made (not on the
  map): beside the village's paths and the way to the cottage. They stand on the corners between tiles,
  because villagers and animals walk through the middles: nobody walks through one, nobody's route
  changes (taking up whole tiles made villagers late for their day), and only the player bumps into
  them (`LANTERN_BODY`). `render/PathLanterns.tsx` draws them and lights them in the lamp posts' wave
  (`lanternThresholds`).
- **Colour:** the canvas is `flat` + `linear`, so painted colours reach the screen unchanged
  (grass patches multiply grass pixels by `grassPatches.shade` or `sun`).
- **Cleanup:** the atlas texture, chunk geometries, both sprite materials and the sprite
  geometries are disposed in effect cleanups; R3F disposes JSX-declared objects.

## How-to guides

### Re-bake or redesign the island

1. Compare candidates: `npm run overview:island -- out.png 1 16` (contact sheet), then look
   closer at `/?seed=N` in `npm run dev` (a "Dev preview" badge shows).
2. Bake the chosen seed: `npm run bake:island -- N` (or set `generation.authoringSeed`).
3. Review the diff of `data/island.map.json`, run `npm run check`, commit.
   Re-baking **replaces hand edits** — make generator changes first, hand edits last.

### Edit the island by hand

Edit `src/games/island/data/island.map.json`: change tile characters in a chunk's `rows`, or
add/remove `[kind, x, y]` entries in its `objects` (coordinates are local to the chunk).
`npm test` (`bakedIsland.test.ts`) tells you if an edit breaks an invariant.

### Grow the world

Add chunks to the map file and update `widthChunks`/`heightChunks`; every chunk inside the
rectangle must exist. Growing east/south only needs new chunks; growing west/north means
shifting chunk coordinates (and `spawn`) by the added amount. If the world gets large,
the next step is loading chunks on demand instead of one JSON import (see ROADMAP).

### Add or change a sprite

1. Paint it in the matching `assets/paint*.ts` file (16×16 per tile; standing sprites keep
   their feet on the bottom row and may be taller, e.g. trees 16×32, the cottage 96×96).
2. Return it as a `SpriteSource` with the key the registry uses (`spriteKey`, or `key.N` for
   variants; several frames = an animation strip with `WATER_FRAME_COUNT` frames).
3. `islandSprites.test.ts` checks every registry entry has its sprite.

### Add a kind of ground with its own outline

Give it a field in `render/groundFields.ts`, a `GROUND_PART` and its edge's look in `render/groundShader.ts`, and a
layer in `render/tileLayers.ts`. (Tiles that should simply be square need none of this.)

### Add something that gives light

`useLightSources(lighting, count)` in the component that draws it, then `shine(light, place, reach, strength)` every frame
(0 or `putOut` when it's off; multiply by `uLightsOn` so it fades in at dusk). Something on the map that is
`litAtNight` gets a light by itself (`render/stillLights.ts`). Draw the flame or lantern itself with the `DAYLIGHT` material.

### Add a page

1. Create `src/pages/MyPage.tsx` exporting `MyPage(): JSX.Element`.
2. Add a route in `src/app/router.tsx` (use `lazy` if it pulls in heavy code).

### Add a new game

1. Create `src/games/<name>/` with `core/`, `render/`, `ui/`, `state.ts`, `index.ts` and a
   root component composing render + UI. Export only the root component from `index.ts`.
2. Add a page wrapper and a lazy route (e.g. `games/<name>`) in the router, above the
   catch-all redirect. Decide how visitors find it: the island page deliberately has no site
   menu (D36), and the old games list was removed in M4 (D38).
3. Lint layer rules apply automatically through the `src/games/*/...` globs.
4. Reuse `shared/engine` (random, noise, grid, pathfinding) instead of copying it.

### Add a tile type

1. Add an id to `TileId` and a definition to `TILE_DEFINITIONS` (same index) in
   `core/world/tiles.ts`, including a unique `mapChar` for map files.
2. Produce it in a generation step, or paint it into the map file by hand.
3. Paint its sprite under `spriteKey` (see "Add or change a sprite"). If it
   should meet its neighbours along a curve, see "Add a kind of ground with its own outline".
   Collision and validation pick up `isWalkable`/`waterBody` automatically.

### Add an object type

1. Add the kind to `OBJECT_KINDS` and a definition to `OBJECT_REGISTRY` in
   `core/world/objects.ts`: category, footprint, `blocksMovement`, `spriteKey`, `mapColor`.
2. Place it from a step (`isAreaFree` / `addObject` in `generation/objectLayer.ts`) or add it
   to the map file by hand.
3. Paint its sprite under `spriteKey` (taller than the footprint is fine — it extends
   upwards; tree crowns are kept off reserved tiles). Categories `flower`, `grass` and `ground` (branches, stepping stones) are flat decorations; everything else
   stands and is depth-sorted by its footprint's bottom edge.

### Add a generation step

1. Create `core/generation/steps/<name>.ts` exporting a `GenerationStep`; copy any arrays you
   change; get randomness from `createStepRng(context, '<name>')`.
2. Insert it in `GENERATION_STEPS` (`pipeline.ts`); add tunables to `IslandConfig`.
3. If it introduces an invariant, add a check to `validate.ts` and a test. Re-bake.

### Add a system

Create `core/systems/<name>.ts` with a pure function that mutates game objects for one fixed
step (`(…, stepSeconds) => void`), test it with `systems/testWorld.ts`, and call it from
`stepGame` in `core/game/gameState.ts` in the right order (input → movement → animation).
Put new tunables in `IslandConfig`.

### Add a control

Add the action to `IslandAction` and a key to `ISLAND_KEY_BINDINGS` (`core/systems/controls.ts`),
read it in `readMovementIntent` (or a new intent reader), and update `ui/ControlsHint`.

### Add or change a layer rule

Edit the relevant block in `eslint.config.js` (one block per folder glob; globs must not
overlap) and add cases to `tests/layer-rules.test.ts`.
