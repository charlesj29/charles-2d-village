// The pasture's fittings: an open-fronted field shelter, two tiles deep (a back wall of weathered boards
// with a hay rack, a floor deep in straw, and a mossy shake roof on two braced posts), where the animals
// come in the rain and sleep at night, and a long trough hewn from one stone (32×16 over 2×1). Light from
// the top-left, like everything else.
import type { Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  getPixel,
  isOpaqueAt,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { insideEllipse } from './paint';
import { PALETTE } from './palette';
import { layRoof, ridgeTiles } from './roofing';
import { rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

export const FIELD_SHELTER_KEY = 'field_shelter';
/** Its straw floor, and its roof on the front posts (the animals stand in between). */
export const SHELTER_FLOOR_KEY = 'shelter_floor';
export const SHELTER_FRONT_KEY = 'shelter_front';
export const PASTURE_TROUGH_KEY = 'pasture_trough';
/** Fresh hay heaped over the rack (drawn on the shelter while there is some). */
export const FRESH_HAY_KEY = 'fresh_hay';

const WOOD = PALETTE.dock;
const HAY = PALETTE.thatch;

/** One straw lying (or poking out) at a slant. */
function straw(
  c: PixelCanvas,
  x: number,
  y: number,
  length: number,
  slant: number,
  rng: Rng,
): void {
  const colour = rng.pick([HAY.base, HAY.light, HAY.light, HAY.highlight]);
  for (let i = 0; i < length; i++) {
    const at = [x + i, y + Math.round(i * slant)] as const;
    if (at[0] >= 0 && at[1] >= 0 && at[0] < c.width && at[1] < c.height) setPixel(c, ...at, colour);
  }
}

/** The back wall with the hay rack (48×34 over 3×1; the roof in front hides its top 20 rows). */
function fieldShelter(): PixelCanvas {
  const c = createPixelCanvas(48, 34);
  const rng = rngFor('shelter wall');
  const shaded = {
    ...WOOD,
    light: WOOD.base,
    base: WOOD.dark,
    dark: PALETTE.bark.dark,
    highlight: WOOD.base,
  };
  fillRect(c, 0, 0, 48, 34, WOOD.outline);
  for (let x = 1; x < 47;) {
    const width = Math.min(rng.int(4, 6), 47 - x);
    upright(c, x, 1, width, 32, shaded, rng);
    fillRect(c, x + width - 1, 1, 1, 32, WOOD.outline);
    x += width;
  }
  // The roof's shade along the top of what shows.
  for (let x = 1; x < 47; x++) {
    for (const [y, share] of [
      [21, 0.6],
      [22, 0.74],
      [23, 0.88],
    ] as const) {
      const [r, g, b] = getPixel(c, x, y);
      setPixel(c, x, y, [Math.round(r * share), Math.round(g * share), Math.round(b * share), 255]);
    }
  }
  // Hay in the rack: a heap of straws, some hanging out between the slats and below.
  fillRect(c, 6, 18, 36, 9, HAY.dark);
  for (let i = 0; i < 95; i++)
    straw(c, rng.int(5, 39), rng.int(18, 26), rng.int(2, 4), rng.range(-1, 1), rng);
  for (let x = 7; x < 42; x += rng.int(3, 6)) fillRect(c, x, 28, 1, rng.int(1, 3), HAY.light);
  board(c, 4, 17, 40, 2, WOOD, rng);
  for (let x = 7; x < 42; x += 6) {
    fillRect(c, x, 19, 1, 8, WOOD.light);
    fillRect(c, x + 1, 19, 1, 8, WOOD.dark);
  }
  board(c, 4, 26, 40, 2, WOOD, rng);
  return c;
}

/** The floor the animals stand on: trodden earth deep in straw, shaded at the back (52×16). */
function shelterFloor(): PixelCanvas {
  const c = createPixelCanvas(52, 16);
  const rng = rngFor('shelter floor');
  for (let x = 0; x < 52; x++) {
    // (Trodden out unevenly in front, and rounded off at the corners.)
    const corner = Math.max(0, 3 - Math.min(x, 51 - x));
    const foot = 14 - corner - (rng.chance(0.35) ? 1 : 0);
    fillRect(c, x, 0, 1, foot, x % 7 === 3 ? WOOD.dark : WOOD.base);
    fillRect(c, x, 0, 1, 4, WOOD.dark);
  }
  for (let i = 0; i < 85; i++) {
    const y = rng.int(1, 13);
    const x = rng.int(1, 47);
    const colour =
      y < 4 ? HAY.dark : rng.pick([HAY.dark, HAY.base, HAY.base, HAY.light, HAY.highlight]);
    const rise = rng.pick([0, 0, 1, -1]);
    const length = rng.int(3, 5);
    for (let n = 0; n < length && x + n < 52; n++) {
      setPixel(c, x + n, Math.max(0, y + (n > length / 2 ? rise : 0)), colour);
    }
  }
  return c;
}

/** The roof on its two front posts (56×50): drawn in front of whoever stands under it. */
function shelterFront(): PixelCanvas {
  const c = createPixelCanvas(56, 50);
  const rng = rngFor('shelter front');
  // The posts on their stone feet, each with a brace up to the beam.
  for (const [x, inwards] of [
    [1, 1],
    [52, -1],
  ] as const) {
    upright(c, x, 20, 3, 28, WOOD, rng);
    const from = x === 1 ? 4 : 51;
    for (let i = 0; i < 5; i++) {
      fillRect(c, from + i * inwards, 27 - i, 1, 2, WOOD.light);
      setPixel(c, from + i * inwards, 29 - i, WOOD.outline);
    }
  }
  board(c, 1, 20, 54, 3, WOOD, rng);
  rimAround(c);
  for (const x of [0, 51]) {
    fillRect(c, x, 46, 5, 4, PALETTE.rock.outline);
    fillRect(c, x, 46, 4, 3, PALETTE.rock.base);
    fillRect(c, x, 46, 3, 1, PALETTE.rock.light);
  }
  for (const x of [2, 53]) setPixel(c, x, 21, WOOD.outline); // pegs in the beam
  // The roof: split shakes, moss creeping up from the eaves on the shaded side.
  layRoof(c, 3, 18, (y) => [Math.max(0, 5 - Math.ceil((y - 2) / 2)), 55 - Math.max(0, 5 - Math.ceil((y - 2) / 2))], PALETTE.weathered, 'shake'); // prettier-ignore
  ridgeTiles(c, 5, 50, 3, PALETTE.weathered);
  for (const [mx, my, rx, ry] of [
    [45, 17, 7, 4],
    [10, 6, 5, 2.4],
    [30, 18, 4, 2],
  ] as const) {
    for (let y = 4; y <= 18; y++) {
      for (let x = 2; x < 54; x++) {
        const ragged = ((x * 7 + y * 3) % 5) * 0.08;
        if (!insideEllipse(x, y, mx, my, rx * (1 - ragged), ry * (1 - ragged))) continue;
        const { dark, base, light, highlight } = PALETTE.moss;
        setPixel(c, x, y, y > my + ry * 0.5 ? dark : (x * 3 + y * 5) % 7 === 0 ? highlight : x < mx ? light : base); // prettier-ignore
      }
    }
  }
  // Straw poking out under the eaves, from the loft.
  for (const x of [9, 11, 14, 38, 40, 43]) fillRect(c, x, 20, 1, rng.int(2, 4), rng.pick([HAY.light, HAY.highlight, HAY.base])); // prettier-ignore
  return c;
}

/** The trough: one long stone hollowed out, brim-full, moss at its foot. */
function pastureTrough(): PixelCanvas {
  const c = createPixelCanvas(32, 16);
  const stone = PALETTE.rock;
  const water = PALETTE.lakeShallow;
  const block = (x: number, y: number): boolean =>
    y >= 3 && y <= 14 && Math.abs((x - 15.5) / 15) ** 4 + Math.abs((y - 8.5) / 6.4) ** 4 <= 1;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 32; x++) {
      if (!block(x, y)) continue;
      const rim = y < 10;
      setPixel(c, x, y, rim ? (y < 5 || x < 5 ? stone.highlight : stone.light) : x > 25 ? stone.dark : stone.base); // prettier-ignore
      if (!rim && (x * 5 + y * 3) % 11 === 0) setPixel(c, x, y, stone.dark);
      if (Math.abs((x - 15.5) / 12) ** 4 + Math.abs((y - 6.6) / 2.9) ** 4 > 1) continue;
      setPixel(c, x, y, y < 5 ? water.dark : y > 7 ? water.light : water.base);
    }
  }
  fillRect(c, 7, 6, 5, 1, water.highlight);
  fillRect(c, 17, 7, 3, 1, water.highlight);
  for (const [x, y] of [[5, 13], [6, 12], [7, 13], [21, 13], [22, 13], [23, 12]] as const) setPixel(c, x, y, PALETTE.moss.light); // prettier-ignore
  for (const [x, y] of [
    [12, 10],
    [13, 11],
    [13, 12],
  ] as const)
    setPixel(c, x, y, stone.dark);
  rimAround(c);
  return c;
}

