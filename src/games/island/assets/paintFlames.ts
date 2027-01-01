// The big cooking fires indoors (the inn's hearth, the bakery's oven): tongues of flame that lean and
// lick, a bright heart, and a bed of embers. In the fire's own colours, which glow at night.
import { fillRect, setPixel, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';
import { ROOM } from './roomTones';

/** Per frame: each tongue's height (a share of the fire's), left to right, and which way it leans. */
const FRAMES: readonly (readonly (readonly [height: number, lean: number])[])[] = [
  // prettier-ignore
  [[0.5, 1], [0.95, 1], [0.65, 0], [1, -1], [0.55, -1]],
  // prettier-ignore
  [[0.65, 0], [0.75, 1], [0.9, -1], [0.8, 0], [0.45, -1]],
  // prettier-ignore
  [[0.45, 1], [1, 0], [0.6, 1], [0.85, -1], [0.7, 0]],
  // prettier-ignore
  [[0.6, -1], [0.7, 1], [1, 0], [0.7, 1], [0.5, -1]],
];
export const FLAME_FRAME_COUNT = FRAMES.length;

export interface Fire {
  /** Its middle, the row it burns on, how far it spreads either side, and how high it reaches. */
  readonly cx: number;
  readonly foot: number;
  readonly half: number;
  readonly tall: number;
}

/** `inside`: where flames may show (the mouth they burn in). */
export function paintFlames(
  c: PixelCanvas,
  frame: number,
  { cx, foot, half, tall }: Fire,
  inside: (x: number, y: number) => boolean,
): void {
  const { deep, mid, bright } = PALETTE.fire;
  const tongues = FRAMES[frame % FRAMES.length] ?? [];
  const gap = (half * 2) / tongues.length;
  // The bed they rise from.
  for (let y = foot - 1; y <= foot; y++) {
    for (let x = Math.ceil(cx - half); x < cx + half; x++)
      if (inside(x, y)) setPixel(c, x, y, deep);
  }
  for (const [colour, wide, high] of [
    [deep, 0.72, 1],
    [mid, 0.5, 0.72],
    [bright, 0.3, 0.42],
  ] as const) {
    tongues.forEach(([share, lean], i) => {
      const at = cx - half + gap * (i + 0.5);
      const height = Math.round(tall * share * high);
      for (let up = 0; up < height; up++) {
        const t = up / height;
        const reach = gap * wide * Math.pow(1 - t, 0.75) * (t < 0.2 ? 0.9 : 1);
        const middle = at + lean * t * t * 2.5;
        for (let x = Math.ceil(middle - reach); x < middle + reach; x++) {
          if (inside(x, foot - up)) setPixel(c, x, foot - up, colour);
        }
      }
    });
  }
}

/** Logs lying in the fire, charred, with embers glowing in the cracks. */
export function paintFireLogs(
  c: PixelCanvas,
  frame: number,
  left: number,
  right: number,
  y: number,
): void {
  const { dark, light, outline } = ROOM.walnut;
  fillRect(c, left, y, right - left + 1, 2, dark);
  fillRect(c, left + 1, y, right - left - 2, 1, light);
  fillRect(c, left, y + 1, right - left + 1, 1, outline);
  for (let x = left + 1; x < right; x++) {
    if ((x * 7 + frame * 3) % 11 < 3) setPixel(c, x, y + 1, PALETTE.fire.mid);
    if ((x * 5 + frame * 2) % 13 === 0) setPixel(c, x, y, PALETTE.fire.bright);
  }
}
