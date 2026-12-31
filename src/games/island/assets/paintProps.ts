// Props around the cottage (16×16): barrel, flower pot, wooden sign, wood
// pile and flat stepping stones, in the same soft-outlined, top-left-lit style
// as the cottage itself.
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillEllipse, TILE_PX } from './paint';
import { PALETTE } from './palette';
import { paintStone } from './stonework';
import { board, rimAround, upright } from './timber';

const rngFor = (key: string): Rng => createRng(hashString(key));

/** How far a barrel bulges, row by row (half its width, from the lid down). */
const BARREL_ROWS = [4, 5, 5, 5, 6, 6, 6, 6, 6, 5, 5, 5, 4] as const;
const BARREL_TOP = 2;

/** A wooden barrel: bulging staves, two iron hoops, and its lid seen from above. */
function barrel(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const wood = PALETTE.dock;
  const iron = PALETTE.rock;
  BARREL_ROWS.forEach((half, row) => {
    const y = BARREL_TOP + row;
    const hoop = row === 4 || row === 9;
    for (let x = 8 - half; x < 8 + half; x++) {
      const across = (x + 0.5 - 8) / half;
      const stave = Math.floor((across + 1) * 2.99);
      const seam = Math.floor(((x + 1.5 - 8) / half + 1) * 2.99) !== stave;
      const tones = hoop ? iron : wood;
      const lit =
        across < -0.72 ? 'base' : across < -0.2 ? 'light' : across < 0.42 ? 'base' : 'dark';
      setPixel(canvas, x, y, seam && !hoop && x < 7 + half ? wood.dark : tones[lit]);
    }
    if (hoop) setPixel(canvas, 8 - Math.round(half / 2), y, iron.highlight);
  });
  // The lid: boards inside a lit rim.
  fillEllipse(canvas, 8, 4, 5, 2.2, wood.light);
  fillEllipse(canvas, 8, 4.2, 4, 1.4, wood.dark);
  fillRect(canvas, 5, 4, 5, 1, wood.base);
  fillRect(canvas, 5, 2, 4, 1, wood.highlight);
  rimAround(canvas);
  return canvas;
}

/** A terracotta pot with leaves and red and yellow flowers. */
function flowerPot(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const pot = PALETTE.terracotta;
  // The pot: a thick lip over a body that narrows to its foot.
  for (let y = 9; y <= 14; y++) {
    const [from, to] = y <= 10 ? [3, 12] : y >= 14 ? [5, 10] : [4, 11];
    for (let x = from; x <= to; x++) {
      const across = (x - from) / (to - from);
      const lit = across < 0.35 ? pot.light : across < 0.7 ? pot.base : pot.dark;
      setPixel(canvas, x, y, y === 11 ? pot.dark : lit);
    }
    if (y <= 10) setPixel(canvas, from + 1, y, pot.highlight);
  }
  rimAround(canvas);
  const leaf = PALETTE.leafy;
  for (const [cx, cy, rx, ry] of [
    [8, 5, 5.4, 4.2],
    [4.4, 7, 3.4, 2.4],
    [11.6, 7, 3.4, 2.4],
  ] as const) {
    fillEllipse(canvas, cx, cy, rx, ry, leaf.outline);
    fillEllipse(canvas, cx, cy, rx - 1, ry - 0.9, leaf.dark);
    fillEllipse(canvas, cx - 0.6, cy - 0.7, rx - 1.7, ry - 1.5, leaf.base);
  }
  for (const [x, y] of [
    [6, 2],
    [7, 4],
    [3, 6],
    [11, 6],
    [9, 7],
  ] as const) {
    setPixel(canvas, x, y, leaf.highlight);
    setPixel(canvas, x + 1, y, leaf.light);
  }
  const blooms = [
    { x: 5, y: 6, petal: PALETTE.flowers.red },
    { x: 10, y: 5, petal: PALETTE.flowers.yellow },
    { x: 8, y: 3, petal: PALETTE.flowers.red },
  ];
  for (const { x, y, petal } of blooms) {
    setPixel(canvas, x, y - 1, petal.petal);
    setPixel(canvas, x - 1, y, petal.petal);
    setPixel(canvas, x + 1, y, petal.shade);
    setPixel(canvas, x, y + 1, petal.shade);
    setPixel(canvas, x, y, PALETTE.flowers.centerWarm);
  }
  return canvas;
}

