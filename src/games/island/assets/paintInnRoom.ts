// Inside the inn, the hearth side: the great stone fireplace with the soup pot hanging over the fire,
// its glow on the floor, the armchairs, the little table and the rug before it, and the bowls of
// soup. (The counter, the stairs and the tables are in paintInnFittings.ts.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import type { Season } from '../core/systems/seasons';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';

export const INN_ROOM_KEYS = {
  hearth: 'inn_hearth',
  glow: 'glow_hearth',
} as const;
/** A bowl of the season's soup: full, half gone, empty. */
export const soupKey = (season: Season): string => `inn_soup_${season}`;
export const SOUP_FRAMES = { full: 0, half: 1, empty: 2 } as const;
export const INN_HEARTH_FRAME_COUNT = 4;

const O = PALETTE.wall.outline;
const WOOD = PALETTE.dock;
const STONE = PALETTE.cottage;
const SOOT = { deep: hexToRgba('#1f1412'), base: hexToRgba('#38221a') } as const;
const IRON = {
  o: hexToRgba('#17161a'),
  d: hexToRgba('#2c2a30'),
  b: hexToRgba('#46444e'),
  l: hexToRgba('#6e6c78'),
} as const;
const LEATHER = {
  outline: hexToRgba('#3c1a1c'),
  dark: hexToRgba('#7a3034'),
  base: hexToRgba('#a8484a'),
  light: hexToRgba('#c86a60'),
} as const;

const MOUTH = { left: 10, right: 37, top: 17, bottom: 45 } as const;
/** How tall each tongue of flame is, frame by frame, left to right under the pot. */
const FLAMES: readonly (readonly number[])[] = [
  [5, 9, 7, 10, 6],
  [7, 7, 10, 8, 5],
  [6, 10, 8, 7, 7],
  [4, 8, 11, 9, 5],
];

/** The mouth of the hearth: a wide low arch. */
const inMouth = (x: number, y: number): boolean =>
  x >= MOUTH.left &&
  x <= MOUTH.right &&
  y <= MOUTH.bottom &&
  (y >= MOUTH.top + 6 || insideEllipse(x, y, 23.5, MOUTH.top + 6, 14, 6));

/** Fieldstones of uneven sizes, each lit on its top edge. */
function fieldstones(
  c: PixelCanvas,
  left: number,
  top: number,
  right: number,
  bottom: number,
): void {
  fillRect(c, left, top, right - left + 1, bottom - top + 1, STONE.stoneDark);
  for (let row = 0; top + row * 6 <= bottom; row++) {
    let x = left - ((row * 5) % 7);
    for (let n = row; x <= right; n++) {
      const width = 6 + ((n * 5 + row * 3) % 4);
      const from = Math.max(left, x);
      const to = Math.min(right, x + width - 1);
      const y = top + row * 6;
      const height = Math.min(5, bottom - y + 1);
      if (to >= from) {
        fillRect(c, from, y, to - from + 1, height, STONE.stone);
        fillRect(c, from, y, to - from + 1, 1, STONE.stoneLight);
      }
      x += width + 1;
    }
  }
}

function flames(c: PixelCanvas, frame: number): void {
  const fire = PALETTE.fire;
  const foot = MOUTH.bottom - 2;
  FLAMES[frame % FLAMES.length]?.forEach((height, i) => {
    const cx = 14 + i * 5;
    for (const [rx, h, colour] of [
      [3, height, fire.deep],
      [2, height * 0.7, fire.mid],
      [1, height * 0.4, fire.bright],
    ] as const) {
      fillShape(
        c,
        (x, y) =>
          y <= foot && inMouth(x, y) && insideEllipse(x, y, cx, foot - h / 2, rx, h / 2 + 1),
        colour,
      );
    }
  });
  // The logs, embers between them.
  for (let x = 12; x <= 35; x++) {
    setPixel(c, x, foot, (x + frame) % 3 === 0 ? fire.bright : PALETTE.bark.base);
    setPixel(c, x, foot + 1, (x + frame) % 5 === 0 ? fire.mid : PALETTE.bark.outline);
  }
}

/** The soup pot on its hook and chain. */
function pot(c: PixelCanvas): void {
  for (let y = MOUTH.top + 1; y < 25; y++) setPixel(c, 23, y, y % 2 === 0 ? IRON.b : IRON.d);
  stamp(
    c,
    16,
    24,
    [
      '.....ooooo.....',
      '..ooo.....ooo..',
      '.oooooooooooooo',
      'obllbbbbbbbbddo',
      '.olbbbbbbbbbdo.',
      '.olbbbbbbbbbdo.',
      '.obbbbbbbbbddo.',
      '..obbbbbbbddo..',
      '...ooooooooo...',
    ],
    IRON,
  );
}

