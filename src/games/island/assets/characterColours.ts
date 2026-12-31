// The characters' colours. A palette names the main ones; the finer letters (lights, deep shades, the
// eyes, the cheeks) are worked out from those unless it names them. Outlines are not one dark line
// round everything but each part's own colour, deepened: rusty round an orange cap, slate round white.
import { hexToRgba, type Rgba } from '@/shared/render/pixelCanvas';

type Palette = Readonly<Record<string, string>>;

const LIGHT = hexToRgba('#fff0c8');
const DARK = hexToRgba('#2a1420');
const BLUSH = hexToRgba('#f08070');
/** Finer letters: the letter each comes from, what it leans towards, and how far. */
const FINER: Readonly<Record<string, readonly [from: string, towards: Rgba, amount: number]>> = {
  G: ['J', LIGHT, 0.22],
  D: ['j', DARK, 0.22],
  V: ['v', LIGHT, 0.22],
  l: ['h', LIGHT, 0.2],
  T: ['S', DARK, 0.04],
  R: ['s', BLUSH, 0.38],
  n: ['b', LIGHT, 0.2],
  q: ['p', LIGHT, 0.17],
  K: ['k', LIGHT, 0.17],
  d: ['r', DARK, 0.25],
};
const EYES: Palette = { X: '#2c1a18', i: '#6a4028' };

/** `a` turned towards `b` by a part (0 to 1). */
export const mix = (a: Rgba, b: Rgba, amount: number): Rgba => {
  const part = (i: 0 | 1 | 2): number => Math.round(a[i] + (b[i] - a[i]) * amount);
  return [part(0), part(1), part(2), 255];
};

/** The colour a letter paints, or null if the palette doesn't know it. */
export function letterColour(letter: string, palette: Palette): Rgba | null {
  const named = palette[letter] ?? EYES[letter];
  if (named) return hexToRgba(named);
  const finer = FINER[letter];
  const from = finer && palette[finer[0]];
  return finer && from ? mix(hexToRgba(from), finer[1], finer[2]) : null;
}

const INK = hexToRgba('#24140f');
/** How much ink goes into a part's colour for its outline. */
const DEEPEN = 0.66;
const SIDES = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
] as const;
const CORNERS = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;

/** The outline's colour at (x, y): from the parts it touches (at its sides, else at its corners). */
export function softOutline(
  colourAt: (x: number, y: number) => Rgba | null,
  x: number,
  y: number,
): Rgba {
  for (const ways of [SIDES, CORNERS]) {
    const near = ways.map(([dx, dy]) => colourAt(x + dx, y + dy)).filter((c) => c !== null);
    if (near.length === 0) continue;
    const mean = (i: 0 | 1 | 2): number => near.reduce((sum, c) => sum + c[i], 0) / near.length;
    return mix([mean(0), mean(1), mean(2), 255], INK, DEEPEN);
  }
  return INK;
}
