// The harvest table (render/HarvestTable): trestles, then the boards, then a cream cloth hanging in soft
// folds, with a garland of autumn leaves and berries along its edge and a plate at every place; the long
// benches; and the boards as they are carried over. The dishes on it are in `harvestDishes`.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import {
  DISH_COLOURS,
  HARVEST_DISHES,
  harvestDishAt,
  harvestDishKey,
  paintDish,
  PLATE,
} from './harvestDishes';
import { stamp } from './paint';
import { ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

export { HARVEST_DISHES, harvestDishAt, harvestDishKey };

export const HARVEST_KEYS = {
  table: 'harvest_table',
  bench: 'harvest_bench',
  boards: 'harvest_boards',
  stool: 'harvest_stool',
} as const;
/** Trestles; the boards on them; laid. */
export const HARVEST_TABLE_FRAMES = 3;
export const harvestStage = (setUp: number): number =>
  setUp >= 1 ? HARVEST_TABLE_FRAMES - 1 : Math.min(1, Math.floor(setUp * HARVEST_TABLE_FRAMES));

const WIDTH = 78;
const HEIGHT = 24;
/** The top seen from above, then what hangs (or stands) below its front edge. */
const TOP_ROWS = 13;
const DROP_ROWS = 7;

const LINEN = {
  lit: hexToRgba('#fffaf0'),
  top: hexToRgba('#faf0dc'),
  stripe: hexToRgba('#e9a860'),
  hang: hexToRgba('#efe0c4'),
  fold: hexToRgba('#d8c29c'),
  crest: hexToRgba('#fdf3de'),
} as const;

const TRESTLES_AT = [8, 34, 60] as const;
const TRESTLE = { width: 10, height: 11 } as const;

/** An A of two splayed legs under a beam, with a bar between them. */
function paintTrestles(canvas: PixelCanvas): void {
  const rng = rngFor('harvest trestles');
  const top = HEIGHT - 1 - TRESTLE.height;
  for (const x of TRESTLES_AT) {
    board(canvas, x + 2, HEIGHT - 5, TRESTLE.width - 4, 2, ROOM.oak, rng);
    for (const [dy, dx] of [
      [2, 2],
      [5, 1],
      [8, 0],
    ] as const) {
      upright(canvas, x + dx, top + dy, 2, 3, ROOM.oak, rng);
      upright(canvas, x + TRESTLE.width - 2 - dx, top + dy, 2, 3, ROOM.oak, rng);
    }
    board(canvas, x, top, TRESTLE.width, 2, ROOM.oak, rng);
  }
}

/** Long pale strokes along each board. */
const GRAIN_STROKES = 4;

/** Three long boards seen from above, and their front edge. */
function paintBoards(canvas: PixelCanvas): void {
  const rng = rngFor('harvest boards');
  const { light, base, dark, highlight } = ROOM.oak;
  for (const y of [1, 5, 9]) {
    fillRect(canvas, 1, y, WIDTH - 2, 1, light);
    fillRect(canvas, 1, y + 1, WIDTH - 2, 2, base);
    fillRect(canvas, 1, y + 3, WIDTH - 2, 1, dark);
    fillRect(canvas, rng.int(4, 50), y, rng.int(8, 16), 1, highlight);
    for (let i = 0; i < GRAIN_STROKES; i++) {
      fillRect(canvas, rng.int(3, WIDTH - 12), y + rng.int(1, 2), rng.int(3, 8), 1, light);
    }
  }
  fillRect(canvas, 1, TOP_ROWS, WIDTH - 2, 2, ROOM.oak.dark);
  fillRect(canvas, 1, TOP_ROWS, WIDTH - 2, 1, ROOM.oak.outline);
}

/** Places along the table (px): everyone's plate, behind it and before it. */
const PLATES: readonly (readonly [x: number, y: number])[] = [
  [3, 1],
  [19, 1],
  [35, 1],
  [51, 1],
  [67, 1],
  [3, 9],
  [19, 9],
  [35, 9],
  [51, 9],
  [67, 9],
];

const { a, A, r, R, y: gold, Y, g, G } = DISH_COLOURS;
/** The garland's leaves (light, shaded), in turn. */
const LEAVES: readonly (readonly [Rgba, Rgba])[] = [
  [a, A],
  [r, R],
  [gold, Y],
  [g, G],
];
const LEAF_EVERY_PX = 4;
const SWAG_PX = 15;
/** How wide the cloth's folds are where it hangs; its foot goes up and down with them. */
const FOLD_PX = 6;

function paintGarland(canvas: PixelCanvas): void {
  const sagAt = (x: number): number =>
    Math.round(2.4 * Math.sin((((x - 1) % SWAG_PX) / SWAG_PX) * Math.PI));
  for (let x = 2; x < WIDTH - 2; x++) setPixel(canvas, x, TOP_ROWS + 1 + sagAt(x), G);
  for (let x = 2, i = 0; x < WIDTH - 3; x += LEAF_EVERY_PX, i++) {
    const [light, shaded] = LEAVES[(i * 3) % LEAVES.length] ?? [a, A];
    const y = TOP_ROWS + sagAt(x);
    setPixel(canvas, x, y, light);
    setPixel(canvas, x + 1, y, light);
    setPixel(canvas, x, y + 1, light);
    setPixel(canvas, x + 1, y + 1, shaded);
    setPixel(canvas, x + (i % 2), y + 2, shaded);
    // A berry between the leaves.
    if (i % 2 === 1) setPixel(canvas, x + 3, y + 1, r);
  }
}

function paintCloth(canvas: PixelCanvas): void {
  const width = WIDTH - 2;
  for (let x = 1; x <= width; x++) {
    const fold = (x - 1) % FOLD_PX;
    const foot = DROP_ROWS - (fold === FOLD_PX - 1 || fold === 0 ? 1 : 0);
    const tone = fold === FOLD_PX - 1 ? LINEN.fold : fold === 2 ? LINEN.crest : LINEN.hang;
    fillRect(canvas, x, TOP_ROWS, 1, foot, tone);
  }
  fillRect(canvas, 1, 1, width, TOP_ROWS - 1, LINEN.top);
  fillRect(canvas, 1, 1, width, 1, LINEN.lit);
  // A russet stripe runs round the top, just in from its edge.
  fillRect(canvas, 2, 2, width - 2, 1, LINEN.stripe);
  fillRect(canvas, 2, TOP_ROWS - 2, width - 2, 1, LINEN.stripe);
  fillRect(canvas, 2, 2, 1, TOP_ROWS - 3, LINEN.stripe);
  fillRect(canvas, width - 1, 2, 1, TOP_ROWS - 3, LINEN.stripe);
  for (const [x, y] of PLATES) stamp(canvas, x, y, PLATE, DISH_COLOURS);
  paintGarland(canvas);
}

function table(stage: number): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, HEIGHT);
  paintTrestles(canvas);
  if (stage === 1) paintBoards(canvas);
  if (stage === 2) paintCloth(canvas);
  rimAround(canvas);
  return canvas;
}

