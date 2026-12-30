// Inside the bakery, the working half (the shop half is in paintBakeryShop.ts): the big wood-fired
// oven with its brick mouth and flames, the tiled hearth in front, the floury kneading table and the
// dough on it, the sacks of flour, the baker's trays, and the oven's soft glow on the floor.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { BREAD_COLOURS, BREADS } from './bakeryBreads';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';

export const BAKERY_KEYS = {
  oven: 'brick_oven',
  dough: 'bakery_dough',
  /** What the baker carries: dough to the oven, bread to the shelves. */
  doughTray: 'bakery_tray_dough',
  breadTray: 'bakery_tray_bread',
  bun: 'bakery_bun',
  glow: 'glow_oven',
} as const;
export const OVEN_FRAME_COUNT = 4;
/** The dough pressed flat, folded over, round again. */
export const DOUGH_FRAME_COUNT = 4;

const O = PALETTE.wall.outline;
const WOOD = PALETTE.dock;
const STONE = PALETTE.cottage;
const FLOUR = { base: hexToRgba('#fbf3e0'), shade: hexToRgba('#dccdb0') } as const;
const BRICK = {
  o: hexToRgba('#54281a'),
  d: hexToRgba('#93452e'),
  b: hexToRgba('#b8603f'),
  l: hexToRgba('#d68560'),
} as const;
const SOOT = { deep: hexToRgba('#231512'), base: hexToRgba('#3c2119') } as const;

const DOME = { cx: 31, cy: 29, rx: 29, ry: 23 } as const;
const MOUTH = { cx: 31, bottom: 27, rx: 12, ry: 15 } as const;
const ARCH = 4;
/** The stone shelf before the mouth, and what is under it. */
const SLAB_TOP = 27;

/** Rows of bricks in a box, each row's joints shifted by half a brick. */
function bricks(c: PixelCanvas, x: number, y: number, width: number, height: number): void {
  fillRect(c, x, y, width, height, BRICK.d);
  for (let row = 0; row * 4 < height; row++) {
    const shift = row % 2 === 0 ? 0 : 3;
    for (let bx = -shift; bx < width; bx += 6) {
      for (let dy = 0; dy < 3 && row * 4 + dy < height; dy++) {
        for (let dx = 0; dx < 5; dx++) {
          const px = bx + dx;
          if (px >= 0 && px < width)
            setPixel(c, x + px, y + row * 4 + dy, dy === 0 ? BRICK.l : BRICK.b);
        }
      }
    }
  }
}

/** How tall each tongue of flame is, frame by frame (left to right in the oven's mouth). */
const FLAMES: readonly (readonly number[])[] = [
  [4, 8, 6, 9, 5],
  [6, 6, 9, 7, 4],
  [5, 9, 7, 6, 6],
  [3, 7, 10, 8, 4],
];

function flames(c: PixelCanvas, frame: number): void {
  const fire = PALETTE.fire;
  FLAMES[frame % FLAMES.length]?.forEach((height, i) => {
    const cx = MOUTH.cx - 8 + i * 4;
    const tongue = (rx: number, h: number, colour: typeof fire.deep): void =>
      fillShape(
        c,
        (x, y) => y < SLAB_TOP - 1 && insideEllipse(x, y, cx, SLAB_TOP - 1 - h / 2, rx, h / 2 + 1),
        colour,
      );
    tongue(2.6, height, fire.deep);
    tongue(1.8, height * 0.7, fire.mid);
    tongue(1, height * 0.4, fire.bright);
  });
  // Embers along the bottom.
  for (let x = MOUTH.cx - 9; x < MOUTH.cx + 9; x++) {
    setPixel(c, x, SLAB_TOP - 1, (x + frame) % 3 === 0 ? fire.bright : fire.deep);
  }
}

