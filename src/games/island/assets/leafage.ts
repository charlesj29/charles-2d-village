// Leafy crowns, bushes and pines, painted in two steps: the big form first (a few rounded boughs, lit
// from the top-left, each throwing shade on the one behind), then many small leaf clumps laid over
// it back to front, so the light falls on leaves and the rim is leafy too. The outline is coloured, and
// lighter on the lit side.
import type { Rng } from '@/shared/engine/random';
import { fillRect, setPixel, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import type { Ramp } from './palette';

/** One rounded bough of a crown; later ones are in front. */
export interface Bough {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
}

interface LeafClump {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly light: number;
}

/** Clumps are laid on a jittered grid this fine (px), each about this big. */
const SPACING = { x: 3.4, y: 2.7 } as const;
const CLUMP_RADIUS = 2.5;
/** How the light falls on a bough: from the left, from above, and towards the viewer. */
const LIGHT = { x: 0.5, y: 0.72, z: 0.42 } as const;
/** Brighter than this: highlight, light, base, dark; darker still: deep shade. */
const TONES = { highlight: 0.8, light: 0.42, base: -0.02, dark: -0.5 } as const;
const BOUGH_SHADE = 0.42;

const inBough = (b: Bough, x: number, y: number): number =>
  Math.hypot((x - b.x) / b.rx, (y - b.y) / b.ry);

function lightAt(
  boughs: readonly Bough[],
  x: number,
  y: number,
  top: number,
  bottom: number,
): number {
  let front = -1;
  boughs.forEach((b, i) => {
    if (inBough(b, x, y) <= 1) front = i;
  });
  const b = boughs[front];
  if (!b) return -0.2;
  const nx = (x - b.x) / b.rx;
  const ny = (y - b.y) / b.ry;
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  let light = -(nx * LIGHT.x + ny * LIGHT.y) + nz * LIGHT.z;
  // The whole tree is darker towards its foot.
  light -= ((y - top) / (bottom - top) - 0.4) * 0.45;
  // A bough in front keeps the light off this one, just around its edge.
  for (let i = front + 1; i < boughs.length; i++) {
    const other = boughs[i];
    const near = other ? inBough(other, x, y) : 9;
    if (near < 1.35) light -= BOUGH_SHADE * (1.35 - near) * 2.6;
  }
  return light;
}

function clumpsOver(
  boughs: readonly Bough[],
  canvas: PixelCanvas,
  rng: Rng,
  size: number,
): LeafClump[] {
  const top = Math.min(...boughs.map((b) => b.y - b.ry));
  const bottom = Math.max(...boughs.map((b) => b.y + b.ry));
  const clumps: LeafClump[] = [];
  let row = 0;
  for (let y = top; y <= bottom; y += SPACING.y * size, row++) {
    for (
      let x = row % 2 === 0 ? 0 : (SPACING.x * size) / 2;
      x < canvas.width;
      x += SPACING.x * size
    ) {
      const cx = x + rng.range(-0.9, 0.9);
      const cy = y + rng.range(-0.7, 0.7);
      const r = CLUMP_RADIUS * size * rng.range(0.88, 1.18);
      const inside = boughs.some(
        (b) =>
          Math.hypot(
            (cx - b.x) / Math.max(1, b.rx - r * 0.7),
            (cy - b.y) / Math.max(1, b.ry - r * 0.7),
          ) <= 1,
      );
      if (inside)
        clumps.push({
          x: cx,
          y: cy,
          r,
          light: lightAt(boughs, cx, cy, top, bottom) + rng.range(-0.1, 0.1),
        });
    }
  }
  return clumps.sort((a, b) => a.y - b.y);
}

function toneOf(light: number, tones: Ramp): Rgba {
  if (light > TONES.highlight) return tones.highlight;
  if (light > TONES.light) return tones.light;
  if (light > TONES.base) return tones.base;
  return light > TONES.dark ? tones.dark : tones.outline;
}

/** Paints a crown (or a bush) of leaves. `size`: how big the leaf clumps are (1: as a normal tree's). */
export function paintLeafage(
  canvas: PixelCanvas,
  boughs: readonly Bough[],
  tones: Ramp,
  rng: Rng,
  size = 1,
): void {
  const clumps = clumpsOver(boughs, canvas, rng, size);
  const owner = (x: number, y: number): number => {
    for (let i = clumps.length - 1; i >= 0; i--) {
      const c = clumps[i];
      if (c && Math.hypot(x + 0.5 - c.x, (y + 0.5 - c.y) * 1.12) <= c.r) return i;
    }
    return boughs.some((b) => inBough(b, x + 0.5, y + 0.5) < 0.8) ? -2 : -1;
  };
  const owners: number[] = [];
  for (let y = 0; y < canvas.height; y++)
    for (let x = 0; x < canvas.width; x++) owners.push(owner(x, y));
  const at = (x: number, y: number): number =>
    x < 0 || y < 0 || x >= canvas.width || y >= canvas.height
      ? -1
      : (owners[y * canvas.width + x] ?? -1);

  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const own = at(x, y);
      if (own === -1) continue;
      const open = (dx: number, dy: number): boolean => at(x + dx, y + dy) === -1;
      const clump = clumps[own];
      if (open(1, 0) || open(0, 1)) {
        setPixel(canvas, x, y, tones.outline);
        continue;
      }
      if (open(-1, 0) || open(0, -1)) {
        // (The lit rim: softer than the shaded one.)
        setPixel(canvas, x, y, clump && clump.light > TONES.light ? tones.dark : tones.outline);
        continue;
      }
      if (!clump) {
        setPixel(canvas, x, y, tones.outline);
        continue;
      }
      const lx = (x + 0.5 - clump.x) / clump.r;
      const ly = (y + 0.5 - clump.y) / clump.r;
      let light = clump.light - (lx * 0.22 + ly * 0.42);
      // The foot of a clump, where the next one begins, is in its own shade.
      const under = at(x, y + 1);
      if (under !== own && under > own) light -= 0.34;
      setPixel(canvas, x, y, toneOf(light, tones));
    }
  }
}

