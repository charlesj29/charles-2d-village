// The village well (32×36 over a 2×1 footprint).
import { createRng, hashString } from '@/shared/engine/random';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillEllipse } from './paint';
import { PALETTE } from './palette';
import { rimAround, upright } from './timber';

/** The well's shingled roof: its eaves' width, and rows (all in the part snow settles on). */
const WELL_ROOF = { width: 30, rows: 8 } as const;

function wellRoof(canvas: PixelCanvas): void {
  const { outline, dark, base, light, highlight } = PALETTE.roof;
  for (let row = 0; row < WELL_ROOF.rows; row++) {
    const inset = Math.max(0, 7 - row);
    const course = Math.floor(row / 2);
    for (let x = 1 + inset; x < 1 + WELL_ROOF.width - inset; x++) {
      const across = x / 32;
      const lip = row % 2 === 1;
      const gap = (x + (course % 2) * 2) % 4 === 0;
      const lit = across < 0.4 ? light : across < 0.72 ? base : dark;
      setPixel(
        canvas,
        x,
        row,
        lip ? (gap ? outline : across < 0.72 ? base : dark) : gap ? dark : lit,
      );
    }
  }
  fillRect(canvas, 8, 0, 16, 1, highlight); // the ridge
  fillRect(canvas, 2, WELL_ROOF.rows, 28, 1, outline);
}

/** A round stone well with a shingled roof, a rope and a bucket. */
export function paintWell(): PixelCanvas {
  const canvas = createPixelCanvas(32, 36);
  const { stone, stoneLight, stoneDark } = PALETTE.cottage;
  const wood = PALETTE.bark;
  const rng = createRng(hashString('well'));
  // The drum: rounded stones in courses, the wall curving away into shade on the right.
  for (let y = 24; y < 35; y++) {
    const inset = y === 34 ? 1 : 0;
    for (let x = 3 + inset; x < 29 - inset; x++) setPixel(canvas, x, y, stoneDark);
  }
  for (let course = 0; course < 3; course++) {
    const y = 26 + course * 3;
    for (let x = 3 - (course % 2) * 2; x < 29; x += 5) {
      const wide = 4;
      for (let dx = 0; dx < wide; dx++) {
        const at = x + dx;
        if (at < 3 || at > 28) continue;
        const shade = at > 22;
        setPixel(canvas, at, y, shade ? stone : stoneLight);
        setPixel(canvas, at, y + 1, shade && dx > 1 ? stoneDark : stone);
      }
    }
  }
  // Moss at its foot and in a joint or two.
  for (const [x, y] of [
    [4, 33],
    [5, 33],
    [6, 34],
    [5, 32],
    [13, 34],
    [14, 34],
    [23, 33],
    [24, 34],
    [9, 28],
  ] as const) {
    setPixel(canvas, x, y, rng.chance(0.4) ? PALETTE.moss.light : PALETTE.moss.base);
  }
  // The rim: a ring of flat stones round dark water that catches the sky.
  fillEllipse(canvas, 16, 24, 14, 3.4, stoneDark);
  fillEllipse(canvas, 16, 23.4, 14, 3, stoneLight);
  for (const [x, y] of [
    [7, 21],
    [12, 20],
    [19, 20],
    [25, 21],
    [5, 24],
    [10, 25],
    [16, 26],
    [22, 25],
    [27, 24],
  ] as const) {
    setPixel(canvas, x, y, stone);
  }
  fillEllipse(canvas, 16, 23.6, 10, 1.9, PALETTE.lakeWater.outline);
  fillRect(canvas, 9, 24, 13, 1, PALETTE.lakeWater.dark);
  fillRect(canvas, 11, 24, 4, 1, PALETTE.lakeWater.light);
  // Posts with braces, the roller with its crank, rope and bucket.
  for (const x of [4, 25]) upright(canvas, x, 7, 3, 17, wood, rng);
  for (let i = 0; i < 3; i++) {
    setPixel(canvas, 7 + i, 11 - i, wood.base);
    setPixel(canvas, 24 - i, 11 - i, wood.dark);
  }
  fillRect(canvas, 7, 12, 18, 1, wood.light);
  fillRect(canvas, 7, 13, 18, 1, wood.dark);
  fillRect(canvas, 14, 12, 4, 2, PALETTE.fence.base);
  fillRect(canvas, 14, 13, 4, 1, PALETTE.fence.dark);
  fillRect(canvas, 28, 12, 2, 1, PALETTE.rock.dark);
  fillRect(canvas, 29, 12, 1, 4, PALETTE.rock.dark);
  fillRect(canvas, 16, 14, 1, 3, PALETTE.fence.base);
  fillRect(canvas, 14, 17, 5, 1, PALETTE.rock.light);
  upright(canvas, 14, 18, 5, 4, PALETTE.dock, rng);
  fillRect(canvas, 14, 20, 5, 1, PALETTE.rock.base);
  rimAround(canvas);
  wellRoof(canvas);
  return canvas;
}
