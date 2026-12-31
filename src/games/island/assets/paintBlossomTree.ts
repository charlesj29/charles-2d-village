// The cherry trees of the blossom lane, the path up to the village: a slim trunk under a wide round
// crown. Painted as in summer (green, a few ripe cherries); `seasonColours` turns them by exact
// colours: all pink in spring, gold in autumn, snowed over in winter.
import { createRng, hashString } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { paintBarkTrunk, paintLeafage, shadeUnderCrown } from './leafage';
import { PALETTE } from './palette';

/** The cherries' painted (summer) colour. */
export const BLOSSOM_CHERRY = '#e0384a';
const CHERRIES: readonly (readonly [x: number, y: number])[] = [
  [8, 9],
  [13, 14],
  [19, 8],
  [24, 13],
  [17, 18],
  [6, 15],
];
const TREE = { width: 32, height: 38 } as const;

/** A cherry tree: a slim trunk that forks, under a wide round crown. */
function blossomTree(key: string): PixelCanvas {
  const rng = createRng(hashString(key));
  const canvas = createPixelCanvas(TREE.width, TREE.height);
  const trunk = { left: 14, width: 4, top: 21, bottom: TREE.height - 1 };
  paintBarkTrunk(canvas, trunk, PALETTE.bark, rng);
  const { outline, base } = PALETTE.bark;
  // The fork, just showing under the leaves.
  for (let i = 0; i < 5; i++) {
    fillRect(canvas, 12 - i, 26 - i, 3, 1, outline);
    setPixel(canvas, 13 - i, 26 - i, base);
    fillRect(canvas, 17 + i, 26 - i, 3, 1, outline);
  }
  const boughs = [
    { x: 16, y: 8.9, rx: 12, ry: 8.3 },
    { x: 7.5, y: 13.9, rx: 8.2, ry: 7.8 },
    { x: 24.5, y: 13.9, rx: 8.2, ry: 7.8 },
    { x: 11.5, y: 19.4, rx: 8.9, ry: 6.8 },
    { x: 21, y: 19.9, rx: 8.9, ry: 6.6 },
  ];
  paintLeafage(canvas, boughs, PALETTE.leafy, rng);
  shadeUnderCrown(canvas, PALETTE.bark, 3);
  for (const [x, y] of CHERRIES) {
    if (rng.chance(0.25)) continue;
    setPixel(canvas, x + rng.int(-1, 1), y + rng.int(-1, 1), hexToRgba(BLOSSOM_CHERRY));
  }
  return canvas;
}

export const BLOSSOM_TREE_KEY = 'tree_blossom';
const VARIANTS = 2;

export function paintBlossomTreeSprites(): SpriteSource[] {
  return Array.from({ length: VARIANTS }, (_, i) => {
    const key = `${BLOSSOM_TREE_KEY}.${String(i)}`;
    return { key, frames: [blossomTree(key)] };
  });
}
