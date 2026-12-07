// What is painted over the sea in the view from the lighthouse (see skyPainter.ts): the moon's
// path on the water, a ship crossing far out with a light at its masthead, and the gallery's iron
// railing along the bottom, its top edges warm from the lamp behind you.
import { mulberry32 } from '@/shared/engine/random';
import type { SkyLook } from '../core/systems/sky';
import { css, sheet, type Context, type Rgb } from './pixelPaint';

const MOONLIGHT: Rgb = [250, 240, 206];
const LAMP: Rgb = [255, 196, 112];
/** Every other row of the water gets glints (so the path reads as ripples, not a smear). */
const PATH_ROW_STEP = 2;
const PATH_DASHES = 3;
/** The path widens from this near the horizon to this at the bottom of the view (art px, each side). */
const PATH_NEAR_HALF = 2;
const PATH_FAR_HALF = 30;

/** Glints in a widening band under the moon, coming and going. */
export function paintMoonPath(
  g: Context,
  look: SkyLook,
  moonX: number,
  horizon: number,
  width: number,
  height: number,
  seconds: number,
): void {
  const bright = look.stars;
  if (bright < 0.05 || moonX < -PATH_FAR_HALF || moonX > width + PATH_FAR_HALF) return;
  for (let y = horizon + 1; y < height; y += PATH_ROW_STEP) {
    const t = (y - horizon) / (height - horizon);
    const half = PATH_NEAR_HALF + t * t * PATH_FAR_HALF;
    const random = mulberry32(y * 31 + 7);
    for (let i = 0; i < PATH_DASHES; i++) {
      const x = moonX + (random() * 2 - 1) * half;
      const shine = Math.sin(seconds * (1.1 + random()) + random() * 6.3);
      if (shine < 0) continue;
      g.fillStyle = css(MOONLIGHT, 0.7 * bright * shine);
      g.fillRect(Math.round(x), y, 1 + Math.round(t * 6), 1);
    }
  }
}

/** A little sailing ship crossing along the horizon; at night a light at its masthead. */
export function paintShip(
  g: Context,
  look: SkyLook,
  seconds: number,
  horizon: number,
  width: number,
  crossSeconds: number,
): void {
  const along = (seconds / crossSeconds) % 1;
  const x = Math.round(along * (width + 40) - 20);
  const bob = Math.round(Math.sin(seconds * 1.3) * 0.6);
  const y = horizon + 1 + bob;
  const dark: Rgb = [look.top[0] * 0.45, look.top[1] * 0.45, look.top[2] * 0.5];
  g.fillStyle = css(dark);
  g.fillRect(x, y - 2, 10, 2); // the hull
  g.fillRect(x + 1, y, 8, 1);
  g.fillRect(x + 4, y - 9, 1, 7); // the mast
  for (let row = 0; row < 6; row++) g.fillRect(x + 5, y - 8 + row, 1 + row, 1); // the sail
  for (let row = 0; row < 4; row++) g.fillRect(x + 3 - row, y - 6 + row, 1 + row, 1);
  if (look.stars > 0.2) {
    const blink = 0.6 + 0.4 * Math.sin(seconds * 2.1);
    g.fillStyle = css(LAMP, look.stars * blink);
    g.fillRect(x + 4, y - 10, 1, 1);
  }
}

/** The gallery railing: how tall, and how far apart its posts. */
const GALLERY_HEIGHT = 34;
const POST_EVERY = 30;

/** The gallery's iron railing and deck: in the light of the hour, warm on top from the lamp behind. */
export function gallerySprite(width: number, light: number): HTMLCanvasElement {
  const { canvas, g } = sheet(width, GALLERY_HEIGHT);
  if (!g) return canvas;
  const tone = (level: number): string =>
    css([(34 + 92 * light) * level, (32 + 90 * light) * level, (44 + 90 * light) * level]);
  const outline = css([14 + 24 * light, 12 + 22 * light, 20 + 24 * light]);
  // The lamp's warmth on the iron, strongest in the dark.
  const warm = css(LAMP, 0.25 + 0.55 * (1 - light));
  // The deck, seen just over its edge.
  g.fillStyle = outline;
  g.fillRect(0, 25, width, GALLERY_HEIGHT - 25);
  g.fillStyle = tone(0.8);
  g.fillRect(0, 27, width, GALLERY_HEIGHT - 27);
  g.fillStyle = warm;
  g.fillRect(0, 27, width, 1);
  // Two rails...
  for (const [y, thick] of [
    [4, 3],
    [15, 2],
  ] as const) {
    g.fillStyle = outline;
    g.fillRect(0, y - 1, width, thick + 2);
    g.fillStyle = tone(1);
    g.fillRect(0, y, width, thick);
    g.fillStyle = warm;
    g.fillRect(0, y, width, 1);
  }
  // ...on posts.
  const first = Math.round((width % POST_EVERY) / 2);
  for (let x = first; x < width; x += POST_EVERY) {
    g.fillStyle = outline;
    g.fillRect(x - 1, 2, 5, 25);
    g.fillStyle = tone(1);
    g.fillRect(x, 3, 3, 24);
    g.fillStyle = warm;
    g.fillRect(x, 3, 1, 24);
  }
  return canvas;
}
