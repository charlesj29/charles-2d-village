// The windmill's four sails: a tapering stock each, a light lattice down one side of it, and cream cloth
// spread over the lattice, bellying a little in the wind. One frame per step of a quarter turn (all four
// are alike, so the frames join up all the way round), each lit from the top-left however it is turned.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import {
  WINDMILL_SAIL_FRAMES,
  WINDMILL_SAIL_REACH,
  WINDMILL_SAILS_SIZE,
} from '../core/world/windmill';
import { stamp } from './paint';
import { PALETTE } from './palette';
import { rimOf } from './timber';

/** Atlas keys of the sail frames (a quarter turn, in order). */
export const WINDMILL_SAIL_KEYS: readonly string[] = Array.from(
  { length: WINDMILL_SAIL_FRAMES },
  (_, i) => `windmill_sails_${String(i)}`,
);

const WOOD = PALETTE.dock;
const CLOTH = ['#d9c39a', '#ecdcb8', '#faf0d8', '#fffaf0'].map((c) => hexToRgba(c));
/** The red hem at the cloth's far end. */
const HEM = { dark: PALETTE.roof.dark, base: PALETTE.roof.base } as const;
const STOCK_HALF = 1.15;
const SPREAD = { from: 7, width: 7.6 } as const;
const HEM_PX = 3;
const BAR_EVERY = 5;

/** Where a pixel lies on a sail: along its stock (from the hub), across it, and how it faces the light. */
interface OnSail {
  readonly along: number;
  readonly across: number;
  readonly facing: number;
}

function onSail(dx: number, dy: number, angle: number): OnSail | null {
  for (let blade = 0; blade < 4; blade++) {
    const a = angle + (blade * Math.PI) / 2;
    const along = dx * Math.cos(a) + dy * Math.sin(a);
    const across = -dx * Math.sin(a) + dy * Math.cos(a);
    if (along < 0 || along > WINDMILL_SAIL_REACH) continue;
    // Which way "across" points on the screen: towards the top-left light, or away from it.
    const facing = Math.sin(a) * 0.6 - Math.cos(a) * 0.8;
    const spread = along >= SPREAD.from && across > 0 && across <= SPREAD.width;
    if (Math.abs(across) <= STOCK_HALF || spread) return { along, across, facing };
  }
  return null;
}

function sailColour({ along, across, facing }: OnSail): Rgba {
  if (Math.abs(across) <= STOCK_HALF) return across * facing > 0 ? WOOD.light : WOOD.base;
  const belly = (across / SPREAD.width - 0.45) * facing * 2.2;
  const inBay = (along - SPREAD.from) % BAR_EVERY;
  if (along > WINDMILL_SAIL_REACH - HEM_PX) return belly > -0.2 ? HEM.base : HEM.dark;
  const tone = 2 + belly - (inBay < 1 ? 1.3 : 0);
  return CLOTH[Math.min(3, Math.max(0, Math.round(tone)))] ?? WOOD.light;
}

/** One frame of the four sails, turned by `angle` (the hub in the middle). */
function paintSails(angle: number): PixelCanvas {
  const size = WINDMILL_SAILS_SIZE;
  const c = createPixelCanvas(size, size);
  const middle = size / 2;
  const sail = (x: number, y: number): OnSail | null =>
    onSail(x + 0.5 - middle, y + 0.5 - middle, angle);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const here = sail(x, y);
      if (!here) continue;
      const colour = sailColour(here);
      const lit = !sail(x - 1, y) || !sail(x, y - 1);
      const shaded = !sail(x + 1, y) || !sail(x, y + 1);
      setPixel(c, x, y, lit || shaded ? rimOf(colour, lit && !shaded) : colour);
    }
  }
  // The hub: a round boss with an iron cap where the four stocks cross.
  stamp(c, middle - 4, middle - 4, ['..oooo..', '.ohhllo.', 'ohlllbbo', 'ohlikbbo', 'ollkkbdo', 'olbbbbdo', '.obbddo.', '..oooo..'], {
    o: WOOD.outline,
    h: WOOD.highlight,
    l: WOOD.light,
    b: WOOD.base,
    d: WOOD.dark,
    i: PALETTE.charcoal.highlight,
    k: PALETTE.charcoal.base,
  }); // prettier-ignore
  return c;
}

export function paintSailSprites(): SpriteSource[] {
  // (Turning anticlockwise, as most mills do: each frame a step further round.)
  const step = Math.PI / 2 / WINDMILL_SAIL_FRAMES;
  return WINDMILL_SAIL_KEYS.map((key, i) => ({ key, frames: [paintSails(-step * i - 0.35)] }));
}
