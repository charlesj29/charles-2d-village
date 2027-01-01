// Clipped box hedges, knee high: a soft leafy top in the light and a shaded face below it. Each tile's
// piece runs on into the hedges beside it (`hedgeKey`), so a row of them is one hedge. They stay green
// all year; winter lays snow along the top (`paintObjectSnow`).
import { hashCoords } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  isOpaqueAt,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { TILE_PX } from './paint';
import { PALETTE } from './palette';

/** Which sides have more hedge. */
export interface HedgeSides {
  readonly n: boolean;
  readonly e: boolean;
  readonly s: boolean;
  readonly w: boolean;
}

export const hedgeKey = ({ n, e, s, w }: HedgeSides): string =>
  `hedge_${n ? 'n' : ''}${e ? 'e' : ''}${s ? 's' : ''}${w ? 'w' : ''}`;

/** The sprite rises this far above its tile; the clipped top is this far off the ground. */
const ABOVE_PX = 8;
export const HEDGE_HEIGHT_PX = 6;
/** Clear of the tile's edges where it ends. */
const INSET = { side: 2, top: 3, foot: 2 } as const;
/** How much its corners round off. */
const ROUND_PX = 2;
/** The top's tones are never the face's, so the snow finds it. */
export const HEDGE_TOP = PALETTE.leafy;
/** Under a tuft on the top: barely darker. */
const SOFT_SHADE = hexToRgba('#3a8446');
const FACE = {
  outline: hexToRgba('#1f4a33'),
  dark: hexToRgba('#2a6140'),
  base: hexToRgba('#337347'),
  light: hexToRgba('#40864c'),
};
/** The rows its top lies in, for the snow. */
export const HEDGE_TOP_ROWS = { from: 0, to: ABOVE_PX + TILE_PX } as const;
/** Leaves come in little tufts on a loose grid, here and there left out, so no pattern shows. */
const TUFT = { width: 5, height: 4 } as const;
const TUFTS_OUT_OF_10 = 6;

/** Where in its tuft of leaves a pixel is: the lit tip, the shade under it, or plain leaves. */
function leafAt(x: number, y: number): 'tip' | 'shade' | 'leaf' {
  const row = Math.floor(y / TUFT.height);
  const along = x + (row % 2) * 2 + TUFT.width;
  const column = Math.floor(along / TUFT.width);
  const roll = hashCoords(column, row, 5);
  if (roll % 10 >= TUFTS_OUT_OF_10) return 'leaf';
  const dx = (along % TUFT.width) - ((roll >>> 4) % 3);
  const dy = (y % TUFT.height) - ((roll >>> 7) % 2);
  if ((dy === 0 && (dx === 0 || dx === 1)) || (dy === 1 && dx === 0)) return 'tip';
  return dy === 1 && (dx === 1 || dx === 2) ? 'shade' : 'leaf';
}

function hedge(sides: HedgeSides, rows: number): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, rows);
  const left = sides.w ? -1 : INSET.side;
  const right = sides.e ? TILE_PX : TILE_PX - 1 - INSET.side;
  const lift = ABOVE_PX - HEDGE_HEIGHT_PX;
  const top = sides.n ? -1 : lift + INSET.top;
  const foot = sides.s ? lift + TILE_PX : lift + TILE_PX - 1 - INSET.foot;
  const onTop = (x: number, y: number): boolean => {
    if (x < left || x > right || y < top || y > foot) return false;
    // (A corner is round only where neither way goes on.)
    const fromSide = Math.min(sides.w ? 9 : x - left, sides.e ? 9 : right - x);
    const fromEnd = Math.min(sides.n ? 9 : y - top, sides.s ? 9 : foot - y);
    return fromSide + fromEnd >= ROUND_PX;
  };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      if (onTop(x, y)) {
        const lit = (!sides.w && !onTop(x - 1, y)) || (!sides.n && !onTop(x, y - 1));
        const leaf = leafAt(x, y);
        setPixel(
          canvas,
          x,
          y,
          lit
            ? HEDGE_TOP.highlight
            : leaf === 'tip'
              ? HEDGE_TOP.light
              : leaf === 'shade'
                ? SOFT_SHADE
                : HEDGE_TOP.base,
        );
        continue;
      }
      // The face below the top's near edge.
      const over = Array.from({ length: HEDGE_HEIGHT_PX }, (_, i) => i + 1).find((up) =>
        onTop(x, y - up),
      );
      if (over === undefined) continue;
      const leaf = leafAt(x + 1, y);
      const low = over > HEDGE_HEIGHT_PX - 2;
      setPixel(
        canvas,
        x,
        y,
        leaf === 'tip' && !low ? FACE.light : leaf === 'shade' || low ? FACE.dark : FACE.base,
      );
    }
  }
  return canvas;
}

/** The outline goes round the hedge, not between its tiles. */
function outlined(sides: HedgeSides): PixelCanvas {
  const rows = TILE_PX + ABOVE_PX;
  const bare = hedge(sides, rows);
  const wide = createPixelCanvas(TILE_PX + 2, rows);
  for (let y = 0; y < rows; y++) {
    for (let x = -1; x <= TILE_PX; x++) {
      // (Beside a neighbour its leaves go on, so no outline comes between.)
      const from = x < 0 ? (sides.w ? 0 : -1) : x >= TILE_PX ? (sides.e ? TILE_PX - 1 : -1) : x;
      const at = (y * TILE_PX + from) * 4;
      const [r = 0, g = 0, b = 0, a = 0] = from < 0 ? [] : bare.data.slice(at, at + 4);
      if (a > 0) setPixel(wide, x + 1, y, [r, g, b, a]);
    }
  }
  const leafy = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < wide.width && y < rows && isOpaqueAt(wide, x, y);
  const rim: (readonly [x: number, y: number])[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < wide.width; x++) {
      if (leafy(x, y)) continue;
      if (leafy(x - 1, y) || leafy(x + 1, y) || leafy(x, y - 1) || leafy(x, y + 1))
        rim.push([x, y]);
    }
  }
  for (const [x, y] of rim) setPixel(wide, x, y, FACE.outline);
  const out = createPixelCanvas(TILE_PX, rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      const at = (y * (TILE_PX + 2) + x + 1) * 4;
      const [r = 0, g = 0, b = 0, a = 0] = wide.data.slice(at, at + 4);
      // (A hedge going on southwards is finished by the piece below it.)
      if (a > 0) setPixel(out, x, y, [r, g, b, a]);
    }
  }
  return out;
}

export function paintHedgeSprites(): SpriteSource[] {
  const flags = [false, true];
  return flags.flatMap((n) =>
    flags.flatMap((e) =>
      flags.flatMap((s) =>
        flags.map((w) => ({ key: hedgeKey({ n, e, s, w }), frames: [outlined({ n, e, s, w })] })),
      ),
    ),
  );
}
