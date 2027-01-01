// The forest floor's plants, a set for each season: ferns (curled up in spring, bronze in autumn,
// frosted in winter), mushrooms (most of all in autumn, red with white spots) and woodland flowers
// (bluebells, foxgloves, then red berries). Small clumps on a clear ground, rooted at the bottom edge
// like the meadows' (the breeze leans their tops, see `render/meadowMaterial.ts`).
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
import { stamp } from './paint';
import { mirrored } from './paintStreamParts';

export const WOODLAND_PLANTS = ['fern', 'mushroom', 'flower'] as const;
export type WoodlandPlant = (typeof WOODLAND_PLANTS)[number];
export const WOODLAND_VARIANTS = 3;
export const WOODLAND_SPRITE = { width: 18, height: 16 } as const;

export const woodlandKey = (season: Season, plant: WoodlandPlant, variant: number): string =>
  `woodland_${season}_${plant}.${String(variant)}`;

const c = hexToRgba;
const { width: WIDTH, height: HEIGHT } = WOODLAND_SPRITE;
const GROUND_Y = HEIGHT - 1;
const MIDDLE = WIDTH / 2;

interface Leaf {
  readonly dark: Rgba;
  readonly base: Rgba;
  readonly light: Rgba;
  readonly tip: Rgba;
}
const FERN: Readonly<Record<Season, Leaf>> = {
  spring: { dark: c('#2f7a36'), base: c('#4fa33f'), light: c('#7cc653'), tip: c('#b4e678') },
  summer: { dark: c('#1f5c3a'), base: c('#2f7f45'), light: c('#4fa352'), tip: c('#86c968') },
  autumn: { dark: c('#7a4420'), base: c('#a8632a'), light: c('#cf8b3a'), tip: c('#ecbc62') },
  winter: { dark: c('#4b6a62'), base: c('#6f9084'), light: c('#bcd0d6'), tip: c('#ffffff') },
};
const STEM = { dark: c('#2b6a38'), light: c('#4f9a48') };
const TWIG = { dark: c('#5a4038'), light: c('#7d5d4c') };

/** Airy clumps, seen from a little above: fronds arching out from the middle, their tips drooping. */
// prettier-ignore
const FERN_CLUMPS = [
  [
    '......h...h......',
    '..hh..lh.hl..hh..',
    '.hllh.lh.hl.hllh.',
    'hl.blh.lhl.hlb.lh',
    'l.b.blh.l.hlb.b.l',
    '...b.blhlhlb.b...',
    '.hhlb.blblb.blhh.',
    'hllbblb.b.blbbllh',
    'l.b.bdbbdbbdb.b.l',
    '...d.dbdddbd.d...',
    '......dd.dd......',
  ],
  [
    '....h......h.....',
    '...hl..h..hl.hh..',
    '.h.lh.hl.hl.hllh.',
    'hlh.lhl.hl.hlb.lh',
    'l.lb.lhhl.hlb.b.l',
    'b..bb.lhlhlb.....',
    '.hhllbblblb.hhh..',
    'hl.bblbbbdblbbllh',
    '..b.b.dbddbb.b..l',
    '.....d.dddd.d....',
  ],
] as const;
/** Smaller, its fronds weighed down. */
const FERN_IN_SNOW = [
  '.....h...hh....',
  '..hh.lh.hl..hh.',
  '.hllh.lhl.hlllh',
  'hl.blhlblhlb..l',
  'l.b.bblblbb.b..',
  '...d.bdbdbd.d..',
  '.....dd.dd.....',
];

function fern(rng: Rng, season: Season, variant: number): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, HEIGHT);
  const leaf = FERN[season];
  const rows = season === 'winter' ? FERN_IN_SNOW : (FERN_CLUMPS[variant % 2] ?? FERN_CLUMPS[0]);
  const left = Math.round((WIDTH - (rows[0]?.length ?? 0)) / 2);
  const colours = { h: leaf.tip, l: leaf.light, b: leaf.base, d: leaf.dark };
  stamp(canvas, left, HEIGHT - rows.length, rows, colours);
  if (season === 'spring') curled(canvas, rng.int(0, 1) === 0 ? 2 : 14, leaf);
  return variant === 2 ? mirrored(canvas) : canvas;
}