/** 64×48 over 4×1: a plastered dome with a brick mouth, on a stone base with the firewood in it. */
function oven(frame: number): PixelCanvas {
  const c = createPixelCanvas(64, 48);
  // The chimney, up through the ceiling.
  fillRect(c, 22, 0, 19, 12, BRICK.o);
  bricks(c, 23, 0, 17, 12);
  // The dome: plaster, lit from the top left, a few bricks showing through.
  const inDome = (x: number, y: number): boolean =>
    y < SLAB_TOP && insideEllipse(x, y, DOME.cx, DOME.cy, DOME.rx, DOME.ry);
  fillShape(c, inDome, STONE.plaster, O);
  fillShape(
    c,
    (x, y) => inDome(x + 1, y + 1) && inDome(x - 1, y - 1) && insideEllipse(x, y, 22, 24, 17, 15),
    STONE.plasterLight,
  );
  for (let y = 0; y < SLAB_TOP; y++) {
    for (let x = 0; x < 64; x++) {
      const shaded = inDome(x, y) && inDome(x + 1, y) && !inDome(x + 4, y + 1);
      if (shaded) setPixel(c, x, y, PALETTE.wallpaper.stripe);
    }
  }
  for (const [x, y] of [
    [10, 17],
    [14, 20],
    [48, 14],
    [50, 21],
  ] as const) {
    fillRect(c, x, y, 5, 3, BRICK.b);
    fillRect(c, x, y, 5, 1, BRICK.l);
  }
  // The mouth: an arch of bricks set on end round a sooty hole.
  const inArch = (x: number, y: number, more: number): boolean =>
    y < SLAB_TOP &&
    insideEllipse(x, y, MOUTH.cx, MOUTH.bottom, MOUTH.rx + more, MOUTH.ry + more * 0.8);
  fillShape(c, (x, y) => inArch(x, y, ARCH), BRICK.b, BRICK.o);
  for (let y = 0; y < SLAB_TOP; y++) {
    for (let x = 0; x < 64; x++) {
      if (!inArch(x, y, ARCH - 1) || inArch(x, y, 0)) continue;
      const turn = Math.atan2(MOUTH.bottom - y, x - MOUTH.cx) / Math.PI;
      const joint = Math.floor(turn * 27) % 3 === 0;
      setPixel(c, x, y, joint ? BRICK.d : inArch(x, y, ARCH - 2) ? BRICK.b : BRICK.l);
    }
  }
  fillShape(c, (x, y) => inArch(x, y, 0), SOOT.deep, BRICK.o);
  fillShape(c, (x, y) => y > 18 && inArch(x, y, -2), SOOT.base);
  flames(c, frame);
  // The slab, and the stone base.
  fillRect(c, 0, SLAB_TOP, 64, 5, O);
  fillRect(c, 1, SLAB_TOP + 1, 62, 2, STONE.stoneLight);
  fillRect(c, 1, SLAB_TOP + 3, 62, 1, STONE.stoneDark);
  fillRect(c, 2, 32, 60, 16, O);
  fillRect(c, 3, 32, 58, 15, STONE.stoneDark);
  for (let row = 0; row < 3; row++) {
    for (let x = 3 - (row % 2) * 5; x < 61; x += 10) {
      const from = Math.max(3, x);
      const width = Math.min(61, x + 9) - from;
      if (width <= 0) continue;
      fillRect(c, from, 32 + row * 5, width, 4, STONE.stone);
      fillRect(c, from, 32 + row * 5, width, 1, STONE.stoneLight);
    }
  }
  // The arch under it, stacked with firewood.
  fillShape(c, (x, y) => y >= 34 && y < 47 && insideEllipse(x, y, 31, 45, 13, 10), SOOT.deep, O);
  const log = {
    o: PALETTE.bark.dark,
    l: PALETTE.heartwood.light,
    b: PALETTE.heartwood.base,
    d: PALETTE.heartwood.dark,
  };
  for (const [x, y] of [
    [20, 42],
    [26, 42],
    [32, 42],
    [38, 42],
    [23, 37],
    [29, 37],
    [35, 37],
  ] as const) {
    stamp(c, x, y, ['.ooo.', 'olbbo', 'obdbo', 'obbbo', '.ooo.'], log);
  }
  // Fresh from the oven, cooling on the slab; and the long wooden peel leaning beside it.
  stamp(c, 1, SLAB_TOP - 5, BREADS.round, BREAD_COLOURS);
  stamp(c, 9, SLAB_TOP - 3, BREADS.bun, BREAD_COLOURS);
  fillRect(c, 56, 3, 7, 11, O);
  fillRect(c, 57, 4, 5, 9, WOOD.light);
  fillRect(c, 57, 4, 1, 9, WOOD.highlight);
  fillRect(c, 58, 14, 3, 33, O);
  fillRect(c, 59, 13, 1, 33, WOOD.base);
  return c;
}

