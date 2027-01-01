// Inside the inn, away from the fire: the counter, the shelves of bottles, mugs and barrels behind it,
// and the row of keys. (The stairs and the painted fox are in paintInnStairs.ts, the seats and tables in
// paintInnSeating.ts, the hearth in paintInnHearth.ts.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';
import { INSIDE, lit, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround, upright } from './timber';

const BRASS = PALETTE.gold;
const { oak, walnut, iron, linen } = ROOM;

const GLASS = ['#7a9a3c', '#b8702c', '#3f7a8a', '#9a4450', '#c8a83c', '#6a5a8c'] as const;
type BottleShape = 'tall' | 'round' | 'jug';

/** A bottle standing on a shelf: 4 wide, a cork, a shine and a paper label. */
function bottle(c: PixelCanvas, x: number, foot: number, glass: string, shape: BottleShape): void {
  const base = hexToRgba(glass);
  const dark = lit(base, 0.62);
  const shine = lit(base, 1.5);
  const body = shape === 'tall' ? 7 : 5;
  fillRect(c, x, foot - body, 4, body, base);
  fillRect(c, x + 3, foot - body, 1, body, dark);
  fillRect(c, x, foot - body + 1, 1, body - 2, shine);
  if (shape === 'round') {
    fillRect(c, x - 1, foot - 4, 1, 3, base);
    fillRect(c, x + 4, foot - 4, 1, 3, dark);
  }
  fillRect(c, x + 1, foot - body - 3, 2, 3, base);
  setPixel(c, x + 2, foot - body - 2, dark);
  fillRect(c, x + 1, foot - body - 4, 2, 1, PALETTE.heartwood.base);
  if (shape !== 'jug') fillRect(c, x, foot - 3, 3, 2, linen.base);
  else setPixel(c, x + 4, foot - 4, dark);
}

const SHELVES = { top: 14, middle: 25, floor: 42 } as const;
const BOTTLE_ROW: readonly (readonly [glass: 0 | 1 | 2 | 3 | 4 | 5, shape: BottleShape])[] = [
  [1, 'tall'],
  [4, 'round'],
  [0, 'tall'],
  [2, 'jug'],
  [3, 'round'], // prettier-ignore
  [5, 'tall'],
  [1, 'jug'],
  [0, 'round'],
  [4, 'tall'], // prettier-ignore
];

/** A barrel end-on: staves, two iron hoops, a brass tap with a drip tray of shade under it. */
function barrel(c: PixelCanvas, cx: number, cy: number): void {
  const inside = (x: number, y: number, grow: number): boolean =>
    insideEllipse(x, y, cx, cy, 8 + grow, 6.8 + grow);
  fillShape(c, (x, y) => inside(x, y, 0), iron.base);
  for (let y = cy - 8; y < cy; y++) {
    for (let x = cx - 9; x < cx + 2; x++) if (inside(x, y, 0) && !inside(x + 1, y + 1, 0)) setPixel(c, x, y, iron.light); // prettier-ignore
  }
  fillShape(c, (x, y) => inside(x, y, -1), oak.dark);
  fillShape(c, (x, y) => inside(x, y, -1.8), oak.light);
  for (const dx of [-4, -1, 2, 5]) {
    for (let y = cy - 7; y < cy + 7; y++) if (inside(cx + dx, y, -1.8)) setPixel(c, cx + dx, y, oak.base); // prettier-ignore
  }
  for (let x = cx - 4; x < cx + 2; x++) if (inside(x, cy - 4, -1.8)) setPixel(c, x, cy - 4, oak.highlight); // prettier-ignore
  fillRect(c, cx - 1, cy, 3, 1, BRASS.light);
  fillRect(c, cx, cy + 1, 1, 2, BRASS.base);
  setPixel(c, cx, cy - 1, BRASS.highlight);
  setPixel(c, cx + 1, cy + 1, BRASS.dark);
}

/** 64×44 over 4×1: a dresser against the wall: bottles, mugs hung on hooks, three barrels with taps. */
function shelf(): PixelCanvas {
  const c = createPixelCanvas(64, 44);
  const rng = rngFor('inn shelf');
  fillRect(c, 1, 2, 62, 41, INSIDE.case);
  for (let x = 3; x < 61; x += 7) fillRect(c, x, 4, 1, 38, lit(INSIDE.case, 0.72));
  for (const x of [1, 60]) upright(c, x, 2, 3, 41, walnut, rng);
  board(c, 1, 1, 62, 3, walnut, rng);
  fillRect(c, 2, 1, 60, 1, walnut.highlight);
  BOTTLE_ROW.forEach(([glass, shape], i) =>
    bottle(c, 6 + i * 6 + (i > 4 ? 1 : 0), SHELVES.top, GLASS[glass], shape),
  );
  // Mugs hanging from the shelf above, a stack of plates and a blue jug between them.
  const mug = { l: linen.light, b: ROOM.clay.light, d: ROOM.clay.dark, h: linen.highlight };
  for (const x of [5, 12, 19, 40, 47, 54]) {
    setPixel(c, x + 2, 17, BRASS.base);
    stamp(c, x, 18, ['hll..', 'bbdd.', 'bbd.d', 'bbdd.', 'bbd..'], mug);
  }
  for (let i = 0; i < 4; i++)
    fillRect(c, 26, 24 - i, 6, 1, i % 2 === 0 ? linen.base : linen.highlight);
  vessel(c, 34, 20, 4, 5, ROOM.glaze);
  setPixel(c, 38, 22, ROOM.glaze.dark);
  fillRect(c, 35, 19, 2, 1, ROOM.glaze.light);
  for (const cx of [12, 32, 52]) barrel(c, cx, 34);
  for (const y of [SHELVES.top, SHELVES.middle]) {
    board(c, 4, y, 56, 2, walnut, rng);
    fillRect(c, 4, y + 2, 56, 1, lit(INSIDE.case, 0.6));
  }
  board(c, 1, SHELVES.floor - 1, 62, 2, walnut, rng);
  rimAround(c);
  return c;
}