/** A young frond, still rolled up at the top. */
function curled(canvas: PixelCanvas, x: number, leaf: Leaf): void {
  for (let y = GROUND_Y; y > GROUND_Y - 8; y--) setPixel(canvas, x, y, leaf.light);
  setPixel(canvas, x + 1, GROUND_Y - 8, leaf.tip);
  setPixel(canvas, x + 2, GROUND_Y - 7, leaf.tip);
  setPixel(canvas, x + 1, GROUND_Y - 6, leaf.base);
}

interface Cap {
  readonly outline: Rgba;
  readonly dark: Rgba;
  readonly base: Rgba;
  readonly light: Rgba;
  readonly spot: Rgba | null;
}
const RED: Cap = {
  outline: c('#7d1f24'),
  dark: c('#b02c2c'),
  base: c('#dc4636'),
  light: c('#f57a58'),
  spot: c('#fff6e6'),
};
const BROWN: Cap = {
  outline: c('#5d3a26'),
  dark: c('#8a5734'),
  base: c('#b57a48'),
  light: c('#dba66c'),
  spot: null,
};
const SNOWY: Cap = {
  outline: c('#6a4a3a'),
  dark: c('#a9bcd4'),
  base: c('#e3edf8'),
  light: c('#ffffff'),
  spot: null,
};
const STALK = { light: c('#fbf0da'), shade: c('#d8c3a0') };

/** A plump mushroom: a round cap, `half` px either side of a short stalk. */
function mushroom(canvas: PixelCanvas, x: number, foot: number, half: number, cap: Cap): void {
  const stalk = half > 2 ? 4 : 3;
  for (let up = 0; up < stalk; up++) {
    setPixel(canvas, x - 1, foot - up, STALK.light);
    setPixel(canvas, x, foot - up, STALK.light);
    setPixel(canvas, x + 1, foot - up, STALK.shade);
  }
  const rows = half > 2 ? [half, half, half - 1, half - 2] : [half, half, half - 1];
  rows.forEach((wide, row) => {
    for (let dx = -wide; dx <= wide; dx++) {
      const edge = Math.abs(dx) === wide || row === rows.length - 1;
      const inside =
        dx > wide * 0.45 || row === 0 ? cap.dark : dx < 0 && row >= 1 ? cap.light : cap.base;
      const y = foot - stalk - row;
      setPixel(canvas, x + dx, y, edge && row !== rows.length - 1 ? cap.outline : inside);
    }
  });
  if (!cap.spot) return;
  setPixel(canvas, x - 1, foot - stalk - 2, cap.spot);
  setPixel(canvas, x + 1, foot - stalk - 1, cap.spot);
  if (half > 2) setPixel(canvas, x + 1, foot - stalk - 3, cap.spot);
}

function mushrooms(rng: Rng, season: Season, variant: number): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, HEIGHT);
  const red = season === 'autumn' ? variant !== 1 : variant === 2;
  const cap = season === 'winter' ? SNOWY : red ? RED : BROWN;
  const side = variant % 2 === 0 ? 1 : -1;
  mushroom(canvas, MIDDLE - side, GROUND_Y - 1, 3, cap);
  mushroom(canvas, MIDDLE + 5 * side, GROUND_Y, 2, cap);
  if (season === 'autumn') mushroom(canvas, MIDDLE - 6 * side, GROUND_Y - rng.int(0, 1), 2, cap);
  return canvas;
}

/** Broad leaves round a stem's foot. */
function leaves(canvas: PixelCanvas, x: number): void {
  for (const side of [-1, 1]) {
    setPixel(canvas, x + side, GROUND_Y, STEM.dark);
    setPixel(canvas, x + side, GROUND_Y - 1, STEM.light);
    setPixel(canvas, x + side * 2, GROUND_Y - 1, STEM.dark);
    setPixel(canvas, x + side * 2, GROUND_Y - 2, STEM.light);
  }
}

