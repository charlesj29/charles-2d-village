import { describe, expect, it } from 'vitest';
import { isOpaqueAt, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { OBJECT_REGISTRY, type ObjectKind } from '../core/world/objects';
import { paintIslandSprites } from './islandSprites';
import { BED_FLOWERS } from './paintFlowerBeds';
import { hedgeKey } from './paintHedge';
import { seasonColour } from './seasonColours';

const TILE = 16;
const sources = new Map(paintIslandSprites().map((s) => [s.key, s.frames[0]]));
const sprite = (key: string): PixelCanvas => {
  const found = sources.get(key);
  if (!found) throw new Error(`missing ${key}`);
  return found;
};
/** The rows that reach the sprite's left (or right) edge. */
const rowsAt = (canvas: PixelCanvas, side: 'left' | 'right'): number[] => {
  const x = side === 'left' ? 0 : canvas.width - 1;
  return Array.from({ length: canvas.height }, (_, y) => y).filter((y) => isOpaqueAt(canvas, x, y));
};
const ALONE = { n: false, e: false, s: false, w: false };

describe('the hedges', () => {
  it('run on into the next piece without a step or a gap', () => {
    const [west, middle, east] = [
      sprite(hedgeKey({ ...ALONE, e: true })),
      sprite(hedgeKey({ ...ALONE, e: true, w: true })),
      sprite(hedgeKey({ ...ALONE, w: true })),
    ];
    expect(rowsAt(west, 'right').length).toBeGreaterThan(TILE / 2);
    expect(rowsAt(middle, 'left')).toEqual(rowsAt(west, 'right'));
    expect(rowsAt(east, 'left')).toEqual(rowsAt(middle, 'right'));
    expect(rowsAt(west, 'left')).toEqual([]);
    expect(rowsAt(east, 'right')).toEqual([]);
  });
});

describe('the things by the houses', () => {
  it.each<ObjectKind>([
    'hedge',
    'bicycle',
    'flower_barrow',
    'bird_bath',
    'parcel_cart',
    'watering_can',
    'milk_churns',
  ])('%s is as wide as the ground it stands on', (kind) => {
    const { spriteKey, footprint } = OBJECT_REGISTRY[kind];
    const canvas = sprite(kind === 'hedge' ? hedgeKey(ALONE) : spriteKey);
    expect(canvas.width).toBe(footprint.width * TILE);
  });

  it('have flowers of the season under the walls', () => {
    const red = Number.parseInt(BED_FLOWERS.first.slice(1), 16);
    const turned = (['spring', 'autumn', 'winter'] as const).map((season) =>
      seasonColour(season, 'garden_border.0', red),
    );
    expect(new Set([red, ...turned]).size).toBe(4);
  });
});
