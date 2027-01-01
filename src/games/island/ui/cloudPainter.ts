// The clouds of the sky views: heaps of round puffs lit from where the sun (or moon) stands, in a few
// tones with a little dither between them. The shapes are worked out once as tones, then coloured for
// the light of the hour.
import { mulberry32 } from '@/shared/engine/random';
import type { SkyLook } from '../core/systems/sky';
import { sheet, type Rgb } from './pixelPaint';
import { clamp01, ditherAt, mixRgb } from './pixelTones';

interface Puff {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

interface CloudForm {
  readonly width: number;
  readonly height: number;
  readonly puffs: readonly Puff[];
  /** Nothing below this row (a cloud's flat foot), or null. */
  readonly foot: number | null;
  /** Puffs near one end show at the other too, so copies join up. */
  readonly wraps: boolean;
}

/**
 * A heap of puffs over a flat foot: a few towers of different height, big puffs low down and smaller and
 * smaller ones towards the top and the ends.
 */
function heap(
  random: () => number,
  left: number,
  width: number,
  foot: number,
  tall: number,
): Puff[] {
  const towerCount = 2 + Math.round(random() * 2);
  const towers = Array.from({ length: towerCount }, (_, i) => ({
    at: (i + 0.5 + (random() - 0.5) * 0.7) / towerCount,
    wide: 0.2 + random() * 0.14,
    up: i === 0 ? 1 : 0.5 + random() * 0.45,
  }));
  const topAt = (u: number): number =>
    Math.max(0.12, ...towers.map(({ at, wide, up }) => up * Math.exp(-(((u - at) / wide) ** 2)))) *
    Math.min(1, u * 5, (1 - u) * 5);
  const puffs: Puff[] = [];
  const count = Math.round(width / 2 + (width * tall) / 30);
  for (let i = 0; i < count; i++) {
    const u = 0.05 + random() * 0.9;
    const top = topAt(u) * tall * 0.86;
    const up = random() * top;
    // (Smaller near the outline, so it bubbles.)
    const r = Math.max(
      2.4,
      tall * (0.06 + 0.13 * (1 - up / Math.max(1, top)) ** 0.7 + random() * 0.04),
    );
    puffs.push({ x: left + u * width, y: foot - up - r * 0.2, r });
  }
  return puffs;
}

/** One cloud, `width` × `tall` art pixels. */
export function cloudForm(seed: number, width: number, tall: number): CloudForm {
  const height = Math.round(tall * 1.15);
  const puffs = heap(mulberry32(seed), 0, width, height - 1, tall);
  return { width, height, puffs, foot: height - 1, wraps: false };
}

/** Far clouds heaped along the horizon, as wide as the view. */
export function bankForm(seed: number, width: number, tall: number): CloudForm {
  const random = mulberry32(seed);
  const height = Math.round(tall * 1.2);
  const puffs: Puff[] = [];
  for (let x = 0; x < width;) {
    const wide = tall * (1.6 + random() * 2.6);
    puffs.push(...heap(random, x - wide * 0.15, wide, height, tall * (0.3 + random() * 0.7)));
    x += wide * (0.75 + random() * 0.5);
  }
  return { width, height, puffs, foot: height, wraps: true };
}

/** The underside of the rain clouds covering the sky, as wide as the view: heaps hanging down. */
export function ceilingForm(seed: number, width: number, tall: number): CloudForm {
  const random = mulberry32(seed);
  const puffs: Puff[] = [];
  for (let x = 0; x < width;) {
    const wide = tall * (1.1 + random() * 1.3);
    const hanging = heap(random, x, wide * 1.5, 0, tall * (0.55 + random() * 0.4));
    puffs.push(...hanging.map((puff) => ({ ...puff, y: tall * 0.1 - puff.y })));
    x += wide;
  }
  // (Nothing shows through at the top.)
  for (let x = 0; x < width; x += tall * 0.1) puffs.push({ x, y: 0, r: tall * 0.24 });
  return { width, height: tall, puffs, foot: null, wraps: true };
}

/** The tones, from the shade underneath to the brightest edge. */
const TONES = 7;
const CLEAR = 255;

/** How round the whole heap looks beside its single puffs: the heights are smoothed this far (art px). */
const SMOOTH = 2;

/** How far up the foot of a cloud is nibbled away at `x` (art px). */
const footAt = (x: number): number =>
  Math.round(0.9 + Math.sin(x * 0.21) * 0.9 + Math.sin(x * 0.47 + 2) * 0.7);

/** Each pixel's height towards the viewer (0: no cloud there), smoothed a little inside the outline. */
function cloudHeights({ width, height, puffs, foot, wraps }: CloudForm): Float32Array {
  const heights = new Float32Array(width * height);
  const column = (px: number): number => (wraps ? ((px % width) + width) % width : px);
  for (const { x: cx, y: cy, r } of puffs) {
    for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(height - 1, cy + r); y++) {
      if (foot !== null && y > foot) break;
      for (let px = Math.ceil(cx - r); px <= cx + r; px++) {
        const x = column(px);
        const inside = r * r - (px - cx) ** 2 - (y - cy) ** 2;
        if (x < 0 || x >= width || inside <= 0) continue;
        const i = y * width + x;
        heights[i] = Math.max(heights[i] ?? 0, 1 + Math.sqrt(inside));
      }
    }
  }
  const smooth = new Float32Array(heights.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!heights[y * width + x]) continue;
      let [sum, count] = [0, 0];
      for (let dy = -SMOOTH; dy <= SMOOTH; dy++) {
        // (Beyond the foot and the edges it goes on as it is.)
        const row = Math.max(0, Math.min(height - 1, y + dy));
        for (let dx = -SMOOTH; dx <= SMOOTH; dx++) {
          const at = wraps ? column(x + dx) : Math.max(0, Math.min(width - 1, x + dx));
          sum += heights[row * width + at] ?? 0;
          count += 1;
        }
      }
      smooth[y * width + x] = sum / count;
    }
  }
  return smooth;
}

