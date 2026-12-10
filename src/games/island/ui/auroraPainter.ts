// The northern lights in the sky views: a couple of curtains rippling slowly across the upper sky,
// each a row of vertical rays (bright green at the hem, fading up through green, with a violet
// edge on top), their brightness shimmering along the curtain. Painted in hard pixels with stepped
// alphas so it sits with the dithered sky; `amount` (0..1) fades the whole show.
import { css, type Context, type Rgb } from './pixelPaint';

const VIOLET: Rgb = [196, 120, 255];
const GREEN: Rgb = [122, 255, 176];
const DEEP_GREEN: Rgb = [58, 208, 138];
/** The curtains: where they hang (share of the sky's height), how long their rays are (art px). */
const CURTAINS = [
  { hem: 0.44, rays: 36, drift: 0.011, phase: 0 },
  { hem: 0.3, rays: 24, drift: -0.008, phase: 2.4 },
] as const;
/** How much they ripple up and down (art px), and how fast (radians per second). */
const RIPPLE = { big: 9, small: 3, bigSpeed: 0.12, smallSpeed: 0.21 } as const;
/** Alphas are kept to steps this big (a pixel-art look rather than smooth blending). */
const ALPHA_STEP = 0.08;
const STRENGTH = 0.6;

const stepped = (alpha: number): number => Math.round(alpha / ALPHA_STEP) * ALPHA_STEP;

export function paintAurora(
  g: Context,
  amount: number,
  seconds: number,
  width: number,
  skyHeight: number,
): void {
  if (amount <= 0.01) return;
  CURTAINS.forEach((curtain, c) => {
    // Each curtain spans most of the view, thinning out at its ends as it drifts along.
    const centre = width * (0.5 + 0.25 * Math.sin(seconds * curtain.drift + curtain.phase));
    const halfSpan = width * 0.55;
    for (let x = 0; x < width; x++) {
      const across = Math.abs(x - centre) / halfSpan;
      if (across >= 1) continue;
      const ends = 1 - across * across;
      // Broad folds of light, and fine rays flickering along them.
      const shimmer =
        0.5 +
        0.3 * Math.sin(x * 0.19 + seconds * 0.9 + c * 3) * Math.sin(x * 0.043 - seconds * 0.23) +
        0.2 * Math.sin(x * 1.37 + seconds * 1.6 + c);
      const alpha = amount * STRENGTH * ends * shimmer;
      if (alpha < ALPHA_STEP / 2) continue;
      const hem = Math.round(
        skyHeight * curtain.hem +
          RIPPLE.big * Math.sin(x * 0.017 + seconds * RIPPLE.bigSpeed + curtain.phase) +
          RIPPLE.small * Math.sin(x * 0.051 - seconds * RIPPLE.smallSpeed + c),
      );
      const length = Math.round(
        curtain.rays * (0.7 + 0.3 * Math.sin(x * 0.083 + seconds * 0.31 + c)),
      );
      // The hem: brightest; the rays fade upwards; a faint violet fringe on top.
      g.fillStyle = css(GREEN, stepped(alpha));
      g.fillRect(x, hem - 1, 1, 2);
      const third = Math.max(1, Math.round(length / 3));
      g.fillStyle = css(GREEN, stepped(alpha * 0.7));
      g.fillRect(x, hem - 1 - third, 1, third);
      g.fillStyle = css(DEEP_GREEN, stepped(alpha * 0.45));
      g.fillRect(x, hem - 1 - third * 2, 1, third);
      g.fillStyle = css(VIOLET, stepped(alpha * 0.3));
      g.fillRect(x, hem - 1 - third * 3, 1, third);
    }
  });
}