const BENCH_HEIGHT = 8;
function bench(): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, BENCH_HEIGHT);
  const rng = rngFor('harvest bench');
  for (const x of [5, 38, 71]) upright(canvas, x, 4, 2, 3, ROOM.walnut, rng);
  board(canvas, 1, 1, WIDTH - 2, 3, ROOM.oak, rng);
  rimAround(canvas);
  return canvas;
}

/** What they sit on at the table's ends. */
function stool(): PixelCanvas {
  const canvas = createPixelCanvas(12, BENCH_HEIGHT);
  const rng = rngFor('harvest stool');
  for (const x of [2, 8]) upright(canvas, x, 4, 2, 3, ROOM.walnut, rng);
  board(canvas, 1, 1, 10, 3, ROOM.oak, rng);
  rimAround(canvas);
  return canvas;
}

/** Two boards under one arm. */
function carriedBoards(): PixelCanvas {
  const canvas = createPixelCanvas(24, 5);
  const rng = rngFor('harvest carried');
  board(canvas, 1, 2, 21, 2, ROOM.walnut, rng);
  board(canvas, 2, 1, 21, 2, ROOM.oak, rng);
  rimAround(canvas);
  return canvas;
}

export function paintHarvestSprites(): SpriteSource[] {
  return [
    {
      key: HARVEST_KEYS.table,
      frames: Array.from({ length: HARVEST_TABLE_FRAMES }, (_, stage) => table(stage)),
    },
    { key: HARVEST_KEYS.bench, frames: [bench()] },
    { key: HARVEST_KEYS.stool, frames: [stool()] },
    { key: HARVEST_KEYS.boards, frames: [carriedBoards()] },
    ...HARVEST_DISHES.map((role) => ({ key: harvestDishKey(role), frames: [paintDish(role)] })),
  ];
}
