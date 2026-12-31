// What the brook's parts are painted with: the picture itself, what is water and what is bank at each pixel,
// and where there is foam (see `paintBrook.ts`). Pure.
import type { Rng } from '@/shared/engine/random';
import {
  createPixelCanvas,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { brookNoise, runsAt, type BrookCourse, type StreamField } from './brookCourse';

/** Marks in the water's fourth number: not water; and (added) in the bank's shade. */
export const NOT_WATER = -1;
export const SHADED = 2;

export type Ground = 'grass' | 'sand' | 'lake';

export class BrookPainter {
  readonly canvas: PixelCanvas;
  readonly foam: Float32Array;
  constructor(
    readonly field: StreamField,
    readonly course: BrookCourse,
    readonly rng: Rng,
    private readonly groundAt: (mapX: number, mapY: number) => Ground,
  ) {
    this.canvas = createPixelCanvas(field.width, field.height);
    this.foam = new Float32Array(field.width * field.height).fill(NOT_WATER);
  }

  index(x: number, y: number): number {
    return y * this.field.width + x;
  }

  widths(x: number, y: number): number {
    const { width, height, widths } = this.field;
    if (x < 0 || y < 0 || x >= width || y >= height) return Infinity;
    // (The edge wanders by a pixel here and there.)
    return (widths[this.index(x, y)] ?? Infinity) + (brookNoise(x / 4.5, y / 4.5, 71) - 0.5) * 0.2;
  }

  wet(x: number, y: number): boolean {
    return this.widths(x, y) <= 1;
  }

  ground(x: number, y: number): Ground {
    return this.groundAt(x + this.field.left, y + this.field.top);
  }

  sand(x: number, y: number): boolean {
    return this.ground(x, y) !== 'grass';
  }

  /** A point of the stream (how far along, how far across) in the picture. */
  spot(along: number, across: number): readonly [number, number] {
    const at = Math.max(0, Math.min(this.course.line.length - 1, Math.round(along)));
    const p = this.course.line[at] ?? { x: 0, y: 0 };
    const [dx, dy] = runsAt(this.course.line, at);
    return [p.x - this.field.left - dy * across, p.y - this.field.top + dx * across];
  }

  half(along: number): number {
    return this.course.line[Math.round(along)]?.half ?? 5;
  }

  /** Something solid here: the water stops. */
  solid(x: number, y: number, colour: Rgba): void {
    if (x < 0 || y < 0 || x >= this.field.width || y >= this.field.height) return;
    setPixel(this.canvas, x, y, colour);
    this.foam[this.index(x, y)] = NOT_WATER;
  }

  foamAt(x: number, y: number, amount: number): void {
    const i = this.index(x, y);
    const now = this.foam[i] ?? NOT_WATER;
    if (now === NOT_WATER) return;
    const shade = now >= SHADED ? SHADED : 0;
    this.foam[i] = shade + Math.min(1, Math.max(now - shade, amount));
  }
}
