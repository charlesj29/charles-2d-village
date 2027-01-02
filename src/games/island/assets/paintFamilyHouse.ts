// Inside the kid's family's house, along the back wall: Bruno's workbench with his tools on the wall over
// it, the kids' drawings, Rosa's wildflowers in every jar there is, and the bunk bed that is a ship.
// (The table and the corners are in paintFamilyCorners.ts.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { FARM } from './farmTones';
import { stamp } from './paint';
import { PALETTE } from './palette';
import { dab, INSIDE, lit, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, linen, leaf, iron, clay, glaze } = ROOM;
const { blue, tomato, straw } = FARM;
const BRASS = PALETTE.gold;
const PINE = PALETTE.heartwood;

/** Where a toy stands on the bench (its left and its foot, from the sprite's top-left). */
export const BENCH_TOY_AT = { left: 21, foot: 29 } as const;

/** 48×46 over 3×1: a pine bench with a vice, and a board of tools over it. */
function bench(): PixelCanvas {
  const c = createPixelCanvas(48, 46);
  const rng = rngFor('toy bench');
  // The tool board on the wall: a saw, a hammer, chisels, a square, a coil of string.
  board(c, 2, 1, 44, 2, walnut, rng);
  for (let y = 3; y < 19; y += 4) board(c, 3, y, 42, 4, oak, rng);
  fillRect(c, 3, 18, 42, 1, oak.dark);
  // prettier-ignore
  stamp(c, 5, 5, ['hh...........', 'hbbssssssss..', 'hbbiiiiiiiiis', '.bb.k.k.k.k..'], {
    h: clay.light, b: clay.base, s: linen.highlight, i: iron.highlight, k: iron.light,
  });
  // prettier-ignore
  stamp(c, 7, 11, ['iiiil', 'iiiii', '..w..', '..w..', '..w..', '..w..'], {
    i: iron.light, l: iron.highlight, w: PINE.light,
  });
  for (const [i, tone] of [tomato.base, BRASS.base, blue.light].entries()) {
    const x = 22 + i * 4;
    fillRect(c, x, 6, 2, 4, tone);
    setPixel(c, x, 6, lit(tone, 1.25));
    fillRect(c, x, 10, 2, 5 - i, iron.highlight);
    setPixel(c, x + 1, 10, iron.light);
  }
  // prettier-ignore
  stamp(c, 35, 5, ['ww......', 'ww......', 'ww......', 'wwiiiiii', 'wwiiiiii'], {
    w: PINE.dark, i: iron.highlight,
  });
  // prettier-ignore
  stamp(c, 36, 12, ['.ttt.', 'tt.tt', 't...t', 'tt.tt', '.ttt.'], { t: linen.dark });
  // The bench itself: a thick top, a drawer, a shelf of offcuts under it.
  fillRect(c, 4, 32, 40, 11, INSIDE.case);
  for (const x of [3, 41]) upright(c, x, 31, 4, 14, PINE, rng);
  for (const [x, w, tone] of [[9, 9, PINE], [19, 6, oak], [26, 12, PINE]] as const) board(c, x, 37, w, 3, tone, rng); // prettier-ignore
  board(c, 7, 40, 34, 3, PINE, rng);
  board(c, 1, 24, 46, 3, PINE, rng);
  board(c, 1, 27, 46, 3, PINE, rng);
  fillRect(c, 1, 30, 46, 2, PINE.dark);
  // The vice at the left end, a pot of glue with its brush at the right.
  // prettier-ignore
  stamp(c, 3, 21, ['iiiiii', 'ikkkki', 'iiiiii', '..kk..', 'llllll', '..kk..'], {
    i: iron.light, k: iron.base, l: BRASS.light,
  });
  vessel(c, 38, 23, 6, 6, glaze);
  // prettier-ignore
  stamp(c, 40, 18, ['..w', '.w.', '.w.', 'sss', 'sss'], { w: PINE.light, s: linen.base });
  // Sawdust and curls of wood, all over.
  dab(c, [[12, 26], [14, 28], [17, 25], [33, 28], [35, 26], [19, 28], [36, 29], [13, 29]], PINE.highlight); // prettier-ignore
  rimAround(c);
  return c;
}

