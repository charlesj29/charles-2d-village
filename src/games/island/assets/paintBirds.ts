// Little birds, soft and round like the rabbits: a plump ball of a body with
// the head tucked into it, a stubby tail, a dot of an eye, a rosy cheek and a
// tiny beak. Two colours (a brown sparrow and a blue tit), seen from the side
// facing left (mirrored for right), with six frames: stand, blink, peck, wings
// up, wings down, and fluffed up into a ball (sheltering from the rain). And, seen from above, a
// seagull gliding or flapping, and a goose flying south (wings out, up and down).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type Rgba } from '@/shared/render/pixelCanvas';
import { paintCreature } from './paintCreature';
import { capsule, ellipse, outline, put, softGrid, type SoftGrid } from './softShapes';

export const BIRD_FRAMES = {
  stand: 0,
  blink: 1,
  peck: 2,
  wingsUp: 3,
  wingsDown: 4,
  fluffed: 5,
} as const;
export const BIRD_FRAME_COUNT = 6;
export const BIRD_COLORS = ['brown', 'blue'] as const;
export type BirdColor = (typeof BIRD_COLORS)[number];
export const birdKey = (color: BirdColor): string => `bird_${color}`;
export const GULL_KEYS = { glide: 'gull_glide', flap: 'gull_flap' } as const;
/** A goose's wing beat, seen from above: out, up (tips forward) and down (tips back). */
export const GOOSE_KEYS = { out: 'goose_out', up: 'goose_up', down: 'goose_down' } as const;
export type GooseWings = keyof typeof GOOSE_KEYS;

const BIRD_W = 12;
const BIRD_H = 11;

/** Fluffed up into a round ball against the rain, head sunk in, feet hidden. */
function fluffed(): SoftGrid {
  const g = softGrid(BIRD_W, BIRD_H);
  capsule(g, 8.6, 6.4, 10, 4.6, 0.9, 'k'); // the tail
  ellipse(g, 6, 7.2, 3.9, 3.4, 'w', 's');
  ellipse(g, 5.4, 8.4, 2.6, 1.8, 'b'); // the belly
  ellipse(g, 4.4, 5.4, 2.6, 2.3, 'w'); // the head, sunk into the feathers
  ellipse(g, 7.4, 7.2, 2, 1.4, 'k'); // the folded wing
  put(g, 7, 7, 'w'); // a pale bar across it
  put(g, 8, 8, 'w');
  put(g, 1.8, 6, 'y'); // beak
  put(g, 3.6, 5, 'e');
  put(g, 4.1, 6.2, 'p'); // a rosy cheek
  outline(g);
  return g;
}

/** A small bird facing left; feet on the bottom row. */
function bird(frame: number, color: BirdColor): SoftGrid {
  const g = softGrid(BIRD_W, BIRD_H);
  const flying = frame === BIRD_FRAMES.wingsUp || frame === BIRD_FRAMES.wingsDown;
  const peck = frame === BIRD_FRAMES.peck;
  if (frame === BIRD_FRAMES.fluffed) return fluffed();
  const by = flying ? 6 : 6.3;
  if (!flying) {
    put(g, 5, 10, 'l');
    put(g, 7, 10, 'l');
  }
  capsule(g, 8.5, by - 0.5, 10, by - 3, 0.9, 'k'); // the tail
  ellipse(g, 5.9, by, 3.9, 3.4, 'w', 's');
  ellipse(g, 5.4, by + 1.2, 2.8, 2, 'b'); // the belly
  const hx = peck ? 3.4 : 4;
  const hy = peck ? by + 0.8 : by - 2.2;
  ellipse(g, hx, hy, 2.5, 2.3, 'w');
  if (frame === BIRD_FRAMES.wingsUp) capsule(g, 6.6, by - 1, 8, by - 4.6, 1.2, 'k');
  else if (frame === BIRD_FRAMES.wingsDown) capsule(g, 6.6, by, 8, by + 3.4, 1.2, 'k');
  else {
    ellipse(g, 7.4, by + 0.2, 2.1, 1.4, 'k'); // the folded wing, a pale bar across it
    put(g, 7, by, 'w');
    put(g, 8, by + 1, 'w');
  }
  put(g, hx - 2.6, hy + 0.5, 'y'); // beak
  if (color === 'blue') capsule(g, hx - 0.6, hy - 1.6, hx + 1, hy - 1.6, 0.5, 'k'); // the blue tit's cap
  put(g, hx - 0.8, hy - 0.4, frame === BIRD_FRAMES.blink ? 'w' : 'e');
  put(g, hx - 0.3, hy + 0.8, 'p'); // a rosy cheek
  outline(g);
  return g;
}

