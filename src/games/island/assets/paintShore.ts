// What the water leaves at its edges, laid over the terrain like the grass details: shells, a
// starfish and bleached driftwood on the beach; reeds on the banks of the lake and the brook
// (one clump per side the water lies on, standing against that edge); lily pads on the lake's
// open water, one of them in flower (the flowers show in summer only, see `seasonColours`).
// Each is a 16×16 overlay, transparent where the tile below should show.
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  TRANSPARENT,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillEllipse, stamp, TILE_PX } from './paint';

export type SandDetail = 'shell' | 'star' | 'drift';
export const SAND_DETAIL_VARIANTS: Readonly<Record<SandDetail, number>> = {
  shell: 3,
  star: 2,
  drift: 2,
};
/** Named like the sand tile, so the beach's winter frost reaches them too. */
export const sandDetailKey = (detail: SandDetail): string => `tile_sand_${detail}`;

/** The side of a bank tile the water lies on. */
export type WaterSide = 'n' | 'e' | 's' | 'w';
export const WATER_SIDES: readonly WaterSide[] = ['n', 'e', 's', 'w'];
export const REED_VARIANTS = 2;
export const reedsKey = (side: WaterSide): string => `reeds_${side}`;

export const LILY_PAD_KEY = 'lily_pad';
export const LILY_PAD_VARIANTS = 6;
/** The variants with a flower on their biggest pad. */
const FLOWERING_VARIANTS: readonly number[] = [0, 3];
/** The flower's own colours: the seasons without flowers turn exactly these into the pad's. */
export const LILY_FLOWER = {
  petal: hexToRgba('#fbe4ee'),
  shade: hexToRgba('#f08ab4'),
  heart: hexToRgba('#f8d838'),
} as const;

const rngFor = (key: string): Rng => createRng(hashString(key));

const SHELL = {
  o: hexToRgba('#b88e74'),
  w: hexToRgba('#fff4ec'),
  p: hexToRgba('#f4b8b0'),
  c: hexToRgba('#e8d0c0'),
} as const;
// prettier-ignore
const SHELLS: readonly (readonly string[])[] = [
  ['.www.', 'wpwpw', 'opwpo', '.ooo.'], // a scallop, ribbed pink
  ['.cc.', 'cwwo', 'cwo.', '.o..'], // a curl of a snail shell
  ['ww', 'po'], // a chip of one
];

/** Two or three small shells washed up, each with a dark grain of sand under it. */
function shells(rng: Rng): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  const count = rng.int(2, 3);
  for (let i = 0; i < count; i++) {
    const rows = SHELLS[rng.int(0, SHELLS.length - 1)] ?? SHELLS[0] ?? [];
    stamp(c, rng.int(1, 10), rng.int(1, 11), rows, SHELL);
  }
  return c;
}

const STAR = {
  o: hexToRgba('#a8482c'),
  b: hexToRgba('#e8783c'),
  l: hexToRgba('#f8a860'),
  d: hexToRgba('#fff0d0'),
} as const;
// prettier-ignore
const STARFISH = [
  '...o...',
  '..olo..',
  'oobldbo',
  '.oldlo.',
  '.olbbo.',
  'olo.olo',
  'oo...oo',
];

/** A starfish on the wet sand, and a shell or two beside it. */
function starfish(rng: Rng): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  stamp(c, rng.int(2, 7), rng.int(2, 7), STARFISH, STAR);
  stamp(c, rng.int(10, 13), rng.int(10, 13), SHELLS[2] ?? [], SHELL);
  return c;
}

const DRIFT = {
  o: hexToRgba('#6c5c4c'),
  b: hexToRgba('#a89888'),
  l: hexToRgba('#cec2b2'),
  h: hexToRgba('#ece4d8'),
} as const;
// prettier-ignore
const DRIFTWOOD = [
  [
    '..........o.',
    '.........olo',
    '.ooooooooobo',
    'ohlhhllhlbbo',
    'obbllbbbbbo.',
    '.ooooooooo..',
  ],
  [
    '.oo.......',
    'oblo......',
    '.oblooooo.',
    '.obhlhlhbo',
    '..oobbbbo.',
    '....oooo..',
  ],
];

/** A sea-bleached branch, grey and smooth, half sunk in the sand. */
function driftwood(rng: Rng, variant: number): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  const rows = DRIFTWOOD[variant % DRIFTWOOD.length] ?? [];
  stamp(c, rng.int(1, 3), rng.int(4, 8), rows, DRIFT);
  return c;
}

const REED = {
  dark: hexToRgba('#2e6a34'),
  stalk: hexToRgba('#4e9a48'),
  light: hexToRgba('#8cc866'),
  head: hexToRgba('#7a4a26'),
  headLight: hexToRgba('#a06a3a'),
} as const;

/**
 * A clump of reeds against one edge of the tile: stalks of mixed height, thick at the foot,
 * a cattail on some, a blade of leaf arching off a few. Seen from the south, so each stalk is
 * painted standing up from its foot near that edge.
 */
