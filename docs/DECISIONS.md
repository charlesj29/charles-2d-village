# Decisions

Lightweight decision records. Newest at the bottom. Format: context → decision →
alternatives → consequences.

## D1 — Stack (from the project brief)

- **Context:** long-lived TS project, website shell plus 2D top-down games.
- **Decision:** Vite, React, TypeScript strict, three + @react-three/fiber + @react-three/drei,
  react-router, zustand, simplex-noise (from M1), Vitest, ESLint + Prettier.
- **Alternatives:** Phaser/PixiJS for 2D (rejected in the brief in favour of Three.js inside
  React); Redux (heavier than zustand).
- **Consequences:** versions at M0: Vite 8, React 19.3, react-router 8, three 0.187 (pinned to 0.182 in M1, see D9), R3F 9,
  drei 10, zustand 5, Vitest 5, ESLint 10. `RouterProvider` is imported from
  `react-router/dom` (v8 API).

## D2 — npm instead of pnpm

- **Context:** pnpm was not installed and Node 26 no longer bundles corepack.
- **Decision:** use npm (user's choice).
- **Alternatives:** `npm i -g pnpm`.
- **Consequences:** `package-lock.json` is committed; commands are `npm run <script>`.

## D3 — TypeScript pinned to ~6.0

- **Context:** TypeScript 7 is current, but typescript-eslint 8.73 supports `>=4.8.4 <6.1.0`.
- **Decision:** pin `typescript@~6.0.3`.
- **Alternatives:** TS 7 without typed lint support (unsupported, may break lint).
- **Consequences:** revisit when typescript-eslint supports TS 7.

## D4 — Layer rules with `no-restricted-imports` regex patterns, tested

- **Context:** core must never import render/ui/app; the brief requires lint enforcement.
- **Decision:** one `no-restricted-imports` block per folder glob in `eslint.config.js`, using
  regex patterns matched against the import specifier (covers `@/` aliases and relative
  paths). `tests/layer-rules.test.ts` lints virtual files through the ESLint Node API to prove
  the rules fire.
- **Alternatives:** `eslint-plugin-boundaries` / `eslint-plugin-import` (extra dependencies);
  a fixture file excluded from lint (manual to check).
- **Consequences:** blocks for the same rule must not overlap (later flat-config blocks
  replace earlier ones). New layer folders need a block + test cases.

## D5 — Non-type-checked lint presets

- **Context:** typed linting slows lint and complicates linting virtual files in tests.
- **Decision:** `tseslint.configs.strict` + `stylistic` (no type information).
- **Alternatives:** `strictTypeChecked` (catches floating promises etc., slower).
- **Consequences:** can be upgraded later if async code grows.

## D6 — Game metadata in `src/games/catalog.ts`

- **Context:** the games list page should not pull a game's code (and Three.js) into the main
  bundle just to show a card.
- **Decision:** a plain-data `GAME_CATALOG`. Pages may import it alongside each game's
  public `index.ts`. Game routes are lazy-loaded.
- **Alternatives:** export metadata from each game's `index.ts` (relies on tree-shaking to
  keep Three.js out of the main chunk).
- **Consequences:** adding a game = catalog entry + route + page wrapper. (Since D15 the
  island itself lives at `/`.)

## D7 — Chunk-size warning limit 1200 kB

- **Context:** the lazy island chunk is ~920 kB minified (~245 kB gzip), almost all three +
  R3F. Vite warns above 500 kB.
- **Decision:** raise `build.chunkSizeWarningLimit` to 1200 kB.
- **Alternatives:** manual vendor chunk for three (still >500 kB alone).
- **Consequences:** the warning will still catch accidental large growth.

## D8 — `simplex-noise` for procedural generation

- **Context:** coastline, lake edge, forests and flower patches need smooth, seedable noise.
- **Decision:** `simplex-noise` 4 (listed in the brief's stack), seeded through our own
  mulberry32 RNG, wrapped in `shared/engine/noise.ts` (fractal octaves, normalised to 0..1).
- **Alternatives:** writing our own simplex/Perlin (more code to test, no benefit).
- **Consequences:** tiny, dependency-free, tree-shakeable. Only `noise.ts` imports it.

## D9 — three pinned to `^0.182.0`

- **Context:** three r183 deprecated `THREE.Clock` and logs a warning when one is created.
  `@react-three/fiber` 9.8.2 (latest stable) still creates a Clock, so every page load warned.
  The fix is only in R3F 10, which is alpha.
- **Decision:** pin `three` and `@types/three` to `^0.182.0` (which for 0.x means `<0.183`).
- **Alternatives:** accept the console warning (breaks "no console warnings"); R3F 10 alpha.
- **Consequences:** revisit when a stable R3F release stops using Clock.

## D10 — One RNG stream per generation step

- **Context:** with a single shared RNG, changing how many random numbers one step draws
  reshuffles every later step, so tuning trees would move the cabin.
- **Decision:** each step uses `createRng(deriveSeed(seed, stepName))`. Retries use
  `deriveSeed(seed, 'retry-N')`.
- **Alternatives:** one RNG threaded through the context.
- **Consequences:** steps can be tuned in isolation. Determinism still holds per seed.

## D11 — World as flat typed arrays plus an object list

- **Context:** 128×128 tiles; generation, validation (BFS) and rendering all scan the grid.
- **Decision:** `terrain: Uint8Array` (TileId), `occupancy: Int32Array`, `blocked: Uint8Array`,
  row-major, y down; objects as `{ id, kind, x, y }` records. Pipeline steps copy the arrays
  they change (pure steps, ~16 KB copies).
- **Alternatives:** 2D arrays of tile objects (more allocation, slower, harder to serialise).
- **Consequences:** fast and serialisable. Accessors handle `noUncheckedIndexedAccess` with
  `?? fallback`.

## D12 — Validation: independent checks with issue codes; spawn at the door

- **Context:** the brief requires invariants and deterministic retries.
- **Decision:** `validate.ts` runs small checks returning `{ code, message }`. The spawn is the
  tile in front of the door, so "door reachable" is trivially true. A stronger check is added:
  at least `minReachableShare` of walkable land must be reachable from the spawn, so the
  player is never boxed in by forest. Tests re-implement the invariants independently and
  also feed deliberately broken contexts to the validator.
- **Alternatives:** throwing on the first failure (less useful for tuning and error messages).
- **Consequences:** the error panel can list every failed rule; tuning showed 0 failures and
  ~1.0 attempts per seed over 100 seeds.

## D13 — M1 preview rendering: one DataTexture plane

- **Context:** M1 only needs to show the generated map; M2 brings real sprites.
- **Decision:** a single plane textured with a 128×128 `DataTexture` (one texel per tile,
  nearest filtering), colours from the registries' `mapColor`, magenta spawn marker, and a
  drei `OrthographicCamera` zoomed to fit. 1 world unit = 1 source pixel already, which M2's
  pixel-perfect camera builds on.
- **Alternatives:** one mesh per tile (16k meshes, far too slow); building the M2 tilemap now.
- **Consequences:** one draw call, trivially 60 FPS; replaced in M2. `mapColor` stays useful
  for a future minimap.

## D14 — The live world is a baked, chunked map file (user decision)

- **Context:** the user wants the same island on every visit, designed to be pleasant to
  stroll, and expandable later. A fixed seed generated at runtime would silently change the
  whole layout whenever generation code changes.
- **Decision:** the generator becomes an authoring tool. `npm run bake:island [-- seed]`
  writes `src/games/island/data/island.map.json`; the game only parses that file. Format v1:
  square chunks (32×32) with chunk coordinates, terrain rows as strings (one `mapChar` per
  tile), objects as `[kind, localX, localY]`, written one row/object per line. A strict
  parser reports precise errors; a test asserts the committed file passes every invariant.
- **Alternatives:** fixed seed at runtime (fragile); binary/base64 terrain (smaller, but not
  readable or diffable); Tiled editor format (needs an external tool now — possible later).
- **Consequences:** layout is stable and hand-editable; growing the world = adding chunks.
  Re-baking overwrites hand edits. The map JSON is bundled into the world chunk (fine at
  192×192; load chunks on demand if the world becomes much larger).

## D15 — The site opens straight into the world (user decision)

- **Context:** the user doesn't want "choose a game → generate"; visitors should land in the
  world.
- **Decision:** `/` is the full-screen world (lazy route with a full-screen loading screen as
  `HydrateFallback`), with a small floating `SiteMenu` (Games). `/games` stays inside the site
  layout for future games; `/games/island` redirects to `/` keeping the query string (a
  `<Navigate>` component — a loader-only route made react-router warn). `HomePage` removed.
  `?seed=` previews are honoured only when `import.meta.env.DEV`.
- **Alternatives:** home page with a Play button; world behind the home page text.
- **Consequences:** the island's catalog entry points to `/`.

## D16 — 192×192 map, authoring seed 1 (user decision + curation)

- **Context:** the user chose 192×192 (brief default 128×128).
- **Decision:** generator retuned for 192 (noise scales, edge band, bigger and more irregular
  lake, forest scales). Seed 1 picked from ~24 candidates rendered as contact sheets: cabin
  beside the lake, forested peninsula beyond it, sandy western bays, trails crossing north.
- **Consequences:** about 3–4 minutes to walk across at the planned speed.

## D17 — Stroll features: trails, dock, rocks; no stream

- **Context:** the user delegated which features make the island nicer to walk.
- **Decision:** dirt trails (A* with noise-perturbed costs from the cabin door to the dock
  and to the closest and farthest beaches; trails merge because existing trail is cheap;
  only grass becomes path so trails fade into sand), a 4-plank dock built from the shore
  into open lake water on the cabin's side, rock outcrops. Smooth shorelines (autotiling) are
  part of M2. New validation: a dock exists; every trail and dock tile is reachable.
- **Alternatives:** a stream from the lake to the sea — rejected, it breaks the brief's "lake
  does not touch the sea" invariant; a spring-fed stream into the lake looked unmotivated.
- **Consequences:** `shared/engine/pathfinding.ts` (A*) is available for NPCs later.

## D18 — Sprites painted into pixel buffers, one DataTexture atlas, exact colours

- **Context:** the brief asks for code-generated placeholder art behind an atlas interface
  that real sprite sheets can replace later.
- **Decision:** sprites are painted into a pure-TS `PixelCanvas` (no DOM canvas, so painting
  is unit-tested and deterministic), shelf-packed into one power-of-two image with a 1 px
  extruded border (no seams with nearest filtering), uploaded as a `DataTexture`. Rendering
  asks `atlas.frame(key)`; variants use `base.N` keys; animations are horizontal strips.
  The canvas uses R3F's `flat` + `linear` modes so palette colours reach the screen unchanged.
- **Alternatives:** HTML canvas 2D (DOM-only, not testable in Node); per-sprite textures
  (many texture binds, no batching); sRGB pipeline (colours shift slightly unless carefully
  managed).
- **Consequences:** swapping in PNG sheets = produce `SpriteSource`s from images with the same
  keys.

## D19 — Chunked tilemap geometry; water animated in the shader

- **Context:** 192×192 tiles with up to several layers each; must hit 60 FPS.
- **Decision:** one merged `BufferGeometry` per 32×32-tile chunk (36 meshes, frustum-culled),
  one quad per tile layer, a single `ShaderMaterial`. Animated tiles carry a per-vertex u
  stride; one `uFrame` uniform advances all water — no per-frame CPU work or buffer updates.
- **Alternatives:** one mesh per tile (far too many draw calls); a tile-index texture with a
  custom tile shader (fewer vertices but autotile layering gets complex); updating UVs on the
  CPU every frame.
- **Consequences:** ~240 FPS on GPU in headless Chrome. Every animated strip must have
  `WATER_FRAME_COUNT` frames (tested).

## D20 — Smooth shorelines with edge/corner overlays

- **Context:** square terrain edges look blocky; the user delegated "smooth shorelines".
- **Decision:** each tile has an `edgePriority` (grass 3 > sand/path 2 > shallow water 1 >
  deep water 0). A tile gets transparent overlays of each higher neighbour's material: an edge
  piece per touching side and a rounded corner piece for diagonal-only contact. Overlays are
  painted once facing north and rotated. Sand onto water gets a foam fringe, grass a darker
  rim, water-on-water a dither. The dock uses `underlay` (it behaves like lake shallows for
  edges and draws its planks on top).
- **Alternatives:** full 47-tile blob autotiling or marching-squares sets per material pair
  (much more art); dual-grid tiling.
- **Consequences:** adding a material that should spill = an `edgePriority` plus an entry in
  `EDGE_STYLES`. Inner corners are square (two edges overlapping) — acceptable.

## D21 — Objects: instanced meshes, depth from the sprite's base

- **Context:** ~4,000 objects; characters must pass behind tree crowns when above them.
- **Decision:** one `InstancedMesh` per sprite key (about a dozen draw calls), one shared
  `MeshBasicMaterial` with `alphaTest`. Standing sprites get `z = 1 + footYPx × 0.01`
  (`standingSpriteZ`), so the depth buffer orders them by where they touch the ground; flat
  decorations (flowers, tufts) sit at a fixed z under everything standing. No sorting needed.
- **Alternatives:** sorting transparent sprites every frame; render order by y.
- **Consequences:** the player (M3) just uses `standingSpriteZ(feet)`.

## D22 — Pixel-perfect camera: whole device pixels per source pixel

- **Context:** sprites must not blur or shimmer.
- **Decision:** `pixelScale = round(cssPixelScale × devicePixelRatio)` device pixels per world
  unit (zoom = pixelScale / dpr); camera position snapped to `1 / pixelScale` with a half
  device pixel shift when the drawing buffer has an odd size; view clamped to the map. Lives
  in `shared/render` (`pixelPerfect.ts`, `PixelPerfectCamera.tsx`) for other games.
- **Alternatives:** dpr = 1 with CSS `image-rendering: pixelated` (uneven pixels at
  fractional dpr); fractional zoom (blur).
- **Consequences:** zoom changes in whole steps (+/−).

## D23 — Temporary free-look camera in M2

- **Context:** M2 has no player yet, but the whole island must be viewable.
- **Decision:** `FreeLookCamera` (arrow keys/WASD pan, +/− zoom) starting at the spawn, with an
  on-screen hint. Keyboard handling lives in the render layer only because it is temporary.
- **Consequences:** M3 replaces it with core input + a follow camera and deletes
  `FreeLookCamera.tsx` and `ui/LookAroundHint.tsx`.

## D24 — Classic handheld-inspired art style, original and code-painted (user decision)

- **Context:** the user asked for more classic pixel art, using Pokémon Emerald as a style
  reference without plagiarism.
- **Decision:** keep painting every sprite in code, adopting only general traits of the era:
  bright saturated ramps (outline → dark → base → light → highlight), dark coloured outlines,
  clumpy top-left-lit foliage (`assets/foliage.ts`), patterned ground tiles, wave-glyph water.
  No tiles, sprites, palettes or layouts are traced or copied from any game.
- **Consequences:** the atlas keys are unchanged, so real sprite sheets can still replace the
  painted art later.

## D25 — Big trees, mixed forests, crowns kept off reserved tiles

- **Context:** the user wanted trees up to 4 tiles, and forests that are sometimes dense,
  sometimes loose.
- **Decision:** big trees have a 2×1 trunk footprint (blocks) and a 32×32 sprite whose top
  row is walk-behind crown. Dense canopy: big trees on a staggered 2-tile grid where forest
  noise exceeds `denseThreshold` and a low-frequency character noise exceeds
  `characterThreshold`; other forest is a loose big/small mix; meadows get rare trees and
  bushes. Tree crowns may not overhang reserved tiles (trails, cabin yard).
- **Consequences:** forests read as classic canopy walls in places and as groves elsewhere;
  trails and the fence are never hidden.

## D26 — Handheld-like automatic zoom

- **Context:** the user chose a closer, handheld-like view.
- **Decision:** `autoPixelScale(bufferWidth, bufferHeight)` picks the whole-number pixel scale
  that shows about `targetTilesAcross` (20) tiles, reduced if fewer than `minTilesTall` (11)
  rows would fit; +/− adds an offset. Still pixel-perfect (D22).
- **Consequences:** sprites look big and chunky on any screen; M3's follow camera reuses it.

## D27 — One sprite shader for tiles and objects; animated objects

- **Context:** flowers should sway; objects used a plain `MeshBasicMaterial`.
- **Decision:** `spriteMaterial.ts` (renamed from `tilemapMaterial.ts`) supports instancing;
  objects carry an `animStride` attribute like tiles. Tiles and objects use separate material
  instances so water (3 frames) and flowers (4 frames: rest, right, rest, left) keep their
  own timing.
- **Consequences:** any object can animate by being a strip with `FLOWER_FRAME_COUNT` frames.

## D28 — Cabin yard: fence and mailbox as objects

- **Context:** the user picked a fence and mailbox at the cabin.
- **Decision:** a `decorateCabin` step places `fence` objects around the cleared front yard
  (skipping trail tiles, so there is always a gate) and a `mailbox` beside the door. Fence
  sprites are chosen at render time from 16 connection pieces (`objectSpriteKeys.ts`).
- **Consequences:** fences elsewhere later just need `fence` objects; they connect
  automatically.

## D29 — Fixed 60 Hz logic with render interpolation

- **Context:** movement must be frame-rate independent (brief) and smooth on 60–144 Hz screens.
- **Decision:** `advanceClock` runs whole 1/60 s steps from an accumulator (max 5 per frame,
  backlog dropped after stalls, 1e-9 rounding tolerance); the player keeps its previous
  position and rendering interpolates with the leftover fraction.
- **Consequences:** identical results at 30/60/144 fps (tested); systems take `stepSeconds`.

## D30 — Input as ordered actions; 8-way movement, 4-way facing

- **Context:** WASD/arrows with 4-direction facing; sliding along walls needs diagonal input.
- **Decision:** `shared/engine/input.ts` maps key codes to actions and keeps press order; the
  island reads a `MovementIntent` (dx, dy, run, facing = most recently pressed direction).
  Diagonals are normalised to the same speed. Key listeners live in the render layer
  (`useKeyboardInput`); everything else is pure and tested.
- **Alternatives:** grid-locked tile-by-tile movement (classic, but the brief asks for smooth
  movement with sliding).
- **Consequences:** gamepad/touch can feed the same actions later.

## D31 — Collision: feet hitbox, axis-separated, corner nudging

- **Context:** tile collision with smooth movement and wall sliding; the 3/4 view means the
  body may overlap things behind it.
- **Decision:** a 10×6 px hitbox at the feet is tested against `world.blocked` (out of bounds
  = blocked). X then Y move separately; a blocked axis stops flush at the tile edge. When
  walking straight into an obstacle whose corner is within 5 px, the player is nudged
  sideways around it.
- **Consequences:** no snagging on tree edges; big-tree crowns stay walk-behind.

## D32 — Player art as character pixel maps

- **Context:** the character must match the user's choices and the classic style.
- **Decision:** 16×24 frames written as one-character-per-pixel maps with a small palette
  (`assets/playerPixels.ts`): front, back and side upper bodies, three leg poses each; left is
  the mirrored right. Painted into atlas strips `player_<direction>` (stand, left step, right
  step).
- **Consequences:** the character is easy to edit by hand; tests reject malformed maps.

## D33 — Smooth, pixel-perfect follow camera

- **Context:** the camera should follow smoothly yet keep sprites crisp.
- **Decision:** `FollowCamera` eases towards the player's interpolated position (aimed 8 px
  above the feet) with `approach` (frame-rate independent), then `PixelPerfectCamera` snaps and
  clamps. The player sprite is drawn at whole pixels.
