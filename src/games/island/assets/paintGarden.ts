// The gardens' things: the flower borders along the foot of the houses' walls (`GARDEN_BORDER_KEY`, a
// few kinds, tall at the back and low in front), and what each house has standing outside. Painted as
// in summer; the flowers and leaves turn with the year like the square's beds (`seasonTurns`).
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { paintLeafCrown, type Clump } from './foliage';
import { fillEllipse, insideEllipse, TILE_PX } from './paint';
import { BED_FLOWERS } from './paintFlowerBeds';
import { PALETTE } from './palette';
import { board, rimAround } from './timber';

/** Flowers right under a house's wall are drawn as a border (`render/objectSpriteKeys`). */
export const GARDEN_BORDER_KEY = 'garden_border';
export const GARDEN_BORDER_COUNT = 4;

const rngFor = (key: string): Rng => createRng(hashString(key));
const c = hexToRgba;
const BLOOMS = [
  [c(BED_FLOWERS.first), c(BED_FLOWERS.firstLight)],
  [c(BED_FLOWERS.second), c(BED_FLOWERS.secondLight)],
  [c(BED_FLOWERS.third), c(BED_FLOWERS.thirdLight)],
] as const;
type Bloom = 0 | 1 | 2;

const px = (canvas: PixelCanvas, x: number, y: number, colour: Rgba): void =>
  setPixel(canvas, x, y, colour);

/** A small round flower, lit from the top left. */
function bloom(canvas: PixelCanvas, x: number, y: number, kind: Bloom): void {
  const [base, light] = BLOOMS[kind];
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [2, 1],
    [1, 2],
    [2, 2],
  ] as const) {
    px(canvas, x + dx, y + dy, base);
  }
  px(canvas, x + 1, y, light);
  px(canvas, x, y + 1, light);
  px(canvas, x + 1, y + 1, light);
}

/** A tall spire of little flowers (foxgloves, delphiniums), thinner towards its tip. */
function spire(canvas: PixelCanvas, x: number, top: number, foot: number, kind: Bloom): void {
  const [base, light] = BLOOMS[kind];
  for (let y = top; y <= foot; y++) {
    px(canvas, x, y, (y - top) % 2 === 0 ? light : base);
    if (y > top + 1) px(canvas, x + 1, y, base);
    if (y > top + 3) px(canvas, x - 1, y, (y - top) % 3 === 0 ? base : light);
  }
}

const BORDER = { width: TILE_PX, height: 20 } as const;
/** Each kind: its spires (x, top), then its round flowers (x, y). */
const BORDERS: readonly {
  readonly spires: readonly (readonly [x: number, top: number, kind: Bloom])[];
  readonly blooms: readonly (readonly [x: number, y: number, kind: Bloom])[];
}[] = [
  {
    spires: [
      [4, 1, 2],
      [11, 3, 2],
    ],
    blooms: [
      [6, 8, 1],
      [0, 11, 0],
      [9, 12, 0],
      [4, 13, 1],
      [13, 10, 1],
    ],
  },
  {
    spires: [[8, 1, 0]],
    blooms: [
      [1, 7, 1],
      [12, 7, 2],
      [4, 11, 2],
      [9, 12, 1],
      [0, 13, 0],
      [13, 13, 0],
    ],
  },
  {
    spires: [
      [2, 4, 0],
      [13, 2, 2],
    ],
    blooms: [
      [6, 6, 0],
      [4, 11, 1],
      [9, 10, 2],
      [0, 12, 2],
      [12, 13, 1],
    ],
  },
  {
    spires: [
      [6, 3, 2],
      [9, 1, 2],
    ],
    blooms: [
      [1, 8, 0],
      [12, 8, 1],
      [3, 13, 1],
      [7, 12, 0],
      [11, 13, 2],
    ],
  },
];