/** One carved panel in the counter's front. */
function panel(c: PixelCanvas, x: number, y: number, width: number, height: number): void {
  fillRect(c, x, y, width, height, walnut.outline);
  fillRect(c, x + 1, y + 1, width - 1, height - 1, walnut.light);
  fillRect(c, x + 1, y + 1, width - 2, height - 2, walnut.base);
  // A raised diamond in the middle of it.
  const cx = x + width / 2;
  const cy = y + height / 2;
  const diamond = (size: number) => (px: number, py: number) =>
    Math.abs(px + 0.5 - cx) * 0.7 + Math.abs(py + 0.5 - cy) <= size;
  fillShape(c, diamond(2.6), walnut.dark);
  fillShape(c, diamond(1.7), walnut.light);
}

/** 64×28 over 4×1: the counter from the front: a thick polished top, carved panels, a brass rail. */
function bar(): PixelCanvas {
  const c = createPixelCanvas(64, 28);
  const rng = rngFor('inn bar');
  fillRect(c, 2, 13, 60, 14, walnut.base);
  for (let i = 0; i < 4; i++) panel(c, 5 + i * 14, 15, 12, 8);
  for (const x of [2, 60]) upright(c, x, 13, 2, 14, walnut, rng);
  fillRect(c, 2, 13, 60, 1, walnut.outline);
  // The foot rail on its brackets.
  fillRect(c, 2, 26, 60, 1, walnut.outline);
  for (const x of [4, 18, 32, 46, 58]) fillRect(c, x, 23, 2, 3, BRASS.dark);
  fillRect(c, 2, 24, 60, 1, BRASS.light);
  fillRect(c, 2, 25, 60, 1, BRASS.dark);
  for (const x of [9, 10, 37, 38, 39]) setPixel(c, x, 24, BRASS.highlight);
  // The top, polished by many elbows.
  board(c, 1, 5, 62, 4, oak, rng);
  board(c, 1, 8, 62, 3, oak, rng);
  fillRect(c, 1, 5, 62, 1, oak.highlight);
  fillRect(c, 1, 11, 62, 1, oak.base);
  fillRect(c, 1, 12, 62, 1, oak.outline);
  // A brass bell, a jug of meadow flowers, and the guest book with its quill.
  stamp(c, 3, 2, ['...k...', '..hbb..', '.hbbbd.', '.hbbbd.', 'kkkkkkk'], {
    h: BRASS.highlight,
    b: BRASS.base,
    d: BRASS.dark,
    k: BRASS.outline,
  });
  vessel(c, 14, 4, 4, 4, ROOM.glaze);
  rimAround(c);
  stamp(c, 12, 0, ['..y.p..y', '.pygpgp.', '..gpgyg.', '...ggg..'], {
    p: PALETTE.plum.light,
    y: hexToRgba('#f2cb58'),
    g: ROOM.leaf.base,
  });
  // prettier-ignore
  stamp(c, 47, 1, [
    '...........w.',
    '.ppppmppppwwm',
    'mpllpmpllwppm',
    'mppppmppdpppm',
    'mpllpmpllpllm',
    'mmmmmmmmmmmmm',
  ], { m: walnut.dark, p: linen.highlight, l: linen.dark, w: ROOM.glaze.light, d: ROOM.glaze.outline });
  return c;
}

/** 16×16 on the wall: a board with three hooks, a brass key and its tag on each. */
function keyRack(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  board(c, 1, 2, 14, 4, oak, rngFor('key rack'));
  const tags = [hexToRgba('#b8434a'), ROOM.glaze.base, ROOM.leaf.base] as const;
  tags.forEach((tag, i) => {
    const x = 2 + i * 5;
    setPixel(c, x + 1, 4, iron.outline);
    // The tag it hangs by, and the key under it.
    fillRect(c, x, 6, 3, 3, tag);
    setPixel(c, x, 6, lit(tag, 1.35));
    setPixel(c, x + 1, 5, BRASS.light);
    fillRect(c, x + 1, 9, 1, 5, BRASS.light);
    for (const y of [11, 13]) setPixel(c, x + 2, y, BRASS.base);
  });
  rimAround(c);
  return c;
}

export function paintInnFittingSprites(): SpriteSource[] {
  return [
    { key: 'inn_shelf', frames: [shelf()] },
    { key: 'inn_bar', frames: [bar()] },
    { key: 'key_rack', frames: [keyRack()] },
  ];
}
