// Festival evening things: paper lanterns and little flags for the strings across the
// plaza (the string itself is drawn a pixel at a time), the kid's sparkler, and
// fireworks (a rocket with a sparkling tail, then three sizes of burst in three colours, and the
// sparks falling with glittering trails). Lanterns, sparks and fireworks
// give off their own light (drawn untinted by the night).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';

/** The lanterns' and the flags' colours, in the order they hang (light, dark): summer's. */
export const FESTIVAL_PAIRS = [
  ['#e8504a', '#b8343e'],
  ['#ffd84a', '#e8a830'],
  ['#ff9a3a', '#d06a1a'],
  ['#6cc070', '#3e8a4e'],
  ['#5aa0e0', '#3a70b0'],
] as const;
export const FESTIVAL_COLOURS = FESTIVAL_PAIRS.length;
const INK = '#3a2a22';
const SPARK = { bright: '#fff4c0', warm: '#ffd060', stick: '#9a9aa4' };
const BURST_COLOURS = ['#ff6a5a', '#ffd84a', '#7ad0ff'] as const;
/** A burst as it opens: its radius in each frame (map pixels); then a last frame as it falls. */
const BURST_RADII = [6, 12, 17] as const;
/** Falling: the sparks a little further in, dropped this far, trailing glitter above them. */
const FALL = { radius: 15, drop: 3, tail: 2 } as const;

export const FESTIVAL_KEYS = {
  dot: 'festival_dot',
  lantern: (i: number): string => `festival_lantern_${String(i)}`,
  flag: (i: number): string => `festival_flag_${String(i)}`,
  sparkler: 'festival_sparkler',
  pole: 'festival_pole',
  firework: (colour: number, frame: number): string =>
    `festival_firework_${String(colour)}_${String(frame)}`,
  /** A rocket going up, its tail sparkling (two frames, flickering). */
  rocket: 'festival_rocket',
} as const;
export const FIREWORK_COLOURS = BURST_COLOURS.length;
/** The burst opening (one frame per radius), then falling. */
export const FIREWORK_FRAMES = BURST_RADII.length + 1;

function fromRows(rows: readonly string[], colours: Readonly<Record<string, string>>): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      const hex = colours[letter];
      if (hex) setPixel(canvas, x, y, hexToRgba(hex));
    });
  });
  return canvas;
}

/** A round paper lantern on its loop of string, lit from inside. */
function lantern(i: number): PixelCanvas {
  const [light, dark] = FESTIVAL_PAIRS[i] ?? FESTIVAL_PAIRS[0];
  // prettier-ignore
  return fromRows(['..k..', '.kkk.', 'kllDk', 'klwlD', 'kllDk', '.kkk.'], { k: INK, l: light, D: dark, w: SPARK.bright });
}

/** A little triangle of bunting. */
function flag(i: number): PixelCanvas {
  const [light, dark] = FESTIVAL_PAIRS[i] ?? FESTIVAL_PAIRS[0];
  return fromRows(['lllll', '.llD.', '..D..'], { l: light, D: dark });
}

/** A tall thin pole for the strings, a little pennant on top (3 wide, 30 high). */
function pole(): PixelCanvas {
  const rows = [
    '.rr',
    '.rR',
    'kkk',
    ...Array.from({ length: 27 }, (_, i) => (i % 9 === 8 ? 'kdk' : 'kwk')),
  ];
  return fromRows(rows, { k: INK, w: '#a06c3c', d: '#80542c', r: '#e8504a', R: '#b8343e' });
}

