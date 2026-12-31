// Stones: a few rounded lumps cut into flat faces, lit from the top-left, with a crack, pale grain and
// moss on the tops of some.
import type { Rng } from '@/shared/engine/random';
import { setPixel, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import type { Ramp } from './palette';
import { PALETTE } from './palette';

export interface Lump {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
}

/** Faces round a stone: the light falls on each as one, not smoothly round. */
const FACES = 5;
const LIGHT = { x: -0.5, y: -0.8 } as const;

function faceLight(lump: Lump, x: number, y: number, turn: number): number {
  const nx = (x - lump.x) / lump.rx;
  const ny = (y - lump.y) / lump.ry;
  const out = Math.hypot(nx, ny);
  if (Math.hypot(nx + 0.12, (ny + 0.34) * 1.5) < 0.5) return 0.5; // the flat top
  const step = (Math.PI * 2) / FACES;
  const angle = Math.round((Math.atan2(ny, nx) - turn) / step) * step + turn;
  const steep = out > 0.72 ? 1 : 0.62;
  return (Math.cos(angle) * LIGHT.x + Math.sin(angle) * LIGHT.y) * steep + 0.1;
}

const toneOf = (light: number, tones: Ramp): Rgba =>
  light > 0.72
    ? tones.highlight
    : light > 0.3
      ? tones.light
      : light > -0.12
        ? tones.base
        : light > -0.72
          ? tones.dark
          : tones.outline;

/** Paints a stone (or a few together, the last in front). `mossy`: 0 (bare) to 1. */
export function paintStone(
  canvas: PixelCanvas,
  lumps: readonly Lump[],
  tones: Ramp,
  rng: Rng,
  mossy = 0,
): void {
  const turns = lumps.map(() => rng.range(0, 1));
  const inside = (lump: Lump, x: number, y: number): boolean =>
    Math.pow(Math.abs((x + 0.5 - lump.x) / lump.rx), 2.4) +
      Math.pow(Math.abs((y + 0.5 - lump.y) / lump.ry), 2.4) <=
    1;
  const front = (x: number, y: number): number => lumps.findLastIndex((l) => inside(l, x, y));
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const own = front(x, y);
      const lump = lumps[own];
      if (!lump) continue;
      let light = faceLight(lump, x + 0.5, y + 0.5, turns[own] ?? 0);
      // Where another stone stands in front, its shade.
      if ([front(x + 1, y), front(x, y + 1)].some((other) => other > own)) light = -0.8;
      if (light > -0.5 && rng.chance(0.07)) light -= 0.4;
      setPixel(canvas, x, y, toneOf(light, tones));
      const down = (y + 0.5 - (lump.y - lump.ry)) / (lump.ry * 2);
      const wave = Math.sin(x * 1.7 + own * 2) * 0.1 + Math.sin(x * 0.8) * 0.08;
      if (mossy > 0 && down + wave < mossy * 0.5) {
        const { light: lit, base, dark, highlight } = PALETTE.moss;
        const edge = down + wave > mossy * 0.38;
        const speck = (x * 3 + y * 5) % 7 === 0;
        setPixel(canvas, x, y, edge ? dark : speck ? highlight : down < 0.3 ? lit : base);
      }
    }
  }
}

/** A thin crack running down from (x, y). */
export function crack(
  canvas: PixelCanvas,
  x: number,
  y: number,
  steps: readonly number[],
  tones: Ramp,
): void {
  let at = x;
  steps.forEach((dx, i) => {
    at += dx;
    setPixel(canvas, at, y + i, tones.dark);
  });
}
