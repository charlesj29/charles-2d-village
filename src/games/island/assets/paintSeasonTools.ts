// The keeper's doorstep chore through the year (the broom is summer's, in paintChoreProps.ts): a
// watering can for the flowers in spring, a rake for the leaves in autumn, a snow shovel in winter.
// Each is seen from the side facing right, the size of the broom with the hands at its top-left
// corner, and moves through four frames as the broom does. And what is left beside the door once
// she's done: a heap of raked leaves, a heap of shovelled snow (flat, on the ground).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { BROOM_FRAME_COUNT, BROOM_SPRITE } from './paintChoreProps';
import { stamp } from './paint';

export const SEASON_TOOL_KEYS = {
  can: 'chore_watering_can',
  rake: 'chore_rake',
  shovel: 'chore_snow_shovel',
  leafHeap: 'chore_leaf_heap',
  snowHeap: 'chore_snow_heap',
} as const;

const C = {
  o: hexToRgba('#4a2e1c'), // outline
  h: hexToRgba('#7a4a28'), // wooden handle
  m: hexToRgba('#8c8c94'), // metal
  M: hexToRgba('#b4b8c4'), // metal, lit
  k: hexToRgba('#5c6068'), // metal, shaded
  g: hexToRgba('#4f9a6a'), // the can's green paint
  G: hexToRgba('#7cc08a'),
  D: hexToRgba('#336a4a'),
  w: hexToRgba('#7cc4f0'), // water drops
  r: hexToRgba('#d8682c'), // leaves
  y: hexToRgba('#e8a830'),
  R: hexToRgba('#a8402a'),
  s: hexToRgba('#ffffff'), // snow
  S: hexToRgba('#dce6f2'),
  b: hexToRgba('#b8c8dc'),
  B: hexToRgba('#8ea2bc'), // the heap's shaded foot, so it shows on snowy ground
} as const satisfies Readonly<Record<string, Rgba>>;

const canvasOf = (): PixelCanvas => createPixelCanvas(BROOM_SPRITE.width, BROOM_SPRITE.height);

function put(c: PixelCanvas, x: number, y: number, colour: Rgba): void {
  if (x >= 0 && y >= 0 && x < c.width && y < c.height) setPixel(c, x, y, colour);
}

/** A handle from the hands (top left) down to (x, y), unbroken however flat it lies. */
function handle(c: PixelCanvas, toX: number, toY: number): void {
  const steps = Math.max(toX - 1, toY, 1);
  for (let i = 0; i <= steps; i++) {
    put(c, Math.round(1 + ((toX - 1) * i) / steps), Math.round((toY * i) / steps), C.h);
  }
}

/** Where the head is in each frame: a stroke forward, then back (as the broom's). */
const TIPS = [6, 9, 12, 9] as const;

/** Raking: the tines drawn along the ground, leaves gathering ahead of them. */
function rakeFrame(tipX: number, frame: number): PixelCanvas {
  const c = canvasOf();
  handle(c, tipX, 6);
  // The head: a bar across the handle's foot, tines down from it.
  for (let x = tipX - 2; x <= tipX + 2; x++) put(c, x, 7, C.m);
  put(c, tipX - 2, 7, C.k);
  for (let x = tipX - 2; x <= tipX + 2; x += 2) put(c, x, 8, C.k);
  // Leaves heaped in front of the tines, tumbling at the end of a stroke.
  const leaves: readonly (readonly [number, number, Rgba])[] = [
    [tipX + 3, 9, C.r],
    [tipX + 4, 9, C.y],
    [tipX + 3, 8, C.R],
    [tipX + 5, 9, C.r],
  ];
  for (const [x, y, colour] of leaves) put(c, x, y, colour);
  if (frame === 2) put(c, tipX + 6, 7, C.y);
  return c;
}

/** Shovelling: blade down on the snow, lifted full, tossed aside, back down. */
const SHOVEL_POSES = [
  { tip: 9, lift: 0, full: false, toss: false },
  { tip: 10, lift: 0, full: true, toss: false },
  { tip: 11, lift: 2, full: true, toss: false },
  { tip: 12, lift: 3, full: false, toss: true },
] as const;

function shovelFrame(pose: (typeof SHOVEL_POSES)[number]): PixelCanvas {
  const c = canvasOf();
  const bladeY = 7 - pose.lift;
  handle(c, pose.tip, bladeY - 1);
  // The blade: flat, a lit edge along the top.
  for (let x = pose.tip - 1; x <= pose.tip + 2; x++) {
    put(c, x, bladeY, C.M);
    put(c, x, bladeY + 1, C.m);
  }
  put(c, pose.tip + 2, bladeY + 1, C.k);
  if (pose.full) {
    for (let x = pose.tip - 1; x <= pose.tip + 2; x++) put(c, x, bladeY - 1, C.s);
    put(c, pose.tip, bladeY - 2, C.S);
  }
  if (pose.toss) {
    // A spray of snow thrown forward.
    for (const [x, y] of [
      [pose.tip + 3, bladeY - 2],
      [pose.tip + 2, bladeY - 3],
      [pose.tip + 3, bladeY - 4],
    ] as const) {
      put(c, x, y, C.s);
    }
    put(c, pose.tip + 1, bladeY - 3, C.S);
  }
  // Snow on the ground where the blade works.
  if (pose.lift === 0) for (let x = pose.tip + 3; x <= pose.tip + 4; x++) put(c, x, 9, C.S);
  return c;
}

// prettier-ignore
const CAN = [
  '.ooo.......',
  'o...o......',
  'oGGGGo....o',
  'ogGggo...oo',
  'ogggggooo..',
  'oDDDDDo....',
  '.ooooo.....',
];
/** Where the water leaves the spout's rose. */
const ROSE = { x: 11, y: 3 } as const;
const DROP_FALL_PX = 6;

/** Watering: the can tipping a little with each pour, drops falling from its rose. */
function canFrame(frame: number): PixelCanvas {
  const c = canvasOf();
  const dip = frame % 2;
  stamp(c, 1, dip, CAN, { o: C.o, g: C.g, G: C.G, D: C.D });
  for (let k = 0; k < 3; k++) {
    const fall = (k * 2 + frame * 2) % DROP_FALL_PX;
    put(c, ROSE.x + (k % 2), ROSE.y + dip + 1 + fall, C.w);
  }
  return c;
}

// prettier-ignore
const LEAF_HEAP = [
  '...ryr...',
  '.rRyrrRy.',
  'ryrRyryrR',
  'RrryRrrRr',
  '.RRrRRRR.',
];
// prettier-ignore
const SNOW_HEAP = [
  '...sss...',
  '.bsssssS.',
  'bssssSSSb',
  'BSsSSSbbB',
  '.BBBBBBB.',
];

function heap(rows: readonly string[]): PixelCanvas {
  const c = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  stamp(c, 0, 0, rows, C);
  return c;
}

export function paintSeasonToolSprites(): SpriteSource[] {
  const frames = Array.from({ length: BROOM_FRAME_COUNT }, (_, i) => i);
  return [
    { key: SEASON_TOOL_KEYS.rake, frames: TIPS.map((tip, i) => rakeFrame(tip, i)) },
    { key: SEASON_TOOL_KEYS.shovel, frames: SHOVEL_POSES.map(shovelFrame) },
    { key: SEASON_TOOL_KEYS.can, frames: frames.map(canFrame) },
    { key: SEASON_TOOL_KEYS.leafHeap, frames: [heap(LEAF_HEAP)] },
    { key: SEASON_TOOL_KEYS.snowHeap, frames: [heap(SNOW_HEAP)] },
  ];
}
