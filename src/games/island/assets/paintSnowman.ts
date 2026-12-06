// The kid's snowman, as it is built: the big ball for the base, then the body, then the head, and
// last the finishing touches (a top hat, coal eyes and buttons, a carrot nose, a red scarf, stick
// arms). Four frames, one per stage. Snow is outlined in a cool blue grey, shaded low on the right.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse } from './paint';

export const SNOWMAN_KEY = 'snowman';
export const SNOWMAN_STAGES = 4;

const WIDTH = 15;
const HEIGHT = 22;
const C = {
  outline: hexToRgba('#7d8fa8'),
  snow: hexToRgba('#ffffff'),
  shade: hexToRgba('#d4e0ee'),
  coal: hexToRgba('#2a2a32'),
  carrot: hexToRgba('#f08a2c'),
  scarf: hexToRgba('#d83a30'),
  scarfDark: hexToRgba('#a02820'),
  stick: hexToRgba('#6a4630'),
} as const;

/** The three balls, bottom up: middle and size. */
const BALLS = [
  { cx: 7.5, cy: 17.5, rx: 6.5, ry: 4.2 },
  { cx: 7.5, cy: 11.6, rx: 4.8, ry: 3.4 },
  { cx: 7.5, cy: 6.6, rx: 3.4, ry: 3.1 },
] as const;

function ball(c: PixelCanvas, b: (typeof BALLS)[number]): void {
  fillShape(c, (x, y) => insideEllipse(x, y, b.cx, b.cy, b.rx, b.ry), C.snow, C.outline);
  // Shaded low on the right (the light comes from the top left).
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const inside = insideEllipse(x, y, b.cx, b.cy, b.rx - 1, b.ry - 1);
      const low = (x + 0.5 - b.cx) / b.rx + (y + 0.5 - b.cy) / b.ry > 0.55;
      if (inside && low) setPixel(c, x, y, C.shade);
    }
  }
}

function finishingTouches(c: PixelCanvas): void {
  // Stick arms, up and out from the body.
  for (let i = 0; i < 3; i++) {
    setPixel(c, 2 - i, 11 - i, C.stick);
    setPixel(c, 12 + i, 11 - i, C.stick);
  }
  // The scarf, its end hanging down on the right.
  fillRect(c, 4, 9, 8, 1, C.scarf);
  fillRect(c, 9, 10, 2, 2, C.scarfDark);
  // Coal eyes and buttons, and a carrot nose pointing right.
  setPixel(c, 6, 6, C.coal);
  setPixel(c, 9, 6, C.coal);
  fillRect(c, 8, 7, 3, 1, C.carrot);
  setPixel(c, 7, 12, C.coal);
  setPixel(c, 7, 14, C.coal);
  // A top hat.
  fillRect(c, 4, 3, 7, 1, C.coal);
  fillRect(c, 5, 0, 5, 3, C.coal);
}

function stage(n: number): PixelCanvas {
  const c = createPixelCanvas(WIDTH, HEIGHT);
  BALLS.slice(0, Math.min(n, BALLS.length)).forEach((b) => ball(c, b));
  if (n > BALLS.length) finishingTouches(c);
  return c;
}

export function paintSnowmanSprites(): SpriteSource[] {
  return [
    {
      key: SNOWMAN_KEY,
      frames: Array.from({ length: SNOWMAN_STAGES }, (_, i) => stage(i + 1)),
    },
  ];
}
