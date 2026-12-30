// The harvest table (render/HarvestTable): trestles, then the boards, then a cream cloth with a garland of
// autumn leaves along its edge and a plate at every place; the long benches; the boards as they are
// carried over; and what each villager brings to it (the same picture in their arms and on the table).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import type { VillagerRole } from '../core/entities/villager';
import { stamp } from './paint';

export const HARVEST_KEYS = {
  table: 'harvest_table',
  bench: 'harvest_bench',
  boards: 'harvest_boards',
} as const;
/** Trestles; the boards on them; laid. */
export const HARVEST_TABLE_FRAMES = 3;
export const harvestStage = (setUp: number): number =>
  setUp >= 1 ? HARVEST_TABLE_FRAMES - 1 : Math.min(1, Math.floor(setUp * HARVEST_TABLE_FRAMES));

const WIDTH = 78;
const HEIGHT = 24;
/** The top seen from above, then what hangs (or stands) below its front edge. */
const TOP_ROWS = 13;
const DROP_ROWS = 8;

const COLOURS = {
  o: '#3a2416', // outline
  h: '#a8713f', // wood
  H: '#c99259', // wood, lit
  d: '#7a4c2a', // wood, shaded
  w: '#fff6e2', // cloth, plates
  W: '#ecdcb8', // ...shaded
  q: '#c9b58c', // ...its folds
  r: '#cf4f34', // red
  R: '#97331f', // ...shaded
  a: '#f0923a', // orange
  A: '#c9661f', // ...shaded
  l: '#ffbe6a', // ...lit
  y: '#f3c64f', // gold
  Y: '#c18f2a', // ...shaded
  g: '#7fae48', // green
  G: '#4f7c30', // ...shaded
  c: '#e2a85c', // crust
  C: '#b87635', // ...shaded
  b: '#f4d79c', // crumb, lit crust
  s: '#a9b8c4', // fish
  S: '#74879a', // ...shaded
  p: '#8a4a86', // grapes
  P: '#5e2f5e', // ...shaded
} as const;
type Letter = keyof typeof COLOURS;
const PALETTE = Object.fromEntries(
  Object.entries(COLOURS).map(([letter, hex]) => [letter, hexToRgba(hex)]),
) as Readonly<Record<Letter, ReturnType<typeof hexToRgba>>>;

function rect(
  canvas: PixelCanvas,
  letter: Letter,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) setPixel(canvas, x + dx, y + dy, PALETTE[letter]);
  }
}

// prettier-ignore
const TRESTLE = [
  'oooooooooo',
  'oHHHHHHHHo',
  'oooooooooo',
  '..ohooho..',
  '..ohooho..',
  '.oho..oho.',
  '.ohooooho.',
  '.ohhhhhho.',
  '.oho..oho.',
  'oho....oho',
  'oho....oho',
  'ooo....ooo',
];
const TRESTLES_AT = [8, 34, 60] as const;

function paintTrestles(canvas: PixelCanvas): void {
  for (const x of TRESTLES_AT) stamp(canvas, x, HEIGHT - TRESTLE.length, TRESTLE, PALETTE);
}

/** Four long boards, and their front edge. */
function paintBoards(canvas: PixelCanvas): void {
  rect(canvas, 'o', 0, 0, WIDTH, TOP_ROWS + 3);
  rect(canvas, 'h', 1, 1, WIDTH - 2, TOP_ROWS - 1);
  rect(canvas, 'd', 1, TOP_ROWS + 1, WIDTH - 2, 1);
  for (const y of [1, 4, 7, 10]) rect(canvas, 'H', 1, y, WIDTH - 2, 1);
  for (const y of [3, 6, 9]) rect(canvas, 'd', 1, y, WIDTH - 2, 1);
}

/** Places along the table (px): everyone's plate, behind it and (at the ends) before it. */
const PLATES: readonly (readonly [x: number, y: number])[] = [
  [3, 1],
  [19, 1],
  [35, 1],
  [51, 1],
  [67, 1],
  [3, 9],
  [67, 9],
];
const PLATE = ['.ssssss.', 'swwwwwws', '.SSSSSS.'];

const LEAVES: readonly Letter[] = ['a', 'r', 'y', 'g', 'a', 'y', 'r'];
const LEAF_EVERY_PX = 4;
const SWAG_PX = 16;

function paintCloth(canvas: PixelCanvas): void {
  const bottom = TOP_ROWS + DROP_ROWS;
  rect(canvas, 'o', 0, 0, WIDTH, bottom);
  rect(canvas, 'w', 1, 1, WIDTH - 2, TOP_ROWS - 1);
  rect(canvas, 'W', 1, TOP_ROWS, WIDTH - 2, DROP_ROWS - 1);
  // A russet stripe along the top's edges, and soft folds where it hangs.
  rect(canvas, 'l', 2, 2, WIDTH - 4, 1);
  rect(canvas, 'l', 2, TOP_ROWS - 2, WIDTH - 4, 1);
  for (let x = 6; x < WIDTH - 4; x += 9) rect(canvas, 'q', x, TOP_ROWS + 2, 1, DROP_ROWS - 3);
  for (const [x, y] of PLATES) stamp(canvas, x, y, PLATE, PALETTE);
  // The garland, in swags along the front edge.
  for (let x = 2; x < WIDTH - 3; x += LEAF_EVERY_PX) {
    const sag = Math.round(2 * Math.sin((((x - 2) % SWAG_PX) / SWAG_PX) * Math.PI));
    const leaf = LEAVES[((x / 2) % LEAVES.length) | 0] ?? 'a';
    rect(canvas, 'G', x - 1, TOP_ROWS + 1 + sag, LEAF_EVERY_PX, 1);
    rect(canvas, leaf, x, TOP_ROWS + sag, 2, 3);
    setPixel(canvas, x + 2, TOP_ROWS + 1 + sag, PALETTE[leaf]);
  }
}

