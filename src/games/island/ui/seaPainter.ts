// The sea of the sky views, out to the horizon: waves that get smaller with distance, and the sun's or
// the moon's glitter path over them. Worked out per pixel, a frame at a time, on a small canvas.
import type { SkyLook } from '../core/systems/sky';
import { sheet, type Context, type Rgb } from './pixelPaint';
import { createNoise, ditherAt, mixRgb } from './pixelTones';

/** What glitters on the water. */
export interface SeaLight {
  /** A share of the view's width. */
  readonly x: number;
  readonly colour: Rgb;
  /** 0..1. */
  readonly bright: number;
  /** The path's width: 0 a narrow one (a low sun), 1 all over the water. */
  readonly spread: number;
}

const BANDS = 12;
/** How near the horizon comes (in heights of the eye): bigger shows more, smaller, far waves. */
const NEAREST = 0.07;
/** How close together the nearest waves come, whatever the view's height. */
const WAVES_PER_ROW = 1.4;
/** The glitter path fades out by this many of its half widths. */
const PATH_ENDS = 2.2;
const swell = createNoise(11, 16);
const chop = createNoise(13, 8);
const sparkle = createNoise(17, 4);

/** A colour as the one number an image's pixel is. */
const packed = ([r, g, b]: Rgb): number =>
  ((255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;

export class SeaPainter {
  private readonly canvas = sheet(1, 1).canvas;
  private image: ImageData | null = null;
  /** The image's pixels, a number each. */
  private pixels = new Uint32Array(0);

  paint(
    g: Context,
    look: SkyLook,
    light: SeaLight | null,
    seconds: number,
    rain: number,
    width: number,
    horizon: number,
    height: number,
  ): void {
    const rows = height - horizon;
    const own = this.canvas.getContext('2d');
    if (!own || rows <= 0) return;
    if (!this.image || this.canvas.width !== width || this.canvas.height !== rows) {
      this.canvas.width = width;
      this.canvas.height = rows;
      this.image = own.createImageData(width, rows);
      this.pixels = new Uint32Array(this.image.data.buffer);
    }
    const { pixels } = this;
    const { top, middle, bottom } = look;
    const deep: Rgb = [top[0] * 0.3 + 6, top[1] * 0.58 + 16, top[2] * 0.62 + 30];
    const far = mixRgb(mixRgb(bottom, middle, 0.35), deep, 0.38);
    // Three tones to every band, one after another: the trough, the water, the crest.
    const tones = Array.from({ length: BANDS }, (_, i) => i).flatMap((i) => {
      const t = i / (BANDS - 1);
      const water = mixRgb(far, deep, t ** 0.75);
      return [
        mixRgb(mixRgb(water, deep, 0.35 + t * 0.2), [0, 0, 0], 0.1 * t),
        water,
        mixRgb(water, bottom, 0.3 - t * 0.06),
      ].map(packed);
    });
    const glitter = packed(light ? mixRgb(light.colour, bottom, 0.25) : bottom);
    const hot = packed(light ? light.colour : bottom);
    const foam = rain > 0.3 && !light;
    const lightX = (light?.x ?? 0) * width;
    for (let y = 0; y < rows; y++) {
      const t = (y + 0.5) / rows;
      const distance = (1 + NEAREST) / (t + NEAREST);
      const z = distance * rows * WAVES_PER_ROW;
      const across = Math.sqrt(distance);
      const band = Math.min(BANDS - 1, t * (BANDS - 1));
      const half = (0.018 + t * 0.085 + (light?.spread ?? 0) * 0.3) * Math.min(width, rows * 4);
      const bright = (light?.bright ?? 0) * (1 - 0.35 * t);
      for (let x = 0; x < width; x++) {
        const wx = (x - width / 2) * across;
        const wave =
          swell(wx * 0.5 + seconds * 1.6, z + seconds * 4) * 0.6 +
          chop(wx * 0.62 - seconds * 2.2, z * 1.2 + seconds * 6) * 0.4;
        const tone = wave > 0.63 ? 2 : wave < 0.4 ? 0 : 1;
        let colour = tones[Math.floor(band + ditherAt(x, y)) * 3 + tone] ?? 0;
        const off = (x - lightX) / half;
        if (bright > 0.02 && off > -PATH_ENDS && off < PATH_ENDS) {
          const here = bright * Math.exp(-off * off);
          const shine =
            sparkle(wx * 0.42 + seconds * 2, z * 0.9 - seconds * 6) * 0.55 + wave * 0.45;
          if (shine > 1.06 - here * 0.5) colour = hot;
          else if (shine > 1 - here * 0.62) colour = glitter;
        } else if (foam && wave > 0.74) colour = glitter;
        pixels[y * width + x] = colour;
      }
    }
    own.putImageData(this.image, 0, 0);
    g.drawImage(this.canvas, 0, horizon);
  }
}