/** Painted as they are: the eye, the beak and the legs. */
const DETAILS = 'eyl';

const BIRD_COATS: Readonly<Record<BirdColor, Readonly<Record<string, Rgba>>>> = {
  brown: {
    w: hexToRgba('#c69768'),
    s: hexToRgba('#a5774e'),
    b: hexToRgba('#f6e8d0'),
    k: hexToRgba('#86593a'),
    e: hexToRgba('#231812'),
    y: hexToRgba('#f2a943'),
    p: hexToRgba('#f2a7a0'),
    l: hexToRgba('#c98550'),
  },
  blue: {
    w: hexToRgba('#7fb2e6'),
    s: hexToRgba('#5d8fc6'),
    b: hexToRgba('#fbe58a'),
    k: hexToRgba('#4a6fa8'),
    e: hexToRgba('#1b1f2e'),
    y: hexToRgba('#f2a943'),
    p: hexToRgba('#f5a9b4'),
    l: hexToRgba('#9a7a6a'),
  },
};

/** A seagull overhead, wings spread: white body, grey wings with darker tips. */
function gull(flap: boolean): SoftGrid {
  const g = softGrid(17, 9);
  const mid = 8;
  const tipY = flap ? 2.2 : 3.2;
  for (const side of [-1, 1]) {
    capsule(g, mid, 4.4, mid + side * 6, tipY, 1.2, 'k');
    capsule(g, mid, 4.4, mid + side * 4.6, tipY + 0.4, 1.2, 'w');
  }
  for (const side of [-1, 1]) put(g, mid + side * 3, tipY + 1.8, 's'); // the folds of the feathers
  ellipse(g, mid, 5, 2.3, 3, 'b');
  put(g, mid, 1.6, 'y');
  outline(g);
  return g;
}

const GULL_COLORS: Readonly<Record<string, Rgba>> = {
  w: hexToRgba('#d9e0e6'),
  k: hexToRgba('#7d8792'),
  s: hexToRgba('#b4bec8'),
  b: hexToRgba('#ffffff'),
  y: hexToRgba('#f2b84a'),
};

/** Where a goose's wing tips are in each pose (x out from the middle, y down the sprite). */
const GOOSE_TIPS: Readonly<Record<GooseWings, readonly [out: number, y: number]>> = {
  out: [6.6, 5.4],
  up: [5.6, 7.4],
  down: [6, 3.4],
};

/**
 * A goose overhead flying south (head down the sprite): a long black neck and head with a pale
 * chin, a grey-brown back and wings darker at the tips, a pale band before the dark tail.
 */
function goose(wings: GooseWings): SoftGrid {
  const g = softGrid(17, 14);
  const [out, tipY] = GOOSE_TIPS[wings];
  const mid = 8;
  capsule(g, mid, 5, mid - out, tipY, 1.1, 'k');
  capsule(g, mid, 5, mid + out, tipY, 1.1, 'k');
  capsule(g, mid, 5, mid - out * 0.55, tipY - 0.2, 1.2, 'w');
  capsule(g, mid, 5, mid + out * 0.55, tipY - 0.2, 1.2, 'w');
  ellipse(g, mid, 4.6, 2.2, 2.9, 'b');
  put(g, mid, 1.6, 't');
  put(g, mid, 1, 'n');
  capsule(g, mid, 7.4, mid, 10, 0.6, 'n');
  ellipse(g, mid, 11, 1, 1.1, 'n');
  put(g, mid, 10.4, 'c');
  outline(g);
  return g;
}

const GOOSE_COLORS: Readonly<Record<string, Rgba>> = {
  k: hexToRgba('#655c52'),
  w: hexToRgba('#8b8173'),
  b: hexToRgba('#7a7064'),
  t: hexToRgba('#e6e1d6'),
  n: hexToRgba('#26262a'),
  c: hexToRgba('#e9e5dc'),
};

export function paintBirdSprites(): SpriteSource[] {
  return [
    ...BIRD_COLORS.map((color) => ({
      key: birdKey(color),
      frames: Array.from({ length: BIRD_FRAME_COUNT }, (_, frame) =>
        paintCreature(bird(frame, color), BIRD_COATS[color], DETAILS),
      ),
    })),
    { key: GULL_KEYS.glide, frames: [paintCreature(gull(false), GULL_COLORS)] },
    { key: GULL_KEYS.flap, frames: [paintCreature(gull(true), GULL_COLORS)] },
    ...(Object.keys(GOOSE_KEYS) as GooseWings[]).map((wings) => ({
      key: GOOSE_KEYS[wings],
      frames: [paintCreature(goose(wings), GOOSE_COLORS)],
    })),
  ];
}
