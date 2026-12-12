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
import { leafClusters, paintLeafCrown } from './foliage';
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
  const { outline, dark, base, light } = PALETTE.bark;
  const bottom = TREE.height - 1;
  fillRect(canvas, 13, 22, 6, bottom - 21, outline);
  fillRect(canvas, 14, 22, 4, bottom - 22, base);
  fillRect(canvas, 14, 22, 1, bottom - 22, light);
  fillRect(canvas, 17, 22, 1, bottom - 22, dark);
  for (const x of [12, 19]) setPixel(canvas, x, bottom, outline);
  // The fork, just showing under the leaves.
  for (let i = 0; i < 4; i++) {
    fillRect(canvas, 12 - i, 25 - i, 3, 1, outline);
    fillRect(canvas, 17 + i, 25 - i, 3, 1, outline);
  }
  const crown = { cx: 16, cy: 12.5, rx: 15.5, ry: 12 };
  paintLeafCrown(
    canvas,
    leafClusters(crown, { clusterRadius: 4, spacing: 5, rimClusters: 13 }, rng),
    crown,
    PALETTE.leafy,
  );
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
