// The still part of the sky views: dithered bands of colour down to the horizon, the glow round the sun
// or the moon, high wisps of cloud by day, and the Milky Way on a clear night.
import type { SkyBody } from '../core/systems/skyBodies';
import type { SkyLook } from '../core/systems/sky';
import { sheet, type Rgb } from './pixelPaint';
import { clamp01, createNoise, ditherAt, mixRgb } from './pixelTones';

/** The gradient is quantised to this many bands (dithered into each other). */
const BANDS = 18;
/** Where the middle colour sits (a share of the sky's height). */
const MIDDLE_AT = 0.55;
const SUN_GLOW: Rgb = [255, 226, 150];
const GLOW_STEPS = 9;
const wisps = createNoise(41, 32);
const fineWisps = createNoise(43, 8);

function bandColours(look: SkyLook): Rgb[] {
  return Array.from({ length: BANDS }, (_, i) => {
    const t = i / (BANDS - 1);
    return t < MIDDLE_AT
      ? mixRgb(look.top, look.middle, t / MIDDLE_AT)
      : mixRgb(look.middle, look.bottom, (t - MIDDLE_AT) / (1 - MIDDLE_AT));
  });
}

/** Paints the sky `width` × `skyHeight` into `canvas` (sized here). */
export function paintSkyBackdrop(
  canvas: HTMLCanvasElement,
  look: SkyLook,
  sun: SkyBody | null,
  rain: number,
  width: number,
  skyHeight: number,
): void {
  canvas.width = width;
  canvas.height = skyHeight;
  const g = canvas.getContext('2d');
  if (!g) return;
  const image = g.createImageData(width, skyHeight);
  const bands = bandColours(look);
  const glow = sun ? (0.3 + 0.6 * sun.low) * (1 - rain) : 0;
  const reach = Math.min(width, skyHeight * 2) * (0.3 + 0.35 * (sun?.low ?? 0));
  const [sunX, sunY] = [(sun?.x ?? 0) * width, (sun?.y ?? 0) * skyHeight];
  const wispy = look.clouds * (1 - rain) * 0.5;
  for (let y = 0; y < skyHeight; y++) {
    const at = (y / skyHeight) * (BANDS - 1);
    const low = Math.floor(at);
    for (let x = 0; x < width; x++) {
      const dither = ditherAt(x, y);
      let colour = bands[Math.min(BANDS - 1, at - low > dither ? low + 1 : low)] ?? look.bottom;
      if (glow > 0) {
        // (Wider than it is tall, as light spreads along the horizon.)
        const d = Math.hypot((x - sunX) * 0.8, (y - sunY) * 1.15) / reach;
        const light = glow * clamp01(1 - d) ** 1.6;
        const step = Math.floor(light * GLOW_STEPS + dither) / GLOW_STEPS;
        if (step > 0) colour = mixRgb(colour, SUN_GLOW, step);
      }
      if (wispy > 0 && y < skyHeight * 0.75) {
        // (Long, and leaning up to the right.)
        const along = x * 0.34 + y * 0.9;
        const wisp = wisps(along, y * 2.6 - x * 0.35) * 0.7 + fineWisps(x * 0.3, y * 1.6) * 0.3;
        const thick = clamp01((wisp - 0.56) * 4) * wispy;
        if (thick > 0) colour = mixRgb(colour, look.cloud, Math.floor(thick * 6 + dither) / 6);
      }
      const i = (y * width + x) * 4;
      image.data[i] = colour[0];
      image.data[i + 1] = colour[1];
      image.data[i + 2] = colour[2];
      image.data[i + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
}

const DUST: readonly Rgb[] = [
  [52, 58, 126],
  [82, 78, 158],
  [126, 110, 190],
  [176, 158, 214],
];
const dust = createNoise(61, 32);
const fineDust = createNoise(67, 8);
const lanes = createNoise(71, 16);

/** The Milky Way: a slanting band of dust with darker lanes in it and a powder of tiny stars. */
export function milkyWaySprite(width: number, skyHeight: number): HTMLCanvasElement {
  const { canvas, g } = sheet(width, skyHeight);
  if (!g) return canvas;
  const image = g.createImageData(width, skyHeight);
  const span = Math.max(width * 0.5, skyHeight);
  for (let y = 0; y < skyHeight; y++) {
    for (let x = 0; x < width; x++) {
      // From low on the left to high on the right.
      const line = skyHeight * 0.86 - ((x - width * 0.12) / width) * skyHeight * 0.95;
      const off = (y - line + (dust(x * 0.5, 9) - 0.5) * 30) / (span * 0.2);
      const body = Math.exp(-off * off * 2.2);
      const cloud = dust(x, y * 1.3) * 0.6 + fineDust(x, y) * 0.4;
      const dark = clamp01((lanes(x * 0.8 + y * 0.5, y * 1.4 - x * 0.3) - 0.5) * 2);
      const near = Math.exp(-off * off * 9);
      const light = body * (0.35 + cloud * 0.9) * (1 - dark * near * 0.5);
      const tone = Math.floor(light * 4.2 + ditherAt(x, y) - 0.75);
      const i = (y * width + x) * 4;
      // A speck here and there, thicker in the band.
      const speck = (Math.imul(x * 7 + 3, 374761393) ^ Math.imul(y * 13 + 5, 668265263)) >>> 0;
      const isStar = speck % 997 < body * 26;
      const colour = isStar ? ([226, 224, 255] as const) : DUST[Math.min(3, tone)];
      if (!colour) continue;
      image.data[i] = colour[0];
      image.data[i + 1] = colour[1];
      image.data[i + 2] = colour[2];
      image.data[i + 3] = isStar ? 150 : 105;
    }
  }
  g.putImageData(image, 0, 0);
  return canvas;
}
