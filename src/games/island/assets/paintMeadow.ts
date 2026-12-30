// The flower meadows' plants, a set for each season: poppies and daisies in spring, lavender and
// buttercups in summer, golden grass and rusty asters in autumn, frosted stems and seed heads
// in winter, each with tall grass to grow among. Small clumps on a clear ground, rooted at the
// bottom edge (the breeze leans their tops, see `render/meadowMaterial.ts`).
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { SEASONS, type Season } from '../core/systems/seasons';

/** A drift's main flower, a second one among it, and the grass between. */
export const MEADOW_PLANTS = ['main', 'second', 'grass'] as const;
export type MeadowPlant = (typeof MEADOW_PLANTS)[number];
export const MEADOW_VARIANTS = 3;
export const MEADOW_SPRITE = { width: 12, height: 18 } as const;

export const meadowKey = (season: Season, plant: MeadowPlant, variant: number): string =>
  `meadow_${season}_${plant}.${String(variant)}`;

const c = hexToRgba;
const { width: WIDTH, height: HEIGHT } = MEADOW_SPRITE;
const GROUND_Y = HEIGHT - 1;

interface Stem {
  readonly dark: Rgba;
  readonly light: Rgba;
}
const FRESH: Stem = { dark: c('#2f7d33'), light: c('#5fae46') };
const SAGE: Stem = { dark: c('#3f7a4c'), light: c('#74a866') };
const STRAW: Stem = { dark: c('#a8762c'), light: c('#d9a944') };
const FROST: Stem = { dark: c('#8d8f9c'), light: c('#c3ccda') };

/** A stem from the ground up to `top`, leaning over by `lean` px at the top; where its tip is. */
function stem(
  canvas: PixelCanvas,
  x: number,
  top: number,
  lean: number,
  { dark, light }: Stem,
): { x: number; y: number } {
  const tall = GROUND_Y - top;
  let at = x;
  for (let y = GROUND_Y; y >= top; y--) {
    const up = tall > 0 ? (GROUND_Y - y) / tall : 1;
    at = x + Math.round(lean * up * up);
    setPixel(canvas, at, y, up < 0.45 ? dark : light);
  }
  return { x: at, y: top };
}

/** Stems spread over the clump, the tallest in the middle; `head` finishes each at its tip. */
function clump(
  rng: Rng,
  stems: number,
  tall: { readonly min: number; readonly max: number },
  colours: Stem,
  head: (canvas: PixelCanvas, x: number, y: number, index: number) => void,
): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, HEIGHT);
  const step = (WIDTH - 5) / Math.max(1, stems - 1);
  const spots = Array.from({ length: stems }, (_, i) => {
    const x = Math.round(2 + i * step + rng.range(-0.6, 0.6));
    const middle = 1 - Math.abs(x - WIDTH / 2) / (WIDTH / 2);
    const height = tall.min + (tall.max - tall.min) * (0.35 * rng.next() + 0.65 * middle);
    return { x, top: GROUND_Y - Math.round(height), lean: rng.int(-1, 1) };
  });
  // (The taller ones behind.)
  spots.sort((a, b) => a.top - b.top);
  spots.forEach(({ x, top, lean }, i) => {
    const tip = stem(canvas, x, top, lean, colours);
    head(canvas, tip.x, tip.y, i);
  });
  return canvas;
}

/** Blades of grass, each bending its own way. */
function blades(
  rng: Rng,
  count: number,
  tall: { min: number; max: number },
  tones: Stem,
  tip: Rgba,
) {
  return clump(rng, count, tall, tones, (canvas, x, y) => setPixel(canvas, x, y, tip));
}

const POPPY = { light: c('#ff7a5c'), base: c('#e8402f'), dark: c('#a8231f'), heart: c('#3a1a1e') };
function poppy(canvas: PixelCanvas, x: number, y: number, index: number): void {
  if (index % 4 === 3) {
    // (One still in bud.)
    setPixel(canvas, x, y, POPPY.base);
    setPixel(canvas, x, y + 1, FRESH.dark);
    return;
  }
  setPixel(canvas, x - 1, y - 1, POPPY.light);
  setPixel(canvas, x, y - 1, POPPY.light);
  setPixel(canvas, x + 1, y - 1, POPPY.base);
  setPixel(canvas, x - 1, y, POPPY.base);
  setPixel(canvas, x, y, POPPY.heart);
  setPixel(canvas, x + 1, y, POPPY.base);
  setPixel(canvas, x - 1, y + 1, POPPY.dark);
  setPixel(canvas, x, y + 1, POPPY.dark);
}

/** A flat, open flower: petals round a heart. */
function open(petal: Rgba, shade: Rgba, heart: Rgba) {
  return (canvas: PixelCanvas, x: number, y: number): void => {
    setPixel(canvas, x, y - 1, petal);
    setPixel(canvas, x - 1, y, petal);
    setPixel(canvas, x + 1, y, petal);
    setPixel(canvas, x, y + 1, shade);
    setPixel(canvas, x, y, heart);
  };
}

