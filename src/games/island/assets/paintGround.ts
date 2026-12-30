// Little things on the ground, laid over the terrain tiles: the trodden line down the
// middle of a path (one piece per direction it leads, joined at the middle), clover
// patches, wildflower specks and dry spots in the grass. Each is a 16×16 overlay,
// transparent where the tile below should show.
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { TILE_PX } from './paint';
import { PALETTE } from './palette';

/** The ways a path can lead from a tile. */
export const PATH_ARMS = ['n', 'e', 's', 'w'] as const;
export type PathArm = (typeof PATH_ARMS)[number];
export const pathWearKey = (arm: PathArm): string => `path_wear_${arm}`;
export const PATH_WEAR_CENTRE = 'path_wear_c';
/** Grass details, a few variants of each (`key.N`, like the tiles). */
export const GRASS_DETAIL_VARIANTS = { clover: 3, bloom: 3, dry: 2 } as const;
export type GrassDetail = keyof typeof GRASS_DETAIL_VARIANTS;
export const grassDetailKey = (detail: GrassDetail): string => `tile_grass_${detail}`;

const rngFor = (key: string): Rng => createRng(hashString(key));
/** The trodden band: this many pixels wide, centred on the tile. */
const BAND = { from: 6, to: 9 } as const;

/** Speckles packed earth into the band, from the middle of the tile out to one edge. */
function wear(arm: PathArm | null): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  const rng = rngFor(`path_wear_${arm ?? 'c'}`);
  const { dark, light, outline } = PALETTE.path;
  const mid = TILE_PX / 2;
  const inArm = (x: number, y: number): boolean => {
    const across = arm === 'e' || arm === 'w' ? y : x;
    const along = arm === 'e' || arm === 'w' ? x : y;
    if (across < BAND.from || across > BAND.to) return false;
    if (arm === null) return along >= BAND.from && along <= BAND.to;
    return arm === 'n' || arm === 'w' ? along <= mid : along >= mid - 1;
  };
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      if (!inArm(x, y)) continue;
      const roll = rng.next();
      // Packed earth: darker, with ruts at the band's two edges.
      const edge =
        (arm === 'e' || arm === 'w' ? y : x) === BAND.from ||
        (arm === 'e' || arm === 'w' ? y : x) === BAND.to;
      if (roll < (edge ? 0.55 : 0.32)) setPixel(c, x, y, dark);
      else if (roll < (edge ? 0.6 : 0.4)) setPixel(c, x, y, light);
    }
  }
  // Now and then a pebble kicked to the side of the line.
  if (arm && rng.chance(0.5)) {
    const side = rng.chance(0.5) ? BAND.from - 2 : BAND.to + 2;
    const along = rng.int(2, 12);
    const [x, y] = arm === 'e' || arm === 'w' ? [along, side] : [side, along];
    setPixel(c, x, y, light);
    setPixel(c, x, y + 1, outline);
  }
  return c;
}

/** A few three-leaf clover clumps, bright against the grass. */
function clover(rng: Rng): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  const { dark, light, highlight } = PALETTE.grass;
  const clumps = rng.int(3, 5);
  for (let i = 0; i < clumps; i++) {
    const x = rng.int(1, 13);
    const y = rng.int(1, 13);
    for (const [dx, dy] of [
      [0, 0],
      [2, 0],
      [1, -1],
    ] as const) {
      setPixel(c, x + dx, y + dy, light);
    }
    setPixel(c, x + 1, y, highlight);
    setPixel(c, x + 1, y + 1, dark);
  }
  return c;
}

const BLOOMS: readonly Rgba[] = [
  hexToRgba('#fafafa'),
  hexToRgba('#f8d838'),
  hexToRgba('#f59ab8'),
  hexToRgba('#b8a8f0'),
];

/** Tiny wildflowers: a coloured dot on a short dark stem, scattered. */
function bloom(rng: Rng): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  const colour = BLOOMS[rng.int(0, BLOOMS.length - 1)] ?? BLOOMS[0];
  const flowers = rng.int(4, 6);
  for (let i = 0; i < flowers; i++) {
    const x = rng.int(1, 14);
    const y = rng.int(1, 13);
    if (colour) setPixel(c, x, y, colour);
    setPixel(c, x, y + 1, PALETTE.grass.dark);
  }
  return c;
}

/** A dry, sun-worn spot: dithered pale green-gold, thinning out at its edge. */
function dry(rng: Rng): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  const pale = hexToRgba('#a8c05a');
  const straw = hexToRgba('#c8c070');
  const cx = rng.range(6, 10);
  const cy = rng.range(6, 10);
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      const d = Math.hypot((x - cx) / 6, (y - cy) / 4.5);
      if (d > 1) continue;
      const dither = (x + y * 2) % 3 === 0;
      if (d < 0.55 ? (x + y) % 2 === 0 : dither)
        setPixel(c, x, y, d < 0.35 && dither ? straw : pale);
    }
  }
  return c;
}

const DETAIL_PAINTERS: Readonly<Record<GrassDetail, (rng: Rng) => PixelCanvas>> = {
  clover,
  bloom,
  dry,
};

export function paintGroundSprites(): SpriteSource[] {
  const details = (Object.keys(GRASS_DETAIL_VARIANTS) as GrassDetail[]).flatMap((detail) =>
    Array.from({ length: GRASS_DETAIL_VARIANTS[detail] }, (_, i) => {
      const key = `${grassDetailKey(detail)}.${String(i)}`;
      return { key, frames: [DETAIL_PAINTERS[detail](rngFor(key))] };
    }),
  );
  return [
    ...PATH_ARMS.map((arm) => ({ key: pathWearKey(arm), frames: [wear(arm)] })),
    { key: PATH_WEAR_CENTRE, frames: [wear(null)] },
    ...details,
  ];
}

/** Soft pools of warm light on the ground at night (drawn blended, faded as a whole). */
export const LIGHT_POOL_KEYS = {
  lamp: 'glow_lamp_pool',
  window: 'glow_window_pool',
  pathLantern: 'glow_path_pool',
} as const;

/** Rings of warm light, strongest in the middle, the edge dithered away. */
function pool(width: number, height: number, alphas: readonly number[]): PixelCanvas {
  const c = createPixelCanvas(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const d = Math.hypot(
        (x + 0.5 - width / 2) / (width / 2),
        (y + 0.5 - height / 2) / (height / 2),
      );
      if (d >= 1) continue;
      const ring = Math.min(alphas.length - 1, Math.floor((1 - d) * alphas.length));
      // The outer ring thins out in a dither, so the pool has no hard edge.
      if (ring === 0 && (x + y) % 2 === 1) continue;
      const alpha = alphas[ring];
      if (alpha !== undefined) setPixel(c, x, y, hexToRgba('#ffc874', alpha));
    }
  }
  return c;
}

export function paintLightPoolSprites(): SpriteSource[] {
  return [
    { key: LIGHT_POOL_KEYS.lamp, frames: [pool(56, 30, [26, 44, 62, 78])] },
    { key: LIGHT_POOL_KEYS.pathLantern, frames: [pool(38, 20, [24, 42, 62])] },
    { key: LIGHT_POOL_KEYS.window, frames: [pool(72, 24, [20, 34, 48])] },
  ];
}