function border(index: number): PixelCanvas {
  const canvas = createPixelCanvas(BORDER.width, BORDER.height);
  const rng = rngFor(`${GARDEN_BORDER_KEY}.${String(index)}`);
  const clumps: Clump[] = [];
  for (const [cy, from] of [
    [10, 1],
    [14, 3],
  ] as const) {
    for (let x = from; x < BORDER.width; x += 4.5) {
      clumps.push({ cx: x + rng.range(-0.6, 0.6), cy: cy + rng.range(-1, 1), r: 3.2 });
    }
  }
  paintLeafCrown(canvas, clumps, { cx: 8, cy: 9, rx: 12, ry: 9 }, PALETTE.leafy);
  const kind = BORDERS[index];
  kind?.spires.forEach(([x, top, flower]) => {
    for (let y = top + 6; y < 12; y++) px(canvas, x, y, PALETTE.leafy.dark);
    spire(canvas, x, top, top + 7, flower);
  });
  kind?.blooms.forEach(([x, y, flower]) => bloom(canvas, x, y, flower));
  return canvas;
}

/** A spoked wheel. */
function wheel(canvas: PixelCanvas, cx: number, cy: number, r: number, tyre: Rgba, spoke: Rgba) {
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) {
    for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
      const far = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (far <= r && far > r - 1.25) px(canvas, x, y, tyre);
      else if (far <= r - 1.25) {
        const [dx, dy] = [Math.floor(x + 0.5 - cx), Math.floor(y + 0.5 - cy)];
        if (dx === 0 || dy === 0 || far < 1) px(canvas, x, y, spoke);
      }
    }
  }
}

/** A straight line of pixels. */
function line(
  canvas: PixelCanvas,
  from: readonly [number, number],
  to: readonly [number, number],
  colour: Rgba,
): void {
  const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]), 1);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    px(
      canvas,
      Math.round(from[0] + (to[0] - from[0]) * t),
      Math.round(from[1] + (to[1] - from[1]) * t),
      colour,
    );
  }
}

/** 32×24: the baker's delivery bicycle, baguettes in the basket over the front wheel. */
function bicycle(): PixelCanvas {
  const canvas = createPixelCanvas(32, 24);
  const { terracotta, charcoal, thatch, heartwood, roof } = PALETTE;
  const spoke = PALETTE.cottage.stoneLight;
  wheel(canvas, 8, 17.5, 5, charcoal.dark, spoke);
  wheel(canvas, 24, 17.5, 5, charcoal.dark, spoke);
  // The frame, the chain wheel, the fork.
  line(canvas, [8, 17], [12, 10], roof.base);
  line(canvas, [8, 17], [15, 17], roof.dark);
  line(canvas, [12, 10], [15, 17], roof.base);
  line(canvas, [12, 11], [20, 10], roof.light);
  line(canvas, [15, 17], [20, 11], roof.base);
  line(canvas, [20, 8], [23, 17], roof.light);
  fillRect(canvas, 14, 16, 3, 3, charcoal.light);
  // Saddle and handlebars.
  fillRect(canvas, 10, 8, 5, 2, PALETTE.bark.base);
  fillRect(canvas, 10, 8, 4, 1, PALETTE.bark.highlight);
  line(canvas, [20, 8], [19, 6], charcoal.light);
  fillRect(canvas, 17, 5, 4, 1, charcoal.base);
  // The basket, and what's in it.
  for (const [x, tip, tone] of [
    [23, 1, terracotta.light],
    [25, 0, thatch.light],
    [27, 2, terracotta.light],
  ] as const) {
    fillRect(canvas, x, tip, 2, 7, tone);
    px(canvas, x, tip, thatch.highlight);
    px(canvas, x + 1, tip + 2, terracotta.base);
    px(canvas, x + 1, tip + 4, terracotta.base);
  }
  fillRect(canvas, 21, 6, 10, 6, heartwood.dark);
  for (let y = 6; y < 12; y++) {
    for (let x = 21; x < 31; x++) {
      if ((x + y) % 2 === 0) px(canvas, x, y, heartwood.base);
    }
  }
  fillRect(canvas, 21, 6, 10, 1, heartwood.light);
  rimAround(canvas);
  return canvas;
}

