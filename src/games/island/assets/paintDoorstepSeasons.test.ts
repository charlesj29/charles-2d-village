import { describe, expect, it } from 'vitest';
import { getPixel, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { CABIN_DOOR } from './paintCabin';
import { harvestKey, wreathKey } from './paintDoorstepSeasons';
import { HOUSE_DOORS } from './paintHouses';
import { paintIslandSprites } from './islandSprites';

const TILE = 16;
const sprites = new Map(paintIslandSprites().map((s) => [s.key, s.frames[0]]));
const doors = { ...HOUSE_DOORS, cabin: CABIN_DOOR };

/** Every painted pixel's position in an overlay. */
const paintedIn = (c: PixelCanvas): [number, number][] => {
  const out: [number, number][] = [];
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) if ((getPixel(c, x, y)[3] ?? 0) > 0) out.push([x, y]);
  }
  return out;
};

describe('the seasons at the houses’ doors', () => {
  it('each door is on its building’s door tile', () => {
    for (const [key, door] of Object.entries(doors)) {
      const kind = Object.values(OBJECT_REGISTRY).find((d) => d.spriteKey === key);
      expect(kind?.door, key).toBeDefined();
      expect(Math.floor(door.x / TILE), key).toBe(kind?.door?.x);
    }
  });

  it('a wreath hangs on every door and a pumpkin sits by every step, sized like the house', () => {
    for (const [key, door] of Object.entries(doors)) {
      const house = sprites.get(key);
      const wreath = sprites.get(wreathKey(key));
      const harvest = sprites.get(harvestKey(key));
      if (!house || !wreath || !harvest) throw new Error(`missing overlays for ${key}`);
      for (const overlay of [wreath, harvest]) {
        expect([overlay.width, overlay.height], key).toEqual([house.width, house.height]);
      }
      // The wreath stays on the door (12 wide, its frame around it).
      for (const [x, y] of paintedIn(wreath)) {
        expect(Math.abs(x - door.x), key).toBeLessThanOrEqual(6);
        expect(y, key).toBeGreaterThanOrEqual(door.top);
        expect(y, key).toBeLessThan(door.bottom);
      }
      // The pumpkin and gourd stand at the step, either side of the door.
      const harvestPixels = paintedIn(harvest);
      expect(harvestPixels.length, key).toBeGreaterThan(20);
      for (const [x, y] of harvestPixels) {
        expect(Math.abs(y - door.bottom), key).toBeLessThanOrEqual(6);
        expect(Math.abs(x - door.x), key).toBeLessThanOrEqual(12);
      }
    }
  });
});
