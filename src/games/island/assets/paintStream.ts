// The brook (see `carveStream.ts`): a tile of running water drawn over the ground (transparent
// outside its banks), its sprite picked by the two sides it runs to. A deep middle with light
// ripples flickering downstream (three frames), a pale shallow band along each side (still ice in
// winter while the middle runs on, see `seasonColours`), a dark water line, then the bank: pebbles
// and grass leaning over it (on a beach, bare sand). Straight pieces sway a little and swell and
// narrow, one way or the other (four variants), always meeting their neighbours in the middle of
// the edge at the same width. Also: where it runs into the lake, the spring it rises from, the
// footbridge. Pure.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hashCoords } from '@/shared/engine/random';
import {
  createPixelCanvas,
  rotateTimes,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';
import {
  mirrored,
  paintFootbridge,
  paintSpring,
  pebble,
  smallPebble,
  transposed,
} from './paintStreamParts';

export type Side = 'n' | 'e' | 's' | 'w';
/** The two sides a brook tile runs to, in the order n, e, s, w. */
export const BROOK_SHAPES = ['ne', 'ns', 'nw', 'es', 'ew', 'sw'] as const;
export type BrookShape = (typeof BROOK_SHAPES)[number];
export type BrookGround = 'grass' | 'sand';

export const BROOK_FRAME_COUNT = 3;
const VARIANTS = 4;
const T = 16;
const MID = 8;
/** Half the water's width (px) where it meets the next tile; straight pieces swell and narrow. */
const HALF_WIDTH = 4.4;
const SWELL = 0.8;
const SWAY = 1.3;
const W = PALETTE.lakeWater;
const SH = PALETTE.lakeShallow;
const GRASS = PALETTE.grass;
const SAND = PALETTE.sand;

export const brookKey = (shape: BrookShape, ground: BrookGround): string =>
  ground === 'sand' ? `brook_${shape}_sand` : `brook_${shape}`;
/** Where the brook meets the lake, by the side it comes from. */
export const brookInletKey = (from: Side): string => `brook_inlet_${from}`;
/** The spring, by the side the brook leaves it. */
export const brookSpringKey = (opensTo: 'e' | 'w'): string => `brook_spring_${opensTo}`;
/** The footbridge, by the way its deck runs (across the brook: the trail's way). */
export const footbridgeKey = (deck: 'ns' | 'ew'): string => `footbridge_${deck}`;
/** Sprites drawn on the brook's clock (its ripples). */
export const isBrookSprite = (key: string): boolean => key.startsWith('brook_');

const unit = (x: number, y: number, salt: number): number => (hashCoords(x, y, salt) % 1000) / 1000;

/** The water's bands by distance from its middle, in widths (1 = the water's edge). */
function bandPainter(ground: BrookGround) {
  const bank = ground === 'sand' ? SAND.dark : GRASS.dark;
  return (c: PixelCanvas, x: number, y: number, d: number): void => {
    const colour =
      d <= 0.3
        ? W.dark
        : d <= 0.6
          ? W.base
          : d <= 1
            ? SH.base
            : d <= 1.24
              ? W.outline
              : d <= 1.48
                ? bank
                : null;
    if (colour) setPixel(c, x, y, colour);
  };
}

/** Distance (px) from a point to a segment. */
function toSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const cx = Math.max(Math.min(px, Math.max(x1, x2)), Math.min(x1, x2));
  const cy = Math.max(Math.min(py, Math.max(y1, y2)), Math.min(y1, y2));
  return Math.hypot(px - cx, py - cy);
}

const ENDS: Readonly<Record<Side, readonly [number, number]>> = {
  n: [MID, -1],
  e: [T + 1, MID],
  s: [MID, T + 1],
  w: [-1, MID],
};

interface Reading {
  /** Distance in widths from the water's middle. */
  readonly d: number;
  /** The water runs up and down here (else across). */
  readonly vertical: boolean;
}

function reading(shape: BrookShape, variant: number, x: number, y: number): Reading {
  const px = x + 0.5;
  const py = y + 0.5;
  const sway = variant & 1 ? SWAY : -SWAY;
  const swell = variant & 2 ? SWELL : -SWELL;
  if (shape === 'ns' || shape === 'ew') {
    const vertical = shape === 'ns';
    const [along, across] = vertical ? [py, px] : [px, py];
    // (Measured between the first and last rows' middles: on the edge rows it is straight and
    // its usual width, as the corners are, so every piece meets every other exactly.)
    const phase = (Math.PI * (along - 0.5)) / (T - 1);
    const middle = MID + sway * Math.sin(phase);
    const half = HALF_WIDTH + swell * Math.sin(2 * phase);
    return { d: Math.abs(across - middle) / half, vertical };
  }
  const [a, b] = [...shape] as [Side, Side];
  const da = toSegment(px, py, MID, MID, ...ENDS[a]);
  const db = toSegment(px, py, MID, MID, ...ENDS[b]);
  const nearer = da <= db ? a : b;
  return { d: Math.min(da, db) / HALF_WIDTH, vertical: nearer === 'n' || nearer === 's' };
}