/** 32×22: an old wheelbarrow, planted up with flowers. */
function flowerBarrow(): PixelCanvas {
  const canvas = createPixelCanvas(32, 24);
  const wood = PALETTE.weathered;
  const rng = rngFor('flower_barrow');
  // The handles and the leg, then the wheel.
  line(canvas, [20, 15], [30, 11], wood.dark);
  line(canvas, [20, 16], [30, 12], wood.outline);
  fillRect(canvas, 20, 16, 2, 6, wood.dark);
  wheel(canvas, 6, 18.5, 4, PALETTE.charcoal.base, wood.light);
  // The box, wider at the top.
  for (let y = 11; y < 18; y++) {
    const inset = Math.floor((y - 11) / 2);
    board(canvas, 4 + inset, y, 20 - inset * 2, 1, { ...wood, light: wood.base }, rng);
  }
  fillRect(canvas, 7, 14, 14, 1, wood.dark);
  board(canvas, 3, 10, 22, 2, wood, rng);
  rimAround(canvas);
  const clumps: Clump[] = [6, 10, 14, 18, 22].map((x, i) => ({
    cx: x,
    cy: 7 + (i % 2),
    r: 3.6,
  }));
  paintLeafCrown(canvas, clumps, { cx: 14, cy: 8, rx: 13, ry: 6 }, PALETTE.leafy);
  const heads: readonly (readonly [number, number, Bloom])[] = [
    [3, 5, 0],
    [7, 3, 1],
    [11, 5, 2],
    [14, 2, 0],
    [18, 4, 1],
    [21, 6, 2],
    [5, 8, 2],
    [15, 7, 1],
  ];
  heads.forEach(([x, y, kind]) => bloom(canvas, x, y, kind));
  return canvas;
}

/** 16×22: a stone bird bath, its water catching the sky. */
function birdBath(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, 22);
  const stone = PALETTE.rock;
  // The foot and the stem.
  fillRect(canvas, 4, 18, 8, 2, stone.base);
  fillRect(canvas, 4, 18, 7, 1, stone.light);
  fillRect(canvas, 6, 10, 4, 8, stone.base);
  fillRect(canvas, 6, 10, 1, 8, stone.light);
  fillRect(canvas, 9, 10, 1, 8, stone.dark);
  // The basin: its bowl below, then the rim with the water in it.
  fillEllipse(canvas, 8, 8.5, 6, 3.5, stone.dark);
  fillEllipse(canvas, 8, 6, 7, 3.5, stone.light);
  fillEllipse(canvas, 8, 6, 5.5, 2.3, PALETTE.lakeShallow.dark);
  for (let x = 3; x < 13; x++) {
    if (insideEllipse(x, 7, 8, 6, 5.5, 2.3)) px(canvas, x, 7, PALETTE.lakeShallow.light);
  }
  fillRect(canvas, 5, 5, 3, 1, PALETTE.lakeShallow.highlight);
  for (const x of [3, 4]) px(canvas, x, 4, stone.highlight);
  px(canvas, 11, 9, PALETTE.moss.light);
  px(canvas, 12, 8, PALETTE.moss.base);
  px(canvas, 5, 18, PALETTE.moss.light);
  rimAround(canvas);
  return canvas;
}

/** 32×24: the postman's handcart, loaded with parcels. */
function parcelCart(): PixelCanvas {
  const canvas = createPixelCanvas(32, 24);
  const wood = PALETTE.dock;
  const rng = rngFor('parcel_cart');
  const { heartwood, paper, quilt, slate } = PALETTE;
  const parcel = (
    x: number,
    y: number,
    width: number,
    height: number,
    wrap: Rgba,
    lit: Rgba,
    string: Rgba,
  ): void => {
    fillRect(canvas, x, y, width, height, wrap);
    fillRect(canvas, x, y, width, 1, lit);
    fillRect(canvas, x + Math.floor(width / 2), y, 1, height, string);
    fillRect(canvas, x, y + Math.floor(height / 2), width, 1, string);
  };
  parcel(5, 4, 8, 7, heartwood.base, heartwood.light, quilt.base);
  parcel(14, 6, 7, 5, paper.base, c('#fffaf0'), slate.base);
  parcel(8, 0, 6, 4, paper.line, paper.base, quilt.base);
  line(canvas, [23, 13], [31, 8], wood.dark);
  line(canvas, [23, 14], [31, 9], wood.outline);
  board(canvas, 2, 11, 22, 2, wood, rng);
  board(canvas, 2, 13, 22, 3, { ...wood, light: wood.base }, rng);
  wheel(canvas, 12.5, 18, 4.5, wood.outline, wood.light);
  fillRect(canvas, 21, 16, 2, 6, wood.dark);
  rimAround(canvas);
  return canvas;
}