function table(stage: number): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, HEIGHT);
  paintTrestles(canvas);
  if (stage === 1) paintBoards(canvas);
  if (stage === 2) paintCloth(canvas);
  return canvas;
}

const BENCH_HEIGHT = 8;
function bench(): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, BENCH_HEIGHT);
  for (const x of [4, 37, 70]) {
    rect(canvas, 'o', x, 4, 4, 4);
    rect(canvas, 'd', x + 1, 4, 2, 3);
  }
  rect(canvas, 'o', 0, 0, WIDTH, 5);
  rect(canvas, 'H', 1, 1, WIDTH - 2, 2);
  rect(canvas, 'h', 1, 3, WIDTH - 2, 1);
  return canvas;
}

// prettier-ignore
const BOARDS = [
  'oooooooooooooooooooooooo',
  'oHHHHHHHHHHHHHHHHHHHHHHo',
  'odddddddddddddddddddddho',
  'ohhhhhhhhhhhhhhhhhhhhhho',
  'oooooooooooooooooooooooo',
];

// prettier-ignore
const PIE = [
  '...ooooooo...',
  '.oobcbcbcboo.',
  'obcCcbcCcbcCo',
  'ocbcCcbcCcbco',
  'oWcCcbcCcbcWo',
  '.oqWwwwwwWqo.',
  '..ooooooooo..',
];
// prettier-ignore
const FISH = [
  '....ooooooo...oo',
  '..oosssssssoooSo',
  '.osssSssSssssSSo',
  'oWosssssssoooSoW',
  'oWgooooooogyyooW',
  '.oWwwwwwwwwwWWo.',
  '..oooooooooooo..',
];
// prettier-ignore
const BREAD = [
  '...ooo..ooo....',
  '..obcCoobcCooo.',
  '.obccCobccCobco',
  '.obcCoobcCobcCo',
  'oooooooooooooo.',
  'oHdHdHdHdHdHdo.',
  'odHdHdHdHdHdHo.',
  '.oHdHdHdHdHdo..',
  '..oooooooooo...',
];
// prettier-ignore
const CIDER = [
  '..oooo...',
  '..owwo...',
  '...oosoo.',
  '..osssoso',
  '.oswsssoo',
  '.osaaaSo.',
  '.osaaaSo.',
  '.ossssSo.',
  '..ooooo..',
];
// prettier-ignore
const CHEESE = [
  '......ooo....',
  '..ooooyyyo.o.',
  '.oyyyyyyyoopo',
  'oyYyyyYyyoppo',
  'oyyyyyyyyopPo',
  'oYYYYYYYYoPoo',
  'odHHHHHHHHHdo',
  '.ooooooooooo.',
];
// prettier-ignore
const PUMPKIN = [
  '.......oo......',
  '......oGgo.....',
  '...oooooGoooo..',
  '.ooaaoalaoaaoo.',
  'oalaoalaaaoaaAo',
  'oalaoalaaaoaaAo',
  'olaaoalaaaoaaAo',
  'oaaaoaaaaaoaaAo',
  'oaaAoaaaaAoaAAo',
  '.oAAoaaaAAoAAo.',
  '..oooAAAAAooo..',
  '.....ooooo.....',
];

/** What each brings, and where it stands on the table (px: its middle, and its foot from the top). */
interface Dish {
  readonly rows: readonly string[];
  readonly x: number;
  readonly footY: number;
}
const DISHES: Readonly<Partial<Record<VillagerRole, Dish>>> = {
  lumberjack: { rows: CIDER, x: 28, footY: 8 },
  postman: { rows: CHEESE, x: 10, footY: 9 },
  keeper: { rows: PIE, x: 21, footY: 14 },
  rancher: { rows: PUMPKIN, x: 38, footY: 14 },
  baker: { rows: BREAD, x: 56, footY: 14 },
  owl: { rows: FISH, x: 61, footY: 7 },
};
export const HARVEST_DISHES = Object.keys(DISHES) as readonly VillagerRole[];
export const harvestDishKey = (role: VillagerRole): string => `harvest_dish_${role}`;
export const harvestDishAt = (role: VillagerRole): { x: number; footY: number } =>
  DISHES[role] ?? { x: 0, footY: 0 };

function picture(rows: readonly string[]): PixelCanvas {
  const canvas = createPixelCanvas(Math.max(...rows.map((row) => row.length)), rows.length);
  stamp(canvas, 0, 0, rows, PALETTE);
  return canvas;
}

export function paintHarvestSprites(): SpriteSource[] {
  return [
    {
      key: HARVEST_KEYS.table,
      frames: Array.from({ length: HARVEST_TABLE_FRAMES }, (_, stage) => table(stage)),
    },
    { key: HARVEST_KEYS.bench, frames: [bench()] },
    { key: HARVEST_KEYS.boards, frames: [picture(BOARDS)] },
    ...HARVEST_DISHES.map((role) => ({
      key: harvestDishKey(role),
      frames: [picture(DISHES[role]?.rows ?? [])],
    })),
  ];
}