/** The sparkler: a star of sparks on a wire, two frames that flicker. */
function sparkler(frame: number): PixelCanvas {
  const rows =
    frame === 0
      ? [
          'x...z...x',
          '..x.x.z..',
          '.z.xxx.x.',
          '..xxzxx..',
          'x.zxxxz.z',
          '..xxxxx..',
          '.x..m..x.',
          '....m....',
          '....m....',
        ]
      : [
          '..z...x..',
          'x...x...z',
          '...xzx...',
          '.zxxxxxz.',
          '..xxzxx..',
          'z..xxx..x',
          '..x.m.z..',
          '....m....',
          '....m....',
        ];
  return fromRows(rows, { x: SPARK.bright, z: SPARK.warm, m: SPARK.stick });
}

/** A burst: a ring of sparks in its colour with a pale inner ring. */
function burst(colour: string, radius: number): PixelCanvas {
  const size = radius * 2 + 3;
  const canvas = createPixelCanvas(size, size);
  const mid = radius + 1;
  const dots = Math.max(12, Math.round(radius * 2.2));
  for (let i = 0; i < dots; i++) {
    const a = (i / dots) * Math.PI * 2;
    for (const [r, hex] of [
      [radius, colour],
      [radius * 0.6, SPARK.bright],
    ] as const) {
      setPixel(
        canvas,
        Math.round(mid + Math.cos(a) * r),
        Math.round(mid + Math.sin(a) * r),
        hexToRgba(hex),
      );
    }
  }
  return canvas;
}

/** The burst fading: each spark dropping, a trail of glitter above it (every other one white). */
function falling(colour: string): PixelCanvas {
  const radius = BURST_RADII[BURST_RADII.length - 1] ?? FALL.radius;
  const size = radius * 2 + 3;
  const canvas = createPixelCanvas(size, size);
  const mid = radius + 1;
  const dots = Math.max(12, Math.round(FALL.radius * 2.2));
  for (let i = 0; i < dots; i++) {
    const a = (i / dots) * Math.PI * 2;
    const x = Math.round(mid + Math.cos(a) * FALL.radius);
    const y = Math.round(mid + Math.sin(a) * FALL.radius) + FALL.drop;
    setPixel(canvas, x, y, hexToRgba(i % 2 === 0 ? SPARK.bright : colour));
    for (let t = 1; t <= FALL.tail; t++) {
      if ((i + t) % 2 === 0) setPixel(canvas, x, y - t, hexToRgba(t === 1 ? colour : SPARK.warm));
    }
  }
  return canvas;
}

/** A rocket: a bright head with a sparkling tail that flickers between two frames. */
function rocket(frame: number): PixelCanvas {
  const rows =
    frame === 0
      ? ['.x.', 'xxx', '.z.', '.z.', 'z..', '.z.', '..z', '...', '.z.', '...']
      : ['.x.', 'xxx', '.z.', '.x.', '..z', '.z.', 'z..', '.z.', '...', 'z..'];
  return fromRows(rows, { x: SPARK.bright, z: SPARK.warm });
}

export function paintFestivalSprites(): SpriteSource[] {
  const dot = createPixelCanvas(1, 1);
  setPixel(dot, 0, 0, hexToRgba(INK));
  return [
    { key: FESTIVAL_KEYS.dot, frames: [dot] },
    ...FESTIVAL_PAIRS.map((_, i) => ({ key: FESTIVAL_KEYS.lantern(i), frames: [lantern(i)] })),
    ...FESTIVAL_PAIRS.map((_, i) => ({ key: FESTIVAL_KEYS.flag(i), frames: [flag(i)] })),
    { key: FESTIVAL_KEYS.sparkler, frames: [sparkler(0), sparkler(1)] },
    { key: FESTIVAL_KEYS.pole, frames: [pole()] },
    ...BURST_COLOURS.flatMap((colour, c) => [
      ...BURST_RADII.map((radius, f) => ({
        key: FESTIVAL_KEYS.firework(c, f),
        frames: [burst(colour, radius)],
      })),
      { key: FESTIVAL_KEYS.firework(c, BURST_RADII.length), frames: [falling(colour)] },
    ]),
    { key: FESTIVAL_KEYS.rocket, frames: [rocket(0), rocket(1)] },
  ];
}
