// Terrain tiles (16×16): patterned ground in a few variants so large areas
// don't look tiled, and 3-frame animation strips for water.
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  rotate90,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fill, TILE_PX, wrappedLine } from './paint';
import { PALETTE, type Ramp } from './palette';

/** Every animated terrain sprite shares this frame count (one frame counter drives all water). */
export const WATER_FRAME_COUNT = 3;
const GROUND_VARIANTS = 6;
const WATER_VARIANTS = 2;

const tileRng = (key: string): Rng => createRng(hashString(key));

/** Picks spots spread over the tile: one per cell of a jittered grid. */
function spreadSpots(rng: Rng, cells: number, margin = 1): { x: number; y: number }[] {
  const cellSize = TILE_PX / cells;
  const spots: { x: number; y: number }[] = [];
  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      spots.push({
        x: Math.floor(cx * cellSize + rng.range(margin, cellSize - margin)),
        y: Math.floor(cy * cellSize + rng.range(margin, cellSize - margin)),
      });
    }
  }
  return spots;
}

/** A small grass tuft: blades fanning out from a dark foot, the lit ones on the left. */
function grassTuft(tile: PixelCanvas, tones: Ramp, x: number, y: number): void {
  for (const [dx, dy, tone] of [
    [0, -1, tones.light],
    [1, 0, tones.dark],
    [2, -2, tones.highlight],
    [2, -1, tones.light],
    [2, 0, tones.dark],
    [3, 0, tones.dark],
    [4, -1, tones.dark],
    [4, -2, tones.light],
  ] as const) {
    setPixel(tile, x + dx, y + dy, tone);
  }
}

/** How much grows on each grass tile: most are nearly plain, so the eye finds no grid. */
const GRASS_TILES = [
  { blades: 3, tufts: 0 },
  { blades: 5, tufts: 0 },
  { blades: 4, tufts: 1 },
  { blades: 2, tufts: 0 },
  { blades: 6, tufts: 0 },
  { blades: 5, tufts: 2 },
] as const;

/**
 * Grass: a calm base with short upright blades (a light tip over a darker foot), as if brushed one
 * way, and on some tiles a tuft. Sparse detail keeps meadows readable.
 */
function grassTile(tones: Ramp, rng: Rng, variant: number): PixelCanvas {
  const tile = createPixelCanvas(TILE_PX, TILE_PX);
  fill(tile, tones.base);
  const { blades, tufts } = GRASS_TILES[variant % GRASS_TILES.length] ?? GRASS_TILES[0];
  const spots = spreadSpots(rng, 3);
  for (let i = 0; i < blades; i++) {
    const [spot] = spots.splice(rng.int(0, spots.length - 1), 1);
    if (!spot) break;
    const { x, y } = spot;
    setPixel(tile, x, y, tones.light);
    if (rng.chance(0.5)) setPixel(tile, x, y - 1, tones.light);
    if (rng.chance(0.6)) setPixel(tile, x + 1, y + 1, tones.dark);
    if (rng.chance(0.45)) setPixel(tile, x + 2, y, tones.light);
  }
  for (let i = 0; i < tufts; i++)
    grassTuft(tile, tones, rng.int(1, 10), rng.int(4 + i * 6, 8 + i * 6));
  return tile;
}

/** One soft ripple the wind left in the sand: a lit crest with its shade just under it. */
function sandRipple(tile: PixelCanvas, rng: Rng, y: number): void {
  const { dark, light, highlight } = PALETTE.sand;
  const from = rng.int(1, 4);
  const length = rng.int(7, 10);
  for (let i = 0; i < length; i++) {
    const dip = Math.round(Math.sin((i / (length - 1)) * Math.PI) * 1.4);
    const x = from + i;
    setPixel(tile, x, y + dip, i > 2 && i < length - 3 ? highlight : light);
    if (i > 1 && i < length - 2 && i % 4 !== 3) setPixel(tile, x, y + dip + 1, dark);
  }
}

/** Sand: smooth, with wind ripples on some tiles and a few grains on the others. */
function sandTile(rng: Rng, variant: number): PixelCanvas {
  const tile = createPixelCanvas(TILE_PX, TILE_PX);
  const { dark, base, light, highlight } = PALETTE.sand;
  fill(tile, base);
  if (variant % 3 === 1) {
    sandRipple(tile, rng, rng.int(2, 4));
    sandRipple(tile, rng, rng.int(9, 11));
  }
  if (variant % 3 === 2) sandRipple(tile, rng, rng.int(5, 8));
  for (const { x, y } of spreadSpots(rng, 2)) {
    if (rng.chance(0.4)) continue;
    setPixel(tile, x, y, rng.chance(0.5) ? dark : highlight);
    setPixel(tile, x + 1, y, light);
  }
  return tile;
}

/** A rounded pebble: lit on top, sitting in its own small shade. */
function pebble(tile: PixelCanvas, x: number, y: number, wide: boolean): void {
  const { outline, dark, highlight, light } = PALETTE.path;
  const width = wide ? 3 : 2;
  fillRect(tile, x, y, width, 1, highlight);
  fillRect(tile, x, y + 1, width, 1, light);
  setPixel(tile, x + width - 1, y + 1, dark);
  fillRect(tile, x, y + 2, width, 1, dark);
  setPixel(tile, x + width - 1, y + 2, outline);
}

