// The beach campfire: a ring of stones round a bed of charred logs and embers
// (32×32 over its 2×2 footprint), flames that dance in four frames (drawn on
// top while it burns), a spark, a soft warm glow for the sand round it at
// night, and the seats: a log lying on its side and an upright log stool.
// Light from the top-left, like everything else.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { createRng, hashString } from '@/shared/engine/random';
import { fillShape, insideEllipse } from './paint';
import { PALETTE } from './palette';
import { paintStone, type Lump } from './stonework';
import { rimAround } from './timber';

export const CAMPFIRE_KEY = 'campfire';
export const CAMPFIRE_FLAME_KEYS = [
  'campfire_flame_0',
  'campfire_flame_1',
  'campfire_flame_2',
  'campfire_flame_3',
] as const;
export const CAMPFIRE_SPARK_KEY = 'campfire_spark';
/** The warm glow on the ground round the fire (blended; faded in at night). */
export const CAMPFIRE_GLOW_KEY = 'glow_campfire';
/**
 * Where the flames stand on the fire sprite (sprite pixels from its top-left):
 * the middle of the fire bed, at the flames' foot.
 */
export const CAMPFIRE_FLAME_FOOT = { x: 16, y: 25 } as const;

const W = 32;
const H = 32;
/** The fire bed inside the ring. */
const BED = { cx: 16, cy: 22, rx: 9, ry: 5.5 } as const;
const RING = { rx: 11.4, ry: 6.5, stones: 11 } as const;

const ASH = { light: hexToRgba('#7a6a5e'), base: hexToRgba('#5a4a40'), dark: hexToRgba('#3a2e28') };
const CHAR = hexToRgba('#241c1a');

/** Three logs leaning in over the ashes, charred black where they meet, embers glowing between them. */
function fireBed(c: PixelCanvas): void {
  const rng = createRng(hashString('fire bed'));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!insideEllipse(x, y, BED.cx, BED.cy, BED.rx, BED.ry)) continue;
      setPixel(c, x, y, y < BED.cy - 2 ? ASH.dark : rng.chance(0.2) ? ASH.light : ASH.base);
    }
  }
  const { light, base, dark, outline, highlight } = PALETTE.bark;
  for (const [x0, y0, x1, y1] of [
    [22, 18, 15, 22],
    [9, 19, 17, 22],
    [13, 27, 16, 21],
  ] as const) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      const burnt = i / steps > 0.6;
      setPixel(c, x, y - 1, burnt ? ASH.dark : i === 0 ? highlight : light);
      setPixel(c, x, y, burnt ? CHAR : i === 0 ? PALETTE.heartwood.base : base);
      setPixel(c, x, y + 1, burnt ? CHAR : dark);
      setPixel(c, x, y + 2, outline);
    }
  }
  for (const [x, y, colour] of [
    [14, 23, PALETTE.fire.deep],
    [17, 23, PALETTE.fire.mid],
    [18, 24, PALETTE.fire.deep],
    [12, 22, PALETTE.fire.deep],
    [19, 21, PALETTE.fire.deep],
  ] as const) {
    setPixel(c, x, y, colour);
  }
}

/** The ring: round stones from the beach, each its own size, sooty on the side towards the fire. */
function fireRing(): PixelCanvas {
  const c = createPixelCanvas(W, H);
  const rng = createRng(hashString(CAMPFIRE_KEY));
  const stones: Lump[] = Array.from({ length: RING.stones }, (_, i) => {
    const angle = (i / RING.stones) * Math.PI * 2 + rng.range(-0.08, 0.08);
    const rx = rng.range(2.9, 3.5);
    return { x: BED.cx + Math.cos(angle) * RING.rx, y: BED.cy + Math.sin(angle) * RING.ry, rx, ry: rx * 0.82 }; // prettier-ignore
  }).sort((a, b) => a.y - b.y);
  const far = stones.filter((stone) => stone.y < BED.cy);
  const near = stones.filter((stone) => stone.y >= BED.cy);
  paintStone(c, far, PALETTE.rock, rng);
  fireBed(c);
  paintStone(c, near, PALETTE.rock, rng);
  rimAround(c);
  return c;
}

/** The tongues of flame per frame: how tall each stands, and which way its tip leans (px). */
const TONGUES: readonly (readonly (readonly [tall: number, lean: number])[])[] = [
  [[9, -1], [16, 1], [8, 1]],
  [[11, -1.5], [14, -1], [10, 2]],
  [[8, 0], [17, -1.5], [7, 1]],
  [[10, 1], [15, 0.5], [11, 1.5]],
]; // prettier-ignore
/** Where each tongue stands, and how wide it is at its broadest. */
const TONGUE_AT = [
  { x: 4.4, half: 2.9 },
  { x: 8, half: 4 },
  { x: 11.6, half: 2.9 },
] as const;
/** From the outside in: how much of the flame each colour fills. */
const HEARTS = [
  [PALETTE.fire.deep, 1],
  [PALETTE.fire.mid, 0.74],
  [PALETTE.fire.bright, 0.46],
  [hexToRgba('#fff3b8'), 0.22],
] as const;

