// The inn's stairs up to the rooms, with a red runner and the cupboard under them; and the painting on
// the wall beside them, the fox the inn is named after.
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
import { ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

const BRASS = PALETTE.gold;
const { oak, walnut } = ROOM;
const RUNNER = { base: hexToRgba('#b8434a'), dark: hexToRgba('#8c2f38') } as const;

const STEPS = 7;
const STEP_PX = 6;
const FLOOR = 46;
/** A step's left end and the top of its tread, from the bottom one (on the right) up. */
const stepAt = (i: number): { x: number; y: number } => ({
  x: 41 - i * STEP_PX,
  y: 41 - i * STEP_PX,
});

/** The cupboard under the stairs: a little round-topped door. */
function cupboard(c: PixelCanvas): void {
  const inside = (x: number, y: number, grow: number): boolean =>
    y <= FLOOR &&
    (insideEllipse(x, y, 12, 30, 6 + grow, 6 + grow) ||
      (y >= 30 && Math.abs(x + 0.5 - 12) <= 6 + grow));
  fillShape(c, (x, y) => inside(x, y, 1), walnut.outline);
  for (let y = 20; y <= FLOOR; y++) {
    for (let x = 4; x < 20; x++) {
      if (!inside(x, y, 0)) continue;
      const plank = (x - 6) % 4;
      setPixel(c, x, y, plank === 3 ? oak.dark : plank === 0 ? oak.light : oak.base);
    }
  }
  for (const y of [31, 41]) {
    fillRect(c, 6, y, 6, 1, ROOM.iron.base);
    setPixel(c, 12, y, ROOM.iron.light);
  }
  fillRect(c, 15, 36, 2, 2, BRASS.base);
  setPixel(c, 15, 36, BRASS.highlight);
}

/** 48×48 over 3×1: the stairs along the back wall, climbing to the left, a banister on this side. */
function stairs(): PixelCanvas {
  const c = createPixelCanvas(48, 48);
  const rng = rngFor('inn stairs');
  // The panelled side, a plank under each step; the landing at the top.
  for (let i = 0; i < STEPS; i++) {
    const { x, y } = stepAt(i);
    upright(c, x, y, STEP_PX, FLOOR - y + 1, walnut, rng);
  }
  const top = stepAt(STEPS - 1);
  upright(c, 1, top.y, 4, FLOOR - top.y + 1, walnut, rng);
  cupboard(c);
  // A skirting board along the foot.
  fillRect(c, 19, FLOOR - 1, 24, 2, walnut.dark);
  fillRect(c, 19, FLOOR - 2, 24, 1, walnut.highlight);
  // The treads, each with the runner lying over it.
  for (let i = 0; i < STEPS; i++) {
    const { x, y } = stepAt(i);
    const from = i === STEPS - 1 ? 1 : x - 1;
    // (The bottom one ends at the newel.)
    const width = Math.min(44, x + STEP_PX + 1) - from;
    fillRect(c, from, y, width, 1, RUNNER.base);
    setPixel(c, from + width - 1, y, RUNNER.dark);
    fillRect(c, from, y + 1, width, 1, oak.highlight);
    fillRect(c, from, y + 2, width, 1, oak.base);
    fillRect(c, from, y + 3, width - 1, 1, walnut.outline);
  }
  rimAround(c);
  // The banister: turned balusters, a polished rail, and a newel with a round knob.
  for (let i = 0; i < STEPS - 1; i++) {
    const { x, y } = stepAt(i);
    const railY = y - 11;
    for (let at = Math.max(0, railY); at < y; at++) {
      setPixel(c, x + 2, at, oak.light);
      setPixel(c, x + 3, at, oak.dark);
    }
    if (y - 6 > 0) fillRect(c, x + 1, y - 6, 4, 1, oak.base);
  }
  for (let x = 11; x < 45; x++) {
    const y = x - 14;
    setPixel(c, x, y - 1, walnut.outline);
    setPixel(c, x, y, oak.highlight);
    setPixel(c, x, y + 1, oak.light);
    setPixel(c, x, y + 2, oak.dark);
    setPixel(c, x, y + 3, walnut.outline);
  }
  const newel = createPixelCanvas(48, 48);
  board(newel, 42, 31, 5, 2, oak, rng);
  upright(newel, 43, 33, 3, FLOOR - 32, oak, rng);
  fillRect(newel, 42, 44, 5, 3, oak.base);
  fillRect(newel, 42, 44, 5, 1, oak.light);
  fillShape(newel, (x, y) => insideEllipse(x, y, 44.5, 28.5, 2.5, 2.5), oak.base);
  fillRect(newel, 43, 27, 2, 1, oak.highlight);
  rimAround(newel);
  for (let y = 24; y < 48; y++) {
    for (let x = 40; x < 48; x++) {
      const at = (y * 48 + x) * 4;
      if (newel.data[at + 3]) c.data.set(newel.data.subarray(at, at + 4), at);
    }
  }
  return c;
}

/** 32×22 on the wall: the fox asleep before a fire, in a carved gilt frame. */
function foxPainting(): PixelCanvas {
  const c = createPixelCanvas(32, 22);
  fillRect(c, 0, 0, 32, 22, BRASS.outline);
  fillRect(c, 1, 1, 30, 20, BRASS.base);
  fillRect(c, 1, 1, 30, 1, BRASS.highlight);
  fillRect(c, 1, 1, 1, 20, BRASS.light);
  fillRect(c, 1, 20, 30, 1, BRASS.dark);
  fillRect(c, 30, 2, 1, 19, BRASS.dark);
  for (let x = 4; x < 29; x += 3) for (const y of [2, 19]) setPixel(c, x, y, BRASS.light);
  for (let y = 4; y < 19; y += 3) for (const x of [2, 29]) setPixel(c, x, y, BRASS.light);
  for (const x of [1, 29]) for (const y of [1, 19]) fillRect(c, x, y, 2, 2, BRASS.highlight);
  fillRect(c, 3, 3, 26, 16, BRASS.outline);
  // A dim room, warmer towards the fire, a rug on the floor.
  for (let y = 4; y < 18; y++) {
    for (let x = 4; x < 28; x++) {
      const near = Math.hypot(x - 24, (y - 12) * 1.3);
      const wall = near < 7 ? '#6e3c34' : near < 12 ? '#54303a' : '#3c2a3e';
      const floor = near < 8 ? '#a8603a' : near < 14 ? '#84463a' : '#643a3a';
      setPixel(c, x, y, hexToRgba(y < 13 ? wall : floor));
    }
  }
  fillRect(c, 20, 6, 8, 8, hexToRgba('#8c7468'));
  fillRect(c, 20, 6, 8, 1, hexToRgba('#b09484'));
  fillRect(c, 21, 8, 6, 6, hexToRgba('#241618'));
  fillRect(c, 22, 11, 4, 3, PALETTE.fire.deep);
  fillRect(c, 23, 9, 2, 5, PALETTE.fire.mid);
  fillRect(c, 23, 12, 2, 2, PALETTE.fire.bright);
  // The fox, curled up with its tail over its nose.
  // prettier-ignore
  stamp(c, 5, 8, [
    '.d..d.........',
    '.fd.fd.lll....',
    '.ffffllffffd..',
    '.fffflfffffffd',
    'wfkfffffffffdd',
    'kwwfwwffffdddd',
    '.wwwwwwwffddd.',
  ], {
    f: hexToRgba('#e8883a'),
    l: hexToRgba('#f8b060'),
    d: hexToRgba('#b85c24'),
    w: hexToRgba('#fff0d8'),
    k: hexToRgba('#3a1c14'),
  });
  return c;
}

export function paintInnStairsSprites(): SpriteSource[] {
  return [
    { key: 'inn_stairs', frames: [stairs()] },
    { key: 'painting_fox', frames: [foxPainting()] },
  ];
}