const PAPER = [hexToRgba('#fffdf4'), hexToRgba('#fdf3d0'), hexToRgba('#e6f2fa')] as const;
const CRAYON: Readonly<Record<string, Rgba>> = {
  r: hexToRgba('#e0574a'),
  b: hexToRgba('#4f84cc'),
  g: hexToRgba('#5cab4c'),
  y: hexToRgba('#f2c23a'),
  n: hexToRgba('#9a6436'),
  k: hexToRgba('#3c3440'),
  p: hexToRgba('#e58fb0'),
};

/** 32×26 on the wall over 2×1: four drawings pegged along a string. */
function drawings(): PixelCanvas {
  const c = createPixelCanvas(32, 26);
  const sheet = (x: number, y: number, w: number, paper: number, rows: readonly string[]): void => {
    const tone = PAPER[paper % PAPER.length] ?? linen.light;
    fillRect(c, x, y, w, rows.length + 2, tone);
    fillRect(c, x, y + rows.length + 1, w, 1, lit(tone, 0.84));
    stamp(c, x + 1, y + 1, rows, CRAYON);
  };
  // The puppy; the house with the sun on it.
  sheet(1, 3, 12, 0, ['..........', '.n....nn..', '.n...nnkn.', '.nnnnnnnnk', '..nnnnn...', '..n.n.n...', 'gggggggggg']); // prettier-ignore
  sheet(16, 4, 14, 2, ['.........yy.', '...rr...yyyy', '..rrrr...yy.', '.rrrrrr.....', '..wbbk......', '..bbbk......', 'gggggggggggg']); // prettier-ignore
  // A boat with the puppy aboard; a heart, for somebody.
  sheet(3, 15, 13, 1, ['.....k.....', '.....krr...', '..nn.krrr..', '.nnnnk.....', '.rrrrrrrr..', 'bbrrrrrbbbb', 'bbbbbbbbbbb']); // prettier-ignore
  sheet(19, 15, 10, 0, ['.pp..pp.', 'pppppppp', 'pppppppp', '.pppppp.', '..pppp..', '...pp...']); // prettier-ignore
  rimAround(c);
  // The string, and the pegs.
  for (let x = 0; x < 32; x++) setPixel(c, x, 2 + (x > 6 && x < 26 ? 1 : 0), linen.dark);
  for (const x of [3, 10, 18, 27]) {
    fillRect(c, x, 1, 2, 4, PINE.light);
    setPixel(c, x + 1, 4, PINE.dark);
  }
  return c;
}

const { flowers } = PALETTE;

/** 32×32 over 2×1: a long low table under the window, and wildflowers in everything that holds water. */
function flowerTable(): PixelCanvas {
  const c = createPixelCanvas(32, 32);
  const rng = rngFor('flower table');
  for (const x of [3, 27]) upright(c, x, 23, 2, 8, oak, rng);
  board(c, 5, 27, 22, 2, oak, rng);
  board(c, 1, 18, 30, 3, oak, rng);
  fillRect(c, 1, 21, 30, 2, oak.dark);
  // A lace runner over the front.
  fillRect(c, 6, 18, 20, 3, linen.light);
  for (let x = 6; x < 26; x += 2) setPixel(c, x, 21, linen.light);
  vessel(c, 4, 12, 6, 7, blue);
  vessel(c, 13, 11, 7, 8, linen);
  fillRect(c, 13, 13, 7, 1, tomato.light);
  // (A jam jar, and the egg cup.)
  vessel(c, 23, 14, 4, 5, glaze);
  vessel(c, 28, 16, 3, 3, clay);
  // prettier-ignore
  stamp(c, 2, 5, ['..b...b...', '.bBb.bBb..', '..b.s.b...', 'b.s.s.s.b.', 'Bbs.sss.Bb', '.ss.ss.ss.', '...sssss..'], {
    b: flowers.blue.petal, B: flowers.centerWarm, s: leaf.base,
  });
  // prettier-ignore
  stamp(c, 11, 1, ['....w...r...', '.r.wyw.rRr..', 'rRr.w...r.w.', '.r..s...swyw', '..s.s.w.s.w.', '.w.sswyws.s.', 'wyw.ssws.s..', '.w.sssssss..', '...sgsgss...', '....ssss....'], {
    w: flowers.white.petal, y: flowers.centerWarm, r: flowers.red.petal, R: flowers.centerDark, s: leaf.base, g: leaf.light,
  });
  // prettier-ignore
  stamp(c, 22, 8, ['.y..y.', 'yoy.s.', '.y.yoy', '.s..y.', '..ss..', '..ss..'], {
    y: flowers.yellow.petal, o: flowers.centerDark, s: leaf.base,
  });
  dab(c, [[29, 14], [29, 13]], flowers.white.petal); // prettier-ignore
  setPixel(c, 29, 15, leaf.base);
  rimAround(c);
  return c;
}