- **Consequences:** replaces the temporary free-look camera (D23).

## D34 — Character redesign in a chibi handheld style (user request)

- **Context:** the user shared a classic handheld-RPG hero sprite sheet as the look they want.
- **Decision:** match the style, not the character: chibi proportions, wide overhanging visor,
  side hair tufts, 2-px eyes, thick outline, swinging arms, big backpack — in the user's own
  colours (orange cap/jacket, dark brown hair, brown backpack). Frames are composed from head,
  torso-with-arms and leg parts; symmetric views mirror the step frame.
- **Alternatives:** tracing the reference sprites (not acceptable: copying a game's character).
- **Consequences:** same 16×24 size, keys and walk cycle, so no code outside the pixel maps
  changed.

## D35 — Initial camera: three zoom steps out (user preference)

- **Context:** the user found the handheld-like default (D26) too close; their ideal view was
  the default after pressing "−" three times.
- **Decision:** keep the automatic framing and start with a zoom offset of
  `render.defaultZoomSteps = -3`. This reproduces exactly that view for the user's window,
  whatever its size. Offsets are clamped to the scale limits.
- **Alternatives:** a fixed "tiles across" target — it can't match "three steps out" on every
  window, because the old framing was sometimes height-limited.
- **Consequences:** on small windows the view may reach the minimum scale (1); +/− still work.

## D36 — No site chrome on the island (user decision)

- **Context:** the user wants the URL to "teleport" visitors straight into the game.
- **Decision:** remove the floating "Games" menu (it amended D15). `/` renders only the game
  (canvas + controls hint). `/games` and the catalog stay for future games, reachable by URL.
- **Consequences:** if more games are added, how visitors discover them needs a new decision
  (e.g. an in-game sign or a pause menu).

## D37 — Bigger 5×3 cabin, pinned with an authoring anchor (user request)

- **Context:** the user asked for a slightly bigger cabin (wider, same roof height, two
  windows) with the door still at the top of the trail.
- **Decision:** footprint 5×3 (sprite 80×64), door in the middle tile. `placeCabin` takes an
  optional `cabin.anchor` (authoring hint): pick the suitable site nearest it instead of a
  random one. Anchored at (113, 106) so the door front stays at (115, 109).
- **Alternatives:** re-bake without an anchor — the cabin moved 16 tiles and the dock and
  trails moved with it.
- **Consequences:** landmarks can be pinned while placement rules evolve. Scatter steps still
  use one random stream per step, so reserving different tiles reshuffles nearby rocks,
  trees and flowers (ROADMAP: per-tile hashing would keep them stable).

## D38 — M4 interface and site choices (user decisions)

- **Context:** M4 polish; the user answered a list of questions.
- **Decision:** the controls hint fades (CSS) once `hasStartedWalking` is set; no place name;
  tab title "chilling"; loading screen cycles "Cooking…" / "Doing its magic…"; the F3 overlay
  shows FPS and the player's tile in every build (sampled every 250 ms while open); R is a
  dev-only random preview; the `/games` page, site `Layout`, 404 page and games catalog are
  removed and every unknown address redirects to `/`; touch-first devices see "Best played
  with a keyboard" (pure CSS media query).
- **Alternatives:** the brief's dev-only overlay with collision tiles; keeping a hidden games
  list for future games.
- **Consequences:** zustand now holds two UI flags. Adding another game means re-adding a
  route and choosing how visitors discover it.

## D39 — Dev-only renderer hook for performance and cleanup checks

- **Context:** M4 asks for a 60 FPS check and a resource-cleanup check.
- **Decision:** in dev builds `GameCanvas` sets `window.__islandRenderer` (the WebGL
  renderer); `scripts/browser-check.mjs` reads `renderer.info` via `CHECK_EXPR`.
- **Consequences:** results (M4): 31–34 draw calls, ~26k triangles, 1 texture, 2 programs,
  memory flat across repeated island regenerations; ~240 FPS uncapped on GPU (headless). The
  hook is absent in production (verified).

## D40 — 4-way movement: the last pressed key wins (user decision)

- **Context:** with 8-way movement (D30), holding A+W walked diagonally; the user wants the
  classic feel of one active direction.
- **Decision:** `readMovementIntent` uses only the most recently pressed direction that is
  still held (`latestHeld`): one unit step, no diagonals; releasing it falls back to the
  previous held key; opposite keys don't cancel. Supersedes the 8-way part of D30.
- **Consequences:** wall sliding along diagonals no longer happens in play (the movement
  system still supports it); corner nudging (D31) keeps tight spots easy to walk through.

## D41 — Soft cast shadows as the one blended sprite layer

- **Context:** the visual overhaul reference grounds every object with translucent shadows;
  all sprites so far used hard alpha.
- **Decision:** semi-transparent `shadow_*` sprites drawn at `SHADOW_Z` with
  `createShadowMaterial` (transparent, depth write on, `LessDepth`). Overlapping shadows at
  the same depth reject each other, so they never double-darken; standing sprites (closer to
  the camera) hide shadows under them. Placement per object kind lives in
  `render/objectShadows.ts`.
- **Alternatives:** opaque darker-grass patches baked into sprites (wrong over sand/paths);
  a render-to-texture shadow pass (more machinery for the same look).
- **Consequences:** CLAUDE.md "hard alpha only" now names this exception.

## D42 — Grass patches dithered in the tilemap shader

- **Context:** large meadows looked tiled; a first attempt swapping whole tiles to a darker
  set produced hard square patches.
- **Decision:** a per-tile noise texture sampled with bilinear filtering, compared per art
  pixel against a 4×4 Bayer matrix, shades grass quads (flagged per vertex) by a constant
  factor. Patch edges are pixel-dithered and ignore tile borders.
- **Consequences:** grass pixels in patches are a multiplied tone of the palette colour;
  tunables in `render.grassPatches` (noise, threshold, shade, sunny, sun, ditherSpread; the sunny
  patches came with D90).

## D43 — Leaf-cluster crowns and a 3-tile-wide giant tree

- **Context:** the reference's trees have dense round crowns made of many small leaf
  clusters; ours were a few big clumps that looked flat.
- **Decision:** crowns are a jittered grid of small clusters plus a rim ring
  (`leafClusters`), lit at two scales (whole crown and each cluster from the top-left); a dark
  crease is drawn only under a cluster that sits behind another, so it reads as layered
  foliage instead of a pebble mosaic. New kind `tree_giant` (48×48 sprite on the same 2×1
  trunk footprint, `trees.giantShare` of the broadleaf big trees). Crown extents per kind
  (`CROWN_EXTENTS` in `scatterTrees`) keep crowns off reserved tiles (fence, trails, yard).
- **Consequences:** collision is unchanged (trunk row only); the giant crown is walk-behind.

## D44 — Reference-style 6×4 cottage (user decision)

- **Context:** the user asked for a bigger cottage in the reference style, door on the same
  trail tile.
- **Decision:** footprint 5×3 → 6×4, sprite 96×96: steep red tiled front gable with
  timber-framed plaster, a side wing with a lower roof and chimney, shuttered windows with
  flower boxes, a stone foundation and steps. The door is at footprint `{x: 2, y: 3}`;
  `cabin.anchor` moved to (113, 105) so the door still opens onto the same trail tile.
  The map was re-baked from the same seed (terrain, trails, dock and spawn unchanged).
- **Consequences:** the cottage blocks 24 tiles; its shadow is a dedicated `shadow_cabin`.

## D45 — Idle breathing as a fourth player frame

- **Context:** refine the explorer without redesigning it (user decision).
- **Decision:** a fourth frame per direction where the head sinks one pixel into the
  shoulders; standing still alternates it with the standing frame every
  `player.breathFrameSeconds` (0.7 s). Outlines softened to dark brown; the player gets a
  soft shadow like every other standing thing (D41).
- **Consequences:** `PLAYER_FRAME_COUNT = 4`; walking resets the idle timer.

## D46 — Rocky ledges as a terrain tile on south-facing sea coasts

- **Context:** the overhaul asked for rocky ledges where grass meets the beach, impassable,
  with beaches still reachable (user decision). No raised plateaus or stairs.
- **Decision:** a new tile `Cliff` (`^` in map files, not walkable, land). `placeLedges`
  runs after the trees (so forests aren't reshuffled) and turns noise-picked runs (≥ 2 tiles)
  of free coastal grass into ledges where the beach below is connected to the sea (never the
  lake shore), away from trails. Runs that would cut a beach off are dropped; validation adds
  `beach-cut-off`. Ledges rank with grass (priority 3) and have no edge art: each piece paints
  its own grass lip, a face of top-left-lit boulders (`paintClumps`, painted on a padded canvas
  so runs join without seams) and its shaded beach foot; ends round off against grass or sand
  (`cliffPieceKey`). `tileLayersAt` now treats a higher neighbour as spilling over only if it
  has edge art, so beach corners beside a ledge still round off.
- **Alternatives:** a ledge object over grass (the grass edge on the beach below would show a
  green rim under the rock); letting the grass edge drape over a lower-priority ledge (ate a
  third of the face's 16 px).
- **Consequences:** the face is one tile high; seed 1 has 43 ledge tiles.

## D47 — House props and woodland litter

- **Context:** the overhaul asked for props by the house and sparse stumps and fallen branches.
- **Decision:** `decorateCabin` places a fixed yard layout (bush, flower pot, barrel, sign,
  stepping stones, wood pile) relative to the cottage, only on free grass inside the reserved
  cabin area, so trails stay clear and no later step's random stream shifts.
  `scatterDeadwood` (after the trees) drops stumps (block, like rocks) and branches (flat,
  walkable, new `ground` category) on free grass with at least `deadwood.minNearbyTrees` trees
  within `deadwood.searchRadiusTiles`.
- **Consequences:** trees, rocks, fence, trails and spawn are identical to Phase 3 after the
  re-bake; only flowers/tufts (placed after the new steps) moved.

## D48 — Smooth player animation driven by distance walked

- **Context:** the user found the idle and walk/run animation sloppy: 3 walk poses on a timer
  (feet slid), running reused them, and breathing snapped the head down every 0.7 s.
- **Decision:** 19 frames per direction (stand, breath, blink, 8-frame walk, 8-frame run),
  composed in `assets/playerFrames.ts` from head/torso/leg parts with a 1 px body bob, new leg
  poses (lifted knee, run stride, tucked airborne pose) and pumping arms; side-view runs lean
  forward, and the airborne frames lift the whole figure a pixel above its shadow. The cycle
  advances with `player.strideDistance` (one cycle per 40 px walking, 60 px running), starting
  one frame in; pushing against an obstacle walks in place. Idle: a 2.6 s breath (the whole
  upper body sinks one pixel, proportions unchanged) and a blink every 3.7 s.
- **Consequences:** `walkFrameSeconds`/`runFrameSeconds`/`breathFrameSeconds` replaced by
  `walkCyclePx`, `runCyclePx`, `breathCycleSeconds`, `breathHoldSeconds`,
  `blinkEverySeconds`, `blinkSeconds`; `Player.animationTime` → `strideDistance`.

## D49 — Background music composed in code with Web Audio (user decision)

- **Context:** the user wanted looping chill music with no royalty or copyright issues and a
  mute button; chose "composed in code" over a CC0 recording, and the top-left corner.
- **Decision:** an original 16-bar lo-fi loop ("Island Breeze": C major, 72 BPM, swung
  eighths; electric-piano chords, bass, music-box melody, brushed drums, vinyl crackle) stored
  as data and synthesized live (`src/shared/audio`). A look-ahead scheduler on the audio clock
  keeps the loop seamless. It starts on the first key press or click (autoplay rules); the
  button and M toggle mute with a fade, the choice is kept in `localStorage`, and the audio
  clock is suspended while muted or while the tab is hidden.
- **Alternatives:** a CC0 audio file (richer sound, ~3–5 MB, a licence to track). No new
  dependency either way.
- **Consequences:** zero download size and no licensing; the sound is synth-like by design.
  The tune is verified by rendering it offline in Chrome (headless checks can't listen).

## D50 — Side-view legs drawn from foot positions

- **Context:** the user found the side walk/run sloppy, the run especially: its two leg shapes
  repeated in both halves of the cycle, so the legs didn't trade places and looked frozen.
- **Decision:** `assets/sideLegs.ts` draws each side frame from a near and a far foot (column and
  lift): 2 px trouser legs from hips a pixel apart, a shoe, automatic outlines, a seam where a
  far shoe meets the near leg. The walk goes contact → down → passing (knee up) → reach and then
  swaps legs; the run reaches further, kicks the back foot up, drives the knee and scissors in
  the air, with the hips set a pixel back so the body leans in. Arms swing against the near leg.
- **Follow-up (user feedback):** feet kicked too high, so every foot lifts at most one pixel
  (two put the shoe right under the waist); in the walk only the swinging foot lifts, as it passes.
- **Consequences:** the hand-drawn side stride/passing/run poses are gone (standing stays
  hand-drawn). Front and back views are unchanged.

## D51 — Lo-fi rebuild of the music, without stutter

- **Context:** the user heard the music as broken/stuttering and asked for full lo-fi with an
  infinite loop that joins beautifully. Causes found: random vinyl clicks read as glitches, a
  hard default compressor pumped on every hit, some notes stopped before their fade finished
  (pops), and the scheduler ran on a page timer that a busy frame can delay.
- **Decision:** a new 32-bar tune (user choice; F major, 75 BPM, swing 0.62, form A A B A′, jazzy
  ii–V chords and a minor iv; ~1:42) with a turnaround, rising pickup and drum fill in the last
  bar. Sound: warm electric piano with tape wobble, deep bass, mellow lead into a dotted-eighth
  echo, boom-bap drums with ghost notes, a muffled master (lowpass 4.2 kHz) with gentle glue
  compression and a soft tape hiss (user choice) instead of crackle. Engine: `musicGraph.ts`
  builds the mix on any context (so tests render the real sound offline), a Web Worker ticker
  with a 0.6 s look-ahead, envelopes that always end at zero, a 3 s fade-in on first start.
- **Consequences:** verified by rendering the whole loop plus the seam offline in Chrome: steady
  loudness (RMS 0.09–0.18 every second, the same across the seam), peak 0.61, no sample jump
  above 0.05 (no clicks). Supersedes the sound and tune parts of D49.

## D52 — Interaction with Space: facing reach, one-shot presses, a message box

- **Context:** the user wants interaction on E, starting with the mailbox ("it is empty"),
  later villagers; messages have no reply choices (user decision).
- **Decision:** interactions are data (`ObjectDefinition.interaction.message`). The target is
  whatever occupies the tile one reach past the feet hitbox in the facing direction, so you
  interact with what you look at. Input gains one-shot presses (`presses`, `consumePress`,
  `clearPresses` at the end of each step) so a tap counts once on the fixed step. An open
  dialog freezes the player; E closes it. The UI mirrors the message through zustand (set only
  on change); a floating "E" keycap sprite (`assets/paintUi.ts`) marks the target.
- **Follow-up (user feedback):** the key moved from E to Space; the floating keycap became a
  small bobbing down-arrow, and the dialog shows a blinking ▼ instead of a key name. The mute
  button drops focus after a click, so Space can't press it again.
- **Consequences:** villagers can reuse the same flow by providing a target and message.

## D53 — Day/night as one shared tint, window lights as hard-alpha overlays

- **Context:** the user asked for a day/night cycle with a button above the music button
  (chose: cycle Auto / Always day / Always night) and the F3 readout moved (chose bottom-left).
- **Decision:** the time of day lives in `GameState` and keeps running in every mode; lighting
  is a pure function of time and mode (long day and night, short warm dawn and dusk, smooth
  keyframes). Every world material multiplies by one shared `uTint` uniform, so relighting is a
  single per-frame write; mode changes ease in. Night windows are overlay sprites derived from
  each building's glass pixels, untinted and shown only while lights are on: they stay hard
  alpha (no blending), unlike a fading glow. The mode is remembered in `localStorage`. A full
  day is 12 real minutes; the game starts in the morning.
- **Consequences:** new buildings get window lights automatically (category `building`);
  materials take an optional `LightingUniforms` (daylight by default, e.g. in tests).

## D54 — A small village with wandering villagers

- **Context:** the user asked for a small village near the cottage: 3 houses in different simple
  styles and villagers (chose 3) who wander only inside the village and say "Hi" when talked to.
- **Decision:** the village is an authoring step (`placeVillage`) after the forests and ledges, at
  the first clear spot among offsets from the cottage (seed 1: the meadow north-west of it). It
  clears only its own patch, so the rest of the island stays as it was; its lane joins the nearest
  existing trail with a short new stretch. The layout lives in `core/world/village.ts` and is read
  back from the houses at runtime for the villagers' area and spawns, so the map format is
  unchanged. Houses: 4×3 footprints, 64×64 sprites (stone + slate roof + chimney, logs + moss
  roof, plaster + thatch), window lights included. Villagers are palette-swapped explorers that
  share player movement/animation; wandering uses A* inside the area, a seeded RNG and mutual
  blocking; talking freezes and turns the villager.
- **Alternatives:** placing the village before the trees (reshuffles every forest); storing a
  village record in the map file (format change for data the houses already imply).
- **Consequences:** re-bake changed 23 tiles (lane, door stubs, one joining tile) and removed 4
  rocks and 2 bushes; trees, trails, dock, spawn unchanged. Validation checks every house door.

## D55 — Fenced village around a green; villagers avoid each other

- **Context:** the user asked for a fence round the village with decorations, wider houses in a
  less linear layout, and villagers that no longer get stuck on each other (bumping into the
  player is fine). Choices: all decorations (well, haystacks, lamp posts, stumps, crates,
  barrels, flower pots, a vegetable patch), houses around a green, one gate to the trail,
  5-tile-wide houses.
- **Decision:** `VILLAGE_LAYOUT` is now a 20×15 fenced square: one house top-middle, two lower
  left and right, door paths to a lane that leaves through the gate onto the trail bend; props
  are listed in the layout and kept off every path. Houses are 5×3 (80×64, symmetric). New
  kinds: well (2×1), haystack, crate, lamp post (lit at night via the new `litAtNight` registry
  flag, which also drives building window lights), crops. The fenced interior is where
  villagers walk (worked out from the first house's position). Wandering separates _occupied_
  tiles (others' current and next tiles: never routed through) from _held goals_ (others'
  destinations: never picked), replans round a villager that blocks the way and only waits for
  the player. A head-on test checks two villagers pass each other.
- **Consequences:** the fenced interior must be clear grass (trail may only touch the margin).
  Re-bake: the village sits north-west of the cottage, the gate on the trail bend; 6 rocks, 3
  bushes and 1 small tree cleared in its patch; the rest of the island is unchanged.

## D56 — Random irregular village; three new villager characters

- **Context:** the user found the village always square with the gate on the left (on every
  seed), wanted 2–3 tiles of space before the fence, and new villager characters instead of
  recoloured explorers. Choices: an irregular outline; the gate towards the nearest trail.
- **Decision:** `generation/villagePlan.ts` plans per seed: an interior of random size with up to
  two notched corners (sometimes an L), the fence traced round it, houses spread out at spots
  whose footprint and roof keep a 2–3 tile gap (diagonal distance) from the fence. `placeVillage`
  finds the best spot near the cottage with summed-area tables (all free grass, edge grass or
  trail, fewest objects cleared), puts the gate on the straight fence stretch nearest an existing
  trail, lays door paths with A* (merging) and decorates by rule, keeping each decoration only
  if every door stays reachable. The world records `village` (interior row spans + gate), saved
  as an optional map-file section, because the outline can no longer be derived. Villagers walk
  that recorded interior. The villagers are three new characters (`assets/villagerParts.ts`): a
  farmer (straw hat, beard, overalls), a girl (red braids, dress, apron) and a baker (chef hat,
  moustache, apron), with their own heads and clothes on the shared body geometry, built by the
  same `buildCharacterMaps` as the explorer (the backpack removed, outline repaired).
- **Consequences:** the map-file format gains an optional `village` section (older files load
  without one). Seed 1: the village sits north-west of the cottage, gate on the west (the trail
  runs there); other seeds put it elsewhere with other gates (tested).

## D57 — Interiors: the game is a set of maps

- **Context:** the portfolio needs buildings you can enter (the studio in M7). M6 starts with the
  cottage; the user chose a locked message for the village houses (the bakery opened its door on
  2026-12-30, on the user's request).
- **Decision:** an interior is a plain `World` (`indoor: true`, `cabin: null`) built from a small
  definition in `core/world/interiors.ts` (tile rows, furniture placed as objects, an entry tile).
  `GameState` keeps all maps (`maps`, `mapId`, a mutable `world`) and a `transition`
  (fade out → swap map and place the player → fade in, `doors.fadeSeconds`); the player stands
  still meanwhile. An object kind with `interior` is entered by walking up into its door tile;
  the island tile in front of the door is remembered and the doormat returns you there, facing
  down. Rendering keys the tilemap, objects and lighting by map id (rebuilt and disposed on each
  swap); `GameLoop` mirrors the map id and the dark phase to zustand, and `ui/ScreenFade` fades a
  black veil by CSS. Indoor lighting blends from neutral day light to warm lamplight by the
  outdoor lights value. Indoors the camera uses the largest whole pixel scale that still fits
  the room plus one tile of margin.
- **Consequences:** rooms are code, not part of the baked map file (they don't depend on the
  seed). New furniture is ordinary registry objects with painted sprites. Villagers are
  simulated only against the island map and drawn only there.

## D58 — A compact 96×96 island; generated islands for everyone

- **Context:** the portfolio should be a short walk, and the user wanted to keep seed generation:
  the best seed as the default, R for another island, for visitors too. The user left the choice
  of the seed to me.
- **Decision:** the map is 96×96. Generation was retuned rather than redesigned: lower sea
  thresholds and a stronger radial pull (land is about 37% of the map), island-scale noise at
  about double frequency, lake radius 6–8, a slightly smaller village searched up to 30 tiles
  from the door, the cabin anchor at the new centre. A validation rule `village-missing` makes
  every accepted island have the village (attempts retry with derived seeds; seeds 1–48 pass,
  most on the first attempt). `scripts/island-overview.mjs` renders a contact sheet from the
  registries' map colours to compare seeds. The default is seed 46. `?seed=N` now works in
  production: `WorldPage` reads it and navigates; `ui/IslandSwitcher` (dice button, R, Home
  shown only away from home) fades the screen and then calls the page's callbacks. A new game
  resets the UI store (outdoors, no message, fade in), so pressing R indoors lands outside.
- **Consequences:** history works (Back returns to the previous island) and islands can be
  shared as links. Generating takes ~40 ms, fine on demand. M7 (the studio) changes the pipeline,
  so the default seed will be re-checked then.

## D59 — The Developer's Studio, paged messages and a content file

- **Context:** the portfolio needs a main building whose objects each show a part of it (M7).
  Charles's CV hasn't arrived; the user chose short placeholder texts, a cosy workshop look and
  no guide villager.
- **Decision:** `studio` is an ordinary building kind with `interior: 'studio'`, so M6's doors
  work unchanged. `placeStudio` runs after the village: it scores spots by how close they are to
  a preferred distance from the cottage door plus objects cleared, keeps two rows clear in front
  of the door and routes a path to the nearest trail. The rectangle sums and the trail route
  moved to `generation/siteSearch.ts` (shared with the village); routes now avoid tiles next to
  a ledge, so no path runs along a drop. Validation requires the studio (`studio-missing`);
  reachability already covers every building's door. Inside, each portfolio piece is its own
  object kind whose `interaction.pages` come from `core/content/studio.ts`, the one file M5 will
  fill. Messages became pages (`Dialog { pages, page }`); one-page messages are unchanged for
  the player. Pieces hung on the back wall are `wallMounted` (their footprint is wall; a test
  checks every piece can be faced from a reachable floor tile).
- **Consequences:** re-baking changed seed 46's layout slightly (the studio and its path);
  seed 46 stays the default. Placeholder texts must be replaced before launch (M5).

## D60 — Guidance: villager hints, signposts and a studio marker

- **Context:** first-time visitors should find the studio without instructions (M9); the user
  skipped the guide villager.
- **Decision:** villager lines are content (`core/content/guidance.ts`): three conversations per
  character, taking turns (`Villager.timesTalked`), the first always naming the studio.
  `{studio}` becomes the compass direction from where the villager stands (8 words; no arrow
  glyphs, since diagonal arrows render badly in system fonts). The interaction settings carry
  `villagerPages` and `signPages` functions instead of a fixed greeting, so core stays pure.
  The `sign` kind is a `signpost`: its text lists the landmarks (`findLandmarks`) further than
  6 tiles away. `placeSignposts` adds a sign outside the village gate. The studio marker is a
  render-only star (untinted, bobbing) shown until `hasVisitedStudio`, which `GameLoop` sets on
  first entering the studio and `ui/StudioVisitMemory` keeps in localStorage.
- **Consequences:** `villagers.greeting` is gone from the config. Signs on any seed point the
  right way without authoring. The visit is remembered per browser (clearing site data shows the
  star again).

## D61 — Portfolio content in a panel; screenshots as blurred WebP in public/

- **Context:** M5 turns the studio's placeholders into Charles's real portfolio, from his CV and
  four screenshot sets; the screenshots showed other people's details (a contact's name and
  phone number, addresses, a colleague's email).
- **Decision:** the content is plain data in `core/content/portfolio.ts` (panels of pages:
  title, subtitle, period, body, bullets, tags, one image, links); facts only from the CV.
  Registry interactions are either message `pages` or a `panel` (`pagePerTile` on the phone
  wall: each frame opens its project). The game opens the panel (`GameState.panel`, player held
  still); `GameLoop` mirrors it to the store; the UI pages and closes it, and
  `closePortfolioPanel` clears pending presses so the closing key can't reopen it. The panel
  is DOM, not canvas: readable text, real links, selectable, accessible. Screenshots were
  blurred and scaled with System.Drawing (lossless intermediates outside the repo) and encoded
  to WebP by headless Chrome (no new dependencies); they and the CV live in `public/portfolio/`
  and are referenced relative to `import.meta.env.BASE_URL`. The phone number stays off the
  site's text (the downloadable CV, chosen by the user, contains it).
- **Consequences:** updating the portfolio means editing one file (and adding images to
  `public/portfolio/`); a test checks every referenced file exists and that no phone number
  appears in the content.

## D62 — Portfolio tone and contact buttons

- **Context:** the user asked for third-person, simple wording, no LinkedIn, an Email button
  that copies the address, a WhatsApp button, and this site listed as an AI-generated project.
- **Decision:** a `PortfolioLink` is either a link (`href`, optional `download`) or a copy
  button (`copy` + `copiedNotice`); the page view copies with the Clipboard API (falling back
  to `execCommand`) and shows a short notice. WhatsApp is a plain `wa.me` link, so the phone
  number now appears in the site (user's choice; this replaces D61's "no phone number"). The
  projects panel has six pages, one per phone; the phone wall is six tiles wide. Tests check
  third-person wording, no LinkedIn, and the contact buttons.
- **Consequences:** updating contact details means editing `EMAIL` / `WHATSAPP` in
  `core/content/portfolio.ts`.

## D63 — Phones: tap to walk, phone framing, a Résumé page, link previews

- **Context:** M10. The user chose tap to walk, a Résumé button with an overlay (the site stays
  one page) and a name + role preview title; on phones the camera should start three zoom steps
  closer than on desktop.
- **Decision:** taps are planned in core (`planTap`: A* over `world.blocked` to the tile, or to
  the best standing spot for an object — the door front for buildings, the floor below wall
  pieces — with an arrival action) and followed step by step (`followWalk`: 4-way, snapping to
  tile centres, running on long routes, giving up when stuck). Small interactive things win a
  tap on the tile above them, because their sprites rise into it. The message box lets taps
  through (`pointer-events: none`) so a tap anywhere turns the page. "Three steps closer" became
  a framing rule rather than a step count: phones aim for ~18 tiles across, so phones with
  different pixel densities look alike. The zoom offset moved to the store so on-screen buttons
  can change it. The Résumé reuses `PortfolioPageView` (one content source) and pauses the game.
  For search engines and no-JS visitors a Vite plugin writes JSON-LD and a `<noscript>` copy of
  the portfolio into `index.html` from the same content. The preview image is JPEG (not every
  link-preview crawler reads WebP).
- **Consequences:** `og:image` is a relative URL until the site has a domain (M11 should make it
  absolute). Mouse clicks also walk on desktop.

## D64 — An open village with a plaza, animals and chimney smoke

- **Context:** the fenced ring made the village feel enclosed; the user chose an open village
  around a plaza with garden fences per house, plus animals, chimney smoke, string lights, a
  market stall and benches.
- **Decision:** the planner's outline stays (per-seed variety) but becomes an invisible area:
  villagers and animals keep to it (minus the strips behind houses, where only a head would show
  above a roof). House lots grew to cover the taller roofs and a front garden. The plaza is the
  open 3×3 spot nearest the doors, preferring a free ring for furnishings; nothing tall stands
  directly above or below the well, so it is never hidden. Garden fences and furnishings are only
  kept if every door stays reachable. The map file keeps its `gate` field, now meaning the
  village entrance (the signpost stands beside it), so older code and files still read. The
  "every trail is reachable" rule skips paving covered by an object. Animals are simple wanderers
  (straight walks between open tiles, no collisions with people) so they never get in the way;
  smoke is render-only, three hard-edged puff sizes on a loop per chimney.
- **Consequences:** generation takes about two attempts per seed on average (seeds 1–30 pass).
  Re-baking changed seed 46's village layout.

## D65 — A pool of house styles; a modern studio

- **Context:** with every building in the cottage style the village looked uniform; the user
  wanted diversity with a chill village vibe, a modern-cosy studio and a cosier cottage.
- **Decision:** houses differ in _shape_ (roof type, porches, materials), not only colour, and
  share one palette and a set of parts (`paintHouseParts.ts`). Footprints and door positions
  stay 5×3 with the door in the middle, so generation, doors and villagers are unchanged. A
  village picks `village.houses` styles from `VILLAGE_HOUSE_KINDS` (shuffled per island), so
  generated islands show different mixes. The studio deliberately breaks with the village
  (shed roof, cladding, glass) to read as the developer's place; its sign's letters use the lamp
  and flame colours, so the night-light overlay makes them glow. Chimney (and flue) tops come
  from the painters, so smoke follows the art.
- **Consequences:** `cottageStyle.ts` was removed (D64's shared cottage look); the cottage keeps
  its own painter. Re-baking changed seed 46's village.

## D66 — Wildlife: simulated ducks, drawn-only insects

- **Context:** the user asked for ducks on the lake, butterflies in the meadows and fireflies at
  night: noticeable, but not too many.
- **Decision:** the ducks react to the player (they paddle away), so they are simulated in core
  like the rabbits (fixed step, the game's rng, `GameState.ducks`). Butterflies and fireflies
  never affect the game, so they are not simulated: the render layer computes their pose from
  the clock (`insectMotion.ts`), like the chimney smoke, with spots chosen deterministically
  from the world (nearest the start first, spread apart). Fireflies reuse the window-light
  material, so they glow untinted and appear exactly when the lamps come on; butterflies hide
  at the same moment. Small numbers: one duck family, 4 butterflies, 3 swarms of 4 fireflies.
- **Consequences:** insects aren't in `GameState` and can't be tested through `stepGame`; their
  pure motion and spot functions have their own tests. They show on the island only.

## D67 — Calm features: code-made nature sounds, weather, an idle tour

- **Context:** the user wants a chill, slow portfolio: ambient sounds, cosier bench sitting, a
  sleeping cat, an ambient camera tour, gentle rain and cloud shadows.
- **Decision:**
  - Nature sounds are synthesised with Web Audio (noise beds and scheduled chirps, trills and
    crackles), like the music: no audio files, nothing to download. The mix is a pure core
    function of place, time, weather and room; the UI samples it on a timer (never per frame).
    One mute button covers music and nature (user choice).
  - Weather and the tour are simulated in core (fixed step, the weather has its own rng so other
    randomness is unchanged). Rain streaks, lake rings and cloud shadows are drawn from the
    weather's intensity and the clock (render only).
  - Cloud shadows reuse the soft-shadow exception (`shadow_*` sprites, `createShadowMaterial`)
    at a depth above the whole world (`CLOUD_SHADOW_Z`), so they darken everything under them;
    the strict depth test stops overlapping clouds darkening twice.
  - The pixel-perfect camera can't zoom smoothly, so sitting eases the camera a little forward
    instead of zooming in.
  - The tour starts after 60 s idle on the island (user choice); a key or tap that ends it is
    swallowed so it only wakes the camera.
- **Consequences:** `GameState` gains `weather`, `idleSeconds`, `tour`, `tourReturn`,
  `tourStops`; long idle simulations in tests now include a tour (the player doesn't move).

## D68 — Village routines by the clock

- **Context:** the user wants slow village living: people with daily rhythms, not decoration.
- **Decision:** each villager gets a role from their outfit (farmer = keeper, girl = night owl,
  baker = baker, who moves into the bakery when there is one) and a schedule of
  `[start, activity]` in the config. A routine step (`updateRoutine`) runs before the existing
  wander step: it switches activity on the clock, gives the villager an errand (a tile, a facing,
  maybe a bench or "go inside"), and the wander code walks the route (errand routes may use any
  open tile; wandering stays in the village). Indoors at night means hidden: skipped for
  drawing, collisions, taps and talking. One night owl stays out (user choice) so guidance never
  disappears. The held day/night mode also holds the village's time.
- **Consequences:** `Villager` gains role, roam, door, activity, errand, atErrand, hidden;
  `sitOn`/`standUp` moved to `core/systems/seat.ts`. Greetings are prepended to conversations,
  so the first-conversation workspace hint still holds.

## D69 — Phone controls press virtual keys

_The slide-stick part is superseded by D76; touch input still presses virtual keys._

- **Context:** phones moved by tapping where to walk; the user wanted a slide-stick and a simple
  interact button instead (a D-pad was tried first and dropped), messages continuing with a tap,
  and the top-left buttons folded into a gear.
- **Decision:** the touch controls are UI components that press and release virtual key codes
  (`TOUCH_KEYS`: TouchUp, TouchInteract, ...) bound in `ISLAND_KEY_BINDINGS`. The game sees the
  same actions as from a keyboard, so movement, collisions, sitting, talking and the tour's wake-up
  need no new core code. The stick's knob moves through a ref (no React render per move); only
  direction changes touch the input. Taps on the canvas no longer walk on phones while the stick
  is there (`touch.tapToWalk`), but still continue messages.
- **Consequences:** `touch` settings in the config; `debug.alwaysShowFps`; F3 is dev-only.

## D70 — Hosting on GitHub Pages with an Actions deploy

- **Context:** the user wants free hosting that redeploys on every push to `master`.
- **Decision:** GitHub Pages (free for public repos) fed by the official Pages actions
  (configure-pages, upload-pages-artifact, deploy-pages). The full `npm run check` gates every
  deploy. The address prefix comes from the repo name at build time (`BASE_PATH`, `SITE_URL`),
  not from code, so the repo can be renamed (or moved to `<owner>.github.io`, served at the root)
  freely. Portfolio files already used relative paths, so only the router, Vite's `base` and the
  preview tags needed it.
- **Consequences:** the repo must be public; link previews point at the Pages address until a
  custom domain replaces it (the workflow's `SITE_URL` then changes in one place).

## D71 — A self-hosted pixel font for the loading screen

- **Context:** the user wanted the loading text to feel more like a game.
- **Decision:** Pixelify Sans (weight 500, Latin subset, 8 KB woff2) under the SIL Open Font
  License, served from `public/fonts/` with its licence file, preloaded from `index.html`, with
  `font-display: swap`. Self-hosting keeps visitors' browsers from contacting Google and works
  under any address prefix (Vite adds the base to the CSS and preload URLs).
- **Consequences:** only the loading line uses it; the in-game HUD keeps the system font.

## D72 — A rounded font for short game text

- **Context:** the user found the text plain, but the pixel font too much for dialog.
- **Decision:** M PLUS Rounded 1c (weights 500/700, Latin subset, self-hosted with its OFL licence)
  via one variable, `--game-font`, applied only to short text (messages, clock, buttons, titles,
  labels). Paragraphs stay in the system font for reading. Pixelify Sans remains for the loading
  line (D71).
- **Consequences:** about 45 KB of fonts, loaded on demand with `font-display: swap`; the
  arrow → falls back to the system font (outside the Latin subset).

## D73 — Light on the water, without window reflections

- **Context:** the "night sky" pick: stars and moon on the water, shooting stars, window light on
  the lake, gold at sunrise and sunset.
- **Decision:** reflections are small untinted sprites flat on the water (`GROUND_DECAL_Z`),
  shown by time of day from the scene time (so the held midnight shows them too) and hidden under
  rain. Spots come from a hash of the tiles, so an island always has the same stars; the lake gets
  its own share because it is where people look. Window reflections were dropped: no lit building
  stands within reach of water on the default island.

## D74 — Soft shapes for small cute creatures

- **Context:** the user wants new animals as cute and chill as the rabbits, not like the
  pixel-by-pixel chicken.
- **Decision:** `assets/softShapes.ts` draws creatures from ellipses and rounded strokes on a
  letter grid with an automatic outline (the rabbits' method, generalised to any size). Birds,
  and next the dog and fish, use it; the rabbits keep their own copy (unchanged).

## D75 — A chicken run as a generation step

_Shape and placement updated by D77._

- **Context:** chickens loose in the village blocked doorways; the user asked for a small designed
  area for them.
- **Decision:** a decoration-only step at the end of the pipeline (`buildChickenCoop`, own step rng)
  places a fenced 7×5 run with a hen house outside the village; the baked map is re-baked. The
  chickens' ground is the run (worked out from the hen house's position); at night they go inside.
  Every walking sprite now gets front and back views (user rule).

## D76 — Phones: follow your finger (the slide-stick is gone)

_Superseded by D79._

- **Context:** feedback that the fixed slide-stick was awkward; the user wanted the most natural
  phone controls.
- **Decision:** two kinds of touch anywhere on the screen. A quick tap walks there (or up to the
  thing tapped, to use it). A finger held down (`touch.holdMs`) or slid steers: every frame the
  point under it is found again (the island scrolls under a still finger) and
  `core/systems/steer.ts` picks one of four ways (keeping the current one until lined up, so a
  diagonal is a clean L), pressed as virtual `TOUCH_KEYS` like D69. A ring on the ground shows
  where. Sound starts on the first `pointerup` (phones only count the finger's lift as a gesture).
- **Consequences:** `ui/SlideStick`, `ui/stickDirection` and `touch.tapToWalk` /
  `touch.deadZone` removed; `render/TapToWalk` handles taps and steering.

## D77 — The chicken run: an L, near the village, required, clearing a glade if needed

- **Context:** on some islands there was no room for the run, so it was missing; the user wanted
  it not square, without sunflowers, outside the village but not beside the cottage or workspace.
- **Decision:** the run is an L (or its mirror). The step scores every spot by the walk from the
  bakery plus what it would clear: trees, bushes and rocks under the run and its walkway make
  way (a little glade); anything built never does. Spots touching the village come first; the run
  keeps `village.chickenCoopHomesGapTiles` from the cottage and the workspace; the gate must be
  reachable and nobody cut off. `validateGeneration` requires the run.
- **Consequences:** checked on 122 seeds: every island has its run, and no island's retries
  change because of it. The birds find their ground by walking the inside of the fence from the
  hen house door (`chickenRun`), so any fence shape works.

## D78 — The first shower of a visit comes early and is short (replaced by D85)

- **Context:** with even weather spells the first shower usually fell on the first evening and
  rained out the campfire gathering; the user wants a visitor who stays a while to see everything.
- **Decision:** `weather.firstClearSeconds` / `firstRainSeconds` time the first shower (25 s in,
  60 s long), so the rain, puddles and splashing come early and the evening stays dry; later
  spells (150–210 s dry, 60–90 s rain) fall at night or the next morning. The owl's soak and the
  evening gathering start a little earlier so they last long enough to be seen.
- **Consequences:** `Weather` counts its showers. About five minutes cover a whole island day
  (a simulated visit on the default island is in PROGRESS, 2026-11-28).

## D79 — Phones: a floating joystick (and taps of any length)

- **Context:** following the finger felt wrong (the target drifts as the camera follows, the
  thumb hides the player), and a press held a little long became steering, so taps sometimes
  didn't walk.
- **Decision:** a press that hardly moves is a tap, whatever its length. A drag anywhere brings up
  a joystick where the finger came down; the drag (relative, so camera moves don't matter) becomes
  an eight-way intent (`core/systems/stick.ts`: dead zone, run beyond `touch.runPx`, the side
  view on diagonals), given to the game with `setStick` and used instead of the keys (diagonals use
  the existing normalised movement; the keyboard stays four-way). Dragging stands a sitter up.
- **Consequences:** `core/systems/steer.ts` and the steering ring are gone; `touch.holdMs` /
  `stopTiles` became `deadZonePx` / `runPx`. The page has no overscroll (no pull-to-refresh)
  and the interact button is bigger.

## D80 — The followed player snaps to device pixels, not art pixels

- **Context:** walking diagonally looked like skipped frames: the camera eases at device-pixel
  steps, the player snapped to whole art pixels, and at about 0.75 art pixels a frame per axis the
  player jumped unevenly against the camera.
- **Decision:** the character the camera follows (the player) snaps to the device-pixel grid, the
  same as the camera, so they move together. Art pixels stay crisp (whole-number scale; sprite
  edges still land on device pixels). Everything else keeps whole art pixels.
- **Consequences:** `CharacterSprite` takes `followed`; the scale comes from the camera's zoom
  times the device pixel ratio.

## D81 — Old Tom: a farmhouse placed with the chicken run, a villager outside the village

- **Context:** the user wants someone who looks after the animals (the chickens now; a cow, sheep
  or a llama later), with his own look, not the keeper (the old farmer).
- **Decision:** the farmhouse is part of the chicken run's step (one farm, the house beside the run
  with a path between), so it sits with the run (near the village, away from the cottage and the
  workspace) and later animals can join the farm. It is a building but not a village house (the
  village's own houses, outfits and wandering stay as they were). Old Tom is a fourth look with
  his own role; he works from outside the fence, so the run stays closed and nobody gets stuck in it.
- **Consequences:** the run moved on islands where the house needed room (re-baked); every seed
  still gets its farm. Part 2 ties the chickens to his chores.

## D82 — The pasture: its own step after the farm, animals on the chickens' system

- **Context:** the user asked for a pasture with a cow, a sheep and a llama.
- **Decision:** a separate step right after `buildChickenCoop` (so the farm itself stays as it was),
  near the farm first and further out only if nothing fits. The animals reuse the chickens' system
  (one mover, one crowd rule) as a slower kind that never flees and sleeps outdoors. They can be
  looked at over the fence, so they are their own kind of interact target, checked before objects.
- **Consequences:** default island re-baked; the quiet places (placed later) may move on other seeds.

## D83 — Only Old Tom can pass the pasture gate

- **Context:** he has to be inside to milk and brush, but an openable gate could shut the player in or
  let the animals out.
- **Decision:** the gate stays solid in the world; he alone moves and plans on a copy of the world with
  that tile open, and the gate is drawn open while he goes through. The world itself never changes.
- **Consequences:** nothing needs to check who is inside. Animals answer his calls (one at a time, the
  first listed first) and make way for the spots he needs.

## D84 — The stargazing lookout: a sky view painted over the island

- **Context:** a top-down camera can't show the sky. A blanket, then a grassy hill, were built and
  dropped (user): big soft landforms don't work at this pixel size; things made of small solid parts do.
- **Decision:** a wooden lookout, approved from a picture before it was built. One solid object per sea
  side; climbing is a kind of sitting (so every way of getting up works the same). The sky is a 2D
  canvas in the UI layer, not part of the 3D scene: it fades over the island, under the buttons, and
  costs next to nothing while it is away.
- **Consequences:** everything that moves in it comes from pure functions of time (`core/systems/sky.ts`).

## D85 — The weather rolls dice, again and again

- **Context:** rain followed a schedule (and the same one on every visit to an island). The user wants
  it completely random: whether, when and how long, at any moment of a visit.
- **Decision:** a roll every `weather.rollEverySeconds`, with a chance to start (dry) or stop (raining);
  no schedule, no memory, no guard rails. The app gives every visit its own dice (`createGameState`'s
  `weatherSeed`, from `createRandomSeed`); tests keep the island's, so they stay reproducible.
- **Consequences:** some visits see no rain, some arrive in it, and a shower may call off the evening
  gathering. `startChance: 0` with `rainingOnArrival: 0` keeps it dry. Crowding had to become jam-proof:
  blocked for `SQUEEZE_AFTER_SECONDS`, walkers squeeze past each other (never the player).

## D86 — The village keeps working in the rain

- **Context:** with random rain, sending people home at every shower emptied the village.
- **Decision:** `rainyActivity` keeps everyone at their scheduled work (raincoat or roof); only the
  gathering and reading on the bench go indoors. The villagers react to the weather through
  `GameState.rainSense` (`senseRain`: a few seconds late), everything else to the rain itself.
- **Consequences:** the keeper has a raincoat; milking and brushing move to the shelter instead of
  waiting (the `rainWait` activity is gone).

## D87 — The postman goes everywhere, so villagers can squeeze past each other

- **Context:** the postman walks to every door on the island. Until now only its owner used the narrow
  way to a door, so two villagers never met there; with him they did, and stood face to face for ever.
- **Decision:** the squeeze rule (D85) covers villagers too, but only past someone who is also on the
  move (never someone settled at their work, talking, or the player). Having no way to go, and waiting
  right beside a goal somebody stands on, count as being jammed. People sitting down can be walked past
  (the middle of the campfire's bench would otherwise be shut in by those at its ends).
- **Decision:** his round is a list of stops that hands errands to the ordinary routine; he has no
  walking code of his own.
- **Consequences:** five villagers and the player fill the campfire's six places: there is no spare.

## D88 — Buildings outside the village share one site search

- **Context:** the lumberjack's cabin needed the post office's placement (grass, a walkway, away from
  home, only nature makes way) plus a forest round it and a yard.
- **Decision:** `generation/buildingSite.ts` (`placeBuilding`) takes a plan: the kind, its walkway, its
  yard, an extra score. The post office uses it unchanged (the default island bakes the same).
- **Consequences:** the campfire's seventh place is a separate late step (`placeCampfireStump`), so the
  campfire and everything placed after it keep their layout. Props drawn over someone take the depth of
  their feet (as `CharacterSprite` does), so a held book or sandwich is never hidden behind them.

## D89 — A faster first load: the loading screen in index.html, own files for React and Three.js

- **Context:** on a phone (slow 4G, a 4× slower CPU), the loading screen showed only after the first
  script (React and the router, ~102 kB gzip) had downloaded and run (~0.8 s), and the game's one big
  file (~476 kB gzip) was requested only after that. Every deploy changed that file, so a returning
  visitor downloaded Three.js again.
- **Decision:** three build-only steps in `vite.config.ts`:
  - `loadingScreenInHtml` writes the loading screen into index.html (`pages/loadingScreenHtml.ts`, the
    same markup as `RouteLoadingPage`, which a test checks), with a small inline script choosing the
    visitor's season. It shows with the first paint (~0.4 s); React swaps in its own copy and fades
    the first line of text in.
  - `codeSplitting` groups: `react` (react, react-dom, scheduler) and `three` (three, React Three
    Fiber and the packages it uses: zustand, use-sync-external-store, its-fine, ...). Only the game's
    file and the small first script change with a deploy (checked: a one-line game change renames
    only those two). `includeDependenciesRecursively: false`, or React lands in the Three.js file.
  - `preloadWorld` names the game's files in index.html (`modulepreload`, low priority), so they
    download alongside the first script instead of after it.
- **Measured** (headless Chrome, slow 4G and a 4× slower CPU, `vite preview`): loading screen
  ~0.8 s → ~0.4 s; game ~3.9 s → ~3.55 s. No file is over D7's 1200 kB limit any more (Three.js's is
  ~890 kB minified).
- **Alternatives:** dropping react-router (~20 kB gzip off the first script; it does the one-page
  redirects, the error page and the lazy route): not worth the rework now that the loading screen no
  longer waits for any script.
- **Consequences:** `vite.config.ts` imports `pages/loadingScreenHtml.ts`, so that file (and what it
  imports) uses relative imports with `.ts` extensions (the config loads before the `@/` alias;
  `tsconfig.node.json` has the alias for types only). New packages that React Three Fiber relies on
  belong in the `three` group (a test of the build isn't practical; check that the Three.js file
  imports nothing but React's).

## D90 — Trees and ground redrawn (user decision)

- **Context:** the newest buildings had outgrown the oldest art: trees on plain posts, pines as simple
  cones, ground of random specks. The user approved a before/after picture first.
- **Decision:** `assets/leafage.ts` paints crowns form first (big boughs, light and shade), leaves
  second; every variant has its own silhouette (three oaks, two giants, two pines, a young tree and a
  birch, three bushes). Ground tiles have six variants, most nearly plain; grass gets sunny patches as
  well as shaded ones. Replaces D43's crowns for trees.
- **Consequences:** sprite keys, sizes and trunks are unchanged, so maps and collision are too. The palette's
  tree ramps keep their light tones above, and their dark ones below, the lightness where winter turns
  leaves to snow (`seasonColours.ts`); a test checks the snow.

## D91 — Village things and rocks redrawn (user decision)

- **Context:** after D90 the props (well, stall, benches, lamp posts, fences, barrels, rocks...) looked flat
  and boxy beside the trees. Approved from a before/after picture.
- **Decision:** two small painting kits, `timber.ts` and `stonework.ts`, instead of rectangles inside a
  dark box; outlines are derived from the colour beside them. Four rock shapes instead of two.
- **Consequences:** sizes, keys, night glow and snow rules are unchanged. The festival's strings tie
  two pixels lower on the taller lantern. Not redrawn: fence gates, the notice board, fallen branches, log
  seats, stone lanterns.

## D92 — The lake and the last old props redrawn (user decision)

- **Context:** the lake was two flat blues with the tiles' steps showing, beside a sea with real depths. The
  pieces D91 left out still had their old art. Approved from a before/after picture.
- **Decision:** the tilemap shader draws the lake as it does the sea: colour by depth, and a shoreline that
  follows a depth instead of the tiles. Fence gates, notice board, fallen branches, log seats and stone
  lanterns are repainted with `timber.ts` and `stonework.ts`.
- **Consequences:** the map and where you can walk are unchanged, so a strip of beach up to about half a tile
  wide (and any one-tile inlet) is lake tile that looks like sand. The ice is drawn from the same depths; the
  atlas still recolours the lake's tiles, for the ripples that become cracks.

## D93 — The people redrawn (user decision)

- **Context:** beside the redrawn island everyone still had one body in different colours, a thick dark
  outline and dots for eyes. Approved from before/after pictures (first the explorer and the baker, then all).
- **Decision:** each character has a file of their own and one of three builds (slim, medium, stout). Outlines
  take a darker shade of whatever they go round. Lights and deep shades are worked out from a few named
  colours, so a raincoat or winter coat is still only a short palette.
- **Consequences:** sizes, keys, frames and timing are unchanged. The old shared heads and torsos (and the
  helper that took the backpack off them) are gone. The animals still have their old art.

## D94 — The animals redrawn, chubby (user decision)

- **Context:** beside the redrawn people the animals still had thick dark outlines and little shading. A first
  redraw came out slimmer than the old art; the user likes them chubby because it looks cute.
- **Decision:** the same soft shapes, rounder (wide bellies, short legs, big heads and cheeks), painted by
  `paintCreature.ts` with light, shade and soft outlines like the villagers'.
- **Consequences:** picture sizes, keys, frames and movement are unchanged, so shadows, the shed and the fox's
  night eyes still line up. The fish keep their old outline.

## D95 — The rooms redrawn (user decision)

- **Context:** beside the new trees and people the cottage and studio had boxy furniture, a flat grey
  fireplace, rows of identical books and a busy floor.
- **Decision:** river-stone hearths (`paintHearths.ts`), bookcases with books of many colours
  (`paintBookcases.ts`), a patchwork quilt, woven rugs, calmer boards, sprigged wallpaper and curtains, all
  from one small set of colours (`roomTones.ts`).
- **Consequences:** sizes, keys and places are unchanged. The inn and bakery share the floor, walls, chairs,
  lamp and plants, so they change a little too; their own tables, stools and counters keep their old art.

## D96 — The houses redrawn (user decision)

- **Context:** most houses had the same grey box chimney, flat walls and roofs of repeated rows, which
  looked old beside the new trees, people and rooms.
- **Decision:** roofs laid tile by tile in four ways (`roofing.ts`), stone, brick and chimneys of three
  builds (`masonry.ts`), layered thatch (`paintThatch.ts`), framed windows, fuller flower boxes and hinged
  doors, with the outline softened last.
- **Consequences:** sizes, doors and places are unchanged, and the snow and night glow still find the roofs
  and the glass. Taken away because they looked muddled: the log cabin's rocking chair and boots, the
  studio's bench, the thatched cottage's flower pot, the shutters on the cottage's front windows.

## D97 — The brook redrawn as one picture (user decision)

- **Context:** the brook was built from repeated tiles, so it looked like a straight pipe with a square corner
  and pebbles in rows; its ripples flickered instead of flowing.
- **Decision:** paint each island's brook as one picture along its real course (`brookCourse.ts`,
  `paintBrook.ts`) and move the water over it in a shader (`brookShader.ts`), with rapids, a bubbling spring and
  a roped, arched bridge. The water is bluer than the lake, as the user asked, and turns to its colours at the mouth.
- **Consequences:** the map, where you can walk and the sound are unchanged. `paintBrook.test.ts` checks, on the
  baked and generated islands, that the water runs through every brook tile and strays at most 3 px outside them.
  The old brook tiles and `render.brookFrameSeconds` are gone.

## D98 — The farm buildings redrawn (user decision)

- **Context:** the animal shelter, hen house and windmill still had flat colours and hard outlines beside the
  redrawn houses, fences and animals.
- **Decision:** repaint them with the shared kits (`roofing`, `masonry`, `timber`): silvered shakes with moss
  (`PALETTE.weathered`), deep straw, a tiled hen house with a nesting box, a round limewashed tower with a stone
  door arch, and cloth sails with red hems. The sails have their own file, `paintWindmillSails.ts`.
- **Consequences:** sizes, places, night glow and roof snow are unchanged (`paintFarm.test.ts` checks them).

## D99 — The shore and lookout redrawn (user decision)

- **Context:** the lighthouse, the lookout, the dock, the boat and the campfire were the last big outdoor things
  in the old flat style.
- **Decision:** repaint them with the shared kits (`timber`, `stonework`, `masonry`). The windmill's round walls,
  window and stone doorway became `paintTowerParts.ts`, used by the lighthouse too; the dock's tiles moved to
  `paintDock.ts`. The lighthouse has one tower window instead of two: a curved red band took the other's place.
- **Consequences:** sizes, places, night glow and snow are unchanged (`paintShore.test.ts` checks them).

## D100 — Inside the inn and the bakery redrawn (user decision)

- **Context:** both rooms already had the new floor, walls, chairs and lamp (D95), but their own furniture was
  still flat, with hard outlines.
- **Decision:** repaint it with the rooms' kit (`roomTones`, `timber`, `masonry`, `paintHearths`). Tables that
  stood in the floor's own brown are now walnut (the inn) and scrubbed beech (the baker's), so they stand out.
  The long files were split: `paintInnHearth`, `paintInnSeating`, `paintInnStairs`, `paintOven`,
  `paintBakeryWall`, and `paintFlames` for both fires.
- **Consequences:** sizes, places, the night glow, where soup and dough are set down and where steam rises are
  unchanged (`paintInnAndBakery.test.ts` checks them). The bread outdoors (the bun in your hand) changes too.

## D101 — The fish and the small things redrawn (user decision)

- **Context:** the catches, and the picnic, harvest, festival and cocoa things, were the last art with hard
  dark outlines and flat shapes.
- **Decision:** each catch is its own small picture (`catchPictures`, letters coloured by `paintFish`, a soft
  rim from `timber.rimAround`) instead of one body shape stretched eleven ways. The harvest dishes moved to
  `harvestDishes`; the table and benches use the rooms' oak. The picnic gained lemonade and strawberries.
- **Consequences:** sizes, places, the pumpkins' and the tree's glow are unchanged (`paintSmallThings.test.ts`).
  A new fish needs a picture in `catchPictures` and colours in `paintFish`.

## D102 — The cottage fills up with what you find (user decision)

- **Context:** what you caught, found and saw only showed in the journal.
- **Decision:** the cottage is five tiles wider on the right, with a plaque for the best fish, a board with a
  small picture for each journal moment, a glass case with a square for each beach find, and a bowl that holds
  up to five of the apples you've picked. They read the journal's own state, so what was found before is there
  from the start. Only the apples needed remembering between visits (`island.orchard`).
- **Consequences:** a new moment needs a photo (`momentPhotos`) and a free spot on the board (it holds 21), and
  a new shore find a square in the case (it holds 8, all taken).

## D103 — Making friends with the animals (user decision)

- **Context:** the cat, the puppy and the ducks were only there to look at, and the ducks always fled.
- **Decision:** the action button strokes the village cat and the puppy, and throws crumbs from the lake shore.
  Hearts go up, there is a line to read, and after five times (`petting.fondAfter`) they are fond of you: the cat
  looks up as you come by and the ducks stop being shy. The counts are remembered between visits
  (`island.animalFriends`). No hunger and no penalty for staying away.
- **Consequences:** the dock stays for fishing only, and a frozen lake or sleeping ducks means no feeding. The
  puppy joins in only between games, so the kids' play never stalls.

## D104 — A quick tour and direct links for busy visitors (user decision)

- **Context:** the portfolio is for recruiters with about a minute, who may never walk to the studio.
- **Decision:** on a first visit the keeper stands by you and asks: "Show me the work" (you follow them to the
  studio on your own; the projects open, then the contact page) or "Explore the island". Skippable at any
  point, and over as soon as you walk off yourself. `/?open=…` opens one part of the portfolio at once
  (`projects`, `contact`, `resume`, `tour`, …), for job applications. A query, not a path: the site stays one
  page (every other address redirects to `/`).
- **Consequences:** asked once (`island.quickTourOffered`; also not if a place is already remembered). A link
  never asks, nor says welcome back. The keeper's own day waits while they guide.

## D105 — A more game-like message box (user decision, from a mock-up)

- **Context:** messages were plain text that came all at once, and villagers are tiny on a big screen: nothing
  showed who was talking.
- **Decision:** a framed face and a name tag, letters that appear one by one (a press finishes the page, the next
  turns it), key words in colour, dots for the pages, the thing itself for a catch or a find, a wooden board for
  signposts, and the tour's question in the same style. Talking sounds were left out (recruiters may be at work).
- **Consequences:** the game, not the UI, counts the letters, so a press can never skip a page unread. With reduce
  motion on a page is there at once and nothing moves. The portfolio's own pages are unchanged, quick to read.

## D106 — First impressions for recruiters (user decision)

- **Context:** links shared on WhatsApp or LinkedIn still showed the island of November, without a name; the
  project pages hid their screenshots behind a button (the user's wish of 2026-11-21); the tab said "Slow Living ·
  Charles"; the README had no picture and no link to the site.
- **Decision:** a new `public/og-image.jpg` (1200×630: a spring festival evening at golden hour, drawn at exactly two
  screen pixels per art pixel, with a signboard: name and "Flutter Engineer") and a new `portfolio/island.webp`. Screenshots are
  on the page from the start (`ui/PortfolioShot`), and a click shows them full size in a native `<dialog>`; a tall
  picture (Poly's chat) shows its beginning and scrolls. Tab and link title: "Charles Jonathan · Flutter Engineer".
  The README opens with the picture, the live site and the direct links, and says plainly that the code is AI-generated.
- **Consequences:** each picture names its own size in `portfolio.ts` (a test compares it with the file), so the page
  doesn't jump when it loads. While the full-size picture is up it keeps the keys to itself, or the card
  underneath would turn its page. Sites that showed the old link picture may keep it for a while.

## D107 — The portfolio before, and without, the island (user decision)

- **Context:** a browser without WebGL (some locked-down office computers) showed only "Something went wrong"; a
  direct link (`/?open=projects`) on a slow phone (1.6 Mbit/s, a 4× slower CPU) showed its page after ~9.6 s, as the
  whole island came first. The live site also showed the FPS.
- **Decision:** the portfolio's cards stand outside the game (`ui/PortfolioLayer`, next to the router in `App`), from a light
  second entry of the island, `@/games/island/portfolio`, in the first script (+6 kB gzip). `main.tsx` opens a link's page
  before the first render (`linkStart.ts`); the island takes over whatever page the visitor is on by then, or nothing
  if they have closed it. `pages/BackupPage`: the Résumé as a plain page, when WebGL 2 is missing (checked before the
  island is fetched, `shared/render/webglSupport.ts`) and, with a button to try again, when anything else fails on the way.
  `debug.alwaysShowFps` is off (F3 on the dev server still shows it).
- **Consequences:** a link's page is there after ~2 s on the same slow phone, its screenshots after ~3.3 s. zustand and
  use-sync-external-store moved from the `three` file to the `react` one. With only zustand moved, the two files needed each other and the
  built site didn't start, though every test passed: the build now fails if the first script needs the Three.js file.
  The quick tour still waits for the island, which it needs.

## D108 — Curved shores, soft paths, and a path to every door (user decision)

- **Context:** the user asked for the biggest lift in the village's quality. The ground is in almost every view, and it
  still showed its tiles: beaches with square corners, paths that turned into hard brown blocks on sand, and 6 of 12 buildings with
  no path to the door.
- **Decision:** the map stays 16 px tiles (walking, generation and the map file are unchanged), but what is drawn follows smooth
  outlines: distance fields for land, paths and meadows, worked out once per island (`render/groundFields.ts`) and cut per
  art pixel in the tilemap shader (`render/groundShader.ts`), as the brook and the lake already did. They replace the painted
  edge and corner sprites (`paintTransitions.ts`), `edgePriority`, and the path's trodden-line overlays. The
  ledges are now only rocks, standing on that ground. `layDoorPaths`, the last step of generation, lays the
  missing paths; the home island was baked again with them (nothing else on it moved).
- **Rejected:** larger edge-tile sets (the same few corners everywhere, and every season again), and hills or cliffs (D46, D84).
- **Consequences:** the outlines are held so the middle of every tile stays on its own ground, or you would walk on what looks like
  water (a test checks every tile of the island). New ground that should curve needs a field of its own.

## D109 — Real lamplight (user decision)

- **Context:** at night the whole island was one dark blue, and a lamp only laid a faint painted ring on the grass: the wall, tree or
  person right beside it stayed blue.
- **Decision:** one light map for the island. All lights are drawn into a small texture once a frame, and every world material mixes
  its night tint towards a warm one by it (`render/nightLight.ts`). It only ever brightens towards that colour, and light builds up softly, so
  many lamps together don't glare. On the ground the light falls off in dithered steps, like the grass patches; on
  things that move it is smooth, or the dots would crawl over them.
- **Rejected:** real Three.js lights (every sprite's material rewritten, a cost for each light), and more painted glows over the picture
  (they lighten the air, not the things).
- **Consequences:** the painted pools (`glow_*_pool`, `glow_lantern`, `glow_campfire`) and `LightPools` are gone. The glow in the air round
  the lighthouse's lamp and under the lake lanterns stay. No shadows are cast by lamps. The frame rate is unchanged (about 240 FPS here).

## D110 — A cosier village centre: gardens and stone lanes (user decision)

- **Context:** with the new ground and light in place, the plain lawn between the houses was the village's weakest part.
- **Decision:** the lanes are laid with flagstones, drawn by the ground shader (`render/stoneLanes.ts` says how thickly: all through the
  village, thinning out to bare earth outside it, and a few at every other door). `dressGardens`, now the last step of
  generation, gives each house flowers along its front, clipped hedges down its sides, and something of whoever
  lives there: the baker's bicycle, the postman's cart, a bird bath, milk churns. It takes no randomness and moves nothing.
  The home island was baked again with it.
- **Kept safe:** a hedge or a cart is only put where everyone's places (`routinePlaces`) and the kids' field stay exactly as they
  were, every way stays open, and validation finds nothing new. It keeps clear of doors, of tree crowns (which would hide it) and of the
  windmill's walkway.
- **Consequences:** about 50 ms more to make an island. The walkway round the inn, the tea house and the post office may now hold
  a hedge; their tests allow garden things there (`isGardenThing`) and nothing else. The picnic or the merchant may stand
  a little differently than before, but every island keeps them.

## D111 — A deeper forest (user decision)

- **Context:** the woods stood on the same bright lawn as everywhere else, with lavender growing between the trunks.
- **Decision:** `core/systems/woodland.ts` works out how deep in the forest every tile lies, from where the trees stand. The tilemap shader
  (`render/forestShader.ts`) turns the grass mossy, then dark, in dithered steps, and lets spots of sun through the leaves by
  day, drifting slowly. Ferns, mushrooms and woodland flowers grow there instead of the meadows, a set for each season. Nothing
  is added to the map: generated islands get it too, and you walk through all of it.
- **Kept bright:** the village, and the trees planted one by one (the blossom lane, the orchard).
- **Consequences:** the meadows and the forest floor share how their plants turn with the seasons (`plantBatches.ts`, `SeasonPlants.tsx`).
  The patch texture's green channel holds the depth. With reduce motion on, the sun spots barely drift.

## D112 — Ducks and the owl come and go on the wing (user decision)

- **Context:** the ducks vanished in one moment when the lake froze, and the owl blinked in at dusk and out at dawn.
- **Decision:** the ducks fly off a little before the lake freezes (`ducks.leaveFromWinter`) and come back once the ice has gone.
  Their trip is part of the game state (`core/systems/duckTrip.ts`), so the drawing, their wakes, the leaping fish and the crumbs
  all agree on whether they are there; the path through the air is drawing only (`render/duckFlight.ts`). The owl's visits depend
  on the light alone, so its flight is drawing only (`render/owlFlight.ts`, timed by `comeAndGo.ts`).
- **Consequences:** a flight once begun is flown to its end, and crumbs are finished first. Their day goes on unseen while
  they are away, so the island's shared dice fall as before. Coming in mid-winter you find no ducks, and see no flight.

## D113 — Animals in the woods (user decision)

- **Context:** the deeper forest (D111) was lovely but almost empty. The user wants animals in a soft, rounded, cute style with
  their natural shapes, "not too forced to be chubby": a slim deer, a light squirrel with a great tail, a round hedgehog.
- **Decision:** the fox's way of coming and going became `shyVisitor.ts`, shared by the fox, the deer and the hedgehog. The
  squirrels got a system of their own, since they live in a place and climb. All have dice of their own, so nothing else changes.
- **Never vanishing:** the deer and hedgehog hide behind a crown, the squirrels climb into the leaves; no animal is taken away in view.
- **Consequences:** the deer and the hedgehog come only where the player is, or hardly anybody would see them. An island without a
  great tree to hide behind would have no deer. They are not journal moments: the cottage's photo board holds the 19 there are.

## D114 — The mirror lake (user decision)

- **Context:** the lake showed only the moon and stars. Nothing tall stands right at its edge: a true mirror would show hardly
  more than treetops. In the preview the inn showed in it from 4 tiles away; the user found that wrong, as no house is by the lake.
- **Decision:** everything that stands is drawn a second time, head down, into a small picture of the lake (`render/LakeMirror.tsx`),
  which the lake's shader shows broken up by ripples. Most of the beach in between is left out (`beachShare`), but only things within
  3.5 tiles of the water show, fading towards that. The sky is the shader's own: clouds by day, sunset colours while the sun is low.
- **Left out:** streaks of lamplight on the water (they came from houses too far away to be seen in it), and things behind the lake's
  other shores, which a mirror seen from above would not show.
- **Consequences:** one more pass over the scene, at most 40 times a second and only while the lake is on screen. A new material for
  standing sprites needs `MIRROR_VERTEX_SHADER` and `MIRROR_UNIFORMS`, or what it draws has no reflection.

## D115 — The views from the lookout and the lighthouse redrawn (user decision)

- **Context:** the views over the sea and sky (D84) had flat clouds, no sun and a sea of plain bands, beside the redrawn island.
- **Decision:** approved from a before and after picture. Still a 2D canvas, a pixel per art pixel, but the clouds, the waves and
  the glow are worked out per pixel, in a few dithered tones. The sun and the moon both rise on the left and set on the right, over
  the sea whichever way the lookout faces: a sunset nobody can see from there would be a pity.
- **Rain** falls slantwise now: with a horizon in view, drops coming straight at you looked wrong.
- **Consequences:** a frame costs more (about 2 to 7 ms on a desktop, 22 times a second, only up there), and the first one much more,
  so it is prepared a piece at a time during the climb (`SkyPainter.warmUp`).

## D116 — The flash when leaving a room

- **Context:** going out of a house, the room showed again for a moment before the garden did (the user noticed). The veil began to lift
  as soon as the game had changed maps, but drawing the island anew kept the browser busy for about half a second: the veil,
  which the browser fades on its own, lifted over the old picture.
- **Decision:** the veil waits for the picture, not for a time: `render/SceneShown` counts the new place's first frames, and until then
  the game holds the fade (`waitInTheDark`). On a slow phone it is dark a little longer instead of flashing.
- **Also:** the outlines of the ground, the water's depths, the brook's picture and the lake's shore are worked out once per world and kept
  (`render/perWorld.ts`, a WeakMap), which takes about two thirds off the wait.
- **Consequences:** whatever else is slow to work out from a world belongs in `perWorld` too. The results are shared: never change them.

## D117 — Better controls on phones (user decision)

- **Context:** tried with simulated fingers at phone size: the button did nothing while the other thumb steered, turning round after a
  long drag took as long a drag back, running began far outside the ring, a villager who walked on was missed, and a tile is only
  about 24 CSS px wide under a fingertip.
- **Decision:** seven changes, all agreed: every finger counts on its own; the ring comes along with the thumb; a bigger ring whose edge
  means run (it turns gold); a tapped villager is followed and waits; a near miss counts for the nearest thing; a tap leaves a mark;
  and a bigger, opaque button. The joystick still comes up where the thumb lands: a fixed one was tried and felt awkward (D79).
- **The button acts as the finger comes down,** and calls off the click after it: a second finger makes no click, and a late one closed
  the page the press had just opened. For 0.6 s after nothing is in reach it fades and still catches the press, which used to go
  through to the island and send the player walking.
- **Found while testing:** about one tapped walk in ten through the village gave up because somebody stood in the way. It is planned
  again round them now (with a step back first when too close to turn), and nearly all arrive.
- **Left alone:** mouse and keys. Clicks have no slack: a mouse points exactly.
- **Consequences:** `touch.runPx` became `reachPx` and `runFrom`; new: `tapSlackPx`, `waitTiles`. Anything new that can be tapped and isn't an
  object on the map goes into `aimTap`. Tried only with simulated fingers, not on a real phone.

## D118 — Market mornings (user decision)

- **Context:** the island looked lovely, but it felt empty: over four simulated days, fewer than two people were in the village
  between 6 and 10 AM, and a visit begins just before 8, with the stall still shut and everyone only stepping out of their door.
- **Decision:** the day now starts in the square. The stall opens at 7, and the keeper's water, the lumberjack's firewood and Old
  Tom's eggs all fall in the same hours; afterwards they stand round the well and talk (`mingle`). The quiet chores (the forest,
  the woodpile, hay and milking, sweeping) moved to later. The angler still fishes till 10:20: the cat watches him from the shore.
- **A visit begins in the middle of it** (`settleIn`): everybody is at their errand already, except in the rain and on the keeper's
  boat mornings.
- **Found while testing:** two villagers could circle the campfire's log bench for ever, each going round the other. After three
  detours on one walk they now pass straight by each other.
- **Consequences:** `villagerDay`, `laundry.hangOutAt` and `villageNight.stallOpens` changed. The baker leaves the bakery at 6 AM
  (before: 8:40); the afternoon in there stayed.

## D119 — Five new neighbours (user decision)

- **Context:** six villagers, each at their own work, could not fill a village of a dozen houses. The kids played with no grown-up
  about, and the tea house had nobody to run it.
- **Decision:** Rosa and Bruno the Carpenter, the kid's parents; Granny May at the bakery; Poppy the Gardener; and Hana of the Tea
  House. Each has a home, a face, winter clothes, a job you can watch and things to say. They come last and take only places nobody
  else uses, worked out from what is on the island already: nothing is added to the map. An island without a tea house has four.
- **Their work is real:** they finish at one hedge, fence or table before going on to the next (12 seconds each). Going by the clock,
  they spent nearly the whole day walking.
- **Never in the way:** nobody stands in a lane, before a bench or a door, and of an evening they don't close the ring round the well
  (`elbowRoom`, `eveningSpots`), because whoever came last could not reach their own place.
- **Found while testing:** villagers went right round the village for somebody who had only stopped for a word. They now wait for
  whoever will soon move on, and go round only those who are staying.
- **Consequences:** with more people about, two may squeeze past each other in a gap one tile wide. The tests allow a moment of it.

## D120 — People who know each other (user decision)

- **Context:** with market mornings and five neighbours there were people about, but they mostly walked past each other. In two days
  on the home island almost nobody had a word between 10 AM and 3 PM, which is when a first visit looks round.
- **Decision:** everyone has a first name (Nell, Finn, Oscar, Pip, Bram, Marco, Greta; the neighbours had theirs). They wave and smile in
  passing, stop for a word when they meet on the way or pass somebody at work, chat over the bakery's counter, and drop in on a friend
  when they have an hour to themselves.
- **You can listen in:** near two who chat, their words appear over their heads, two to four short lines by turns. Nothing you need to
  know, so nothing waits for you: walk off and it is gone.
- **Real text, not pixels:** the words are a small DOM bubble over the canvas, moved each frame without React, so they are readable at
  any zoom and follow the text size setting.
- **Not too much:** one conversation at a time, a quiet ten seconds after it, and each comes round again only when the others that fit have been
  heard. No words during a message, a page, the idle tour or the quick tour's question.
- **Found while testing:** callers often arrived as their friend left. They now choose somebody who will still be there, and a neighbour on
  a round waits for them. A chat in front of a house held up the kid, so nobody stops near a door, in a lane or in the line.

## D121 — No flash on the way to another island (and a look at every other screen change)

- **Context:** the user saw the cottage's flash (D116) again on R. Recorded frame by frame on a slowed computer: the screen went dark, lit
  up again on the **old** island for over a second, then jumped to the new one. D116 told places apart by their map's name, and every island
  is called `island`; and the page lifted the veil as soon as the new game existed.
- **Every change was recorded,** not only R. Also found: the browser's back button jumped with no fade; on a first visit an empty blue
  screen stood for up to 2.5 s between the loading picture and the island; the old island's message box shone on in the dark; a
  postcard showed a tiny empty card first. Doors, sleeping, the lookout, the lighthouse and the Résumé were clean.
- **Decision:** `SceneShown` goes by the world itself. One rule (`render/screenDark.ts`, tested) says when it is dark, and only
  `GameLoop` lifts the veil. The island follows the address a fade late (`useShownIsland`), so every way there fades alike.
- **The first visit** keeps the loading picture until the island is drawn, then fades it away (`ui/LoadingCover`). On a slow computer the
  island is there as soon as before (within 0.3 s). It lies under the portfolio's pages (`isolation` on `.world-page`), so a direct
  link's page is never covered by it.
- **Left alone:** widening the browser window shows a strip of sea blue for about 0.1 s until the next picture is drawn.

## D122 — Events for a village of eleven

- **Context:** the five new neighbours (D119) had no part in the older events. At the campfire there were seven seats, and the user noticed
  that not everybody came and sat down. A simulated count of every event on three islands showed the same at the harvest table and the picnic.
- **Campfire:** thirteen seats where there were seven: eleven villagers, you, and one to spare (an island with less room has twelve). Everybody has
  a seat of their own: the kid's parents side by side on a log, the stool beside the fire left for you.
- **The way there was the other half of it.** The beach is a long walk, and some came as others left. On a campfire day tea, skating and cocoa end
  sooner, everybody sets out by 3:50 PM at a brisk pace, and nobody goes home before 9:30 PM (but Old Tom, who shuts the hens in).
- **Harvest table:** all eleven, nine on the benches beside you and two on stools at the ends, with five more dishes.
- **Picnic:** a second, blue blanket for the neighbours, where there is room for one. Old Tom and the postman are at work.
- **Cocoa stand:** four places, and the neighbours come by to watch the skaters. The merchant has more people looking.
- **Left alone:** festivals, lanterns and New Year (all eleven came already), and the inn, where a few come in turns.
- **Found on the way:** the cat's place by the fire was on the way to the keeper's seat; a cat could lie down on somebody's feet; a
  squirrel froze when you stood between it and its only tree.

## D123 — A day of eight minutes

- **Context:** with five more villagers the island felt busy rather than calm. Counted over simulated summer days, more than half of them were
  walking at any time between 10 AM and 4 PM: the walks take real seconds, and a day of five minutes left little time in between.
- **Decision:** a day lasts 8 minutes. Walking, animals, weather and everything else that moves keep their pace; people get to stay. What fills
  a part of the day in real seconds stretches with it: visits to friends, the neighbours' work, looking at the merchant's goods, the lake lanterns
  (they would have burned out before the last was set), and a longer rest between strolls. The dance keeps its tempo.
- **Result:** about a quarter fewer on the move, before D124.
- **Consequence:** a season is 24 minutes, and the first campfire is four minutes into a first visit instead of two and a half. Sleeping in the
  cottage still skips ahead.
- **Found on the way:** a chick whose place beside its mother fell outside the fence stood on top of her. It now takes another side.

## D124 — Homes that are lived in

- **Context:** by day nobody was ever indoors, and people went in and out of their houses by vanishing on the doorstep.
- **Over midday** (11:30 AM to 4 PM, a few at a time) six of the villagers go home for a while. With D123 about three people are walking at any
  time around noon, where there were six or seven.
- **Doors** swing open for whoever goes in or comes out, and they are seen stepping through. The doors watch people instead of each routine
  telling its door, so whatever takes somebody home (rain, bedtime, a visit to a friend) opens it.
- **Windows:** the shadows of those at home pass behind them after dark. Homes go dark later (10:25 to 11:40 PM): with the longer day people
  got home just as the lights went out. The bakery's windows are lit in the evening too, since two people live there.
- **Chimneys** smoke by who is in: most at mealtimes, a little by day, hardly at all from an empty house. Your cottage, the studio and the inn
  are always warm.
- **Found on the way:** following a villager you forgot whom you had just gone round, and could get stuck behind them.

## D125 — You belong here: small favours and friends (user decision)

- **Context:** the villagers had names, homes and friends, but the visitor was only ever looking on.
- **Two favours a day**, each one errand: take something to a neighbour, or fetch a fish, an apple, a bun or a shell. Two
  kindnesses make a friend, so a first visitor can have one within minutes.
- **No pressure:** nothing to refuse, no timer, no failing. What you carry waits for you, and it never gets in the way of talking,
  the studio or the quick tour.
- **Both sides remember:** the one who asked and the one you brought it to. Whoever was nearly your friend asks first, so
  friendships get somewhere.
- **Always within reach:** whoever it is for may be at home, in the inn or in the bakery. Their door answers day and night, and the note
  says where they are. Simulated on three islands, nobody was ever out of reach.
- **Help finding them** (user request: a newcomer doesn't know who Hana is): the note shows their face, says who they are and what
  they are by, and is a button that walks you there. Out of view, their face waits at the edge of the screen with a pointer; what is
  to be fetched shows as itself. No line or footprints on the ground: that would spoil the look of the village.
- **Walking there keeps at it:** after them as they walk on, through doors, and as near as there is room (handing over across a fence).
  If somebody else is on the doorstep, you wait. Any step, tap or message of your own ends it.
- **Every tapped walk got steadier by it:** it takes the shorter axis first, so it no longer cuts corners into lanterns, and it
  doesn't snap back to the tile's middle while going round somebody.
- **Friendship changes words only** (hellos, a heart instead of a wave, the journal's Friends page): no points, no rewards to chase.

## D126 — Step inside the tea house and the post office (user decision)

- **Context:** both had a front door, a host and a daily purpose, but you could only look at them from outside.
- **The tea house** (open 5:30 AM to 8:50 PM): Hana behind her counter in the morning and around noon, out on the terrace in the afternoon.
  Sit on a cushion and she brings the season's tea; while she is out you pour your own. Two neighbours drop in around noon.
  Rain, and the first snow, bring afternoon tea in here.
- **The post office** (open 5:15 AM to 9:05 PM): after the round, and again after lunch, Pip empties the letterbox and goes in to sort: letters to
  their pigeonholes, parcels to the counter. The writing desk opens the contact page, which is what a letter is for.
- **The favours work in there:** eggs for Hana can be handed over her counter.
- **One way for all rooms with tables:** serving, guests and bowls are shared with the inn (`tableService.ts`), going round one's work with
  the bakery (`roomShift.ts`), so the next room needs a layout, words and art.
- **Found on the way:** if you stood in the doorway, guests (in the inn too) got up and could not leave. Now they keep their seats until you
  move on. On campfire and festival days in winter the neighbours kept their summer day; fixed.
- **Hana's and the innkeeper's words** over a cup or a bowl now come with their face and name.

## D127 — Dinner at Old Tom's: inside the farmhouse (user decision)

- **Context:** the last of the three homes suggested with D126, "with the family at dinner".
- **The room** (open 5:15 AM to 10:35 PM): an iron range with the stew on it, a blue dresser, his chair and a hen in a basket, and one long table.
- **Dinner is at midday.** Most evenings already have an event, and a midday dinner is seen early in a visit. Old Tom comes in from
  the animals to cook (new activity `cook`), and two tablefuls take turns: Finn and Poppy one day; Rosa, Bruno and Granny May the next
  (the day she isn't at the tea house). Bram lives too far off to be in time.
- **His day** was put in order for it: hay and milking in the morning, dinner, then the llama's brushing (its old hour was too short to get any
  done, which the clock-running test in `pastureChores.test.ts` now watches). The look at the hens in the afternoon made way.
- **No dinner when everybody eats out:** in the spring picnic's season and on the harvest table's day (people set off for his table and
  turned round halfway).
- **While he is out** the pot is warm and you help yourself. In the evening he is in, before bed.
- **A full table may never shut anybody in:** people sitting take up the tile below their chair. `tableRoom.test.ts` now checks, for the inn, the
  tea house and the farmhouse, that the door, the work and every table can be reached with every seat taken. The tea house failed it (two of
  its cushions), so both rooms have a row of floor more by the door.

## D128 — A real home to visit: inside the family's house (user decision)

- **Context:** the user asked for more rooms. So far they were workplaces or places to eat; this is the first home of somebody else's.
- **Which house** differs from island to island (the kid's family take any village house), so it isn't in the registry: `game/roomBehind.ts`
  asks for a building's own room first, then whether it is theirs. Where they live over the bakery there is none: its door leads to the shop.
- **Always something to do:** they are out for much of the day, so the room has things of its own. Help with the toy on Bruno's bench (three
  goes, another toy each day, the finished ones stand on the toy box), strum the guitar, look at the kid's drawings.
- **Nobody's day changed for it.** Whoever is at home on the island is in the room: Rosa and Bruno around midday and after
  dark, the kid over the crayons from early evening, Finn if he lives there, and friends who have dropped in.
- **The door** (5:15 AM to 10:25 PM) shuts when the first lamps in the village go out. Favours are handed over inside while it is open.

## D129 — Inside the windmill (user decision)

- **Context:** suggested together with D128, as the room most unlike the others: something in it always moves, so it needs nobody at home.
- **The gears turn with the wind**, like the sails outside (the same breeze), teeth meeting teeth. The picture repeats after a sixth of a turn,
  so `GEAR_FRAMES` small steps are enough.
- **Something to do:** pull the rope and the stones grind for a while; a sack of flour lands on the bakery's cart. Three a day, then the cart is full.
- **Always open.** The door's old words moved inside, to the gears.
- **Walls of its own:** a room can now say what its back wall is made of (`WallStyle`: papered, limewashed stone, logs).

## D130 — Poppy and Nell's house, half jungle, half tidy (user: "any rooms u think of")

- **Context:** the user was away and asked for the rest of the rooms, trusting the design. This was the last closed house in the village.
- **The room** is two halves with a chalk line between them: Nell's brooms by size, a made bed and lanterns; Poppy's seedlings, ferns and
  hammock. The plants have begun to cross the line.
- **Things that stay yours:** a pot you may water once a day. It comes on overnight, from a seed to a flower in four waterings, and waits if
  you forget it. It is remembered between visits (`island.rooms`), with the day, so reloading doesn't make it grow.
- **Also:** lanterns to light, a lost property box with something else in it every day, and a map that says where three people are right now.
- **Shared code:** `game/housemates.ts` is who is in and what they do, taken out of the family's house and used by Bram's cabin too.
- **Whose house:** wherever Poppy lives, unless that is the family's house already. Nell is there only if she lives there. On a few dice-button
  islands one house stays closed (Nell by herself), which also keeps the knock at a shut door for favours.

## D131 — Bram's cabin in the woods (user: "any rooms u think of")

- **The smallest room:** logs all round, an iron stove, a bed under a wool blanket with ears, a knitted bear for a rug (nobody was hunted).
- **Something new each day:** Bram carves a forest animal a day, six in turn. Today's is on the bench and its place on the shelf is empty.
- **Something to do:** put a log on; the fire leaps up, the kettle steams, and there is tea.

## D132 — A room upstairs at the inn (user: "any rooms u think of")

- **The stairs lead somewhere now.** A piece of furniture can lead to another room (`{ leadsTo }`), and a room's door can lead to a
  place other than the island (`InteriorDefinition.leadsTo`). The way out on to the island (`returnPoint`) is kept meanwhile.
- **The window is the point of it:** the lake by day, at sundown, at night and under ice, and a sail that comes and goes. It is a picture, not
  the real lake: the room is small, and the real view would show nobody much.
- **The bed works** like your own, with its own good morning. Nobody stays in it: the boat's visitor leaves the same evening.
- **The guest book** keeps your name, also between visits.

## D133 — What the check of every room found (2027-01-02)

- **Snow indoors:** snow sprites are chosen by key, and `rocking_chair` began with `rock`. Nothing indoors gets snow now, whatever its key.
- **Shadows on the walls:** a shadow is wider than its piece and spilled over the wall beside it, in older rooms too. Indoors they are kept on the
  floor (`floorSpan`; `objectShadows.test.ts` goes through every room).
- **Guests in the way:** a guest could stand where Poppy had to pass and shut her in. `homeSpots.test.ts` checks for every home that with all
  the guests in, everybody can still reach everything they do.
- **Pinned in a doorway:** whoever stood just where you came in overlapped you, and every step counted as a bump, the step away too.
  `stepsInto` only counts steps further in, for you and for the villagers.
- **Face to face on the doormat:** neither could pass. They step back outside and come in again later (`meetsYouInTheDoorway`).
- **All night by the fire:** Bram got up from the log beside the night owl, walked along the owl's knees, and stood there until morning. Off a seat
  you go to the middle of the tile first, then sideways (`stepTowards`). `walkApart.test.ts` covers these three.
- **A clear moon in the rain:** the window upstairs at the inn now has a view for rain, by day and by night (`paintLakeView.ts`).
- Found by a made-up visitor who walks, taps and presses at random for days, on 11 islands and in all seasons (a script, not in the repo).

## D134 — Life across the whole island (user: "build life across the whole island")

- **Why:** nobody ever went to the north coast, the western meadow, the southeast woods or the south beach (0 to 5% of late morning and midday).
  Now somebody is there 10 to 21% of that time, without a single new villager.
- **Four places, worked out at run time** (`dayOutPlaces`), not on the map: a rug and an easel by the lookout, patches to pick in the woods, towels and a
  swim at the beach, four sheep in the meadow. Every island finds them, except that a narrow beach has no towels and a rocky one no swim.
- **A round of four days** (`daysOut.trips`). Only people who have no tea at Hana's and no dinner at Old Tom's that day go, so no other plan is spoiled. They
  come back early for a meal outdoors, a campfire or a party, and go home in the rain.
- **Something for you at each:** sit on the rug or the towel, look at the painting, pick what the season has, stroke the sheep.
- **One in the sea at a time,** sunk to the neck (`uWaterline` cuts the sprite) with rings round them. They wade in and out: nobody appears in the water.
- **Towels and easel come and go unseen,** like the other things that are set up (`unseenTiles`).
- **Older bugs found on the way:** on islands without a market stall (about one in five) the morning's shoppers stood at their own door for hours; now they go
  about. The puppy could sit down on the kid's own tile; now it moves over.