/** 16×18: a zinc watering can beside a pot of herbs. */
function wateringCan(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, 18);
  const zinc = PALETTE.slate;
  const body = PALETTE.cottage;
  fillRect(canvas, 2, 8, 7, 8, body.stone);
  fillRect(canvas, 2, 8, 2, 8, body.stoneLight);
  fillRect(canvas, 7, 8, 2, 8, body.stoneDark);
  fillRect(canvas, 2, 8, 7, 1, body.stoneLight);
  fillRect(canvas, 2, 12, 7, 1, zinc.light);
  // The handle over the top, and the spout with its rose.
  for (const [x, y] of [
    [3, 6],
    [4, 5],
    [5, 5],
    [6, 5],
    [7, 6],
  ] as const) {
    px(canvas, x, y, body.stoneDark);
  }
  px(canvas, 1, 11, body.stone);
  px(canvas, 0, 9, body.stone);
  px(canvas, 0, 10, body.stone);
  const { dark, base, light } = PALETTE.terracotta;
  fillRect(canvas, 11, 12, 4, 4, base);
  fillRect(canvas, 11, 12, 1, 4, light);
  fillRect(canvas, 14, 12, 1, 4, dark);
  fillRect(canvas, 10, 11, 6, 1, light);
  rimAround(canvas);
  paintLeafCrown(
    canvas,
    [
      { cx: 11, cy: 8.5, r: 2.6 },
      { cx: 14, cy: 8, r: 2.6 },
      { cx: 12.5, cy: 6, r: 2.6 },
    ],
    { cx: 12.5, cy: 7.5, rx: 5, ry: 5 },
    PALETTE.leafy,
  );
  for (const [x, y] of [
    [11, 6],
    [14, 8],
  ] as const) {
    px(canvas, x, y, c(BED_FLOWERS.thirdLight));
  }
  return canvas;
}

/** 16×20: Old Tom's two milk churns, waiting to be fetched. */
function milkChurns(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, 20);
  const metal = PALETTE.cottage;
  const churn = (x: number, top: number): void => {
    const foot = top + 13;
    fillRect(canvas, x, top + 5, 7, 8, metal.stone);
    fillRect(canvas, x + 1, top + 3, 5, 2, metal.stone);
    fillRect(canvas, x + 1, top, 5, 2, metal.stoneLight);
    fillRect(canvas, x + 2, top + 2, 3, 1, metal.stoneDark);
    for (let y = top + 4; y < foot; y++) {
      px(canvas, x + 1, y, c('#f2f1f4'));
      px(canvas, x + 2, y, metal.stoneLight);
      px(canvas, x + 5, y, metal.stoneDark);
      if (y > top + 4) px(canvas, x + 6, y, metal.stoneDark);
    }
    fillRect(canvas, x, top + 8, 7, 1, metal.stoneDark);
  };
  churn(8, 2);
  churn(1, 5);
  rimAround(canvas);
  return canvas;
}

export function paintGardenSprites(): SpriteSource[] {
  return [
    ...Array.from({ length: GARDEN_BORDER_COUNT }, (_, i) => ({
      key: `${GARDEN_BORDER_KEY}.${String(i)}`,
      frames: [border(i)],
    })),
    { key: 'bicycle', frames: [bicycle()] },
    { key: 'flower_barrow', frames: [flowerBarrow()] },
    { key: 'bird_bath', frames: [birdBath()] },
    { key: 'parcel_cart', frames: [parcelCart()] },
    { key: 'watering_can', frames: [wateringCan()] },
    { key: 'milk_churns', frames: [milkChurns()] },
  ];
}
