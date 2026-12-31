// Inside the inn, away from the fire: the counter with its stools, the shelves of mugs and bottles
// behind it, the stairs up to the rooms, the two tables, the row of keys and the painted fox.
// (The hearth side is in paintInnRoom.ts.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';

const O = PALETTE.wall.outline;
const WOOD = PALETTE.dock;
const DARK = PALETTE.bark;
const BRASS = PALETTE.gold;
const SHADE = hexToRgba('#2a180c');

const MUG = ['oooo.', 'owwoo', 'otto.', 'ottoo', 'oooo.'];
const MUG_COLOURS = {
  o: O,
  w: PALETTE.paper.base,
  t: hexToRgba('#c8a888'),
} as const;

function bottle(c: PixelCanvas, x: number, foot: number, glass: string, shine: string): void {
  fillRect(c, x, foot - 9, 4, 9, O);
  fillRect(c, x + 1, foot - 11, 2, 3, O);
  setPixel(c, x + 1, foot - 11, PALETTE.heartwood.base);
  fillRect(c, x + 1, foot - 8, 2, 7, hexToRgba(glass));
  fillRect(c, x + 1, foot - 8, 1, 3, hexToRgba(shine));
  fillRect(c, x + 1, foot - 4, 2, 2, PALETTE.paper.base);
}

const BOTTLES = [
  ['#7a9a3c', '#a8c860'],
  ['#b8702c', '#e0a050'],
  ['#3f7a8a', '#6caab4'],
  ['#8a3a4a', '#b86070'],
  ['#c8a83c', '#ecd470'],
] as const;

/** 64×44 over 4×1: shelves against the wall: bottles, mugs, jugs and three barrels with taps. */
function shelf(): PixelCanvas {
  const c = createPixelCanvas(64, 44);
  fillRect(c, 0, 0, 64, 44, O);
  fillRect(c, 1, 1, 62, 42, DARK.base);
  fillRect(c, 1, 1, 62, 1, DARK.highlight);
  for (const [top, height] of [
    [3, 12],
    [17, 8],
    [27, 15],
  ] as const) {
    fillRect(c, 2, top, 60, height, SHADE);
    fillRect(c, 1, top + height, 62, 2, DARK.light);
    fillRect(c, 1, top + height + 1, 62, 1, DARK.dark);
  }
  for (let i = 0; i < 11; i++) {
    const [glass, shine] = BOTTLES[(i * 3 + 1) % BOTTLES.length] ?? BOTTLES[0];
    if (i !== 4 && i !== 8) bottle(c, 4 + i * 5, 15, glass, shine);
  }
  for (let i = 0; i < 8; i++) if (i !== 5) stamp(c, 4 + i * 7, 20, MUG, MUG_COLOURS);
  // The barrels: hoops, a brass tap each.
  for (const cx of [12, 32, 52]) {
    fillShape(c, (x, y) => insideEllipse(x, y, cx, 35, 8.5, 7), WOOD.base, O);
    fillShape(c, (x, y) => insideEllipse(x, y, cx, 35, 6, 4.8), WOOD.light);
    for (const dx of [-3, 0, 3]) fillRect(c, cx + dx, 31, 1, 8, WOOD.base);
    fillRect(c, cx, 35, 2, 4, O);
    setPixel(c, cx, 35, BRASS.light);
    setPixel(c, cx, 36, BRASS.base);
  }
  return c;
}

/** 64×28 over 4×1: the counter from the front: a thick polished top, panels, a brass foot rail. */
function bar(): PixelCanvas {
  const c = createPixelCanvas(64, 28);
  fillRect(c, 1, 10, 62, 18, O);
  fillRect(c, 2, 11, 60, 16, WOOD.dark);
  for (let x = 4; x < 60; x += 14) {
    fillRect(c, x, 13, 12, 10, DARK.outline);
    fillRect(c, x + 1, 14, 10, 8, WOOD.base);
    fillRect(c, x + 1, 14, 10, 1, WOOD.light);
    fillRect(c, x + 1, 14, 1, 8, WOOD.light);
  }
  fillRect(c, 2, 24, 60, 1, BRASS.light);
  fillRect(c, 2, 25, 60, 1, BRASS.dark);
  // The top.
  fillRect(c, 0, 3, 64, 9, O);
  fillRect(c, 1, 4, 62, 6, WOOD.light);
  fillRect(c, 1, 4, 62, 1, WOOD.highlight);
  fillRect(c, 1, 7, 62, 1, WOOD.base);
  fillRect(c, 1, 10, 62, 1, WOOD.dark);
  // A brass bell and the guest book.
  stamp(c, 2, 1, ['...o...', '..obo..', '.obllo.', 'obbllbo', 'ooooooo'], {
    o: BRASS.outline,
    b: BRASS.base,
    l: BRASS.highlight,
  });
  fillRect(c, 34, 3, 12, 5, O);
  fillRect(c, 35, 4, 10, 3, PALETTE.paper.base);
  fillRect(c, 40, 4, 1, 3, PALETTE.paper.line);
  for (const x of [36, 42]) fillRect(c, x, 5, 3, 1, PALETTE.paper.line);
  return c;
}

