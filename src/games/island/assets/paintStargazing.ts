// The lookout (88×100 over its 5×3 tiles): a wooden deck on stout posts standing on stones, steps straight
// up its front, rails strung with rope, a brass telescope pointing to where the sea is (one sprite each:
// left, up, right), a bench, and a lantern that glows at night (paintLookoutFittings.ts). Light from the
// top-left.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { LOOKOUT_SPRITE, type SeaSide } from '../core/world/lookout';
import { PALETTE } from './palette';
import { softenEdge } from './paintHouseParts';
import { bench, lantern, telescope } from './paintLookoutFittings';
import { rngFor } from './roomTones';
import { fern, FERN_SIZE } from './paintStreamParts';
import { board } from './timber';

/** The deck's floor, how thick its front edge is, and where its posts meet the ground. */
const D = { l: 4, t: 34, r: 84, b: 75 } as const;
/** The rows of the deck's floor (open to the sky: it snows over in winter, see `paintObjectSnow`). */
export const LOOKOUT_FLOOR_ROWS = { from: D.t, to: D.b } as const;
const BEAM = 5;
const GROUND = 95;
/** The steps, in the middle of the front. */
const STEPS = { l: 36, r: 52 } as const;
const RAIL_H = 12;
/** One floor board. */
const BOARD_PX = 5;

/** (The floor keeps to exactly these tones: the snow on it looks for them.) */
const WOOD = PALETTE.dock;
const POST = PALETTE.bark;
const RAIL = PALETTE.fence;
const ROPE = { light: hexToRgba('#e8cf9c'), dark: hexToRgba('#9a7444') };
const UNDER = hexToRgba('#2c2016');

/** A round post of the railing, its top worn pale, a turn of rope round it. */
function railPost(c: PixelCanvas, x: number, top: number, bottom: number): void {
  fillRect(c, x - 1, top, 5, bottom - top + 1, RAIL.outline);
  fillRect(c, x, top - 1, 3, 1, RAIL.outline);
  fillRect(c, x, top, 3, bottom - top, RAIL.base);
  fillRect(c, x, top + 2, 1, bottom - top - 2, RAIL.light);
  fillRect(c, x + 2, top + 2, 1, bottom - top - 2, RAIL.dark);
  fillRect(c, x, top, 3, 2, RAIL.highlight);
  fillRect(c, x, top + 2, 3, 1, RAIL.dark);
  fillRect(c, x, top + 7, 3, 1, ROPE.dark);
}

/** A round handrail from post to post, a rope slung in a curve under it. */
function railAcross(c: PixelCanvas, from: number, to: number, y: number): void {
  fillRect(c, from, y - 1, to - from, 4, RAIL.outline);
  fillRect(c, from, y, to - from, 1, RAIL.highlight);
  fillRect(c, from, y + 1, to - from, 1, RAIL.base);
  for (let x = from; x < to; x++) {
    const along = ((x - from) / (to - from)) * 2 - 1;
    const sag = y + 5 + Math.round(3 * (1 - along * along));
    setPixel(c, x, sag, x % 3 === 0 ? ROPE.dark : ROPE.light);
    setPixel(c, x, sag + 1, RAIL.outline);
  }
}

/** A handrail running away from us, along the deck's side. */
function railAlong(c: PixelCanvas, x: number, from: number, to: number): void {
  fillRect(c, x - 1, from, 4, to - from, RAIL.outline);
  fillRect(c, x, from, 1, to - from, RAIL.highlight);
  fillRect(c, x + 1, from, 1, to - from, RAIL.base);
}

/** Under the deck: dark, with braces between round posts on their stones, ferns in its shade. */
function under(c: PixelCanvas): void {
  const top = D.b + BEAM;
  fillRect(c, D.l + 2, top, D.r - D.l - 4, GROUND - top - 2, UNDER);
  const posts = [D.l + 1, D.l + 26, D.l + 50, D.r - 6];
  for (let i = 0; i + 1 < posts.length; i++) {
    const a = (posts[i] ?? 0) + 3;
    const b = posts[i + 1] ?? 0;
    for (let x = a; x < b; x++) {
      const k = (x - a) / (b - a);
      for (const t of [k, 1 - k]) {
        const y = Math.round(top + 1 + t * (GROUND - top - 8));
        setPixel(c, x, y, POST.base);
        setPixel(c, x, y + 1, POST.dark);
      }
    }
  }
  const { outline, light, base, dark } = PALETTE.rock;
  for (const x of posts) {
    fillRect(c, x - 1, top - 1, 7, GROUND - top, POST.outline);
    [POST.light, POST.light, POST.base, POST.base, POST.dark].forEach((tone, i) =>
      fillRect(c, x + i, top, 1, GROUND - top - 1, tone),
    );
    fillRect(c, x - 2, GROUND - 4, 9, 5, outline);
    fillRect(c, x - 1, GROUND - 4, 7, 4, base);
    fillRect(c, x - 1, GROUND - 4, 6, 1, light);
    fillRect(c, x - 1, GROUND - 1, 7, 1, dark);
  }
  for (const x of [13, D.r - FERN_SIZE.width - 8]) fern(c, x, GROUND - 7);
}

