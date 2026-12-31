// What gives each village house a shape of its own rather than a box under a roof: a dormer window
// in the stone house's slate, a tin stovepipe and a carved front gable on the log cabin, a hayloft
// with a hoist in Old Tom's roof. (The thatched
// house's eyebrow window and the straw arching over its door are part of its thatch: see
// paintHouses.ts.) Window glass glows at night like any other. Light comes from the top-left.
import {
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { windowAt } from './paintHouseParts';
import { layRoof, type RoofLay } from './roofing';
import type { Tones } from './paintHouseTouches';
import { PALETTE, type Ramp } from './palette';

const O = PALETTE.wall.outline;
const C = PALETTE.cottage;
/** The dormer face's shaded side. */
const FACE_SHADE = hexToRgba('#d8c7a4');

/**
 * A dormer: a little whitewashed window face standing out of the roof under its own gabled cap
 * of the roof's tiles, centred on `cx`, its face's foot at `bottom`.
 */
export function dormer(
  c: PixelCanvas,
  cx: number,
  bottom: number,
  ramp: Ramp,
  curtains?: Pick<Tones, 'base' | 'dark'>,
  lay: RoofLay = 'slate',
): void {
  const face = { left: cx - 8, right: cx + 8, top: bottom - 9 };
  fillRect(c, face.left - 1, face.top, face.right - face.left + 3, bottom - face.top + 2, O);
  fillRect(c, face.left, face.top, face.right - face.left + 1, bottom - face.top + 1, C.plaster);
  fillRect(c, face.right - 1, face.top, 2, bottom - face.top + 1, FACE_SHADE);
  windowAt(c, cx - 3, bottom - 7, 7, curtains ? { curtains } : {});
  // Its cap: a small gable of the roof's own tiles (so the winter snow lies on it too).
  const capTop = face.top - 7;
  layRoof(
    c,
    capTop,
    face.top,
    (y) => {
      const half = Math.round(2 + (y - capTop) * 1.35);
      return [cx - half, cx + half];
    },
    ramp,
    lay,
  );
  setPixel(c, cx, capTop - 2, ramp.outline);
}

const TIN = { dark: hexToRgba('#4e525c'), base: hexToRgba('#7a808c'), light: hexToRgba('#a8aeb8') };

/** A tin stovepipe (4 wide) with a little conical cap; returns where its smoke leaves. */
export function stovepipe(
  c: PixelCanvas,
  left: number,
  top: number,
  height: number,
): { x: number; y: number } {
  fillRect(c, left - 1, top, 6, height + 1, O);
  fillRect(c, left, top, 4, height, TIN.base);
  fillRect(c, left, top, 1, height, TIN.light);
  fillRect(c, left + 3, top, 1, height, TIN.dark);
  // A band halfway up, and the cap (wider, a hat over the opening).
  fillRect(c, left - 1, top + Math.floor(height / 2), 6, 1, TIN.dark);
  fillRect(c, left - 2, top - 3, 8, 2, O);
  fillRect(c, left - 1, top - 3, 6, 1, TIN.light);
  fillRect(c, left, top - 4, 4, 1, O);
  fillRect(c, left, top - 1, 4, 1, TIN.dark); // the gap under it, in its shade
  return { x: left + 2, y: top - 5 };
}

/**
 * A front gable standing on the eave over the door: boards under carved bargeboards, a heart
 * cut in the middle. `half` is its half-width at the foot.
 */
export function carvedGable(c: PixelCanvas, cx: number, foot: number, half: number): void {
  const wood = PALETTE.heartwood;
  const rise = Math.round(half * 0.85);
  for (let y = foot - rise; y <= foot; y++) {
    const w = Math.round(((y - (foot - rise)) / rise) * half);
    fillRect(c, cx - w - 2, y, w * 2 + 5, 1, O);
    if (w > 0) {
      for (let x = cx - w; x <= cx + w; x++) {
        setPixel(c, x, y, (x - cx) % 3 === 0 ? wood.dark : x < cx ? wood.light : wood.base);
      }
      // The bargeboards along the slopes.
      setPixel(c, cx - w - 1, y, wood.dark);
      setPixel(c, cx + w + 1, y, wood.dark);
    }
  }
  // A heart cut through the boards.
  const hy = foot - Math.round(rise * 0.45);
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [-2, 1],
    [-1, 1],
    [0, 1],
    [1, 1],
    [2, 1],
    [-1, 2],
    [0, 2],
    [1, 2],
    [0, 3],
  ] as const) {
    setPixel(c, cx + dx, hy + dy, O);
  }
  setPixel(c, cx, foot - rise - 1, O);
}

/** A hayloft door in a barn roof, hay spilling from it, a hoist beam and its rope above. */
export function hayloft(
  c: PixelCanvas,
  cx: number,
  top: number,
  trim: { readonly light: Rgba; readonly shade: Rgba },
): void {
  const box = { left: cx - 6, right: cx + 6, top, bottom: top + 12 };
  const dark = hexToRgba('#2a1a10');
  const hay = PALETTE.thatch;
  fillRect(c, box.left - 2, box.top - 1, 17, 15, O);
  fillRect(c, box.left - 1, box.top, 15, 13, trim.light);
  fillRect(c, box.right + 1, box.top, 1, 13, trim.shade);
  fillRect(c, box.left, box.top + 1, 13, 11, dark);
  // Hay heaped inside, wisps over the sill.
  for (let x = box.left; x <= box.right; x++) {
    const heap = 4 - Math.round(Math.abs(x - cx) / 3);
    fillRect(c, x, box.bottom - heap, 1, heap, x % 2 === 0 ? hay.base : hay.light);
  }
  for (const x of [box.left + 1, box.left + 4, box.right - 2])
    setPixel(c, x, box.bottom + 1, hay.light);
  // The hoist: a beam out over the door, a pulley and a rope down into the loft.
  fillRect(c, cx - 1, box.top - 6, 3, 6, O);
  setPixel(c, cx, box.top - 5, PALETTE.bark.light);
  fillRect(c, cx, box.top - 4, 1, 3, PALETTE.bark.base);
  setPixel(c, cx, box.top - 1, PALETTE.bark.base);
  for (let y = box.top + 1; y < box.top + 7; y++) setPixel(c, cx, y, hexToRgba('#c8b07a'));
}

/** A striped awning whose front edge hangs in scallops, one to a stripe. */
export function awning(
  c: PixelCanvas,
  left: number,
  right: number,
  top: number,
  look: {
    readonly stripe: Tones;
    readonly cloth: Tones;
    readonly wide?: number;
    readonly deep?: number;
  },
): void {
  const wide = look.wide ?? 5;
  const deep = look.deep ?? 5;
  fillRect(c, left - 1, top - 1, right - left + 3, deep + 1, O);
  for (let x = left; x <= right; x++) {
    const i = x - left;
    const u = i % wide;
    const tones = Math.floor(i / wide) % 2 === 0 ? look.stripe : look.cloth;
    fillRect(c, x, top, 1, deep - 1, tones.base);
    setPixel(c, x, top, tones.light);
    if (u === wide - 1) fillRect(c, x, top + 1, 1, deep - 2, tones.dark);
    // The valance: its scallops, then the line round them.
    const cornerPx = u === 0 || u === wide - 1;
    setPixel(c, x, top + deep - 1, tones.dark);
    if (!cornerPx) setPixel(c, x, top + deep, tones.base);
    setPixel(c, x, top + deep + (cornerPx ? 0 : 1), O);
  }
}
