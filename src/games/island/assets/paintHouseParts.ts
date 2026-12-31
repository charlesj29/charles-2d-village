// Building parts shared by the houses and the studio: log and plaster walls, windows, rafters and the soft
// outline that goes round a finished house. (Roofs: roofing.ts; stone, brick and chimneys: masonry.ts.)
// Light comes from the top-left. Window glass glows at night (paintLights), so it is always painted in
// exactly its own colour.
import {
  fillRect,
  getPixel,
  hexToRgba,
  isOpaqueAt,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { curtainsIn, tones, type Tones } from './paintHouseTouches';
import { PALETTE } from './palette';
import { rngFor } from './roomTones';
import { rimOf } from './timber';

export const O = PALETTE.wall.outline;
const C = PALETTE.cottage;

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

const width = (b: Box): number => b.right - b.left + 1;
const height = (b: Box): number => b.bottom - b.top + 1;

const LOG = {
  light: hexToRgba('#b98450'),
  lit: hexToRgba('#a06f40'),
  base: hexToRgba('#8a5c34'),
  shade: hexToRgba('#6e4627'),
  seam: hexToRgba('#40260f'),
};
const LOG_PX = 5;

/** Round logs one on another: grain and knots along them, their cut ends stacked at the corners. */
export function logWall(c: PixelCanvas, b: Box, name = 'logs'): void {
  const rng = rngFor(`${name} ${b.left} ${b.top}`);
  const across = [LOG.light, LOG.lit, LOG.base, LOG.shade, LOG.seam];
  for (let y = b.top; y <= b.bottom; y++) {
    fillRect(c, b.left, y, width(b), 1, across[(y - b.top) % LOG_PX] ?? LOG.base);
  }
  for (let y = b.top; y <= b.bottom; y += LOG_PX) {
    for (let x = b.left + rng.int(5, 9); x < b.right - 6; x += rng.int(7, 14)) {
      const row = y + rng.int(1, 2);
      if (row <= b.bottom) fillRect(c, x, row, rng.int(3, 6), 1, LOG.shade);
      if (rng.chance(0.35)) setPixel(c, x + 2, y, LOG.lit);
      if (rng.chance(0.18) && y + 2 <= b.bottom) {
        fillRect(c, x + 7, y + 1, 2, 2, LOG.shade); // a knot
        setPixel(c, x + 7, y + 1, LOG.seam);
      }
    }
    // The cut ends: rings of pale wood, notched one over the other.
    const wood = PALETTE.heartwood;
    for (const x of [b.left, b.right - 3]) {
      for (let dy = 0; dy < LOG_PX - 1; dy++) {
        if (y + dy > b.bottom) break;
        const edge = dy === 0 || dy === LOG_PX - 2;
        fillRect(c, x, y + dy, 4, 1, edge ? LOG.shade : wood.dark);
        if (edge) fillRect(c, x + 1, y + dy, 2, 1, dy === 0 ? wood.base : wood.dark);
        else {
          setPixel(c, x + 1, y + dy, dy === 1 ? wood.light : wood.base);
          setPixel(c, x + 2, y + dy, wood.base);
        }
      }
    }
  }
}

const mix = (a: Rgba, b: Rgba, t: number): Rgba => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
  255,
];

/** A plastered wall in one colour: soft patches where the trowel went, a hairline crack or two. */
export function paintedWall(c: PixelCanvas, b: Box, base: Rgba, fleck: Rgba): void {
  const rng = rngFor(`plaster ${b.left} ${b.top} ${base.join()}`);
  const lit = mix(base, fleck, 0.5);
  const worn = mix(base, hexToRgba('#9a6a48'), 0.13);
  fillRect(c, b.left, b.top, width(b), height(b), base);
  for (let n = Math.round((width(b) * height(b)) / 70); n > 0; n--) {
    const x = rng.int(b.left, b.right - 2);
    const y = rng.int(b.top, b.bottom - 1);
    const long = Math.min(rng.int(3, 7), b.right - x + 1);
    const tone = rng.chance(0.6) ? lit : worn;
    fillRect(c, x, y, long, 1, tone);
    if (long > 4) fillRect(c, x + 1, y + 1, long - 3, 1, tone);
  }
}

