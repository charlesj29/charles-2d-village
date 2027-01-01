// Shared by the two railings of the sky views (lookoutRailing, galleryRailing): the light of the hour on
// them, and the snow on top.
import { css, type Context, type Rgb } from './pixelPaint';
import { mixRgb } from './pixelTones';

export const LAMP: Rgb = [255, 196, 112];
/** Both are this tall, with what stands above the rail. */
export const RAILING_HEIGHT = 96;
/** The hour's light: `light` 0 (night)..1 (day), its `tint`, and how much snow lies on top (0..1). */
export interface RailingLight {
  readonly light: number;
  readonly tint: Rgb;
  readonly snow: number;
}

export type Tone = (colour: Rgb, level?: number) => string;

/** A colour in the light of the hour, warmer near a lantern (`lamp`: how much of its light falls on a column). */
export function toneFor(
  { light, tint }: RailingLight,
  lamp: (x: number) => number,
): (x: number) => Tone {
  const level = 0.3 + 0.7 * light;
  return (x) => {
    const warmth = lamp(x) * (1 - light);
    return (colour, own = 1) => {
      const shaded = colour.map(
        (v, c) => v * own * level * (0.55 + (0.45 * (tint[c] ?? 255)) / 255),
      );
      const near = colour.map((v, c) => v * own * ((LAMP[c] ?? 255) / 255) * 0.95);
      return css(mixRgb(shaded as unknown as Rgb, near as unknown as Rgb, warmth * 0.75));
    };
  };
}

/** Snow along the top of a rail, a little uneven. */
export function snowOn(
  g: Context,
  tone: (x: number) => Tone,
  from: number,
  to: number,
  y: number,
  snow: number,
): void {
  if (snow < 0.3) return;
  for (let x = from; x < to; x++) {
    const deep = 1 + ((x * 7 + ((x >> 2) % 3)) % 5 < 3 ? 1 : 0);
    g.fillStyle = tone(x)([236, 242, 255]);
    g.fillRect(x, y - deep, 1, deep);
    g.fillStyle = tone(x)([186, 204, 236]);
    g.fillRect(x, y, 1, 1);
  }
}