/** 48×56 over 3×1: the stone hearth, a thick mantel with candles, a clock and a copper jug. */
function hearth(frame: number): PixelCanvas {
  const c = createPixelCanvas(48, 56);
  // The chimney breast, up through the ceiling.
  fillRect(c, 6, 0, 36, 14, O);
  fieldstones(c, 7, 0, 40, 13);
  // The body.
  fillRect(c, 1, 12, 46, 44, O);
  fieldstones(c, 2, 13, 45, 54);
  // (On the floor it stands on: the opening goes down to the hearthstone.)
  fillShape(c, inMouth, SOOT.deep, O);
  fillShape(
    c,
    (x, y) => inMouth(x, y) && inMouth(x - 3, y) && inMouth(x + 3, y) && y > 24,
    SOOT.base,
  );
  // A ring of long stones over the arch.
  for (let x = MOUTH.left - 1; x <= MOUTH.right + 1; x++) {
    const rise = Math.sqrt(Math.max(0, 1 - ((x - 23.5) / 15.5) ** 2)) * 7;
    const y = Math.round(MOUTH.top + 6 - rise);
    for (let d = 1; d <= 3; d++) {
      setPixel(
        c,
        x,
        y - d,
        x % 5 === 0 ? STONE.stoneDark : d === 3 ? STONE.stoneLight : STONE.stone,
      );
    }
  }
  flames(c, frame);
  pot(c);
  // The hearthstone, worn smooth.
  fillRect(c, 0, 46, 48, 10, O);
  fillRect(c, 1, 47, 46, 5, STONE.stoneLight);
  fillRect(c, 1, 52, 46, 3, STONE.stone);
  for (const x of [15, 32]) fillRect(c, x, 47, 1, 8, STONE.stoneDark);
  // The mantel, and what stands on it.
  fillRect(c, 0, 9, 48, 5, O);
  fillRect(c, 1, 10, 46, 3, WOOD.base);
  fillRect(c, 1, 10, 46, 1, WOOD.highlight);
  for (const x of [4, 42]) {
    fillRect(c, x - 1, 4, 4, 5, O);
    fillRect(c, x, 5, 2, 4, PALETTE.paper.base);
    setPixel(c, x, 3, PALETTE.fire.bright);
    setPixel(c, x, 2, PALETTE.fire.mid);
  }
  stamp(
    c,
    20,
    1,
    [
      '..oooo..',
      '.owwwwo.',
      'owwkwwwo',
      'owwkkwwo',
      'owwwwwwo',
      '.owwwwo.',
      'oboooobo',
      'oooooooo',
    ],
    {
      o: O,
      w: PALETTE.paper.base,
      k: IRON.o,
      b: PALETTE.gold.base,
    },
  );
  stamp(c, 32, 3, ['.ooo..', 'oclooo', 'occo.o', 'occooo', 'occo..', '.ooo..'], {
    o: PALETTE.terracotta.outline,
    c: PALETTE.terracotta.base,
    l: PALETTE.terracotta.highlight,
  });
  return c;
}

/** 96×44: the fire's light on the floor: warm rings, dithered at the rim. */
function glow(): PixelCanvas {
  const c = createPixelCanvas(96, 44);
  const rings = [14, 28, 44, 62];
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const d = Math.hypot((x + 0.5 - 48) / 47, (y + 0.5) / 42);
      if (d >= 1) continue;
      const at = (1 - d) * rings.length;
      const ring = Math.floor(at + ((x + y) % 2 === 0 ? 0.25 : -0.25));
      const alpha = rings[Math.min(rings.length - 1, ring)];
      if (alpha !== undefined) setPixel(c, x, y, hexToRgba('#ffab4c', alpha));
    }
  }
  return c;
}

/** 16×26: a buttoned leather wing chair from the side, its back on the left (or mirrored). */
function armchair(facing: 'right' | 'left'): PixelCanvas {
  const c = createPixelCanvas(16, 26);
  const at = (x: number, width: number): number => (facing === 'right' ? x : 16 - x - width);
  const rect = (x: number, y: number, w: number, h: number, colour: typeof LEATHER.base): void =>
    fillRect(c, at(x, w), y, w, h, colour);
  // The back, its wing curling forward.
  rect(1, 1, 7, 19, LEATHER.outline);
  rect(0, 3, 9, 7, LEATHER.outline);
  rect(1, 2, 6, 17, LEATHER.base);
  rect(1, 2, 2, 17, facing === 'right' ? LEATHER.light : LEATHER.dark);
  rect(6, 4, 2, 5, LEATHER.dark);
  for (const y of [5, 9]) rect(4, y, 1, 1, LEATHER.outline);
  // The seat and the front of it.
  rect(3, 13, 13, 9, LEATHER.outline);
  rect(4, 14, 11, 3, LEATHER.light);
  rect(4, 17, 11, 4, LEATHER.base);
  rect(4, 20, 11, 1, LEATHER.dark);
  for (const x of [2, 13]) {
    rect(x, 22, 2, 4, O);
  }
  return c;
}