/** 64×16 flat over 4×1: worn terracotta tiles before the oven, a little ash by the middle. */
function hearth(): PixelCanvas {
  const c = createPixelCanvas(64, 16);
  const tile = PALETTE.terracotta;
  fillRect(c, 0, 0, 64, 15, tile.outline);
  for (let row = 0; row < 2; row++) {
    for (let x = 1; x < 63; x += 8) {
      const top = 1 + row * 7;
      const odd = (x + row * 8) % 16 === 1;
      fillRect(c, x, top, 7, 6, odd ? BRICK.b : tile.base);
      fillRect(c, x, top, 7, 1, tile.light);
      fillRect(c, x, top + 5, 7, 1, BRICK.d);
    }
  }
  for (const [x, y] of [
    [24, 3],
    [27, 5],
    [33, 2],
    [36, 4],
    [40, 3],
    [30, 9],
  ] as const) {
    setPixel(c, x, y, STONE.stoneLight);
  }
  return c;
}

/** 48×24 over 3×1: the floury table, a rolling pin and a bowl on it (the dough is drawn over). */
function doughTable(): PixelCanvas {
  const c = createPixelCanvas(48, 24);
  for (const x of [2, 42]) {
    fillRect(c, x, 13, 4, 11, O);
    fillRect(c, x + 1, 13, 2, 10, WOOD.base);
  }
  fillRect(c, 5, 19, 38, 3, O); // the rail between the legs
  fillRect(c, 5, 20, 38, 1, WOOD.dark);
  fillRect(c, 0, 2, 48, 14, O);
  fillRect(c, 1, 3, 46, 9, WOOD.light);
  fillRect(c, 1, 3, 46, 1, WOOD.highlight);
  for (const y of [6, 9]) fillRect(c, 1, y, 46, 1, WOOD.base);
  fillRect(c, 1, 12, 46, 3, WOOD.dark);
  // Flour where the kneading is done.
  fillShape(c, (x, y) => insideEllipse(x, y, 24, 8, 12, 4) && (x + y * 2) % 7 !== 0, FLOUR.base);
  for (const [x, y] of [
    [10, 5],
    [12, 10],
    [36, 10],
    [38, 4],
  ] as const) {
    setPixel(c, x, y, FLOUR.base);
  }
  // The rolling pin, and a bowl of flour.
  fillRect(c, 2, 6, 10, 4, O);
  fillRect(c, 3, 7, 1, 2, BRICK.b);
  fillRect(c, 4, 7, 6, 2, PALETTE.heartwood.light);
  fillRect(c, 4, 8, 6, 1, PALETTE.heartwood.dark);
  fillRect(c, 10, 7, 1, 2, BRICK.b);
  fillRect(c, 38, 2, 8, 2, O);
  fillRect(c, 37, 4, 10, 3, O);
  fillRect(c, 38, 7, 8, 2, O);
  fillRect(c, 39, 2, 6, 2, FLOUR.base);
  fillRect(c, 38, 4, 8, 2, PALETTE.slate.light);
  fillRect(c, 39, 6, 6, 1, PALETTE.slate.base);
  return c;
}

const DOUGH_ROWS: readonly (readonly string[])[] = [
  ['....oooooo....', '..oohhwwwwoo..', '.ohhwwwwwwwso.', '.owwwwwwwwsso.', '..oosssssoo...'],
  ['..............', '..oooooooooo..', '.ohhhwwwwwwwo.', 'owwwwwwwwwwsso', '.oooooooooooo.'],
  ['..............', '.ooooooooooo..', 'ohhwwwowwwwwo.', 'owwwwwosswwsso', '.oooooooooooo.'],
  ['...oooooooo...', '..ohhwwowwwo..', '.ohwwwoswwwso.', '.owwwwwwwwsso.', '..oooooooooo..'],
];
function dough(frame: number): PixelCanvas {
  const c = createPixelCanvas(14, 5);
  stamp(c, 0, 0, DOUGH_ROWS[frame % DOUGH_ROWS.length] ?? [], {
    o: hexToRgba('#9a7444'),
    h: hexToRgba('#fffaec'),
    w: hexToRgba('#f4e2b8'),
    s: hexToRgba('#dcc08a'),
  });
  return c;
}