/** 16×18: three tongues of flame, broad at the foot, curling to a point; the foot is the bottom row's middle. */
function flame(frame: number): PixelCanvas {
  const c = createPixelCanvas(16, 18);
  const tongues = TONGUES[frame % TONGUES.length] ?? [];
  for (const [colour, share] of HEARTS) {
    tongues.forEach(([tall, lean], i) => {
      const at = TONGUE_AT[i];
      if (!at) return;
      const height = tall * (0.35 + 0.65 * share);
      for (let up = 0; up < height; up++) {
        const rise = up / height;
        const half = at.half * share * Math.sin(Math.PI * (0.2 + 0.8 * rise) ** 0.9);
        const middle = at.x + lean * rise ** 2;
        for (let x = Math.ceil(middle - half - 0.5); x <= Math.floor(middle + half - 0.5); x++) {
          if (x >= 0 && x < 16) setPixel(c, x, 17 - up, colour);
        }
      }
    });
  }
  return c;
}

function spark(): PixelCanvas {
  const c = createPixelCanvas(2, 2);
  fillRect(c, 0, 0, 2, 2, PALETTE.fire.bright);
  return c;
}

/** A wide, soft pool of warm light: feathered towards its edge. */
function glow(): PixelCanvas {
  const width = 112;
  const height = 72;
  const c = createPixelCanvas(width, height);
  const alphas = [26, 48, 72, 96] as const;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let band = -1;
      alphas.forEach((_, i) => {
        if (insideEllipse(x, y, width / 2, height / 2, width / 2 - i * 9, height / 2 - i * 6))
          band = i;
      });
      const alpha = alphas[band];
      if (alpha !== undefined) setPixel(c, x, y, hexToRgba('#ffb45a', alpha));
    }
  }
  return c;
}

/** 32×16 over 2×1: a log lying on its side, worn smooth on top, its cut end showing its rings. */
function logBench(): PixelCanvas {
  const c = createPixelCanvas(32, 16);
  const bark = PALETTE.bark;
  const wood = PALETTE.heartwood;
  const rng = createRng(hashString('log_bench'));
  // Round: bright along the top, darker and darker underneath, with long cracks in the bark.
  const rows = [
    bark.light,
    bark.highlight,
    bark.light,
    bark.light,
    bark.base,
    bark.base,
    bark.base,
    bark.dark,
    bark.dark,
  ];
  rows.forEach((tone, row) => {
    const inset = row === 0 || row === rows.length - 1 ? 1 : 0;
    fillRect(c, 3 + inset, 4 + row, 26 - inset, 1, tone);
    if (row < 3) return;
    for (let x = 4 + rng.int(0, 5); x < 24; x += rng.int(6, 10)) {
      fillRect(c, x, 4 + row, rng.int(2, 4), 1, row > 6 ? bark.outline : bark.dark);
    }
  });
  // A stub of a branch, a little moss, and the cut end.
  fillRect(c, 10, 2, 2, 3, bark.base);
  setPixel(c, 10, 2, wood.base);
  for (const x of [18, 19, 20, 22]) setPixel(c, x, 4, PALETTE.moss.base);
  setPixel(c, 19, 5, PALETTE.moss.light);
  fillShape(c, (x, y) => insideEllipse(x, y, 27.5, 8.5, 2.8, 4.7), wood.base, bark.dark);
  fillShape(c, (x, y) => insideEllipse(x, y, 27.5, 8.5, 1.4, 2.6), wood.light, wood.dark);
  // Small stones keep it from rolling.
  for (const x of [6, 21]) {
    fillRect(c, x, 13, 3, 1, PALETTE.rock.light);
    fillRect(c, x, 14, 3, 1, PALETTE.rock.dark);
  }
  rimAround(c);
  return c;
}

/** 16×16 over 1×1: a short upright log to sit on, its top showing the rings. */
function logStool(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const bark = PALETTE.bark;
  const wood = PALETTE.heartwood;
  for (let y = 6; y <= 14; y++) {
    for (let x = 3; x <= 12; x++) {
      const lit = x < 6 ? bark.light : x < 9 ? bark.base : bark.dark;
      const crack = (x * 5) % 3 === 0 && y > 8 && (y + x) % 7 !== 0;
      setPixel(c, x, y, crack ? bark.dark : lit);
    }
  }
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 5.8, 5.2, 3), wood.base, bark.highlight);
  fillShape(c, (x, y) => insideEllipse(x, y, 7.8, 5.7, 3, 1.6), wood.light, wood.dark);
  setPixel(c, 7, 5, wood.dark);
  setPixel(c, 5, 4, wood.highlight);
  rimAround(c);
  return c;
}

export function paintCampfireSprites(): SpriteSource[] {
  return [
    { key: CAMPFIRE_KEY, frames: [fireRing()] },
    ...CAMPFIRE_FLAME_KEYS.map((key, i) => ({ key, frames: [flame(i)] })),
    { key: CAMPFIRE_SPARK_KEY, frames: [spark()] },
    { key: CAMPFIRE_GLOW_KEY, frames: [glow()] },
    { key: 'log_bench', frames: [logBench()] },
    { key: 'log_stool', frames: [logStool()] },
  ];
}
