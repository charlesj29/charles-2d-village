import { describe, expect, it } from 'vitest';
import { createPixelCanvas, getPixel, hexToRgba, setPixel } from '@/shared/render/pixelCanvas';
import { paintIslandSprites } from './islandSprites';
import { snowCap, snowReachOf } from './paintObjectSnow';
import { LOOKOUT_FLOOR_ROWS } from './paintStargazing';
import { roofSnowKey } from './paintRoofSnow';

const sprites = new Map(paintIslandSprites().map((s) => [s.key, s]));

/** The rows of a snow overlay that hold any snow. */
function snowyRows(key: string): number[] {
  const snow = sprites.get(roofSnowKey(key))?.frames[0];
  if (!snow) throw new Error(`no snow for ${key}`);
  const rows: number[] = [];
  for (let y = 0; y < snow.height; y++) {
    for (let x = 0; x < snow.width; x++) {
      if (getPixel(snow, x, y)[3] > 0) {
        rows.push(y);
        break;
      }
    }
  }
  return rows;
}

describe('snow on the village things', () => {
  it('settles on top surfaces, as deep as the thing is below them', () => {
    // A two-pixel-high rail: three pixels of snow asked for, two fit.
    const rail = createPixelCanvas(4, 5);
    for (let x = 0; x < 4; x++) {
      setPixel(rail, x, 2, hexToRgba('#6a4020'));
      setPixel(rail, x, 3, hexToRgba('#6a4020'));
    }
    const cap = snowCap(rail, 3);
    for (let x = 0; x < 4; x++) {
      expect([0, 1, 2, 3, 4].map((y) => getPixel(cap, x, y)[3] > 0)).toEqual([
        false,
        false,
        true,
        true,
        false,
      ]);
    }
  });

  it.each([
    'fence',
    'bench',
    'rock.0',
    'stump.0',
    'haystack',
    'lamp_post',
    'crate',
    'barrel',
    'pasture_gate',
    'pasture_swung_gate',
    'hot_spring',
    'lookout_up',
  ])('%s gets a snow cap the size of its sprite', (key) => {
    const thing = sprites.get(key)?.frames[0];
    const snow = sprites.get(roofSnowKey(key))?.frames[0];
    if (!thing || !snow) throw new Error(`missing ${key}`);
    expect([snow.width, snow.height]).toEqual([thing.width, thing.height]);
    expect(snowyRows(key).length).toBeGreaterThan(0);
  });

  it.each(['market_stall', 'well'])('%s: snow on its roof, none under it', (key) => {
    const height = sprites.get(key)?.frames[0]?.height ?? 0;
    const rows = snowyRows(key);
    expect(rows.length).toBeGreaterThan(0);
    for (const y of rows) expect(y).toBeLessThan(height * snowReachOf(key));
  });

  it('leaves people, animals and the houses (their roofs have their own snow) alone', () => {
    for (const key of ['player_down', 'animal_cat', 'kid_front', 'tree_oak.0']) {
      expect(sprites.has(roofSnowKey(key)), key).toBe(false);
    }
  });

  it.each(['lookout_left', 'lookout_up', 'lookout_right'])(
    '%s: its deck snows over, the steps below it stay clear',
    (key) => {
      const deck = sprites.get(key)?.frames[0];
      const snow = sprites.get(roofSnowKey(key))?.frames[0];
      if (!deck || !snow) throw new Error(`missing ${key}`);
      const { from, to } = LOOKOUT_FLOOR_ROWS;
      let floor = 0;
      let covered = 0;
      for (let y = from; y < to; y++) {
        for (let x = 0; x < deck.width; x++) {
          if (getPixel(deck, x, y)[3] === 0) continue;
          floor++;
          if (getPixel(snow, x, y)[3] > 0) covered++;
        }
      }
      // Most of the floor (the rails, posts and the telescope keep their own colours).
      expect(covered / floor).toBeGreaterThan(0.6);
      // Below the deck's front edge only the tops of things (a tread's edge) catch any.
      let below = 0;
      for (let y = to + 6; y < deck.height; y++) {
        for (let x = 0; x < deck.width; x++) if (getPixel(snow, x, y)[3] > 0) below++;
      }
      expect(below).toBeLessThan(floor * 0.05);
    },
  );
});
