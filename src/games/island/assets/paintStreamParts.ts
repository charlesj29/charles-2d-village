// The brook's small parts (see `paintStream.ts`): pebbles on its banks, the mossy boulders and
// ferns round the spring, the spring itself (a pool welling up, opening towards the brook) and the
// plank footbridge where a trail crosses it. Small solid shapes with dark outlines, lit from the
// top-left. Pure.
import {
  createPixelCanvas,
  fillRect,
  getPixel,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';

const W = PALETTE.lakeWater;
const SH = PALETTE.lakeShallow;
const ROCK = PALETTE.rock;
const MOSS = PALETTE.moss;
const LEAFY = PALETTE.leafy;
const D = PALETTE.dock;

/** Paints a little picture given as rows of letters (`.` = nothing) from (x, y). */
function stamp(
  c: PixelCanvas,
  x: number,
  y: number,
  rows: readonly string[],
  colours: Readonly<Record<string, Rgba>>,
): void {
  rows.forEach((row, dy) => {
    [...row].forEach((letter, dx) => {
      const colour = colours[letter];
      if (colour) setPixel(c, x + dx, y + dy, colour);
    });
  });
}

/** A small pebble (4×3), centred near (x, y). */
export function smallPebble(c: PixelCanvas, x: number, y: number): void {
  stamp(c, x - 1, y - 1, ['.oo.', 'olbo', '.oo.'], {
    o: ROCK.outline,
    l: ROCK.highlight,
    b: ROCK.base,
  });
}

/** A pebble (5×4), centred near (x, y). */
export function pebble(c: PixelCanvas, x: number, y: number): void {
  stamp(c, x - 2, y - 1, ['.ooo.', 'olbbo', 'obbdo', '.ooo.'], {
    o: ROCK.outline,
    l: ROCK.highlight,
    b: ROCK.light,
    d: ROCK.base,
  });
}

const BOULDER_COLOURS: Readonly<Record<string, Rgba>> = {
  o: ROCK.outline,
  m: MOSS.light,
  n: MOSS.base,
  h: ROCK.highlight,
  l: ROCK.light,
  b: ROCK.base,
  d: ROCK.dark,
};

/** A big mossy boulder (9×8) from its top-left. */
export function bigBoulder(c: PixelCanvas, x: number, y: number): void {
  // prettier-ignore
  stamp(c, x, y, [
    '..ooooo..',
    '.ommmnno.',
    'ommmnnllo',
    'ohllllllo',
    'olllllbbo',
    'olllbbbdo',
    '.obbbddo.',
    '..ooooo..',
  ], BOULDER_COLOURS);
}

/** A mossy boulder (7×6) from its top-left. */
export function boulder(c: PixelCanvas, x: number, y: number): void {
  // prettier-ignore
  stamp(c, x, y, [
    '.oooo..',
    'ommnno.',
    'ohllllo',
    'ollllbo',
    'olbbbdo',
    '.ooooo.',
  ], BOULDER_COLOURS);
}

/** A fern (9×7) from its top-left: fronds arching out from the middle. */
export function fern(c: PixelCanvas, x: number, y: number): void {
  // prettier-ignore
  stamp(c, x, y, [
    '....o....',
    '.o.olo.o.',
    'olo.l.olo',
    '.lbolobl.',
    'o.bbbbb.o',
    '.obdbdbo.',
    '..oo.oo..',
  ], { o: LEAFY.outline, l: LEAFY.highlight, b: LEAFY.light, d: LEAFY.base });
}

/** The same picture the other way round (left ↔ right). */
export function mirrored(source: PixelCanvas): PixelCanvas {
  const c = createPixelCanvas(source.width, source.height);
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      setPixel(c, source.width - 1 - x, y, getPixel(source, x, y));
    }
  }
  return c;
}

/** The same picture turned on its diagonal (rows ↔ columns: the light stays top-left). */
export function transposed(source: PixelCanvas): PixelCanvas {
  const c = createPixelCanvas(source.height, source.width);
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) setPixel(c, y, x, getPixel(source, x, y));
  }
  return c;
}

/** The rings on the spring's pool, one per frame: welling up in the middle, spreading out. */
// prettier-ignore
const RINGS: readonly (readonly string[])[] = [
  ['.l.', 'lhl', '.l.'],
  ['..lll..', '.l...l.', 'l..h..l', '.l...l.', '..lll..'],
  ['...lllll...', '.ll.....ll.', 'l....h....l', '.ll.....ll.', '...lllll...'],
];

/** Bends the pool's bands towards its edge (1: as the brook; more: a deeper pool). */
const POOL_DEPTH = 1.6;

/** The spring's size: two tiles wide and a little more, standing up into the row above. */
export const SPRING_SIZE = { width: 40, height: 36 } as const;