/** Hay forked up in a soft heap, straws sticking out all over it. */
function freshHay(): PixelCanvas {
  const c = createPixelCanvas(38, 10);
  const rng = rngFor('fresh hay');
  const heap = (x: number, y: number): boolean =>
    [[8, 8, 6], [19, 9, 8], [30, 8, 6]].some(([cx = 0, rx = 1, ry = 1]) => insideEllipse(x, y, cx, 10, rx, ry)); // prettier-ignore
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 38; x++) if (heap(x, y)) setPixel(c, x, y, y > 7 ? HAY.dark : HAY.base);
  }
  for (let i = 0; i < 90; i++) {
    const x = rng.int(1, 34);
    const y = rng.int(2, 9);
    if (isOpaqueAt(c, x, y)) straw(c, x, y, rng.int(2, 4), rng.range(-1, 0.6), rng);
  }
  return c;
}

export function paintPastureSprites(): SpriteSource[] {
  return [
    { key: FIELD_SHELTER_KEY, frames: [fieldShelter()] },
    { key: SHELTER_FLOOR_KEY, frames: [shelterFloor()] },
    { key: SHELTER_FRONT_KEY, frames: [shelterFront()] },
    { key: PASTURE_TROUGH_KEY, frames: [pastureTrough()] },
    { key: FRESH_HAY_KEY, frames: [freshHay()] },
  ];
}