function reeds(side: WaterSide, rng: Rng): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  const stalks = rng.int(8, 11);
  // Feet along the water's edge, a pixel or two in from it (bunched a little towards the middle).
  const foot = (i: number): { x: number; y: number } => {
    const spread = (i + rng.range(0, 0.8)) / stalks;
    const inset = rng.int(1, 3);
    if (side === 'n' || side === 's') {
      return { x: 1 + Math.round(spread * 13), y: side === 'n' ? 7 + inset : TILE_PX - 1 - inset };
    }
    return { x: side === 'w' ? inset : TILE_PX - 1 - inset, y: 6 + Math.round(spread * 9) };
  };
  for (let i = 0; i < stalks; i++) {
    const { x, y } = foot(i);
    const height = rng.int(5, 9);
    const lean = rng.chance(0.5) ? (rng.chance(0.5) ? -1 : 1) : 0;
    for (let h = 0; h < height; h++) {
      const px = x + (h > height * 0.6 ? lean : 0);
      setPixel(c, px, y - h, h < 2 ? REED.dark : h % 3 === 2 ? REED.light : REED.stalk);
    }
    // Thick at the foot: a second, darker pixel beside it.
    setPixel(c, x + 1, y, REED.dark);
    const top = y - height;
    const tipX = x + lean;
    if (rng.chance(0.45)) {
      // A cattail: a brown head on the stalk, a spike over it.
      setPixel(c, tipX, top + 1, REED.head);
      setPixel(c, tipX, top, REED.headLight);
      setPixel(c, tipX, top - 1, REED.stalk);
    } else {
      setPixel(c, tipX, top, REED.light);
    }
    // A blade of leaf arching off low down.
    if (rng.chance(0.4)) {
      const way = rng.chance(0.5) ? -1 : 1;
      setPixel(c, x + way, y - 2, REED.stalk);
      setPixel(c, x + way * 2, y - 3, REED.light);
    }
  }
  return c;
}

const PAD = {
  outline: hexToRgba('#1e5a3a'),
  base: hexToRgba('#4a9a50'),
  light: hexToRgba('#74bc62'),
  vein: hexToRgba('#2e7442'),
} as const;

/** A round pad seen from above, a wedge cut from it towards its middle. */
function pad(c: PixelCanvas, cx: number, cy: number, r: number, notch: number): void {
  fillEllipse(c, cx, cy, r + 0.5, r * 0.8 + 0.5, PAD.outline);
  fillEllipse(c, cx, cy, r - 0.3, r * 0.8 - 0.3, PAD.base);
  fillEllipse(c, cx - 0.8, cy - 0.8, r * 0.45, r * 0.35, PAD.light);
  // The notch: clear a thin wedge from the rim to the middle.
  for (let d = 0; d <= r + 1; d++) {
    const x = Math.round(cx - 0.5 + Math.cos(notch) * d);
    const y = Math.round(cy - 0.5 + Math.sin(notch) * d * 0.8);
    setPixel(c, x, y, d < 1 ? PAD.vein : TRANSPARENT);
  }
}

/** A water lily's flower: pale petals, pink at their tips, a gold heart. */
function flower(c: PixelCanvas, x: number, y: number): void {
  stamp(c, x - 2, y - 2, ['.s.s.', 'sppps', '.php.', 'sppps', '.s.s.'], {
    p: LILY_FLOWER.petal,
    s: LILY_FLOWER.shade,
    h: LILY_FLOWER.heart,
  });
}

/**
 * One to three pads afloat wherever they drifted (kept off each other); on some variants one of
 * them flowers.
 */
function lilyPads(rng: Rng, variant: number): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  const spots: { x: number; y: number; r: number }[] = [];
  const wanted = rng.int(1, 3);
  for (let tries = 0; tries < 30 && spots.length < wanted; tries++) {
    const r = spots.length === 0 ? rng.range(3.2, 4.2) : rng.range(2.2, 3);
    const spot = { x: rng.range(r + 1, TILE_PX - r - 1), y: rng.range(r + 1, TILE_PX - r - 1), r };
    if (spots.every((o) => Math.hypot(o.x - spot.x, o.y - spot.y) > o.r + spot.r + 1.5)) {
      spots.push(spot);
    }
  }
  for (const s of spots) pad(c, s.x, s.y, s.r, rng.range(0, Math.PI * 2));
  const first = spots[0];
  if (FLOWERING_VARIANTS.includes(variant) && first) {
    flower(c, Math.round(first.x), Math.round(first.y));
  }
  return c;
}

export function paintShoreSprites(): SpriteSource[] {
  const sand = (Object.keys(SAND_DETAIL_VARIANTS) as SandDetail[]).flatMap((detail) =>
    Array.from({ length: SAND_DETAIL_VARIANTS[detail] }, (_, i) => {
      const key = `${sandDetailKey(detail)}.${String(i)}`;
      const rng = rngFor(key);
      const frame =
        detail === 'shell' ? shells(rng) : detail === 'star' ? starfish(rng) : driftwood(rng, i);
      return { key, frames: [frame] };
    }),
  );
  const reedClumps = WATER_SIDES.flatMap((side) =>
    Array.from({ length: REED_VARIANTS }, (_, i) => {
      const key = `${reedsKey(side)}.${String(i)}`;
      return { key, frames: [reeds(side, rngFor(key))] };
    }),
  );
  const lilies = Array.from({ length: LILY_PAD_VARIANTS }, (_, i) => {
    const key = `${LILY_PAD_KEY}.${String(i)}`;
    return { key, frames: [lilyPads(rngFor(key), i)] };
  });
  return [...sand, ...reedClumps, ...lilies];
}