const BLUEBELL = { light: c('#a3b2ff'), base: c('#6f7df0'), dark: c('#4a50b8') };
/** Bells hanging off one side of a nodding stem. */
function bluebell(canvas: PixelCanvas, x: number, top: number, side: number): void {
  for (let y = GROUND_Y; y >= top; y--)
    setPixel(canvas, x, y, y > GROUND_Y - 4 ? STEM.dark : STEM.light);
  setPixel(canvas, x + side, top - 1, STEM.light);
  for (let bell = 0; bell < 3; bell++) {
    const [bx, by] = [x + side * (2 - (bell > 1 ? 1 : 0)), top + bell * 2];
    setPixel(canvas, bx, by, BLUEBELL.base);
    setPixel(canvas, bx, by + 1, BLUEBELL.light);
    setPixel(canvas, bx + side, by + 1, BLUEBELL.base);
    if (bell < 2) setPixel(canvas, bx - side, by, BLUEBELL.dark);
  }
  leaves(canvas, x);
}

const FOXGLOVE = { light: c('#ffc4e2'), base: c('#e884ba'), dark: c('#b4528c') };
/** A tall spire, its bells smaller towards the top. */
function foxglove(canvas: PixelCanvas, x: number, top: number): void {
  for (let y = GROUND_Y; y >= top; y--)
    setPixel(canvas, x, y, y > GROUND_Y - 4 ? STEM.dark : STEM.light);
  for (let y = top; y < GROUND_Y - 4; y++) {
    const low = y - top > 3;
    setPixel(canvas, x, y, y === top ? FOXGLOVE.light : FOXGLOVE.base);
    if (y === top) continue;
    setPixel(canvas, x - 1, y, y % 2 === 0 ? FOXGLOVE.light : FOXGLOVE.base);
    setPixel(canvas, x + 1, y, FOXGLOVE.dark);
    if (low && y % 2 === 0) setPixel(canvas, x - 2, y, FOXGLOVE.light);
  }
  leaves(canvas, x);
}

const BERRY = { light: c('#ff8a70'), base: c('#d8342f'), dark: c('#8f1f2a') };
/** A little twig with red berries (and, in winter, snow on it). */
function berryTwig(canvas: PixelCanvas, rng: Rng, snowy: boolean): void {
  for (const side of [-1, 1, 0]) {
    const tall = 8 + rng.int(0, 2) + (side === 0 ? 2 : 0);
    for (let up = 0; up < tall; up++) {
      const x = MIDDLE + Math.round((side * up) / 2);
      setPixel(canvas, x, GROUND_Y - up, up < 4 ? TWIG.dark : TWIG.light);
      if (up < 4 || up % 3 !== 1) continue;
      const out = side === 0 ? (up % 2 === 0 ? 1 : -1) : side;
      setPixel(canvas, x + out, GROUND_Y - up, BERRY.base);
      setPixel(canvas, x + out, GROUND_Y - up - 1, snowy ? c('#ffffff') : BERRY.light);
      setPixel(canvas, x + out * 2, GROUND_Y - up, BERRY.dark);
    }
  }
}

function flowers(rng: Rng, season: Season, variant: number): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, HEIGHT);
  if (season === 'autumn' || season === 'winter') {
    berryTwig(canvas, rng, season === 'winter');
    return canvas;
  }
  if (season === 'spring') {
    [4, 9, 13].forEach((x) => {
      bluebell(canvas, x, GROUND_Y - 9 + rng.int(0, 3), variant % 2 === 0 ? 1 : -1);
    });
    return canvas;
  }
  for (const [x, top] of [
    [5, 6],
    [12, 4],
    [9, 1],
  ] as const) {
    foxglove(canvas, x + rng.int(-1, 1), top + rng.int(0, 2));
  }
  return canvas;
}

const PAINT: Readonly<
  Record<WoodlandPlant, (rng: Rng, season: Season, variant: number) => PixelCanvas>
> = { fern, mushroom: mushrooms, flower: flowers };

export function paintWoodlandSprites(): SpriteSource[] {
  return SEASONS.flatMap((season) =>
    WOODLAND_PLANTS.flatMap((plant) =>
      Array.from({ length: WOODLAND_VARIANTS }, (_, variant) => {
        const key = woodlandKey(season, plant, variant);
        return { key, frames: [PAINT[plant](createRng(hashString(key)), season, variant)] };
      }),
    ),
  );
}