/** The floor: boards running front to back, worn pale where people walk, and the beam along its front. */
function floor(c: PixelCanvas): void {
  const rng = rngFor('lookout floor');
  fillRect(c, D.l - 1, D.t - 1, D.r - D.l + 2, D.b - D.t + BEAM + 2, POST.outline);
  for (let x: number = D.l; x < D.r; x += BOARD_PX) {
    const walked = Math.abs(x + 2 - LOOKOUT_SPRITE.width / 2) < 12;
    const face = walked || rng.chance(0.55) ? WOOD.light : WOOD.base;
    fillRect(c, x, D.t, BOARD_PX, D.b - D.t, face);
    fillRect(c, x + BOARD_PX - 1, D.t, 1, D.b - D.t, WOOD.dark);
    // Grain running along it; the lit edge of a pale board.
    for (let y = D.t + rng.int(2, 6); y < D.b - 4; y += rng.int(5, 10)) {
      fillRect(c, x + rng.int(0, 2), y, 1, rng.int(2, 5), face === WOOD.light ? (walked ? WOOD.highlight : WOOD.base) : WOOD.light); // prettier-ignore
    }
    // Where two boards meet end to end, a nail either side.
    const joint = D.t + rng.int(10, 30);
    fillRect(c, x, joint, BOARD_PX - 1, 1, WOOD.dark);
    for (const dy of [-2, 2]) setPixel(c, x + 1, joint + dy, WOOD.outline);
  }
  fillRect(c, D.l, D.t, D.r - D.l, 1, WOOD.dark); // in the back rail's shade
  board(c, D.l, D.b, D.r - D.l, BEAM, WOOD, rng);
  for (let x = D.l + 4; x < D.r - 3; x += 15) {
    fillRect(c, x, D.b + 1, 3, 3, WOOD.dark);
    fillRect(c, x, D.b + 1, 2, 2, PALETTE.heartwood.base); // a joist's end
  }
}

function backRail(c: PixelCanvas): void {
  const y = D.t - RAIL_H;
  const posts = [D.l, D.l + 25, D.l + 51, D.r - 3];
  for (let i = 0; i + 1 < posts.length; i++) railAcross(c, (posts[i] ?? 0) + 3, posts[i + 1] ?? 0, y + 1); // prettier-ignore
  for (const x of posts) railPost(c, x, y - 1, D.t + 1);
}

function sideRail(c: PixelCanvas, x: number): void {
  railAlong(c, x, D.t - RAIL_H + 2, D.b - RAIL_H + 2);
  railPost(c, x, D.t + 2, D.t + 16);
}

/** The front rail, open where the steps come up. */
function frontRail(c: PixelCanvas): void {
  const y = D.b - RAIL_H;
  railAcross(c, D.l + 3, STEPS.l - 3, y + 1);
  railAcross(c, STEPS.r + 3, D.r - 3, y + 1);
  for (const x of [D.l, STEPS.l - 3, STEPS.r, D.r - 3]) railPost(c, x, y - 1, D.b + 1);
}

/** Steps straight down the front: thick treads, each in the shade of the one above, between two stringers. */
function frontSteps(c: PixelCanvas): void {
  const { l, r } = STEPS;
  const treads = 6;
  const tall = 4;
  const bottom = D.b + treads * tall;
  fillRect(c, l - 3, D.b, r - l + 6, bottom - D.b + 1, POST.outline);
  for (let i = 0; i < treads; i++) {
    const y = D.b + i * tall;
    fillRect(c, l, y, r - l, 1, WOOD.highlight);
    fillRect(c, l, y + 1, r - l, 1, WOOD.light);
    fillRect(c, l, y + 2, r - l, 1, WOOD.dark);
    fillRect(c, l + 6 - (i % 3), y + 1, 4, 1, WOOD.highlight); // worn in the middle
    for (const x of [l + 1, r - 2]) setPixel(c, x, y + 1, WOOD.dark);
  }
  for (const [x, tone] of [
    [l - 2, POST.highlight],
    [l - 1, POST.base],
    [r, POST.light],
    [r + 1, POST.dark],
  ] as const) {
    fillRect(c, x, D.b, 1, bottom - D.b, tone);
  }
}

function lookout(sea: SeaSide): PixelCanvas {
  const c = createPixelCanvas(LOOKOUT_SPRITE.width, LOOKOUT_SPRITE.height);
  under(c);
  floor(c);
  backRail(c);
  // The bench keeps out of the telescope's way.
  bench(c, sea === 'left' ? D.l + 50 : D.l + 8, D.t + 2);
  sideRail(c, D.l);
  sideRail(c, D.r - 3);
  lantern(c, D.r - 3, D.t + 1);
  if (sea === 'up') telescope(c, LOOKOUT_SPRITE.width / 2, D.t + 14, sea);
  else telescope(c, sea === 'left' ? D.l + 16 : D.r - 17, D.t + 26, sea);
  frontSteps(c);
  frontRail(c);
  softenEdge(c);
  return c;
}

export function paintStargazingSprites(): SpriteSource[] {
  return (['left', 'up', 'right'] as const).map((sea) => ({
    key: `lookout_${sea}`,
    frames: [lookout(sea)],
  }));
}
