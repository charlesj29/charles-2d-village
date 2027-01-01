import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { LOOKOUT_SPRITE } from '../core/world/lookout';
import { paintIslandSprites } from './islandSprites';
import { BOAT_FRAMES, BOAT_KEYS } from './paintBoat';
import { CAMPFIRE_FLAME_FOOT, CAMPFIRE_FLAME_KEYS, CAMPFIRE_KEY } from './paintCampfire';
import { LIGHTHOUSE_LAMP_AT } from './paintLighthouse';
import { ROOF_RAMPS, roofPixels } from './paintRoofSnow';
import { PALETTE } from './palette';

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
const countOf = (canvas: PixelCanvas, colour: readonly number[]): number => {
  let count = 0;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (getPixel(canvas, x, y).join() === colour.join()) count++;
    }
  }
  return count;
};
const LOOKOUTS = ['lookout_left', 'lookout_up', 'lookout_right'];

describe('the shore and the lookout', () => {
  // Their places on the map, the walk up and the boat's moorings depend on these.
  it.each([
    ['lighthouse', 48, 94],
    ['lookout_left', LOOKOUT_SPRITE.width, LOOKOUT_SPRITE.height],
    ['lookout_up', LOOKOUT_SPRITE.width, LOOKOUT_SPRITE.height],
    ['lookout_right', LOOKOUT_SPRITE.width, LOOKOUT_SPRITE.height],
    ['tile_dock_v', 16, 16],
    ['tile_dock_h', 16, 16],
    [BOAT_KEYS.side, 28, 26],
    [BOAT_KEYS.end, 16, 26],
    [BOAT_KEYS.crate, 10, 9],
    [BOAT_KEYS.sack, 9, 9],
    [CAMPFIRE_KEY, 32, 32],
  ] as const)('keeps %s its size', (key, width, height) => {
    for (const frame of framesOf(key)) expect([frame.width, frame.height]).toEqual([width, height]);
  });

  it('lights the lighthouse at night: its lamp, and its window', () => {
    const tower = sprite('lighthouse');
    const lit = [PALETTE.lampShade, PALETTE.cabin.glass, PALETTE.cabin.shine].map((c) => c.join());
    const lamp = getPixel(tower, LIGHTHOUSE_LAMP_AT.x, LIGHTHOUSE_LAMP_AT.y);
    expect(lit).toContain(lamp.join());
    expect(countOf(tower, PALETTE.cabin.glass)).toBeGreaterThan(3);
  });

  it('snows on the dome of the lighthouse, not on its red bands', () => {
    const tower = sprite('lighthouse');
    const roof = roofPixels(tower, ROOF_RAMPS['lighthouse'] ?? []);
    expect(roof.size).toBeGreaterThan(30);
    const lowest = Math.max(...[...roof.keys()].map((i) => Math.floor(i / tower.width)));
    expect(lowest).toBeLessThan(LIGHTHOUSE_LAMP_AT.y);
  });

  it.each(LOOKOUTS)('hangs a lantern on %s that glows at night', (key) => {
    expect(countOf(sprite(key), PALETTE.lampShade)).toBeGreaterThan(2);
  });

  it('lays the dock so its boards join from tile to tile', () => {
    // Every board is four pixels long with the gap last: a tile ends in a gap and starts on a board.
    const gap = PALETTE.dock.dark.join();
    for (const [key, at] of [
      ['tile_dock_v', (along: number, across: number) => [across, along] as const],
      ['tile_dock_h', (along: number, across: number) => [along, across] as const],
    ] as const) {
      const tile = sprite(key);
      // (Clear of the posts, which stand at the sides and in the middle of the run.)
      for (const across of [5, 9]) {
        expect(getPixel(tile, ...at(15, across)).join()).toBe(gap);
        expect(getPixel(tile, ...at(0, across)).join()).not.toBe(gap);
      }
    }
  });

  it('draws the boat under sail, moored, and with a crate being lifted', () => {
    for (const key of [BOAT_KEYS.side, BOAT_KEYS.end]) {
      const frames = framesOf(key);
      expect(frames).toHaveLength(Object.keys(BOAT_FRAMES).length);
      const looks = new Set(frames.map((frame) => frame.data.join()));
      expect(looks.size).toBe(frames.length);
    }
  });

  it('stands the flames in the ring of stones', () => {
    const ring = sprite(CAMPFIRE_KEY);
    expect(isOpaqueAt(ring, CAMPFIRE_FLAME_FOOT.x, CAMPFIRE_FLAME_FOOT.y)).toBe(true);
    for (const key of CAMPFIRE_FLAME_KEYS) {
      const flame = sprite(key);
      const foot = Array.from({ length: flame.width }, (_, x) => x).filter((x) =>
        isOpaqueAt(flame, x, flame.height - 1),
      );
      expect(foot.length).toBeGreaterThan(0);
    }
  });
});
