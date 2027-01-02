// The animals Bram carves, one for each day, all in the same pale pine; the shelf they live on and the bench
// where today's is still being made.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { CARVINGS, type Carving } from '../core/content/bramsCabin';
import { stamp } from './paint';
import { PALETTE } from './palette';
import { dab, INSIDE, ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, iron } = ROOM;
const PINE = PALETTE.heartwood;
const WOOD = { h: PINE.highlight, l: PINE.light, b: PINE.base, d: PINE.dark, k: walnut.dark };

export const carvingKey = (animal: Carving): string => `carved_${animal}`;
/** Where they stand on the shelf: their lefts, a row of three above and one below, and each row's foot. */
export const SHELF_AT = { lefts: [3, 18, 33], feet: [14, 27] } as const;
/** Where today's stands on the bench (its left and its foot, from the bench's top-left). */
export const BENCH_CARVING_AT = { left: 9, foot: 11 } as const;

const FIGURES: Readonly<Record<Carving, readonly string[]>> = {
  // prettier-ignore
  squirrel: ['.....hll..', '....hlllb.', '.h..lb.lb.', 'hlb.l...b.', 'lkbb....b.', '.llbb..lb.', '..lbbblbb.', '..lblbbb..', '.hllbbb...', '.ddddddd..'],
  // prettier-ignore
  deer: ['h.h.......', '.hh.......', 'hlb.......', 'lkbb......', '..hb......', '..hlllllb.', '..llbbbbbh', '..lb.b.bd.', '..l..b..d.', '.ddddddddd'],
  // prettier-ignore
  hedgehog: ['..........', '..........', '..h.h.h...', '.hlhlhlh..', 'hlblblblb.', 'lblblblbl.', 'hllbbbbbbh', 'lkllbbbbbl', '.b.b..b.b.', 'dddddddddd'],
  // prettier-ignore
  owl: ['..h....h..', '..hlllbb..', '.hhlllhhb.', '.hkhlhkhb.', '.hhlblhhb.', '.hllbllbb.', '.lhbhbhbd.', '.lbhbhbbd.', '..lbbbbd..', '..dddddd..'],
  // prettier-ignore
  fox: ['h..h......', 'hl.lb.....', 'hlllb.....', 'kllkb.....', '.hhlbb..hh', '..lllbbhlb', '..llbbblb.', '..lb.lbbb.', '..lb.lbd..', '.ddddddd..'],
  // prettier-ignore
  rabbit: ['..h.h.....', '..h.h.....', '..l.l.....', '..lll.....', '.hlllb....', '.lkllbb...', '..lllbbb..', '..hllbbbh.', '..llbbbbh.', '..ddddddd.'],
};

/** 12×12: one of them, standing on its bit of wood. */
function carving(animal: Carving): PixelCanvas {
  const c = createPixelCanvas(12, 12);
  stamp(c, 1, 1, FIGURES[animal], WOOD);
  rimAround(c);
  return c;
}

/** 48×35 on the wall over 3×1: two shelves on log brackets, clear of the skirting. */
function shelf(): PixelCanvas {
  const c = createPixelCanvas(48, 35);
  const rng = rngFor('carved shelf');
  for (const y of SHELF_AT.feet) {
    board(c, 0, y, 48, 3, oak, rng);
    for (const x of [4, 42]) fillRect(c, x, y + 3, 2, 1, walnut.base);
  }
  rimAround(c);
  return c;
}

/** 32×30 over 2×1: a stump of a bench with a knife, a mallet and a good lamp to see by. */
function bench(): PixelCanvas {
  const c = createPixelCanvas(32, 30);
  const rng = rngFor('carving bench');
  fillRect(c, 4, 18, 24, 9, INSIDE.case);
  for (const x of [2, 26]) upright(c, x, 15, 4, 14, oak, rng);
  board(c, 6, 21, 20, 3, oak, rng);
  board(c, 0, 11, 32, 3, PINE, rng);
  board(c, 0, 14, 32, 3, oak, rng);
  // Chisels rolled out in their cloth, and the mallet.
  // prettier-ignore
  stamp(c, 21, 8, ['rrrrrrrrr', 'wiwiwiwir', 'wiwiwiwir', 'rrrrrrrrr'], { r: PALETTE.teal.base, w: walnut.light, i: iron.highlight });
  // prettier-ignore
  stamp(c, 1, 7, ['.ooo...', 'ohhoo..', 'ooooowww', '.ooo...'], { o: oak.light, h: oak.highlight, w: PINE.base });
  dab(c, [[10, 13], [14, 12], [18, 13], [20, 12], [8, 12]], PINE.highlight); // prettier-ignore
  // Offcuts in the basket underneath.
  // prettier-ignore
  stamp(c, 9, 17, ['.h.h..h.hl', 'lhlhllhlhb', 'obobobobob', 'bobobobobo'], { h: PINE.highlight, l: PINE.light, o: oak.light, b: oak.base });
  rimAround(c);
  return c;
}

/** 64×16 on the floor: curls of wood, thickest under the bench. */
function curls(): PixelCanvas {
  const c = createPixelCanvas(64, 16);
  const rng = rngFor('wood curls');
  for (let i = 0; i < 26; i++) {
    const x = Math.round(28 + (rng.range(0, 1) - rng.range(0, 1)) * 26);
    const y = rng.int(1, 11);
    const tone = rng.pick([PINE.highlight, PINE.light, PINE.base]);
    setPixel(c, x, y, tone);
    setPixel(c, x + 1, y + (rng.chance(0.5) ? 1 : 0), tone);
    if (rng.chance(0.5)) setPixel(c, x + 2, y, PINE.dark);
  }
  return c;
}

export function paintCarvingSprites(): SpriteSource[] {
  return [
    ...CARVINGS.map((animal) => ({ key: carvingKey(animal), frames: [carving(animal)] })),
    { key: 'carved_shelf', frames: [shelf()] },
    { key: 'carving_bench', frames: [bench()] },
    { key: 'wood_curls', frames: [curls()] },
  ];
}
