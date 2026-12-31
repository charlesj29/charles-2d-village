// Roofs: every tile, slate and shake is laid on its own, catching a little more or less light than its
// neighbours, brighter up by the ridge and on the left, in shade down by the eave. The tones in between are
// mixed from the roof's own colours, and the winter snow looks for exactly these (see paintRoofSnow.ts).
import { hashString } from '@/shared/engine/random';
import { fillRect, setPixel, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import type { Ramp } from './palette';

export type RoofRamp = Pick<Ramp, 'dark' | 'base' | 'light'> & {
  readonly outline: Rgba;
  readonly highlight?: Rgba;
};

/** How a roof is laid: round-ended tiles, square slates, uneven wooden shakes, or rows of curved pantiles. */
export type RoofLay = 'round' | 'slate' | 'shake' | 'pantile';

const COURSE_PX = 5;

const mix = (a: Rgba, b: Rgba): Rgba => [
  Math.round((a[0] + b[0]) / 2),
  Math.round((a[1] + b[1]) / 2),
  Math.round((a[2] + b[2]) / 2),
  255,
];

/** A roof's tones from its deepest to its brightest. */
export function roofTones(ramp: Omit<RoofRamp, 'outline'>): readonly Rgba[] {
  const bright = ramp.highlight ?? ramp.light;
  return [
    ramp.dark,
    mix(ramp.dark, ramp.base),
    ramp.base,
    mix(ramp.base, ramp.light),
    ramp.light,
    mix(ramp.light, bright),
    bright,
  ];
}

/** A steady number from 0 to 1 for a tile. */
const chance = (course: number, tile: number, salt: number): number =>
  (hashString(`${course}:${tile}:${salt}`) % 997) / 997;

const WIDTHS: Readonly<Record<RoofLay, readonly number[]>> = {
  round: [6],
  slate: [6, 8, 7, 5, 7],
  shake: [4, 6, 3, 5, 7, 4],
  pantile: [5],
};
/** How much one tile's light differs from the next's. */
const UNEVEN: Readonly<Record<RoofLay, number>> = {
  round: 1.1,
  slate: 1.7,
  shake: 1.8,
  pantile: 0.9,
};

interface Tile {
  readonly index: number;
  /** Pixels in from its left edge, and how wide it is. */
  readonly u: number;
  readonly width: number;
}

/** Which tile of a course covers column `x`: courses are staggered (pantiles run straight down). */
function tileAt(lay: RoofLay, course: number, x: number): Tile {
  const widths = WIDTHS[lay];
  const lap = widths.reduce((sum, w) => sum + w, 0);
  const shift = lay === 'pantile' ? 0 : lay === 'round' ? (course % 2) * 3 : course * 11;
  const along = x + shift + lap * 8;
  let u = along % lap;
  for (let i = 0; i < widths.length; i++) {
    const width = widths[i] ?? lap;
    if (u < width) return { index: Math.floor(along / lap) * widths.length + i, u, width };
    u -= width;
  }
  return { index: 0, u: 0, width: lap };
}

/** The light on one pixel of a tile, as a step from its own tone; null in the gap under or beside it. */
function relief(lay: RoofLay, course: number, tile: Tile, v: number): number | null {
  const { u, width } = tile;
  const last = width - 1;
  if (lay === 'pantile') {
    if (u === last) return null;
    if (v === COURSE_PX - 1) return u === 0 || u === last - 1 ? null : -1;
    return (u === 1 ? 1 : u === 0 ? 0 : u === last - 1 ? -1 : 0) + (v === 0 ? -1 : 0);
  }
  if (v === COURSE_PX - 1) return null;
  if (lay === 'round') {
    if (v === COURSE_PX - 2 && (u === 0 || u === last)) return null;
    if (u === last) return v > 0 ? null : -1;
    return v === COURSE_PX - 2 ? 1 : v === 0 ? -1 : 0;
  }
  // Slates lie square; shakes have split, uneven ends.
  if (u === last) return v > 0 ? null : -1;
  const short = lay === 'shake' && chance(course, tile.index, 3) < 0.4;
  if (short && v === COURSE_PX - 2) return null;
  if (lay === 'shake' && u === 2 && width > 4 && v < 3) return -1; // the grain
  return v === (short ? COURSE_PX - 3 : COURSE_PX - 2) ? 1 : v === 0 ? -1 : 0;
}

export type RoofEdges = (y: number) => readonly [left: number, right: number];

/** Lays a roof between two edges per row, with its outline all round. */
export function layRoof(
  c: PixelCanvas,
  top: number,
  bottom: number,
  edges: RoofEdges,
  ramp: RoofRamp,
  lay: RoofLay = 'round',
): void {
  const tones = roofTones(ramp);
  const [footLeft, footRight] = edges(bottom);
  for (let y = top; y <= bottom; y++) {
    const [left, right] = edges(y);
    const course = Math.floor((y - top) / COURSE_PX);
    const down = (course * COURSE_PX) / Math.max(1, bottom - top);
    for (let x = left; x <= right; x++) {
      const tile = tileAt(lay, course, x);
      const across = (x - tile.u - footLeft) / Math.max(1, footRight - footLeft);
      const own =
        2.2 +
        (0.42 - down) * 2.4 +
        (0.5 - across) * 0.9 +
        (chance(course, tile.index, 1) - 0.5) * UNEVEN[lay];
      const step = relief(lay, course, tile, (y - top) % COURSE_PX);
      const tone = step === null ? 0 : Math.min(5, Math.max(1, Math.round(own) + step));
      setPixel(c, x, y, tones[tone] ?? ramp.base);
    }
    // The verge: a lit edge on the left, a shaded one on the right.
    setPixel(c, left + 1, y, tones[4] ?? ramp.light);
    setPixel(c, right - 1, y, tones[1] ?? ramp.dark);
    setPixel(c, left, y, ramp.outline);
    setPixel(c, right, y, ramp.outline);
  }
  fillRect(c, footLeft, bottom + 1, footRight - footLeft + 1, 1, ramp.outline);
  const [tl, tr] = edges(top);
  fillRect(c, tl, top - 1, tr - tl + 1, 1, ramp.outline);
}

/** The ridge: a row of capping tiles along the top (their feet on row `y`), the light on each. */
export function ridgeTiles(
  c: PixelCanvas,
  left: number,
  right: number,
  y: number,
  ramp: RoofRamp,
): void {
  const tones = roofTones(ramp);
  for (let x = left; x <= right; x++) {
    const u = (x - left) % 7;
    const seam = u === 6 && x < right - 2;
    setPixel(c, x, y - 1, seam ? (tones[2] ?? ramp.base) : (tones[u < 4 ? 6 : 5] ?? ramp.light));
    setPixel(c, x, y, seam ? ramp.dark : (tones[u < 3 ? 4 : 3] ?? ramp.base));
    setPixel(c, x, y - 2, ramp.outline);
  }
  for (const x of [left - 1, right + 1]) fillRect(c, x, y - 1, 1, 2, ramp.outline);
}

/** One face of a gable's roof seen from the front: a band of tiles following each slope. */
export function gableSlopes(
  c: PixelCanvas,
  gable: { readonly x: number; readonly top: number; readonly foot: number; readonly half: number },
  thick: number,
  ramp: RoofRamp,
  board: { readonly light: Rgba; readonly base: Rgba; readonly dark: Rgba },
): void {
  const tones = roofTones(ramp);
  const { x: cx, top, foot, half } = gable;
  const halfAt = (y: number): number => Math.round(((y - top) / (foot - top)) * half);
  for (let y = top; y <= foot; y++) {
    const w = halfAt(y);
    for (let x = cx - w; x <= cx + w; x++) {
      const inside = w - Math.abs(x - cx);
      if (inside > thick + 3) continue;
      const lit = x < cx || (x === cx && inside < 2);
      const course = Math.floor((y + inside) / 5);
      const v = (y + inside) % 5;
      const own = (lit ? 3.2 : 1.4) + (chance(course, lit ? 0 : 1, 2) - 0.5) * 1.6;
      let colour: Rgba | undefined;
      if (inside === 0) colour = ramp.outline;
      else if (inside === 1) colour = tones[lit ? 6 : 3];
      else if (inside < thick) {
        const step = v === 3 ? 1 : v === 0 ? -1 : 0;
        colour = tones[v === 4 ? 0 : Math.min(5, Math.max(1, Math.round(own) + step))];
      } else if (inside === thick) colour = ramp.outline;
      // The bargeboard under the tiles, and the shade it casts.
      else if (inside === thick + 1) colour = lit ? board.light : board.base;
      else if (inside === thick + 2) colour = lit ? board.base : board.dark;
      else colour = board.dark;
      if (colour) setPixel(c, x, y, colour);
    }
  }
  setPixel(c, cx, top - 1, ramp.outline);
}