/** 16×15: a round stool with a plum cushion. */
function stool(): PixelCanvas {
  const c = createPixelCanvas(16, 15);
  for (const x of [4, 10]) fillRect(c, x, 6, 2, 9, O);
  fillRect(c, 5, 11, 6, 1, O);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 4.5, 5.5, 4), PALETTE.plum.base, O);
  fillShape(c, (x, y) => insideEllipse(x, y, 7, 3.6, 3.5, 1.8), PALETTE.plum.light);
  return c;
}

/** 48×48 over 3×1: the stairs along the back wall, climbing to the left, a banister on this side. */
function stairs(): PixelCanvas {
  const c = createPixelCanvas(48, 48);
  const steps = 7;
  const tread = 6;
  const rise = 6;
  const topAt = (i: number): number => 48 - (i + 1) * rise;
  for (let i = 0; i < steps; i++) {
    const x = 48 - (i + 1) * tread - 1;
    const y = topAt(i);
    // The panelled side under this step.
    fillRect(c, x, y, tread + 1, 48 - y, O);
    fillRect(c, x + 1, y + 3, tread, 45 - y, DARK.base);
    fillRect(c, x + 1, y + 3, 1, 44 - y, DARK.dark);
    // Its tread, worn pale in the middle.
    fillRect(c, x, y, tread + 2, 3, O);
    fillRect(c, x + 1, y + 1, tread, 1, WOOD.highlight);
  }
  fillRect(c, 0, topAt(steps - 1), 6, 48 - topAt(steps - 1), O);
  fillRect(c, 1, topAt(steps - 1) + 1, 5, 46 - topAt(steps - 1), DARK.base);
  // The cupboard under them.
  fillRect(c, 4, 24, 13, 23, O);
  fillRect(c, 5, 25, 11, 21, WOOD.dark);
  fillRect(c, 6, 26, 9, 19, WOOD.base);
  fillRect(c, 10, 26, 1, 19, WOOD.dark);
  setPixel(c, 13, 36, BRASS.light);
  // The banister.
  for (let i = 0; i < steps - 1; i++) {
    const x = 48 - (i + 1) * tread + 2;
    fillRect(c, x, topAt(i) - 9, 1, 9, WOOD.base);
  }
  for (let x = 8; x < 46; x++) {
    const y = Math.round(33 - (45 - x));
    if (y < 0) continue;
    setPixel(c, x, y - 1, O);
    setPixel(c, x, y, WOOD.highlight);
    setPixel(c, x, y + 1, WOOD.base);
    setPixel(c, x, y + 2, O);
  }
  fillRect(c, 43, 29, 5, 19, O);
  fillRect(c, 44, 30, 3, 17, WOOD.light);
  fillRect(c, 44, 30, 1, 17, WOOD.highlight);
  fillRect(c, 43, 27, 5, 3, O);
  fillRect(c, 44, 28, 3, 1, WOOD.highlight);
  return c;
}

