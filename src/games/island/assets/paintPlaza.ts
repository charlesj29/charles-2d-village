// The village plaza: a wooden bench, the market stall (`paintMarketStall.ts`) and string lights between two thin posts. The bulbs use
// the lamp-shade and flame colours, so they glow (in colour) at night.
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { paintMarketStallSprites } from './paintMarketStall';
import { PALETTE } from './palette';
import { board, rimAround } from './timber';

const O = PALETTE.wall.outline;
const WOOD = PALETTE.dock;

const rngFor = (key: string): Rng => createRng(hashString(key));

/** 32×22 over 2×1: a slatted bench on curved iron legs; the lawn shows between its slats. */
function bench(): PixelCanvas {
  const c = createPixelCanvas(32, 22);
  const rng = rngFor('bench');
  const iron = PALETTE.charcoal;
  // Iron ends: the back's uprights, the legs and their feet.
  for (const x of [3, 27]) {
    fillRect(c, x, 1, 2, 11, iron.base);
    fillRect(c, x, 1, 1, 11, iron.light);
    fillRect(c, x, 16, 2, 5, iron.base);
    fillRect(c, x, 16, 1, 5, iron.light);
    setPixel(c, x === 3 ? 2 : 29, 20, iron.base);
  }
  board(c, 1, 2, 30, 3, WOOD, rng);
  board(c, 1, 6, 30, 3, WOOD, rng);
  board(c, 1, 11, 30, 2, WOOD, rng);
  board(c, 1, 13, 30, 3, { ...WOOD, light: WOOD.base, base: WOOD.base }, rng);
  fillRect(c, 1, 13, 30, 1, WOOD.outline);
  // Bolts, and arm rests curling over the seat's ends.
  for (const x of [3, 28]) for (const y of [3, 7]) setPixel(c, x, y, iron.dark);
  rimAround(c);
  return c;
}

/** 48×40 over 3×1: two thin posts with a sagging string of coloured bulbs. */
function stringLights(): PixelCanvas {
  const c = createPixelCanvas(48, 40);
  for (const x of [2, 45]) {
    fillRect(c, x - 1, 6, 3, 34, O);
    fillRect(c, x, 7, 1, 32, PALETTE.bark.base);
  }
  const bulbs: readonly Rgba[] = [PALETTE.lampShade, PALETTE.fire.bright, PALETTE.fire.mid];
  for (let x = 3; x < 45; x++) {
    // The wire sags in the middle.
    const t = (x - 24) / 21;
    const y = Math.round(16 - 7 * t * t);
    setPixel(c, x, y, O);
    if ((x - 3) % 5 === 2) {
      const bulb = bulbs[Math.floor((x - 3) / 5) % bulbs.length] ?? PALETTE.lampShade;
      fillRect(c, x - 1, y + 1, 3, 3, O);
      setPixel(c, x, y + 2, bulb);
      setPixel(c, x, y + 3, bulb);
    }
  }
  return c;
}

export function paintPlazaSprites(): SpriteSource[] {
  return [
    { key: 'bench', frames: [bench()] },
    ...paintMarketStallSprites(),
    { key: 'string_lights', frames: [stringLights()] },
  ];
}