/** One patchwork quilt: squares of whatever was left over, over the edge of its bunk. */
function quilt(c: PixelCanvas, x: number, y: number, patches: readonly Rgba[]): void {
  for (let dy = 0; dy < 8; dy++) {
    for (let dx = 0; dx < 19; dx++) {
      const patch = patches[(Math.floor(dx / 4) + Math.floor(dy / 4) * 2) % patches.length];
      if (!patch) continue;
      const seam = dx % 4 === 3 || dy % 4 === 3;
      setPixel(c, x + dx, y + dy, seam ? lit(patch, 0.84) : patch);
    }
  }
  fillRect(c, x, y, 19, 1, linen.light);
}

/** 32×46 over 2×1: two bunks and a ladder; the top one flies a flag. */
function bunkBed(): PixelCanvas {
  const c = createPixelCanvas(32, 46);
  const rng = rngFor('bunk bed');
  fillRect(c, 3, 14, 26, 29, INSIDE.case);
  // Bottom bunk, then the top: pillow, quilt, board.
  for (const [top, patches] of [
    [8, [blue.light, linen.light, tomato.light, blue.base, straw.light]],
    [28, [leaf.light, straw.base, linen.base, clay.light, leaf.base]],
  ] as const) {
    fillRect(c, 4, top + 1, 7, 5, linen.highlight);
    fillRect(c, 4, top + 5, 7, 1, linen.base);
    fillRect(c, 4, top + 1, 1, 4, linen.light);
    fillRect(c, 4, top + 6, 24, 3, linen.base);
    quilt(c, 10, top + 1, patches);
    board(c, 2, top + 9, 28, 3, PINE, rng);
    fillRect(c, 3, top + 12, 26, 1, lit(INSIDE.case, 0.7));
  }
  // Somebody stuffed is asleep down there: two ears.
  // prettier-ignore
  stamp(c, 5, 25, ['n.n.', 'nnn.', 'nknk', 'nnnn'], { n: clay.highlight, k: walnut.dark });
  for (const x of [1, 28]) upright(c, x, 5, 3, 40, PINE, rng);
  for (const x of [1, 28]) fillRect(c, x, 4, 3, 2, PINE.highlight);
  // The birthdays, on the right-hand post.
  for (const y of [25, 29, 32, 36, 41]) fillRect(c, 28, y, 2, 1, walnut.base);
  // The ladder.
  for (const x of [18, 24]) upright(c, x, 15, 2, 30, oak, rng);
  for (let y = 19; y < 43; y += 6) {
    fillRect(c, 20, y, 4, 2, oak.light);
    fillRect(c, 20, y + 1, 4, 1, oak.dark);
  }
  // Its flag, from the masthead.
  fillRect(c, 2, 0, 1, 5, PINE.light);
  // prettier-ignore
  stamp(c, 3, 0, ['rrrr..', 'rrwrrr', 'rrrr..'], { r: tomato.base, w: linen.highlight });
  rimAround(c);
  return c;
}

export function paintFamilyHouseSprites(): SpriteSource[] {
  return [
    { key: 'toy_bench', frames: [bench()] },
    { key: 'kids_drawings', frames: [drawings()] },
    { key: 'vase_table', frames: [flowerTable()] },
    { key: 'bunk_bed', frames: [bunkBed()] },
  ];
}