/** A small wooden signboard: two boards nailed to a post. */
function sign(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const wood = PALETTE.fence;
  const rng = rngFor('sign');
  upright(canvas, 7, 8, 3, 8, PALETTE.bark, rng);
  fillRect(canvas, 7, 9, 3, 1, PALETTE.bark.outline);
  board(canvas, 1, 2, 13, 3, wood, rng);
  board(canvas, 2, 5, 13, 4, wood, rng);
  // Carved lettering, just suggested, and the nails.
  for (const [x, y, length] of [
    [4, 3, 3],
    [8, 3, 4],
    [5, 6, 2],
    [8, 6, 5],
  ] as const) {
    fillRect(canvas, x, y, length, 1, wood.outline);
  }
  rimAround(canvas);
  return canvas;
}

/** Split logs stacked three over two, cut ends facing out. */
function woodPile(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const bark = PALETTE.bark;
  const wood = PALETTE.heartwood;
  const logs = [
    { cx: 3.5, cy: 12.5 },
    { cx: 8, cy: 12.5 },
    { cx: 12.5, cy: 12.5 },
    { cx: 5.75, cy: 8.5 },
    { cx: 10.25, cy: 8.5 },
  ];
  for (const { cx, cy } of logs) {
    // Bark all round (lit at the top-left), then the pale cut end with its rings.
    fillEllipse(canvas, cx, cy, 2.8, 2.8, bark.outline);
    fillEllipse(canvas, cx - 0.4, cy - 0.4, 2.2, 2.2, bark.base);
    fillEllipse(canvas, cx, cy, 1.7, 1.7, wood.base);
    setPixel(canvas, Math.floor(cx), Math.floor(cy), wood.dark);
    setPixel(canvas, Math.floor(cx) - 1, Math.floor(cy) - 1, wood.highlight);
  }
  return canvas;
}

/** Two flat stones per tile; the layouts zigzag so a row of tiles reads as a little path. */
const STEPPING_LAYOUTS = [
  [
    { cx: 5, cy: 5, rx: 4.8, ry: 3.3 },
    { cx: 11.5, cy: 11.5, rx: 4.5, ry: 3.2 },
  ],
  [
    { cx: 4.5, cy: 11, rx: 4.5, ry: 3.2 },
    { cx: 11.5, cy: 5, rx: 4.8, ry: 3.3 },
  ],
] as const;

/** Worn flat, so hardly any shade. */
const FLAT_STONE = { ...PALETTE.rock, outline: PALETTE.rock.base, dark: PALETTE.rock.base };

/** Flat stones set into the grass (walkable). */
function steppingStones(layout: (typeof STEPPING_LAYOUTS)[number]): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const rng = rngFor(`stepping_stone ${String(layout[0].cx)}`);
  for (const { cx, cy, rx, ry } of layout) {
    // Their thickness first, then the worn top, pale at its lit edge.
    fillEllipse(canvas, cx, cy + 0.8, rx, ry, PALETTE.rock.dark);
    paintStone(canvas, [{ x: cx, y: cy, rx: rx - 0.2, ry: ry - 0.4 }], FLAT_STONE, rng);
  }
  return canvas;
}

export function paintPropSprites(): SpriteSource[] {
  return [
    { key: 'barrel', frames: [barrel()] },
    { key: 'flower_pot', frames: [flowerPot()] },
    { key: 'sign', frames: [sign()] },
    { key: 'wood_pile', frames: [woodPile()] },
    ...STEPPING_LAYOUTS.map((layout, i) => ({
      key: `stepping_stone.${String(i)}`,
      frames: [steppingStones(layout)],
    })),
  ];
}