const LAVENDER = { tip: c('#cdb4f6'), light: c('#a884e8'), base: c('#8460cc'), dark: c('#5f429c') };
/** A spike of lavender: little whorls down the top of the stem. */
function lavender(canvas: PixelCanvas, x: number, y: number): void {
  setPixel(canvas, x, y - 1, LAVENDER.tip);
  for (let down = 0; down < 6; down++) {
    setPixel(canvas, x, y + down, down < 2 ? LAVENDER.light : LAVENDER.base);
    if (down % 2 === 1) {
      setPixel(canvas, x - 1, y + down, LAVENDER.light);
      setPixel(canvas, x + 1, y + down, LAVENDER.dark);
    }
  }
}

const EAR = { light: c('#f8dc86'), base: c('#e6b84e'), dark: c('#b9822f') };
/** A feathery ear of grass, nodding over. */
function ear(canvas: PixelCanvas, x: number, y: number, index: number): void {
  const side = index % 2 === 0 ? 1 : -1;
  setPixel(canvas, x + side, y - 1, EAR.light);
  setPixel(canvas, x, y - 1, EAR.light);
  setPixel(canvas, x + side * 2, y, EAR.base);
  setPixel(canvas, x, y, EAR.base);
  setPixel(canvas, x, y + 1, EAR.dark);
  setPixel(canvas, x + side, y + 1, EAR.base);
  setPixel(canvas, x, y + 2, EAR.dark);
}

const SNOW = { bright: c('#ffffff'), soft: c('#dce8f6'), shade: c('#aebfd8') };
/** Bent under a little snow. */
function frosted(canvas: PixelCanvas, x: number, y: number, index: number): void {
  setPixel(canvas, x, y, SNOW.bright);
  setPixel(canvas, x + (index % 2 === 0 ? 1 : -1), y + 1, SNOW.soft);
  setPixel(canvas, x, y + 1, SNOW.shade);
}
const DRY: Stem = { dark: c('#9a8c90'), light: c('#b8a49c') };
const SEED = { light: c('#b98f6c'), dark: c('#86634e') };
/** A dry seed head, small and round, with a dab of snow on some. */
function seedHead(canvas: PixelCanvas, x: number, y: number, index: number): void {
  const side = index % 2 === 0 ? 1 : -1;
  setPixel(canvas, x, y - 1, index % 3 === 0 ? SNOW.bright : SEED.light);
  setPixel(canvas, x, y, SEED.light);
  setPixel(canvas, x + side, y, SEED.dark);
  setPixel(canvas, x, y + 1, SEED.dark);
}

type Painter = (rng: Rng) => PixelCanvas;
const PLANTS: Readonly<Record<Season, Readonly<Record<MeadowPlant, Painter>>>> = {
  spring: {
    main: (rng) => clump(rng, 4, { min: 5, max: 12 }, FRESH, poppy),
    second: (rng) =>
      clump(rng, 4, { min: 4, max: 9 }, FRESH, open(c('#ffffff'), c('#cfd8ea'), c('#f8c838'))),
    grass: (rng) => blades(rng, 6, { min: 4, max: 10 }, FRESH, c('#9ede68')),
  },
  summer: {
    main: (rng) => clump(rng, 5, { min: 8, max: 14 }, SAGE, lavender),
    second: (rng) =>
      clump(rng, 4, { min: 4, max: 9 }, SAGE, open(c('#ffe66a'), c('#dba82c'), c('#f0a828'))),
    grass: (rng) => blades(rng, 6, { min: 5, max: 11 }, SAGE, c('#a8d878')),
  },
  autumn: {
    main: (rng) => clump(rng, 5, { min: 7, max: 14 }, STRAW, ear),
    second: (rng) =>
      clump(rng, 4, { min: 4, max: 9 }, STRAW, open(c('#ee7a3a'), c('#b0442a'), c('#6a2c1e'))),
    grass: (rng) => blades(rng, 6, { min: 5, max: 11 }, STRAW, c('#f4cf6c')),
  },
  winter: {
    main: (rng) => clump(rng, 5, { min: 5, max: 11 }, FROST, frosted),
    second: (rng) => clump(rng, 4, { min: 4, max: 10 }, DRY, seedHead),
    grass: (rng) => blades(rng, 5, { min: 3, max: 7 }, FROST, SNOW.bright),
  },
};

export function paintMeadowSprites(): SpriteSource[] {
  return SEASONS.flatMap((season) =>
    MEADOW_PLANTS.flatMap((plant) =>
      Array.from({ length: MEADOW_VARIANTS }, (_, variant) => {
        const key = meadowKey(season, plant, variant);
        return { key, frames: [PLANTS[season][plant](createRng(hashString(key)))] };
      }),
    ),
  );
}
