import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { TOY_STEPS, TOYS } from '../core/content/familyHouse';
import { FAMILY_HOUSE } from '../core/world/familyHouse';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { paintIslandSprites } from './islandSprites';
import { TOY_BOX_AT, toyKey } from './paintFamilyCorners';
import { BENCH_TOY_AT } from './paintFamilyHouse';
import { PALETTE } from './palette';

const TILE = 16;
const sources = new Map(paintIslandSprites().map((s) => [s.key, s.frames]));
const framesOf = (key: string): readonly PixelCanvas[] => {
  const found = sources.get(key);
  if (!found) throw new Error(`missing ${key}`);
  return found;
};
const sprite = (key: string): PixelCanvas => {
  const [first] = framesOf(key);
  if (!first) throw new Error(`no frames in ${key}`);
  return first;
};
const GLASS = PALETTE.cabin.glass.join();
const KINDS = [...new Set(FAMILY_HOUSE.furniture.map((item) => item.kind))];

describe("the family's room", () => {
  it.each(KINDS)('paints the %s as wide as the floor it stands on', (kind) => {
    const { footprint, spriteKey } = OBJECT_REGISTRY[kind];
    for (const frame of framesOf(spriteKey)) expect(frame.width).toBe(footprint.width * TILE);
  });

  it('has nothing in it that would light up like a window at night', () => {
    for (const kind of KINDS) {
      if (OBJECT_REGISTRY[kind].litAtNight) continue;
      const canvas = sprite(OBJECT_REGISTRY[kind].spriteKey);
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          expect(getPixel(canvas, x, y).join(), kind).not.toBe(GLASS);
        }
      }
    }
  });
});

describe('the toys', () => {
  it('look different after every step, and different from each other', () => {
    const pictures = TOYS.flatMap((toy) => framesOf(toyKey(toy)).map((f) => f.data.join()));
    expect(pictures).toHaveLength(TOYS.length * (TOY_STEPS + 1));
    // (They all begin as the same block of wood, or nearly.)
    expect(new Set(pictures).size).toBeGreaterThanOrEqual(TOYS.length * TOY_STEPS + 1);
  });

  it('stand on the bench, and side by side on the lid of the toy box', () => {
    const bench = sprite('toy_bench');
    const box = sprite('toy_box');
    for (const toy of TOYS) {
      const { width } = sprite(toyKey(toy));
      for (const dx of [2, width - 3]) {
        expect(isOpaqueAt(bench, BENCH_TOY_AT.left + dx, BENCH_TOY_AT.foot)).toBe(true);
        for (const left of TOY_BOX_AT.lefts) {
          expect(isOpaqueAt(box, Math.min(left + dx, box.width - 2), TOY_BOX_AT.foot)).toBe(true);
        }
      }
    }
  });
});