/** Outline on the left and right edges of a wall. */
export function wallEdges(c: PixelCanvas, b: Box): void {
  fillRect(c, b.left - 1, b.top, 1, height(b), O);
  fillRect(c, b.right + 1, b.top, 1, height(b), O);
}

/** The ends of the rafters, peeping out under an eave whose underside is row `y`. */
export function rafterEnds(c: PixelCanvas, left: number, right: number, y: number): void {
  for (let x = left + 3; x < right - 2; x += 8) {
    fillRect(c, x, y, 3, 2, C.beam);
    fillRect(c, x, y + 1, 3, 1, C.beamDark);
    setPixel(c, x + 2, y, C.beamDark);
  }
}

const FRAME = tones('#e6bd84', '#b98450', '#7c5230');

export interface WindowLook {
  readonly shutters?: boolean | Tones;
  readonly flowers?: boolean;
  readonly curtains?: Pick<Tones, 'base' | 'dark'>;
  readonly frame?: Tones;
}

const SHUTTER: Tones = { light: C.shutterLight, base: C.shutter, dark: C.shutterDark };

/** A pair of slatted shutters, folded back either side of a window. */
function shuttersAt(
  c: PixelCanvas,
  left: number,
  top: number,
  w: number,
  h: number,
  look: Tones,
): void {
  for (const x of [left - 5, left + w + 1]) {
    fillRect(c, x, top - 1, 4, h + 2, look.base);
    fillRect(c, x, top - 1, 4, 1, look.light);
    fillRect(c, x, top - 1, 1, h + 2, look.light);
    fillRect(c, x + 3, top, 1, h + 1, look.dark);
    for (let y = top + 1; y < top + h; y += 2) fillRect(c, x + 1, y, 2, 1, look.dark);
    fillRect(c, x, top + h, 4, 1, look.dark);
  }
}

const LEAF = PALETTE.oak;
const BLOOMS = [PALETTE.flowers.red, PALETTE.flowers.yellow, PALETTE.flowers.white] as const;

/** A flower box brimming over, `w` wide, its board's top row at `y`. */
export function flowerBox(c: PixelCanvas, left: number, y: number, w: number): void {
  fillRect(c, left, y, w, 3, C.box);
  fillRect(c, left, y, w, 1, PALETTE.heartwood.dark);
  fillRect(c, left, y + 2, w, 1, C.boxDark);
  for (let i = 0; i < w; i++) {
    const x = left + i;
    setPixel(c, x, y - 1, i % 3 === 1 ? LEAF.light : LEAF.base);
    if (i % 4 !== 3) setPixel(c, x, y - 2, i % 4 === 0 ? LEAF.dark : LEAF.base);
    if (i % 5 === 2) fillRect(c, x, y, 1, i % 2 === 0 ? 2 : 1, LEAF.base); // trailing over the edge
  }
  for (let i = 0, n = 0; i < w - 1; i += 3, n++) {
    const bloom = BLOOMS[n % BLOOMS.length] ?? BLOOMS[0];
    const dy = n % 2 === 0 ? 2 : 1;
    setPixel(c, left + i, y - dy, bloom.petal);
    setPixel(c, left + i + 1, y - dy, bloom.petal);
    setPixel(c, left + i + 1, y - dy + 1, bloom.shade);
  }
}

/** The light across a pane: a slanting glint near its top-left corner. */
export function glint(c: PixelCanvas, x: number, y: number): void {
  for (const [dx, dy] of [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [0, 2],
  ] as const) {
    setPixel(c, x + dx, y + dy, PALETTE.cabin.shine);
  }
}