/** A drooping tier of a pine: how wide it is at its foot. */
export interface Tier {
  readonly top: number;
  readonly foot: number;
  readonly half: number;
}

/** A pine: tiers of drooping boughs, each with a ragged foot that shades the tier below. */
export function paintPine(
  canvas: PixelCanvas,
  middle: number,
  tiers: readonly Tier[],
  tones: Ramp,
  rng: Rng,
): void {
  const ragged = tiers.map((tier) =>
    Array.from({ length: canvas.width }, (_, x) => {
      const out = Math.abs(x + 0.5 - middle) / tier.half;
      // Boughs droop towards their tips, and hang in points.
      return Math.round(
        tier.foot -
          1.4 +
          out * out * 1.8 -
          ((x + (tier.foot % 3)) % 3 === 0 ? 1.2 : 0) +
          rng.range(-0.3, 0.3),
      );
    }),
  );
  const inTier = (i: number, x: number, y: number): boolean => {
    const tier = tiers[i];
    if (!tier || x < 0 || x >= canvas.width || y < tier.top) return false;
    const down = (y + 0.5 - tier.top) / (tier.foot - tier.top);
    return (
      Math.abs(x + 0.5 - middle) <= Math.max(0.6, tier.half * Math.pow(down, 0.82)) &&
      y <= (ragged[i]?.[x] ?? 0)
    );
  };
  // (The topmost tier is in front of the one below it.)
  const tierAt = (x: number, y: number): number => tiers.findIndex((_, i) => inTier(i, x, y));
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const i = tierAt(x, y);
      const tier = tiers[i];
      if (!tier) continue;
      if (tierAt(x + 1, y) < 0 || tierAt(x, y + 1) < 0) {
        setPixel(canvas, x, y, tones.outline);
        continue;
      }
      if (tierAt(x - 1, y) < 0 || tierAt(x, y - 1) < 0) {
        setPixel(canvas, x, y, x < middle - 1 ? tones.dark : tones.outline);
        continue;
      }
      const across = (x + 0.5 - middle) / tier.half;
      const down = (y - tier.top) / (tier.foot - tier.top);
      let light = 0.3 - across * 0.75 + (down - 0.55) * 0.35;
      // Needles: short slanting strokes, one way each side of the trunk.
      const stroke = (x < middle ? x + y : x - y + 64) % 4;
      light += stroke === 0 ? 0.26 : stroke === 2 ? -0.16 : 0;
      // The tips of the boughs catch the light; what lies just under the tier above is dark.
      const foot = ragged[i]?.[x] ?? 0;
      if (foot - y <= 1 && across < 0.25) light += 0.3;
      if (i > 0 && inTier(i - 1, x, y - 1)) light -= 0.9;
      else if (i > 0 && inTier(i - 1, x, y - 2)) light -= 0.45;
      setPixel(canvas, x, y, toneOf(light, tones));
    }
  }
}