/** 32×24 over 2×1: two full sacks with an ear of wheat on them, one open with a scoop in it. */
function flourSacks(): PixelCanvas {
  const c = createPixelCanvas(32, 24);
  const sack = PALETTE.fence;
  const body = (left: number, top: number): void => {
    fillRect(c, left + 1, top, 13, 24 - top, O);
    fillRect(c, left, top + 3, 15, 20 - top, O);
    fillRect(c, left + 2, top + 1, 11, 22 - top, sack.light);
    fillRect(c, left + 1, top + 4, 13, 18 - top, sack.light);
    fillRect(c, left + 11, top + 4, 3, 18 - top, sack.base);
    fillRect(c, left + 2, 21, 11, 2, sack.base);
    // The wheat.
    const wheat = PALETTE.gold.dark;
    fillRect(c, left + 7, top + 7, 1, 7, wheat);
    for (const [dx, dy] of [
      [5, 7],
      [9, 7],
      [6, 8],
      [8, 8],
      [5, 10],
      [9, 10],
      [6, 11],
      [8, 11],
    ] as const) {
      setPixel(c, left + dx, top + dy, wheat);
    }
  };
  body(0, 3);
  // Tied at the neck.
  fillRect(c, 4, 0, 7, 4, O);
  fillRect(c, 5, 1, 5, 2, sack.light);
  fillRect(c, 4, 4, 7, 1, PALETTE.quilt.base);
  body(16, 6);
  // The open one: flour up to the brim, the scoop stuck in it.
  fillRect(c, 18, 6, 11, 3, O);
  fillRect(c, 19, 6, 9, 2, FLOUR.base);
  fillRect(c, 24, 1, 3, 6, O);
  fillRect(c, 25, 2, 1, 5, WOOD.light);
  setPixel(c, 20, 7, FLOUR.shade);
  return c;
}

/** Whole, bitten, the last mouthful: columns bitten off its right side. */
export const BUN_FRAME_COUNT = 3;
const BITTEN_PX = [0, 2, 3] as const;
/** 14×7: a board in the baker's hands, with dough or with bread on it. */
function tray(baked: boolean): PixelCanvas {
  const c = createPixelCanvas(14, 7);
  fillRect(c, 0, 4, 14, 3, O);
  fillRect(c, 1, 5, 12, 1, WOOD.light);
  for (const x of [0, 5, 9]) {
    if (baked) stamp(c, x, 1, BREADS.bun, BREAD_COLOURS);
    else {
      stamp(c, x, 1, ['.ooo.', 'ohhwo', 'owwso', '.ooo.'], {
        o: hexToRgba('#9a7444'),
        h: FLOUR.base,
        w: hexToRgba('#f4e2b8'),
        s: hexToRgba('#dcc08a'),
      });
    }
  }
  return c;
}

/** 64×40: the fire's light on the floor before the oven: warm rings, dithered at the rim. */
function glow(): PixelCanvas {
  const c = createPixelCanvas(64, 40);
  const rings = [18, 34, 52, 72];
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 64; x++) {
      const d = Math.hypot((x + 0.5 - 32) / 31, (y + 0.5) / 38);
      if (d >= 1) continue;
      const at = (1 - d) * rings.length;
      // (Between two rings, a checkerboard of both.)
      const ring = Math.floor(at + ((x + y) % 2 === 0 ? 0.25 : -0.25));
      const alpha = rings[Math.min(rings.length - 1, ring)];
      if (alpha !== undefined) setPixel(c, x, y, hexToRgba('#ffab4c', alpha));
    }
  }
  return c;
}

function bun(frame: number): PixelCanvas {
  const c = createPixelCanvas(5, 4);
  const left = 5 - (BITTEN_PX[frame] ?? 0);
  stamp(
    c,
    0,
    0,
    BREADS.bun.map((row) => row.slice(0, left)),
    BREAD_COLOURS,
  );
  return c;
}

export function paintBakerySprites(): SpriteSource[] {
  const frames = (count: number, paint: (frame: number) => PixelCanvas): PixelCanvas[] =>
    Array.from({ length: count }, (_, frame) => paint(frame));
  return [
    { key: BAKERY_KEYS.oven, frames: frames(OVEN_FRAME_COUNT, oven) },
    { key: 'oven_hearth', frames: [hearth()] },
    { key: 'dough_table', frames: [doughTable()] },
    { key: 'flour_sacks', frames: [flourSacks()] },
    { key: BAKERY_KEYS.dough, frames: frames(DOUGH_FRAME_COUNT, dough) },
    { key: BAKERY_KEYS.doughTray, frames: [tray(false)] },
    { key: BAKERY_KEYS.breadTray, frames: [tray(true)] },
    { key: BAKERY_KEYS.bun, frames: frames(BUN_FRAME_COUNT, bun) },
    { key: BAKERY_KEYS.glow, frames: [glow()] },
  ];
}
