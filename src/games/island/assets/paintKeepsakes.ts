// What fills your cottage up (render/Keepsakes): a plaque for the best fish you've caught, a board for a
// little picture of each moment you've seen, a glass-topped case for what you've found on the beach, and
// a bowl for the apples you've picked. Bare until you've something to put there.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { BOWL_APPLES } from '../core/content/keepsakes';
import { MOMENT_IDS, type MomentId } from '../core/content/moments';
import { MOMENT_PHOTOS, PHOTO_COLOURS } from './momentPhotos';
import { insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';
import { ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

export const KEEPSAKE_KEYS = {
  plaque: 'fish_plaque',
  board: 'photo_board',
  case: 'shell_case',
  table: 'side_table',
  bowl: (apples: number): string => `apple_bowl_${String(apples)}`,
  photo: (id: MomentId): string => `photo_${id}`,
} as const;

/** Where each thing goes (px from the piece's top left). */
export const PLAQUE_FISH = { x: 6, y: 2 } as const;
export const PHOTO = { width: 10, height: 7 } as const;
export const PHOTOS_PER_ROW = 7;
/** How far down (px) each print hangs, in turn. */
const CROOKED = [0, 1, 0, 2, 1, 0, 1] as const;
export const photoSpot = (i: number): { x: number; y: number } => ({
  x: 2 + (i % PHOTOS_PER_ROW) * 11,
  // (Pinned up by hand: never quite level with the one beside it.)
  y: 2 + Math.floor(i / PHOTOS_PER_ROW) * 9 + (CROOKED[(i * 3) % CROOKED.length] ?? 0),
});
const CASE_COLUMNS = 4;
const CELL_PX = 11;
export const caseSpot = (i: number): { x: number; y: number } => ({
  x: 2 + (i % CASE_COLUMNS) * CELL_PX,
  y: 2 + Math.floor(i / CASE_COLUMNS) * CELL_PX,
});

const CORK = {
  base: hexToRgba('#c99a62'),
  dark: hexToRgba('#b28350'),
  light: hexToRgba('#dcb27c'),
};
const VELVET = {
  base: hexToRgba('#3f6672'),
  dark: hexToRgba('#2f505c'),
  seam: hexToRgba('#5a8490'),
};

/** 32×15: a walnut shield with a pale middle and a brass plate. */
function plaque(): PixelCanvas {
  const c = createPixelCanvas(32, 15);
  for (let y = 0; y < 15; y++) {
    for (let x = 0; x < 32; x++) {
      if (insideEllipse(x, y, 16, 7.5, 16.5, 8.2)) {
        setPixel(c, x, y, y < 3 ? ROOM.walnut.light : ROOM.walnut.base);
      }
      if (insideEllipse(x, y, 16, 7.5, 14, 6)) {
        setPixel(c, x, y, y < 4 ? hexToRgba('#d8bd90') : hexToRgba('#ead3aa'));
      }
    }
  }
  fillRect(c, 12, 13, 8, 2, PALETTE.gold.base);
  fillRect(c, 12, 13, 8, 1, PALETTE.gold.light);
  return c;
}

/** 80×32: an oak-framed cork board. */
function photoBoard(): PixelCanvas {
  const c = createPixelCanvas(80, 32);
  const rng = rngFor('photo board');
  fillRect(c, 1, 1, 78, 29, CORK.base);
  for (let i = 0; i < 150; i++) {
    setPixel(c, rng.int(2, 77), rng.int(2, 28), rng.chance(0.5) ? CORK.dark : CORK.light);
  }
  board(c, 0, 0, 80, 2, ROOM.oak, rng);
  board(c, 0, 29, 80, 2, ROOM.oak, rng);
  upright(c, 0, 1, 2, 28, ROOM.oak, rng);
  upright(c, 78, 1, 2, 28, ROOM.oak, rng);
  fillRect(c, 1, 31, 78, 1, ROOM.oak.outline);
  return c;
}

/** 48×34 over 3×1: a case on turned legs, its velvet in eight squares under glass. */
function shellCase(): PixelCanvas {
  const c = createPixelCanvas(48, 34);
  const rng = rngFor('shell case');
  for (const x of [3, 42]) upright(c, x, 27, 3, 6, ROOM.walnut, rng);
  fillRect(c, 1, 1, 46, 26, ROOM.walnut.base);
  board(c, 1, 24, 46, 4, ROOM.walnut, rng);
  fillRect(c, 1, 1, 46, 1, ROOM.walnut.highlight);
  fillRect(c, 2, 2, 44, 22, VELVET.base);
  for (let i = 0; i < 8; i++) {
    const { x, y } = caseSpot(i);
    fillRect(c, x, y, CELL_PX, 1, VELVET.dark);
    fillRect(c, x, y, 1, CELL_PX, i % CASE_COLUMNS === 0 ? VELVET.dark : VELVET.seam);
    if (i >= CASE_COLUMNS) fillRect(c, x, y, CELL_PX, 1, VELVET.seam);
  }
  // A brass lock.
  fillRect(c, 23, 25, 2, 2, PALETTE.gold.light);
  rimAround(c);
  return c;
}

// prettier-ignore
const APPLES_AT: readonly (readonly [x: number, y: number])[] = [[4, 2], [1, 3], [7, 3], [3, 0], [6, 0]];
// prettier-ignore
const APPLE = ['.rt', 'rrR', 'rRR'];

/** 16×18: a little round table with a linen cloth, for the bowl. */
function sideTable(): PixelCanvas {
  const c = createPixelCanvas(16, 18);
  const rng = rngFor('side table');
  upright(c, 7, 9, 2, 6, ROOM.walnut, rng);
  fillRect(c, 4, 15, 8, 1, ROOM.walnut.base);
  for (const x of [3, 12]) setPixel(c, x, 16, ROOM.walnut.base);
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 16; x++) {
      if (insideEllipse(x, y, 8, 5.5, 7, 3.6)) setPixel(c, x, y, ROOM.walnut.dark);
      if (insideEllipse(x, y, 8, 4.5, 7, 3.4)) setPixel(c, x, y, ROOM.walnut.light);
      if (insideEllipse(x, y, 8, 4.5, 5, 2.4)) setPixel(c, x, y, ROOM.linen.base);
    }
  }
  rimAround(c);
  return c;
}