/** Light streaks in the deep middle, a different scatter each frame (they flicker downstream). */
function ripples(
  c: PixelCanvas,
  at: (x: number, y: number) => Reading,
  salt: number,
  frame: number,
): void {
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      const here = at(x, y);
      if (here.d > 0.5 || unit(x, y, salt + frame * 977) > 0.07) continue;
      const [nx, ny] = here.vertical ? [x, y + 1] : [x + 1, y];
      setPixel(c, x, y, W.light);
      if (nx < T && ny < T && at(nx, ny).d <= 0.55) setPixel(c, nx, ny, W.highlight);
    }
  }
}

function paintBrookTile(
  shape: BrookShape,
  ground: BrookGround,
  variant: number,
  frame: number,
): PixelCanvas {
  const c = createPixelCanvas(T, T);
  const salt = BROOK_SHAPES.indexOf(shape) * 7 + variant * 131 + (ground === 'sand' ? 53 : 0);
  const at = (x: number, y: number): Reading => reading(shape, variant, x, y);
  const band = bandPainter(ground);
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      const { d } = at(x, y);
      band(c, x, y, d);
      // Glints on the shallows (the same every frame: still shine on the ice in winter).
      if (d > 0.65 && d < 0.95 && unit(x, y, salt + 11) < 0.05) setPixel(c, x, y, SH.light);
    }
  }
  ripples(c, at, salt, frame);
  // A few stones on the banks, spaced out (now this side, now that), clear of the tile's edges
  // (so the next tile's water meets this one's).
  const placed: { x: number; y: number }[] = [];
  for (let y = 2; y < T - 3; y++) {
    for (let x = 3; x < T - 3; x++) {
      const { d } = at(x, y);
      if (d < 1.02 || d > 1.3 || unit(x, y, salt + 3) > 0.13) continue;
      if (placed.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 8)) continue;
      placed.push({ x, y });
      if (unit(x, y, salt + 5) < 0.5) pebble(c, x, y);
      else smallPebble(c, x, y);
    }
  }
  if (ground === 'sand') return c;
  // Grass leaning over the banks between the stones.
  for (let y = 2; y < T; y++) {
    for (let x = 1; x < T - 1; x++) {
      const { d } = at(x, y);
      if (d < 1.25 || d > 1.5 || unit(x, y, salt + 9) > 0.1) continue;
      if (placed.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 4)) continue;
      setPixel(c, x, y, GRASS.light);
      setPixel(c, x, y - 1, GRASS.highlight);
    }
  }
  return c;
}

/** The last row with banks: below it the brook is in the lake. */
const INLET_BANKS = 6;

/**
 * Over the lake's first tile, the brook coming in from the top: it widens, then its water thins out
 * into the lake's (transparent below).
 */
function paintInlet(frame: number): PixelCanvas {
  const c = createPixelCanvas(T, T);
  const at = (x: number, y: number): Reading => {
    const widen = 1 + 1.4 * Math.max(0, (y + 0.5 - 2) / 10);
    return { d: Math.abs(x + 0.5 - MID) / (HALF_WIDTH * widen), vertical: true };
  };
  // Past its banks the brook's water fans out and thins into the lake's own colours.
  const fan = (x: number, y: number): number =>
    Math.hypot((x + 0.5 - MID) / 7.5, (y - INLET_BANKS) / 6);
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      const { d } = at(x, y);
      if (y > INLET_BANKS) {
        const out = fan(x, y);
        const thins = out > 0.75 ? (x + y) % 2 === 0 && y % 2 === 0 : (x + y) % 2 === 0;
        if (out <= 1 && (out < 0.45 || thins)) setPixel(c, x, y, SH.base);
      } else if (d <= 1) setPixel(c, x, y, d > 0.6 ? SH.base : W.base);
      else if (d <= 1.24) setPixel(c, x, y, W.outline);
    }
  }
  ripples(c, (x, y) => (y <= INLET_BANKS ? at(x, y) : { d: 1, vertical: true }), 0x1e7, frame);
  return c;
}

const frames = (paint: (frame: number) => PixelCanvas): PixelCanvas[] =>
  Array.from({ length: BROOK_FRAME_COUNT }, (_, frame) => paint(frame));

const SIDE_TURNS: Readonly<Record<Side, number>> = { n: 0, e: 1, s: 2, w: 3 };

export function paintStreamSprites(): SpriteSource[] {
  const tiles = (['grass', 'sand'] as const).flatMap((ground) =>
    BROOK_SHAPES.flatMap((shape) =>
      Array.from({ length: VARIANTS }, (_, variant) => ({
        key: `${brookKey(shape, ground)}.${String(variant)}`,
        frames: frames((frame) => paintBrookTile(shape, ground, variant, frame)),
      })),
    ),
  );
  const inlets = (Object.keys(SIDE_TURNS) as Side[]).map((from) => ({
    key: brookInletKey(from),
    frames: frames((frame) => rotateTimes(paintInlet(frame), SIDE_TURNS[from])),
  }));
  const spring = frames((frame) => paintSpring(bandPainter('grass'), HALF_WIDTH, frame));
  const bridge = paintFootbridge();
  return [
    ...tiles,
    ...inlets,
    { key: brookSpringKey('w'), frames: spring },
    { key: brookSpringKey('e'), frames: spring.map(mirrored) },
    { key: footbridgeKey('ns'), frames: [bridge] },
    { key: footbridgeKey('ew'), frames: [transposed(bridge)] },
  ];
}