/**
 * The spring, opening to the left (the brook leaves that way): a round pool welling up in rings,
 * big mossy boulders round its far side, a fern either end; the rings spread out frame by frame.
 * `zone` paints the water's bands (the brook's own, so the outflow joins the brook tile beside
 * it): it takes the distance in widths from the water's middle (1 = its edge) and the pixel.
 */
export function paintSpring(
  zone: (c: PixelCanvas, x: number, y: number, widths: number) => void,
  halfWidthPx: number,
  frame: number,
): PixelCanvas {
  const { width, height } = SPRING_SIZE;
  const c = createPixelCanvas(width, height);
  // The footprint is the bottom 16 rows (from x 4); the brook's middle line is half a tile up. The
  // pool sits a little higher, round, the brook leaving from its lower left.
  const channelY = height - 8;
  const pool = { x: 24, y: 24, rx: 10.5, ry: 8.5 };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const channel = x + 0.5 <= pool.x ? Math.abs(y + 0.5 - channelY) / halfWidthPx : Infinity;
      const round = Math.hypot((x + 0.5 - pool.x) / pool.rx, (y + 0.5 - pool.y) / pool.ry);
      // (Deeper than the brook: the dark middle spreads, the shallow rim stays narrow.)
      zone(c, x, y, Math.min(channel, round ** POOL_DEPTH));
    }
  }
  // Rings where the water wells up, spreading out, and a glint or two.
  const ring = RINGS[frame % RINGS.length] ?? [];
  const half = Math.floor((ring[0]?.length ?? 0) / 2);
  stamp(c, pool.x - half, pool.y - Math.floor(ring.length / 2), ring, {
    l: W.light,
    h: W.highlight,
  });
  setPixel(c, pool.x + 5, pool.y - 3, SH.highlight);
  setPixel(c, pool.x - 6, pool.y + 3, SH.highlight);
  // Boulders round the far side and the near right (none where the brook leaves, on the left),
  // ferns between them.
  fern(c, 6, 12);
  fern(c, 30, 1);
  greatBoulder(c, 13, 7);
  bigBoulder(c, 23, 8);
  greatBoulder(c, 29, 15);
  boulder(c, 32, 26);
  bigBoulder(c, 22, 28);
  fern(c, 31, 33 - 7);
  pebble(c, 10, 16);
  smallPebble(c, 18, 33);
  smallPebble(c, 36, 9);
  return c;
}

/** A great mossy boulder (11×9) from its top-left. */
export function greatBoulder(c: PixelCanvas, x: number, y: number): void {
  // prettier-ignore
  stamp(c, x, y, [
    '...ooooo...',
    '.oommmnnoo.',
    'ommmmnnnllo',
    'ohhllllllbo',
    'ohllllllbbo',
    'olllllbbbdo',
    'olllbbbbddo',
    '.oobbbdddo.',
    '...ooooo...',
  ], BOULDER_COLOURS);
}

/** The footbridge's size: its deck runs up and down, over the banks either side of the brook. */
export const FOOTBRIDGE_SIZE = { width: 20, height: 30 } as const;

/** A plank footbridge, its deck running up and down (the trail's way), rails along its sides. */
export function paintFootbridge(): PixelCanvas {
  const { width, height } = FOOTBRIDGE_SIZE;
  const c = createPixelCanvas(width, height);
  const deck = { left: 3, right: 16, top: 4, bottom: 25 };
  // The deck: boards across, four rows each (a dark seam between), nail heads at the ends.
  fillRect(
    c,
    deck.left - 1,
    deck.top - 1,
    deck.right - deck.left + 3,
    deck.bottom - deck.top + 3,
    D.outline,
  );
  for (let y = deck.top; y <= deck.bottom; y++) {
    const row = y - deck.top;
    const seam = row % 4 === 3;
    const board = Math.floor(row / 4);
    for (let x = deck.left; x <= deck.right; x++) {
      const tone = seam ? D.dark : row % 4 === 0 ? D.highlight : board % 2 === 0 ? D.light : D.base;
      setPixel(c, x, y, x === deck.right ? D.dark : tone);
    }
    if (row % 4 === 1) {
      setPixel(c, deck.left + 1, y, D.outline);
      setPixel(c, deck.right - 1, y, D.outline);
    }
  }
  // The rails along each side, on posts at the ends.
  for (const x of [0, width - 3]) {
    fillRect(c, x, 1, 3, height - 2, D.outline);
    fillRect(c, x + 1, 2, 1, height - 4, D.light);
    for (const top of [0, height - 8]) {
      fillRect(c, x, top, 3, 8, D.outline);
      fillRect(c, x + 1, top + 1, 1, 6, D.base);
      setPixel(c, x + 1, top + 1, D.highlight);
    }
  }
  return c;
}