/** 12×9: a glazed bowl, with this many apples in it. */
function bowl(apples: number): PixelCanvas {
  const c = createPixelCanvas(12, 10);
  const red: Readonly<Record<string, Rgba>> = {
    r: hexToRgba('#e85a48'),
    R: hexToRgba('#b8322e'),
    t: hexToRgba('#ffb49c'),
  };
  const order = APPLES_AT.slice(0, apples);
  for (const [x, y] of [...order].reverse()) stamp(c, x + 1, y + 1, APPLE, red);
  fillRect(c, 1, 5, 10, 1, ROOM.glaze.highlight);
  fillRect(c, 1, 6, 10, 1, ROOM.glaze.light);
  fillRect(c, 2, 7, 8, 1, ROOM.glaze.base);
  fillRect(c, 3, 8, 6, 1, ROOM.glaze.dark);
  rimAround(c);
  return c;
}

/** A white-edged print, a pin in its top. */
function photo(id: MomentId, i: number): PixelCanvas {
  const c = createPixelCanvas(PHOTO.width, PHOTO.height);
  fillRect(c, 0, 0, PHOTO.width, PHOTO.height, hexToRgba('#fffaf0'));
  fillRect(c, 0, PHOTO.height - 1, PHOTO.width, 1, hexToRgba('#ddcfb8'));
  stamp(c, 1, 1, MOMENT_PHOTOS[id], PHOTO_COLOURS);
  const pin = ['#e04a44', '#4a90d8', '#f2c23c'][i % 3] ?? '#e04a44';
  setPixel(c, 4 + (i % 2), 0, hexToRgba(pin));
  return c;
}

export function paintKeepsakeSprites(): SpriteSource[] {
  return [
    { key: KEEPSAKE_KEYS.plaque, frames: [plaque()] },
    { key: KEEPSAKE_KEYS.board, frames: [photoBoard()] },
    { key: KEEPSAKE_KEYS.case, frames: [shellCase()] },
    { key: KEEPSAKE_KEYS.table, frames: [sideTable()] },
    ...Array.from({ length: BOWL_APPLES + 1 }, (_, n) => ({
      key: KEEPSAKE_KEYS.bowl(n),
      frames: [bowl(n)],
    })),
    ...MOMENT_IDS.map((id, i) => ({ key: KEEPSAKE_KEYS.photo(id), frames: [photo(id, i)] })),
  ];
}