/** 32×22 over 2×1: an oak table, with a candle in a bottle or a game of draughts on it. */
function table(draughts: boolean): PixelCanvas {
  const c = createPixelCanvas(32, 22);
  for (const x of [3, 25]) {
    fillRect(c, x, 12, 4, 10, O);
    fillRect(c, x + 1, 12, 2, 9, WOOD.base);
  }
  fillRect(c, 6, 17, 20, 2, O);
  fillRect(c, 0, 3, 32, 12, O);
  fillRect(c, 1, 4, 30, 8, WOOD.light);
  fillRect(c, 1, 4, 30, 1, WOOD.highlight);
  fillRect(c, 1, 8, 30, 1, WOOD.base);
  fillRect(c, 1, 12, 30, 2, WOOD.dark);
  if (draughts) {
    fillRect(c, 11, 4, 10, 7, O);
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 8; x++) {
        setPixel(c, 12 + x, 5 + y, (x + y) % 2 === 0 ? PALETTE.heartwood.light : DARK.base);
      }
    }
    for (const [x, y] of [
      [13, 5],
      [16, 6],
      [12, 8],
    ] as const) {
      setPixel(c, x, y, PALETTE.quilt.base);
    }
    for (const [x, y] of [
      [18, 5],
      [17, 8],
      [15, 9],
    ] as const) {
      setPixel(c, x, y, PALETTE.paper.base);
    }
  } else {
    // The candle, wax down the bottle's shoulders.
    fillRect(c, 14, 4, 4, 6, O);
    fillRect(c, 15, 5, 2, 4, hexToRgba('#4c7a4a'));
    setPixel(c, 15, 5, PALETTE.paper.base);
    setPixel(c, 15, 6, PALETTE.paper.base);
    fillRect(c, 15, 2, 2, 3, PALETTE.paper.base);
    setPixel(c, 15, 1, PALETTE.fire.bright);
    setPixel(c, 15, 0, PALETTE.fire.mid);
  }
  return c;
}

/** 16×16 on the wall: a board with three hooks, a key and its acorn on each. */
function keyRack(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  fillRect(c, 0, 1, 16, 5, O);
  fillRect(c, 1, 2, 14, 3, WOOD.light);
  fillRect(c, 1, 2, 14, 1, WOOD.highlight);
  for (const x of [2, 7, 12]) {
    setPixel(c, x, 4, O);
    fillRect(c, x, 5, 1, 5, BRASS.base);
    setPixel(c, x + 1, 9, BRASS.light);
    setPixel(c, x + 1, 7, BRASS.light);
    fillRect(c, x - 1, 10, 3, 1, DARK.outline);
    fillRect(c, x - 1, 11, 3, 2, PALETTE.heartwood.dark);
    setPixel(c, x, 13, PALETTE.heartwood.dark);
  }
  return c;
}

/** 32×22 on the wall: the fox asleep before a fire, in a gilt frame. */
function foxPainting(): PixelCanvas {
  const c = createPixelCanvas(32, 22);
  const fur: Readonly<Record<string, Rgba>> = {
    f: hexToRgba('#e88a3c'),
    d: hexToRgba('#b45c22'),
    w: hexToRgba('#fff0d8'),
    k: O,
  };
  fillRect(c, 0, 0, 32, 22, BRASS.outline);
  fillRect(c, 1, 1, 30, 20, BRASS.base);
  fillRect(c, 1, 1, 30, 1, BRASS.highlight);
  fillRect(c, 1, 1, 1, 20, BRASS.light);
  fillRect(c, 3, 3, 26, 16, BRASS.outline);
  fillRect(c, 4, 4, 24, 9, hexToRgba('#3c2a3a'));
  fillRect(c, 4, 13, 24, 5, hexToRgba('#6a3c34'));
  // The fire, its light on the floor.
  fillRect(c, 21, 6, 6, 8, hexToRgba('#241618'));
  fillRect(c, 22, 9, 4, 5, PALETTE.fire.deep);
  fillRect(c, 23, 10, 2, 4, PALETTE.fire.bright);
  fillRect(c, 17, 14, 11, 1, hexToRgba('#b0683c'));
  stamp(
    c,
    7,
    9,
    [
      '.d.d........',
      '.fff.ffff...',
      'ffffffffff..',
      'wkffffffffd.',
      '.wwfddffffd.',
      '..wwwwwffd..',
    ],
    fur,
  );
  return c;
}

export function paintInnFittingSprites(): SpriteSource[] {
  return [
    { key: 'inn_shelf', frames: [shelf()] },
    { key: 'inn_bar', frames: [bar()] },
    { key: 'bar_stool', frames: [stool()] },
    { key: 'inn_stairs', frames: [stairs()] },
    { key: 'inn_table', frames: [table(false)] },
    { key: 'inn_table_draughts', frames: [table(true)] },
    { key: 'key_rack', frames: [keyRack()] },
    { key: 'painting_fox', frames: [foxPainting()] },
  ];
}
