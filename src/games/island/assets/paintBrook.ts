// The brook as one picture: its sandy bed with pebbles (the water over it is `render/brookShader.ts`), the
// earth of its banks under a lip of grass, stones in uneven groups, ferns and grass leaning over the water,
// and a step or two of flat stones where it tumbles. Beside the picture, what the water needs to know at each
// pixel: how far along and across the stream it is, and where there is foam. Pure.
import { createRng, hashCoords } from '@/shared/engine/random';
import { hexToRgba, setPixel, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import { isLakeSurface, TileId } from '../core/world/tiles';
import type { World } from '../core/world/world';
import {
  brookCourse,
  brookNoise,
  streamField,
  type BrookCourse,
  type StreamField,
} from './brookCourse';
import {
  paintBankStones,
  paintFerns,
  paintMidstream,
  paintRapid,
  paintTufts,
} from './brookDetails';
import { BrookPainter, NOT_WATER, SHADED, type Ground } from './brookPainter';
import { PALETTE } from './palette';

/** The picture's key in its own little atlas (`brook_`: the seasons recolour it as the brook). */
export const BROOK_COURSE_KEY = 'brook_course';
export interface BrookPicture {
  readonly canvas: PixelCanvas;
  readonly field: StreamField;
  readonly course: BrookCourse;
  /** Four numbers a pixel: along, across, half-widths from the middle, foam (0..1; + SHADED; or NOT_WATER). */
  readonly water: Float32Array;
}

const T = 16;
const EARTH = {
  wet: hexToRgba('#4e3a2c'),
  dark: hexToRgba('#6e5038'),
  base: hexToRgba('#8c6a48'),
  light: hexToRgba('#a98558'),
};
const SHORE = {
  wet: PALETTE.sand.outline,
  dark: PALETTE.sand.dark,
  base: PALETTE.sand.dark,
  light: PALETTE.sand.light,
};
const BED = {
  dark: hexToRgba('#b99a68'),
  base: hexToRgba('#d3b683'),
  light: hexToRgba('#e6cf9f'),
};
const PEBBLES = [
  PALETTE.rock.light,
  PALETTE.rock.base,
  hexToRgba('#a07c5a'),
  hexToRgba('#c8c2b0'),
] as const;
const GRASS = PALETTE.grass;
const unit = (x: number, y: number, salt: number): number => (hashCoords(x, y, salt) % 1000) / 1000;

function paintBed(p: BrookPainter): void {
  for (let y = 0; y < p.field.height; y++) {
    for (let x = 0; x < p.field.width; x++) {
      if (!p.wet(x, y)) continue;
      const patch = brookNoise(x / 5, y / 3.5, 23);
      setPixel(p.canvas, x, y, patch > 0.64 ? BED.light : patch < 0.3 ? BED.dark : BED.base);
      // The bank to the north throws its shade on the first rows of water.
      p.foam[p.index(x, y)] = !p.wet(x, y - 1) || !p.wet(x, y - 2) ? SHADED : 0;
    }
  }
  for (let y = 0; y < p.field.height; y++) {
    for (let x = 0; x < p.field.width; x++) {
      if (!p.wet(x, y) || !p.wet(x + 1, y + 1) || unit(x, y, 31) > 0.055) continue;
      const tone = PEBBLES[Math.floor(unit(x, y, 37) * PEBBLES.length)] ?? PEBBLES[0];
      setPixel(p.canvas, x, y, tone);
      if (unit(x, y, 41) < 0.6) setPixel(p.canvas, x + 1, y, tone);
      setPixel(p.canvas, x, y + 1, BED.dark);
    }
  }
}

/** How far to the first water that way (px, up to `most`); 0 for none. */
function toWater(
  p: BrookPainter,
  x: number,
  y: number,
  dx: number,
  dy: number,
  most: number,
): number {
  for (let k = 1; k <= most; k++) if (p.wet(x + dx * k, y + dy * k)) return k;
  return 0;
}

/** The colour of the bank at a dry pixel: we look down on the south bank's lip and at the north one's face. */
function bankColour(p: BrookPainter, x: number, y: number): Rgba | null {
  const sand = p.sand(x, y);
  const earth = sand ? SHORE : EARTH;
  const face = sand ? 2 : 2 + Math.round(brookNoise(x / 6, y / 9, 51) * 1.6);
  const south = toWater(p, x, y, 0, 1, face + 1);
  if (south > 0) {
    if (south > face) return sand ? SHORE.light : GRASS.dark;
    // (Grass hanging down over the earth here and there.)
    if (!sand && brookNoise(x / 3.2, y / 40, 57) > 0.68 && south > 1) return GRASS.dark;
    return south === 1 ? earth.wet : south === face && face > 2 ? earth.light : earth.dark;
  }
  const north = toWater(p, x, y, 0, -1, 2);
  if (north > 0) {
    if (north === 1) return sand ? SHORE.dark : unit(x, 0, 61) < 0.3 ? GRASS.outline : GRASS.dark;
    return sand ? null : unit(x, y, 63) < 0.55 ? GRASS.light : null;
  }
  // The side facing the light is the one on the right.
  const east = toWater(p, x, y, -1, 0, 3);
  if (east > 0)
    return east === 1 ? earth.dark : east === 2 ? earth.light : sand ? null : GRASS.dark;
  const west = toWater(p, x, y, 1, 0, 3);
  if (west > 0) return west === 1 ? earth.wet : west === 2 ? earth.dark : sand ? null : GRASS.dark;
  return null;
}

function paintBanks(p: BrookPainter): void {
  for (let y = 0; y < p.field.height; y++) {
    for (let x = 0; x < p.field.width; x++) {
      // (Out in the lake it has no banks: the beach there is the lake's own.)
      if (p.wet(x, y) || p.widths(x, y) > 3 || p.ground(x, y) === 'lake') continue;
      const colour = bankColour(p, x, y);
      if (colour) setPixel(p.canvas, x, y, colour);
    }
  }
}

/** This island's brook; null if it has none. */
export function paintBrook(
  world: Pick<World, 'width' | 'height' | 'objects' | 'terrain'>,
): BrookPicture | null {
  const course = brookCourse(world);
  if (!course) return null;
  const field = streamField(course);
  const groundAt = (x: number, y: number): Ground => {
    const id = world.terrain[Math.floor(y / T) * world.width + Math.floor(x / T)] ?? 0;
    return isLakeSurface(id) ? 'lake' : id === TileId.Sand ? 'sand' : 'grass';
  };
  const seed = hashCoords(Math.round(course.pool.x), Math.round(course.pool.y));
  const painter = new BrookPainter(field, course, createRng(seed >>> 0), groundAt);
  paintBed(painter);
  paintBanks(painter);
  paintFerns(painter);
  paintBankStones(painter);
  paintMidstream(painter);
  for (const at of course.rapids) paintRapid(painter, at);
  paintTufts(painter);
  const water = new Float32Array(field.width * field.height * 4);
  for (let i = 0; i < field.width * field.height; i++) {
    water[i * 4] = field.along[i] ?? 0;
    water[i * 4 + 1] = field.across[i] ?? 0;
    water[i * 4 + 2] = Math.min(4, field.widths[i] ?? 4);
    water[i * 4 + 3] = painter.foam[i] ?? NOT_WATER;
  }
  return { canvas: painter.canvas, field, course, water };
}