/** Dirt: warm and soft, in broad lighter and darker smudges, with small pebbles pressed in. */
function pathTile(rng: Rng, variant: number): PixelCanvas {
  const tile = createPixelCanvas(TILE_PX, TILE_PX);
  const { dark, base, light } = PALETTE.path;
  fill(tile, base);
  for (const { x, y } of spreadSpots(rng, 2)) {
    fillRect(tile, x, y, rng.int(3, 5), 1, light);
    fillRect(tile, x + 1, y + 1, rng.int(2, 3), 1, light);
  }
  for (const { x, y } of spreadSpots(rng, 2)) if (rng.chance(0.6)) setPixel(tile, x, y, dark);
  for (let i = 0; i < variant % 3; i++) {
    pebble(tile, rng.int(1, 5) + i * 7, rng.int(2, 11), rng.chance(0.4));
  }
  return tile;
}

/**
 * Water: a few wave glyphs (a shallow "︶" with a bright crest) that drift one
 * pixel per frame and wrap at the tile edge, so neighbouring tiles stay seamless.
 */
function waterFrames(tones: Ramp, rng: Rng): PixelCanvas[] {
  const waves = spreadSpots(rng, 2, 2).map((spot) => ({ ...spot, length: rng.int(4, 6) }));
  const glints = Array.from({ length: 3 }, () => ({ x: rng.int(0, 15), y: rng.int(0, 15) }));
  return Array.from({ length: WATER_FRAME_COUNT }, (_, frame) => {
    const tile = createPixelCanvas(TILE_PX, TILE_PX);
    fill(tile, tones.base);
    for (const wave of waves) {
      const x = wave.x + frame;
      setPixel(tile, x % TILE_PX, wave.y, tones.light);
      wrappedLine(tile, x + 1, wave.y + 1, wave.length - 2, tones.light);
      setPixel(tile, (x + wave.length - 1) % TILE_PX, wave.y, tones.light);
      setPixel(tile, (x + 2) % TILE_PX, wave.y + 1, tones.highlight);
      wrappedLine(tile, x + 1, wave.y + 2, wave.length - 2, tones.dark);
    }
    for (const glint of glints) {
      if ((glint.x + frame) % 3 === 0) setPixel(tile, glint.x, glint.y, tones.highlight);
    }
    return tile;
  });
}

/** Painted for a dock running north–south (boards across); rotated for east–west. */
function dockTile(horizontal: boolean): PixelCanvas {
  const tile = createPixelCanvas(TILE_PX, TILE_PX);
  const { outline, dark, base, light } = PALETTE.dock;
  const left = 3;
  const width = TILE_PX - 6;
  for (let y = 0; y < TILE_PX; y++) {
    const row = y % 4;
    const tone = row === 3 ? outline : row === 0 ? light : row === 2 ? dark : base;
    fillRect(tile, left, y, width, 1, tone);
  }
  fillRect(tile, left - 1, 0, 1, TILE_PX, outline);
  fillRect(tile, left + width, 0, 1, TILE_PX, outline);
  // Posts beside the planks.
  for (const x of [left - 2, left + width + 1]) {
    fillRect(tile, x, 5, 1, 4, PALETTE.bark.outline);
    setPixel(tile, x, 5, PALETTE.bark.light);
  }
  return horizontal ? rotate90(tile) : tile;
}

function variants(
  key: string,
  count: number,
  paint: (rng: Rng, variant: number) => PixelCanvas[],
): SpriteSource[] {
  return Array.from({ length: count }, (_, i) => {
    const variantKey = `${key}.${String(i)}`;
    return { key: variantKey, frames: paint(tileRng(variantKey), i) };
  });
}

export function paintTileSprites(): SpriteSource[] {
  return [
    ...variants('tile_grass', GROUND_VARIANTS, (rng, i) => [grassTile(PALETTE.grass, rng, i)]),
    ...variants('tile_sand', GROUND_VARIANTS, (rng, i) => [sandTile(rng, i)]),
    ...variants('tile_path', GROUND_VARIANTS, (rng, i) => [pathTile(rng, i)]),
    // (The sea's own colours go on by depth, in the tilemap shader: here only its ripples count, on one flat blue.)
    ...variants('tile_deep_sea', WATER_VARIANTS, (rng) => waterFrames(PALETTE.deepSea, rng)),
    ...variants('tile_shallow_sea', WATER_VARIANTS, (rng) => waterFrames(PALETTE.deepSea, rng)),
    ...variants('tile_lake_water', WATER_VARIANTS, (rng) => waterFrames(PALETTE.lakeWater, rng)),
    ...variants('tile_lake_shallow', WATER_VARIANTS, (rng) =>
      waterFrames(PALETTE.lakeShallow, rng),
    ),
    { key: 'tile_dock_v', frames: [dockTile(false)] },
    { key: 'tile_dock_h', frames: [dockTile(true)] },
  ];
}