/** 16×17: a little round table (the bowls are drawn over it). */
function lowTable(): PixelCanvas {
  const c = createPixelCanvas(16, 17);
  fillRect(c, 7, 8, 3, 7, O);
  fillRect(c, 8, 8, 1, 7, WOOD.base);
  fillRect(c, 4, 14, 9, 3, O);
  fillRect(c, 5, 15, 7, 1, WOOD.base);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 6, 7.5, 5), WOOD.dark, O);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 5, 6.5, 3.6), WOOD.light);
  fillRect(c, 4, 3, 5, 1, WOOD.highlight);
  return c;
}

/** 80×32 flat over 5×2: a woven rug: plum, brick and cream, with a row of diamonds. */
function rug(): PixelCanvas {
  const c = createPixelCanvas(80, 32);
  const plum = PALETTE.plum;
  const r = PALETTE.rug;
  fillRect(c, 2, 1, 76, 30, plum.dark);
  fillRect(c, 4, 3, 72, 26, r.base);
  fillRect(c, 6, 5, 68, 22, plum.base);
  fillRect(c, 7, 6, 66, 20, r.base);
  for (let cx = 14; cx <= 66; cx += 13) {
    for (let dy = -7; dy <= 7; dy++) {
      const w = Math.round((7 - Math.abs(dy)) * 0.8);
      fillRect(c, cx - w, 15 + dy, w * 2 + 1, 1, PALETTE.wallpaper.stripe);
      if (w > 1) fillRect(c, cx - w + 2, 15 + dy, w * 2 - 3, 1, plum.light);
    }
  }
  for (let y = 2; y < 30; y += 2) {
    for (const x of [0, 1, 78, 79]) setPixel(c, x, y, PALETTE.wallpaper.stripe);
  }
  return c;
}

const SOUPS: Readonly<Record<Season, { base: string; light: string }>> = {
  spring: { base: '#8fb04a', light: '#b8d070' },
  summer: { base: '#d8543a', light: '#f08058' },
  autumn: { base: '#e8932c', light: '#ffc060' },
  winter: { base: '#dcc88c', light: '#f4e6b8' },
};

/** 9×6: an earthenware bowl, by how much is left in it. */
function bowl(season: Season, frame: number): PixelCanvas {
  const c = createPixelCanvas(9, 6);
  const soup = SOUPS[season];
  const rows =
    frame === SOUP_FRAMES.full
      ? ['.ooooooo.', 'ossssssso', 'obsssssbo', 'olbbbbbdo', '.olbbbdo.', '..ooooo..']
      : frame === SOUP_FRAMES.half
        ? ['.ooooooo.', 'odddddddo', 'obdsssdbo', 'olbbbbbdo', '.olbbbdo.', '..ooooo..']
        : ['.ooooooo.', 'odddddddo', 'obdddddbo', 'olbbbbbdo', '.olbbbdo.', '..ooooo..'];
  stamp(c, 0, 0, rows, {
    o: hexToRgba('#4a3226'),
    b: hexToRgba('#b4886a'),
    l: hexToRgba('#d8b090'),
    d: hexToRgba('#7e5a46'),
    s: hexToRgba(soup.base),
  });
  if (frame === SOUP_FRAMES.full) setPixel(c, 3, 1, hexToRgba(soup.light));
  return c;
}

export function paintInnRoomSprites(): SpriteSource[] {
  return [
    {
      key: INN_ROOM_KEYS.hearth,
      frames: Array.from({ length: INN_HEARTH_FRAME_COUNT }, (_, frame) => hearth(frame)),
    },
    { key: INN_ROOM_KEYS.glow, frames: [glow()] },
    { key: 'armchair_right', frames: [armchair('right')] },
    { key: 'armchair_left', frames: [armchair('left')] },
    { key: 'inn_low_table', frames: [lowTable()] },
    { key: 'inn_rug', frames: [rug()] },
    ...(['spring', 'summer', 'autumn', 'winter'] as const).map((season) => ({
      key: soupKey(season),
      frames: Object.values(SOUP_FRAMES).map((frame) => bowl(season, frame)),
    })),
  ];
}
