// Snow on the roofs in winter: for each building, an overlay the size of its sprite with snow
// exactly where its roof is, and a few icicles under the eaves. The roof is found from the
// building's roof colours: the connected patches of them that reach up into the top half of the
// sprite (a door or a flower box that happens to share a colour is a patch of its own lower
// down, so it stays bare). The roof's outlines stay uncovered, so its shape still shows. Drawn
// blended over the building and faded in with winter (`render/WorldObjects`).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  getPixel,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { PALETTE, type Ramp } from './palette';
import { roofTones } from './roofing';

/** Atlas key of a building's roof-snow overlay. */
export const roofSnowKey = (spriteKey: string): string => `${spriteKey}_snow`;

/** The woodcutter's dark cedar shakes (painted in paintWoodcutter.ts). */
const SHAKES = {
  dark: hexToRgba('#4a3020'),
  base: hexToRgba('#6a4630'),
  light: hexToRgba('#8a6040'),
  highlight: hexToRgba('#8a6040'),
};

type RoofRamp = Pick<Ramp, 'dark' | 'base' | 'light' | 'highlight'>;

/** Each building and the colours of its roof. */
export const ROOF_RAMPS: Readonly<Record<string, readonly RoofRamp[]>> = {
  cabin: [PALETTE.roof],
  house_stone: [PALETTE.slate],
  house_log: [PALETTE.moss],
  house_thatch: [PALETTE.thatch],
  house_bakery: [PALETTE.terracotta],
  farmhouse: [PALETTE.charcoal],
  post_office: [PALETTE.roof],
  studio: [PALETTE.dock],
  // (with its cushions of moss)
  woodcutter_cabin: [SHAKES, PALETTE.moss],
  chicken_coop: [PALETTE.roof],
  // (with its cushions of moss)
  shelter_front: [PALETTE.weathered, PALETTE.moss],
  // (its dome; the tower's red bands are a shade apart)
  lighthouse: [PALETTE.roof],
  // (its thatched cap)
  windmill: [PALETTE.thatch],
  tea_house: [PALETTE.jade],
  inn: [PALETTE.plum],
};

/** A roof patch counts if it reaches this far down from the top at most (share of the height)... */
const ROOF_REACH = 0.55;
/** ...and has at least this many pixels. */
const ROOF_MIN_PIXELS = 12;

const SNOW = {
  light: hexToRgba('#ffffff'),
  base: hexToRgba('#eef3fa'),
  dark: hexToRgba('#cfdbea'),
  icicle: hexToRgba('#e4f2ff'),
  icicleTip: hexToRgba('#c4dcf2'),
} as const;

type Role = 'light' | 'base' | 'dark';

const same = (a: Rgba, b: Rgba): boolean =>
  a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];

function roleOf(colour: Rgba, ramps: readonly RoofRamp[]): Role | null {
  if (colour[3] === 0) return null;
  for (const ramp of ramps) {
    // (The tones between them too: see roofTones, from the deepest to the brightest.)
    const tone = roofTones(ramp).findIndex((own) => same(colour, own));
    if (tone >= 0) return tone > 3 ? 'light' : tone > 0 ? 'base' : 'dark';
  }
  return null;
}

/** Which pixels of the sprite are its roof, and what part of the roof (lit, plain, shaded). */
export function roofPixels(canvas: PixelCanvas, ramps: readonly RoofRamp[]): Map<number, Role> {
  const { width, height } = canvas;
  const roles = new Map<number, Role>();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const role = roleOf(getPixel(canvas, x, y), ramps);
      if (role) roles.set(y * width + x, role);
    }
  }
  const roof = new Map<number, Role>();
  const seen = new Set<number>();
  for (const start of roles.keys()) {
    if (seen.has(start)) continue;
    // One connected patch of roof colours.
    const patch: number[] = [];
    const queue = [start];
    seen.add(start);
    let top = height;
    while (queue.length > 0) {
      const i = queue.pop() ?? 0;
      patch.push(i);
      const x = i % width;
      const y = Math.floor(i / width);
      top = Math.min(top, y);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const n = ny * width + nx;
        if (!seen.has(n) && roles.has(n)) {
          seen.add(n);
          queue.push(n);
        }
      }
    }
    if (top >= height * ROOF_REACH || patch.length < ROOF_MIN_PIXELS) continue;
    for (const i of patch) roof.set(i, roles.get(i) ?? 'base');
  }
  return roof;
}

/** The overlay: snow on the roof, icicles hanging under its edges here and there. */
export function roofSnow(canvas: PixelCanvas, ramps: readonly RoofRamp[]): PixelCanvas {
  const { width, height } = canvas;
  const out = createPixelCanvas(width, height);
  const roof = roofPixels(canvas, ramps);
  const opaque = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < width && y < height && getPixel(canvas, x, y)[3] > 0;
  for (const [i, role] of roof) {
    const x = i % width;
    const y = Math.floor(i / width);
    setPixel(out, x, y, SNOW[role]);
    // An icicle below the eave: the roof's edge (the next pixel down is not roof), then a wall.
    const edge = !roof.has(i + width) && opaque(x, y + 1);
    if (!edge || x % 4 !== 1) continue;
    for (const [dy, colour, every] of [
      [2, SNOW.icicle, 4],
      [3, SNOW.icicleTip, 8],
    ] as const) {
      const below = y + dy;
      if (x % every === 1 && opaque(x, below) && !roof.has(below * width + x)) {
        setPixel(out, x, below, colour);
      }
    }
  }
  return out;
}

/** A `<key>_snow` overlay for each building (every frame, the same size). */
export function paintRoofSnow(sources: readonly SpriteSource[]): SpriteSource[] {
  return sources.flatMap((source) => {
    const ramps = ROOF_RAMPS[source.key];
    if (!ramps || source.frames.length === 0) return [];
    return [{ key: roofSnowKey(source.key), frames: source.frames.map((f) => roofSnow(f, ramps)) }];
  });
}
