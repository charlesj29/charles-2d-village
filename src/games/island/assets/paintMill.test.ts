import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { ISLAND_CONFIG } from '../core/config';
import { MILL } from '../core/world/millRoom';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { paintIslandSprites } from './islandSprites';
import { CART_SACKS, FLOUR_SACK_KEY, MOUSE_AT, MOUSE_KEY } from './paintMillRoom';
import { GEAR_KEYS } from './paintMillWorks';
import { openDoorKey } from './paintOpenDoors';
import { wallPieces } from './paintRoomWalls';
import { PALETTE } from './palette';
import { WINDMILL_DOORWAY } from './paintWindmill';

const TILE = 16;
const sources = new Map(paintIslandSprites().map((s) => [s.key, s.frames]));
const sprite = (key: string): PixelCanvas => {
  const found = sources.get(key)?.[0];
  if (!found) throw new Error(`missing ${key}`);
  return found;
};
const KINDS = [...new Set(MILL.furniture.map((item) => item.kind))];

describe("the windmill's room", () => {
  it.each(KINDS)('paints the %s as wide as the floor it stands on', (kind) => {
    const { footprint, spriteKey } = OBJECT_REGISTRY[kind];
    expect(sprite(spriteKey).width).toBe(footprint.width * TILE);
  });

  it('turns the gears smoothly: a little each step, the last step leading into the first', () => {
    const pictures = GEAR_KEYS.map((key) => sprite(key));
    const changed = pictures.map((picture, i) => {
      const next = pictures[(i + 1) % pictures.length];
      if (!next) return 0;
      let count = 0;
      for (let at = 0; at < picture.data.length; at += 4) {
        if ([0, 1, 2, 3].some((k) => picture.data[at + k] !== next.data[at + k])) count++;
      }
      return count;
    });
    const most = Math.max(...changed);
    expect(Math.min(...changed)).toBeGreaterThan(0);
    expect(most / Math.min(...changed)).toBeLessThan(1.5);
  });

  it('has room on the cart for a day of flour, side by side', () => {
    const { width } = sprite(FLOUR_SACK_KEY);
    expect(CART_SACKS.lefts).toHaveLength(ISLAND_CONFIG.windmill.cartHolds);
    CART_SACKS.lefts.slice(1).forEach((left, i) => {
      expect(left - (CART_SACKS.lefts[i] ?? 0)).toBeGreaterThanOrEqual(width - 1);
    });
  });

  it('hides the whole mouse behind the grain', () => {
    const [mouse, grain] = [sprite(MOUSE_KEY), sprite('grain_sacks')];
    for (let y = 0; y < mouse.height; y++) {
      for (let x = 0; x < mouse.width; x++) {
        if (!isOpaqueAt(mouse, x, y)) continue;
        const row = MOUSE_AT.hides - mouse.height + y;
        expect(isOpaqueAt(grain, MOUSE_AT.left + x, row)).toBe(true);
      }
    }
  });

  it('opens the door inside its ring of stones', () => {
    const tower = sprite('windmill');
    const open = sprite(openDoorKey('windmill', 'open'));
    expect(open.height).toBe(WINDMILL_DOORWAY.bottom - WINDMILL_DOORWAY.top);
    // (Its bottom corners are stone: nothing of the open door is painted over them.)
    expect(isOpaqueAt(open, 0, open.height - 1)).toBe(false);
    expect(isOpaqueAt(open, open.width - 1, open.height - 1)).toBe(false);
    expect(isOpaqueAt(open, 6, open.height - 1)).toBe(true);
    expect(isOpaqueAt(tower, WINDMILL_DOORWAY.x, WINDMILL_DOORWAY.bottom - 1)).toBe(true);
  });
});

describe('walls of other sorts', () => {
  it.each(['limewash', 'logs'] as const)(
    'has a window in the same place in a wall of %s',
    (style) => {
      const papered = sprite(`${wallPieces().upper}.0`);
      const other = sprite(`${wallPieces(style).upper}.0`);
      for (const [x, y] of [
        [5, 6],
        [10, 6],
        [5, 11],
        [10, 11],
      ] as const) {
        // prettier-ignore
        expect(getPixel(other, x, y)).toEqual(getPixel(papered, x, y));
      }
      const glass = PALETTE.cabin.glass.join();
      for (const i of [1, 2]) {
        expect(getPixel(sprite(`${wallPieces(style).upper}.${String(i)}`), 5, 11).join()).not.toBe(
          glass,
        );
      }
    },
  );
});