/** Every pixel's tone (`CLEAR`: none). `lightX` −1..1: the light's side. */
function cloudTones(form: CloudForm, heights: Float32Array, lightX: number): Uint8Array {
  const { width, height, foot } = form;
  const tones = new Uint8Array(width * height).fill(CLEAR);
  const at = (x: number, y: number): number => heights[y * width + x] ?? 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const here = at(x, y);
      // (The foot is a little ragged.)
      if (here <= 0 || (foot !== null && !form.wraps && y > foot - footAt(x))) continue;
      const slopeX = (at(Math.min(width - 1, x + 1), y) - at(Math.max(0, x - 1), y)) / 2;
      const slopeY = (at(x, Math.min(height - 1, y + 1)) - at(x, Math.max(0, y - 1))) / 2;
      const long = Math.hypot(slopeX, slopeY, 1.3);
      const round = (-slopeX * lightX * 0.7 + slopeY * 0.75 + 0.5) / long;
      // The whole cloud is darker towards its foot (a ceiling of rain cloud: towards its top).
      const down = y / height;
      const body = foot === null ? 0.2 + down * 0.4 : 0.98 - down * 0.66;
      const light = clamp01(body + (round - 0.35) * 0.42);
      tones[y * width + x] = Math.min(
        TONES - 1,
        Math.floor(light * (TONES - 0.4) + (ditherAt(x, y) - 0.5) * 0.5),
      );
    }
  }
  return tones;
}

/** How much the light's side is kept in steps (a cloud is lit anew when it moves one). */
const SIDE_STEPS = 6;

/** A cloud that is lit and coloured anew only when the light has changed. */
export class PaintedCloud {
  readonly canvas: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D | null;
  private readonly heights: Float32Array;
  private tones: Uint8Array = new Uint8Array(0);
  private side = NaN;
  private colours = '';

  constructor(private readonly form: CloudForm) {
    const { canvas, g } = sheet(form.width, form.height);
    this.canvas = canvas;
    this.g = g;
    this.heights = cloudHeights(form);
  }

  /** `haze` 0..1: how much of the sky behind it shows through with distance. */
  light(look: SkyLook, lightX: number, haze: number): HTMLCanvasElement {
    const side = Math.round(lightX * SIDE_STEPS) / SIDE_STEPS;
    const { cloud, cloudShade, middle, bottom } = look;
    const air = mixRgb(middle, bottom, 0.5 + haze * 0.5);
    const lit = mixRgb(cloud, [255, 255, 255], 0.35);
    const ramp: readonly Rgb[] = [
      mixRgb(cloudShade, air, 0.35),
      mixRgb(cloudShade, air, 0.12),
      mixRgb(cloudShade, cloud, 0.28),
      mixRgb(cloudShade, cloud, 0.55),
      mixRgb(cloudShade, cloud, 0.8),
      cloud,
      look.stars > 0.5 ? cloud : lit,
    ].map((tone) => mixRgb(tone as Rgb, air, haze).map((v) => Math.round(v / 3) * 3)) as never;
    const colours = ramp.join();
    if (side === this.side && colours === this.colours) return this.canvas;
    if (side !== this.side) this.tones = cloudTones(this.form, this.heights, side);
    this.side = side;
    this.colours = colours;
    const { width, height } = this.form;
    const image = this.g?.createImageData(width, height);
    if (!image) return this.canvas;
    this.tones.forEach((tone, i) => {
      const colour = tone === CLEAR ? undefined : ramp[Math.min(TONES - 1, tone)];
      if (!colour) return;
      image.data[i * 4] = colour[0];
      image.data[i * 4 + 1] = colour[1];
      image.data[i * 4 + 2] = colour[2];
      image.data[i * 4 + 3] = 255;
    });
    this.g?.putImageData(image, 0, 0);
    return this.canvas;
  }
}