/** A glazed window in a wooden frame with a cross; optional shutters, curtains and flower box. */
export function windowAt(
  c: PixelCanvas,
  left: number,
  top: number,
  size: number,
  options: WindowLook = {},
  tall = size,
): void {
  const frame = options.frame ?? FRAME;
  fillRect(c, left - 1, top - 1, size + 2, tall + 2, O);
  fillRect(c, left, top, size, tall, PALETTE.cabin.glass);
  const middle = left + Math.floor(size / 2);
  if (size > 7) glint(c, left + 2, top + 1);
  else for (const dx of [2, 4]) setPixel(c, left + dx, top + 1, PALETTE.cabin.shine); // a tiny pane
  if (options.curtains) curtainsIn(c, left, top, size, tall, options.curtains);
  fillRect(c, left, top + Math.floor(tall / 2), size, 1, frame.base);
  fillRect(c, middle, top, 1, tall, frame.base);
  setPixel(c, middle, top + Math.floor(tall / 2), frame.light);
  // The lintel over it, and (without a flower box) the sill under it.
  fillRect(c, left - 2, top - 2, size + 4, 2, frame.dark);
  fillRect(c, left - 2, top - 2, size + 4, 1, frame.light);
  if (options.shutters) {
    shuttersAt(c, left, top, size, tall, options.shutters === true ? SHUTTER : options.shutters);
  }
  if (options.flowers) flowerBox(c, left - 2, top + tall + 1, size + 4);
  else {
    fillRect(c, left - 2, top + tall, size + 4, 1, frame.light);
    fillRect(c, left - 2, top + tall + 1, size + 4, 1, frame.dark);
  }
}

/** A round window (porthole style) centred on (cx, cy), in a turned wooden ring. */
export function roundWindow(c: PixelCanvas, cx: number, cy: number, r: number): void {
  for (let y = -r - 1; y <= r + 1; y++) {
    for (let x = -r - 1; x <= r + 1; x++) {
      const d = Math.hypot(x, y);
      if (d > r + 1.2) continue;
      const ring = x + y < -r * 0.6 ? FRAME.light : x + y > r * 0.6 ? FRAME.dark : FRAME.base;
      setPixel(c, cx + x, cy + y, d > r + 0.4 ? O : d > r - 0.6 ? ring : PALETTE.cabin.glass);
    }
  }
  glint(c, cx - r + 2, cy - r + 2);
  fillRect(c, cx - r + 1, cy, r * 2 - 1, 1, FRAME.base);
  fillRect(c, cx, cy - r + 1, 1, r * 2 - 1, FRAME.base);
}

const DARK_ENOUGH = 250;

/**
 * Softens the hard dark line round a finished house: along its silhouette the outline becomes a deep
 * shade of whatever it goes round (lighter where the light falls), like the trees' and the villagers'.
 */
export function softenEdge(c: PixelCanvas): void {
  const solid = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < c.width && y < c.height && isOpaqueAt(c, x, y);
  const outside = (x: number, y: number): boolean =>
    solid(x, y) && !(solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1));
  const softer: [x: number, y: number, colour: Rgba][] = [];
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const [r, g, b] = getPixel(c, x, y);
      if (!outside(x, y) || r + g + b > DARK_ENOUGH) continue;
      // Look inwards: down and right from a lit edge, up and left from a shaded one.
      for (const [dx, dy, lit] of [
        [0, 1, true],
        [1, 0, true],
        [-1, 0, false],
        [0, -1, false],
        [1, 1, true],
        [-1, 1, true],
      ] as const) {
        if (!solid(x + dx, y + dy) || outside(x + dx, y + dy)) continue;
        softer.push([x, y, rimOf(getPixel(c, x + dx, y + dy), lit)]);
        break;
      }
    }
  }
  for (const [x, y, colour] of softer) setPixel(c, x, y, colour);
}
