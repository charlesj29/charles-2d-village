// What turns inside the windmill: the big cog (the sails' own shaft comes in through the wall behind it) and
// the little one it drives, in their timber frame, and the millstones under their hopper.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  getPixel,
  hexToRgba,
  isOpaqueAt,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { FARM } from './farmTones';
import { stamp } from './paint';
import { PALETTE, type Ramp } from './palette';
import { INSIDE, ROOM, rngFor } from './roomTones';
import { board, rimAround, rimOf, upright } from './timber';

const { oak, walnut, linen, hearth, iron } = ROOM;
const { straw } = FARM;
const PINE = PALETTE.heartwood;

/** The gears come round to the same picture after a sixth of a turn of the big one: this many steps. */
export const GEAR_FRAMES = 16;
export const GEAR_REPEATS = 6;
export const GEAR_KEYS: readonly string[] = Array.from(
  { length: GEAR_FRAMES },
  (_, i) => `mill_gears_turned_${String(i)}`,
);
export const STONES_TURNING_KEY = 'millstones_turning';
export const STONE_FRAMES = 4;
/** Where the flour comes out (from the millstones' top-left), for the puffs of dust. */
export const SPOUT_AT = { x: 24, y: 36 } as const;

interface Cog {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly teeth: number;
  readonly spokes: number;
  readonly tones: Ramp;
  readonly rim: number;
}
const BIG: Cog = { x: 23, y: 24, radius: 18, teeth: 24, spokes: 6, tones: oak, rim: 4.5 };
const SMALL: Cog = { x: 51.5, y: 18, radius: 8.6, teeth: 12, spokes: 3, tones: PINE, rim: 3 };
const TOOTH = 2.6;
const HUB = { big: 4.6, small: 2.9 } as const;
/** Where the two meet, as seen from the big one's middle. */
const MEET = Math.atan2(SMALL.y - BIG.y, SMALL.x - BIG.x);

/** A wheel turned by `angle`: teeth, a rim with a band of iron pegs, spokes and a hub. */
function cog(c: PixelCanvas, wheel: Cog, angle: number, hub: number): void {
  const { x: cx, y: cy, radius, teeth, spokes, tones, rim } = wheel;
  const at = (x: number, y: number): Rgba | null => {
    const dx = x + 0.5 - cx;
    const dy = y + 0.5 - cy;
    const r = Math.hypot(dx, dy);
    if (r > radius + TOOTH) return null;
    const round = Math.atan2(dy, dx) - angle;
    if (r > radius) return Math.cos(teeth * round) > -0.05 ? PINE.highlight : null;
    if (r > radius - rim) {
      const peg = Math.cos(teeth * round) > 0.72 && Math.abs(r - radius + rim / 2) < 0.9;
      if (peg) return tones.dark;
      return r > radius - 1.2 ? tones.light : tones.base;
    }
    if (r < hub) return r < hub - 1.8 ? iron.light : iron.base;
    const slot = (Math.PI * 2) / spokes;
    const off = ((((round + slot / 2) % slot) + slot) % slot) - slot / 2;
    const across = Math.abs(Math.sin(off)) * r;
    return Math.cos(off) > 0 && across < 1.7 ? (across < 0.8 ? tones.light : tones.base) : null;
  };
  const reach = Math.ceil(radius + TOOTH) + 1;
  for (let y = Math.floor(cy - reach); y <= cy + reach; y++) {
    for (let x = Math.floor(cx - reach); x <= cx + reach; x++) {
      const colour = at(x, y);
      if (!colour) continue;
      const isLit = !at(x - 1, y) || !at(x, y - 1);
      const isShaded = !at(x + 1, y) || !at(x, y + 1);
      setPixel(c, x, y, isLit || isShaded ? rimOf(colour, isLit && !isShaded) : colour);
    }
  }
}

/** One step of the two gears: teeth in gaps where they meet, the little one twice round for the big one's once. */
function gears(step: number): PixelCanvas {
  const c = createPixelCanvas(64, 48);
  const turned = -((Math.PI * 2) / GEAR_REPEATS / GEAR_FRAMES) * step;
  const mesh = 3 * MEET - Math.PI / SMALL.teeth;
  cog(c, SMALL, mesh - turned * (BIG.teeth / SMALL.teeth), HUB.small);
  cog(c, BIG, turned, HUB.big);
  return c;
}

/** 64×48 over 4×1: the timber frame the gears hang in, dark behind them. */
function gearFrame(): PixelCanvas {
  const c = createPixelCanvas(64, 48);
  const rng = rngFor('mill gears');
  fillRect(c, 4, 4, 56, 40, INSIDE.case);
  // A brace each way behind the wheels, just seen.
  for (let i = 0; i < 36; i++) {
    fillRect(c, 6 + i, 42 - i, 3, 1, walnut.outline);
    fillRect(c, 55 - i, 42 - i, 3, 1, walnut.outline);
  }
  upright(c, 1, 2, 4, 45, walnut, rng);
  upright(c, 59, 2, 4, 45, walnut, rng);
  upright(c, 42, 27, 3, 18, walnut, rng);
  board(c, 1, 1, 62, 4, walnut, rng);
  board(c, 1, 42, 62, 4, walnut, rng);
  // Iron straps where the beams cross.
  for (const x of [1, 59]) {
    for (const y of [3, 43]) {
      fillRect(c, x, y, 4, 1, iron.light);
      setPixel(c, x + 1, y, iron.highlight);
    }
  }
  rimAround(c);
  return c;
}