export interface TrunkShape {
  readonly left: number;
  readonly width: number;
  readonly top: number;
  readonly bottom: number;
}

/** Bark: lit from the left, grained, flaring into roots that grip the ground. */
export function paintBarkTrunk(
  canvas: PixelCanvas,
  trunk: TrunkShape,
  tones: Ramp,
  rng: Rng,
): void {
  const { left, width, top, bottom } = trunk;
  for (let y = top; y <= bottom; y++) {
    const up = bottom - y;
    const flare = up === 0 ? 2 : up <= 2 ? 1 : 0;
    const from = left - flare;
    const to = left + width - 1 + flare;
    setPixel(canvas, from - 1, y, tones.outline);
    setPixel(canvas, to + 1, y, tones.outline);
    for (let x = from; x <= to; x++) {
      const across = (x - from + 0.5) / (to - from + 1);
      const tone = across < 0.3 ? tones.light : across < 0.62 ? tones.base : tones.dark;
      setPixel(canvas, x, y, tone);
    }
  }
  // Grain: a few long cracks.
  for (let i = 0; i < Math.max(1, Math.floor(width / 3)); i++) {
    const x = left + rng.int(1, Math.max(1, width - 2));
    const y = top + rng.int(3, Math.max(3, bottom - top - 4));
    fillRect(canvas, x, y, 1, Math.min(3, bottom - y - 1), tones.dark);
  }
  // Between the roots, the ground shows.
  if (width >= 4) {
    setPixel(canvas, left + Math.floor(width / 2), bottom, tones.outline);
    setPixel(canvas, left + Math.floor(width / 2), bottom - 1, tones.dark);
  }
}

/** The crown keeps the light off the top of the trunk (`rows` of it), just under the leaves. */
export function shadeUnderCrown(canvas: PixelCanvas, bark: Ramp, rows: number): void {
  const same = (x: number, y: number, c: Rgba): boolean => {
    const i = (y * canvas.width + x) * 4;
    return [0, 1, 2].every((k) => canvas.data[i + k] === c[k]) && canvas.data[i + 3] === 255;
  };
  const isBark = (x: number, y: number): boolean =>
    [bark.light, bark.base, bark.dark].some((c) => same(x, y, c));
  for (let x = 0; x < canvas.width; x++) {
    let y = canvas.height - 1;
    while (y >= 0 && !isBark(x, y)) y--;
    while (y > 0 && (isBark(x, y - 1) || same(x, y - 1, bark.outline))) y--;
    for (let k = 0; k < rows; k++) {
      if (isBark(x, y + k)) setPixel(canvas, x, y + k, k < rows - 1 ? bark.outline : bark.dark);
    }
  }
}