const VAT = { left: 3, right: 45, top: 25, bottom: 37 } as const;
/** The runner stone: seen from a little above, lying in its vat. */
function runner(c: PixelCanvas, step: number): void {
  const [cx, cy, rx, ry] = [24, 24, 17, 4.6];
  for (let y = 18; y < 30; y++) {
    for (let x = 5; x < 43; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const r = Math.hypot(dx, dy);
      if (r > 1) continue;
      // Furrows from the eye to the edge: they show that it turns.
      const round = Math.atan2(dy, dx) - ((Math.PI * 2) / 10 / STONE_FRAMES) * step;
      const furrow = r > 0.35 && Math.cos(round * 10) > 0.55;
      const tone = r > 0.9 ? hearth.base : furrow ? hearth.base : dy < -0.2 ? hearth.highlight : hearth.light; // prettier-ignore
      setPixel(c, x, y, r < 0.24 ? INSIDE.soot : tone);
    }
  }
}

const SACK = { o: linen.outline, d: linen.dark, b: linen.base, l: linen.light, h: linen.highlight, r: FARM.tomato.base } as const; // prettier-ignore

/** 48×46 over 3×1: the vat with the stones in it, the hopper over them, the chute and a sack under it. */
function millstones(): PixelCanvas {
  const c = createPixelCanvas(48, 46);
  const rng = rngFor('millstones');
  // The stand, dark underneath.
  fillRect(c, 6, 37, 36, 7, INSIDE.case);
  for (const x of [4, 40]) upright(c, x, 36, 4, 9, walnut, rng);
  // The vat: staves with two hoops, rounding off at the sides.
  for (let x = VAT.left; x < VAT.right; x++) {
    const out = Math.abs((x + 0.5 - 24) / 21);
    const sag = Math.round((1 - Math.sqrt(1 - out * out * 0.9)) * 4);
    const tone = x % 5 === 0 ? oak.dark : x < 14 ? oak.light : x < 34 ? oak.base : oak.dark;
    fillRect(c, x, VAT.top - sag + 1, 1, VAT.bottom - VAT.top, tone);
    for (const y of [VAT.top + 3, VAT.bottom - 3]) {
      setPixel(c, x, y - sag, x < 16 ? iron.highlight : iron.light);
    }
  }
  runner(c, 0);
  // The spindle down from the beam, with its lantern gear.
  board(c, 2, 1, 44, 3, walnut, rng);
  upright(c, 22, 4, 4, 18, oak, rng);
  fillRect(c, 17, 5, 14, 1, oak.highlight);
  fillRect(c, 17, 9, 14, 1, oak.dark);
  for (let x = 18; x < 31; x += 3) fillRect(c, x, 6, 1, 3, PINE.light);
  // The hopper on its horse, heaped with grain.
  for (const x of [8, 39]) upright(c, x, 12, 2, 14, PINE, rng);
  for (let y = 12; y < 21; y++) {
    const half = 13 - Math.floor((y - 12) * 0.9);
    fillRect(c, 24 - half, y, half * 2, 1, y === 12 ? PINE.highlight : PINE.base);
    setPixel(c, 24 - half, y, PINE.light);
    setPixel(c, 23 + half, y, PINE.dark);
  }
  fillRect(c, 12, 15, 24, 1, PINE.dark);
  for (let x = 13; x < 35; x++) {
    const high = Math.round(2.4 * Math.sqrt(Math.max(0, 1 - ((x - 23.5) / 11) ** 2)));
    fillRect(c, x, 12 - high, 1, high, rng.chance(0.4) ? straw.light : straw.base);
  }
  // The chute, and the sack that fills.
  board(c, 20, 32, 8, 4, PINE, rng);
  fillRect(c, 22, 34, 4, 2, INSIDE.case);
  // prettier-ignore
  stamp(c, 18, 36, ['.hllllllbb..', 'hlddddddddb.', 'hllllllllbd.', 'hllrllrllbd.', 'hlllrrlllbd.', 'hllllllllbd.', '.lllllllbd..'], SACK);
  rimAround(c);
  return c;
}

/** The same, turning: just what moves (the stone, and the flour coming down). */
function stonesTurning(step: number): PixelCanvas {
  const still = millstones();
  const c = createPixelCanvas(48, 46);
  const stone = createPixelCanvas(48, 46);
  runner(stone, step);
  const was = createPixelCanvas(48, 46);
  runner(was, 0);
  for (let y = 0; y < 46; y++) {
    for (let x = 0; x < 48; x++) {
      // (Not over the spindle and the hopper's legs, which stand in front of it.)
      const isBare =
        x > 9 &&
        x < 39 &&
        isOpaqueAt(was, x, y) &&
        getPixel(still, x, y).join() === getPixel(was, x, y).join();
      if (isBare) setPixel(c, x, y, getPixel(stone, x, y));
    }
  }
  for (let y = 34; y < 38; y++) {
    for (let x = 23; x < 25; x++) {
      setPixel(c, x, y, (x + y + step) % 3 === 0 ? linen.base : hexToRgba('#fffdf8'));
    }
  }
  return c;
}

export function paintMillWorkSprites(): SpriteSource[] {
  return [
    { key: 'mill_gears', frames: [gearFrame()] },
    ...GEAR_KEYS.map((key, i) => ({ key, frames: [gears(i)] })),
    { key: 'millstones', frames: [millstones()] },
    {
      key: STONES_TURNING_KEY,
      frames: Array.from({ length: STONE_FRAMES }, (_, i) => stonesTurning(i)),
    },
  ];
}
